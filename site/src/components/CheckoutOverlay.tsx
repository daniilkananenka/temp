'use client'

import dynamic from 'next/dynamic'
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { openCatalogOverlay } from '@/components/CatalogOverlay'
import { shortUnit } from '@/components/cart-controls'
import { Icon } from '@/components/Icon'
import type { Picked } from '@/components/MapPicker'
import { SkuCopy } from '@/components/SkuCopy'
import { toast } from '@/components/Toaster'
import { ColorBadge } from '@/components/ui'
import { setActiveBuyer, useAccount, useActiveBuyer, useAuth } from '@/lib/client/auth'
import { getPendingCheckoutKeys, lineKey, removeCartLines, setPendingCheckoutKeys, useCart } from '@/lib/client/cart'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { useColors, useTariffs } from '@/lib/client/cms'
import { addAddress, addCompany, addUserAddress, findCompanyByTaxId, placeOrder, priceLines } from '@/lib/client/db'
import { egrAddress, egrByName, egrByTaxId, type EgrEntry } from '@/lib/client/egr'
import { approxKmFromWarehouse, detectIpLocation, kmFromWarehouse, type IpLocation } from '@/lib/client/geo'
import { quoteTariff } from '@/lib/cms-content'
import type { PostOffice } from '@/lib/europost'
import { companyTitle, type Company, type PayMethod } from '@/lib/model'
import { fmtQty, formatMoney, roundMoney, unitPrice, withMarkup } from '@/lib/pricing'
import { availableDemoCompanies, findInRegistry } from '@/lib/registry'
import type { RoutePoint } from '@/lib/route-points'
import { SITE } from '@/lib/site'

const FullscreenMapPicker = dynamic(
  () => import('@/components/FullscreenMapPicker').then((m) => m.FullscreenMapPicker),
  { ssr: false, loading: () => <div className="ux-fsmap-loading full" /> },
)

const RoutePointPicker = dynamic(
  () => import('@/components/RoutePointPicker').then((m) => m.RoutePointPicker),
  { ssr: false },
)

export const CHECKOUT_OVERLAY_EVENT = 'amina:open-checkout-overlay'

export function openCheckoutOverlay() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(CHECKOUT_OVERLAY_EVENT))
}

type Step = 'buyer' | 'org' | 'new-org' | 'delivery' | 'map' | 'payment' | 'summary'

const STEP_PROGRESS: Record<Step, number> = {
  buyer: 18,
  org: 34,
  'new-org': 44,
  delivery: 56,
  map: 70,
  payment: 84,
  summary: 98,
}

const DELIVERY_COPY: Record<string, { title: string; sub: string; icon: string }> = {
  pickup: { title: 'Самовывоз', sub: 'бесплатно, в Гродно', icon: 'factory' },
  route: { title: 'Доставка в точку выдачи', sub: 'бесплатно, заранее согласуем день выдачи', icon: 'route' },
  carrier: { title: 'Автолайт Экспресс', sub: 'платно, до указанного адреса', icon: 'courier' },
  post: { title: 'Европочта', sub: 'наложенным платежом до отделения', icon: 'post' },
}

const PAYMENT_COPY: Record<PayMethod, { title: string; sub: string; icon: string }> = {
  card: { title: 'При получении', sub: 'наличными или картой', icon: 'wallet' },
  erip: { title: 'По ЕРИП', sub: 'безналичный расчёт', icon: 'card' },
  cod: { title: 'Наложенный платёж', sub: 'наличными или картой', icon: 'wallet' },
  invoice: { title: 'По счёту', sub: 'безналичный расчёт', icon: 'doc' },
}

/**
 * Пошаговое оформление заказа поверх всего сайта (оверлей):
 * Купить как → [Выберите орг. → Новая орг.] → Доставка → Карта → Способ оплаты → Итог.
 */
export function CheckoutFlow({
  onClose,
  redirectIfUnauth = false,
  closing = false,
}: {
  onClose: () => void
  redirectIfUnauth?: boolean
  closing?: boolean
}) {
  const router = useRouter()
  const { ready, user } = useAuth()
  const { companies, registeredTaxIds } = useAccount()
  const activeBuyer = useActiveBuyer()
  const cart = useCart()
  const idx = useCatalogIndex()
  const colors = useColors()
  const tariffs = useTariffs()
  const [km, setKm] = useState<number | null>(null)
  const [ipLoc, setIpLoc] = useState<IpLocation | null>(null)

  const [step, setStep] = useState<Step>('buyer')
  const [kind, setKind] = useState<'person' | 'company'>(activeBuyer.kind === 'company' ? 'company' : 'person')
  const [selectedCompanyId, setSelectedCompanyId] = useState(activeBuyer.company?.id ?? '')
  const [tariffId, setTariffId] = useState(tariffs[0]?.id ?? 'pickup')
  const [picked, setPicked] = useState<Picked | null>(null)
  const [postOffice, setPostOffice] = useState<PostOffice | null>(null)
  const [routePoint, setRoutePoint] = useState<RoutePoint | null>(null)
  const [pm, setPm] = useState<PayMethod>('erip')
  const [submitted, setSubmitted] = useState(false)
  const [frozenCart, setFrozenCart] = useState<typeof cart | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    let alive = true
    void detectIpLocation().then((loc) => {
      if (alive && loc) setIpLoc(loc)
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (step === 'summary') router.prefetch('/account/order')
  }, [step, router])

  useEffect(() => {
    if (ready && !user) {
      if (redirectIfUnauth) router.replace('/login?next=/checkout')
      else onClose()
    }
  }, [ready, user, redirectIfUnauth, router, onClose])

  useEffect(() => {
    const prevOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = prevOverflow
    }
  }, [])

  useEffect(() => {
    if (step === 'map') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [step, onClose])

  const pendingKeys = useMemo(() => getPendingCheckoutKeys(), [])
  const currentCart = frozenCart ?? cart
  const activeCartLines = useMemo(() => {
    if (!pendingKeys?.length) return currentCart
    const set = new Set(pendingKeys)
    const filtered = currentCart.filter((l) => set.has(lineKey(l)))
    return filtered.length ? filtered : currentCart
  }, [currentCart, pendingKeys])

  const company = useMemo<Company | undefined>(
    () => (kind === 'company' ? companies.find((c) => c.id === selectedCompanyId) ?? companies[0] : undefined),
    [kind, companies, selectedCompanyId],
  )

  const savedAddresses = useMemo(
    () => (kind === 'company' ? company?.addresses ?? [] : user?.addresses ?? []),
    [kind, company, user],
  )

  const lines = useMemo(() => {
    if (!idx) return []
    return activeCartLines
      .map((l) => {
        const item = idx.get(l.s)
        if (!item) return null
        const color = l.c ? colors.colors.find((x) => x.id === l.c) : undefined
        const check = item.sk === 'order' || (!!color && (!item.pq || l.q < item.pq))
        return { item, qty: l.q, color: color?.name, colorHex: color?.hex, markup: color ? colors.markup : 0, check }
      })
      .filter((x): x is NonNullable<typeof x> => !!x)
  }, [idx, activeCartLines, colors])

  const priced = useMemo(() => priceLines(lines), [lines])
  const baseCatalogTotal = useMemo(() => {
    return roundMoney(
      lines.reduce((sum, l) => {
        const base = l.color ? withMarkup(l.item.p, l.markup ?? 0) : l.item.p
        const old = l.item.op ? (l.color ? withMarkup(l.item.op, l.markup ?? 0) : l.item.op) : base
        return sum + Math.max(old, base) * l.qty
      }, 0),
    )
  }, [lines])

  const contractPct = company && company.status === 'active' ? company.discount : 0
  const contractDiscount = roundMoney((priced.subtotal * contractPct) / 100)
  const total = roundMoney(priced.subtotal - contractDiscount)
  const totalSavings = Math.max(0, roundMoney(baseCatalogTotal - total))

  const visibleTariffs = useMemo(() => {
    const order = ['pickup', 'route', 'carrier', 'post']
    return [...tariffs]
      .filter((t) => !(kind === 'company' && t.kind === 'post'))
      .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
  }, [tariffs, kind])

  const weightKg = priced.weight / 1000
  const ipKm = useMemo(
    () => (ipLoc?.inBelarus ? approxKmFromWarehouse(ipLoc.point) : null),
    [ipLoc],
  )

  const quotes = useMemo(
    () =>
      visibleTariffs.map((t) => {
        const q = quoteTariff(t, weightKg, total, formatMoney, kind, ipKm)
        return { t, ok: q.ok, reason: q.reason ?? '', cost: q.cost, byKm: Boolean(q.byKm) }
      }),
    [visibleTariffs, kind, total, weightKg, ipKm],
  )

  const tariff = visibleTariffs.find((t) => t.id === tariffId) ?? visibleTariffs[0]
  const isPickup = tariff?.kind === 'pickup'
  const isRoute = tariff?.kind === 'route'
  const isPost = tariff?.kind === 'post'

  const deliveryPoint = useMemo(() => {
    if (isRoute && routePoint) return { lat: routePoint.lat, lon: routePoint.lon }
    if (isPost && postOffice) return { lat: postOffice.lat, lon: postOffice.lon }
    return picked?.point ?? null
  }, [isRoute, routePoint, isPost, postOffice, picked])

  const estimateSelectedPrice = useCallback(
    (distKm: number | null) => {
      if (!tariff) return null
      const q = quoteTariff(tariff, weightKg, total, formatMoney, kind, distKm)
      return q.ok ? q.cost : null
    },
    [tariff, weightKg, total, kind],
  )

  useEffect(() => {
    if (!deliveryPoint || isPickup || isRoute) {
      setKm(null)
      return
    }
    let alive = true
    void kmFromWarehouse(deliveryPoint).then((d) => {
      if (alive) setKm(d)
    })
    return () => {
      alive = false
    }
  }, [deliveryPoint, isPickup, isRoute])

  const quote = useMemo(() => {
    if (!tariff) return { cost: 0 }
    return quoteTariff(tariff, weightKg, total, formatMoney, kind, km)
  }, [tariff, weightKg, total, kind, km])

  const finalAddress = isPickup
    ? SITE.warehouses[0].address
    : isRoute && routePoint
      ? `${routePoint.title}, ${routePoint.address}`
      : isPost && postOffice
        ? `Отделение Европочты № ${postOffice.n}, г. ${postOffice.city}, ${postOffice.address}`
        : picked?.address ?? ''

  const paymentOptions: PayMethod[] = useMemo(() => {
    if (kind === 'company') return ['invoice']
    if (isPost) return ['cod']
    return ['card', 'erip']
  }, [kind, isPost])

  useEffect(() => {
    if (!paymentOptions.includes(pm)) setPm(paymentOptions[0])
  }, [paymentOptions, pm])

  const CloseButton = ({ white = false }: { white?: boolean }) => (
    <button
      type="button"
      className={`ux-circle-btn${white ? ' white' : ''}`}
      aria-label="Закрыть оформление"
      onClick={onClose}
    >
      <Icon name="close" size={18} />
    </button>
  )

  const wrapPortal = (node: React.ReactElement) =>
    mounted ? createPortal(node, document.body) : node

  if (!ready || !user || !idx) {
    return wrapPortal(
      <div className="ux-checkout-overlay" data-closing={closing || undefined} role="dialog" aria-modal="true" aria-label="Оформление заказа">
        <div className="ux-flow-screen">
          <div className="wrap ux-checkout-wrap">
            <div className="ux-checkout-nav end">
              <CloseButton white />
            </div>
            <div className="skeleton" style={{ height: 260, borderRadius: 20, marginTop: 14 }} />
          </div>
        </div>
      </div>,
    )
  }

  if (lines.length === 0 && !submitted) {
    return wrapPortal(
      <div className="ux-checkout-overlay" data-closing={closing || undefined} role="dialog" aria-modal="true" aria-label="Оформление заказа">
        <div className="ux-flow-screen">
          <div className="wrap ux-checkout-wrap">
            <div className="ux-checkout-nav end">
              <CloseButton white />
            </div>
            <div className="ux-white-card ux-empty-block" style={{ marginTop: 14 }}>
              <h1 className="ux-empty-title">Корзина пуста</h1>
              <p className="ux-empty-sub">Добавьте товары из каталога, чтобы оформить заказ</p>
              <button
                type="button"
                className="ux-primary-cta ux-empty-cta"
                onClick={() => {
                  onClose()
                  openCatalogOverlay()
                }}
              >
                Открыть каталог
              </button>
            </div>
          </div>
        </div>
      </div>,
    )
  }

  const handleSubmit = () => {
    if (submitted) return
    setSubmitted(true)
    setFrozenCart(cart)

    const order = placeOrder({
      companyId: kind === 'company' && company ? company.id : '',
      person: kind === 'person' ? { name: user.name || user.phone, phone: user.phone } : undefined,
      payMethod: kind === 'company' ? 'invoice' : pm,
      lines,
      delivery: {
        code: tariff.id,
        title: DELIVERY_COPY[tariff.kind]?.title ?? tariff.title,
        cost: quote.cost,
        address: isPickup ? SITE.warehouses[0].address : finalAddress,
        pickup: isPickup || undefined,
        payer: tariff.payer === 'us' || quote.cost === 0 ? 'us' : 'client',
        days: tariff.days,
      },
    })

    removeCartLines(new Set(activeCartLines.map((l) => lineKey(l))))
    setPendingCheckoutKeys(null)
    toast(`Заказ ${order.number} оформлен`)
    router.replace(`/account/order?id=${encodeURIComponent(order.id)}`)
  }

  return wrapPortal(
    <div className="ux-checkout-overlay" data-closing={closing || undefined} role="dialog" aria-modal="true" aria-label="Оформление заказа">
      <div className="ux-flow-screen">
        <div className="ux-progress-bar" aria-hidden="true">
          <div className="ux-progress-fill" style={{ width: `${STEP_PROGRESS[step]}%` }} />
        </div>

        {/* Шаг 1: Купить как */}
        {step === 'buyer' && (
          <div className="wrap ux-checkout-wrap">
            <div className="ux-checkout-step">
              <div className="ux-checkout-nav">
                <button type="button" className="ux-circle-btn white" aria-label="Назад" onClick={onClose}>
                  <Icon name="back" size={19} />
                </button>
                <CloseButton white />
              </div>
              <h1 className="ux-checkout-title">Купить как</h1>

              <div className="ux-buyer-list">
                <button
                  type="button"
                  className="ux-option-card"
                  onClick={() => {
                    setKind('person')
                    setSelectedCompanyId('')
                    setActiveBuyer('person')
                    setStep('delivery')
                  }}
                >
                  <span className="ux-option-ic" aria-hidden="true">
                    <Icon name="user" size={22} />
                  </span>
                  <span className="ux-option-body">
                    <b>Физическое лицо</b>
                  </span>
                  <Icon name="chev" size={17} className="ux-cat-row-chev" />
                </button>

                <button
                  type="button"
                  className="ux-option-card"
                  onClick={() => {
                    setKind('company')
                    setStep('org')
                  }}
                >
                  <span className="ux-option-ic" aria-hidden="true">
                    <Icon name="building" size={22} />
                  </span>
                  <span className="ux-option-body">
                    <b>Юридическое лицо</b>
                  </span>
                  <Icon name="chev" size={17} className="ux-cat-row-chev" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Шаг 2a: Выберите организацию */}
        {step === 'org' && (
          <div className="wrap ux-checkout-wrap">
            <div className="ux-checkout-step">
              <div className="ux-checkout-nav">
                <button type="button" className="ux-circle-btn white" aria-label="Назад" onClick={() => setStep('buyer')}>
                  <Icon name="back" size={19} />
                </button>
                <CloseButton white />
              </div>
              <h1 className="ux-checkout-title">Выберите организацию</h1>

              <div className="ux-buyer-list">
                {companies.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="ux-option-card"
                    onClick={() => {
                      setSelectedCompanyId(c.id)
                      setActiveBuyer(c.id)
                      setPicked(null)
                      setStep('delivery')
                    }}
                  >
                    <span className="ux-option-ic" aria-hidden="true">
                      <Icon name="building" size={20} />
                    </span>
                    <span className="ux-option-body">
                      <b>{companyTitle(c)}</b>
                      <span>
                        {SITE.taxIdLabel} {c.taxId}
                      </span>
                    </span>
                    <Icon name="chev" size={17} className="ux-cat-row-chev" />
                  </button>
                ))}

                <button type="button" className="ux-option-card" onClick={() => setStep('new-org')}>
                  <span className="ux-option-ic" aria-hidden="true">
                    <Icon name="plus" size={20} />
                  </span>
                  <span className="ux-option-body">
                    <b>Добавить новую</b>
                  </span>
                  <Icon name="chev" size={17} className="ux-cat-row-chev" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Шаг 2b: Добавьте организацию */}
        {step === 'new-org' && (
          <div className="wrap ux-checkout-wrap">
            <NewOrgStep
              mine={companies}
              registeredTaxIds={registeredTaxIds}
              onBack={() => setStep('org')}
              onClose={onClose}
              onPickExisting={(id) => {
                setSelectedCompanyId(id)
                setActiveBuyer(id)
                setStep('delivery')
              }}
              onAdded={(entry) => {
                const created = addCompany({
                  form: entry.form,
                  name: entry.name,
                  taxId: entry.taxId,
                  address: entry.address,
                })
                setSelectedCompanyId(created.id)
                setActiveBuyer(created.id)
                setStep('delivery')
              }}
            />
          </div>
        )}

        {/* Шаг 3: Доставка */}
        {step === 'delivery' && (
          <div className="wrap ux-checkout-wrap">
            <div className="ux-checkout-step">
              <div className="ux-checkout-nav">
                <button
                  type="button"
                  className="ux-circle-btn white"
                  aria-label="Назад"
                  onClick={() => setStep(kind === 'company' ? 'org' : 'buyer')}
                >
                  <Icon name="back" size={19} />
                </button>
                <CloseButton white />
              </div>
              <h1 className="ux-checkout-title">Доставка</h1>

              <div className="ux-buyer-list">
                {quotes.map(({ t, ok, reason, cost, byKm }) => {
                  const meta = DELIVERY_COPY[t.kind] ?? { title: t.title, sub: t.note, icon: 'truck' }
                  const isFree = cost === 0
                  const priceLabel = isFree
                    ? 'Бесплатно'
                    : byKm
                      ? `от ${formatMoney(cost)}`
                      : `≈ ${formatMoney(cost)}`
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={!ok}
                      className={`ux-option-card${!ok ? ' off' : ''}`}
                      onClick={() => {
                        setTariffId(t.id)
                        if (t.kind === 'pickup') {
                          if (kind === 'company') {
                            setPm('invoice')
                            setStep('summary')
                          } else {
                            setStep('payment')
                          }
                        } else {
                          setStep('map')
                        }
                      }}
                    >
                      <span className="ux-option-ic" aria-hidden="true">
                        <Icon name={meta.icon} size={22} />
                      </span>
                      <span className="ux-option-body">
                        <b>{meta.title}</b>
                        <span>{ok ? meta.sub : reason}</span>
                      </span>
                      {ok && (
                        <span className={`ux-option-price${isFree ? ' free' : ''}`}>
                          {priceLabel}
                        </span>
                      )}
                      {ok && <Icon name="chev" size={17} className="ux-cat-row-chev" />}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Шаг 4: Точки выдачи маршрута или полноэкранная карта */}
        {step === 'map' &&
          (isRoute ? (
            <RoutePointPicker
              ipLocation={ipLoc}
              initialPoint={routePoint}
              onBack={() => setStep('delivery')}
              onClose={onClose}
              onConfirm={(point) => {
                setRoutePoint(point)
                if (kind === 'company') {
                  setPm('invoice')
                  setStep('summary')
                } else {
                  setStep('payment')
                }
              }}
            />
          ) : isPost ? (
            <FullscreenMapPicker
              mode="post"
              fullScreen
              initialPost={postOffice}
              initialCenter={ipLoc?.inBelarus ? ipLoc.point : null}
              estimatePrice={estimateSelectedPrice}
              needsKm={Boolean(tariff?.perKm)}
              onBack={() => setStep('delivery')}
              onConfirm={(office) => {
                setPostOffice(office)
                setPm(kind === 'company' ? 'invoice' : 'cod')
                setStep('summary')
              }}
            />
          ) : (
            <FullscreenMapPicker
              mode="address"
              fullScreen
              saved={savedAddresses}
              initialValue={picked}
              initialCenter={ipLoc?.inBelarus ? ipLoc.point : null}
              estimatePrice={estimateSelectedPrice}
              needsKm={Boolean(tariff?.perKm)}
              allowSave
              onBack={() => setStep('delivery')}
              onConfirm={(nextPicked, shouldSave) => {
                setPicked(nextPicked)
                if (shouldSave) {
                  if (kind === 'company' && company) {
                    addAddress(company.id, 'Адрес доставки', nextPicked.address, nextPicked.point)
                  } else if (kind === 'person') {
                    addUserAddress(nextPicked.address, nextPicked.point)
                  }
                }
                if (kind === 'company') {
                  setPm('invoice')
                  setStep('summary')
                } else {
                  setStep('payment')
                }
              }}
            />
          ))}

        {/* Шаг 5: Способ оплаты */}
        {step === 'payment' && (
          <div className="wrap ux-checkout-wrap">
            <div className="ux-checkout-step">
              <div className="ux-checkout-nav">
                <button
                  type="button"
                  className="ux-circle-btn white"
                  aria-label="Назад"
                  onClick={() => setStep(isPickup ? 'delivery' : 'map')}
                >
                  <Icon name="back" size={19} />
                </button>
                <CloseButton white />
              </div>
              <h1 className="ux-checkout-title">Способ оплаты</h1>

              <div className="ux-buyer-list">
                {paymentOptions.map((method) => {
                  const meta = PAYMENT_COPY[method]
                  return (
                    <button
                      key={method}
                      type="button"
                      className="ux-option-card"
                      onClick={() => {
                        setPm(method)
                        setStep('summary')
                      }}
                    >
                      <span className="ux-option-ic" aria-hidden="true">
                        <Icon name={meta.icon} size={22} />
                      </span>
                      <span className="ux-option-body">
                        <b>{meta.title}</b>
                        <span>{meta.sub}</span>
                      </span>
                      <Icon name="chev" size={17} className="ux-cat-row-chev" />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Шаг 6: Итог заказа */}
        {step === 'summary' && (
          <>
            <div className="wrap ux-checkout-wrap ux-summary-wrap has-sticky-bar">
              <div className="ux-checkout-step">
                <div className="ux-checkout-nav">
                  <button
                    type="button"
                    className="ux-circle-btn white"
                    aria-label="Назад"
                    onClick={() => {
                      if (kind === 'company' || isPost) setStep(isPickup ? 'delivery' : 'map')
                      else setStep('payment')
                    }}
                  >
                    <Icon name="back" size={19} />
                  </button>
                  <CloseButton white />
                </div>
                <h1 className="ux-checkout-title">Оформление заказа</h1>

                <div className="ux-confirm-stack ux-checkout-summary-list">
                  {/* Покупатель */}
                  <div className="ux-confirm-card">
                    <div className="ux-confirm-head">
                      <span className="ux-confirm-section">Покупатель</span>
                      <button type="button" className="ux-tint-pill" onClick={() => setStep('buyer')}>
                        Изменить
                      </button>
                    </div>
                    <b className="ux-confirm-val">{company ? companyTitle(company) : 'Физическое лицо'}</b>
                    {company && (
                      <span className="ux-confirm-sub">
                        {SITE.taxIdLabel} {company.taxId}
                      </span>
                    )}
                  </div>

                  {/* Доставка */}
                  <div className="ux-confirm-card">
                    <div className="ux-confirm-head">
                      <span className="ux-confirm-section">Доставка</span>
                      <button type="button" className="ux-tint-pill" onClick={() => setStep('delivery')}>
                        Изменить
                      </button>
                    </div>
                    <b className="ux-confirm-val">{DELIVERY_COPY[tariff?.kind ?? 'pickup']?.title ?? tariff?.title}</b>
                    {finalAddress && <span className="ux-confirm-sub">{finalAddress}</span>}
                    <span className="ux-confirm-cost">{quote.cost > 0 ? formatMoney(quote.cost) : 'Бесплатно'}</span>
                  </div>

                  {/* Оплата */}
                  <div className="ux-confirm-card">
                    <div className="ux-confirm-head">
                      <span className="ux-confirm-section">Оплата</span>
                      {paymentOptions.length > 1 && (
                        <button type="button" className="ux-tint-pill" onClick={() => setStep('payment')}>
                          Изменить
                        </button>
                      )}
                    </div>
                    <b className="ux-confirm-val">{PAYMENT_COPY[kind === 'company' ? 'invoice' : pm].title}</b>
                    <span className="ux-confirm-sub">{PAYMENT_COPY[kind === 'company' ? 'invoice' : pm].sub}</span>
                  </div>

                  {/* Товары */}
                  <div className="ux-confirm-card">
                    <div className="ux-confirm-head" style={{ marginBottom: 6 }}>
                      <span className="ux-confirm-section">Товары</span>
                    </div>
                    <div className="ux-order-lines">
                      {lines.map((l) => {
                        const base = l.color ? withMarkup(l.item.p, l.markup ?? 0) : l.item.p
                        const up = unitPrice(base, l.qty, l.item.st)
                        const upFinal = contractPct ? roundMoney(up * (1 - contractPct / 100)) : up
                        const oldBase = l.item.op ? (l.color ? withMarkup(l.item.op, l.markup ?? 0) : l.item.op) : base
                        const showOld = oldBase > upFinal ? oldBase : 0
                        const lineTotal = roundMoney(upFinal * l.qty)
                        const oldLineTotal = showOld > 0 ? roundMoney(showOld * l.qty) : 0
                        const specs = [
                          l.item.dm ?? null,
                          l.item.vl ?? null,
                        ].filter(Boolean) as string[]
                        return (
                          <div key={l.item.s + (l.color ?? '')} className="ux-order-line-row">
                            <div className="ux-thumb-col">
                              <span className="ux-order-line-thumb">
                                {l.item.i ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={`/img/p/${l.item.i}-240.webp`} alt="" width={60} height={60} />
                                ) : (
                                  <Icon name="box" size={20} />
                                )}
                              </span>
                              {l.item.k && <SkuCopy sku={l.item.k} variant="under" />}
                            </div>
                            <span className="ux-order-line-info">
                              <span className="ux-order-line-top">
                                <span className="ux-price-stack">
                                  <span className="ux-order-line-prices">
                                    <b className={oldLineTotal ? 'sale' : ''}>{formatMoney(lineTotal)}</b>
                                    {oldLineTotal > 0 && <s>{formatMoney(oldLineTotal)}</s>}
                                  </span>
                                  <span className="ux-order-line-unit">
                                    {formatMoney(upFinal)} / {shortUnit(l.item.u)}
                                    {l.item.st > 1 ? ` · уп. ${fmtQty(l.item.st)} ${shortUnit(l.item.u)}` : ''}
                                  </span>
                                </span>
                                <span className="ux-order-line-qty">
                                  {l.item.st > 1 ? (
                                    <>
                                      <span>{fmtQty(Math.round(l.qty / l.item.st))} уп.</span>
                                      <small>
                                        {fmtQty(l.qty)} {shortUnit(l.item.u)}
                                      </small>
                                    </>
                                  ) : (
                                    <>
                                      {fmtQty(l.qty)} {shortUnit(l.item.u)}
                                    </>
                                  )}
                                </span>
                              </span>
                              <span className="ux-order-line-title">
                                {l.item.n}
                              </span>
                              {(l.color || specs.length > 0) && (
                                <span className="ux-prow-specs">
                                  {l.color && <ColorBadge name={l.color} hex={l.colorHex} />}
                                  {specs.map((sp, i) => (
                                    <span key={i}>{sp}</span>
                                  ))}
                                </span>
                              )}
                            </span>
                          </div>
                        )
                      })}
                    </div>

                    <div className="ux-inner-sep" />

                    <div className="ux-confirm-row first total">
                      <span>Итого</span>
                      <span>{formatMoney(total)}</span>
                    </div>
                    {totalSavings > 0 && (
                      <div className="ux-confirm-row savings">
                        <span>Скидки</span>
                        <b>−{formatMoney(totalSavings)}</b>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="ux-sticky-bar">
              <div className="wrap ux-sticky-bar-in">
                <button type="button" className="ux-primary-cta ux-split-cta" disabled={submitted} onClick={handleSubmit}>
                  <span>Оформить заказ</span>
                  <span>{formatMoney(total)}</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>,
  )
}

export function CheckoutOverlayHost() {
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const pathname = usePathname()

  useEffect(() => {
    clearTimeout(closeTimer.current)
    setOpen(false)
    setClosing(false)
  }, [pathname])

  useEffect(() => {
    const onOpen = () => {
      clearTimeout(closeTimer.current)
      setClosing(false)
      setOpen(true)
    }
    window.addEventListener(CHECKOUT_OVERLAY_EVENT, onOpen)
    return () => window.removeEventListener(CHECKOUT_OVERLAY_EVENT, onOpen)
  }, [])

  useEffect(() => () => clearTimeout(closeTimer.current), [])

  const closeSmooth = useCallback(() => {
    if (!open || closing) return
    clearTimeout(closeTimer.current)
    setClosing(true)
    closeTimer.current = setTimeout(() => {
      setOpen(false)
      setClosing(false)
    }, 135)
  }, [open, closing])

  if (!open) return null
  return <CheckoutFlow closing={closing} onClose={closeSmooth} />
}

function NewOrgStep({
  mine,
  registeredTaxIds,
  onBack,
  onClose,
  onPickExisting,
  onAdded,
}: {
  mine: Company[]
  registeredTaxIds: string[]
  onBack: () => void
  onClose: () => void
  onPickExisting: (id: string) => void
  onAdded: (entry: EgrEntry) => void
}) {
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<EgrEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [busyTaxId, setBusyTaxId] = useState('')
  const [error, setError] = useState('')

  const t = q.trim()
  const digits = /^\d+$/.test(t)
  const exact = digits && t.length === 9 ? t : ''
  const nameQ = !digits && t.length >= 2 ? t : ''

  useEffect(() => {
    if (!exact) return
    const existingMine = mine.find((m) => m.taxId === exact)
    if (existingMine) {
      onPickExisting(existingMine.id)
      return
    }
    let alive = true
    setLoading(true)
    setError('')
    void egrByTaxId(exact).then((r) => {
      if (!alive) return
      setLoading(false)
      if (!r.data) {
        setHits([])
        setError('Организация с таким УНП не найдена')
        return
      }
      setHits([r.data])
      if (!r.data.active || findCompanyByTaxId(r.data.taxId) || findInRegistry(r.data.taxId)?.onSite) {
        setError(!r.data.active ? 'Организация не действует' : 'Организация уже добавлена другим пользователем')
      }
    })
    return () => {
      alive = false
    }
  }, [exact, mine, onPickExisting])

  useEffect(() => {
    if (!nameQ) {
      if (!exact) setHits([])
      return
    }
    let alive = true
    setLoading(true)
    const timer = setTimeout(() => {
      void egrByName(nameQ).then((r) => {
        if (!alive) return
        setLoading(false)
        setHits(r.data.slice(0, 6))
      })
    }, 280)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [nameQ, exact])

  const demoList = useMemo(
    () => availableDemoCompanies(registeredTaxIds),
    [registeredTaxIds],
  )

  const pickItem = async (e: EgrEntry) => {
    if (busyTaxId) return
    const existingMine = mine.find((m) => m.taxId === e.taxId)
    if (existingMine) return onPickExisting(existingMine.id)
    if (!e.active) return setError('Организация не действует')
    if (findCompanyByTaxId(e.taxId) || findInRegistry(e.taxId)?.onSite) {
      return setError('Организация уже зарегистрирована на сайте')
    }
    setError('')
    setBusyTaxId(e.taxId)
    try {
      const addr = e.address || (await egrAddress(e.taxId))
      onAdded({ ...e, address: addr })
    } finally {
      setBusyTaxId('')
    }
  }

  return (
    <div className="ux-checkout-step ux-new-org-step">
      <div className="ux-checkout-nav">
        <button type="button" className="ux-circle-btn white" aria-label="Назад" onClick={onBack}>
          <Icon name="back" size={19} />
        </button>
        <button type="button" className="ux-circle-btn white" aria-label="Закрыть оформление" onClick={onClose}>
          <Icon name="close" size={18} />
        </button>
      </div>
      <h1 className="ux-checkout-title">Добавьте организацию</h1>

      <input
        className="ux-soft-input lg white"
        placeholder="УНП или название"
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setError('')
        }}
      />

      {loading && <p className="tiny muted">Ищем…</p>}
      {error && <p className="ux-field-err">{error}</p>}

      {hits.length > 0 ? (
        <div className="ux-buyer-list">
          {hits.map((e) => (
            <button
              key={e.taxId}
              type="button"
              className="ux-option-card"
              disabled={busyTaxId === e.taxId}
              onClick={() => void pickItem(e)}
            >
              <span className="ux-option-ic" aria-hidden="true">
                <Icon name="building" size={20} />
              </span>
              <span className="ux-option-body">
                <b>{companyTitle(e)}</b>
                <span>
                  {SITE.taxIdLabel} {e.taxId}
                </span>
              </span>
              <Icon name="chev" size={17} className="ux-cat-row-chev" />
            </button>
          ))}
        </div>
      ) : !t && demoList.length > 0 ? (
        <div className="ux-demo-picks-wrap">
          <p className="ux-demo-picks-label">Демо-варианты для быстрого выбора</p>
          <div className="ux-buyer-list">
            {demoList.map((r) => (
              <button
                key={r.taxId}
                type="button"
                className="ux-option-card"
                disabled={busyTaxId === r.taxId}
                onClick={() => void pickItem({ ...r, active: true })}
              >
                <span className="ux-option-ic" aria-hidden="true">
                  <Icon name="building" size={20} />
                </span>
                <span className="ux-option-body">
                  <b>{companyTitle(r)}</b>
                  <span>
                    {SITE.taxIdLabel} {r.taxId}
                  </span>
                </span>
                <Icon name="chev" size={17} className="ux-cat-row-chev" />
              </button>
            ))}
          </div>
        </div>
      ) : !t ? (
        <p className="tiny muted">Все готовые демо-организации уже добавлены — введите УНП или название выше.</p>
      ) : !loading && !error ? (
        <p className="tiny muted">Ничего не найдено — проверьте УНП или название.</p>
      ) : null}
    </div>
  )
}

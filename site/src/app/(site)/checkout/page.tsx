'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { Icon } from '@/components/Icon'
import type { Picked } from '@/components/MapPicker'
import { toast } from '@/components/Toaster'
import { setActiveBuyer, useAccount, useActiveBuyer, useAuth } from '@/lib/client/auth'
import { getPendingCheckoutKeys, lineKey, removeCartLines, setPendingCheckoutKeys, useCart } from '@/lib/client/cart'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { useColors, useTariffs } from '@/lib/client/cms'
import { addAddress, addCompany, addUserAddress, findCompanyByTaxId, placeOrder, priceLines } from '@/lib/client/db'
import { egrAddress, egrByName, egrByTaxId, type EgrEntry } from '@/lib/client/egr'
import { kmFromWarehouse } from '@/lib/client/geo'
import { quoteTariff } from '@/lib/cms-content'
import type { PostOffice } from '@/lib/europost'
import { companyTitle, type Company, type PayMethod } from '@/lib/model'
import { fmtQty, formatMoney, packOf, roundMoney, unitPrice, withMarkup } from '@/lib/pricing'
import { findInRegistry } from '@/lib/registry'
import { SITE } from '@/lib/site'

const FullscreenMapPicker = dynamic(
  () => import('@/components/FullscreenMapPicker').then((m) => m.FullscreenMapPicker),
  { ssr: false, loading: () => <div className="ux-fsmap-loading" /> },
)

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
  route: { title: 'Доставка по маршруту', sub: 'бесплатно, в согласованном месте вашего города', icon: 'route' },
  carrier: { title: 'Курьером', sub: 'платно, до указанного адреса', icon: 'courier' },
  post: { title: 'Европочта', sub: 'наложенным платежом до отделения', icon: 'post' },
}

const PAYMENT_COPY: Record<PayMethod, { title: string; sub: string; icon: string }> = {
  card: { title: 'При получении', sub: 'наличными или картой', icon: 'wallet' },
  erip: { title: 'По ЕРИП', sub: 'безналичный расчёт', icon: 'card' },
  cod: { title: 'Наложенный платёж', sub: 'наличными или картой', icon: 'wallet' },
  invoice: { title: 'По счёту', sub: 'безналичный расчёт', icon: 'doc' },
}

const DEMO_PICKS = ['193476520', '592847310', '291834567']

/**
 * Пошаговое оформление заказа по Figma:
 * Купить как (32:41) → [Выберите орг. (32:82) → Новая орг. (32:101)] →
 * Доставка (33:126, без Европочты для юрлиц) → Карта (33:162 / 41:293 / 41:369) →
 * Способ оплаты (41:406 / 41:457 / 41:469) → Итог (31:501) → сразу на страницу заказа (комм. 2050193290).
 */
export default function CheckoutPage() {
  const router = useRouter()
  const { ready, user } = useAuth()
  const { companies } = useAccount()
  const activeBuyer = useActiveBuyer()
  const cart = useCart()
  const idx = useCatalogIndex()
  const colors = useColors()
  const tariffs = useTariffs()
  const [km, setKm] = useState<number | null>(null)

  const [step, setStep] = useState<Step>('buyer')
  const [kind, setKind] = useState<'person' | 'company'>(activeBuyer.kind === 'company' ? 'company' : 'person')
  const [selectedCompanyId, setSelectedCompanyId] = useState(activeBuyer.company?.id ?? '')
  const [tariffId, setTariffId] = useState(tariffs[0]?.id ?? 'pickup')
  const [picked, setPicked] = useState<Picked | null>(null)
  const [postOffice, setPostOffice] = useState<PostOffice | null>(null)
  const [pm, setPm] = useState<PayMethod>('erip')

  useEffect(() => {
    if (ready && !user) router.replace('/login?next=/checkout')
  }, [ready, user, router])

  const pendingKeys = useMemo(() => getPendingCheckoutKeys(), [])
  const activeCartLines = useMemo(() => {
    if (!pendingKeys?.length) return cart
    const set = new Set(pendingKeys)
    const filtered = cart.filter((l) => set.has(lineKey(l)))
    return filtered.length ? filtered : cart
  }, [cart, pendingKeys])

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
        return { item, qty: l.q, color: color?.name, markup: color ? colors.markup : 0, check }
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
      // Комм. 2050118876: Юрлицам недоступна Европочта — просто убираем её, а не дизейблим
      .filter((t) => !(kind === 'company' && t.kind === 'post'))
      .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
  }, [tariffs, kind])

  const weightKg = priced.weight / 1000

  const quotes = useMemo(
    () =>
      visibleTariffs.map((t) => {
        const q = quoteTariff(t, weightKg, total, formatMoney, kind, km)
        return { t, ok: q.ok, reason: q.reason ?? '', cost: q.cost }
      }),
    [visibleTariffs, kind, total, weightKg, km],
  )

  const tariff = visibleTariffs.find((t) => t.id === tariffId) ?? visibleTariffs[0]
  const isPickup = tariff?.kind === 'pickup'
  const isPost = tariff?.kind === 'post'

  const deliveryPoint = useMemo(() => {
    if (isPost && postOffice) return { lat: postOffice.lat, lon: postOffice.lon }
    return picked?.point ?? null
  }, [isPost, postOffice, picked])

  useEffect(() => {
    if (!deliveryPoint) {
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
  }, [deliveryPoint])

  const quote = useMemo(() => {
    if (!tariff) return { cost: 0 }
    return quoteTariff(tariff, weightKg, total, formatMoney, kind, km)
  }, [tariff, weightKg, total, kind, km])

  const finalAddress = isPickup
    ? SITE.warehouses[0].address
    : isPost && postOffice
      ? `Отделение Европочты № ${postOffice.n}, г. ${postOffice.city}, ${postOffice.address}`
      : picked?.address ?? ''

  // Доступные способы оплаты для шага «Способ оплаты» (Figma 41:406 / 41:457 / 41:469)
  const paymentOptions: PayMethod[] = useMemo(() => {
    if (kind === 'company') return ['invoice']
    if (isPost) return ['cod']
    return ['card', 'erip']
  }, [kind, isPost])

  useEffect(() => {
    if (!paymentOptions.includes(pm)) setPm(paymentOptions[0])
  }, [paymentOptions, pm])

  if (!ready || !user || !idx) {
    return (
      <div className="ux-flow-screen">
        <div className="wrap ux-checkout-wrap">
          <div className="skeleton" style={{ height: 260, borderRadius: 20 }} />
        </div>
      </div>
    )
  }

  if (lines.length === 0) {
    return (
      <div className="ux-flow-screen">
        <div className="wrap ux-checkout-wrap">
          <div className="ux-white-card ux-empty-block">
            <h1 className="ux-empty-title">Корзина пуста</h1>
            <p className="ux-empty-sub">Добавьте товары из каталога, чтобы оформить заказ</p>
            <Link className="ux-primary-cta ux-empty-cta" href="/catalog">
              Перейти в каталог
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const handleSubmit = () => {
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
    // Комм. 2050193290: после «Оформить заказ» сразу переходим на страницу заказа
    router.replace(`/account/order?id=${encodeURIComponent(order.id)}`)
  }

  return (
    <div className="ux-flow-screen">
      <div className="ux-progress-bar" aria-hidden="true">
        <div className="ux-progress-fill" style={{ width: `${STEP_PROGRESS[step]}%` }} />
      </div>

      {/* Шаг 1: Купить как (32:41) */}
      {step === 'buyer' && (
        <div className="wrap ux-checkout-wrap">
          <div className="ux-checkout-step">
            <div className="ux-checkout-nav">
              <Link className="ux-circle-btn white" href="/cart" aria-label="Назад в корзину">
                <Icon name="back" size={19} />
              </Link>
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

      {/* Шаг 2a: Выберите организацию (32:82) */}
      {step === 'org' && (
        <div className="wrap ux-checkout-wrap">
          <div className="ux-checkout-step">
            <div className="ux-checkout-nav">
              <button type="button" className="ux-circle-btn white" aria-label="Назад" onClick={() => setStep('buyer')}>
                <Icon name="back" size={19} />
              </button>
            </div>
            <h1 className="ux-checkout-title">Выберите организацию</h1>

            <div className="ux-buyer-list">
              <button type="button" className="ux-option-card add" onClick={() => setStep('new-org')}>
                <span className="ux-option-ic accent" aria-hidden="true">
                  <Icon name="plus" size={22} />
                </span>
                <span className="ux-option-body">
                  <b>Добавить новую</b>
                </span>
                <Icon name="chev" size={17} className="ux-cat-row-chev" />
              </button>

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
            </div>
          </div>
        </div>
      )}

      {/* Шаг 2b: Добавьте организацию (32:101) */}
      {step === 'new-org' && (
        <div className="wrap ux-checkout-wrap">
          <NewOrgStep
            mine={companies}
            onBack={() => setStep('org')}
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

      {/* Шаг 3: Доставка (33:126) */}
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
            </div>
            <h1 className="ux-checkout-title">Доставка</h1>

            <div className="ux-buyer-list">
              {quotes.map(({ t, ok, reason }) => {
                const meta = DELIVERY_COPY[t.kind] ?? { title: t.title, sub: t.note, icon: 'truck' }
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={!ok}
                    className={`ux-option-card${!ok ? ' off' : ''}`}
                    onClick={() => {
                      setTariffId(t.id)
                      if (t.kind === 'pickup') setStep('payment')
                      else setStep('map')
                    }}
                  >
                    <span className="ux-option-ic" aria-hidden="true">
                      <Icon name={meta.icon} size={22} />
                    </span>
                    <span className="ux-option-body">
                      <b>{meta.title}</b>
                      <span>{ok ? meta.sub : reason}</span>
                    </span>
                    {ok && <Icon name="chev" size={17} className="ux-cat-row-chev" />}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Шаг 4: Полноэкранная карта (33:162, 41:293, 41:369) */}
      {step === 'map' &&
        (isPost ? (
          <FullscreenMapPicker
            mode="post"
            initialPost={postOffice}
            onBack={() => setStep('delivery')}
            onConfirm={(office) => {
              setPostOffice(office)
              setStep('payment')
            }}
          />
        ) : (
          <FullscreenMapPicker
            mode="address"
            saved={savedAddresses}
            initialValue={picked}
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
              setStep('payment')
            }}
          />
        ))}

      {/* Шаг 5: Способ оплаты (41:406 / 41:457 / 41:469) */}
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

      {/* Шаг 6: Итог заказа (Figma 31:501) */}
      {step === 'summary' && (
        <>
          <div className="ux-appbar">
            <div className="wrap ux-appbar-in">
              <button type="button" className="ux-circle-btn" aria-label="Назад" onClick={() => setStep('payment')}>
                <Icon name="back" size={19} />
              </button>
              <h1 className="ux-appbar-title">Оформление заказа</h1>
              <span className="ux-tool-spacer" />
            </div>
          </div>

          <div className="wrap ux-checkout-wrap ux-summary-wrap has-sticky-bar">
            <div className="ux-confirm-stack">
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
                  <button type="button" className="ux-tint-pill" onClick={() => setStep('payment')}>
                    Изменить
                  </button>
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
                    const pack = packOf(l.item.st)
                    const specs = [
                      l.item.dm ?? null,
                      l.item.vl ?? null,
                      pack > 1 ? `${fmtQty(pack)} ${l.item.u}. в ${l.item.o === 1 ? 'коробке' : 'уп.'}` : null,
                    ].filter(Boolean) as string[]
                    return (
                      <div key={l.item.s + (l.color ?? '')} className="ux-order-line-row">
                        <span className="ux-order-line-thumb">
                          {l.item.i ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={`/img/p/${l.item.i}-240.webp`} alt="" width={60} height={60} />
                          ) : (
                            <Icon name="box" size={20} />
                          )}
                        </span>
                        <span className="ux-order-line-info">
                          <span className="ux-order-line-top">
                            <span className="ux-order-line-prices">
                              <b className={oldLineTotal ? 'sale' : ''}>{formatMoney(lineTotal)}</b>
                              {oldLineTotal > 0 && <s>{formatMoney(oldLineTotal)}</s>}
                            </span>
                            <span className="ux-order-line-qty">
                              {fmtQty(l.qty)} {l.item.u}.
                            </span>
                          </span>
                          <span className="ux-order-line-title">
                            {l.item.n}
                            {l.color ? ` · ${l.color}` : ''}
                          </span>
                          {specs.length > 0 && (
                            <span className="ux-prow-specs">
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

                {/* Итого и скидки в той же секции через внутреннюю линию */}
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

          <div className="ux-sticky-bar">
            <div className="wrap ux-sticky-bar-in">
              <button type="button" className="ux-primary-cta ux-split-cta" onClick={handleSubmit}>
                <span>Оформить заказ</span>
                <span>{formatMoney(total)}</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function NewOrgStep({
  mine,
  onBack,
  onPickExisting,
  onAdded,
}: {
  mine: Company[]
  onBack: () => void
  onPickExisting: (id: string) => void
  onAdded: (entry: EgrEntry) => void
}) {
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<EgrEntry[]>([])
  const [selected, setSelected] = useState<EgrEntry | null>(null)
  const [loading, setLoading] = useState(false)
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
        setSelected(null)
        setError('Организация с таким УНП не найдена')
        return
      }
      setHits([r.data])
      if (r.data.active && !findCompanyByTaxId(r.data.taxId) && !findInRegistry(r.data.taxId)?.onSite) {
        setSelected(r.data)
      } else {
        setSelected(null)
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
    () =>
      DEMO_PICKS.map((id) => findInRegistry(id)).filter((r): r is NonNullable<typeof r> => !!r && !r.state && !r.onSite),
    [],
  )

  const pickItem = async (e: EgrEntry) => {
    const existingMine = mine.find((m) => m.taxId === e.taxId)
    if (existingMine) return onPickExisting(existingMine.id)
    if (!e.active) return setError('Организация не действует')
    if (findCompanyByTaxId(e.taxId) || findInRegistry(e.taxId)?.onSite) {
      return setError('Организация уже зарегистрирована на сайте')
    }
    setError('')
    const addr = e.address || (await egrAddress(e.taxId))
    setSelected({ ...e, address: addr })
  }

  return (
    <div className="ux-checkout-step ux-new-org-step">
      <div className="ux-checkout-nav">
        <button type="button" className="ux-circle-btn white" aria-label="Назад" onClick={onBack}>
          <Icon name="back" size={19} />
        </button>
      </div>
      <h1 className="ux-checkout-title">Добавьте организацию</h1>

      <input
        className="ux-soft-input lg white"
        placeholder="УНП или название"
        value={q}
        autoFocus
        onChange={(e) => {
          setQ(e.target.value)
          setSelected(null)
          setError('')
        }}
      />

      {loading && <p className="tiny muted">Ищем…</p>}
      {error && <p className="ux-field-err">{error}</p>}

      {selected ? (
        <div className="ux-option-card selected">
          <span className="ux-option-ic accent" aria-hidden="true">
            <Icon name="building" size={20} />
          </span>
          <span className="ux-option-body">
            <b>{companyTitle(selected)}</b>
            <span>
              {SITE.taxIdLabel} {selected.taxId}
            </span>
          </span>
          <span className="ux-picked-check" aria-hidden="true">
            <Icon name="check" size={16} />
          </span>
        </div>
      ) : hits.length > 0 ? (
        <div className="ux-buyer-list">
          {hits.map((e) => (
            <button key={e.taxId} type="button" className="ux-option-card" onClick={() => void pickItem(e)}>
              <span className="ux-option-ic" aria-hidden="true">
                <Icon name="building" size={20} />
              </span>
              <span className="ux-option-body">
                <b>{companyTitle(e)}</b>
                <span>
                  {SITE.taxIdLabel} {e.taxId}
                </span>
              </span>
            </button>
          ))}
        </div>
      ) : !t && demoList.length > 0 ? (
        <div className="ux-buyer-list">
          {demoList.map((r) => (
            <button key={r.taxId} type="button" className="ux-option-card" onClick={() => setSelected({ ...r, active: true })}>
              <span className="ux-option-ic" aria-hidden="true">
                <Icon name="building" size={20} />
              </span>
              <span className="ux-option-body">
                <b>{companyTitle(r)}</b>
                <span>
                  {SITE.taxIdLabel} {r.taxId}
                </span>
              </span>
            </button>
          ))}
        </div>
      ) : null}

      <div className="ux-sticky-bar">
        <div className="wrap ux-sticky-bar-in">
          <button
            type="button"
            className="ux-primary-cta"
            disabled={!selected}
            onClick={() => selected && onAdded(selected)}
          >
            Добавить
          </button>
        </div>
      </div>
    </div>
  )
}

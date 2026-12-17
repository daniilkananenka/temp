'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { PAGE_HREF, quoteTariff, type PageKey, type Tariff } from '@/lib/cms-content'
import { useActiveBuyer, useAuth } from '@/lib/client/auth'
import { useCart } from '@/lib/client/cart'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { useContacts, usePage, useTariffs } from '@/lib/client/cms'
import { kmFromWarehouse } from '@/lib/client/geo'
import type { PostOffice } from '@/lib/europost'
import { formatMoney, tierDiscount } from '@/lib/pricing'
import { FullscreenMapPicker } from '../FullscreenMapPicker'
import { Icon } from '../Icon'
import type { Picked } from '../MapPicker'
import { RichText } from './RichText'

function Shell({ k, aside, children }: { k: PageKey; aside?: React.ReactNode; children?: React.ReactNode }) {
  const page = usePage(k)
  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        <span>{page.title}</span>
      </nav>
      <div className="section" style={{ paddingTop: 16 }}>
        <h1 className="page-title">{page.title}</h1>
        {page.lead && <p className="muted lead-sm">{page.lead}</p>}
        <div className="info-grid">
          <div className="prose">
            {children}
            {page.sections.map((s) => (
              <section key={s.id}>
                {s.title && <h2>{s.title}</h2>}
                <RichText text={s.text} />
              </section>
            ))}
          </div>
          <div className="stack">{aside}</div>
        </div>
      </div>
    </div>
  )
}

/** Цена способа доставки словами — используется в админке тарифов */
export function tariffPrice(t: Tariff) {
  if (t.kind === 'pickup') return 'бесплатно'
  if (t.payer === 'us') return t.minSum ? `бесплатно, за наш счёт · заказ от ${formatMoney(t.minSum, 0)}` : 'бесплатно, за наш счёт'
  const parts = [`${formatMoney(t.base)} + ${formatMoney(t.perKg)} за кг${t.perKm ? ` + ${formatMoney(t.perKm)} за км от Гродно` : ''}`]
  if (t.freeFrom) parts.push(`бесплатно от ${formatMoney(t.freeFrom, 0)}`)
  if (t.maxKg) parts.push(`до ${t.maxKg} кг`)
  return parts.join(' · ')
}

/**
 * Страница «Доставка» (Figma 59:1143 и 59:1201, комм. 2050710208):
 * 4 чистые WB-секции: Самовывоз, Доставка по маршруту, Курьером, Европочта.
 * По кнопке «Рассчитать цену» открывается полноэкранная карта (как в оформлении, но без галочки сохранения).
 */
export function DeliveryPage() {
  const router = useRouter()
  const tariffs = useTariffs().filter((t) => t.on)
  const contacts = useContacts()
  const { user } = useAuth()
  const buyer = useActiveBuyer()
  const savedAddresses = buyer.kind === 'company' ? buyer.company.addresses : user?.addresses ?? []
  const cart = useCart()
  const idx = useCatalogIndex(cart.length > 0)

  const [mapMode, setMapMode] = useState<'carrier' | 'post' | null>(null)
  const [courierPick, setCourierPick] = useState<Picked | null>(null)
  const [courierKm, setCourierKm] = useState<number | null>(null)
  const [courierBusy, setCourierBusy] = useState(false)

  const [postPick, setPostPick] = useState<PostOffice | null>(null)
  const [postKm, setPostKm] = useState<number | null>(null)
  const [postBusy, setPostBusy] = useState(false)

  const carrierTariff = useMemo(() => tariffs.find((t) => t.kind === 'carrier'), [tariffs])
  const postTariff = useMemo(() => tariffs.find((t) => t.kind === 'post'), [tariffs])

  // Вес и сумма: если в корзине есть товары — считаем по ним; иначе берём ориентировочный заказ 20 кг
  const basis = useMemo(() => {
    if (cart.length > 0 && idx) {
      let weight = 0
      let sum = 0
      for (const row of cart) {
        const item = idx.get(row.s)
        if (!item) continue
        const disc = tierDiscount(row.q, item.m)
        const unit = item.p * (1 - disc / 100)
        weight += item.w * row.q
        sum += unit * row.q
      }
      if (weight > 0 || sum > 0) {
        return { weight: Math.max(1, weight), sum, fromCart: true }
      }
    }
    return { weight: 20, sum: 200, fromCart: false }
  }, [cart, idx])

  useEffect(() => {
    if (!courierPick) return
    let alive = true
    setCourierBusy(true)
    void kmFromWarehouse(courierPick.point)
      .then((km) => {
        if (alive) setCourierKm(km)
      })
      .finally(() => {
        if (alive) setCourierBusy(false)
      })
    return () => {
      alive = false
    }
  }, [courierPick])

  useEffect(() => {
    if (!postPick) return
    let alive = true
    setPostBusy(true)
    void kmFromWarehouse({ lat: postPick.lat, lon: postPick.lon })
      .then((km) => {
        if (alive) setPostKm(km)
      })
      .finally(() => {
        if (alive) setPostBusy(false)
      })
    return () => {
      alive = false
    }
  }, [postPick])

  const courierQuote = useMemo(() => {
    if (!courierPick || !carrierTariff) return null
    return quoteTariff(carrierTariff, basis.weight, basis.sum, formatMoney, 'person', courierKm)
  }, [courierPick, carrierTariff, basis, courierKm])

  const postQuote = useMemo(() => {
    if (!postPick || !postTariff) return null
    return quoteTariff(postTariff, basis.weight, basis.sum, formatMoney, 'person', postKm)
  }, [postPick, postTariff, basis, postKm])

  const goBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) router.back()
    else router.push('/')
  }

  return (
    <div className="ux-app-page ux-delivery-page">
      <header className="ux-appbar">
        <div className="ux-appbar-in">
          <button type="button" className="ux-circle-btn" aria-label="Назад" onClick={goBack}>
            <Icon name="back" size={18} />
          </button>
          <h1 className="ux-appbar-title">Доставка</h1>
          <span className="ux-appbar-spacer" aria-hidden="true" />
        </div>
      </header>

      <div className="wrap ux-micro-wrap ux-sheet-stack">
        {/* 1. Самовывоз */}
        <section className="ux-sheet-card ux-deliv-sec">
          <h2 className="ux-deliv-title">Самовывоз</h2>
          <p className="ux-deliv-sub">в Гродно</p>
          <div className="ux-deliv-meta">
            <span className="ux-deliv-meta-k">Адрес склада</span>
            <span className="ux-deliv-meta-v">{contacts.address}</span>
          </div>
        </section>

        {/* 2. Доставка по маршруту */}
        <section className="ux-sheet-card ux-deliv-sec">
          <h2 className="ux-deliv-title">Доставка по маршруту</h2>
          <p className="ux-deliv-sub">Заказ забираете в согласованном месте вашего города, по маршруту нашей машины</p>
          <div className="ux-deliv-free">Бесплатно</div>
        </section>

        {/* 3. Курьером */}
        <section className="ux-sheet-card ux-deliv-sec">
          <div className="ux-deliv-head">
            <div className="ux-deliv-head-copy">
              <h2 className="ux-deliv-title">Курьером</h2>
              <p className="ux-deliv-sub">до указанного адреса</p>
            </div>
            <button type="button" className="ux-deliv-btn" onClick={() => setMapMode('carrier')}>
              Рассчитать цену
            </button>
          </div>

          {courierPick && (
            <div className="ux-deliv-result">
              <div className="ux-deliv-picked">
                <Icon name="pin" size={18} className="ux-deliv-pin" />
                <span>{courierPick.address}</span>
              </div>
              <div className="ux-deliv-sep" />
              <div className="ux-deliv-cost-row">
                {courierBusy ? (
                  <span className="ux-deliv-calc-wait">Считаем стоимость…</span>
                ) : courierQuote?.ok ? (
                  <>
                    <span className="ux-deliv-cost-label">
                      Стоимость{courierKm != null ? ` (${courierKm} км от Гродно)` : ''}
                    </span>
                    <b className="ux-deliv-price">{courierQuote.cost ? formatMoney(courierQuote.cost) : 'Бесплатно'}</b>
                  </>
                ) : courierQuote?.reason ? (
                  <span className="ux-deliv-reason">{courierQuote.reason}</span>
                ) : null}
              </div>
            </div>
          )}
        </section>

        {/* 4. Европочта */}
        <section className="ux-sheet-card ux-deliv-sec">
          <div className="ux-deliv-head">
            <div className="ux-deliv-head-copy">
              <h2 className="ux-deliv-title">Европочта</h2>
              <p className="ux-deliv-sub">до ближайшего отделения</p>
            </div>
            <button type="button" className="ux-deliv-btn" onClick={() => setMapMode('post')}>
              Рассчитать цену
            </button>
          </div>

          {postPick && (
            <div className="ux-deliv-result">
              <div className="ux-deliv-picked">
                <Icon name="pin" size={18} className="ux-deliv-pin" />
                <span>
                  г. {postPick.city}, {postPick.address} (отд. № {postPick.n})
                </span>
              </div>
              <div className="ux-deliv-sep" />
              <div className="ux-deliv-cost-row">
                {postBusy ? (
                  <span className="ux-deliv-calc-wait">Считаем стоимость…</span>
                ) : postQuote?.ok ? (
                  <>
                    <span className="ux-deliv-cost-label">
                      {basis.fromCart ? `Стоимость (≈ ${Math.round(basis.weight).toLocaleString('ru-RU')} кг)` : 'Ориентировочно (20 кг)'}
                    </span>
                    <b className="ux-deliv-price">{postQuote.cost ? formatMoney(postQuote.cost) : 'Бесплатно'}</b>
                  </>
                ) : postQuote?.reason ? (
                  <span className="ux-deliv-reason">{postQuote.reason}</span>
                ) : null}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Полноэкранная карта выбора адреса (без галочки сохранения, комм. 2050710208) */}
      {mapMode === 'carrier' && (
        <FullscreenMapPicker
          mode="address"
          saved={savedAddresses}
          initialValue={courierPick}
          allowSave={false}
          onBack={() => setMapMode(null)}
          onConfirm={(picked) => {
            setCourierPick(picked)
            setMapMode(null)
          }}
        />
      )}

      {/* Полноэкранная карта выбора отделения Европочты */}
      {mapMode === 'post' && (
        <FullscreenMapPicker
          mode="post"
          initialPost={postPick}
          onBack={() => setMapMode(null)}
          onConfirm={(office) => {
            setPostPick(office)
            setMapMode(null)
          }}
        />
      )}
    </div>
  )
}

export function PaymentPage() {
  return (
    <Shell
      k="payment"
      aside={
        <div className="panel">
          <h3>Счёт и ЕРИП</h3>
          <p className="small">Счёт на товар из наличия формируется автоматически сразу после заказа и приходит в личный кабинет.</p>
          <p className="small">ЕРИП: «E-POS — оплата товаров и услуг», номер счёта — в кабинете.</p>
          <Link className="link small" href={PAGE_HREF.delivery}>
            Доставка оплачивается отдельно →
          </Link>
        </div>
      }
    />
  )
}

export function HowPage() {
  const page = usePage('how')
  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        <span>{page.title}</span>
      </nav>
      <div className="section" style={{ paddingTop: 16 }}>
        <h1 className="page-title">{page.title}</h1>
        {page.lead && <p className="muted lead-sm">{page.lead}</p>}
        <ol className="how-steps">
          {page.sections.map((s) => (
            <li key={s.id}>
              <h2>{s.title}</h2>
              <div className="prose small">
                <RichText text={s.text} />
              </div>
            </li>
          ))}
        </ol>
        <div className="row" style={{ marginTop: 24 }}>
          <Link className="btn btn-primary btn-lg" href="/catalog">
            Открыть каталог
          </Link>
        </div>
      </div>
    </div>
  )
}

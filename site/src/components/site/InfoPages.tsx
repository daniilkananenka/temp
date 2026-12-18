'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { PAGE_HREF, quoteTariff, type PageKey, type Tariff } from '@/lib/cms-content'
import { useActiveBuyer, useAuth } from '@/lib/client/auth'
import { useCart } from '@/lib/client/cart'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { usePage, useTariffs } from '@/lib/client/cms'
import { kmFromWarehouse } from '@/lib/client/geo'
import { formatMoney, tierDiscount } from '@/lib/pricing'
import { FullscreenMapPicker } from '../FullscreenMapPicker'
import { openCatalogOverlay } from '../CatalogOverlay'
import { Icon } from '../Icon'
import type { Picked } from '../MapPicker'
import { toast } from '../Toaster'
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

const WAREHOUSE_ADDRESS = 'г. Гродно, ул. Горького, 91'

/**
 * Страница «Доставка»:
 * лаконичная единая страница с выбором адреса и описанием способов доставки.
 */
export function DeliveryPage() {
  const tariffs = useTariffs().filter((t) => t.on)
  const { user } = useAuth()
  const buyer = useActiveBuyer()
  const savedAddresses = buyer.kind === 'company' ? buyer.company.addresses : user?.addresses ?? []
  const cart = useCart()
  const idx = useCatalogIndex(cart.length > 0)

  const [mapOpen, setMapOpen] = useState(false)
  const [picked, setPicked] = useState<Picked | null>(null)
  const [km, setKm] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)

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
        return { weight: Math.max(1, weight), sum }
      }
    }
    return { weight: 20, sum: 200 }
  }, [cart, idx])

  useEffect(() => {
    if (!picked) {
      setKm(null)
      return
    }
    let alive = true
    setBusy(true)
    void kmFromWarehouse(picked.point)
      .then((d) => {
        if (alive) setKm(d)
      })
      .finally(() => {
        if (alive) setBusy(false)
      })
    return () => {
      alive = false
    }
  }, [picked])

  const carrierQuote = useMemo(() => {
    if (!picked || !carrierTariff) return null
    return quoteTariff(carrierTariff, basis.weight, basis.sum, formatMoney, 'person', km)
  }, [picked, carrierTariff, basis, km])

  const postQuote = useMemo(() => {
    if (!picked || !postTariff) return null
    return quoteTariff(postTariff, basis.weight, basis.sum, formatMoney, 'person', km)
  }, [picked, postTariff, basis, km])

  const copyAddress = () => {
    const done = () => toast({ text: 'Адрес скопирован', key: 'deliv-addr' })
    const fallback = () => {
      try {
        const ta = document.createElement('textarea')
        ta.value = WAREHOUSE_ADDRESS
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        const ok = document.execCommand('copy')
        document.body.removeChild(ta)
        if (ok) return done()
      } catch {}
      toast({ text: WAREHOUSE_ADDRESS, key: 'deliv-addr' })
    }
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      void navigator.clipboard.writeText(WAREHOUSE_ADDRESS).then(done, fallback)
    } else {
      fallback()
    }
  }

  return (
    <div className="ux-app-page ux-delivery-page">
      <header className="ux-appbar">
        <div className="ux-appbar-in">
          <h1 className="ux-appbar-title left">Доставка</h1>
        </div>
      </header>

      <div className="wrap ux-micro-wrap ux-sheet-stack ux-deliv-stack">
        {/* Вступление + единый выбор адреса */}
        <section className="ux-sheet-card ux-deliv-intro">
            <p className="ux-deliv-lead">Доставляем заказы в любую точку Беларуси</p>
            <p className="ux-deliv-prompt">Для расчёта ориентировочной стоимости укажите адрес</p>

            {picked ? (
              <div className="ux-deliv-addr-bar">
                <span className="ux-deliv-addr-ic" aria-hidden="true">
                  <Icon name="pin" size={17} />
                </span>
                <span className="ux-deliv-addr-text">
                  <b>{picked.address}</b>
                  {busy ? ' · считаем расстояние…' : km != null ? ` · ${km} км от Гродно` : ''}
                </span>
                <button type="button" className="ux-deliv-addr-edit" onClick={() => setMapOpen(true)}>
                  Изменить
                </button>
                <button
                  type="button"
                  className="ux-deliv-addr-clear"
                  aria-label="Сбросить адрес"
                  onClick={() => setPicked(null)}
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            ) : (
              <button type="button" className="ux-deliv-pick-btn" onClick={() => setMapOpen(true)}>
                <Icon name="pin" size={17} />
                <span>Указать адрес</span>
                <Icon name="chev" size={16} className="ux-deliv-pick-chev" />
              </button>
            )}
        </section>

        {/* Список вариантов */}
        <section className="ux-sheet-card ux-deliv-flow">
            <section className="ux-deliv-opt">
              <div className="ux-deliv-opt-head">
                <h2 className="ux-deliv-opt-title">Самовывоз со склада в Гродно</h2>
                <span className="ux-deliv-opt-val free">Бесплатно</span>
              </div>
              <p className="ux-deliv-opt-text">
                Заказ можно забрать самостоятельно по адресу{' '}
                <button
                  type="button"
                  className="ux-deliv-copy-addr"
                  onClick={copyAddress}
                  title="Нажмите, чтобы скопировать адрес"
                >
                  <span>{WAREHOUSE_ADDRESS}</span>
                  <Icon name="copy" size={13} />
                </button>
              </p>
            </section>

            <section className="ux-deliv-opt">
              <div className="ux-deliv-opt-head">
                <h2 className="ux-deliv-opt-title">Доставка Amina по маршруту</h2>
                <span className="ux-deliv-opt-val free">Бесплатно</span>
              </div>
              <p className="ux-deliv-opt-text">
                Доставляем товары в ваш город. Заранее согласуем с вами день и место, где можно будет забрать заказ
              </p>
            </section>

            {carrierTariff && (
              <section className="ux-deliv-opt">
                <div className="ux-deliv-opt-head">
                  <h2 className="ux-deliv-opt-title">Курьером</h2>
                  {picked ? (
                    busy ? (
                      <span className="ux-deliv-opt-val wait">Считаем…</span>
                    ) : carrierQuote?.ok ? (
                      <span className="ux-deliv-opt-val">
                        {carrierQuote.cost ? `≈ ${formatMoney(carrierQuote.cost)}` : 'Бесплатно'}
                      </span>
                    ) : carrierQuote?.reason ? (
                      <span className="ux-deliv-opt-val warn">{carrierQuote.reason}</span>
                    ) : null
                  ) : (
                    <span className="ux-deliv-opt-val hint">от {formatMoney(carrierTariff.base)}</span>
                  )}
                </div>
                <p className="ux-deliv-opt-text">
                  Доставка Автолайт Экспресс до указанного адреса. Не входит в стоимость заказа и оплачивается отдельно при получении заказа
                </p>
              </section>
            )}

            {postTariff && (
              <section className="ux-deliv-opt">
                <div className="ux-deliv-opt-head">
                  <h2 className="ux-deliv-opt-title">Европочта</h2>
                  {picked ? (
                    postQuote?.ok ? (
                      <span className="ux-deliv-opt-val">
                        {postQuote.cost ? `≈ ${formatMoney(postQuote.cost)}` : 'Бесплатно'}
                      </span>
                    ) : postQuote?.reason ? (
                      <span className="ux-deliv-opt-val warn">{postQuote.reason}</span>
                    ) : null
                  ) : (
                    <span className="ux-deliv-opt-val hint">от {formatMoney(postTariff.base)}</span>
                  )}
                </div>
                <p className="ux-deliv-opt-text">
                  Отправим заказ в ближайшее отделение. Оплата заказа производится наложенным платежом при получении
                </p>
              </section>
            )}
        </section>
      </div>

      {/* Полноэкранная карта выбора адреса (без галочки сохранения) */}
      {mapOpen && (
        <FullscreenMapPicker
          mode="address"
          saved={savedAddresses}
          initialValue={picked}
          allowSave={false}
          onBack={() => setMapOpen(false)}
          onConfirm={(next) => {
            setPicked(next)
            setMapOpen(false)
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
          <button type="button" className="btn btn-primary btn-lg" onClick={openCatalogOverlay}>
            Открыть каталог
          </button>
        </div>
      </div>
    </div>
  )
}

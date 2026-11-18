'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { PAGE_HREF, quoteTariff, TARIFF_KIND, type PageKey, type Tariff } from '@/lib/cms-content'
import { useContacts, usePage, useTariffs } from '@/lib/client/cms'
import { kmFromWarehouse } from '@/lib/client/geo'
import { nearestPostOffice } from '@/lib/europost'
import { formatMoney } from '@/lib/pricing'
import { Icon } from '../Icon'
import { MapPicker, type Picked } from '../MapPicker'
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

/** Цена способа доставки словами — как на странице доставки, так и в CMS */
export function tariffPrice(t: Tariff) {
  if (t.kind === 'pickup') return 'бесплатно'
  if (t.payer === 'us') return t.minSum ? `бесплатно, за наш счёт · заказ от ${formatMoney(t.minSum, 0)}` : 'бесплатно, за наш счёт'
  const parts = [`${formatMoney(t.base)} + ${formatMoney(t.perKg)} за кг${t.perKm ? ` + ${formatMoney(t.perKm)} за км от Гродно` : ''}`]
  if (t.freeFrom) parts.push(`бесплатно от ${formatMoney(t.freeFrom, 0)}`)
  if (t.maxKg) parts.push(`до ${t.maxKg} кг`)
  return parts.join(' · ')
}

/** Мини-калькулятор доставки: вес, сумма и место на карте → все способы с ценой и сроком, как на шаге «Получение» */
function DeliveryCalc({ tariffs }: { tariffs: Tariff[] }) {
  const [kg, setKg] = useState('40')
  const [sum, setSum] = useState('350')
  const [picked, setPicked] = useState<Picked | null>(null)
  const [km, setKm] = useState<number | null>(null)
  const byDistance = tariffs.some((t) => t.perKm > 0 || t.kind === 'post')
  const bySum = tariffs.some((t) => t.freeFrom > 0 || t.minSum > 0)
  useEffect(() => {
    if (!picked) return
    let alive = true
    void kmFromWarehouse(picked.point).then((d) => alive && setKm(d))
    return () => {
      alive = false
    }
  }, [picked])
  const n = (v: string) => Math.max(0, Number(v.replace(',', '.')) || 0)
  const quotes = tariffs.map((t) => quoteTariff(t, n(kg), n(sum), formatMoney, 'person', km))
  const nearest = picked ? nearestPostOffice(picked.point.lat, picked.point.lon) : null
  return (
    <div className="panel stack">
      <h3>Рассчитать доставку</h3>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="dc-kg">Вес заказа, кг</label>
          <input className="input mono" id="dc-kg" inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} />
        </div>
        {/* Сумма влияет только на «бесплатно от» и «заказ от» — без таких условий поле не показываем */}
        {bySum && (
          <div className="field">
            <label htmlFor="dc-sum">Сумма товаров, р.</label>
            <input className="input mono" id="dc-sum" inputMode="decimal" value={sum} onChange={(e) => setSum(e.target.value)} />
          </div>
        )}
      </div>
      {byDistance && (
        <div className="field">
          <span className="label">Куда везти {km != null && <span className="dim">· {km} км от склада</span>}</span>
          <MapPicker value={picked} onChange={setPicked} />
        </div>
      )}
      <ul className="dc-list">
        {quotes.map((q) => (
          <li key={q.t.id} className={q.ok ? '' : 'off'}>
            <span>
              <b>{q.t.title}</b>
              <span className="tiny dim block">{q.ok ? q.t.days : q.reason}</span>
              {/* Европочта — до отделения: показываем ближайшее к выбранному месту */}
              {q.ok && q.t.kind === 'post' && (
                <span className="tiny dim block">
                  {nearest ? (
                    <>
                      ближайшее отделение № {nearest.p.n} · {nearest.km < 1 ? 'меньше 1 км' : `${String(nearest.km).replace('.', ',')} км`}
                      <span className="block">
                        г. {nearest.p.city}, {nearest.p.address}
                      </span>
                    </>
                  ) : (
                    'до отделения · отметьте место — покажем ближайшее'
                  )}
                </span>
              )}
            </span>
            <span className="mono">{!q.ok ? '—' : !q.cost ? 'бесплатно' : q.byKm ? `от ${formatMoney(q.cost)}` : `≈ ${formatMoney(q.cost)}`}</span>
          </li>
        ))}
      </ul>
      <p className="tiny dim">Вес заказа сайт считает сам — в корзине и при оформлении. {byDistance ? 'Цена курьера зависит от расстояния до склада в Гродно' : ''}</p>
    </div>
  )
}

export function DeliveryPage() {
  const tariffs = useTariffs().filter((t) => t.on)
  const c = useContacts()
  return (
    <Shell
      k="delivery"
      aside={
        <>
          <DeliveryCalc tariffs={tariffs} />
          <div className="panel">
            <h3>Склад и самовывоз</h3>
            <div className="iline small"><Icon name="pin" size={13} /><span>{c.address}</span></div>
            <div className="iline small muted"><Icon name="clock" size={13} /><span>{c.hours}</span></div>
            {c.mapUrl && (
              <a className="link small" href={c.mapUrl} target="_blank" rel="noopener noreferrer">
                Проложить маршрут →
              </a>
            )}
          </div>
        </>
      }
    >
      <h2>Способы получения</h2>
      <div className="tariffs">
        {tariffs.map((t) => (
          <div key={t.id} className="tariff">
            <span className="feature-ic">
              <Icon name={t.kind === 'pickup' ? 'pin' : t.kind === 'post' ? 'mail' : 'truck'} size={18} />
            </span>
            <div>
              <h3>{t.title}</h3>
              {!t.title.startsWith(TARIFF_KIND[t.kind]) && <p className="tiny dim">{TARIFF_KIND[t.kind]}</p>}
              <p className="small">{t.note}</p>
              <p className="small">
                <b>{tariffPrice(t)}</b> · {t.days}
                {t.cod === 'yes' && ' · можно оплатить при получении'}
                {t.cod === 'only' && ' · оплата только наложенным платежом'}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Shell>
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
          <Link className="btn btn-ghost btn-lg" href="/quick-order" prefetch={false}>
            Быстрый заказ по артикулам
          </Link>
        </div>
      </div>
    </div>
  )
}

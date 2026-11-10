'use client'

import React, { useActionState, useState } from 'react'
import { placeOrderAction, type FormState } from '@/app/(frontend)/actions'

type Currency = { symbol: string; digits: number }
type Delivery = { code: string; title: string; note?: string | null; cost: number }
type Props = {
  deliveries: Delivery[]
  payments: { title: string; note?: string | null }[]
  currency: Currency
  subtotal: number
  discount: number
  discountPct: number
  missing: boolean
  managerLimit: number
  isCustomer: boolean
  prefill: { company?: string; unp?: string; contactName?: string; phone?: string; email?: string }
}
const money = (v: number, c: Currency) => `${v.toLocaleString('ru-RU', { minimumFractionDigits: c.digits, maximumFractionDigits: c.digits })} ${c.symbol}`

export function CheckoutForm(p: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(placeOrderAction, undefined)
  const [buyer, setBuyer] = useState<'legal' | 'person'>('legal')
  const [delivery, setDelivery] = useState(p.deliveries[0]?.code)
  const [reqDisc, setReqDisc] = useState('')
  const dCost = p.deliveries.find((d) => d.code === delivery)?.cost ?? 0
  const req = Math.max(0, Math.min(30, Number(reqDisc) || 0))
  const extra = req > 0 && req <= p.managerLimit ? (p.subtotal * req) / 100 : 0
  const total = p.subtotal - p.discount - extra + dCost

  return (
    <form action={action} className="cart">
      <div className="stack" style={{ gap: 14 }}>
        <section className="panel">
          <h3>1. Покупатель</h3>
          <div className="seg" style={{ marginBottom: 16 }} role="radiogroup" aria-label="Тип покупателя">
            <label>
              <input type="radio" name="buyerType" value="legal" checked={buyer === 'legal'} onChange={() => setBuyer('legal')} /> Организация / ИП
            </label>
            <label>
              <input type="radio" name="buyerType" value="person" checked={buyer === 'person'} onChange={() => setBuyer('person')} /> Частное лицо
            </label>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="co">{buyer === 'legal' ? 'Организация' : 'ФИО'}</label>
              <input className="input" id="co" name="company" required defaultValue={p.prefill.company} autoComplete="organization" />
            </div>
            {buyer === 'legal' && (
              <div className="field">
                <label htmlFor="unp">УНП / ИНН / БИН</label>
                <input className="input mono" id="unp" name="unp" defaultValue={p.prefill.unp} />
              </div>
            )}
            <div className="field">
              <label htmlFor="cn">Контактное лицо</label>
              <input className="input" id="cn" name="contactName" defaultValue={p.prefill.contactName} autoComplete="name" />
            </div>
            <div className="field">
              <label htmlFor="ph">Телефон</label>
              <input className="input" id="ph" name="phone" type="tel" required defaultValue={p.prefill.phone} autoComplete="tel" />
            </div>
            <div className="field">
              <label htmlFor="em">E-mail</label>
              <input className="input" id="em" name="email" type="email" defaultValue={p.prefill.email} autoComplete="email" />
            </div>
            <div className="field">
              <label htmlFor="addr">Адрес доставки</label>
              <input className="input" id="addr" name="address" placeholder="Не нужен при самовывозе" autoComplete="street-address" />
            </div>
          </div>
        </section>

        <section className="panel">
          <h3>2. Доставка</h3>
          <div className="opt-list">
            {p.deliveries.map((d) => (
              <label className="opt" key={d.code}>
                <input type="radio" name="delivery" value={d.code} checked={delivery === d.code} onChange={() => setDelivery(d.code)} />
                <div>
                  <b>{d.title}</b>
                  {d.note && <span>{d.note}</span>}
                </div>
                <span className="op">{d.cost === 0 ? 'бесплатно' : `≈ ${money(d.cost, p.currency)}`}</span>
              </label>
            ))}
          </div>
          <p className="tiny dim" style={{ marginTop: 10 }}>
            Предварительная оценка по весу заказа. Точную стоимость по тарифу перевозчика подтвердит менеджер.
          </p>
        </section>

        <section className="panel">
          <h3>3. Оплата</h3>
          <div className="opt-list">
            {p.payments.map((m, k) => (
              <label className="opt" key={m.title}>
                <input type="radio" name="payment" value={m.title} defaultChecked={k === 0} />
                <div>
                  <b>{m.title}</b>
                  {m.note && <span>{m.note}</span>}
                </div>
              </label>
            ))}
          </div>
        </section>

        {buyer === 'legal' && (
          <section className="panel">
            <h3>4. Особые условия</h3>
            <p className="small muted" style={{ marginBottom: 12 }}>
              Крупная партия или годовой контракт? Запросите дополнительную скидку. До {p.managerLimit}% применится сразу, больше — уйдёт на согласование руководителю, ответ придёт вместе со счётом.
            </p>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="rd">Запрашиваемая доп. скидка, %</label>
                <input className="input mono" id="rd" name="requestedDiscount" inputMode="numeric" value={reqDisc} onChange={(e) => setReqDisc(e.target.value.replace(/[^\d]/g, '').slice(0, 2))} placeholder="0" />
                {req > p.managerLimit && <span className="hint" style={{ color: 'var(--amber)' }}>Больше {p.managerLimit}% — заказ уйдёт на согласование</span>}
              </div>
              <div className="field">
                <label htmlFor="dr">Обоснование</label>
                <input className="input" id="dr" name="discountReason" placeholder="Объём, контракт, предложение конкурента" />
              </div>
            </div>
          </section>
        )}

        <section className="panel">
          <h3>{buyer === 'legal' ? '5' : '4'}. Комментарий</h3>
          <textarea className="input" name="comment" placeholder="Желаемая дата отгрузки, требования к упаковке…" />
        </section>
      </div>

      <aside className="summary">
        <div className="line">
          <span>Товары</span>
          <span className="mono">{money(p.subtotal, p.currency)}</span>
        </div>
        {p.discountPct > 0 && (
          <div className="line" style={{ color: 'var(--green)' }}>
            <span>Ваша скидка {p.discountPct}%</span>
            <span className="mono">−{money(p.discount, p.currency)}</span>
          </div>
        )}
        {extra > 0 && (
          <div className="line" style={{ color: 'var(--green)' }}>
            <span>Доп. скидка {req}%</span>
            <span className="mono">−{money(extra, p.currency)}</span>
          </div>
        )}
        <div className="line">
          <span>Доставка</span>
          <span className="mono">{dCost === 0 ? 'бесплатно' : `≈ ${money(dCost, p.currency)}`}</span>
        </div>
        <div className="line total">
          <span>К оплате</span>
          <span className="mono">{money(total, p.currency)}</span>
        </div>
        {(p.missing || req > p.managerLimit) && (
          <div className="alert alert-info" style={{ marginTop: 10 }}>
            {req > p.managerLimit ? 'Сумма изменится после решения по скидке.' : 'Позиции без цены менеджер рассчитает отдельно.'}
          </div>
        )}
        {state?.error && (
          <div className="alert alert-error" style={{ marginTop: 10 }}>
            {state.error}
          </div>
        )}
        <button className="btn btn-primary btn-block btn-lg" style={{ marginTop: 14 }} disabled={pending}>
          {pending ? 'Отправляю заказ…' : 'Подтвердить заказ'}
        </button>
        <p className="tiny dim" style={{ marginTop: 12 }}>
          Заказ попадёт к менеджеру вашей страны{p.isCustomer ? ' и появится в личном кабинете' : ''}. Оплата — после подтверждения наличия и выставления счёта.
        </p>
      </aside>
    </form>
  )
}

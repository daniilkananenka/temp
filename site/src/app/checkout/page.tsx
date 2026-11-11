'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useEffect, useMemo, useState } from 'react'
import { CompanyName, LimitBar, money, TermsChip } from '@/components/account/bits'
import { Icon } from '@/components/Icon'
import { useAccount, useAuth, useManagerSim } from '@/lib/client/auth'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { clearCart, normalizeCart, pruneCart, useCart } from '@/lib/client/cart'
import { addAddress, placeOrder, priceLines } from '@/lib/client/db'
import { track } from '@/lib/client/analytics'
import { assessOrder, defaultPayment, WAIT_TERMS, type PaymentChoice } from '@/lib/model'
import { fmtQty, formatMoney, roundMoney } from '@/lib/pricing'
import { SITE } from '@/lib/site'

export default function CheckoutPage() {
  const { ready, user } = useAuth()
  const router = useRouter()
  const cart = useCart()
  const idx = useCatalogIndex()
  useEffect(() => {
    if (idx) {
      pruneCart(idx)
      normalizeCart(idx)
    }
  }, [idx])
  useManagerSim()
  const { companies, finance } = useAccount()
  const [companyId, setCompanyId] = useState('')
  const [deliveryCode, setDeliveryCode] = useState('')
  const [addressId, setAddressId] = useState('')
  const [newAddress, setNewAddress] = useState('')
  const [saveAddress, setSaveAddress] = useState(true)
  const [placing, setPlacing] = useState(false)
  const [addrError, setAddrError] = useState(false)
  const [payChoice, setPayChoice] = useState<PaymentChoice | ''>('')
  const [termsError, setTermsError] = useState('')

  useEffect(() => {
    if (ready && !user) router.replace('/login?next=/checkout')
  }, [ready, user, router])
  useEffect(() => track('begin_checkout'), [])

  // По умолчанию — первое юрлицо
  const company = companies.find((c) => c.id === companyId) ?? companies[0]
  const delivery = SITE.delivery.find((x) => x.code === deliveryCode) ?? SITE.delivery[0]

  const lines = useMemo(() => (idx ? cart.map((l) => ({ item: idx.get(l.s)!, qty: l.q })).filter((x) => x.item?.p) : []), [cart, idx])
  const priced = useMemo(() => priceLines(lines), [lines])
  const noPrice = idx ? cart.filter((l) => !idx.get(l.s)?.p).length : 0

  if (!ready || !user || (cart.length > 0 && !idx)) return <div className="wrap"><div className="skeleton" style={{ height: 480, marginTop: 24 }} /></div>

  if (cart.length === 0 && !placing) {
    return (
      <div className="wrap">
        <div className="panel empty" style={{ marginTop: 24 }}>
          <h3>Корзина пуста</h3>
          <Link className="btn btn-primary" href="/catalog">
            Открыть каталог
          </Link>
        </div>
      </div>
    )
  }

  const discount = company ? roundMoney((priced.subtotal * company.discount) / 100) : 0
  const shipCost = delivery.pickup ? 0 : roundMoney(delivery.baseCost + delivery.perKg * priced.weight)
  const total = roundMoney(priced.subtotal - discount + shipCost)
  const fin = company ? finance.get(company.id) : undefined
  const payment: PaymentChoice = payChoice || (company ? defaultPayment(company) : 'prepay')
  const assessment = company && fin ? assessOrder(company, total, fin, (v) => formatMoney(v), payment) : null
  // Отсрочки по договору нет и запрос ещё не отправлен — форма запроса прямо в заказе
  const needTermsForm = !!company && payment === 'deferral' && company.terms.kind !== 'deferral' && company.termsRequest?.status !== 'sent'
  const suggestedLimit = Math.max(10000, Math.ceil(total / 1000) * 1000)
  const address = company?.addresses.find((a) => a.id === addressId)?.address ?? (addressId === 'new' || !company?.addresses.length ? newAddress : company?.addresses[0]?.address)

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!company) return
    const f = new FormData(e.currentTarget)
    const addr = delivery.pickup ? undefined : address?.trim()
    if (!delivery.pickup && !addr) {
      setAddrError(true)
      document.getElementById('naddr')?.focus()
      return
    }
    let termsRequest: { days: number; limit: number; comment?: string } | undefined
    if (needTermsForm) {
      const limit = Number(String(f.get('termsLimit') ?? '').replace(/\s/g, '').replace(',', '.'))
      if (!Number.isFinite(limit) || limit < total) {
        setTermsError(`Лимит должен покрывать сумму заказа: не меньше ${formatMoney(total)}`)
        document.getElementById('t-limit')?.focus()
        return
      }
      termsRequest = { days: Number(f.get('termsDays') || 30), limit: Math.round(limit), comment: String(f.get('termsComment') ?? '').trim() || undefined }
    }
    if (!delivery.pickup && saveAddress && addr && !company.addresses.some((a) => a.address === addr)) addAddress(company.id, 'Адрес доставки', addr)
    setPlacing(true)
    const o = placeOrder({
      companyId: company.id,
      lines,
      delivery: { code: delivery.code, title: delivery.title, cost: shipCost, address: addr, pickup: delivery.pickup },
      po: String(f.get('po') ?? ''),
      comment: String(f.get('comment') ?? ''),
      wantedDate: String(f.get('date') ?? ''),
      payment,
      termsRequest,
    })
    clearCart()
    router.push(`/account/order?id=${o.id}&placed=1`)
  }

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/cart">Корзина</Link>
        <span>/</span>
        <span>Оформление</span>
      </nav>
      <h1 className="page-title" style={{ margin: '12px 0 18px' }}>
        Оформление заказа
      </h1>
      <form className="cart" onSubmit={submit}>
        <div className="stack">
          <section className="panel">
            <h2 className="h3 step-title">
              <span className="step-n">1</span> На какое юрлицо
            </h2>
            {companies.length === 0 ? (
              <div className="stack">
                <p className="muted">Добавьте юрлицо: на него выставим счёт и накладные</p>
                <Link className="btn btn-primary" href="/account/companies/new?next=/checkout">
                  Добавить юрлицо
                </Link>
              </div>
            ) : (
              <div className="opt-list">
                {companies.map((c) => {
                  const f = finance.get(c.id)!
                  return (
                    <label key={c.id} className="opt">
                      <input type="radio" name="company" checked={company?.id === c.id} onChange={() => (setCompanyId(c.id), setDeliveryCode(''), setAddressId(''), setPayChoice(''), setTermsError(''))} />
                      <span className="opt-body">
                        <span className="row between">
                          <b>
                            <CompanyName c={c} />
                          </b>
                          <TermsChip c={c} />
                        </span>
                        {c.terms.kind === 'deferral' && (
                          <span className="small">
                            Доступно {money(f.available)} из {money(c.terms.limit)}
                            {f.overdue > 0 && <span className="bad"> · просрочено {money(f.overdue)}</span>}
                          </span>
                        )}
                        {c.discount > 0 && <span className="small good">Скидка по договору {c.discount}%</span>}
                      </span>
                    </label>
                  )
                })}
                <Link className="link small" href="/account/companies/new?next=/checkout">
                  + Добавить другое юрлицо
                </Link>
              </div>
            )}
          </section>

          {company && (
            <section className="panel">
              <h2 className="h3 step-title">
                <span className="step-n">2</span> Получение
              </h2>
              <div className="opt-list">
                {SITE.delivery.map((dm) => {
                  const cost = dm.pickup ? 0 : roundMoney(dm.baseCost + dm.perKg * priced.weight)
                  return (
                    <label key={dm.code} className="opt">
                      <input type="radio" name="delivery" checked={delivery.code === dm.code} onChange={() => setDeliveryCode(dm.code)} />
                      <span className="opt-body">
                        <b>{dm.title}</b>
                        <span className="small muted">{dm.note}</span>
                      </span>
                      <span className="op">{cost ? `≈ ${formatMoney(cost)}` : 'бесплатно'}</span>
                    </label>
                  )
                })}
              </div>
              {!delivery.pickup && (
                <div className="stack" style={{ marginTop: 14 }}>
                  {company.addresses.length > 0 && (
                    <div className="field">
                      <label htmlFor="addr">Адрес доставки</label>
                      <select className="input" id="addr" value={addressId || company.addresses[0].id} onChange={(e) => setAddressId(e.target.value)}>
                        {company.addresses.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.label}: {a.address}
                          </option>
                        ))}
                        <option value="new">Другой адрес…</option>
                      </select>
                    </div>
                  )}
                  {(addressId === 'new' || company.addresses.length === 0) && (
                    <>
                      <div className="field reveal">
                        <label htmlFor="naddr">Новый адрес</label>
                        <input
                          className="input"
                          id="naddr"
                          value={newAddress}
                          onChange={(e) => (setNewAddress(e.target.value), setAddrError(false))}
                          placeholder="Город, улица, дом; для ТК укажите город терминала"
                          aria-invalid={addrError || undefined}
                          aria-describedby={addrError ? 'naddr-err' : undefined}
                        />
                        {addrError && (
                          <span className="hint field-error" id="naddr-err" role="alert">
                            Укажите адрес доставки, чтобы оформить заказ
                          </span>
                        )}
                      </div>
                      <label className="check">
                        <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} /> Сохранить адрес в карточке юрлица
                      </label>
                    </>
                  )}
                  <p className="tiny dim">Стоимость доставки предварительная, по весу ≈ {fmtQty(priced.weight)} кг. Точную подтвердит менеджер</p>
                </div>
              )}
              <div className="form-grid" style={{ marginTop: 14 }}>
                <div className="field">
                  <label htmlFor="date">Желаемая дата отгрузки</label>
                  <input className="input" id="date" name="date" type="date" min={new Date().toISOString().slice(0, 10)} />
                </div>
              </div>
            </section>
          )}

          {company && assessment && fin && (
            <section className="panel">
              <h2 className="h3 step-title">
                <span className="step-n">3</span> Оплата
              </h2>
              <div className="opt-list">
                <label className="opt">
                  <input type="radio" name="payment" checked={payment === 'prepay'} onChange={() => (setPayChoice('prepay'), setTermsError(''))} />
                  <span className="opt-body">
                    <b>Предоплата по счёту</b>
                    <span className="small muted">Счёт придёт в кабинет, сборка начнётся после поступления оплаты</span>
                  </span>
                </label>
                <label className="opt">
                  <input type="radio" name="payment" checked={payment === 'deferral'} onChange={() => setPayChoice('deferral')} />
                  <span className="opt-body">
                    <b>Отсрочка платежа</b>
                    <span className="small muted">
                      {company.terms.kind === 'deferral'
                        ? `${company.terms.days} дней после отгрузки по договору, доступно ${money(fin.available)}`
                        : company.termsRequest?.status === 'sent'
                          ? `Запрос отсрочки ${company.termsRequest.days} дней на рассмотрении, заказ дождётся одобрения`
                          : 'Оплата после отгрузки. Запрос отсрочки отправим вместе с заказом'}
                    </span>
                  </span>
                </label>
              </div>
              {needTermsForm && (
                <div className="form-grid terms-form reveal" style={{ marginTop: 14 }}>
                  <div className="field">
                    <label htmlFor="t-days">Срок отсрочки</label>
                    <select className="input" id="t-days" name="termsDays" defaultValue="30">
                      <option value="14">14 дней</option>
                      <option value="30">30 дней</option>
                      <option value="45">45 дней</option>
                      <option value="60">60 дней</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="t-limit">Лимит, {SITE.currency}</label>
                    <input
                      className="input mono"
                      id="t-limit"
                      name="termsLimit"
                      inputMode="numeric"
                      defaultValue={suggestedLimit}
                      onChange={() => setTermsError('')}
                      aria-invalid={termsError ? true : undefined}
                      aria-describedby={termsError ? 't-limit-err' : 't-limit-hint'}
                    />
                    {termsError ? (
                      <span className="hint field-error" id="t-limit-err" role="alert">
                        {termsError}
                      </span>
                    ) : (
                      <span className="hint" id="t-limit-hint">
                        Сколько можно отгрузить без оплаты. Не меньше суммы этого заказа
                      </span>
                    )}
                  </div>
                  <div className="field full">
                    <label htmlFor="t-comment">Объём закупок в сезон, комментарий</label>
                    <input className="input" id="t-comment" name="termsComment" placeholder="Например: 20–30 тыс. горшков в сезон" />
                  </div>
                </div>
              )}
              <div className={`pay-box pay-${assessment.tone}`} style={{ marginTop: 14 }}>
                <Icon name={assessment.tone === 'warn' ? 'alert' : assessment.payment === 'deferral' ? 'wallet' : 'doc'} size={20} />
                <div>
                  <b>{assessment.title}</b>
                  <p className="small">{assessment.text}</p>
                </div>
              </div>
              {payment === 'deferral' && company.terms.kind === 'deferral' && <LimitBar fin={fin} />}
              <p className="tiny dim" style={{ marginTop: 10 }}>
                Оплата картой не нужна: счёт придёт в кабинет. {SITE.paymentNote}
              </p>
            </section>
          )}

          {company && (
            <section className="panel">
              <h2 className="h3 step-title">
                <span className="step-n">4</span> Для вашей бухгалтерии
              </h2>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="po">Номер вашей заявки</label>
                  <input className="input" id="po" name="po" placeholder="Необязательно, попадёт в счёт" />
                </div>
                <div className="field full">
                  <label htmlFor="comment">Комментарий менеджеру</label>
                  <textarea className="input" id="comment" name="comment" rows={2} placeholder="Время приёмки, требования к упаковке…" />
                </div>
              </div>
            </section>
          )}
        </div>

        <aside className="summary">
          <h2 className="h3">Ваш заказ</h2>
          <ul className="sum-lines">
            {priced.lines.map((l) => (
              <li key={l.s}>
                <span>
                  {l.name}
                  <span className="tiny dim block">
                    {fmtQty(l.qty)} {l.unit} × {formatMoney(l.price)}
                  </span>
                </span>
                <span className="mono">{formatMoney(l.total)}</span>
              </li>
            ))}
          </ul>
          {noPrice > 0 && <p className="tiny bad">Позиции без цены ({noPrice}) не войдут в заказ: запросите цену в карточке товара</p>}
          <div className="line">
            <span>Товары</span>
            <span className="mono">{formatMoney(priced.subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="line good">
              <span>Скидка по договору {company?.discount}%</span>
              <span className="mono">−{formatMoney(discount)}</span>
            </div>
          )}
          <div className="line">
            <span>Доставка</span>
            <span className="mono">{shipCost ? `≈ ${formatMoney(shipCost)}` : 'бесплатно'}</span>
          </div>
          <div className="line total">
            <span>Итого</span>
            <span className="mono">{formatMoney(total)}</span>
          </div>
          <button className="btn btn-primary btn-lg btn-block" disabled={!company || placing || priced.lines.length === 0}>
            {needTermsForm ? 'Оформить и запросить отсрочку' : assessment?.status === 'approval' && assessment.reason !== WAIT_TERMS ? 'Отправить на согласование' : 'Оформить заказ'}
          </button>
          <p className="tiny dim center">Заказ сразу уйдёт менеджеру, статус будет виден в кабинете</p>
        </aside>
      </form>
    </div>
  )
}

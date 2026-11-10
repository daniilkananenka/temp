'use client'

import { useSearchParams } from 'next/navigation'
import React, { Suspense } from 'react'
import { date, money } from '@/components/account/bits'
import { Icon } from '@/components/Icon'
import { useAccount } from '@/lib/client/auth'
import { companyTitle, type Company } from '@/lib/model'
import { fmtQty, roundMoney } from '@/lib/pricing'
import { REGIONS } from '@/lib/regions'

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Doc />
    </Suspense>
  )
}

function Requisites({ c }: { c: Company }) {
  const r = REGIONS[c.country]
  return (
    <>
      <b>{companyTitle(c)}</b>, {r.taxIdLabel} {c.taxId}
      {c.kpp ? `, КПП ${c.kpp}` : ''}, {c.address}
      {c.bankAccount ? `, р/с ${c.bankAccount}` : ''}
      {c.bankName ? ` в ${c.bankName}` : ''}
      {c.bic ? `, БИК ${c.bic}` : ''}
    </>
  )
}

function Doc() {
  const p = useSearchParams()
  const { orders, companies } = useAccount()
  const kind = p.get('kind')

  const toolbar = (
    <div className="doc-toolbar no-print">
      <span className="tiny dim">Демо-документ: в рабочей версии формируется в ERP по форме страны</span>
      <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
        <Icon name="print" size={14} /> Печать или PDF
      </button>
    </div>
  )

  if (kind === 'invoice') {
    const o = orders.find((x) => x.id === p.get('id'))
    const c = o && companies.find((x) => x.id === o.companyId)
    if (!o || !o.invoice || !c) return <p className="muted">Счёт не найден</p>
    const r = REGIONS[o.region]
    return (
      <div className="doc">
        {toolbar}
        <div className="doc-sheet">
          <p className="small">
            <b>Поставщик:</b> {r.legalEntity}, {r.legalDetails}. {r.bank}
          </p>
          <p className="small">
            <b>Покупатель:</b> <Requisites c={c} />
          </p>
          <h1>
            Счёт на оплату № {o.invoice.number} от {date(o.invoice.issuedAt)}
          </h1>
          <p className="small">
            Основание: заказ {o.number}
            {o.po ? `, заявка покупателя № ${o.po}` : ''}
            {c.contract ? `, договор ${c.contract}` : ''}
          </p>
          <table className="doc-table">
            <thead>
              <tr>
                <th>№</th>
                <th>Наименование</th>
                <th>Кол-во</th>
                <th>Ед.</th>
                <th>Цена, {r.currency}</th>
                <th>Сумма, {r.currency}</th>
              </tr>
            </thead>
            <tbody>
              {o.lines.map((l, i) => (
                <tr key={l.s}>
                  <td>{i + 1}</td>
                  <td>
                    {l.name}
                    {l.sku ? ` (${l.sku})` : ''}
                  </td>
                  <td className="num">{fmtQty(l.qty)}</td>
                  <td>{l.unit}</td>
                  <td className="num">{money(l.price, o.region)}</td>
                  <td className="num">{money(l.total, o.region)}</td>
                </tr>
              ))}
              {o.discount > 0 && (
                <tr>
                  <td />
                  <td colSpan={4}>Скидка по договору {o.discountPct}%</td>
                  <td className="num">−{money(o.discount, o.region)}</td>
                </tr>
              )}
              {o.delivery.cost > 0 && (
                <tr>
                  <td />
                  <td colSpan={4}>Доставка: {o.delivery.title}</td>
                  <td className="num">{money(o.delivery.cost, o.region)}</td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={5}>Итого к оплате</td>
                <td className="num">
                  <b>{money(o.total, o.region)}</b>
                </td>
              </tr>
            </tfoot>
          </table>
          <p className="small">
            {o.payment === 'deferral'
              ? `Оплата в течение ${o.deferralDays} календарных дней с даты отгрузки${o.invoice.dueAt ? `, до ${date(o.invoice.dueAt)}` : ''}.`
              : `Счёт действителен до ${o.invoice.dueAt ? date(o.invoice.dueAt) : '—'}. Отгрузка после поступления оплаты.`}{' '}
            НДС — по данным ERP.
          </p>
          <div className="doc-sign">
            <span>Руководитель ____________</span>
            <span>Бухгалтер ____________</span>
          </div>
        </div>
      </div>
    )
  }

  if (kind === 'act') {
    const c = companies.find((x) => x.id === p.get('company'))
    if (!c) return <p className="muted">Юрлицо не найдено</p>
    const r = REGIONS[c.country]
    const d = r.digits
    const rows = orders
      .filter((o) => o.companyId === c.id && o.status !== 'cancelled')
      .flatMap((o) => [
        ...(o.shippedAt ? [{ at: o.shippedAt, doc: `Отгрузка по заказу ${o.number}, ТТН № ${o.ttn}`, debit: o.total, credit: 0 }] : []),
        ...o.payments.map((pm) => ({ at: pm.at, doc: `Оплата, ${pm.doc}`, debit: 0, credit: pm.amount })),
      ])
      .sort((a, b) => a.at - b.at)
    let bal = 0
    const from = rows[0]?.at ?? Date.now()
    const debit = rows.reduce((s, x) => s + x.debit, 0)
    const credit = rows.reduce((s, x) => s + x.credit, 0)
    const closing = roundMoney(debit - credit, d)
    return (
      <div className="doc">
        {toolbar}
        <div className="doc-sheet">
          <h1>Акт сверки взаимных расчётов</h1>
          <p className="small">
            за период {date(from)} — {date(Date.now())} между {r.legalEntity} и <Requisites c={c} />
            {c.contract ? ` по договору ${c.contract}` : ''}
          </p>
          <table className="doc-table">
            <thead>
              <tr>
                <th>Дата</th>
                <th>Документ</th>
                <th>Дебет, {r.currency}</th>
                <th>Кредит, {r.currency}</th>
                <th>Сальдо</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={4}>Сальдо на начало периода</td>
                <td className="num">{money(0, c.country)}</td>
              </tr>
              {rows.map((x, i) => {
                bal = roundMoney(bal + x.debit - x.credit, d)
                return (
                  <tr key={i}>
                    <td>{date(x.at)}</td>
                    <td>{x.doc}</td>
                    <td className="num">{x.debit ? money(x.debit, c.country) : ''}</td>
                    <td className="num">{x.credit ? money(x.credit, c.country) : ''}</td>
                    <td className="num">{money(bal, c.country)}</td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>Обороты за период</td>
                <td className="num">{money(debit, c.country)}</td>
                <td className="num">{money(credit, c.country)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
          <p>
            На {date(Date.now())} задолженность {closing > 0 ? `${companyTitle(c)} перед ${r.legalEntity}` : 'отсутствует'}
            {closing > 0 && (
              <>
                : <b>{money(closing, c.country)}</b>
              </>
            )}
          </p>
          <div className="doc-sign">
            <span>От {r.legalEntity} ____________</span>
            <span>От {companyTitle(c)} ____________</span>
          </div>
        </div>
      </div>
    )
  }
  return <p className="muted">Документ не найден</p>
}

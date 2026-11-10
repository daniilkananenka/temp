'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import React, { Suspense, useState } from 'react'
import { date, Empty, LimitBar, money, PayBadge } from '@/components/account/bits'
import { Icon } from '@/components/Icon'
import { useAccount } from '@/lib/client/auth'
import { companyTitle, DAY, paidOf, remainingOf, termsLabel } from '@/lib/model'

export default function Page() {
  return (
    <Suspense fallback={<div className="skeleton" style={{ height: 400 }} />}>
      <Finance />
    </Suspense>
  )
}

function Finance() {
  const params = useSearchParams()
  const { companies, orders, finance, now } = useAccount()
  const [sel, setSel] = useState(params.get('company') ?? '')
  const c = companies.find((x) => x.id === sel) ?? companies[0]
  if (!c) return <Empty icon="wallet" title="Нет юрлиц" text="Добавьте юрлицо, чтобы видеть счета и оплаты" action={<Link className="btn btn-primary" href="/account/companies/new">Добавить юрлицо</Link>} />
  const f = finance.get(c.id)!
  const inv = orders.filter((o) => o.companyId === c.id && o.invoice && o.status !== 'cancelled').sort((a, b) => b.invoice!.issuedAt - a.invoice!.issuedAt)
  const payments = inv.flatMap((o) => o.payments.map((p) => ({ ...p, o }))).sort((a, b) => b.at - a.at)

  return (
    <div className="stack-lg">
      <div className="dash-head">
        <div>
          <h1 className="page-title">Взаиморасчёты</h1>
          <p className="muted small">Счета, оплаты и долг по каждому юрлицу. Данные приходят из учётной системы Amina</p>
        </div>
        <Link className="btn btn-ghost" href={`/account/doc?kind=act&company=${c.id}`} target="_blank">
          <Icon name="print" size={15} /> Акт сверки
        </Link>
      </div>

      {companies.length > 1 && (
        <div className="seg seg-sm comp-tabs" role="tablist">
          {companies.map((x) => (
            <button key={x.id} type="button" role="tab" aria-pressed={x.id === c.id} onClick={() => setSel(x.id)}>
              {companyTitle(x)}
              {finance.get(x.id)!.overdue > 0 && <span className="dot-bad" aria-label="просрочка" />}
            </button>
          ))}
        </div>
      )}

      <div className="kpis">
        <div className="kpi">
          <span>Условия</span>
          <b>{c.status === 'checking' ? 'Проверка' : termsLabel(c.terms)}</b>
          {c.terms.kind === 'deferral' && <span>лимит {money(c.terms.limit, c.country)}</span>}
        </div>
        <div className="kpi">
          <span>Долг</span>
          <b className="mono">{money(f.debt, c.country)}</b>
          <span>за отгруженное</span>
        </div>
        <div className={`kpi ${f.overdue > 0 ? 'kpi-bad' : ''}`}>
          <span>Просрочено</span>
          <b className="mono">{money(f.overdue, c.country)}</b>
          <span>{f.overdue > 0 ? `до ${f.overdueDays} дн.` : 'просрочек нет'}</span>
        </div>
        <div className="kpi">
          <span>{c.terms.kind === 'deferral' ? 'Доступно для заказов' : 'К оплате по счетам'}</span>
          <b className="mono">{money(c.terms.kind === 'deferral' ? f.available : f.toPay, c.country)}</b>
          <span>{f.nextDue ? `ближайший срок ${date(f.nextDue.at)}` : 'сроков нет'}</span>
        </div>
      </div>
      {c.terms.kind === 'deferral' && (
        <div className="panel">
          <LimitBar fin={f} region={c.country} />
          <p className="tiny dim" style={{ marginTop: 10 }}>
            Лимит занимают неоплаченные отгрузки и подтверждённые заказы с отсрочкой. Если есть просрочка или заказ больше доступного остатка, заказ всё равно принимается и уходит менеджеру на согласование
          </p>
        </div>
      )}

      <div className="panel">
        <h2 className="h3">Счета</h2>
        {inv.length ? (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Счёт</th>
                  <th>Заказ</th>
                  <th className="num">Сумма</th>
                  <th className="num">Оплачено</th>
                  <th>Срок оплаты</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                {inv.map((o) => {
                  const due = o.invoice!.dueAt
                  const late = due && due < now && remainingOf(o) > 0
                  return (
                    <tr key={o.id}>
                      <td>
                        <Link className="link mono" href={`/account/doc?kind=invoice&id=${o.id}`} target="_blank">
                          {o.invoice!.number}
                        </Link>
                        <span className="tiny dim block">{date(o.invoice!.issuedAt)}</span>
                      </td>
                      <td>
                        <Link className="link-plain mono" href={`/account/order?id=${o.id}`}>
                          {o.number}
                        </Link>
                      </td>
                      <td className="num mono">{money(o.total, o.region)}</td>
                      <td className="num mono">{money(paidOf(o), o.region)}</td>
                      <td className={late ? 'bad' : ''}>
                        {due ? date(due) : 'после отгрузки'}
                        {late && <span className="tiny block">просрочка {Math.floor((now - due) / DAY)} дн.</span>}
                      </td>
                      <td>
                        <PayBadge o={o} now={now} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted small">Счетов пока нет</p>
        )}
      </div>

      <div className="panel">
        <h2 className="h3">Оплаты</h2>
        {payments.length ? (
          <ul className="feed">
            {payments.map((p) => (
              <li key={p.doc + p.at} className="good">
                <span className="tiny dim mono">{date(p.at)}</span>
                <span>
                  <b className="mono">{money(p.amount, p.o.region)}</b> · {p.doc} · по счёту {p.o.invoice?.number}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted small">Оплат пока не было</p>
        )}
      </div>
    </div>
  )
}

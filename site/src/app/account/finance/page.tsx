'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import React, { Suspense, useState } from 'react'
import { date, Empty, LimitBar, money, PayBadge } from '@/components/account/bits'
import { toast } from '@/components/Toaster'
import { Icon } from '@/components/Icon'
import { useAccount } from '@/lib/client/auth'
import { payOverdue } from '@/lib/client/db'
import { companyTitle, DAY, overdueOrdersOf, paidOf, remainingOf, termsLabel } from '@/lib/model'
import { SITE } from '@/lib/site'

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
  const overdue = overdueOrdersOf(c.id, orders, now).sort((a, b) => a.invoice!.dueAt! - b.invoice!.dueAt!)
  const waiting = orders.filter((o) => o.companyId === c.id && o.next?.step === 'approve')
  const payText = `Получатель: ${SITE.legalEntity}\n${SITE.bank}\nНазначение: оплата по счетам ${overdue.map((o) => o.invoice!.number).join(', ')} за тару, сумма ${money(f.overdue)}`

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
          {c.terms.kind === 'deferral' && <span>лимит {money(c.terms.limit)}</span>}
        </div>
        <div className="kpi">
          <span>Долг</span>
          <b className="mono">{money(f.debt)}</b>
          <span>за отгруженное</span>
        </div>
        <div className={`kpi ${f.overdue > 0 ? 'kpi-bad' : ''}`}>
          <span>Просрочено</span>
          <b className="mono">{money(f.overdue)}</b>
          <span>{f.overdue > 0 ? `до ${f.overdueDays} дн.` : 'просрочек нет'}</span>
        </div>
        <div className="kpi">
          <span>{c.terms.kind === 'deferral' ? 'Доступно для заказов' : 'К оплате по счетам'}</span>
          <b className="mono">{money(c.terms.kind === 'deferral' ? f.available : f.toPay)}</b>
          <span>{f.nextDue ? `ближайший срок ${date(f.nextDue.at)}` : 'сроков нет'}</span>
        </div>
      </div>
      {overdue.length > 0 && (
        <section className="panel overdue-panel" aria-labelledby="overdue-title">
          <div className="sub-head">
            <h2 className="h3 bad" id="overdue-title">
              Просрочка {money(f.overdue)}
            </h2>
            <span className="small muted">{overdue.length === 1 ? '1 счёт' : `счетов: ${overdue.length}`}</span>
          </div>
          <ul className="overdue-list">
            {overdue.map((o) => (
              <li key={o.id}>
                <Link className="link mono" href={`/account/doc?kind=invoice&id=${o.id}`} target="_blank">
                  {o.invoice!.number}
                </Link>
                <span className="small muted">
                  заказ{' '}
                  <Link className="link-plain mono" href={`/account/order?id=${o.id}`}>
                    {o.number}
                  </Link>
                  , срок был {date(o.invoice!.dueAt!)} · {Math.floor((now - o.invoice!.dueAt!) / DAY)} дн.
                </span>
                <b className="mono">{money(remainingOf(o))}</b>
              </li>
            ))}
          </ul>
          {waiting.length > 0 && (
            <p className="small">
              Ждут согласования до погашения: {waiting.map((o, i) => (
                <React.Fragment key={o.id}>
                  {i > 0 && ', '}
                  <Link className="link mono" href={`/account/order?id=${o.id}`}>
                    {o.number}
                  </Link>
                </React.Fragment>
              ))}
            </p>
          )}
          <div className="row">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                const fail = () => toast({ text: 'Не удалось скопировать. Реквизиты есть в счетах на оплату', tone: 'error', key: 'copy' })
                if (!navigator.clipboard) return fail()
                navigator.clipboard.writeText(payText).then(() => toast({ text: 'Реквизиты для оплаты просрочки скопированы', key: 'copy' }), fail)
              }}
            >
              <Icon name="copy" size={14} /> Реквизиты для оплаты
            </button>
          </div>
          <div className="demo-action">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                payOverdue(c.id)
                toast({ text: waiting.length ? 'Просрочка погашена. Заказы ушли руководителю на согласование' : 'Просрочка погашена', key: 'overdue' })
              }}
            >
              Провести оплату просрочки {money(f.overdue)}
            </button>
            <span className="tiny dim">Демо: в жизни оплату отмечает бухгалтерия по выписке банка, и статус меняется сам</span>
          </div>
        </section>
      )}

      {c.terms.kind === 'deferral' && (
        <div className="panel">
          <LimitBar fin={f} />
          <p className="tiny dim" style={{ marginTop: 10 }}>
            Лимит занимают неоплаченные отгрузки и подтверждённые заказы с отсрочкой. Заказ больше доступного остатка принимается и уходит на согласование руководителю отдела продаж. При просрочке заказ тоже принимается, но согласуют его только после погашения просрочки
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
                      <td className="num mono">{money(o.total)}</td>
                      <td className="num mono">{money(paidOf(o))}</td>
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
                  <b className="mono">{money(p.amount)}</b> · {p.doc} · по счёту {p.o.invoice?.number}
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

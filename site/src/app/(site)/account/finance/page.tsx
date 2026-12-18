'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import React, { Suspense, useState } from 'react'
import { date, Empty, money, PayBadge } from '@/components/account/bits'
import { toast } from '@/components/Toaster'
import { Icon } from '@/components/Icon'
import { AccountSectionSkeleton } from '@/components/Skeletons'
import { useAccount } from '@/lib/client/auth'
import { simulatePayment } from '@/lib/client/db'
import { companyTitle, DAY, overdueOrdersOf, paidOf, remainingOf } from '@/lib/model'
import { SITE } from '@/lib/site'

export default function Page() {
  return (
    <Suspense fallback={<AccountSectionSkeleton />}>
      <Finance />
    </Suspense>
  )
}

function Finance() {
  const params = useSearchParams()
  const { companies, orders, finance, now } = useAccount()
  const [sel, setSel] = useState(params.get('company') ?? '')
  const c = companies.find((x) => x.id === sel) ?? companies[0]
  if (!c) return <Empty icon="wallet" title="Нет организаций" text="Взаиморасчёты ведутся по организациям и ИП. Частное лицо оплачивает каждый заказ сразу" action={<Link className="btn btn-primary" href="/account/companies/new">Добавить организацию или ИП</Link>} />
  const f = finance.get(c.id)!
  const inv = orders.filter((o) => o.companyId === c.id && o.invoice && o.status !== 'cancelled').sort((a, b) => b.invoice!.issuedAt - a.invoice!.issuedAt)
  const payments = inv.flatMap((o) => o.payments.map((p) => ({ ...p, o }))).sort((a, b) => b.at - a.at)
  const overdue = overdueOrdersOf(c.id, orders, now).sort((a, b) => a.invoice!.dueAt! - b.invoice!.dueAt!)
  const payText = `Получатель: ${SITE.legalEntity}\n${SITE.bank}\nНазначение: оплата по счетам ${overdue.map((o) => o.invoice!.number).join(', ')} за тару, сумма ${money(f.overdue)}`

  return (
    <div className="stack-lg">
      <div className="dash-head">
        <div>
          <h1 className="page-title">Взаиморасчёты</h1>
          <p className="muted small">Счета и оплаты по каждой организации. Данные приходят из учётной системы Amina</p>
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
          <span>К оплате</span>
          <b className="mono">{money(f.toPay + f.debt)}</b>
          <span>по выставленным счетам</span>
        </div>
        {f.overdue > 0 && (
          <div className="kpi kpi-bad">
            <span>Просрочено</span>
            <b className="mono">{money(f.overdue)}</b>
            <span>до {f.overdueDays} дн.</span>
          </div>
        )}
        <div className="kpi">
          <span>Ближайший срок оплаты</span>
          <b className="mono">{f.nextDue ? date(f.nextDue.at) : '—'}</b>
          <span>{f.nextDue ? money(f.nextDue.amount) : 'сроков нет'}</span>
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
                for (const o of overdue) simulatePayment(o.id)
                toast({ text: 'Просрочка погашена', key: 'overdue' })
              }}
            >
              Провести оплату просрочки {money(f.overdue)}
            </button>
            <span className="tiny dim">Демо: в жизни оплату отмечает бухгалтерия по выписке банка, и статус меняется сам</span>
          </div>
        </section>
      )}

      <div className="panel">
        <h2 className="h3">Счета</h2>
        {inv.length ? (
          <div className="table-wrap">
            <table className="data stack-sm">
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
                      <td data-label="Заказ">
                        <Link className="link-plain mono" href={`/account/order?id=${o.id}`}>
                          {o.number}
                        </Link>
                      </td>
                      <td className="num mono" data-label="Сумма">{money(o.total)}</td>
                      <td className="num mono" data-label="Оплачено">{money(paidOf(o))}</td>
                      <td className={late ? 'bad' : ''} data-label="Срок оплаты">
                        {due ? date(due) : 'после отгрузки'}
                        {late && <span className="tiny block">просрочка {Math.floor((now - due) / DAY)} дн.</span>}
                      </td>
                      <td data-label="Статус">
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

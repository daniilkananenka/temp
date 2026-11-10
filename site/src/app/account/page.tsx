'use client'

import Link from 'next/link'
import React from 'react'
import { CompanyName, date, dateTime, Empty, LimitBar, money, OrderRow, TermsChip } from '@/components/account/bits'
import { Icon } from '@/components/Icon'
import { useAccount } from '@/lib/client/auth'
import { addToCart } from '@/lib/client/cart'
import { companyTitle, remainingOf } from '@/lib/model'

export default function AccountHome() {
  const { now, companies, orders, finance, companyOf } = useAccount()
  const active = orders.filter((o) => !['done', 'cancelled'].includes(o.status))
  const overdue = orders.filter((o) => o.shippedAt && o.invoice?.dueAt && o.invoice.dueAt < now && remainingOf(o) > 0)
  const awaiting = orders.filter((o) => o.status === 'invoiced')
  const approval = orders.filter((o) => o.status === 'approval')
  const feed = orders
    .flatMap((o) => o.events.filter((e) => e.at <= now).map((e) => ({ ...e, o })))
    .sort((a, b) => b.at - a.at)
    .slice(0, 8)
  const last = orders.find((o) => o.status !== 'cancelled')

  return (
    <div className="stack-lg">
      <div className="dash-head">
        <div>
          <h1 className="page-title">Обзор</h1>
          <p className="muted small">Заказы и оплаты по всем вашим юрлицам</p>
        </div>
        <div className="row">
          {last && (
            <button type="button" className="btn btn-ghost" onClick={() => addToCart(last.lines.map((l) => ({ s: l.s, q: l.qty })), 'reorder')}>
              <Icon name="repeat" size={15} /> Повторить {last.number}
            </button>
          )}
          <Link className="btn btn-primary" href="/catalog">
            <Icon name="plus" size={15} /> Новый заказ
          </Link>
        </div>
      </div>

      {companies.length === 0 && (
        <Empty
          icon="building"
          title="Добавьте юрлицо, чтобы оформлять заказы"
          text="Укажите реквизиты организации или ИП. Можно добавить несколько и выбирать, на какое оформить заказ"
          action={
            <Link className="btn btn-primary" href="/account/companies/new?onboarding=1">
              Добавить юрлицо
            </Link>
          }
        />
      )}

      {(overdue.length > 0 || awaiting.length > 0 || approval.length > 0 || companies.some((c) => c.status === 'checking')) && (
        <div className="stack">
          {overdue.map((o) => (
            <div key={o.id} className="alert alert-bad action-alert">
              <Icon name="alert" size={18} />
              <div>
                <b>
                  Просрочена оплата {money(remainingOf(o), o.region)} по счёту {o.invoice!.number}
                </b>
                <span className="small">
                  {companyTitle(companyOf(o)!)} · срок был {date(o.invoice!.dueAt!)}. Пока долг не погашен, новые заказы с отсрочкой уходят на согласование
                </span>
              </div>
              <Link className="btn btn-sm btn-bad" href={`/account/order?id=${o.id}`}>
                Оплатить
              </Link>
            </div>
          ))}
          {awaiting.map((o) => (
            <div key={o.id} className="alert alert-info action-alert">
              <Icon name="doc" size={18} />
              <div>
                <b>
                  Счёт {o.invoice?.number} на {money(o.total, o.region)} ждёт оплаты
                </b>
                <span className="small">
                  {companyTitle(companyOf(o)!)} · заказ {o.number} отгрузим после поступления оплаты
                </span>
              </div>
              <Link className="btn btn-sm btn-ghost" href={`/account/order?id=${o.id}`}>
                Счёт
              </Link>
            </div>
          ))}
          {approval.map((o) => (
            <div key={o.id} className="alert alert-warn action-alert">
              <Icon name="clock" size={18} />
              <div>
                <b>Заказ {o.number} на согласовании</b>
                <span className="small">{o.approvalReason}</span>
              </div>
              <Link className="btn btn-sm btn-ghost" href={`/account/order?id=${o.id}`}>
                Открыть
              </Link>
            </div>
          ))}
          {companies
            .filter((c) => c.status === 'checking')
            .map((c) => (
              <div key={c.id} className="alert alert-info action-alert">
                <Icon name="clock" size={18} />
                <div>
                  <b>{companyTitle(c)}: менеджер проверяет реквизиты</b>
                  <span className="small">Заказ можно оформить уже сейчас, счёт придёт после проверки</span>
                </div>
              </div>
            ))}
        </div>
      )}

      {companies.length > 0 && (
        <section>
          <div className="sub-head">
            <h2 className="h3">Юрлица и условия оплаты</h2>
            <Link className="link small" href="/account/companies">
              Все юрлица →
            </Link>
          </div>
          <div className="grid cols-companies">
            {companies.map((c) => {
              const f = finance.get(c.id)!
              return (
                <Link key={c.id} href={`/account/company?id=${c.id}`} className="panel comp-card">
                  <div className="row between">
                    <b>
                      <CompanyName c={c} />
                    </b>
                    <TermsChip c={c} />
                  </div>
                  {c.terms.kind === 'deferral' ? (
                    <LimitBar fin={f} region={c.country} />
                  ) : (
                    <p className="small muted">{f.toPay > 0 ? `К оплате по счетам: ${money(f.toPay, c.country)}` : 'Неоплаченных счетов нет'}</p>
                  )}
                  {f.nextDue && f.overdue === 0 && (
                    <p className="small">
                      Ближайший платёж: <b>{money(f.nextDue.amount, c.country)}</b> до {date(f.nextDue.at)}
                    </p>
                  )}
                  <p className="tiny dim">Менеджер: {c.manager.name}</p>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      <section>
        <div className="sub-head">
          <h2 className="h3">Заказы в работе</h2>
          <Link className="link small" href="/account/orders">
            Все заказы →
          </Link>
        </div>
        {active.length ? (
          <div className="olist">
            {active.map((o) => (
              <OrderRow key={o.id} o={o} c={companyOf(o)} now={now} />
            ))}
          </div>
        ) : (
          <p className="muted small">Активных заказов нет</p>
        )}
      </section>

      {feed.length > 0 && (
        <section>
          <h2 className="h3 sub-head">Последние события</h2>
          <ul className="feed">
            {feed.map((e, i) => (
              <li key={i} className={e.tone ?? ''}>
                <span className="tiny dim mono">{dateTime(e.at)}</span>
                <span>
                  <Link className="link" href={`/account/order?id=${e.o.id}`}>
                    {e.o.number}
                  </Link>{' '}
                  {e.text}
                  {e.who && <span className="dim"> · {e.who}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

'use client'

import Link from 'next/link'
import React from 'react'
import { companyTitle, ORDER_STATUS, ORDER_STEPS, orderStepIndex, PAY_STATE, payStateOf, remainingOf, termsLabel, type Company, type Finance, type Order } from '@/lib/model'
import { formatMoney } from '@/lib/pricing'
import { REGIONS, type RegionCode } from '@/lib/regions'
import { Icon } from '../Icon'

export const money = (v: number, r: RegionCode) => formatMoney(v, r)
export const date = (t: number) => new Date(t).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
export const dateTime = (t: number) => new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
export const dateShort = (t: number) => new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })

export function StatusBadge({ o }: { o: Order }) {
  const s = ORDER_STATUS[o.status]
  return <span className={`st ${s.tone}`}>{s.label}</span>
}

export function PayBadge({ o, now }: { o: Order; now: number }) {
  const p = payStateOf(o, now)
  if (p === 'none') return <span className="dim small">—</span>
  return <span className={`st ${PAY_STATE[p].tone}`}>{PAY_STATE[p].label}</span>
}

export function OrderProgress({ o }: { o: Order }) {
  if (o.status === 'cancelled') return <div className="alert">Заказ отменён</div>
  const idx = orderStepIndex(o)
  return (
    <ol className="progress" aria-label="Ход заказа">
      {ORDER_STEPS.map((s, i) => (
        <li key={s.key} className={i < idx ? 'done' : i === idx ? 'now' : ''}>
          <span className="pdot">{i < idx ? <Icon name="check" size={11} /> : null}</span>
          <span className="plabel">{s.label}</span>
        </li>
      ))}
    </ol>
  )
}

export function TermsChip({ c }: { c: Company }) {
  if (c.status === 'checking') return <span className="st new">Проверяется</span>
  return <span className={`st ${c.terms.kind === 'deferral' ? 'good' : 'muted'}`}>{termsLabel(c.terms)}</span>
}

/** Лимит отсрочки: сколько занято долгом и заказами в работе, сколько доступно. */
export function LimitBar({ fin, region }: { fin: Finance; region: RegionCode }) {
  if (!fin.limit) return null
  const pct = (v: number) => `${Math.min(100, (v / fin.limit) * 100)}%`
  const debtOk = Math.max(0, fin.debt - fin.overdue)
  return (
    <div className="limit">
      <div className="limit-bar" role="img" aria-label={`Лимит ${money(fin.limit, region)}, доступно ${money(fin.available, region)}`}>
        <span className="lb-over" style={{ width: pct(fin.overdue) }} />
        <span className="lb-debt" style={{ width: pct(debtOk) }} />
        <span className="lb-res" style={{ width: pct(fin.reserved) }} />
      </div>
      <div className="limit-legend tiny">
        {fin.overdue > 0 && (
          <span>
            <i className="lb-over" /> просрочено {money(fin.overdue, region)}
          </span>
        )}
        <span>
          <i className="lb-debt" /> долг {money(debtOk, region)}
        </span>
        {fin.reserved > 0 && (
          <span>
            <i className="lb-res" /> в работе {money(fin.reserved, region)}
          </span>
        )}
        <span>
          <i className="lb-free" /> доступно <b>{money(fin.available, region)}</b> из {money(fin.limit, region)}
        </span>
      </div>
    </div>
  )
}

export function CompanyName({ c, link = false }: { c: Company; link?: boolean }) {
  const t = (
    <>
      {companyTitle(c)} <span className="tiny dim">{REGIONS[c.country].code.toUpperCase()}</span>
    </>
  )
  return link ? <Link href={`/account/company?id=${c.id}`}>{t}</Link> : <span>{t}</span>
}

export function OrderRow({ o, c, now }: { o: Order; c?: Company; now: number }) {
  const rem = remainingOf(o)
  return (
    <Link className="orow" href={`/account/order?id=${o.id}`}>
      <span className="orow-main">
        <b className="mono">{o.number}</b>
        <span className="tiny dim">
          {date(o.createdAt)} · {o.lines.length} поз.{c ? ` · ${companyTitle(c)}` : ''}
        </span>
      </span>
      <span className="orow-st">
        <StatusBadge o={o} />
        <PayBadge o={o} now={now} />
      </span>
      <span className="orow-sum mono">
        {money(o.total, o.region)}
        {rem > 0 && rem < o.total && <span className="tiny dim">к оплате {money(rem, o.region)}</span>}
      </span>
      <Icon name="chev" size={14} className="orow-chev" />
    </Link>
  )
}

export function Empty({ icon, title, text, action }: { icon: string; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="panel empty">
      <span className="feature-ic">
        <Icon name={icon} size={22} />
      </span>
      <h3>{title}</h3>
      <p className="muted">{text}</p>
      {action}
    </div>
  )
}

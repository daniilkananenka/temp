'use client'

import Link from 'next/link'
import React from 'react'
import { buyerTitle, companyTitle, ORDER_STATUS, orderSteps, PAY_STATE, payStateOf, remainingOf, type Company, type Finance, type Order } from '@/lib/model'
import { formatMoney, roundMoney } from '@/lib/pricing'
import { Icon } from '../Icon'

export const money = (v: number) => formatMoney(v)
export const date = (t: number) => new Date(t).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
export const dateTime = (t: number) => new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export function StatusBadge({ o }: { o: Order }) {
  const s = ORDER_STATUS[o.status]
  return <span className={`st ${s.tone}`}>{s.label}</span>
}

export function PayBadge({ o, now }: { o: Order; now: number }) {
  const p = payStateOf(o, now)
  // Платить пока нечего (на проверке, собирается, отменён) — пустая ячейка, а не прочерк; место в колонке сохраняется
  if (p === 'none') return <span className="st-empty" aria-hidden="true" />
  return <span className={`st ${PAY_STATE[p].tone}`}>{PAY_STATE[p].label}</span>
}

export function OrderProgress({ o }: { o: Order }) {
  if (o.status === 'cancelled') return <div className="alert">Заказ отменён</div>
  return (
    <ol className="progress" aria-label="Ход заказа">
      {orderSteps(o).map((s) => (
        <li key={s.key} className={`${s.state}${s.late ? ' late' : ''}`} aria-current={s.state === 'now' ? 'step' : undefined}>
          <span className="pdot">{s.state === 'done' ? <Icon name="check" size={11} /> : null}</span>
          <span className="plabel">{s.label}</span>
        </li>
      ))}
    </ol>
  )
}

/** Статус организации: пока менеджер проверяет реквизиты */
export function StatusChip({ c }: { c: Company }) {
  return c.status === 'checking' ? <span className="st new">Проверяется</span> : null
}

/** Роль пользователя в организации */
export function RoleChip({ owner }: { owner: boolean }) {
  return <span className={`st ${owner ? 'info' : 'muted'}`}>{owner ? 'Владелец' : 'Участник'}</span>
}

/** Деньги по организации одной строкой — только факты по счетам, без лимитов и «доступно» */
export function MoneyLine({ fin }: { fin: Finance }) {
  const open = roundMoney(fin.toPay + fin.debt)
  if (fin.overdue > 0) return <p className="small bad">Просрочена оплата: {money(fin.overdue)}</p>
  if (open > 0) return <p className="small muted">К оплате по счетам: {money(open)}</p>
  return <p className="small muted">Неоплаченных счетов нет</p>
}

export function CompanyName({ c, link = false }: { c: Company; link?: boolean }) {
  const t = (
    <>
      {companyTitle(c)}
    </>
  )
  return link ? <Link href={`/account/company?id=${c.id}`}>{t}</Link> : <span>{t}</span>
}

export function OrderRow({ o, c, now, by }: { o: Order; c?: Company; now: number; by?: string }) {
  const rem = remainingOf(o)
  return (
    <Link className="orow" href={`/account/order?id=${o.id}`}>
      <span className="orow-main">
        <b className="mono">{o.number}</b>
        <span className="tiny dim">
          {date(o.createdAt)} · {o.lines.length} поз.{c ? ` · ${companyTitle(c)}` : !o.companyId ? ` · ${buyerTitle(o)}` : ''}
          {by && by !== 'вы' ? ` · оформил ${by}` : ''}
        </span>
      </span>
      <span className="orow-st">
        <StatusBadge o={o} />
        <PayBadge o={o} now={now} />
      </span>
      <span className="orow-sum mono">
        {money(o.total)}
        {rem > 0 && rem < o.total && <span className="tiny dim">к оплате {money(rem)}</span>}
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

export type AttentionItem = { key: string; tone: 'bad' | 'info'; icon: string; title: string; sub?: string; action?: React.ReactNode }

/**
 * «Требует внимания» — одна строка с числом и самым важным пунктом; по нажатию раскрывается компактный список.
 * Просрочка подсвечивает строку красным, остальное — спокойным синим. Нет пунктов — ничего не показываем.
 */
export function Attention({ items }: { items: AttentionItem[] }) {
  if (!items.length) return null
  const bad = items.some((i) => i.tone === 'bad')
  const first = items[0]
  return (
    <details className={`attn${bad ? ' bad' : ''}`}>
      <summary>
        <span className="attn-ic">
          <Icon name="bell" size={16} />
          <span className="attn-n">{items.length}</span>
        </span>
        <span className="attn-text">
          <b>Требует внимания</b>
          {/* Вторая строка есть всегда — шапка не меняет высоту при открытии и блок не дёргается */}
          <span className="attn-first">
            {first.title}
            {items.length > 1 && <span className="dim"> · и ещё {items.length - 1}</span>}
          </span>
          <span className="attn-open">Свернуть</span>
        </span>
        <Icon name="chev" size={14} className="attn-chev" />
      </summary>
      <ul className="attn-list">
        {items.map((i) => (
          <li key={i.key} className={i.tone}>
            <span className="attn-li-ic">
              <Icon name={i.icon} size={17} />
            </span>
            <span className="attn-body">
              <b>{i.title}</b>
              {i.sub && <span className="tiny">{i.sub}</span>}
            </span>
            {i.action && <span className="attn-act">{i.action}</span>}
          </li>
        ))}
      </ul>
    </details>
  )
}

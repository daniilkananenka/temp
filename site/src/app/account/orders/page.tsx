'use client'

import Link from 'next/link'
import React, { useState } from 'react'
import { Empty, OrderRow } from '@/components/account/bits'
import { useAccount } from '@/lib/client/auth'
import { companyTitle, payStateOf, type Order } from '@/lib/model'

const TABS: { key: string; label: string; test: (o: Order, now: number) => boolean }[] = [
  { key: 'all', label: 'Все', test: () => true },
  { key: 'work', label: 'В работе', test: (o) => ['review', 'approval', 'invoiced', 'assembling'].includes(o.status) },
  { key: 'pay', label: 'К оплате', test: (o, now) => o.status === 'invoiced' || ['awaiting', 'partial', 'overdue', 'due'].includes(payStateOf(o, now)) },
  { key: 'done', label: 'Завершённые', test: (o) => o.status === 'done' || o.status === 'cancelled' },
]

export default function OrdersPage() {
  const { now, orders, companies, companyOf } = useAccount()
  const [tab, setTab] = useState('all')
  const [company, setCompany] = useState('')
  const [q, setQ] = useState('')
  const t = TABS.find((x) => x.key === tab)!
  const needle = q.trim().toLowerCase()
  const skuNeedle = needle.replace(/[\s-]/g, '') // артикул ищем без учёта тире: IC-35b = IC35B
  const list = orders.filter(
    (o) =>
      t.test(o, now) &&
      (!company || o.companyId === company) &&
      (!needle || o.number.toLowerCase().includes(needle) || (o.po ?? '').toLowerCase().includes(needle) || o.lines.some((l) => (skuNeedle !== '' && (l.sku ?? '').toLowerCase().replace(/[\s-]/g, '').includes(skuNeedle)) || l.name.toLowerCase().includes(needle))),
  )

  return (
    <div className="stack-lg">
      <div className="dash-head">
        <h1 className="page-title">Заказы</h1>
        <Link className="btn btn-primary" href="/catalog">
          Новый заказ
        </Link>
      </div>
      <div className="toolbar">
        <div className="seg seg-sm" role="tablist">
          {TABS.map((x) => (
            <button key={x.key} type="button" role="tab" aria-pressed={tab === x.key} onClick={() => setTab(x.key)}>
              {x.label} <span className="n">{orders.filter((o) => x.test(o, now)).length}</span>
            </button>
          ))}
        </div>
        {companies.length > 1 && (
          <select aria-label="Юрлицо" value={company} onChange={(e) => setCompany(e.target.value)}>
            <option value="">Все юрлица</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {companyTitle(c)}
              </option>
            ))}
          </select>
        )}
        <input className="input input-sm" type="search" placeholder="Номер, № заявки, артикул" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Поиск по заказам" />
      </div>
      {list.length ? (
        <div className="olist">
          {list.map((o) => (
            <OrderRow key={o.id} o={o} c={companyOf(o)} now={now} />
          ))}
        </div>
      ) : (
        <Empty icon="box" title={orders.length ? 'Ничего не нашлось' : 'Заказов пока нет'} text={orders.length ? 'Измените фильтр' : 'Соберите корзину в каталоге и оформите заказ на своё юрлицо'} action={!orders.length ? <Link className="btn btn-primary" href="/catalog">Открыть каталог</Link> : undefined} />
      )}
    </div>
  )
}

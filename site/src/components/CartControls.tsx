'use client'

import React, { useState, useTransition } from 'react'
import { addToCartAction, updateCartQtyAction } from '@/app/(frontend)/actions'
import { track } from './analytics'
import { Icon } from './Icon'

type Currency = { symbol: string; digits: number }
const fmt = (v: number, c: Currency) =>
  `${v.toLocaleString('ru-RU', { minimumFractionDigits: c.digits, maximumFractionDigits: c.digits })} ${c.symbol}`

export function AddToCartButton({ id, qty, sku, label = 'В корзину', className = 'btn btn-primary btn-block btn-sm' }: { id: number; qty: number; sku?: string | null; label?: string; className?: string }) {
  const [pending, start] = useTransition()
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await addToCartAction([{ id, qty }])
          track('add_to_cart', { sku: sku ?? undefined, qty })
          setDone(true)
          setTimeout(() => setDone(false), 1800)
        })
      }
    >
      <Icon name={done ? 'check' : 'cart'} size={14} />
      {pending ? 'Добавляю…' : done ? 'Добавлено' : label}
    </button>
  )
}

/** Покупка в карточке товара: количество кратно мин. партии, живая опт-цена. */
export function BuyBox({
  id,
  sku,
  minOrder,
  unit,
  base,
  tiers,
  currency,
}: {
  id: number
  sku?: string | null
  minOrder: number
  unit: string
  base: number
  tiers: { minQty: number; discount: number }[]
  currency: Currency
}) {
  const [qty, setQty] = useState(minOrder)
  const [pending, start] = useTransition()
  const [done, setDone] = useState(false)
  const disc = tiers.reduce((b, t) => (qty >= t.minQty && t.discount > b ? t.discount : b), 0)
  const unitPrice = Math.round(base * (1 - disc / 100) * 10 ** currency.digits) / 10 ** currency.digits
  const next = tiers.filter((t) => t.minQty > qty).sort((a, b) => a.minQty - b.minQty)[0]
  const set = (v: number) => setQty(Math.max(minOrder, Math.floor(v) || minOrder))

  return (
    <div className="buybox">
      <div className="buy-row">
        <div className="qty" role="group" aria-label="Количество">
          <button type="button" onClick={() => set(qty - minOrder)} aria-label="Меньше">−</button>
          <input aria-label="Количество" inputMode="numeric" value={qty} onChange={(e) => set(Number(e.target.value.replace(/\D/g, '')))} />
          <button type="button" onClick={() => set(qty + minOrder)} aria-label="Больше">+</button>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-lg"
          style={{ flex: 1, minWidth: 180 }}
          disabled={pending}
          onClick={() =>
            start(async () => {
              await addToCartAction([{ id, qty }])
              track('add_to_cart', { sku: sku ?? undefined, qty })
              setDone(true)
              setTimeout(() => setDone(false), 2000)
            })
          }
        >
          <Icon name={done ? 'check' : 'cart'} size={16} /> {pending ? 'Добавляю…' : done ? 'Добавлено в корзину' : 'Добавить в корзину'}
        </button>
      </div>
      <div className="line-total">
        {qty.toLocaleString('ru-RU')} {unit} × {fmt(unitPrice, currency)}
        {disc > 0 && <span className="chip chip-green" style={{ marginLeft: 8 }}>−{disc}% за объём</span>} ={' '}
        <b>{fmt(unitPrice * qty, currency)}</b>
        {next && (
          <div className="tiny dim" style={{ marginTop: 4 }}>
            От {next.minQty.toLocaleString('ru-RU')} {unit} — скидка {next.discount}%.
          </div>
        )}
      </div>
    </div>
  )
}

export function CartQty({ id, qty, minOrder }: { id: number; qty: number; minOrder: number }) {
  const [value, setValue] = useState(qty)
  const [pending, start] = useTransition()
  const commit = (v: number) => {
    const n = Math.max(minOrder, Math.floor(v) || minOrder)
    setValue(n)
    start(() => updateCartQtyAction(id, n))
  }
  return (
    <div className="qty sm" aria-busy={pending} style={{ opacity: pending ? 0.6 : 1 }}>
      <button type="button" onClick={() => commit(value - minOrder)} aria-label="Меньше">−</button>
      <input aria-label="Количество" inputMode="numeric" value={value} onChange={(e) => setValue(Number(e.target.value.replace(/\D/g, '')) || 0)} onBlur={() => commit(value)} onKeyDown={(e) => e.key === 'Enter' && commit(value)} />
      <button type="button" onClick={() => commit(value + minOrder)} aria-label="Больше">+</button>
    </div>
  )
}

export function RemoveFromCart({ id }: { id: number }) {
  const [pending, start] = useTransition()
  return (
    <button type="button" className="link-btn" disabled={pending} onClick={() => start(() => updateCartQtyAction(id, 0))}>
      {pending ? 'Удаляю…' : 'Удалить'}
    </button>
  )
}

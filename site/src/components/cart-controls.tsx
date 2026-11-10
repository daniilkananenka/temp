'use client'

import Link from 'next/link'
import React, { useEffect, useState } from 'react'
import { addToCart } from '@/lib/client/cart'
import { useRegion } from '@/lib/client/region'
import { formatMoney, fmtQty, nextTier, normalizeQty, roundMoney, tierDiscount, type Prices } from '@/lib/pricing'
import { Icon } from './Icon'

export function AddToCartButton({ s, qty, label = 'В корзину', className = 'btn btn-primary btn-block btn-sm' }: { s: string; qty: number; label?: string; className?: string }) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => setDone(false), 1600)
    return () => clearTimeout(t)
  }, [done])
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        addToCart([{ s, q: qty }])
        setDone(true)
      }}
    >
      <Icon name={done ? 'check' : 'cart'} size={14} />
      {done ? 'Добавлено' : label}
    </button>
  )
}

/** Поле количества: шаг кратен упаковке, меньше минимальной партии не опускается. */
export function QtyInput({ value, onChange, min, step, size }: { value: number; onChange: (v: number) => void; min: number; step: number; size?: 'sm' }) {
  const inc = step > 1 ? step : min > 1 ? min : 1
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  const commit = (v: number) => {
    const n = normalizeQty(v, min, step)
    setText(String(n))
    if (n !== value) onChange(n)
  }
  return (
    <div className={`qty${size ? ' sm' : ''}`} role="group" aria-label="Количество">
      <button type="button" onClick={() => commit(value - inc)} aria-label="Меньше" disabled={value <= min}>
        <Icon name="minus" size={14} />
      </button>
      <input
        aria-label="Количество"
        inputMode="numeric"
        value={text}
        onChange={(e) => setText(e.target.value.replace(/\D/g, ''))}
        onBlur={() => commit(Number(text))}
        onKeyDown={(e) => e.key === 'Enter' && commit(Number(text))}
      />
      <button type="button" onClick={() => commit(value + inc)} aria-label="Больше">
        <Icon name="plus" size={14} />
      </button>
    </div>
  )
}

/** Блок покупки в карточке товара: живая опт-цена, подсказка до следующей скидки, паллета. */
export function BuyBox({ s, prices, minOrder, step, unit, palletQty }: { s: string; prices: Prices; minOrder: number; step: number; unit: string; palletQty: number | null }) {
  const region = useRegion()
  const [qty, setQty] = useState(minOrder)
  const [added, setAdded] = useState(0)
  const base = prices[region]
  const disc = tierDiscount(qty)
  const up = roundMoney(base * (1 - disc / 100), region === 'kz' ? 0 : 2)
  const next = nextTier(qty)
  const pallets = palletQty ? qty / palletQty : 0

  return (
    <div className="buybox">
      <div className="buy-row">
        <QtyInput value={qty} onChange={setQty} min={minOrder} step={step} />
        <button
          type="button"
          className="btn btn-primary btn-lg buy-btn"
          onClick={() => {
            addToCart([{ s, q: qty }], 'product')
            setAdded(qty)
          }}
        >
          <Icon name="cart" size={16} /> В корзину
        </button>
      </div>
      {palletQty ? (
        <div className="row tiny">
          <button type="button" className="chip chip-btn" onClick={() => setQty(palletQty)}>Паллета · {palletQty} {unit}</button>
          <button type="button" className="chip chip-btn" onClick={() => setQty(palletQty * 2)}>2 паллеты</button>
          {pallets > 0 && !Number.isInteger(pallets) && <span className="dim">≈ {pallets.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} паллеты</span>}
        </div>
      ) : null}
      <div className="line-total">
        {fmtQty(qty)} {unit} × {formatMoney(up, region)}
        {disc > 0 && <span className="chip chip-green">−{disc}% за объём</span>} = <b>{formatMoney(roundMoney(up * qty, region === 'kz' ? 0 : 2), region)}</b>
        {next && (
          <div className="tiny dim">
            От {fmtQty(next.minQty)} {unit} скидка {next.discount}%: {formatMoney(roundMoney(base * (1 - next.discount / 100), region === 'kz' ? 0 : 2), region)} за {unit}
          </div>
        )}
      </div>
      {added > 0 && (
        <div className="alert alert-ok row" role="status">
          <Icon name="check" size={15} /> Добавлено {fmtQty(added)} {unit}
          <span className="spacer" />
          <Link className="link" href="/cart">
            Перейти в корзину →
          </Link>
        </div>
      )}
    </div>
  )
}

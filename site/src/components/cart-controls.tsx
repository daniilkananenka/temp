'use client'

import { useEffect, useState } from 'react'
import { BASE_COLOR } from '@/lib/cms-content'
import { useContractDiscount } from '@/lib/client/auth'
import { addToCart, setQty, useCart } from '@/lib/client/cart'
import { useColorsFor } from '@/lib/client/cms'
import { formatMoney, fmtQty, nextTier, normalizeQty, packOf, packWord, roundMoney, tierDiscount, withMarkup } from '@/lib/pricing'
import { Icon } from './Icon'
import { toast } from './Toaster'

/**
 * Кнопка «В корзину» с мгновенной заменой на счётчик кратно коробке (шагу товара).
 */
export function CartActionButton({
  s,
  minOrder,
  step,
  color,
  size = 'sm',
  className = '',
}: {
  s: string
  minOrder: number
  step: number
  color?: string
  size?: 'sm' | 'lg'
  className?: string
}) {
  const cart = useCart()
  const normColor = color && color !== BASE_COLOR ? color : undefined
  const line = cart.find((x) => x.s === s && (x.c ?? undefined) === normColor)
  const qty = line?.q ?? 0
  const pack = packOf(step)
  const inc = pack > 1 ? pack : Math.max(1, minOrder)

  if (qty > 0) {
    const dec = () => {
      const next = qty - inc
      if (next < minOrder || next <= 0) setQty(s, 0, normColor)
      else setQty(s, next, normColor)
    }
    const add = () => setQty(s, qty + inc, normColor)

    return (
      <div className={`ux-stepper ${size === 'lg' ? 'lg' : 'sm'} ${className}`} role="group" aria-label="Количество в корзине">
        <button type="button" className="ux-step-btn" onClick={dec} aria-label="Уменьшить">
          <Icon name="minus" size={15} />
        </button>
        <span className="ux-step-val">{fmtQty(qty)}</span>
        <button type="button" className="ux-step-btn" onClick={add} aria-label="Увеличить">
          <Icon name="plus" size={15} />
        </button>
      </div>
    )
  }

  return (
    <button
      type="button"
      className={`ux-cart-btn ${size === 'lg' ? 'lg' : 'sm'} ${className}`}
      onClick={() => {
        const initial = normalizeQty(minOrder, minOrder, step)
        addToCart([{ s, q: initial, c: normColor }])
      }}
    >
      <Icon name="cart" size={size === 'lg' ? 18 : 15} />
      <span>В корзину</span>
    </button>
  )
}

export function AddToCartButton({
  s,
  qty,
  step = 1,
  className = 'btn-block',
}: {
  s: string
  qty: number
  step?: number
  label?: string
  className?: string
}) {
  return <CartActionButton s={s} minOrder={qty} step={step} className={className} />
}

export function QtyInput({
  value,
  onChange,
  min,
  step,
  size,
  own = false,
  unit = 'шт',
  compact = false,
}: {
  value: number
  onChange: (v: number) => void
  min: number
  step: number
  size?: 'sm'
  own?: boolean
  unit?: string
  compact?: boolean
}) {
  const pack = packOf(step)
  const boxed = pack > 1
  const shown = boxed ? Math.round(value / pack) : value
  const inc = boxed ? 1 : min > 1 ? min : 1
  const [text, setText] = useState(String(shown))
  useEffect(() => setText(String(shown)), [shown])
  const commit = (v: number) => {
    const n = normalizeQty(boxed ? v * pack : v, min, step)
    setText(String(boxed ? n / pack : n))
    if (n !== value) onChange(n)
  }
  return (
    <div className="qty-wrap">
      <div className={`qty${size ? ' sm' : ''}`} role="group" aria-label={boxed ? 'Количество упаковок' : 'Количество'}>
        <button type="button" onClick={() => commit(shown - inc)} aria-label="Меньше" disabled={value <= min}>
          <Icon name="minus" size={14} />
        </button>
        <input
          aria-label={boxed ? `Количество, ${packWord(own)}` : 'Количество'}
          inputMode="numeric"
          value={text}
          onChange={(e) => setText(e.target.value.replace(/\D/g, ''))}
          onBlur={() => commit(Number(text))}
          onKeyDown={(e) => e.key === 'Enter' && commit(Number(text))}
        />
        <button type="button" onClick={() => commit(shown + inc)} aria-label="Больше">
          <Icon name="plus" size={14} />
        </button>
      </div>
      {boxed && (
        <span className="qty-pack">
          {compact ? (
            <>
              {fmtQty(value)} {unit}
            </>
          ) : (
            <>
              {packWord(own)} × {fmtQty(pack)} {unit}
              <span className="dim"> = {fmtQty(value)} {unit}</span>
            </>
          )}
        </span>
      )}
    </div>
  )
}

export function StockChip({ stock }: { stock: 'in' | 'order' }) {
  return stock === 'in' ? <span className="chip chip-green">В наличии</span> : <span className="chip chip-amber">Под заказ</span>
}

/**
 * Современная строка цены в стиле маркетплейсов (WB / Ozon):
 * Акцентная цена, зачёркнутая старая цена, компактная плашка скидки.
 */
export function CardPrice({ price, old, sale }: { price: number; unit?: string; old?: number; sale?: number }) {
  const my = useContractDiscount()
  const baseOld = old && old > price ? old : price
  const finalPrice = my ? roundMoney(price * (1 - my.pct / 100)) : price
  const hasDiscount = finalPrice < baseOld
  const totalPct = hasDiscount ? Math.round((1 - finalPrice / baseOld) * 100) : sale ?? 0

  return (
    <div className="ux-price-row">
      <span className={`ux-price-main${hasDiscount ? ' sale' : ''}`}>{formatMoney(finalPrice)}</span>
      {hasDiscount && <s className="ux-price-old">{formatMoney(baseOld)}</s>}
      {totalPct > 0 && <span className="ux-disc-badge">−{totalPct}%</span>}
    </div>
  )
}

export function ContractPrice({ price, unit }: { price: number; unit: string }) {
  const my = useContractDiscount()
  const mine = my ? roundMoney(price * (1 - my.pct / 100)) : price
  if (!my || mine >= price) return null
  return (
    <div className="contract-price">
      <Icon name="shield" size={15} />
      <span>
        Ваша цена по договору {my.name}: <b className="mono">{formatMoney(mine)}</b> / {unit} <span className="good">−{my.pct}%</span>
      </span>
    </div>
  )
}

export function BuyBox({ s, colored, price, minOrder, step, unit, palletQty, own }: { s: string; colored: boolean; price: number; minOrder: number; step: number; unit: string; palletQty: number | null; own: boolean }) {
  const [qty, setQty] = useState(minOrder)
  const palette = useColorsFor(s, colored)
  const [color, setColor] = useState(BASE_COLOR)
  const pick = palette?.colors.find((c) => c.id === color) ?? null
  const inColor = !!pick && pick.id !== BASE_COLOR
  const base = inColor ? withMarkup(price, palette!.markup) : price
  const pack = packOf(step)
  const disc = tierDiscount(qty, pack)
  const up = roundMoney(base * (1 - disc / 100))
  const next = nextTier(qty, pack)
  const pallets = palletQty ? qty / palletQty : 0
  const word = packWord(own)

  return (
    <div className="buybox">
      {palette && (
        <div className="colors">
          <div className="colors-head">
            <span className="small">
              Цвет: <b>{pick?.name ?? 'Чёрный'}</b>
              {inColor && <span className="dim"> · +{palette.markup}% к цене</span>}
            </span>
          </div>
          <div className="swatches" role="radiogroup" aria-label="Цвет горшка">
            {palette.colors.map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={color === c.id} aria-label={c.name} title={c.name} style={{ background: c.hex }} onClick={() => setColor(c.id)} />
            ))}
          </div>
        </div>
      )}
      <div className="buy-row">
        <QtyInput value={qty} onChange={setQty} min={minOrder} step={step} own={own} unit={unit} />
        <button
          type="button"
          className="btn btn-primary btn-lg buy-btn"
          onClick={() => {
            addToCart([{ s, q: qty, c: inColor ? color : undefined }])
            toast({ text: `Добавлено в корзину: ${fmtQty(qty)} ${unit}${inColor ? `, ${pick!.name.toLowerCase()}` : ''}`, action: { label: 'Перейти в корзину', href: '/cart' }, key: 'cart' })
          }}
        >
          <Icon name="cart" size={16} /> В корзину
        </button>
      </div>
      {palletQty ? (
        <div className="row tiny">
          <button type="button" className="chip chip-btn" onClick={() => setQty(normalizeQty(palletQty, minOrder, step))}>Паллета · {fmtQty(palletQty)} {unit}</button>
          <button type="button" className="chip chip-btn" onClick={() => setQty(normalizeQty(palletQty * 2, minOrder, step))}>2 паллеты</button>
          {pallets >= 0.1 && !Number.isInteger(pallets) && <span className="dim">≈ {pallets.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} паллеты</span>}
        </div>
      ) : null}
      <div className="line-total">
        {fmtQty(qty)} {unit} × {formatMoney(up)}
        {disc > 0 && <span className="chip chip-green">−{disc}% за объём</span>} = <b>{formatMoney(roundMoney(up * qty))}</b>
        {next && (
          <div className="tiny dim">
            От {fmtQty(next.packs)} {pack > 1 ? word : unit} скидка {next.discount}%: {formatMoney(roundMoney(base * (1 - next.discount / 100)))} за {unit}
          </div>
        )}
      </div>
    </div>
  )
}

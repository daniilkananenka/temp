'use client'

import { useEffect, useState } from 'react'
import { BASE_COLOR } from '@/lib/cms-content'
import { useContractDiscount } from '@/lib/client/auth'
import { addToCart } from '@/lib/client/cart'
import { useColorsFor } from '@/lib/client/cms'
import { formatMoney, fmtQty, nextTier, normalizeQty, packOf, packWord, roundMoney, tierDiscount, withMarkup } from '@/lib/pricing'
import { Icon } from './Icon'
import { toast } from './Toaster'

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
        toast({ text: 'Товар добавлен в корзину', action: { label: 'Перейти в корзину', href: '/cart' }, key: 'cart' })
      }}
    >
      <Icon name={done ? 'check' : 'cart'} size={14} />
      {done ? 'Добавлено' : label}
    </button>
  )
}

/**
 * Поле количества. value — в единицах товара (так хранится корзина и заказ). Если товар продаётся
 * упаковками (step > 1), в поле — число коробок, рядом подпись «кор. × 100 шт»: клиент считает коробками.
 */
export function QtyInput({ value, onChange, min, step, size, own = false, unit = 'шт', compact = false }: { value: number; onChange: (v: number) => void; min: number; step: number; size?: 'sm'; own?: boolean; unit?: string; compact?: boolean }) {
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
          {/* В списке упаковка уже в своей колонке — под полем только итог в штуках */}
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

/** Наличие — по правилу каталога: своё производство в наличии, сопутствующее под заказ (в рабочей версии — из учётной системы) */
export function StockChip({ stock }: { stock: 'in' | 'order' }) {
  return stock === 'in' ? <span className="chip chip-green">В наличии</span> : <span className="chip chip-amber">Под заказ</span>
}

/** Цена в карточке: базовая, а после входа — ещё и цена по договору юрлица */
export function CardPrice({ price, unit, old }: { price: number; unit: string; old?: number }) {
  const my = useContractDiscount()
  const mine = my ? roundMoney(price * (1 - my.pct / 100)) : price
  return (
    <span className="price-stack">
      {old ? <s className="price-old">{formatMoney(old)}</s> : null}
      <span className={`price${old ? ' price-sale' : ''}`}>
        {formatMoney(price)}
        <small> / {unit}</small>
      </span>
      {/* Своя цена — только если после округления она действительно ниже: «ваша 0,13 р.» рядом с «0,13 р.» сбивает с толку */}
      {my && mine < price && (
        <span className="my-price" title={`Цена по договору ${my.name}`}>
          ваша цена <b>{formatMoney(mine)}</b>
        </span>
      )}
    </span>
  )
}

/** Цена по договору на странице товара — видна после входа */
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

/** Блок покупки в карточке товара: цвет, количество в коробках, живая цена со скидкой за объём, паллета. */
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
          {inColor && (
            <p className="tiny colors-note">
              {palletQty && qty >= palletQty ? (
                <>
                  <Icon name="factory" size={13} /> От паллеты — изготовим в цвете под ваш заказ
                </>
              ) : (
                <>
                  <Icon name="info" size={13} /> Цветные — в производство от паллеты{palletQty ? ` (${fmtQty(palletQty)} ${unit})` : ''}. Меньше паллеты — менеджер проверит остатки на складе и подтвердит заказ
                </>
              )}
            </p>
          )}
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

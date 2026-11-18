'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { CardItem } from '@/lib/card'
import { addToCart } from '@/lib/client/cart'
import { useStock } from '@/lib/client/cms'
import { formatMoney, fmtQty, packOf, packWord, roundMoney, unitPrice } from '@/lib/pricing'
import { CardPrice, QtyInput } from './cart-controls'
import { Icon } from './Icon'
import { toast } from './Toaster'

/**
 * Каталог списком — для профессионального покупателя, который знает горшки по артикулу:
 * всё видно сразу, количество и «в корзину» прямо в строке, как у Don Kwiat.
 */
export function ProductRows({ items }: { items: CardItem[] }) {
  return (
    <div className="prows" role="table" aria-label="Товары списком">
      <div className="prow prow-head" role="row">
        <span role="columnheader" className="pr-img" aria-hidden="true" />
        <span role="columnheader">Товар</span>
        <span role="columnheader">Размеры</span>
        <span role="columnheader">Упаковка</span>
        <span role="columnheader">Цена</span>
        <span role="columnheader">Количество</span>
      </div>
      {items.map((p) => (
        <Row key={p.slug} p={p} />
      ))}
    </div>
  )
}

function Row({ p }: { p: CardItem }) {
  const [qty, setQty] = useState(p.minOrder)
  const stock = useStock(p.slug, p.stock)
  const pack = packOf(p.step)
  const size = [p.volume ? `${String(p.volume).replace('.', ',')} л` : null, p.specs || p.chips.filter((c) => !c.endsWith(' л')).join(' · ') || null].filter(Boolean).join(' · ')
  return (
    <div className="prow" role="row">
      <Link className="pr-img" href={`/product/${p.slug}`} prefetch={false} aria-hidden="true" tabIndex={-1}>
        {p.img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/img/p/${p.img}-240.webp`} alt="" width={56} height={56} loading="lazy" decoding="async" />
        ) : (
          <Icon name="box" size={20} />
        )}
      </Link>
      <span className="pr-name" role="cell">
        {p.sku && <span className="mono tiny dim">{p.sku}</span>}
        <Link href={`/product/${p.slug}`} prefetch={false}>
          {p.name}
        </Link>
        <span className={`tiny ${stock === 'in' ? 'good' : 'warn-ink'}`}>{stock === 'in' ? 'В наличии' : 'Под заказ'}</span>
      </span>
      <span className="pr-size small" role="cell">
        {size || <span className="dim">—</span>}
      </span>
      <span className="pr-pack small" role="cell">
        {pack > 1 ? `${packWord(p.own)} ${fmtQty(pack)} ${p.unit}` : <span className="dim">поштучно</span>}
      </span>
      <span className="pr-price" role="cell">
        <CardPrice price={p.price} unit={p.unit} />
      </span>
      <span className="pr-buy" role="cell">
        <QtyInput size="sm" compact value={qty} onChange={setQty} min={p.minOrder} step={p.step} own={p.own} unit={p.unit} />
        <button
          type="button"
          className="btn btn-primary btn-sm"
          aria-label={`В корзину: ${p.name}`}
          onClick={() => {
            addToCart([{ s: p.slug, q: qty }])
            toast({ text: `Добавлено в корзину: ${fmtQty(qty)} ${p.unit} · ${formatMoney(roundMoney(unitPrice(p.price, qty, p.step) * qty))}`, action: { label: 'Перейти в корзину', href: '/cart' }, key: 'cart' })
          }}
        >
          <Icon name="cart" size={14} />
        </button>
      </span>
    </div>
  )
}

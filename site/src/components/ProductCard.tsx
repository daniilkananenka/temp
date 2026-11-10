import Link from 'next/link'
import React from 'react'
import type { Category, Media, Product } from '@/payload-types'
import type { RegionCode } from '@/lib/constants'
import { formatMoney } from '@/lib/pricing'
import { priceIn, type Currency } from '@/lib/site'
import { AddToCartButton } from './CartControls'
import { ProductImage } from './ProductImage'

export function ProductCard({ p, region, currency }: { p: Product; region: RegionCode; currency: Currency }) {
  const price = priceIn(p, region)
  const media = (p.images?.[0] && typeof p.images[0] === 'object' ? p.images[0] : null) as Media | null
  const cat = typeof p.category === 'object' ? (p.category as Category) : null
  const chips = (p.specs ?? []).filter((s) => s.label !== 'Артикул' && s.label !== 'Тип').slice(0, 2)
  return (
    <article className="pcard">
      <Link className="thumb" href={`/product/${p.slug}`} aria-label={p.name}>
        <ProductImage media={media} alt={p.name} categorySlug={cat?.slug} />
        {price == null && <span className="flag chip chip-amber">цена по запросу</span>}
      </Link>
      <div className="body">
        <span className="sku">{p.sku || cat?.title}</span>
        <Link href={`/product/${p.slug}`} className="pname">
          {p.name}
        </Link>
        {chips.length > 0 && (
          <div className="specs">
            {chips.map((s) => (
              <span key={s.label}>
                {s.label}: {s.value}
              </span>
            ))}
          </div>
        )}
        <div className="price-row">
          {price != null ? (
            <span className="price">
              {formatMoney(price, currency)}
              <small> / {p.unit}</small>
            </span>
          ) : (
            <span className="price req">Рассчитает менеджер</span>
          )}
          {(p.minOrder ?? 1) > 1 && <span className="moq">от {p.minOrder} {p.unit}</span>}
        </div>
        {price != null ? (
          <AddToCartButton id={p.id} qty={p.minOrder ?? 1} sku={p.sku} label={(p.minOrder ?? 1) > 1 ? `В корзину · ${p.minOrder} ${p.unit}` : 'В корзину'} />
        ) : (
          <Link href={`/product/${p.slug}#quote`} className="btn btn-ghost btn-block btn-sm">
            Запросить цену
          </Link>
        )}
      </div>
    </article>
  )
}

export function ProductGrid({ items, region, currency, cols = 4 }: { items: Product[]; region: RegionCode; currency: Currency; cols?: 3 | 4 }) {
  return (
    <div className={`grid cols-${cols}`}>
      {items.map((p) => (
        <ProductCard key={p.id} p={p} region={region} currency={currency} />
      ))}
    </div>
  )
}

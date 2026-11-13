import Link from 'next/link'
import type { CardItem } from '@/lib/card'
import { AddToCartButton } from './cart-controls'
import { Price, ProductImage } from './ui'

export function ProductCard({ p, eager = false }: { p: CardItem; eager?: boolean }) {
  return (
    <article className="pcard">
      <Link className="thumb" href={`/product/${p.slug}`} aria-label={p.name} prefetch={false}>
        <ProductImage img={p.img} alt={p.name} cat={p.cat} eager={eager} />
      </Link>
      <div className="body">
        <span className="sku">{p.sku ?? ' '}</span>
        <Link href={`/product/${p.slug}`} className="pname" prefetch={false}>
          {p.name}
        </Link>
        {p.chips.length > 0 && (
          <div className="specs">
            {p.chips.map((v) => (
              <span key={v}>{v}</span>
            ))}
          </div>
        )}
        <div className="price-row">
          <Price price={p.price} unit={p.unit} />
          {p.minOrder > 1 && <span className="moq">кратно {p.minOrder} {p.unit}</span>}
        </div>
        <AddToCartButton s={p.slug} qty={p.minOrder} label={p.minOrder > 1 ? `В корзину · ${p.minOrder}` : 'В корзину'} />
      </div>
    </article>
  )
}

export function ProductGrid({ items, cols = 4, eagerFirst = 0 }: { items: CardItem[]; cols?: 3 | 4; eagerFirst?: number }) {
  return (
    <div className={`grid cols-${cols} pgrid`}>
      {items.map((p, i) => (
        <ProductCard key={p.slug} p={p} eager={i < eagerFirst} />
      ))}
    </div>
  )
}

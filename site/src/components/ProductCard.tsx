import Link from 'next/link'
import type { CardItem } from '@/lib/card'
import { fmtQty, packOf, packWord } from '@/lib/pricing'
import { AddToCartButton, CardPrice } from './cart-controls'
import { ProductImage } from './ui'

/** Подпись упаковки: «кор. 100 шт» — клиент заказывает коробками */
export const packLabel = (p: Pick<CardItem, 'step' | 'own' | 'unit'>) => (packOf(p.step) > 1 ? `${packWord(p.own)} ${fmtQty(p.step)} ${p.unit}` : '')

export function ProductCard({ p, eager = false }: { p: CardItem; eager?: boolean }) {
  const pack = packLabel(p)
  return (
    <article className="pcard">
      <Link className="thumb" href={`/product/${p.slug}`} aria-label={p.name} prefetch={false}>
        <ProductImage img={p.img} alt={p.name} cat={p.cat} eager={eager} />
        {p.sale ? <span className="sale-badge">−{p.sale}%</span> : null}
      </Link>
      <div className="body">
        <span className="sku">{p.sku ?? ' '}</span>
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
          <CardPrice price={p.price} unit={p.unit} old={p.old} />
          {pack && <span className="moq">{pack}</span>}
        </div>
        <AddToCartButton s={p.slug} qty={p.minOrder} label={pack ? `В корзину · 1 ${packWord(p.own)}` : 'В корзину'} />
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

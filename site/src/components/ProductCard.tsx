import Link from 'next/link'
import type { CardItem } from '@/lib/card'
import { fmtQty, packOf, packWord } from '@/lib/pricing'
import { CardPrice, CartActionButton } from './cart-controls'
import { ProductImage } from './ui'

export const packLabel = (p: Pick<CardItem, 'step' | 'own' | 'unit'>) =>
  packOf(p.step) > 1 ? `${fmtQty(p.step)} ${p.unit}. в ${p.own ? 'коробке' : 'уп.'}` : ''

export const shortPackWord = (own: boolean) => packWord(own)

/**
 * Карточка товара в современной маркетплейс-стилистике (WB / Ozon):
 * - Мягкий студийный градиент без тяжёлых рамок, фото органично вливается в фон.
 * - Аккуратная визуальная инфографика поверх карточки: плашка формата («Литой» / «Формованный»),
 *   акцентная плашка объёма («0,55 л»), компактный стикер размеров («9×9×10 см») и упаковки («100 шт/кор»).
 * - Снизу чистая типографика: цена, название и мягкая кнопка «В корзину» -> мгновенный счётчик.
 */
export function ProductCard({ p, eager = false }: { p: CardItem; eager?: boolean }) {
  const pack = packOf(p.step)
  const formatTone = p.badge === 'ЛИТОЙ' ? 'solid' : p.badge === 'ФОРМОВАННЫЙ' ? 'soft' : 'neutral'
  const formatText =
    p.badge === 'ЛИТОЙ'
      ? 'Литой'
      : p.badge === 'ФОРМОВАННЫЙ'
        ? 'Мягкий'
        : p.badge
          ? p.badge.charAt(0) + p.badge.slice(1).toLowerCase()
          : null

  return (
    <article className="ux-pcard">
      <Link className="ux-pcard-media" href={`/product/${p.slug}`} aria-label={p.name} prefetch={false}>
        {/* Верхний ряд инфографики: формат слева, объём справа */}
        {(formatText || p.volLabel) && (
          <div className="ux-media-top">
            {formatText ? <span className={`ux-tag-format ${formatTone}`}>{formatText}</span> : <span />}
            {p.volLabel && <span className="ux-tag-vol">{p.volLabel}</span>}
          </div>
        )}

        {/* Фото товара с плавным встраиванием в студийный фон */}
        <div className="ux-media-photo">
          <ProductImage img={p.img} alt={p.name} cat={p.cat} eager={eager} />
        </div>

        {/* Нижний ряд инфографики: габариты и фасовка в коробке */}
        {(p.dims || pack > 1) && (
          <div className="ux-media-bottom">
            {p.dims && <span className="ux-tag-spec">{p.dims}</span>}
            {pack > 1 && (
              <span className="ux-tag-pack">
                {fmtQty(pack)} {p.unit}/{p.own ? 'кор' : 'уп'}
              </span>
            )}
          </div>
        )}
      </Link>

      <div className="ux-pcard-body">
        <CardPrice price={p.price} old={p.old} sale={p.sale} />
        <Link href={`/product/${p.slug}`} className="ux-pcard-name" prefetch={false}>
          {p.name}
        </Link>
        <CartActionButton s={p.slug} minOrder={p.minOrder} step={p.step} className="btn-block" />
      </div>
    </article>
  )
}

export function ProductGrid({ items, cols = 4, eagerFirst = 0 }: { items: CardItem[]; cols?: 3 | 4; eagerFirst?: number }) {
  return (
    <div className={`grid cols-${cols} pgrid ux-pgrid`}>
      {items.map((p, i) => (
        <ProductCard key={p.slug} p={p} eager={i < eagerFirst} />
      ))}
    </div>
  )
}

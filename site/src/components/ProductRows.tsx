'use client'

import Link from 'next/link'
import type { CardItem } from '@/lib/card'
import { CardPrice, CartActionButton } from './cart-controls'
import { Icon } from './Icon'

/**
 * Список товаров строками в современном мягком стиле WB / Ozon:
 * Скруглённая студийная миниатюра с плашкой объёма, чистая строка параметров,
 * акцентная цена и компактная кнопка «В корзину» -> счётчик.
 */
export function ProductRows({ items }: { items: CardItem[] }) {
  return (
    <div className="ux-prows" role="list" aria-label="Товары списком">
      {items.map((p) => (
        <Row key={p.slug} p={p} />
      ))}
    </div>
  )
}

const rememberCatalogOrigin = () => {
  try {
    sessionStorage.setItem('amina:pdp-from', `${window.location.pathname}${window.location.search}`)
  } catch {}
}

function Row({ p }: { p: CardItem }) {
  const parts = [p.dims ?? null, p.volLabel || null].filter(Boolean) as string[]

  return (
    <div className="ux-prow" role="listitem">
      <Link className="ux-prow-img" href={`/product/${p.slug}`} prefetch={false} aria-hidden="true" tabIndex={-1} onClick={rememberCatalogOrigin}>
        {p.img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/img/p/${p.img}-240.webp`} alt="" width={76} height={76} loading="lazy" decoding="async" />
        ) : (
          <Icon name="box" size={22} />
        )}
      </Link>
      <div className="ux-prow-body">
        <Link className="ux-prow-title" href={`/product/${p.slug}`} prefetch={false} onClick={rememberCatalogOrigin}>
          {p.name}
        </Link>
        {parts.length > 0 && (
          <div className="ux-prow-specs">
            {parts.map((part, i) => (
              <span key={i} className="ux-prow-spec-pill">
                {part}
              </span>
            ))}
          </div>
        )}
        <div className="ux-prow-foot">
          <CardPrice price={p.price} old={p.old} sale={p.sale} />
          <div className="ux-prow-action">
            <CartActionButton s={p.slug} minOrder={p.minOrder} step={p.step} />
          </div>
        </div>
      </div>
    </div>
  )
}

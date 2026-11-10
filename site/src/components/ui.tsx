import React from 'react'
import type { Product } from '@/lib/catalog'
import { formatMoney, unitPrice, type Prices } from '@/lib/pricing'
import { REGION_CODES, type RegionCode } from '@/lib/regions'
import { KindIcon } from './Icon'

/**
 * Содержимое, зависящее от страны, в статичной разметке: все три варианта,
 * лишние скрывает CSS по html[data-region]. Страница не ждёт JS и не мигает.
 */
export function R({ by, ru, kz, as: Tag = 'span' }: Record<RegionCode, React.ReactNode> & { as?: 'span' | 'div' }) {
  const v = { by, ru, kz }
  return (
    <>
      {REGION_CODES.map((c) => (
        <Tag key={c} data-r={c}>
          {v[c]}
        </Tag>
      ))}
    </>
  )
}

/** Одинаковый рендер для всех стран через функцию. */
export function PerRegion({ render, as }: { render: (c: RegionCode) => React.ReactNode; as?: 'span' | 'div' }) {
  return <R by={render('by')} ru={render('ru')} kz={render('kz')} as={as} />
}

export function Price({ price, qty, unit, className = 'price' }: { price: Prices; qty?: number; unit?: string; className?: string }) {
  return (
    <span className={className}>
      <PerRegion render={(c) => formatMoney(qty ? unitPrice(price[c], qty, c) : price[c], c)} />
      {unit && <small> / {unit}</small>}
    </span>
  )
}

const KIND_BY_CATEGORY: Record<string, string> = {
  'gorshki-myagkie': 'pot',
  'gorshki-litye': 'pot',
  gorshki: 'pot',
  kassety: 'cassette',
  grunt: 'bag',
  udobreniya: 'granules',
  agrotkan: 'roll',
  krepezh: 'pin',
  'kassety-dlya-rassady-transportnye-ramki-poddony': 'cassette',
  'soputstvuyushie-tovary-osmokot-agrotkan-i-tp': 'bag',
}

/** Фото товара: WebP нужного размера через srcset; без фото — честная заглушка по типу товара. */
export function ProductImage({
  img,
  alt,
  cat,
  sizes = '(max-width: 760px) 50vw, 300px',
  eager = false,
  alpha = false,
}: {
  img: string | null
  alt: string
  cat?: string
  sizes?: string
  eager?: boolean
  alpha?: boolean
}) {
  if (!img) {
    return (
      <div className="ph" role="img" aria-label={`${alt}: фото готовится`}>
        <KindIcon kind={KIND_BY_CATEGORY[cat ?? ''] ?? 'pot'} />
        <span>фото готовится</span>
      </div>
    )
  }
  const base = `/img/p/${img}`
  if (alpha) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`${base}-a560.webp`} alt={alt} width={560} height={560} loading={eager ? 'eager' : 'lazy'} decoding="async" fetchPriority={eager ? 'high' : undefined} />
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${base}-480.webp`}
      srcSet={`${base}-240.webp 240w, ${base}-480.webp 480w, ${base}-800.webp 800w`}
      sizes={sizes}
      alt={alt}
      width={480}
      height={480}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : undefined}
    />
  )
}

export const stockChip = (p: Pick<Product, 'stock'>) =>
  p.stock === 'in' ? <span className="chip chip-green">В наличии</span> : <span className="chip chip-amber">Под заказ</span>

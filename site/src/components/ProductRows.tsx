'use client'

import Link from 'next/link'
import { useMemo, type CSSProperties } from 'react'
import type { CardItem } from '@/lib/card'
import { CardPrice, CartActionButton } from './cart-controls'
import { SkuCopy } from './SkuCopy'
import { ProductImage } from './ui'

type SpecCol = {
  key: 'vol' | 'dims'
  label: string
  track: string
  get: (p: CardItem) => string | null
}

const volColumnLabel = (source: CardItem[]): string => {
  let hasWeight = false
  let hasVolume = false
  for (const p of source) {
    if (!p.volLabel) continue
    if (/(кг|(?:\s|^)г(?:\s|$))/i.test(p.volLabel)) hasWeight = true
    if (/(мл|л(?:\s|$))/i.test(p.volLabel)) hasVolume = true
  }
  if (hasWeight && hasVolume) return 'Объём / вес'
  if (hasWeight) return 'Фасовка'
  return 'Объём'
}

const detectColumns = (source: CardItem[]): SpecCol[] => {
  const cols: SpecCol[] = []
  if (source.some((p) => Boolean(p.volLabel))) {
    cols.push({
      key: 'vol',
      label: volColumnLabel(source),
      track: 'minmax(74px, 0.46fr)',
      get: (p) => p.volLabel ?? null,
    })
  }
  if (source.some((p) => Boolean(p.dims))) {
    cols.push({
      key: 'dims',
      label: 'Размеры',
      track: 'minmax(110px, 0.72fr)',
      get: (p) => p.dims ?? null,
    })
  }
  return cols
}

const rememberCatalogOrigin = () => {
  try {
    sessionStorage.setItem('amina:pdp-from', `${window.location.pathname}${window.location.search}`)
  } catch {}
}

/**
 * Построчный вывод каталога:
 * - На телефоне: компактные горизонтальные карточки с фото, названием, пиллами характеристик и ценой.
 * - На ПК (>= 761px): структурированная таблица с заголовком и колонками характеристик.
 */
export function ProductRows({ items, columnSource }: { items: CardItem[]; columnSource?: CardItem[] }) {
  const source = columnSource && columnSource.length > 0 ? columnSource : items
  const cols = useMemo(() => detectColumns(source), [source])
  const gridCols = useMemo(
    () =>
      [
        '64px',
        'minmax(200px, 2.2fr)',
        ...cols.map((c) => c.track),
        'minmax(114px, 0.68fr)',
        '152px',
      ].join(' '),
    [cols],
  )

  return (
    <div
      className="ux-prows"
      role="table"
      aria-label="Товары таблицей"
      style={{ '--ptable-cols': gridCols } as CSSProperties}
    >
      <div className="ux-prows-table">
        <div className="ux-prows-head" role="row">
          <div className="ux-prows-th photo" role="columnheader" aria-label="Фото" />
          <div className="ux-prows-th name" role="columnheader">
            Наименование
          </div>
          {cols.map((col) => (
            <div key={col.key} className="ux-prows-th spec" role="columnheader">
              {col.label}
            </div>
          ))}
          <div className="ux-prows-th price" role="columnheader">
            Цена
          </div>
          <div className="ux-prows-th action" role="columnheader" aria-label="Действие" />
        </div>

        <div className="ux-prows-body" role="rowgroup">
          {items.map((p, i) => (
            <Row key={p.slug} p={p} cols={cols} eager={i < 4} />
          ))}
        </div>
      </div>
    </div>
  )
}

function Row({ p, cols, eager }: { p: CardItem; cols: SpecCol[]; eager: boolean }) {
  const mobileParts = [p.dims ?? null, p.volLabel || null].filter(Boolean) as string[]

  return (
    <div className="ux-prow" role="row">
      <div className="ux-thumb-col ux-prow-thumb-col">
        <Link
          className="ux-prow-img"
          href={`/product/${p.slug}`}
          prefetch={false}
          aria-hidden="true"
          tabIndex={-1}
          onClick={rememberCatalogOrigin}
        >
          <div
            className="ux-media-photo"
            style={
              p.imgScale
                ? ({
                    '--img-scale': p.imgScale[0],
                    '--img-x': `${p.imgScale[1]}%`,
                    '--img-y': `${p.imgScale[2]}%`,
                  } as CSSProperties)
                : undefined
            }
          >
            <ProductImage img={p.img} alt="" cat={p.cat} sizes="64px" eager={eager} />
          </div>
        </Link>
        {p.sku && <SkuCopy sku={p.sku} variant="under" className="ux-prow-sku-mob" />}
      </div>

      <div className="ux-prow-body">
        <div className="ux-prow-title-cell">
          <Link className="ux-prow-title" href={`/product/${p.slug}`} prefetch={false} onClick={rememberCatalogOrigin}>
            {p.name}
          </Link>
          {p.sku && <SkuCopy sku={p.sku} variant="inline" className="ux-prow-sku-desk" />}
        </div>

        {mobileParts.length > 0 && (
          <div className="ux-prow-specs">
            {mobileParts.map((part, i) => (
              <span key={i} className="ux-prow-spec-pill">
                {part}
              </span>
            ))}
          </div>
        )}

        {cols.map((col) => {
          const val = col.get(p)
          return (
            <div key={col.key} className="ux-prow-col" role="cell">
              {val ? <span>{val}</span> : <span className="ux-prow-dash">—</span>}
            </div>
          )
        })}

        <div className="ux-prow-foot">
          <div className="ux-prow-price-cell" role="cell">
            <CardPrice price={p.price} unit={p.unit} step={p.step} old={p.old} sale={p.sale} />
          </div>
          <div className="ux-prow-action" role="cell">
            <CartActionButton s={p.slug} minOrder={p.minOrder} step={p.step} unit={p.unit} />
          </div>
        </div>
      </div>
    </div>
  )
}

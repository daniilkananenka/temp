'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useMemo } from 'react'
import { cardFromIndex } from '@/lib/card'
import { collectionState, STATE_LABEL } from '@/lib/cms'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { useCollections } from '@/lib/client/cms'
import { useHydrated } from '@/lib/client/store'
import { accentStyle, COLLECTION_ICON } from './collections'
import { Icon } from './Icon'
import { ProductCard } from './ProductCard'

/**
 * Страница подборки: плавная цветная шапка с мягким скруглением и WB-карточки товаров.
 */
export function CollectionPage() {
  const params = useSearchParams()
  const slug = params.get('c') ?? ''
  const preview = params.get('preview') === '1'
  const hydrated = useHydrated()
  const all = useCollections()
  const c = all.find((x) => x.slug === slug)
  const state = c ? collectionState(c) : null
  const visible = !!c && (state === 'live' || preview)
  const idx = useCatalogIndex(visible)

  const items = useMemo(() => {
    if (!c || !idx) return null
    return c.items.flatMap((s, i) => {
      const it = idx.get(s)
      return it ? [{ ...cardFromIndex(it), rank: i }] : []
    })
  }, [c, idx])

  useEffect(() => {
    if (c && visible) document.title = `${c.title} · Amina`
  }, [c, visible])

  if (!hydrated) return <div className="ux-app-page wrap coll-loading" />

  if (!c || !visible) {
    return (
      <div className="ux-app-page wrap">
        <div className="ux-white-card ux-empty-block" style={{ marginInline: 'auto' }}>
          <h1 className="ux-empty-title">Подборка больше не действует</h1>
          <p className="ux-empty-sub">Все товары доступны в каталоге</p>
          <Link className="ux-primary-cta" href="/catalog">
            Открыть каталог
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="ux-app-page">
      {state !== 'live' && (
        <div className="coll-preview">
          <div className="wrap">
            <Icon name="eye" size={15} />
            <span>
              Предпросмотр · <b>{STATE_LABEL[state!].label}</b>
            </span>
          </div>
        </div>
      )}

      <section className="ux-coll-banner" style={accentStyle(c)}>
        <div className="wrap ux-coll-banner-in">
          <Link className="ux-coll-back" href="/catalog" aria-label="Назад в каталог">
            <Icon name="back" size={19} />
          </Link>
          <span className="ux-coll-banner-ic" aria-hidden="true">
            <Icon name={COLLECTION_ICON[c.slug] ?? 'layers'} size={34} />
          </span>
          <h1>{c.title}</h1>
          {c.lead && <p>{c.lead}</p>}
        </div>
      </section>

      <div className="wrap ux-coll-grid-wrap">
        {items ? (
          items.length ? (
            <div className="ux-sheet-card ux-cat-products-sheet">
              <div className="grid cols-4 pgrid ux-pgrid">
                {items.map((p, i) => (
                  <ProductCard key={p.slug} p={p} eager={i < 2} />
                ))}
              </div>
            </div>
          ) : (
            <p className="muted center" style={{ paddingBlock: 32 }}>
              В подборке пока нет товаров
            </p>
          )
        ) : (
          <div className="skeleton" style={{ height: 320 }} />
        )}
      </div>
    </div>
  )
}

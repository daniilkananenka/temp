'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useMemo } from 'react'
import { cardFromIndex, type CardItem } from '@/lib/card'
import { collectionState, STATE_LABEL } from '@/lib/cms'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { useCollections } from '@/lib/client/cms'
import { useHydrated } from '@/lib/client/store'
import { openCatalogOverlay } from './CatalogOverlay'
import { accentStyle, COLLECTION_ICON } from './collections'
import { Icon } from './Icon'
import { ProductCard } from './ProductCard'
import { CollectionSkeleton, ProductGridSkeleton } from './Skeletons'

const COLL_HEADER_META: Record<string, { tone: string; desc: string; img: string }> = {
  'vsyo-dlya-klubniki': {
    tone: 'strawberry',
    desc: 'Кассеты для клубники, агроткань, спанбонд, субстрат',
    img: '/img/promo/strawberry-cutout.webp?v=4',
  },
  'teplica-i-parnik': {
    tone: 'pots',
    desc: 'Минипарники, поддоны, спанбонд, сетка',
    img: '/img/promo/greenhouse-cutout.webp?v=4',
  },
  'start-sezona-rassady': {
    tone: 'cassettes',
    desc: 'Кассеты 40–104 яч., поддоны, торф, удобрения',
    img: '/img/promo/fb453b38576c.webp?v=4',
  },
  'vsyo-dlya-golubiki': {
    tone: 'blueberry',
    desc: 'Контейнеры 10–35 л, кислый торф, кора, удобрения',
    img: '/img/promo/blueberry-cutout.webp?v=4',
  },
}

/**
 * Страница подборки: пастельная шапка в стиле карточек на главной (вырезка + текст) и WB-карточки товаров.
 * Для стандартных подборок товары приходят из seedCards сразу (0 мс без запроса index.json).
 */
export function CollectionPage({ seedCards = {} }: { seedCards?: Record<string, CardItem> }) {
  const params = useSearchParams()
  const slug = params.get('c') ?? ''
  const preview = params.get('preview') === '1'
  const hydrated = useHydrated()
  const all = useCollections()
  const c = all.find((x) => x.slug === slug)
  const state = c ? collectionState(c) : null
  const visible = !!c && (state === 'live' || preview)

  // Индекс грузим только если в подборке есть товары, которых нет в seedCards (например, правка из CMS)
  const needsIndex = useMemo(() => {
    if (!c || !visible) return false
    return c.items.some((s) => !(s in seedCards))
  }, [c, visible, seedCards])

  const idx = useCatalogIndex(needsIndex)

  const items = useMemo(() => {
    if (!c) return null
    if (needsIndex && !idx) return null
    return c.items.flatMap((s, i) => {
      const seeded = seedCards[s]
      if (seeded) return [{ ...seeded, rank: i }]
      const it = idx?.get(s)
      return it ? [{ ...cardFromIndex(it), rank: i }] : []
    })
  }, [c, needsIndex, idx, seedCards])

  useEffect(() => {
    if (c && visible) document.title = `${c.title} · Amina`
  }, [c, visible])

  if (!hydrated && !c) return <CollectionSkeleton />

  if (!c || !visible) {
    return (
      <div className="ux-app-page wrap">
        <div className="ux-white-card ux-empty-block" style={{ marginInline: 'auto' }}>
          <h1 className="ux-empty-title">Подборка больше не действует</h1>
          <p className="ux-empty-sub">Все товары доступны в каталоге</p>
          <button type="button" className="ux-primary-cta" onClick={openCatalogOverlay}>
            Открыть каталог
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="ux-app-page ux-coll-page">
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

      {(() => {
        const meta = COLL_HEADER_META[c.slug]
        return (
          <section
            className={`ux-coll-banner${meta ? ` has-art pal-${meta.tone}` : ''}`}
            style={meta ? undefined : accentStyle(c)}
          >
            <div className="wrap ux-coll-banner-in">
              <div className="ux-coll-banner-copy">
                {!meta && (
                  <span className="ux-coll-banner-ic" aria-hidden="true">
                    <Icon name={COLLECTION_ICON[c.slug] ?? 'layers'} size={34} />
                  </span>
                )}
                <h1>{c.title}</h1>
                {(meta?.desc || c.lead) && <p>{meta?.desc || c.lead}</p>}
              </div>
              {meta?.img && (
                <span className="ux-coll-banner-art" aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={meta.img} alt="" width={340} height={280} loading="eager" decoding="async" />
                </span>
              )}
            </div>
          </section>
        )
      })()}

      <div className="wrap ux-coll-grid-wrap">
        {items ? (
          items.length ? (
            <div className="ux-sheet-card ux-cat-products-sheet">
              <div className="grid cols-4 pgrid ux-pgrid">
                {items.map((p, i) => (
                  <ProductCard key={p.slug} p={p} eager={i < 4} />
                ))}
              </div>
            </div>
          ) : (
            <p className="muted center" style={{ paddingBlock: 32 }}>
              В подборке пока нет товаров
            </p>
          )
        ) : (
          <div className="ux-sheet-card ux-cat-products-sheet">
            <ProductGridSkeleton count={10} />
          </div>
        )}
      </div>
    </div>
  )
}

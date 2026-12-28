'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { cardFromIndex, type CardItem } from '@/lib/card'
import { collectionState, STATE_LABEL } from '@/lib/cms'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { useCollections } from '@/lib/client/cms'
import { useHydrated } from '@/lib/client/store'
import { openCatalogOverlay } from './CatalogOverlay'
import { accentStyle, CollectionCover, Thumbs, type ItemInfo } from './collections'
import { Icon } from './Icon'
import { ProductCard } from './ProductCard'
import { CollectionSkeleton, ProductGridSkeleton } from './Skeletons'

/**
 * Страница подборки: приглушённая шапка в стиле баннеров на главной (фото товаров на белом фоне) и карточки товаров.
 * Для стандартных подборок товары приходят из seedCards сразу (0 мс без запроса index.json).
 */
export function CollectionPage({ seedCards = {} }: { seedCards?: Record<string, CardItem> }) {
  const router = useRouter()
  const params = useSearchParams()
  const slug = params.get('c') ?? ''
  const preview = params.get('preview') === '1'
  const hydrated = useHydrated()
  const all = useCollections()
  const c = all.find((x) => x.slug === slug)
  const state = c ? collectionState(c) : null
  const visible = !!c && (state === 'live' || preview)
  const [returnHref, setReturnHref] = useState('/')
  const [canHistoryBack, setCanHistoryBack] = useState(false)

  useEffect(() => {
    try {
      const from = sessionStorage.getItem('amina:coll-from')
      if (from && from.startsWith('/') && !from.startsWith('//') && !from.startsWith('/collection') && !from.startsWith('/product/')) {
        setReturnHref(from)
        setCanHistoryBack(window.history.length > 1)
        return
      }
      const sameOriginRef = document.referrer && new URL(document.referrer).origin === window.location.origin
      if (sameOriginRef) {
        const refUrl = new URL(document.referrer)
        const refPath = `${refUrl.pathname}${refUrl.search}`
        if (!refPath.startsWith('/collection') && !refPath.startsWith('/product/')) {
          setReturnHref(refPath)
        }
        setCanHistoryBack(window.history.length > 1)
      }
    } catch {
      setCanHistoryBack(false)
    }
  }, [])

  const handleBackClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!canHistoryBack) return
    e.preventDefault()
    router.back()
  }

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

  const info: ItemInfo = useCallback(
    (s) => {
      const seeded = seedCards[s]
      if (seeded) return { i: seeded.img, p: seeded.price }
      const it = idx?.get(s)
      return it ? { i: it.i, p: it.p } : undefined
    },
    [seedCards, idx],
  )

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
    <div className="ux-app-page ux-coll-page" style={accentStyle(c)}>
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

      <section
        className={`ux-coll-banner has-prod${c.cover?.kind === 'photo' ? ' has-photo' : ''}`}
        style={accentStyle(c)}
      >
        <div className="ux-coll-mob-top">
          <Link
            href={returnHref}
            className="ux-back-link is-on-tint ux-coll-mob-back"
            aria-label="Назад"
            prefetch={false}
            onClick={handleBackClick}
          >
            <Icon name="back" size={15} />
            <span>Назад</span>
          </Link>
        </div>
        <div className="wrap ux-coll-banner-in">
          <div className="ux-coll-banner-copy">
            <Link
              href={returnHref}
              className="ux-back-link is-on-tint ux-coll-desk-back"
              aria-label="Назад"
              prefetch={false}
              onClick={handleBackClick}
            >
              <Icon name="back" size={15} />
              <span>Назад</span>
            </Link>
            <h1>{c.title}</h1>
            {c.lead && <p>{c.lead}</p>}
          </div>
          <span className="ux-coll-banner-media" aria-hidden="true">
            <CollectionCover c={c} eager />
            {c.cover?.kind !== 'photo' && <Thumbs c={c} info={info} n={2} />}
          </span>
        </div>
      </section>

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

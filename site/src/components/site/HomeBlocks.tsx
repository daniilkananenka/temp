'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cardFromIndex, type CardItem } from '@/lib/card'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { useHome, useLivePosts } from '@/lib/client/cms'
import { Icon } from '../Icon'
import { ProductGrid } from '../ProductCard'
import { PostCard } from './News'

/**
 * «Новинки» на главной — товары выбирает маркетинг в CMS (Главная → Новинки).
 * Исходный набор отрисован при сборке (seed); если в CMS список другой — карточки собираются из индекса каталога.
 */
export function HomeNovelties({ seed }: { seed: CardItem[] }) {
  const { novelties } = useHome()
  const same = novelties.length === seed.length && novelties.every((s, i) => seed[i]?.slug === s)
  const idx = useCatalogIndex(!same)
  const items = useMemo(() => {
    if (same) return seed
    if (!idx) return null
    return novelties.flatMap((s) => {
      const i = idx.get(s)
      return i ? [cardFromIndex(i)] : []
    })
  }, [same, seed, idx, novelties])
  if (items && !items.length) return null
  return (
    <section className="section" aria-labelledby="new-h">
      <div className="wrap">
        <div className="section-head">
          <div>
            <div className="eyebrow">Новинки</div>
            <h2 id="new-h">Новое в каталоге</h2>
          </div>
          <Link className="btn btn-ghost" href="/catalog" prefetch={false}>
            Весь каталог <Icon name="chev" size={14} />
          </Link>
        </div>
        {items ? <ProductGrid items={items} /> : <div className="skeleton" style={{ height: 360 }} />}
      </div>
    </section>
  )
}

/** Акции на главной: по три карточки в ряд, листаются стрелками и пальцем. Записи и порядок — в CMS «Акции и новости» */
export function HomePromos() {
  const posts = useLivePosts()
  const promos = posts.filter((p) => p.kind === 'promo')
  const track = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const update = () => {
    const t = track.current
    if (t) setEdge({ start: t.scrollLeft < 8, end: t.scrollLeft + t.clientWidth >= t.scrollWidth - 8 })
  }
  useEffect(update, [promos.length])
  const go = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * track.current.clientWidth, behavior: 'smooth' })
  if (!promos.length) return null
  return (
    <section className="section promos-section" aria-labelledby="promo-h">
      <div className="wrap">
        <div className="section-head">
          <div>
            <div className="eyebrow">Акции</div>
            <h2 id="promo-h">Сейчас выгодно</h2>
          </div>
          <div className="row">
            {promos.length > 3 && (
              <span className="promo-arrows">
                <button type="button" className="icon-btn-sm" aria-label="Назад" disabled={edge.start} onClick={() => go(-1)}>
                  <Icon name="back" size={15} />
                </button>
                <button type="button" className="icon-btn-sm" aria-label="Дальше" disabled={edge.end} onClick={() => go(1)}>
                  <Icon name="arrow" size={15} />
                </button>
              </span>
            )}
            <Link className="btn btn-ghost" href="/news?tab=promo" prefetch={false}>
              Все акции <Icon name="chev" size={14} />
            </Link>
          </div>
        </div>
        <div className="promo-track" ref={track} onScroll={update}>
          {promos.map((p) => (
            <PostCard key={p.id} p={p} />
          ))}
        </div>
      </div>
    </section>
  )
}

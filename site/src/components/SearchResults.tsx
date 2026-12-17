'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { cardFromIndex, type CardItem } from '@/lib/card'
import { SEARCH_EVENT, searchIndex, useCatalogIndex } from '@/lib/client/catalog-index'
import { SearchBox } from './header-client'
import { Icon } from './Icon'
import { ProductCard } from './ProductCard'
import { ProductGridSkeleton } from './Skeletons'

const PAGE = 24
const POPULAR = ['кассета', 'горшок литой', 'агроткань', 'субстрат', 'осмокот', 'кашпо']
type Sections = Record<string, { title: string; top: string }>

/**
 * Выдача поиска: нативный верхний поиск на телефоне + чистая сетка WB-карточек
 * или лаконичный пустой экран с кнопкой «Оставить заявку» (ведёт в чат с менеджером).
 */
export function SearchResults({ sections }: { sections?: Sections }) {
  void sections
  const params = useSearchParams()
  const q = (params.get('q') ?? '').trim()
  const idx = useCatalogIndex()
  const [limit, setLimit] = useState(PAGE)

  useEffect(() => {
    setLimit(PAGE)
    window.dispatchEvent(new CustomEvent(SEARCH_EVENT, { detail: q }))
    document.title = q ? `${q} · Поиск · Amina` : 'Поиск · Amina'
  }, [q])

  const list: CardItem[] = useMemo(
    () => (idx && q ? searchIndex(idx, q, Infinity).map(cardFromIndex) : []),
    [idx, q],
  )

  return (
    <div className="ux-app-page">
      <div className="ux-mobile-search-bar with-back">
        <Link className="ux-circle-btn" href="/catalog" aria-label="Назад в каталог">
          <Icon name="back" size={19} />
        </Link>
        <div className="ux-mobile-search-grow">
          <SearchBox />
        </div>
      </div>

      <div className="wrap ux-search-page">
        {!q ? (
          <div className="ux-sheet-card ux-empty-block">
            <h1 className="ux-empty-title">Поиск по каталогу</h1>
            <div className="ux-filter-pills" style={{ marginTop: 4 }}>
              {POPULAR.map((p) => (
                <Link key={p} className="ux-fpill" href={`/search?q=${encodeURIComponent(p)}`} prefetch={false}>
                  {p}
                </Link>
              ))}
            </div>
          </div>
        ) : !idx ? (
          <div className="ux-sheet-card">
            <ProductGridSkeleton count={6} />
          </div>
        ) : list.length > 0 ? (
          <div className="ux-sheet-card ux-cat-products-sheet">
            <h1 className="ux-search-query">{q}</h1>
            <div className="grid cols-4 pgrid ux-pgrid">
              {list.slice(0, limit).map((p, i) => (
                <ProductCard key={p.slug} p={p} eager={i < 2} />
              ))}
            </div>
            {list.length > limit && (
              <div className="more">
                <button type="button" className="ux-secondary-cta auto" onClick={() => setLimit((l) => l + PAGE)}>
                  Показать ещё {Math.min(PAGE, list.length - limit)}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="ux-sheet-card ux-empty-block centered">
            <div className="ux-empty-icon" aria-hidden="true">
              <Icon name="search" size={28} />
            </div>
            <h1 className="ux-empty-title">Ничего не нашлось по запросу</h1>
            <Link className="ux-primary-cta ux-empty-cta" href="/catalog">
              Перейти в каталог
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

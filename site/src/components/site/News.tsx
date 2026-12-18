'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { postHref, type Post } from '@/lib/cms-content'
import { cardFromIndex } from '@/lib/card'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { useLivePosts, usePostsState } from '@/lib/client/cms'
import { useHydrated } from '@/lib/client/store'
import { accentStyle, CollectionCover } from '../collections'
import { openCatalogOverlay } from '../CatalogOverlay'
import { Icon } from '../Icon'
import { ProductGrid } from '../ProductCard'
import { NewsItemSkeleton, NewsListSkeleton } from '../Skeletons'
import { RichText } from './RichText'

export const postDate = (d: string) => d.split('-').reverse().join('.')

const VIEW_KEY = 'amina-news-view'
const BLOCKED_LINKS = ['/info/payment', '/info/how-to-order', '/info/custom', '/admin']

function NewsCover({ p, ratio, eager }: { p: Post; ratio: '16x9' | 'square' | '1x1'; eager?: boolean }) {
  const ratioClass = ratio === '1x1' ? 'sq' : ratio === 'square' ? 'square' : 'wide'
  return (
    <span
      className={`ux-news-cover ${ratioClass}${p.cover?.kind === 'image' ? ' full' : ''}`}
      style={accentStyle({ accent: p.kind === 'promo' ? 'clay' : 'green' })}
    >
      {p.cover ? (
        <CollectionCover
          c={{
            id: p.id,
            slug: p.slug,
            title: p.title,
            lead: '',
            text: '',
            accent: p.kind === 'promo' ? 'clay' : 'green',
            cover: p.cover,
            items: [],
            status: 'live',
            home: false,
            updatedAt: 0,
          }}
          eager={eager}
        />
      ) : (
        <span className="ux-news-cover-ph" aria-hidden="true">
          <Icon name={p.kind === 'promo' ? 'spark' : 'doc'} size={ratio === '1x1' ? 22 : 30} />
        </span>
      )}
    </span>
  )
}

function ArticleCover({ p }: { p: Post }) {
  if (!p.cover) return null
  const hasPhotoBackdrop = p.cover.kind === 'image' || p.cover.kind === 'photo'
  const coll = {
    id: p.id,
    slug: p.slug,
    title: p.title,
    lead: '',
    text: '',
    accent: (p.kind === 'promo' ? 'clay' : 'green') as 'clay' | 'green',
    cover: p.cover,
    items: [],
    status: 'live' as const,
    home: false,
    updatedAt: 0,
  }
  return (
    <span className="ux-news-cover hero" style={accentStyle({ accent: coll.accent })}>
      {hasPhotoBackdrop && (
        <span className="ux-news-cover-bg" aria-hidden="true">
          <CollectionCover c={coll} eager />
        </span>
      )}
      <span className="ux-news-cover-fg">
        <CollectionCover c={coll} eager />
      </span>
    </span>
  )
}

/** Карточка записи в формате 1:1 (также используется для превью в CMS) */
export function PostCard({ p }: { p: Post }) {
  return (
    <Link className="ux-news-card" href={postHref(p)} prefetch={false}>
      <NewsCover p={p} ratio="square" />
      <span className="ux-news-card-body">
        <span className="ux-news-card-title">{p.title}</span>
        <span className="ux-news-card-date">{postDate(p.date)}</span>
      </span>
    </Link>
  )
}

/** Компактная строка записи 1:1 (Figma 60:1437) */
function PostCompactRow({ p }: { p: Post }) {
  return (
    <Link className="ux-news-row" href={postHref(p)} prefetch={false}>
      <span className="ux-news-row-body">
        <span className="ux-news-row-title">{p.title}</span>
        {p.lead && <span className="ux-news-row-lead">{p.lead}</span>}
        <span className="ux-news-row-date">{postDate(p.date)}</span>
      </span>
      <NewsCover p={p} ratio="1x1" />
    </Link>
  )
}

/** Страница «Акции и новости» (Figma 60:1395 и 60:1437) с переключением вида 16:9 / 1:1 */
export function NewsList() {
  return (
    <Suspense fallback={<NewsListSkeleton />}>
      <NewsListInner />
    </Suspense>
  )
}

function NewsListInner() {
  const all = useLivePosts()
  const loading = usePostsState() === null
  const [view, setView] = useState<'cards' | 'list'>('list')

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_KEY)
      if (saved === 'list' || saved === 'cards') setView(saved)
    } catch {
      // ignore
    }
  }, [])

  const toggleView = () => {
    setView((prev) => {
      const next = prev === 'cards' ? 'list' : 'cards'
      try {
        window.localStorage.setItem(VIEW_KEY, next)
      } catch {
        // ignore
      }
      return next
    })
  }

  return (
    <div className="ux-app-page ux-news-page">
      <header className="ux-appbar">
        <div className="ux-appbar-in">
          <h1 className="ux-appbar-title left">Акции и новости</h1>
          <button
            type="button"
            className="ux-circle-btn"
            aria-label={view === 'cards' ? 'Переключить на компактный список' : 'Переключить на карточки'}
            aria-pressed={view === 'list'}
            onClick={toggleView}
          >
            <Icon name={view === 'cards' ? 'grid' : 'menu'} size={18} />
          </button>
        </div>
      </header>

      <div className="wrap ux-micro-wrap ux-news-wrap ux-sheet-stack">
        {loading ? (
          view === 'cards' ? (
            <div className="ux-news-cards-grid" aria-busy="true">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="ux-sheet-card ux-news-card-sheet">
                  <div className="ux-sk ux-sk-news-square" />
                  <div className="ux-news-card-body">
                    <div className="ux-sk ux-sk-line" style={{ width: '90%', height: 16 }} />
                    <div className="ux-sk ux-sk-line" style={{ width: '68%', height: 16, marginTop: 2 }} />
                    <div className="ux-sk ux-sk-line" style={{ width: 72, height: 12, alignSelf: 'flex-end', marginTop: 8 }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="ux-sheet-card ux-news-list-sheet" aria-busy="true">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="ux-news-row">
                  <div className="ux-news-row-body">
                    <div className="ux-sk ux-sk-line" style={{ width: '74%', height: 16 }} />
                    <div className="ux-sk ux-sk-line" style={{ width: '92%', height: 13, marginTop: 4 }} />
                    <div className="ux-sk ux-sk-line" style={{ width: 70, height: 12, marginTop: 6 }} />
                  </div>
                  <div className="ux-sk ux-news-cover sq" />
                </div>
              ))}
            </div>
          )
        ) : !all.length ? (
          <div className="ux-sheet-card ux-news-empty-sheet">
            <span className="ux-empty-ic">
              <Icon name="doc" size={26} />
            </span>
            <h2 className="ux-empty-title">Пока нет новостей</h2>
            <button type="button" className="ux-primary-cta ux-empty-cta" onClick={openCatalogOverlay}>
              Открыть каталог
            </button>
          </div>
        ) : view === 'cards' ? (
          <div className="ux-news-cards-grid">
            {all.map((p) => (
              <div key={p.id} className="ux-sheet-card ux-news-card-sheet">
                <PostCard p={p} />
              </div>
            ))}
          </div>
        ) : (
          <div className="ux-sheet-card ux-news-list-sheet">
            {all.map((p) => (
              <PostCompactRow key={p.id} p={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/** Страница конкретной новости / акции (Figma 60:1453): /news/item?p=slug */
export function NewsItem() {
  return (
    <Suspense fallback={<NewsItemSkeleton />}>
      <NewsItemInner />
    </Suspense>
  )
}

function NewsItemInner() {
  const router = useRouter()
  const params = useSearchParams()
  const hydrated = useHydrated()
  const state = usePostsState()
  const all = state ?? []
  const p = all.find((x) => x.slug === params.get('p') && (x.status === 'live' || params.get('preview') === '1'))
  const idx = useCatalogIndex(!!p?.items.length)
  const items = useMemo(() => (p && idx ? p.items.flatMap((s) => (idx.get(s) ? [cardFromIndex(idx.get(s)!)] : [])) : []), [p, idx])

  useEffect(() => {
    if (!p) return
    document.title = p.seoTitle || `${p.title} · Amina`
    const d = p.seoDescription || p.lead
    if (d) document.querySelector('meta[name="description"]')?.setAttribute('content', d)
  }, [p])

  const goBack = () => {
    router.push('/news')
  }

  const safeLink = p?.link && !BLOCKED_LINKS.some((prefix) => p.link!.startsWith(prefix)) ? p.link : ''

  return (
    <div className="ux-app-page ux-news-item-page">
      <header className="ux-appbar">
        <div className="ux-appbar-in">
          <button type="button" className="ux-circle-btn" aria-label="Назад к новостям" onClick={goBack}>
            <Icon name="back" size={18} />
          </button>
          <h1 className="ux-appbar-title">Акции и новости</h1>
          <span className="ux-appbar-spacer" aria-hidden="true" />
        </div>
      </header>

      <div className="wrap ux-micro-wrap ux-sheet-stack">
        {!hydrated || state === null ? (
          <div className="ux-sheet-card ux-news-article-sheet" aria-busy="true">
            <div className="ux-sk ux-sk-news-wide" />
            <div className="ux-news-article-body">
              <div className="ux-sk ux-sk-line" style={{ width: 78, height: 13, alignSelf: 'flex-end' }} />
              <div className="ux-sk ux-sk-line" style={{ width: '92%', height: 22 }} />
              <div className="ux-sk ux-sk-line" style={{ width: '72%', height: 22 }} />
              <div className="ux-sk ux-sk-line" style={{ width: '100%', height: 14, marginTop: 8 }} />
              <div className="ux-sk ux-sk-line" style={{ width: '94%', height: 14 }} />
            </div>
          </div>
        ) : !p ? (
          <div className="ux-sheet-card ux-news-empty-sheet">
            <span className="ux-empty-ic">
              <Icon name="doc" size={26} />
            </span>
            <h2 className="ux-empty-title">Запись не найдена</h2>
            <Link className="ux-primary-cta ux-empty-cta" href="/news">
              Все акции и новости
            </Link>
          </div>
        ) : (
          <>
            <article className="ux-sheet-card ux-news-article-sheet">
              {p.cover && <ArticleCover p={p} />}
              <div className="ux-news-article-body">
                <div className="ux-news-article-date">{postDate(p.date)}</div>
                <h2 className="ux-news-article-title">{p.title}</h2>
                <div className="ux-news-prose">
                  <RichText text={p.body || p.lead} />
                </div>
                {safeLink && (
                  <Link className="ux-primary-cta ux-news-cta" href={safeLink} prefetch={false}>
                    {p.linkLabel || 'Перейти'}
                  </Link>
                )}
              </div>
            </article>

            {items.length > 0 && (
              <section className="ux-sheet-card">
                <h3 className="ux-cat-heading" style={{ marginBottom: 12 }}>
                  Товары из публикации
                </h3>
                <ProductGrid items={items} />
              </section>
            )}
          </>
        )}
      </div>
    </div>
  )
}

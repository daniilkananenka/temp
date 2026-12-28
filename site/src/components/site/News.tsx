'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useMemo } from 'react'
import { cardFromIndex } from '@/lib/card'
import { postHref, type Post } from '@/lib/cms-content'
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
    <span className="ux-news-cover wide" style={accentStyle({ accent: coll.accent })}>
      <CollectionCover c={coll} eager />
    </span>
  )
}

/** Карточка записи в формате 16:9: картинка, название, описание и дата (используется в Блоге, на главной и в CMS) */
export function PostCard({ p, eager = false, showDate = true }: { p: Post; eager?: boolean; showDate?: boolean }) {
  return (
    <Link className="ux-news-card" href={postHref(p)} prefetch={false}>
      <NewsCover p={p} ratio="16x9" eager={eager} />
      <span className="ux-news-card-body">
        <span className="ux-news-card-title">{p.title}</span>
        {p.lead && <span className="ux-news-card-lead">{p.lead}</span>}
        {showDate && <span className="ux-news-card-date">{p.kind === 'promo' && p.term ? `${p.term} · ${postDate(p.date)}` : postDate(p.date)}</span>}
      </span>
    </Link>
  )
}

type BlogTab = 'all' | 'article' | 'news' | 'promo'

/** Страница «Блог» (/news) — фильтр: Все / Полезные статьи / Новости / Акции, 3 карточки в ряд на ПК */
export function NewsList() {
  return (
    <Suspense fallback={<NewsListSkeleton />}>
      <NewsListInner />
    </Suspense>
  )
}

function NewsListInner() {
  const router = useRouter()
  const params = useSearchParams()
  const all = useLivePosts()
  const loading = usePostsState() === null
  const rawTab = params.get('tab')
  const tab: BlogTab = rawTab === 'all' || rawTab === 'news' || rawTab === 'promo' ? rawTab : 'article'

  const counts = useMemo(
    () => ({
      all: all.length,
      article: all.filter((p) => p.kind === 'article').length,
      news: all.filter((p) => p.kind === 'news').length,
      promo: all.filter((p) => p.kind === 'promo').length,
    }),
    [all],
  )
  const items = useMemo(() => (tab === 'all' ? all : all.filter((p) => p.kind === tab)), [all, tab])

  const switchTab = (next: BlogTab) => {
    if (next === tab) return
    router.replace(next === 'article' ? '/news' : `/news?tab=${next}`, { scroll: false })
  }

  const tabs: { id: BlogTab; label: string; count: number }[] = [
    { id: 'article', label: 'Полезные статьи', count: counts.article },
    { id: 'news', label: 'Новости', count: counts.news },
    { id: 'promo', label: 'Акции', count: counts.promo },
    { id: 'all', label: 'Все', count: counts.all },
  ]

  const emptyTitle =
    tab === 'article'
      ? 'Пока нет статей'
      : tab === 'news'
        ? 'Пока нет новостей'
        : tab === 'promo'
          ? 'Пока нет акций'
          : 'Пока нет записей'

  return (
    <div className="ux-app-page ux-news-page">
      <header className="ux-appbar">
        <div className="ux-appbar-in">
          <h1 className="ux-appbar-title left">Блог</h1>
        </div>
        <div className="ux-news-tabs-wrap">
          <div className="ux-news-tabs" role="tablist" aria-label="Разделы блога">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`ux-news-tab${tab === t.id ? ' on' : ''}`}
                onClick={() => switchTab(t.id)}
              >
                <span>{t.label}</span>
                {!loading && t.count > 0 && <span className="ux-news-tab-count">{t.count}</span>}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="wrap ux-micro-wrap ux-news-wrap ux-sheet-stack">
        {loading ? (
          <div className="ux-news-cards-grid" aria-busy="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="ux-sheet-card ux-news-card-sheet">
                <div className="ux-sk ux-sk-news-wide" />
                <div className="ux-news-card-body">
                  <div className="ux-sk ux-sk-line" style={{ width: '90%', height: 16 }} />
                  <div className="ux-sk ux-sk-line" style={{ width: '68%', height: 16, marginTop: 2 }} />
                  <div className="ux-sk ux-sk-line" style={{ width: 72, height: 12, alignSelf: 'flex-end', marginTop: 8 }} />
                </div>
              </div>
            ))}
          </div>
        ) : !items.length ? (
          <div className="ux-sheet-card ux-news-empty-sheet">
            <span className="ux-empty-ic">
              <Icon name={tab === 'promo' ? 'spark' : 'doc'} size={26} />
            </span>
            <h2 className="ux-empty-title">{emptyTitle}</h2>
            <button type="button" className="ux-primary-cta ux-empty-cta" onClick={openCatalogOverlay}>
              Открыть каталог
            </button>
          </div>
        ) : (
          <div className="ux-news-cards-grid" role="tabpanel">
            {items.map((p, i) => (
              <div key={p.id} className="ux-sheet-card ux-news-card-sheet">
                <PostCard p={p} eager={i < 3} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/** Страница записи блога: /news/item?p=slug */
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
    router.push(p?.kind ? `/news?tab=${p.kind}` : '/news')
  }

  const safeLink = p?.link && !BLOCKED_LINKS.some((prefix) => p.link!.startsWith(prefix)) ? p.link : ''
  const headerLabel = p?.kind === 'promo' ? 'Акция' : p?.kind === 'article' ? 'Статья' : p?.kind === 'news' ? 'Новость' : 'Блог'

  return (
    <div className="ux-app-page ux-news-item-page">
      <header className="ux-appbar">
        <div className="ux-appbar-in">
          <button type="button" className="ux-circle-btn" aria-label="Назад в блог" onClick={goBack}>
            <Icon name="back" size={18} />
          </button>
          <h1 className="ux-appbar-title">{headerLabel}</h1>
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
              В блог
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
              <section className="ux-sheet-card ux-news-products-sec">
                <h3 className="ux-cat-heading" style={{ marginBottom: 12 }}>
                  {p.kind === 'promo' ? 'Товары по акции' : p.kind === 'article' ? 'Товары из статьи' : 'Товары из новости'}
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

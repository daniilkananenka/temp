'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useMemo } from 'react'
import { POST_KIND, postHref, type Post, type PostKind } from '@/lib/cms-content'
import { cardFromIndex } from '@/lib/card'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { useLivePosts, usePostsState } from '@/lib/client/cms'
import { useHydrated } from '@/lib/client/store'
import { accentStyle, CollectionCover } from '../collections'
import { Icon } from '../Icon'
import { ProductGrid } from '../ProductCard'
import { RichText } from './RichText'

export const postDate = (d: string) => d.split('-').reverse().join('.')

function Cover({ p, eager }: { p: Post; eager?: boolean }) {
  return (
    <span className={`post-cover${p.cover?.kind === 'image' ? ' full' : ''}`} style={accentStyle({ accent: p.kind === 'promo' ? 'clay' : 'green' })}>
      {p.cover ? (
        <CollectionCover c={{ id: p.id, slug: p.slug, title: p.title, lead: '', text: '', accent: 'green', cover: p.cover, items: [], status: 'live', home: false, updatedAt: 0 }} eager={eager} />
      ) : (
        <span className="coll-ph" aria-hidden="true">
          <Icon name={p.kind === 'promo' ? 'spark' : 'doc'} size={28} />
        </span>
      )}
    </span>
  )
}


export function PostCard({ p }: { p: Post }) {
  return (
    <Link className="post-card" href={postHref(p)} prefetch={false}>
      <Cover p={p} />
      <span className="post-body">
        <span className="row post-meta" style={{ gap: 8 }}>
          <span className={`chip ${p.kind === 'promo' ? 'chip-clay' : ''}`}>{POST_KIND[p.kind]}</span>
          <span className="tiny dim mono">{postDate(p.date)}</span>
          {p.kind === 'promo' && p.term && <span className="tiny good">{p.term}</span>}
        </span>
        <span className="post-title">{p.title}</span>
        {p.lead && <span className="small muted">{p.lead}</span>}
      </span>
    </Link>
  )
}

/** «Акции и новости» — отдельная страница для SEO; действующие акции дублируются блоком на главной (просьба 18.11) */
export function NewsList() {
  return (
    <Suspense fallback={null}>
      <NewsListInner />
    </Suspense>
  )
}

function NewsListInner() {
  const tab = (useSearchParams().get('tab') ?? '') as PostKind | ''
  const all = useLivePosts()
  const loading = usePostsState() === null
  const list = tab ? all.filter((p) => p.kind === tab) : all
  const tabs: { key: PostKind | ''; label: string }[] = [
    { key: '', label: 'Все' },
    { key: 'promo', label: 'Акции' },
    { key: 'news', label: 'Новости' },
  ]
  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        <span>Акции и новости</span>
      </nav>
      <div className="section" style={{ paddingTop: 16 }}>
        <h1 className="page-title">Акции и новости</h1>
        <div className="seg seg-sm news-tabs" role="tablist" aria-label="Что показать">
          {tabs.map((t) => (
            <Link key={t.key} role="tab" aria-selected={tab === t.key} href={t.key ? `/news?tab=${t.key}` : '/news'} prefetch={false} className={tab === t.key ? 'on' : ''}>
              {t.label} <span className="n">{t.key ? all.filter((p) => p.kind === t.key).length : all.length}</span>
            </Link>
          ))}
        </div>
        {loading ? (
          <div className="skeleton" style={{ height: 360 }} />
        ) : list.length ? (
          <div className="post-grid">
            {list.map((p) => (
              <PostCard key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <div className="panel empty">
            <h3>Пока пусто</h3>
            <p className="muted">Скоро здесь появятся {tab === 'promo' ? 'акции' : 'новости'}</p>
          </div>
        )}
      </div>
    </div>
  )
}

/** Страница записи: /news/item?p=slug. Черновик виден по ссылке из CMS с ?preview=1 */
export function NewsItem() {
  return (
    <Suspense fallback={null}>
      <NewsItemInner />
    </Suspense>
  )
}

function NewsItemInner() {
  const params = useSearchParams()
  const hydrated = useHydrated()
  const state = usePostsState()
  const all = state ?? []
  const p = all.find((x) => x.slug === params.get('p') && (x.status === 'live' || params.get('preview') === '1'))
  const idx = useCatalogIndex(!!p?.items.length)
  const items = useMemo(() => (p && idx ? p.items.flatMap((s) => (idx.get(s) ? [cardFromIndex(idx.get(s)!)] : [])) : []), [p, idx])
  // SEO-поля записи: заголовок и описание страницы (в рабочей версии — в разметке на сервере)
  useEffect(() => {
    if (!p) return
    document.title = p.seoTitle || `${p.title} · Amina`
    const d = p.seoDescription || p.lead
    if (d) document.querySelector('meta[name="description"]')?.setAttribute('content', d)
  }, [p])
  if (!hydrated || state === null) return <div className="wrap"><div className="skeleton" style={{ height: 420, marginTop: 24 }} /></div>
  if (!p) {
    return (
      <div className="wrap">
        <div className="panel empty" style={{ marginTop: 24 }}>
          <h3>Запись не найдена</h3>
          <Link className="btn btn-ghost" href="/news">
            Все акции и новости
          </Link>
        </div>
      </div>
    )
  }
  const others = all.filter((x) => x.status === 'live' && x.id !== p.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)
  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/news">Акции и новости</Link>
        <span>/</span>
        <span>{POST_KIND[p.kind]}</span>
      </nav>
      {p.status === 'draft' && <div className="alert alert-demo" style={{ marginTop: 12 }}>Черновик: покупатели его не видят</div>}
      <article className="post">
        <div className="post-head">
          <span className="row post-meta" style={{ gap: 8 }}>
            <span className={`chip ${p.kind === 'promo' ? 'chip-clay' : ''}`}>{POST_KIND[p.kind]}</span>
            <span className="tiny dim mono">{postDate(p.date)}</span>
            {p.kind === 'promo' && p.term && <span className="small good">Действует {p.term}</span>}
          </span>
          <h1 className="page-title">{p.title}</h1>
          {p.lead && <p className="lead-sm muted">{p.lead}</p>}
        </div>
        {p.cover && <Cover p={p} eager />}
        <div className="prose">
          <RichText text={p.body} />
        </div>
        {p.link && (
          <Link className="btn btn-primary btn-lg" href={p.link} prefetch={false}>
            {p.linkLabel || 'Подробнее'} <Icon name="arrow" size={15} />
          </Link>
        )}
      </article>
      {items.length > 0 && (
        <section className="section" style={{ paddingTop: 8 }}>
          <h2 className="h3" style={{ marginBottom: 12 }}>Товары</h2>
          <ProductGrid items={items} />
        </section>
      )}
      {others.length > 0 && (
        <section className="section" style={{ paddingTop: 8 }}>
          <div className="section-head">
            <h2 className="h3">Ещё акции и новости</h2>
            <Link className="link small" href="/news">
              Все →
            </Link>
          </div>
          <div className="post-grid">
            {others.map((x) => (
              <PostCard key={x.id} p={x} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

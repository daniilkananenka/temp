'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CardItem } from '@/lib/card'
import { HOME_LIMIT } from '@/lib/cms'
import type { Post } from '@/lib/cms-content'
import { useLiveCollections, usePostsState } from '@/lib/client/cms'
import {
  accentStyle,
  CollectionCover,
  collectionHref,
  Thumbs,
  useItemInfo,
  type Seed,
} from '../collections'
import { Icon, LogoStacked } from '../Icon'
import { HeroBlueprint } from './HeroBlueprint'
import { ProductCard } from '../ProductCard'
import { PostCard } from './News'

export type HomeCategoryItem = {
  id: string
  title: string
  href: string
  imgs: string[]
}

/** 1. Первый блок: высокий полноширинный чертёж с ботаническими акцентами, по центру — логотип, заголовок с градиентным акцентом и кнопки. */
function HomeHeroBlock() {
  return (
    <section className="hm-hero">
      <div className="hm-hero-bg" aria-hidden="true">
        <HeroBlueprint />
      </div>
      <div className="wrap hm-hero-stage">
        <div className="hm-hero-center">
          <LogoStacked height={86} className="hm-hero-logo" />
          <h1 className="hm-hero-title">
            <span className="hm-hero-line">Производитель</span>
            <span className="hm-hero-line">
              <span className="hm-hero-grad">горшков и{'\u00a0'}кассет</span> для{'\u00a0'}рассады
            </span>
          </h1>
          <div className="hm-hero-actions">
            <Link href="/catalog" className="ux-primary-cta hm-hero-btn" prefetch={false}>
              <Icon name="grid" size={18} />
              Каталог
            </Link>
            <Link href="/calculator" className="ux-tint-cta hm-hero-btn" prefetch={false}>
              <Icon name="calc" size={18} />
              Рассчитать объём
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/** 2. Готовые подборки: 1 большой баннер сверху и 3 поменьше под ним (на телефоне — 4 равных стеком), фото продукции на белом фоне. */
function HomeCollectionsBlock({ seed }: { seed: Seed }) {
  const live = useLiveCollections()
  const list = useMemo(() => live.filter((c) => c.home).slice(0, HOME_LIMIT), [live])
  const info = useItemInfo(list, seed)
  if (!list.length) return null
  const [first, ...rest] = list

  return (
    <section className="hm-sec" aria-labelledby="hm-colls-h">
      <div className="wrap">
        <div className="hm-sec-head">
          <h2 id="hm-colls-h" className="hm-sec-title">Готовые подборки</h2>
        </div>

        <div className="hm-colls-layout">
          <Link
            href={collectionHref(first)}
            prefetch={false}
            className={`hm-cbanner is-featured${first.cover?.kind === 'photo' ? ' has-photo' : ''}`}
            style={accentStyle(first)}
          >
            <span className="hm-cbanner-body">
              <h3 className="hm-cbanner-title">{first.title}</h3>
              {first.lead && <p className="hm-cbanner-lead">{first.lead}</p>}
              <span className="hm-cbanner-cta">
                Смотреть подборку <Icon name="arrow" size={16} />
              </span>
            </span>
            <span className="hm-cbanner-media">
              <CollectionCover c={first} eager />
              {first.cover?.kind !== 'photo' && <Thumbs c={first} info={info} n={2} />}
            </span>
          </Link>

          {rest.length > 0 && (
            <div className={`hm-colls-sub n${rest.length}`}>
              {rest.map((c) => (
                <Link
                  key={c.id}
                  href={collectionHref(c)}
                  prefetch={false}
                  className={`hm-cbanner is-tile${c.cover?.kind === 'photo' ? ' has-photo' : ''}`}
                  style={accentStyle(c)}
                >
                  <span className="hm-cbanner-media">
                    <CollectionCover c={c} />
                  </span>
                  <span className="hm-cbanner-body">
                    <h3 className="hm-cbanner-title">{c.title}</h3>
                    {c.lead && <p className="hm-cbanner-lead">{c.lead}</p>}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

const smoothstep = (x: number) => {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}

/** Общий хук: плавное приглушение краёв, непрерывно привязанное к смещению относительно сетки (без таймера и мигания) */
function useSnapScrollFade(count: number) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })

  const sync = () => {
    const t = track.current
    const w = wrapRef.current
    if (!t || !w) return
    const maxScroll = Math.max(0, t.scrollWidth - t.clientWidth)
    const sl = t.scrollLeft
    const first = t.firstElementChild as HTMLElement | null
    const gap = parseFloat(getComputedStyle(t).columnGap || getComputedStyle(t).gap) || 12
    const step = first ? first.getBoundingClientRect().width + gap : 0
    const distToSnap = step > 0 ? Math.abs(sl - Math.round(sl / step) * step) : 0
    // Мягко раскрывается по мере смещения от сетки (0..40px) и исчезает синхронно с посадкой карточки
    const fadeRamp = 40
    const offsetFade = smoothstep(distToSnap / fadeRamp)
    const fadeL = offsetFade * smoothstep(sl / fadeRamp)
    const fadeR = offsetFade * smoothstep((maxScroll - sl) / fadeRamp)

    w.style.setProperty('--fade-l', fadeL.toFixed(3))
    w.style.setProperty('--fade-r', fadeR.toFixed(3))

    const nextStart = sl < 8
    const nextEnd = sl >= maxScroll - 8
    setEdge((prev) => (prev.start === nextStart && prev.end === nextEnd ? prev : { start: nextStart, end: nextEnd }))
  }

  useEffect(() => {
    sync()
    window.addEventListener('resize', sync)
    return () => window.removeEventListener('resize', sync)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count])

  const go = (dir: 1 | -1) => {
    const t = track.current
    if (!t) return
    const first = t.firstElementChild as HTMLElement | null
    const gap = parseFloat(getComputedStyle(t).columnGap || getComputedStyle(t).gap) || 12
    const step = first ? first.getBoundingClientRect().width + gap : t.clientWidth * 0.85
    t.scrollBy({ left: dir * step, behavior: 'smooth' })
  }

  return { wrapRef, track, edge, onScroll: sync, go }
}

/** 3. Акции — 5 товаров в строке на ПК, 2 в ряд на телефоне (как в каталоге) */
function HomeSaleTrack({ items }: { items: CardItem[] }) {
  const { wrapRef, track, edge, onScroll, go } = useSnapScrollFade(items.length)
  if (!items.length) return null

  return (
    <section className="hm-sec" id="sale" aria-labelledby="hm-sale-h">
      <div className="wrap">
        <div className="hm-sec-head">
          <h2 id="hm-sale-h" className="hm-sec-title">Акции</h2>
          {!(edge.start && edge.end) && (
            <span className="hm-arrows">
              <button type="button" className="ux-circle-btn" aria-label="Назад" disabled={edge.start} onClick={() => go(-1)}>
                <Icon name="back" size={16} />
              </button>
              <button type="button" className="ux-circle-btn" aria-label="Дальше" disabled={edge.end} onClick={() => go(1)}>
                <Icon name="arrow" size={16} />
              </button>
            </span>
          )}
        </div>

        <div className="hm-sale-fade-wrap" ref={wrapRef}>
          <div className="hm-sale-track" ref={track} onScroll={onScroll}>
            {items.map((p) => (
              <ProductCard key={p.slug} p={p} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/** 4. Популярные категории: сетка 2×2 из 4 товаров на ПК + список с 1 фото на телефоне */
function HomePopularCategories({ items }: { items: HomeCategoryItem[] }) {
  return (
    <section className="hm-sec" aria-labelledby="hm-cats-h">
      <div className="wrap">
        <div className="hm-sec-head">
          <h2 id="hm-cats-h" className="hm-sec-title">Популярные категории</h2>
        </div>

        <div className="hm-cats-grid">
          {items.map((cat) => (
            <Link key={cat.id} href={cat.href} className="hm-cat-card" prefetch={false}>
              <span className="hm-cat-quad" aria-hidden="true">
                {cat.imgs.slice(0, 4).map((src, i) => (
                  <span key={`${cat.id}-${i}`} className="hm-cat-cell">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" width={180} height={180} loading="lazy" decoding="async" />
                  </span>
                ))}
              </span>

              <span className="hm-cat-title-row">
                <span className="hm-cat-title">{cat.title}</span>
                <Icon name="arrow" size={16} className="hm-cat-arrow" />
              </span>

              <span className="hm-cat-mob-img" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cat.imgs[0]} alt="" width={120} height={120} loading="lazy" decoding="async" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

/** Разнообразные товары в динамичной перспективе от центра к краям с затуханием */
const APPLE_SCATTER = [
  { src: '/img/promo/5ec6a291807b.webp?v=4', cls: 'as-1' },
  { src: '/img/promo/2523db44aa2b.webp?v=4', cls: 'as-2' },
  { src: '/img/promo/02046ded313e.webp?v=4', cls: 'as-3' },
  { src: '/img/promo/41c8286bb72d.webp?v=4', cls: 'as-4' },
  { src: '/img/promo/a03f5c847e6e.webp?v=4', cls: 'as-5' },
  { src: '/img/p/4e7072ddfa5d-a560.webp', cls: 'as-6' },
  { src: '/img/promo/single-pot-60l.webp?v=4', cls: 'as-7' },
  { src: '/img/p/4f97c95a6251-a560.webp', cls: 'as-8' },
  { src: '/img/promo/single-pot-tall.webp?v=4', cls: 'as-9' },
  { src: '/img/promo/0fe28b099e08.webp?v=4', cls: 'as-10' },
  { src: '/img/promo/b19ec2a430fa.webp?v=4', cls: 'as-11' },
  { src: '/img/p/b36e3777e978-a560.webp', cls: 'as-12' },
  { src: '/img/p/343744176d91-a560.webp', cls: 'as-13' },
  { src: '/img/promo/d0c495f989a7.webp?v=4', cls: 'as-14' },
  { src: '/img/p/7de2d28afbd2-a560.webp', cls: 'as-15' },
  { src: '/img/promo/single-pot-2l.webp?v=4', cls: 'as-16' },
]

/** 5. Пастельно-салатовое окно «5800+ клиентов выбрали Amina» */
function HomeAboutWindow() {
  return (
    <section className="hm-sec" aria-labelledby="hm-about-h">
      <div className="wrap">
        <div className="hm-about-window">
          <div className="hm-about-scatter" aria-hidden="true">
            {APPLE_SCATTER.map((item) => (
              <span key={item.cls} className={`hm-as-item ${item.cls}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.src} alt="" width={360} height={360} loading="lazy" decoding="async" />
              </span>
            ))}
          </div>

          <div className="hm-about-center">
            <span className="hm-about-eyebrow">На рынке с 2008 года</span>
            <h2 id="hm-about-h" className="hm-about-title">
              5800+ клиентов
              <br />
              выбрали Amina
            </h2>
            <p className="hm-about-desc">
              Белорусский производитель пластиковой тары для растений: от рассадных кассет и технических горшков до дизайнерских кашпо.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

/** 6. Блог на главной — 3 карточки (картинка 16:9, название, описание), немного листаются */
function HomeBlogBlock({ initialPosts }: { initialPosts: Post[] }) {
  const liveState = usePostsState()
  const posts = useMemo(() => {
    if (liveState) {
      return liveState
        .filter((p) => p.status === 'live')
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 6)
    }
    return initialPosts
  }, [liveState, initialPosts])

  const { wrapRef, track, edge, onScroll, go } = useSnapScrollFade(posts.length)
  if (!posts.length) return null

  return (
    <section className="hm-sec hm-blog-sec" aria-labelledby="hm-blog-h">
      <div className="wrap">
        <div className="hm-sec-head">
          <h2 id="hm-blog-h" className="hm-sec-title">Блог</h2>
          {!(edge.start && edge.end) && (
            <span className="hm-arrows">
              <button type="button" className="ux-circle-btn" aria-label="Назад" disabled={edge.start} onClick={() => go(-1)}>
                <Icon name="back" size={16} />
              </button>
              <button type="button" className="ux-circle-btn" aria-label="Дальше" disabled={edge.end} onClick={() => go(1)}>
                <Icon name="arrow" size={16} />
              </button>
            </span>
          )}
        </div>

        <div className="hm-blog-fade-wrap" ref={wrapRef}>
          <div className="hm-blog-track" ref={track} onScroll={onScroll}>
            {posts.map((p) => (
              <div key={p.id} className="ux-sheet-card ux-news-card-sheet hm-blog-slide">
                <PostCard p={p} showDate={false} />
              </div>
            ))}
          </div>
        </div>

        <div className="hm-blog-foot">
          <Link href="/news" className="ux-tint-cta hm-blog-all-btn" prefetch={false}>
            Все статьи <Icon name="arrow" size={16} />
          </Link>
        </div>
      </div>
    </section>
  )
}

export function HomeView({
  saleItems,
  popularCategories,
  collectionSeed,
  initialPosts,
}: {
  saleItems: CardItem[]
  popularCategories: HomeCategoryItem[]
  collectionSeed: Seed
  initialPosts: Post[]
}) {
  return (
    <div className="ux-app-page hm-page">
      <HomeHeroBlock />
      <HomeCollectionsBlock seed={collectionSeed} />
      <HomeSaleTrack items={saleItems} />
      <HomePopularCategories items={popularCategories} />
      <HomeAboutWindow />
      <HomeBlogBlock initialPosts={initialPosts} />
    </div>
  )
}

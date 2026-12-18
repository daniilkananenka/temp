'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cardFromIndex, type CardItem } from '@/lib/card'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { openCatalogOverlay } from '../CatalogOverlay'
import { FooterBody } from '../Footer'
import { SearchBox } from '../header-client'
import { Icon } from '../Icon'
import { InfiniteSentinel } from '../InfiniteSentinel'
import { ProductCard } from '../ProductCard'

const PAGE = 24

type QuickCatTile = {
  id: string
  title: string
  href: string
  img: string
  scale?: number
}

const HOME_QUICK_CATS: QuickCatTile[] = [
  {
    id: 'pots',
    title: 'Горшки',
    href: '/catalog/gorshki-i-kontejnery',
    img: '1c7775c76277',
    scale: 1.08,
  },
  {
    id: 'cassettes',
    title: 'Кассеты',
    href: '/catalog/kassety-i-poddony',
    img: 'b19ec2a430fa',
    scale: 1.14,
  },
  {
    id: 'miniparniki',
    title: 'Минипарники',
    href: '/catalog/miniparniki-formovannye',
    img: '41c8286bb72d',
    scale: 1.12,
  },
  {
    id: 'kashpo',
    title: 'Кашпо',
    href: '/catalog/kashpo-i-vazony',
    img: '2523db44aa2b',
    scale: 1.2,
  },
]

type PromoCard = {
  id: string
  title: string
  chip: string
  subtitle: string
  href: string
  theme: 'newyear' | 'strawberry' | 'pots'
  imgs: string[]
}

const PROMO_BANNERS: PromoCard[] = [
  {
    id: 'newyear',
    title: 'Новогодняя\nраспродажа',
    chip: 'скидки до 20%',
    subtitle: 'удобрения, укрытия, инвентарь',
    href: '/catalog/grunty-i-udobreniya',
    theme: 'newyear',
    imgs: ['41c8286bb72d'],
  },
  {
    id: 'strawberry',
    title: 'Сезон\nклубники',
    chip: 'скидки до 50%',
    subtitle: 'кассеты, агроткань, подкормки',
    href: '/collection?c=vsyo-dlya-klubniki',
    theme: 'strawberry',
    imgs: ['02046ded313e'],
  },
  {
    id: 'pots',
    title: 'Цветные\nгоршки',
    chip: 'любых размеров',
    subtitle: 'кашпо и литые контейнеры',
    href: '/catalog/kashpo-i-vazony',
    theme: 'pots',
    imgs: ['5ec6a291807b', '2523db44aa2b'],
  },
]

function BannerArtwork({ imgs, eager }: { imgs: string[]; eager: boolean }) {
  return (
    <span className={`ux-wb-art n${imgs.length}`} aria-hidden="true">
      {imgs.map((id, i) => (
        <span key={id} className={`ux-wb-obj obj-${i}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/img/promo/${id}.webp?v=2`}
            alt=""
            width={420}
            height={420}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
          />
        </span>
      ))}
    </span>
  )
}

/**
 * Промо-баннеры в эстетике WB:
 * - На телефоне: центрированная карточка с симметричным выходом соседних за края экрана.
 * - На компьютере: во всю ширину контейнера, со стрелками переключения по наведению.
 */
function PromoBanners() {
  const n = PROMO_BANNERS.length
  const trackRef = useRef<HTMLDivElement>(null)
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(true)

  const HEAD_CLONES = 2
  const slides = useMemo(
    () => [
      { card: PROMO_BANNERS[n - 2], key: 'cl-prev2', realIdx: n - 2, clone: true },
      { card: PROMO_BANNERS[n - 1], key: 'cl-prev1', realIdx: n - 1, clone: true },
      ...PROMO_BANNERS.map((card, i) => ({ card, key: card.id, realIdx: i, clone: false })),
      { card: PROMO_BANNERS[0], key: 'cl-next1', realIdx: 0, clone: true },
      { card: PROMO_BANNERS[1], key: 'cl-next2', realIdx: 1, clone: true },
    ],
    [n],
  )

  const scrollTargetFor = useCallback((slideIdx: number) => {
    const t = trackRef.current
    if (!t) return 0
    const child = t.children[slideIdx] as HTMLElement | undefined
    if (!child) return 0
    // Центрируем выбранную карточку внутри видимой области ленты
    return Math.max(0, child.offsetLeft - (t.clientWidth - child.offsetWidth) / 2)
  }, [])

  const nearestIndex = useCallback(() => {
    const t = trackRef.current
    if (!t) return HEAD_CLONES
    const center = t.scrollLeft + t.clientWidth / 2
    let bestIdx = HEAD_CLONES
    let bestDist = Infinity
    for (let i = 0; i < t.children.length; i++) {
      const ch = t.children[i] as HTMLElement
      const dist = Math.abs(ch.offsetLeft + ch.offsetWidth / 2 - center)
      if (dist < bestDist) {
        bestDist = dist
        bestIdx = i
      }
    }
    return bestIdx
  }, [])

  useEffect(() => {
    const t = trackRef.current
    if (!t) return
    t.scrollTo({ left: scrollTargetFor(HEAD_CLONES), behavior: 'instant' as ScrollBehavior })
    const onResize = () => {
      t.scrollTo({ left: scrollTargetFor(HEAD_CLONES + active), behavior: 'instant' as ScrollBehavior })
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollTargetFor])

  const jumpIfClone = useCallback(() => {
    const t = trackRef.current
    if (!t) return
    const rawIdx = nearestIndex()
    if (rawIdx < HEAD_CLONES || rawIdx >= HEAD_CLONES + n) {
      const real = ((rawIdx - HEAD_CLONES) % n + n) % n
      t.scrollTo({ left: scrollTargetFor(HEAD_CLONES + real), behavior: 'instant' as ScrollBehavior })
      setActive(real)
    }
  }, [n, nearestIndex, scrollTargetFor])

  const onScroll = () => {
    const rawIdx = nearestIndex()
    const real = ((rawIdx - HEAD_CLONES) % n + n) % n
    setActive(real)

    clearTimeout(settleTimer.current)
    settleTimer.current = setTimeout(jumpIfClone, 140)
  }

  const stepBy = useCallback(
    (delta: number) => {
      const t = trackRef.current
      if (!t) return
      let cur = nearestIndex()
      if (cur < HEAD_CLONES || cur >= HEAD_CLONES + n) {
        const real = ((cur - HEAD_CLONES) % n + n) % n
        cur = HEAD_CLONES + real
        t.scrollTo({ left: scrollTargetFor(cur), behavior: 'instant' as ScrollBehavior })
      }
      const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      t.scrollTo({ left: scrollTargetFor(cur + delta), behavior: behavior as ScrollBehavior })
    },
    [n, nearestIndex, scrollTargetFor],
  )

  useEffect(() => {
    const t = trackRef.current
    if (!t) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 })
    io.observe(t)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (paused || !visible || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setTimeout(() => {
      if (!document.hidden) stepBy(1)
    }, 5500)
    return () => clearTimeout(id)
  }, [active, paused, visible, stepBy])

  return (
    <section className="ux-wb-banners" aria-label="Специальные предложения">
      <div
        className="ux-wb-wrap"
        role="region"
        aria-roledescription="карусель"
        aria-label="Акции"
        onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)}
        onPointerLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      >
        <div className="ux-wb-track" ref={trackRef} onScroll={onScroll}>
          {slides.map(({ card, key, realIdx, clone }) => (
            <Link
              key={key}
              href={card.href}
              prefetch={false}
              className={`ux-wb-card theme-${card.theme}`}
              aria-hidden={clone || undefined}
              tabIndex={clone ? -1 : undefined}
              aria-label={clone ? undefined : `${card.title.replace('\n', ' ')} — ${card.chip}`}
            >
              <span className="ux-wb-copy">
                <span className="ux-wb-title">{card.title}</span>
                <span className="ux-wb-sub">{card.subtitle}</span>
                <span className="ux-wb-chip">{card.chip}</span>
              </span>
              <BannerArtwork imgs={card.imgs} eager={!clone && realIdx === 0} />
            </Link>
          ))}
        </div>

        <button type="button" className="ux-wb-arrow prev" aria-label="Предыдущий баннер" onClick={() => stepBy(-1)}>
          <Icon name="back" size={18} />
        </button>
        <button type="button" className="ux-wb-arrow next" aria-label="Следующий баннер" onClick={() => stepBy(1)}>
          <Icon name="arrow" size={18} />
        </button>
      </div>
    </section>
  )
}

function QuickCategoryTiles() {
  return (
    <section className="ux-home-cats" aria-label="Основные разделы">
      {HOME_QUICK_CATS.map((tile) => (
        <Link key={tile.id} href={tile.href} prefetch={false} className={`ux-hcat-card tone-${tile.id}`}>
          <span className="ux-hcat-title">{tile.title}</span>
          <span className="ux-hcat-art" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/img/p/${tile.img}-a560.webp`}
              alt=""
              width={240}
              height={240}
              loading="eager"
              decoding="async"
              style={tile.scale ? ({ '--art-scale': tile.scale } as React.CSSProperties) : undefined}
            />
          </span>
        </Link>
      ))}
    </section>
  )
}

function HomeFooter() {
  return (
    <footer className="ux-home-footer" aria-label="Информация">
      <FooterBody />
    </footer>
  )
}

export function HomeView({
  initialPopular,
  totalCount,
}: {
  initialPopular: CardItem[]
  totalCount: number
}) {
  const [limit, setLimit] = useState(PAGE)
  const [wantIndex, setWantIndex] = useState(false)
  const idx = useCatalogIndex(wantIndex)

  const allItems = useMemo(() => {
    if (!idx) return initialPopular
    const seen = new Set(initialPopular.map((p) => p.slug))
    const rest = Array.from(idx.values())
      .filter((it) => !seen.has(it.s))
      .sort((a, b) => Number(!a.i) - Number(!b.i) || Number(!b.sp) - Number(!a.sp) || a.r - b.r)
      .map(cardFromIndex)
    return [...initialPopular, ...rest]
  }, [idx, initialPopular])

  const hasMore = limit < allItems.length || (!idx && allItems.length < totalCount)

  const loadMore = useCallback(() => {
    if (!idx && allItems.length < totalCount) setWantIndex(true)
    setLimit((l) => l + PAGE)
  }, [idx, allItems.length, totalCount])

  const visibleItems = allItems.slice(0, limit)

  return (
    <div className="ux-app-page ux-home-page">
      <div className="ux-home-top">
        <SearchBox />
        <button type="button" className="ux-home-cat-trigger" onClick={openCatalogOverlay}>
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
            <path d="M3 5h13M3 10h9.5M3 15h6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          </svg>
          <span>Каталог</span>
        </button>
      </div>

      <PromoBanners />

      <div className="wrap ux-home-wrap">
        <QuickCategoryTiles />

        <section className="ux-home-feed" aria-label="Товары">
          <div className="ux-pgrid ux-home-pgrid">
            {visibleItems.map((p, i) => (
              <ProductCard key={p.slug} p={p} eager={i < 4} />
            ))}
          </div>

          <InfiniteSentinel
            hasMore={hasMore}
            count={visibleItems.length}
            loading={wantIndex && !idx && visibleItems.length >= allItems.length}
            onMore={loadMore}
          />
        </section>

        <HomeFooter />
      </div>
    </div>
  )
}

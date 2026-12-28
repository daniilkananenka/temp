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
  rememberCollectionFrom,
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
              <span>
                Рассчитать<span className="hm-btn-vol"> объём</span>
              </span>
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
            onClick={rememberCollectionFrom}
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
                  onClick={rememberCollectionFrom}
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

/** 4. Популярные категории: 1 большое фото слева + 2 мелких справа (как в подборках), на телефоне — компактно с 1 фото. */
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
              <span className="hm-cat-collage" aria-hidden="true">
                {cat.imgs.slice(0, 3).map((src, i) => (
                  <span key={`${cat.id}-${i}`} className={`hm-cat-cell${i === 0 ? ' is-main' : ''}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" width={240} height={240} loading="lazy" decoding="async" />
                  </span>
                ))}
              </span>

              <span className="hm-cat-body">
                <span className="hm-cat-title-row">
                  <span className="hm-cat-title">{cat.title}</span>
                  <Icon name="arrow" size={16} className="hm-cat-arrow" />
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

const ABOUT_METHODS = [
  {
    icon: 'factory',
    tone: 'green',
    title: 'Литьё под давлением',
    text: 'Плотные литые горшки и контейнеры до 80 л, кассеты для клубники, дизайнерские кашпо.',
  },
  {
    icon: 'box',
    tone: 'clay',
    title: 'Экструзия и термоформование',
    text: 'Лёгкие мягкие горшки, рассадные кассеты и поддоны на 6–104 ячейки, минипарники.',
  },
] as const

/** 5. Блок «О нас» без лишних коробок: живой текст + факты производства + чертёжный лист с логотипом */
function HomeAboutWindow() {
  return (
    <section className="hm-sec" aria-labelledby="hm-about-h">
      <div className="wrap">
        <div className="hm-ab-open">
          <div className="hm-ab-open-copy">
            <h2 id="hm-about-h" className="hm-sec-title hm-ab-open-title">О нас</h2>
            <p className="hm-ab-open-lead">
              «Амина» — белорусский производитель пластиковой тары для растений. На своём производстве в Гродно выпускаем горшки, кассеты и поддоны от 0,2 до 80 литров для тепличных хозяйств, питомников, садовых центров и розничных покупателей.
            </p>

            <ul className="hm-ab-open-facts">
              {ABOUT_METHODS.map((m) => (
                <li key={m.title} className="hm-ab-open-fact">
                  <span className={`hm-ab-open-ic is-${m.tone}`} aria-hidden="true">
                    <Icon name={m.icon} size={18} />
                  </span>
                  <div className="hm-ab-open-fact-body">
                    <b>{m.title}</b>
                    <span>{m.text}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="hm-ab-blueprint-wrap">
            <div className="hm-ab-sheet">
              <svg
                className="hm-ab-cad"
                viewBox="0 0 560 440"
                preserveAspectRatio="xMidYMid meet"
                fill="none"
                aria-hidden="true"
                focusable="false"
              >
                <defs>
                  <pattern id="ab-grid-fine" width="16" height="16" patternUnits="userSpaceOnUse">
                    <path d="M 16 0 L 0 0 0 16" stroke="#1d5c3c" strokeWidth="0.4" strokeOpacity="0.065" />
                  </pattern>
                  <pattern id="ab-grid-major" width="64" height="64" patternUnits="userSpaceOnUse">
                    <rect width="64" height="64" fill="url(#ab-grid-fine)" />
                    <path d="M 64 0 L 0 0 0 64" stroke="#1d5c3c" strokeWidth="0.7" strokeOpacity="0.12" />
                  </pattern>
                  <radialGradient id="ab-glow" cx="50%" cy="48%" r="48%">
                    <stop offset="0%" stopColor="#1d5c3c" stopOpacity="0.055" />
                    <stop offset="100%" stopColor="#1d5c3c" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Двухступенчатая чертёжная сетка с мягким радиальным затуханием в белый */}
                <defs>
                  <mask id="ab-grid-fade">
                    <radialGradient id="ab-fade-grad" cx="50%" cy="50%" r="50%">
                      <stop offset="42%" stopColor="#ffffff" stopOpacity="1" />
                      <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                    </radialGradient>
                    <rect x="0" y="0" width="560" height="440" fill="url(#ab-fade-grad)" />
                  </mask>
                </defs>
                <g mask="url(#ab-grid-fade)">
                  <rect x="-40" y="-40" width="640" height="520" fill="url(#ab-grid-major)" />
                  <circle cx="268" cy="212" r="196" fill="url(#ab-glow)" />
                </g>

                {/* Технические осевые и окружности построения вокруг логотипа */}
                <g stroke="#1d5c3c" strokeOpacity="0.2" strokeWidth="0.75">
                  <circle cx="268" cy="204" r="126" strokeDasharray="3 4" />
                  <circle cx="268" cy="204" r="92" strokeOpacity="0.12" />
                  <line x1="268" y1="54" x2="268" y2="352" strokeDasharray="8 3.5 1.5 3.5" />
                  <line x1="118" y1="262" x2="418" y2="262" strokeDasharray="4 4" />
                  {/* Продолжения диагональных граней логотипа */}
                  <line x1="268" y1="129" x2="226" y2="50" strokeOpacity="0.14" strokeDasharray="2.5 3" />
                  <line x1="268" y1="129" x2="310" y2="50" strokeOpacity="0.14" strokeDasharray="2.5 3" />
                </g>

                {/* Крупный контурный CAD-логотип Amina по центру */}
                <g transform="translate(175, 129) scale(2.0)">
                  <path
                    d="M46 0L81 66.5H66.5L38.4 14.4Z"
                    fill="#1d5c3c"
                    fillOpacity="0.11"
                    stroke="#1d5c3c"
                    strokeOpacity="0.82"
                    strokeWidth="0.95"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M35.5 19.9L42.75 33.7L25.5 66.5H11Z"
                    fill="#1d5c3c"
                    fillOpacity="0.11"
                    stroke="#1d5c3c"
                    strokeOpacity="0.82"
                    strokeWidth="0.95"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M46 37.9L61 66.5H50.2L46 58.5L41.8 66.5H31Z"
                    fill="#b5582a"
                    fillOpacity="0.17"
                    stroke="#b5582a"
                    strokeOpacity="0.88"
                    strokeWidth="0.95"
                    strokeLinejoin="round"
                  />
                  {/* Осевая надпись AMINA */}
                  <g fill="#1d5c3c" fillOpacity="0.06" stroke="#1d5c3c" strokeOpacity="0.72" strokeWidth="0.7" strokeLinejoin="round">
                    <path d="M0 92L7.7 72H11.8L19.5 92H15.2L9.75 77.2L4.3 92Z" />
                    <path d="M21 92L25 72H29L33 84.5L37 72H41L44.5 92H40.5L38.2 78.2L34.6 89.2H31.4L27.8 78.2L25.2 92Z" />
                    <path d="M48.5 72H52.5V92H48.5Z" />
                    <path d="M56 92V72H60L66.5 85.2V72H70.5V92H66.5L60 78.8V92Z" />
                    <path d="M73.5 92L81.2 72H85.3L93 92H88.7L83.25 77.2L77.8 92Z" />
                  </g>
                </g>

                {/* Шкала высоты справа от логотипа */}
                <g stroke="#1d5c3c" strokeOpacity="0.32" strokeWidth="0.75">
                  <line x1="358" y1="129" x2="358" y2="262" />
                  <line x1="352" y1="129" x2="364" y2="129" />
                  <line x1="354" y1="195.5" x2="362" y2="195.5" />
                  <line x1="352" y1="262" x2="364" y2="262" />
                </g>

                {/* Выноска справа вверху: 5800+ клиентов */}
                <g>
                  <circle cx="302" cy="144" r="3.2" fill="#b5582a" />
                  <circle cx="302" cy="144" r="6.8" stroke="#b5582a" strokeOpacity="0.4" strokeWidth="0.9" />
                  <path d="M307 139L362 84H522" stroke="#1d5c3c" strokeOpacity="0.56" strokeWidth="0.95" />
                  <path d="M517 79L522 84L517 89" stroke="#1d5c3c" strokeOpacity="0.48" strokeWidth="0.85" />
                  <text
                    x="522"
                    y="70"
                    textAnchor="end"
                    fill="#b5582a"
                    fontSize="36"
                    fontWeight="800"
                    fontFamily="var(--font-display), Manrope, sans-serif"
                    letterSpacing="-1"
                  >
                    5800+
                  </text>
                  <text
                    x="522"
                    y="100"
                    textAnchor="end"
                    fill="#1d5c3c"
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                    letterSpacing="1.2"
                  >
                    КЛИЕНТОВ
                  </text>
                </g>

                {/* Выноска снизу слева: с 2008 года */}
                <g>
                  <circle cx="198" cy="262" r="3.2" fill="#1d5c3c" />
                  <circle cx="198" cy="262" r="6.8" stroke="#1d5c3c" strokeOpacity="0.34" strokeWidth="0.9" />
                  <path d="M193 267L120 340" stroke="#1d5c3c" strokeOpacity="0.48" strokeWidth="0.9" strokeDasharray="3 3" />
                  <line x1="38" y1="382" x2="178" y2="382" stroke="#1d5c3c" strokeOpacity="0.62" strokeWidth="0.95" />
                  <line x1="38" y1="376" x2="38" y2="388" stroke="#1d5c3c" strokeOpacity="0.62" strokeWidth="0.95" />
                  <line x1="178" y1="376" x2="178" y2="388" stroke="#1d5c3c" strokeOpacity="0.62" strokeWidth="0.95" />
                  <text
                    x="38"
                    y="370"
                    fill="#1d5c3c"
                    fontSize="34"
                    fontWeight="800"
                    fontFamily="var(--font-display), Manrope, sans-serif"
                    letterSpacing="-1"
                  >
                    с 2008
                  </text>
                  <text
                    x="38"
                    y="400"
                    fill="#1d5c3c"
                    fillOpacity="0.82"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                    letterSpacing="1.1"
                  >
                    ГОДА
                  </text>
                </g>

              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/** 6. Полезные статьи на главной — 3 карточки (картинка 16:9, название, описание), немного листаются */
function HomeBlogBlock({ initialPosts }: { initialPosts: Post[] }) {
  const liveState = usePostsState()
  const posts = useMemo(() => {
    if (liveState) {
      return liveState
        .filter((p) => p.status === 'live' && p.kind === 'article')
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
          <h2 id="hm-blog-h" className="hm-sec-title">Полезные статьи</h2>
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

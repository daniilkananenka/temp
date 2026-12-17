'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CardItem } from '@/lib/card'
import { SOCIAL_LABEL, type Social } from '@/lib/cms-content'
import { useBanners, useContacts, useLiveCollections } from '@/lib/client/cms'
import { BannerImage } from '../BannerStrip'
import { accentStyle, COLLECTION_ICON, collectionHref } from '../collections'
import { SearchBox } from '../header-client'
import { Icon } from '../Icon'
import { ProductCard } from '../ProductCard'
import { BRAND_PATH } from './brand-icons'

type BannerSeed = { id: string; title: string; link: string }

const DISABLED_PREFIXES = ['/info/custom', '/info/payment', '/info/how-to-order', '/admin']

function safeBannerHref(link: string) {
  if (!link) return '/catalog'
  if (link.startsWith('/info/custom')) return '/catalog/kashpo-i-vazony'
  if (DISABLED_PREFIXES.some((p) => link.startsWith(p))) return '/catalog'
  return link
}

/**
 * Бесконечная карусель баннеров с плавным тач-свайпом в обе стороны (Figma 60:1474):
 * [клон последнего, ...оригиналы, клон первого] → на клоне незаметно переставляется на реальный слайд.
 */
function InfiniteBanners({ defaults }: { defaults: BannerSeed[] }) {
  const list = useBanners(defaults).filter((b) => b.on)
  const n = list.length
  const trackRef = useRef<HTMLDivElement>(null)
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(true)

  const slides = useMemo(() => {
    if (n <= 1) return list.map((b, i) => ({ b, key: b.id, realIdx: i, clone: false }))
    return [
      { b: list[n - 1], key: `clone-head-${list[n - 1].id}`, realIdx: n - 1, clone: true },
      ...list.map((b, i) => ({ b, key: b.id, realIdx: i, clone: false })),
      { b: list[0], key: `clone-tail-${list[0].id}`, realIdx: 0, clone: true },
    ]
  }, [list, n])

  const slideSpan = useCallback(() => {
    const t = trackRef.current
    if (!t || t.children.length < 2) return t?.clientWidth || 1
    const a = t.children[0] as HTMLElement
    const b = t.children[1] as HTMLElement
    return Math.max(1, b.offsetLeft - a.offsetLeft)
  }, [])

  // Ставим на первый реальный слайд (индекс 1 в расширенной ленте)
  useEffect(() => {
    const t = trackRef.current
    if (!t || n <= 1) return
    const syncPos = () => {
      t.scrollTo({ left: slideSpan(), behavior: 'instant' as ScrollBehavior })
    }
    syncPos()
    const onResize = () => {
      t.scrollTo({ left: slideSpan() * (active + 1), behavior: 'instant' as ScrollBehavior })
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, slideSpan])

  const jumpIfClone = useCallback(() => {
    const t = trackRef.current
    if (!t || n <= 1) return
    const span = slideSpan()
    const idx = Math.round(t.scrollLeft / span)
    if (idx <= 0) {
      t.scrollTo({ left: span * n, behavior: 'instant' as ScrollBehavior })
      setActive(n - 1)
    } else if (idx >= n + 1) {
      t.scrollTo({ left: span, behavior: 'instant' as ScrollBehavior })
      setActive(0)
    }
  }, [n, slideSpan])

  const onScroll = () => {
    const t = trackRef.current
    if (!t || n <= 1) return
    const span = slideSpan()
    const idx = Math.round(t.scrollLeft / span)
    if (idx === 0) setActive(n - 1)
    else if (idx === n + 1) setActive(0)
    else setActive(Math.max(0, Math.min(n - 1, idx - 1)))

    clearTimeout(settleTimer.current)
    settleTimer.current = setTimeout(jumpIfClone, 120)
  }

  const goTo = useCallback(
    (rawIdx: number) => {
      const t = trackRef.current
      if (!t || n <= 1) return
      const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      // rawIdx может быть -1 (к клону последнего) или n (к клону первого) для плавного зацикливания
      const targetPos = (rawIdx + 1) * slideSpan()
      t.scrollTo({ left: targetPos, behavior: behavior as ScrollBehavior })
    },
    [n, slideSpan],
  )

  useEffect(() => {
    const t = trackRef.current
    if (!t) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.4 })
    io.observe(t)
    return () => io.disconnect()
  }, [n])

  useEffect(() => {
    if (n <= 1 || paused || !visible || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setTimeout(() => {
      if (!document.hidden) goTo(active + 1)
    }, 6000)
    return () => clearTimeout(id)
  }, [active, n, paused, visible, goTo])

  if (!n) return null

  return (
    <section className="ux-sheet-card ux-home-banners-card" aria-label="Баннеры">
      <div
        className="ux-hb-wrap"
        role="region"
        aria-roledescription="карусель"
        aria-label="Акции и новинки"
        onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)}
        onPointerLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      >
        <div className="ux-hb-track" ref={trackRef} onScroll={onScroll}>
          {slides.map(({ b, key, realIdx, clone }) => (
            <Link
              key={key}
              href={safeBannerHref(b.link)}
              prefetch={false}
              className="ux-hb-slide"
              aria-hidden={clone || undefined}
              tabIndex={clone ? -1 : undefined}
              aria-label={clone ? undefined : `${b.title} (${realIdx + 1} из ${n})`}
            >
              <BannerImage b={b} eager={realIdx === 0 && !clone} />
            </Link>
          ))}
        </div>

        {n > 1 && (
          <>
            <button type="button" className="ux-hb-arrow prev" aria-label="Предыдущий баннер" onClick={() => goTo(active - 1)}>
              <Icon name="back" size={16} />
            </button>
            <button type="button" className="ux-hb-arrow next" aria-label="Следующий баннер" onClick={() => goTo(active + 1)}>
              <Icon name="arrow" size={16} />
            </button>
            <div className="ux-hb-dots" role="tablist" aria-label="Слайды">
              {list.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`Баннер ${i + 1}`}
                  aria-current={i === active || undefined}
                  onClick={() => goTo(i)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}

/** Подборки на главной (Figma 60:1474, комм. 2050751121): первая карточка большая, дальше компактные */
function HomeCollectionsSection() {
  const list = useLiveCollections()
  if (!list.length) return null
  const [first, ...rest] = list

  return (
    <section className="ux-sheet-card ux-home-sec" aria-labelledby="home-colls-h">
      <h2 id="home-colls-h" className="ux-home-sec-title">
        Подборки
      </h2>

      <div className="ux-home-colls">
        <Link className="ux-home-coll-big" href={collectionHref(first)} style={accentStyle(first)} prefetch={false}>
          <span className="ux-home-coll-big-ic" aria-hidden="true">
            <Icon name={COLLECTION_ICON[first.slug] ?? 'layers'} size={54} />
          </span>
          <span className="ux-home-coll-big-copy">
            <span className="ux-home-coll-big-title">{first.title}</span>
            {first.lead && <span className="ux-home-coll-big-lead">{first.lead}</span>}
          </span>
        </Link>

        {rest.length > 0 && (
          <div className="ux-home-coll-rest">
            {rest.map((c) => (
              <Link key={c.id} className="ux-home-coll-small" href={collectionHref(c)} style={accentStyle(c)} prefetch={false}>
                <span className="ux-home-coll-small-ic" aria-hidden="true">
                  <Icon name={COLLECTION_ICON[c.slug] ?? 'layers'} size={20} />
                </span>
                <span className="ux-home-coll-small-title">{c.title}</span>
                <Icon name="chev" size={16} className="ux-home-coll-chev" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

const MICRO_LINKS = [
  { href: '/calculator', label: 'Калькулятор' },
  { href: '/info/delivery', label: 'Доставка' },
  { href: '/news', label: 'Акции и новости' },
  { href: '/contacts', label: 'Контакты' },
  { href: '/socials', label: 'Социальные сети' },
]

/** Минималистичный футер — только на главной странице: микро-страницы, серые кнопки соцсетей и юр. реквизиты */
function HomeFooter() {
  const c = useContacts()
  const socials = c.socials.filter((s) => s.kind !== 'viber')

  return (
    <footer className="ux-sheet-card ux-home-footer" aria-label="Информация">
      <nav className="ux-hf-links" aria-label="Разделы">
        {MICRO_LINKS.map((item) => (
          <Link key={item.href} href={item.href} className="ux-hf-link" prefetch={false}>
            <span>{item.label}</span>
            <Icon name="chev" size={15} className="ux-hf-chev" />
          </Link>
        ))}
      </nav>

      {socials.length > 0 && (
        <div className="ux-hf-socials" aria-label="Социальные сети">
          {socials.map((s: Social) => {
            const path = BRAND_PATH[s.kind as keyof typeof BRAND_PATH]
            return (
              <a
                key={s.kind + s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="ux-hf-social-btn"
                aria-label={SOCIAL_LABEL[s.kind]}
              >
                {path ? (
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                    <path d={path} />
                  </svg>
                ) : (
                  <span aria-hidden="true">M</span>
                )}
              </a>
            )
          })}
        </div>
      )}

      {c.legal && <div className="ux-hf-legal">{c.legal}</div>}
      <div className="ux-hf-copy">© 2026 Amina</div>
    </footer>
  )
}

export function HomeView({
  banners,
  saleItems,
  popularItems,
}: {
  banners: BannerSeed[]
  saleItems: CardItem[]
  popularItems: CardItem[]
}) {
  return (
    <div className="ux-app-page ux-home-page">
      {/* Мобильная зелёная шапка с поиском (Figma 60:1474) */}
      <div className="ux-home-top">
        <SearchBox />
      </div>

      <div className="wrap ux-home-wrap ux-sheet-stack">
        <InfiniteBanners defaults={banners} />

        <HomeCollectionsSection />

        {saleItems.length > 0 && (
          <section className="ux-sheet-card ux-home-sec" aria-labelledby="home-sale-h">
            <h2 id="home-sale-h" className="ux-home-sec-title">
              Скидки
            </h2>
            <div className="ux-pgrid ux-home-pgrid">
              {saleItems.map((p) => (
                <ProductCard key={p.slug} p={p} />
              ))}
            </div>
            <div className="ux-home-cat-foot">
              <Link className="ux-home-cat-btn" href="/catalog" prefetch={false}>
                <span>Открыть каталог</span>
                <Icon name="arrow" size={16} />
              </Link>
            </div>
          </section>
        )}

        {popularItems.length > 0 && (
          <section className="ux-sheet-card ux-home-sec" aria-labelledby="home-pop-h">
            <h2 id="home-pop-h" className="ux-home-sec-title">
              Популярные
            </h2>
            <div className="ux-pgrid ux-home-pgrid">
              {popularItems.map((p) => (
                <ProductCard key={p.slug} p={p} />
              ))}
            </div>
            <div className="ux-home-cat-foot">
              <Link className="ux-home-cat-btn" href="/catalog" prefetch={false}>
                <span>Открыть каталог</span>
                <Icon name="arrow" size={16} />
              </Link>
            </div>
          </section>
        )}

        <HomeFooter />
      </div>
    </div>
  )
}

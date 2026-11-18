'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Banner } from '@/lib/cms'
import type { BannersPlace } from '@/lib/cms-content'
import { useBanners, useFileUrl, useHome } from '@/lib/client/cms'
import { Icon } from './Icon'

/** Картинка баннера: из каталога (WebP трёх размеров) или загруженная маркетологом в CMS. */
export function BannerImage({ b, eager = false }: { b: Banner; eager?: boolean }) {
  const file = useFileUrl(b.img.kind === 'file' ? b.img.file : null)
  if (b.img.kind === 'file') {
    // eslint-disable-next-line @next/next/no-img-element
    return file ? <img src={file} alt={b.title} width={1920} height={540} /> : <span className="banner-ph" />
  }
  const id = b.img.id
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/img/b/${id}-1280.webp`}
      srcSet={`/img/b/${id}-800.webp 800w, /img/b/${id}-1280.webp 1280w, /img/b/${id}-1920.webp 1920w`}
      sizes="(max-width: 760px) 88vw, 1240px"
      alt={b.title}
      width={1920}
      height={540}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  )
}

const AUTOPLAY = 7000

/**
 * Акции и новинки — карусель. Листается пальцем (scroll-snap), стрелками и точками;
 * сама перелистывается раз в 7 секунд, но замирает, пока на ней курсор или фокус, пока её
 * не видно на экране и при «уменьшить движение» в системе. Набор, порядок и ссылки баннеров
 * меняет маркетинг в CMS.
 *
 * Зациклена: за последним баннером стоит копия первого. «Вперёд» с последнего едет вправо
 * на копию и, когда лента остановилась, незаметно встаёт на настоящий первый; «назад» с первого —
 * наоборот: мгновенно на копию (выглядит так же) и плавно влево на последний.
 */
export function BannerStrip({ defaults, place }: { defaults: { id: string; title: string; link: string }[]; place?: BannersPlace }) {
  const where = useHome().bannersPlace
  const list = useBanners(defaults).filter((b) => b.on)
  const track = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  const [hold, setHold] = useState(false)
  const [seen, setSeen] = useState(false)
  const n = list.length

  const settle = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Отступ k-го слайда от начала ленты; k = n — копия первого
  const offset = (t: HTMLElement, k: number) => (t.children[k] as HTMLElement).offsetLeft - (t.children[0] as HTMLElement).offsetLeft
  // Лента стоит на копии первого: ровно на ней или упёрлась в конец (на телефоне копия не доезжает до края)
  const onClone = (t: HTMLElement) => Math.abs(t.scrollLeft - offset(t, n)) < 2 || t.scrollLeft >= t.scrollWidth - t.clientWidth - 2

  const go = useCallback(
    (i: number) => {
      const t = track.current
      if (!t || n < 2) return
      const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      if (i >= n) return t.scrollTo({ left: offset(t, n), behavior })
      if (i < 0) {
        t.scrollTo({ left: offset(t, n), behavior: 'instant' })
        requestAnimationFrame(() => t.scrollTo({ left: offset(t, n - 1), behavior }))
        return
      }
      t.scrollTo({ left: offset(t, i), behavior })
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [n],
  )

  // Какой баннер сейчас на экране — по прокрутке ленты (её двигают и палец, и стрелки)
  const onScroll = () => {
    const t = track.current
    if (!t || n < 2) return
    const clone = onClone(t)
    setAt(clone ? 0 : Math.min(n - 1, Math.round(t.scrollLeft / offset(t, 1))))
    // Доехали до копии и остановились — встаём на настоящий первый
    clearTimeout(settle.current)
    if (clone) settle.current = setTimeout(() => onClone(t) && t.scrollTo({ left: 0, behavior: 'instant' }), 120)
  }

  // Автопрокрутка только когда лента на экране
  useEffect(() => {
    const t = track.current
    if (!t) return
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.6 })
    io.observe(t)
    return () => io.disconnect()
  }, [n])

  // Таймер заводится заново после каждого перелистывания — ручного тоже
  useEffect(() => {
    if (n < 2 || hold || !seen || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setTimeout(() => !document.hidden && go(at + 1), AUTOPLAY)
    return () => clearTimeout(id)
  }, [at, n, hold, seen, go])

  if (!n || (place && place !== where)) return null
  return (
    <section className="section-tight">
      <div className="wrap">
        <div
          className="banner-car"
          role="region"
          aria-roledescription="карусель"
          aria-label="Акции и новинки"
          onPointerEnter={(e) => e.pointerType === 'mouse' && setHold(true)}
          onPointerLeave={() => setHold(false)}
          onFocus={() => setHold(true)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHold(false)}
          onTouchStart={() => setHold(true)}
        >
          <div className="banner-track" ref={track} onScroll={onScroll}>
            {list.map((b, i) => (
              <Link key={b.id} href={b.link} prefetch={false} className="banner" aria-label={`${b.title} — ${i + 1} из ${n}`}>
                <BannerImage b={b} eager={i === 0} />
              </Link>
            ))}
            {n > 1 && (
              <Link href={list[0].link} prefetch={false} className="banner" aria-hidden="true" tabIndex={-1}>
                <BannerImage b={list[0]} />
              </Link>
            )}
          </div>
          {n > 1 && (
            <>
              <button type="button" className="banner-arrow prev" aria-label="Предыдущий баннер" onClick={() => go(at - 1)}>
                <Icon name="chev" size={18} />
              </button>
              <button type="button" className="banner-arrow next" aria-label="Следующий баннер" onClick={() => go(at + 1)}>
                <Icon name="chev" size={18} />
              </button>
              <div className="banner-dots">
                {list.map((b, i) => (
                  <button key={b.id} type="button" aria-label={`Баннер ${i + 1} из ${n}`} aria-current={i === at || undefined} onClick={() => go(i)} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

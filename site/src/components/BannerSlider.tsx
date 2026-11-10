'use client'

import React, { useEffect, useRef, useState } from 'react'

type B = { id: number; src: string; alt: string; href?: string | null }

/** Слайдер «Акции и новинки». Баннеры показываются в родном формате 1920×540, поэтому вшитый в них текст не обрезается. */
export function BannerSlider({ banners }: { banners: B[] }) {
  const track = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)

  const go = (n: number) => {
    const el = track.current
    if (!el) return
    const k = (n + banners.length) % banners.length
    el.scrollTo({ left: k * el.clientWidth, behavior: 'smooth' })
  }

  useEffect(() => {
    const el = track.current
    if (!el) return
    const onScroll = () => setI(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (paused || banners.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => go(i + 1), 6000)
    return () => clearInterval(t)
  })

  if (!banners.length) return null
  return (
    <div className="banners" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} aria-roledescription="карусель">
      <div className="banner-track" ref={track}>
        {banners.map((b, k) => (
          <a key={b.id} href={b.href || '#'} aria-label={b.alt} aria-hidden={k !== i}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.src} alt={b.alt} loading={k === 0 ? 'eager' : 'lazy'} />
          </a>
        ))}
      </div>
      {banners.length > 1 && (
        <div className="banner-dots">
          {banners.map((b, k) => (
            <button key={b.id} type="button" aria-label={`Баннер ${k + 1}: ${b.alt}`} aria-current={k === i} onClick={() => go(k)} />
          ))}
        </div>
      )}
    </div>
  )
}

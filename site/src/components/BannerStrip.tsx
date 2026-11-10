import Link from 'next/link'
import React from 'react'

/**
 * Акции и новинки. Без автопрокрутки: карусели с таймером мешают читать и
 * лишний раз перерисовывают экран. Листается пальцем (scroll-snap), без JS.
 */
export function BannerStrip({ banners }: { banners: { id: string; title: string; link: string }[] }) {
  return (
    <div className="banner-track" role="region" aria-label="Акции и новинки">
      {banners.map((b) => (
        <Link key={b.id} href={b.link} prefetch={false} className="banner">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/img/b/${b.id}-1280.webp`}
            srcSet={`/img/b/${b.id}-800.webp 800w, /img/b/${b.id}-1280.webp 1280w, /img/b/${b.id}-1920.webp 1920w`}
            sizes="(max-width: 760px) 88vw, 1240px"
            alt={b.title}
            width={1920}
            height={540}
            loading="lazy"
            decoding="async"
          />
        </Link>
      ))}
    </div>
  )
}

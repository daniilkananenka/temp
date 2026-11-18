'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { isShown, useHome } from '@/lib/client/cms'
import { accentStyle, CollectionCover } from '../collections'
import { Icon } from '../Icon'

/**
 * Промо на первом экране справа: акция, новинка или подборка из CMS. Если маркетинг его выключил
 * или срок показа прошёл — показываем витрину с фото товаров (fallback).
 */
export function HeroPromo({ fallback }: { fallback: ReactNode }) {
  const h = useHome().hero
  if (!isShown(h) || !h.title.trim()) return <>{fallback}</>
  const c = { accent: h.accent, cover: h.cover }
  return (
    <Link className={`hero-promo${h.cover?.kind === 'photo' ? ' has-photo' : ''}`} href={h.link} style={accentStyle(c)} prefetch={false}>
      <span className="hp-media">
        <CollectionCover c={{ id: 'hero', slug: 'hero', title: h.title, lead: '', text: '', accent: h.accent, cover: h.cover, items: [], status: 'live', home: false, updatedAt: 0 }} eager />
      </span>
      <span className="hp-body">
        {h.eyebrow && <span className="coll-eyebrow">{h.eyebrow}</span>}
        <span className="hp-title">{h.title}</span>
        {h.text && <span className="hp-text">{h.text}</span>}
        {h.cta && (
          <span className="coll-cta">
            {h.cta} <Icon name="arrow" size={15} />
          </span>
        )}
      </span>
    </Link>
  )
}

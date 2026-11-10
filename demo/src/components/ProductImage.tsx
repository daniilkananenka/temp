import React from 'react'
import type { Media } from '@/payload-types'
import { KindIcon } from './Icon'

const KIND_BY_CATEGORY: Record<string, string> = {
  'gorshki-myagkie': 'pot',
  'gorshki-litye': 'pot',
  gorshki: 'pot',
  kassety: 'cassette',
  grunt: 'bag',
  udobreniya: 'granules',
  agrotkan: 'roll',
  krepezh: 'pin',
}

export function ProductImage({
  media,
  alt,
  categorySlug,
  size = 'card',
  eager = false,
}: {
  media: Media | null | undefined
  alt: string
  categorySlug?: string | null
  size?: 'card' | 'full'
  eager?: boolean
}) {
  const src = media ? (size === 'card' ? media.sizes?.card?.url : null) || media.url : null
  if (!src) {
    return (
      <div className="ph" role="img" aria-label={`${alt}: фото готовится`}>
        <KindIcon kind={KIND_BY_CATEGORY[categorySlug ?? ''] ?? 'pot'} />
        <span>фото готовится</span>
      </div>
    )
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={media?.alt || alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
}

'use client'

import Link from 'next/link'
import { MenuCollections } from './collections'

export type MenuSection = {
  slug: string
  title: string
  children: { slug: string; title: string }[]
}

export const CATEGORY_ICON: Record<string, string> = {
  'gorshki-i-kontejnery': 'catPot',
  'kassety-poddony-ramki': 'catCassette',
  'kashpo-i-vazony': 'catPlanter',
  'grunty-i-udobreniya': 'catSoil',
  'ukryvnye-materialy': 'catCover',
  'opory-i-upakovka-koma': 'catSupport',
  inventar: 'catTools',
}

export const CATALOG_OVERLAY_EVENT = 'amina:open-catalog-overlay'
export const CATALOG_CLOSE_EVENT = 'amina:close-catalog-overlay'
export const CATALOG_STATE_EVENT = 'amina:catalog-overlay-state'

export function openCatalogOverlay() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(CATALOG_OVERLAY_EVENT))
}

export function closeCatalogOverlay() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(CATALOG_CLOSE_EVENT))
}

export function OpenCatalogButton({
  className = 'ux-primary-cta ux-empty-cta',
  children = 'Открыть каталог',
}: {
  className?: string
  children?: React.ReactNode
}) {
  return (
    <Link href="/catalog" className={className} prefetch={false}>
      {children}
    </Link>
  )
}

export { MenuCollections }

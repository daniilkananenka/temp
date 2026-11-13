import type { Metadata } from 'next'
import { Suspense } from 'react'
import { SearchResults } from '@/components/SearchResults'
import { categories, getCategory } from '@/lib/catalog'

export const metadata: Metadata = { title: 'Поиск по каталогу' }

/** Названия подразделов для выдачи: «Кассеты и поддоны» и раздел верхнего уровня, куда он входит */
const sections = Object.fromEntries(
  categories.filter((c) => c.parent).map((c) => [c.slug, { title: c.short, top: getCategory(c.parent!)?.short ?? '' }]),
)

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap search-page" />}>
      <SearchResults sections={sections} />
    </Suspense>
  )
}

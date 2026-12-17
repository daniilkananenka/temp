import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CollectionPage } from '@/components/CollectionPage'
import { CollectionSkeleton } from '@/components/Skeletons'
import type { CardItem } from '@/lib/card'
import { getProduct, toCard } from '@/lib/catalog'
import { DEFAULT_COLLECTIONS } from '@/lib/cms'

export const metadata: Metadata = { title: 'Подборка' }

/** Предсобранные карточки товаров для всех стандартных подборок — мгновенный рендер без ожидания /data/index.json */
const seedCards: Record<string, CardItem> = Object.fromEntries(
  Array.from(new Set(DEFAULT_COLLECTIONS.flatMap((c) => c.items))).flatMap((slug) => {
    const p = getProduct(slug)
    return p ? [[slug, toCard(p)]] : []
  }),
)

export default function Page() {
  return (
    <Suspense fallback={<CollectionSkeleton />}>
      <CollectionPage seedCards={seedCards} />
    </Suspense>
  )
}

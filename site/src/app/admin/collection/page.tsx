import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CollectionEditor } from '@/components/admin/CollectionEditor'
import { sectionItems } from '@/lib/cms-links'

export const metadata: Metadata = { title: 'Подборка' }

export default function Page() {
  return (
    <Suspense fallback={null}>
      <CollectionEditor sections={sectionItems} />
    </Suspense>
  )
}

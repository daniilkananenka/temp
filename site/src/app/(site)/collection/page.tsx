import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CollectionPage } from '@/components/CollectionPage'

export const metadata: Metadata = { title: 'Подборка' }

export default function Page() {
  return (
    <Suspense fallback={<div className="ux-app-page" />}>
      <CollectionPage />
    </Suspense>
  )
}

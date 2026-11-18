import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PostEditor } from '@/components/admin/PostsEditor'
import { linkTargets, sectionItems } from '@/lib/cms-links'

export const metadata: Metadata = { title: 'Запись' }

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PostEditor targets={linkTargets} sections={sectionItems} />
    </Suspense>
  )
}

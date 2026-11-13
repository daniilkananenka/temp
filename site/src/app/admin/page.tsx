import type { Metadata } from 'next'
import { CollectionList } from '@/components/admin/CollectionList'

export const metadata: Metadata = { title: 'Подборки' }

export default function Page() {
  return <CollectionList />
}

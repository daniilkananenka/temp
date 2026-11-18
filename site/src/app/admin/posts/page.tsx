import type { Metadata } from 'next'
import { PostList } from '@/components/admin/PostsEditor'

export const metadata: Metadata = { title: 'Акции и новости' }

export default function Page() {
  return <PostList />
}

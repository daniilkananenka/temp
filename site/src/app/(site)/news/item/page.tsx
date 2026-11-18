import type { Metadata } from 'next'
import { NewsItem } from '@/components/site/News'

export const metadata: Metadata = { title: 'Акции и новости' }

export default function Page() {
  return <NewsItem />
}

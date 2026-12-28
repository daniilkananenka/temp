import type { Metadata } from 'next'
import { NewsList } from '@/components/site/News'

export const metadata: Metadata = { title: 'Блог', description: 'Полезные статьи, новости компании и акции Amina' }

export default function Page() {
  return <NewsList />
}

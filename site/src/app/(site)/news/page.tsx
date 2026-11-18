import type { Metadata } from 'next'
import { NewsList } from '@/components/site/News'

export const metadata: Metadata = { title: 'Акции и новости', description: 'Акции, новинки и новости производства Amina: горшки, кассеты, грунты и удобрения' }

export default function Page() {
  return <NewsList />
}

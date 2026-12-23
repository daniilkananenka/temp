import type { Metadata } from 'next'
import { NewsList } from '@/components/site/News'

export const metadata: Metadata = { title: 'Блог', description: 'Полезные статьи, обзоры и гиды по выбору горшков, кассет, кашпо, субстратов и укрывных материалов Amina' }

export default function Page() {
  return <NewsList />
}

import type { Metadata } from 'next'
import { CatalogPage } from '@/components/CatalogPage'

export const metadata: Metadata = { title: 'Каталог', description: 'Горшки, кассеты, грунты, удобрения и агроткань оптом от производителя' }

export default function Page() {
  return <CatalogPage />
}

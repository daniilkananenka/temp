import type { Metadata } from 'next'
import { CatalogRedirect } from '@/components/CatalogOverlay'

export const metadata: Metadata = { title: 'Каталог', description: 'Горшки, кассеты, кашпо, грунты, удобрения и укрывные материалы оптом от производителя' }

export default function Page() {
  return <CatalogRedirect />
}

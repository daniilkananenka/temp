import type { Metadata } from 'next'
import { HomeEditor } from '@/components/admin/HomeEditor'
import { linkTargets, sectionItems } from '@/lib/cms-links'

export const metadata: Metadata = { title: 'Главная страница' }

export default function Page() {
  return <HomeEditor targets={linkTargets} sections={sectionItems} />
}

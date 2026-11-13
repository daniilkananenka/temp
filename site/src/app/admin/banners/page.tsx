import type { Metadata } from 'next'
import { BannerEditor } from '@/components/admin/BannerEditor'
import { banners } from '@/lib/catalog'
import { linkTargets } from '@/lib/cms-links'

export const metadata: Metadata = { title: 'Баннеры на главной' }

export default function Page() {
  return <BannerEditor defaults={banners} targets={linkTargets} />
}

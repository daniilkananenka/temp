import type { Metadata } from 'next'
import { childrenOf, topCategories } from '@/lib/catalog'
import type { MenuSection } from '@/components/CatalogOverlay'
import { CatalogRootView } from '@/components/CatalogRootView'

export const metadata: Metadata = {
  title: 'Каталог',
  description: 'Горшки, кассеты, кашпо, грунты, удобрения и укрывные материалы оптом от производителя',
}

const sections: MenuSection[] = topCategories.map((t) => ({
  slug: t.slug,
  title: t.title,
  children: childrenOf(t.slug).map((c) => ({ slug: c.slug, title: c.short })),
}))

export default function Page() {
  return <CatalogRootView sections={sections} />
}

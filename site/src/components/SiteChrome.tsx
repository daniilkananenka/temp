import type { ReactNode } from 'react'
import { childrenOf, topCategories } from '@/lib/catalog'
import { CatalogOverlayHost, type MenuSection } from './CatalogOverlay'
import { CheckoutOverlayHost } from './CheckoutOverlay'
import { Footer } from './Footer'
import { Header } from './Header'
import { TabBar } from './TabBar'

const sections: MenuSection[] = topCategories.map((t) => ({
  slug: t.slug,
  title: t.title,
  children: childrenOf(t.slug).map((c) => ({ slug: c.slug, title: c.short })),
}))

/** Шапка (на ПК), подвал (на ПК), нижняя панель (на телефоне) и глобальные оверлеи. */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">
        К содержимому
      </a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <TabBar />
      <CatalogOverlayHost sections={sections} />
      <CheckoutOverlayHost />
    </>
  )
}

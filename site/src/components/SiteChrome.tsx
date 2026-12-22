import type { ReactNode } from 'react'
import { childrenOf, topCategories } from '@/lib/catalog'
import { CatalogOverlayHost, type MenuSection } from './CatalogOverlay'
import { CheckoutOverlayHost } from './CheckoutOverlay'
import { Footer } from './Footer'
import { Header } from './Header'
import { MobileTopBar } from './header-client'
import { MobileInfoOverlayHost, NavVariantProvider } from './nav-variants'
import { TabBar } from './TabBar'

const sections: MenuSection[] = topCategories.map((t) => ({
  slug: t.slug,
  title: t.title,
  children: childrenOf(t.slug).map((c) => ({ slug: c.slug, title: c.short })),
}))

/** Шапка (на ПК), верхняя панель (на телефоне), подвал (на ПК), нижняя панель (на телефоне) и глобальные оверлеи. */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <NavVariantProvider>
      <a className="skip" href="#main">
        К содержимому
      </a>
      <Header />
      <MobileTopBar />
      <main id="main">{children}</main>
      <Footer />
      <TabBar />
      <CatalogOverlayHost sections={sections} />
      <MobileInfoOverlayHost />
      <CheckoutOverlayHost />
    </NavVariantProvider>
  )
}

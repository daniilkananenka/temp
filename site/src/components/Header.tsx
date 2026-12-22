import Link from 'next/link'
import { childrenOf, topCategories } from '@/lib/catalog'
import { CatalogMenu, type MenuSection } from './CatalogMenu'
import { AccountLink, CalculatorLink, CartLink, SearchBox } from './header-client'
import { LogoMark } from './Icon'
import { DesktopTopBar } from './nav-variants'

const sections: MenuSection[] = topCategories.map((t) => ({
  slug: t.slug,
  title: t.title,
  children: childrenOf(t.slug).map((c) => ({ slug: c.slug, title: c.short })),
}))

export function Header() {
  return (
    <header className="site-header">
      <DesktopTopBar />
      <div className="wrap header-main">
        <Link className="logo" href="/" aria-label="На главную Amina">
          <LogoMark size={36} />
          <span className="logo-word">AMINA</span>
        </Link>
        <CatalogMenu sections={sections} />
        <div className="search-slot">
          <SearchBox />
        </div>
        <nav className="header-actions" aria-label="Корзина, калькулятор и профиль">
          <CartLink />
          <CalculatorLink />
          <AccountLink />
        </nav>
      </div>
    </header>
  )
}

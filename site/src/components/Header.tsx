import Link from 'next/link'
import { childrenOf, productsIn, topCategories } from '@/lib/catalog'
import { CatalogMenu, type MenuSection } from './CatalogMenu'
import { AccountLink, CartLink, OrdersLink, SearchBox } from './header-client'
import { LogoMark } from './Icon'

const sections: MenuSection[] = topCategories.map((t) => ({
  slug: t.slug,
  title: t.title,
  count: productsIn(t.slug).length,
  children: childrenOf(t.slug).map((c) => ({ slug: c.slug, title: c.short, count: productsIn(c.slug).length })),
}))

export function Header() {
  return (
    <header className="site-header">
      <div className="wrap header-main">
        <Link className="logo" href="/" aria-label="На главную Amina">
          <LogoMark size={36} />
          <span className="logo-word">AMINA</span>
        </Link>
        <CatalogMenu sections={sections} />
        <div className="search-slot">
          <SearchBox />
        </div>
        <nav className="header-actions" aria-label="Корзина, заказы и профиль">
          <CartLink />
          <OrdersLink />
          <AccountLink />
        </nav>
      </div>
    </header>
  )
}

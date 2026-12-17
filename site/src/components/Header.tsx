import Link from 'next/link'
import { childrenOf, productsIn, topCategories } from '@/lib/catalog'
import { CatalogMenu, type MenuSection } from './CatalogMenu'
import { AccountLink, CartLink, SearchBox } from './header-client'
import { Icon, LogoMark } from './Icon'
import { HeaderPhone, MobileQuick } from './site/ContactBits'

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
          <span className="logo-text">
            <b>AMINA</b>
            <span>тара для рассады</span>
          </span>
        </Link>
        <MobileQuick />
        <div className="search-slot">
          <SearchBox />
        </div>
        <nav className="header-actions" aria-label="Кабинет и корзина">
          <AccountLink />
          <CartLink />
        </nav>
      </div>
      <nav className="nav" aria-label="Каталог">
        <div className="wrap">
          <div className="nav-links">
            <CatalogMenu sections={sections} />
            <Link className="nav-cat" href="/catalog" prefetch={false}>
              Все товары
            </Link>
            <Link className="nav-cat" href="/news" prefetch={false}>
              Акции и новости
            </Link>
            <Link className="nav-cat" href="/calculator" prefetch={false}>
              Калькулятор
            </Link>
            <Link className="nav-cat" href="/info/delivery" prefetch={false}>
              Доставка
            </Link>
            <Link className="nav-cat" href="/contacts" prefetch={false}>
              Контакты
            </Link>
            <Link className="nav-cat" href="/account/orders" prefetch={false}>
              Заказы
            </Link>
          </div>
          <div className="nav-side">
            <HeaderPhone />
          </div>
        </div>
      </nav>
    </header>
  )
}

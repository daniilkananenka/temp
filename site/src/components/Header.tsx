import Link from 'next/link'
import React from 'react'
import { childrenOf, productsIn, topCategories } from '@/lib/catalog'
import { CatalogMenu, type MenuSection } from './CatalogMenu'
import { contactHref, SITE } from '@/lib/site'
import { AccountLink, CartLink, SearchBox } from './header-client'
import { Icon, LogoMark } from './Icon'

const phone = SITE.phones[0]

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
        <div className="search-slot">
          <SearchBox />
        </div>
        <nav className="header-actions" aria-label="Кабинет и корзина">
          <Link className="icon-btn hide-sm" href="/quick-order" prefetch={false}>
            <Icon name="list" size={20} />
            <span className="lbl">Быстрый заказ</span>
          </Link>
          <AccountLink />
          <CartLink />
        </nav>
      </div>
      <nav className="nav" aria-label="Каталог">
        <div className="wrap">
          <div className="nav-links">
            <CatalogMenu sections={sections} />
            <Link className="nav-cat" href="/calculator" prefetch={false}>
              Калькулятор
            </Link>
            <Link className="nav-cat" href="/info/delivery" prefetch={false}>
              Доставка и оплата
            </Link>
            <Link className="nav-cat" href="/info/b2b" prefetch={false}>
              Отсрочка платежа
            </Link>
            <Link className="nav-cat" href="/info/custom" prefetch={false}>
              Изготовление на заказ
            </Link>
          </div>
          <div className="nav-side">
            <a className="nav-phone hide-sm" href={contactHref(phone)}>
              {phone.display}
            </a>
          </div>
        </div>
      </nav>
    </header>
  )
}

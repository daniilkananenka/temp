import Link from 'next/link'
import React from 'react'
import { topCategories } from '@/lib/catalog'
import { contactHref, SITE } from '@/lib/site'
import { AccountLink, CartLink, SearchBox } from './header-client'
import { Icon, LogoMark } from './Icon'

const phone = SITE.phones[0]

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
            <Link className="nav-catalog" href="/catalog">
              <Icon name="grid" size={14} /> Каталог
            </Link>
            {topCategories.map((c) => (
              <Link key={c.slug} className="nav-cat" href={`/catalog/${c.slug}`} prefetch={false}>
                {c.short}
              </Link>
            ))}
            <Link href="/calculator" prefetch={false}>
              Калькулятор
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

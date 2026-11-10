import Link from 'next/link'
import React from 'react'
import { topCategories } from '@/lib/catalog'
import { contactHref, REGIONS } from '@/lib/regions'
import { AccountLink, CartLink, RegionSwitch, SearchBox } from './header-client'
import { Icon, LogoMark } from './Icon'
import { R } from './ui'

const phoneOf = (c: 'by' | 'ru' | 'kz') => {
  const ph = REGIONS[c].phones[0]
  return (
    <a className="nav-phone" href={contactHref(ph)}>
      {ph.display}
    </a>
  )
}

export function Header() {
  return (
    <header className="site-header">
      <div className="demo-bar">
        <div className="wrap">
          <span>Демо-версия сайта Amina от DivaTech: цены и заказы тестовые</span>
          <Link href="/login?demo=1" className="demo-bar-link" prefetch={false}>
            Открыть демо-кабинет →
          </Link>
        </div>
      </div>
      <div className="wrap header-main">
        <Link className="logo" href="/" aria-label="Amina — на главную">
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
              <Link key={c.slug} href={`/catalog/${c.slug}`} prefetch={false}>
                {c.title}
              </Link>
            ))}
            <Link href="/calculator" prefetch={false}>
              Калькулятор
            </Link>
            <Link href="/info/delivery" prefetch={false}>
              Доставка и оплата
            </Link>
          </div>
          <div className="nav-side">
            <span className="hide-sm">
              <R by={phoneOf('by')} ru={phoneOf('ru')} kz={phoneOf('kz')} />
            </span>
            <RegionSwitch />
          </div>
        </div>
      </nav>
    </header>
  )
}

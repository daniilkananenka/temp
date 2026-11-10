import Link from 'next/link'
import React from 'react'
import { topCategories } from '@/lib/catalog'
import { contactHref, REGION_LIST, REGIONS, type RegionCode } from '@/lib/regions'
import { PerRegion } from './ui'

function Contacts({ c }: { c: RegionCode }) {
  const r = REGIONS[c]
  return (
    <>
      <h2 className="fh">
        {r.name} · {r.domain}
      </h2>
      {r.phones.map((ph) => (
        <a key={ph.tel} href={contactHref(ph)} className="phone">
          {ph.display} <span>{ph.label}</span>
        </a>
      ))}
      {r.emails.map((e) => (
        <a key={e.email} href={`mailto:${e.email}`}>
          {e.email}
        </a>
      ))}
      <p>{r.legalEntity}</p>
    </>
  )
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div>
          <h2 className="fh">AMINA</h2>
          <p>Производство пластиковой тары для рассады и питомников в Гродно. Горшки, кассеты, грунты, удобрения и агроткань в одном заказе</p>
        </div>
        <div>
          <h2 className="fh">Каталог</h2>
          {topCategories.map((c) => (
            <Link key={c.slug} href={`/catalog/${c.slug}`} prefetch={false}>
              {c.short}
            </Link>
          ))}
          <Link href="/calculator" prefetch={false}>Калькулятор питомниковода</Link>
          <Link href="/quick-order" prefetch={false}>Быстрый заказ по артикулам</Link>
        </div>
        <div>
          <h2 className="fh">Клиентам</h2>
          <Link href="/account" prefetch={false}>Личный кабинет</Link>
          <Link href="/register" prefetch={false}>Регистрация юрлица</Link>
          <Link href="/info/delivery" prefetch={false}>Доставка и оплата</Link>
          <Link href="/info/b2b" prefetch={false}>Отсрочка платежа</Link>
          <Link href="/info/custom" prefetch={false}>Изготовление на заказ</Link>
          <Link href="/info/about" prefetch={false}>О производстве</Link>
        </div>
        <div>
          <PerRegion as="div" render={(c) => <Contacts c={c} />} />
        </div>
      </div>
      <div className="copy">
        <div className="wrap">
          <span>© 2026 Amina. Демонстрационная версия сайта от DivaTech: цены и заказы тестовые</span>
          <span>{REGION_LIST.map((r) => r.domain).join(' · ')}</span>
        </div>
      </div>
    </footer>
  )
}

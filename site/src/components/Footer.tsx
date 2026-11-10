import Link from 'next/link'
import React from 'react'
import { getAllRegions, getCategories, getRegion } from '@/lib/site'
import { contactHref } from './Header'
import { ContactLink } from './HeaderClient'

export async function Footer() {
  const [region, regions, cats] = await Promise.all([getRegion(), getAllRegions(), getCategories()])
  const top = cats.filter((c) => c.parent == null || !cats.some((x) => x.id === c.parent))
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div>
          <h5>AMINA</h5>
          <p>Производство пластиковой тары для рассады и питомников. Горшки, кассеты, грунты, удобрения и агроткань — комплектом.</p>
          <div className="pay-chips">
            {(region.paymentMethods ?? []).map((p) => (
              <span key={p.id ?? p.title}>{p.title}</span>
            ))}
          </div>
        </div>
        <div>
          <h5>Каталог</h5>
          {top.map((c) => (
            <Link key={c.id} href={`/catalog/${c.slug}`}>
              {c.title}
            </Link>
          ))}
          <Link href="/calculator">Калькулятор питомниковода</Link>
        </div>
        <div>
          <h5>Компания</h5>
          <Link href="/info/about">О производстве</Link>
          <Link href="/info/custom">Изготовление на заказ</Link>
          <Link href="/info/delivery">Доставка и оплата</Link>
          <Link href="/account">Кабинет оптового клиента</Link>
          <a href="/admin">Вход для сотрудников</a>
        </div>
        <div>
          <h5>
            {region.name} · {region.domain}
          </h5>
          {(region.phones ?? []).map((ph) => (
            <ContactLink key={ph.id ?? ph.tel} href={contactHref(ph)} kind={ph.kind ?? 'phone'} className="phone">
              {ph.display} <span style={{ fontFamily: 'var(--font-body)' }}>{ph.label}</span>
            </ContactLink>
          ))}
          {(region.emails ?? []).slice(0, 2).map((e) => (
            <a key={e.email} href={`mailto:${e.email}`}>
              {e.email}
            </a>
          ))}
          <p>{region.legalEntity}</p>
        </div>
      </div>
      <div className="copy">
        <div className="wrap">
          <span>© 2026 AMINA. Демонстрационный прототип DivaTech: цены и заказы — тестовые.</span>
          <span>Сайты: {regions.map((r) => r.domain).join(' · ')}</span>
        </div>
      </div>
    </footer>
  )
}

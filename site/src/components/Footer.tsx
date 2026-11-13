import Link from 'next/link'
import { topCategories } from '@/lib/catalog'
import { contactHref, SITE } from '@/lib/site'

function Contacts() {
  const r = SITE
  return (
    <>
      <h2 className="fh">Контакты</h2>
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
          <Contacts />
        </div>
      </div>
      <div className="copy">
        <div className="wrap">
          <span>© 2026 Amina</span>
          <span>{SITE.domain}</span>
          <Link href="/admin" prefetch={false}>Управление сайтом</Link>
        </div>
      </div>
    </footer>
  )
}

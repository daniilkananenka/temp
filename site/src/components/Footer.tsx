import Link from 'next/link'
import { topCategories } from '@/lib/catalog'
import { SITE } from '@/lib/site'
import { FooterContacts, Socials } from './site/ContactBits'

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div>
          <h2 className="fh">AMINA</h2>
          <p>Производство пластиковой тары для рассады и питомников в Гродно. Горшки, кассеты, грунты, удобрения и агроткань в одном заказе</p>
          <Socials />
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
          <h2 className="fh">Покупателям</h2>
          <Link href="/info/how-to-order" prefetch={false}>Как сделать заказ</Link>
          <Link href="/info/delivery" prefetch={false}>Доставка</Link>
          <Link href="/info/payment" prefetch={false}>Оплата</Link>
          <Link href="/news" prefetch={false}>Акции и новости</Link>
          <Link href="/account" prefetch={false}>Личный кабинет</Link>
          <Link href="/register" prefetch={false}>Регистрация</Link>
          <Link href="/info/custom" prefetch={false}>Изготовление на заказ</Link>
          <Link href="/info/about" prefetch={false}>О производстве</Link>
          <Link href="/contacts" prefetch={false}>Контакты</Link>
        </div>
        <div>
          <FooterContacts />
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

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
        </div>
        <div>
          <h2 className="fh">Покупателям</h2>
          <Link href="/catalog" prefetch={false}>Каталог товаров</Link>
          <Link href="/news" prefetch={false}>Акции и новости</Link>
          <Link href="/calculator" prefetch={false}>Калькулятор</Link>
          <Link href="/info/delivery" prefetch={false}>Доставка</Link>
          <Link href="/contacts" prefetch={false}>Контакты</Link>
          <Link href="/socials" prefetch={false}>Социальные сети</Link>
          <Link href="/account/orders" prefetch={false}>Мои заказы</Link>
          <Link href="/account/profile" prefetch={false}>Профиль</Link>
        </div>
        <div>
          <FooterContacts />
        </div>
      </div>
      <div className="copy">
        <div className="wrap">
          <span>© 2026 Amina</span>
          <span>{SITE.domain}</span>
        </div>
      </div>
    </footer>
  )
}

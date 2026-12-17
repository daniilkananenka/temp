'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Icon } from '@/components/Icon'
import { toast } from '@/components/Toaster'
import { setActiveBuyer, useActiveBuyer, useAuth } from '@/lib/client/auth'
import { logout } from '@/lib/client/db'
import { companyTitle } from '@/lib/model'

/**
 * Страница меню аккаунта (Figma 43:565, комм. 2050324320):
 * плоский чистый экран без нагромождения блоков и без лишних подписей справа.
 * Имя + телефон → Покупаю для → Заказы, Чат, Профиль → Выйти.
 */
export default function AccountMenuPage() {
  const router = useRouter()
  const { user } = useAuth()
  const buyer = useActiveBuyer()

  if (!user) return null

  const chooseBuyer = (value: 'person' | string, label: string) => {
    setActiveBuyer(value)
    toast(`Покупаю для: ${label}`)
  }

  return (
    <div className="wrap ux-acc-wrap ux-sheet-stack">
      {/* Шапка: имя и телефон */}
      <header className="ux-sheet-card top ux-acc-head">
        <h1 className="ux-acc-name">{user.name || 'Профиль'}</h1>
        <span className="ux-acc-phone">{user.phone}</span>
      </header>

      {/* Покупаю для */}
      <section className="ux-sheet-card ux-acc-group">
        <div className="ux-acc-label">Покупаю для</div>
        <div className="ux-buyer-switch">
          <button
            type="button"
            className={`ux-buyer-row${buyer.kind === 'person' ? ' on' : ''}`}
            aria-pressed={buyer.kind === 'person'}
            onClick={() => chooseBuyer('person', 'Физическое лицо')}
          >
            <Icon name="user" size={19} className="ux-buyer-ic-flat" />
            <span className="ux-buyer-label">Физическое лицо</span>
            {buyer.kind === 'person' && <Icon name="check" size={17} className="ux-buyer-tick" />}
          </button>

          {buyer.companies.map((c) => {
            const on = buyer.company?.id === c.id
            const title = companyTitle(c)
            return (
              <button
                key={c.id}
                type="button"
                className={`ux-buyer-row${on ? ' on' : ''}`}
                aria-pressed={on}
                onClick={() => chooseBuyer(c.id, title)}
              >
                <Icon name="building" size={19} className="ux-buyer-ic-flat" />
                <span className="ux-buyer-label">{title}</span>
                {on && <Icon name="check" size={17} className="ux-buyer-tick" />}
              </button>
            )
          })}
        </div>
      </section>

      {/* Пункты меню без лишних подписей справа */}
      <nav className="ux-sheet-card ux-flat-menu" aria-label="Меню аккаунта">
        <Link className="ux-flat-menu-row" href="/account/orders" prefetch={false}>
          <Icon name="box" size={20} className="ux-flat-menu-ic" />
          <span className="ux-flat-menu-title">Заказы</span>
          <Icon name="chev" size={16} className="ux-cat-row-chev" />
        </Link>

        <Link className="ux-flat-menu-row" href="/account/chat" prefetch={false}>
          <Icon name="chat" size={20} className="ux-flat-menu-ic" />
          <span className="ux-flat-menu-title">Чат</span>
          <Icon name="chev" size={16} className="ux-cat-row-chev" />
        </Link>

        <Link className="ux-flat-menu-row" href="/account/profile" prefetch={false}>
          <Icon name="user" size={20} className="ux-flat-menu-ic" />
          <span className="ux-flat-menu-title">Профиль</span>
          <Icon name="chev" size={16} className="ux-cat-row-chev" />
        </Link>
      </nav>

      <div className="ux-sheet-card ux-flat-menu">
        <button
          type="button"
          className="ux-flat-menu-row danger"
          onClick={() => logout(() => router.push('/'))}
        >
          <Icon name="logout" size={20} className="ux-flat-menu-ic danger" />
          <span className="ux-flat-menu-title">Выйти</span>
        </button>
      </div>
    </div>
  )
}

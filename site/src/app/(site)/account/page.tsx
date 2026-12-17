'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { Icon } from '@/components/Icon'
import { useAuth } from '@/lib/client/auth'
import { logout } from '@/lib/client/db'

/**
 * Страница меню аккаунта на телефоне (Figma 43:565):
 * Имя + телефон → Заказы, Чат, Настройки → Выйти.
 * На компьютере (>= 761px) меню постоянно в левой панели, поэтому сразу открываем Заказы.
 */
export default function AccountMenuPage() {
  const router = useRouter()
  const { user } = useAuth()

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(min-width: 761px)').matches) {
      router.replace('/account/orders')
    }
  }, [router])

  if (!user) return null

  return (
    <div className="wrap ux-acc-wrap ux-sheet-stack ux-acc-mobile-menu">
      {/* Шапка: имя и телефон */}
      <header className="ux-sheet-card top ux-acc-head">
        <h1 className="ux-acc-name">{user.name || 'Профиль'}</h1>
        <span className="ux-acc-phone">{user.phone}</span>
      </header>

      {/* Пункты меню */}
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
          <span className="ux-flat-menu-title">Настройки</span>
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

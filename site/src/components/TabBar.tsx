'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useCartCount } from '@/lib/client/cart'
import { useSession } from '@/lib/client/db'
import { AccountMenuItems } from './header-client'
import { Icon } from './Icon'

/**
 * Нижняя панель на телефоне: каталог, корзина и кабинет всегда под пальцем. После входа «Кабинет» открывает
 * то же меню, что в шапке на компьютере, шторкой снизу: «Покупаю для», кабинет, заказы, выход.
 */
export function TabBar() {
  const path = usePathname()
  const count = useCartCount()
  const user = useSession()
  // Шторка: открыта, закрывается (доигрывает анимацию ухода вниз) или нет её
  const [menu, setMenu] = useState<'open' | 'closing' | null>(null)
  const close = () => {
    setMenu((m) => (m === 'open' ? 'closing' : m))
    setTimeout(() => setMenu((m) => (m === 'closing' ? null : m)), 200)
  }
  // Перешли на другую страницу (в том числе из меню) — шторку закрываем
  useEffect(() => setMenu(null), [path])
  useEffect(() => {
    if (menu !== 'open') return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [menu])
  const items = [
    { href: '/', label: 'Главная', icon: 'home', on: path === '/' },
    { href: '/catalog', label: 'Каталог', icon: 'grid', on: path.startsWith('/catalog') || path.startsWith('/product') },
    { href: '/cart', label: 'Корзина', icon: 'cart', on: path === '/cart' || path === '/checkout', badge: count },
  ]
  return (
    <>
      {menu && user && (
        <>
          <div className={`acc-sheet-bg${menu === 'closing' ? ' closing' : ''}`} onClick={close} aria-hidden="true" />
          <div className={`acc-pop acc-sheet${menu === 'closing' ? ' closing' : ''}`} role="menu" aria-label="Меню кабинета">
            <AccountMenuItems onClose={close} />
          </div>
        </>
      )}
      <nav className="tabbar" aria-label="Быстрая навигация">
        {items.map((i) => (
          <Link key={i.label} href={i.href} aria-current={i.on ? 'page' : undefined} prefetch={false}>
            <Icon name={i.icon} size={21} />
            {i.label}
            {i.badge ? <span className="badge">{i.badge}</span> : null}
          </Link>
        ))}
        {user ? (
          <button type="button" aria-haspopup="menu" aria-expanded={menu === 'open'} aria-current={path.startsWith('/account') ? 'page' : undefined} onClick={() => (menu === 'open' ? close() : setMenu('open'))}>
            <Icon name="user" size={21} />
            Кабинет
          </button>
        ) : (
          <Link href="/login" aria-current={path === '/login' ? 'page' : undefined} prefetch={false}>
            <Icon name="user" size={21} />
            Войти
          </Link>
        )}
      </nav>
    </>
  )
}

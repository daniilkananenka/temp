'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React from 'react'
import { useCartCount } from '@/lib/client/cart'
import { useSession } from '@/lib/client/db'
import { Icon } from './Icon'

/** Нижняя панель на телефоне: каталог, корзина и кабинет всегда под пальцем. */
export function TabBar() {
  const path = usePathname()
  const count = useCartCount()
  const user = useSession()
  const items = [
    { href: '/', label: 'Главная', icon: 'home', on: path === '/' },
    { href: '/catalog', label: 'Каталог', icon: 'grid', on: path.startsWith('/catalog') || path.startsWith('/product') },
    { href: '/cart', label: 'Корзина', icon: 'cart', on: path === '/cart' || path === '/checkout', badge: count },
    { href: user ? '/account' : '/login', label: user ? 'Кабинет' : 'Войти', icon: 'user', on: path.startsWith('/account') || path === '/login' },
  ]
  return (
    <nav className="tabbar" aria-label="Быстрая навигация">
      {items.map((i) => (
        <Link key={i.label} href={i.href} aria-current={i.on ? 'page' : undefined} prefetch={false}>
          <Icon name={i.icon} size={21} />
          {i.label}
          {i.badge ? <span className="badge">{i.badge}</span> : null}
        </Link>
      ))}
    </nav>
  )
}

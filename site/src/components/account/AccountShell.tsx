'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import React, { useEffect } from 'react'
import { useAuth, useManagerSim } from '@/lib/client/auth'
import { loggingOut } from '@/lib/client/db'
import { Icon } from '../Icon'

const DESKTOP_NAV = [
  { href: '/account/orders', label: 'Заказы', icon: 'box' },
  { href: '/account/chat', label: 'Чат', icon: 'chat' },
  { href: '/account/profile', label: 'Профиль', icon: 'user' },
]

/**
 * Единая чистая оболочка кабинета (без старого сайдбара «Обзор / Взаиморасчёты / Заявки»):
 * - на телефоне: нативный экран с постоянной нижней панелью (TabBar);
 * - на компьютере: компактная верхняя полоса разделов (Заказы · Чат · Профиль).
 */
export function AccountShell({ children }: { children: React.ReactNode }) {
  const { ready, user } = useAuth()
  const router = useRouter()
  const path = usePathname()
  useManagerSim()

  useEffect(() => {
    if (ready && !user && !loggingOut) router.replace(`/login?next=${encodeURIComponent(path)}`)
  }, [ready, user, path, router])

  // Печатный документ (счёт на оплату) рендерится без лишней обвязки
  if (path === '/account/doc') return <>{children}</>

  if (!ready || !user) {
    return (
      <div className="ux-app-page">
        <div className="wrap ux-acc-wrap">
          <div className="skeleton" style={{ height: 110, borderRadius: 20, marginBottom: 12 }} />
          <div className="skeleton" style={{ height: 220, borderRadius: 20 }} />
        </div>
      </div>
    )
  }

  const isActive = (href: string) =>
    href === '/account/profile'
      ? path.startsWith('/account/profile') || path.startsWith('/account/compan')
      : href === '/account/orders'
        ? path.startsWith('/account/order')
        : path.startsWith(href)

  return (
    <div className="ux-app-page ux-acc-page">
      <div className="ux-acc-desktop-bar">
        <div className="wrap ux-acc-desktop-bar-in">
          {DESKTOP_NAV.map((item) => (
            <Link key={item.href} href={item.href} className={`ux-acc-dtab${isActive(item.href) ? ' on' : ''}`} prefetch={false}>
              <Icon name={item.icon} size={16} />
              <span>{item.label}</span>
            </Link>
          ))}
        </div>
      </div>
      {children}
    </div>
  )
}

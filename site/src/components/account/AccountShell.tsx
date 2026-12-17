'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import React, { useEffect } from 'react'
import { useAuth, useManagerSim } from '@/lib/client/auth'
import { loggingOut, logout } from '@/lib/client/db'
import { Icon } from '../Icon'

const DESKTOP_NAV = [
  { href: '/account/orders', label: 'Заказы', icon: 'box' },
  { href: '/account/chat', label: 'Чат', icon: 'chat' },
  { href: '/account/profile', label: 'Настройки', icon: 'user' },
]

/**
 * Единая оболочка кабинета:
 * - на телефоне: нативные экраны с постоянной нижней панелью (TabBar);
 * - на компьютере: 2-колоночный кабинет с левой панелью (Профиль + телефон + Заказы · Чат · Настройки · Выйти).
 */
export function AccountShell({ children }: { children: React.ReactNode }) {
  const { ready, user } = useAuth()
  const router = useRouter()
  const path = usePathname()
  useManagerSim()

  useEffect(() => {
    if (ready && !user && !loggingOut) router.replace(`/login?next=${encodeURIComponent(path)}`)
  }, [ready, user, path, router])

  if (path === '/account/doc') return <>{children}</>

  if (!ready || !user) {
    return (
      <div className="ux-app-page ux-acc-page">
        <div className="ux-acc-layout">
          <div className="ux-acc-sidebar ux-sk" style={{ height: 290, borderRadius: 20 }} />
          <div className="ux-acc-main">
            <div className="ux-sk" style={{ height: 110, borderRadius: 20, marginBottom: 12 }} />
            <div className="ux-sk" style={{ height: 220, borderRadius: 20 }} />
          </div>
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
      <div className="ux-acc-layout">
        <aside className="ux-acc-sidebar" aria-label="Разделы профиля">
          <div className="ux-acc-sb-head">
            <div className="ux-acc-sb-avatar" aria-hidden="true">
              <Icon name="user" size={20} />
            </div>
            <div className="ux-acc-sb-who">
              <span className="ux-acc-sb-title">Профиль</span>
              <span className="ux-acc-sb-phone">{user.phone}</span>
              {user.name && <span className="ux-acc-sb-name">{user.name}</span>}
            </div>
          </div>

          <div className="ux-acc-sb-sep" />

          <nav className="ux-acc-sb-nav">
            {DESKTOP_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`ux-acc-sb-item${isActive(item.href) ? ' on' : ''}`}
                aria-current={isActive(item.href) ? 'page' : undefined}
                prefetch={false}
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          <div className="ux-acc-sb-sep" />

          <button
            type="button"
            className="ux-acc-sb-item danger"
            onClick={() => logout(() => router.push('/'))}
          >
            <Icon name="logout" size={18} />
            <span>Выйти</span>
          </button>
        </aside>

        <div className="ux-acc-main">{children}</div>
      </div>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import React, { useEffect } from 'react'
import { useAccount, useAuth, useManagerSim } from '@/lib/client/auth'
import { loggingOut } from '@/lib/client/db'
import { Icon } from '../Icon'

const NAV = [
  { href: '/account', label: 'Обзор', icon: 'home' },
  { href: '/account/orders', label: 'Заказы', icon: 'box' },
  { href: '/account/finance', label: 'Взаиморасчёты', icon: 'wallet' },
  { href: '/account/companies', label: 'Организации и ИП', icon: 'building' },
  { href: '/account/requests', label: 'Заявки', icon: 'chat' },
  { href: '/account/profile', label: 'Профиль', icon: 'user' },
]

const orgCount = (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'организация' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'организации' : 'организаций'}`

/** Оболочка кабинета: проверка входа, меню, имитация действий менеджера. */
export function AccountShell({ children }: { children: React.ReactNode }) {
  const { ready, user } = useAuth()
  const router = useRouter()
  const path = usePathname()
  useManagerSim()
  const { finance, companies } = useAccount()
  const overdue = [...finance.values()].some((f) => f.overdue > 0)

  useEffect(() => {
    if (ready && !user && !loggingOut) router.replace(`/login?next=${encodeURIComponent(path)}`)
  }, [ready, user, path, router])

  if (!ready || !user) {
    return (
      <div className="wrap dash">
        <div className="dash-nav skeleton" />
        <div className="stack">
          <div className="skeleton" style={{ height: 120 }} />
          <div className="skeleton" style={{ height: 320 }} />
        </div>
      </div>
    )
  }

  const isActive = (href: string) => (href === '/account' ? path === href : path.startsWith(href))
  return (
    <div className="wrap dash">
      <nav className="dash-nav" aria-label="Разделы кабинета">
        <div className="dash-user">
          <span className="avatar">{user.name.slice(0, 1)}</span>
          <span>
            <b>{user.name}</b>
            <span className="tiny dim">{user.email || user.phone}</span>
            <span className="tiny who-chip">
              <Icon name={companies.length ? 'building' : 'user'} size={13} />
              {companies.length ? orgCount(companies.length) : 'Частное лицо'}
            </span>
          </span>
        </div>
        {/* Взаиморасчёты — только у организаций: частное лицо платит каждый заказ сразу */}
        {NAV.filter((n) => n.href !== '/account/finance' || companies.length > 0).map((n) => (
          <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? 'page' : undefined}>
            <Icon name={n.icon} size={16} /> {n.label}
            {n.href === '/account/finance' && overdue && <span className="dot-bad" aria-label="есть просрочка" />}
          </Link>
        ))}
      </nav>
      <div className="dash-main">{children}</div>
    </div>
  )
}

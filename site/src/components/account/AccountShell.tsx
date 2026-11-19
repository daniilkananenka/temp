'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'
import { useAccount, useAuth, useManagerSim } from '@/lib/client/auth'
import { loggingOut } from '@/lib/client/db'
import { Icon } from '../Icon'

const NAV = [
  { href: '/account', label: 'Обзор', icon: 'home' },
  { href: '/account/orders', label: 'Заказы', icon: 'box' },
  { href: '/account/finance', label: 'Взаиморасчёты', icon: 'wallet' },
  { href: '/account/requests', label: 'Заявки', icon: 'chat' },
  { href: '/account/profile', label: 'Профиль', icon: 'user' },
]

const orgCount = (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'организация' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'организации' : 'организаций'}`

/**
 * Лента вкладок на телефоне: с какой стороны есть ещё вкладки (more-l / more-r). Затухание края — только там,
 * иначе кажется, что лента листается, когда всё уже видно.
 */
function useScrollEdges() {
  const [el, setEl] = useState<HTMLElement | null>(null)
  const [edges, setEdges] = useState('')
  useEffect(() => {
    if (!el) return
    const update = () => setEdges(`${el.scrollLeft > 4 ? ' more-l' : ''}${el.scrollLeft + el.clientWidth < el.scrollWidth - 4 ? ' more-r' : ''}`)
    update()
    el.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => (el.removeEventListener('scroll', update), ro.disconnect())
  }, [el])
  return [setEl, edges] as const
}

/** Оболочка кабинета: проверка входа, меню, имитация действий менеджера. */
export function AccountShell({ children }: { children: React.ReactNode }) {
  const { ready, user } = useAuth()
  const router = useRouter()
  const path = usePathname()
  useManagerSim()
  const { finance, companies, requests } = useAccount()
  const overdue = [...finance.values()].some((f) => f.overdue > 0)
  const [navRef, navEdges] = useScrollEdges()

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

  // Организации живут в «Профиле» — их страницы подсвечивают его
  const isActive = (href: string) => (href === '/account' ? path === href : href === '/account/profile' ? path.startsWith(href) || path.startsWith('/account/compan') : path.startsWith(href))
  return (
    <div className="wrap dash">
      <nav ref={navRef} className={`dash-nav${navEdges}`} aria-label="Разделы кабинета">
        <div className="dash-user">
          <span className="avatar">{user.name ? user.name.slice(0, 1) : <Icon name="user" size={16} />}</span>
          <span>
            <b>{user.name || user.phone}</b>
            {user.name && <span className="tiny dim">{user.email || user.phone}</span>}
            <span className="tiny who-chip">
              <Icon name={companies.length ? 'building' : 'user'} size={13} />
              {companies.length ? orgCount(companies.length) : 'Частное лицо'}
            </span>
          </span>
        </div>
        {/* Взаиморасчёты — только у организаций: частное лицо платит каждый заказ сразу */}
        {/* Заявки — только когда они есть: у большинства их нет, вкладка была бы пустой */}
        {NAV.filter((n) => (n.href !== '/account/finance' || companies.length > 0) && (n.href !== '/account/requests' || requests.length > 0 || path.startsWith('/account/request'))).map((n) => (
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

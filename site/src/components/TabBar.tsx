'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useCartCount } from '@/lib/client/cart'
import { useSession } from '@/lib/client/db'
import { CATALOG_STATE_EVENT, openCatalogOverlay } from './CatalogOverlay'

/**
 * Нижняя панель навигации в стиле WB — только чистые иконки (без подписей):
 * Домик (Главная) → Список с поиском (Каталог) → Корзина → Калькулятор → Профиль.
 */
function TabIcon({ kind }: { kind: 'home' | 'catalog' | 'cart' | 'calc' | 'profile' }) {
  switch (kind) {
    case 'home':
      return (
        <svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true">
          <path
            fill="currentColor"
            d="M11.17 2.58a1.35 1.35 0 0 1 1.66 0l8.2 6.45c.46.36.72.91.72 1.49v8.73A2.25 2.25 0 0 1 19.5 21.5h-4.25a1 1 0 0 1-1-1v-5.25a1.25 1.25 0 0 0-1.25-1.25h-2a1.25 1.25 0 0 0-1.25 1.25v5.25a1 1 0 0 1-1 1H4.5a2.25 2.25 0 0 1-2.25-2.25v-8.73c0-.58.26-1.13.72-1.49l8.2-6.45Z"
          />
        </svg>
      )
    case 'catalog':
      return (
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" aria-hidden="true">
          <path
            d="M3.5 6.5h6.5M3.5 12h6.5M3.5 17.5h12"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="15.8" cy="10.2" r="4.3" stroke="currentColor" strokeWidth="2.3" />
          <path d="M19.1 13.5 21.5 16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )
    case 'cart':
      return (
        <svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true">
          <path
            fill="currentColor"
            d="M2.5 4.25a1.1 1.1 0 0 1 1.1-1.1h2.15a1.4 1.4 0 0 1 1.36 1.07l.48 1.98h12.66a1.25 1.25 0 0 1 1.22 1.54l-1.48 6.45a2.3 2.3 0 0 1-2.24 1.78H9.22a2.3 2.3 0 0 1-2.24-1.76L5.12 5.35H3.6a1.1 1.1 0 0 1-1.1-1.1Z"
          />
          <circle cx="9.6" cy="19.6" r="1.85" fill="currentColor" />
          <circle cx="17.2" cy="19.6" r="1.85" fill="currentColor" />
        </svg>
      )
    case 'calc':
      return (
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path
            fill="currentColor"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M6.5 2.5A2.75 2.75 0 0 0 3.75 5.25v13.5a2.75 2.75 0 0 0 2.75 2.75h11a2.75 2.75 0 0 0 2.75-2.75V5.25a2.75 2.75 0 0 0-2.75-2.75h-11ZM7.25 5.75a.75.75 0 0 0-.75.75v2.25c0 .41.34.75.75.75h9.5a.75.75 0 0 0 .75-.75V6.5a.75.75 0 0 0-.75-.75h-9.5ZM8 12.25a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm4 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm4 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm-8 4a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm4 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm4 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Z"
          />
        </svg>
      )
    case 'profile':
      return (
        <svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true">
          <circle cx="12" cy="7.75" r="4.25" fill="currentColor" />
          <path
            fill="currentColor"
            d="M4.2 19.65c0-3.45 3.35-5.9 7.8-5.9s7.8 2.45 7.8 5.9c0 .75-.6 1.35-1.35 1.35H5.55a1.35 1.35 0 0 1-1.35-1.35Z"
          />
        </svg>
      )
  }
}

export function TabBar() {
  const path = usePathname()
  const count = useCartCount()
  const user = useSession()
  const [catOpen, setCatOpen] = useState(false)

  useEffect(() => {
    const h = (e: Event) => setCatOpen(Boolean((e as CustomEvent<boolean>).detail))
    window.addEventListener(CATALOG_STATE_EVENT, h)
    return () => window.removeEventListener(CATALOG_STATE_EVENT, h)
  }, [])

  const onCatalog =
    catOpen ||
    path.startsWith('/catalog') ||
    path.startsWith('/product') ||
    path.startsWith('/collection') ||
    path.startsWith('/search')

  const onHome = !catOpen && path === '/'
  const onCart = !catOpen && (path === '/cart' || path === '/checkout')
  const onCalc = !catOpen && path.startsWith('/calculator')
  const onProfile = !catOpen && (user ? path.startsWith('/account') : path === '/login' || path === '/register')

  return (
    <nav className="tabbar ux-wb-tabbar" aria-label="Быстрая навигация">
      <Link href="/" aria-label="Главная" aria-current={onHome ? 'page' : undefined} prefetch={false}>
        <span className="ux-tab-ic-wrap">
          <TabIcon kind="home" />
        </span>
      </Link>
      <button
        type="button"
        className="ux-tabbar-btn"
        aria-label="Каталог"
        aria-expanded={catOpen}
        aria-current={onCatalog ? 'page' : undefined}
        onClick={openCatalogOverlay}
      >
        <span className="ux-tab-ic-wrap">
          <TabIcon kind="catalog" />
        </span>
      </button>
      <Link href="/cart" aria-label="Корзина" aria-current={onCart ? 'page' : undefined} prefetch={false}>
        <span className="ux-tab-ic-wrap">
          <TabIcon kind="cart" />
          {count > 0 && <span className="badge">{count > 99 ? '99+' : count}</span>}
        </span>
      </Link>
      <Link href="/calculator" aria-label="Калькулятор" aria-current={onCalc ? 'page' : undefined} prefetch={false}>
        <span className="ux-tab-ic-wrap">
          <TabIcon kind="calc" />
        </span>
      </Link>
      <Link
        href={user ? '/account' : '/login'}
        aria-label={user ? 'Профиль' : 'Войти'}
        aria-current={onProfile ? 'page' : undefined}
        prefetch={false}
      >
        <span className="ux-tab-ic-wrap">
          <TabIcon kind="profile" />
        </span>
      </Link>
    </nav>
  )
}

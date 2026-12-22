'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCartCount } from '@/lib/client/cart'
import { useSession } from '@/lib/client/db'
import { closeMobileMenu } from './nav-data'

/**
 * Нижняя панель навигации на телефоне — только иконки, без подписей:
 * Калькулятор → Каталог → Корзина → Кабинет.
 */
function TabIcon({ kind }: { kind: 'calc' | 'catalog' | 'cart' | 'profile' }) {
  switch (kind) {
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
    case 'catalog':
      return (
        <svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true">
          <rect x="2.5" y="4.6" width="6.8" height="2.4" rx="1.2" fill="currentColor" />
          <rect x="2.5" y="10.8" width="6.8" height="2.4" rx="1.2" fill="currentColor" />
          <rect x="2.5" y="17" width="16.5" height="2.4" rx="1.2" fill="currentColor" />
          <circle cx="15.8" cy="8.8" r="3.7" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <path d="M18.6 11.6 21.3 14.3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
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

  const onCalc = path.startsWith('/calculator')
  const onCatalog = path.startsWith('/catalog') || path.startsWith('/search')
  const onCart = path === '/cart' || path === '/checkout'
  const onProfile = user ? path.startsWith('/account') : path === '/login' || path === '/register'

  return (
    <nav className="tabbar ux-wb-tabbar" aria-label="Быстрая навигация">
      <Link
        href="/calculator"
        className="ux-tab-item"
        aria-label="Калькулятор"
        aria-current={onCalc ? 'page' : undefined}
        prefetch={false}
        onClick={closeMobileMenu}
      >
        <span className="ux-tab-ic-wrap">
          <TabIcon kind="calc" />
        </span>
      </Link>
      <Link
        href="/catalog"
        className="ux-tab-item"
        aria-label="Каталог"
        aria-current={onCatalog ? 'page' : undefined}
        prefetch={false}
        onClick={closeMobileMenu}
      >
        <span className="ux-tab-ic-wrap">
          <TabIcon kind="catalog" />
        </span>
      </Link>
      <Link
        href="/cart"
        className="ux-tab-item"
        aria-label="Корзина"
        aria-current={onCart ? 'page' : undefined}
        prefetch={false}
        onClick={closeMobileMenu}
      >
        <span className="ux-tab-ic-wrap">
          <TabIcon kind="cart" />
          {count > 0 && <span className="badge">{count > 99 ? '99+' : count}</span>}
        </span>
      </Link>
      <Link
        href={user ? '/account' : '/login'}
        className="ux-tab-item"
        aria-label="Кабинет"
        aria-current={onProfile ? 'page' : undefined}
        prefetch={false}
        onClick={closeMobileMenu}
      >
        <span className="ux-tab-ic-wrap">
          <TabIcon kind="profile" />
        </span>
      </Link>
    </nav>
  )
}

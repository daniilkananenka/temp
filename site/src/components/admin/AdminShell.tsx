'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { useCollections, resetCMS, useEdited } from '@/lib/client/cms'
import { useHydrated } from '@/lib/client/store'
import { confirmDialog } from '../ConfirmDialog'
import { Icon, LogoMark } from '../Icon'
import { toast } from '../Toaster'

/**
 * CMS для маркетинга: подборки товаров и баннеры на главной. Пользователей и прав в демо нет —
 * только то, что маркетолог делает каждый день. Правки хранятся в этом браузере.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname()
  const hydrated = useHydrated()
  const collections = useCollections()
  const edited = useEdited()
  const nav = [
    { href: '/admin', label: 'Подборки', icon: 'layers', on: path === '/admin' || path.startsWith('/admin/collection'), count: collections.length },
    { href: '/admin/banners', label: 'Баннеры на главной', icon: 'image', on: path.startsWith('/admin/banners') },
  ]
  return (
    <div className="adm">
      <header className="adm-top">
        <Link href="/admin" className="adm-brand">
          <LogoMark size={30} />
          <span>
            <b>AMINA</b>
            <span>Управление сайтом</span>
          </span>
        </Link>
        <span className="adm-note">
          <Icon name="info" size={14} /> Правки видны только в этом браузере, у остальных сайт прежний
        </span>
        <a className="btn btn-ghost btn-sm" href="/" target="_blank" rel="noopener">
          Открыть сайт <Icon name="external" size={13} />
        </a>
      </header>
      <div className="adm-body">
        <nav className="adm-side" aria-label="Разделы CMS">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={n.on ? 'page' : undefined}>
              <Icon name={n.icon} size={16} />
              <span>{n.label}</span>
              {hydrated && n.count != null && <span className="n">{n.count}</span>}
            </Link>
          ))}
          {hydrated && edited && (
            <button
              type="button"
              className="adm-reset"
              onClick={async () => {
                const ok = await confirmDialog({
                  title: 'Вернуть сайт к исходному виду?',
                  text: 'Подборки и баннеры станут такими, как были до ваших правок.',
                  ok: 'Вернуть',
                  danger: true,
                })
                if (!ok) return
                resetCMS()
                toast({ text: 'Сайт вернулся к исходному виду', key: 'cms' })
              }}
            >
              <Icon name="repeat" size={14} /> Сбросить все правки
            </button>
          )}
        </nav>
        <main className="adm-main" id="main">
          {hydrated ? children : null}
        </main>
      </div>
    </div>
  )
}

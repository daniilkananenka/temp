'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Fragment, type ReactNode } from 'react'
import { useCollections, resetCMS, useEdited, usePosts } from '@/lib/client/cms'
import { useHydrated } from '@/lib/client/store'
import { confirmDialog } from '../ConfirmDialog'
import { Icon, LogoMark } from '../Icon'
import { toast } from '../Toaster'

/**
 * CMS для маркетинга: главная, подборки, баннеры, акции и новости, контакты, тексты страниц, доставка, цвета, наличие. Пользователей и прав в демо нет —
 * только то, что маркетолог делает каждый день. Правки хранятся в этом браузере.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname()
  const hydrated = useHydrated()
  const collections = useCollections()
  const edited = useEdited()
  const posts = usePosts()
  const at = (p: string) => path === p || path.startsWith(`${p}/`)
  const nav: { href: string; label: string; icon: string; on: boolean; count?: number; group?: string }[] = [
    { href: '/admin/home', label: 'Главная страница', icon: 'home', on: at('/admin/home'), group: 'Витрина' },
    { href: '/admin', label: 'Подборки', icon: 'layers', on: path === '/admin' || path.startsWith('/admin/collection'), count: collections.length },
    { href: '/admin/banners', label: 'Баннеры', icon: 'image', on: at('/admin/banners') },
    { href: '/admin/posts', label: 'Акции и новости', icon: 'spark', on: at('/admin/posts') || at('/admin/post'), count: posts.length },
    { href: '/admin/contacts', label: 'Контакты', icon: 'phone', on: at('/admin/contacts'), group: 'Страницы' },
    { href: '/admin/pages', label: 'Тексты страниц', icon: 'doc', on: at('/admin/pages') },
    { href: '/admin/delivery', label: 'Доставка', icon: 'truck', on: at('/admin/delivery'), group: 'Товары и заказ' },
    { href: '/admin/colors', label: 'Цвета горшков', icon: 'eye', on: at('/admin/colors') },
    { href: '/admin/stock', label: 'Наличие', icon: 'box', on: at('/admin/stock') },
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
            <Fragment key={n.href}>
              {n.group && <span className="adm-side-group">{n.group}</span>}
              <Link href={n.href} aria-current={n.on ? 'page' : undefined}>
                <Icon name={n.icon} size={16} />
                <span>{n.label}</span>
                {hydrated && n.count != null && <span className="n">{n.count}</span>}
              </Link>
            </Fragment>
          ))}
          {hydrated && edited && (
            <button
              type="button"
              className="adm-reset"
              onClick={async () => {
                const ok = await confirmDialog({
                  title: 'Вернуть сайт к исходному виду?',
                  text: 'Все разделы — главная, подборки, баннеры, новости, контакты, доставка, цвета — станут такими, как были до ваших правок.',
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

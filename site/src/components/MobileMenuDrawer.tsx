'use client'

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useContacts } from '@/lib/client/cms'
import { useSession } from '@/lib/client/db'
import { SOCIAL_LABEL, telHref, type Social } from '@/lib/cms-content'
import { CATALOG_OVERLAY_EVENT } from './CatalogOverlay'
import { Icon, LogoMark } from './Icon'
import {
  MOBILE_MENU_CLOSE_EVENT,
  MOBILE_MENU_OPEN_EVENT,
  MOBILE_MENU_STATE_EVENT,
  NAV_INFO_LINKS,
} from './nav-data'
import { BRAND_PATH } from './site/brand-icons'

const DRAWER_LINKS = [{ href: '/catalog', label: 'Каталог' }, ...NAV_INFO_LINKS]

function DrawerRouteWatcher({ onRoute }: { onRoute: () => void }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const routeKey = `${pathname}?${searchParams.toString()}`
  const prevRef = useRef(routeKey)

  useEffect(() => {
    if (prevRef.current !== routeKey) {
      prevRef.current = routeKey
      onRoute()
    }
  }, [routeKey, onRoute])

  return null
}

/**
 * Правый оверлей-меню для мобильной версии:
 * - равноправные пункты: Каталог, Доставка, Оплата, Контакты, Блог
 * - спокойная кнопка «Чат с менеджером»
 * - незаметный способ позвонить
 * - аккуратные кнопки соцсетей с подписью «Наши соцсети»
 */
export function MobileMenuDrawerHost() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const c = useContacts()
  const user = useSession()
  const chatHref = user ? '/account/chat' : '/chat'
  const socials = c.socials.filter((s) => Boolean(BRAND_PATH[s.kind as keyof typeof BRAND_PATH]))

  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(MOBILE_MENU_STATE_EVENT, { detail: open }))
  }, [open])

  useEffect(() => {
    const onToggle = () => {
      if (typeof window !== 'undefined' && window.matchMedia('(min-width: 761px)').matches) return
      setOpen((prev) => !prev)
    }
    const onClose = () => setOpen(false)
    const onCatalogEvent = () => {
      if (typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches) {
        setOpen(false)
        router.push('/catalog')
      }
    }

    window.addEventListener(MOBILE_MENU_OPEN_EVENT, onToggle)
    window.addEventListener(MOBILE_MENU_CLOSE_EVENT, onClose)
    window.addEventListener(CATALOG_OVERLAY_EVENT, onCatalogEvent)
    return () => {
      window.removeEventListener(MOBILE_MENU_OPEN_EVENT, onToggle)
      window.removeEventListener(MOBILE_MENU_CLOSE_EVENT, onClose)
      window.removeEventListener(CATALOG_OVERLAY_EVENT, onCatalogEvent)
    }
  }, [router])

  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const onLinkClick = (href: string) => {
    if (typeof window === 'undefined') return
    if (window.location.pathname === href) close()
  }

  return (
    <>
      <Suspense fallback={null}>
        <DrawerRouteWatcher onRoute={close} />
      </Suspense>

      <div
        className="ux-menu-drawer"
        data-open={open}
        inert={!open}
        aria-hidden={!open}
        role="dialog"
        aria-modal="true"
        aria-label="Меню"
      >
        <div className="ux-menu-drawer-backdrop" aria-hidden="true" onClick={close} />
        <div className="ux-menu-drawer-sheet">
          <div className="ux-menu-drawer-head">
            <Link href="/" className="ux-menu-drawer-brand" aria-label="На главную Amina" onClick={() => onLinkClick('/')}>
              <LogoMark size={28} />
              <span>AMINA</span>
            </Link>
            <button type="button" className="ux-circle-btn" aria-label="Закрыть меню" onClick={close}>
              <Icon name="close" size={18} />
            </button>
          </div>

          <div className="ux-menu-drawer-body">
            <nav className="ux-menu-drawer-nav" aria-label="Разделы сайта">
              {DRAWER_LINKS.map((item) => {
                const active =
                  item.href === '/catalog'
                    ? pathname?.startsWith('/catalog')
                    : pathname?.startsWith(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`ux-menu-drawer-link${active ? ' active' : ''}`}
                    prefetch={false}
                    onClick={() => onLinkClick(item.href)}
                  >
                    <span>{item.label}</span>
                    <Icon name="chev" size={15} className="ux-menu-drawer-chev" />
                  </Link>
                )
              })}
            </nav>

            <div className="ux-menu-drawer-foot">
              <Link
                href={chatHref}
                className="ux-menu-drawer-chat"
                prefetch={false}
                onClick={() => onLinkClick(chatHref)}
              >
                <Icon name="chat" size={16} />
                <span>Чат с менеджером</span>
              </Link>

              {socials.length > 0 && (
                <div className="ux-menu-drawer-socials" aria-label="Социальные сети">
                  {socials.map((s: Social) => {
                    const path = BRAND_PATH[s.kind as keyof typeof BRAND_PATH]
                    return (
                      <a
                        key={s.kind + s.url}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ux-menu-drawer-social-btn"
                        aria-label={SOCIAL_LABEL[s.kind]}
                      >
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
                          <path d={path} />
                        </svg>
                      </a>
                    )
                  })}
                </div>
              )}

              <a href={telHref(c.mainPhone)} className="ux-menu-drawer-phone" aria-label={`Позвонить: ${c.mainPhone}`}>
                <Icon name="phone" size={13} />
                <span>{c.mainPhone}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

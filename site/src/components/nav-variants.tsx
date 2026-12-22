'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useContacts } from '@/lib/client/cms'
import { telHref } from '@/lib/cms-content'
import { closeCatalogOverlay } from './CatalogOverlay'
import { Icon } from './Icon'

export type NavVariant = '1' | '2' | '3'

export const NAV_STORAGE_KEY = 'amina-nav-variant'
export const NAV_CHANGE_EVENT = 'amina:nav-variant-change'

export const INFO_MORE_OPEN_EVENT = 'amina:open-info-more-overlay'
export const INFO_MORE_CLOSE_EVENT = 'amina:close-info-more-overlay'
export const INFO_MORE_STATE_EVENT = 'amina:info-more-overlay-state'

export function toggleInfoMoreOverlay() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(INFO_MORE_OPEN_EVENT))
}

export function closeInfoMoreOverlay() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(INFO_MORE_CLOSE_EVENT))
}

export type NavVariantMeta = {
  id: NavVariant
  shortTitle: string
  title: string
  desktopNote: string
  mobileNote: string
}

export const NAV_VARIANTS: NavVariantMeta[] = [
  {
    id: '1',
    shortTitle: 'Текущая',
    title: 'Текущая модель',
    desktopNote: 'Один хедер: каталог, поиск, корзина, калькулятор, кабинет. Доп. разделы — в каталоге.',
    mobileNote: 'Поиск + «Каталог». Внизу: главная, корзина, калькулятор, профиль.',
  },
  {
    id: '2',
    shortTitle: 'Единая',
    title: 'Второй хедер · единая свёртка',
    desktopNote: 'Тонкая верхняя линия (Доставка, Оплата, Контакты, Ещё ▾ + телефон) и основной навбар.',
    mobileNote: 'Один хедер: поиск слева, гамбургер справа. Единое меню: каталог, подборки, инфо. Низ — как сейчас.',
  },
  {
    id: '3',
    shortTitle: 'Раздельная',
    title: 'Второй хедер · с разделением',
    desktopNote: 'Аналогично модели 2: тонкая линия сверху с разделами и телефоном + основной навбар.',
    mobileNote: '2 хедера: логотип AMINA + телефон + «Ещё» (оверлей инфо), ниже поиск + «Каталог». Внизу: Калькулятор, Корзина, Аккаунт.',
  },
]

export type NavInfoItem = {
  label: string
  href?: string
  disabled?: boolean
}

export const PRIMARY_INFO_LINKS: NavInfoItem[] = [
  { href: '/info/delivery', label: 'Доставка' },
  { href: '/info/payment', label: 'Оплата' },
  { href: '/contacts', label: 'Контакты' },
]

export const EXTRA_INFO_LINKS: NavInfoItem[] = [
  { href: '/news', label: 'Новости и акции' },
  { label: 'Гарантия', disabled: true },
  { label: 'Самовывоз', disabled: true },
  { label: 'Отзывы', disabled: true },
  { label: 'Как заказать?', disabled: true },
]

export const ALL_INFO_LINKS: NavInfoItem[] = [...PRIMARY_INFO_LINKS, ...EXTRA_INFO_LINKS]

function isValidVariant(v: string | null | undefined): v is NavVariant {
  return v === '1' || v === '2' || v === '3'
}

function readInitialVariant(): NavVariant {
  if (typeof window === 'undefined') return '1'
  try {
    const q = new URLSearchParams(window.location.search).get('nav')
    if (isValidVariant(q)) return q
    const saved = window.localStorage.getItem(NAV_STORAGE_KEY)
    if (isValidVariant(saved)) return saved
  } catch {
    // ignore storage errors
  }
  return '1'
}

/** Синхронно проставляет data-nav до первого кадра, чтобы не было мигания при перезагрузке. */
export function NavVariantScript() {
  const code = `(function(){try{var p=new URLSearchParams(location.search).get('nav');var v=(p==='1'||p==='2'||p==='3')?p:localStorage.getItem('${NAV_STORAGE_KEY}');if(v!=='1'&&v!=='2'&&v!=='3')v='1';document.documentElement.dataset.nav=v;if(p==='1'||p==='2'||p==='3')localStorage.setItem('${NAV_STORAGE_KEY}',p);}catch(e){document.documentElement.dataset.nav='1';}})();`
  // eslint-disable-next-line react/no-danger
  return <script dangerouslySetInnerHTML={{ __html: code }} />
}

type NavVariantCtx = {
  variant: NavVariant
  setVariant: (v: NavVariant) => void
}

const NavVariantContext = createContext<NavVariantCtx>({
  variant: '1',
  setVariant: () => {},
})

export function useNavVariant() {
  return useContext(NavVariantContext)
}

export function NavVariantProvider({ children }: { children: ReactNode }) {
  const [variant, setVariantState] = useState<NavVariant>('1')

  const applyVariant = useCallback((next: NavVariant, syncUrl: boolean) => {
    setVariantState(next)
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.nav = next
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(NAV_STORAGE_KEY, next)
      } catch {
        // ignore storage errors
      }
      if (syncUrl) {
        try {
          const url = new URL(window.location.href)
          url.searchParams.set('nav', next)
          window.history.replaceState(window.history.state, '', url.toString())
        } catch {
          // ignore history errors
        }
      }
      closeCatalogOverlay()
      closeInfoMoreOverlay()
      window.dispatchEvent(new CustomEvent(NAV_CHANGE_EVENT, { detail: next }))
    }
  }, [])

  useEffect(() => {
    const initial = readInitialVariant()
    setVariantState(initial)
    document.documentElement.dataset.nav = initial
    try {
      window.localStorage.setItem(NAV_STORAGE_KEY, initial)
    } catch {
      // ignore
    }

    const onPop = () => {
      const q = new URLSearchParams(window.location.search).get('nav')
      if (isValidVariant(q)) {
        setVariantState(q)
        document.documentElement.dataset.nav = q
        try {
          window.localStorage.setItem(NAV_STORAGE_KEY, q)
        } catch {
          // ignore
        }
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const setVariant = useCallback((next: NavVariant) => applyVariant(next, true), [applyVariant])

  return (
    <NavVariantContext.Provider value={{ variant, setVariant }}>
      {children}
    </NavVariantContext.Provider>
  )
}

/** Тонкая верхняя линия для десктопа (Модели 2 и 3). */
export function DesktopTopBar() {
  const c = useContacts()
  const path = usePathname()
  const [moreOpen, setMoreOpen] = useState(false)
  const moreRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMoreOpen(false)
  }, [path])

  useEffect(() => {
    if (!moreOpen) return
    const onDown = (e: PointerEvent) => {
      if (!moreRef.current?.contains(e.target as Node)) setMoreOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [moreOpen])

  return (
    <div className="nav-topbar" aria-label="Дополнительная навигация">
      <div className="wrap nav-topbar-in">
        <nav className="nav-topbar-links" aria-label="Информация для покупателей">
          {PRIMARY_INFO_LINKS.map((item) => {
            const active = item.href && path?.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href!}
                className={`nav-topbar-link${active ? ' active' : ''}`}
                prefetch={false}
              >
                {item.label}
              </Link>
            )
          })}

          <div className="nav-topbar-more" ref={moreRef}>
            <button
              type="button"
              className={`nav-topbar-link nav-topbar-more-btn${moreOpen ? ' open' : ''}`}
              aria-haspopup="menu"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((v) => !v)}
            >
              <span>Ещё</span>
              <Icon name="chevDown" size={13} className="nav-topbar-chev" />
            </button>

            {moreOpen && (
              <div className="nav-topbar-pop" role="menu" aria-label="Ещё разделы">
                {EXTRA_INFO_LINKS.map((item) =>
                  item.disabled ? (
                    <button
                      key={item.label}
                      type="button"
                      role="menuitem"
                      className="nav-topbar-pop-item is-disabled"
                      disabled
                      aria-disabled="true"
                      title="Раздел в разработке"
                    >
                      <span>{item.label}</span>
                      <span className="nav-soon-badge">Скоро</span>
                    </button>
                  ) : (
                    <Link
                      key={item.href}
                      href={item.href!}
                      role="menuitem"
                      className="nav-topbar-pop-item"
                      prefetch={false}
                      onClick={() => setMoreOpen(false)}
                    >
                      <span>{item.label}</span>
                      <Icon name="chev" size={13} className="nav-topbar-pop-chev" />
                    </Link>
                  ),
                )}
              </div>
            )}
          </div>
        </nav>

        <a href={telHref(c.mainPhone)} className="nav-topbar-phone" aria-label={`Позвонить: ${c.mainPhone}`}>
          <Icon name="phone" size={13} />
          <span>{c.mainPhone}</span>
        </a>
      </div>
    </div>
  )
}

function InfoOverlayRouteWatcher({ onRoute }: { onRoute: () => void }) {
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

/** Оверлей «Ещё» на телефоне (Модель 3 — с разделением). */
export function MobileInfoOverlayHost() {
  const [open, setOpen] = useState(false)
  const c = useContacts()

  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(INFO_MORE_STATE_EVENT, { detail: open }))
  }, [open])

  useEffect(() => {
    const onToggle = () => {
      if (typeof window !== 'undefined' && window.matchMedia('(min-width: 761px)').matches) return
      setOpen((prev) => !prev)
    }
    const onClose = () => setOpen(false)

    window.addEventListener(INFO_MORE_OPEN_EVENT, onToggle)
    window.addEventListener(INFO_MORE_CLOSE_EVENT, onClose)
    window.addEventListener('amina:open-catalog-overlay', onClose)
    window.addEventListener('amina:open-search-overlay', onClose)
    return () => {
      window.removeEventListener(INFO_MORE_OPEN_EVENT, onToggle)
      window.removeEventListener(INFO_MORE_CLOSE_EVENT, onClose)
      window.removeEventListener('amina:open-catalog-overlay', onClose)
      window.removeEventListener('amina:open-search-overlay', onClose)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const onLinkClick = (href: string) => {
    if (typeof window === 'undefined') return
    const current = `${window.location.pathname}${window.location.search}`
    if (current === href) close()
  }

  return (
    <>
      <Suspense fallback={null}>
        <InfoOverlayRouteWatcher onRoute={close} />
      </Suspense>

      <div
        className="ux-info-overlay"
        data-open={open}
        inert={!open}
        aria-hidden={!open}
        role="dialog"
        aria-modal="true"
        aria-label="Ещё"
      >
        <div className="ux-info-overlay-backdrop" aria-hidden="true" onClick={close} />
        <div className="ux-info-overlay-sheet">
          <div className="ux-info-overlay-head">
            <span className="ux-info-overlay-title">Ещё</span>
            <button type="button" className="ux-circle-btn" aria-label="Закрыть меню" onClick={close}>
              <Icon name="close" size={18} />
            </button>
          </div>

          <div className="ux-info-overlay-body">
            <div className="ux-co-tools">
              {PRIMARY_INFO_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href!}
                  className="ux-hf-link"
                  prefetch={false}
                  onClick={() => onLinkClick(item.href!)}
                >
                  <span>{item.label}</span>
                  <Icon name="chev" size={15} className="ux-hf-chev" />
                </Link>
              ))}
            </div>

            <div className="ux-info-divider" role="separator" aria-hidden="true" />
            <div className="ux-co-tools">
              {EXTRA_INFO_LINKS.map((item) =>
                item.disabled ? (
                  <button
                    key={item.label}
                    type="button"
                    className="ux-hf-link is-disabled"
                    disabled
                    aria-disabled="true"
                  >
                    <span>{item.label}</span>
                    <span className="nav-soon-badge">Скоро</span>
                  </button>
                ) : (
                  <Link
                    key={item.href}
                    href={item.href!}
                    className="ux-hf-link"
                    prefetch={false}
                    onClick={() => onLinkClick(item.href!)}
                  >
                    <span>{item.label}</span>
                    <Icon name="chev" size={15} className="ux-hf-chev" />
                  </Link>
                ),
              )}
            </div>

            <div className="ux-info-overlay-foot">
              <a href={telHref(c.mainPhone)} className="ux-info-overlay-phone">
                <span className="ux-info-phone-ic" aria-hidden="true">
                  <Icon name="phone" size={16} />
                </span>
                <span className="ux-info-phone-meta">
                  <b>{c.mainPhone}</b>
                  <span>Позвонить в Amina</span>
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

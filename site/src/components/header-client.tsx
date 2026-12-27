'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { IndexItem } from '@/lib/catalog'
import { useCartCount } from '@/lib/client/cart'
import { loadIndex, SEARCH_EVENT, searchIndex } from '@/lib/client/catalog-index'
import { useContacts } from '@/lib/client/cms'
import { logout, useSession } from '@/lib/client/db'
import { telHref } from '@/lib/cms-content'
import { formatMoney } from '@/lib/pricing'
import { openAuthDialog } from './AuthForms'
import { openChatOverlay } from './Chat'
import { Icon, LogoStacked } from './Icon'
import {
  MOBILE_MENU_STATE_EVENT,
  NAV_INFO_LINKS,
  pluralProducts,
  suggestPopularTerms,
  toggleMobileMenu,
} from './nav-data'

/**
 * Верхняя линия над навбаром на компьютере:
 * слева — Доставка, Оплата, Контакты, Блог;
 * справа — «Связаться с менеджером» (выпадашка: чат на сайте или звонок).
 */
export function DesktopTopBar() {
  const c = useContacts()
  const path = usePathname()
  const [contactOpen, setContactOpen] = useState(false)
  const contactRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setContactOpen(false)
  }, [path])

  useEffect(() => {
    if (!contactOpen) return
    const onDown = (e: PointerEvent) => {
      if (!contactRef.current?.contains(e.target as Node)) setContactOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContactOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [contactOpen])

  return (
    <div className="nav-topbar" aria-label="Дополнительная навигация">
      <div className="wrap nav-topbar-in">
        <nav className="nav-topbar-links" aria-label="Информация для покупателей">
          {NAV_INFO_LINKS.map((item) => {
            const active = path?.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-topbar-link${active ? ' active' : ''}`}
                prefetch={false}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="nav-contact-wrap" ref={contactRef}>
          <button
            type="button"
            className={`nav-contact-btn${contactOpen ? ' open' : ''}`}
            aria-haspopup="menu"
            aria-expanded={contactOpen}
            onClick={() => setContactOpen((v) => !v)}
          >
            <Icon name="chat" size={13} />
            <span>Связаться с менеджером</span>
            <Icon name="chevDown" size={13} className="nav-topbar-chev" />
          </button>

          {contactOpen && (
            <div className="nav-contact-pop" role="menu" aria-label="Способы связи с менеджером">
              <button
                type="button"
                role="menuitem"
                className="nav-contact-item"
                onClick={() => {
                  setContactOpen(false)
                  openChatOverlay()
                }}
              >
                <span className="nav-contact-ic" aria-hidden="true">
                  <Icon name="chat" size={15} />
                </span>
                <span className="nav-contact-meta">
                  <b>Чат на сайте</b>
                  <span>Написать менеджеру</span>
                </span>
              </button>

              <a
                href={telHref(c.mainPhone)}
                role="menuitem"
                className="nav-contact-item"
                onClick={() => setContactOpen(false)}
              >
                <span className="nav-contact-ic" aria-hidden="true">
                  <Icon name="phone" size={15} />
                </span>
                <span className="nav-contact-meta">
                  <b>Позвонить</b>
                  <span className="nav-contact-num">{c.mainPhone}</span>
                </span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function CartLink() {
  const count = useCartCount()
  const path = usePathname()
  const on = path === '/cart' || path === '/checkout'
  return (
    <Link className={`icon-btn${on ? ' active' : ''}`} href="/cart" aria-label={`Корзина, позиций: ${count}`} prefetch={false}>
      <span className="icon-btn-ic">
        <Icon name="cart" size={21} />
        {count > 0 && <span className="badge">{count > 99 ? '99+' : count}</span>}
      </span>
      <span className="lbl">Корзина</span>
    </Link>
  )
}

export function CalculatorLink() {
  const path = usePathname()
  const on = path.startsWith('/calculator')
  return (
    <Link className={`icon-btn${on ? ' active' : ''}`} href="/calculator" prefetch={false}>
      <span className="icon-btn-ic">
        <Icon name="calc" size={21} />
      </span>
      <span className="lbl">Калькулятор</span>
    </Link>
  )
}

/** Поповер меню кабинета на компьютере */
export function AccountMenuItems({ onClose }: { onClose: () => void }) {
  const user = useSession()
  const router = useRouter()
  if (!user) return null
  const displayName = user.name || 'Кабинет'
  return (
    <>
      <div className="ux-pp-head">
        <span className="ux-pp-avatar" aria-hidden="true">
          <Icon name="user" size={19} />
        </span>
        <div className="ux-pp-who">
          <b>{displayName}</b>
          <span>{user.phone}</span>
        </div>
      </div>
      <div className="ux-pp-list">
        <Link href="/account/orders" role="menuitem" className="ux-pp-item" onClick={onClose} prefetch={false}>
          <Icon name="box" size={17} />
          <span>Заказы</span>
          <Icon name="chev" size={14} className="ux-pp-chev" />
        </Link>
        <Link href="/account/chat" role="menuitem" className="ux-pp-item" onClick={onClose} prefetch={false}>
          <Icon name="chat" size={17} />
          <span>Чат</span>
          <Icon name="chev" size={14} className="ux-pp-chev" />
        </Link>
        <Link href="/account/profile" role="menuitem" className="ux-pp-item" onClick={onClose} prefetch={false}>
          <Icon name="user" size={17} />
          <span>Настройки</span>
          <Icon name="chev" size={14} className="ux-pp-chev" />
        </Link>
      </div>
      <div className="ux-pp-foot">
        <button
          type="button"
          role="menuitem"
          className="ux-pp-item danger"
          onClick={() => {
            onClose()
            logout(() => router.push('/'))
          }}
        >
          <Icon name="logout" size={17} />
          <span>Выйти</span>
        </button>
      </div>
    </>
  )
}

/** Кабинет в шапке: без входа открывает авторизацию, после входа — меню кабинета */
export function AccountLink() {
  const user = useSession()
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => setOpen(false), [path])
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', off)
    document.addEventListener('keydown', esc)
    return () => (document.removeEventListener('mousedown', off), document.removeEventListener('keydown', esc))
  }, [open])

  if (!user) {
    return (
      <button type="button" className="icon-btn" onClick={() => openAuthDialog()}>
        <span className="icon-btn-ic">
          <Icon name="user" size={21} />
        </span>
        <span className="lbl">Кабинет</span>
      </button>
    )
  }

  const on = path.startsWith('/account')
  return (
    <div className="acc-menu" ref={box}>
      <button
        type="button"
        className={`icon-btn acc-btn${on ? ' active' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Меню кабинета"
        onClick={() => setOpen((x) => !x)}
      >
        <span className="icon-btn-ic">
          <Icon name="user" size={21} />
        </span>
        <span className="lbl">Кабинет</span>
      </button>
      {open && (
        <div className="ux-profile-pop" role="menu">
          <AccountMenuItems onClose={() => setOpen(false)} />
        </div>
      )}
    </div>
  )
}

/**
 * Поиск с подсказками на компьютере; на телефоне нажатие ведёт на страницу /catalog
 * с фокусом в строке поиска.
 */
export function SearchBox() {
  const router = useRouter()
  const id = useId()
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState<Map<string, IndexItem> | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const box = useRef<HTMLFormElement>(null)
  const trimmed = q.trim()
  const allMatches = useMemo(() => (idx && trimmed.length >= 1 ? searchIndex(idx, trimmed, Infinity) : []), [idx, trimmed])
  const results = useMemo(() => allMatches.slice(0, 6), [allMatches])
  const totalCount = allMatches.length
  const suggestedTerms = useMemo(() => suggestPopularTerms(trimmed, idx, allMatches, 7), [trimmed, idx, allMatches])

  useEffect(() => {
    const h = (e: Event) => setQ((e as CustomEvent<string>).detail)
    window.addEventListener(SEARCH_EVENT, h)
    return () => window.removeEventListener(SEARCH_EVENT, h)
  }, [])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  const go = (href: string) => {
    setOpen(false)
    ;(document.activeElement as HTMLElement | null)?.blur()
    router.push(href)
  }

  return (
    <form
      ref={box}
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        if (typeof window !== 'undefined' && window.innerWidth <= 760) {
          router.push('/catalog?focus=search')
          return
        }
        if (active >= 0 && results[active]) {
          go(`/product/${results[active].s}`)
          return
        }
        if (trimmed && idx && searchIndex(idx, trimmed, 1).length === 0) return
        if (!trimmed) {
          setOpen(true)
          return
        }
        go(`/search?q=${encodeURIComponent(trimmed)}`)
      }}
    >
      <span className="ic">
        <Icon name="search" size={16} />
      </span>
      <label htmlFor={id} className="sr-only">
        Поиск по каталогу
      </label>
      <input
        id={id}
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onPointerDown={(e) => {
          if (typeof window !== 'undefined' && window.innerWidth <= 760) {
            e.preventDefault()
            router.push('/catalog?focus=search')
          }
        }}
        onFocus={(e) => {
          if (typeof window !== 'undefined' && window.innerWidth <= 760) {
            e.currentTarget.blur()
            router.push('/catalog?focus=search')
            return
          }
          setOpen(true)
          if (!idx) loadIndex().then(setIdx)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((a) => Math.min(results.length - 1, a + 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((a) => Math.max(-1, a - 1))
          } else if (e.key === 'Escape') setOpen(false)
        }}
        type="search"
        enterKeyHint="search"
        placeholder="Горшок 1 л, кассета, грунт…"
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
      />
      {q && (
        <button
          type="button"
          className="sg-clear"
          aria-label="Очистить поиск"
          onClick={() => {
            setQ('')
            setActive(-1)
            setOpen(typeof window !== 'undefined' ? window.innerWidth > 760 : false)
          }}
        >
          <Icon name="close" size={14} />
        </button>
      )}
      {open && (
        <div className="suggest" id={`${id}-list`} role="listbox">
          <div className={`sg-popular${trimmed ? ' sg-popular-sep' : ''}`}>
            <div className="sg-pop-h">Часто ищут</div>
            <div className="ux-filter-pills">
              {suggestedTerms.map((term) => (
                <button
                  key={term}
                  type="button"
                  className="ux-fpill"
                  onClick={() => {
                    setQ(term)
                    setActive(-1)
                    go(`/search?q=${encodeURIComponent(term)}`)
                  }}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          {trimmed && (
            <div className="sg-products-sec">
              <div className="sg-pop-h sg-products-h">Товары</div>
              {!idx ? (
                <div className="sg-empty">Загрузка каталога…</div>
              ) : results.length > 0 ? (
                <>
                  <ul className="sg-list">
                    {results.map((r, i) => {
                      const specs = [r.vl, r.dm].filter(Boolean) as string[]
                      return (
                        <li key={r.s} role="option" aria-selected={i === active}>
                          <Link href={`/product/${r.s}`} onClick={() => setOpen(false)} prefetch={false}>
                            <span className="sg-img">
                              {r.i ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={`/img/p/${r.i}-240.webp`} alt="" width={46} height={46} loading="lazy" />
                              ) : (
                                <Icon name="box" size={18} />
                              )}
                            </span>
                            <span className="sg-name">
                              <b>{r.n}</b>
                              {specs.length > 0 && (
                                <span className="ux-so-specs">
                                  {specs.map((sp) => (
                                    <span key={sp}>{sp}</span>
                                  ))}
                                </span>
                              )}
                            </span>
                            <span className="sg-price">{formatMoney(r.p)}</span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                  <div className="sg-all">
                    <button type="submit" className="ux-tint-cta">
                      Показать все {totalCount} {pluralProducts(totalCount)}
                    </button>
                  </div>
                </>
              ) : (
                <div className="sg-empty-box">
                  <span className="sg-empty-ic" aria-hidden="true">
                    <Icon name="search" size={22} />
                  </span>
                  <span>Ничего не нашлось</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </form>
  )
}

/**
 * Верхний навбар на телефоне: поисковая строка + кнопка-гамбургер.
 * На странице /catalog скрывается, так как там отрисовывается аналогичная живая строка.
 */
export function MobileTopBar() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const h = (e: Event) => setMenuOpen(Boolean((e as CustomEvent<boolean>).detail))
    window.addEventListener(MOBILE_MENU_STATE_EVENT, h)
    return () => window.removeEventListener(MOBILE_MENU_STATE_EVENT, h)
  }, [])

  if (pathname === '/catalog') return null

  return (
    <div className="ux-mob-header-wrap">
      <div className="ux-mobile-top-bar">
        <Link href="/" className="ux-mob-logo" aria-label="На главную Amina" prefetch={false}>
          <LogoStacked height={38} />
        </Link>
        <SearchBox />
        <button
          type="button"
          className={`ux-home-cat-trigger ux-burger-btn${menuOpen ? ' open' : ''}`}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
          onClick={toggleMobileMenu}
        >
          <span className="ux-burger" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </button>
      </div>
    </div>
  )
}

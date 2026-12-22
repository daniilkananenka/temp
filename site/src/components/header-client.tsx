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
import { CATALOG_STATE_EVENT, openCatalogOverlay } from './CatalogOverlay'
import { Icon, LogoMark } from './Icon'
import { closeInfoMoreOverlay, INFO_MORE_STATE_EVENT, toggleInfoMoreOverlay } from './nav-variants'
import { openSearchOverlay } from './SearchOverlay'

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

/**
 * Поповер меню профиля на компьютере в новом дизайне (без переключения организаций):
 * Профиль + телефон, Заказы, Чат, Настройки, Выйти.
 */
export function AccountMenuItems({ onClose }: { onClose: () => void }) {
  const user = useSession()
  const router = useRouter()
  if (!user) return null
  const displayName = user.name || 'Профиль'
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

/** Профиль в шапке: без входа — «Войти», после входа — кнопка «Профиль» с новым поповером */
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
      <button
        type="button"
        className="icon-btn"
        onClick={() => {
          openAuthDialog()
        }}
      >
        <span className="icon-btn-ic">
          <Icon name="user" size={21} />
        </span>
        <span className="lbl">Войти</span>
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
        aria-label="Меню профиля"
        onClick={() => setOpen((x) => !x)}
      >
        <span className="icon-btn-ic">
          <Icon name="user" size={21} />
        </span>
        <span className="lbl">Профиль</span>
      </button>
      {open && (
        <div className="ux-profile-pop" role="menu">
          <AccountMenuItems onClose={() => setOpen(false)} />
        </div>
      )}
    </div>
  )
}

const POPULAR_TERMS = ['горшок литой', 'горшок мягкий', 'кассета', 'агроткань', 'субстрат', 'осмокот', 'кашпо']

/**
 * Поиск с подсказками: чистые характеристики и цена в актуальном дизайне (как в мобильном оверлее).
 * Индекс каталога грузится при первом фокусе, поэтому не утяжеляет страницу.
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
  const results = useMemo(() => (idx && trimmed.length >= 1 ? searchIndex(idx, trimmed, 8) : []), [idx, trimmed])
  const totalCount = useMemo(() => (idx && trimmed.length >= 1 ? searchIndex(idx, trimmed, Infinity).length : 0), [idx, trimmed])

  // На странице выдачи в строке стоит текущий запрос — видно, что ищем, и его легко поправить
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
            openSearchOverlay(q)
          }
        }}
        onFocus={(e) => {
          if (typeof window !== 'undefined' && window.innerWidth <= 760) {
            e.currentTarget.blur()
            openSearchOverlay(q)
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
          {!trimmed ? (
            <div className="sg-popular">
              <div className="sg-pop-h">Часто ищут</div>
              <div className="ux-filter-pills">
                {POPULAR_TERMS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    className="ux-fpill"
                    onClick={() => go(`/search?q=${encodeURIComponent(term)}`)}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : !idx ? (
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
                  Показать все результаты ({totalCount})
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
    </form>
  )
}

/**
 * Единая верхняя панель на телефоне (поиск + кнопка «Каталог» / гамбургер),
 * плюс тонкий первый хедер (логотип AMINA + телефон + «Ещё») для модели 3.
 * Скрыта на экранах >= 761px.
 */
export function MobileTopBar() {
  const [catOpen, setCatOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const c = useContacts()

  useEffect(() => {
    const hCat = (e: Event) => setCatOpen(Boolean((e as CustomEvent<boolean>).detail))
    const hInfo = (e: Event) => setInfoOpen(Boolean((e as CustomEvent<boolean>).detail))
    window.addEventListener(CATALOG_STATE_EVENT, hCat)
    window.addEventListener(INFO_MORE_STATE_EVENT, hInfo)
    return () => {
      window.removeEventListener(CATALOG_STATE_EVENT, hCat)
      window.removeEventListener(INFO_MORE_STATE_EVENT, hInfo)
    }
  }, [])

  return (
    <div className="ux-mob-header-wrap">
      <div className="ux-mob-util-bar" aria-label="Бренд, телефон и разделы">
        <Link href="/" className="ux-mob-util-logo" aria-label="На главную Amina" onClick={closeInfoMoreOverlay}>
          <LogoMark size={24} />
          <span>AMINA</span>
        </Link>
        <div className="ux-mob-util-right">
          <a href={telHref(c.mainPhone)} className="ux-mob-util-phone" aria-label={`Позвонить: ${c.mainPhone}`}>
            <Icon name="phone" size={13} />
            <span>{c.mainPhone}</span>
          </a>
          <button
            type="button"
            className={`ux-mob-util-more${infoOpen ? ' open' : ''}`}
            aria-expanded={infoOpen}
            aria-label={infoOpen ? 'Закрыть дополнительные разделы' : 'Ещё разделы'}
            onClick={toggleInfoMoreOverlay}
          >
            <span>Ещё</span>
            <Icon name={infoOpen ? 'close' : 'chevDown'} size={13} />
          </button>
        </div>
      </div>

      <div className="ux-mobile-top-bar">
        <SearchBox />
        <button
          type="button"
          className={`ux-home-cat-trigger${catOpen ? ' open' : ''}`}
          aria-expanded={catOpen}
          aria-label={catOpen ? 'Закрыть меню' : 'Открыть каталог и меню'}
          onClick={openCatalogOverlay}
        >
          <span className="ux-burger" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="ux-cat-trigger-lbl">Каталог</span>
        </button>
      </div>
    </div>
  )
}



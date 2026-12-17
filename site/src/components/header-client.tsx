'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { IndexItem } from '@/lib/catalog'
import { useCartCount } from '@/lib/client/cart'
import { loadIndex, SEARCH_EVENT, searchIndex } from '@/lib/client/catalog-index'
import { logout, useSession } from '@/lib/client/db'
import { formatMoney } from '@/lib/pricing'
import { openAuthDialog } from './AuthForms'
import { Icon } from './Icon'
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

export function OrdersLink() {
  const path = usePathname()
  const on = path.startsWith('/account/order')
  return (
    <Link className={`icon-btn${on ? ' active' : ''}`} href="/account/orders" prefetch={false}>
      <span className="icon-btn-ic">
        <Icon name="box" size={21} />
      </span>
      <span className="lbl">Заказы</span>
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

  const on = path.startsWith('/account') && !path.startsWith('/account/order')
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

/**
 * Поиск с подсказками: артикул или слова из названия, результат сразу с ценой.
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
  const results = useMemo(() => (idx && q.trim().length >= 2 ? searchIndex(idx, q, 7) : []), [idx, q])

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
        const v = q.trim()
        if (active >= 0 && results[active]) go(`/product/${results[active].s}`)
        else go(v ? `/search?q=${encodeURIComponent(v)}` : '/catalog')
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
        aria-expanded={open && results.length > 0}
        aria-controls={`${id}-list`}
      />
      {open && results.length > 0 && (
        <ul className="suggest" id={`${id}-list`} role="listbox">
          {results.map((r, i) => (
            <li key={r.s} role="option" aria-selected={i === active}>
              <Link href={`/product/${r.s}`} onClick={() => setOpen(false)} prefetch={false}>
                <span className="sg-img">
                  {r.i ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/img/p/${r.i}-240.webp`} alt="" width={40} height={40} loading="lazy" />
                  ) : (
                    <Icon name="box" size={18} />
                  )}
                </span>
                <span className="sg-name">
                  <b>{r.n}</b>
                  {r.k && <span className="mono dim">{r.k}</span>}
                </span>
                <span className="sg-price mono">{formatMoney(r.p)}</span>
              </Link>
            </li>
          ))}
          <li className="sg-all">
            <button type="submit">Все результаты по «{q.trim()}» →</button>
          </li>
        </ul>
      )}
    </form>
  )
}


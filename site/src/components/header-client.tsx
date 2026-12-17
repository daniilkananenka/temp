'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { IndexItem } from '@/lib/catalog'
import { useCartCount } from '@/lib/client/cart'
import { loadIndex, SEARCH_EVENT, searchIndex } from '@/lib/client/catalog-index'
import { setActiveBuyer, useActiveBuyer } from '@/lib/client/auth'
import { logout, useSession } from '@/lib/client/db'
import { companyTitle } from '@/lib/model'
import { formatMoney } from '@/lib/pricing'
import { openAuthDialog } from './AuthForms'
import { Icon } from './Icon'
import { openSearchOverlay } from './SearchOverlay'

export function CartLink() {
  const count = useCartCount()
  return (
    <Link className="icon-btn" href="/cart" aria-label={`Корзина, позиций: ${count}`}>
      <Icon name="cart" size={20} />
      {count > 0 && <span className="badge">{count}</span>}
      <span className="lbl">Корзина</span>
    </Link>
  )
}

/**
 * Поповер меню аккаунта на компьютере (Figma 43:565, комм. 2050324320):
 * Имя + телефон, «Покупаю для» (Физическое лицо + организации), Заказы, Чат, Профиль, Выйти.
 */
export function AccountMenuItems({ onClose }: { onClose: () => void }) {
  const user = useSession()
  const b = useActiveBuyer()
  const router = useRouter()
  if (!user) return null
  const who = user.name || user.phone
  const pick = (v: string) => {
    setActiveBuyer(v)
    onClose()
  }
  return (
    <>
      <div className="acc-who">
        <b>{who}</b>
        {user.name && <span className="tiny dim">{user.phone}</span>}
      </div>
      <span className="acc-h">Покупаю для</span>
      <button type="button" role="menuitemradio" aria-checked={b.kind === 'person'} onClick={() => pick('person')}>
        <Icon name="user" size={15} />
        <span>
          <b>Физическое лицо</b>
        </span>
        {b.kind === 'person' && <Icon name="check" size={15} className="acc-on" />}
      </button>
      {b.companies.map((c) => (
        <button key={c.id} type="button" role="menuitemradio" aria-checked={b.company?.id === c.id} onClick={() => pick(c.id)}>
          <Icon name="building" size={15} />
          <span>
            <b>{companyTitle(c)}</b>
          </span>
          {b.company?.id === c.id && <Icon name="check" size={15} className="acc-on" />}
        </button>
      ))}
      <div className="acc-links">
        <Link href="/account/orders" role="menuitem" onClick={onClose}>
          <Icon name="box" size={15} /> Заказы
        </Link>
        <Link href="/account/chat" role="menuitem" onClick={onClose}>
          <Icon name="chat" size={15} /> Чат
        </Link>
        <Link href="/account/profile" role="menuitem" onClick={onClose}>
          <Icon name="user" size={15} /> Профиль
        </Link>
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose()
            logout(() => router.push('/'))
          }}
        >
          <Icon name="logout" size={15} /> Выйти
        </button>
      </div>
    </>
  )
}

/** Аккаунт в шапке: без входа — «Войти», после входа — кнопка с организацией и выпадающее меню */
export function AccountLink() {
  const user = useSession()
  const b = useActiveBuyer()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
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
        <Icon name="user" size={20} />
        <span className="lbl">Войти</span>
      </button>
    )
  }
  // Имя спрашиваем только при первом заказе — до этого показываем номер
  const who = user.name || user.phone
  const first = user.name ? user.name.split(' ')[0] : 'Кабинет'
  const label = b.company ? b.company.name : first
  return (
    <div className="acc-menu" ref={box}>
      <button type="button" className="icon-btn acc-btn" aria-haspopup="menu" aria-expanded={open} aria-label={`${who}${b.company ? `, покупаю для ${companyTitle(b.company)}` : ''}. Меню`} onClick={() => setOpen((x) => !x)}>
        <Icon name={b.company ? 'building' : 'user'} size={20} />
        <span className="lbl">{label}</span>
      </button>
      {open && (
        <div className="acc-pop" role="menu">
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


'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { IndexItem } from '@/lib/catalog'
import { track } from '@/lib/client/analytics'
import { useCartCount } from '@/lib/client/cart'
import { loadIndex, searchIndex } from '@/lib/client/catalog-index'
import { useSession } from '@/lib/client/db'
import { setRegion, useRegion } from '@/lib/client/region'
import { formatMoney } from '@/lib/pricing'
import { REGION_LIST } from '@/lib/regions'
import { Icon } from './Icon'

export function RegionSwitch() {
  const current = useRegion()
  return (
    <div className="region-switch" role="group" aria-label="Страна и валюта">
      {REGION_LIST.map((r) => (
        <button key={r.code} type="button" aria-pressed={r.code === current} title={`${r.domain}, цены в ${r.currency}`} onClick={() => setRegion(r.code)}>
          {r.code.toUpperCase()}
        </button>
      ))}
    </div>
  )
}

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

export function AccountLink() {
  const user = useSession()
  return (
    <Link className="icon-btn" href={user ? '/account' : '/login'}>
      <Icon name="user" size={20} />
      <span className="lbl">{user ? user.name.split(' ')[0] : 'Войти'}</span>
    </Link>
  )
}

/**
 * Поиск с подсказками: артикул или слова из названия, результат сразу с ценой.
 * Индекс каталога грузится при первом фокусе, поэтому не утяжеляет страницу.
 */
export function SearchBox() {
  const router = useRouter()
  const region = useRegion()
  const id = useId()
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState<Map<string, IndexItem> | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const box = useRef<HTMLFormElement>(null)
  const results = useMemo(() => (idx && q.trim().length >= 2 ? searchIndex(idx, q, 7) : []), [idx, q])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  const go = (href: string) => {
    setOpen(false)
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
        track('search', { query: v })
        if (active >= 0 && results[active]) go(`/product/${results[active].s}`)
        else go(v ? `/catalog?q=${encodeURIComponent(v)}` : '/catalog')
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
        onFocus={() => {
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
        placeholder="Артикул или название: IC-35, кассета, осмокот"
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
                <span className="sg-price mono">{r.p ? formatMoney(r.p[region], region) : 'по запросу'}</span>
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

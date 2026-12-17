'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { CATALOG_OVERLAY_EVENT, CATEGORY_ICON, MenuCollections, type MenuSection } from './CatalogOverlay'
import { Icon } from './Icon'

export type { MenuSection }

/**
 * Каталог в шапке на компьютере: открывает панель со всеми разделами и подразделами поверх текущей страницы.
 */
export function CatalogMenu({ sections }: { sections: MenuSection[] }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    const onOpen = () => {
      if (typeof window !== 'undefined' && window.matchMedia('(min-width: 761px)').matches) {
        setOpen(true)
      }
    }
    window.addEventListener(CATALOG_OVERLAY_EVENT, onOpen)
    return () => window.removeEventListener(CATALOG_OVERLAY_EVENT, onOpen)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  return (
    <div className="cmenu" ref={root}>
      <button
        type="button"
        className={`ux-catalog-btn${open ? ' open' : ''}`}
        aria-expanded={open}
        aria-controls="catalog-menu"
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name={open ? 'close' : 'grid'} size={17} />
        <span>Каталог</span>
      </button>
      {open && <div className="cmenu-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />}
      <div className="cmenu-panel" id="catalog-menu" data-open={open} inert={!open}>
        <div className="cmenu-grid">
          {sections.map((s) => (
            <div key={s.slug} className="cmenu-col">
              <Link className="cmenu-top" href={`/catalog/${s.slug}`} prefetch={false} onClick={() => setOpen(false)}>
                <span className="cmenu-top-left">
                  <span className="cmenu-top-ic" aria-hidden="true">
                    <Icon name={CATEGORY_ICON[s.slug] ?? 'box'} size={16} />
                  </span>
                  <span>{s.title}</span>
                </span>
              </Link>
              {s.children.map((c) => (
                <Link key={c.slug} href={`/catalog/${c.slug}`} prefetch={false} onClick={() => setOpen(false)}>
                  <span>{c.title}</span>
                </Link>
              ))}
            </div>
          ))}
          <MenuCollections onPick={() => setOpen(false)} />
          <div className="cmenu-foot">
            <div className="cmenu-tools">
              <Link href="/calculator" prefetch={false} onClick={() => setOpen(false)}>Калькулятор</Link>
              <Link href="/info/delivery" prefetch={false} onClick={() => setOpen(false)}>Доставка</Link>
              <Link href="/news" prefetch={false} onClick={() => setOpen(false)}>Акции и новости</Link>
              <Link href="/contacts" prefetch={false} onClick={() => setOpen(false)}>Контакты</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { CATALOG_OVERLAY_EVENT, type MenuSection } from './CatalogOverlay'
import { Icon } from './Icon'
import { categoryMeta } from './nav-data'

export type { MenuSection }

/**
 * Каталог в шапке на компьютере: открывает оверлей только с раскрытыми категориями и подкатегориями (без подборок).
 */
export function CatalogMenu({ sections }: { sections: MenuSection[] }) {
  const [open, setOpen] = useState(false)
  const [backdropTop, setBackdropTop] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  const measureTop = () => {
    const header = root.current?.closest('.site-header')
    if (!header) return
    const rect = header.getBoundingClientRect()
    setBackdropTop(Math.max(0, Math.round(rect.bottom)))
  }

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    const onOpen = () => {
      if (typeof window !== 'undefined' && window.matchMedia('(min-width: 761px)').matches) {
        measureTop()
        setOpen(true)
      }
    }
    window.addEventListener(CATALOG_OVERLAY_EVENT, onOpen)
    return () => window.removeEventListener(CATALOG_OVERLAY_EVENT, onOpen)
  }, [])

  useEffect(() => {
    if (!open) return
    measureTop()
    const onScrollOrResize = () => measureTop()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    window.addEventListener('scroll', onScrollOrResize, { passive: true })
    window.addEventListener('resize', onScrollOrResize)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('scroll', onScrollOrResize)
      window.removeEventListener('resize', onScrollOrResize)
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
        onClick={() => {
          if (!open) measureTop()
          setOpen((v) => !v)
        }}
      >
        <Icon name={open ? 'close' : 'grid'} size={17} />
        <span>Каталог</span>
      </button>
      {open && (
        <div
          className="cmenu-backdrop"
          style={{ top: backdropTop }}
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="cmenu-panel" id="catalog-menu" data-open={open} inert={!open}>
        <div className="cmenu-grid">
          {sections.map((s) => {
            const meta = categoryMeta(s.slug)
            return (
              <div key={s.slug} className="cmenu-col">
                <Link className="cmenu-top" href={`/catalog/${s.slug}`} prefetch={false} onClick={() => setOpen(false)}>
                  <span className="cmenu-top-left">
                    <span className="cmenu-top-ic" style={{ background: meta.bg, color: meta.fg }} aria-hidden="true">
                      <Icon name={meta.icon} size={16} />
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
            )
          })}
        </div>
      </div>
    </div>
  )
}

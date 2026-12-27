'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { CATALOG_OVERLAY_EVENT, MenuCollections, type MenuSection } from './CatalogOverlay'
import { Icon } from './Icon'
import { categoryMeta } from './nav-data'

export type { MenuSection }

/**
 * Каталог в шапке на компьютере: раскрывается при наведении, а при клике открывает страницу /catalog.
 */
export function CatalogMenu({ sections }: { sections: MenuSection[] }) {
  const [open, setOpen] = useState(false)
  const [backdropTop, setBackdropTop] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const leaveTimer = useRef<number | null>(null)
  const pathname = usePathname()

  const measureTop = () => {
    const header = root.current?.closest('.site-header')
    if (!header) return
    const rect = header.getBoundingClientRect()
    setBackdropTop(Math.max(0, Math.round(rect.bottom)))
  }

  const clearLeaveTimer = () => {
    if (leaveTimer.current !== null) {
      window.clearTimeout(leaveTimer.current)
      leaveTimer.current = null
    }
  }

  const openMenu = () => {
    clearLeaveTimer()
    measureTop()
    setOpen(true)
  }

  const scheduleClose = () => {
    clearLeaveTimer()
    leaveTimer.current = window.setTimeout(() => {
      setOpen(false)
      leaveTimer.current = null
    }, 160)
  }

  useEffect(() => {
    clearLeaveTimer()
    setOpen(false)
  }, [pathname])

  useEffect(() => () => clearLeaveTimer(), [])

  useEffect(() => {
    const onOpen = () => {
      if (typeof window !== 'undefined' && window.matchMedia('(min-width: 761px)').matches) {
        openMenu()
      }
    }
    window.addEventListener(CATALOG_OVERLAY_EVENT, onOpen)
    return () => window.removeEventListener(CATALOG_OVERLAY_EVENT, onOpen)
  // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const canHover = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (min-width: 761px)').matches

  return (
    <div
      className="cmenu"
      ref={root}
      onMouseEnter={() => {
        if (canHover()) openMenu()
      }}
      onMouseLeave={() => {
        if (canHover()) scheduleClose()
      }}
    >
      <Link
        href="/catalog"
        prefetch={false}
        className={`ux-catalog-btn${open ? ' open' : ''}`}
        aria-expanded={open}
        aria-controls="catalog-menu"
        onClick={() => {
          clearLeaveTimer()
          setOpen(false)
        }}
      >
        <Icon name="grid" size={17} />
        <span>Каталог</span>
      </Link>
      {open && (
        <div
          className="cmenu-backdrop"
          style={{ top: backdropTop }}
          aria-hidden="true"
          onMouseEnter={() => {
            if (canHover()) scheduleClose()
          }}
          onClick={() => setOpen(false)}
        />
      )}
      <div
        className="cmenu-panel"
        id="catalog-menu"
        data-open={open}
        inert={!open}
        onMouseEnter={() => {
          if (canHover()) clearLeaveTimer()
        }}
      >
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
          <MenuCollections onPick={() => setOpen(false)} />
        </div>
      </div>
    </div>
  )
}

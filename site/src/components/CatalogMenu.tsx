'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { MenuCollections } from './collections'
import { Icon } from './Icon'

export type MenuSection = { slug: string; title: string; count: number; children: { slug: string; title: string; count: number }[] }

/**
 * Каталог в шапке: на компьютере кнопка открывает панель со всеми разделами и подразделами,
 * на телефоне ведёт на страницу каталога (плитки разделов удобнее длинной панели).
 */
export function CatalogMenu({ sections }: { sections: MenuSection[] }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  // Закрываем при переходе, по Esc и по клику вне панели
  useEffect(() => setOpen(false), [pathname])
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
      <Link
        className="nav-catalog"
        href="/catalog"
        aria-expanded={open}
        aria-controls="catalog-menu"
        onClick={(e) => {
          if (!window.matchMedia('(min-width: 761px)').matches) return
          e.preventDefault()
          setOpen((v) => !v)
        }}
      >
        <Icon name="grid" size={14} /> Каталог <Icon name="chev" size={12} className="cmenu-chev" />
      </Link>
      <div className="cmenu-panel" id="catalog-menu" data-open={open} inert={!open}>
        <div className="cmenu-grid">
          {sections.map((s) => (
            <div key={s.slug} className="cmenu-col">
              <Link className="cmenu-top" href={`/catalog/${s.slug}`} prefetch={false} onClick={() => setOpen(false)}>
                {s.title} <span className="n">{s.count}</span>
              </Link>
              {s.children.map((c) => (
                <Link key={c.slug} href={`/catalog/${c.slug}`} prefetch={false} onClick={() => setOpen(false)}>
                  {c.title} <span className="n">{c.count}</span>
                </Link>
              ))}
            </div>
          ))}
          <MenuCollections onPick={() => setOpen(false)} />
          {/* Служебные ссылки — отдельной строкой под разделами, чтобы не выглядели ещё одним разделом */}
          <div className="cmenu-foot">
            <Link className="cmenu-all" href="/catalog" onClick={() => setOpen(false)}>
              Весь каталог <Icon name="chev" size={12} />
            </Link>
            <span className="cmenu-tools">
              <Link href="/calculator" prefetch={false} onClick={() => setOpen(false)}>
                <Icon name="calc" size={14} /> Калькулятор питомниковода
              </Link>
              <Link href="/quick-order" prefetch={false} onClick={() => setOpen(false)}>
                <Icon name="list" size={14} /> Быстрый заказ по артикулам
              </Link>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

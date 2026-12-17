'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { MenuCollections } from './collections'
import { Icon } from './Icon'

export type MenuSection = { slug: string; title: string; count: number; children: { slug: string; title: string; count: number }[] }

const CATEGORY_ICON: Record<string, string> = {
  'gorshki-i-kontejnery': 'catPot',
  'kassety-poddony-ramki': 'catCassette',
  'kashpo-i-vazony': 'catPlanter',
  'grunty-i-udobreniya': 'catSoil',
  'ukryvnye-materialy': 'catCover',
  'opory-i-upakovka-koma': 'catSupport',
  inventar: 'catTools',
}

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
        className={`ux-catalog-btn${open ? ' open' : ''}`}
        href="/catalog"
        aria-expanded={open}
        aria-controls="catalog-menu"
        onClick={(e) => {
          if (!window.matchMedia('(min-width: 761px)').matches) return
          e.preventDefault()
          setOpen((v) => !v)
        }}
      >
        <Icon name={open ? 'close' : 'grid'} size={17} />
        <span>Каталог</span>
      </Link>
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
                <span className="n">{s.count}</span>
              </Link>
              {s.children.map((c) => (
                <Link key={c.slug} href={`/catalog/${c.slug}`} prefetch={false} onClick={() => setOpen(false)}>
                  <span>{c.title}</span>
                  <span className="n">{c.count}</span>
                </Link>
              ))}
            </div>
          ))}
          <MenuCollections onPick={() => setOpen(false)} />
          <div className="cmenu-foot">
            <Link className="cmenu-all" href="/catalog" prefetch={false} onClick={() => setOpen(false)}>
              Весь каталог <Icon name="chev" size={13} />
            </Link>
            <div className="cmenu-tools">
              <Link href="/calculator" prefetch={false} onClick={() => setOpen(false)}>Калькулятор</Link>
              <Link href="/info/delivery" prefetch={false} onClick={() => setOpen(false)}>Доставка</Link>
              <Link href="/news" prefetch={false} onClick={() => setOpen(false)}>Акции и новости</Link>
              <Link href="/contacts" prefetch={false} onClick={() => setOpen(false)}>Контакты</Link>
              <Link href="/socials" prefetch={false} onClick={() => setOpen(false)}>Соцсети</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

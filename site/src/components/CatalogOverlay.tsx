'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { MenuCollections, accentStyle, COLLECTION_ICON, collectionHref } from './collections'
import { useLiveCollections } from '@/lib/client/cms'
import { Icon } from './Icon'
import { openSearchOverlay } from './SearchOverlay'

export type MenuSection = {
  slug: string
  title: string
  children: { slug: string; title: string }[]
}

export const CATEGORY_ICON: Record<string, string> = {
  'gorshki-i-kontejnery': 'catPot',
  'kassety-poddony-ramki': 'catCassette',
  'kashpo-i-vazony': 'catPlanter',
  'grunty-i-udobreniya': 'catSoil',
  'ukryvnye-materialy': 'catCover',
  'opory-i-upakovka-koma': 'catSupport',
  inventar: 'catTools',
}

export const CATALOG_OVERLAY_EVENT = 'amina:open-catalog-overlay'
export const CATALOG_STATE_EVENT = 'amina:catalog-overlay-state'

export function openCatalogOverlay() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(CATALOG_OVERLAY_EVENT))
}

const TOOL_LINKS = [
  { href: '/calculator', label: 'Калькулятор' },
  { href: '/info/delivery', label: 'Доставка' },
  { href: '/news', label: 'Акции и новости' },
  { href: '/contacts', label: 'Контакты' },
]

/**
 * Полноэкранный мобильный оверлей каталога:
 * открывается поверх любой страницы по кнопке «Каталог» (на главной или в нижней панели),
 * позволяет сразу провалиться в подраздел и перейти прямо к товарам без отдельной страницы /catalog.
 */
export function CatalogOverlayHost({ sections }: { sections: MenuSection[] }) {
  const [open, setOpen] = useState(false)
  const [pickedSlug, setPickedSlug] = useState<string | null>(null)
  const pathname = usePathname()
  const collections = useLiveCollections()

  const picked = pickedSlug ? sections.find((s) => s.slug === pickedSlug) ?? null : null

  const close = () => {
    setOpen(false)
    setPickedSlug(null)
  }

  useEffect(() => {
    close()
  }, [pathname])

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(CATALOG_STATE_EVENT, { detail: open }))
  }, [open])

  useEffect(() => {
    const onOpen = () => {
      if (typeof window !== 'undefined' && window.matchMedia('(min-width: 761px)').matches) return
      setPickedSlug(null)
      setOpen((v) => !v)
    }
    window.addEventListener(CATALOG_OVERLAY_EVENT, onOpen)
    return () => window.removeEventListener(CATALOG_OVERLAY_EVENT, onOpen)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  if (!open) return null

  return (
    <div className="ux-cat-overlay" role="dialog" aria-modal="true" aria-label="Каталог">
      <div className="ux-co-bar">
        {picked ? (
          <>
            <button
              type="button"
              className="ux-circle-btn"
              aria-label="Ко всем разделам"
              onClick={() => setPickedSlug(null)}
            >
              <Icon name="back" size={19} />
            </button>
            <span className="ux-co-title">{picked.title}</span>
          </>
        ) : (
          <button
            type="button"
            className="ux-co-search-btn"
            onClick={() => {
              close()
              openSearchOverlay('')
            }}
          >
            <Icon name="search" size={16} />
            <span>Поиск по каталогу</span>
          </button>
        )}

        <button type="button" className="ux-circle-btn" aria-label="Закрыть каталог" onClick={close}>
          <Icon name="close" size={18} />
        </button>
      </div>

      <div className="ux-co-body">
        {picked ? (
          <div className="ux-sheet-card ux-co-card">
            <ul className="ux-subcat-list">
              <li>
                <Link
                  className="ux-subcat-row ux-subcat-all"
                  href={`/catalog/${picked.slug}`}
                  prefetch={false}
                  onClick={close}
                >
                  <span className="ux-subcat-name">Все товары раздела</span>
                  <Icon name="chev" size={16} className="ux-cat-row-chev" />
                </Link>
              </li>
              {picked.children.map((c) => (
                <li key={c.slug}>
                  <Link
                    className="ux-subcat-row"
                    href={`/catalog/${c.slug}`}
                    prefetch={false}
                    onClick={close}
                  >
                    <span className="ux-subcat-name">{c.title}</span>
                    <Icon name="chev" size={16} className="ux-cat-row-chev" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="ux-sheet-stack">
            <section className="ux-sheet-card ux-cat-block" aria-label="Категории">
              <ul className="ux-cat-list">
                {sections.map((s) => (
                  <li key={s.slug}>
                    <button
                      type="button"
                      className="ux-cat-row ux-co-cat-btn"
                      onClick={() => setPickedSlug(s.slug)}
                    >
                      <span className="ux-cat-row-ic" aria-hidden="true">
                        <Icon name={CATEGORY_ICON[s.slug] ?? 'box'} size={21} />
                      </span>
                      <span className="ux-cat-row-title">{s.title}</span>
                      <Icon name="chev" size={16} className="ux-cat-row-chev" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {collections.length > 0 && (
              <section className="ux-sheet-card ux-cat-block" aria-label="Подборки">
                <div className="ux-coll-list">
                  {collections.map((c) => (
                    <Link
                      key={c.id}
                      className="ux-coll-pill"
                      href={collectionHref(c)}
                      style={accentStyle(c)}
                      prefetch={false}
                      onClick={close}
                    >
                      <span className="ux-coll-ic" aria-hidden="true">
                        <Icon name={COLLECTION_ICON[c.slug] ?? 'layers'} size={20} />
                      </span>
                      <span className="ux-coll-pill-title">{c.title}</span>
                      <Icon name="chev" size={16} className="ux-coll-chev" />
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section className="ux-sheet-card ux-co-tools" aria-label="Информация">
              {TOOL_LINKS.map((item) => (
                <Link key={item.href} href={item.href} className="ux-hf-link" prefetch={false} onClick={close}>
                  <span>{item.label}</span>
                  <Icon name="chev" size={15} className="ux-hf-chev" />
                </Link>
              ))}
            </section>
          </div>
        )}
      </div>
    </div>
  )
}

export function OpenCatalogButton({ className = 'ux-primary-cta ux-empty-cta', children = 'Открыть каталог' }: { className?: string; children?: React.ReactNode }) {
  return (
    <button type="button" className={className} onClick={openCatalogOverlay}>
      {children}
    </button>
  )
}

export function CatalogRedirect() {
  const router = useRouter()
  useEffect(() => {
    router.replace('/')
    const id = setTimeout(() => openCatalogOverlay(), 60)
    return () => clearTimeout(id)
  }, [router])
  return null
}

export { MenuCollections }

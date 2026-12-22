'use client'

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { MenuCollections, accentStyle, COLLECTION_ICON, collectionHref } from './collections'
import { useLiveCollections } from '@/lib/client/cms'
import { Icon } from './Icon'
import { ALL_INFO_LINKS } from './nav-variants'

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
export const CATALOG_CLOSE_EVENT = 'amina:close-catalog-overlay'
export const CATALOG_STATE_EVENT = 'amina:catalog-overlay-state'

export function openCatalogOverlay() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(CATALOG_OVERLAY_EVENT))
}

export function closeCatalogOverlay() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(CATALOG_CLOSE_EVENT))
}

const TOOL_LINKS = [
  { href: '/info/delivery', label: 'Доставка' },
  { href: '/news', label: 'Акции и новости' },
  { href: '/contacts', label: 'Контакты' },
]

function RouteWatcher({ onRoute }: { onRoute: () => void }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const routeKey = `${pathname}?${searchParams.toString()}`
  const prevRef = useRef(routeKey)

  useEffect(() => {
    if (prevRef.current !== routeKey) {
      prevRef.current = routeKey
      onRoute()
    }
  }, [routeKey, onRoute])

  return null
}

/**
 * Мобильный выпадающий оверлей каталога:
 * заранее смонтирован (как меню каталога на ПК), поэтому открывается и закрывается
 * на GPU без рывков перерисовки, на всю высоту экрана до нижней панели.
 */
export function CatalogOverlayHost({ sections }: { sections: MenuSection[] }) {
  const [open, setOpen] = useState(false)
  const [pickedSlug, setPickedSlug] = useState<string | null>(null)
  const [navDir, setNavDir] = useState<'forward' | 'back' | null>(null)
  const drawerRef = useRef<HTMLDivElement>(null)
  const collections = useLiveCollections()

  const picked = pickedSlug ? sections.find((s) => s.slug === pickedSlug) ?? null : null

  const close = useCallback(() => {
    setOpen(false)
  }, [])

  const onLinkClick = (href: string) => {
    if (typeof window === 'undefined') return
    const current = `${window.location.pathname}${window.location.search}`
    if (current === href) close()
  }

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(CATALOG_STATE_EVENT, { detail: open }))
  }, [open])

  useEffect(() => {
    const onToggle = () => {
      if (typeof window !== 'undefined' && window.matchMedia('(min-width: 761px)').matches) return
      setOpen((prev) => {
        if (!prev) {
          setPickedSlug(null)
          setNavDir(null)
          if (drawerRef.current) drawerRef.current.scrollTop = 0
        }
        return !prev
      })
    }
    const onClose = () => setOpen(false)

    window.addEventListener(CATALOG_OVERLAY_EVENT, onToggle)
    window.addEventListener(CATALOG_CLOSE_EVENT, onClose)
    window.addEventListener('amina:open-search-overlay', onClose)
    window.addEventListener('amina:open-info-more-overlay', onClose)
    return () => {
      window.removeEventListener(CATALOG_OVERLAY_EVENT, onToggle)
      window.removeEventListener(CATALOG_CLOSE_EVENT, onClose)
      window.removeEventListener('amina:open-search-overlay', onClose)
      window.removeEventListener('amina:open-info-more-overlay', onClose)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <Suspense fallback={null}>
        <RouteWatcher onRoute={close} />
      </Suspense>

      <div
        className="ux-cat-overlay"
        data-open={open}
        inert={!open}
        aria-hidden={!open}
        role="dialog"
        aria-modal="true"
        aria-label="Каталог"
      >
        <div className="ux-co-drawer" ref={drawerRef}>
          {picked ? (
            <div key={picked.slug} className={`ux-co-subview${navDir === 'forward' ? ' anim' : ''}`}>
              <div className="ux-co-subhead">
                <button
                  type="button"
                  className="ux-circle-btn"
                  aria-label="Ко всем категориям"
                  onClick={() => {
                    setNavDir('back')
                    setPickedSlug(null)
                    if (drawerRef.current) drawerRef.current.scrollTop = 0
                  }}
                >
                  <Icon name="back" size={18} />
                </button>
                <span className="ux-co-title">{picked.title}</span>
              </div>

              <ul className="ux-subcat-list ux-co-sublist">
                <li>
                  <Link
                    className="ux-subcat-row ux-subcat-all"
                    href={`/catalog/${picked.slug}`}
                    prefetch={false}
                    onClick={() => onLinkClick(`/catalog/${picked.slug}`)}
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
                      onClick={() => onLinkClick(`/catalog/${c.slug}`)}
                    >
                      <span className="ux-subcat-name">{c.title}</span>
                      <Icon name="chev" size={16} className="ux-cat-row-chev" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className={`ux-co-sections${navDir === 'back' ? ' anim-back' : ''}`}>
              <section className="ux-co-sec" aria-label="Категории">
                <div className="ux-co-sec-label">Категории</div>
                <ul className="ux-cat-list">
                  {sections.map((s) => (
                    <li key={s.slug}>
                      <button
                        type="button"
                        className="ux-cat-row ux-co-cat-btn"
                        onClick={() => {
                          setNavDir('forward')
                          setPickedSlug(s.slug)
                          if (drawerRef.current) drawerRef.current.scrollTop = 0
                        }}
                      >
                        <span className="ux-cat-row-ic" aria-hidden="true">
                          <Icon name={CATEGORY_ICON[s.slug] ?? 'box'} size={20} />
                        </span>
                        <span className="ux-cat-row-title">{s.title}</span>
                        <Icon name="chev" size={16} className="ux-cat-row-chev" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>

              {collections.length > 0 && (
                <section className="ux-co-sec" aria-label="Подборки">
                  <div className="ux-co-sec-label">Подборки</div>
                  <div className="ux-coll-list">
                    {collections.map((c) => {
                      const href = collectionHref(c)
                      return (
                        <Link
                          key={c.id}
                          className="ux-coll-pill"
                          href={href}
                          style={accentStyle(c)}
                          prefetch={false}
                          onClick={() => onLinkClick(href)}
                        >
                          <span className="ux-coll-ic" aria-hidden="true">
                            <Icon name={COLLECTION_ICON[c.slug] ?? 'layers'} size={19} />
                          </span>
                          <span className="ux-coll-pill-title">{c.title}</span>
                          <Icon name="chev" size={16} className="ux-coll-chev" />
                        </Link>
                      )
                    })}
                  </div>
                </section>
              )}

              <section className="ux-co-sec ux-co-sec-info" aria-label="Сервисы и информация">
                <div className="ux-co-sec-label">Информация</div>
                <div className="ux-co-tools ux-co-tools-v1">
                  {TOOL_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="ux-hf-link"
                      prefetch={false}
                      onClick={() => onLinkClick(item.href)}
                    >
                      <span>{item.label}</span>
                      <Icon name="chev" size={15} className="ux-hf-chev" />
                    </Link>
                  ))}
                </div>
                <div className="ux-co-tools ux-co-tools-v2">
                  {ALL_INFO_LINKS.map((item) =>
                    item.disabled ? (
                      <button
                        key={item.label}
                        type="button"
                        className="ux-hf-link is-disabled"
                        disabled
                        aria-disabled="true"
                      >
                        <span>{item.label}</span>
                        <span className="nav-soon-badge">Скоро</span>
                      </button>
                    ) : (
                      <Link
                        key={item.href}
                        href={item.href!}
                        className="ux-hf-link"
                        prefetch={false}
                        onClick={() => onLinkClick(item.href!)}
                      >
                        <span>{item.label}</span>
                        <Icon name="chev" size={15} className="ux-hf-chev" />
                      </Link>
                    ),
                  )}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </>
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
  }, [router])
  return null
}

export { MenuCollections }

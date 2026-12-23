'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { IndexItem } from '@/lib/catalog'
import { loadIndex, searchIndex } from '@/lib/client/catalog-index'
import { formatMoney } from '@/lib/pricing'
import type { MenuSection } from './CatalogOverlay'
import { Icon } from './Icon'
import {
  categoryMeta,
  MOBILE_MENU_STATE_EVENT,
  pluralProducts,
  suggestPopularTerms,
  toggleMobileMenu,
} from './nav-data'

function FocusWatcher({ onFocusRequest }: { onFocusRequest: () => void }) {
  const params = useSearchParams()
  const shouldFocus = params.get('focus') === 'search'
  const handled = useRef(false)

  useEffect(() => {
    if (shouldFocus && !handled.current) {
      handled.current = true
      onFocusRequest()
    }
  }, [shouldFocus, onFocusRequest])

  return null
}

/**
 * Страница «Каталог» (/catalog):
 * - на телефоне: вверху аналогичная поисковая строка + гамбургер, ниже блок «Часто ищут»,
 *   ниже список категорий с цветными иконками; тап по категории открывает её страницу,
 *   тап по кнопке рядом плавно раскрывает/закрывает подкатегории (без пункта «Все»).
 * - при вводе текста вместо категорий сразу показывается список найденных товаров
 *   с кнопкой «Показать все N товаров» в начале списка, а «Часто ищут» подбирается под запрос.
 */
export type DesktopCatalogSection = MenuSection & { imgs?: string[] }

export function CatalogRootView({ sections }: { sections: DesktopCatalogSection[] }) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState<Map<string, IndexItem> | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const h = (e: Event) => setMenuOpen(Boolean((e as CustomEvent<boolean>).detail))
    window.addEventListener(MOBILE_MENU_STATE_EVENT, h)
    return () => window.removeEventListener(MOBILE_MENU_STATE_EVENT, h)
  }, [])

  useEffect(() => {
    let alive = true
    void loadIndex().then((m) => {
      if (alive) setIdx(m)
    })
    return () => {
      alive = false
    }
  }, [])

  const trimmed = q.trim()
  const allMatches = useMemo(() => (idx && trimmed.length >= 1 ? searchIndex(idx, trimmed, Infinity) : []), [idx, trimmed])
  const previewMatches = useMemo(() => allMatches.slice(0, 24), [allMatches])
  const totalCount = allMatches.length
  const suggestedTerms = useMemo(() => suggestPopularTerms(trimmed, idx, allMatches), [trimmed, idx, allMatches])

  const focusInput = () => {
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  const toggleCategory = (slug: string) => {
    setExpanded((prev) => ({ ...prev, [slug]: !prev[slug] }))
  }

  const goSearchAll = (term = trimmed) => {
    const clean = term.trim()
    if (!clean) return
    if (idx && searchIndex(idx, clean, 1).length === 0) return
    router.push(`/search?q=${encodeURIComponent(clean)}`)
  }

  return (
    <div className="ux-app-page ux-catroot-page">
      <Suspense fallback={null}>
        <FocusWatcher onFocusRequest={focusInput} />
      </Suspense>

      {/* Мобильная шапка страницы «Каталог» — аналогична навбару: поиск + гамбургер */}
      <div className="ux-catroot-mob-bar">
        <form
          className="search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            goSearchAll()
          }}
        >
          <span className="ic">
            <Icon name="search" size={16} />
          </span>
          <label htmlFor="catroot-mob-search" className="sr-only">
            Поиск по каталогу
          </label>
          <input
            ref={inputRef}
            id="catroot-mob-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="search"
            enterKeyHint="search"
            placeholder="Горшок 1 л, кассета, грунт…"
            autoComplete="off"
          />
          {q && (
            <button
              type="button"
              className="sg-clear"
              aria-label="Очистить поиск"
              onClick={() => {
                setQ('')
                inputRef.current?.focus()
              }}
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </form>

        <button
          type="button"
          className={`ux-home-cat-trigger ux-burger-btn${menuOpen ? ' open' : ''}`}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
          onClick={toggleMobileMenu}
        >
          <span className="ux-burger" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </button>
      </div>

      <div className="wrap ux-catroot-wrap">
        <h1 className="ux-catroot-desktop-title">Каталог</h1>

        {/* Блок «Часто ищут» — остаётся на месте и подбирается с учётом вводимого */}
        <section className="ux-catroot-popular" aria-label="Часто ищут">
          <div className="ux-catroot-sec-lbl">Часто ищут</div>
          <div className="ux-catroot-pills">
            {suggestedTerms.map((term) => (
              <button
                key={term}
                type="button"
                className="ux-fpill"
                onClick={() => {
                  setQ(term)
                  inputRef.current?.focus()
                }}
              >
                {term}
              </button>
            ))}
          </div>
        </section>

        {/* Если введён текст — заменяем каталог списком найденных товаров */}
        {trimmed ? (
          <section className="ux-catroot-results" aria-label="Товары">
            <div className="ux-catroot-sec-lbl">Товары</div>
            {!idx ? (
              <div className="ux-sheet-card ux-catroot-card">
                <div className="skeleton" style={{ height: 56, borderRadius: 12 }} />
                <div className="skeleton" style={{ height: 56, borderRadius: 12, marginTop: 8 }} />
                <div className="skeleton" style={{ height: 56, borderRadius: 12, marginTop: 8 }} />
              </div>
            ) : totalCount > 0 ? (
              <div className="ux-sheet-card ux-catroot-card">
                <div className="ux-so-list ux-catroot-so-list">
                  {previewMatches.map((r) => {
                    const specs = [r.vl ?? null, r.dm ?? null].filter(Boolean) as string[]
                    return (
                      <Link key={r.s} href={`/product/${r.s}`} prefetch={false} className="ux-so-row">
                        <span className="ux-so-thumb">
                          {r.i ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={`/img/p/${r.i}-240.webp`} alt="" width={52} height={52} loading="lazy" />
                          ) : (
                            <Icon name="box" size={20} />
                          )}
                        </span>
                        <span className="ux-so-info">
                          <span className="ux-so-title">{r.n}</span>
                          {specs.length > 0 && (
                            <span className="ux-so-specs">
                              {specs.map((sp, i) => (
                                <span key={i}>{sp}</span>
                              ))}
                            </span>
                          )}
                        </span>
                        <span className="ux-so-price">{formatMoney(r.p)}</span>
                      </Link>
                    )
                  })}
                </div>

                <Link
                  href={`/search?q=${encodeURIComponent(trimmed)}`}
                  className="ux-catroot-showall"
                  prefetch={false}
                >
                  <span>
                    Показать все {totalCount} {pluralProducts(totalCount)}
                  </span>
                  <Icon name="arrow" size={16} />
                </Link>
              </div>
            ) : (
              <div className="ux-sheet-card ux-so-empty">
                <div className="ux-empty-icon" aria-hidden="true">
                  <Icon name="search" size={26} />
                </div>
                <h2 className="ux-empty-title">Ничего не нашлось</h2>
                <button type="button" className="ux-fpill" onClick={() => setQ('')}>
                  Сбросить запрос
                </button>
              </div>
            )}
          </section>
        ) : (
          <section className="ux-catroot-cats" aria-label="Каталог">
            <div className="ux-catroot-sec-lbl">Каталог</div>

            {/* Десктопная сетка категорий в оформлении «Популярных категорий» с 4 фото и подкатегориями */}
            <div className="ux-catroot-grid">
              {sections.map((s) => {
                const imgs = s.imgs ?? []
                return (
                  <div key={s.slug} className="hm-cat-card ux-catroot-grid-card">
                    <Link href={`/catalog/${s.slug}`} className="ux-catroot-grid-top" prefetch={false}>
                      <span className="hm-cat-quad" aria-hidden="true">
                        {imgs.slice(0, 4).map((src, i) => (
                          <span key={`${s.slug}-${i}`} className="hm-cat-cell">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={src} alt="" width={180} height={180} loading="lazy" decoding="async" />
                          </span>
                        ))}
                      </span>
                      <span className="hm-cat-title-row">
                        <span className="hm-cat-title">{s.title}</span>
                        <Icon name="arrow" size={16} className="hm-cat-arrow" />
                      </span>
                    </Link>

                    {s.children.length > 0 && (
                      <ul className="ux-catroot-sublinks">
                        {s.children.map((c) => (
                          <li key={c.slug}>
                            <Link href={`/catalog/${c.slug}`} className="ux-catroot-subrow" prefetch={false}>
                              <span>{c.title}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )
              })}
            </div>

            <ul className="ux-catroot-list">
              {sections.map((s) => {
                const meta = categoryMeta(s.slug)
                const isOpen = Boolean(expanded[s.slug])
                const hasChildren = s.children.length > 0
                return (
                  <li key={s.slug} className={`ux-catroot-item${isOpen ? ' is-open' : ''}`}>
                    <div className="ux-catroot-row">
                      <Link href={`/catalog/${s.slug}`} className="ux-catroot-link" prefetch={false}>
                        <span
                          className="ux-catroot-ic"
                          style={{ background: meta.bg, color: meta.fg }}
                          aria-hidden="true"
                        >
                          <Icon name={meta.icon} size={21} />
                        </span>
                        <span className="ux-catroot-title">{s.title}</span>
                      </Link>

                      {hasChildren && (
                        <button
                          type="button"
                          className={`ux-catroot-toggle${isOpen ? ' open' : ''}`}
                          aria-expanded={isOpen}
                          aria-controls={`subcats-${s.slug}`}
                          aria-label={`${isOpen ? 'Скрыть' : 'Показать'} подкатегории: ${s.title}`}
                          onClick={() => toggleCategory(s.slug)}
                        >
                          <Icon name="chevDown" size={18} />
                        </button>
                      )}
                    </div>

                    {hasChildren && (
                      <div className="ux-catroot-sub-acc" id={`subcats-${s.slug}`} data-open={isOpen}>
                        <div className="ux-catroot-sub-inner">
                          <ul className="ux-catroot-sublist">
                            {s.children.map((c) => (
                              <li key={c.slug}>
                                <Link href={`/catalog/${c.slug}`} className="ux-catroot-sublink" prefetch={false}>
                                  <span>{c.title}</span>
                                  <Icon name="chev" size={14} className="ux-catroot-sub-chev" />
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { CardItem } from '@/lib/card'
import { openCatalogOverlay } from './CatalogOverlay'
import { Icon } from './Icon'
import { InfiniteSentinel } from './InfiniteSentinel'
import { ProductCard } from './ProductCard'
import { ProductRows } from './ProductRows'
import { categoryMeta } from './nav-data'
import { useClosingPresence } from './ui'

const PAGE = 24
const SHAPES: Record<string, string> = { round: 'Круглые', square: 'Квадратные', tall: 'Высокие' }
type Sort = 'price' | '-price' | 'volume' | '-volume'
const isValidSort = (v: string | null): v is Sort =>
  v === 'price' || v === '-price' || v === 'volume' || v === '-volume'
type View = 'cards' | 'list'
type QuickSheet = 'sub' | 'shape' | 'volume' | 'material' | null
const VIEW_KEY = 'amina-catalog-view'
const readView = (): View => {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'cards'
  } catch {
    return 'cards'
  }
}
const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[\s,.()«»"-]+/g, ' ').trim()
const splitParam = (raw: string | null) =>
  (raw ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)

export type SubcatLink = { slug: string; title: string; count?: number }
export type CatalogTreeNode = {
  slug: string
  title: string
  count: number
  children: { slug: string; title: string; count: number }[]
}

/**
 * Страница товаров категории:
 * - На телефоне: тулбар [вид | подкатегория | сортировка | фильтры] + чипы быстрых фильтров со шторками снизу.
 * - На ПК: слева дерево категорий (с плавным раскрытием и подсветкой текущей категории/подкатегории),
 *   справа панель фильтров (без выбора подкатегории) и сетка/список товаров.
 */
export function CatalogView({
  items,
  title,
  backHref,
  hideTitle = false,
  orderLabel = 'Популярные',
  attributes = true,
  cols = 4,
  subs,
  tree,
  parentSlug,
  parentTitle,
  parentCount,
  activeSubSlug,
}: {
  items: CardItem[]
  title: string
  description?: string
  backHref?: string
  hideTitle?: boolean
  orderLabel?: string
  attributes?: boolean
  cols?: 3 | 4
  subs?: SubcatLink[]
  tree?: CatalogTreeNode[]
  parentSlug?: string
  parentTitle?: string
  parentCount?: number
  activeSubSlug?: string | null
}) {
  const [subSlug, setSubSlug] = useState<string>(activeSubSlug ?? '')
  const [q, setQ] = useState('')
  const [shapesPicked, setShapesPicked] = useState<string[]>([])
  const [materialsPicked, setMaterialsPicked] = useState<string[]>([])
  const [vmin, setVmin] = useState('')
  const [vmax, setVmax] = useState('')
  const hasSubs = Boolean(subs && subs.length > 0)
  const scopedItems = useMemo(
    () => (subSlug ? items.filter((i) => i.group === subSlug) : items),
    [items, subSlug],
  )
  const hasVolume = attributes && scopedItems.some((i) => i.volume)
  const defaultSortKey: Sort = hasVolume ? 'volume' : 'price'
  const [sort, setSort] = useState<Sort>(defaultSortKey)
  const [limit, setLimit] = useState(PAGE)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [quickSheet, setQuickSheet] = useState<QuickSheet>(null)
  const { shown: shownFilters, closing: filtersClosing } = useClosingPresence(filtersOpen, 160)
  const { shown: shownQuick, closing: quickClosing } = useClosingPresence(quickSheet, 160)
  const [sortOpen, setSortOpen] = useState(false)
  const [view, setViewState] = useState<View>('cards')
  const sortRef = useRef<HTMLDivElement>(null)
  const quickRef = useRef<HTMLDivElement>(null)

  const applyUrlParams = (p: URLSearchParams) => {
    const rawSub = p.get('sub')
    setSubSlug(rawSub === 'all' ? '' : rawSub ? rawSub : (activeSubSlug ?? ''))
    setQ(p.get('q') ?? '')
    setShapesPicked(splitParam(p.get('shape')))
    setMaterialsPicked(splitParam(p.get('material')))
    setVmin(p.get('vmin') ?? '')
    setVmax(p.get('vmax') ?? '')
    const rawSort = p.get('sort')
    setSort(isValidSort(rawSort) ? rawSort : defaultSortKey)
    setLimit(PAGE)
  }

  useEffect(() => {
    applyUrlParams(new URLSearchParams(window.location.search))
    const onPop = () => applyUrlParams(new URLSearchParams(window.location.search))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSubSlug])

  useEffect(() => setViewState(readView()), [])
  const toggleView = () => {
    const next: View = view === 'cards' ? 'list' : 'cards'
    setViewState(next)
    try {
      localStorage.setItem(VIEW_KEY, next)
    } catch {}
  }

  useEffect(() => {
    if (!sortOpen) return
    const off = (e: MouseEvent) => {
      if (window.innerWidth <= 760) return
      if (!sortRef.current?.contains(e.target as Node)) setSortOpen(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortOpen(false)
    }
    document.addEventListener('mousedown', off)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', off)
      document.removeEventListener('keydown', esc)
    }
  }, [sortOpen])

  useEffect(() => {
    if (!quickSheet) return
    const off = (e: MouseEvent) => {
      if (window.innerWidth <= 760) return
      if (!quickRef.current?.contains(e.target as Node)) setQuickSheet(null)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQuickSheet(null)
    }
    document.addEventListener('mousedown', off)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', off)
      document.removeEventListener('keydown', esc)
    }
  }, [quickSheet])

  useEffect(() => {
    if (!filtersOpen && !quickSheet && !sortOpen) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFiltersOpen(false)
        setQuickSheet(null)
        setSortOpen(false)
      }
    }
    const isDesktop = typeof window !== 'undefined' && window.innerWidth > 760
    const shouldLockScroll = filtersOpen || !isDesktop
    const prevOverflow = document.body.style.overflow
    if (shouldLockScroll) document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', esc)
    return () => {
      if (shouldLockScroll) document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', esc)
    }
  }, [filtersOpen, quickSheet, sortOpen])

  const onQuery = () => {
    applyUrlParams(new URLSearchParams(window.location.search))
  }

  const setParams = (updates: Record<string, string>) => {
    const p = new URLSearchParams(window.location.search)
    for (const [k, v] of Object.entries(updates)) {
      if (v) p.set(k, v)
      else p.delete(k)
    }
    window.history.replaceState(window.history.state, '', `${location.pathname}${p.size ? `?${p}` : ''}`)
  }

  const setParam = (k: string, v: string) => setParams({ [k]: v })

  const pickSub = (slug: string) => {
    const nextScoped = slug ? items.filter((i) => i.group === slug) : items
    const nextShapes = new Set(nextScoped.map((i) => i.shape).filter(Boolean) as string[])
    const nextMaterials = new Set(nextScoped.map((i) => i.material).filter(Boolean) as string[])
    setSubSlug(slug)
    setQuickSheet(null)
    setLimit(PAGE)

    const nextSh = shapesPicked.filter((x) => nextShapes.has(x))
    const nextMat = materialsPicked.filter((x) => nextMaterials.has(x))
    if (nextSh.length !== shapesPicked.length) setShapesPicked(nextSh)
    if (nextMat.length !== materialsPicked.length) setMaterialsPicked(nextMat)

    const subParam = activeSubSlug
      ? slug === activeSubSlug
        ? ''
        : slug === ''
          ? 'all'
          : slug
      : slug
    setParams({
      sub: subParam,
      ...(nextSh.length !== shapesPicked.length ? { shape: nextSh.join(',') } : {}),
      ...(nextMat.length !== materialsPicked.length ? { material: nextMat.join(',') } : {}),
    })
  }

  const updateVmin = (val: string) => {
    setVmin(val)
    setParam('vmin', val.trim())
  }

  const updateVmax = (val: string) => {
    setVmax(val)
    setParam('vmax', val.trim())
  }

  const clearChip = (key: Exclude<QuickSheet, null>) => {
    if (key === 'sub') {
      pickSub('')
      return
    }
    if (key === 'shape') {
      setShapesPicked([])
      setParam('shape', '')
    } else if (key === 'volume') {
      setVmin('')
      setVmax('')
      setParams({ vmin: '', vmax: '' })
    } else if (key === 'material') {
      setMaterialsPicked([])
      setParam('material', '')
    }
    if (quickSheet === key) setQuickSheet(null)
  }

  const toggleShape = (s: string) => {
    setShapesPicked((prev) => {
      const next = prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
      setParam('shape', next.join(','))
      return next
    })
  }

  const toggleMaterial = (m: string) => {
    setMaterialsPicked((prev) => {
      const next = prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
      setParam('material', next.join(','))
      return next
    })
  }

  const shapes = useMemo(() => Array.from(new Set(scopedItems.map((i) => i.shape).filter(Boolean))) as string[], [scopedItems])
  const materials = useMemo(() => Array.from(new Set(scopedItems.map((i) => i.material).filter(Boolean))).sort() as string[], [scopedItems])
  const hasDrawerFilters = Boolean(attributes && (shapes.length > 1 || materials.length > 1 || hasVolume))
  const hasTree = Boolean(tree && tree.length > 0)

  const sortOptions = useMemo(
    () => [
      ...(hasVolume
        ? [
            { value: 'volume' as Sort, label: 'Объём: по возрастанию' },
            { value: '-volume' as Sort, label: 'Объём: по убыванию' },
          ]
        : []),
      { value: 'price' as Sort, label: 'Сначала дешевле' },
      { value: '-price' as Sort, label: 'Сначала дороже' },
    ],
    [hasVolume],
  )
  const effectiveSort: Sort = (sort === 'volume' || sort === '-volume') && !hasVolume ? 'price' : sort
  const currentSortLabel = sortOptions.find((o) => o.value === effectiveSort)?.label ?? 'Сначала дешевле'

  const list = useMemo(() => {
    const words = norm(q).split(' ').filter(Boolean)
    const compact = norm(q).replace(/\s/g, '')
    const num = (s: string) => (s && Number.isFinite(Number(s.replace(',', '.'))) ? Number(s.replace(',', '.')) : null)
    const lo = num(vmin)
    const hi = num(vmax)
    const out = scopedItems.filter((i) => {
      if (words.length) {
        const sku = (i.sku ?? '').toLowerCase().replace(/[\s-]/g, '')
        if (!(compact && sku.includes(compact)) && !words.every((w) => norm(i.name).includes(w))) return false
      }
      if (attributes) {
        if (shapesPicked.length > 0 && (!i.shape || !shapesPicked.includes(i.shape))) return false
        if (materialsPicked.length > 0 && (!i.material || !materialsPicked.includes(i.material))) return false
        if (lo != null && (i.volume ?? -1) < lo) return false
        if (hi != null && (i.volume ?? Infinity) > hi) return false
      }
      return true
    })
    const cmp: Record<Sort, (a: CardItem, b: CardItem) => number> = {
      price: (a, b) => a.price - b.price,
      '-price': (a, b) => b.price - a.price,
      volume: (a, b) => (a.volume ?? Infinity) - (b.volume ?? Infinity),
      '-volume': (a, b) => (b.volume ?? -Infinity) - (a.volume ?? -Infinity),
    }
    return out.sort(cmp[effectiveSort])
  }, [scopedItems, q, shapesPicked, materialsPicked, vmin, vmax, effectiveSort, attributes])

  const hasVolActive = Boolean(vmin || vmax)
  const active = [shapesPicked.length > 0, materialsPicked.length > 0, hasVolActive].filter(Boolean).length

  const reset = () => {
    setShapesPicked([])
    setMaterialsPicked([])
    setVmin('')
    setVmax('')
    setParams({ shape: '', material: '', vmin: '', vmax: '' })
  }

  const subTitle = useMemo(() => {
    if (!subSlug) return 'Все товары'
    return subs?.find((s) => s.slug === subSlug)?.title ?? 'Все товары'
  }, [subSlug, subs])

  // На ПК подкатегории выбираются в левом дереве, поэтому в полосе быстрых фильтров оставляем только характеристики
  const quickChips = useMemo(() => {
    const chips: { key: Exclude<QuickSheet, null>; label: string; isActive: boolean }[] = []
    if (shapes.length > 1) chips.push({ key: 'shape', label: 'Форма', isActive: shapesPicked.length > 0 })
    if (hasVolume) chips.push({ key: 'volume', label: 'Объём', isActive: hasVolActive })
    if (materials.length > 1) chips.push({ key: 'material', label: 'Материал', isActive: materialsPicked.length > 0 })
    return chips.sort((a, b) => Number(b.isActive) - Number(a.isActive))
  }, [shapes.length, shapesPicked.length, hasVolume, hasVolActive, materials.length, materialsPicked.length])

  const pickSort = (v: Sort) => {
    setSort(v)
    setParam('sort', v === defaultSortKey ? '' : v)
    setSortOpen(false)
  }

  return (
    <div className="ux-cat-view">
      <Suspense fallback={null}>
        <QueryListener onChange={onQuery} />
      </Suspense>

      {!hideTitle && (
        <div className="ux-appbar plain ux-cat-appbar">
          <div className="wrap ux-appbar-in">
            <div className="ux-cat-head-stack">
              <Link
                href={backHref ?? '/catalog'}
                className="ux-back-link ux-cat-desktop-back"
                prefetch={false}
              >
                <Icon name="back" size={16} />
                <span>Каталог</span>
              </Link>
              <div className="ux-cat-title-wrap">
                <Link
                  href={backHref ?? '/catalog'}
                  className="ux-circle-btn ux-cat-mob-back"
                  aria-label="Назад в каталог"
                  prefetch={false}
                >
                  <Icon name="back" size={18} />
                </Link>
                <h1 className="ux-appbar-title left">{q ? q : title}</h1>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className={`wrap ux-cat-layout${hasTree ? ' has-sidebar' : ''}`}>
        {hasTree && tree && (
          <aside className="ux-cat-sidebar" aria-label="Категории каталога">
            <CatalogSidebarTree
              tree={tree}
              activeRootSlug={parentSlug ?? ''}
              activeSubSlug={subSlug}
              onPickSub={pickSub}
            />
          </aside>
        )}

        <div className="ux-cat-main">
          <div className="wrap ux-cat-controls">
          {/* Мобильная полоса подразделов чипами с горизонтальной прокруткой */}
          {hasSubs && subs && (
            <div className="ux-mob-subchips" role="tablist" aria-label="Подразделы">
              <button
                type="button"
                role="tab"
                aria-selected={!subSlug}
                className={`ux-mob-subchip${!subSlug ? ' active' : ''}`}
                onClick={() => pickSub('')}
              >
                Все
              </button>
              {subs.map((s) => {
                const on = subSlug === s.slug
                return (
                  <button
                    key={s.slug}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    className={`ux-mob-subchip${on ? ' active' : ''}`}
                    onClick={() => pickSub(s.slug)}
                  >
                    {s.title}
                  </button>
                )
              })}
            </div>
          )}

          {/* Тулбар: на телефоне [Фильтры | вид], на ПК [Фильтры + быстрые чипы | сортировка + вид] */}
          <div className="ux-toolbar">
            <button
              type="button"
              className="ux-tool-icon ux-view-toggle"
              onClick={toggleView}
              aria-label={view === 'cards' ? 'Переключить на список строками' : 'Переключить на сетку карточками'}
              title={view === 'cards' ? 'Списком' : 'Карточками'}
            >
              <Icon name={view === 'cards' ? 'grid' : 'menu'} size={19} />
            </button>

            <div className="ux-sort-anchor" ref={sortRef}>
              <button
                type="button"
                className={`ux-sort-trigger${sortOpen ? ' open' : ''}`}
                aria-haspopup="listbox"
                aria-expanded={sortOpen}
                onClick={() => {
                  setQuickSheet(null)
                  setSortOpen((v) => !v)
                }}
              >
                <span>{currentSortLabel}</span>
                <Icon name="chevDown" size={14} />
              </button>

              {sortOpen && (
                <div className="ux-desktop-popover ux-sort-pop" role="listbox" aria-label="Сортировка">
                  {sortOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={effectiveSort === opt.value}
                      className={`ux-pop-item${effectiveSort === opt.value ? ' on' : ''}`}
                      onClick={() => pickSort(opt.value)}
                    >
                      <span>{opt.label}</span>
                      {effectiveSort === opt.value && <Icon name="check" size={16} className="ux-pop-check" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              className={`ux-tool-icon ux-filter-trigger${active > 0 ? ' has-active' : ''}${hasDrawerFilters ? '' : ' ux-mobile-only-inline'}`}
              onClick={() => {
                setQuickSheet(null)
                setSortOpen(false)
                setFiltersOpen(true)
              }}
              aria-label="Открыть фильтры"
              aria-expanded={filtersOpen}
            >
              <Icon name="sliders" size={18} />
              <span className="ux-filter-label">Фильтры</span>
            </button>
          </div>

          {/* Быстрые чипы фильтров: на ПК — поповер прямо под чипом (на телефоне скрыты) */}
          {hasDrawerFilters && quickChips.length > 0 && (
            <div className="ux-quick-chips" ref={quickRef}>
              {quickChips.map((chip) => {
                const isOpen = quickSheet === chip.key
                return (
                  <div key={chip.key} className="ux-qchip-anchor">
                    <div className={`ux-qchip${chip.isActive ? ' active' : ''}${isOpen ? ' open' : ''}`}>
                      <button
                        type="button"
                        className="ux-qchip-main"
                        aria-expanded={isOpen}
                        onClick={() => {
                          setSortOpen(false)
                          setQuickSheet(isOpen ? null : chip.key)
                        }}
                      >
                        <span>{chip.label}</span>
                        {!chip.isActive && <Icon name="chevDown" size={13} />}
                      </button>
                      {chip.isActive && (
                        <button
                          type="button"
                          className="ux-qchip-x"
                          aria-label={`Сбросить фильтр ${chip.label}`}
                          onClick={() => clearChip(chip.key)}
                        >
                          <Icon name="close" size={13} />
                        </button>
                      )}
                    </div>

                    {isOpen && (
                      <div className="ux-desktop-popover ux-qchip-pop" role="dialog" aria-label={chip.label}>
                        <div className="ux-qpop-head">
                          <span>{chip.key === 'volume' ? 'Объём, литров' : chip.label}</span>
                          {((chip.key === 'shape' && shapesPicked.length > 0) ||
                            (chip.key === 'volume' && hasVolActive) ||
                            (chip.key === 'material' && materialsPicked.length > 0)) && (
                            <button
                              type="button"
                              className="ux-qpop-reset"
                              onClick={() => {
                                if (chip.key === 'shape') {
                                  setShapesPicked([])
                                  setParam('shape', '')
                                } else if (chip.key === 'volume') {
                                  setVmin('')
                                  setVmax('')
                                  setParams({ vmin: '', vmax: '' })
                                } else if (chip.key === 'material') {
                                  setMaterialsPicked([])
                                  setParam('material', '')
                                }
                              }}
                            >
                              Сбросить
                            </button>
                          )}
                        </div>

                        {chip.key === 'shape' && (
                          <div className="ux-filter-pills">
                            {shapes.map((s) => {
                              const on = shapesPicked.includes(s)
                              return (
                                <button
                                  key={s}
                                  type="button"
                                  className={`ux-fpill${on ? ' on' : ''}`}
                                  aria-pressed={on}
                                  onClick={() => toggleShape(s)}
                                >
                                  {SHAPES[s] ?? s}
                                </button>
                              )
                            })}
                          </div>
                        )}

                        {chip.key === 'volume' && (
                          <div className="ux-filter-range">
                            <label className="ux-range-field">
                              <span>От</span>
                              <input
                                className="ux-soft-input"
                                inputMode="decimal"
                                placeholder="0"
                                value={vmin}
                                onChange={(e) => updateVmin(e.target.value)}
                              />
                            </label>
                            <label className="ux-range-field">
                              <span>До</span>
                              <input
                                className="ux-soft-input"
                                inputMode="decimal"
                                placeholder="80"
                                value={vmax}
                                onChange={(e) => updateVmax(e.target.value)}
                              />
                            </label>
                          </div>
                        )}

                        {chip.key === 'material' && (
                          <div className="ux-filter-pills">
                            {materials.map((m) => {
                              const on = materialsPicked.includes(m)
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  className={`ux-fpill${on ? ' on' : ''}`}
                                  aria-pressed={on}
                                  onClick={() => toggleMaterial(m)}
                                >
                                  {m}
                                </button>
                              )
                            })}
                          </div>
                        )}

                        {chip.key === 'volume' && (
                          <button type="button" className="ux-primary-cta ux-qpop-done" onClick={() => setQuickSheet(null)}>
                            Показать
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
          </div>

          <div className="wrap ux-cat-body">

        {/* Мобильная шторка сортировки */}
        {sortOpen && (
          <div className="ux-sheet-backdrop mobile-only" onClick={() => setSortOpen(false)}>
            <div className="ux-bottom-sheet" role="dialog" aria-modal="true" aria-label="Сортировка" onClick={(e) => e.stopPropagation()}>
              <div className="ux-sheet-head">
                <h2>Сортировка</h2>
                <button type="button" className="ux-circle-btn" aria-label="Закрыть" onClick={() => setSortOpen(false)}>
                  <Icon name="close" size={18} />
                </button>
              </div>
              <div className="ux-sheet-actions">
                {sortOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`ux-sheet-action ux-sort-sheet-item${effectiveSort === opt.value ? ' on' : ''}`}
                    onClick={() => pickSort(opt.value)}
                  >
                    <span>{opt.label}</span>
                    {effectiveSort === opt.value && <Icon name="check" size={18} className="ux-pop-check" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Компактная нижняя шторка быстрого фильтра — только на телефоне (на ПК — поповер прямо под чипом) */}
        {shownQuick && (
          <div
            className="ux-sheet-backdrop mobile-only"
            data-closing={quickClosing || undefined}
            onClick={() => setQuickSheet(null)}
          >
            <div
              className="ux-bottom-sheet"
              role="dialog"
              aria-modal="true"
              aria-label={shownQuick === 'sub' ? title : shownQuick === 'shape' ? 'Форма' : shownQuick === 'volume' ? 'Объём' : 'Материал'}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="ux-sheet-head">
                <h2>{shownQuick === 'sub' ? title : shownQuick === 'shape' ? 'Форма' : shownQuick === 'volume' ? 'Объём, литров' : 'Материал'}</h2>
                <div className="ux-drawer-head-right">
                  {((shownQuick === 'shape' && shapesPicked.length > 0) ||
                    (shownQuick === 'volume' && hasVolActive) ||
                    (shownQuick === 'material' && materialsPicked.length > 0)) && (
                    <button
                      type="button"
                      className="ux-soft-pill-btn"
                      onClick={() => {
                        if (shownQuick === 'shape') {
                          setShapesPicked([])
                          setParam('shape', '')
                        } else if (shownQuick === 'volume') {
                          setVmin('')
                          setVmax('')
                          setParams({ vmin: '', vmax: '' })
                        } else if (shownQuick === 'material') {
                          setMaterialsPicked([])
                          setParam('material', '')
                        }
                      }}
                    >
                      Сбросить все
                    </button>
                  )}
                  <button
                    type="button"
                    className="ux-circle-btn"
                    aria-label="Закрыть"
                    onClick={() => setQuickSheet(null)}
                  >
                    <Icon name="close" size={18} />
                  </button>
                </div>
              </div>

              {shownQuick === 'sub' && subs && (
                <div className="ux-sheet-actions">
                  <button
                    type="button"
                    className={`ux-sheet-action ux-sort-sheet-item${!subSlug ? ' on' : ''}`}
                    onClick={() => pickSub('')}
                  >
                    <span>Все товары</span>
                    {!subSlug && <Icon name="check" size={18} className="ux-pop-check" />}
                  </button>
                  {subs.map((s) => (
                    <button
                      key={s.slug}
                      type="button"
                      className={`ux-sheet-action ux-sort-sheet-item${subSlug === s.slug ? ' on' : ''}`}
                      onClick={() => pickSub(s.slug)}
                    >
                      <span>{s.title}</span>
                      {subSlug === s.slug && <Icon name="check" size={18} className="ux-pop-check" />}
                    </button>
                  ))}
                </div>
              )}

              {shownQuick === 'shape' && (
                <div className="ux-filter-pills">
                  {shapes.map((s) => {
                    const on = shapesPicked.includes(s)
                    return (
                      <button
                        key={s}
                        type="button"
                        className={`ux-fpill${on ? ' on' : ''}`}
                        aria-pressed={on}
                        onClick={() => toggleShape(s)}
                      >
                        {SHAPES[s] ?? s}
                      </button>
                    )
                  })}
                </div>
              )}

              {shownQuick === 'volume' && (
                <div className="ux-filter-range">
                  <label className="ux-range-field">
                    <span>От</span>
                    <input
                      className="ux-soft-input"
                      inputMode="decimal"
                      placeholder="0"
                      value={vmin}
                      onChange={(e) => updateVmin(e.target.value)}
                    />
                  </label>
                  <label className="ux-range-field">
                    <span>До</span>
                    <input
                      className="ux-soft-input"
                      inputMode="decimal"
                      placeholder="80"
                      value={vmax}
                      onChange={(e) => updateVmax(e.target.value)}
                    />
                  </label>
                </div>
              )}

              {shownQuick === 'material' && (
                <div className="ux-filter-pills">
                  {materials.map((m) => {
                    const on = materialsPicked.includes(m)
                    return (
                      <button
                        key={m}
                        type="button"
                        className={`ux-fpill${on ? ' on' : ''}`}
                        aria-pressed={on}
                        onClick={() => toggleMaterial(m)}
                      >
                        {m}
                      </button>
                    )
                  })}
                </div>
              )}

              {shownQuick !== 'sub' && (
                <button type="button" className="ux-primary-cta" style={{ marginTop: 18 }} onClick={() => setQuickSheet(null)}>
                  Показать
                </button>
              )}
            </div>
          </div>
        )}

        {/* Полные фильтры: на телефоне полноэкранный лист (включая сортировку), на ПК — боковое меню */}
        {shownFilters && (
          <div className="ux-drawer-backdrop" data-closing={filtersClosing || undefined} onClick={() => setFiltersOpen(false)}>
            <div
              className="ux-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Фильтры"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="ux-drawer-head">
                <h2>Фильтры</h2>
                <div className="ux-drawer-head-right">
                  {active > 0 && (
                    <button type="button" className="ux-soft-pill-btn" onClick={reset}>
                      Сбросить
                    </button>
                  )}
                  <button
                    type="button"
                    className="ux-circle-btn"
                    aria-label="Закрыть фильтры"
                    onClick={() => setFiltersOpen(false)}
                  >
                    <Icon name="close" size={18} />
                  </button>
                </div>
              </div>

              <div className="ux-drawer-body">
                <section className="ux-filter-section ux-drawer-sort-mobile">
                  <h3>Сортировка</h3>
                  <div className="ux-filter-pills">
                    {sortOptions.map((opt) => {
                      const on = effectiveSort === opt.value
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          className={`ux-fpill${on ? ' on' : ''}`}
                          aria-pressed={on}
                          onClick={() => pickSort(opt.value)}
                        >
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>
                </section>

                {shapes.length > 1 && (
                  <section className="ux-filter-section">
                    <h3>Форма</h3>
                    <div className="ux-filter-pills">
                      {shapes.map((s) => {
                        const on = shapesPicked.includes(s)
                        return (
                          <button
                            key={s}
                            type="button"
                            className={`ux-fpill${on ? ' on' : ''}`}
                            aria-pressed={on}
                            onClick={() => toggleShape(s)}
                          >
                            {SHAPES[s] ?? s}
                          </button>
                        )
                      })}
                    </div>
                  </section>
                )}

                {hasVolume && (
                  <section className="ux-filter-section">
                    <h3>Объём, литров</h3>
                    <div className="ux-filter-range">
                      <label className="ux-range-field">
                        <span>От</span>
                        <input
                          className="ux-soft-input"
                          inputMode="decimal"
                          placeholder="0"
                          value={vmin}
                          onChange={(e) => updateVmin(e.target.value)}
                        />
                      </label>
                      <label className="ux-range-field">
                        <span>До</span>
                        <input
                          className="ux-soft-input"
                          inputMode="decimal"
                          placeholder="80"
                          value={vmax}
                          onChange={(e) => updateVmax(e.target.value)}
                        />
                      </label>
                    </div>
                  </section>
                )}

                {materials.length > 1 && (
                  <section className="ux-filter-section">
                    <h3>Материал</h3>
                    <div className="ux-filter-pills">
                      {materials.map((m) => {
                        const on = materialsPicked.includes(m)
                        return (
                          <button
                            key={m}
                            type="button"
                            className={`ux-fpill${on ? ' on' : ''}`}
                            aria-pressed={on}
                            onClick={() => toggleMaterial(m)}
                          >
                            {m}
                          </button>
                        )
                      })}
                    </div>
                  </section>
                )}
              </div>

              <div className="ux-drawer-foot">
                <button type="button" className="ux-primary-cta" onClick={() => setFiltersOpen(false)}>
                  Показать
                </button>
              </div>
            </div>
          </div>
        )}

        {list.length > 0 ? (
          <div className="ux-sheet-card ux-cat-products-sheet">
            {view === 'list' ? (
              <ProductRows items={list.slice(0, limit)} columnSource={list} />
            ) : (
              <div className={`grid cols-${cols} pgrid ux-pgrid`}>
                {list.slice(0, limit).map((p, i) => (
                  <ProductCard key={p.slug} p={p} eager={i < 2} />
                ))}
              </div>
            )}

            <InfiniteSentinel
              hasMore={list.length > limit}
              count={Math.min(limit, list.length)}
              onMore={() => setLimit((l) => l + PAGE)}
            />
          </div>
        ) : (
          <div className="ux-sheet-card ux-empty-block centered">
            <div className="ux-empty-icon" aria-hidden="true">
              <Icon name="search" size={28} />
            </div>
            <h2 className="ux-empty-title">Ничего не нашлось</h2>
            <div className="ux-empty-actions">
              {active > 0 ? (
                <button type="button" className="ux-primary-cta" onClick={reset}>
                  Сбросить фильтры
                </button>
              ) : (
                <button type="button" className="ux-primary-cta" onClick={openCatalogOverlay}>
                  Открыть каталог
                </button>
              )}
            </div>
          </div>
        )}
          </div>
        </div>
      </div>
    </div>
  )
}

function CatalogSidebarTree({
  tree,
  activeRootSlug,
  activeSubSlug,
  onPickSub,
}: {
  tree: CatalogTreeNode[]
  activeRootSlug: string
  activeSubSlug: string
  onPickSub: (slug: string) => void
}) {
  const [openSlugs, setOpenSlugs] = useState<string[]>(() => (activeRootSlug ? [activeRootSlug] : []))

  useEffect(() => {
    if (!activeRootSlug) return
    setOpenSlugs((prev) => (prev.includes(activeRootSlug) ? prev : [...prev, activeRootSlug]))
  }, [activeRootSlug])

  const toggle = (slug: string) => {
    setOpenSlugs((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]))
  }

  return (
    <nav className="ux-tree" aria-label="Разделы каталога">
      <ul className="ux-tree-list">
        {tree.map((node) => {
          const hasChildren = node.children.length > 0
          const isOpen = openSlugs.includes(node.slug)
          const isActiveRoot = node.slug === activeRootSlug
          const isRootSelected = isActiveRoot && !activeSubSlug
          const isBranchActive = isActiveRoot && Boolean(activeSubSlug)
          const meta = categoryMeta(node.slug)

          return (
            <li key={node.slug} className={`ux-tree-node${isBranchActive ? ' is-branch' : ''}`}>
              <div className={`ux-tree-row${isRootSelected ? ' is-active' : ''}${isBranchActive ? ' is-branch' : ''}`}>
                <Link
                  href={`/catalog/${node.slug}`}
                  className="ux-tree-link"
                  aria-current={isRootSelected ? 'page' : undefined}
                  prefetch={false}
                  onClick={(e) => {
                    if (isActiveRoot && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault()
                      if (hasChildren && !isOpen) toggle(node.slug)
                      onPickSub('')
                    }
                  }}
                >
                  <span className="ux-tree-ic" style={{ background: meta.bg, color: meta.fg }} aria-hidden="true">
                    <Icon name={meta.icon} size={15} />
                  </span>
                  <span className="ux-tree-label">{node.title}</span>
                </Link>

                {hasChildren && (
                  <button
                    type="button"
                    className="ux-tree-toggle"
                    aria-expanded={isOpen}
                    aria-controls={`ux-tree-sub-${node.slug}`}
                    aria-label={`${isOpen ? 'Свернуть' : 'Раскрыть'} ${node.title}`}
                    onClick={() => toggle(node.slug)}
                  >
                    <Icon name="chev" size={14} />
                  </button>
                )}
              </div>

              {hasChildren && (
                <div className="ux-tree-acc" data-open={isOpen ? 'true' : 'false'}>
                  <div className="ux-tree-acc-inner" inert={!isOpen}>
                    <ul className="ux-tree-children" id={`ux-tree-sub-${node.slug}`}>
                      {node.children.map((child) => {
                        const isActiveSub = isActiveRoot && activeSubSlug === child.slug
                        return (
                          <li key={child.slug}>
                            <Link
                              href={`/catalog/${child.slug}`}
                              className={`ux-tree-sublink${isActiveSub ? ' is-active' : ''}`}
                              aria-current={isActiveSub ? 'page' : undefined}
                              prefetch={false}
                              onClick={(e) => {
                                if (isActiveRoot && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                  e.preventDefault()
                                  onPickSub(child.slug)
                                }
                              }}
                            >
                              <span className="ux-tree-label">{child.title}</span>
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function QueryListener({ onChange }: { onChange: () => void }) {
  const params = useSearchParams()
  const key = params.toString()
  useEffect(() => {
    onChange()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return null
}

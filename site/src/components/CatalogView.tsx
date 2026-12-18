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
import { openSearchOverlay } from './SearchOverlay'

const PAGE = 24
const SHAPES: Record<string, string> = { round: 'Круглые', square: 'Квадратные', tall: 'Высокие' }
type Sort = 'popular' | 'price' | '-price' | 'volume' | 'name'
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

/**
 * Экран подкатегорий:
 * - на телефоне: чистый список подразделов с переходом (по UX);
 * - на ПК (>= 761px): сразу открываем товары раздела с чипами подразделов сверху, без лишнего промежуточного экрана.
 */
export function CatalogCategoryBranch({
  slug,
  title,
  totalCount,
  subs,
  items,
}: {
  slug: string
  title: string
  totalCount: number
  subs: SubcatLink[]
  items: CardItem[]
}) {
  const params = useSearchParams()
  const showAll = params.get('all') === '1'

  if (showAll) {
    return (
      <CatalogView
        items={items}
        title={title}
        backHref={`/catalog/${slug}`}
        subs={subs}
        parentSlug={slug}
        parentTitle={title}
        parentCount={totalCount}
        activeSubSlug={null}
      />
    )
  }

  return (
    <>
      <div className="ux-subcat-shell ux-branch-mobile">
        <div className="ux-appbar">
          <div className="wrap ux-appbar-in">
            <Link className="ux-circle-btn" href="/catalog" aria-label="Назад в каталог">
              <Icon name="back" size={19} />
            </Link>
            <h1 className="ux-appbar-title">{title}</h1>
            <button
              type="button"
              className="ux-circle-btn"
              aria-label="Поиск"
              onClick={() => openSearchOverlay('')}
            >
              <Icon name="search" size={18} />
            </button>
          </div>
        </div>

        <div className="wrap ux-subcat-screen ux-sheet-stack">
          <ul className="ux-sheet-card ux-subcat-list">
            {subs.map((c) => (
              <li key={c.slug}>
                <Link className="ux-subcat-row" href={`/catalog/${c.slug}`} prefetch={false}>
                  <span className="ux-subcat-name">{c.title}</span>
                  <span className="ux-subcat-right">
                    <Icon name="chev" size={16} className="ux-cat-row-chev" />
                  </span>
                </Link>
              </li>
            ))}
            <li>
              <Link className="ux-subcat-row ux-subcat-all" href={`/catalog/${slug}?all=1`} prefetch={false}>
                <span className="ux-subcat-name">Все товары раздела</span>
                <span className="ux-subcat-right">
                  <Icon name="chev" size={16} className="ux-cat-row-chev" />
                </span>
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="ux-branch-desktop">
        <CatalogView
          items={items}
          title={title}
          backHref="/catalog"
          subs={subs}
          parentSlug={slug}
          parentTitle={title}
          parentCount={totalCount}
          activeSubSlug={null}
        />
      </div>
    </>
  )
}

/**
 * Страница товаров категории:
 * - На телефоне: тулбар [вид | сортировка | фильтры] + чипы быстрых фильтров со шторками снизу.
 * - На ПК: аккуратная панель сверху — «Фильтры» (оверлей слева), быстрые фильтры (поповеры под чипами),
 *   справа сортировка (поповер) и переключение вида. Подкатегории отображаются сразу полосой чипов.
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
  const defaultSortKey: Sort = hasVolume ? 'volume' : 'popular'
  const [sort, setSort] = useState<Sort>(defaultSortKey)
  const [limit, setLimit] = useState(PAGE)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [quickSheet, setQuickSheet] = useState<QuickSheet>(null)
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
    setSort((p.get('sort') as Sort) || defaultSortKey)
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
  const hasFilters = attributes && (hasSubs || shapes.length > 1 || materials.length > 1 || hasVolume)

  const sortOptions = useMemo(
    () => [
      ...(hasVolume ? [{ value: 'volume' as Sort, label: 'По объёму' }] : []),
      { value: 'popular' as Sort, label: orderLabel },
      { value: 'price' as Sort, label: 'Сначала дешевле' },
      { value: '-price' as Sort, label: 'Сначала дороже' },
      { value: 'name' as Sort, label: 'По названию' },
    ],
    [hasVolume, orderLabel],
  )
  const effectiveSort: Sort = sort === 'volume' && !hasVolume ? 'popular' : sort
  const currentSortLabel = sortOptions.find((o) => o.value === effectiveSort)?.label ?? orderLabel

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
      popular: (a, b) => a.rank - b.rank,
      price: (a, b) => a.price - b.price,
      '-price': (a, b) => b.price - a.price,
      volume: (a, b) => (a.volume ?? Infinity) - (b.volume ?? Infinity),
      name: (a, b) => a.name.localeCompare(b.name, 'ru'),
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

  // Сначала одиночный фильтр вида (если есть), затем быстрые чипы характеристик
  const quickChips = useMemo(() => {
    const chips: { key: Exclude<QuickSheet, null>; label: string; isActive: boolean }[] = []
    if (shapes.length > 1) chips.push({ key: 'shape', label: 'Форма', isActive: shapesPicked.length > 0 })
    if (hasVolume) chips.push({ key: 'volume', label: 'Объём', isActive: hasVolActive })
    if (materials.length > 1) chips.push({ key: 'material', label: 'Материал', isActive: materialsPicked.length > 0 })
    const sorted = chips.sort((a, b) => Number(b.isActive) - Number(a.isActive))
    if (hasSubs) {
      return [{ key: 'sub' as const, label: subTitle, isActive: Boolean(subSlug) }, ...sorted]
    }
    return sorted
  }, [hasSubs, subTitle, subSlug, shapes.length, shapesPicked.length, hasVolume, hasVolActive, materials.length, materialsPicked.length])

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

      <div className="ux-cat-top-sheet">
        {!hideTitle && (
          <div className="ux-appbar plain">
            <div className="wrap ux-appbar-in">
              <div className="ux-cat-title-wrap">
                <h1 className="ux-appbar-title left">{q ? q : title}</h1>
              </div>
              <button
                type="button"
                className="ux-circle-btn ux-mobile-search-btn"
                aria-label="Поиск"
                onClick={() => openSearchOverlay(q)}
              >
                <Icon name="search" size={18} />
              </button>
            </div>
          </div>
        )}

        <div className="wrap ux-cat-controls">
          {/* Тулбар: на телефоне [вид | сортировка | фильтры], на ПК перестраивается в единую аккуратную строку */}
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

            {hasFilters ? (
              <button
                type="button"
                className={`ux-tool-icon ux-filter-trigger${active > 0 ? ' has-active' : ''}`}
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
                {active > 0 && <span className="ux-filter-dot">{active}</span>}
              </button>
            ) : (
              <span className="ux-tool-spacer ux-filter-spacer" aria-hidden="true" />
            )}
          </div>

          {/* Быстрые чипы фильтров: на телефоне открывают нижнюю шторку, на ПК — поповер прямо под чипом */}
          {hasFilters && quickChips.length > 0 && (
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
                      chip.key === 'sub' && subs ? (
                        <div className="ux-desktop-popover ux-sub-pop" role="listbox" aria-label={title}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={!subSlug}
                            className={`ux-pop-item${!subSlug ? ' on' : ''}`}
                            onClick={() => pickSub('')}
                          >
                            <span>Все товары</span>
                            {!subSlug && <Icon name="check" size={16} className="ux-pop-check" />}
                          </button>
                          {subs.map((s) => (
                            <button
                              key={s.slug}
                              type="button"
                              role="option"
                              aria-selected={subSlug === s.slug}
                              className={`ux-pop-item${subSlug === s.slug ? ' on' : ''}`}
                              onClick={() => pickSub(s.slug)}
                            >
                              <span>{s.title}</span>
                              {subSlug === s.slug && <Icon name="check" size={16} className="ux-pop-check" />}
                            </button>
                          ))}
                        </div>
                      ) : (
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
                      )
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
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
        {quickSheet && (
          <div className="ux-sheet-backdrop mobile-only" onClick={() => setQuickSheet(null)}>
            <div
              className="ux-bottom-sheet"
              role="dialog"
              aria-modal="true"
              aria-label={quickSheet === 'sub' ? title : quickSheet === 'shape' ? 'Форма' : quickSheet === 'volume' ? 'Объём' : 'Материал'}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="ux-sheet-head">
                <h2>{quickSheet === 'sub' ? title : quickSheet === 'shape' ? 'Форма' : quickSheet === 'volume' ? 'Объём, литров' : 'Материал'}</h2>
                <div className="ux-drawer-head-right">
                  {((quickSheet === 'shape' && shapesPicked.length > 0) ||
                    (quickSheet === 'volume' && hasVolActive) ||
                    (quickSheet === 'material' && materialsPicked.length > 0)) && (
                    <button
                      type="button"
                      className="ux-soft-pill-btn"
                      onClick={() => {
                        if (quickSheet === 'shape') {
                          setShapesPicked([])
                          setParam('shape', '')
                        } else if (quickSheet === 'volume') {
                          setVmin('')
                          setVmax('')
                          setParams({ vmin: '', vmax: '' })
                        } else if (quickSheet === 'material') {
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

              {quickSheet === 'sub' && subs && (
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

              {quickSheet === 'shape' && (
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

              {quickSheet === 'volume' && (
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

              {quickSheet === 'material' && (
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

              {quickSheet !== 'sub' && (
                <button type="button" className="ux-primary-cta" style={{ marginTop: 18 }} onClick={() => setQuickSheet(null)}>
                  Показать
                </button>
              )}
            </div>
          </div>
        )}

        {/* Полные фильтры: на телефоне полноэкранный лист, на ПК — боковое меню */}
        {hasFilters && filtersOpen && (
          <div className="ux-drawer-backdrop" onClick={() => setFiltersOpen(false)}>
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
                {hasSubs && subs && (
                  <section className="ux-filter-section">
                    <h3>{title}</h3>
                    <div className="ux-filter-pills">
                      <button
                        type="button"
                        className={`ux-fpill${!subSlug ? ' on' : ''}`}
                        aria-pressed={!subSlug}
                        onClick={() => pickSub('')}
                      >
                        Все товары
                      </button>
                      {subs.map((s) => {
                        const on = subSlug === s.slug
                        return (
                          <button
                            key={s.slug}
                            type="button"
                            className={`ux-fpill${on ? ' on' : ''}`}
                            aria-pressed={on}
                            onClick={() => pickSub(s.slug)}
                          >
                            {s.title}
                          </button>
                        )
                      })}
                    </div>
                  </section>
                )}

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

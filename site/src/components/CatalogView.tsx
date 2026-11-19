'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useMemo, useState } from 'react'
import type { CardItem } from '@/lib/card'
import { Icon } from './Icon'
import { ProductCard } from './ProductCard'
import { ProductRows } from './ProductRows'
import { RequestForm } from './RequestForm'
import { Select } from './Select'

const PAGE = 24
const SHAPES: Record<string, string> = { round: 'Круглые', square: 'Квадратные', tall: 'Высокие' }
type Sort = 'popular' | 'price' | '-price' | 'volume' | 'name'
type View = 'cards' | 'list'
const VIEW_KEY = 'amina-catalog-view'
const readView = (): View => {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'cards'
  } catch {
    return 'cards'
  }
}
const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[\s,.()«»"-]+/g, ' ').trim()

/**
 * Фильтры и сортировка — в браузере по уже загруженному списку, без запросов к серверу:
 * ответ мгновенный даже на слабом телефоне. Первые 24 карточки приходят готовой разметкой.
 */
export function CatalogView({
  items,
  title,
  description,
  hideTitle = false,
  orderLabel = 'Сначала ходовые',
  attributes = true,
}: {
  items: CardItem[]
  title: string
  description?: string
  hideTitle?: boolean
  /** Подпись порядка по умолчанию: в подборке — порядок, который задал маркетолог */
  orderLabel?: string
  /** Фильтры и сортировка по признакам товара (форма, материал, объём). В подборке товары разных видов — их нет */
  attributes?: boolean
}) {
  const [q, setQ] = useState('')
  const [shape, setShape] = useState('')
  const [material, setMaterial] = useState('')
  const [vmin, setVmin] = useState('')
  const [vmax, setVmax] = useState('')
  const hasVolume = attributes && items.some((i) => i.volume)
  // По умолчанию — по объёму, от мелких к крупным: так клиент сразу находит свой размер (просьба Павла 16.11).
  // В подборке и в разделах без объёма — порядок маркетолога или ходовые
  const defaultSortKey: Sort = hasVolume ? 'volume' : 'popular'
  const [sort, setSort] = useState<Sort>(defaultSortKey)
  const [limit, setLimit] = useState(PAGE)
  const [open, setOpen] = useState(false)
  const [view, setViewState] = useState<View>('cards')
  useEffect(() => setViewState(readView()), [])
  const setView = (v: View) => {
    setViewState(v)
    try {
      localStorage.setItem(VIEW_KEY, v)
    } catch {}
  }

  // Параметры из адреса: поиск из шапки, ссылки с фильтрами, кнопка «назад»
  const onQuery = (p: URLSearchParams) => {
    setQ(p.get('q') ?? '')
    setShape(p.get('shape') ?? '')
    setMaterial(p.get('material') ?? '')
    setSort((p.get('sort') as Sort) || defaultSortKey)
    setLimit(PAGE)
  }

  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(location.search)
    if (v) p.set(k, v)
    else p.delete(k)
    history.replaceState(null, '', `${location.pathname}${p.size ? `?${p}` : ''}`)
  }

  const shapes = useMemo(() => Array.from(new Set(items.map((i) => i.shape).filter(Boolean))) as string[], [items])
  // Материал показываем, только если в разделе есть и формованные, и литые
  const materials = useMemo(() => Array.from(new Set(items.map((i) => i.material).filter(Boolean))).sort() as string[], [items])
  // Галочка нужна, только если в разделе есть и товары с ценой, и без неё
  // Панель фильтров — только когда есть что выбирать
  const hasFilters = attributes && (shapes.length > 1 || materials.length > 1 || hasVolume)

  const list = useMemo(() => {
    const words = norm(q).split(' ').filter(Boolean)
    const compact = norm(q).replace(/\s/g, '')
    const num = (s: string) => (s && Number.isFinite(Number(s.replace(',', '.'))) ? Number(s.replace(',', '.')) : null)
    const lo = num(vmin)
    const hi = num(vmax)
    const out = items.filter((i) => {
      if (words.length) {
        const sku = (i.sku ?? '').toLowerCase().replace(/[\s-]/g, '')
        if (!(compact && sku.includes(compact)) && !words.every((w) => norm(i.name).includes(w))) return false
      }
      if (attributes) {
        if (shape && i.shape !== shape) return false
        if (material && i.material !== material) return false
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
    return out.sort(cmp[sort === 'volume' && !hasVolume ? 'popular' : sort])
  }, [items, q, shape, material, vmin, vmax, sort, attributes, hasVolume])

  const active = [shape, material, vmin, vmax].filter(Boolean).length
  const reset = () => {
    setShape('')
    setMaterial('')
    setVmin('')
    setVmax('')
    setParam('shape', '')
    setParam('material', '')
  }

  return (
    <div className="catalog-main">
      <Suspense fallback={null}>
        <QueryListener onChange={onQuery} />
      </Suspense>
      {!hideTitle && (
        <div className="section-head" style={{ marginBottom: 12 }}>
          <div>
            <h1 className="page-title">{q ? `Поиск: «${q}»` : title}</h1>
            {description && !q && <p className="muted cat-lead">{description}</p>}
          </div>
        </div>
      )}
      <div className="toolbar">
        {hasFilters && (
          <button type="button" className="btn btn-ghost btn-sm filters-toggle" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
            <Icon name="filter" size={15} /> Фильтры{active ? ` · ${active}` : ''}
          </button>
        )}
        <span className="small muted found">
          Найдено: <b className="mono">{list.length}</b>
        </span>
        {q && (
          <button
            type="button"
            className="chip chip-btn"
            onClick={() => {
              setQ('')
              setParam('q', '')
            }}
          >
            «{q}» <Icon name="close" size={11} />
          </button>
        )}
        <span className="spacer" />
        <Select
          size="sm"
          aria-label="Сортировка"
          value={sort === 'volume' && !hasVolume ? 'popular' : sort}
          onChange={(v) => {
            setSort(v as Sort)
            setParam('sort', v === defaultSortKey ? '' : v)
          }}
          options={[
            ...(hasVolume ? [{ value: 'volume', label: 'По объёму' }] : []),
            { value: 'popular', label: orderLabel },
            { value: 'price', label: 'Сначала дешевле' },
            { value: '-price', label: 'Сначала дороже' },
            { value: 'name', label: 'По названию' },
          ]}
        />
        <div className="seg seg-sm view-toggle" role="group" aria-label="Вид каталога">
          <button type="button" aria-pressed={view === 'cards'} onClick={() => setView('cards')} title="Карточками">
            <Icon name="grid" size={15} />
            <span className="hide-sm">Карточки</span>
          </button>
          <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')} title="Списком">
            <Icon name="list" size={15} />
            <span className="hide-sm">Список</span>
          </button>
        </div>
      </div>

      {hasFilters && (
        // Обёртка для плавного раскрытия на телефоне (высота 0fr ↔ 1fr); на компьютере панель открыта всегда
        <div className="filters-slide" data-open={open}>
          <div className="filters-slide-in">
        <div className="filters-inline">
          {/* Кнопки — переключатели: повторное нажатие снимает выбор, без отдельной «любой» */}
          {shapes.length > 1 && (
            <div className="fgroup">
              <span className="small muted">Форма</span>
              <div className="seg seg-sm" role="group" aria-label="Форма">
                {shapes.map((s) => (
                  <button key={s} type="button" aria-pressed={shape === s} onClick={() => { const v = shape === s ? '' : s; setShape(v); setParam('shape', v) }}>
                    {SHAPES[s] ?? s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {materials.length > 1 && (
            <div className="fgroup">
              <span className="small muted">Материал</span>
              <div className="seg seg-sm" role="group" aria-label="Материал">
                {materials.map((m) => (
                  <button key={m} type="button" aria-pressed={material === m} onClick={() => { const v = material === m ? '' : m; setMaterial(v); setParam('material', v) }}>
                    {m}
                  </button>
                ))}
              </div>
            </div>
          )}
          {hasVolume && (
            <div className="range" aria-label="Объём, л">
              <span className="small muted">Объём, л</span>
              <input aria-label="Объём от" inputMode="decimal" placeholder="от" value={vmin} onChange={(e) => setVmin(e.target.value)} />
              <span>–</span>
              <input aria-label="Объём до" inputMode="decimal" placeholder="до" value={vmax} onChange={(e) => setVmax(e.target.value)} />
            </div>
          )}
          {active > 0 && (
            <button type="button" className="link-btn" onClick={reset}>
              Сбросить
            </button>
          )}
        </div>
          </div>
        </div>
      )}

      {list.length ? (
        view === 'list' ? (
          <ProductRows items={list.slice(0, limit)} />
        ) : (
          <div className="grid cols-3 pgrid">
            {list.slice(0, limit).map((p, i) => (
              <ProductCard key={p.slug} p={p} eager={i < 2} />
            ))}
          </div>
        )
      ) : (
        <div className="panel empty">
          <h3>Ничего не нашлось</h3>
          <p className="muted">Попробуйте убрать фильтры или поискать по названию</p>
          <p>
            <b>Не нашли нужное?</b> Оставьте заявку, и менеджер поможет подобрать товар или аналог
          </p>
          <div className="empty-form">
            <RequestForm kind="pick" subject={q ? `Подбор товара: «${q}»` : 'Подбор товара'} messageLabel="Что ищете: товар, размер, количество" submitLabel="Оставить заявку" />
          </div>
        </div>
      )}
      {list.length > limit && (
        <div className="more">
          <button type="button" className="btn btn-ghost btn-lg" onClick={() => setLimit((l) => l + PAGE)}>
            Показать ещё {Math.min(PAGE, list.length - limit)}
                {list.length - limit > PAGE && <span className="dim"> · осталось {list.length - limit}</span>}
          </button>
        </div>
      )}
    </div>
  )
}

function QueryListener({ onChange }: { onChange: (p: URLSearchParams) => void }) {
  const params = useSearchParams()
  const key = params.toString()
  useEffect(() => {
    onChange(new URLSearchParams(key))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return null
}

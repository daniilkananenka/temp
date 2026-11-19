'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { cardFromIndex, type CardItem } from '@/lib/card'
import { SEARCH_EVENT, searchIndex, useCatalogIndex } from '@/lib/client/catalog-index'
import { Icon } from './Icon'
import { ProductCard } from './ProductCard'
import { RequestForm } from './RequestForm'
import { Select } from './Select'

const PAGE = 24
const POPULAR = ['кассета', 'горшок литой', 'агроткань', 'субстрат', 'осмокот', 'кашпо']
type Sort = 'relevance' | 'price' | '-price' | 'name'
type Sections = Record<string, { title: string; top: string }>

const plural = (n: number, one: string, few: string, many: string) =>
  n % 10 === 1 && n % 100 !== 11 ? one : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? few : many

/**
 * Выдача поиска по всему каталогу. Как в больших магазинах: запрос и число найденного в заголовке,
 * разделы, где нашлись товары (чтобы сузить выдачу или перейти в раздел), сортировка по релевантности.
 * Фильтров формы и объёма нет: в выдаче товары разных разделов, общих характеристик у них нет.
 */
export function SearchResults({ sections }: { sections: Sections }) {
  const params = useSearchParams()
  const q = (params.get('q') ?? '').trim()
  const idx = useCatalogIndex()
  const [section, setSection] = useState('')
  const [sort, setSort] = useState<Sort>('relevance')
  const [limit, setLimit] = useState(PAGE)

  // Новый запрос — сбрасываем раздел, сортировку и страницу; строку поиска в шапке заполняем запросом
  useEffect(() => {
    setSection('')
    setSort('relevance')
    setLimit(PAGE)
    window.dispatchEvent(new CustomEvent(SEARCH_EVENT, { detail: q }))
    document.title = q ? `«${q}» — поиск · Amina` : 'Поиск по каталогу · Amina'
  }, [q])

  const found = useMemo(() => (idx && q ? searchIndex(idx, q, Infinity) : []), [idx, q])

  // Разделы, где нашлись товары, — по убыванию числа находок
  const facets = useMemo(() => {
    const m = new Map<string, number>()
    for (const it of found) m.set(it.g, (m.get(it.g) ?? 0) + 1)
    return Array.from(m, ([slug, n]) => ({ slug, n, ...(sections[slug] ?? { title: slug, top: '' }) })).sort((a, b) => b.n - a.n)
  }, [found, sections])

  const list = useMemo(() => {
    const cards: CardItem[] = found.filter((it) => !section || it.g === section).map(cardFromIndex)
    if (sort === 'price') cards.sort((a, b) => a.price - b.price)
    if (sort === '-price') cards.sort((a, b) => b.price - a.price)
    if (sort === 'name') cards.sort((a, b) => a.name.localeCompare(b.name, 'ru'))
    return cards
  }, [found, section, sort])

  const current = facets.find((f) => f.slug === section)

  return (
    <div className="wrap search-page wide-list">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        <Link href="/catalog">Каталог</Link>
        <span>/</span>
        <span>Поиск</span>
      </nav>

      {!q ? (
        <div className="search-head">
          <h1 className="page-title">Поиск по каталогу</h1>
          <p className="muted">Введите в строке поиска вверху, что ищете. Например:</p>
          <Popular />
        </div>
      ) : (
        <>
          <div className="search-head">
            <span className="eyebrow">Результаты поиска</span>
            <h1 className="page-title">«{q}»</h1>
            <p className="muted">
              {!idx
                ? 'Ищем…'
                : found.length
                  ? `Нашли ${found.length} ${plural(found.length, 'товар', 'товара', 'товаров')} в ${facets.length} ${plural(facets.length, 'разделе', 'разделах', 'разделах')}`
                  : 'Ничего не нашлось'}
            </p>
          </div>

          {facets.length > 1 && (
            <div className="search-facets" role="group" aria-label="Разделы">
              <button type="button" className="chip chip-btn" aria-pressed={!section} onClick={() => (setSection(''), setLimit(PAGE))}>
                Все разделы · {found.length}
              </button>
              {facets.map((f) => (
                <button key={f.slug} type="button" className="chip chip-btn" aria-pressed={section === f.slug} title={f.top} onClick={() => (setSection(f.slug), setLimit(PAGE))}>
                  {f.title} · {f.n}
                </button>
              ))}
            </div>
          )}

          {found.length > 0 && (
            <div className="toolbar search-toolbar">
              {/* Слева — только то, чего не видно по кнопкам выше: выбранный раздел и переход в него целиком */}
              {current && (
                <span className="small muted">
                  Показаны товары из раздела «{current.title}» ·{' '}
                  <Link className="link" href={`/catalog/${current.slug}`} prefetch={false}>
                    открыть весь раздел
                  </Link>
                </span>
              )}
              <span className="spacer" />
              <Select
                size="sm"
                aria-label="Сортировка"
                value={sort}
                onChange={(v) => setSort(v as Sort)}
                options={[
                  { value: 'relevance', label: 'По релевантности' },
                  { value: 'price', label: 'Сначала дешевле' },
                  { value: '-price', label: 'Сначала дороже' },
                  { value: 'name', label: 'По названию' },
                ]}
              />
            </div>
          )}

          {list.length > 0 && (
            <div className="grid pgrid">
              {list.slice(0, limit).map((p, i) => (
                <ProductCard key={p.slug} p={p} eager={i < 2} />
              ))}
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

          {idx && found.length === 0 && (
            <div className="panel search-empty">
              <div className="stack">
                <h2 className="h3">По запросу «{q}» ничего не нашлось</h2>
                <p className="muted">Проверьте написание или сократите запрос до одного слова. Часто ищут:</p>
                <Popular />
                <Link className="link" href="/catalog">
                  Открыть каталог <Icon name="chev" size={12} />
                </Link>
              </div>
              <div>
                <p>
                  <b>Не нашли нужное?</b> Оставьте заявку — менеджер подберёт товар или аналог
                </p>
                <RequestForm kind="pick" subject={`Подбор товара: «${q}»`} messageLabel="Что ищете: товар, размер, количество" submitLabel="Оставить заявку" />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function Popular() {
  return (
    <div className="row chips-row">
      {POPULAR.map((p) => (
        <Link key={p} className="chip chip-btn" href={`/search?q=${encodeURIComponent(p)}`} prefetch={false}>
          {p}
        </Link>
      ))}
    </div>
  )
}

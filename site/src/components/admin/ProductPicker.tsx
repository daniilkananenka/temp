'use client'

import { useMemo, useState } from 'react'
import type { SectionItems } from '@/lib/cms-links'
import { searchIndex, useCatalogIndex } from '@/lib/client/catalog-index'
import { formatMoney } from '@/lib/pricing'
import { Icon } from '../Icon'
import { useSortable } from './sortable'
import { Select } from '../Select'

/**
 * Товары подборки: поиск по названию и артикулу, «добавить все найденные», раздел каталога целиком;
 * ниже — список в порядке показа на сайте, порядок меняется перетаскиванием за ручку.
 */
export function ProductPicker({ items, sections, onChange }: { items: string[]; sections: SectionItems; onChange: (items: string[]) => void }) {
  const idx = useCatalogIndex()
  const [q, setQ] = useState('')
  const has = useMemo(() => new Set(items), [items])
  const results = useMemo(() => (idx && q.trim().length >= 2 ? searchIndex(idx, q, 40) : []), [idx, q])
  const fresh = results.filter((r) => !has.has(r.s))

  const add = (slugs: string[]) => onChange([...items, ...slugs.filter((s) => !has.has(s))])
  const sort = useSortable(items, onChange)

  return (
    <div className="adm-picker">
      <div className="adm-picker-bar">
        <div className="adm-search">
          <Icon name="search" size={15} />
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Найти товар: кассета, агроткань, IC35B" aria-label="Найти товар" />
        </div>
        <Select
          value=""
          placeholder="+ Раздел целиком…"
          aria-label="Добавить раздел каталога целиком"
          onChange={(v) => {
            const s = sections.find((x) => x.slug === v)
            if (s) add(s.items)
          }}
          options={sections.map((s) => ({ value: s.slug, label: s.title, meta: String(s.items.length) }))}
        />
      </div>

      {q.trim().length >= 2 && (
        <div className="adm-results">
          <div className="adm-results-head">
            <span className="small muted">{results.length ? `Найдено: ${results.length}` : idx ? 'Ничего не нашлось' : 'Загружаем каталог…'}</span>
            {fresh.length > 1 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => add(fresh.map((r) => r.s))}>
                <Icon name="plus" size={13} /> Добавить все · {fresh.length}
              </button>
            )}
          </div>
          <ul>
            {results.map((r) => (
              <li key={r.s}>
                <Thumb img={r.i} />
                <span className="adm-item-name">
                  {r.n}
                  <span className="mono dim small">{r.k}</span>
                </span>
                <span className="mono small">{formatMoney(r.p)}</span>
                {has.has(r.s) ? (
                  <span className="small good adm-added">
                    <Icon name="check" size={13} /> в подборке
                  </span>
                ) : (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => add([r.s])}>
                    <Icon name="plus" size={13} /> Добавить
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {items.length === 0 ? (
        <p className="small muted adm-empty-items">Подборка пока пустая. Найдите товары поиском или добавьте раздел каталога целиком</p>
      ) : (
        <ol className={`adm-items${sort.dragging ? ' is-sorting' : ''}`}>
          {items.map((s) => {
            const it = idx?.get(s)
            return (
              <li key={s} {...sort.row(s)}>
                <button type="button" className="adm-grip" {...sort.handle(s)}>
                  <Icon name="grip" size={16} />
                </button>
                <Thumb img={it?.i ?? null} />
                <span className="adm-item-name">
                  {it?.n ?? s}
                  <span className="mono dim small">{it?.k}</span>
                </span>
                <span className="mono small">{it ? formatMoney(it.p) : '—'}</span>
                <span className="adm-item-actions">
                  <button type="button" className="icon-btn-sm danger" aria-label="Убрать из подборки" onClick={() => onChange(items.filter((x) => x !== s))}>
                    <Icon name="close" size={14} />
                  </button>
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}

function Thumb({ img }: { img: string | null }) {
  return (
    <span className="adm-thumb">
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/img/p/${img}-240.webp`} alt="" width={40} height={40} loading="lazy" />
      ) : (
        <Icon name="box" size={16} />
      )}
    </span>
  )
}

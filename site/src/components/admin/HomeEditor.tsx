'use client'

import { useMemo, useState } from 'react'
import { SHOWCASE_MAX, SHOWCASE_TONES, type ShowcaseItem, type ShowcaseTone, type Ticker } from '@/lib/cms-content'
import type { LinkTargets, SectionItems } from '@/lib/cms-links'
import { searchIndex, useCatalogIndex } from '@/lib/client/catalog-index'
import { setHome, useHome } from '@/lib/client/cms'
import { Icon } from '../Icon'
import { Select } from '../Select'
import { LinkSelect, Switch } from './fields'
import { useSortable } from './sortable'

const PLACE = ['слева сверху', 'справа сверху', 'слева снизу', 'справа снизу']

/** Главная: товары первого экрана и бегущая строка над шапкой. Правки сразу на сайте. */
export function HomeEditor({ targets }: { targets: LinkTargets; sections: SectionItems }) {
  const home = useHome()
  const t = home.ticker
  const setTicker = (p: Partial<Ticker>) => setHome({ ...home, ticker: { ...t, ...p } })

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Главная страница</h1>
          <p>Товары на первом экране и бегущая строка над шапкой. Меняется сразу, без программиста.</p>
        </div>
      </div>

      <div className="adm-cols">
        <div className="adm-form">
          <ShowcaseEditor items={home.showcase} onChange={(showcase) => setHome({ ...home, showcase })} targets={targets} />

          <section className="panel stack">
            <div className="adm-h2-row">
              <h2 className="adm-h2">Бегущая строка</h2>
              <Switch on={t.on} onChange={(on) => setTicker({ on })} />
            </div>
            <p className="small muted">Узкая строка над шапкой на всех страницах: акция, график склада перед праздниками</p>
            <div className="field">
              <label htmlFor="t-text">Текст</label>
              <input id="t-text" className="input" value={t.text} maxLength={160} onChange={(e) => setTicker({ text: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="t-link">Ведёт на</label>
              <LinkSelect id="t-link" value={t.link} onChange={(link) => setTicker({ link })} targets={targets} allowEmpty />
            </div>
          </section>
        </div>
      </div>
    </>
  )
}

/**
 * Товары первого экрана: до четырёх, крупное фото и цветная надпись. Порядок — перетаскиванием:
 * первый слева сверху, второй справа сверху, дальше снизу. Фото — из карточки товара (лучше смотрятся товары без фона).
 */
function ShowcaseEditor({ items, onChange, targets }: { items: ShowcaseItem[]; onChange: (v: ShowcaseItem[]) => void; targets: LinkTargets }) {
  const idx = useCatalogIndex()
  const [q, setQ] = useState('')
  const has = new Set(items.map((i) => i.slug))
  const results = useMemo(() => (idx && q.trim().length >= 2 ? searchIndex(idx, q, 12) : []), [idx, q])
  const full = items.length >= SHOWCASE_MAX
  const set = (slug: string, p: Partial<ShowcaseItem>) => onChange(items.map((i) => (i.slug === slug ? { ...i, ...p } : i)))
  const sort = useSortable(
    items.map((i) => i.slug),
    (order) => onChange(order.map((s) => items.find((i) => i.slug === s)!)),
  )
  const add = (slug: string) => {
    const it = idx?.get(slug)
    onChange([...items, { slug, badge: '', title: it ? it.n.split(/[,(]/)[0].trim().slice(0, 40) : '', tone: it?.sp ? 'clay' : 'green', link: '' }])
    setQ('')
  }

  return (
    <section className="panel stack">
      <div className="adm-h2-row">
        <h2 className="adm-h2">Товары на первом экране</h2>
        <span className="small muted">
          {items.length} из {SHOWCASE_MAX}
        </span>
      </div>
      <p className="small muted">
        Крупные фото вокруг заголовка с цветной надписью: «−11% Удобрения на осень», «Новинка Садовые горшки». Кликаются — ведут на товар или выбранную страницу. Порядок — перетаскиванием
      </p>

      {items.length > 0 && (
        <ol className={`adm-show${sort.dragging ? ' is-sorting' : ''}`}>
          {items.map((s, n) => {
            const it = idx?.get(s.slug)
            const auto = it?.sp ? `−${it.sp}%` : ''
            return (
              <li key={s.slug} {...sort.row(s.slug)}>
                <div className="adm-show-head">
                  <button type="button" className="adm-grip" {...sort.handle(s.slug)}>
                    <Icon name="grip" size={16} />
                  </button>
                  <span className="adm-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {it?.i ? <img src={`/img/p/${it.i}-240.webp`} alt="" width={40} height={40} loading="lazy" /> : <Icon name="box" size={16} />}
                  </span>
                  <span className="adm-item-name">
                    {it?.n ?? s.slug}
                    <span className="dim small">{PLACE[n]}</span>
                  </span>
                  <button type="button" className="icon-btn-sm danger" aria-label="Убрать с первого экрана" onClick={() => onChange(items.filter((x) => x.slug !== s.slug))}>
                    <Icon name="close" size={14} />
                  </button>
                </div>
                <div className="adm-show-fields">
                  <div className="field">
                    <label htmlFor={`sc-b-${n}`}>Выделить</label>
                    <input id={`sc-b-${n}`} className="input" value={s.badge} maxLength={16} placeholder={auto || 'Новинка, −10%, 0,2–80 л'} onChange={(e) => set(s.slug, { badge: e.target.value })} />
                    {auto && !s.badge && <span className="hint">Пусто — покажем скидку товара: {auto}</span>}
                  </div>
                  <div className="field">
                    <label htmlFor={`sc-t-${n}`}>Надпись</label>
                    <input id={`sc-t-${n}`} className="input" value={s.title} maxLength={40} placeholder="Кассеты для клубники" onChange={(e) => set(s.slug, { title: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor={`sc-c-${n}`}>Цвет надписи</label>
                    <Select id={`sc-c-${n}`} value={s.tone} onChange={(v) => set(s.slug, { tone: v as ShowcaseTone })} options={Object.entries(SHOWCASE_TONES).map(([value, label]) => ({ value, label }))} />
                  </div>
                  <div className="field">
                    <label htmlFor={`sc-l-${n}`}>Ведёт на</label>
                    <LinkSelect id={`sc-l-${n}`} value={s.link || `/product/${s.slug}`} onChange={(v) => set(s.slug, { link: v === `/product/${s.slug}` ? '' : v })} targets={targets} />
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {full ? (
        <p className="small muted">На первом экране помещается {SHOWCASE_MAX} товара. Чтобы поставить другой, уберите один из этих</p>
      ) : (
        <div className="adm-picker">
          <div className="adm-search">
            <Icon name="search" size={15} />
            <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Добавить товар: кассета, кашпо, IC35B" aria-label="Найти товар для первого экрана" />
          </div>
          {q.trim().length >= 2 && (
            <div className="adm-results">
              <ul>
                {results.length === 0 && <li className="small muted">{idx ? 'Ничего не нашлось' : 'Загружаем каталог…'}</li>}
                {results.map((r) => (
                  <li key={r.s}>
                    <span className="adm-thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {r.i ? <img src={`/img/p/${r.i}-240.webp`} alt="" width={40} height={40} loading="lazy" /> : <Icon name="box" size={16} />}
                    </span>
                    <span className="adm-item-name">
                      {r.n}
                      <span className="mono dim small">{r.k}</span>
                    </span>
                    <span />
                    {has.has(r.s) ? (
                      <span className="small good adm-added">
                        <Icon name="check" size={13} /> уже на экране
                      </span>
                    ) : (
                      <button type="button" className="btn btn-ghost btn-sm" disabled={!r.i} onClick={() => add(r.s)}>
                        <Icon name="plus" size={13} /> Добавить
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

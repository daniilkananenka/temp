'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import React, { useEffect, useState, useTransition } from 'react'
import { Icon } from './Icon'

const SHAPES: Record<string, string> = { round: 'Круглые', square: 'Квадратные', tall: 'Высокие' }

export function FiltersPanel({ children, active }: { children: React.ReactNode; active: number }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button type="button" className="btn btn-ghost btn-block filters-toggle" onClick={() => setOpen((v) => !v)} aria-expanded={open} style={{ marginBottom: 12 }}>
        <Icon name="filter" size={15} /> Фильтры{active ? ` · ${active}` : ''}
      </button>
      <aside className="filters" data-open={open}>
        {children}
      </aside>
    </div>
  )
}

export function FilterControls({ shapes, hasVolume }: { shapes: string[]; hasVolume: boolean }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [pending, start] = useTransition()
  const [vmin, setVmin] = useState(params.get('vmin') ?? '')
  const [vmax, setVmax] = useState(params.get('vmax') ?? '')
  useEffect(() => {
    setVmin(params.get('vmin') ?? '')
    setVmax(params.get('vmax') ?? '')
  }, [params])

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString())
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === '') next.delete(k)
      else next.set(k, v)
    }
    next.delete('page')
    start(() => router.push(`${pathname}${next.size ? `?${next}` : ''}`, { scroll: false }))
  }
  const shape = params.get('shape')

  return (
    <div style={{ opacity: pending ? 0.6 : 1 }}>
      <h4>Наличие цены и фото</h4>
      <label className="fitem">
        <input type="checkbox" checked={params.get('price') === '1'} onChange={(e) => update({ price: e.target.checked ? '1' : null })} /> Только с ценой
      </label>
      <label className="fitem">
        <input type="checkbox" checked={params.get('photo') === '1'} onChange={(e) => update({ photo: e.target.checked ? '1' : null })} /> Только с фото
      </label>
      {shapes.length > 1 && (
        <>
          <h4>Форма</h4>
          {shapes.map((s) => (
            <label className="fitem" key={s}>
              <input type="radio" name="shape" checked={shape === s} onChange={() => update({ shape: s })} /> {SHAPES[s] ?? s}
            </label>
          ))}
          {shape && (
            <button type="button" className="link-btn" onClick={() => update({ shape: null })}>
              любая форма
            </button>
          )}
        </>
      )}
      {hasVolume && (
        <>
          <h4>Объём горшка, л</h4>
          <form
            className="range"
            onSubmit={(e) => {
              e.preventDefault()
              update({ vmin, vmax })
            }}
          >
            <input aria-label="Объём от" inputMode="decimal" placeholder="от" value={vmin} onChange={(e) => setVmin(e.target.value)} onBlur={() => update({ vmin, vmax })} />
            <span>—</span>
            <input aria-label="Объём до" inputMode="decimal" placeholder="до" value={vmax} onChange={(e) => setVmax(e.target.value)} onBlur={() => update({ vmin, vmax })} />
          </form>
        </>
      )}
      <div style={{ marginTop: 16 }}>
        <button type="button" className="btn btn-ghost btn-sm btn-block" onClick={() => start(() => router.push(params.get('q') ? `${pathname}?q=${encodeURIComponent(params.get('q')!)}` : pathname))}>
          Сбросить фильтры
        </button>
      </div>
    </div>
  )
}

export function SortSelect() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  return (
    <select
      aria-label="Сортировка"
      value={params.get('sort') ?? 'popular'}
      onChange={(e) => {
        const next = new URLSearchParams(params.toString())
        if (e.target.value === 'popular') next.delete('sort')
        else next.set('sort', e.target.value)
        next.delete('page')
        router.push(`${pathname}${next.size ? `?${next}` : ''}`, { scroll: false })
      }}
    >
      <option value="popular">Сначала ходовые</option>
      <option value="price">Сначала дешевле</option>
      <option value="-price">Сначала дороже</option>
      <option value="volume">По объёму</option>
      <option value="name">По названию</option>
    </select>
  )
}

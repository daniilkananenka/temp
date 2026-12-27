'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { IndexItem } from '@/lib/catalog'
import { loadIndex, searchIndex } from '@/lib/client/catalog-index'
import { fmtQty, formatMoney } from '@/lib/pricing'
import { shortUnit } from './cart-controls'
import { Icon } from './Icon'

const OPEN_EVENT = 'amina:open-search-overlay'
const POPULAR = ['горшок литой', 'горшок мягкий', 'кассета', 'агроткань', 'субстрат', 'осмокот', 'кашпо']

export function openSearchOverlay(initialQuery = '') {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { q: initialQuery } }))
}

/**
 * Полноэкранный мобильный оверлей поиска как на WB (Figma 41:200, комм. 2050094042):
 * открывается сразу при нажатии на поисковую строку, показывает живые подсказки
 * в чистом формате «фото + название + размеры · объём · фасовка + цена».
 */
export function SearchOverlayHost() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState<Map<string, IndexItem> | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<{ q?: string }>).detail
      setQ(detail?.q ?? '')
      setOpen(true)
      void loadIndex().then(setIdx)
      setTimeout(() => inputRef.current?.focus(), 30)
    }
    window.addEventListener(OPEN_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_EVENT, onOpen)
  }, [])

  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [open])

  const trimmed = q.trim()
  const results = useMemo(() => (idx && trimmed.length >= 1 ? searchIndex(idx, trimmed, 16) : []), [idx, trimmed])
  const totalCount = useMemo(() => (idx && trimmed.length >= 1 ? searchIndex(idx, trimmed, Infinity).length : 0), [idx, trimmed])

  if (!open) return null

  const submit = (query: string) => {
    const clean = query.trim()
    if (!clean) return
    if (idx && searchIndex(idx, clean, 1).length === 0) return
    setOpen(false)
    router.push(`/search?q=${encodeURIComponent(clean)}`)
  }

  return (
    <div className="ux-search-overlay" role="dialog" aria-modal="true" aria-label="Поиск по каталогу">
      <form
        className="ux-so-bar"
        onSubmit={(e) => {
          e.preventDefault()
          submit(q)
        }}
      >
        <button type="button" className="ux-circle-btn" aria-label="Закрыть поиск" onClick={() => setOpen(false)}>
          <Icon name="back" size={19} />
        </button>
        <div className="ux-so-input-wrap">
          <Icon name="search" size={17} className="ux-so-ic" />
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Поиск"
            autoComplete="off"
          />
          {q && (
            <button type="button" className="ux-so-clear" aria-label="Очистить" onClick={() => { setQ(''); inputRef.current?.focus() }}>
              <Icon name="close" size={15} />
            </button>
          )}
        </div>
      </form>

      <div className="ux-so-body">
        {!trimmed ? (
          <div className="ux-sheet-card">
            <div className="ux-card-subhead">Часто ищут</div>
            <div className="ux-filter-pills">
              {POPULAR.map((term) => (
                <button key={term} type="button" className="ux-fpill" onClick={() => submit(term)}>
                  {term}
                </button>
              ))}
            </div>
          </div>
        ) : !idx ? (
          <div className="ux-sheet-card">
            <div className="skeleton" style={{ height: 56 }} />
          </div>
        ) : results.length > 0 ? (
          <>
            <div className="ux-sheet-card ux-so-list">
              {results.map((r) => {
                const specs = [r.vl ?? null, r.dm ?? null].filter(Boolean) as string[]
                return (
                  <Link
                    key={r.s}
                    href={`/product/${r.s}`}
                    prefetch={false}
                    className="ux-so-row"
                    onClick={() => setOpen(false)}
                  >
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
                    <span className="ux-so-price-stack">
                      <span className="ux-so-price">
                        {formatMoney(r.p)}
                        <span className="ux-price-unit"> / {shortUnit(r.u)}</span>
                      </span>
                      {r.st > 1 && (
                        <span className="ux-price-pack">
                          уп. {fmtQty(r.st)} {shortUnit(r.u)}
                        </span>
                      )}
                    </span>
                  </Link>
                )
              })}
            </div>
            <div className="ux-so-more">
              <button type="button" className="ux-tint-cta" onClick={() => submit(trimmed)}>
                Показать все результаты ({totalCount})
              </button>
            </div>
          </>
        ) : (
          <div className="ux-sheet-card ux-so-empty">
            <div className="ux-empty-icon" aria-hidden="true">
              <Icon name="search" size={28} />
            </div>
            <h2 className="ux-empty-title">Ничего не нашлось</h2>
          </div>
        )}
      </div>
    </div>
  )
}

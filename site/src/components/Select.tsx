'use client'

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'

export type SelectOption = {
  value: string
  label: string
  /** Вторая строка мелким шрифтом: артикул, характеристики */
  hint?: string
  /** Справа: цена, количество */
  meta?: string
  /** Фото товара — id картинки каталога (/img/p/{id}-240.webp) */
  img?: string | null
  /** Подпись группы; опции одной группы идут подряд */
  group?: string
}

type Props = {
  options: SelectOption[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  id?: string
  /** Для формы: значение уходит скрытым полем с этим именем */
  name?: string
  'aria-label'?: string
  /** Текст, когда ничего не выбрано (значение '' или не из списка) */
  placeholder?: string
  /** sm — в панелях над списками (сортировка, фильтр), иначе — поле формы */
  size?: 'sm' | 'md'
  /** Показывать миниатюры: у опций без фото — заглушка */
  thumbs?: boolean
  className?: string
}

const SEARCH_FROM = 12 // с этого числа опций в списке есть поиск

/**
 * Выпадающий список вместо нативного <select>: оформлен как сайт, умеет фото, подписи, цену и группы.
 * Открывается по клику (не по нажатию), поэтому промах мимо — отпустили кнопку мыши над пунктом —
 * ничего не выбирает. Клавиатура как у select: ↑/↓, Home/End, Enter/пробел, Esc, поиск по первым буквам.
 * Список рисуется в body поверх всего, чтобы его не обрезали родители с overflow: hidden.
 */
export function Select({ options, value, defaultValue, onChange, id, name, placeholder, size = 'md', thumbs, className, ...aria }: Props) {
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? '')
  const current = value ?? inner
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const [pos, setPos] = useState<{ left: number; top: number; width: number; maxH: number; up: boolean } | null>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const typed = useRef({ s: '', t: 0 })
  const uid = useId()
  const listId = `${uid}-list`

  const withSearch = options.length >= SEARCH_FROM
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return s ? options.filter((o) => `${o.label} ${o.hint ?? ''} ${o.group ?? ''}`.toLowerCase().includes(s)) : options
  }, [options, q])
  const selected = options.find((o) => o.value === current)

  const place = () => {
    const r = btn.current?.getBoundingClientRect()
    if (!r) return
    const below = window.innerHeight - r.bottom - 12
    const above = r.top - 12
    const up = below < 260 && above > below
    const width = Math.min(Math.max(r.width, thumbs ? 340 : 260), window.innerWidth - 16)
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8))
    setPos({ left, top: up ? r.top - 6 : r.bottom + 6, width, maxH: Math.min(380, up ? above : below), up })
  }

  const show = () => {
    place()
    setQ('')
    setActive(Math.max(0, options.findIndex((o) => o.value === current)))
    setOpen(true)
  }
  const close = (focus = true) => {
    setOpen(false)
    if (focus) btn.current?.focus({ preventScroll: true })
  }
  const pick = (o: SelectOption | undefined) => {
    if (!o) return
    if (value === undefined) setInner(o.value)
    if (o.value !== current) onChange?.(o.value)
    close()
  }

  // Клик мимо, прокрутка страницы, смена размера окна
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => {
      const t = e.target as Node
      if (!btn.current?.contains(t) && !list.current?.contains(t)) close(false)
    }
    const scroll = (e: Event) => {
      if (!list.current?.contains(e.target as Node)) place()
    }
    const resize = () => close(false)
    document.addEventListener('pointerdown', down, true)
    window.addEventListener('scroll', scroll, true)
    window.addEventListener('resize', resize)
    return () => {
      document.removeEventListener('pointerdown', down, true)
      window.removeEventListener('scroll', scroll, true)
      window.removeEventListener('resize', resize)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Фокус в поиск списка; активный пункт — в зоне видимости
  useLayoutEffect(() => {
    if (open && withSearch) search.current?.focus({ preventScroll: true })
  }, [open, withSearch])
  useLayoutEffect(() => {
    if (!open) return
    list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active, shown])

  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const last = shown.length - 1
    const go = (i: number) => {
      e.preventDefault()
      if (!open) return show()
      setActive(Math.max(0, Math.min(last, i)))
    }
    switch (e.key) {
      case 'ArrowDown':
        return go(active + 1)
      case 'ArrowUp':
        return go(active - 1)
      case 'Home':
        return open && go(0)
      case 'End':
        return open && go(last)
      case 'PageDown':
        return open && go(active + 8)
      case 'PageUp':
        return open && go(active - 8)
      case 'Enter':
        e.preventDefault()
        return open ? pick(shown[active]) : show()
      case ' ':
        if (e.currentTarget === search.current) return // пробел в поиске — это пробел
        e.preventDefault()
        return open ? pick(shown[active]) : show()
      case 'Escape':
        if (open) {
          e.preventDefault()
          e.stopPropagation()
          close()
        }
        return
      case 'Tab':
        if (open) close(false)
        return
    }
    // Поиск по первым буквам — на кнопке, когда в списке нет поля поиска
    if (e.currentTarget === btn.current && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now()
      typed.current = { s: now - typed.current.t > 700 ? e.key.toLowerCase() : typed.current.s + e.key.toLowerCase(), t: now }
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.s))
      if (i < 0) return
      if (open) setActive(i)
      else pick(options[i])
    }
  }

  let lastGroup: string | undefined
  return (
    <>
      <button
        ref={btn}
        id={id}
        type="button"
        className={`select select-${size}${thumbs ? ' select-thumbs' : ''}${className ? ` ${className}` : ''}`}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && !withSearch && shown[active] ? `${uid}-${active}` : undefined}
        aria-label={aria['aria-label']}
        onClick={() => (open ? close() : show())}
        onKeyDown={onKey}
      >
        {thumbs && <Thumb img={selected?.img} />}
        <span className="select-value">
          {selected ? <span className="select-label">{selected.label}</span> : <span className="select-label select-ph">{placeholder ?? 'Выберите'}</span>}
          {selected?.hint && size === 'md' && <span className="select-hint">{selected.hint}</span>}
        </span>
        <Icon name="chev" size={14} className="select-chev" />
      </button>
      {name && <input type="hidden" name={name} value={current} />}
      {open &&
        pos &&
        createPortal(
          <div
            ref={list}
            className={`select-pop${pos.up ? ' up' : ''}`}
            style={{ left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxH }}
            // Нажатие в списке не уводит фокус с кнопки
            onMouseDown={(e) => e.target !== search.current && e.preventDefault()}
          >
            {withSearch && (
              <div className="select-search">
                <Icon name="search" size={14} />
                <input
                  ref={search}
                  value={q}
                  onChange={(e) => (setQ(e.target.value), setActive(0))}
                  onKeyDown={onKey}
                  placeholder="Найти в списке"
                  aria-label="Найти в списке"
                  aria-controls={listId}
                  aria-activedescendant={shown[active] ? `${uid}-${active}` : undefined}
                />
              </div>
            )}
            <div className="select-list" id={listId} role="listbox" aria-label={aria['aria-label']}>
              {shown.length === 0 && <div className="select-none">Ничего не нашлось</div>}
              {shown.map((o, i) => {
                const head = o.group && o.group !== lastGroup ? o.group : null
                lastGroup = o.group
                return (
                  <div key={o.value} role="presentation">
                    {head && (
                      <div className="select-group" role="presentation">
                        {head}
                      </div>
                    )}
                    <div
                      id={`${uid}-${i}`}
                      data-i={i}
                      role="option"
                      aria-selected={o.value === current}
                      className={`select-opt${i === active ? ' active' : ''}`}
                      onPointerMove={() => i !== active && setActive(i)}
                      onClick={() => pick(o)}
                    >
                      {thumbs && <Thumb img={o.img} />}
                      <span className="select-value">
                        <span>{o.label}</span>
                        {o.hint && <span className="select-hint">{o.hint}</span>}
                      </span>
                      {o.meta && <span className="select-meta mono">{o.meta}</span>}
                      <Icon name="check" size={14} className="select-check" />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

function Thumb({ img }: { img?: string | null }) {
  return (
    <span className="select-thumb">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {img ? <img src={`/img/p/${img}-240.webp`} alt="" width={36} height={36} loading="lazy" /> : <Icon name="box" size={15} />}
    </span>
  )
}

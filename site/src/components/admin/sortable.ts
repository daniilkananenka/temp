'use client'

import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { flushSync } from 'react-dom'

const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)'
const EDGE = 90 // у краёв окна (px) список прокручивается сам
// Тень и обводка «поднятой» строки появляются и гаснут плавно (те же свойства — в admin.css)
const LIFT = 'box-shadow 220ms ease, border-color 220ms ease, background-color 220ms ease'

type Drag = {
  id: string
  from: number
  to: number
  ids: string[]
  els: HTMLElement[]
  tops: number[] // верх и низ строк в координатах документа на момент захвата
  bottoms: number[]
  startY: number // указатель в координатах документа на момент захвата
  y: number // последний clientY указателя
  raf: number
  settling: boolean
}

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

const move = (list: string[], id: string, to: number) => {
  const next = list.filter((x) => x !== id)
  next.splice(Math.max(0, Math.min(to, next.length)), 0, id)
  return next
}

/**
 * Перетаскивание строк списка за ручку. На pointer-событиях, а не HTML5 drag-and-drop:
 * так работает и мышью, и пальцем на телефоне. Ручка в фокусе двигается стрелками ↑/↓.
 *
 * Строка едет за указателем, остальные плавно расступаются, при отпускании строка доезжает
 * на своё место, и только тогда порядок сохраняется. Пока тянем, React не перерисовывает
 * список: двигаем строки через transform по замерам, снятым один раз при захвате.
 */
export function useSortable(ids: string[], onReorder: (ids: string[]) => void) {
  const [active, setActive] = useState(false)
  const rows = useRef(new Map<string, HTMLElement>())
  const drag = useRef<Drag | null>(null)

  const clear = (els: HTMLElement[]) => {
    for (const el of els) {
      el.style.transition = ''
      el.style.transform = ''
      el.style.willChange = ''
      delete el.dataset.drag
      delete el.dataset.lifted
    }
  }

  // Перерисовать по текущему положению указателя: строка — за ним, остальные — расступаются
  const update = () => {
    const d = drag.current
    if (!d || d.settling) return
    const n = d.ids.length
    const mid = (i: number) => (d.tops[i] + d.bottoms[i]) / 2
    // Не даём унести строку далеко за пределы списка
    const dy = Math.round(Math.max(d.tops[0] - d.tops[d.from] - 24, Math.min(d.bottoms[n - 1] - d.bottoms[d.from] + 24, d.y + window.scrollY - d.startY)))
    d.els[d.from].style.transform = `translate3d(0, ${dy}px, 0)`

    const center = mid(d.from) + dy
    let to = d.from
    for (let i = d.from + 1; i < n; i++) if (center > mid(i)) to = i
    if (to === d.from) for (let i = d.from - 1; i >= 0; i--) if (center < mid(i)) to = i
    if (to === d.to) return
    d.to = to

    const gap = n < 2 ? 0 : d.from + 1 < n ? d.tops[d.from + 1] - d.bottoms[d.from] : d.tops[d.from] - d.bottoms[d.from - 1]
    const shift = Math.round(d.bottoms[d.from] - d.tops[d.from] + gap)
    d.els.forEach((el, i) => {
      if (i === d.from) return
      const off = d.from < i && i <= to ? -shift : to <= i && i < d.from ? shift : 0
      el.style.transform = off ? `translate3d(0, ${off}px, 0)` : ''
    })
  }

  // Автопрокрутка у краёв окна: чем ближе к краю, тем быстрее
  const tick = () => {
    const d = drag.current
    if (!d || d.settling) return
    const h = window.innerHeight
    const v = d.y < EDGE ? -(EDGE - d.y) / 4 : d.y > h - EDGE ? (d.y - (h - EDGE)) / 4 : 0
    if (v) window.scrollBy({ top: v, behavior: 'instant' })
    update()
    d.raf = requestAnimationFrame(tick)
  }

  const drop = () => {
    const d = drag.current
    if (!d || d.settling) return
    cancelAnimationFrame(d.raf)
    d.settling = true
    const { from, to, id, els } = d
    // Доводим строку до её нового места, потом сохраняем порядок
    const off = Math.round(to > from ? d.bottoms[to] - d.bottoms[from] : to < from ? d.tops[to] - d.tops[from] : 0)
    const ms = reduced() ? 0 : 180
    els[from].style.transition = `transform ${ms}ms ${EASE}, ${LIFT}`
    els[from].style.transform = `translate3d(0, ${off}px, 0)`
    // Тень гаснет, пока строка доезжает; поверх остальных строка остаётся до конца (data-drag)
    delete els[from].dataset.lifted
    setTimeout(() => {
      // flushSync: DOM переставлен до того, как снимем сдвиги, — без мигания
      if (to !== from) flushSync(() => onReorder(move(d.ids, id, to)))
      clear(els)
      drag.current = null
      setActive(false)
    }, ms)
  }

  const handle = (id: string) => ({
    'aria-label': 'Перетащить: зажмите и тяните, или стрелки вверх и вниз',
    title: 'Перетащить',
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || drag.current) return
      const els = ids.map((x) => rows.current.get(x))
      if (els.some((el) => !el)) return
      e.preventDefault()
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      const sy = window.scrollY
      const rects = (els as HTMLElement[]).map((el) => el.getBoundingClientRect())
      const from = ids.indexOf(id)
      const ms = reduced() ? 0 : 220
      ;(els as HTMLElement[]).forEach((el, i) => {
        el.style.willChange = 'transform'
        el.style.transition = i === from ? LIFT : `transform ${ms}ms ${EASE}, ${LIFT}`
      })
      // Поднимаем строку: тень и обводка — через data-атрибуты, мимо React, чтобы управлять моментом
      const el = els[from] as HTMLElement
      el.dataset.drag = ''
      el.dataset.lifted = ''
      drag.current = {
        id,
        from,
        to: from,
        ids,
        els: els as HTMLElement[],
        tops: rects.map((r) => r.top + sy),
        bottoms: rects.map((r) => r.bottom + sy),
        startY: e.clientY + sy,
        y: e.clientY,
        raf: 0,
        settling: false,
      }
      drag.current.raf = requestAnimationFrame(tick)
      setActive(true)
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current
      if (!d || d.id !== id) return
      d.y = e.clientY
      update()
    },
    onPointerUp: drop,
    onPointerCancel: drop,
    onLostPointerCapture: drop,
    onClick: (e: { stopPropagation: () => void }) => e.stopPropagation(),
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      const i = ids.indexOf(id)
      const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1
      if (to < 0 || to >= ids.length || drag.current) return
      e.preventDefault()
      const btn = e.currentTarget
      // FLIP: запомнили, где строки были, переставили, плавно довели от старого места до нового
      const before = new Map(ids.map((x) => [x, rows.current.get(x)?.getBoundingClientRect().top ?? 0]))
      flushSync(() => onReorder(move(ids, id, to)))
      if (document.activeElement !== btn) btn.focus({ preventScroll: true })
      if (reduced()) return
      for (const [x, top] of before) {
        const el = rows.current.get(x)
        const dy = el ? top - el.getBoundingClientRect().top : 0
        if (el && dy) el.animate([{ transform: `translate3d(0, ${dy}px, 0)` }, { transform: 'none' }], { duration: 200, easing: EASE })
      }
    },
  })

  const row = (id: string) => ({
    ref: (el: HTMLElement | null) => {
      if (el) rows.current.set(id, el)
      else rows.current.delete(id)
    },
  })

  return { handle, row, dragging: active }
}

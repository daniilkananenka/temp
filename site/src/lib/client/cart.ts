'use client'

import { track } from './analytics'
import { createStore } from './store'

export type CartLine = { s: string; q: number }

export const cartStore = createStore<CartLine[]>('amina-cart', () => [], (v) =>
  Array.isArray(v) ? v.filter((l): l is CartLine => !!l && typeof l === 'object' && typeof l.s === 'string' && l.s !== '' && Number.isFinite(l.q) && l.q > 0 && l.q < 1e7) : null,
)

export const useCart = () => cartStore.use()
export const useCartCount = () => cartStore.use((c) => c.length)

/** Добавить позиции (повторное добавление увеличивает количество). */
export function addToCart(lines: CartLine[], source = 'catalog') {
  cartStore.set((prev) => {
    const next = [...prev]
    for (const l of lines) {
      const i = next.findIndex((x) => x.s === l.s)
      if (i >= 0) next[i] = { s: l.s, q: next[i].q + l.q }
      else next.push(l)
    }
    return next
  })
  track('add_to_cart', { lines: lines.length, source })
}

export function setQty(s: string, q: number) {
  cartStore.set((prev) => (q <= 0 ? prev.filter((x) => x.s !== s) : prev.map((x) => (x.s === s ? { s, q } : x))))
}

export const clearCart = () => cartStore.set([])

/** Убрать из корзины позиции, которых больше нет в каталоге (корзина живёт в браузере дольше, чем версия каталога). Возвращает, сколько убрано. */
export function pruneCart(known: { has: (s: string) => boolean }): number {
  let removed = 0
  cartStore.set((prev) => {
    const next = prev.filter((l) => known.has(l.s))
    removed = prev.length - next.length
    return removed ? next : prev
  })
  return removed
}

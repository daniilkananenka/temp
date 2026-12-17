'use client'

import { normalizeQty } from '../pricing'
import { createStore } from './store'

/** Строка корзины: товар, количество в единицах и цвет (только у цветного варианта горшка) */
export type CartLine = { s: string; q: number; c?: string }

const COLOR = /^[a-z0-9-]{1,24}$/

export const cartStore = createStore<CartLine[]>('amina-cart', () => [], (v) =>
  Array.isArray(v)
    ? v
        .filter((l): l is CartLine => !!l && typeof l === 'object' && typeof l.s === 'string' && l.s !== '' && Number.isFinite(l.q) && l.q > 0 && l.q < 1e7)
        .map((l) => (typeof l.c === 'string' && COLOR.test(l.c) ? { s: l.s, q: l.q, c: l.c } : { s: l.s, q: l.q }))
    : null,
)

export const useCart = () => cartStore.use()
export const useCartCount = () => cartStore.use((c) => c.length)

const same = (a: CartLine, s: string, c?: string) => a.s === s && (a.c ?? '') === (c ?? '')
/** Ключ строки для списков: товар и цвет */
export const lineKey = (l: Pick<CartLine, 's' | 'c'>) => (l.c ? `${l.s}:${l.c}` : l.s)

/** Добавить позиции (повторное добавление того же товара в том же цвете увеличивает количество). */
export function addToCart(lines: CartLine[]) {
  cartStore.set((prev) => {
    const next = [...prev]
    for (const l of lines) {
      const c = l.c || undefined
      const i = next.findIndex((x) => same(x, l.s, c))
      if (i >= 0) next[i] = { ...next[i], q: next[i].q + l.q }
      else next.push(c ? { s: l.s, q: l.q, c } : { s: l.s, q: l.q })
    }
    return next
  })
}

export function setQty(s: string, q: number, c?: string) {
  cartStore.set((prev) => (q <= 0 ? prev.filter((x) => !same(x, s, c)) : prev.map((x) => (same(x, s, c) ? { ...x, q } : x))))
}

export const clearCart = () => cartStore.set([])

/** Убрать из корзины только указанные строки (после оформления части корзины или одного товара). */
export function removeCartLines(keys: Set<string>) {
  cartStore.set((prev) => prev.filter((l) => !keys.has(lineKey(l))))
}

const CHECKOUT_KEYS_STORAGE = 'amina-checkout-keys'

/** Какие строки корзины оформляем сейчас (null — всю корзину; массив ключей — выбранные или 1 товар по кнопке «Купить»). */
export function setPendingCheckoutKeys(keys: string[] | null) {
  try {
    if (!keys || keys.length === 0) sessionStorage.removeItem(CHECKOUT_KEYS_STORAGE)
    else sessionStorage.setItem(CHECKOUT_KEYS_STORAGE, JSON.stringify(keys))
  } catch {}
}

export function getPendingCheckoutKeys(): string[] | null {
  try {
    const raw = sessionStorage.getItem(CHECKOUT_KEYS_STORAGE)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.every((k) => typeof k === 'string') ? parsed : null
  } catch {
    return null
  }
}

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

/**
 * Количество в корзине — кратно партии товара. Корзина могла сохраниться до введения кратности
 * или прийти из повтора старого заказа: округляем вверх до ближайшей партии. Возвращает, сколько строк поправлено.
 */
export function normalizeCart(idx: { get: (s: string) => { m: number; st: number } | undefined }): number {
  let fixed = 0
  cartStore.set((prev) => {
    const next = prev.map((l) => {
      const it = idx.get(l.s)
      if (!it) return l
      const q = normalizeQty(l.q, it.m, it.st)
      if (q === l.q) return l
      fixed++
      return { ...l, q }
    })
    return fixed ? next : prev
  })
  return fixed
}

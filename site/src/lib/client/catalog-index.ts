'use client'

import { useEffect, useState } from 'react'
import type { IndexItem } from '../catalog'

/**
 * Компактный индекс каталога (/data/index.json, ~8 КБ gzip): поиск, корзина, быстрый заказ, кабинет.
 * Грузится один раз по требованию, а не в каждом бандле.
 */
let cache: Map<string, IndexItem> | null = null
let pending: Promise<Map<string, IndexItem>> | null = null

export function loadIndex() {
  if (cache) return Promise.resolve(cache)
  pending ??= fetch('/data/index.json')
    .then((r) => r.json() as Promise<IndexItem[]>)
    .then((list) => (cache = new Map(list.map((i) => [i.s, i]))))
    .catch((e) => {
      pending = null
      throw e
    })
  return pending
}

export function useCatalogIndex(enabled = true) {
  const [idx, setIdx] = useState<Map<string, IndexItem> | null>(cache)
  useEffect(() => {
    if (!enabled || idx) return
    let alive = true
    loadIndex().then((m) => alive && setIdx(m))
    return () => {
      alive = false
    }
  }, [enabled, idx])
  return idx
}

/** Событие для строки поиска в шапке: на странице выдачи в ней стоит текущий запрос. */
export const SEARCH_EVENT = 'amina:search-query'

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[\s,.()«»"-]+/g, ' ').trim()

/** Поиск по артикулу и словам названия: «ic 35», «кассета 54», «осмокот 25». */
export function searchIndex(idx: Map<string, IndexItem>, q: string, limit = 8) {
  const query = norm(q)
  if (!query) return []
  const words = query.split(' ')
  const compact = query.replace(/\s/g, '')
  const out: { item: IndexItem; score: number }[] = []
  for (const item of idx.values()) {
    const sku = (item.k ?? '').toLowerCase().replace(/[\s-]/g, '')
    const name = norm(item.n)
    let score = 0
    if (sku && sku === compact) score += 100
    else if (sku && compact.length >= 2 && sku.startsWith(compact)) score += 50
    else if (sku && compact.length >= 3 && sku.includes(compact)) score += 20
    if (words.every((w) => name.includes(w))) score += 10 + (name.startsWith(words[0]) ? 5 : 0)
    if (score) out.push({ item, score: score + (item.i ? 1 : 0) })
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit).map((x) => x.item)
}

/** Поиск позиции по артикулу для быстрого заказа. */
export function findBySku(idx: Map<string, IndexItem>, sku: string) {
  const k = sku.toLowerCase().replace(/[\s-]/g, '')
  for (const item of idx.values()) if ((item.k ?? '').toLowerCase().replace(/[\s-]/g, '') === k) return item
  return null
}

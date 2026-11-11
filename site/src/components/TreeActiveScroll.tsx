'use client'

import { useLayoutEffect } from 'react'

const KEY = 'amina:cat-tree-scroll'
/** Прокрутка дерева между переходами: при смене раздела дерево монтируется заново и без этого прыгает в начало */
let saved: number | null = null

/**
 * Дерево категорий скроллится отдельно от страницы.
 * 1) До отрисовки возвращаем прокрутку, на которой пользователь кликнул, чтобы дерево не дёргалось.
 * 2) Если активный раздел вне видимой части (зашли по ссылке, из чипов или поиска), плавно докручиваем к нему.
 */
export function TreeActiveScroll({ active }: { active?: string }) {
  useLayoutEffect(() => {
    const tree = document.querySelector<HTMLElement>('.cat-tree')
    if (!tree) return
    if (saved === null) {
      try {
        const v = sessionStorage.getItem(KEY)
        if (v !== null) saved = Number(v) || 0
      } catch {}
    }
    const restored = saved !== null
    if (restored) tree.scrollTop = saved!

    const a = tree.querySelector<HTMLElement>('[aria-current="page"]')
    if (a) {
      const t = tree.getBoundingClientRect()
      const r = a.getBoundingClientRect()
      if (r.top < t.top || r.bottom > t.bottom) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        tree.scrollTo({ top: tree.scrollTop + r.top - t.top - (t.height - r.height) / 2, behavior: restored && !reduce ? 'smooth' : 'auto' })
      }
    }

    const onScroll = () => {
      saved = tree.scrollTop
      try {
        sessionStorage.setItem(KEY, String(Math.round(saved)))
      } catch {}
    }
    tree.addEventListener('scroll', onScroll, { passive: true })
    return () => tree.removeEventListener('scroll', onScroll)
  }, [active])
  return null
}

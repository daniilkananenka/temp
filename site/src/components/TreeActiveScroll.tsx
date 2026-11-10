'use client'

import { useEffect } from 'react'

/** Прокручивает дерево категорий так, чтобы активный раздел был виден (дерево скроллится отдельно от страницы). */
export function TreeActiveScroll({ active }: { active?: string }) {
  useEffect(() => {
    const tree = document.querySelector<HTMLElement>('.cat-tree')
    const a = tree?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!tree || !a) return
    const t = tree.getBoundingClientRect()
    const r = a.getBoundingClientRect()
    if (r.top < t.top || r.bottom > t.bottom) {
      tree.scrollTop += r.top - t.top - (t.height - r.height) / 2
    }
  }, [active])
  return null
}

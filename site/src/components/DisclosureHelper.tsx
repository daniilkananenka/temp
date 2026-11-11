'use client'

import { useEffect } from 'react'

/** Время раскрытия — как transition высоты в CSS (.disclosure-wrap, details::details-content) */
const MS = 260

/**
 * Раскрывающиеся блоки (<details> и .disclosure) по всему сайту:
 * 1) на время анимации выключаем scroll anchoring — иначе браузер удерживает на месте контент ниже блока,
 *    и раскрытие выглядит так, будто блок уезжает вверх;
 * 2) пока идёт анимация, держим заголовок блока на месте: в липкой колонке (калькулятор, корзина) блок,
 *    прижатый к низу сетки, иначе растёт вверх и карточка дёргается;
 * 3) после раскрытия плавно докручиваем, если блок не помещается в экран.
 */
export function DisclosureHelper() {
  useEffect(() => {
    let raf = 0
    const onClick = (e: MouseEvent) => {
      const trigger = (e.target as Element | null)?.closest('summary, .disclosure-head')
      if (!trigger) return
      const box = trigger.closest<HTMLElement>('details, .disclosure')
      if (!box) return
      const html = document.documentElement
      html.style.overflowAnchor = 'none'
      window.cancelAnimationFrame(raf)
      const startTop = trigger.getBoundingClientRect().top
      const until = performance.now() + MS + 20
      const finish = () => {
        html.style.overflowAnchor = ''
        const open = box instanceof HTMLDetailsElement ? box.open : box.classList.contains('open')
        if (!open) return
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const room = window.innerHeight - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) - parseFloat(getComputedStyle(box).scrollMarginBottom)
        // Блок помещается — докручиваем ровно настолько, чтобы он был виден целиком; не помещается — ставим началом под шапку
        box.scrollIntoView({ block: box.offsetHeight > room ? 'start' : 'nearest', behavior: reduce ? 'auto' : 'smooth' })
      }
      const hold = () => {
        const shift = trigger.getBoundingClientRect().top - startTop
        if (Math.abs(shift) >= 1) window.scrollBy(0, shift)
        if (performance.now() < until) raf = window.requestAnimationFrame(hold)
        else finish()
      }
      raf = window.requestAnimationFrame(hold)
    }
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.cancelAnimationFrame(raf)
    }
  }, [])
  return null
}

'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Переход по ссылке — с начала страницы. Next.js прокручивает только к изменившейся части страницы,
 * и прокрутка с прошлой страницы частично сохранялась. «Назад/Вперёд» возвращают туда, где человек был,
 * ссылки с якорем (#write) — к своему блоку. Смена только параметров на той же странице (фильтры, вкладки) не прокручивает.
 *
 * Состояние — на уровне модуля: при возврате «Назад» компонент монтируется заново, а помнить нужно между страницами.
 */
const saved = new Map<string, number>()
const key = () => window.location.pathname + window.location.search
const st = { key: '', path: '', y: 0, frozen: false, popped: false, listening: false }

const getScroller = () => {
  const m = document.getElementById('main')
  return m && getComputedStyle(m).overflowY === 'auto' ? m : null
}
const readY = () => getScroller()?.scrollTop ?? window.scrollY
const writeY = (y: number) => {
  const m = getScroller()
  if (m) m.scrollTo({ top: y, left: 0, behavior: 'instant' })
  else window.scrollTo({ top: y, left: 0, behavior: 'instant' })
}
const maxScroll = () => {
  const m = getScroller()
  return m ? m.scrollHeight - m.clientHeight : document.documentElement.scrollHeight - window.innerHeight
}

function listen() {
  if (st.listening) return
  st.listening = true
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  st.key = key()
  st.path = window.location.pathname
  // Прокрутка текущей страницы — только пока адрес тот же: при уходе браузер «обнуляет» прокрутку
  document.addEventListener(
    'scroll',
    (e) => {
      if (e.target !== document && e.target !== document.getElementById('main')) return
      if (!st.frozen && key() === st.key) st.y = readY()
    },
    { passive: true, capture: true },
  )
  window.addEventListener('popstate', () => {
    saved.set(st.key, st.y)
    st.popped = true
    st.frozen = true
  })
  // Next.js прокручивает новую страницу раньше, чем меняет адрес, — место запоминаем в момент нажатия на ссылку
  document.addEventListener(
    'click',
    (e) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || a.origin !== window.location.origin) return
      const cur = readY()
      saved.set(st.key, cur)
      st.y = cur
      st.frozen = true
    },
    true,
  )
}

/** Вернуть прокрутку после «Назад»: страница может дорисовываться (каталог, кабинет) — ждём до ~1,5 с */
function restore(y: number) {
  let tries = 0
  const step = () => {
    if (maxScroll() >= y || tries++ > 30) {
      writeY(y)
      st.y = y
      st.frozen = false
    } else requestAnimationFrame(() => setTimeout(step, 40))
  }
  step()
}

export function ScrollToTop() {
  const path = usePathname()
  const params = useSearchParams()

  useEffect(() => {
    listen()
    // Решаем на следующем такте: событие «Назад» (popstate) приходит к нам уже после перерисовки Next.js
    const t = window.setTimeout(() => {
      const now = key()
      if (now === st.key && !st.popped) return // первая отрисовка или повторный рендер той же страницы
      const samePage = st.path === path
      st.path = path
      st.key = now
      if (st.popped) {
        st.popped = false
        restore(saved.get(now) ?? 0)
        return
      }
      st.frozen = false
      if (samePage || window.location.hash) {
        st.y = readY()
        return
      }
      st.y = 0
      if (readY() !== 0) writeY(0)
    }, 0)
    return () => window.clearTimeout(t)
  }, [path, params])
  return null
}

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

function listen() {
  if (st.listening) return
  st.listening = true
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  st.key = key()
  st.path = window.location.pathname
  // Прокрутка текущей страницы — только пока адрес тот же: при уходе браузер «обнуляет» прокрутку
  window.addEventListener(
    'scroll',
    () => {
      if (!st.frozen && key() === st.key) st.y = window.scrollY
    },
    { passive: true },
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
      saved.set(st.key, window.scrollY)
      st.y = window.scrollY
      st.frozen = true
    },
    true,
  )
}

/** Вернуть прокрутку после «Назад»: страница может дорисовываться (каталог, кабинет) — ждём до ~1,5 с */
function restore(y: number) {
  let tries = 0
  const step = () => {
    if (document.documentElement.scrollHeight - window.innerHeight >= y || tries++ > 30) {
      window.scrollTo({ top: y, behavior: 'instant' })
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
        st.y = window.scrollY
        return
      }
      st.y = 0
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    }, 0)
    return () => window.clearTimeout(t)
  }, [path, params])
  return null
}

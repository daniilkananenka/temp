'use client'

import { useEffect, useRef } from 'react'

/**
 * Невидимый маячок внизу списка товаров: подгружает следующую порцию при приближении к низу экрана.
 */
export function InfiniteSentinel({
  hasMore,
  count,
  onMore,
  loading = false,
}: {
  hasMore: boolean
  count: number
  onMore: () => void
  loading?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const onMoreRef = useRef(onMore)
  onMoreRef.current = onMore

  useEffect(() => {
    const el = ref.current
    if (!el || !hasMore || loading) return

    let fired = false
    const io = new IntersectionObserver(
      (entries) => {
        if (!fired && entries.some((e) => e.isIntersecting)) {
          fired = true
          io.disconnect()
          onMoreRef.current()
        }
      },
      { rootMargin: '500px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [hasMore, count, loading])

  if (!hasMore && !loading) return null

  return (
    <div ref={ref} className="ux-infinite-sentinel" aria-live="polite">
      <span className="ux-infinite-dots" aria-label="Загрузка товаров">
        <i />
        <i />
        <i />
      </span>
    </div>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import type { CardItem } from '@/lib/card'
import { Icon } from '../Icon'
import { ProductCard } from '../ProductCard'

/**
 * Товары со скидкой на главной — обычные карточки каталога в ленте: листаются стрелками и пальцем.
 * На компьютере видно четыре, на телефоне — две с краем третьей (видно, что лента листается).
 */
export function SaleTrack({ items }: { items: CardItem[] }) {
  const track = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const update = () => {
    const t = track.current
    if (t) setEdge({ start: t.scrollLeft < 8, end: t.scrollLeft + t.clientWidth >= t.scrollWidth - 8 })
  }
  useEffect(() => {
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [items.length])
  const go = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.9, behavior: 'smooth' })
  return (
    <section className="section" id="sale" aria-labelledby="sale-h">
      <div className="wrap">
        <div className="section-head">
          <div>
            <div className="eyebrow">Скидки</div>
            <h2 id="sale-h">Товары со скидкой</h2>
          </div>
          {!(edge.start && edge.end) && (
            <span className="promo-arrows">
              <button type="button" className="icon-btn-sm" aria-label="Назад" disabled={edge.start} onClick={() => go(-1)}>
                <Icon name="back" size={15} />
              </button>
              <button type="button" className="icon-btn-sm" aria-label="Дальше" disabled={edge.end} onClick={() => go(1)}>
                <Icon name="arrow" size={15} />
              </button>
            </span>
          )}
        </div>
        <div className={`sale-track${edge.start ? '' : ' more-l'}${edge.end ? '' : ' more-r'}`} ref={track} onScroll={update}>
          {items.map((p) => (
            <ProductCard key={p.slug} p={p} />
          ))}
        </div>
      </div>
    </section>
  )
}

'use client'

import Link from 'next/link'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { useHome } from '@/lib/client/cms'
import type { ShowcaseItem } from '@/lib/cms-content'

/** Что нужно о товаре для первого экрана: фото без фона и скидка, % (для надписи по умолчанию) */
export type ShowcaseInfo = { img: string | null; sale?: number }

/**
 * Товары первого экрана: крупное фото без фона и цветная надпись — «−11% Удобрения на осень», «Новинка Садовые горшки».
 * Кликаются — на товар или выбранную страницу. Набор правится в CMS (Главная). Исходный набор приходит со сборки —
 * без мигания; товары, выбранные в CMS, берём из индекса каталога. Порядок: слева сверху, справа сверху, слева снизу, справа снизу.
 */
export function HeroShowcase({ known }: { known: Record<string, ShowcaseInfo> }) {
  const { showcase } = useHome()
  const idx = useCatalogIndex(showcase.some((s) => !known[s.slug]))
  const info = (slug: string): ShowcaseInfo | null => {
    if (known[slug]) return known[slug]
    const it = idx?.get(slug)
    return it ? { img: it.i, sale: it.sp } : null
  }
  const items = showcase.map((s) => ({ s, i: info(s.slug) })).filter((x): x is { s: ShowcaseItem; i: ShowcaseInfo } => !!x.i?.img)
  if (!items.length) return null
  return (
    <div className="h-show">
      {items.map(({ s, i }, n) => {
        const badge = s.badge || (i.sale ? `−${i.sale}%` : '')
        return (
          <Link key={s.slug} className={`hs-item hs-${n + 1} tone-${s.tone}`} href={s.link || `/product/${s.slug}`} prefetch={false}>
            <span className="hs-img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/img/p/${i.img}-a560.webp`} alt="" width={560} height={560} decoding="async" />
            </span>
            <span className="hs-tag">
              {badge && <b>{badge}</b>}
              {s.title && <span>{s.title}</span>}
            </span>
          </Link>
        )
      })}
    </div>
  )
}

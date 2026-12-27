'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { CardItem } from '@/lib/card'
import { BASE_COLOR } from '@/lib/cms-content'
import { useContractDiscount } from '@/lib/client/auth'
import { useCart } from '@/lib/client/cart'
import { useColorsFor } from '@/lib/client/cms'
import { formatMoney, fmtQty, packOf, roundMoney, tierDiscount, TIERS, unitPrice, withMarkup } from '@/lib/pricing'
import { CartActionButton, shortUnit } from './cart-controls'
import { Icon } from './Icon'
import { ProductCard } from './ProductCard'
import { SkuCopy } from './SkuCopy'
import { ProductImage } from './ui'

export type ProductDetailData = {
  slug: string
  name: string
  sku: string | null
  kind: string
  img: string | null
  price: number
  oldPrice?: number
  sale?: number
  unit: string
  minOrder: number
  step: number
  own: boolean
  colored: boolean
  specs: [string, string][]
  description: string
  badge?: string
  dims?: string
  volLabel?: string
  catSlug: string
  catTitle: string
}

/**
 * Страница товара в современной маркетплейс-стилистике (WB / Ozon):
 * - На телефоне: студийный постер с плавающими кнопками, белый лист с ценой, якорными кнопками
 *   «Характеристики» и «Описание», отдельный лист характеристик + описания под ними и нижняя панель покупки.
 * - На ПК: белая карточка товара (фото + цена/покупка без дубля цены), под ней белая карточка
 *   с характеристиками и описанием, к которым ведут аккуратные якорные кнопки.
 */
export function ProductDetailView({ p, related }: { p: ProductDetailData; related: CardItem[] }) {
  const router = useRouter()
  const [returnHref, setReturnHref] = useState(`/catalog/${p.catSlug}`)
  const [canHistoryBack, setCanHistoryBack] = useState(false)
  const palette = useColorsFor(p.slug, p.colored)
  const [color, setColor] = useState(BASE_COLOR)
  const cart = useCart()
  const contract = useContractDiscount()

  useEffect(() => {
    try {
      const from = sessionStorage.getItem('amina:pdp-from')
      if (
        from &&
        (from === '/' ||
          from.startsWith('/catalog/') ||
          from.startsWith('/search') ||
          from.startsWith('/collection'))
      ) {
        setReturnHref(from)
        setCanHistoryBack(window.history.length > 1)
      }
    } catch {}
  }, [p.catSlug])

  const handleBackClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!canHistoryBack) return
    e.preventDefault()
    router.back()
  }

  const pick = palette?.colors.find((c) => c.id === color) ?? null
  const inColor = !!pick && pick.id !== BASE_COLOR
  const normColor = inColor ? color : undefined

  const cartLine = cart.find((l) => l.s === p.slug && (l.c ?? undefined) === normColor)
  const activeQty = cartLine?.q ?? p.minOrder

  const pack = packOf(p.step)
  const baseCatalogPrice = inColor ? withMarkup(p.price, palette!.markup) : p.price
  const originalBasePrice = p.oldPrice
    ? inColor
      ? withMarkup(p.oldPrice, palette!.markup)
      : p.oldPrice
    : baseCatalogPrice

  const volDisc = tierDiscount(activeQty, pack)
  const afterVol = roundMoney(baseCatalogPrice * (1 - volDisc / 100))
  const finalUnitPrice = contract ? roundMoney(afterVol * (1 - contract.pct / 100)) : afterVol

  const totalDiscountPct =
    originalBasePrice > finalUnitPrice ? Math.round((1 - finalUnitPrice / originalBasePrice) * 100) : 0

  const tiers = TIERS.map((t) => ({
    ...t,
    minQty: t.packs * pack,
    unitPr: unitPrice(baseCatalogPrice, t.packs * pack, p.step),
  })).filter((t) => t.minQty > p.minOrder)

  let currentTierPacks: number | null = null
  for (const t of tiers) {
    if (activeQty >= t.minQty) currentTierPacks = t.packs
  }

  const [detailTab, setDetailTab] = useState<'desc' | 'specs'>(p.description ? 'desc' : 'specs')

  const filteredSpecs = p.specs.filter(([l]) => l !== 'Штрих-код GTIN')
  const keySpecs: [string, string][] = [
    ...(p.sku ? [['Артикул', p.sku] as [string, string]] : []),
    ...filteredSpecs.filter(([l]) => l !== 'На паллете, шт.'),
  ].slice(0, 4)

  const renderSpecsTable = () => (
    <dl className="ux-spec-list">
      {p.sku && (
        <div className="ux-spec-row">
          <dt>Артикул</dt>
          <dd>
            <SkuCopy sku={p.sku} variant="inline" className="ux-sku-spec" />
          </dd>
        </div>
      )}
      {filteredSpecs.map(([l, v]) => (
        <div className="ux-spec-row" key={l}>
          <dt>{l}</dt>
          <dd>{v}</dd>
        </div>
      ))}
      <div className="ux-spec-row">
        <dt>Единица продажи</dt>
        <dd>{p.unit}</dd>
      </div>
    </dl>
  )

  return (
    <div className="ux-pdp-page">
      <div className="wrap ux-pdp-wrap">
        <div className="ux-pdp-desktop-nav">
          <Link className="ux-circle-btn" href={returnHref} aria-label={`Назад в ${p.catTitle}`} prefetch={false} onClick={handleBackClick}>
            <Icon name="back" size={18} />
          </Link>
        </div>

        <div className="ux-pdp-hero-card">
          <div className="ux-pdp-grid">
            {/* Студийный постер товара */}
            <div className="ux-pdp-media-col">
              <div className="ux-pdp-hero">
                {/* На телефоне — кнопка «Назад» поверх фото (корзина всегда доступна в нижней панели) */}
                <div className="ux-pdp-float-nav">
                  <Link className="ux-glass-btn" href={returnHref} aria-label={`Назад в ${p.catTitle}`} prefetch={false} onClick={handleBackClick}>
                    <Icon name="back" size={20} />
                  </Link>
                </div>

                <div className="ux-pdp-hero-photo">
                  <ProductImage img={p.img} alt={p.name} cat={p.kind} sizes="(max-width: 760px) 100vw, 540px" eager />
                </div>
              </div>
            </div>

            {/* Правая колонка: цена → цвет → название и характеристики → скидки → кнопка «В корзину» */}
            <div className="ux-pdp-info-col">
              <div className="ux-pdp-price-card">
                <div className="ux-price-stack">
                  <div className="ux-pdp-price-line">
                    <span className={`ux-pdp-price-main${totalDiscountPct > 0 ? ' sale' : ''}`}>
                      {formatMoney(finalUnitPrice)}
                      <span className="ux-price-unit lg"> / {shortUnit(p.unit)}</span>
                    </span>
                    {p.step > 1 && (
                      <span className="ux-price-pack lg">
                        <span className="ux-price-pack-dot" aria-hidden="true">· </span>
                        уп. {fmtQty(p.step)} {shortUnit(p.unit)}
                      </span>
                    )}
                  </div>
                  {totalDiscountPct > 0 && (
                    <div className="ux-price-sale-row">
                      <s className="ux-pdp-price-old">{formatMoney(originalBasePrice)}</s>
                      <span className="ux-disc-badge lg">−{totalDiscountPct}%</span>
                    </div>
                  )}
                </div>
              </div>

              {palette && (
                <div className="ux-pdp-block">
                  <div className="ux-pdp-color-head">
                    <span className="ux-pdp-label">Цвет</span>
                    <span className="ux-pdp-color-val">
                      {pick?.name ?? 'Чёрный'}
                      {inColor ? ` · +${palette.markup}%` : ''}
                    </span>
                  </div>
                  <div className="ux-color-dots" role="radiogroup" aria-label="Цвет">
                    {palette.colors.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        role="radio"
                        aria-checked={color === c.id}
                        aria-label={c.name}
                        title={c.name}
                        className={`ux-color-dot${color === c.id ? ' on' : ''}`}
                        style={{ background: c.hex }}
                        onClick={() => setColor(c.id)}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="ux-pdp-block">
                <h1 className="ux-pdp-title">{p.name}</h1>
                {keySpecs.length > 0 && (
                  <dl className="ux-pdp-keyspecs">
                    {keySpecs.map(([k, v]) => (
                      <div key={k} className="ux-pdp-keyspec-row">
                        <dt>{k}</dt>
                        <dd>{k === 'Артикул' ? <SkuCopy sku={v} variant="inline" className="ux-sku-spec" /> : v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>

              {tiers.length > 0 && (
                <div className="ux-tier-grid" aria-label="Скидки за объём">
                  {tiers.map((t) => (
                    <div key={t.packs} className={`ux-tier-chip${currentTierPacks === t.packs ? ' active' : ''}`}>
                      <span className="ux-tier-chip-disc">−{t.discount}%</span>
                      <span className="ux-tier-chip-price">{formatMoney(t.unitPr)}</span>
                      <span className="ux-tier-chip-qty">
                        от {fmtQty(t.minQty)} {p.unit}.
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="ux-pdp-desktop-buy">
                <div className="ux-pdp-desktop-buy-cta">
                  <CartActionButton s={p.slug} minOrder={p.minOrder} step={p.step} unit={p.unit} color={normColor} size="lg" className="btn-block" />
                </div>
              </div>

              {/* Блок с выбором: сначала Описание, затем Характеристики */}
              <section id="pdp-details" className="ux-pdp-details-card" aria-label="Подробная информация">
                {p.description ? (
                  <>
                    <div className="ux-pdp-tabs" role="tablist" aria-label="Описание и характеристики">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={detailTab === 'desc'}
                        className={`ux-pdp-tab${detailTab === 'desc' ? ' on' : ''}`}
                        onClick={() => setDetailTab('desc')}
                      >
                        Описание
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={detailTab === 'specs'}
                        className={`ux-pdp-tab${detailTab === 'specs' ? ' on' : ''}`}
                        onClick={() => setDetailTab('specs')}
                      >
                        Характеристики
                      </button>
                    </div>
                    <div className="ux-pdp-tab-panel" role="tabpanel">
                      {detailTab === 'desc' ? <p className="ux-about-desc">{p.description}</p> : renderSpecsTable()}
                    </div>
                  </>
                ) : (
                  <div className="ux-pdp-detail-sec">
                    <h2 className="ux-pdp-h2">Характеристики</h2>
                    {renderSpecsTable()}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="ux-sheet-card ux-pdp-related">
            <h2 className="ux-pdp-h2">Вместе с этим покупают</h2>
            <div className="grid cols-4 pgrid ux-pgrid">
              {related.map((item) => (
                <ProductCard key={item.slug} p={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Закреплённая нижняя панель покупки на телефоне */}
      <div className="ux-pdp-sticky-mobile">
        <div className="ux-pdp-bar">
          <div className="ux-pdp-bar-price">
            <div className="ux-pdp-bar-nums">
              {totalDiscountPct > 0 && (
                <div className="ux-price-sale-row">
                  <s className="ux-price-old">{formatMoney(originalBasePrice)}</s>
                  <span className="ux-disc-badge">−{totalDiscountPct}%</span>
                </div>
              )}
              <span className={`ux-pdp-bar-cur${totalDiscountPct > 0 ? ' sale' : ''}`}>
                {formatMoney(finalUnitPrice)}
                <span className="ux-price-unit"> / {shortUnit(p.unit)}</span>
              </span>
            </div>
          </div>
          <div className="ux-pdp-bar-cta">
            <CartActionButton s={p.slug} minOrder={p.minOrder} step={p.step} unit={p.unit} color={normColor} size="lg" className="btn-block" />
          </div>
        </div>
      </div>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { CardItem } from '@/lib/card'
import { BASE_COLOR } from '@/lib/cms-content'
import { useContractDiscount } from '@/lib/client/auth'
import { useCart, useCartCount } from '@/lib/client/cart'
import { useColorsFor } from '@/lib/client/cms'
import { formatMoney, fmtQty, packOf, roundMoney, tierDiscount, TIERS, unitPrice, withMarkup } from '@/lib/pricing'
import { CartActionButton } from './cart-controls'
import { Icon } from './Icon'
import { ProductCard } from './ProductCard'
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
 * На телефоне — полноэкранный вид без лишней шапки/подвала/таббара, плавающая кнопка «Назад» и корзина поверх фото,
 * студийный постер с мягкой инфографикой, скруглённый белый лист с ценой, цветами, скидками и нижней панелью покупки.
 */
export function ProductDetailView({ p, related }: { p: ProductDetailData; related: CardItem[] }) {
  const palette = useColorsFor(p.slug, p.colored)
  const [color, setColor] = useState(BASE_COLOR)
  const [overlayOpen, setOverlayOpen] = useState(false)
  const [aboutTab, setAboutTab] = useState<'specs' | 'desc'>('specs')
  const cart = useCart()
  const cartCount = useCartCount()
  const contract = useContractDiscount()

  useEffect(() => {
    if (!overlayOpen) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOverlayOpen(false)
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', esc)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', esc)
    }
  }, [overlayOpen])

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

  const bestTier = tiers[tiers.length - 1]
  const formatTone = p.badge === 'ЛИТОЙ' ? 'solid' : p.badge === 'ФОРМОВАННЫЙ' ? 'soft' : 'neutral'
  const formatText =
    p.badge === 'ЛИТОЙ'
      ? 'Литой'
      : p.badge === 'ФОРМОВАННЫЙ'
        ? 'Мягкий'
        : p.badge
          ? p.badge.charAt(0) + p.badge.slice(1).toLowerCase()
          : null

  const renderSpecsTable = () => (
    <dl className="ux-spec-list">
      {p.sku && (
        <div className="ux-spec-row">
          <dt>Артикул</dt>
          <dd>{p.sku}</dd>
        </div>
      )}
      {p.specs.map(([l, v]) => (
        <div className="ux-spec-row" key={l}>
          <dt>{l}</dt>
          <dd>{v}</dd>
        </div>
      ))}
      {pack > 1 && (
        <div className="ux-spec-row">
          <dt>В {p.own ? 'коробке' : 'упаковке'}</dt>
          <dd>
            {fmtQty(pack)} {p.unit}
          </dd>
        </div>
      )}
      <div className="ux-spec-row">
        <dt>Единица продажи</dt>
        <dd>{p.unit}</dd>
      </div>
    </dl>
  )

  const renderBuyBar = (inOverlay = false) => (
    <div className={`ux-pdp-bar${inOverlay ? ' in-overlay' : ''}`}>
      <div className="ux-pdp-bar-price">
        {totalDiscountPct > 0 && <span className="ux-disc-badge lg">−{totalDiscountPct}%</span>}
        <div className="ux-pdp-bar-nums">
          {totalDiscountPct > 0 && <s className="ux-price-old">{formatMoney(originalBasePrice)}</s>}
          <span className={`ux-pdp-bar-cur${totalDiscountPct > 0 ? ' sale' : ''}`}>{formatMoney(finalUnitPrice)}</span>
        </div>
      </div>
      <div className="ux-pdp-bar-cta">
        <CartActionButton s={p.slug} minOrder={p.minOrder} step={p.step} color={normColor} size="lg" className="btn-block" />
      </div>
    </div>
  )

  return (
    <div className="ux-pdp-page">
      <div className="wrap ux-pdp-wrap">
        <div className="ux-pdp-desktop-nav">
          <Link className="ux-soft-back-pill" href={`/catalog/${p.catSlug}`}>
            <Icon name="back" size={16} />
            <span>{p.catTitle}</span>
          </Link>
        </div>

        <div className="ux-pdp-grid">
          {/* Студийный постер товара + на ПК встроенные вкладки характеристик/описания */}
          <div className="ux-pdp-media-col">
            <div className="ux-pdp-hero">
              {/* На телефоне — плавающая навигация прямо поверх фото (как в WB/Ozon) */}
              <div className="ux-pdp-float-nav">
                <Link className="ux-glass-btn" href={`/catalog/${p.catSlug}`} aria-label={`Назад в ${p.catTitle}`}>
                  <Icon name="back" size={20} />
                </Link>
                <Link className="ux-glass-btn" href="/cart" aria-label="Корзина">
                  <Icon name="cart" size={20} />
                  {cartCount > 0 && <span className="ux-glass-badge">{cartCount}</span>}
                </Link>
              </div>

              {/* Аккуратная WB-инфографика на герое */}
              <div className="ux-pdp-hero-photo">
                <ProductImage img={p.img} alt={p.name} cat={p.kind} sizes="(max-width: 760px) 100vw, 560px" eager />
              </div>

              {(formatText || p.volLabel || p.dims || pack > 1) && (
                <div className="ux-pdp-hero-pills">
                  {formatText && <span className={`ux-tag-format lg ${formatTone}`}>{formatText}</span>}
                  {p.dims && <span className="ux-tag-spec lg">{p.dims}</span>}
                  {p.volLabel && <span className="ux-tag-vol lg">{p.volLabel}</span>}
                  {pack > 1 && (
                    <span className="ux-tag-pack lg">
                      {fmtQty(pack)} {p.unit}. в {p.own ? 'коробке' : 'уп.'}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* На компьютере характеристики и описание встроены прямо в страницу */}
            <div className="ux-pdp-desktop-about">
              <div className="ux-seg-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  className={`ux-seg-tab${aboutTab === 'specs' ? ' on' : ''}`}
                  aria-selected={aboutTab === 'specs'}
                  onClick={() => setAboutTab('specs')}
                >
                  Характеристики
                </button>
                {p.description && (
                  <button
                    type="button"
                    role="tab"
                    className={`ux-seg-tab${aboutTab === 'desc' ? ' on' : ''}`}
                    aria-selected={aboutTab === 'desc'}
                    onClick={() => setAboutTab('desc')}
                  >
                    Описание
                  </button>
                )}
              </div>
              <div className="ux-about-content">
                {aboutTab === 'specs' ? renderSpecsTable() : <p className="ux-about-desc">{p.description}</p>}
              </div>
            </div>
          </div>

          {/* Белый скруглённый лист с ценой, цветами, описанием и скидками */}
          <div className="ux-pdp-info-col">
            <div className="ux-pdp-price-card">
              <div className="ux-pdp-price-line">
                <span className={`ux-pdp-price-main${totalDiscountPct > 0 ? ' sale' : ''}`}>
                  {formatMoney(finalUnitPrice)}
                </span>
                {totalDiscountPct > 0 && <s className="ux-pdp-price-old">{formatMoney(originalBasePrice)}</s>}
                {totalDiscountPct > 0 && <span className="ux-disc-badge lg">−{totalDiscountPct}%</span>}
              </div>
              {bestTier && (
                <div className="ux-pdp-disc-pill">
                  Скидка {bestTier.discount}% от {fmtQty(bestTier.minQty)} {p.unit}.
                </div>
              )}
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
              {p.description && <p className="ux-pdp-short-desc">{p.description}</p>}
              <button
                type="button"
                className="ux-pdp-about-link"
                onClick={() => {
                  setAboutTab(p.specs.length ? 'specs' : 'desc')
                  setOverlayOpen(true)
                }}
              >
                <span>О товаре</span>
                <Icon name="chev" size={16} />
              </button>
            </div>

            {/* На ПК блок покупки встроен сюда */}
            <div className="ux-pdp-desktop-buy">{renderBuyBar(false)}</div>

            {tiers.length > 0 && (
              <div className="ux-pdp-block">
                <h2 className="ux-pdp-h2">Скидки за объём</h2>
                <div className="ux-tiers-card">
                  {tiers.map((t) => (
                    <div key={t.packs} className={`ux-tier-row${activeQty >= t.minQty ? ' active' : ''}`}>
                      <span className="ux-tier-qty">
                        от {fmtQty(t.minQty)} {p.unit}.
                      </span>
                      <span className="ux-tier-disc">−{t.discount}%</span>
                      <span className="ux-tier-price">{formatMoney(t.unitPr)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {related.length > 0 && (
          <section className="ux-pdp-related">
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
      <div className="ux-pdp-sticky-mobile">{renderBuyBar(false)}</div>

      {/* Оверлей «О товаре» на телефоне */}
      {overlayOpen && (
        <div className="ux-about-overlay" role="dialog" aria-modal="true" aria-label="О товаре">
          <div className="ux-about-overlay-head">
            <div className="ux-seg-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                className={`ux-seg-tab${aboutTab === 'specs' ? ' on' : ''}`}
                aria-selected={aboutTab === 'specs'}
                onClick={() => setAboutTab('specs')}
              >
                Характеристики
              </button>
              <button
                type="button"
                role="tab"
                className={`ux-seg-tab${aboutTab === 'desc' ? ' on' : ''}`}
                aria-selected={aboutTab === 'desc'}
                onClick={() => setAboutTab('desc')}
              >
                Описание
              </button>
            </div>
            <button
              type="button"
              className="ux-circle-btn"
              aria-label="Закрыть"
              onClick={() => setOverlayOpen(false)}
            >
              <Icon name="close" size={18} />
            </button>
          </div>

          <div className="ux-about-overlay-body">
            {aboutTab === 'specs' ? (
              renderSpecsTable()
            ) : (
              <p className="ux-about-desc">{p.description || 'Описание готовится'}</p>
            )}
          </div>

          <div className="ux-about-overlay-foot">{renderBuyBar(true)}</div>
        </div>
      )}
    </div>
  )
}

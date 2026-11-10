import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { BuyBox } from '@/components/cart-controls'
import { Icon } from '@/components/Icon'
import { ProductGrid } from '@/components/ProductCard'
import { RequestForm } from '@/components/RequestForm'
import { PerRegion, ProductImage, R, stockChip } from '@/components/ui'
import { cardsOf, getCategory, getProduct, products, productsIn } from '@/lib/catalog'
import { formatMoney, fmtQty, TIERS, unitPrice } from '@/lib/pricing'
import { REGIONS } from '@/lib/regions'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => products.map((p) => ({ slug: p.slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProduct((await params).slug)
  if (!p) return {}
  const spec = p.specs.map(([l, v]) => `${l}: ${v}`).join(', ')
  return { title: p.name, description: `${p.name}. ${spec}. Производитель Amina, опт.`.slice(0, 300) }
}

export default async function ProductPage({ params }: Props) {
  const p = getProduct((await params).slug)
  if (!p) notFound()
  const cat = getCategory(p.cat)!
  const parent = cat.parent ? getCategory(cat.parent) : undefined
  const related = cardsOf(productsIn(cat.slug).filter((x) => x.slug !== p.slug)).slice(0, 4)
  const tiers = TIERS.filter((t) => t.minQty > p.minOrder)

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/catalog">Каталог</Link>
        {parent && (
          <>
            <span>/</span>
            <Link href={`/catalog/${parent.slug}`} prefetch={false}>{parent.title}</Link>
          </>
        )}
        <span>/</span>
        <Link href={`/catalog/${cat.slug}`} prefetch={false}>{cat.title}</Link>
      </nav>

      <div className="pdp">
        <div className="gallery-main">
          <ProductImage img={p.img} alt={p.name} cat={p.kind} sizes="(max-width: 1100px) 92vw, 600px" eager />
        </div>

        <div className="pdp-info">
          {p.sku && <div className="eyebrow">Артикул {p.sku}</div>}
          <h1>{p.name}</h1>
          <div className="row chips-row">
            {stockChip(p)}
            {p.minOrder > 1 && <span className="chip">Мин. партия {p.minOrder} {p.unit}</span>}
            {p.palletQty ? <span className="chip">{p.palletQty} шт на паллете</span> : null}
            {p.realPrice && <R by={<span className="chip chip-green">цена с amina.by</span>} ru={<span className="chip chip-clay">пересчёт из BYN, демо</span>} kz={<span className="chip chip-clay">пересчёт из BYN, демо</span>} />}
          </div>

          {p.price ? (
            <>
              <div className="pdp-price">
                <PerRegion render={(c) => formatMoney(p.price![c], c)} />
                <small> / {p.unit}</small>
              </div>
              <p className="tiny dim">
                <PerRegion render={(c) => `Цена для ${REGIONS[c].nameIn} в ${REGIONS[c].currency} без доставки. Скидка по договору вашего юрлица применится при оформлении`} />
              </p>
              <table className="tiers" aria-label="Цена от объёма">
                <thead>
                  <tr>
                    <th>Количество</th>
                    <th>Скидка</th>
                    <th>Цена за {p.unit}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>от {fmtQty(p.minOrder)}</td>
                    <td>—</td>
                    <td className="mono"><PerRegion render={(c) => formatMoney(p.price![c], c)} /></td>
                  </tr>
                  {tiers.map((t) => (
                    <tr key={t.minQty}>
                      <td>от {fmtQty(t.minQty)}</td>
                      <td className="good">−{t.discount}%</td>
                      <td className="mono"><PerRegion render={(c) => formatMoney(unitPrice(p.price![c], t.minQty, c), c)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <BuyBox s={p.slug} prices={p.price} minOrder={p.minOrder} step={p.step} unit={p.unit} palletQty={p.palletQty} />
              <div className="note">
                <Icon name="shield" size={15} />
                <span>Заказ оформляется на ваше юрлицо: оплата по счёту или с отсрочкой по договору, счёт и накладные в личном кабинете</span>
              </div>
            </>
          ) : (
            <div className="buybox" id="quote">
              <div className="alert alert-info">Цена зависит от объёма и условий отгрузки. Менеджер рассчитает её в течение рабочего дня</div>
              <RequestForm kind="quote" subject={`Запрос цены: ${p.name}`} items={[{ s: p.slug, name: p.name, qty: 0, unit: p.unit }]} withQty unit={p.unit} submitLabel="Запросить цену" />
            </div>
          )}

          <div className="panel specs-panel">
            <h2 className="h3">Характеристики</h2>
            <table className="spec-table">
              <tbody>
                {p.sku && (
                  <tr>
                    <td>Артикул</td>
                    <td>{p.sku}</td>
                  </tr>
                )}
                {p.specs.map(([l, v]) => (
                  <tr key={l}>
                    <td>{l}</td>
                    <td>{v}</td>
                  </tr>
                ))}
                <tr>
                  <td>Единица продажи</td>
                  <td>{p.unit}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {p.description && (
            <div className="panel">
              <h2 className="h3">Описание</h2>
              <p className="small muted desc">{p.description}</p>
            </div>
          )}
          <p className="tiny dim">
            <a className="link" href={p.src} target="_blank" rel="noopener noreferrer">
              Эта позиция на текущем сайте amina.by ↗
            </a>
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section" style={{ paddingTop: 8 }}>
          <div className="section-head">
            <div>
              <div className="eyebrow">{cat.title}</div>
              <h2>Из этой категории</h2>
            </div>
          </div>
          <ProductGrid items={related} />
        </section>
      )}
    </div>
  )
}

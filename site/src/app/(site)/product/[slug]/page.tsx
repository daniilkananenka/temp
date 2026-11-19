import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BuyBox, ContractPrice, StockChip } from '@/components/cart-controls'
import { Icon } from '@/components/Icon'
import { ProductGrid } from '@/components/ProductCard'
import { ProductImage } from '@/components/ui'
import { cardsOf, getCategory, getProduct, products, productsIn } from '@/lib/catalog'
import { formatMoney, fmtQty, packOf, packWord, TIERS, unitPrice } from '@/lib/pricing'
import { SITE } from '@/lib/site'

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
  const pack = packOf(p.step)
  const word = pack > 1 ? packWord(p.own) : p.unit
  const tiers = TIERS.map((t) => ({ ...t, minQty: t.packs * pack })).filter((t) => t.minQty > p.minOrder)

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
            <StockChip stock={p.stock} />
            {pack > 1 && <span className="chip">В {packWord(p.own) === 'кор.' ? 'коробке' : 'упаковке'} {fmtQty(pack)} {p.unit}</span>}
            {p.palletQty ? <span className="chip">{p.palletQty} шт на паллете</span> : null}
          </div>

          <div className="pdp-price">
            {p.oldPrice ? <s className="price-old">{formatMoney(p.oldPrice)}</s> : null}
            <span className={p.oldPrice ? 'price-sale' : undefined}>{formatMoney(p.price)}</span>
            <small> / {p.unit}</small>
            {p.sale ? <span className="sale-badge inline">−{p.sale}%</span> : null}
          </div>
          <ContractPrice price={p.price} unit={p.unit} />
          <p className="tiny dim">
            Цена в {SITE.currency} без доставки. Скидка по договору вашей организации применится при оформлении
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
                <td>
                  от {pack > 1 ? `1 ${word}` : fmtQty(p.minOrder)}
                </td>
                <td>—</td>
                <td className="mono">{formatMoney(p.price)}</td>
              </tr>
              {tiers.map((t) => (
                <tr key={t.packs}>
                  <td>
                    от {fmtQty(t.packs)} {word}
                    {pack > 1 && <span className="tiny dim"> · {fmtQty(t.minQty)} {p.unit}</span>}
                  </td>
                  <td className="good">−{t.discount}%</td>
                  <td className="mono">{formatMoney(unitPrice(p.price, t.minQty, p.step))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <BuyBox s={p.slug} colored={p.colored} price={p.price} minOrder={p.minOrder} step={p.step} unit={p.unit} palletQty={p.palletQty} own={p.own} />
          {/* Нужно меньше коробки — в розницу на Wildberries */}
          <a className="wb-btn" href={SITE.wbUrl} target="_blank" rel="noopener noreferrer">
            <span className="wb-logo" aria-hidden="true">WB</span>
            <span className="wb-text">
              <b>Купить в розницу на Wildberries</b>
              <span>Поштучно, с доставкой в пункт выдачи</span>
            </span>
            <Icon name="external" size={15} />
          </a>
          <div className="note">
            <Icon name="doc" size={15} />
            <span>Счёт на товар из наличия приходит в кабинет сразу после заказа. Организации и ИП платят по счёту, частные лица — через ЕРИП или при получении</span>
          </div>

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

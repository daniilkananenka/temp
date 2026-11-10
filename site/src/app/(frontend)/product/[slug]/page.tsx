import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import type { Category, Media, Product } from '@/payload-types'
import { BuyBox } from '@/components/CartControls'
import { Icon } from '@/components/Icon'
import { ProductCard } from '@/components/ProductCard'
import { ProductImage } from '@/components/ProductImage'
import { RequestForm } from '@/components/RequestForm'
import type { RegionCode } from '@/lib/constants'
import { formatMoney, unitPrice } from '@/lib/pricing'
import { currencyOf, getAllRegions, getCustomer, getPayloadClient, getPricing, getRegion, getVisibleProduct, priceIn, regionProductWhere, siteUrl } from '@/lib/site'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const p = await getVisibleProduct(slug)
  if (!p) return { title: 'Товар не найден' }
  const regions = await getAllRegions()
  const spec = (p.specs ?? []).filter((s) => s.label !== 'Артикул').map((s) => `${s.label}: ${s.value}`).join(', ')
  const img = (p.images?.[0] as Media | undefined)?.url
  return {
    title: p.name,
    description: `${p.name}. ${spec}. Производитель Amina, опт и розница.`.slice(0, 300),
    // hreflang между тремя доменами — поисковики перестают считать карточки дублями (Н12)
    alternates: {
      canonical: `/product/${p.slug}`,
      languages: Object.fromEntries(regions.map((r) => [`ru-${r.code.toUpperCase()}`, `https://${r.domain}/product/${p.slug}`])),
    },
    openGraph: img ? { images: [{ url: img }] } : undefined,
  }
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const p = await getVisibleProduct(slug)
  if (!p) notFound() // служебные позиции и скрытые в этой стране товары не открываются (Н1)
  const region = await getRegion()
  const code = region.code as RegionCode
  const currency = currencyOf(region)
  const { tiers } = await getPricing()
  const customer = await getCustomer()
  const payload = await getPayloadClient()
  const cat = p.category as Category
  const price = priceIn(p, code)
  const images = (p.images ?? []).filter((m) => typeof m === 'object') as Media[]
  const minOrder = p.minOrder ?? 1
  const discount = customer?.discount ?? 0

  const related = await payload.find({
    collection: 'products',
    where: await regionProductWhere(code, [{ id: { not_equals: p.id } }], [cat.id]),
    depth: 1,
    limit: 4,
    sort: ['-featured', 'name'],
  })

  // Микроразметка с валютой страны (Н2) и реальным статусом наличия (Н12)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    sku: p.sku ?? undefined,
    gtin13: p.tech?.gtin ?? undefined,
    brand: { '@type': 'Brand', name: 'Amina' },
    image: images[0]?.url ? new URL(images[0].url, siteUrl()).toString() : undefined,
    category: cat.title,
    offers:
      price != null
        ? {
            '@type': 'Offer',
            price,
            priceCurrency: region.currency,
            availability: p.availability === 'in_stock' ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder',
            url: `https://${region.domain}/product/${p.slug}`,
            seller: { '@type': 'Organization', name: region.legalEntity ?? 'Amina' },
          }
        : undefined,
  }

  return (
    <div className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        <Link href="/catalog">Каталог</Link>
        <span>/</span>
        <Link href={`/catalog/${cat.slug}`}>{cat.title}</Link>
      </nav>

      <div className="pdp">
        <div className="stack">
          <div className="gallery-main">
            <ProductImage media={images[0]} alt={p.name} categorySlug={cat.slug} size="full" eager />
          </div>
          {images.length === 0 && (
            <p className="tiny dim">
              Фото для этой позиции ещё не загружено. В админке такие товары видны на стартовой панели в блоке «Качество каталога».
            </p>
          )}
        </div>

        <div>
          <div className="eyebrow">
            {cat.title}
            {p.sku ? ` · ${p.sku}` : ''}
          </div>
          <h1>{p.name}</h1>
          <div className="row" style={{ marginBottom: 18 }}>
            <span className={`chip ${p.availability === 'in_stock' ? 'chip-green' : 'chip-amber'}`}>
              <Icon name={p.availability === 'in_stock' ? 'check' : 'clock'} size={12} /> {p.availability === 'in_stock' ? 'В наличии' : 'Под заказ'}
            </span>
            {minOrder > 1 && (
              <span className="chip">
                Мин. партия {minOrder} {p.unit}
              </span>
            )}
            {p.palletQty ? <span className="chip">{p.palletQty} шт на паллете</span> : null}
            <span className={`chip ${p.priceSource === 'site' ? 'chip-green' : 'chip-clay'}`}>{p.priceSource === 'site' ? 'цена с текущего сайта' : 'демо-цена'}</span>
          </div>

          {price != null ? (
            <>
              <div className="pdp-price">
                {formatMoney(price, currency)}
                <small> / {p.unit}</small>
              </div>
              <p className="tiny dim" style={{ marginTop: 8 }}>
                Цена для {region.name === 'Беларусь' ? 'Беларуси' : region.name === 'Россия' ? 'России' : 'Казахстана'} в {region.currency}, без учёта доставки.
                {discount > 0 && ` Ваша скидка ${discount}% применится при оформлении.`}
              </p>
              {tiers.length > 0 && (
                <div className="tiers" aria-label="Скидка от объёма">
                  <div className="on">
                    <span>от {minOrder} {p.unit}</span>
                    <b>{formatMoney(price, currency)}</b>
                  </div>
                  {tiers
                    .filter((t) => t.minQty > minOrder)
                    .map((t) => (
                      <div key={t.minQty}>
                        <span>
                          от {t.minQty.toLocaleString('ru-RU')} · −{t.discount}%
                        </span>
                        <b>{formatMoney(unitPrice(price, t.minQty, tiers, 0, currency.digits), currency)}</b>
                      </div>
                    ))}
                </div>
              )}
              <BuyBox id={p.id} sku={p.sku} minOrder={minOrder} unit={p.unit ?? 'шт'} base={price} tiers={tiers} currency={currency} />
              <div className="note" style={{ marginTop: 12 }}>
                <Icon name="shield" size={15} />
                <span>Для юрлиц — счёт и договор, безналичный расчёт. Персональный менеджер видит историю ваших заказов и заявок.</span>
              </div>
            </>
          ) : (
            <div className="buybox" id="quote">
              <div className="alert alert-info">Цена этой позиции зависит от объёма и условий отгрузки — менеджер рассчитает её в течение рабочего дня.</div>
              <RequestForm
                type="quote"
                subject={`Запрос цены: ${p.name}`}
                source={`/product/${p.slug}`}
                items={[{ product: p.id, unit: p.unit ?? 'шт' }]}
                withCompany
                withMessage
                messageLabel="Количество и сроки"
                submitLabel="Запросить цену"
                loggedIn={Boolean(customer)}
                defaults={customer ? { name: customer.contactName ?? '', phone: customer.phone ?? '', email: customer.email, company: customer.company } : undefined}
              />
            </div>
          )}

          <div className="panel" style={{ marginTop: 20 }}>
            <h3>Характеристики</h3>
            <table className="spec-table">
              <tbody>
                {(p.specs ?? []).map((s) => (
                  <tr key={s.id ?? s.label}>
                    <td>{s.label}</td>
                    <td>{s.value}</td>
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
            <div className="prose" style={{ marginTop: 20 }}>
              <RichText data={p.description} />
            </div>
          )}
          {p.sourceUrl && (
            <p className="tiny dim" style={{ marginTop: 14 }}>
              <a className="link" href={p.sourceUrl} target="_blank" rel="noopener noreferrer">
                Эта позиция на текущем сайте aminaplast.ru ↗
              </a>
            </p>
          )}
        </div>
      </div>

      {related.docs.length > 0 && (
        <section className="section" style={{ paddingTop: 8 }}>
          <div className="section-head">
            <div>
              <div className="eyebrow">{cat.title}</div>
              <h2 style={{ fontSize: 24 }}>Из этой категории</h2>
            </div>
          </div>
          <div className="grid cols-4">
            {(related.docs as Product[]).map((r) => (
              <ProductCard key={r.id} p={r} region={code} currency={currency} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

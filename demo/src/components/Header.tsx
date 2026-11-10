import Link from 'next/link'
import React, { Suspense } from 'react'
import type { Product, Region } from '@/payload-types'
import type { RegionCode } from '@/lib/constants'
import { formatMoney, unitPrice } from '@/lib/pricing'
import {
  currencyOf,
  getAllRegions,
  getCategories,
  getCustomer,
  getPayloadClient,
  getPricing,
  getRegion,
  priceIn,
  readCart,
  regionProductWhere,
} from '@/lib/site'
import { ContactLink, RegionSwitch, SearchBox } from './HeaderClient'
import { Icon, LogoMark } from './Icon'

type Phone = NonNullable<Region['phones']>[number]
export const contactHref = (ph: Phone) => {
  const digits = ph.tel.replace(/[^\d]/g, '')
  if (ph.kind === 'viber') return `viber://chat?number=%2B${digits}`
  if (ph.kind === 'whatsapp') return `https://wa.me/${digits}`
  if (ph.kind === 'telegram') return `https://t.me/+${digits}`
  return `tel:+${digits}`
}

async function cartSummary(region: RegionCode) {
  const cart = await readCart()
  if (!cart.length) return { count: 0, sum: 0 }
  const payload = await getPayloadClient()
  const where = await regionProductWhere(region, [{ id: { in: cart.map((c) => c.id) } }])
  const res = await payload.find({ collection: 'products', where, depth: 0, limit: cart.length, pagination: false })
  const { tiers } = await getPricing()
  let sum = 0
  for (const c of cart) {
    const p = res.docs.find((d) => d.id === c.id) as Product | undefined
    if (!p) continue
    const up = unitPrice(priceIn(p, region), c.qty, tiers)
    if (up != null) sum += up * c.qty
  }
  return { count: cart.length, sum }
}

export async function Header() {
  const [region, regions, customer, cats] = await Promise.all([getRegion(), getAllRegions(), getCustomer(), getCategories()])
  const code = region.code as RegionCode
  const cart = await cartSummary(code)
  const currency = currencyOf(region)
  const phone = region.phones?.find((p) => p.kind === 'phone')
  const top = cats.filter((c) => c.parent == null || !cats.some((x) => x.id === c.parent))

  return (
    <>
      <header className="site-header">
        <div className="wrap header-main">
          <Link className="logo" href="/" aria-label="Amina — на главную">
            <LogoMark size={38} />
            <span className="logo-text">
              <b>AMINA</b>
              <span>тара для рассады</span>
            </span>
          </Link>
          <Suspense fallback={<div className="search" />}>
            <SearchBox />
          </Suspense>
          <div className="header-actions">
            <Link className="icon-btn" href="/calculator">
              <Icon name="calc" size={20} />
              <span>Калькулятор</span>
            </Link>
            <Link className="icon-btn" href="/account">
              <Icon name="user" size={20} />
              <span>{customer ? customer.company.replace(/\s*\(демо\)/, '').slice(0, 18) : 'Кабинет'}</span>
            </Link>
            <Link className="icon-btn" href="/cart" aria-label={`Корзина, позиций: ${cart.count}`}>
              <Icon name="cart" size={20} />
              {cart.count > 0 && <span className="badge">{cart.count}</span>}
              <span className="cart-sum">{cart.count > 0 ? formatMoney(cart.sum, { ...currency, digits: 0 }) : 'Корзина'}</span>
            </Link>
          </div>
        </div>
        <div className="wrap mobile-search">
          <Suspense fallback={null}>
            <SearchBox id="q-mobile" />
          </Suspense>
        </div>
        <nav className="nav" aria-label="Каталог">
          <div className="wrap">
            <div className="nav-links">
              <Link className="nav-catalog" href="/catalog">
                <Icon name="grid" size={14} /> Весь каталог
              </Link>
              {top.map((c) => (
                <Link key={c.id} href={`/catalog/${c.slug}`}>
                  {c.title}
                </Link>
              ))}
              <Link href="/info/custom">На заказ</Link>
              <Link href="/info/delivery">Доставка и оплата</Link>
            </div>
            <div className="nav-side">
              {phone && (
                <ContactLink href={contactHref(phone)} kind="phone" className="nav-phone hide-sm">
                  {phone.display}
                </ContactLink>
              )}
              <RegionSwitch current={code} regions={regions.map((r) => ({ code: r.code, currency: r.currency }))} />
            </div>
          </div>
        </nav>
      </header>
    </>
  )
}

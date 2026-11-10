import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { clearCartAction } from '../actions'
import { CartQty, RemoveFromCart } from '@/components/CartControls'
import { Icon, KindIcon } from '@/components/Icon'
import { ProductImage } from '@/components/ProductImage'
import { loadCart } from '@/lib/cart'
import { formatMoney } from '@/lib/pricing'
import { currencyOf } from '@/lib/site'

export const metadata: Metadata = { title: 'Корзина', robots: { index: false } }

export default async function CartPage() {
  const cart = await loadCart()
  const currency = currencyOf(cart.region)

  if (!cart.rows.length) {
    return (
      <div className="wrap">
        <div className="panel empty" style={{ margin: '40px 0 64px' }}>
          <div style={{ width: 84, margin: '0 auto 14px', color: 'var(--green)' }}>
            <KindIcon kind="pot" />
          </div>
          <h2>Корзина пуста</h2>
          <p className="muted" style={{ margin: '8px auto 18px', maxWidth: '52ch' }}>
            Добавьте позиции из каталога или посчитайте комплект в калькуляторе питомниковода — он сам соберёт список.
          </p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <Link className="btn btn-primary" href="/catalog">
              В каталог
            </Link>
            <Link className="btn btn-ghost" href="/calculator">
              <Icon name="bolt" size={15} /> Калькулятор
            </Link>
          </div>
          {cart.hidden > 0 && <p className="tiny dim" style={{ marginTop: 14 }}>Позиции из корзины не продаются в стране «{cart.region.name}».</p>}
        </div>
      </div>
    )
  }

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        <span>Корзина</span>
      </nav>
      <div className="section-head" style={{ margin: '16px 0 0' }}>
        <h1 style={{ fontSize: 28 }}>Корзина · {cart.rows.length} поз.</h1>
        <form action={clearCartAction}>
          <button className="link-btn">Очистить корзину</button>
        </form>
      </div>
      <div className="cart">
        <div className="cart-items">
          {cart.hidden > 0 && <div className="alert alert-info">{cart.hidden} поз. не продаются в стране «{cart.region.name}» и не попадут в заказ.</div>}
          {cart.rows.map((r) => (
            <div className="cart-row" key={r.product.id}>
              <Link className="ci" href={`/product/${r.product.slug}`}>
                <ProductImage media={r.image} alt={r.product.name} categorySlug={r.categorySlug} />
              </Link>
              <div style={{ minWidth: 0 }}>
                <Link href={`/product/${r.product.slug}`} className="name">
                  {r.product.name}
                </Link>
                <div className="meta">
                  {r.product.sku ? `${r.product.sku} · ` : ''}
                  {r.unitPrice != null ? `${formatMoney(r.unitPrice, currency)} / ${r.product.unit}` : 'цена по запросу'}
                  {(r.product.minOrder ?? 1) > 1 ? ` · кратно ${r.product.minOrder}` : ''}
                </div>
                {r.tierDiscount > 0 && (
                  <span className="chip chip-green" style={{ marginTop: 6 }}>
                    −{r.tierDiscount}% за объём
                  </span>
                )}
              </div>
              <div className="right">
                <CartQty id={r.product.id} qty={r.qty} minOrder={r.product.minOrder ?? 1} />
                <div className="mono" style={{ fontWeight: 600 }}>
                  {r.lineTotal != null ? formatMoney(r.lineTotal, currency) : <span className="chip chip-amber">рассчитает менеджер</span>}
                </div>
                <RemoveFromCart id={r.product.id} />
              </div>
            </div>
          ))}
        </div>
        <aside className="summary">
          <div className="line">
            <span>Товары</span>
            <span className="mono">{formatMoney(cart.subtotal, currency)}</span>
          </div>
          {cart.discountPct > 0 && (
            <div className="line" style={{ color: 'var(--green)' }}>
              <span>Ваша скидка {cart.discountPct}%</span>
              <span className="mono">−{formatMoney(cart.discount, currency)}</span>
            </div>
          )}
          <div className="line">
            <span>Ориентировочный вес</span>
            <span className="mono">{Math.round(cart.weight).toLocaleString('ru-RU')} кг</span>
          </div>
          <div className="line">
            <span>Доставка</span>
            <span className="muted small">на следующем шаге</span>
          </div>
          {cart.missing && <div className="alert alert-info" style={{ margin: '8px 0' }}>Часть позиций без цены — менеджер пришлёт расчёт после оформления.</div>}
          <div className="line total">
            <span>Итого</span>
            <span className="mono">{formatMoney(cart.subtotal - cart.discount, currency)}</span>
          </div>
          <Link className="btn btn-primary btn-block btn-lg" href="/checkout" style={{ marginTop: 14 }}>
            Оформить заказ
          </Link>
          {!cart.customer && (
            <p className="tiny dim" style={{ marginTop: 12 }}>
              Постоянный клиент?{' '}
              <Link className="link" href="/account">
                Войдите
              </Link>{' '}
              — применится ваша скидка и реквизиты подставятся сами.
            </p>
          )}
        </aside>
      </div>
    </div>
  )
}

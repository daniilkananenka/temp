import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import React from 'react'
import { CheckoutForm } from '@/components/CheckoutForm'
import { loadCart } from '@/lib/cart'
import { roundMoney } from '@/lib/pricing'
import { currencyOf } from '@/lib/site'

export const metadata: Metadata = { title: 'Оформление заказа', robots: { index: false } }

export default async function CheckoutPage() {
  const cart = await loadCart()
  if (!cart.rows.length) redirect('/cart')
  const r = cart.region
  const digits = r.fractionDigits ?? 2
  const c = cart.customer
  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        <Link href="/cart">Корзина</Link>
        <span>/</span>
        <span>Оформление</span>
      </nav>
      <div className="section-head" style={{ margin: '16px 0 0' }}>
        <div>
          <h1 style={{ fontSize: 28 }}>Оформление заказа</h1>
          <p>
            {cart.rows.length} поз. · {r.name} · цены в {r.currency}
            {c ? ` · ${c.company}` : ''}
          </p>
        </div>
        {!c && (
          <Link className="btn btn-ghost btn-sm" href="/account">
            Войти как клиент
          </Link>
        )}
      </div>
      <CheckoutForm
        deliveries={(r.deliveryMethods ?? []).map((d) => ({
          code: d.code,
          title: d.title,
          note: d.note,
          cost: roundMoney((d.baseCost ?? 0) + (d.perKg ?? 0) * cart.weight, digits),
        }))}
        payments={(r.paymentMethods ?? []).map((m) => ({ title: m.title, note: m.note }))}
        currency={currencyOf(r)}
        subtotal={cart.subtotal}
        discount={cart.discount}
        discountPct={cart.discountPct}
        missing={cart.missing}
        managerLimit={cart.managerLimit}
        isCustomer={Boolean(c)}
        prefill={c ? { company: c.company, unp: c.unp ?? '', contactName: c.contactName ?? '', phone: c.phone ?? '', email: c.email } : {}}
      />
    </div>
  )
}

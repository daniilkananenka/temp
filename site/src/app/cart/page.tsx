'use client'

import Link from 'next/link'
import React, { useEffect, useMemo } from 'react'
import { confirmDialog } from '@/components/ConfirmDialog'
import { QtyInput } from '@/components/cart-controls'
import { Icon } from '@/components/Icon'
import { QuickAdd } from '@/components/QuickOrder'
import { toast } from '@/components/Toaster'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { clearCart, pruneCart, setQty, useCart } from '@/lib/client/cart'
import { useSession } from '@/lib/client/db'
import { useRegion } from '@/lib/client/region'
import { useHydrated } from '@/lib/client/store'
import { formatMoney, fmtQty, nextTier, roundMoney, tierDiscount, unitPrice } from '@/lib/pricing'
import { REGIONS } from '@/lib/regions'

export default function CartPage() {
  const hydrated = useHydrated()
  const cart = useCart()
  const idx = useCatalogIndex()
  const region = useRegion()
  const user = useSession()
  const d = REGIONS[region].digits

  // Позиции, которых уже нет в каталоге, не показываем «пустой корзиной», а убираем и говорим об этом
  useEffect(() => {
    if (!idx) return
    const n = pruneCart(idx)
    if (n) toast({ text: n === 1 ? 'Убрали из корзины позицию, которой больше нет в каталоге' : `Убрали из корзины позиции, которых больше нет в каталоге: ${n}`, key: 'cart-pruned', duration: 6000 })
  }, [idx])

  const rows = useMemo(() => {
    if (!idx) return []
    return cart
      .map((l) => ({ l, it: idx.get(l.s) }))
      .filter((x) => x.it)
      .map(({ l, it }) => {
        const up = it!.p ? unitPrice(it!.p[region], l.q, region) : null
        return { l, it: it!, up, total: up == null ? null : roundMoney(up * l.q, d), disc: tierDiscount(l.q), next: nextTier(l.q) }
      })
  }, [cart, idx, region, d])
  const subtotal = roundMoney(rows.reduce((s, r) => s + (r.total ?? 0), 0), d)
  const weight = Math.round(rows.reduce((s, r) => s + r.it.w * r.l.q, 0))
  const saved = roundMoney(rows.reduce((s, r) => s + (r.it.p && r.up != null ? (r.it.p[region] - r.up) * r.l.q : 0), 0), d)

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/catalog">Каталог</Link>
        <span>/</span>
        <span>Корзина</span>
      </nav>
      <div className="dash-head" style={{ marginTop: 12 }}>
        <h1 className="page-title">Корзина</h1>
        {cart.length > 0 && (
          <button type="button" className="link-btn" onClick={async () => (await confirmDialog({ title: 'Очистить корзину?', text: 'Все позиции будут удалены из корзины.', ok: 'Очистить', danger: true })) && clearCart()}>
            Очистить
          </button>
        )}
      </div>

      {!hydrated || (cart.length > 0 && !idx) ? (
        <div className="skeleton" style={{ height: 280 }} />
      ) : cart.length === 0 ? (
        <div className="panel empty">
          <h3>Корзина пуста</h3>
          <p className="muted">Добавьте товары из каталога, повторите прошлый заказ из кабинета или вставьте список артикулов</p>
          <div className="row center-row">
            <Link className="btn btn-primary" href="/catalog">
              Открыть каталог
            </Link>
            <Link className="btn btn-ghost" href="/quick-order">
              Заказ по артикулам
            </Link>
          </div>
        </div>
      ) : (
        <div className="cart">
          <div className="stack">
            <div className="cart-items">
              {rows.map(({ l, it, up, total, disc, next }) => (
                <div className="cart-row" key={l.s}>
                  <Link className="ci" href={`/product/${it.s}`} prefetch={false}>
                    {it.i ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/img/p/${it.i}-240.webp`} alt="" width={84} height={84} loading="lazy" />
                    ) : (
                      <Icon name="box" size={24} />
                    )}
                  </Link>
                  <div className="cr-info">
                    <Link className="name" href={`/product/${it.s}`} prefetch={false}>
                      {it.n}
                    </Link>
                    <div className="meta">
                      {it.k && <span className="mono">{it.k} · </span>}
                      {up != null ? (
                        <>
                          {formatMoney(up, region)} / {it.u}
                          {disc > 0 && <span className="good"> · −{disc}% за объём</span>}
                        </>
                      ) : (
                        'цена по запросу'
                      )}
                    </div>
                    {next && it.p && <div className="tiny dim">ещё {fmtQty(next.minQty - l.q)} {it.u} до скидки {next.discount}%</div>}
                  </div>
                  <div className="right">
                    <QtyInput size="sm" value={l.q} min={it.m} step={it.st} onChange={(q) => setQty(l.s, q)} />
                    <b className="mono">{total != null ? formatMoney(total, region) : '—'}</b>
                    <button type="button" className="link-btn" onClick={() => setQty(l.s, 0)}>
                      Удалить
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <details className="panel quick-add-panel">
              <summary>
                <Icon name="plus" size={14} /> Добавить по артикулу или списком
              </summary>
              <QuickAdd compact />
            </details>
          </div>
          <aside className="summary">
            <div className="line">
              <span>Позиций</span>
              <span className="mono">{rows.length}</span>
            </div>
            <div className="line">
              <span>Вес, примерно</span>
              <span className="mono">{fmtQty(weight)} кг</span>
            </div>
            {saved > 0 && (
              <div className="line good">
                <span>Скидка за объём</span>
                <span className="mono">−{formatMoney(saved, region)}</span>
              </div>
            )}
            <div className="line total">
              <span>Товары</span>
              <span className="mono">{formatMoney(subtotal, region)}</span>
            </div>
            <p className="tiny dim">Скидка по договору юрлица и доставка посчитаются при оформлении. Цены в {REGIONS[region].currency}</p>
            <Link className="btn btn-primary btn-lg btn-block" href={user ? '/checkout' : '/login?next=/checkout'}>
              Оформить заказ <Icon name="arrow" size={16} />
            </Link>
            {!user && <p className="tiny dim center">Нужен вход: заказ оформляется на ваше юрлицо</p>}
          </aside>
        </div>
      )}
    </div>
  )
}

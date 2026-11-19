'use client'

import Link from 'next/link'
import { useEffect, useMemo } from 'react'
import { confirmDialog } from '@/components/ConfirmDialog'
import { QtyInput } from '@/components/cart-controls'
import { Icon } from '@/components/Icon'
import { toast } from '@/components/Toaster'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { clearCart, lineKey, normalizeCart, pruneCart, setQty, useCart } from '@/lib/client/cart'
import { colorName, useColors } from '@/lib/client/cms'
import { useActiveBuyer, useContractDiscount } from '@/lib/client/auth'
import { companyTitle } from '@/lib/model'
import { useSession } from '@/lib/client/db'
import { useHydrated } from '@/lib/client/store'
import { formatMoney, fmtQty, nextTier, packOf, packWord, roundMoney, tierDiscount, unitPrice, withMarkup } from '@/lib/pricing'
import { SITE } from '@/lib/site'

export default function CartPage() {
  const hydrated = useHydrated()
  const cart = useCart()
  const idx = useCatalogIndex()
  const user = useSession()
  // Скидка по договору — того покупателя, что выбран в шапке («Покупаю для»)
  const contract = useContractDiscount()
  const buyer = useActiveBuyer()
  const colors = useColors()

  // Позиции, которых уже нет в каталоге, не показываем «пустой корзиной», а убираем и говорим об этом
  useEffect(() => {
    if (!idx) return
    const n = pruneCart(idx)
    if (n) toast({ text: n === 1 ? 'Убрали из корзины позицию, которой больше нет в каталоге' : `Убрали из корзины позиции, которых больше нет в каталоге: ${n}`, key: 'cart-pruned', duration: 6000 })
    if (normalizeCart(idx)) toast({ text: 'Количество округлили до кратности партии товара', key: 'cart-rounded', duration: 5000 })
  }, [idx])

  const rows = useMemo(() => {
    if (!idx) return []
    return cart
      .map((l) => ({ l, it: idx.get(l.s) }))
      .filter((x) => x.it)
      .map(({ l, it }) => {
        const color = colorName(colors, l.c)
        const base = color ? withMarkup(it!.p, colors.markup) : it!.p
        const up = unitPrice(base, l.q, it!.st)
        // Акционный товар: цена до скидки (с наценкой за цвет, если она есть) — зачёркнутой рядом с ценой
        const old = it!.op ? (color ? withMarkup(it!.op, colors.markup) : it!.op) : 0
        return { l, it: it!, color, base, up, old, total: roundMoney(up * l.q), disc: tierDiscount(l.q, it!.st), next: nextTier(l.q, it!.st) }
      })
  }, [cart, idx, colors])
  const subtotal = roundMoney(rows.reduce((s, r) => s + r.total, 0))
  const weight = Math.round(rows.reduce((s, r) => s + r.it.w * r.l.q, 0))
  const saved = roundMoney(rows.reduce((s, r) => s + (r.base - r.up) * r.l.q, 0))
  const promo = roundMoney(rows.reduce((s, r) => s + (r.old ? (r.old - r.base) * r.l.q : 0), 0))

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
          <p className="muted">Добавьте товары из каталога или повторите прошлый заказ из кабинета</p>
          <div className="row center-row">
            <Link className="btn btn-primary" href="/catalog">
              Открыть каталог
            </Link>
          </div>
        </div>
      ) : (
        <div className="cart">
          <div className="stack">
            <div className="cart-items">
              {rows.map(({ l, it, color, up, old, total, disc, next }) => (
                <div className="cart-row" key={lineKey(l)}>
                  <Link className="ci" href={`/product/${it.s}`} prefetch={false}>
                    {it.sp ? <span className="sale-badge">−{it.sp}%</span> : null}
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
                    {color && (
                      <div className="small">
                        Цвет: <b>{color}</b> <span className="dim">· +{colors.markup}%</span>
                        {(!it.pq || l.q < it.pq) && <span className="tiny warn-ink block">Меньше паллеты: менеджер проверит остатки цветных и подтвердит заказ</span>}
                      </div>
                    )}
                    <div className="meta">
                      {it.k && <span className="mono">{it.k} · </span>}
                      {old ? <s className="price-old">{formatMoney(old)}</s> : null}
                      {old ? ' ' : null}
                      <span className={old ? 'price-sale' : undefined}>{formatMoney(up)}</span> / {it.u}
                      {disc > 0 && <span className="good"> · −{disc}% за объём</span>}
                    </div>
                    {next && (
                      <div className="tiny dim">
                        ещё {packOf(it.st) > 1 ? `${fmtQty(Math.ceil((next.minQty - l.q) / it.st))} ${packWord(it.o === 1)}` : `${fmtQty(next.minQty - l.q)} ${it.u}`} до скидки {next.discount}%
                      </div>
                    )}
                  </div>
                  <div className="right">
                    <QtyInput size="sm" value={l.q} min={it.m} step={it.st} own={it.o === 1} unit={it.u} onChange={(q) => setQty(l.s, q, l.c)} />
                    <b className="mono cart-sum">{formatMoney(total)}</b>
                    {/* На телефоне — значок корзины: текст «Удалить» не помещается рядом со счётчиком и суммой */}
                    <button type="button" className="link-btn cart-del" aria-label={`Удалить ${it.n}`} onClick={() => setQty(l.s, 0, l.c)}>
                      <Icon name="trash" size={15} />
                      <span>Удалить</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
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
            {promo > 0 && (
              <div className="line promo">
                <span>Скидка по акции</span>
                <span className="mono">−{formatMoney(promo)}</span>
              </div>
            )}
            {saved > 0 && (
              <div className="line good">
                <span>Скидка за объём</span>
                <span className="mono">−{formatMoney(saved)}</span>
              </div>
            )}
            {contract && (
              <div className="line good">
                <span>Скидка по договору {contract.pct}%</span>
                <span className="mono">−{formatMoney(roundMoney((subtotal * contract.pct) / 100))}</span>
              </div>
            )}
            <div className="line total">
              <span>Товары</span>
              <span className="mono">{formatMoney(contract ? roundMoney(subtotal - roundMoney((subtotal * contract.pct) / 100)) : subtotal)}</span>
            </div>
            <p className="tiny dim">
              {user && buyer.companies.length > 0 ? `Покупатель: ${buyer.company ? companyTitle(buyer.company) : 'частное лицо'} — сменить можно в меню кабинета или при оформлении. ` : ''}
              Доставка посчитается при оформлении. Цены в {SITE.currency}
            </p>
            <Link className="btn btn-primary btn-lg btn-block" href="/checkout">
              Оформить заказ <Icon name="arrow" size={16} />
            </Link>
            {!user && <p className="tiny dim center">Без регистрации: номер телефона подтвердите кодом прямо при оформлении</p>}
          </aside>
        </div>
      )}
    </div>
  )
}

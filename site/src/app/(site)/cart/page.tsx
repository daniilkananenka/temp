'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { openAuthDialog } from '@/components/AuthForms'
import { Icon } from '@/components/Icon'
import { toast } from '@/components/Toaster'
import { useContractDiscount } from '@/lib/client/auth'
import { lineKey, normalizeCart, pruneCart, setPendingCheckoutKeys, setQty, useCart } from '@/lib/client/cart'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { colorName, useColors } from '@/lib/client/cms'
import { useSession } from '@/lib/client/db'
import { useHydrated } from '@/lib/client/store'
import { formatMoney, fmtQty, packOf, roundMoney, unitPrice, withMarkup } from '@/lib/pricing'

/**
 * Корзина в нативном стиле мобильного маркетплейса (WB / Ozon):
 * На телефоне — чистый app-бар «Корзина» + чекбокс «Все», мягкие карточки позиций со студийными превью,
 * счётчиком кратно коробке, кнопкой «Купить» (только этот товар) и закреплённой кнопкой «Оформить заказ».
 */
export default function CartPage() {
  const router = useRouter()
  const hydrated = useHydrated()
  const cart = useCart()
  const idx = useCatalogIndex()
  const user = useSession()
  const contract = useContractDiscount()
  const colors = useColors()

  const [unchecked, setUnchecked] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    if (!idx) return
    const n = pruneCart(idx)
    if (n) toast({ text: n === 1 ? 'Убрали недоступную позицию' : `Убрали недоступные позиции: ${n}`, key: 'cart-pruned', duration: 5000 })
    normalizeCart(idx)
  }, [idx])

  const rows = useMemo(() => {
    if (!idx) return []
    return cart
      .map((l) => ({ l, it: idx.get(l.s) }))
      .filter((x) => x.it)
      .map(({ l, it }) => {
        const key = lineKey(l)
        const color = colorName(colors, l.c)
        const base = color ? withMarkup(it!.p, colors.markup) : it!.p
        const upVol = unitPrice(base, l.q, it!.st)
        const upFinal = contract ? roundMoney(upVol * (1 - contract.pct / 100)) : upVol
        const oldBase = it!.op ? (color ? withMarkup(it!.op, colors.markup) : it!.op) : base
        const showOld = oldBase > upFinal ? oldBase : 0
        const pack = packOf(it!.st)
        const specs = [
          it!.dm ?? null,
          it!.vl || null,
          pack > 1 ? `${fmtQty(pack)} ${it!.u}. в ${it!.o === 1 ? 'коробке' : 'уп.'}` : null,
        ].filter(Boolean) as string[]
        return {
          key,
          l,
          it: it!,
          color,
          up: upFinal,
          old: showOld,
          total: roundMoney(upFinal * l.q),
          pack,
          specs,
          checked: !unchecked.has(key),
        }
      })
  }, [cart, idx, colors, contract, unchecked])

  const selectedRows = rows.filter((r) => r.checked)
  const allChecked = rows.length > 0 && selectedRows.length === rows.length
  const selectedTotal = roundMoney(selectedRows.reduce((s, r) => s + r.total, 0))

  const toggleAll = () => {
    if (allChecked) setUnchecked(new Set(rows.map((r) => r.key)))
    else setUnchecked(new Set())
  }

  const toggleOne = (key: string) => {
    setUnchecked((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const goCheckout = (keys: string[]) => {
    if (!keys.length) return
    setPendingCheckoutKeys(keys)
    if (!user) {
      if (typeof window !== 'undefined' && window.innerWidth > 760) {
        openAuthDialog({ onSuccess: () => router.push('/checkout') })
      } else {
        router.push('/login?next=/checkout')
      }
      return
    }
    router.push('/checkout')
  }

  return (
    <div className="ux-app-page ux-cart-screen">
      <div className="ux-appbar">
        <div className="wrap ux-appbar-in">
          <h1 className="ux-appbar-title left">Корзина</h1>
          {rows.length > 0 && (
            <label className="ux-checkbox-label compact ux-cart-appbar-all">
              <input type="checkbox" className="ux-checkbox" checked={allChecked} onChange={toggleAll} />
              <span className="ux-checkbox-box" aria-hidden="true">
                {allChecked && <Icon name="check" size={13} />}
              </span>
              <span>Все</span>
            </label>
          )}
        </div>
      </div>

      <div className="wrap ux-cart-page">
        {!hydrated || (cart.length > 0 && !idx) ? (
          <div className="skeleton" style={{ height: 240, marginTop: 12 }} />
        ) : rows.length === 0 ? (
          <div className="ux-sheet-card ux-empty-block centered">
            <div className="ux-empty-icon" aria-hidden="true">
              <Icon name="cart" size={28} />
            </div>
            <h2 className="ux-empty-title">Корзина пуста</h2>
            <p className="ux-empty-sub">Добавьте нужные товары из каталога</p>
            <Link className="ux-primary-cta ux-empty-cta" href="/catalog">
              Открыть каталог
            </Link>
          </div>
        ) : (
          <div className="ux-cart-layout">
            <div className="ux-cart-main ux-sheet-card">
              <div className="ux-cart-top-desktop">
                <label className="ux-checkbox-label">
                  <input type="checkbox" className="ux-checkbox" checked={allChecked} onChange={toggleAll} />
                  <span className="ux-checkbox-box" aria-hidden="true">
                    {allChecked && <Icon name="check" size={13} />}
                  </span>
                  <span>Все</span>
                </label>
              </div>

              <div className="ux-cart-list">
                {rows.map(({ key, l, it, color, old, total, pack, specs, checked }) => {
                  const oldTotal = old > 0 ? roundMoney(old * l.q) : 0
                  const inc = pack > 1 ? pack : Math.max(1, it.m)
                  const dec = () => {
                    const next = l.q - inc
                    if (next < it.m || next <= 0) setQty(l.s, 0, l.c)
                    else setQty(l.s, next, l.c)
                  }
                  const add = () => setQty(l.s, l.q + inc, l.c)

                  return (
                    <article className={`ux-cart-row${checked ? '' : ' unchecked'}`} key={key}>
                      <div className="ux-cart-left">
                        <label className="ux-cart-check-wrap" aria-label={`Выбрать ${it.n}`}>
                          <input
                            type="checkbox"
                            className="ux-checkbox"
                            checked={checked}
                            onChange={() => toggleOne(key)}
                          />
                          <span className="ux-checkbox-box" aria-hidden="true">
                            {checked && <Icon name="check" size={13} />}
                          </span>
                        </label>

                        <Link className="ux-cart-thumb" href={`/product/${it.s}`} prefetch={false}>
                          {it.i ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={`/img/p/${it.i}-240.webp`} alt="" width={76} height={76} loading="lazy" />
                          ) : (
                            <Icon name="box" size={22} />
                          )}
                        </Link>
                      </div>

                      <div className="ux-cart-info">
                        <div className="ux-cart-price-head">
                          <div className="ux-price-row">
                            <span className={`ux-cart-price${oldTotal > 0 ? ' sale' : ''}`}>{formatMoney(total)}</span>
                            {oldTotal > 0 && <s className="ux-price-old">{formatMoney(oldTotal)}</s>}
                          </div>
                          <button
                            type="button"
                            className="ux-cart-trash"
                            aria-label={`Удалить ${it.n}`}
                            onClick={() => setQty(l.s, 0, l.c)}
                          >
                            <Icon name="trash" size={16} />
                          </button>
                        </div>

                        <Link className="ux-cart-title" href={`/product/${it.s}`} prefetch={false}>
                          {it.n}
                        </Link>
                        {color && <div className="ux-cart-color">Цвет: {color}</div>}

                        {specs.length > 0 && (
                          <div className="ux-prow-specs">
                            {specs.map((part, i) => (
                              <span key={i} className="ux-prow-spec-pill">
                                {part}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="ux-cart-actions">
                          <div className="ux-stepper sm" role="group" aria-label="Количество">
                            <button type="button" className="ux-step-btn" onClick={dec} aria-label="Уменьшить">
                              <Icon name="minus" size={15} />
                            </button>
                            <span className="ux-step-val">{fmtQty(l.q)}</span>
                            <button type="button" className="ux-step-btn" onClick={add} aria-label="Увеличить">
                              <Icon name="plus" size={15} />
                            </button>
                          </div>

                          <button
                            type="button"
                            className="ux-buy-one-btn"
                            onClick={() => goCheckout([key])}
                          >
                            Купить
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>

            <aside className="ux-cart-desktop-aside">
              <div className="ux-cart-aside-row">
                <span className="muted">Выбрано позиций</span>
                <b>{selectedRows.length}</b>
              </div>
              <div className="ux-cart-aside-total">
                <span>Итого</span>
                <span>{formatMoney(selectedTotal)}</span>
              </div>
              <button
                type="button"
                className="ux-primary-cta"
                disabled={selectedRows.length === 0}
                onClick={() => goCheckout(selectedRows.map((r) => r.key))}
              >
                Оформить заказ
              </button>
            </aside>

            <div className="ux-cart-sticky-mobile">
              <button
                type="button"
                className="ux-primary-cta"
                disabled={selectedRows.length === 0}
                onClick={() => goCheckout(selectedRows.map((r) => r.key))}
              >
                {selectedRows.length > 0
                  ? `Оформить заказ · ${formatMoney(selectedTotal)}`
                  : 'Выберите товары'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

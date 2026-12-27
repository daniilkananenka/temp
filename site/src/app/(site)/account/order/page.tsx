'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { openChatOverlay } from '@/components/Chat'
import { Icon } from '@/components/Icon'
import { OrderPayModal } from '@/components/account/OrderPayModal'
import { shortUnit } from '@/components/cart-controls'
import { OrderDetailSkeleton } from '@/components/Skeletons'
import { SkuCopy } from '@/components/SkuCopy'
import { ColorBadge, useClosingPresence } from '@/components/ui'
import { useAccount } from '@/lib/client/auth'
import { addToCart } from '@/lib/client/cart'
import { ensureOrderInvoice } from '@/lib/client/db'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { findColorOpt, useColors } from '@/lib/client/cms'
import { downloadInvoicePdf } from '@/lib/client/invoice-pdf'
import { toast } from '@/components/Toaster'
import { companyTitle, remainingOf } from '@/lib/model'
import { fmtOrderDate, orderNeedsPayment, orderStatusLabel } from '@/lib/order-ui'
import { fmtQty, formatMoney, roundMoney } from '@/lib/pricing'
import { SITE } from '@/lib/site'

export default function OrderPage() {
  return (
    <Suspense fallback={<OrderDetailSkeleton />}>
      <OrderDetail />
    </Suspense>
  )
}

/**
 * Страница заказа (Figma 43:563, 43:627, 43:681):
 * - статус одной фразой (комм. 2050235924)
 * - меню «•••» (шторка на телефоне / поповер на ПК, комм. 2050245001): Открыть чат, Счёт на оплату, Отменить
 * - кнопка «Оплатить» открывает шторку «Инструкция по оплате» (с «Скачать счёт» только если выставлен счёт, комм. 2050250709)
 * - после завершения — кнопка «Повторить заказ» (комм. 2050287524)
 */
function OrderDetail() {
  const router = useRouter()
  const params = useSearchParams()
  const id = params.get('id')
  const openPayInit = params.get('pay') === '1'
  const { orders, companyOf } = useAccount()
  const idx = useCatalogIndex()
  const colors = useColors()

  const o = orders.find((x) => x.id === id)
  const company = o ? companyOf(o) : undefined

  const [menuOpen, setMenuOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(openPayInit)
  const { shown: shownMenu, closing: menuClosing } = useClosingPresence(menuOpen, 160)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const off = (e: MouseEvent) => {
      if (window.innerWidth <= 760) return
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', off)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', off)
      document.removeEventListener('keydown', esc)
    }
  }, [menuOpen])

  const savings = useMemo(() => {
    if (!o) return 0
    if (!idx) return o.discount
    const baseSum = o.lines.reduce((s, l) => {
      const it = idx.get(l.s)
      const base = it ? Math.max(it.op ?? it.p, it.p) : l.price
      return s + base * l.qty
    }, 0)
    return Math.max(o.discount, Math.max(0, roundMoney(baseSum - o.total)))
  }, [o, idx])

  if (!o) {
    return (
      <div className="wrap ux-acc-wrap">
        <div className="ux-white-card ux-empty-block">
          <h1 className="ux-empty-title">Заказ не найден</h1>
          <Link className="ux-primary-cta ux-empty-cta" href="/account/orders" prefetch={false}>
            К списку заказов
          </Link>
        </div>
      </div>
    )
  }

  const st = orderStatusLabel(o)
  const canPay = orderNeedsPayment(o)
  const hasInvoiceDoc = Boolean(o.payMethod === 'invoice' && o.status !== 'cancelled')
  const rem = remainingOf(o)
  const isPaid = rem <= 0.005
  const totalLabel = isPaid ? 'Оплачен' : o.status === 'cancelled' ? 'Итого' : 'К оплате'
  const totalAmount = isPaid || o.status === 'cancelled' ? o.total : rem

  const repeatOrder = () => {
    addToCart(o.lines.map((l) => ({ s: l.s, q: l.qty })))
    toast('Товары добавлены в корзину')
    router.push('/cart')
  }

  const handleDownloadInvoice = () => {
    const readyOrder = o.invoice ? o : ensureOrderInvoice(o.id) ?? o
    downloadInvoicePdf(readyOrder, company)
    setMenuOpen(false)
    setPayOpen(false)
    toast('Счёт скачан')
  }

  return (
    <div className="ux-order-detail-shell has-sticky-bar">
      {/* Верхняя шапка со стыковкой статуса прямо к хедеру */}
      <div className="ux-order-top-shell">
        <div className="ux-appbar plain">
          <div className="wrap ux-appbar-in">
            <Link className="ux-circle-btn" href="/account/orders" aria-label="Назад к заказам" prefetch={false}>
              <Icon name="back" size={19} />
            </Link>
            <div className="ux-appbar-center">
              <h1 className="ux-appbar-title">Заказ № {o.number}</h1>
              <span className="ux-appbar-sub">оформлен {fmtOrderDate(o.createdAt)}</span>
            </div>
            <div className="ux-menu-anchor" ref={menuRef}>
              <button
                type="button"
                className="ux-circle-btn"
                aria-label="Действия по заказу"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
              >
                <Icon name="dots" size={19} />
              </button>

              {/* Десктопный поповер (комм. 2050245001) */}
              {menuOpen && (
                <div className="ux-desktop-popover" role="menu">
                  <button
                    type="button"
                    className="ux-pop-item"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false)
                      openChatOverlay({ order: o.number })
                    }}
                  >
                    <Icon name="chat" size={18} />
                    <span>Открыть чат</span>
                  </button>
                  {hasInvoiceDoc && (
                    <button
                      type="button"
                      className="ux-pop-item"
                      role="menuitem"
                      onClick={handleDownloadInvoice}
                    >
                      <Icon name="doc" size={18} />
                      <span>Счёт на оплату</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Статус одной фразой на телефоне — пристыкован к шапке */}
        <div className={`ux-order-status-banner docked ux-order-mobile-only ${st.tone}`}>
          <span>{st.label}</span>
        </div>
      </div>

      <div className="wrap ux-acc-wrap ux-order-detail-layout">
        <div className="ux-confirm-stack ux-order-detail-main">
          {/* Статус на ПК — только на ширину основного блока */}
          <div className={`ux-order-status-banner ux-order-desktop-only ${st.tone}`}>
            <span>{st.label}</span>
          </div>

          {/* Товары (на телефоне в этом же блоке сверху Итого и скидки) */}
          <div className="ux-confirm-card">
            <div className="ux-order-mobile-summary">
              <div className="ux-confirm-row first total">
                <span>{totalLabel}</span>
                <span>{formatMoney(totalAmount)}</span>
              </div>
              {savings > 0 && (
                <div className="ux-confirm-row savings">
                  <span>Скидки</span>
                  <b>−{formatMoney(savings)}</b>
                </div>
              )}

              <div className="ux-inner-sep" />
            </div>

            <div className="ux-confirm-head ux-order-desktop-only" style={{ marginBottom: 6 }}>
              <span className="ux-confirm-section">Товары</span>
            </div>

            <div className="ux-order-lines">
              {o.lines.map((l, i) => {
                const it = idx?.get(l.s)
                const oldPrice = it ? Math.max(it.op ?? it.p, it.p) : 0
                const lineTotal = roundMoney(l.price * l.qty)
                const oldLineTotal = oldPrice > l.price ? roundMoney(oldPrice * l.qty) : 0
                const colorOpt = l.color ? findColorOpt(colors, l.color) : null
                const specs = [
                  it?.dm ?? null,
                  it?.vl ?? null,
                ].filter(Boolean) as string[]
                return (
                  <div key={`${l.s}-${i}`} className="ux-order-line-row linkable">
                    <div className="ux-thumb-col">
                      <Link href={`/product/${l.s}`} className="ux-order-line-thumb" prefetch={false} aria-hidden="true" tabIndex={-1}>
                        {it?.i ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={`/img/p/${it.i}-240.webp`} alt="" width={60} height={60} loading="lazy" />
                        ) : (
                          <Icon name="box" size={20} />
                        )}
                      </Link>
                      {it?.k && <SkuCopy sku={it.k} variant="under" />}
                    </div>
                    <div className="ux-order-line-info">
                      <div className="ux-order-line-top">
                        <span className="ux-price-stack">
                          <span className="ux-order-line-prices">
                            <b className={oldLineTotal ? 'sale' : ''}>{formatMoney(lineTotal)}</b>
                            {oldLineTotal > 0 && <s>{formatMoney(oldLineTotal)}</s>}
                          </span>
                          <span className="ux-order-line-unit">
                            {formatMoney(l.price)} / {shortUnit(l.unit)}
                            {it && it.st > 1 ? ` · уп. ${fmtQty(it.st)} ${shortUnit(l.unit)}` : ''}
                          </span>
                        </span>
                        <span className="ux-order-line-qty">
                          {it && it.st > 1 ? (
                            <>
                              <span>{fmtQty(Math.round(l.qty / it.st))} уп.</span>
                              <small>
                                {fmtQty(l.qty)} {shortUnit(l.unit)}
                              </small>
                            </>
                          ) : (
                            <>
                              {fmtQty(l.qty)} {shortUnit(l.unit)}
                            </>
                          )}
                        </span>
                      </div>
                      <Link href={`/product/${l.s}`} className="ux-order-line-title" prefetch={false}>
                        {l.name}
                      </Link>
                      {(l.color || specs.length > 0) && (
                        <div className="ux-prow-specs">
                          {l.color && <ColorBadge name={colorOpt?.name ?? l.color} hex={colorOpt?.hex} />}
                          {specs.map((sp, j) => (
                            <span key={j}>{sp}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Доставка */}
          <div className="ux-confirm-card">
            <span className="ux-confirm-section">Доставка</span>
            <b className="ux-confirm-val">{o.delivery.title}</b>
            <span className="ux-confirm-sub">{o.delivery.address || SITE.warehouses[0].address}</span>
            <span className="ux-confirm-cost">{o.delivery.cost > 0 ? formatMoney(o.delivery.cost) : 'Бесплатно'}</span>
          </div>

          {/* Покупатель */}
          <div className="ux-confirm-card">
            <span className="ux-confirm-section">Покупатель</span>
            <b className="ux-confirm-val">{company ? companyTitle(company) : 'Физическое лицо'}</b>
            {company && (
              <span className="ux-confirm-sub">
                {SITE.taxIdLabel} {company.taxId}
              </span>
            )}
          </div>
        </div>

        {/* Оплата/итого со скидками и действие на ПК (как в корзине) */}
        <aside className="ux-order-desktop-aside" aria-label={totalLabel}>
          <div className="ux-cart-aside-total">
            <span>{totalLabel}</span>
            <span>{formatMoney(totalAmount)}</span>
          </div>
          {savings > 0 && (
            <div className="ux-cart-aside-row">
              <span className="muted">Скидки</span>
              <b className="ux-order-aside-savings">−{formatMoney(savings)}</b>
            </div>
          )}
          {canPay ? (
            <button type="button" className="ux-primary-cta" onClick={() => setPayOpen(true)}>
              Оплатить
            </button>
          ) : (
            <button type="button" className="ux-primary-cta" onClick={repeatOrder}>
              Повторить заказ
            </button>
          )}
        </aside>
      </div>

      {/* Нижняя кнопка на телефоне: Оплатить или Повторить заказ */}
      <div className="ux-sticky-bar ux-order-mobile-only">
        <div className="wrap ux-sticky-bar-in">
          {canPay ? (
            <button type="button" className="ux-primary-cta" onClick={() => setPayOpen(true)}>
              Оплатить
            </button>
          ) : (
            <button type="button" className="ux-primary-cta" onClick={repeatOrder}>
              Повторить заказ
            </button>
          )}
        </div>
      </div>

      {/* Мобильная шторка меню «•••» (Figma 43:627) */}
      {shownMenu && (
        <div className="ux-sheet-backdrop mobile-only" data-closing={menuClosing || undefined} onClick={() => setMenuOpen(false)}>
          <div className="ux-bottom-sheet" role="menu" onClick={(e) => e.stopPropagation()}>
            <div className="ux-sheet-actions">
              <Link
                href={`/account/chat?order=${encodeURIComponent(o.number)}`}
                className="ux-sheet-action"
                onClick={() => setMenuOpen(false)}
                prefetch={false}
              >
                <Icon name="chat" size={20} />
                <span>Открыть чат</span>
              </Link>
              {hasInvoiceDoc && (
                <button type="button" className="ux-sheet-action" onClick={handleDownloadInvoice}>
                  <Icon name="doc" size={20} />
                  <span>Счёт на оплату</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Шторка «Инструкция по оплате» (Figma 43:681, стрелка 44:737) */}
      <OrderPayModal order={payOpen && canPay ? o : null} company={company} onClose={() => setPayOpen(false)} />
    </div>
  )
}

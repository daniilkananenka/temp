'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '@/components/Icon'
import { OrderDetailSkeleton } from '@/components/Skeletons'
import { useAccount } from '@/lib/client/auth'
import { addToCart } from '@/lib/client/cart'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { simulatePayment } from '@/lib/client/db'
import { downloadInvoicePdf } from '@/lib/client/invoice-pdf'
import { toast } from '@/components/Toaster'
import { companyTitle, remainingOf } from '@/lib/model'
import { fmtOrderDate, orderNeedsPayment, orderStatusLabel } from '@/lib/order-ui'
import { fmtQty, formatMoney, packOf, roundMoney } from '@/lib/pricing'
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

  const o = orders.find((x) => x.id === id)
  const company = o ? companyOf(o) : undefined

  const [menuOpen, setMenuOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(openPayInit)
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

  useEffect(() => {
    if (!payOpen) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPayOpen(false)
    }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [payOpen])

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
  const isFinished = o.status === 'done' || o.status === 'cancelled'
  const hasInvoiceDoc = Boolean(o.invoice && o.payMethod === 'invoice')
  const rem = remainingOf(o)
  const isPaid = rem <= 0.005
  const totalLabel = isPaid ? 'Оплачен' : o.status === 'cancelled' ? 'Итого' : 'К оплате'
  const totalAmount = isPaid || o.status === 'cancelled' ? o.total : rem

  const repeatOrder = () => {
    addToCart(o.lines.map((l) => ({ s: l.s, q: l.qty })))
    toast('Товары добавлены в корзину')
    router.push('/cart')
  }

  const copyText = (value: string, label: string) => {
    try {
      void navigator.clipboard.writeText(value)
      toast(`${label} скопирован`)
    } catch {
      toast(value)
    }
  }

  const handleDownloadInvoice = () => {
    downloadInvoicePdf(o, company)
    setMenuOpen(false)
    setPayOpen(false)
    toast('Счёт скачан')
  }

  return (
    <div className={`ux-order-detail-shell${canPay || isFinished ? ' has-sticky-bar' : ''}`}>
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
                  <Link
                    href={`/account/chat?order=${encodeURIComponent(o.number)}`}
                    className="ux-pop-item"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    prefetch={false}
                  >
                    <Icon name="chat" size={18} />
                    <span>Открыть чат</span>
                  </Link>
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
                const pack = it ? packOf(it.st) : 0
                const specs = [
                  it?.dm ?? null,
                  it?.vl ?? null,
                  pack > 1 && it ? `${fmtQty(pack)} ${it.u}. в ${it.o === 1 ? 'коробке' : 'уп.'}` : null,
                ].filter(Boolean) as string[]
                return (
                  <Link key={`${l.s}-${i}`} href={`/product/${l.s}`} className="ux-order-line-row linkable" prefetch={false}>
                    <span className="ux-order-line-thumb">
                      {it?.i ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/img/p/${it.i}-240.webp`} alt="" width={60} height={60} loading="lazy" />
                      ) : (
                        <Icon name="box" size={20} />
                      )}
                    </span>
                    <span className="ux-order-line-info">
                      <span className="ux-order-line-top">
                        <span className="ux-order-line-prices">
                          <b className={oldLineTotal ? 'sale' : ''}>{formatMoney(lineTotal)}</b>
                          {oldLineTotal > 0 && <s>{formatMoney(oldLineTotal)}</s>}
                        </span>
                        <span className="ux-order-line-qty">
                          {fmtQty(l.qty)} {l.unit}.
                        </span>
                      </span>
                      <span className="ux-order-line-title">
                        {l.name}
                        {l.color ? ` · ${l.color}` : ''}
                      </span>
                      {specs.length > 0 && (
                        <span className="ux-prow-specs">
                          {specs.map((sp, j) => (
                            <span key={j}>{sp}</span>
                          ))}
                        </span>
                      )}
                    </span>
                  </Link>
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
          ) : isFinished ? (
            <button type="button" className="ux-primary-cta" onClick={repeatOrder}>
              Повторить заказ
            </button>
          ) : null}
        </aside>
      </div>

      {/* Нижняя кнопка на телефоне: Оплатить или Повторить заказ */}
      {(canPay || isFinished) && (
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
      )}

      {/* Мобильная шторка меню «•••» (Figma 43:627) */}
      {menuOpen && (
        <div className="ux-sheet-backdrop mobile-only" onClick={() => setMenuOpen(false)}>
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
      {payOpen && canPay && (
        <div className="ux-sheet-backdrop" onClick={() => setPayOpen(false)}>
          <div className="ux-bottom-sheet" role="dialog" aria-modal="true" aria-label="Инструкция по оплате" onClick={(e) => e.stopPropagation()}>
            <div className="ux-sheet-head">
              <h2>Инструкция по оплате</h2>
              <button type="button" className="ux-circle-btn" aria-label="Закрыть" onClick={() => setPayOpen(false)}>
                <Icon name="close" size={18} />
              </button>
            </div>

            {o.payMethod === 'erip' ? (
              <div className="ux-pay-guide">
                <p>Оплатите заказ в интернет-банке или мобильном приложении через систему ЕРИП:</p>
                <div className="ux-pay-step-box">
                  <span className="ux-confirm-label">Путь в дереве ЕРИП</span>
                  <b>Платежи → Интернет-магазины → A → Amina.by</b>
                </div>
                <div className="ux-pay-kv-row">
                  <div>
                    <span className="ux-confirm-label">Номер заказа</span>
                    <b>{o.number}</b>
                  </div>
                  <button type="button" className="ux-tint-pill" onClick={() => copyText(o.number, 'Номер заказа')}>
                    Скопировать
                  </button>
                </div>
                <div className="ux-pay-kv-row">
                  <div>
                    <span className="ux-confirm-label">Сумма к оплате</span>
                    <b>{formatMoney(rem)}</b>
                  </div>
                </div>
                <button
                  type="button"
                  className="ux-primary-cta"
                  onClick={() => {
                    simulatePayment(o.id)
                    setPayOpen(false)
                    toast('Оплата прошла, заказ передан в сборку')
                  }}
                >
                  Оплатить {formatMoney(rem)}
                </button>
              </div>
            ) : (
              <div className="ux-pay-guide">
                <p>
                  {o.invoice
                    ? `Счёт № ${o.invoice.number} сформирован. Оплатите по реквизитам с указанием номера заказа в назначении платежа.`
                    : 'Менеджер проверяет наличие и скоро выставит счёт. Как только счёт появится, вы сможете скачать его здесь.'}
                </p>
                <div className="ux-pay-step-box">
                  <span className="ux-confirm-label">Получатель и банк</span>
                  <b>{SITE.legalEntity}</b>
                  <span className="ux-confirm-sub">{SITE.bank}</span>
                </div>
                <div className="ux-pay-kv-row">
                  <div>
                    <span className="ux-confirm-label">Сумма к оплате</span>
                    <b>{formatMoney(rem)}</b>
                  </div>
                </div>
                {/* Комм. 2050250709: кнопка «Скачать счёт» только если выставляется счёт */}
                {o.invoice && (
                  <button type="button" className="ux-primary-cta" onClick={handleDownloadInvoice}>
                    Скачать счёт
                  </button>
                )}
                {o.status === 'invoiced' && (
                  <button
                    type="button"
                    className="ux-tint-cta"
                    onClick={() => {
                      simulatePayment(o.id)
                      setPayOpen(false)
                      toast('Оплата поступила, заказ передан в сборку')
                    }}
                  >
                    Подтвердить оплату
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

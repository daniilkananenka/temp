'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { openCatalogOverlay } from '@/components/CatalogOverlay'
import { Icon } from '@/components/Icon'
import { OrderPayModal } from '@/components/account/OrderPayModal'
import { useAccount } from '@/lib/client/auth'
import { addToCart } from '@/lib/client/cart'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { toast } from '@/components/Toaster'
import { type Order } from '@/lib/model'
import { fmtOrderDate, orderNeedsPayment, orderStatusLabel } from '@/lib/order-ui'
import { fmtQty, formatMoney } from '@/lib/pricing'

type Tab = 'active' | 'done'

/**
 * Мои заказы (Figma 41:486 и 46:802):
 * - две вкладки «Актуальные» / «Завершённые»
 * - товары уходят вправо и свайпаются (комм. 2050276354)
 * - на завершённых кнопка «Повторить» (комм. 2050289757), на неоплаченных предоплатных «Оплатить»
 * - если кнопки нет, цена выравнивается справа (комм. 2050279455)
 */
export default function OrdersPage() {
  const router = useRouter()
  const { orders, companyOf } = useAccount()
  const idx = useCatalogIndex()
  const [tab, setTab] = useState<Tab>('active')
  const [payOrderId, setPayOrderId] = useState<string | null>(null)
  const payOrder = useMemo(
    () => (payOrderId ? orders.find((x) => x.id === payOrderId && orderNeedsPayment(x)) ?? null : null),
    [orders, payOrderId],
  )

  const activeList = useMemo(() => orders.filter((o) => !['done', 'cancelled'].includes(o.status)), [orders])
  const doneList = useMemo(() => orders.filter((o) => ['done', 'cancelled'].includes(o.status)), [orders])
  const list = tab === 'active' ? activeList : doneList

  const repeatOrder = (o: Order) => {
    addToCart(o.lines.map((l) => ({ s: l.s, q: l.qty })))
    toast('Товары из заказа добавлены в корзину')
    router.push('/cart')
  }

  return (
    <div className="ux-orders-shell">
      <div className="ux-cat-top-sheet">
        <div className="ux-appbar plain">
          <div className="wrap ux-appbar-in">
            <Link className="ux-circle-btn ux-mobile-back" href="/account" aria-label="Назад в аккаунт">
              <Icon name="back" size={19} />
            </Link>
            <h1 className="ux-appbar-title">Заказы</h1>
            <span className="ux-tool-spacer ux-mobile-back" />
          </div>
        </div>

        <div className="wrap ux-orders-tabs-wrap">
          <div className="ux-orders-tabs" role="tablist" aria-label="Фильтр заказов">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'active'}
              className={`ux-orders-tab${tab === 'active' ? ' on' : ''}`}
              onClick={() => setTab('active')}
            >
              Актуальные
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'done'}
              className={`ux-orders-tab${tab === 'done' ? ' on' : ''}`}
              onClick={() => setTab('done')}
            >
              Завершённые
            </button>
          </div>
        </div>
      </div>

      <div className="wrap ux-acc-wrap ux-sheet-stack ux-orders-wrap">
        {list.length === 0 ? (
          <div className="ux-sheet-card ux-empty-block centered">
            <div className="ux-empty-icon" aria-hidden="true">
              <Icon name="box" size={28} />
            </div>
            <h2 className="ux-empty-title">Тут пока ничего нет</h2>
            <p className="ux-empty-sub">
              {tab === 'active' ? 'У вас нет активных заказов' : 'Завершённых заказов пока нет'}
            </p>
            <button type="button" className="ux-primary-cta ux-empty-cta" onClick={openCatalogOverlay}>
              Открыть каталог
            </button>
          </div>
        ) : (
          <div className="ux-orders-list">
            {list.map((o) => {
              const st = orderStatusLabel(o)
              const canPay = orderNeedsPayment(o)

              return (
                <article key={o.id} className="ux-order-card">
                  <Link href={`/account/order?id=${encodeURIComponent(o.id)}`} className="ux-order-card-head" prefetch={false}>
                    <span className={`ux-status-pill ${st.tone}`}>{st.label}</span>
                    <span className="ux-order-card-num">
                      <b>№ {o.number}</b>
                      <span>от {fmtOrderDate(o.createdAt)}</span>
                    </span>
                  </Link>

                  {/* Комм. 2050276354: товары уходят вправо и свайпаются */}
                  <Link href={`/account/order?id=${encodeURIComponent(o.id)}`} className="ux-order-thumbs" prefetch={false}>
                    {o.lines.map((l, i) => {
                      const img = idx?.get(l.s)?.i
                      return (
                        <span key={`${l.s}-${i}`} className="ux-order-thumb">
                          <span className="ux-order-thumb-img">
                            {img ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={`/img/p/${img}-240.webp`} alt="" width={60} height={60} loading="lazy" />
                            ) : (
                              <Icon name="box" size={20} />
                            )}
                          </span>
                          <span className="ux-order-thumb-qty">{fmtQty(l.qty)}</span>
                        </span>
                      )
                    })}
                  </Link>

                  <div className="ux-order-card-foot">
                    <b className="ux-order-card-price">{formatMoney(o.total)}</b>

                    {canPay ? (
                      <button
                        type="button"
                        className="ux-order-action primary"
                        onClick={() => setPayOrderId(o.id)}
                      >
                        Оплатить
                      </button>
                    ) : (
                      <button type="button" className="ux-order-action tint" onClick={() => repeatOrder(o)}>
                        Повторить заказ
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {payOrder && (
        <OrderPayModal
          order={payOrder}
          company={companyOf(payOrder)}
          onClose={() => setPayOrderId(null)}
        />
      )}
    </div>
  )
}

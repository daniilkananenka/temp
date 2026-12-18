'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { Icon } from '@/components/Icon'
import { OrderPayModal } from '@/components/account/OrderPayModal'
import { useAccount, useAuth } from '@/lib/client/auth'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { logout } from '@/lib/client/db'
import { fmtOrderDate, orderNeedsPayment, orderStatusLabel } from '@/lib/order-ui'
import { fmtQty, formatMoney } from '@/lib/pricing'

/**
 * Страница меню аккаунта на телефоне:
 * Имя + телефон → Заказы, Чат, Настройки → Активные заказы (если есть) → Выйти.
 * На компьютере (>= 761px) меню постоянно в левой панели, поэтому сразу открываем Заказы.
 */
export default function AccountMenuPage() {
  const router = useRouter()
  const { user } = useAuth()
  const { orders, companyOf } = useAccount()
  const idx = useCatalogIndex()
  const [payOrderId, setPayOrderId] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(min-width: 761px)').matches) {
      router.replace('/account/orders')
    }
  }, [router])

  const activeOrders = useMemo(
    () => orders.filter((o) => !['done', 'cancelled'].includes(o.status)),
    [orders],
  )
  const payOrder = useMemo(
    () => (payOrderId ? orders.find((x) => x.id === payOrderId && orderNeedsPayment(x)) ?? null : null),
    [orders, payOrderId],
  )

  if (!user) return null

  return (
    <div className="wrap ux-acc-wrap ux-sheet-stack ux-acc-mobile-menu">
      {/* Шапка: имя и телефон */}
      <header className="ux-sheet-card top ux-acc-head">
        <h1 className="ux-acc-name">{user.name || 'Профиль'}</h1>
        <span className="ux-acc-phone">{user.phone}</span>
      </header>

      {/* Активные заказы (если есть) */}
      {activeOrders.length > 0 && (
        <section className="ux-sheet-card ux-acc-active-sec" aria-label="Активные заказы">
          <div className="ux-acc-active-head">
            <h2>Активные заказы</h2>
            <Link href="/account/orders" className="ux-acc-all-link" prefetch={false}>
              <span>Все</span>
              <Icon name="chev" size={14} />
            </Link>
          </div>

          <div className="ux-acc-active-list">
            {activeOrders.map((o) => {
              const st = orderStatusLabel(o)
              const canPay = orderNeedsPayment(o)
              return (
                <article key={o.id} className="ux-acc-active-item">
                  <Link href={`/account/order?id=${encodeURIComponent(o.id)}`} className="ux-order-card-head" prefetch={false}>
                    <span className={`ux-status-pill ${st.tone}`}>{st.label}</span>
                    <span className="ux-order-card-num">
                      <b>№ {o.number}</b>
                      <span>от {fmtOrderDate(o.createdAt)}</span>
                    </span>
                  </Link>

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
                      <Link
                        href={`/account/order?id=${encodeURIComponent(o.id)}`}
                        className="ux-order-action tint"
                        prefetch={false}
                      >
                        Подробнее
                      </Link>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {/* Пункты меню */}
      <nav className="ux-sheet-card ux-flat-menu" aria-label="Меню аккаунта">
        <Link className="ux-flat-menu-row" href="/account/orders" prefetch={false}>
          <Icon name="box" size={20} className="ux-flat-menu-ic" />
          <span className="ux-flat-menu-title">Заказы</span>
          <Icon name="chev" size={16} className="ux-cat-row-chev" />
        </Link>

        <Link className="ux-flat-menu-row" href="/account/chat" prefetch={false}>
          <Icon name="chat" size={20} className="ux-flat-menu-ic" />
          <span className="ux-flat-menu-title">Чат</span>
          <Icon name="chev" size={16} className="ux-cat-row-chev" />
        </Link>

        <Link className="ux-flat-menu-row" href="/account/profile" prefetch={false}>
          <Icon name="user" size={20} className="ux-flat-menu-ic" />
          <span className="ux-flat-menu-title">Настройки</span>
          <Icon name="chev" size={16} className="ux-cat-row-chev" />
        </Link>
      </nav>

      <div className="ux-sheet-card ux-flat-menu">
        <button
          type="button"
          className="ux-flat-menu-row danger"
          onClick={() => logout(() => router.push('/'))}
        >
          <Icon name="logout" size={20} className="ux-flat-menu-ic danger" />
          <span className="ux-flat-menu-title">Выйти</span>
        </button>
      </div>

      <OrderPayModal
        order={payOrder}
        company={payOrder ? companyOf(payOrder) : undefined}
        onClose={() => setPayOrderId(null)}
      />
    </div>
  )
}

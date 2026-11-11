'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import React, { Suspense, useEffect, useState } from 'react'
import { confirmDialog } from '@/components/ConfirmDialog'
import { toast } from '@/components/Toaster'
import { CompanyName, date, dateTime, money, OrderProgress, PayBadge, StatusBadge } from '@/components/account/bits'
import { Icon } from '@/components/Icon'
import { useAccount } from '@/lib/client/auth'
import { addToCart } from '@/lib/client/cart'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { cancelOrder, simulatePayment } from '@/lib/client/db'
import { DAY, overdueOrdersOf, paidOf, remainingOf } from '@/lib/model'
import { fmtQty } from '@/lib/pricing'
import { SITE } from '@/lib/site'

export default function Page() {
  return (
    <Suspense fallback={<div className="skeleton" style={{ height: 400 }} />}>
      <OrderView />
    </Suspense>
  )
}

function OrderView() {
  const params = useSearchParams()
  const id = params.get('id')
  const router = useRouter()
  const { now, orders, companyOf } = useAccount()
  const idx = useCatalogIndex()
  const o = orders.find((x) => x.id === id)
  const [, force] = useState(0)
  // Обратный отсчёт до следующего действия менеджера в демо
  useEffect(() => {
    if (!o?.next) return
    const t = setInterval(() => force((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [o?.next])

  if (!o) {
    return (
      <div className="panel empty">
        <h3>Заказ не найден</h3>
        <Link className="btn btn-ghost" href="/account/orders">
          К списку заказов
        </Link>
      </div>
    )
  }
  const c = companyOf(o)!
  const r = SITE
  const rem = remainingOf(o)
  const paid = paidOf(o)
  const overdueDays = o.invoice?.dueAt && o.invoice.dueAt < now && rem > 0 ? Math.floor((now - o.invoice.dueAt) / DAY) : 0
  const canCancel = ['review', 'approval'].includes(o.status) || (o.status === 'invoiced' && paid === 0)
  const cancelled = o.status === 'cancelled'
  // Согласование отсрочки ждёт оплаты просроченных счетов: показываем, что именно оплатить, вместо бессмысленного отсчёта
  const blockers = o.next?.step === 'approve' && !cancelled ? overdueOrdersOf(o.companyId, orders, now).filter((x) => x.id !== o.id) : []
  const blockSum = blockers.reduce((s, x) => s + remainingOf(x), 0)
  // Заказ на отсрочке, а договора об отсрочке ещё нет: ждёт одобрения запроса
  const waitTerms = o.next?.step === 'approve' && !cancelled && o.payment === 'deferral' && c.terms.kind !== 'deferral'
  const termsSecs = c.next?.step === 'approveTerms' ? Math.max(0, Math.ceil((c.next.at - Date.now()) / 1000)) : 0
  // Отсрочка: до отгрузки платить нечего — срок отсчитывается с даты отгрузки, кнопок оплаты не показываем
  const beforeShipment = o.payment === 'deferral' && !o.shippedAt
  const canPay = !!o.invoice && rem > 0 && !cancelled && !beforeShipment
  const secs = o.next ? Math.max(0, Math.ceil((o.next.at - Date.now()) / 1000)) : 0
  const payText = `Получатель: ${r.legalEntity}\n${r.bank}\nНазначение: оплата по счёту ${o.invoice?.number ?? ''} за тару, сумма ${money(rem)}`

  return (
    <div className="stack-lg">
      <div>
        <Link className="back-link small" href="/account/orders">
          <Icon name="back" size={14} /> Заказы
        </Link>
        <div className="dash-head">
          <div>
            <h1 className="page-title mono">{o.number}</h1>
            <p className="muted small">
              от {date(o.createdAt)} · <CompanyName c={c} link />
              {o.po && ` · ваш № ${o.po}`}
            </p>
          </div>
          <div className="row">
            <StatusBadge o={o} />
            <PayBadge o={o} now={now} />
          </div>
        </div>
      </div>

      {params.get('placed') === '1' && !cancelled && (
        <div className="alert alert-ok">
          <b>Заказ {o.number} оформлен и передан менеджеру.</b> Здесь будет видно подтверждение, счёт, отгрузку и оплату. Уведомления о смене статуса приходят на почту
        </div>
      )}

      <OrderProgress o={o} />

      {blockers.length > 0 ? (
        <div className="alert alert-bad action-alert">
          <Icon name="alert" size={18} />
          <div>
            <b>Согласование начнётся после погашения просрочки: {money(blockSum)}</b>
            <span className="small">
              {blockers.length === 1 ? `Счёт ${blockers[0].invoice!.number}, срок был ${date(blockers[0].invoice!.dueAt!)}` : `Просроченных счетов: ${blockers.length}`}. Пока долг не погашен, отгрузку с отсрочкой не согласуют
            </span>
          </div>
          <Link className="btn btn-sm btn-bad" href={`/account/finance?company=${o.companyId}`}>
            Погасить просрочку
          </Link>
        </div>
      ) : waitTerms ? (
        <div className="alert alert-info action-alert">
          <Icon name="wallet" size={18} />
          <div>
            <b>Заказ ждёт одобрения отсрочки</b>
            <span className="small">
              {c.termsRequest?.status === 'sent' ? `Запрос отсрочки ${c.termsRequest.days} дней на рассмотрении. ` : ''}Предоплата не нужна: заказ подтвердят сразу после одобрения.
              {c.status === 'checking' ? ' Демо: ответ придёт после проверки реквизитов' : termsSecs ? ` Демо: менеджер одобрит отсрочку через ${termsSecs} с` : ''}
            </span>
          </div>
          <Link className="btn btn-sm btn-ghost" href={`/account/company?id=${c.id}`}>
            Запрос отсрочки
          </Link>
        </div>
      ) : o.status === 'invoiced' && !cancelled ? (
        <div className="alert alert-info action-alert">
          <Icon name="doc" size={18} />
          <div>
            <b>Счёт выставлен, ждём оплату</b>
            <span className="small">Заказ по предоплате: сборка начнётся после поступления оплаты по счёту {o.invoice?.number}</span>
          </div>
        </div>
      ) : (
        o.next &&
        !cancelled && (
          <div className="alert alert-demo">
            <Icon name="clock" size={16} />
            <span>
              Демо: {o.next.step === 'approve' ? 'руководитель отдела продаж согласует заказ' : o.next.step === 'ship' ? 'склад отгрузит заказ' : 'менеджер подтвердит заказ'} через {secs} с.
            </span>
          </div>
        )
      )}
      {o.status === 'approval' && o.approvalReason && !waitTerms && (
        <div className="alert alert-warn">
          <b>На согласовании:</b> {o.approvalReason}
        </div>
      )}

      <div className="grid cols-2 order-cards">
        <div className="panel">
          <h2 className="h3">Оплата</h2>
          <dl className="kv">
            <dt>Условия</dt>
            <dd>{o.payment === 'deferral' ? `Отсрочка ${o.deferralDays} дней после отгрузки` : 'Предоплата по счёту'}</dd>
            <dt>Счёт</dt>
            <dd>{cancelled ? (o.invoice ? `${o.invoice.number} аннулирован` : 'не выставлялся') : o.invoice ? `${o.invoice.number} от ${date(o.invoice.issuedAt)}` : 'будет выставлен после подтверждения'}</dd>
            <dt>Сумма</dt>
            <dd className="mono">{money(o.total)}</dd>
            {paid > 0 && (
              <>
                <dt>Оплачено</dt>
                <dd className="mono">
                  {money(paid)}
                  {o.payments.map((p) => (
                    <span key={p.doc} className="tiny dim block">
                      {p.doc} от {date(p.at)}
                    </span>
                  ))}
                </dd>
              </>
            )}
            {rem > 0 && o.invoice && !cancelled && !beforeShipment && (
              <>
                <dt>Осталось</dt>
                <dd className={`mono ${overdueDays ? 'bad' : ''}`}>
                  <b>{money(rem)}</b>
                </dd>
                <dt>Оплатить до</dt>
                <dd className={overdueDays ? 'bad' : ''}>
                  {o.invoice.dueAt ? date(o.invoice.dueAt) : 'отсчёт с даты отгрузки'}
                  {overdueDays > 0 && ` · просрочка ${overdueDays} дн.`}
                </dd>
              </>
            )}
          </dl>
          {o.invoice && !cancelled && (
            <div className="row" style={{ marginTop: 14 }}>
              <Link className="btn btn-ghost btn-sm" href={`/account/doc?kind=invoice&id=${o.id}`} target="_blank">
                <Icon name="print" size={14} /> Счёт на оплату
              </Link>
              {canPay && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    const fail = () => toast({ text: 'Не удалось скопировать. Реквизиты есть в счёте на оплату', tone: 'error', key: 'copy' })
                    if (!navigator.clipboard) return fail()
                    navigator.clipboard.writeText(payText).then(() => toast({ text: 'Реквизиты для оплаты скопированы', key: 'copy' }), fail)
                  }}
                >
                  <Icon name="copy" size={14} /> Реквизиты для оплаты
                </button>
              )}
            </div>
          )}
          {canPay && (
            <div className="demo-action">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => simulatePayment(o.id)}>
                Провести оплату {money(rem)}
              </button>
              <span className="tiny dim">Демо: в жизни оплату отмечает бухгалтерия по выписке банка, и статус меняется сам</span>
            </div>
          )}
        </div>

        <div className="panel">
          <h2 className="h3">Получение</h2>
          <dl className="kv">
            <dt>Способ</dt>
            <dd>{o.delivery.title}</dd>
            {o.delivery.address && (
              <>
                <dt>Адрес</dt>
                <dd>{o.delivery.address}</dd>
              </>
            )}
            {o.wantedDate && (
              <>
                <dt>Желаемая дата</dt>
                <dd>{new Date(o.wantedDate).toLocaleDateString('ru-RU')}</dd>
              </>
            )}
            {o.shippedAt && (
              <>
                <dt>Отгружен</dt>
                <dd>{date(o.shippedAt)}</dd>
                <dt>Накладная</dt>
                <dd className="mono">ТТН № {o.ttn}</dd>
              </>
            )}
            <dt>Вес</dt>
            <dd>≈ {fmtQty(o.weight)} кг</dd>
          </dl>
          <div className="manager-card">
            <span className="avatar">{c.manager.name.slice(0, 1)}</span>
            <span>
              <b>{c.manager.name}</b>
              <span className="tiny dim block">Ваш менеджер</span>
            </span>
            <a className="btn btn-ghost btn-sm" href={`tel:${c.manager.phone.replace(/[^\d+]/g, '')}`}>
              <Icon name="phone" size={14} /> {c.manager.phone}
            </a>
          </div>
        </div>
      </div>

      <div className="panel">
        <h2 className="h3">Состав заказа</h2>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Товар</th>
                <th className="num">Кол-во</th>
                <th className="num">Цена</th>
                <th className="num">Сумма</th>
              </tr>
            </thead>
            <tbody>
              {o.lines.map((l) => (
                <tr key={l.s}>
                  <td>
                    <Link className="link-plain" href={`/product/${l.s}`}>
                      {l.name}
                    </Link>
                    {l.sku && <span className="tiny dim mono block">{l.sku}</span>}
                  </td>
                  <td className="num mono">
                    {fmtQty(l.qty)} {l.unit}
                  </td>
                  <td className="num mono">{money(l.price)}</td>
                  <td className="num mono">{money(l.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="totals">
          <div>
            <span>Товары</span>
            <span className="mono">{money(o.subtotal)}</span>
          </div>
          {o.discount > 0 && (
            <div>
              <span>Скидка по договору {o.discountPct}%</span>
              <span className="mono good">−{money(o.discount)}</span>
            </div>
          )}
          <div>
            <span>Доставка</span>
            <span className="mono">{o.delivery.cost ? money(o.delivery.cost) : 'бесплатно'}</span>
          </div>
          <div className="total">
            <span>Итого</span>
            <span className="mono">{money(o.total)}</span>
          </div>
        </div>
        {o.comment && <p className="small muted" style={{ marginTop: 14 }}>Комментарий: {o.comment}</p>}
      </div>

      <div className="panel">
        <h2 className="h3">История</h2>
        <ul className="feed">
          {[...o.events]
            .filter((e) => e.at <= Date.now())
            .reverse()
            .map((e, i) => (
              <li key={i} className={e.tone ?? ''}>
                <span className="tiny dim mono">{dateTime(e.at)}</span>
                <span>
                  {e.text}
                  {e.who && <span className="dim"> · {e.who}</span>}
                </span>
              </li>
            ))}
        </ul>
      </div>

      <div className="row">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            // Повторяем только то, что есть в каталоге сейчас
            const lines = idx ? o.lines.filter((l) => idx.has(l.s)) : o.lines
            const skipped = o.lines.length - lines.length
            if (!lines.length) return toast({ text: 'Этих товаров больше нет в каталоге', tone: 'error', key: 'cart' })
            addToCart(lines.map((l) => ({ s: l.s, q: l.qty })), 'reorder')
            toast({
              text: skipped ? `Добавлено ${lines.length} из ${o.lines.length} поз.: остальных больше нет в каталоге` : `Товары заказа ${o.number} добавлены в корзину`,
              action: { label: 'Перейти в корзину', href: '/cart' },
              key: 'cart',
            })
          }}
        >
          <Icon name="repeat" size={15} /> Повторить заказ
        </button>
        <span className="spacer" />
        {canCancel && (
          <button
            type="button"
            className="link-btn"
            onClick={async () => {
              const ok = await confirmDialog({ title: `Отменить заказ ${o.number}?`, text: 'Менеджер увидит отмену в истории заказа. Если передумаете, заказ можно будет повторить.', ok: 'Отменить заказ', cancel: 'Не отменять', danger: true })
              if (ok) {
                cancelOrder(o.id)
                router.refresh()
              }
            }}
          >
            Отменить заказ
          </button>
        )}
      </div>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { confirmDialog } from '@/components/ConfirmDialog'
import { toast } from '@/components/Toaster'
import { CompanyName, date, dateTime, money, OrderProgress, PayBadge, StatusBadge } from '@/components/account/bits'
import { Icon } from '@/components/Icon'
import { useAccount } from '@/lib/client/auth'
import { addToCart } from '@/lib/client/cart'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { useColors } from '@/lib/client/cms'
import { cancelOrder, simulatePayment } from '@/lib/client/db'
import { buyerTitle, DAY, overdueOrdersOf, paidOf, PAY_METHOD, remainingOf } from '@/lib/model'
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
  const { now, orders, companyOf, placedBy } = useAccount()
  const idx = useCatalogIndex()
  const colors = useColors()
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
  const c = companyOf(o)
  const r = SITE
  const manager = c?.manager ?? { name: 'Ирина Ковалёва', phone: SITE.phones[0].display }
  const rem = remainingOf(o)
  const paid = paidOf(o)
  const overdueDays = o.invoice?.dueAt && o.invoice.dueAt < now && rem > 0 ? Math.floor((now - o.invoice.dueAt) / DAY) : 0
  const canCancel = o.status === 'review' || (o.status === 'invoiced' && paid === 0)
  const cancelled = o.status === 'cancelled'
  // Отсрочка: до отгрузки платить нечего — срок отсчитывается с даты отгрузки, кнопок оплаты не показываем
  const beforeShipment = o.payment === 'deferral' && !o.shippedAt
  // Оплата при получении (картой на складе, наложенный платёж): по счёту платить нечего
  const atReceipt = o.payMethod === 'card' || o.payMethod === 'cod'
  const canPay = !!o.invoice && rem > 0 && !cancelled && !beforeShipment && !atReceipt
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
              от {date(o.createdAt)} · {c ? <CompanyName c={c} link /> : buyerTitle(o)}
              {o.po && ` · ваш № ${o.po}`} · оформил {placedBy(o)}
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
          {o.status === 'invoiced' ? (
            <>
              <b>Заказ {o.number} оформлен, счёт {o.invoice?.number} уже готов.</b> Всё в наличии — счёт сформирован автоматически, без ожидания менеджера. После оплаты заказ уйдёт на сборку
            </>
          ) : (
            <>
              <b>Заказ {o.number} оформлен и передан менеджеру.</b> Здесь будет видно подтверждение, счёт, отгрузку и оплату
            </>
          )}
        </div>
      )}

      <OrderProgress o={o} />

      {/* Отсрочку по этому заказу согласовал менеджер — клиент её не выбирал. Видно срок и просрочку, если она есть */}
      {o.payment === 'deferral' && !cancelled && rem > 0 && (
        <div className={`alert ${overdueDays ? 'alert-bad' : 'alert-info'} action-alert`}>
          <Icon name={overdueDays ? 'alert' : 'clock'} size={18} />
          <div>
            <b>
              {overdueDays
                ? `Срок оплаты прошёл ${date(o.invoice!.dueAt!)} — просрочка ${overdueDays} дн.`
                : o.invoice?.dueAt
                  ? `Оплатить до ${date(o.invoice.dueAt)}`
                  : `Оплата — в течение ${o.deferralDays} дней после отгрузки`}
            </b>
            <span className="small">
              Отсрочка оплаты по этому заказу согласована с менеджером {manager.name}
              {overdueDays ? `. Осталось оплатить ${money(rem)}` : ''}
            </span>
          </div>
        </div>
      )}
      {o.status === 'invoiced' && !cancelled ? (
        <div className="alert alert-info action-alert">
          <Icon name="doc" size={18} />
          <div>
            <b>{o.payMethod === 'erip' ? 'Счёт в ЕРИП выставлен, ждём оплату' : 'Счёт выставлен, ждём оплату'}</b>
            <span className="small">
              {o.payMethod === 'erip'
                ? `ЕРИП → «E-POS — оплата товаров и услуг» → номер ${o.invoice?.number}. Сборка начнётся после оплаты`
                : `Сборка начнётся после поступления оплаты по счёту ${o.invoice?.number}. Оплата отмечается автоматически по выписке банка`}
            </span>
          </div>
        </div>
      ) : (
        o.next &&
        !cancelled && (
          <div className="alert alert-demo">
            <Icon name="clock" size={16} />
            <span>
              Демо: {o.next.step === 'ship' ? 'склад отгрузит заказ' : 'менеджер подтвердит заказ'} через {secs} с.
            </span>
          </div>
        )
      )}

      <div className="grid cols-2 order-cards">
        <div className="panel">
          <h2 className="h3">Оплата</h2>
          <dl className="kv">
            <dt>Условия</dt>
            <dd>{o.payment === 'deferral' ? `Отсрочка ${o.deferralDays} дней после отгрузки — согласована менеджером` : o.payMethod && o.payMethod !== 'invoice' ? PAY_METHOD[o.payMethod] : 'Предоплата по счёту'}</dd>
            {!atReceipt && (
              <>
                <dt>Счёт</dt>
                <dd>{cancelled ? (o.invoice ? `${o.invoice.number} аннулирован` : 'не выставлялся') : o.invoice ? `${o.invoice.number} от ${date(o.invoice.issuedAt)}` : 'будет выставлен после подтверждения'}</dd>
              </>
            )}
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
          {o.invoice && !cancelled && !atReceipt && (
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
            <dd>
              {o.delivery.title}
              {o.delivery.days && <span className="tiny dim block">{o.delivery.days}</span>}
            </dd>
            <dt>Стоимость</dt>
            <dd>{o.delivery.cost ? `≈ ${money(o.delivery.cost)}, оплата перевозчику при получении` : 'бесплатно'}</dd>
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
            <span className="avatar">{manager.name.slice(0, 1)}</span>
            <span>
              <b>{manager.name}</b>
              <span className="tiny dim block">Ваш менеджер</span>
            </span>
            <a className="btn btn-ghost btn-sm" href={`tel:${manager.phone.replace(/[^\d+]/g, '')}`}>
              <Icon name="phone" size={14} /> {manager.phone}
            </a>
          </div>
          <Link className="link small manager-write" href={`/contacts?order=${o.number}#write`}>
            <Icon name="chat" size={13} /> Написать по заказу: вопрос, отзыв или претензия
          </Link>
        </div>
      </div>

      <div className="panel">
        <h2 className="h3">Состав заказа</h2>
        <div className="table-wrap">
          <table className="data stack-sm">
            <thead>
              <tr>
                <th>Товар</th>
                <th className="num">Кол-во</th>
                <th className="num">Цена</th>
                <th className="num">Сумма</th>
              </tr>
            </thead>
            <tbody>
              {o.lines.map((l, i) => (
                <tr key={`${l.s}-${i}`}>
                  <td>
                    <Link className="link-plain" href={`/product/${l.s}`}>
                      {l.name}
                    </Link>
                    {l.color && <span className="tiny block">Цвет: {l.color}</span>}
                    {l.sku && <span className="tiny dim mono block">{l.sku}</span>}
                  </td>
                  <td className="num mono" data-label="Кол-во">
                    {fmtQty(l.qty)} {l.unit}
                  </td>
                  <td className="num mono" data-label="Цена">{money(l.price)}</td>
                  <td className="num mono" data-label="Сумма">{money(l.total)}</td>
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
          <div className="total">
            <span>{atReceipt ? 'К оплате при получении' : 'К оплате по счёту'}</span>
            <span className="mono">{money(o.total)}</span>
          </div>
          <div>
            <span>Доставка, отдельно</span>
            <span className="mono">{o.delivery.cost ? `≈ ${money(o.delivery.cost)}` : 'бесплатно'}</span>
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
            // Цвет — по названию из палитры CMS; если цвет убрали из палитры, позиция встанет в чёрном
            addToCart(lines.map((l) => ({ s: l.s, q: l.qty, c: l.color ? colors.colors.find((x) => x.name === l.color)?.id : undefined })))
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

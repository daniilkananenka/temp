'use client'

import Link from 'next/link'
import { CompanyName, date, dateTime, Empty, money, MoneyLine, OrderRow, RoleChip, StatusChip } from '@/components/account/bits'
import { Icon } from '@/components/Icon'
import { toast } from '@/components/Toaster'
import { useAccount } from '@/lib/client/auth'
import { addToCart } from '@/lib/client/cart'
import { approveAccess, declineAccess } from '@/lib/client/db'
import { buyerTitle, companyTitle, isOwner, remainingOf } from '@/lib/model'

export default function AccountHome() {
  const { now, me, companies, orders, finance, companyOf, placedBy } = useAccount()
  const asks = companies.filter((c) => isOwner(c, me?.id)).flatMap((c) => c.accessRequests.map((r) => ({ c, r })))
  // Повторить прошлый заказ: последние выполненные или отгруженные, без повторов одного состава
  const repeat = orders.filter((o) => ['done', 'shipped'].includes(o.status)).slice(0, 3)
  const active = orders.filter((o) => !['done', 'cancelled'].includes(o.status))
  const overdue = orders.filter((o) => o.shippedAt && o.invoice?.dueAt && o.invoice.dueAt < now && remainingOf(o) > 0)
  const awaiting = orders.filter((o) => o.status === 'invoiced')
  const feed = orders
    .flatMap((o) => o.events.filter((e) => e.at <= now).map((e) => ({ ...e, o })))
    .sort((a, b) => b.at - a.at)
    .slice(0, 8)

  return (
    <div className="stack-lg">
      <div className="dash-head">
        <div>
          <h1 className="page-title">Обзор</h1>
          <p className="muted small">{companies.length ? 'Заказы и оплаты по вашим организациям и личные заказы' : 'Ваши заказы как частного лица'}</p>
        </div>
        <div className="row">
          <Link className="btn btn-primary" href="/catalog">
            <Icon name="plus" size={15} /> Новый заказ
          </Link>
        </div>
      </div>

      {companies.length === 0 &&
        (me?.buyer === 'business' ? (
          <Empty
            icon="building"
            title="Добавьте организацию или ИП, чтобы покупать по счёту"
            text="Укажите реквизиты по УНП. Организаций можно добавить несколько и выбирать, на какую оформить заказ"
            action={
              <Link className="btn btn-primary" href="/account/companies/new?onboarding=1">
                Добавить организацию или ИП
              </Link>
            }
          />
        ) : (
          <div className="panel who-panel">
            <span className="buyer-ic">
              <Icon name="user" size={20} />
            </span>
            <div>
              <b>Вы покупаете как частное лицо</b>
              <p className="small muted">Оплата через ЕРИП, картой или наличными при самовывозе, наложенным платежом Европочты. Реквизиты не нужны</p>
            </div>
            <Link className="btn btn-ghost btn-sm" href="/account/companies/new">
              <Icon name="building" size={14} /> Покупаю для организации или ИП
            </Link>
          </div>
        ))}

      {(asks.length > 0 || overdue.length > 0 || awaiting.length > 0 || companies.some((c) => c.status === 'checking')) && (
        <div className="stack">
          {asks.map(({ c, r }) => (
            <div key={`${c.id}-${r.userId}`} className="alert alert-info action-alert">
              <Icon name="user" size={18} />
              <div>
                <b>
                  {r.name} просит доступ к {companyTitle(c)}
                </b>
                <span className="small">
                  {r.email} · с доступом сможет оформлять заказы организации и видеть все её заказы
                </span>
              </div>
              <span className="row">
                <button type="button" className="btn btn-sm btn-primary" onClick={() => (approveAccess(c.id, r.userId), toast({ text: `${r.name} теперь участник ${companyTitle(c)}`, key: 'access' }))}>
                  Дать доступ
                </button>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => declineAccess(c.id, r.userId)}>
                  Отклонить
                </button>
              </span>
            </div>
          ))}
          {overdue.map((o) => (
            <div key={o.id} className="alert alert-bad action-alert">
              <Icon name="alert" size={18} />
              <div>
                <b>
                  Просрочена оплата {money(remainingOf(o))} по счёту {o.invoice!.number}
                </b>
                <span className="small">
                  {buyerTitle(o, companyOf(o))} · срок оплаты был {date(o.invoice!.dueAt!)}
                </span>
              </div>
              <Link className="btn btn-sm btn-bad" href={`/account/order?id=${o.id}`}>
                Оплатить
              </Link>
            </div>
          ))}
          {awaiting.map((o) => (
            <div key={o.id} className="alert alert-info action-alert">
              <Icon name="doc" size={18} />
              <div>
                <b>
                  Счёт {o.invoice?.number} на {money(o.total)} ждёт оплаты
                </b>
                <span className="small">
                  {buyerTitle(o, companyOf(o))} · заказ {o.number} отгрузим после поступления оплаты
                </span>
              </div>
              <Link className="btn btn-sm btn-ghost" href={`/account/order?id=${o.id}`}>
                Счёт
              </Link>
            </div>
          ))}
          {companies
            .filter((c) => c.status === 'checking')
            .map((c) => (
              <div key={c.id} className="alert alert-info action-alert">
                <Icon name="clock" size={18} />
                <div>
                  <b>{companyTitle(c)}: менеджер проверяет реквизиты</b>
                  <span className="small">Заказ можно оформить уже сейчас, счёт придёт после проверки</span>
                </div>
              </div>
            ))}
        </div>
      )}

      {companies.length > 0 && (
        <section>
          <div className="sub-head">
            <h2 className="h3">Организации и ИП</h2>
            <Link className="link small" href="/account/companies">
              Все организации →
            </Link>
          </div>
          <div className="grid cols-companies">
            {companies.map((c) => {
              const f = finance.get(c.id)!
              return (
                <Link key={c.id} href={`/account/company?id=${c.id}`} className="panel comp-card">
                  <div className="row between">
                    <b>
                      <CompanyName c={c} />
                    </b>
                    <span className="row" style={{ gap: 6 }}>
                      <RoleChip owner={isOwner(c, me?.id)} />
                      <StatusChip c={c} />
                    </span>
                  </div>
                  <MoneyLine fin={f} />
                  {f.nextDue && f.overdue === 0 && (
                    <p className="small">
                      Ближайший платёж: <b>{money(f.nextDue.amount)}</b> до {date(f.nextDue.at)}
                    </p>
                  )}
                  <p className="tiny dim">Менеджер: {c.manager.name}</p>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      <section>
        <div className="sub-head">
          <h2 className="h3">Заказы в работе</h2>
          <Link className="link small" href="/account/orders">
            Все заказы →
          </Link>
        </div>
        {active.length ? (
          <div className="olist">
            {active.map((o) => (
              <OrderRow key={o.id} o={o} c={companyOf(o)} now={now} by={placedBy(o)} />
            ))}
          </div>
        ) : (
          <p className="muted small">Активных заказов нет</p>
        )}
      </section>

      {repeat.length > 0 && (
        <section>
          <div className="sub-head">
            <h2 className="h3">Заказать снова</h2>
            <Link className="link small" href="/account/orders">
              История →
            </Link>
          </div>
          <div className="repeat-list">
            {repeat.map((o) => (
              <div key={o.id} className="panel repeat-card">
                <span>
                  <b className="mono">{o.number}</b>
                  <span className="tiny dim block">
                    {date(o.createdAt)} · {buyerTitle(o, companyOf(o))}
                  </span>
                  <span className="small block">{o.lines.map((l) => l.name.split(',')[0]).slice(0, 2).join('; ')}{o.lines.length > 2 ? ` и ещё ${o.lines.length - 2}` : ''}</span>
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    addToCart(o.lines.map((l) => ({ s: l.s, q: l.qty })))
                    toast({ text: `Товары заказа ${o.number} в корзине`, action: { label: 'Перейти в корзину', href: '/cart' }, key: 'cart' })
                  }}
                >
                  <Icon name="repeat" size={14} /> Повторить
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {feed.length > 0 && (
        <section>
          <h2 className="h3 sub-head">Последние события</h2>
          <ul className="feed">
            {feed.map((e, i) => (
              <li key={i} className={e.tone ?? ''}>
                <span className="tiny dim mono">{dateTime(e.at)}</span>
                <span>
                  <Link className="link" href={`/account/order?id=${e.o.id}`}>
                    {e.o.number}
                  </Link>{' '}
                  {e.text}
                  {e.who && <span className="dim"> · {e.who}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

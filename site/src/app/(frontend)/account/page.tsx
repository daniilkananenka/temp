import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import type { Order, Request } from '@/payload-types'
import { logoutAction, reorderAction } from '../actions'
import { Icon } from '@/components/Icon'
import { LoginForm } from '@/components/LoginForm'
import { ORDER_STATUSES, REQUEST_STATUSES, REQUEST_TYPES } from '@/lib/constants'
import { formatMoney } from '@/lib/pricing'
import { getAllRegions, getCustomer, getPayloadClient } from '@/lib/site'

export const metadata: Metadata = { title: 'Кабинет клиента', robots: { index: false } }

const label = (opts: { label: string; value: string }[], v?: string | null) => opts.find((o) => o.value === v)?.label ?? v ?? '—'
const tone = (s?: string | null) =>
  ['done', 'paid', 'shipped', 'converted', 'confirmed'].includes(s ?? '') ? 'good' : ['awaiting_approval', 'awaiting_price', 'in_progress', 'invoiced', 'offer_sent'].includes(s ?? '') ? 'warn' : s === 'new' ? 'new' : ''
const date = (d?: string | null) => (d ? new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—')

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const customer = await getCustomer()
  if (!customer) {
    return (
      <div className="wrap auth">
        <div className="panel">
          <div className="eyebrow">Для оптовых клиентов</div>
          <h1 style={{ fontSize: 26, margin: '6px 0 8px' }}>Кабинет клиента</h1>
          <p className="muted small" style={{ marginBottom: 18 }}>
            Ваша скидка применяется автоматически, реквизиты подставляются в заказ, а статусы заказов и заявок видны без звонка менеджеру.
          </p>
          <LoginForm />
        </div>
        <p className="tiny dim" style={{ textAlign: 'center', marginTop: 14 }}>
          Учётную запись заводит менеджер после первого заказа. Сотрудникам — <a className="link" href="/admin">вход в CMS</a>.
        </p>
      </div>
    )
  }

  const { tab = 'orders' } = await searchParams
  const payload = await getPayloadClient()
  const asCustomer = { ...customer, collection: 'customers' } as never
  // Чтение с правами клиента: Payload сам отфильтрует только его документы.
  const [orders, requests, regions] = await Promise.all([
    payload.find({ collection: 'orders', overrideAccess: false, user: asCustomer, sort: '-createdAt', depth: 0, limit: 50 }),
    payload.find({ collection: 'requests', overrideAccess: false, user: asCustomer, sort: '-createdAt', depth: 0, limit: 50 }),
    getAllRegions(),
  ])
  const region = regions.find((r) => r.code === customer.region) ?? regions[0]
  const currency = { symbol: region.currencySymbol, digits: region.fractionDigits ?? 2 }
  const manager = customer.manager
  const docs = orders.docs as Order[]
  const active = docs.filter((o) => !['done', 'cancelled'].includes(o.status)).length
  const spent = docs.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + (o.total ?? 0), 0)
  const phone = region.phones?.find((p) => p.kind === 'phone')

  const tabs: [string, string, string][] = [
    ['orders', 'Заказы', 'box'],
    ['requests', 'Заявки и расчёты', 'doc'],
    ['profile', 'Компания и менеджер', 'user'],
  ]

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        <span>Кабинет</span>
      </nav>
      <div className="section-head" style={{ margin: '16px 0 0' }}>
        <div>
          <div className="eyebrow">{customer.company}</div>
          <h1 style={{ fontSize: 28, marginTop: 4 }}>Здравствуйте{customer.contactName ? `, ${customer.contactName.split(' ')[0]}` : ''}</h1>
        </div>
        <form action={logoutAction}>
          <button className="btn btn-ghost btn-sm">
            <Icon name="logout" size={14} /> Выйти
          </button>
        </form>
      </div>
      <div className="dash">
        <nav className="dash-nav" aria-label="Разделы кабинета">
          {tabs.map(([k, l, ic]) => (
            <Link key={k} href={`/account?tab=${k}`} aria-current={tab === k ? 'page' : undefined}>
              <Icon name={ic} size={16} /> {l}
            </Link>
          ))}
          <Link href="/calculator">
            <Icon name="bolt" size={16} /> Новый расчёт
          </Link>
        </nav>

        <div>
          <div className="kpis">
            <div className="kpi">
              <b>{docs.length}</b>
              <span>Заказы</span>
            </div>
            <div className="kpi">
              <b>{active}</b>
              <span>В работе</span>
            </div>
            <div className="kpi">
              <b className="mono" style={{ fontSize: 20 }}>{formatMoney(spent, { ...currency, digits: 0 })}</b>
              <span>Сумма заказов</span>
            </div>
            <div className="kpi">
              <b>{customer.discount ?? 0}%</b>
              <span>Ваша скидка</span>
            </div>
          </div>

          {tab === 'orders' && (
            <section>
              {docs.length === 0 && (
                <div className="panel empty">
                  <p className="muted">Заказов пока нет.</p>
                  <Link className="btn btn-primary" href="/catalog" style={{ marginTop: 12 }}>
                    В каталог
                  </Link>
                </div>
              )}
              {docs.map((o, k) => (
                <details className="order" key={o.id} open={k === 0}>
                  <summary>
                    <span className="mono" style={{ fontWeight: 600 }}>{o.number}</span>
                    <span className="small muted hide-sm">{date(o.createdAt)}</span>
                    <span className="small hide-sm" style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {(o.items ?? []).length} поз. · {o.deliveryMethod}
                    </span>
                    <span className="mono hide-sm">{o.total ? formatMoney(o.total, { symbol: regions.find((r) => r.code === o.region)?.currencySymbol ?? '', digits: regions.find((r) => r.code === o.region)?.fractionDigits ?? 2 }) : '—'}</span>
                    <span className={`st ${tone(o.status)}`}>{label(ORDER_STATUSES, o.status)}</span>
                  </summary>
                  <div className="od">
                    <div className="table-wrap">
                      <table className="data">
                        <thead>
                          <tr>
                            <th>Позиция</th>
                            <th>Кол-во</th>
                            <th>Цена</th>
                            <th>Сумма</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(o.items ?? []).map((i) => (
                            <tr key={i.id}>
                              <td>
                                {i.name}
                                {i.sku && <div className="tiny dim mono">{i.sku}</div>}
                              </td>
                              <td className="mono">
                                {i.qty.toLocaleString('ru-RU')} {i.unit}
                              </td>
                              <td className="mono">{i.unitPrice != null ? i.unitPrice.toLocaleString('ru-RU') : 'по запросу'}</td>
                              <td className="mono">{i.lineTotal != null ? i.lineTotal.toLocaleString('ru-RU') : '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="row small" style={{ marginTop: 12, justifyContent: 'space-between' }}>
                      <span className="muted">
                        Товары {o.subtotal?.toLocaleString('ru-RU')} · скидка −{o.discountAmount?.toLocaleString('ru-RU') ?? 0} · доставка {o.deliveryCost?.toLocaleString('ru-RU') ?? 0} {o.currency} · {o.paymentMethod}
                      </span>
                      <form action={reorderAction.bind(null, o.id)}>
                        <button className="btn btn-ghost btn-sm">
                          <Icon name="repeat" size={14} /> Повторить заказ
                        </button>
                      </form>
                    </div>
                    {o.status === 'awaiting_approval' && (
                      <div className="alert alert-info" style={{ marginTop: 10 }}>
                        Запрошенная скидка {o.approval?.requestedDiscount}% на согласовании у руководителя.
                      </div>
                    )}
                  </div>
                </details>
              ))}
            </section>
          )}

          {tab === 'requests' && (
            <section className="panel">
              <h3>Заявки, расчёты и запросы цены</h3>
              {(requests.docs as Request[]).length ? (
                <div className="table-wrap">
                  <table className="data">
                    <thead>
                      <tr>
                        <th>Номер</th>
                        <th>Дата</th>
                        <th>Тип</th>
                        <th>Тема</th>
                        <th>Статус</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(requests.docs as Request[]).map((r) => (
                        <tr key={r.id}>
                          <td className="mono">{r.number}</td>
                          <td>{date(r.createdAt)}</td>
                          <td>{label(REQUEST_TYPES, r.type)}</td>
                          <td>{r.subject}</td>
                          <td>
                            <span className={`st ${tone(r.status)}`}>{label(REQUEST_STATUSES, r.status)}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="muted small">
                  Здесь появятся ваши расчёты из{' '}
                  <Link className="link" href="/calculator">
                    калькулятора
                  </Link>{' '}
                  и запросы цены.
                </p>
              )}
            </section>
          )}

          {tab === 'profile' && (
            <div className="grid cols-2">
              <section className="panel">
                <h3>Компания</h3>
                <table className="spec-table">
                  <tbody>
                    <tr><td>Организация</td><td>{customer.company}</td></tr>
                    <tr><td>УНП / ИНН / БИН</td><td>{customer.unp || '—'}</td></tr>
                    <tr><td>Контакт</td><td>{customer.contactName || '—'}</td></tr>
                    <tr><td>Телефон</td><td>{customer.phone || '—'}</td></tr>
                    <tr><td>E-mail</td><td>{customer.email}</td></tr>
                    <tr><td>Страна</td><td>{region.name}</td></tr>
                    <tr><td>Скидка</td><td>{customer.discount ?? 0}%</td></tr>
                  </tbody>
                </table>
                <p className="tiny dim" style={{ marginTop: 10 }}>Изменить реквизиты или скидку может ваш менеджер — правка сразу применится к новым заказам.</p>
              </section>
              <section className="panel">
                <h3>Ваш менеджер</h3>
                <div className="manager-card">
                  <span className="avatar">{(manager?.name || 'М')[0]}</span>
                  <div>
                    <b>{manager?.name || 'Отдел продаж'}</b>
                    <div className="small muted">{manager?.phone || phone?.display}</div>
                    <div className="small muted">{manager?.email}</div>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

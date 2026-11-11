'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import React, { Suspense, useState } from 'react'
import { confirmDialog } from '@/components/ConfirmDialog'
import { date, LimitBar, money, OrderRow, TermsChip } from '@/components/account/bits'
import { CompanyForm } from '@/components/account/CompanyForm'
import { Icon } from '@/components/Icon'
import { useAccount } from '@/lib/client/auth'
import { addAddress, removeAddress, removeCompany, requestTerms, updateCompany } from '@/lib/client/db'
import { companyTitle } from '@/lib/model'
import { REGIONS } from '@/lib/regions'

export default function Page() {
  return (
    <Suspense fallback={<div className="skeleton" style={{ height: 400 }} />}>
      <CompanyView />
    </Suspense>
  )
}

function CompanyView() {
  const params = useSearchParams()
  const router = useRouter()
  const { companies, finance, orders, now } = useAccount()
  const c = companies.find((x) => x.id === params.get('id'))
  const [editing, setEditing] = useState(false)
  const [askTerms, setAskTerms] = useState(false)
  const [addr, setAddr] = useState(false)
  const [error, setError] = useState('')

  if (!c) {
    return (
      <div className="panel empty">
        <h3>Юрлицо не найдено</h3>
        <Link className="btn btn-ghost" href="/account/companies">
          К списку
        </Link>
      </div>
    )
  }
  const f = finance.get(c.id)!
  const r = REGIONS[c.country]
  const mine = orders.filter((o) => o.companyId === c.id)

  return (
    <div className="stack-lg">
      <div>
        <Link className="back-link small" href="/account/companies">
          <Icon name="back" size={14} /> Юрлица
        </Link>
        <div className="dash-head">
          <div>
            <h1 className="page-title">{companyTitle(c)}</h1>
            <p className="muted small">
              {r.name} · {r.taxIdLabel} {c.taxId}
              {c.kpp ? ` · КПП ${c.kpp}` : ''}
            </p>
          </div>
          <TermsChip c={c} />
        </div>
      </div>

      {params.get('created') === '1' && c.status === 'checking' && (
        <div className="alert alert-ok">
          <b>Юрлицо добавлено.</b> Менеджер {c.manager.name} проверит реквизиты (в демо через несколько секунд). Заказ можно оформить уже сейчас:{' '}
          <Link className="link" href="/catalog">
            перейти в каталог →
          </Link>
        </div>
      )}

      <div className="panel stack">
        <div className="sub-head">
          <h2 className="h3">Условия оплаты</h2>
          {c.terms.kind === 'deferral' && (
            <Link className="link small" href={`/account/finance?company=${c.id}`}>
              Взаиморасчёты →
            </Link>
          )}
        </div>
        {c.terms.kind === 'deferral' ? (
          <>
            <p>
              Отсрочка <b>{c.terms.days} дней</b> после отгрузки, лимит <b>{money(c.terms.limit, c.country)}</b>
              {c.contract && <span className="muted"> · договор {c.contract}</span>}
              {c.discount > 0 && <span className="muted"> · скидка {c.discount}%</span>}
            </p>
            <LimitBar fin={f} region={c.country} />
            {f.overdue > 0 && <div className="alert alert-bad small">Есть просрочка {money(f.overdue, c.country)}. Пока она не погашена, новые заказы с отсрочкой уходят на согласование</div>}
          </>
        ) : (
          <>
            {c.status === 'checking' ? (
              <p className="muted">Реквизиты на проверке. Пока заказы оплачиваются по счёту, отсрочку можно запросить уже сейчас</p>
            ) : (
              <p>Предоплата по счёту: менеджер выставляет счёт, отгрузка после оплаты</p>
            )}
            {c.termsRequest?.status === 'sent' ? (
              <div className="alert alert-info small">
                Запрос на отсрочку {c.termsRequest.days} дней с лимитом {money(c.termsRequest.limit, c.country)} отправлен {date(c.termsRequest.at)}. Менеджер подготовит договор (в демо ответ придёт {c.status === 'checking' ? 'после проверки реквизитов' : 'через ~20 с'})
              </div>
            ) : askTerms ? (
              <form
                className="form-grid terms-form reveal"
                onSubmit={(e) => {
                  e.preventDefault()
                  const fd = new FormData(e.currentTarget)
                  requestTerms(c.id, Number(fd.get('days')), Number(fd.get('limit')), String(fd.get('comment') ?? ''))
                  setAskTerms(false)
                }}
              >
                <div className="field">
                  <label htmlFor="t-days">Отсрочка</label>
                  <select className="input" id="t-days" name="days" defaultValue="30">
                    <option value="14">14 дней</option>
                    <option value="30">30 дней</option>
                    <option value="45">45 дней</option>
                    <option value="60">60 дней</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="t-limit">Лимит, {r.currency}</label>
                  <input className="input mono" id="t-limit" name="limit" inputMode="numeric" defaultValue={c.country === 'by' ? 10000 : c.country === 'ru' ? 250000 : 2000000} />
                </div>
                <div className="field full">
                  <label htmlFor="t-c">Объём закупок в сезон, комментарий</label>
                  <input className="input" id="t-c" name="comment" placeholder="Например: 20–30 тыс. горшков в сезон" />
                </div>
                <div className="row full">
                  <button className="btn btn-primary">Отправить запрос</button>
                  <button type="button" className="link-btn" onClick={() => setAskTerms(false)}>
                    Отмена
                  </button>
                </div>
              </form>
            ) : (
              <button type="button" className="btn btn-ghost" onClick={() => setAskTerms(true)}>
                <Icon name="wallet" size={15} /> Запросить отсрочку платежа
              </button>
            )}
          </>
        )}
        {c.termsRequest?.status === 'approved' && c.terms.kind === 'deferral' && <div className="alert alert-ok small">Отсрочка одобрена, договор {c.contract}</div>}
      </div>

      <div className="panel">
        <div className="sub-head">
          <h2 className="h3">Адреса доставки</h2>
          {!addr && (
            <button type="button" className="link-btn" onClick={() => setAddr(true)}>
              + добавить
            </button>
          )}
        </div>
        {c.addresses.length === 0 && !addr && <p className="muted small">Адресов нет: при заказе можно выбрать самовывоз со склада или ввести адрес</p>}
        <ul className="addr-list">
          {c.addresses.map((a) => (
            <li key={a.id}>
              <Icon name="pin" size={14} />
              <span>
                <b>{a.label}</b> · {a.address}
              </span>
              <button type="button" className="link-btn" onClick={() => removeAddress(c.id, a.id)} aria-label={`Удалить адрес ${a.label}`}>
                <Icon name="trash" size={14} />
              </button>
            </li>
          ))}
        </ul>
        {addr && (
          <form
            className="form-grid reveal"
            onSubmit={(e) => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              if (!String(fd.get('address')).trim()) return
              addAddress(c.id, String(fd.get('label')), String(fd.get('address')))
              setAddr(false)
            }}
          >
            <div className="field">
              <label htmlFor="a-l">Название</label>
              <input className="input" id="a-l" name="label" placeholder="Питомник, склад…" />
            </div>
            <div className="field">
              <label htmlFor="a-a">Адрес</label>
              <input className="input" id="a-a" name="address" required />
            </div>
            <div className="row full">
              <button className="btn btn-primary btn-sm">Сохранить</button>
              <button type="button" className="link-btn" onClick={() => setAddr(false)}>
                Отмена
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="panel">
        <div className="sub-head">
          <h2 className="h3">Реквизиты</h2>
          {!editing && (
            <button type="button" className="link-btn" onClick={() => setEditing(true)}>
              <Icon name="edit" size={13} /> изменить
            </button>
          )}
        </div>
        {editing ? (
          <CompanyForm
            initial={c}
            defaultCountry={c.country}
            submitLabel="Сохранить"
            onSubmit={(v) => {
              updateCompany(c.id, { form: v.form, name: v.name, taxId: v.taxId, kpp: v.kpp || undefined, address: v.address, bankAccount: v.bankAccount, bankName: v.bankName, bic: v.bic })
              setEditing(false)
            }}
          />
        ) : (
          <dl className="kv">
            <dt>Юр. адрес</dt>
            <dd>{c.address}</dd>
            <dt>Р/с</dt>
            <dd className="mono">{c.bankAccount || '—'}</dd>
            <dt>Банк</dt>
            <dd>
              {c.bankName || '—'}
              {c.bic ? `, БИК ${c.bic}` : ''}
            </dd>
            <dt>Менеджер</dt>
            <dd>
              {c.manager.name}, {c.manager.phone}
            </dd>
          </dl>
        )}
      </div>

      <section>
        <div className="sub-head">
          <h2 className="h3">Заказы юрлица</h2>
          <Link className="link small" href={`/account/doc?kind=act&company=${c.id}`} target="_blank">
            <Icon name="print" size={13} /> Акт сверки
          </Link>
        </div>
        {mine.length ? (
          <div className="olist">
            {mine.map((o) => (
              <OrderRow key={o.id} o={o} now={now} />
            ))}
          </div>
        ) : (
          <p className="muted small">Заказов пока нет</p>
        )}
      </section>

      {mine.length === 0 && (
        <div>
          <button
            type="button"
            className="link-btn danger"
            onClick={async () => {
              const ok = await confirmDialog({ title: 'Удалить юрлицо?', text: `${companyTitle(c)} пропадёт из кабинета вместе с сохранёнными адресами доставки.`, ok: 'Удалить', danger: true })
              if (!ok) return
              const err = removeCompany(c.id)
              if (err) setError(err)
              else router.push('/account/companies')
            }}
          >
            Удалить юрлицо
          </button>
          {error && <div className="alert alert-error">{error}</div>}
        </div>
      )}
    </div>
  )
}

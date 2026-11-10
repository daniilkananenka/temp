'use client'

import Link from 'next/link'
import React, { useMemo, useState } from 'react'
import { addRequest, useDB } from '@/lib/client/db'
import { useRegion } from '@/lib/client/region'
import { companyTitle, type Req, type RequestItem } from '@/lib/model'

type Props = {
  kind: Req['kind']
  subject: string
  items?: RequestItem[]
  withQty?: boolean
  unit?: string
  messageLabel?: string
  submitLabel?: string
}

/** Заявка менеджеру (запрос цены, изготовление на заказ, расчёт калькулятора). Видна в кабинете. */
export function RequestForm({ kind, subject, items = [], withQty, unit, messageLabel = 'Комментарий', submitLabel = 'Отправить заявку' }: Props) {
  const region = useRegion()
  const s = useDB()
  const user = s.session ? s.users.find((u) => u.id === s.session) : undefined
  const company = useMemo(() => s.companies.find((c) => c.userId === user?.id), [s.companies, user])
  const [done, setDone] = useState<Req | null>(null)
  const [error, setError] = useState('')

  // После отправки форма остаётся на месте: сверху подтверждение, поля запроса очищены,
  // контакты сохранены, чтобы можно было сразу отправить ещё одну заявку
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        const form = e.currentTarget
        const f = new FormData(form)
        const phone = String(f.get('phone') ?? '').trim()
        if (phone.replace(/\D/g, '').length < 7) return setError('Укажите телефон, чтобы менеджер мог связаться')
        const qty = Number(f.get('qty') || 0)
        setError('')
        setDone(
          addRequest({
            kind,
            subject,
            region,
            contact: { name: String(f.get('name') ?? ''), phone, email: String(f.get('email') ?? '') || undefined, company: String(f.get('company') ?? '') || undefined },
            message: String(f.get('message') ?? '') || undefined,
            items: items.map((i) => ({ ...i, qty: qty || i.qty })),
          }),
        )
        for (const name of ['message', 'qty']) {
          const el = form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null
          if (el) el.value = ''
        }
      }}
    >
      {done && (
        <div className="alert alert-ok" role="status">
          <b>Заявка {done.number} принята.</b> Менеджер ответит в рабочее время.{' '}
          {user ? (
            <Link className="link" href="/account/requests">
              Статус в кабинете →
            </Link>
          ) : (
            'Номер пригодится, если будете звонить.'
          )}{' '}
          Можно отправить ещё одну заявку
        </div>
      )}
      <div className="form-grid">
        {withQty && (
          <div className="field">
            <label htmlFor={`${kind}-qty`}>Количество, {unit}</label>
            <input className="input mono" id={`${kind}-qty`} name="qty" inputMode="numeric" />
          </div>
        )}
        <div className="field">
          <label htmlFor={`${kind}-name`}>Имя</label>
          <input className="input" id={`${kind}-name`} name="name" defaultValue={user?.name} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor={`${kind}-phone`}>Телефон</label>
          <input className="input" id={`${kind}-phone`} name="phone" type="tel" defaultValue={user?.phone} autoComplete="tel" required />
        </div>
        <div className="field">
          <label htmlFor={`${kind}-company`}>Организация</label>
          <input className="input" id={`${kind}-company`} name="company" defaultValue={company ? companyTitle(company) : ''} autoComplete="organization" />
        </div>
        {!withQty && (
          <div className="field">
            <label htmlFor={`${kind}-email`}>E-mail</label>
            <input className="input" id={`${kind}-email`} name="email" type="email" defaultValue={user?.email} autoComplete="email" />
          </div>
        )}
        <div className="field full">
          <label htmlFor={`${kind}-message`}>{messageLabel}</label>
          <textarea className="input" id={`${kind}-message`} name="message" rows={3} />
        </div>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <button className="btn btn-primary">{submitLabel}</button>
      <p className="tiny dim">Отправляя заявку, вы соглашаетесь на обработку контактов для ответа на неё</p>
    </form>
  )
}

'use client'

import Link from 'next/link'
import React, { useActionState, useEffect } from 'react'
import { submitRequestAction, type FormState } from '@/app/(frontend)/actions'
import { track } from './analytics'

type Props = {
  type: 'quote' | 'custom' | 'callback' | 'calculator'
  subject: string
  source: string
  items?: { product: number; qty?: number; unit?: string; note?: string }[]
  calc?: Record<string, unknown>
  withCompany?: boolean
  withMessage?: boolean
  messageLabel?: string
  submitLabel?: string
  loggedIn?: boolean
  defaults?: { name?: string; phone?: string; email?: string; company?: string }
}

export function RequestForm(props: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitRequestAction, undefined)
  useEffect(() => {
    if (state?.ok) track('lead_submit', { type: props.type, number: state.number })
  }, [state, props.type])

  if (state?.ok) {
    return (
      <div className="alert alert-ok" role="status">
        <b>Заявка {state.number} принята.</b> Менеджер ответит в рабочее время.{' '}
        {props.loggedIn ? (
          <Link className="link" href="/account?tab=requests">
            Статус в кабинете →
          </Link>
        ) : (
          'Номер заявки пригодится, если будете звонить.'
        )}
      </div>
    )
  }

  const d = props.defaults ?? {}
  return (
    <form action={action} className="stack">
      <input type="hidden" name="type" value={props.type} />
      <input type="hidden" name="subject" value={props.subject} />
      <input type="hidden" name="source" value={props.source} />
      <input type="hidden" name="items" value={JSON.stringify(props.items ?? [])} />
      {props.calc && <input type="hidden" name="calc" value={JSON.stringify(props.calc)} />}
      <div className="form-grid">
        <div className="field">
          <label htmlFor={`${props.type}-name`}>Имя</label>
          <input className="input" id={`${props.type}-name`} name="name" defaultValue={d.name} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor={`${props.type}-phone`}>Телефон</label>
          <input className="input" id={`${props.type}-phone`} name="phone" type="tel" defaultValue={d.phone} autoComplete="tel" required={!props.loggedIn} />
        </div>
        {props.withCompany && (
          <div className="field">
            <label htmlFor={`${props.type}-company`}>Организация</label>
            <input className="input" id={`${props.type}-company`} name="company" defaultValue={d.company} autoComplete="organization" />
          </div>
        )}
        <div className="field">
          <label htmlFor={`${props.type}-email`}>E-mail</label>
          <input className="input" id={`${props.type}-email`} name="email" type="email" defaultValue={d.email} autoComplete="email" />
        </div>
        {props.withMessage && (
          <div className="field full">
            <label htmlFor={`${props.type}-message`}>{props.messageLabel ?? 'Комментарий'}</label>
            <textarea className="input" id={`${props.type}-message`} name="message" />
          </div>
        )}
      </div>
      {!props.loggedIn && (
        <label className="check">
          <input type="checkbox" name="consent" required /> Согласен на обработку контактов для ответа на эту заявку. Данные хранятся в системе Amina в вашей стране.
        </label>
      )}
      {state?.error && <div className="alert alert-error">{state.error}</div>}
      <button className="btn btn-clay" disabled={pending}>
        {pending ? 'Отправляю…' : props.submitLabel ?? 'Отправить заявку'}
      </button>
    </form>
  )
}

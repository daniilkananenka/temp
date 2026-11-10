'use client'

import React, { useActionState, useRef } from 'react'
import { loginAction, type FormState } from '@/app/(frontend)/actions'

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, undefined)
  const email = useRef<HTMLInputElement>(null)
  const pass = useRef<HTMLInputElement>(null)
  return (
    <form action={action} className="stack" style={{ gap: 14 }}>
      <div className="field">
        <label htmlFor="le">E-mail</label>
        <input ref={email} className="input" id="le" name="email" type="email" autoComplete="username" required />
      </div>
      <div className="field">
        <label htmlFor="lp">Пароль</label>
        <input ref={pass} className="input" id="lp" name="password" type="password" autoComplete="current-password" required />
      </div>
      {state?.error && <div className="alert alert-error">{state.error}</div>}
      <button className="btn btn-primary btn-lg btn-block" disabled={pending}>
        {pending ? 'Вхожу…' : 'Войти'}
      </button>
      <div className="demo-creds">
        <b>Демо-доступ:</b> <code>demo@amina.test</code> / <code>demo2026</code> — питомник из Беларуси со скидкой 5% и историей заказов.{' '}
        <button
          type="button"
          className="link"
          style={{ background: 'none', border: 0, padding: 0 }}
          onClick={() => {
            if (email.current) email.current.value = 'demo@amina.test'
            if (pass.current) pass.current.value = 'demo2026'
          }}
        >
          Подставить
        </button>
      </div>
    </form>
  )
}

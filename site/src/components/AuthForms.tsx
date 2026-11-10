'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import React, { useEffect, useState } from 'react'
import { useAuth } from '@/lib/client/auth'
import { DEMO_EMAIL, DEMO_PASS, login, loginDemo, register } from '@/lib/client/db'
import { Icon } from './Icon'

const safeNext = (v: string | null) => (v && v.startsWith('/') && !v.startsWith('//') ? v : '/account')

export function LoginForm() {
  const router = useRouter()
  const params = useSearchParams()
  const next = safeNext(params.get('next'))
  const { ready, user } = useAuth()
  const [error, setError] = useState('')
  const wantDemo = params.get('demo') === '1'

  useEffect(() => {
    if (wantDemo) loginDemo()
  }, [wantDemo])
  useEffect(() => {
    if (ready && user) router.replace(next)
  }, [ready, user, next, router])

  if (wantDemo || (ready && user)) {
    return (
      <div className="panel center">
        <div className="spinner" aria-hidden="true" />
        <p className="muted">Открываем кабинет…</p>
      </div>
    )
  }

  return (
    <div className="panel">
      <h1 className="h2">Вход в кабинет</h1>
      <p className="muted small" style={{ marginTop: 6 }}>Заказы, юрлица, счета и оплаты в одном месте</p>

      <button type="button" className="btn btn-primary btn-lg btn-block demo-btn" onClick={() => loginDemo()}>
        <Icon name="spark" size={16} /> Войти в демо-кабинет без пароля
      </button>
      <p className="tiny dim center">Хозяйство с тремя юрлицами, заказами, отсрочкой и просроченным счётом. Изменения видите только вы</p>

      <div className="divider"><span>или по e-mail</span></div>

      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          setError(login(String(f.get('email')), String(f.get('pass'))) ?? '')
        }}
      >
        <div className="field">
          <label htmlFor="email">E-mail</label>
          <input className="input" id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="field">
          <label htmlFor="pass">Пароль</label>
          <input className="input" id="pass" name="pass" type="password" autoComplete="current-password" required />
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <button className="btn btn-ghost btn-lg">Войти</button>
      </form>
      <p className="small center" style={{ marginTop: 16 }}>
        Нет аккаунта? <Link className="link" href={`/register${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`}>Зарегистрироваться</Link>
      </p>
      <p className="tiny dim center">Демо-доступ: {DEMO_EMAIL} / {DEMO_PASS}</p>
    </div>
  )
}

export function RegisterForm() {
  const router = useRouter()
  const params = useSearchParams()
  const next = params.get('next')
  const { ready, user } = useAuth()
  const [error, setError] = useState('')
  const [justCreated, setJustCreated] = useState(false)

  useEffect(() => {
    if (ready && user && !justCreated) router.replace('/account')
  }, [ready, user, justCreated, router])

  return (
    <div className="panel">
      <div className="steps-mini" aria-label="Шаги регистрации">
        <span className="on">1. Контакты</span>
        <span>2. Юрлицо</span>
        <span>3. Заказ</span>
      </div>
      <h1 className="h2">Регистрация оптового клиента</h1>
      <p className="muted small" style={{ marginTop: 6 }}>Сначала ваши контакты, затем реквизиты юрлица. Юрлиц можно добавить несколько</p>
      <form
        className="stack"
        style={{ marginTop: 18 }}
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const pass = String(f.get('pass'))
          if (pass.length < 6) return setError('Пароль — не короче 6 символов')
          setJustCreated(true)
          const err = register({ email: String(f.get('email')), pass, name: String(f.get('name')), phone: String(f.get('phone')), position: String(f.get('position') ?? '') })
          if (err) {
            setJustCreated(false)
            return setError(err)
          }
          router.push(`/account/companies/new?onboarding=1${next ? `&next=${encodeURIComponent(next)}` : ''}`)
        }}
      >
        <div className="form-grid">
          <div className="field full">
            <label htmlFor="name">Имя и фамилия</label>
            <input className="input" id="name" name="name" autoComplete="name" required />
          </div>
          <div className="field">
            <label htmlFor="phone">Телефон</label>
            <input className="input" id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+375 29 000-00-00" required />
          </div>
          <div className="field">
            <label htmlFor="position">Должность</label>
            <input className="input" id="position" name="position" placeholder="Закупщик, агроном…" />
          </div>
          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input className="input" id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="field">
            <label htmlFor="pass">Пароль</label>
            <input className="input" id="pass" name="pass" type="password" autoComplete="new-password" minLength={6} required />
          </div>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <button className="btn btn-primary btn-lg">Продолжить</button>
        <p className="tiny dim">В демо аккаунт хранится только в этом браузере. В рабочей версии e-mail подтверждается кодом</p>
      </form>
      <p className="small center" style={{ marginTop: 16 }}>
        Уже есть аккаунт? <Link className="link" href="/login">Войти</Link>
      </p>
    </div>
  )
}

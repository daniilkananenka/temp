'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/lib/client/auth'
import { checkCode, CODE, loginDemo, parseContact, sendCode, signUp, type Contact } from '@/lib/client/db'
import { Icon } from './Icon'
import { toast } from './Toaster'

const safeNext = (v: string | null) => (v && v.startsWith('/') && !v.startsWith('//') ? v : null)

/**
 * Вход и регистрация — одна форма: номер телефона → код. Новый номер — кабинет создаётся сразу, без анкеты:
 * имя и организацию спросим при оформлении заказа. Дальше — туда, откуда пришли (из корзины — на оформление)
 */
export function LoginForm() {
  return <AuthFlow mode="login" />
}
export function RegisterForm() {
  return <AuthFlow mode="register" />
}

type Step = { at: 'contact' } | { at: 'code'; contact: Contact; sentAt: number; demoCode: string }

function AuthFlow({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter()
  const params = useSearchParams()
  const next = safeNext(params.get('next'))
  const wantDemo = params.get('demo') === '1'
  const { ready, user } = useAuth()
  const [step, setStep] = useState<Step>({ at: 'contact' })

  useEffect(() => {
    if (wantDemo) loginDemo()
  }, [wantDemo])
  useEffect(() => {
    if (ready && user) router.replace(next ?? '/account')
  }, [ready, user, next, router])

  if (wantDemo || (ready && user)) {
    return (
      <div className="panel center">
        <div className="spinner" aria-hidden="true" />
        <p className="muted">{next === '/checkout' ? 'Переходим к оформлению…' : 'Открываем кабинет…'}</p>
      </div>
    )
  }

  const send = (contact: Contact) => {
    const r = sendCode(contact)
    if (r.wait) return toast({ text: `Новый код можно запросить через ${r.wait} с`, key: 'code' })
    setStep({ at: 'code', contact, sentAt: Date.now(), demoCode: r.code! })
  }

  return (
    <div className="panel auth-panel">
      {step.at === 'contact' && (
        <ContactStep
          mode={mode}
          onSend={send}
          footer={
            mode === 'login' ? (
              <>
                Впервые у нас? Введите номер — <b>кабинет создастся сам</b> после подтверждения кода
              </>
            ) : (
              <>
                Уже покупали? <Link className="link" href={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}>Войдите</Link> — тем же номером, по коду
              </>
            )
          }
        />
      )}
      {step.at === 'code' && (
        <CodeStep
          key={step.sentAt}
          contact={step.contact}
          sentAt={step.sentAt}
          demoCode={step.demoCode}
          onBack={() => setStep({ at: 'contact' })}
          onResend={() => send(step.contact)}
          onDone={(r) => {
            if (!r.known) signUp(step.contact)
          }}
        />
      )}
    </div>
  )
}

function ContactStep({ mode, onSend, footer }: { mode: 'login' | 'register'; onSend: (c: Contact) => void; footer: React.ReactNode }) {
  const [error, setError] = useState('')
  return (
    <>
      <h1 className="h2">{mode === 'login' ? 'Вход в кабинет' : 'Регистрация'}</h1>
      <p className="muted small" style={{ marginTop: 6 }}>
        По номеру телефона, без пароля: пришлём код в SMS
      </p>

      <form
        className="stack"
        style={{ marginTop: 18 }}
        onSubmit={(e) => {
          e.preventDefault()
          const c = parseContact(String(new FormData(e.currentTarget).get('contact') ?? ''))
          if (c?.kind !== 'phone') return setError('Введите мобильный номер Беларуси: +375 29 123-45-67')
          setError('')
          onSend(c)
        }}
      >
        <div className="field">
          <label htmlFor="contact">Номер телефона</label>
          <input className="input input-lg" id="contact" name="contact" type="tel" inputMode="tel" autoComplete="tel" placeholder="+375 29 123-45-67" autoFocus required />
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <button className="btn btn-primary btn-lg">Получить код</button>
      </form>
      <p className="tiny dim" style={{ marginTop: 10 }}>{footer}</p>

      {mode === 'login' && (
        <>
          <div className="divider"><span>или</span></div>
          <button type="button" className="btn btn-ghost btn-lg btn-block demo-btn" onClick={() => loginDemo()}>
            <Icon name="spark" size={16} /> Открыть демо-кабинет организации
          </button>
          <p className="tiny dim center demo-note">Хозяйство с тремя организациями, коллегами, заказами и просроченным счётом. Изменения видите только вы</p>
        </>
      )}
    </>
  )
}

/**
 * Код из SMS — шесть ячеек поверх одного прозрачного поля: вставка, автоподстановка кода из SMS и экранный диктор
 * работают как с обычным полем. Кнопки нет — после последней цифры код проверяется сам (onComplete).
 */
function OtpField({ id, value, onChange, onComplete, error, inputRef, autoFocus }: { id: string; value: string; onChange: (v: string) => void; onComplete: (v: string) => void; error?: boolean; inputRef: React.RefObject<HTMLInputElement | null>; autoFocus?: boolean }) {
  return (
    <div className={`otp${error ? ' bad' : ''}`}>
      <input
        ref={inputRef}
        className="otp-input code-input"
        id={id}
        aria-label="Код из SMS"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={CODE.len}
        value={value}
        autoFocus={autoFocus}
        aria-invalid={error ? true : undefined}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            if (value.length === CODE.len) onComplete(value)
          }
        }}
        onChange={(e) => {
          const v = e.target.value.replace(/\D/g, '').slice(0, CODE.len)
          onChange(v)
          if (v.length === CODE.len) onComplete(v)
        }}
      />
      {Array.from({ length: CODE.len }, (_, i) => (
        <span key={i} aria-hidden="true" className={`otp-cell${value[i] ? ' on' : ''}${i === Math.min(value.length, CODE.len - 1) ? ' cur' : ''}`}>
          {value[i] ?? ''}
        </span>
      ))}
    </div>
  )
}

function CodeStep({ contact, sentAt, demoCode, onBack, onResend, onDone }: { contact: Contact; sentAt: number; demoCode: string; onBack: () => void; onResend: () => void; onDone: (r: { known: boolean }) => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now())
  const [notice, setNotice] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    // Сообщение «приходит» через мгновение, как настоящее
    const n = setTimeout(() => setNotice(true), 900)
    return () => (clearInterval(t), clearTimeout(n))
  }, [])
  const wait = Math.max(0, Math.ceil((CODE.resend - (now - sentAt)) / 1000))

  const submit = (v: string) => {
    const r = checkCode(contact, v)
    if (!r.ok) {
      setError(r.error)
      setCode('')
      input.current?.focus()
      return
    }
    setNotice(false)
    onDone({ known: r.known })
  }

  return (
    <>
      <button type="button" className="link-btn small back-link" onClick={onBack}>
        <Icon name="back" size={14} /> Изменить номер
      </button>
      <h1 className="h2">Введите код</h1>
      <p className="muted small" style={{ marginTop: 6 }}>
        Отправили SMS на <b className="nowrap">{contact.value}</b>. Код действует <span className="nowrap">10 минут</span>
      </p>
      <div className="stack otp-step" style={{ marginTop: 18 }}>
        <OtpField id="code" value={code} onChange={(v) => (setCode(v), setError(''))} onComplete={submit} error={!!error} inputRef={input} autoFocus />
        {error && (
          <span className="hint field-error" role="alert">
            {error}
          </span>
        )}
      </div>
      <p className="small" style={{ marginTop: 14 }}>
        {wait > 0 ? (
          <span className="dim">Отправить снова через {wait} с</span>
        ) : (
          <button type="button" className="link-btn" onClick={onResend}>
            Отправить код ещё раз
          </button>
        )}
      </p>

      {notice && (
        <button
          type="button"
          className="code-notice"
          aria-label={`Пришёл код ${demoCode}. Нажмите, чтобы подставить`}
          onClick={() => {
            // Как автоподстановка кода из SMS на телефоне: подставили — и сразу проверяем
            setCode(demoCode)
            setError('')
            setNotice(false)
            submit(demoCode)
          }}
        >
          <span className="code-notice-ic">
            <Icon name={contact.kind === 'email' ? 'mail' : 'chat'} size={18} />
          </span>
          <span className="code-notice-body">
            <span className="tiny dim">{contact.kind === 'email' ? 'Почта · Amina' : 'SMS · Amina'} · сейчас · имитация</span>
            <span>
              Код для входа: <b className="mono">{demoCode}</b>. Никому его не сообщайте
            </span>
            <span className="tiny code-notice-hint">Нажмите — код подставится</span>
          </span>
        </button>
      )}
    </>
  )
}

/**
 * Вход прямо в оформлении заказа: номер → код в том же блоке, без перехода на страницу входа.
 * Знакомый номер — входим в его кабинет (организации, договорные цены и адреса подтянутся сразу),
 * новый — кабинет создаётся без анкеты, имя и организацию спросит само оформление.
 */
export function InlinePhoneLogin({ onDone }: { onDone?: (known: boolean) => void }) {
  const [phone, setPhone] = useState('')
  const [sent, setSent] = useState<{ contact: Contact; at: number; demo: string } | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(false)
  const [now, setNow] = useState(Date.now())
  const codeInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!sent) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    const n = setTimeout(() => setNotice(true), 900)
    return () => (clearInterval(t), clearTimeout(n))
  }, [sent])
  const wait = sent ? Math.max(0, Math.ceil((CODE.resend - (now - sent.at)) / 1000)) : 0

  const send = (contact: Contact) => {
    const r = sendCode(contact)
    if (r.wait) return toast({ text: `Новый код можно запросить через ${r.wait} с`, key: 'code' })
    setSent({ contact, at: Date.now(), demo: r.code! })
    setCode('')
    setError('')
    setNotice(false)
    requestAnimationFrame(() => codeInput.current?.focus())
  }
  const submit = (v: string) => {
    if (!sent) return
    const r = checkCode(sent.contact, v)
    if (!r.ok) {
      setError(r.error)
      setCode('')
      codeInput.current?.focus()
      return
    }
    setNotice(false)
    if (!r.known) signUp(sent.contact)
    onDone?.(r.known)
  }

  // Не <form>: блок живёт внутри формы оформления, вложенные формы недопустимы. Enter обрабатываем сами
  const askCode = () => {
    const c = parseContact(phone)
    if (c?.kind !== 'phone') return setError('Введите мобильный номер Беларуси: +375 29 123-45-67')
    send(c)
  }
  const onEnter = (fn: () => void) => (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      fn()
    }
  }

  if (!sent) {
    return (
      <div className="inline-login">
        <label htmlFor="il-phone">Номер телефона</label>
        <div className="inline-login-row">
          <input className="input" id="il-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+375 29 123-45-67" value={phone} onChange={(e) => (setPhone(e.target.value), setError(''))} onKeyDown={onEnter(askCode)} aria-invalid={error ? true : undefined} />
          <button type="button" className="btn btn-primary" onClick={askCode}>
            Получить код
          </button>
        </div>
        {error ? (
          <span className="hint field-error" role="alert">
            {error}
          </span>
        ) : (
          <span className="tiny dim">Пришлём код в SMS — без пароля и регистрации. Уже покупали? Подтянем ваши организации и цены</span>
        )}
      </div>
    )
  }

  return (
    <div className="inline-login il-code-step">
      {/* Номер только что ввели — показываем целиком, рядом «Изменить» */}
      <div className="il-sent">
        <label htmlFor="il-code">Введите код из SMS</label>
        <span className="small muted">
          Отправили на <span className="nowrap">{sent.contact.value}</span>
          {' · '}
          <button type="button" className="link-btn" onClick={() => (setSent(null), setNotice(false))}>
            Изменить
          </button>
        </span>
      </div>
      {/* Шесть ячеек поверх одного поля: вставка, автоподстановка кода из SMS и диктор работают как с обычным полем.
          Кнопки нет — код проверяется сам после последней цифры */}
      <OtpField id="il-code" value={code} onChange={(v) => (setCode(v), setError(''))} onComplete={submit} error={!!error} inputRef={codeInput} />
      {error && (
        <span className="hint field-error" role="alert">
          {error}
        </span>
      )}
      <span className="tiny dim">
        {wait > 0 ? (
          <>Отправить снова через {wait} с</>
        ) : (
          <button type="button" className="link-btn" onClick={() => send(sent.contact)}>
            Отправить код ещё раз
          </button>
        )}
      </span>
      {notice && (
        <button
          type="button"
          className="code-notice"
          aria-label={`Пришёл код ${sent.demo}. Нажмите, чтобы подставить`}
          onClick={() => {
            setNotice(false)
            setCode(sent.demo)
            submit(sent.demo)
          }}
        >
          <span className="code-notice-ic">
            <Icon name="chat" size={18} />
          </span>
          <span className="code-notice-body">
            <span className="tiny dim">SMS · Amina · сейчас · имитация</span>
            <span>
              Код для входа: <b className="mono">{sent.demo}</b>. Никому его не сообщайте
            </span>
            <span className="tiny code-notice-hint">Нажмите — код подставится</span>
          </span>
        </button>
      )}
    </div>
  )
}

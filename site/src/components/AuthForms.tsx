'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/lib/client/auth'
import { checkCode, CODE, parseContact, sendCode, signUp, type Contact } from '@/lib/client/db'
import { Icon } from './Icon'
import { toast } from './Toaster'

const safeNext = (v: string | null) => (v && v.startsWith('/') && !v.startsWith('//') ? v : null)

const fmtCountdown = (sec: number) => {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

type AuthDialogRequest = {
  next?: string | null
  onSuccess?: () => void
}

let openAuthModalFn: ((req: AuthDialogRequest) => void) | null = null

export function openAuthDialog(req: AuthDialogRequest = {}) {
  if (openAuthModalFn) {
    openAuthModalFn(req)
    return true
  }
  return false
}

export function LoginForm() {
  return <AuthPageFlow />
}

export function RegisterForm() {
  return <AuthPageFlow />
}

function AuthPageFlow() {
  const router = useRouter()
  const params = useSearchParams()
  const next = safeNext(params.get('next'))
  const { ready, user } = useAuth()

  useEffect(() => {
    if (ready && user) router.replace(next ?? '/account')
  }, [ready, user, next, router])

  if (ready && user) {
    return (
      <div className="ux-flow-screen">
        <div className="ux-auth-card center">
          <div className="spinner" aria-hidden="true" />
          <p className="muted">{next === '/checkout' ? 'Переходим к оформлению…' : 'Открываем кабинет…'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="ux-flow-screen ux-auth-page">
      <div className="ux-auth-card">
        <AuthCore
          backHref={next === '/checkout' ? '/cart' : undefined}
          onDone={() => router.replace(next ?? '/account')}
        />
      </div>
    </div>
  )
}

/** Глобальный диалог входа: на ПК — мягкое модальное окно, на телефоне — полноэкранный лист. */
export function AuthModalHost() {
  const router = useRouter()
  const [req, setReq] = useState<AuthDialogRequest | null>(null)
  const [closing, setClosing] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const { ready, user } = useAuth()
  const handledRef = useRef(false)

  useEffect(() => {
    openAuthModalFn = (r) => {
      handledRef.current = false
      setReq(r)
    }
    return () => {
      openAuthModalFn = null
    }
  }, [])

  useEffect(() => {
    const d = ref.current
    if (req && d && !d.open) {
      setClosing(false)
      d.showModal()
    }
  }, [req])

  useEffect(() => {
    if (!closing) return
    const t = setTimeout(() => {
      ref.current?.close()
      setReq(null)
      setClosing(false)
    }, 160)
    return () => clearTimeout(t)
  }, [closing])

  useEffect(() => {
    if (!req || !ready || !user || handledRef.current) return
    handledRef.current = true
    const cb = req.onSuccess
    const next = req.next
    setClosing(true)
    if (cb) cb()
    else if (next) router.push(next)
  }, [req, ready, user, router])

  const close = () => {
    if (closing) return
    setClosing(true)
  }

  return (
    <dialog
      ref={ref}
      className="modal ux-auth-modal"
      data-closing={closing || undefined}
      aria-label="Вход или создание профиля"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => e.target === ref.current && close()}
    >
      {req && (
        <div className="ux-auth-modal-body">
          <AuthCore
            onClose={close}
            onDone={() => {
              if (handledRef.current) return
              handledRef.current = true
              const cb = req.onSuccess
              const next = req.next
              close()
              if (cb) cb()
              else if (next) router.push(next)
            }}
          />
        </div>
      )}
    </dialog>
  )
}

type Step = { at: 'contact'; phone: string } | { at: 'code'; contact: Contact; sentAt: number; demoCode: string }

export function AuthCore({
  onDone,
  backHref,
  onClose,
}: {
  onDone?: (known: boolean) => void
  backHref?: string
  onClose?: () => void
}) {
  const [step, setStep] = useState<Step>({ at: 'contact', phone: '' })

  const send = (contact: Contact) => {
    const r = sendCode(contact)
    if (r.wait) return toast({ text: `Новый код можно запросить через ${r.wait} с`, key: 'code' })
    setStep({ at: 'code', contact, sentAt: Date.now(), demoCode: r.code! })
  }

  if (step.at === 'contact') {
    return (
      <ContactStep
        initialPhone={step.phone}
        backHref={backHref}
        onClose={onClose}
        onSend={send}
      />
    )
  }

  return (
    <CodeStep
      key={step.sentAt}
      contact={step.contact}
      sentAt={step.sentAt}
      demoCode={step.demoCode}
      onClose={onClose}
      onBack={() => setStep({ at: 'contact', phone: step.contact.value })}
      onResend={() => send(step.contact)}
      onDone={(r) => {
        if (!r.known) signUp(step.contact)
        onDone?.(r.known)
      }}
    />
  )
}

function ContactStep({
  initialPhone,
  backHref,
  onClose,
  onSend,
}: {
  initialPhone: string
  backHref?: string
  onClose?: () => void
  onSend: (c: Contact) => void
}) {
  const [phone, setPhone] = useState(initialPhone)
  const [agreed, setAgreed] = useState(true)
  const [error, setError] = useState('')

  return (
    <div className="ux-auth-step">
      {backHref || onClose ? (
        <div className="ux-auth-modal-head">
          {backHref && (
            <Link className="ux-circle-btn" href={backHref} aria-label="Назад">
              <Icon name="back" size={19} />
            </Link>
          )}
          <h1 className={`ux-auth-title${backHref && onClose ? ' center-flex' : onClose ? ' left' : ' center-flex'}`}>
            Войти или создать профиль
          </h1>
          {onClose ? (
            <button type="button" className="ux-circle-btn" aria-label="Закрыть" onClick={onClose}>
              <Icon name="close" size={18} />
            </button>
          ) : (
            <span className="ux-tool-spacer" aria-hidden="true" />
          )}
        </div>
      ) : (
        <h1 className="ux-auth-title">Войти или создать профиль</h1>
      )}
      <form
        className="ux-auth-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!agreed) return setError('Подтвердите согласие с политиками')
          const c = parseContact(phone)
          if (c?.kind !== 'phone') return setError('Введите номер в формате +375 29 123-45-67')
          setError('')
          onSend(c)
        }}
      >
        <input
          className="ux-soft-input lg"
          id="auth-phone"
          name="contact"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+375 29 123-45-67"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value)
            if (error) setError('')
          }}
          aria-label="Номер телефона"
          required
        />
        <label className="ux-checkbox-label">
          <input
            type="checkbox"
            className="ux-checkbox"
            checked={agreed}
            onChange={(e) => {
              setAgreed(e.target.checked)
              if (error) setError('')
            }}
          />
          <span className="ux-checkbox-box" aria-hidden="true">
            {agreed && <Icon name="check" size={13} />}
          </span>
          <span>Согласие с политиками</span>
        </label>
        {error && (
          <p className="ux-field-err" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="ux-primary-cta" disabled={!agreed}>
          Получить код
        </button>
      </form>
    </div>
  )
}

function OtpField({
  id,
  value,
  onChange,
  onComplete,
  error,
  inputRef,
  autoFocus,
}: {
  id: string
  value: string
  onChange: (v: string) => void
  onComplete: (v: string) => void
  error?: boolean
  inputRef: React.RefObject<HTMLInputElement | null>
  autoFocus?: boolean
}) {
  return (
    <div className={`otp ux-otp${error ? ' bad' : ''}`}>
      <input
        ref={inputRef}
        className="otp-input code-input"
        id={id}
        aria-label="Код из СМС"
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
        <span key={i} aria-hidden="true" className={`otp-cell ux-otp-cell${value[i] ? ' on' : ''}${i === Math.min(value.length, CODE.len - 1) ? ' cur' : ''}`}>
          {value[i] ?? ''}
        </span>
      ))}
    </div>
  )
}

function CodeStep({
  contact,
  sentAt,
  demoCode,
  onBack,
  onResend,
  onClose,
  onDone,
}: {
  contact: Contact
  sentAt: number
  demoCode: string
  onBack: () => void
  onResend: () => void
  onClose?: () => void
  onDone: (r: { known: boolean }) => void
}) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now())
  const [notice, setNotice] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    const n = setTimeout(() => setNotice(true), 700)
    return () => {
      clearInterval(t)
      clearTimeout(n)
    }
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
    <div className="ux-auth-step">
      <div className="ux-auth-heading-group">
        <div className="ux-auth-modal-head">
          <button type="button" className="ux-circle-btn" aria-label="Изменить номер" onClick={onBack}>
            <Icon name="back" size={19} />
          </button>
          <h1 className="ux-auth-title center-flex">Введите код из СМС</h1>
          {onClose ? (
            <button type="button" className="ux-circle-btn" aria-label="Закрыть" onClick={onClose}>
              <Icon name="close" size={18} />
            </button>
          ) : (
            <span className="ux-tool-spacer" aria-hidden="true" />
          )}
        </div>
        <p className="ux-auth-sub">Отправили на {contact.value}</p>
      </div>

      <div className="ux-otp-wrap">
        <OtpField
          id="auth-code"
          value={code}
          onChange={(v) => {
            setCode(v)
            if (error) setError('')
          }}
          onComplete={submit}
          error={!!error}
          inputRef={input}
        />
        {error && (
          <p className="ux-field-err center" role="alert">
            {error}
          </p>
        )}
      </div>

      {/* Кнопка запроса нового кода не видна до завершения обратного отсчёта */}
      {wait > 0 ? (
        <p className="ux-auth-timer">Запросить новый код через {fmtCountdown(wait)}</p>
      ) : (
        <button type="button" className="ux-primary-cta" onClick={onResend}>
          Запросить новый код
        </button>
      )}

      {notice && (
        <button
          type="button"
          className="code-notice"
          aria-label={`Пришёл код ${demoCode}. Нажмите, чтобы подставить`}
          onClick={() => {
            setCode(demoCode)
            setError('')
            setNotice(false)
            submit(demoCode)
          }}
        >
          <span className="code-notice-ic">
            <Icon name="chat" size={18} />
          </span>
          <span className="code-notice-body">
            <span className="tiny dim">SMS · Amina</span>
            <span>
              Код: <b className="mono">{demoCode}</b>
            </span>
            <span className="tiny code-notice-hint">Нажмите, чтобы вставить код</span>
          </span>
        </button>
      )}
    </div>
  )
}

export function InlinePhoneLogin({ onDone }: { onDone?: (known: boolean) => void }) {
  return <AuthCore onDone={onDone} />
}

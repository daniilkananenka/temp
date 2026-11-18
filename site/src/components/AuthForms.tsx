'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/lib/client/auth'
import { checkCode, CODE, loginDemo, maskContact, parseContact, sendCode, signUp, type Contact } from '@/lib/client/db'
import { BUYER_LABEL, type Buyer } from '@/lib/model'
import { Icon } from './Icon'
import { toast } from './Toaster'

const safeNext = (v: string | null) => (v && v.startsWith('/') && !v.startsWith('//') ? v : null)

/** Вход и регистрация — одна форма: e-mail или телефон → код → (если впервые) кто вы и как к вам обращаться */
export function LoginForm() {
  return <AuthFlow mode="login" />
}
export function RegisterForm() {
  return <AuthFlow mode="register" />
}

type Step = { at: 'contact' } | { at: 'code'; contact: Contact; sentAt: number; demoCode: string } | { at: 'about'; contact: Contact }

function AuthFlow({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter()
  const params = useSearchParams()
  const next = safeNext(params.get('next'))
  const wantDemo = params.get('demo') === '1'
  const preset: Buyer | null = params.get('as') === 'person' ? 'person' : params.get('as') === 'business' ? 'business' : null
  const { ready, user } = useAuth()
  const [step, setStep] = useState<Step>({ at: 'contact' })
  const [created, setCreated] = useState(false)

  useEffect(() => {
    if (wantDemo) loginDemo()
  }, [wantDemo])
  useEffect(() => {
    if (ready && user && !created) router.replace(next ?? '/account')
  }, [ready, user, created, next, router])

  if (wantDemo || (ready && user && !created)) {
    return (
      <div className="panel center">
        <div className="spinner" aria-hidden="true" />
        <p className="muted">Открываем кабинет…</p>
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
                Впервые у нас? Введите e-mail или телефон — <b>аккаунт создастся сам</b> после подтверждения кода
              </>
            ) : (
              <>
                Уже покупали? <Link className="link" href={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}>Войдите</Link> — тем же способом, по коду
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
            if (!r.known) setStep({ at: 'about', contact: step.contact })
          }}
        />
      )}
      {step.at === 'about' && (
        <AboutStep
          contact={step.contact}
          preset={preset}
          onDone={(buyer) => {
            setCreated(true)
            if (buyer === 'business') router.push(`/account/companies/new?onboarding=1${next ? `&next=${encodeURIComponent(next)}` : ''}`)
            else {
              toast({ text: 'Аккаунт создан. Заказы оформляйте как частное лицо — без реквизитов', key: 'welcome' })
              router.push(next ?? '/account')
            }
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
      {mode === 'register' && (
        <div className="steps-mini" aria-label="Шаги регистрации">
          <span className="on">1. Код</span>
          <span>2. О вас</span>
          <span>3. Реквизиты — для организаций</span>
        </div>
      )}
      <h1 className="h2">{mode === 'login' ? 'Вход в кабинет' : 'Регистрация'}</h1>
      <p className="muted small" style={{ marginTop: 6 }}>
        Без пароля: пришлём одноразовый код на почту или в SMS
      </p>

      <form
        className="stack"
        style={{ marginTop: 18 }}
        onSubmit={(e) => {
          e.preventDefault()
          const raw = String(new FormData(e.currentTarget).get('contact') ?? '')
          const c = parseContact(raw)
          if (!c) return setError(raw.includes('@') ? 'Проверьте e-mail' : 'Введите e-mail или мобильный номер Беларуси: +375 29 123-45-67')
          setError('')
          onSend(c)
        }}
      >
        <div className="field">
          <label htmlFor="contact">E-mail или телефон</label>
          <input className="input input-lg" id="contact" name="contact" autoComplete="username" placeholder="name@company.by или +375 29 …" autoFocus required />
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
          <p className="tiny dim center">Хозяйство с тремя организациями, коллегами, заказами и просроченным счётом. Изменения видите только вы</p>
        </>
      )}
    </>
  )
}

function CodeStep({ contact, sentAt, demoCode, onBack, onResend, onDone }: { contact: Contact; sentAt: number; demoCode: string; onBack: () => void; onResend: () => void; onDone: (r: { known: boolean }) => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now())
  const [notice, setNotice] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const submitBtn = useRef<HTMLButtonElement>(null)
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
        <Icon name="back" size={14} /> Изменить {contact.kind === 'email' ? 'e-mail' : 'номер'}
      </button>
      <h1 className="h2">Введите код</h1>
      <p className="muted small" style={{ marginTop: 6 }}>
        {contact.kind === 'email' ? 'Отправили письмо на ' : 'Отправили SMS на '}
        <b className="nowrap">{maskContact(contact)}</b>. Код действует 10 минут
      </p>
      <form
        className="stack"
        style={{ marginTop: 18 }}
        onSubmit={(e) => {
          e.preventDefault()
          if (code.length === CODE.len) submit(code)
        }}
      >
        <input
          ref={input}
          className="input code-input mono"
          aria-label="Код из сообщения"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={CODE.len}
          placeholder={'•'.repeat(CODE.len)}
          value={code}
          autoFocus
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '').slice(0, CODE.len)
            setCode(v)
            setError('')
            if (v.length === CODE.len) submit(v)
          }}
        />
        {error && <div className="alert alert-error">{error}</div>}
        <button ref={submitBtn} className="btn btn-primary btn-lg" disabled={code.length !== CODE.len}>
          Войти
        </button>
      </form>
      <p className="small center" style={{ marginTop: 14 }}>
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
            // Только подставляем: подтверждает человек сам кнопкой «Войти»
            setCode(demoCode)
            setError('')
            setNotice(false)
            requestAnimationFrame(() => submitBtn.current?.focus())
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

function AboutStep({ contact, preset, onDone }: { contact: Contact; preset: Buyer | null; onDone: (b: Buyer) => void }) {
  const [buyer, setBuyer] = useState<Buyer | null>(preset)
  const [error, setError] = useState('')
  const BUYERS: { id: Buyer; icon: string; text: string }[] = [
    { id: 'person', icon: 'user', text: 'Для себя, сада или дачи. Оплата через ЕРИП, картой или при получении. Реквизиты не нужны' },
    { id: 'business', icon: 'building', text: 'Питомник, хозяйство, магазин. Счёт на организацию, документы, коллеги в одном кабинете' },
  ]
  return (
    <>
      <div className="steps-mini" aria-label="Шаги регистрации">
        <span>1. Код</span>
        <span className="on">2. О вас</span>
        <span className={buyer === 'person' ? 'off' : ''}>3. Реквизиты — для организаций</span>
      </div>
      <h1 className="h2">Вы у нас впервые</h1>
      <p className="muted small" style={{ marginTop: 6 }}>
        {contact.kind === 'email' ? 'E-mail' : 'Телефон'} <b className="nowrap">{contact.value}</b> подтверждён. Осталось пара вопросов
      </p>

      <form
        className="stack"
        style={{ marginTop: 18 }}
        onSubmit={(e) => {
          e.preventDefault()
          if (!buyer) return setError('Выберите, как будете покупать')
          const f = new FormData(e.currentTarget)
          const v = (k: string) => String(f.get(k) ?? '').trim()
          if (!v('name')) return setError('Как к вам обращаться?')
          if (contact.kind === 'email' && !parseContact(v('phone'))) return setError('Телефон для связи по заказу: +375 29 123-45-67')
          if (contact.kind === 'phone' && v('email') && parseContact(v('email'))?.kind !== 'email') return setError('Проверьте e-mail')
          const err = signUp({ contact, buyer, name: v('name'), email: v('email'), phone: v('phone') })
          if (err) return setError(err)
          onDone(buyer)
        }}
      >
        <fieldset className="buyer-pick">
          <legend className="small">Как будете покупать</legend>
          {BUYERS.map((b) => (
            <label key={b.id} className={`buyer-opt${buyer === b.id ? ' on' : ''}`}>
              <input type="radio" name="buyer" value={b.id} checked={buyer === b.id} onChange={() => (setBuyer(b.id), setError(''))} />
              <span className="buyer-ic">
                <Icon name={b.icon} size={20} />
              </span>
              <span>
                <b>{BUYER_LABEL[b.id]}</b>
                <span className="tiny muted">{b.text}</span>
              </span>
            </label>
          ))}
          <p className="tiny dim">Выбор не окончательный: частное лицо может позже добавить организацию, а в каждом заказе можно выбрать, на кого его оформить</p>
        </fieldset>

        <div className="form-grid">
          <div className="field full">
            <label htmlFor="a-name">Имя и фамилия</label>
            <input className="input" id="a-name" name="name" autoComplete="name" required />
          </div>
          {contact.kind === 'email' ? (
            <div className="field full">
              <label htmlFor="a-phone">Телефон</label>
              <input className="input" id="a-phone" name="phone" type="tel" autoComplete="tel" placeholder="+375 29 000-00-00" required />
            </div>
          ) : (
            <div className="field full">
              <label htmlFor="a-email">
                E-mail{buyer !== 'business' && <span className="dim"> — необязательно</span>}
              </label>
              <input className="input" id="a-email" name="email" type="email" autoComplete="email" required={buyer === 'business'} />
            </div>
          )}
        </div>
        {buyer === 'business' && contact.kind === 'phone' && <p className="tiny dim">На e-mail придут счета, закрывающие документы и приглашения коллег</p>}
        {error && <div className="alert alert-error">{error}</div>}
        <button className="btn btn-primary btn-lg" disabled={!buyer}>
          {buyer === 'business' ? 'Дальше: реквизиты организации' : 'Готово'}
        </button>
      </form>
    </>
  )
}

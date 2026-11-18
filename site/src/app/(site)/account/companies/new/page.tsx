'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { CompanyForm } from '@/components/account/CompanyForm'
import { Icon } from '@/components/Icon'
import { useAccount } from '@/lib/client/auth'
import { addCompany, findCompanyByTaxId, parseContact, requestAccess, updateUser } from '@/lib/client/db'
import { useCart } from '@/lib/client/cart'
import { companyTitle, type Company } from '@/lib/model'
import { SITE } from '@/lib/site'

export default function Page() {
  return (
    <Suspense fallback={null}>
      <NewCompany />
    </Suspense>
  )
}

function NewCompany() {
  const router = useRouter()
  const params = useSearchParams()
  const cart = useCart()
  const onboarding = params.get('onboarding') === '1'
  const next = params.get('next')
  const { me, companies, hasUser } = useAccount()
  const needEmail = !!me && !me.email
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  // Организация с этим УНП уже на сайте: второй раз не добавляем, предлагаем запросить доступ у владельца
  const [taken, setTaken] = useState<Company | null>(null)
  const [asked, setAsked] = useState(false)
  return (
    <div className="stack-lg narrow">
      {onboarding ? (
        <div className="steps-mini">
          <span className="done">1. Код</span>
          <span className="done">2. О вас</span>
          <span className="on">3. Реквизиты</span>
        </div>
      ) : (
        <Link className="back-link small" href="/account/companies">
          <Icon name="back" size={14} /> Организации и ИП
        </Link>
      )}
      <div>
        <h1 className="page-title">{onboarding ? 'На какую организацию будете заказывать?' : 'Новая организация или ИП'}</h1>
        <p className="muted small">
          Реквизиты нужны для счёта и накладных. Организация добавляется один раз: коллег потом пригласите в её карточке
        </p>
      </div>
      {taken && (
        <div className="alert alert-warn action-alert" role="alert">
          <Icon name="building" size={18} />
          <div>
            <b>
              {companyTitle(taken)} с {SITE.taxIdLabel} {taken.taxId} уже добавлена на сайт
            </b>
            <span className="small">
              {companies.some((c) => c.id === taken.id)
                ? 'Она уже есть в вашем кабинете.'
                : asked || taken.accessRequests.some((r) => r.userId === me?.id)
                  ? 'Запрос отправлен владельцу. Как только он даст доступ, организация появится в вашем кабинете (в демо — через ~15 с)'
                  : 'Чтобы заказывать на неё, попросите доступ у владельца: он одобрит запрос в своём кабинете'}
            </span>
          </div>
          {companies.some((c) => c.id === taken.id) ? (
            <Link className="btn btn-sm btn-ghost" href={`/account/company?id=${taken.id}`}>
              Открыть
            </Link>
          ) : (
            !asked &&
            !taken.accessRequests.some((r) => r.userId === me?.id) && (
              <button type="button" className="btn btn-sm btn-primary" onClick={() => (requestAccess(taken.id), setAsked(true))}>
                Запросить доступ
              </button>
            )
          )}
        </div>
      )}
      <div className="panel">
        {needEmail && (
          <div className="field" style={{ marginBottom: 14 }}>
            <label htmlFor="cf-email">Ваш e-mail для счетов и документов</label>
            <input className="input" id="cf-email" type="email" autoComplete="email" value={email} onChange={(e) => (setEmail(e.target.value), setEmailError(''))} aria-invalid={emailError ? true : undefined} />
            {emailError && <span className="tiny bad">{emailError}</span>}
          </div>
        )}
        <CompanyForm
          withDelivery
          submitLabel="Сохранить"
          onSubmit={(v) => {
            // Вошли по телефону без почты: организации нужен e-mail — для счетов и приглашений коллег
            if (needEmail) {
              const e = parseContact(email)
              if (e?.kind !== 'email') return setEmailError('Укажите e-mail: на него придут счета')
              if (hasUser(e.value)) return setEmailError('Этот e-mail привязан к другому аккаунту')
              updateUser({ email: e.value })
            }
            const existing = findCompanyByTaxId(v.taxId)
            if (existing) {
              setTaken(existing)
              setAsked(false)
              window.scrollTo({ top: 0, behavior: 'smooth' })
              return
            }
            const c = addCompany(v)
            if (next) router.push(next)
            else if (onboarding && cart.length) router.push('/checkout')
            else router.push(`/account/company?id=${c.id}&created=1`)
          }}
        />
      </div>
      {onboarding && (
        <Link className="link small" href="/account">
          Пропустить, добавлю позже
        </Link>
      )}
    </div>
  )
}

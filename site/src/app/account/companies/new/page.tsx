'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import React, { Suspense } from 'react'
import { CompanyForm } from '@/components/account/CompanyForm'
import { Icon } from '@/components/Icon'
import { addCompany } from '@/lib/client/db'
import { useRegion } from '@/lib/client/region'
import { useCart } from '@/lib/client/cart'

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
  const region = useRegion()
  const cart = useCart()
  const onboarding = params.get('onboarding') === '1'
  const next = params.get('next')
  return (
    <div className="stack-lg narrow">
      {onboarding ? (
        <div className="steps-mini">
          <span className="done">1. Контакты</span>
          <span className="on">2. Юрлицо</span>
          <span>3. Заказ</span>
        </div>
      ) : (
        <Link className="back-link small" href="/account/companies">
          <Icon name="back" size={14} /> Юрлица
        </Link>
      )}
      <div>
        <h1 className="page-title">{onboarding ? 'На какое юрлицо будете заказывать?' : 'Новое юрлицо'}</h1>
        <p className="muted small">
          Реквизиты нужны для счёта и накладных. После проверки менеджер откроет заказы по предоплате, отсрочку можно запросить в карточке юрлица
        </p>
      </div>
      <div className="panel">
        <CompanyForm
          defaultCountry={region}
          withDelivery
          submitLabel="Сохранить юрлицо"
          onSubmit={(v) => {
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

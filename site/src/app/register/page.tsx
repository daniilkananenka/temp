import type { Metadata } from 'next'
import { Suspense } from 'react'
import { RegisterForm } from '@/components/AuthForms'

export const metadata: Metadata = { title: 'Регистрация' }

export default function Page() {
  return (
    <div className="wrap auth">
      <Suspense fallback={<div className="panel" style={{ minHeight: 520 }} />}>
        <RegisterForm />
      </Suspense>
    </div>
  )
}

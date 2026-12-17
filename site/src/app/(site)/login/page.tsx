import type { Metadata } from 'next'
import { Suspense } from 'react'
import { LoginForm } from '@/components/AuthForms'

export const metadata: Metadata = { title: 'Вход' }

export default function Page() {
  return (
    <div className="wrap auth">
      <Suspense fallback={<div className="ux-flow-screen" />}>
        <LoginForm />
      </Suspense>
    </div>
  )
}

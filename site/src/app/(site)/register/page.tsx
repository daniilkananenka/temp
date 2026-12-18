import type { Metadata } from 'next'
import { Suspense } from 'react'
import { RegisterForm } from '@/components/AuthForms'
import { AuthSkeleton } from '@/components/Skeletons'

export const metadata: Metadata = { title: 'Регистрация' }

export default function Page() {
  return (
    <div className="wrap auth">
      <Suspense fallback={<AuthSkeleton />}>
        <RegisterForm />
      </Suspense>
    </div>
  )
}

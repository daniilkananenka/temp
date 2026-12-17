import type { Metadata } from 'next'
import { Suspense } from 'react'
import { LoginForm } from '@/components/AuthForms'
import { AuthSkeleton } from '@/components/Skeletons'

export const metadata: Metadata = { title: 'Вход' }

export default function Page() {
  return (
    <div className="wrap auth">
      <Suspense fallback={<AuthSkeleton />}>
        <LoginForm />
      </Suspense>
    </div>
  )
}

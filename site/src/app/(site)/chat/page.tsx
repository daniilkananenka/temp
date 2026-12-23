'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect } from 'react'
import { ChatThread } from '@/components/Chat'
import { ChatSkeleton } from '@/components/Skeletons'
import { useAuth } from '@/lib/client/auth'

/**
 * Отдельная страница чата для неавторизованных пользователей (прежде всего на телефоне).
 * Если пользователь уже вошёл — ведём на версию внутри аккаунта (/account/chat).
 */
export default function PublicChatPage() {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <PublicChatView />
    </Suspense>
  )
}

function PublicChatView() {
  const router = useRouter()
  const params = useSearchParams()
  const orderParam = params.get('order') ?? ''
  const initialQuery = params.get('q') ?? ''
  const { ready, user } = useAuth()

  useEffect(() => {
    if (!ready || !user) return
    const qs = new URLSearchParams()
    if (orderParam) qs.set('order', orderParam)
    if (initialQuery) qs.set('q', initialQuery)
    const str = qs.toString()
    router.replace(str ? `/account/chat?${str}` : '/account/chat')
  }, [ready, user, orderParam, initialQuery, router])

  if (!ready || user) return <ChatSkeleton />

  const goBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
    } else {
      router.push('/')
    }
  }

  return (
    <div className="ux-standalone-chat-page">
      <ChatThread
        order={orderParam}
        initialQuery={initialQuery}
        onBack={goBack}
      />
    </div>
  )
}

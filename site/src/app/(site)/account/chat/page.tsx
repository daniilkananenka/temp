'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { ChatThread } from '@/components/Chat'
import { ChatSkeleton } from '@/components/Skeletons'

export default function ChatPage() {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <ChatView />
    </Suspense>
  )
}

/**
 * Чат с менеджером внутри личного кабинета (Figma 47:1065).
 */
function ChatView() {
  const params = useSearchParams()
  const orderParam = params.get('order') ?? ''
  const initialQuery = params.get('q') ?? ''

  return (
    <ChatThread
      order={orderParam}
      initialQuery={initialQuery}
      backHref={orderParam ? '/account/orders' : '/account'}
      hideBackOnDesktop={!orderParam}
    />
  )
}

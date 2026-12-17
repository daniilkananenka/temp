'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/Icon'
import { ChatSkeleton } from '@/components/Skeletons'
import { sendChatMessage, useChat } from '@/lib/client/chat'

export default function ChatPage() {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <ChatView />
    </Suspense>
  )
}

const fmtTime = (ts: number) =>
  new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })

/**
 * Чат с менеджером (Figma 47:1065, стрелка 47:1094 из меню аккаунта и из меню заказа).
 */
function ChatView() {
  const params = useSearchParams()
  const orderParam = params.get('order') ?? ''
  const initialQuery = params.get('q') ?? ''
  const { messages } = useChat()
  const [text, setText] = useState(initialQuery)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (initialQuery) setText(initialQuery)
  }, [initialQuery])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length])

  const send = (value = text) => {
    const clean = value.trim()
    if (!clean) return
    sendChatMessage(clean, orderParam || undefined)
    setText('')
  }

  return (
    <div className="ux-chat-shell">
      <div className="ux-appbar">
        <div className="wrap ux-appbar-in">
          <Link className={`ux-circle-btn${orderParam ? '' : ' ux-mobile-back'}`} href={orderParam ? '/account/orders' : '/account'} aria-label="Назад">
            <Icon name="back" size={19} />
          </Link>
          <h1 className="ux-appbar-title">Чат с менеджером</h1>
          <span className={`ux-tool-spacer${orderParam ? '' : ' ux-mobile-back'}`} />
        </div>
      </div>

      <div className="wrap ux-chat-body">
        {orderParam && (
          <div className="ux-chat-context">
            <span>Вопрос по заказу {orderParam}</span>
            <button
              type="button"
              className="ux-tint-pill"
              onClick={() => send(`Подскажите текущий статус заказа ${orderParam}`)}
            >
              Узнать статус
            </button>
          </div>
        )}

        <div className="ux-chat-list" role="log" aria-live="polite">
          {messages.map((m) => (
            <div key={m.id} className={`ux-bubble ${m.from}`}>
              {m.orderNumber && <span className="ux-bubble-tag">Заказ {m.orderNumber}</span>}
              <p>{m.text}</p>
              <time>{fmtTime(m.at)}</time>
            </div>
          ))}
          <div ref={endRef} />
        </div>
      </div>

      <form
        className="ux-chat-composer"
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
      >
        <div className="wrap ux-chat-composer-in">
          <input
            className="ux-soft-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Напишите сообщение"
            aria-label="Напишите сообщение"
          />
          <button type="submit" className="ux-chat-send" disabled={!text.trim()} aria-label="Отправить">
            <Icon name="send" size={18} />
          </button>
        </div>
      </form>
    </div>
  )
}

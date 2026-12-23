'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { sendChatMessage, useChat } from '@/lib/client/chat'
import { useSession } from '@/lib/client/db'
import { Icon } from './Icon'

export const CHAT_OVERLAY_EVENT = 'amina:open-chat-overlay'

export type ChatOverlayOptions = {
  order?: string
  q?: string
}

export function openChatOverlay(opts: ChatOverlayOptions = {}) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent<ChatOverlayOptions>(CHAT_OVERLAY_EVENT, { detail: opts }))
}

const fmtTime = (ts: number) =>
  new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })

function buildChatHref(base: string, order?: string, q?: string) {
  const qs = new URLSearchParams()
  if (order) qs.set('order', order)
  if (q) qs.set('q', q)
  const str = qs.toString()
  return str ? `${base}?${str}` : base
}

/**
 * Общий интерфейс чата с менеджером (используется на /account/chat, /chat и в правом оверлее на ПК).
 */
export function ChatThread({
  order = '',
  initialQuery = '',
  backHref,
  onBack,
  hideBackOnDesktop = false,
  headerEnd,
  autoFocusInput = false,
  inOverlay = false,
}: {
  order?: string
  initialQuery?: string
  backHref?: string
  onBack?: () => void
  hideBackOnDesktop?: boolean
  headerEnd?: ReactNode
  autoFocusInput?: boolean
  inOverlay?: boolean
}) {
  const { messages } = useChat()
  const [text, setText] = useState(initialQuery)
  const bodyRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const didMountRef = useRef(false)

  useEffect(() => {
    if (initialQuery) setText(initialQuery)
  }, [initialQuery])

  useEffect(() => {
    const el = bodyRef.current
    if (!el) return
    el.scrollTo({
      top: el.scrollHeight,
      behavior: didMountRef.current ? 'smooth' : 'instant',
    })
    didMountRef.current = true
  }, [messages.length])

  useEffect(() => {
    if (!autoFocusInput) return
    const t = window.setTimeout(() => inputRef.current?.focus(), 120)
    return () => window.clearTimeout(t)
  }, [autoFocusInput])

  const send = (value = text) => {
    const clean = value.trim()
    if (!clean) return
    sendChatMessage(clean, order || undefined)
    setText('')
  }

  const backClass = `ux-circle-btn${hideBackOnDesktop ? ' ux-mobile-back' : ''}`
  const hasBack = Boolean(backHref || onBack)

  return (
    <div className={`ux-chat-shell${inOverlay ? ' is-overlay' : ''}`}>
      <div className="ux-appbar">
        <div className="wrap ux-appbar-in">
          {hasBack ? (
            onBack ? (
              <button type="button" className={backClass} onClick={onBack} aria-label="Назад">
                <Icon name="back" size={19} />
              </button>
            ) : (
              <Link className={backClass} href={backHref!} aria-label="Назад" prefetch={false}>
                <Icon name="back" size={19} />
              </Link>
            )
          ) : null}
          <h1 className={`ux-appbar-title${inOverlay ? ' left' : ''}`}>Чат с менеджером</h1>
          {headerEnd ? (
            <div className="ux-chat-head-actions">{headerEnd}</div>
          ) : hasBack ? (
            <span className={`ux-tool-spacer${hideBackOnDesktop ? ' ux-mobile-back' : ''}`} />
          ) : null}
        </div>
      </div>

      <div className="wrap ux-chat-body" ref={bodyRef}>
        {order && (
          <div className="ux-chat-context">
            <span>Вопрос по заказу {order}</span>
            <button
              type="button"
              className="ux-tint-pill"
              onClick={() => send(`Подскажите текущий статус заказа ${order}`)}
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
            ref={inputRef}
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

/**
 * Правый оверлей чата для десктопа:
 * - доступен и до входа, и после входа;
 * - если пользователь авторизован, в шапке есть кнопка перехода на полностраничный чат в аккаунте.
 */
export function ChatOverlayHost() {
  const user = useSession()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [opts, setOpts] = useState<ChatOverlayOptions>({})
  const [mounted, setMounted] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    setMounted(true)
  }, [])

  const closeSmooth = useCallback(() => {
    setClosing((prevClosing) => {
      if (prevClosing) return prevClosing
      clearTimeout(closeTimer.current)
      closeTimer.current = setTimeout(() => {
        setOpen(false)
        setClosing(false)
      }, 170)
      return true
    })
  }, [])

  useEffect(() => {
    if (!open) return
    clearTimeout(closeTimer.current)
    setOpen(false)
    setClosing(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    const onOpen = (e: Event) => {
      clearTimeout(closeTimer.current)
      const detail = (e as CustomEvent<ChatOverlayOptions | undefined>).detail ?? {}
      setOpts(detail)
      setClosing(false)
      setOpen(true)
    }
    window.addEventListener(CHAT_OVERLAY_EVENT, onOpen)
    return () => window.removeEventListener(CHAT_OVERLAY_EVENT, onOpen)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSmooth()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, closeSmooth])

  useEffect(() => () => clearTimeout(closeTimer.current), [])

  if (!open || !mounted) return null

  const fullHref = buildChatHref('/account/chat', opts.order, opts.q)

  return createPortal(
    <div
      className="ux-chat-overlay"
      data-closing={closing || undefined}
      role="dialog"
      aria-modal="true"
      aria-label="Чат с менеджером"
    >
      <div className="ux-chat-overlay-backdrop" aria-hidden="true" onClick={closeSmooth} />
      <aside className="ux-chat-overlay-panel">
        <ChatThread
          key={`${opts.order ?? ''}|${opts.q ?? ''}`}
          order={opts.order ?? ''}
          initialQuery={opts.q ?? ''}
          inOverlay
          autoFocusInput
          headerEnd={
            <>
              {user && (
                <Link
                  href={fullHref}
                  className="ux-circle-btn"
                  aria-label="Открыть чат в кабинете"
                  title="Открыть на всю страницу"
                  prefetch={false}
                  onClick={() => {
                    clearTimeout(closeTimer.current)
                    setOpen(false)
                    setClosing(false)
                  }}
                >
                  <Icon name="external" size={17} />
                </Link>
              )}
              <button type="button" className="ux-circle-btn" aria-label="Закрыть чат" onClick={closeSmooth}>
                <Icon name="close" size={18} />
              </button>
            </>
          }
        />
      </aside>
    </div>,
    document.body,
  )
}

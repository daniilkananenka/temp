'use client'

import Link from 'next/link'
import React, { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'

type ToastInput = {
  text: React.ReactNode
  /** Ссылка-действие справа, например «В корзину» */
  action?: { label: string; href: string }
  /** Тосты с одинаковым ключом заменяют друг друга, а не копятся стопкой */
  key?: string
  duration?: number
  tone?: 'ok' | 'error'
}
type Toast = ToastInput & { id: number; key: string }

let push: ((t: ToastInput) => void) | null = null
let seq = 0

/** Короткое уведомление внизу экрана. */
export function toast(t: string | ToastInput) {
  push?.(typeof t === 'string' ? { text: t } : t)
}

/** Один экземпляр на приложение — подключён в layout. */
export function Toaster() {
  const [items, setItems] = useState<Toast[]>([])

  useEffect(() => {
    push = (t) => {
      const id = ++seq
      const key = t.key ?? `t${id}`
      // Всегда один активный тост — без прыжков и багов при исчезновении
      setItems([{ ...t, id, key }])
    }
    return () => {
      push = null
    }
  }, [])

  const remove = (id: number) => setItems((list) => list.filter((x) => x.id !== id))

  return (
    <div className="toaster" role="status" aria-live="polite">
      {items.map((t) => (
        <ToastItem key={t.id} t={t} onClose={() => remove(t.id)} />
      ))}
    </div>
  )
}

function ToastItem({ t, onClose }: { t: Toast; onClose: () => void }) {
  const [paused, setPaused] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const left = useRef(t.duration ?? 2800)
  // Плавное исчезновение: сначала анимация, потом удаление из списка
  const leave = () => setLeaving(true)
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(onClose, 180)
    return () => clearTimeout(timer)
  }, [leaving, onClose])
  useEffect(() => {
    if (paused || leaving) return
    const start = Date.now()
    const timer = setTimeout(leave, left.current)
    return () => {
      clearTimeout(timer)
      left.current -= Date.now() - start
    }
  }, [paused, leaving])

  return (
    <div className={`toast${t.tone === 'error' ? ' toast-error' : ''}`} data-leaving={leaving || undefined} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <span className="toast-ic">
        <Icon name={t.tone === 'error' ? 'close' : 'check'} size={14} />
      </span>
      <span className="toast-text">{t.text}</span>
      {t.action && (
        <Link className="toast-action" href={t.action.href} onClick={leave} prefetch={false}>
          {t.action.label}
        </Link>
      )}
      <button type="button" className="toast-close" onClick={leave} aria-label="Закрыть">
        <Icon name="close" size={12} />
      </button>
    </div>
  )
}

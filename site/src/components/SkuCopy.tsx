'use client'

import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import { toast } from './Toaster'

function fallbackCopy(text: string): boolean {
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.top = '-9999px'
    ta.style.left = '-9999px'
    document.body.appendChild(ta)
    ta.select()
    ta.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      return fallbackCopy(text)
    }
  }
  return fallbackCopy(text)
}

export function SkuCopy({
  sku,
  variant = 'inline',
  className,
}: {
  sku: string
  variant?: 'poster' | 'inline' | 'chip' | 'under'
  className?: string
}) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const onClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    const ok = await copyText(sku)
    if (!ok) {
      toast({ text: 'Не удалось скопировать артикул', tone: 'error', key: 'sku-copy', duration: 2000 })
      return
    }
    setCopied(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setCopied(false), 1600)
    toast({ text: `Артикул ${sku} скопирован`, key: 'sku-copy', duration: 1800 })
  }

  const iconSize = variant === 'inline' ? 12 : variant === 'under' ? 10 : 11
  const cls = [
    'ux-sku-copy',
    `is-${variant}`,
    copied ? 'is-copied' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type="button"
      className={cls}
      onClick={onClick}
      aria-label={`Скопировать артикул ${sku}`}
      title={`Скопировать артикул ${sku}`}
    >
      <span className="ux-sku-copy-text">{sku}</span>
      <Icon name={copied ? 'check' : 'copy'} size={iconSize} className="ux-sku-copy-ic" />
    </button>
  )
}

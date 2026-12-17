'use client'

import Link from 'next/link'
import { isShown, useHome } from '@/lib/client/cms'
import { Icon } from '../Icon'

const DISABLED_PREFIXES = ['/info/payment', '/info/how-to-order', '/info/custom', '/admin']

/** Бегущая строка над шапкой: акция дня, график склада. Ссылки на временно отключённые разделы ведут в каталог. */
export function Ticker() {
  const t = useHome().ticker
  if (!isShown(t) || !t.text.trim()) return null
  const href = t.link && !DISABLED_PREFIXES.some((p) => t.link!.startsWith(p)) ? t.link : '/catalog'
  const body = (
    <span className="ticker-track">
      <span>{t.text}</span>
      <span aria-hidden="true">{t.text}</span>
    </span>
  )
  return (
    <div className="ticker" role="note" aria-label="Объявление">
      <Link href={href} prefetch={false} className="ticker-in">
        <Icon name="spark" size={14} />
        {body}
        <Icon name="chev" size={13} />
      </Link>
    </div>
  )
}

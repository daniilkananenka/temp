'use client'

import Link from 'next/link'
import { isShown, useHome } from '@/lib/client/cms'
import { Icon } from '../Icon'

/** Бегущая строка над шапкой: акция дня, график склада. Текст, ссылку и срок показа меняет маркетинг в CMS. */
export function Ticker() {
  const t = useHome().ticker
  if (!isShown(t) || !t.text.trim()) return null
  const body = (
    <span className="ticker-track">
      <span>{t.text}</span>
      <span aria-hidden="true">{t.text}</span>
    </span>
  )
  return (
    <div className="ticker" role="note" aria-label="Объявление">
      {t.link ? (
        <Link href={t.link} prefetch={false} className="ticker-in">
          <Icon name="spark" size={14} />
          {body}
          <Icon name="chev" size={13} />
        </Link>
      ) : (
        <span className="ticker-in">
          <Icon name="spark" size={14} />
          {body}
        </span>
      )}
    </div>
  )
}

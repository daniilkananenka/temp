'use client'

import type { KeyboardEvent } from 'react'

/**
 * Enter в форме с несколькими полями не отправляет её, а переводит к следующему полю: иначе, дописав имя и нажав
 * Enter по привычке, человек отправит заказ, не выбрав доставку. Отправка — только кнопкой.
 * Поля, которые сами обрабатывают Enter (поиск на карте, код из SMS), отменяют действие у себя — их не трогаем.
 * Многострочный текст и кнопки работают как обычно.
 */
export function enterToNextField(e: KeyboardEvent<HTMLFormElement>) {
  if (e.key !== 'Enter' || e.defaultPrevented || e.nativeEvent.isComposing) return
  const t = e.target
  if (!(t instanceof HTMLInputElement) || ['checkbox', 'radio', 'submit', 'button', 'file'].includes(t.type)) return
  e.preventDefault()
  const fields = [...e.currentTarget.querySelectorAll<HTMLElement>('input, select, textarea')].filter(
    (f) => !(f as HTMLInputElement).disabled && !(f as HTMLInputElement).readOnly && (f as HTMLInputElement).type !== 'hidden' && f.offsetParent !== null,
  )
  fields[fields.indexOf(t) + 1]?.focus()
}

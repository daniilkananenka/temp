'use client'

import { useRef, useState } from 'react'
import { Icon } from '../Icon'
import { RichText } from '../site/RichText'

type Tool = { label: string; title: string; run: (sel: string) => { text: string; select?: [number, number] }; block?: boolean }

/** Кнопки форматирования: оборачивают выделенное или вставляют заготовку */
const TOOLS: Tool[] = [
  { label: 'H2', title: 'Заголовок раздела', block: true, run: (s) => ({ text: `## ${s || 'Заголовок'}` }) },
  { label: 'H3', title: 'Подзаголовок', block: true, run: (s) => ({ text: `### ${s || 'Подзаголовок'}` }) },
  { label: 'B', title: 'Жирный', run: (s) => ({ text: `**${s || 'жирный'}**`, select: [2, 2 + (s || 'жирный').length] }) },
  { label: 'I', title: 'Курсив', run: (s) => ({ text: `*${s || 'курсив'}*`, select: [1, 1 + (s || 'курсив').length] }) },
  { label: '•', title: 'Список', block: true, run: (s) => ({ text: (s || 'Пункт\nЕщё пункт').split('\n').map((l) => `- ${l}`).join('\n') }) },
  { label: '1.', title: 'Нумерованный список', block: true, run: (s) => ({ text: (s || 'Первый шаг\nВторой шаг').split('\n').map((l, i) => `${i + 1}. ${l}`).join('\n') }) },
  { label: '❝', title: 'Выделенный блок — условия, важное', block: true, run: (s) => ({ text: `> ${s || 'Важно: акция действует на заказы от 10 коробок'}` }) },
  { label: '🔗', title: 'Ссылка', run: (s) => ({ text: `[${s || 'текст ссылки'}](/catalog)` }) },
  { label: '―', title: 'Разделитель', block: true, run: () => ({ text: '---' }) },
]

/** Текст записи в Markdown: панель форматирования, вкладка «Как на сайте» с живым предпросмотром */
export function MarkdownField({ id, value, onChange, maxLength = 6000, rows = 12 }: { id: string; value: string; onChange: (v: string) => void; maxLength?: number; rows?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [view, setView] = useState<'edit' | 'preview'>('edit')

  const apply = (t: Tool) => {
    const el = ref.current
    if (!el) return
    const { selectionStart: a, selectionEnd: b } = el
    const sel = value.slice(a, b)
    const r = t.run(sel)
    // Блочные элементы — с новой строки и с пустой строкой вокруг
    const before = value.slice(0, a)
    const after = value.slice(b)
    const pre = t.block && before && !before.endsWith('\n\n') ? (before.endsWith('\n') ? '\n' : '\n\n') : ''
    const post = t.block && after && !after.startsWith('\n\n') ? (after.startsWith('\n') ? '\n' : '\n\n') : ''
    const next = before + pre + r.text + post + after
    onChange(next.slice(0, maxLength))
    const start = a + pre.length
    requestAnimationFrame(() => {
      el.focus()
      if (r.select) el.setSelectionRange(start + r.select[0], start + r.select[1])
      else el.setSelectionRange(start + r.text.length, start + r.text.length)
    })
  }

  return (
    <div className="md-field">
      <div className="md-bar">
        <div className="md-tools" role="toolbar" aria-label="Форматирование">
          {TOOLS.map((t) => (
            <button key={t.title} type="button" title={t.title} aria-label={t.title} disabled={view === 'preview'} onMouseDown={(e) => e.preventDefault()} onClick={() => apply(t)} className={t.label === 'B' ? 'b' : t.label === 'I' ? 'i' : ''}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="seg seg-sm" role="tablist" aria-label="Режим">
          <button type="button" role="tab" aria-selected={view === 'edit'} aria-pressed={view === 'edit'} onClick={() => setView('edit')}>
            <Icon name="edit" size={13} /> Текст
          </button>
          <button type="button" role="tab" aria-selected={view === 'preview'} aria-pressed={view === 'preview'} onClick={() => setView('preview')}>
            <Icon name="eye" size={13} /> Как на сайте
          </button>
        </div>
      </div>
      {view === 'edit' ? (
        <textarea ref={ref} id={id} className="input md-input" rows={rows} value={value} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} spellCheck />
      ) : (
        <div className="md-preview prose">{value.trim() ? <RichText text={value} /> : <p className="muted">Пока пусто</p>}</div>
      )}
      <p className="tiny dim">
        <b>**жирный**</b>, <i>*курсив*</i>, ## заголовок, - список, &gt; выделенный блок, [ссылка](/catalog). Выделите текст и нажмите кнопку
      </p>
    </div>
  )
}

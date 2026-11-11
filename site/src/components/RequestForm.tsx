'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { addRequest, useDB } from '@/lib/client/db'
import { FILE_ACCEPT, FILE_LIMITS, fileSize, saveFiles } from '@/lib/client/files'
import { companyTitle, type Req, type RequestItem } from '@/lib/model'
import { Icon } from './Icon'
import { toast } from './Toaster'

type Props = {
  kind: Req['kind']
  subject: string
  items?: RequestItem[]
  withQty?: boolean
  unit?: string
  messageLabel?: string
  submitLabel?: string
  /** Прикрепление файлов: чертежи, фото, ТЗ (изготовление на заказ) */
  withFiles?: boolean
}

/** Заявка менеджеру (запрос цены, изготовление на заказ, расчёт калькулятора). Видна в кабинете. */
export function RequestForm({ kind, subject, items = [], withQty, unit, messageLabel = 'Комментарий', submitLabel = 'Отправить заявку', withFiles }: Props) {
  const s = useDB()
  const user = s.session ? s.users.find((u) => u.id === s.session) : undefined
  const company = useMemo(() => s.companies.find((c) => c.userId === user?.id), [s.companies, user])
  const [error, setError] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [sending, setSending] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)

  // Файл, брошенный мимо зоны, браузер открыл бы вместо страницы — на странице с формой это отключаем
  useEffect(() => {
    if (!withFiles) return
    const stop = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault()
    }
    window.addEventListener('dragover', stop)
    window.addEventListener('drop', stop)
    return () => {
      window.removeEventListener('dragover', stop)
      window.removeEventListener('drop', stop)
    }
  }, [withFiles])

  const addFiles = (list: FileList | null) => {
    if (!list?.length) return
    const picked = [...files]
    const skipped: string[] = []
    for (const f of Array.from(list)) {
      if (f.size > FILE_LIMITS.size) skipped.push(`${f.name}: больше ${fileSize(FILE_LIMITS.size)}`)
      else if (picked.length >= FILE_LIMITS.count) skipped.push(`${f.name}: не больше ${FILE_LIMITS.count} файлов`)
      else if (!picked.some((x) => x.name === f.name && x.size === f.size)) picked.push(f)
    }
    setFiles(picked)
    if (skipped.length) toast({ text: `Не прикреплено — ${skipped.join('; ')}`, tone: 'error', key: 'files', duration: 7000 })
    if (fileInput.current) fileInput.current.value = ''
  }

  // После отправки форма остаётся на месте: подтверждение — тостом (форма не прыгает),
  // поля запроса очищены, контакты сохранены, чтобы можно было сразу отправить ещё одну заявку
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault()
        if (sending) return
        const form = e.currentTarget
        const f = new FormData(form)
        const phone = String(f.get('phone') ?? '').trim()
        if (phone.replace(/\D/g, '').length < 7) return setError('Укажите телефон, чтобы менеджер мог связаться')
        const qty = Number(f.get('qty') || 0)
        setError('')
        let saved: Awaited<ReturnType<typeof saveFiles>> = []
        if (files.length) {
          setSending(true)
          try {
            saved = await saveFiles(files)
          } catch {
            setSending(false)
            return setError('Браузер не дал сохранить файлы. Отправьте заявку без них или пришлите файлы менеджеру на почту')
          }
          setSending(false)
        }
        const req = addRequest({
          kind,
          subject,
          contact: { name: String(f.get('name') ?? ''), phone, email: String(f.get('email') ?? '') || undefined, company: String(f.get('company') ?? '') || undefined },
          message: String(f.get('message') ?? '') || undefined,
          items: items.map((i) => ({ ...i, qty: qty || i.qty })),
          files: saved.length ? saved : undefined,
        })
        toast({
          text: user ? `Заявка ${req.number} принята. Менеджер ответит в рабочее время` : `Заявка ${req.number} принята. Менеджер перезвонит в рабочее время`,
          action: user ? { label: 'Статус в кабинете', href: '/account/requests' } : undefined,
          key: 'request',
          duration: 6000,
        })
        for (const name of ['message', 'qty']) {
          const el = form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null
          if (el) el.value = ''
        }
        setFiles([])
      }}
    >
      <div className="form-grid">
        {withQty && (
          <div className="field">
            <label htmlFor={`${kind}-qty`}>Количество, {unit}</label>
            <input className="input mono" id={`${kind}-qty`} name="qty" inputMode="numeric" />
          </div>
        )}
        <div className="field">
          <label htmlFor={`${kind}-name`}>Имя</label>
          <input className="input" id={`${kind}-name`} name="name" defaultValue={user?.name} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor={`${kind}-phone`}>Телефон</label>
          <input className="input" id={`${kind}-phone`} name="phone" type="tel" defaultValue={user?.phone} autoComplete="tel" required />
        </div>
        <div className="field">
          <label htmlFor={`${kind}-company`}>Организация</label>
          <input className="input" id={`${kind}-company`} name="company" defaultValue={company ? companyTitle(company) : ''} autoComplete="organization" />
        </div>
        {!withQty && (
          <div className="field">
            <label htmlFor={`${kind}-email`}>E-mail</label>
            <input className="input" id={`${kind}-email`} name="email" type="email" defaultValue={user?.email} autoComplete="email" />
          </div>
        )}
        <div className="field full">
          <label htmlFor={`${kind}-message`}>{messageLabel}</label>
          <textarea className="input" id={`${kind}-message`} name="message" rows={3} />
        </div>
      </div>
      {withFiles && (
        <div className="field">
          <span className="label">Файлы</span>
          <input ref={fileInput} id={`${kind}-files`} type="file" multiple accept={FILE_ACCEPT} className="sr-only" onChange={(e) => addFiles(e.target.files)} />
          {/* Зона: перетащить файлы или нажать, чтобы выбрать */}
          <label
            htmlFor={`${kind}-files`}
            className={`dropzone${drag ? ' drag' : ''}`}
            onDragEnter={(e) => (e.preventDefault(), setDrag(true))}
            onDragOver={(e) => {
              e.preventDefault()
              e.dataTransfer.dropEffect = 'copy'
              if (!drag) setDrag(true)
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrag(false)
            }}
            onDrop={(e) => {
              e.preventDefault()
              setDrag(false)
              addFiles(e.dataTransfer.files)
            }}
          >
            <Icon name="clip" size={20} />
            <span>
              <b>{drag ? 'Отпустите, чтобы прикрепить' : 'Перетащите файлы сюда'}</b>
              {!drag && <> или <span className="link">выберите на компьютере</span></>}
            </span>
            <span className="tiny dim">Чертежи, фото образца, ТЗ: PDF, JPG, PNG, DWG, DXF, STEP, ZIP, до {fileSize(FILE_LIMITS.size)} каждый, не больше {FILE_LIMITS.count}</span>
          </label>
          {files.length > 0 && (
            <ul className="files-list">
              {files.map((f, i) => (
                <li key={f.name + f.size}>
                  <Icon name="doc" size={14} />
                  <span className="files-name">{f.name}</span>
                  <span className="tiny dim">{fileSize(f.size)}</span>
                  <button type="button" className="link-btn" aria-label={`Убрать ${f.name}`} onClick={() => setFiles(files.filter((_, k) => k !== i))}>
                    <Icon name="close" size={12} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      <button className="btn btn-primary" disabled={sending}>{sending ? 'Сохраняем файлы…' : submitLabel}</button>
      <p className="tiny dim">Отправляя заявку, вы соглашаетесь на обработку контактов для ответа на неё</p>
    </form>
  )
}

'use client'

import { useMemo, useRef, useState } from 'react'
import { collectionState, type Cover } from '@/lib/cms'
import type { LinkTargets } from '@/lib/cms-links'
import { searchIndex, useCatalogIndex } from '@/lib/client/catalog-index'
import { saveImage, useCollections, useFileUrl, usePosts } from '@/lib/client/cms'
import { postHref } from '@/lib/cms-content'
import { collectionHref } from '../collections'
import { Icon } from '../Icon'
import { Select } from '../Select'
import { toast } from '../Toaster'

const IMAGE_LIMIT = 8 * 1024 * 1024

/** Переключатель «показан / скрыт» */
export function Switch({ on, onChange, labels = ['Показан', 'Скрыт'] }: { on: boolean; onChange: (v: boolean) => void; labels?: [string, string] }) {
  return (
    <label className="adm-switch">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span>{on ? labels[0] : labels[1]}</span>
    </label>
  )
}

/** Куда ведёт: подборка, запись «Акций и новостей», раздел каталога или страница сайта */
export function LinkSelect({ id, value, onChange, targets, allowEmpty }: { id: string; value: string; onChange: (v: string) => void; targets: LinkTargets; allowEmpty?: boolean }) {
  const collections = useCollections()
  const posts = usePosts()
  const options = [
    ...(allowEmpty ? [{ value: '', label: 'Никуда — только текст', group: 'Ссылка' }] : []),
    ...collections.map((c) => ({ value: collectionHref(c), label: c.title, hint: collectionState(c) === 'live' ? undefined : 'не на сайте', group: 'Подборки' })),
    ...posts.map((p) => ({ value: postHref(p), label: p.title, hint: p.status === 'live' ? undefined : 'черновик', group: 'Акции и новости' })),
    ...targets.flatMap((g) => g.items.map((t) => ({ value: t.href, label: t.label, group: g.group }))),
  ]
  const known = options.some((o) => o.value === value)
  return <Select id={id} value={value} onChange={onChange} options={[...(known ? [] : [{ value, label: value.startsWith('/product/') ? `Товар: ${value.slice(9)}` : value, group: 'Сейчас' }]), ...options]} />
}

/** Обложка: своё фото (хранится в браузере) или фото товара без фона, найденного поиском */
export function CoverField({ value, onChange, hint }: { value: Cover | null; onChange: (c: Cover | null) => void; hint?: string }) {
  const idx = useCatalogIndex()
  const [q, setQ] = useState('')
  const photo = useFileUrl(value?.kind === 'photo' ? value.file : null)
  const file = useRef<HTMLInputElement>(null)
  const found = useMemo(() => (idx && q.trim().length >= 2 ? searchIndex(idx, q, 12).filter((r) => r.i) : []), [idx, q])

  const upload = async (f: File | undefined) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast({ text: 'Нужна картинка: JPG, PNG или WebP', tone: 'error', key: 'cms' })
    if (f.size > IMAGE_LIMIT) return toast({ text: 'Фото больше 8 МБ — уменьшите и загрузите снова', tone: 'error', key: 'cms' })
    try {
      onChange({ kind: 'photo', file: await saveImage(f) })
    } catch {
      toast({ text: 'Браузер не дал сохранить фото', tone: 'error', key: 'cms' })
    }
  }

  return (
    <div className="field">
      <span className="label">Картинка</span>
      <div className="adm-cover-field">
        <span className="adm-cover-now">
          {value?.kind === 'photo' && photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" />
          ) : value?.kind === 'product' ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/img/p/${value.img}-240.webp`} alt="" />
          ) : (
            <Icon name="image" size={22} />
          )}
        </span>
        <span className="stack" style={{ gap: 8, flex: 1, minWidth: 0 }}>
          <span className="row">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => file.current?.click()}>
              <Icon name="upload" size={14} /> Своё фото
            </button>
            {value && (
              <button type="button" className="link-btn danger small" onClick={() => onChange(null)}>
                Убрать
              </button>
            )}
          </span>
          <span className="adm-search">
            <Icon name="search" size={14} />
            <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="или фото товара: IC3, кассета, FD-10" aria-label="Найти товар для картинки" />
          </span>
          {found.length > 0 && (
            <span className="adm-covers">
              {found.map((r) => (
                <button key={r.s} type="button" title={r.n} aria-pressed={value?.kind === 'product' && value.img === r.i} onClick={() => (onChange({ kind: 'product', img: r.i! }), setQ(''))}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/img/p/${r.i}-240.webp`} alt="" width={120} height={120} loading="lazy" />
                </button>
              ))}
            </span>
          )}
        </span>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ''))} />
      </div>
      {hint && <span className="hint">{hint}</span>}
    </div>
  )
}

/** Число в поле: пустое и мусор — ноль */
export function NumField({ id, label, value, onChange, hint, suffix }: { id: string; label: string; value: number; onChange: (v: number) => void; hint?: string; suffix?: string }) {
  const [text, setText] = useState(String(value))
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {suffix && <span className="dim">, {suffix}</span>}
      </label>
      <input
        id={id}
        className="input mono"
        inputMode="decimal"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          const n = Number(e.target.value.replace(',', '.'))
          if (Number.isFinite(n) && n >= 0) onChange(n)
        }}
        onBlur={() => setText(String(value))}
      />
      {hint && <span className="hint">{hint}</span>}
    </div>
  )
}

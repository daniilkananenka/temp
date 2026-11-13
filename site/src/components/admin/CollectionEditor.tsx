'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, } from 'react'
import { ACCENT_LIST, ACCENTS, collectionState, HOME_LIMIT, slugify, STATE_LABEL, type Collection } from '@/lib/cms'
import type { SectionItems } from '@/lib/cms-links'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { deleteCollection, newId, saveCollection, saveImage, useCollections, useFileUrl } from '@/lib/client/cms'
import { collectionHref, CollectionFeature, CollectionTile } from '../collections'
import { confirmDialog } from '../ConfirmDialog'
import { Icon } from '../Icon'
import { toast } from '../Toaster'
import { ProductPicker } from './ProductPicker'

const blank = (): Collection => ({
  id: newId('col'),
  slug: '',
  title: '',
  lead: '',
  text: '',
  accent: 'berry',
  cover: null,
  items: [],
  status: 'draft',
  home: true,
  updatedAt: 0,
})

const IMAGE_LIMIT = 8 * 1024 * 1024

/** Редактор подборки: тексты, товары, обложка и где показывать. Справа — как подборка выглядит на главной. */
export function CollectionEditor({ sections }: { sections: SectionItems }) {
  const params = useSearchParams()
  const router = useRouter()
  const id = params.get('id')
  const all = useCollections()
  const saved = id ? all.find((c) => c.id === id) : undefined
  const isNew = !saved

  const [form, setForm] = useState<Collection>(() => saved ?? blank())
  const [slugTouched, setSlugTouched] = useState(!!saved)
  const [tried, setTried] = useState(false)
  const idx = useCatalogIndex()
  const info = useCallback((s: string) => {
    const x = idx?.get(s)
    return x ? { i: x.i, p: x.p } : undefined
  }, [idx])

  // Открыли другую подборку (или сохранили новую) — подхватываем её
  const loaded = useRef(form.id)
  useEffect(() => {
    if (saved && saved.id !== loaded.current) {
      loaded.current = saved.id
      setForm(saved)
      setSlugTouched(true)
      setTried(false)
    }
  }, [saved])

  const set = <K extends keyof Collection>(k: K, v: Collection[K]) => setForm((f) => ({ ...f, [k]: v }))
  const slug = slugTouched ? form.slug : slugify(form.title)
  const dirty = JSON.stringify({ ...form, slug }) !== JSON.stringify(saved ?? { ...blank(), id: form.id, slug: '' })

  // Не терять правки при закрытии вкладки
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  const errors = useMemo(() => {
    const e: Partial<Record<'title' | 'slug' | 'items', string>> = {}
    if (!form.title.trim()) e.title = 'Назовите подборку'
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) e.slug = 'Латиница, цифры и дефис'
    else if (all.some((c) => c.slug === slug && c.id !== form.id)) e.slug = 'Такой адрес уже у другой подборки'
    if (form.status === 'live' && form.items.length === 0) e.items = 'Добавьте товары, чтобы опубликовать подборку'
    return e
  }, [form, slug, all])
  const valid = Object.keys(errors).length === 0

  // Обложка по умолчанию — фото первого товара
  const autoCover = useMemo(() => {
    if (form.cover || !idx) return null
    const img = form.items.map((s) => idx.get(s)?.i).find(Boolean)
    return img ? ({ kind: 'product', img } as const) : null
  }, [form.cover, form.items, idx])
  const view: Collection = { ...form, slug: slug || 'podborka', title: form.title || 'Название подборки', cover: form.cover ?? autoCover }

  const save = (open = false) => {
    setTried(true)
    if (!valid) {
      toast({ text: 'Проверьте поля, отмеченные красным', tone: 'error', key: 'cms' })
      return
    }
    const c: Collection = { ...form, slug, title: form.title.trim(), cover: form.cover ?? autoCover, updatedAt: Date.now() }
    saveCollection(c)
    setForm(c)
    setSlugTouched(true)
    loaded.current = c.id
    const st = collectionState(c)
    toast({
      text: st === 'live' ? 'Подборка сохранена и уже на сайте' : 'Сохранено',
      key: 'cms',
      action: st === 'live' ? { label: 'Открыть', href: collectionHref(c) } : undefined,
    })
    if (isNew) router.replace(`/admin/collection?id=${c.id}`)
    if (open) window.open(`${collectionHref(c)}&preview=1`, '_blank', 'noopener')
  }

  const remove = async () => {
    const ok = await confirmDialog({ title: `Удалить подборку «${form.title || 'без названия'}»?`, text: 'Она пропадёт с сайта и из списка.', ok: 'Удалить', danger: true })
    if (!ok) return
    deleteCollection(form.id)
    toast({ text: 'Подборка удалена', key: 'cms' })
    router.push('/admin')
  }

  const err = (k: keyof typeof errors) => (tried && errors[k] ? <span className="field-error small">{errors[k]}</span> : null)

  return (
    <div className="adm-editor">
      <div className="adm-head">
        <div>
          <Link className="adm-back" href="/admin">
            <Icon name="back" size={13} /> Все подборки
          </Link>
          <h1>{isNew ? 'Новая подборка' : form.title || 'Подборка'}</h1>
        </div>
        {!isNew && <span className={STATE_LABEL[collectionState(saved)].tone}>{STATE_LABEL[collectionState(saved)].label}</span>}
      </div>

      <div className="adm-cols">
        <div className="adm-form">
          <section className="panel stack">
            <h2 className="adm-h2">Название и текст</h2>
            <div className="field">
              <label htmlFor="c-title">Название</label>
              <input id="c-title" className="input" value={form.title} maxLength={80} placeholder="Теплица и парник" aria-invalid={tried && !!errors.title} onChange={(e) => set('title', e.target.value)} />
              {err('title')}
            </div>
            <div className="field">
              <label htmlFor="c-lead">Подзаголовок</label>
              <input id="c-lead" className="input" value={form.lead} maxLength={140} placeholder="Минипарники, поддоны, укрывной материал и подвязка" onChange={(e) => set('lead', e.target.value)} />
              <span className="hint">Одна строка под названием: на главной и в каталоге</span>
            </div>
            <div className="field">
              <label htmlFor="c-text">Описание</label>
              <textarea id="c-text" className="input" rows={4} value={form.text} maxLength={1500} placeholder="Что входит в подборку и кому она пригодится" onChange={(e) => set('text', e.target.value)} />
              <span className="hint">Показывается на странице подборки</span>
            </div>
            <div className="field">
              <label htmlFor="c-slug">Адрес страницы</label>
              <div className="adm-slug">
                <span className="mono dim">/collection?c=</span>
                <input
                  id="c-slug"
                  className="input mono"
                  value={slug}
                  maxLength={60}
                  aria-invalid={tried && !!errors.slug}
                  onChange={(e) => {
                    setSlugTouched(true)
                    set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))
                  }}
                />
              </div>
              {err('slug')}
            </div>
          </section>

          <section className="panel stack">
            <div className="adm-h2-row">
              <h2 className="adm-h2">Товары · {form.items.length}</h2>
              {form.items.length > 0 && (
                <button type="button" className="link-btn danger" onClick={() => set('items', [])}>
                  Очистить
                </button>
              )}
            </div>
            {err('items')}
            <ProductPicker items={form.items} sections={sections} onChange={(items) => set('items', items)} />
          </section>

          <section className="panel stack">
            <h2 className="adm-h2">Оформление</h2>
            <div className="field">
              <span className="label">Цвет</span>
              <div className="adm-swatches" role="radiogroup" aria-label="Цвет подборки">
                {ACCENT_LIST.map((a) => (
                  <button key={a} type="button" role="radio" aria-checked={form.accent === a} title={ACCENTS[a].label} style={{ background: ACCENTS[a].bg, color: ACCENTS[a].ink }} onClick={() => set('accent', a)}>
                    <span style={{ background: ACCENTS[a].dot }} />
                    {ACCENTS[a].label}
                  </button>
                ))}
              </div>
            </div>
            <CoverPicker form={form} setCover={(cover) => set('cover', cover)} />
          </section>

          <section className="panel stack">
            <h2 className="adm-h2">Показ на сайте</h2>
            <div className="seg" role="group" aria-label="Статус">
              <button type="button" aria-pressed={form.status === 'draft'} onClick={() => set('status', 'draft')}>
                Черновик
              </button>
              <button type="button" aria-pressed={form.status === 'live'} onClick={() => set('status', 'live')}>
                Опубликовать
              </button>
            </div>
            <p className="small muted">
              {form.status === 'draft'
                ? 'Черновик видите только вы — по кнопке «Посмотреть». Покупатели его не видят.'
                : 'Подборка на сайте: в каталоге и в меню каталога.'}
            </p>
            <label className="adm-check">
              <input type="checkbox" checked={form.home} onChange={(e) => set('home', e.target.checked)} />
              <span>
                <b>Показывать на главной</b>
                <span className="small muted">
                  Первая такая подборка в списке — крупно, следующие {HOME_LIMIT - 1} — карточками под ней. Порядок меняется в списке подборок
                </span>
              </span>
            </label>
          </section>

          {!isNew && (
            <button type="button" className="link-btn danger adm-delete" onClick={remove}>
              <Icon name="trash" size={14} /> Удалить подборку
            </button>
          )}
        </div>

        <aside className="adm-preview" aria-label="Предпросмотр">
          <span className="eyebrow">Крупно на главной</span>
          <div className="adm-preview-box" inert>
            <CollectionFeature c={view} info={info} />
          </div>
          <span className="eyebrow">Карточкой на главной и в каталоге</span>
          <div className="adm-preview-box" inert>
            <CollectionTile c={view} info={info} />
          </div>
        </aside>
      </div>

      <div className="adm-savebar">
        <span className="small muted">{dirty ? 'Есть несохранённые изменения' : isNew ? '' : 'Все изменения сохранены'}</span>
        <span className="spacer" />
        <button type="button" className="btn btn-ghost" onClick={() => save(true)}>
          <Icon name="eye" size={15} /> Сохранить и посмотреть
        </button>
        <button type="button" className="btn btn-primary" onClick={() => save()} disabled={!dirty && !isNew}>
          Сохранить
        </button>
      </div>
    </div>
  )
}

/** Обложка: фото одного из товаров подборки или своё фото. */
function CoverPicker({ form, setCover }: { form: Collection; setCover: (c: Collection['cover']) => void }) {
  const idx = useCatalogIndex()
  const imgs = useMemo(() => Array.from(new Set(form.items.map((s) => idx?.get(s)?.i).filter((i): i is string => !!i))).slice(0, 11), [form.items, idx])
  const photo = useFileUrl(form.cover?.kind === 'photo' ? form.cover.file : null)
  const file = useRef<HTMLInputElement>(null)
  const sel = (img: string) => form.cover?.kind === 'product' && form.cover.img === img

  const upload = async (f: File | undefined) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast({ text: 'Нужна картинка: JPG, PNG или WebP', tone: 'error', key: 'cms' })
    if (f.size > IMAGE_LIMIT) return toast({ text: 'Фото больше 8 МБ — уменьшите и загрузите снова', tone: 'error', key: 'cms' })
    try {
      setCover({ kind: 'photo', file: await saveImage(f) })
    } catch {
      toast({ text: 'Браузер не дал сохранить фото', tone: 'error', key: 'cms' })
    }
  }

  return (
    <div className="field">
      <span className="label">Обложка</span>
      <div className="adm-covers">
        {imgs.map((i) => (
          <button key={i} type="button" aria-pressed={sel(i)} onClick={() => setCover({ kind: 'product', img: i })} aria-label="Фото товара на обложку">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/img/p/${i}-240.webp`} alt="" width={120} height={120} loading="lazy" />
          </button>
        ))}
        <button type="button" className="adm-cover-upload" aria-pressed={form.cover?.kind === 'photo'} onClick={() => file.current?.click()}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" />
          ) : (
            <>
              <Icon name="upload" size={18} />
              <span>Своё фото</span>
            </>
          )}
        </button>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ''))} />
      </div>
      <span className="hint">
        {imgs.length ? 'Фото товара или своё: теплица, поле, рассада. ' : 'Добавьте товары, чтобы выбрать фото одного из них, или загрузите своё. '}
        {!form.cover && imgs.length > 0 && 'Пока не выбрано — берём фото первого товара.'}
      </span>
    </div>
  )
}

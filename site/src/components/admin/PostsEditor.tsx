'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { slugify } from '@/lib/cms'
import { POST_KIND, postHref, today, type Post } from '@/lib/cms-content'
import type { LinkTargets, SectionItems } from '@/lib/cms-links'
import { newId, setPosts, usePostsState } from '@/lib/client/cms'
import { confirmDialog } from '../ConfirmDialog'
import { Icon } from '../Icon'
import { PostCard, postDate } from '../site/News'
import { toast } from '../Toaster'
import { CoverField, LinkSelect } from './fields'
import { MarkdownField } from './MarkdownField'
import { ProductPicker } from './ProductPicker'

/** Список записей «Акций и новостей»: новые сверху */
export function PostList() {
  const state = usePostsState()
  const all = state ?? []
  const router = useRouter()
  const list = [...all].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Акции и новости</h1>
          <p>
            Отдельная страница сайта /news — для покупателей и для поиска (SEO). Опубликованные акции попадают и на главную — лентой по три карточки. Записи перенесены с amina.by. У каждой записи свои заголовок и описание для поисковиков.
          </p>
        </div>
        <Link className="btn btn-primary" href="/admin/post?new=1">
          <Icon name="plus" size={15} /> Новая запись
        </Link>
      </div>
      {list.length === 0 ? (
        <div className="panel empty">
          <h3>Записей пока нет</h3>
        </div>
      ) : (
        <ul className="adm-list">
          {list.map((p) => (
            <li key={p.id} className="adm-row adm-row-nogrip" onClick={() => router.push(`/admin/post?id=${p.id}`)}>
              <span className="adm-row-main">
                <span className="adm-row-title">
                  <Link href={`/admin/post?id=${p.id}`} onClick={(e) => e.stopPropagation()}>
                    {p.title}
                  </Link>
                  <span className={p.status === 'live' ? 'chip chip-green' : 'chip'}>{p.status === 'live' ? 'На сайте' : 'Черновик'}</span>
                </span>
                <span className="small muted">
                  {POST_KIND[p.kind]} · {postDate(p.date)}
                  {p.kind === 'promo' && p.term ? ` · ${p.term}` : ''}
                </span>
              </span>
              <span className="adm-row-actions" onClick={(e) => e.stopPropagation()}>
                <a className="icon-btn-sm" href={`${postHref(p)}&preview=1`} target="_blank" rel="noopener" aria-label="Посмотреть на сайте">
                  <Icon name="eye" size={15} />
                </a>
                <Link className="btn btn-ghost btn-sm" href={`/admin/post?id=${p.id}`}>
                  <Icon name="edit" size={14} /> Изменить
                </Link>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

const blank = (): Post => ({ id: newId('post'), slug: '', kind: 'news', title: '', date: today(), term: '', lead: '', body: '', cover: null, link: '', linkLabel: '', items: [], seoTitle: '', seoDescription: '', status: 'draft', updatedAt: 0 })

/** Запись: текст, картинка, кнопка, товары, SEO и публикация */
/** Ждём исходные записи (перенесены с amina.by, грузятся по запросу), иначе форма открылась бы пустой */
export function PostEditor(props: { targets: LinkTargets; sections: SectionItems }) {
  const state = usePostsState()
  if (state === null) return <div className="skeleton" style={{ height: 420 }} />
  return <PostEditorForm {...props} all={state} />
}

function PostEditorForm({ targets, sections, all }: { targets: LinkTargets; sections: SectionItems; all: Post[] }) {
  const params = useSearchParams()
  const router = useRouter()
  const saved = all.find((p) => p.id === params.get('id'))
  const isNew = !saved
  const [form, setForm] = useState<Post>(() => saved ?? blank())
  const [slugTouched, setSlugTouched] = useState(!!saved)
  const [tried, setTried] = useState(false)
  const loaded = useRef(form.id)
  useEffect(() => {
    if (saved && saved.id !== loaded.current) {
      loaded.current = saved.id
      setForm(saved)
      setSlugTouched(true)
    }
  }, [saved])
  const set = <K extends keyof Post>(k: K, v: Post[K]) => setForm((f) => ({ ...f, [k]: v }))
  const slug = slugTouched ? form.slug : slugify(form.title)
  const dirty = JSON.stringify({ ...form, slug }) !== JSON.stringify(saved ?? { ...blank(), id: form.id, date: form.date })
  const errors = useMemo(() => {
    const e: Partial<Record<'title' | 'slug', string>> = {}
    if (!form.title.trim()) e.title = 'Напишите заголовок'
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) e.slug = 'Латиница, цифры и дефис'
    else if (all.some((p) => p.slug === slug && p.id !== form.id)) e.slug = 'Такой адрес уже у другой записи'
    return e
  }, [form, slug, all])

  const save = (open = false) => {
    setTried(true)
    if (Object.keys(errors).length) return toast({ text: 'Проверьте поля, отмеченные красным', tone: 'error', key: 'cms' })
    const p: Post = { ...form, slug, title: form.title.trim(), updatedAt: Date.now() }
    setPosts(all.some((x) => x.id === p.id) ? all.map((x) => (x.id === p.id ? p : x)) : [p, ...all])
    setForm(p)
    setSlugTouched(true)
    loaded.current = p.id
    toast({ text: p.status === 'live' ? 'Сохранено, запись на сайте' : 'Сохранено как черновик', key: 'cms', action: p.status === 'live' ? { label: 'Открыть', href: postHref(p) } : undefined })
    if (isNew) router.replace(`/admin/post?id=${p.id}`)
    if (open) window.open(`${postHref(p)}&preview=1`, '_blank', 'noopener')
  }
  const remove = async () => {
    if (!(await confirmDialog({ title: `Удалить «${form.title || 'запись'}»?`, text: 'Запись пропадёт с сайта.', ok: 'Удалить', danger: true }))) return
    setPosts(all.filter((p) => p.id !== form.id))
    router.push('/admin/posts')
  }
  const err = (k: keyof typeof errors) => (tried && errors[k] ? <span className="field-error small">{errors[k]}</span> : null)

  return (
    <div className="adm-editor">
      <div className="adm-head">
        <div>
          <Link className="adm-back" href="/admin/posts">
            <Icon name="back" size={13} /> Акции и новости
          </Link>
          <h1>{isNew ? 'Новая запись' : form.title || 'Запись'}</h1>
        </div>
      </div>
      <div className="adm-cols">
        <div className="adm-form">
          <section className="panel stack">
            <div className="seg" role="group" aria-label="Тип записи">
              <button type="button" aria-pressed={form.kind === 'article'} onClick={() => set('kind', 'article')}>
                Статья
              </button>
              <button type="button" aria-pressed={form.kind === 'news'} onClick={() => set('kind', 'news')}>
                Новость
              </button>
              <button type="button" aria-pressed={form.kind === 'promo'} onClick={() => set('kind', 'promo')}>
                Акция
              </button>
            </div>
            <div className="field">
              <label htmlFor="p-title">Заголовок</label>
              <input id="p-title" className="input" value={form.title} maxLength={140} aria-invalid={tried && !!errors.title} onChange={(e) => set('title', e.target.value)} />
              {err('title')}
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="p-date">Дата публикации</label>
                <input id="p-date" className="input" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
              </div>
              {form.kind === 'promo' && (
                <div className="field">
                  <label htmlFor="p-term">Срок акции</label>
                  <input id="p-term" className="input" value={form.term} maxLength={60} placeholder="до 30 ноября" onChange={(e) => set('term', e.target.value)} />
                </div>
              )}
            </div>
            <div className="field">
              <label htmlFor="p-lead">Анонс</label>
              <textarea id="p-lead" className="input" rows={2} value={form.lead} maxLength={300} onChange={(e) => set('lead', e.target.value)} />
              <span className="hint">Под заголовком в карточке и на странице записи</span>
            </div>
            <div className="field">
              <label htmlFor="p-body">Текст</label>
              <MarkdownField id="p-body" value={form.body} onChange={(v) => set('body', v)} />
              <span className="hint">Абзацы — через пустую строку. Строка с «- » в начале — пункт списка</span>
            </div>
            <CoverField value={form.cover} onChange={(c) => set('cover', c)} />
          </section>

          <section className="panel stack">
            <h2 className="adm-h2">Кнопка и товары</h2>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="p-link">Кнопка ведёт на</label>
                <LinkSelect id="p-link" value={form.link} onChange={(v) => set('link', v)} targets={targets} allowEmpty />
              </div>
              <div className="field">
                <label htmlFor="p-ll">Текст кнопки</label>
                <input id="p-ll" className="input" value={form.linkLabel} maxLength={60} placeholder="Выбрать горшки" onChange={(e) => set('linkLabel', e.target.value)} />
              </div>
            </div>
            <span className="small muted">Товары под записью · {form.items.length}</span>
            <ProductPicker items={form.items} sections={sections} onChange={(items) => set('items', items)} />
          </section>

          <section className="panel stack">
            <h2 className="adm-h2">Для поисковиков</h2>
            <div className="field">
              <label htmlFor="p-slug">Адрес страницы</label>
              <div className="adm-slug">
                <span className="mono dim">/news/item?p=</span>
                <input id="p-slug" className="input mono" value={slug} maxLength={60} aria-invalid={tried && !!errors.slug} onChange={(e) => (setSlugTouched(true), set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')))} />
              </div>
              {err('slug')}
            </div>
            <div className="field">
              <label htmlFor="p-st">Заголовок для поисковиков</label>
              <input id="p-st" className="input" value={form.seoTitle} maxLength={120} placeholder={form.title} onChange={(e) => set('seoTitle', e.target.value)} />
              <span className="hint">{(form.seoTitle || form.title).length} / 60 знаков видно в выдаче</span>
            </div>
            <div className="field">
              <label htmlFor="p-sd">Описание для поисковиков</label>
              <textarea id="p-sd" className="input" rows={2} value={form.seoDescription} maxLength={300} placeholder={form.lead} onChange={(e) => set('seoDescription', e.target.value)} />
              <span className="hint">{(form.seoDescription || form.lead).length} / 160 знаков</span>
            </div>
          </section>

          <section className="panel stack">
            <h2 className="adm-h2">Публикация</h2>
            <div className="seg" role="group" aria-label="Статус">
              <button type="button" aria-pressed={form.status === 'draft'} onClick={() => set('status', 'draft')}>
                Черновик
              </button>
              <button type="button" aria-pressed={form.status === 'live'} onClick={() => set('status', 'live')}>
                Опубликовать
              </button>
            </div>
          </section>
          {!isNew && (
            <button type="button" className="link-btn danger adm-delete" onClick={remove}>
              <Icon name="trash" size={14} /> Удалить запись
            </button>
          )}
        </div>
        <aside className="adm-preview" aria-label="Предпросмотр">
          <span className="eyebrow">Карточка на странице «Акции и новости»</span>
          <div className="adm-preview-box" inert>
            <PostCard p={{ ...form, slug: slug || 'zapis', title: form.title || 'Заголовок' }} />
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

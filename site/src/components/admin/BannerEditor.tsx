'use client'

import { useRef } from 'react'
import { collectionState, type Banner } from '@/lib/cms'
import type { LinkTargets } from '@/lib/cms-links'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { newId, saveImage, setBanners, useBanners, useCollections } from '@/lib/client/cms'
import { BannerImage } from '../BannerStrip'
import { collectionHref } from '../collections'
import { confirmDialog } from '../ConfirmDialog'
import { Icon } from '../Icon'
import { toast } from '../Toaster'
import { useSortable } from './sortable'
import { Select } from '../Select'

const IMAGE_LIMIT = 8 * 1024 * 1024

/** Баннеры на главной: порядок, куда ведут, показывать или нет, свои картинки. Правки применяются сразу. */
export function BannerEditor({ defaults, targets }: { defaults: { id: string; title: string; link: string }[]; targets: LinkTargets }) {
  const list = useBanners(defaults)
  const collections = useCollections()
  const idx = useCatalogIndex()
  // Ссылка не из списка: товар — по названию, остальное — как есть
  const label = (href: string) => (href.startsWith('/product/') ? `Товар: ${idx?.get(href.slice(9))?.n ?? href.slice(9)}` : href)
  const file = useRef<HTMLInputElement>(null)

  const update = (id: string, patch: Partial<Banner>) => setBanners(list.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  const byId = new Map(list.map((b) => [b.id, b]))
  const sort = useSortable(
    list.map((b) => b.id),
    (ids) => setBanners(ids.flatMap((id) => byId.get(id) ?? [])),
  )
  const known = new Set([...targets.flatMap((g) => g.items.map((i) => i.href)), ...collections.map(collectionHref)])

  const upload = async (f: File | undefined) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast({ text: 'Нужна картинка: JPG, PNG или WebP', tone: 'error', key: 'cms' })
    if (f.size > IMAGE_LIMIT) return toast({ text: 'Картинка больше 8 МБ — уменьшите и загрузите снова', tone: 'error', key: 'cms' })
    try {
      const id = await saveImage(f)
      setBanners([{ id: newId('ban'), title: f.name.replace(/\.\w+$/, ''), link: '/catalog', img: { kind: 'file', file: id }, on: true }, ...list])
      toast({ text: 'Баннер добавлен первым. Укажите, куда он ведёт', key: 'cms' })
    } catch {
      toast({ text: 'Браузер не дал сохранить картинку', tone: 'error', key: 'cms' })
    }
  }

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Баннеры на главной</h1>
          <p>Акции и новинки — лента на главной, листается сама раз в 7 секунд, стрелками, точками и пальцем. Где она стоит на главной — в разделе «Главная страница». Порядок — перетаскиванием за ручку слева. Показ — переключателем у баннера. Картинка 1920×540, важное — ближе к центру: на телефоне края обрезаются. Правки сразу на сайте.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => file.current?.click()}>
          <Icon name="upload" size={15} /> Загрузить баннер
        </button>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ''))} />
      </div>

      <ul className={`adm-banners${sort.dragging ? ' is-sorting' : ''}`}>
        {list.map((b) => (
          <li key={b.id} className={b.on ? '' : 'off'} {...sort.row(b.id)}>
            <button type="button" className="adm-grip" {...sort.handle(b.id)}>
              <Icon name="grip" size={18} />
            </button>
            <span className="adm-banner-img">
              <BannerImage b={b} />
              {!b.on && <span className="chip">Скрыт</span>}
            </span>
            <span className="adm-banner-fields">
              <span className="field">
                <label htmlFor={`bt-${b.id}`}>Подпись</label>
                <input id={`bt-${b.id}`} className="input" value={b.title} maxLength={160} onChange={(e) => update(b.id, { title: e.target.value })} />
                <span className="hint">Для незрячих и поисковиков: что на картинке</span>
              </span>
              <span className="field">
                <label htmlFor={`bl-${b.id}`}>Ведёт на</label>
                <Select
                  id={`bl-${b.id}`}
                  value={b.link}
                  onChange={(link) => update(b.id, { link })}
                  options={[
                    ...(known.has(b.link) ? [] : [{ value: b.link, label: label(b.link), group: 'Сейчас' }]),
                    ...collections.map((c) => ({
                      value: collectionHref(c),
                      label: c.title,
                      hint: collectionState(c) === 'live' ? undefined : 'не на сайте',
                      group: 'Подборки',
                    })),
                    ...targets.flatMap((g) => g.items.map((t) => ({ value: t.href, label: t.label, group: g.group }))),
                  ]}
                />
              </span>
            </span>
            <span className="adm-banner-actions">
              <label className="adm-switch">
                <input type="checkbox" checked={b.on} onChange={(e) => update(b.id, { on: e.target.checked })} />
                <span>{b.on ? 'Показан' : 'Скрыт'}</span>
              </label>
              <span className="row">
                <button
                  type="button"
                  className="icon-btn-sm danger"
                  aria-label="Удалить баннер"
                  onClick={async () => {
                    if (await confirmDialog({ title: 'Удалить баннер?', text: 'Чтобы убрать на время, достаточно скрыть его.', ok: 'Удалить', danger: true })) {
                      setBanners(list.filter((x) => x.id !== b.id))
                    }
                  }}
                >
                  <Icon name="trash" size={14} />
                </button>
              </span>
            </span>
          </li>
        ))}
      </ul>
      {list.length === 0 && (
        <div className="panel empty">
          <h3>Баннеров нет</h3>
          <p className="muted">Лента на главной скрыта, пока не загрузите хотя бы один</p>
        </div>
      )}
    </>
  )
}

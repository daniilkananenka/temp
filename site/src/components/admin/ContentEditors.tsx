'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  BASE_COLOR,
  COD_LABEL,
  PAGE_HREF,
  SOCIAL_KINDS,
  SOCIAL_LABEL,
  TARIFF_KIND,
  type CodMode,
  type ColorOpt,
  type ContactGroup,
  type PageKey,
  type PageSection,
  type SocialKind,
  type Tariff,
  type TariffKind,
} from '@/lib/cms-content'
import type { IndexItem } from '@/lib/catalog'
import { searchIndex, useCatalogIndex } from '@/lib/client/catalog-index'
import { newId, setColors, setContacts, setPage, setStockOverrides, setTariffs, useColors, useContacts, usePage, useStockOverrides, useTariffs } from '@/lib/client/cms'
import { formatMoney } from '@/lib/pricing'
import { confirmDialog } from '../ConfirmDialog'
import { Icon } from '../Icon'
import { Select } from '../Select'
import { tariffPrice } from '../site/InfoPages'
import { NumField, Switch } from './fields'
import { useSortable } from './sortable'

const Head = ({ title, text, href }: { title: string; text: string; href?: string }) => (
  <div className="adm-head">
    <div>
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
    {href && (
      <a className="btn btn-ghost" href={href} target="_blank" rel="noopener">
        <Icon name="eye" size={15} /> Открыть на сайте
      </a>
    )}
  </div>
)

// ---------- Контакты ----------
export function ContactsEditor() {
  const c = useContacts()
  const set = (p: Partial<typeof c>) => setContacts({ ...c, ...p })
  const setGroup = (id: string, p: Partial<ContactGroup>) => set({ groups: c.groups.map((g) => (g.id === id ? { ...g, ...p } : g)) })
  const phones = c.groups.flatMap((g) => g.phones.map((p) => p.number))
  return (
    <>
      <Head title="Контакты" text="Страница «Контакты», телефон в шапке и кнопка «Позвонить» на телефоне, контакты и мессенджеры в подвале. Правки сразу на сайте." href="/contacts" />
      <div className="adm-form adm-narrow">
        <section className="panel stack">
          <h2 className="adm-h2">Главный номер</h2>
          <div className="field">
            <label htmlFor="c-main">В шапке сайта и на кнопке «Позвонить»</label>
            <input id="c-main" className="input mono" list="c-phones" value={c.mainPhone} onChange={(e) => set({ mainPhone: e.target.value })} />
            <datalist id="c-phones">
              {phones.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
            <span className="hint">Можно поставить единый номер, когда он появится</span>
          </div>
        </section>

        <section className="panel stack">
          <div className="adm-h2-row">
            <h2 className="adm-h2">Отделы</h2>
            <button type="button" className="link-btn" onClick={() => set({ groups: [...c.groups, { id: newId('g'), title: 'Новый отдел', phones: [], emails: [] }] })}>
              + отдел
            </button>
          </div>
          {c.groups.map((g) => (
            <div key={g.id} className="adm-sub stack">
              <div className="row">
                <input className="input" aria-label="Название отдела" value={g.title} onChange={(e) => setGroup(g.id, { title: e.target.value })} />
                <button type="button" className="icon-btn-sm danger" aria-label="Удалить отдел" onClick={async () => (await confirmDialog({ title: `Удалить «${g.title}»?`, ok: 'Удалить', danger: true })) && set({ groups: c.groups.filter((x) => x.id !== g.id) })}>
                  <Icon name="trash" size={14} />
                </button>
              </div>
              {g.phones.map((p, i) => (
                <div key={i} className="row">
                  <input className="input mono" aria-label="Телефон" value={p.number} placeholder="+375 29 000-00-00" onChange={(e) => setGroup(g.id, { phones: g.phones.map((x, k) => (k === i ? { ...x, number: e.target.value } : x)) })} />
                  <input className="input" aria-label="Подпись" value={p.note} placeholder="Имя, Viber" onChange={(e) => setGroup(g.id, { phones: g.phones.map((x, k) => (k === i ? { ...x, note: e.target.value } : x)) })} />
                  <button type="button" className="icon-btn-sm" aria-label="Убрать телефон" onClick={() => setGroup(g.id, { phones: g.phones.filter((_, k) => k !== i) })}>
                    <Icon name="close" size={13} />
                  </button>
                </div>
              ))}
              {g.emails.map((e, i) => (
                <div key={i} className="row">
                  <input className="input" type="email" aria-label="E-mail" value={e} onChange={(ev) => setGroup(g.id, { emails: g.emails.map((x, k) => (k === i ? ev.target.value : x)) })} />
                  <button type="button" className="icon-btn-sm" aria-label="Убрать почту" onClick={() => setGroup(g.id, { emails: g.emails.filter((_, k) => k !== i) })}>
                    <Icon name="close" size={13} />
                  </button>
                </div>
              ))}
              <span className="row small">
                <button type="button" className="link-btn" onClick={() => setGroup(g.id, { phones: [...g.phones, { number: '+375 ', note: '' }] })}>
                  + телефон
                </button>
                <button type="button" className="link-btn" onClick={() => setGroup(g.id, { emails: [...g.emails, '@amina.by'] })}>
                  + почта
                </button>
              </span>
            </div>
          ))}
        </section>

        <section className="panel stack">
          <h2 className="adm-h2">Склад, обращения, реквизиты</h2>
          <div className="field">
            <label htmlFor="c-addr">Адрес склада и самовывоза</label>
            <input id="c-addr" className="input" value={c.address} onChange={(e) => set({ address: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="c-hours">Часы работы</label>
            <input id="c-hours" className="input" value={c.hours} onChange={(e) => set({ hours: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="c-map">Ссылка на карту</label>
            <input id="c-map" className="input" value={c.mapUrl} placeholder="https://yandex.by/maps/…" onChange={(e) => set({ mapUrl: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="c-fb">Почта для вопросов, отзывов и претензий</label>
            <input id="c-fb" className="input" type="email" value={c.feedbackEmail} onChange={(e) => set({ feedbackEmail: e.target.value })} />
            <span className="hint">Показывается у формы «Написать нам». Возвраты на сайте не описываем — только эта почта</span>
          </div>
          <div className="field">
            <label htmlFor="c-legal">Реквизиты</label>
            <textarea id="c-legal" className="input" rows={5} value={c.legal} onChange={(e) => set({ legal: e.target.value })} />
          </div>
        </section>

        <section className="panel stack">
          <div className="adm-h2-row">
            <h2 className="adm-h2">Мессенджеры и соцсети</h2>
            <button type="button" className="link-btn" onClick={() => set({ socials: [...c.socials, { kind: 'whatsapp', url: 'https://wa.me/375' }] })}>
              + добавить
            </button>
          </div>
          <p className="small muted">Только в подвале и на странице контактов — чтобы не уводить покупателя с сайта до заказа</p>
          {c.socials.map((s, i) => (
            <div key={i} className="row">
              <Select
                aria-label="Сеть"
                value={s.kind}
                onChange={(v) => set({ socials: c.socials.map((x, k) => (k === i ? { ...x, kind: v as SocialKind } : x)) })}
                options={SOCIAL_KINDS.map((k) => ({ value: k, label: SOCIAL_LABEL[k] }))}
              />
              <input className="input" aria-label="Ссылка" value={s.url} onChange={(e) => set({ socials: c.socials.map((x, k) => (k === i ? { ...x, url: e.target.value } : x)) })} />
              <button type="button" className="icon-btn-sm" aria-label="Убрать" onClick={() => set({ socials: c.socials.filter((_, k) => k !== i) })}>
                <Icon name="close" size={13} />
              </button>
            </div>
          ))}
        </section>
      </div>
    </>
  )
}

// ---------- Тексты страниц ----------
const PAGE_LABEL: Record<PageKey, string> = { delivery: 'Доставка', payment: 'Оплата', how: 'Как сделать заказ' }

export function PagesEditor() {
  const [k, setK] = useState<PageKey>('delivery')
  const page = usePage(k)
  const set = (p: Partial<typeof page>) => setPage(k, { ...page, ...p })
  const setSection = (id: string, p: Partial<PageSection>) => set({ sections: page.sections.map((s) => (s.id === id ? { ...s, ...p } : s)) })
  const byId = new Map(page.sections.map((s) => [s.id, s]))
  const sort = useSortable(
    page.sections.map((s) => s.id),
    (ids) => set({ sections: ids.flatMap((id) => byId.get(id) ?? []) }),
  )
  return (
    <>
      <Head title="Тексты страниц" text="Доставка, оплата и «Как сделать заказ». Способы доставки с ценами берутся из раздела «Доставка» сами. Абзацы — через пустую строку, «- » в начале строки — пункт списка. Правки сразу на сайте." href={PAGE_HREF[k]} />
      <div className="seg adm-tabs" role="tablist">
        {(Object.keys(PAGE_LABEL) as PageKey[]).map((x) => (
          <button key={x} type="button" role="tab" aria-pressed={k === x} onClick={() => setK(x)}>
            {PAGE_LABEL[x]}
          </button>
        ))}
      </div>
      <div className="adm-form adm-narrow">
        <section className="panel stack">
          <div className="field">
            <label htmlFor="pg-title">Заголовок</label>
            <input id="pg-title" className="input" value={page.title} onChange={(e) => set({ title: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="pg-lead">Подзаголовок</label>
            <textarea id="pg-lead" className="input" rows={2} value={page.lead} onChange={(e) => set({ lead: e.target.value })} />
          </div>
        </section>
        <ul className={`adm-banners adm-sections${sort.dragging ? ' is-sorting' : ''}`}>
          {page.sections.map((s) => (
            <li key={s.id} {...sort.row(s.id)}>
              <button type="button" className="adm-grip" {...sort.handle(s.id)}>
                <Icon name="grip" size={18} />
              </button>
              <span className="stack" style={{ gap: 8 }}>
                <input className="input" aria-label="Заголовок блока" value={s.title} onChange={(e) => setSection(s.id, { title: e.target.value })} />
                <textarea className="input" aria-label="Текст блока" rows={5} value={s.text} onChange={(e) => setSection(s.id, { text: e.target.value })} />
              </span>
              <button type="button" className="icon-btn-sm danger" aria-label="Удалить блок" onClick={async () => (await confirmDialog({ title: 'Удалить блок?', ok: 'Удалить', danger: true })) && set({ sections: page.sections.filter((x) => x.id !== s.id) })}>
                <Icon name="trash" size={14} />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn-ghost" onClick={() => set({ sections: [...page.sections, { id: newId('s'), title: k === 'how' ? 'Новый шаг' : 'Новый блок', text: '' }] })}>
          <Icon name="plus" size={14} /> {k === 'how' ? 'Добавить шаг' : 'Добавить блок'}
        </button>
      </div>
    </>
  )
}

// ---------- Доставка ----------
export function TariffsEditor() {
  const list = useTariffs()
  const update = (id: string, p: Partial<Tariff>) => setTariffs(list.map((t) => (t.id === id ? { ...t, ...p } : t)))
  const byId = new Map(list.map((t) => [t.id, t]))
  const sort = useSortable(
    list.map((t) => t.id),
    (ids) => setTariffs(ids.flatMap((id) => byId.get(id) ?? [])),
  )
  return (
    <>
      <Head
        title="Доставка"
        text="Способы получения и тарифы. Сайт сам считает стоимость по весу заказа при оформлении и скрывает способ, если заказ тяжелее или меньше минимума. Доставка в счёт за товар не входит: «за наш счёт» — бесплатно, иначе клиент платит перевозчику при получении. Тарифы в демо — примерные, ждём условия от Павла."
        href="/info/delivery"
      />
      <ul className={`adm-banners adm-tariffs${sort.dragging ? ' is-sorting' : ''}`}>
        {list.map((t) => (
          <li key={t.id} className={t.on ? '' : 'off'} {...sort.row(t.id)}>
            <button type="button" className="adm-grip" {...sort.handle(t.id)}>
              <Icon name="grip" size={18} />
            </button>
            <span className="stack" style={{ gap: 10 }}>
              <span className="form-grid">
                <span className="field">
                  <label htmlFor={`tt-${t.id}`}>Название</label>
                  <input id={`tt-${t.id}`} className="input" value={t.title} onChange={(e) => update(t.id, { title: e.target.value })} />
                </span>
                <span className="field">
                  <label htmlFor={`tk-${t.id}`}>Вид</label>
                  <Select id={`tk-${t.id}`} value={t.kind} onChange={(v) => update(t.id, { kind: v as TariffKind, ...(v === 'pickup' ? { payer: 'us' as const } : {}) })} options={(Object.keys(TARIFF_KIND) as TariffKind[]).map((k) => ({ value: k, label: TARIFF_KIND[k] }))} />
                </span>
                <span className="field full">
                  <label htmlFor={`tn-${t.id}`}>Описание</label>
                  <input id={`tn-${t.id}`} className="input" value={t.note} onChange={(e) => update(t.id, { note: e.target.value })} />
                </span>
                <span className="field">
                  <label htmlFor={`td-${t.id}`}>Срок</label>
                  <input id={`td-${t.id}`} className="input" value={t.days} placeholder="1–2 дня" onChange={(e) => update(t.id, { days: e.target.value })} />
                </span>
                {t.kind !== 'pickup' && (
                  <span className="field">
                    <label htmlFor={`tp-${t.id}`}>Кто платит за доставку</label>
                    <Select id={`tp-${t.id}`} value={t.payer} onChange={(v) => update(t.id, { payer: v as Tariff['payer'] })} options={[{ value: 'us', label: 'Мы — бесплатно для клиента' }, { value: 'client', label: 'Клиент — перевозчику при получении' }]} />
                  </span>
                )}
              </span>
              {t.kind !== 'pickup' && (
                <span className="adm-nums">
                  {t.payer === 'client' && (
                    <>
                      <NumField id={`tb-${t.id}`} label="Цена" suffix="р." value={t.base} onChange={(v) => update(t.id, { base: v })} />
                      <NumField id={`tg-${t.id}`} label="За кг" suffix="р." value={t.perKg} onChange={(v) => update(t.id, { perKg: v })} />
                      <NumField id={`tk2-${t.id}`} label="За км от склада" suffix="р." value={t.perKm} onChange={(v) => update(t.id, { perKm: v })} hint="0 — цена не зависит от адреса" />
                      <NumField id={`tf-${t.id}`} label="Бесплатно от" suffix="р." value={t.freeFrom} onChange={(v) => update(t.id, { freeFrom: v })} hint="0 — никогда" />
                    </>
                  )}
                  <NumField id={`tm-${t.id}`} label="Заказ от" suffix="р." value={t.minSum} onChange={(v) => update(t.id, { minSum: v })} hint="0 — без минимума" />
                  <NumField id={`tw-${t.id}`} label="Вес до" suffix="кг" value={t.maxKg} onChange={(v) => update(t.id, { maxKg: v })} hint="0 — без ограничения" />
                </span>
              )}
              {t.kind !== 'pickup' && (
                <div className="field">
                  <span className="label">Оплата при получении</span>
                  <Select value={t.cod} onChange={(v) => update(t.id, { cod: v as CodMode })} options={(Object.keys(COD_LABEL) as CodMode[]).map((k) => ({ value: k, label: COD_LABEL[k] }))} />
                  {t.cod === 'only' && <span className="tiny dim">Организациям способ недоступен: они платят по счёту</span>}
                </div>
              )}
              <span className="tiny dim">
                На сайте: {tariffPrice(t)} · пример: 40 кг{t.perKm ? ', Минск (≈ 275 км)' : ''} → {t.kind === 'pickup' || t.payer === 'us' ? 'бесплатно' : formatMoney(t.base + t.perKg * 40 + t.perKm * 275)}
              </span>
            </span>
            <span className="adm-banner-actions">
              <Switch on={t.on} onChange={(on) => update(t.id, { on })} labels={['Включён', 'Выключен']} />
              <button type="button" className="icon-btn-sm danger" aria-label="Удалить способ" onClick={async () => (await confirmDialog({ title: `Удалить «${t.title}»?`, text: 'Чтобы убрать на время, достаточно выключить.', ok: 'Удалить', danger: true })) && setTariffs(list.filter((x) => x.id !== t.id))}>
                <Icon name="trash" size={14} />
              </button>
            </span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="btn btn-ghost"
        style={{ marginTop: 12 }}
        onClick={() => setTariffs([...list, { id: newId('t'), kind: 'carrier', title: 'Новый способ', note: '', days: '', base: 10, perKg: 0.3, freeFrom: 0, minSum: 0, maxKg: 0, payer: 'client', cod: 'no', on: false, perKm: 0 }])}
      >
        <Icon name="plus" size={14} /> Добавить способ
      </button>
    </>
  )
}

// ---------- Цвета ----------
/**
 * Цвет — свойство товара: у товара отметка «выпускается в цвете» и свои цвета из палитры.
 * Палитра — готовый набор: отмеченный товар получает его целиком, лишние цвета можно снять у конкретного товара.
 */
export function ColorsEditor() {
  const c = useColors()
  const idx = useCatalogIndex()
  const [q, setQ] = useState('')
  const [only, setOnly] = useState(true)
  const set = (p: Partial<typeof c>) => setColors({ ...c, ...p })
  const setColor = (id: string, p: Partial<ColorOpt>) => set({ colors: c.colors.map((x) => (x.id === id ? { ...x, ...p } : x)) })
  const palette = c.colors.filter((x) => x.on && x.id !== BASE_COLOR)
  const all = palette.map((x) => x.id)
  /** Цвета товара (без базового): правка CMS или весь набор, если товар в цвете по каталогу */
  const idsOf = (i: IndexItem) => c.products[i.s] ?? (i.cl ? all : [])
  const save = (i: IndexItem, ids: string[]) => {
    const products = { ...c.products }
    const same = ids.length === all.length && all.every((x) => ids.includes(x))
    // Совпало с каталогом — правку не храним
    if ((i.cl && same) || (!i.cl && !ids.length)) delete products[i.s]
    else products[i.s] = ids
    set({ products })
  }
  const items = useMemo(() => {
    if (!idx) return []
    const list = q.trim().length >= 2 ? searchIndex(idx, q, 80) : [...idx.values()]
    const colored = (i: IndexItem) => (c.products[i.s] ?? (i.cl ? all : [])).length > 0
    return (only && q.trim().length < 2 ? list.filter(colored) : list).slice(0, 200)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, q, only, c])
  const count = idx ? [...idx.values()].filter((i) => idsOf(i).length > 0).length : 0

  return (
    <>
      <Head title="Цвета горшков" text="Цвет — свойство товара: у каждого товара отметка «выпускается в цвете». Чёрный — базовый, всегда в наличии и без наценки. Цветной вариант дороже на наценку; от паллеты — в производство, меньше паллеты — менеджер проверяет остатки, и счёт не выставляется сам. В счёт идёт наименование по сертификату — без цвета." href="/catalog/gorshki-litye" />
      <div className="adm-form">
        <div className="adm-cols">
          <section className="panel stack">
            <div className="adm-h2-row">
              <h2 className="adm-h2">Выбор цвета на сайте</h2>
              <Switch on={c.on} onChange={(on) => set({ on })} labels={['Включён', 'Выключен']} />
            </div>
            <NumField id="col-markup" label="Наценка за цвет" suffix="%" value={c.markup} onChange={(markup) => set({ markup })} />
            <p className="tiny dim">Товаров в цвете: {count}. Отмечаются ниже, в списке товаров</p>
          </section>
          <section className="panel stack">
            <div className="adm-h2-row">
              <h2 className="adm-h2">Палитра · {c.colors.filter((x) => x.on).length}</h2>
              <button type="button" className="link-btn" onClick={() => set({ colors: [...c.colors, { id: newId('c').slice(0, 20), name: 'Новый цвет', hex: '#888888', on: true }] })}>
                + цвет
              </button>
            </div>
            <p className="tiny dim">Готовый набор: товар, отмеченный «в цвете», получает все включённые цвета</p>
            {c.colors.map((x) => (
              <div key={x.id} className={`row adm-color${x.on ? '' : ' off'}`}>
                <input type="color" aria-label={`Цвет ${x.name}`} value={x.hex} onChange={(e) => setColor(x.id, { hex: e.target.value })} disabled={x.id === BASE_COLOR} />
                <input className="input" aria-label="Название цвета" value={x.name} onChange={(e) => setColor(x.id, { name: e.target.value })} />
                {x.id === BASE_COLOR ? (
                  <span className="tiny dim">базовый</span>
                ) : (
                  <>
                    <Switch on={x.on} onChange={(on) => setColor(x.id, { on })} labels={['Есть', 'Нет']} />
                    <button type="button" className="icon-btn-sm danger" aria-label="Удалить цвет" onClick={() => set({ colors: c.colors.filter((y) => y.id !== x.id) })}>
                      <Icon name="trash" size={14} />
                    </button>
                  </>
                )}
              </div>
            ))}
          </section>
        </div>

        <section className="panel stack">
          <div className="adm-h2-row">
            <h2 className="adm-h2">Товары в цвете</h2>
          </div>
          <div className="adm-picker-bar">
            <div className="adm-search">
              <Icon name="search" size={15} />
              <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Найти товар: название или артикул" aria-label="Найти товар" />
            </div>
            <label className="check small">
              <input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Только в цвете · {count}
            </label>
          </div>
          {!idx ? (
            <div className="skeleton" style={{ height: 300 }} />
          ) : (
            <ul className="adm-stock adm-colored">
              {items.map((i) => {
                const ids = idsOf(i)
                const on = ids.length > 0
                return (
                  <li key={i.s}>
                    {i.i ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/img/p/${i.i}-240.webp`} alt="" width={44} height={44} loading="lazy" />
                    ) : (
                      <span className="adm-stock-ph" />
                    )}
                    <span className="adm-row-main">
                      <Link href={`/product/${i.s}`} target="_blank" className="small">
                        {i.n}
                      </Link>
                      <span className="tiny dim">
                        {i.k ? `${i.k} · ` : ''}по каталогу {i.cl ? 'в цвете' : 'только чёрный'}
                        {c.products[i.s] && ' · изменено вручную'}
                      </span>
                      {on && (
                        <span className="adm-swatches" role="group" aria-label={`Цвета: ${i.n}`}>
                          {palette.map((x) => (
                            <button key={x.id} type="button" title={x.name} aria-label={x.name} aria-pressed={ids.includes(x.id)} style={{ background: x.hex }} onClick={() => save(i, ids.includes(x.id) ? ids.filter((y) => y !== x.id) : [...ids, x.id])} />
                          ))}
                        </span>
                      )}
                    </span>
                    <Switch on={on} onChange={(v) => save(i, v ? all : [])} labels={['В цвете', 'Только чёрный']} />
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

// ---------- Наличие ----------
export function StockEditor() {
  const idx = useCatalogIndex()
  const marks = useStockOverrides()
  const [q, setQ] = useState('')
  const [only, setOnly] = useState(false)
  const items = useMemo(() => {
    if (!idx) return []
    if (q.trim().length >= 2) return searchIndex(idx, q, 60)
    const all = [...idx.values()]
    return (only ? all.filter((i) => marks[i.s]) : all.filter((i) => marks[i.s]).concat(all.filter((i) => !marks[i.s]).slice(0, 30))).slice(0, 200)
  }, [idx, q, only, marks])
  const mark = (s: string, v: 'in' | 'order' | null) => {
    const next = { ...marks }
    if (v) next[s] = v
    else delete next[s]
    setStockOverrides(next)
  }
  const manual = Object.keys(marks).length
  return (
    <>
      <Head title="Наличие" text="Остатки на сайте не показываем — только «В наличии» или «Под заказ». По умолчанию своё производство в наличии, сопутствующие товары под заказ. Здесь можно отметить отдельный товар вручную. Позиции «под заказ» менеджер проверяет до выставления счёта." />
      <div className="adm-picker-bar" style={{ marginBottom: 12 }}>
        <div className="adm-search">
          <Icon name="search" size={15} />
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Найти товар: название или артикул" aria-label="Найти товар" />
        </div>
        <label className="check small">
          <input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Только отмеченные вручную · {manual}
        </label>
      </div>
      {!idx ? (
        <div className="skeleton" style={{ height: 300 }} />
      ) : (
        <ul className="adm-stock">
          {items.map((i) => {
            const st = marks[i.s] ?? i.sk
            return (
              <li key={i.s}>
                {i.i ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/img/p/${i.i}-240.webp`} alt="" width={44} height={44} loading="lazy" />
                ) : (
                  <span className="adm-stock-ph" />
                )}
                <span className="adm-row-main">
                  <Link href={`/product/${i.s}`} target="_blank" className="small">
                    {i.n}
                  </Link>
                  <span className="tiny dim">
                    {i.k ? `${i.k} · ` : ''}
                    {i.o ? 'своё производство' : 'сопутствующий'} · по правилу {i.sk === 'in' ? 'в наличии' : 'под заказ'}
                    {marks[i.s] && ' · отмечено вручную'}
                  </span>
                </span>
                <div className="seg seg-sm" role="group" aria-label={`Наличие: ${i.n}`}>
                  <button type="button" aria-pressed={st === 'in'} onClick={() => mark(i.s, i.sk === 'in' ? null : 'in')}>
                    В наличии
                  </button>
                  <button type="button" aria-pressed={st === 'order'} onClick={() => mark(i.s, i.sk === 'order' ? null : 'order')}>
                    Под заказ
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

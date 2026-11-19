'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { egrAddress, egrByName, egrByTaxId, type EgrEntry } from '@/lib/client/egr'
import { useDB } from '@/lib/client/db'
import { companyTitle, validTaxId, type Company } from '@/lib/model'
import { DEMO_PICKS, findInRegistry, type RegistryEntry } from '@/lib/registry'
import { SITE } from '@/lib/site'
import { Icon } from './Icon'

/**
 * Организация для заказа одним полем: УНП или часть названия. Ищем в ЕГР (lib/client/egr.ts) и подставляем
 * название и юр. адрес — ничего не вводят вручную. Занятую (уже добавлена на сайт другим покупателем)
 * и исключённую из ЕГР выбрать нельзя — так и пишем. Своя организация (уже в кабинете) — предлагаем оформить на неё.
 * mode: 'order' — в оформлении заказа, 'add' — добавление организации в кабинете (там у занятой можно запросить доступ: takenAction).
 */
export function CompanyLookup({ mine, value, onChange, onMine, invalid, mode = 'order', takenAction }: { mine: Company[]; value: RegistryEntry | null; onChange: (v: RegistryEntry | null) => void; onMine: (id: string) => void; invalid?: boolean; mode?: 'order' | 'add'; takenAction?: (taxId: string) => ReactNode }) {
  const add = mode === 'add'
  /** «Нельзя» — для заказа и для добавления в кабинет звучит по-разному */
  const cant = add ? 'добавить её нельзя' : 'оформить на неё нельзя'
  const companies = useDB().companies
  const [q, setQ] = useState('')
  // Ответ ЕГР на текущий запрос: по УНП — одна организация или null, по названию — список
  const [byId, setById] = useState<{ q: string; source: 'egr' | 'demo'; e: EgrEntry | null } | null>(null)
  const [byName, setByName] = useState<{ q: string; source: 'egr' | 'demo'; list: EgrEntry[] } | null>(null)

  const t = q.trim()
  const digits = /^\d+$/.test(t)
  const exact = digits && validTaxId(t) ? t : ''
  const nameQ = !digits && t.length >= 2 ? t : ''

  /** Своя — уже в кабинете; занята — на сайте у другого покупателя (в демо — и организации демо-кабинета) */
  const statusOf = (id: string): { mine: Company; taken?: never } | { taken: Pick<Company, 'form' | 'name'>; mine?: never } | null => {
    const c = companies.find((x) => x.taxId === id)
    if (c) return mine.some((m) => m.id === c.id) ? { mine: c } : { taken: c }
    const r = findInRegistry(id)
    return r?.onSite ? { taken: r } : null
  }
  const st = exact ? statusOf(exact) : null

  // Полный УНП: свободный — сразу в ЕГР и подставляем найденную действующую организацию
  useEffect(() => {
    if (!exact || st) return
    let alive = true
    void egrByTaxId(exact).then((r) => {
      if (!alive) return
      setById({ q: exact, source: r.source, e: r.data })
      if (r.data?.active) onChange(r.data)
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exact, !!st])

  // Название: ждём паузу в наборе, потом ЕГР
  useEffect(() => {
    if (!nameQ) return
    let alive = true
    const timer = setTimeout(() => {
      void egrByName(nameQ).then((r) => alive && setByName({ q: nameQ, source: r.source, list: r.data }))
    }, 350)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [nameQ])

  // К ответу ЕГР по названию добавляем организации, уже добавленные на сайт: их видно с пометкой «занята»
  const hits = useMemo(() => {
    if (!byName || byName.q !== nameQ) return null
    const n = nameQ.toLowerCase()
    const seen = new Set(byName.list.map((e) => e.taxId))
    const onSite: EgrEntry[] = companies.filter((c) => !seen.has(c.taxId) && `${c.form} ${c.name}`.toLowerCase().includes(n)).map((c) => ({ taxId: c.taxId, form: c.form, name: c.name, address: c.address, active: true }))
    return [...byName.list, ...onSite].slice(0, 8)
  }, [byName, nameQ, companies])

  if (value) {
    return (
      <div className="lookup-picked reveal">
        <Icon name="check" size={18} />
        <span>
          <b>{companyTitle(value)}</b>
          <span className="tiny muted block">
            {SITE.taxIdLabel} {value.taxId}
            {value.address && ` · ${value.address}`}
          </span>
        </span>
        <button type="button" className="link-btn small" onClick={() => (onChange(null), setQ(''), setById(null))}>
          Изменить
        </button>
      </div>
    )
  }

  const idDone = byId && byId.q === exact ? byId : null
  const pick = async (e: EgrEntry) => {
    const s = statusOf(e.taxId)
    if (s?.mine) return onMine(s.mine.id)
    if (s || !e.active) return
    onChange(e.address ? e : { ...e, address: await egrAddress(e.taxId) })
  }
  const demoHint = <span className="tiny dim block lookup-demo-hint">Это демо: ищем только по тестовому списку. Очистите поле крестиком — список появится под ним</span>

  return (
    <div className="lookup">
      <div className="field">
        <label htmlFor="co-q">{SITE.taxIdLabel} или название организации</label>
        {/* Крестик — очистить поле одним нажатием (и вернуться к тестовому списку в демо) */}
        <div className="input-clear">
          <input className="input" id="co-q" value={q} autoComplete="off" placeholder="190000000 или «Зелёный питомник»" aria-invalid={invalid ? true : undefined} onChange={(e) => setQ(e.target.value)} />
          {q && (
            <button type="button" className="input-clear-btn" aria-label="Очистить поле" onClick={() => (setQ(''), setById(null), document.getElementById('co-q')?.focus())}>
              <Icon name="close" size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Демо: тестовые организации одним нажатием — свободные разных форм, ликвидированная и уже занятая */}
      {!t && (
        <div className="lookup-demo">
          <span className="tiny dim">Демо — тестовые организации:</span>
          <div className="lookup-demo-list">
            {DEMO_PICKS.map((id) => {
              const r = findInRegistry(id)
              if (!r) return null
              return (
                <button key={id} type="button" className="chip chip-btn" onClick={() => setQ(id)}>
                  {companyTitle(r)} <span className="mono dim">{id}</span>
                  {r.state ? <span className="bad"> · ликвидирована</span> : r.onSite ? <span className="dim"> · уже на сайте</span> : null}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {digits && !exact && <p className="tiny dim">{SITE.taxIdLabel} — {SITE.taxIdLengths.join(' или ')} цифр</p>}

      {exact && !st && !idDone && (
        <p className="tiny dim lookup-wait">
          <span className="spinner sm" aria-hidden="true" /> Проверяем {SITE.taxIdLabel} в ЕГР…
        </p>
      )}

      {st &&
        (st.mine ? (
          <div className="alert alert-info action-alert reveal">
            <Icon name="building" size={18} />
            <div>
              <b>{companyTitle(st.mine)} уже в вашем кабинете</b>
            </div>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => onMine(st.mine.id)}>
              {add ? 'Открыть' : 'Оформить на неё'}
            </button>
          </div>
        ) : (
          <div className="alert alert-error reveal" role="alert">
            <b>{companyTitle(st.taken)} уже зарегистрирована на сайте.</b> {add ? 'Второй раз её не добавить: организацию уже добавил другой покупатель' : 'Оформить заказ на неё нельзя: организацию добавил другой покупатель'}
            {takenAction?.(exact)}
          </div>
        ))}

      {idDone && !idDone.e && (
        <div className="alert alert-error reveal" role="alert">
          <b>
            {SITE.taxIdLabel} {exact} не найден в ЕГР.
          </b>{' '}
          Проверьте номер — он есть в свидетельстве о регистрации и в счетах вашей организации
          {idDone.source === 'demo' && demoHint}
        </div>
      )}
      {idDone?.e && !idDone.e.active && (
        <div className="alert alert-error reveal" role="alert">
          <b>{companyTitle(idDone.e)}</b> — {idDone.e.state?.toLowerCase() ?? 'не действует'} по данным ЕГР. {add ? 'Добавить её нельзя' : 'Оформить заказ на неё нельзя'}
        </div>
      )}

      {nameQ &&
        (!hits ? (
          <p className="tiny dim lookup-wait">
            <span className="spinner sm" aria-hidden="true" /> Ищем в ЕГР…
          </p>
        ) : (
          <ul className="lookup-hits reveal">
            {hits.length === 0 && (
              <li className="tiny dim">
                Ничего не нашли. Попробуйте точнее или по {SITE.taxIdLabel}
                {byName?.source === 'demo' && demoHint}
              </li>
            )}
            {hits.map((e) => {
              const s = statusOf(e.taxId)
              const own = !!s?.mine
              const off = !!s?.taken || !e.active
              return (
                <li key={e.taxId}>
                  <button type="button" disabled={off} onClick={() => void pick(e)}>
                    <b>{companyTitle(e)}</b>
                    <span className="tiny muted">
                      {SITE.taxIdLabel} {e.taxId}
                      {e.address && ` · ${e.address}`}
                    </span>
                    {s ? (
                      <span className={`tiny ${own ? 'good' : 'bad'}`}>{own ? 'Уже в вашем кабинете' : `Уже зарегистрирована на сайте — ${cant}`}</span>
                    ) : (
                      !e.active && <span className="tiny bad">{e.state ?? 'Не действует'} — {add ? 'добавить нельзя' : 'оформить нельзя'}</span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        ))}
    </div>
  )
}

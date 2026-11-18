'use client'

import { useState } from 'react'
import { validTaxId, type Company } from '@/lib/model'
import { SITE } from '@/lib/site'
import type { CompanyInput } from '@/lib/client/db'
import { Icon } from '../Icon'
import { Select } from '../Select'

/** Реквизиты белорусского юрлица: УНП, юридический адрес, банк. */
export function CompanyForm({ initial, submitLabel, onSubmit, withDelivery }: { initial?: Company; submitLabel: string; onSubmit: (v: CompanyInput) => void; withDelivery?: boolean }) {
  const r = SITE
  // Сохранённая форма могла остаться от старых данных — показываем её, только если она есть в списке
  const [form, setForm] = useState(initial && r.forms.includes(initial.form) ? initial.form : r.forms[0])
  const [error, setError] = useState('')
  const isIp = form === 'ИП'
  // Адреса доставки — списком, как в карточке организации: сразу несколько (питомник, склад…)
  const [addrs, setAddrs] = useState([{ k: 1, label: '', address: '' }])
  const setAddr = (k: number, p: Partial<{ label: string; address: string }>) => setAddrs((list) => list.map((a) => (a.k === k ? { ...a, ...p } : a)))
  const addAddr = () => setAddrs((list) => [...list, { k: Math.max(0, ...list.map((a) => a.k)) + 1, label: '', address: '' }])

  const fillExample = (el: HTMLFormElement) => {
    const ex: Record<string, string> = { name: 'Новый сад', taxId: '193476520', address: '220030, г. Минск, ул. Тимирязева, 10', bankAccount: 'BY12 BAPB 3012 1234 5678 9000 0000', bankName: 'ОАО «Белагропромбанк»', bic: 'BAPBBY2X' }
    setAddrs([
      { k: 1, label: 'Питомник', address: 'Минский р-н, д. Ратомка, ул. Садовая, 4' },
      { k: 2, label: 'Склад', address: 'г. Минск, ул. Промышленная, 12' },
    ])
    for (const [k, v] of Object.entries(ex)) {
      const input = el.elements.namedItem(k) as HTMLInputElement | null
      if (input) input.value = v
    }
  }

  return (
    <form
      className="stack reveal"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        const v = (k: string) => String(f.get(k) ?? '').trim()
        if (!v('name')) return setError(isIp ? 'Укажите ФИО предпринимателя' : 'Укажите название организации')
        if (!validTaxId(v('taxId'))) return setError(`${r.taxIdLabel}: ${r.taxIdLengths.join(' или ')} цифр`)
        if (!v('address')) return setError('Укажите юридический адрес')
        setError('')
        onSubmit({ form, name: v('name'), taxId: v('taxId'), address: v('address'), bankAccount: v('bankAccount'), bankName: v('bankName'), bic: v('bic'), deliveries: withDelivery ? addrs.filter((a) => a.address.trim()) : undefined })
      }}
    >
      <div className="form-grid">
        <div className="field">
          <label htmlFor="cf-form">Форма</label>
          <Select id="cf-form" value={form} onChange={setForm} options={r.forms.map((x) => ({ value: x, label: x }))} />
        </div>
        <div className="field">
          <label htmlFor="cf-tax">{r.taxIdLabel}</label>
          <input className="input mono" id="cf-tax" name="taxId" inputMode="numeric" defaultValue={initial?.taxId} placeholder={'0'.repeat(r.taxIdLengths[0])} required />
        </div>
        <div className="field full">
          <label htmlFor="cf-name">{isIp ? 'ФИО предпринимателя' : 'Название без кавычек'}</label>
          <input className="input" id="cf-name" name="name" defaultValue={initial?.name} placeholder={isIp ? 'Иванов Иван Иванович' : 'Зелёный питомник'} required />
        </div>
        <div className="field full">
          <label htmlFor="cf-addr">Юридический адрес</label>
          <input className="input" id="cf-addr" name="address" defaultValue={initial?.address} required />
        </div>
        <div className="field">
          <label htmlFor="cf-acc">Расчётный счёт (IBAN)</label>
          <input className="input mono" id="cf-acc" name="bankAccount" defaultValue={initial?.bankAccount} />
        </div>
        <div className="field">
          <label htmlFor="cf-bic">БИК</label>
          <input className="input mono" id="cf-bic" name="bic" defaultValue={initial?.bic} />
        </div>
        <div className="field full">
          <label htmlFor="cf-bank">Банк</label>
          <input className="input" id="cf-bank" name="bankName" defaultValue={initial?.bankName} />
        </div>
      </div>
      {withDelivery && (
        <fieldset className="addr-edit">
          <legend className="h3">
            Адреса доставки <span className="tiny dim">— необязательно</span>
          </legend>
          <p className="tiny dim">Куда возить заказы. Можно добавить несколько и выбирать при оформлении; без адреса — самовывоз со склада или адрес в самом заказе</p>
          {addrs.map((a, i) => (
            <div key={a.k} className="addr-row">
              <Icon name="pin" size={15} />
              <input className="input" aria-label={`Название адреса ${i + 1}`} value={a.label} onChange={(e) => setAddr(a.k, { label: e.target.value })} placeholder={i ? 'Склад, магазин…' : 'Питомник, склад…'} />
              <input className="input" aria-label={`Адрес ${i + 1}`} value={a.address} onChange={(e) => setAddr(a.k, { address: e.target.value })} placeholder="Район, населённый пункт, улица, дом" />
              <button type="button" className="icon-btn-sm" aria-label={`Убрать адрес ${i + 1}`} onClick={() => setAddrs((list) => (list.length > 1 ? list.filter((x) => x.k !== a.k) : [{ k: a.k + 1, label: '', address: '' }]))}>
                <Icon name="trash" size={14} />
              </button>
            </div>
          ))}
          <button type="button" className="link-btn" onClick={addAddr}>
            + Добавить ещё адрес
          </button>
        </fieldset>
      )}
      {error && <div className="alert alert-error">{error}</div>}
      <div className="row">
        <button className="btn btn-primary btn-lg">{submitLabel}</button>
        {!initial && (
          <button type="button" className="link-btn" onClick={(e) => fillExample(e.currentTarget.form!)}>
            Заполнить примером
          </button>
        )}
      </div>
    </form>
  )
}

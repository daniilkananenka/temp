'use client'

import React, { useState } from 'react'
import { validTaxId, type Company } from '@/lib/model'
import { SITE } from '@/lib/site'
import type { CompanyInput } from '@/lib/client/db'

/** Реквизиты белорусского юрлица: УНП, юридический адрес, банк. */
export function CompanyForm({ initial, submitLabel, onSubmit, withDelivery }: { initial?: Company; submitLabel: string; onSubmit: (v: CompanyInput) => void; withDelivery?: boolean }) {
  const r = SITE
  // Сохранённая форма могла остаться от старых данных — показываем её, только если она есть в списке
  const [form, setForm] = useState(initial && r.forms.includes(initial.form) ? initial.form : r.forms[0])
  const [error, setError] = useState('')
  const isIp = form === 'ИП'

  const fillExample = (el: HTMLFormElement) => {
    const ex: Record<string, string> = { name: 'Новый сад', taxId: '192345678', address: '220030, г. Минск, ул. Тимирязева, 10', bankAccount: 'BY12 BAPB 3012 1234 5678 9000 0000', bankName: 'ОАО «Белагропромбанк»', bic: 'BAPBBY2X', delivery: 'Минский р-н, д. Ратомка, 4' }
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
        onSubmit({ form, name: v('name'), taxId: v('taxId'), address: v('address'), bankAccount: v('bankAccount'), bankName: v('bankName'), bic: v('bic'), delivery: v('delivery') })
      }}
    >
      <div className="form-grid">
        <div className="field">
          <label htmlFor="cf-form">Форма</label>
          <select className="input" id="cf-form" value={form} onChange={(e) => setForm(e.target.value)}>
            {r.forms.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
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
        {withDelivery && (
          <div className="field full">
            <label htmlFor="cf-del">Адрес доставки</label>
            <input className="input" id="cf-del" name="delivery" placeholder="Можно добавить позже или выбрать самовывоз" />
          </div>
        )}
      </div>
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

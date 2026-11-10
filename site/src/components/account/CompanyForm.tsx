'use client'

import React, { useState } from 'react'
import { validTaxId, type Company } from '@/lib/model'
import { REGION_LIST, REGIONS, type RegionCode } from '@/lib/regions'
import type { CompanyInput } from '@/lib/client/db'

/** Реквизиты юрлица. Набор полей зависит от страны: УНП (BY), ИНН/КПП (RU), БИН (KZ). */
export function CompanyForm({ initial, defaultCountry, submitLabel, onSubmit, withDelivery }: { initial?: Company; defaultCountry: RegionCode; submitLabel: string; onSubmit: (v: CompanyInput) => void; withDelivery?: boolean }) {
  const [country, setCountry] = useState<RegionCode>(initial?.country ?? defaultCountry)
  const [form, setForm] = useState(initial?.form ?? REGIONS[defaultCountry].forms[0])
  const [error, setError] = useState('')
  const r = REGIONS[country]
  const isIp = form === 'ИП'

  const fillExample = (el: HTMLFormElement) => {
    const ex: Record<RegionCode, Record<string, string>> = {
      by: { name: 'Новый сад', taxId: '192345678', address: '220030, г. Минск, ул. Примерная, 10', bankAccount: 'BY12 DEMO 3012 1234 5678 9000 0000', bankName: 'ОАО «Демо-банк»', bic: 'DEMOBY2X', delivery: 'Минский р-н, д. Тестовая, 4' },
      ru: { name: 'Агротепличный комплекс', taxId: '5001234567', kpp: '500101001', address: '142100, Московская обл., г. Подольск, ул. Тестовая, 1', bankAccount: '40702810000000000001', bankName: 'ПАО «Демо-банк»', bic: '044525000', delivery: 'Московская обл., г. Подольск, ул. Тестовая, 1' },
      kz: { name: 'Green Steppe', taxId: '230440012345', address: 'г. Алматы, ул. Тестовая, 5', bankAccount: 'KZ00 000D EMO0 0000 0001', bankName: 'АО «Демо-банк»', bic: 'DEMOKZKA', delivery: 'г. Алматы, ул. Тестовая, 5' },
    }
    for (const [k, v] of Object.entries(ex[country])) {
      const input = el.elements.namedItem(k) as HTMLInputElement | null
      if (input) input.value = v
    }
  }

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        const v = (k: string) => String(f.get(k) ?? '').trim()
        if (!v('name')) return setError(isIp ? 'Укажите ФИО предпринимателя' : 'Укажите название организации')
        if (!validTaxId(country, v('taxId'))) return setError(`${r.taxIdLabel}: ${r.taxIdLengths.join(' или ')} цифр`)
        if (!v('address')) return setError('Укажите юридический адрес')
        setError('')
        onSubmit({ country, form, name: v('name'), taxId: v('taxId'), kpp: v('kpp'), address: v('address'), bankAccount: v('bankAccount'), bankName: v('bankName'), bic: v('bic'), delivery: v('delivery') })
      }}
    >
      <div className="field">
        <span className="label">Страна регистрации</span>
        <div className="seg" role="group">
          {REGION_LIST.map((x) => (
            <button
              key={x.code}
              type="button"
              aria-pressed={country === x.code}
              disabled={!!initial}
              onClick={() => {
                setCountry(x.code)
                setForm(x.forms[0])
              }}
            >
              {x.name}
            </button>
          ))}
        </div>
        <span className="hint">Определяет валюту, цены и склад: заказы на это юрлицо оформляются через {r.domain}</span>
      </div>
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
          <span className="hint">В рабочей версии реквизиты подтянутся из госреестра по номеру</span>
        </div>
        <div className="field full">
          <label htmlFor="cf-name">{isIp ? 'ФИО предпринимателя' : 'Название без кавычек'}</label>
          <input className="input" id="cf-name" name="name" defaultValue={initial?.name} placeholder={isIp ? 'Иванов Иван Иванович' : 'Зелёный питомник'} required />
        </div>
        {country === 'ru' && !isIp && (
          <div className="field">
            <label htmlFor="cf-kpp">КПП</label>
            <input className="input mono" id="cf-kpp" name="kpp" inputMode="numeric" defaultValue={initial?.kpp} />
          </div>
        )}
        <div className="field full">
          <label htmlFor="cf-addr">Юридический адрес</label>
          <input className="input" id="cf-addr" name="address" defaultValue={initial?.address} required />
        </div>
        <div className="field">
          <label htmlFor="cf-acc">Расчётный счёт {country === 'ru' ? '' : '(IBAN)'}</label>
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

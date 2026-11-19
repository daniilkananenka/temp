'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { AddressAdder, type NewAddress } from '@/components/account/AddressAdder'
import { CompanyLookup } from '@/components/CompanyLookup'
import { Icon } from '@/components/Icon'
import { useAccount } from '@/lib/client/auth'
import { addCompany, findCompanyByTaxId, requestAccess } from '@/lib/client/db'
import { useCart } from '@/lib/client/cart'
import type { RegistryEntry } from '@/lib/registry'

export default function Page() {
  return (
    <Suspense fallback={null}>
      <NewCompany />
    </Suspense>
  )
}

/**
 * Новая организация — как в оформлении заказа: одно поле, УНП или название, реквизиты подставляются из ЕГР.
 * Занятую (уже на сайте у другого покупателя) второй раз не добавить — можно попросить доступ у владельца.
 * Адреса доставки — необязательно, место отмечают на карте.
 */
function NewCompany() {
  const router = useRouter()
  const params = useSearchParams()
  const cart = useCart()
  const onboarding = params.get('onboarding') === '1'
  const next = params.get('next')
  const { me, companies } = useAccount()
  const [co, setCo] = useState<RegistryEntry | null>(null)
  const [coError, setCoError] = useState(false)
  const [addrs, setAddrs] = useState<(NewAddress & { k: number })[]>([])
  const [adding, setAdding] = useState(false)
  const [asked, setAsked] = useState<string[]>([])

  /** Занятая организация: запросить доступ у владельца (если она есть на сайте, а не только в демо-реестре) */
  const takenAction = (taxId: string) => {
    const c = findCompanyByTaxId(taxId)
    if (!c) return null
    const sent = asked.includes(c.id) || c.accessRequests.some((r) => r.userId === me?.id)
    return sent ? (
      <span className="block small" style={{ marginTop: 6 }}>
        Запрос отправлен владельцу. Как только он даст доступ, организация появится в вашем кабинете (в демо — через ~15 с)
      </span>
    ) : (
      <span className="block" style={{ marginTop: 10 }}>
        <button type="button" className="btn btn-sm btn-primary" onClick={() => (requestAccess(c.id), setAsked((l) => [...l, c.id]))}>
          Запросить доступ
        </button>
      </span>
    )
  }

  const save = () => {
    if (!co || findCompanyByTaxId(co.taxId)) {
      setCoError(true)
      document.getElementById('co-q')?.focus()
      return
    }
    const c = addCompany({ form: co.form, name: co.name, taxId: co.taxId, address: co.address, deliveries: addrs })
    if (next) router.push(next)
    else if (onboarding && cart.length) router.push('/checkout')
    else router.push(`/account/company?id=${c.id}&created=1`)
  }

  return (
    <div className="stack-lg narrow">
      {!onboarding && (
        <Link className="back-link small" href="/account/profile#orgs">
          <Icon name="back" size={14} /> Профиль и организации
        </Link>
      )}
      <div>
        <h1 className="page-title">{onboarding ? 'На какую организацию будете заказывать?' : 'Новая организация или ИП'}</h1>
        <p className="muted small">Найдём по УНП или названию — реквизиты подставятся из ЕГР. Организация добавляется один раз: коллег потом пригласите в её карточке</p>
      </div>
      <div className="panel stack">
        <CompanyLookup
          mode="add"
          mine={companies}
          value={co}
          onChange={(v) => (setCo(v), setCoError(false))}
          onMine={(id) => router.push(`/account/company?id=${id}`)}
          invalid={coError}
          takenAction={takenAction}
        />
        {coError && !co && (
          <span className="hint field-error" role="alert">
            Найдите организацию по УНП или названию
          </span>
        )}

        <div className="addr-edit">
          <h2 className="h3">
            Адреса доставки <span className="tiny dim">— необязательно</span>
          </h2>
          <p className="tiny dim">Куда возить заказы: при оформлении останется выбрать адрес из списка</p>
          {addrs.length > 0 && (
            <ul className="addr-list">
              {addrs.map((a) => (
                <li key={a.k}>
                  <span className="addr-ic">
                    <Icon name="pin" size={16} />
                  </span>
                  <span className="addr-text">
                    <b>{a.label || 'Адрес доставки'}</b>
                    <span className="small muted">{a.address}</span>
                  </span>
                  <button type="button" className="icon-btn-sm" aria-label={`Убрать адрес ${a.label || a.address}`} onClick={() => setAddrs((l) => l.filter((x) => x.k !== a.k))}>
                    <Icon name="trash" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {adding ? (
            <AddressAdder first={addrs.length === 0} onAdd={(a) => (setAddrs((l) => [...l, { ...a, k: Date.now() }]), setAdding(false))} onCancel={() => setAdding(false)} />
          ) : (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAdding(true)}>
              <Icon name="pin" size={14} /> {addrs.length ? 'Добавить ещё адрес' : 'Добавить адрес на карте'}
            </button>
          )}
        </div>

        <div className="row">
          <button type="button" className="btn btn-primary btn-lg" onClick={save}>
            Сохранить
          </button>
        </div>
      </div>
      {onboarding && (
        <Link className="link small" href="/account">
          Пропустить, добавлю позже
        </Link>
      )}
    </div>
  )
}

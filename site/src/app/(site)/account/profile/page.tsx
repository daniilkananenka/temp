'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AddAddressOverlay } from '@/components/AddAddressOverlay'
import { Icon } from '@/components/Icon'
import { useAccount, useAuth } from '@/lib/client/auth'
import { addUserAddress, logout, removeUserAddress, updateUser } from '@/lib/client/db'
import { toast } from '@/components/Toaster'
import { companyTitle } from '@/lib/model'
import { SITE } from '@/lib/site'

/**
 * Настройки профиля (Figma 43:567 + стрелка 47:1038 на добавление адреса 47:871):
 * Имя, Номер телефона, Адреса (N/10 + добавить + удалить), Организации (+ добавить новую).
 */
export default function ProfileSettingsPage() {
  const router = useRouter()
  const { user } = useAuth()
  const { companies } = useAccount()
  const [name, setName] = useState(user?.name ?? '')
  const [addingAddr, setAddingAddr] = useState(false)

  useEffect(() => {
    if (user) setName(user.name)
  }, [user?.name, user])

  if (!user) return null

  const addresses = user.addresses ?? []

  const saveName = () => {
    const clean = name.trim()
    if (clean !== user.name) {
      updateUser({ name: clean })
      toast('Имя сохранено')
    }
  }

  return (
    <div className="ux-profile-shell">
      <div className="ux-appbar">
        <div className="wrap ux-appbar-in">
          <Link className="ux-circle-btn ux-mobile-back" href="/account" aria-label="Назад в аккаунт" prefetch={false}>
            <Icon name="back" size={19} />
          </Link>
          <h1 className="ux-appbar-title">Настройки профиля</h1>
          <span className="ux-tool-spacer ux-mobile-back" />
        </div>
      </div>

      <div className="wrap ux-acc-wrap ux-confirm-stack">
        {/* Личные данные */}
        <div className="ux-white-card ux-profile-fields">
          <label className="ux-field-group">
            <span>Имя</span>
            <input
              className="ux-soft-input"
              value={name}
              placeholder="Введите имя"
              onChange={(e) => setName(e.target.value)}
              onBlur={saveName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur()
                }
              }}
            />
          </label>

          <div className="ux-field-group">
            <span>Номер телефона</span>
            <div className="ux-soft-input readonly">{user.phone}</div>
          </div>
        </div>

        {/* Адреса (N/10) */}
        <div className="ux-white-card ux-list-card">
          <div className="ux-list-card-head">
            <h2>Адреса</h2>
            <span className="ux-list-counter">{addresses.length}/10</span>
          </div>

          {addresses.length > 0 && (
            <ul className="ux-entity-list">
              {addresses.map((a) => (
                <li key={a.id} className="ux-entity-row">
                  <span className="ux-entity-ic">
                    <Icon name="pin" size={18} />
                  </span>
                  <span className="ux-entity-text">{a.address}</span>
                  <button
                    type="button"
                    className="ux-icon-trash"
                    aria-label={`Удалить адрес ${a.address}`}
                    onClick={() => {
                      removeUserAddress(a.id)
                      toast('Адрес удалён')
                    }}
                  >
                    <Icon name="trash" size={17} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            className="ux-add-row-btn"
            disabled={addresses.length >= 10}
            onClick={() => setAddingAddr(true)}
          >
            <span className="ux-add-row-ic">
              <Icon name="plus" size={18} />
            </span>
            <span>Добавить новый</span>
          </button>
        </div>

        {/* Организации */}
        <div className="ux-white-card ux-list-card">
          <div className="ux-list-card-head">
            <h2>Организации</h2>
          </div>

          {companies.length > 0 && (
            <ul className="ux-entity-list">
              {companies.map((c) => (
                <li key={c.id}>
                  <Link href={`/account/company?id=${encodeURIComponent(c.id)}`} className="ux-org-link-row" prefetch={false}>
                    <span className="ux-entity-ic">
                      <Icon name="building" size={18} />
                    </span>
                    <span className="ux-org-link-body">
                      <b>{companyTitle(c)}</b>
                      <span>
                        {SITE.taxIdLabel} {c.taxId}
                      </span>
                    </span>
                    <Icon name="chev" size={16} className="ux-cat-row-chev" />
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <Link href="/account/companies/new" className="ux-add-row-btn" prefetch={false}>
            <span className="ux-add-row-ic">
              <Icon name="plus" size={18} />
            </span>
            <span>Добавить новую</span>
          </Link>
        </div>

        {/* Выйти (на ПК в левой панели) */}
        <div className="ux-sheet-card ux-flat-menu ux-mobile-only-block">
          <button type="button" className="ux-flat-menu-row danger" onClick={() => logout(() => router.push('/'))}>
            <Icon name="logout" size={20} className="ux-flat-menu-ic danger" />
            <span className="ux-flat-menu-title">Выйти из аккаунта</span>
          </button>
        </div>
      </div>

      {/* Оверлей добавления адреса на карте (Figma 47:871) */}
      {addingAddr && (
        <AddAddressOverlay
          saved={addresses}
          onClose={() => setAddingAddr(false)}
          onPick={(p) => {
            const added = addUserAddress(p.address, p.point)
            setAddingAddr(false)
            toast(added ? 'Адрес добавлен' : 'Такой адрес уже сохранён')
          }}
        />
      )}
    </div>
  )
}

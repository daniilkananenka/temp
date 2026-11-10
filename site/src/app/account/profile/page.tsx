'use client'

import { useRouter } from 'next/navigation'
import React, { useState } from 'react'
import { Icon } from '@/components/Icon'
import { useAuth } from '@/lib/client/auth'
import { logout, resetDemo, updateUser } from '@/lib/client/db'

export default function ProfilePage() {
  const { user } = useAuth()
  const router = useRouter()
  const [saved, setSaved] = useState(false)
  if (!user) return null
  return (
    <div className="stack-lg narrow">
      <h1 className="page-title">Профиль</h1>
      <form
        className="panel stack"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          updateUser({ name: String(f.get('name')), phone: String(f.get('phone')), position: String(f.get('position')) })
          setSaved(true)
        }}
      >
        <div className="form-grid">
          <div className="field full">
            <label htmlFor="p-name">Имя</label>
            <input className="input" id="p-name" name="name" defaultValue={user.name} />
          </div>
          <div className="field">
            <label htmlFor="p-phone">Телефон</label>
            <input className="input" id="p-phone" name="phone" defaultValue={user.phone} />
          </div>
          <div className="field">
            <label htmlFor="p-pos">Должность</label>
            <input className="input" id="p-pos" name="position" defaultValue={user.position} />
          </div>
          <div className="field full">
            <label>E-mail</label>
            <input className="input" value={user.email} disabled />
          </div>
        </div>
        <div className="row">
          <button className="btn btn-primary">Сохранить</button>
          {saved && <span className="small good">Сохранено</span>}
        </div>
      </form>
      <div className="panel stack">
        <p className="small muted">Демо-версия хранит аккаунт и заказы только в этом браузере. Другие посетители их не видят</p>
        <div className="row">
          {user.demo && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                resetDemo()
                router.push('/account')
              }}
            >
              <Icon name="repeat" size={15} /> Вернуть демо-данные к началу
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              logout()
              router.push('/')
            }}
          >
            <Icon name="logout" size={15} /> Выйти
          </button>
        </div>
      </div>
    </div>
  )
}

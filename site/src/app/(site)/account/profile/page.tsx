'use client'

import { useRouter } from 'next/navigation'
import { Icon } from '@/components/Icon'
import { toast } from '@/components/Toaster'
import { useAuth } from '@/lib/client/auth'
import { logout, resetDemo, updateUser } from '@/lib/client/db'

export default function ProfilePage() {
  const { user } = useAuth()
  const router = useRouter()
  if (!user) return null
  return (
    <div className="stack-lg narrow">
      <h1 className="page-title">Профиль</h1>
      <form
        className="panel stack"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const email = String(f.get('email') ?? '').trim().toLowerCase()
          if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return toast({ text: 'Проверьте e-mail', key: 'profile' })
          updateUser({ name: String(f.get('name')), phone: String(f.get('phone')), ...(user.email ? {} : { email }) })
          toast({ text: 'Профиль сохранён', key: 'profile' })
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
            <label htmlFor="p-email">E-mail</label>
            {user.email ? <input className="input" id="p-email" value={user.email} disabled /> : <input className="input" id="p-email" name="email" type="email" placeholder="Для чеков и уведомлений о заказах" />}
          </div>
          <p className="tiny dim full">Вход без пароля: код приходит на e-mail или в SMS на этот телефон</p>
        </div>
        <div className="row">
          <button className="btn btn-primary">Сохранить</button>
        </div>
      </form>
      <div className="panel stack">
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

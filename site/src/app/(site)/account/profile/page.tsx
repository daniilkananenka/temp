'use client'

import { enterToNextField } from '@/lib/client/forms'
import { useRouter } from 'next/navigation'
import { CompanyList } from '@/components/account/CompanyList'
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
        onKeyDown={enterToNextField}
        className="panel stack"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const email = String(f.get('email') ?? '').trim().toLowerCase()
          if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return toast({ text: 'Проверьте e-mail', key: 'profile' })
          // Телефон — это вход (код приходит в SMS), его не меняем; имя и почту — свободно, почту можно и стереть
          updateUser({ name: String(f.get('name') ?? '').trim(), email })
          toast({ text: 'Профиль сохранён', key: 'profile' })
        }}
      >
        <div className="form-grid">
          <div className="field full">
            <label htmlFor="p-name">Имя</label>
            <input className="input" id="p-name" name="name" defaultValue={user.name} />
          </div>
          <div className="field">
            <label htmlFor="p-phone">Телефон для входа</label>
            <input className="input" id="p-phone" value={user.phone} readOnly disabled />
            <span className="tiny dim">На него приходит код для входа, поэтому не меняется</span>
          </div>
          <div className="field">
            <label htmlFor="p-email">
              E-mail <span className="dim">— необязательно</span>
            </label>
            <input className="input" id="p-email" name="email" type="email" defaultValue={user.email} placeholder="name@company.by" />
          </div>
        </div>
        <div className="row">
          <button className="btn btn-primary">Сохранить</button>
        </div>
      </form>
      <CompanyList />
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
              logout(() => router.push('/'))
            }}
          >
            <Icon name="logout" size={15} /> Выйти
          </button>
        </div>
      </div>
    </div>
  )
}

'use client'

import { useRouter } from 'next/navigation'
import { telHref } from '@/lib/cms-content'
import { useContacts } from '@/lib/client/cms'
import { Icon } from '../Icon'

/**
 * Страница «Контакты» (Figma 59:1123):
 * отделы в отдельных белых WB-секциях с телефонами и почтой, без лишних текстов и форм.
 */
export function ContactsPage() {
  const router = useRouter()
  const c = useContacts()
  const groups = c.groups.filter((g) => g.phones.length > 0 || g.emails.length > 0)

  const goBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) router.back()
    else router.push('/')
  }

  return (
    <div className="ux-app-page ux-contacts-page">
      <header className="ux-appbar">
        <div className="ux-appbar-in">
          <button type="button" className="ux-circle-btn" aria-label="Назад" onClick={goBack}>
            <Icon name="back" size={18} />
          </button>
          <h1 className="ux-appbar-title">Контакты</h1>
          <span className="ux-appbar-spacer" aria-hidden="true" />
        </div>
      </header>

      <div className="wrap ux-micro-wrap ux-sheet-stack">
        {groups.map((g) => (
          <section key={g.id} className="ux-sheet-card ux-contact-sec">
            <h2 className="ux-contact-sec-title">{g.title}</h2>
            <div className="ux-contact-list">
              {g.phones.map((p) => (
                <a key={p.number} className="ux-contact-row" href={telHref(p.number)}>
                  <span className="ux-contact-ic">
                    <Icon name="phone" size={17} />
                  </span>
                  <span className="ux-contact-body">
                    <span className="ux-contact-val">{p.number}</span>
                  </span>
                </a>
              ))}
              {g.emails.map((e) => (
                <a key={e} className="ux-contact-row" href={`mailto:${e}`}>
                  <span className="ux-contact-ic mail">
                    <Icon name="mail" size={17} />
                  </span>
                  <span className="ux-contact-body">
                    <span className="ux-contact-val">{e}</span>
                  </span>
                </a>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

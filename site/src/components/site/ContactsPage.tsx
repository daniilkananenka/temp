'use client'

import { telHref } from '@/lib/cms-content'
import { useContacts } from '@/lib/client/cms'
import { Icon } from '../Icon'

/**
 * Страница «Контакты» (Figma 59:1123):
 * отделы в отдельных белых WB-секциях с телефонами и почтой, без лишних текстов и форм.
 */
export function ContactsPage() {
  const c = useContacts()
  const groups = c.groups.filter((g) => g.phones.length > 0 || g.emails.length > 0)

  return (
    <div className="ux-app-page ux-contacts-page">
      <header className="ux-appbar">
        <div className="ux-appbar-in">
          <h1 className="ux-appbar-title left">Контакты</h1>
        </div>
      </header>

      <div className="wrap ux-micro-wrap ux-sheet-stack">
        {groups.map((g) => (
          <section key={g.id} className="ux-sheet-card ux-contact-sec">
            <div className="ux-contact-sec-head">
              <h2 className="ux-contact-sec-title">{g.title}</h2>
              {g.desc && <p className="ux-contact-sec-desc">{g.desc}</p>}
            </div>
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

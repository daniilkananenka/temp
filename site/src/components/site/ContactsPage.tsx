'use client'

import Link from 'next/link'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { telHref } from '@/lib/cms-content'
import { useContacts } from '@/lib/client/cms'
import { Icon } from '../Icon'
import { RequestForm } from '../RequestForm'
import { Socials } from './ContactBits'

/** Контакты как на amina.by: отделы с телефонами и почтой, склад, реквизиты, мессенджеры и форма «Написать нам» */
export function ContactsPage() {
  const c = useContacts()
  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        <span>Контакты</span>
      </nav>
      <div className="section" style={{ paddingTop: 16 }}>
        <h1 className="page-title">Контакты</h1>
        <p className="muted lead-sm">
          Заказ можно оформить на сайте без звонка: счёт придёт в кабинет. Если нужна помощь — звоните или пишите в отдел продаж
        </p>
        <div className="contact-main">
          <a className="btn btn-primary btn-lg" href={telHref(c.mainPhone)}>
            <Icon name="phone" size={16} /> {c.mainPhone}
          </a>
          <Socials />
        </div>
        <div className="contact-groups">
          {c.groups.map((g) => (
            <div key={g.id} className="panel">
              <h2 className="h3">{g.title}</h2>
              {g.phones.map((p) => (
                <a key={p.number} className="iline c-phone" href={telHref(p.number)}>
                  <Icon name="phone" size={14} />
                  {/* Подпись (кто отвечает, мессенджер) — второй строкой под номером, а не обрывками сбоку */}
                  <span>
                    <span className="mono">{p.number}</span>
                    {p.note && <span className="dim tiny c-note">{p.note}</span>}
                  </span>
                </a>
              ))}
              {g.emails.map((e) => (
                <a key={e} className="iline link" href={`mailto:${e}`}>
                  <Icon name="mail" size={14} /> {e}
                </a>
              ))}
            </div>
          ))}
        </div>
        <div className="info-grid" style={{ marginTop: 24 }}>
          <div className="stack">
            <div className="panel" id="write">
              <h2 className="h3">Написать нам</h2>
              <p className="small muted" style={{ margin: '6px 0 16px' }}>
                Вопрос по заказу, отзыв или претензия — прочитает руководитель отдела продаж. Можно и на почту <a className="link" href={`mailto:${c.feedbackEmail}`}>{c.feedbackEmail}</a>
              </p>
              <Suspense fallback={null}>
                <Feedback />
              </Suspense>
            </div>
          </div>
          <div className="stack">
            <div className="panel">
              <h3>Склад и самовывоз</h3>
              <div className="iline small"><Icon name="pin" size={13} /><span>{c.address}</span></div>
              <div className="iline small muted"><Icon name="clock" size={13} /><span>{c.hours}</span></div>
              {c.mapUrl && (
                <a className="link small" href={c.mapUrl} target="_blank" rel="noopener noreferrer">
                  Проложить маршрут →
                </a>
              )}
            </div>
            {c.legal && (
              <div className="panel">
                <h3>Реквизиты</h3>
                <p className="small muted pre">{c.legal}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Feedback() {
  const order = useSearchParams().get('order')
  return <RequestForm kind="feedback" subject={order ? `Обращение по заказу ${order}` : 'Обращение с сайта'} messageLabel={order ? `Что случилось с заказом ${order}?` : 'Сообщение'} submitLabel="Отправить" />
}

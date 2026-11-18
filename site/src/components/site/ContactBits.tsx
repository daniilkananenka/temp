'use client'

import Link from 'next/link'
import { SOCIAL_LABEL, telHref, type Social } from '@/lib/cms-content'
import { useContacts } from '@/lib/client/cms'
import { Icon } from '../Icon'
import { BRAND_PATH } from './brand-icons'

/** Телефон в шапке на компьютере — номер из CMS (Контакты → номер в шапке) */
export function HeaderPhone() {
  const { mainPhone } = useContacts()
  return (
    <a className="nav-phone hide-sm" href={telHref(mainPhone)}>
      {mainPhone}
    </a>
  )
}

/** На телефоне: «Быстрый заказ» и «Позвонить» прямо в шапке, под палец (просьба Сергея 16.11: 2/3 клиентов с iPhone) */
export function MobileQuick() {
  const { mainPhone } = useContacts()
  return (
    <span className="m-quick">
      <Link className="m-btn" href="/quick-order" prefetch={false}>
        <Icon name="list" size={17} />
        <span>Быстрый заказ</span>
      </Link>
      <a className="m-btn m-call" href={telHref(mainPhone)} aria-label={`Позвонить: ${mainPhone}`}>
        <Icon name="phone" size={17} />
        <span>Позвонить</span>
      </a>
    </span>
  )
}

/** Фирменный цвет и знак каждой сети: узнаётся с первого взгляда */
const BRAND: Record<Social['kind'], { color: string; solid?: string; path?: string }> = {
  telegram: { color: '#26A5E4', path: BRAND_PATH.telegram },
  viber: { color: '#7360F2', path: BRAND_PATH.viber },
  whatsapp: { color: '#25D366', path: BRAND_PATH.whatsapp },
  max: { color: 'linear-gradient(135deg, #3d8bff, #8a3dff)', solid: '#5b5cff' },
  instagram: { color: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fd5949 45%, #d6249f 60%, #285AEB 90%)', solid: '#E1306C', path: BRAND_PATH.instagram },
  youtube: { color: '#FF0000', path: BRAND_PATH.youtube },
  vk: { color: '#0077FF', path: BRAND_PATH.vk },
}

function BrandMark({ kind }: { kind: Social['kind'] }) {
  const b = BRAND[kind]
  return (
    <span className="brand-mark" style={{ background: b.color }} aria-hidden="true">
      {b.path ? (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="#fff">
          <path d={b.path} />
        </svg>
      ) : (
        <b>M</b>
      )}
    </span>
  )
}

/** Соцсети и мессенджеры — только в подвале и на странице контактов, чтобы не уводить с сайта (решение 16.11) */
export function Socials() {
  const { socials } = useContacts()
  if (!socials.length) return null
  return (
    <div className="socials">
      {socials.map((s) => (
        <a key={s.kind + s.url} href={s.url} target="_blank" rel="noopener noreferrer" style={{ ['--brand-solid' as string]: BRAND[s.kind].solid ?? BRAND[s.kind].color }}>
          <BrandMark kind={s.kind} />
          {SOCIAL_LABEL[s.kind]}
        </a>
      ))}
    </div>
  )
}

/** Контакты в подвале: отдел продаж и почта для вопросов */
export function FooterContacts() {
  const c = useContacts()
  const sales = c.groups[0]
  return (
    <>
      <h2 className="fh">Контакты</h2>
      <a href={telHref(c.mainPhone)} className="phone">
        {c.mainPhone}
      </a>
      {sales?.phones
        .filter((p) => p.number !== c.mainPhone)
        .slice(0, 2)
        .map((p) => (
          <a key={p.number} href={telHref(p.number)} className="phone">
            {p.number} {p.note && <span>{p.note}</span>}
          </a>
        ))}
      {sales?.emails.slice(0, 1).map((e) => (
        <a key={e} href={`mailto:${e}`}>
          {e}
        </a>
      ))}
      <p>{c.address}</p>
      <Link href="/contacts#write" prefetch={false} className="footer-write">
        <Icon name="chat" size={14} /> Написать нам или оставить отзыв
      </Link>
    </>
  )
}

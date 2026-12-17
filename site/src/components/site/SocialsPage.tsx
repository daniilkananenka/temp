'use client'

import { useRouter } from 'next/navigation'
import { SOCIAL_LABEL, type Social } from '@/lib/cms-content'
import { useContacts } from '@/lib/client/cms'
import { Icon } from '../Icon'
import { BRAND_PATH } from './brand-icons'

const BRAND: Record<Social['kind'], { bg: string; path?: string }> = {
  telegram: { bg: '#26A5E4', path: BRAND_PATH.telegram },
  viber: { bg: '#7360F2', path: BRAND_PATH.viber },
  whatsapp: { bg: '#25D366', path: BRAND_PATH.whatsapp },
  max: { bg: 'linear-gradient(135deg, #3d8bff, #8a3dff)' },
  instagram: { bg: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fd5949 45%, #d6249f 60%, #285AEB 90%)', path: BRAND_PATH.instagram },
  youtube: { bg: '#FF0000', path: BRAND_PATH.youtube },
  vk: { bg: '#0077FF', path: BRAND_PATH.vk },
}

/**
 * Страница «Социальные сети» (Figma 47:1035, комм. 2050699616):
 * список соцсетей с фирменными иконками справа; Viber исключён по UX-комментарию.
 */
export function SocialsPage() {
  const router = useRouter()
  const { socials } = useContacts()
  const list = socials.filter((s) => s.kind !== 'viber')

  const goBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) router.back()
    else router.push('/')
  }

  return (
    <div className="ux-app-page ux-socials-page">
      <header className="ux-appbar">
        <div className="ux-appbar-in">
          <button type="button" className="ux-circle-btn" aria-label="Назад" onClick={goBack}>
            <Icon name="back" size={18} />
          </button>
          <h1 className="ux-appbar-title">Социальные сети</h1>
          <span className="ux-appbar-spacer" aria-hidden="true" />
        </div>
      </header>

      <div className="wrap ux-micro-wrap ux-sheet-stack">
        <section className="ux-sheet-card ux-socials-sheet">
          {list.map((s) => {
            const b = BRAND[s.kind]
            return (
              <a
                key={s.kind + s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="ux-social-row"
              >
                <span className="ux-social-name">{SOCIAL_LABEL[s.kind]}</span>
                <span className="ux-social-mark" style={{ background: b.bg }} aria-hidden="true">
                  {b.path ? (
                    <svg viewBox="0 0 24 24" width="21" height="21" fill="#fff">
                      <path d={b.path} />
                    </svg>
                  ) : (
                    <b>M</b>
                  )}
                </span>
              </a>
            )
          })}
        </section>
      </div>
    </div>
  )
}

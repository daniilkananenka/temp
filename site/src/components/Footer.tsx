'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { SOCIAL_LABEL, telHref, type Social } from '@/lib/cms-content'
import { useContacts } from '@/lib/client/cms'
import { Icon } from './Icon'
import { BRAND_PATH } from './site/brand-icons'

const MICRO_LINKS = [
  { href: '/calculator', label: 'Калькулятор' },
  { href: '/info/delivery', label: 'Доставка' },
  { href: '/news', label: 'Блог' },
  { href: '/contacts', label: 'Контакты' },
]

export function FooterBody() {
  const c = useContacts()
  const socials = c.socials.filter((s) => s.kind !== 'viber')
  const quickEmail = c.groups[0]?.emails[0] || c.feedbackEmail

  return (
    <>
      <nav className="ux-hf-links" aria-label="Разделы">
        {MICRO_LINKS.map((item) => (
          <Link key={item.href} href={item.href} className="ux-hf-link" prefetch={false}>
            <span>{item.label}</span>
            <Icon name="chev" size={15} className="ux-hf-chev" />
          </Link>
        ))}
      </nav>

      <div className="ux-hf-contact-row">
        {socials.length > 0 && (
          <div className="ux-hf-socials" aria-label="Социальные сети">
            {socials.map((s: Social) => {
              const path = BRAND_PATH[s.kind as keyof typeof BRAND_PATH]
              return (
                <a
                  key={s.kind + s.url}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ux-hf-social-btn"
                  aria-label={SOCIAL_LABEL[s.kind]}
                >
                  {path ? (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                      <path d={path} />
                    </svg>
                  ) : (
                    <span aria-hidden="true">M</span>
                  )}
                </a>
              )
            })}
          </div>
        )}

        <div className="ux-hf-quick" aria-label="Быстрая связь">
          <a href={telHref(c.mainPhone)} className="ux-hf-quick-link">
            <Icon name="phone" size={15} />
            <span>{c.mainPhone}</span>
          </a>
          {quickEmail && (
            <a href={`mailto:${quickEmail}`} className="ux-hf-quick-link">
              <Icon name="mail" size={15} />
              <span>{quickEmail}</span>
            </a>
          )}
        </div>
      </div>

      <div className="ux-hf-legal-wrap">
        {c.legal && <div className="ux-hf-legal">{c.legal}</div>}
        <div className="ux-hf-copy">© 2026 Amina</div>
      </div>
    </>
  )
}

function isMobileFooterPath(pathname: string | null) {
  if (!pathname) return false
  const p = pathname.replace(/\/+$/, '') || '/'
  return (
    p === '/' ||
    p === '/contacts' ||
    p === '/info/delivery' ||
    p === '/news' ||
    p === '/news/item'
  )
}

export function Footer() {
  const pathname = usePathname()
  if (pathname?.startsWith('/account') || pathname?.startsWith('/chat')) return null
  const mobVisible = isMobileFooterPath(pathname)

  return (
    <footer className={`site-footer${mobVisible ? ' mob-visible' : ''}`} aria-label="Информация">
      <div className="wrap ux-footer-wrap">
        <FooterBody />
      </div>
    </footer>
  )
}

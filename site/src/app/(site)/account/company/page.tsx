'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { AddAddressOverlay } from '@/components/AddAddressOverlay'
import { Icon } from '@/components/Icon'
import { CompanySkeleton } from '@/components/Skeletons'
import { useClosingPresence } from '@/components/ui'
import { useAccount, useAuth } from '@/lib/client/auth'
import { addAddress, inviteMember, leaveCompany, removeAddress, removeMember, transferOwnership } from '@/lib/client/db'
import { toast } from '@/components/Toaster'
import { companyTitle, isOwner, samePhone, type Member } from '@/lib/model'
import { SITE } from '@/lib/site'

export default function CompanyPage() {
  return (
    <Suspense fallback={<CompanySkeleton />}>
      <CompanyDetail />
    </Suspense>
  )
}

/**
 * Страница организации (Figma 43:569, 47:933, 47:1003):
 * - Название + УНП + верхнее меню «•••» → «Покинуть организацию» (47:1003)
 * - Адреса (N/10) + «Добавить новый» (карта 47:871) + удалить
 * - «Кто покупает» + «Добавить нового» (по номеру) + «•••» у участника → «Сделать владельцем» / «Удалить» (47:933)
 */
function CompanyDetail() {
  const router = useRouter()
  const params = useSearchParams()
  const id = params.get('id')
  const { user } = useAuth()
  const { companies, memberName, userName } = useAccount()

  const company = companies.find((c) => c.id === id)
  const [addingAddr, setAddingAddr] = useState(false)
  const [orgMenuOpen, setOrgMenuOpen] = useState(false)
  const [activeMember, setActiveMember] = useState<Member | null>(null)
  const [inviteOpen, setInviteOpen] = useState(false)
  const { shown: shownOrgMenu, closing: orgMenuClosing } = useClosingPresence(orgMenuOpen, 160)
  const { shown: shownMember, closing: memberClosing } = useClosingPresence(activeMember, 160)
  const { shown: shownInvite, closing: inviteClosing } = useClosingPresence(inviteOpen, 160)
  const [invitePhone, setInvitePhone] = useState('')
  const [inviteErr, setInviteErr] = useState('')
  const orgMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!orgMenuOpen) return
    const off = (e: MouseEvent) => {
      if (window.innerWidth <= 760) return
      if (!orgMenuRef.current?.contains(e.target as Node)) setOrgMenuOpen(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOrgMenuOpen(false)
    }
    document.addEventListener('mousedown', off)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', off)
      document.removeEventListener('keydown', esc)
    }
  }, [orgMenuOpen])

  if (!company || !user) {
    return (
      <div className="wrap ux-acc-wrap">
        <div className="ux-white-card ux-empty-block">
          <h1 className="ux-empty-title">Организация не найдена</h1>
          <Link className="ux-primary-cta ux-empty-cta" href="/account/profile" prefetch={false}>
            Вернуться в профиль
          </Link>
        </div>
      </div>
    )
  }

  const owner = isOwner(company, user.id)
  const ownerDisplay = owner ? user.name || user.phone : userName(company.userId) || 'Владелец'

  const handleLeave = () => {
    const err = leaveCompany(company.id)
    setOrgMenuOpen(false)
    if (err) {
      toast(err)
      return
    }
    toast('Вы покинули организацию')
    router.replace('/account/profile')
  }

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault()
    const err = inviteMember(company.id, invitePhone)
    if (err) {
      setInviteErr(err)
      return
    }
    setInvitePhone('')
    setInviteErr('')
    setInviteOpen(false)
    toast('Сотрудник добавлен')
  }

  return (
    <div className="ux-org-shell">
      <div className="ux-appbar">
        <div className="wrap ux-appbar-in">
          <Link className="ux-circle-btn" href="/account/profile" aria-label="Назад в профиль" prefetch={false}>
            <Icon name="back" size={19} />
          </Link>
          <div className="ux-appbar-center">
            <h1 className="ux-appbar-title">{companyTitle(company)}</h1>
            <span className="ux-appbar-sub">
              {SITE.taxIdLabel} {company.taxId}
            </span>
          </div>
          <div className="ux-menu-anchor" ref={orgMenuRef}>
            <button
              type="button"
              className="ux-circle-btn"
              aria-label="Действия с организацией"
              aria-expanded={orgMenuOpen}
              onClick={() => setOrgMenuOpen((v) => !v)}
            >
              <Icon name="dots" size={19} />
            </button>

            {orgMenuOpen && (
              <div className="ux-desktop-popover" role="menu">
                <button type="button" className="ux-pop-item danger" role="menuitem" onClick={handleLeave}>
                  <Icon name="logout" size={16} />
                  <span>Покинуть организацию</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="wrap ux-acc-wrap ux-confirm-stack">
        {/* Адреса (N/10) */}
        <div className="ux-white-card ux-list-card">
          <div className="ux-list-card-head">
            <div className="ux-list-title-group">
              <h2>Адреса</h2>
              <span className="ux-list-counter">{company.addresses.length}/10</span>
            </div>
            <button
              type="button"
              className="ux-tint-pill gray"
              disabled={company.addresses.length >= 10}
              onClick={() => setAddingAddr(true)}
            >
              Добавить
            </button>
          </div>

          {company.addresses.length > 0 ? (
            <ul className="ux-entity-list">
              {company.addresses.map((a) => (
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
                      removeAddress(company.id, a.id)
                      toast('Адрес удалён')
                    }}
                  >
                    <Icon name="trash" size={17} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ux-list-empty">Пока пусто</p>
          )}
        </div>

        {/* Кто покупает */}
        <div className="ux-white-card ux-list-card">
          <div className="ux-list-card-head">
            <h2>Кто покупает</h2>
            {owner && (
              <button type="button" className="ux-tint-pill gray" onClick={() => setInviteOpen(true)}>
                Добавить
              </button>
            )}
          </div>

          <ul className="ux-entity-list">
            {/* Владелец */}
            <li className="ux-entity-row">
              <span className="ux-entity-ic owner">
                <Icon name="user" size={18} />
              </span>
              <span className="ux-member-body">
                <b>{ownerDisplay}</b>
                <span>Владелец{owner ? ' · вы' : ''}</span>
              </span>
            </li>

            {/* Участники */}
            {company.members.map((m) => {
              const isMe = samePhone(m.phone, user.phone)
              return (
                <li key={m.phone} className="ux-entity-row">
                  <span className="ux-entity-ic">
                    <Icon name="user" size={18} />
                  </span>
                  <span className="ux-member-body">
                    <b>{memberName(m)}</b>
                    <span>
                      {m.phone}
                      {isMe ? ' · вы' : ''}
                    </span>
                  </span>
                  {owner && !isMe && (
                    <button
                      type="button"
                      className="ux-icon-dots"
                      aria-label={`Действия с ${memberName(m)}`}
                      onClick={() => setActiveMember(m)}
                    >
                      <Icon name="dots" size={18} />
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </div>

      {/* Мобильная шторка «Покинуть организацию» (Figma 47:1003) */}
      {shownOrgMenu && (
        <div className="ux-sheet-backdrop mobile-only" data-closing={orgMenuClosing || undefined} onClick={() => setOrgMenuOpen(false)}>
          <div className="ux-bottom-sheet" role="menu" onClick={(e) => e.stopPropagation()}>
            <div className="ux-sheet-actions">
              <button type="button" className="ux-sheet-action danger" onClick={handleLeave}>
                <Icon name="logout" size={20} />
                <span>Покинуть организацию</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Шторка участника «Сделать владельцем / Удалить» (Figma 47:933, стрелка 47:1033) */}
      {shownMember && (
        <div className="ux-sheet-backdrop" data-closing={memberClosing || undefined} onClick={() => setActiveMember(null)}>
          <div className="ux-bottom-sheet" role="dialog" aria-modal="true" aria-label={memberName(shownMember)} onClick={(e) => e.stopPropagation()}>
            <div className="ux-sheet-head">
              <h2>{memberName(shownMember)}</h2>
              <button type="button" className="ux-circle-btn" aria-label="Закрыть" onClick={() => setActiveMember(null)}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <div className="ux-sheet-actions">
              <button
                type="button"
                className="ux-sheet-action"
                onClick={() => {
                  const err = transferOwnership(company.id, shownMember.phone)
                  setActiveMember(null)
                  toast(err ?? 'Права владельца переданы')
                }}
              >
                <Icon name="crown" size={20} />
                <span>Сделать владельцем</span>
              </button>
              <button
                type="button"
                className="ux-sheet-action danger"
                onClick={() => {
                  removeMember(company.id, shownMember.phone)
                  setActiveMember(null)
                  toast('Участник удалён')
                }}
              >
                <Icon name="trash" size={20} />
                <span>Удалить</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Шторка приглашения нового участника */}
      {shownInvite && (
        <div className="ux-sheet-backdrop" data-closing={inviteClosing || undefined} onClick={() => setInviteOpen(false)}>
          <form className="ux-bottom-sheet" onSubmit={handleInvite} onClick={(e) => e.stopPropagation()}>
            <div className="ux-sheet-head">
              <h2>Добавить участника</h2>
              <button type="button" className="ux-circle-btn" aria-label="Закрыть" onClick={() => setInviteOpen(false)}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <input
              className="ux-soft-input lg"
              type="tel"
              inputMode="tel"
              placeholder="+375 29 123-45-67"
              value={invitePhone}
              onChange={(e) => {
                setInvitePhone(e.target.value)
                setInviteErr('')
              }}
            />
            {inviteErr && <p className="ux-field-err" style={{ marginTop: 8 }}>{inviteErr}</p>}
            <button type="submit" className="ux-primary-cta" style={{ marginTop: 14 }}>
              Добавить
            </button>
          </form>
        </div>
      )}

      {/* Оверлей добавления адреса организации (Figma 47:871) */}
      {addingAddr && (
        <AddAddressOverlay
          saved={company.addresses}
          onClose={() => setAddingAddr(false)}
          onPick={(p) => {
            addAddress(company.id, `Адрес ${company.addresses.length + 1}`, p.address, p.point)
            setAddingAddr(false)
            toast('Адрес организации добавлен')
          }}
        />
      )}
    </div>
  )
}

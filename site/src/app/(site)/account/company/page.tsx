'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { confirmDialog } from '@/components/ConfirmDialog'
import { date, money, OrderRow, RoleChip, StatusChip } from '@/components/account/bits'
import { AddressAdder } from '@/components/account/AddressAdder'
import { Icon } from '@/components/Icon'
import { toast } from '@/components/Toaster'
import { useAccount } from '@/lib/client/auth'
import { egrByTaxId } from '@/lib/client/egr'
import { addAddress, approveAccess, declineAccess, inviteMember, removeAddress, removeCompany, removeMember, transferOwnership, updateCompany } from '@/lib/client/db'
import { companyTitle, isOwner, samePhone, type Company } from '@/lib/model'
import { SITE } from '@/lib/site'

export default function Page() {
  return (
    <Suspense fallback={<div className="skeleton" style={{ height: 400 }} />}>
      <CompanyView />
    </Suspense>
  )
}

function CompanyView() {
  const params = useSearchParams()
  const router = useRouter()
  const { me, companies, finance, orders, now, placedBy } = useAccount()
  const c = companies.find((x) => x.id === params.get('id'))
  const [syncing, setSyncing] = useState(false)
  const [addr, setAddr] = useState(false)
  const [error, setError] = useState('')
  // Ушли из юрлица или удалили его — сразу уводим в список, без мигания «не найдено»
  const [gone, setGone] = useState(false)
  const leave = (text: string) => {
    setGone(true)
    router.replace('/account/profile#orgs')
    toast({ text })
  }

  if (!c) {
    if (gone) return null
    return (
      <div className="panel empty">
        <h3>Организация не найдена</h3>
        <Link className="btn btn-ghost" href="/account/profile#orgs">
          К списку
        </Link>
      </div>
    )
  }
  const f = finance.get(c.id)!
  const r = SITE
  const mine = orders.filter((o) => o.companyId === c.id)
  const owner = isOwner(c, me?.id)

  /** Перечитать организацию в ЕГР: новое название или адрес подставляем сами; не нашли или не действует — так и пишем */
  const syncEgr = async () => {
    setSyncing(true)
    const { data: e } = await egrByTaxId(c.taxId)
    setSyncing(false)
    if (!e) return toast({ text: `${r.taxIdLabel} ${c.taxId} не нашёлся в ЕГР — напишите менеджеру`, tone: 'error', key: 'egr' })
    if (!e.active) toast({ text: `По данным ЕГР организация ${(e.state ?? 'не действует').toLowerCase()} — менеджер свяжется с вами`, tone: 'error', key: 'egr' })
    const patch = { form: e.form, name: e.name, address: e.address || c.address }
    const changed = patch.form !== c.form || patch.name !== c.name || patch.address !== c.address
    if (changed) updateCompany(c.id, patch)
    if (e.active) toast({ text: changed ? 'Реквизиты обновлены по данным ЕГР' : 'Реквизиты совпадают с ЕГР — всё актуально', key: 'egr' })
  }

  return (
    <div className="stack-lg">
      <div>
        <Link className="back-link small" href="/account/profile#orgs">
          <Icon name="back" size={14} /> Профиль и организации
        </Link>
        <div className="dash-head">
          <div>
            <h1 className="page-title">{companyTitle(c)}</h1>
            <p className="muted small">
              {r.taxIdLabel} {c.taxId}
            </p>
          </div>
          <span className="row" style={{ gap: 6 }}>
            <RoleChip owner={owner} />
            <StatusChip c={c} />
          </span>
        </div>
      </div>

      {params.get('created') === '1' && c.status === 'checking' && (
        <div className="alert alert-ok">
          <b>Организация добавлена.</b> Менеджер {c.manager.name} проверит реквизиты (в демо через несколько секунд). Заказ можно оформить уже сейчас:{' '}
          <Link className="link" href="/catalog">
            перейти в каталог →
          </Link>
        </div>
      )}

      <div className="panel stack">
        <div className="sub-head">
          <h2 className="h3">Оплата</h2>
          <Link className="link small" href={`/account/finance?company=${c.id}`}>
            Взаиморасчёты →
          </Link>
        </div>
        {c.status === 'checking' ? (
          <p className="muted">Реквизиты на проверке. Заказ можно оформить уже сейчас, счёт придёт после проверки</p>
        ) : (
          <p>
            По счёту: если всё в наличии, счёт формируется сразу после заказа, отгрузка после оплаты
            {c.contract && <span className="muted"> · договор {c.contract}</span>}
            {c.discount > 0 && <span className="muted"> · скидка {c.discount}%</span>}
          </p>
        )}
        {f.overdue > 0 && (
          <div className="alert alert-bad small">
            Просрочена оплата {money(f.overdue)}.{' '}
            <Link className="link" href={`/account/finance?company=${c.id}`}>
              Посмотреть счета
            </Link>
          </div>
        )}
      </div>

      <Members c={c} owner={owner} onLeave={leave} />

      <div className="panel">
        <div className="sub-head">
          <h2 className="h3">Адреса доставки</h2>
          {!addr && (
            <button type="button" className="link-btn" onClick={() => setAddr(true)}>
              + добавить
            </button>
          )}
        </div>
        {c.addresses.length === 0 && !addr && <p className="muted small">Адресов нет: при заказе можно выбрать самовывоз со склада или отметить место на карте</p>}
        <ul className="addr-list">
          {c.addresses.map((a) => (
            <li key={a.id}>
              <span className="addr-ic">
                <Icon name="pin" size={16} />
              </span>
              <span className="addr-text">
                <b>{a.label}</b>
                <span className="small muted">{a.address}</span>
              </span>
              <button type="button" className="icon-btn-sm" onClick={() => removeAddress(c.id, a.id)} aria-label={`Удалить адрес ${a.label}`}>
                <Icon name="trash" size={14} />
              </button>
            </li>
          ))}
        </ul>
        {addr && <AddressAdder first={c.addresses.length === 0} onAdd={(a) => (addAddress(c.id, a.label, a.address, a.point), setAddr(false))} onCancel={() => setAddr(false)} />}
      </div>

      {/* Реквизиты — из ЕГР, руками не правятся. Изменилось что-то у организации — одна кнопка: перечитать ЕГР */}
      <div className="panel">
        <div className="sub-head">
          <h2 className="h3">Реквизиты</h2>
          {owner && (
            <button type="button" className="link-btn" disabled={syncing} onClick={() => void syncEgr()}>
              <Icon name="repeat" size={13} /> {syncing ? 'Проверяем в ЕГР…' : 'Обновить из ЕГР'}
            </button>
          )}
        </div>
        <dl className="kv">
          <dt>Организация</dt>
          <dd>{companyTitle(c)}</dd>
          <dt>{r.taxIdLabel}</dt>
          <dd className="mono">{c.taxId}</dd>
          <dt>Юр. адрес</dt>
          <dd>{c.address || '—'}</dd>
          <dt>Менеджер</dt>
          <dd>
            {c.manager.name}, {c.manager.phone}
          </dd>
        </dl>
      </div>

      <section>
        <div className="sub-head">
          <h2 className="h3">Заказы организации</h2>
          <Link className="link small" href={`/account/doc?kind=act&company=${c.id}`} target="_blank">
            <Icon name="print" size={13} /> Акт сверки
          </Link>
        </div>
        {mine.length ? (
          <div className="olist">
            {mine.map((o) => (
              <OrderRow key={o.id} o={o} now={now} by={placedBy(o)} />
            ))}
          </div>
        ) : (
          <p className="muted small">Заказов пока нет</p>
        )}
      </section>

      {mine.length === 0 && owner && (
        <div>
          <button
            type="button"
            className="link-btn danger"
            onClick={async () => {
              const ok = await confirmDialog({ title: c.form === 'ИП' ? 'Удалить ИП?' : 'Удалить организацию?', text: `${companyTitle(c)} пропадёт из кабинета вместе с сохранёнными адресами доставки.`, ok: 'Удалить', danger: true })
              if (!ok) return
              setGone(true)
              const err = removeCompany(c.id)
              if (err) {
                setGone(false)
                setError(err)
              } else leave(`${companyTitle(c)} удалено`)
            }}
          >
            {c.form === 'ИП' ? 'Удалить ИП' : 'Удалить организацию'}
          </button>
          {error && <div className="alert alert-error">{error}</div>}
        </div>
      )}
    </div>
  )
}

/**
 * Участники организации. Владелец приглашает сотрудников по номеру телефона и убирает их, когда человек уходит;
 * может передать организацию другому участнику. Участник видит список и может выйти из организации.
 */
function Members({ c, owner, onLeave }: { c: Company; owner: boolean; onLeave: (text: string) => void }) {
  const { me, userName, hasUser, memberName } = useAccount()
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const ownerName = userName(c.userId) ?? 'Владелец'
  return (
    <div className="panel stack">
      <div className="sub-head">
        <h2 className="h3">Кто заказывает</h2>
        {owner && !adding && (
          <button type="button" className="link-btn" onClick={() => setAdding(true)}>
            + пригласить
          </button>
        )}
      </div>
      <p className="small muted">Участники оформляют заказы на эту организацию и видят все её заказы. Приглашать, убирать участников и менять реквизиты может только владелец</p>
      <ul className="members">
        <li>
          <span className="avatar">{ownerName.slice(0, 1)}</span>
          <span>
            <b>{ownerName}</b>
            {c.userId === me?.id && <span className="dim"> · вы</span>}
            <span className="tiny dim block">Владелец</span>
          </span>
        </li>
        {c.members.map((m) => {
          const registered = hasUser(m.phone)
          const isMe = samePhone(m.phone, me?.phone)
          const name = memberName(m)
          return (
            <li key={m.phone}>
              <span className="avatar">{name.slice(0, 1)}</span>
              <span>
                <b>{name}</b>
                {isMe && <span className="dim"> · вы</span>}
                <span className="tiny dim block">
                  <span className="nowrap">{m.phone}</span> · {registered ? 'участник' : 'приглашён, ещё не заходил на сайт'}
                </span>
              </span>
              {owner && (
                <span className="row members-actions">
                  {registered && (
                    <button
                      type="button"
                      className="link-btn small"
                      onClick={async () => {
                        const ok = await confirmDialog({ title: `Передать ${companyTitle(c)}?`, text: `Владельцем станет ${name}: он сможет приглашать и убирать участников. Вы останетесь участником.`, ok: 'Передать' })
                        if (!ok) return
                        const err = transferOwnership(c.id, m.phone)
                        toast(err ? { text: err, tone: 'error', key: 'members' } : { text: `Владелец теперь ${name}`, key: 'members' })
                      }}
                    >
                      Сделать владельцем
                    </button>
                  )}
                  <button
                    type="button"
                    className="link-btn danger small"
                    onClick={async () => {
                      const ok = await confirmDialog({ title: `Убрать ${name}?`, text: 'Доступ к организации и её заказам закроется сразу. История заказов останется.', ok: 'Убрать', danger: true })
                      if (ok) removeMember(c.id, m.phone)
                    }}
                  >
                    Убрать
                  </button>
                </span>
              )}
              {!owner && isMe && (
                <button
                  type="button"
                  className="link-btn small"
                  onClick={async () => {
                    if (!(await confirmDialog({ title: 'Выйти из организации?', text: 'Заказы организации пропадут из вашего кабинета.', ok: 'Выйти', danger: true }))) return
                    onLeave(`Вы вышли из ${companyTitle(c)}`)
                    removeMember(c.id, m.phone)
                  }}
                >
                  Выйти
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {owner && c.accessRequests.length > 0 && (
        <div className="stack">
          {c.accessRequests.map((r) => (
            <div key={r.userId} className="alert alert-info action-alert">
              <Icon name="user" size={16} />
              <div>
                <b>{r.name} просит доступ</b>
                <span className="small">
                  <span className="nowrap">{r.phone}</span> · {date(r.at)}
                </span>
              </div>
              <span className="row">
                <button type="button" className="btn btn-sm btn-primary" onClick={() => approveAccess(c.id, r.userId)}>
                  Дать доступ
                </button>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => declineAccess(c.id, r.userId)}>
                  Отклонить
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
      {adding && (
        <form
          className="form-grid reveal"
          onSubmit={(e) => {
            e.preventDefault()
            const fd = new FormData(e.currentTarget)
            const err = inviteMember(c.id, String(fd.get('phone') ?? ''))
            if (err) return setError(err)
            setError('')
            setAdding(false)
            toast({ text: 'Доступ открыт. Сотрудник увидит организацию, когда войдёт на сайт с этим номером', key: 'members' })
          }}
        >
          <div className="field">
            <label htmlFor="m-phone">Телефон</label>
            <input className="input" id="m-phone" name="phone" type="tel" inputMode="tel" autoComplete="off" placeholder="+375 29 123-45-67" required onChange={() => setError('')} />
            <span className="tiny dim">Сотрудник войдёт по этому номеру кодом из SMS, имя укажет сам</span>
          </div>
          {error && <div className="alert alert-error full">{error}</div>}
          <div className="row full">
            <button className="btn btn-primary btn-sm">Пригласить</button>
            <button type="button" className="link-btn" onClick={() => (setAdding(false), setError(''))}>
              Отмена
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

'use client'

import { enterToNextField } from '@/lib/client/forms'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useEffect, useMemo, useState } from 'react'
import { CompanyLookup } from '@/components/CompanyLookup'
import { InlinePhoneLogin } from '@/components/AuthForms'
import { Icon } from '@/components/Icon'
import { toast } from '@/components/Toaster'
import { MapPicker, type Picked } from '@/components/MapPicker'
import { PostOfficePicker } from '@/components/PostOfficePicker'
import { Select } from '@/components/Select'
import { quoteTariff } from '@/lib/cms-content'
import { postOfficeTitle, type PostOffice } from '@/lib/europost'
import { setActiveBuyer, useAccount, useActiveBuyer, useAuth, useManagerSim } from '@/lib/client/auth'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { clearCart, normalizeCart, pruneCart, useCart } from '@/lib/client/cart'
import { colorName, useColors, useTariffs } from '@/lib/client/cms'
import { addAddress, addCompany, findCompanyByTaxId, placeOrder, priceLines, updateUser, type LineInput } from '@/lib/client/db'
import { geocode, kmFromWarehouse } from '@/lib/client/geo'
import { companyTitle, isOwner, PAY_METHOD, type PayMethod } from '@/lib/model'
import { fmtQty, formatMoney, roundMoney } from '@/lib/pricing'
import { findInRegistry, type RegistryEntry } from '@/lib/registry'

type Buyer = 'company' | 'person'

export default function CheckoutPage() {
  const { ready, user } = useAuth()
  const router = useRouter()
  const cart = useCart()
  const idx = useCatalogIndex()
  useEffect(() => {
    if (idx) {
      pruneCart(idx)
      normalizeCart(idx)
    }
  }, [idx])
  useManagerSim()
  const { companies, finance } = useAccount()
  const tariffs = useTariffs()
  const colors = useColors()
  const active = useActiveBuyer()
  const [tariffId, setTariffId] = useState('')
  const [addressId, setAddressId] = useState('')
  // Новый адрес — только с карты (точка + адрес по ней); у Европочты — отделение текстом
  const [picked, setPicked] = useState<Picked | null>(null)
  const [postOffice, setPostOffice] = useState<PostOffice | null>(null)
  const [km, setKm] = useState<number | null>(null)
  const [saveAddress, setSaveAddress] = useState(true)
  const [placing, setPlacing] = useState(false)
  const [addrError, setAddrError] = useState(false)
  const [personPay, setPersonPay] = useState<PayMethod | ''>('')
  const [personError, setPersonError] = useState('')
  // Новая организация прямо в оформлении: по УНП или названию. Создаётся вместе с заказом
  const [choice, setChoice] = useState<'auto' | 'new' | 'set'>('auto')
  const [newCo, setNewCo] = useState<RegistryEntry | null>(null)
  const [coError, setCoError] = useState(false)
  const [nameError, setNameError] = useState(false)

  // Не вошёл — номер подтверждается прямо здесь, в шаге «Покупатель» (InlinePhoneLogin), без страницы входа
  const guest = ready && !user

  // Покупатель — тот, кто выбран в шапке («Покупаю для»); смена здесь меняет и выбор в шапке
  // Впервые оформляет и организаций ещё нет — сразу предлагаем найти свою (частное лицо — в том же списке)
  const adding = choice === 'new' || (choice === 'auto' && companies.length === 0 && user?.activeBuyer !== 'person')
  const kind: Buyer = adding ? 'company' : active.kind
  const company = adding ? undefined : active.company

  /** Строки заказа: цветной вариант — с наценкой; под заказ и цветные меньше паллеты проверит менеджер */
  const lines: LineInput[] = useMemo(
    () =>
      idx
        ? cart.flatMap((l) => {
            const item = idx.get(l.s)
            if (!item) return []
            const color = colorName(colors, l.c) ?? undefined
            const underPallet = !!color && (!item.pq || l.q < item.pq)
            const onOrder = item.sk === 'order'
            return [{ item, qty: l.q, color, markup: color ? colors.markup : 0, check: underPallet || onOrder }]
          })
        : [],
    [cart, idx, colors],
  )
  const priced = useMemo(() => priceLines(lines), [lines])
  const discount = company ? roundMoney((priced.subtotal * company.discount) / 100) : 0
  const goods = roundMoney(priced.subtotal - discount)
  const quotes = useMemo(() => tariffs.filter((t) => t.on).map((t) => quoteTariff(t, priced.weight, goods, formatMoney, kind, km)), [tariffs, priced.weight, goods, kind, km])

  // Выбранный способ и адрес считаются до ранних выходов: от адреса зависит хук расстояния
  const quote = quotes.find((q) => q.t.id === tariffId && q.ok) ?? quotes.find((q) => q.ok)
  const tariff = quote?.t
  const pickup = tariff?.kind === 'pickup'
  const needsCheck = priced.lines.some((l) => l.check)
  const prepayAuto = company?.status === 'active' && !needsCheck
  const addresses = company?.addresses ?? []
  const isPost = tariff?.kind === 'post'
  const saved = addressId === 'new' || !addresses.length ? undefined : (addresses.find((a) => a.id === addressId) ?? addresses[0])
  const address = isPost ? (postOffice ? postOfficeTitle(postOffice) : undefined) : saved ? saved.address : picked?.address
  // Точка доставки для тарифов «за км»: с карты, у сохранённого адреса — его точка (у старых адресов — находим по тексту)
  const pointKey = isPost || pickup ? '' : saved ? `s:${saved.id}` : picked ? `p:${picked.point.lat},${picked.point.lon}` : ''
  useEffect(() => {
    if (!pointKey) return setKm(null)
    let alive = true
    const run = async () => {
      const p = saved ? (saved.lat != null && saved.lon != null ? { lat: saved.lat, lon: saved.lon } : await geocode(saved.address).catch(() => null)) : picked?.point
      const d = p ? await kmFromWarehouse(p) : null
      if (alive) setKm(d)
    }
    void run()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointKey])

  if (!ready || (cart.length > 0 && !idx)) return <div className="wrap"><div className="skeleton" style={{ height: 480, marginTop: 24 }} /></div>

  if (cart.length === 0 && !placing) {
    return (
      <div className="wrap">
        <div className="panel empty" style={{ marginTop: 24 }}>
          <h3>Корзина пуста</h3>
          <Link className="btn btn-primary" href="/catalog">
            Открыть каталог
          </Link>
        </div>
      </div>
    )
  }


  // Способы оплаты частного лица зависят от получения: картой — только на складе, наложенный — только почтой
  // Европочта — только наложенный платёж
  const personMethods: PayMethod[] = tariff?.cod === 'only' ? ['cod'] : ['erip', ...(pickup ? (['card'] as const) : []), ...(tariff?.cod === 'yes' ? (['cod'] as const) : [])]
  const pm: PayMethod = personPay && personMethods.includes(personPay) ? personPay : personMethods[0]

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!user || !tariff || !quote) return
    const f = new FormData(e.currentTarget)
    let person: { name: string; phone: string } | undefined
    // Имя спрашиваем один раз — при первом заказе
    let name = user.name
    if (kind === 'person') {
      person = { name: String(f.get('pname') ?? '').trim(), phone: String(f.get('pphone') ?? '').trim() }
      if (!person.name || person.phone.replace(/\D/g, '').length < 9) {
        setPersonError('Укажите имя и телефон: по ним свяжемся по заказу')
        document.getElementById('pname')?.focus()
        return
      }
      name ||= person.name
    } else {
      if (!name) {
        name = String(f.get('uname') ?? '').trim()
        if (!name) {
          setNameError(true)
          document.getElementById('uname')?.focus()
          return
        }
      }
      if (adding && (!newCo || findCompanyByTaxId(newCo.taxId) || findInRegistry(newCo.taxId)?.onSite)) {
        if (newCo) setNewCo(null)
        setCoError(true)
        document.getElementById('co-q')?.focus()
        return
      }
      if (!adding && !company) return
    }
    const addr = pickup ? undefined : address?.trim()
    if (!pickup && !addr) {
      setAddrError(true)
      document.getElementById('naddr')?.focus()
      return
    }
    if (!user.name) updateUser({ name })
    const target = adding && newCo ? addCompany({ form: newCo.form, name: newCo.name, taxId: newCo.taxId, address: newCo.address }) : company
    if (adding && target) setActiveBuyer(target.id)
    if (target && !pickup && !isPost && saveAddress && picked && !target.addresses.some((a) => a.address === picked.address)) addAddress(target.id, 'Адрес доставки', picked.address, picked.point)
    setPlacing(true)
    const o = placeOrder({
      companyId: target?.id ?? '',
      person,
      payMethod: kind === 'person' ? pm : 'invoice',
      lines,
      delivery: { code: tariff.id, title: tariff.title, cost: quote.cost, address: addr, pickup: pickup || undefined, payer: tariff.payer === 'us' || quote.cost === 0 ? 'us' : 'client', days: tariff.days },
      comment: String(f.get('comment') ?? ''),
    })
    clearCart()
    router.push(`/account/order?id=${o.id}&placed=1`)
  }

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/cart">Корзина</Link>
        <span>/</span>
        <span>Оформление</span>
      </nav>
      <h1 className="page-title" style={{ margin: '12px 0 18px' }}>
        Оформление заказа
      </h1>
      <form className="cart" onSubmit={submit} onKeyDown={enterToNextField}>
        <div className="stack">
          <section className="panel">
            <h2 className="h3 step-title">
              <span className="step-n">1</span> Покупатель
            </h2>
            {!user ? (
              <InlinePhoneLogin onDone={(known) => known && toast({ text: 'Вы вошли — покупатель и цены по вашему кабинету', key: 'login' })} />
            ) : (
              <>
            {/* Покупатель — тот, что выбран в шапке; сменить можно здесь же выпадающим списком (синхронно с шапкой).
                Ошибка тут дорогая — счёт уйдёт не на ту организацию, поэтому покупатель всегда на виду */}
            <Select
              aria-label="Покупатель"
              value={adding ? 'new' : kind === 'person' ? 'person' : (company?.id ?? '')}
              onChange={(v) => {
                setCoError(false)
                if (v === 'new') return setChoice('new')
                setChoice('set')
                setActiveBuyer(v)
                setAddressId('')
                setPersonError('')
              }}
              options={[
                ...companies.map((c) => ({
                  value: c.id,
                  label: companyTitle(c),
                  hint: [c.status === 'checking' ? 'реквизиты на проверке' : c.discount > 0 ? `скидка по договору ${c.discount}%` : 'цены каталога', !isOwner(c, user.id) ? 'вы участник' : ''].filter(Boolean).join(' · '),
                  group: 'Организации и ИП',
                })),
                { value: 'person', label: 'Частное лицо', hint: 'без реквизитов: ЕРИП, картой или при получении', group: 'Для себя' },
                { value: 'new', label: companies.length ? '+ Другая организация или ИП' : 'Организация или ИП', hint: 'найдём по УНП или названию' },
              ]}
            />
            {kind === 'company' && !user.name && (
              <div className="field" style={{ marginTop: 14 }}>
                <label htmlFor="uname">Ваше имя</label>
                <input className="input" id="uname" name="uname" autoComplete="name" placeholder="Как к вам обращаться" onChange={() => setNameError(false)} aria-invalid={nameError ? true : undefined} />
                {nameError && (
                  <span className="hint field-error" role="alert">
                    Как к вам обращаться?
                  </span>
                )}
              </div>
            )}
            {adding && (
              <>
                <CompanyLookup
                  mine={companies}
                  value={newCo}
                  invalid={coError}
                  onChange={(v) => (setNewCo(v), setCoError(false))}
                  onMine={(id) => (setChoice('set'), setActiveBuyer(id), setNewCo(null), setCoError(false))}
                />
                {coError && (
                  <span className="hint field-error" role="alert">
                    Найдите организацию по УНП или названию
                  </span>
                )}
              </>
            )}
            {kind === 'person' && (
              <div className="form-grid reveal" style={{ marginTop: 14 }}>
                {/* Имя и телефон — из профиля, здесь не меняются: телефон — это вход, имя правится в профиле.
                    Имени в профиле ещё нет — спрашиваем один раз, оно сохранится в профиль */}
                <div className="field">
                  <label htmlFor="pname">Имя и фамилия</label>
                  <input className="input" id="pname" name="pname" defaultValue={user.name} readOnly={!!user.name} onChange={() => setPersonError('')} aria-invalid={personError ? true : undefined} />
                  {!!user.name && (
                    <span className="tiny dim">
                      Имя меняется в{' '}
                      <Link className="link" href="/account/profile">
                        профиле
                      </Link>
                    </span>
                  )}
                </div>
                <div className="field">
                  <label htmlFor="pphone">Телефон</label>
                  <input className="input" id="pphone" name="pphone" type="tel" defaultValue={user.phone} readOnly={!!user.phone} onChange={() => setPersonError('')} />
                </div>
                {personError && (
                  <span className="hint field-error full" role="alert">
                    {personError}
                  </span>
                )}
              </div>
            )}
              </>
            )}
          </section>

          {/* Пока номер не подтверждён — следующие шаги видны, но не активны */}
          <div className={`stack${guest ? ' checkout-locked' : ''}`} inert={guest || undefined} aria-disabled={guest || undefined}>
          {(company || adding || kind === 'person') && (
            <section className="panel">
              <h2 className="h3 step-title">
                <span className="step-n">2</span> Получение
              </h2>
              <div className="opt-list">
                {quotes.map(({ t, cost, ok, reason, byKm }) => (
                  <label key={t.id} className={`opt${ok ? '' : ' opt-off'}`}>
                    <input type="radio" name="delivery" disabled={!ok} checked={ok && tariff?.id === t.id} onChange={() => setTariffId(t.id)} />
                    <span className="opt-body">
                      <b>{t.title}</b>
                      <span className="small muted">{t.note}</span>
                      <span className="tiny dim">
                        <Icon name="clock" size={12} /> {t.days}
                      </span>
                      {!ok && <span className="tiny warn-ink">Недоступно: {reason}</span>}
                    </span>
                    <span className="op">
                      {!ok ? '—' : t.kind === 'pickup' ? 'бесплатно' : cost === 0 ? 'бесплатно, за наш счёт' : byKm ? `от ${formatMoney(cost)}` : `≈ ${formatMoney(cost)}`}
                      {ok && cost > 0 && <span className="tiny dim block">{byKm ? 'точно — после адреса' : t.perKm > 0 && km != null ? `${km} км от склада` : 'перевозчику при получении'}</span>}
                    </span>
                  </label>
                ))}
              </div>
              {tariff && !pickup && (
                <div className="stack" style={{ marginTop: 14 }}>
                  {addresses.length > 0 && !isPost && (
                    <div className="field">
                      <label htmlFor="addr">Адрес доставки</label>
                      <Select
                        id="addr"
                        value={addressId || addresses[0].id}
                        onChange={setAddressId}
                        options={[...addresses.map((a) => ({ value: a.id, label: a.label, hint: a.address })), { value: 'new', label: 'Другой адрес…' }]}
                      />
                    </div>
                  )}
                  {isPost ? (
                    <div className="field reveal">
                      <span className="label">Отделение Европочты — на карте</span>
                      <PostOfficePicker value={postOffice} onChange={(p) => (setPostOffice(p), setAddrError(false))} invalid={addrError} />
                      {addrError && (
                        <span className="hint field-error" role="alert">
                          Выберите отделение, чтобы оформить заказ
                        </span>
                      )}
                    </div>
                  ) : (
                    (addressId === 'new' || addresses.length === 0) && (
                      <div className="field reveal">
                        <span className="label">Адрес доставки — на карте</span>
                        <MapPicker value={picked} onChange={(v) => (setPicked(v), setAddrError(false))} invalid={addrError} />
                        {addrError && (
                          <span className="hint field-error" role="alert">
                            Отметьте место доставки на карте, чтобы оформить заказ
                          </span>
                        )}
                        {(company || adding) && picked && (
                          <label className="check">
                            <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} /> Сохранить адрес в карточке организации
                          </label>
                        )}
                      </div>
                    )
                  )}
                  <p className="tiny dim">
                    Стоимость по весу заказа ≈ {fmtQty(priced.weight)} кг и тарифу перевозчика. {quote && quote.cost > 0 ? 'Доставку оплачиваете перевозчику при получении, в счёт она не входит' : 'Доставка за наш счёт'}
                  </p>
                </div>
              )}
            </section>
          )}

          {/* Организации платят по счёту. Отсрочку здесь не предлагаем: её разово согласует менеджер */}
          {kind === 'company' && (company || adding) && (
            <section className="panel">
              <h2 className="h3 step-title">
                <span className="step-n">3</span> Оплата
              </h2>
              <div className="pay-box pay-info">
                <Icon name="doc" size={20} />
                <div>
                  <b>По счёту, безналичный расчёт</b>
                  <p className="small">
                    {prepayAuto ? 'Всё в наличии: счёт сформируется сразу после заказа' : needsCheck ? 'В заказе есть позиции под заказ или цветные меньше паллеты — менеджер проверит наличие и выставит счёт' : 'Счёт придёт в кабинет после проверки реквизитов'}. Сборка — после поступления оплаты
                  </p>
                </div>
              </div>
            </section>
          )}

          {kind === 'person' && tariff && (
            <section className="panel">
              <h2 className="h3 step-title">
                <span className="step-n">3</span> Оплата
              </h2>
              <div className="opt-list">
                {personMethods.map((m) => (
                  <label key={m} className="opt">
                    <input type="radio" name="pm" checked={pm === m} onChange={() => setPersonPay(m)} />
                    <span className="opt-body">
                      <b>{PAY_METHOD[m]}</b>
                      <span className="small muted">
                        {m === 'erip'
                          ? needsCheck
                            ? 'Номер счёта в ЕРИП придёт в кабинет после подтверждения наличия'
                            : 'Номер счёта в ЕРИП придёт в кабинет сразу после заказа: услуга «E-POS — оплата товаров и услуг»'
                          : m === 'card'
                            ? 'Оплата на складе в Гродно при получении заказа'
                            : 'Оплата в отделении Европочты при получении'}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          )}

          {(company || adding || kind === 'person') && (
            <section className="panel">
              <h2 className="h3 step-title">
                <span className="step-n">4</span> Дополнительно
              </h2>
              <div className="form-grid">
                <div className="field full">
                  <label htmlFor="comment">
                    Комментарий к заказу <span className="dim">— необязательно</span>
                  </label>
                  <textarea className="input" id="comment" name="comment" rows={2} placeholder="Время приёмки, вопросы по заказу…" />
                </div>
              </div>
            </section>
          )}
          </div>
        </div>

        <aside className="summary">
          <h2 className="h3">Ваш заказ</h2>
          <ul className="sum-lines">
            {priced.lines.map((l, i) => (
              <li key={`${l.s}-${i}`}>
                <span>
                  {l.name}
                  {l.color && <span className="tiny block">Цвет: {l.color}</span>}
                  <span className="tiny dim block">
                    {fmtQty(l.qty)} {l.unit} × {formatMoney(l.price)}
                  </span>
                </span>
                <span className="mono">{formatMoney(l.total)}</span>
              </li>
            ))}
          </ul>
          <div className="line">
            <span>Товары</span>
            <span className="mono">{formatMoney(priced.subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="line good">
              <span>Скидка по договору {company?.discount}%</span>
              <span className="mono">−{formatMoney(discount)}</span>
            </div>
          )}
          <div className="line total">
            <span>{kind === 'person' && pm !== 'erip' ? 'К оплате при получении' : 'К оплате по счёту'}</span>
            <span className="mono">{formatMoney(goods)}</span>
          </div>
          <div className="line ship-line">
            <span>Доставка</span>
            <span className="mono">{!quote ? '—' : quote.cost ? `≈ ${formatMoney(quote.cost)}` : 'бесплатно'}</span>
          </div>
          {quote && quote.cost > 0 && <p className="tiny dim">Доставка оплачивается перевозчику при получении и в счёт не входит</p>}
          <button className="btn btn-primary btn-lg btn-block" disabled={!user || (kind === 'company' && !company && !adding) || !tariff || placing || priced.lines.length === 0}>
            Оформить заказ
          </button>
          {guest && <p className="tiny dim center">Подтвердите номер телефона в шаге «Покупатель» — и заказ можно оформлять</p>}
        </aside>
      </form>
    </div>
  )
}

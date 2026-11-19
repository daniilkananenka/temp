'use client'

import { useEffect, useMemo } from 'react'
import { companiesOf, financeOf, samePhone, type Company, type Order } from '../model'
import { useCatalogIndex } from './catalog-index'
import { db, ensureDemoSeeded, tick, updateUser, useDB } from './db'
import { useHydrated } from './store'

/** Текущий пользователь; для демо-входа дожидается сборки демо-данных из каталога. */
export function useAuth() {
  const hydrated = useHydrated()
  const s = useDB()
  const seeding = s.session === '__demo_loading__'
  const idx = useCatalogIndex(seeding)
  useEffect(() => {
    if (seeding && idx) ensureDemoSeeded(idx)
  }, [seeding, idx])
  const user = s.session ? s.users.find((u) => u.id === s.session) ?? null : null
  return { ready: hydrated && !seeding, user }
}

/** Действия менеджера по таймеру: пока есть ожидающие шаги, проверяем раз в 2 секунды. */
export function useManagerSim() {
  const hydrated = useHydrated()
  useEffect(() => {
    if (!hydrated) return
    let timer: ReturnType<typeof setTimeout>
    const run = () => {
      const pending = tick()
      if (pending) timer = setTimeout(run, 2000)
    }
    run()
    // Новые ожидающие шаги (оформили заказ, запросили отсрочку) — перезапуск
    const unsub = db.subscribe(() => {
      clearTimeout(timer)
      timer = setTimeout(run, 2000)
    })
    return () => {
      clearTimeout(timer)
      unsub()
    }
  }, [hydrated])
}

/**
 * Данные кабинета пользователя: организации, к которым у него есть доступ (свои и куда пригласили),
 * все заказы этих организаций (кем бы из участников они ни были оформлены), его заказы как частного лица,
 * заявки и финансы по каждой организации.
 */
export function useAccount() {
  const s = useDB()
  const uid = s.session
  return useMemo(() => {
    const now = Date.now()
    const me = s.users.find((u) => u.id === uid)
    const companies = companiesOf(s.companies, me)
    const ids = new Set(companies.map((c) => c.id))
    const orders = s.orders.filter((o) => (o.companyId ? ids.has(o.companyId) : o.userId === uid)).sort((a, b) => b.createdAt - a.createdAt)
    const requests = s.requests.filter((r) => r.userId === uid)
    const finance = new Map(companies.map((c) => [c.id, financeOf(c, s.orders, now)]))
    const companyOf = (o: Order): Company | undefined => companies.find((c) => c.id === o.companyId)
    /** Кто оформил заказ: имя участника; «вы» — если сам пользователь */
    const placedBy = (o: Order) => (o.userId === uid ? 'вы' : (s.users.find((u) => u.id === o.userId)?.name ?? 'участник организации'))
    const userName = (id: string) => s.users.find((u) => u.id === id)?.name
    /** Есть ли на сайте аккаунт с этим номером (приглашённый уже заходил) */
    const hasUser = (phone: string) => s.users.some((u) => samePhone(u.phone, phone))
    /** Как показать участника: имя из его аккаунта, иначе сохранённое (из запроса доступа), иначе «Участник» */
    const memberName = (m: { phone: string; name: string }) => s.users.find((u) => samePhone(u.phone, m.phone))?.name || m.name || 'Участник'
    return { now, me, companies, orders, requests, finance, companyOf, placedBy, userName, hasUser, memberName }
  }, [s, uid])
}

export type ActiveBuyer = { kind: 'person'; company?: undefined; companies: Company[] } | { kind: 'company'; company: Company; companies: Company[] }

/**
 * Для кого сейчас покупает пользователь — выбор в шапке («Покупаю для»). От него — цены в каталоге,
 * скидка в корзине и покупатель в оформлении. Кабинет показывает всё сразу, выбор на него не влияет.
 * Не выбрано — как при регистрации: частное лицо или первая организация.
 */
export function useActiveBuyer(): ActiveBuyer {
  const s = useDB()
  return useMemo(() => {
    const me = s.users.find((u) => u.id === s.session)
    const companies = companiesOf(s.companies, me)
    const pick = me?.activeBuyer
    if (pick === 'person') return { kind: 'person', companies }
    const chosen = companies.find((c) => c.id === pick)
    if (chosen) return { kind: 'company', company: chosen, companies }
    if (me?.buyer === 'person' || !companies.length) return { kind: 'person', companies }
    return { kind: 'company', company: companies[0], companies }
  }, [s])
}
export const setActiveBuyer = (v: 'person' | string) => updateUser({ activeBuyer: v })

/** Договорная скидка выбранного покупателя — чтобы показать «вашу» цену в каталоге. У частного лица её нет */
export function useContractDiscount(): { pct: number; name: string } | null {
  const b = useActiveBuyer()
  const c = b.company
  return c && c.status === 'active' && c.discount > 0 ? { pct: c.discount, name: `«${c.name}»` } : null
}

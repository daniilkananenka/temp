'use client'

import { useEffect, useMemo } from 'react'
import { DAY, financeOf, type Company, type Order } from '../model'
import { useCatalogIndex } from './catalog-index'
import { db, ensureDemoSeeded, tick, useDB } from './db'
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

/** Данные кабинета пользователя: его юрлица, заказы, заявки и финансы по каждому юрлицу. */
export function useAccount() {
  const s = useDB()
  const uid = s.session
  return useMemo(() => {
    const now = Date.now()
    const companies = s.companies.filter((c) => c.userId === uid)
    const orders = s.orders.filter((o) => o.userId === uid).sort((a, b) => b.createdAt - a.createdAt)
    const requests = s.requests.filter((r) => r.userId === uid)
    const finance = new Map(companies.map((c) => [c.id, financeOf(c, orders, now)]))
    const companyOf = (o: Order): Company | undefined => companies.find((c) => c.id === o.companyId)
    return { now, companies, orders, requests, finance, companyOf }
  }, [s, uid])
}

export const daysBetween = (a: number, b: number) => Math.round((a - b) / DAY)

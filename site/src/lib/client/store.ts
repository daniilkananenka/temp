'use client'

import { useSyncExternalStore } from 'react'

/**
 * Маленькое реактивное хранилище поверх localStorage.
 * Демо работает без сервера: у каждого посетителя своя «песочница» в браузере,
 * поэтому тестовый аккаунт нельзя сломать для других. В рабочей версии вместо
 * этого слоя — API сервера заказов (Medusa) и ERP.
 */
export function createStore<T>(key: string, init: () => T, migrate?: (v: unknown) => T | null) {
  let state: T | undefined
  const listeners = new Set<() => void>()
  const serverState = init()

  const read = (): T => {
    if (state !== undefined) return state
    try {
      const raw = localStorage.getItem(key)
      if (raw) {
        const parsed = JSON.parse(raw)
        const v = migrate ? migrate(parsed) : (parsed as T)
        if (v) {
          // Проверка выкинула лишнее — сохраняем очищенную версию, чтобы мусор не оставался в браузере
          const clean = JSON.stringify(v)
          if (clean !== raw) localStorage.setItem(key, clean)
          return (state = v)
        }
        localStorage.removeItem(key)
      }
    } catch {
      /* приватный режим или битые данные — начинаем с чистого листа, битую запись убираем */
      try {
        localStorage.removeItem(key)
      } catch {}
    }
    return (state = init())
  }

  const emit = () => listeners.forEach((l) => l())

  const set = (next: T | ((prev: T) => T)) => {
    state = typeof next === 'function' ? (next as (p: T) => T)(read()) : next
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch {
      /* квота или запрет — работаем в памяти */
    }
    emit()
  }

  const subscribe = (l: () => void) => {
    listeners.add(l)
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        state = undefined
        emit()
      }
    }
    if (listeners.size === 1) window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(l)
      if (listeners.size === 0) window.removeEventListener('storage', onStorage)
    }
  }

  function use(): T
  function use<S>(selector: (s: T) => S): S
  function use<S>(selector?: (s: T) => S) {
    const sel = selector ?? ((s: T) => s as unknown as S)
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return useSyncExternalStore(subscribe, () => sel(read()), () => sel(serverState))
  }

  return { get: read, set, subscribe, use }
}

/** true после гидратации — чтобы не мигать «пустым» состоянием до чтения localStorage. */
const noop = () => () => {}
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false)

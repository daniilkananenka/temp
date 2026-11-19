'use client'

import { findInRegistry, searchRegistry, type RegistryEntry } from '../registry'

/**
 * Поиск организации в ЕГР (egr.gov.by, описание — New_egr_API.docx): по УНП — getShortInfoByRegNum + getAddressByRegNum,
 * по названию — getShortInfoByRegName. ЕГР требует ключ, а ключ в браузер не отдаём, поэтому запрос идёт через
 * наш сервер — его адрес в NEXT_PUBLIC_EGR_URL. Пока его нет (демо), в ЕГР не ходим вовсе и сразу ищем в тестовом
 * списке (lib/registry.ts) — без ожидания. Ручного ввода реквизитов нет: УНП в ЕГР есть всегда, если номер верный.
 */
const BASE = process.env.NEXT_PUBLIC_EGR_URL

export type EgrEntry = RegistryEntry & { active: boolean; state?: string }
/** source: 'egr' — ответ ЕГР, 'demo' — демо без ЕГР (или наш сервер не ответил): ответ из тестового списка */
export type EgrResult<T> = { source: 'egr' | 'demo'; data: T }

type Row = Record<string, unknown>
const low = (o: unknown): Row => (o && typeof o === 'object' ? Object.fromEntries(Object.entries(o as Row).map(([k, v]) => [k.toLowerCase(), v])) : {})
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '')

async function get(path: string, ms = 5000): Promise<Row[]> {
  if (!BASE) throw new Error('ЕГР не подключён — демо')
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), ms)
  try {
    const r = await fetch(`${BASE}/${path}`, { signal: ctl.signal, headers: { Accept: 'application/json' } })
    if (r.status === 204 || r.status === 404) return []
    if (!r.ok) throw new Error(`ЕГР: ${r.status}`)
    const j: unknown = await r.json()
    return (Array.isArray(j) ? j : [j]).map(low)
  } finally {
    clearTimeout(t)
  }
}

const FORM = /^(ООО|ОАО|ЗАО|ОДО|ЧУП|ЧТУП|ЧПУП|ЧП|УП|КФХ|СООО|ИООО|ИП)\s+(.+)$/
const unquote = (s: string) => s.replace(/^["«„]+|["»“]+$/g, '').trim()

/** Строка краткой информации ЕГР → организация */
function fromShort(r: Row): EgrEntry | null {
  const taxId = str(r.ngrn)
  if (!taxId) return null
  const short = str(r.vn) || str(r.vnaim)
  const fio = str(r.vfio)
  const m = short.match(FORM)
  const form = m ? m[1] : fio ? 'ИП' : 'ООО'
  const name = m ? unquote(m[2]) : unquote(short || fio)
  const state = str(low(r.nsi00219).vnsostk)
  return { taxId, form, name, address: '', active: !state || /действ/i.test(state), state: state || undefined }
}

/** Адрес из getAddressByRegNum одной строкой: «230005, г. Гродно, ул. Советская, 1» */
function addressOf(r: Row): string {
  const np = [str(low(r.nsi00239).vnptk), str(r.vnp)].filter(Boolean).join(' ')
  const street = [str(low(r.nsi00226).vnsfk), str(r.vulitsa)].filter(Boolean).join(' ')
  return [str(r.nindex), str(r.vregion), str(r.vdistrict), np, street, str(r.vdom), str(r.vkorp) && `корп. ${str(r.vkorp)}`, str(r.vpom) && `пом. ${str(r.vpom)}`].filter(Boolean).join(', ')
}

const demo = (e: RegistryEntry): EgrEntry => ({ ...e, active: !e.state })

/** По УНП: data — организация или null (в ЕГР такого номера нет) */
export async function egrByTaxId(taxId: string): Promise<EgrResult<EgrEntry | null>> {
  try {
    const [short] = await get(`getShortInfoByRegNum/${taxId}`)
    const e = short ? fromShort(short) : null
    if (e) {
      const [addr] = await get(`getAddressByRegNum/${taxId}`).catch(() => [])
      if (addr) e.address = addressOf(addr)
    }
    return { source: 'egr', data: e }
  } catch {
    const r = findInRegistry(taxId)
    return { source: 'demo', data: r ? demo(r) : null }
  }
}

/** По части названия — до 8 совпадений */
export async function egrByName(q: string): Promise<EgrResult<EgrEntry[]>> {
  try {
    const rows = await get(`getShortInfoByRegName/${encodeURIComponent(q.trim())}`)
    return { source: 'egr', data: rows.map(fromShort).filter((e): e is EgrEntry => !!e).slice(0, 8) }
  } catch {
    return { source: 'demo', data: searchRegistry(q).map(demo) }
  }
}

/** Адрес для организации, выбранной из поиска по названию (там адреса нет) */
export async function egrAddress(taxId: string): Promise<string> {
  try {
    const [addr] = await get(`getAddressByRegNum/${taxId}`)
    return addr ? addressOf(addr) : ''
  } catch {
    return findInRegistry(taxId)?.address ?? ''
  }
}

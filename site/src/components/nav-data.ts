import type { IndexItem } from '@/lib/catalog'

export type NavInfoItem = {
  href: string
  label: string
}

export const NAV_INFO_LINKS: NavInfoItem[] = [
  { href: '/info/delivery', label: 'Доставка' },
  { href: '/contacts', label: 'Контакты' },
  { href: '/news', label: 'Блог' },
]

export const MOBILE_MENU_OPEN_EVENT = 'amina:toggle-mobile-menu'
export const MOBILE_MENU_CLOSE_EVENT = 'amina:close-mobile-menu'
export const MOBILE_MENU_STATE_EVENT = 'amina:mobile-menu-state'

export function toggleMobileMenu() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(MOBILE_MENU_OPEN_EVENT))
}

export function closeMobileMenu() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(MOBILE_MENU_CLOSE_EVENT))
}

export type CategoryMeta = {
  icon: string
  bg: string
  fg: string
}

export const CATEGORY_META: Record<string, CategoryMeta> = {
  'gorshki-i-kontejnery': { icon: 'catPot', bg: '#fbefe8', fg: '#b8562b' },
  'kassety-poddony-ramki': { icon: 'catCassette', bg: '#e8f6ee', fg: '#0c7a48' },
  'kashpo-i-vazony': { icon: 'catPlanter', bg: '#f7edf3', fg: '#a33b6f' },
  'grunty-i-udobreniya': { icon: 'catSoil', bg: '#fbf3e0', fg: '#a66f0c' },
  'ukryvnye-materialy': { icon: 'catCover', bg: '#eaf3fb', fg: '#2067a8' },
  'opory-i-upakovka-koma': { icon: 'catSupport', bg: '#e6f4f2', fg: '#147870' },
  inventar: { icon: 'catTools', bg: '#eef0fa', fg: '#4954a6' },
}

export const DEFAULT_CATEGORY_META: CategoryMeta = {
  icon: 'box',
  bg: '#eef2f0',
  fg: '#1f6e4a',
}

export function categoryMeta(slug: string): CategoryMeta {
  return CATEGORY_META[slug] ?? DEFAULT_CATEGORY_META
}

export const POPULAR_TERMS = [
  'горшок литой',
  'горшок мягкий',
  'горшок высокий',
  'кассета',
  'поддон для кассет',
  'агроткань',
  'спанбонд',
  'субстрат',
  'осмокот',
  'кашпо',
  'бамбуковая опора',
  'сетка затеняющая',
]

const normTerm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[\s,.()«»"-]+/g, ' ').trim()

/** Подбирает подсказки «Часто ищут» с учётом вводимого текста (единая логика для ПК и телефона). */
export function suggestPopularTerms(
  query: string,
  idx: Map<string, IndexItem> | null,
  matches: IndexItem[],
  maxEmpty = 10,
): string[] {
  const q = normTerm(query)
  if (!q) return POPULAR_TERMS.slice(0, maxEmpty)

  const seen = new Set<string>()
  const out: string[] = []
  const push = (term: string) => {
    const clean = term.trim()
    const key = normTerm(clean)
    if (!clean || !key || seen.has(key)) return
    seen.add(key)
    out.push(clean)
  }

  const tokens = q.split(' ').filter(Boolean)
  for (const term of POPULAR_TERMS) {
    const nt = normTerm(term)
    if (tokens.every((t) => nt.includes(t))) push(term)
  }

  if (out.length < 6 && idx && matches.length > 0) {
    const counts = new Map<string, number>()
    for (const item of matches.slice(0, 40)) {
      const words = item.n
        .toLowerCase()
        .replace(/ё/g, 'е')
        .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 2)
      for (let i = 0; i < words.length; i++) {
        const w1 = words[i]
        if (w1.includes(tokens[0])) {
          counts.set(w1, (counts.get(w1) ?? 0) + 1)
          if (i + 1 < words.length && words[i + 1].length >= 2) {
            const bi = `${w1} ${words[i + 1]}`
            counts.set(bi, (counts.get(bi) ?? 0) + 1)
          }
        }
      }
    }
    const ranked = [...counts.entries()]
      .filter(([phrase]) => normTerm(phrase) !== q)
      .sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)
      .slice(0, 8)
    for (const [phrase] of ranked) {
      if (out.length >= 8) break
      push(phrase)
    }
  }

  if (out.length === 0) {
    for (const term of POPULAR_TERMS.slice(0, 6)) push(term)
  }

  return out.slice(0, 8)
}

export function pluralProducts(n: number): string {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs >= 11 && abs <= 14) return 'товаров'
  if (last === 1) return 'товар'
  if (last >= 2 && last <= 4) return 'товара'
  return 'товаров'
}

'use client'

import { useEffect } from 'react'

export type PaletteId = 'meadow' | 'grass'

export type PaletteColors = {
  paper: string
  surface: string
  surface2: string
  ink: string
  ink2: string
  line: string
  green: string
  green700: string
  green050: string
  clay: string
  sale: string
  cardBg: string
  cardBg2: string
  cardLine: string
  tagBg: string
  tagInk: string
  topbarBg: string
  bannerNewyear1: string
  bannerNewyear2: string
  bannerNewyearChipBg: string
  bannerNewyearChipInk: string
  bannerStrawberry1: string
  bannerStrawberry2: string
  bannerStrawberryChipBg: string
  bannerStrawberryChipInk: string
  bannerPots1: string
  bannerPots2: string
  bannerPotsChipBg: string
  bannerPotsChipInk: string
  tileStrawberry1: string
  tileStrawberry2: string
  tileBlueberry1: string
  tileBlueberry2: string
  tilePots1: string
  tilePots2: string
  tileCassettes1: string
  tileCassettes2: string
  bannerSat: number
}

export type PalettePreset = {
  id: PaletteId
  name: string
  colors: PaletteColors
}

const TAB_PALETTE_KEY = 'amina-palette-tab'

export const PALETTE_PRESETS: Record<PaletteId, PalettePreset> = {
  meadow: {
    id: 'meadow',
    name: 'Луг и терракота',
    colors: {
      paper: '#fefefd',
      surface: '#fefefd',
      surface2: '#f3f2eb',
      ink: '#18272c',
      ink2: '#4f5d5c',
      line: '#e7e6dd',
      green: '#0c6038',
      green700: '#084729',
      green050: '#e6f0ea',
      clay: '#a83f3a',
      sale: '#a83f3a',
      cardBg: '#f5f4ee',
      cardBg2: '#ebeae1',
      cardLine: '#e1e0d5',
      tagBg: '#243c46',
      tagInk: '#f6f6f0',
      topbarBg: '#f7f6f0',
      bannerNewyear1: '#e0f2fa',
      bannerNewyear2: '#cde8f5',
      bannerNewyearChipBg: '#f29149',
      bannerNewyearChipInk: '#ffffff',
      bannerStrawberry1: '#fbe7ec',
      bannerStrawberry2: '#f6d4de',
      bannerStrawberryChipBg: '#eb646b',
      bannerStrawberryChipInk: '#ffffff',
      bannerPots1: '#e8f5e6',
      bannerPots2: '#d5ecd2',
      bannerPotsChipBg: '#fad14b',
      bannerPotsChipInk: '#2b2204',
      tileStrawberry1: '#f7b8c8',
      tileStrawberry2: '#f2a4b8',
      tileBlueberry1: '#92dcf7',
      tileBlueberry2: '#7bd0f0',
      tilePots1: '#a6d46c',
      tilePots2: '#92c755',
      tileCassettes1: '#fad14b',
      tileCassettes2: '#f3c230',
      bannerSat: 100,
    },
  },
  grass: {
    id: 'grass',
    name: 'Сочная трава',
    colors: {
      paper: '#fafcfa',
      surface: '#fafcfa',
      surface2: '#f0f3ef',
      ink: '#122413',
      ink2: '#485849',
      line: '#e3e8e2',
      green: '#007502',
      green700: '#005902',
      green050: '#e7f4e7',
      clay: '#c2291e',
      sale: '#c2291e',
      cardBg: '#f2f5f1',
      cardBg2: '#e8ede7',
      cardLine: '#dee5dc',
      tagBg: '#0f2d11',
      tagInk: '#f4faf4',
      topbarBg: '#f4f7f3',
      bannerNewyear1: '#e0f2fa',
      bannerNewyear2: '#cde8f5',
      bannerNewyearChipBg: '#f29149',
      bannerNewyearChipInk: '#ffffff',
      bannerStrawberry1: '#fbe7ec',
      bannerStrawberry2: '#f6d4de',
      bannerStrawberryChipBg: '#eb646b',
      bannerStrawberryChipInk: '#ffffff',
      bannerPots1: '#e8f5e6',
      bannerPots2: '#d5ecd2',
      bannerPotsChipBg: '#fad14b',
      bannerPotsChipInk: '#2b2204',
      tileStrawberry1: '#f7b8c8',
      tileStrawberry2: '#f2a4b8',
      tileBlueberry1: '#92dcf7',
      tileBlueberry2: '#7bd0f0',
      tilePots1: '#a6d46c',
      tilePots2: '#92c755',
      tileCassettes1: '#fad14b',
      tileCassettes2: '#f3c230',
      bannerSat: 100,
    },
  },
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const n = parseInt(full, 16)
  if (Number.isNaN(n)) return [29, 92, 60]
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  return '#' + [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('')
}

function mixHex(a: string, b: string, weightB: number): string {
  const [r1, g1, b1] = hexToRgb(a)
  const [r2, g2, b2] = hexToRgb(b)
  const w = Math.max(0, Math.min(1, weightB))
  return rgbToHex(r1 * (1 - w) + r2 * w, g1 * (1 - w) + g2 * w, b1 * (1 - w) + b2 * w)
}

function relLum(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function autoInk(hex: string): { ink: string; sub: string } {
  if (relLum(hex) > 0.36) {
    const ink = mixHex(hex, '#101c13', 0.8)
    const sub = mixHex(hex, '#1f2e22', 0.65)
    return { ink, sub }
  }
  return { ink: '#ffffff', sub: 'rgb(255 255 255 / 88%)' }
}

function applyColorsToRoot(c: PaletteColors) {
  const root = document.documentElement.style
  const bNy = autoInk(mixHex(c.bannerNewyear1, c.bannerNewyear2, 0.3))
  const bSt = autoInk(mixHex(c.bannerStrawberry1, c.bannerStrawberry2, 0.3))
  const bPt = autoInk(mixHex(c.bannerPots1, c.bannerPots2, 0.3))
  const tSt = autoInk(mixHex(c.tileStrawberry1, c.tileStrawberry2, 0.3))
  const tBl = autoInk(mixHex(c.tileBlueberry1, c.tileBlueberry2, 0.3))
  const tPt = autoInk(mixHex(c.tilePots1, c.tilePots2, 0.3))
  const tCs = autoInk(mixHex(c.tileCassettes1, c.tileCassettes2, 0.3))

  const vars: Record<string, string> = {
    '--paper': c.paper,
    '--surface': c.surface,
    '--surface-2': c.surface2,
    '--surface-3': mixHex(c.surface2, c.ink, 0.06),
    '--ink': c.ink,
    '--ink-2': c.ink2,
    '--ink-3': mixHex(c.ink2, c.paper, 0.35),
    '--line': c.line,
    '--line-2': mixHex(c.line, c.ink, 0.1),
    '--green': c.green,
    '--green-700': c.green700,
    '--green-500': mixHex(c.green, '#ffffff', 0.16),
    '--green-300': mixHex(c.green, '#ffffff', 0.52),
    '--green-050': c.green050,
    '--clay': c.clay,
    '--clay-050': mixHex(c.clay, '#ffffff', 0.88),
    '--sale': c.sale,
    '--sale-soft': mixHex(c.sale, '#ffffff', 0.88),
    '--card-bg': c.cardBg,
    '--card-bg-2': c.cardBg2,
    '--card-line': c.cardLine,
    '--tag-bg': c.tagBg,
    '--tag-ink': c.tagInk,
    '--topbar-bg': c.topbarBg,
    '--banner-newyear-1': c.bannerNewyear1,
    '--banner-newyear-2': c.bannerNewyear2,
    '--banner-newyear-ink': bNy.ink,
    '--banner-newyear-sub': bNy.sub,
    '--banner-newyear-chip-bg': c.bannerNewyearChipBg,
    '--banner-newyear-chip-ink': c.bannerNewyearChipInk,
    '--banner-strawberry-1': c.bannerStrawberry1,
    '--banner-strawberry-2': c.bannerStrawberry2,
    '--banner-strawberry-ink': bSt.ink,
    '--banner-strawberry-sub': bSt.sub,
    '--banner-strawberry-chip-bg': c.bannerStrawberryChipBg,
    '--banner-strawberry-chip-ink': c.bannerStrawberryChipInk,
    '--banner-pots-1': c.bannerPots1,
    '--banner-pots-2': c.bannerPots2,
    '--banner-pots-ink': bPt.ink,
    '--banner-pots-sub': bPt.sub,
    '--banner-pots-chip-bg': c.bannerPotsChipBg,
    '--banner-pots-chip-ink': c.bannerPotsChipInk,
    '--tile-strawberry-1': c.tileStrawberry1,
    '--tile-strawberry-2': c.tileStrawberry2,
    '--tile-strawberry-ink': tSt.ink,
    '--tile-blueberry-1': c.tileBlueberry1,
    '--tile-blueberry-2': c.tileBlueberry2,
    '--tile-blueberry-ink': tBl.ink,
    '--tile-pots-1': c.tilePots1,
    '--tile-pots-2': c.tilePots2,
    '--tile-pots-ink': tPt.ink,
    '--tile-cassettes-1': c.tileCassettes1,
    '--tile-cassettes-2': c.tileCassettes2,
    '--tile-cassettes-ink': tCs.ink,
    '--banner-sat': `${c.bannerSat}%`,
  }

  for (const [k, v] of Object.entries(vars)) {
    root.setProperty(k, v)
  }

  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', c.surface)
  }
}

function isPaletteId(v: string | null | undefined): v is PaletteId {
  return v === 'meadow' || v === 'grass'
}

/**
 * Применяет палитру по query-параметру `?palette=meadow` («Луг») или `?palette=grass` («Сочная трава»).
 * Выбор хранится в sessionStorage (отдельно для каждой вкладки), чтобы оба варианта можно было
 * открыть рядом и сравнивать без взаимного перезаписывания. Плавающей кнопки «Палитра» нет.
 */
export function PaletteConfigurator() {
  useEffect(() => {
    let id: PaletteId = 'grass'
    try {
      const sp = new URLSearchParams(window.location.search)
      const qp = sp.get('palette')
      if (isPaletteId(qp)) {
        id = qp
        window.sessionStorage.setItem(TAB_PALETTE_KEY, id)
      } else {
        const saved = window.sessionStorage.getItem(TAB_PALETTE_KEY)
        if (isPaletteId(saved)) id = saved
      }
    } catch {
      // ignore storage errors
    }
    applyColorsToRoot(PALETTE_PRESETS[id].colors)
    document.documentElement.dataset.palette = id
  }, [])

  return null
}

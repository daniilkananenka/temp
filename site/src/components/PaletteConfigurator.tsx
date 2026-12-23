'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Icon } from './Icon'

export type PaletteId = 'air' | 'meadow' | 'grass' | 'current'

export type PaletteColors = {
  // Base tokens
  paper: string
  surface: string
  surface2: string
  ink: string
  ink2: string
  line: string
  // Accents
  green: string
  green700: string
  green050: string
  clay: string
  sale: string
  // Product cards
  cardBg: string
  cardBg2: string
  cardLine: string
  tagBg: string
  tagInk: string
  // Header chrome
  topbarBg: string
  // Hero banners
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
  // Quick tiles
  tileStrawberry1: string
  tileStrawberry2: string
  tileBlueberry1: string
  tileBlueberry2: string
  tilePots1: string
  tilePots2: string
  tileCassettes1: string
  tileCassettes2: string
  // Global banner filter
  bannerSat: number // 0..120 (%)
}

export type PalettePreset = {
  id: PaletteId
  name: string
  subtitle: string
  colors: PaletteColors
}

export const PALETTE_STORAGE_KEY = 'amina-palette-config-v10'

export const PALETTE_PRESETS: PalettePreset[] = [
  {
    id: 'air',
    name: 'Лёгкая пастель',
    subtitle: 'Воздушная: свежий зелёный #208326, молочные тинты, нежные плитки',
    colors: {
      paper: '#fcfdfb',
      surface: '#fcfdfb',
      surface2: '#f2f5f2',
      ink: '#223026',
      ink2: '#5b695f',
      line: '#e7ede7',
      green: '#208326',
      green700: '#18661d',
      green050: '#e8f5e9',
      clay: '#e0636a',
      sale: '#e0636a',
      cardBg: '#f4f7f4',
      cardBg2: '#ebf0eb',
      cardLine: '#e2e9e2',
      tagBg: '#3f5748',
      tagInk: '#f7faf7',
      topbarBg: '#f6f9f6',
      bannerNewyear1: '#e0f2fa',
      bannerNewyear2: '#cfe9f6',
      bannerNewyearChipBg: '#f29149',
      bannerNewyearChipInk: '#ffffff',
      bannerStrawberry1: '#fbe7ec',
      bannerStrawberry2: '#f5d3de',
      bannerStrawberryChipBg: '#e86b72',
      bannerStrawberryChipInk: '#ffffff',
      bannerPots1: '#e6f5e8',
      bannerPots2: '#d2ecd5',
      bannerPotsChipBg: '#fad14b',
      bannerPotsChipInk: '#2b2204',
      tileStrawberry1: '#f7b8c8',
      tileStrawberry2: '#f1a2b6',
      tileBlueberry1: '#92dcf7',
      tileBlueberry2: '#78cef0',
      tilePots1: '#a6d46c',
      tilePots2: '#90c552',
      tileCassettes1: '#fad14b',
      tileCassettes2: '#f2c332',
      bannerSat: 100,
    },
  },
  {
    id: 'meadow',
    name: 'Луг и терракота',
    subtitle: 'Мягкие светлые тинты на базе Meadow green (#0C6038)',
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
  {
    id: 'grass',
    name: 'Сочная трава',
    subtitle: 'Акцент #007502 и мягкие расслабляющие тинты баннеров',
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
  {
    id: 'current',
    name: 'Текущая (яркая)',
    subtitle: 'Исходный вариант в стиле маркетплейса',
    colors: {
      paper: '#ffffff',
      surface: '#ffffff',
      surface2: '#f3f5f8',
      ink: '#141920',
      ink2: '#4b5563',
      line: '#eef0f4',
      green: '#00874b',
      green700: '#006c3c',
      green050: '#e8f6ee',
      clay: '#b5582a',
      sale: '#f91155',
      cardBg: '#f6f8fb',
      cardBg2: '#edf2f7',
      cardLine: '#e6ebf2',
      tagBg: '#141920',
      tagInk: '#ffffff',
      topbarBg: '#f7faf8',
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
]

const PRESET_MAP = Object.fromEntries(PALETTE_PRESETS.map((p) => [p.id, p])) as Record<PaletteId, PalettePreset>

// Simple color helpers for derived shades when the user tweaks a single picker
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

type BannerMood = 'pastel' | 'soft' | 'vivid'

type BannerSet = Pick<
  PaletteColors,
  | 'bannerNewyear1'
  | 'bannerNewyear2'
  | 'bannerNewyearChipBg'
  | 'bannerNewyearChipInk'
  | 'bannerStrawberry1'
  | 'bannerStrawberry2'
  | 'bannerStrawberryChipBg'
  | 'bannerStrawberryChipInk'
  | 'bannerPots1'
  | 'bannerPots2'
  | 'bannerPotsChipBg'
  | 'bannerPotsChipInk'
  | 'tileStrawberry1'
  | 'tileStrawberry2'
  | 'tileBlueberry1'
  | 'tileBlueberry2'
  | 'tilePots1'
  | 'tilePots2'
  | 'tileCassettes1'
  | 'tileCassettes2'
  | 'bannerSat'
>

const PASTEL_BANNERS: BannerSet = {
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
}

const VIVID_BANNERS: BannerSet = {
  bannerNewyear1: '#c2291e',
  bannerNewyear2: '#8a1710',
  bannerNewyearChipBg: '#f2d638',
  bannerNewyearChipInk: '#213d07',
  bannerStrawberry1: '#c42754',
  bannerStrawberry2: '#861536',
  bannerStrawberryChipBg: '#fff6e0',
  bannerStrawberryChipInk: '#7a1331',
  bannerPots1: '#1d8a1f',
  bannerPots2: '#007502',
  bannerPotsChipBg: '#dff57a',
  bannerPotsChipInk: '#10380f',
  tileStrawberry1: '#c92a54',
  tileStrawberry2: '#8e1637',
  tileBlueberry1: '#1c5fa8',
  tileBlueberry2: '#113f73',
  tilePots1: '#1e8222',
  tilePots2: '#0e5f12',
  tileCassettes1: '#5b9928',
  tileCassettes2: '#427319',
  bannerSat: 100,
}

const READY_HERO_TINTS: { label: string; c1: string; c2: string }[] = [
  { label: 'Мятно-зелёный', c1: '#e8f5e6', c2: '#dcefd9' },
  { label: 'Небесно-голубой', c1: '#e0f2fa', c2: '#d1eaf6' },
  { label: 'Сливочный', c1: '#faf2e1', c2: '#f4e7cc' },
  { label: 'Клубничный', c1: '#fbe7ec', c2: '#f7d7df' },
  { label: 'Салатовый', c1: '#eff6dc', c2: '#e3efc4' },
  { label: 'Лавандовый', c1: '#efeaf8', c2: '#e4dcf3' },
  { label: 'Персиковый', c1: '#fcece1', c2: '#f9dec9' },
]

const READY_TILE_TINTS: { label: string; c1: string; c2: string }[] = [
  { label: 'Небесный', c1: '#92dcf7', c2: '#7bd0f0' },
  { label: 'Салатовый', c1: '#a6d46c', c2: '#92c755' },
  { label: 'Жёлтый', c1: '#fad14b', c2: '#f3c230' },
  { label: 'Розовый', c1: '#f7b8c8', c2: '#f2a4b8' },
  { label: 'Персиковый', c1: '#f8a96b', c2: '#f0944f' },
  { label: 'Лавандовый', c1: '#c5b8f0', c2: '#b3a3e8' },
  { label: 'Бирюзовый', c1: '#7cd3c6', c2: '#63c4b5' },
]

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
  const surface3 = mixHex(c.surface2, c.ink, 0.06)
  const line2 = mixHex(c.line, c.ink, 0.1)
  const green500 = mixHex(c.green, '#ffffff', 0.16)
  const green300 = mixHex(c.green, '#ffffff', 0.52)
  const clay050 = mixHex(c.clay, '#ffffff', 0.88)
  const saleSoft = mixHex(c.sale, '#ffffff', 0.88)
  const ink3 = mixHex(c.ink2, c.paper, 0.35)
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
    '--surface-3': surface3,
    '--ink': c.ink,
    '--ink-2': c.ink2,
    '--ink-3': ink3,
    '--line': c.line,
    '--line-2': line2,
    '--green': c.green,
    '--green-700': c.green700,
    '--green-500': green500,
    '--green-300': green300,
    '--green-050': c.green050,
    '--clay': c.clay,
    '--clay-050': clay050,
    '--sale': c.sale,
    '--sale-soft': saleSoft,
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
}

type StoredState = {
  preset: PaletteId
  colors: PaletteColors
}

function isPaletteId(v: string | null | undefined): v is PaletteId {
  return Boolean(v && v in PRESET_MAP)
}

function applyMoodToColors(base: PaletteColors, mood: BannerMood): PaletteColors {
  if (mood === 'pastel') return { ...base, ...PASTEL_BANNERS }
  if (mood === 'vivid') return { ...base, ...VIVID_BANNERS }
  return { ...base }
}

function loadInitialState(): StoredState {
  const fallback = PRESET_MAP.air
  if (typeof window === 'undefined') {
    return { preset: fallback.id, colors: fallback.colors }
  }
  try {
    const sp = new URLSearchParams(window.location.search)
    const qp = sp.get('palette')
    const qm = sp.get('banners') as BannerMood | null
    if (isPaletteId(qp)) {
      const base = { ...PRESET_MAP[qp].colors }
      return {
        preset: qp,
        colors: qm === 'pastel' || qm === 'vivid' || qm === 'soft' ? applyMoodToColors(base, qm) : base,
      }
    }
    const raw = window.localStorage.getItem(PALETTE_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>
      if (isPaletteId(parsed.preset) && parsed.colors) {
        const merged = { ...PRESET_MAP[parsed.preset].colors, ...parsed.colors }
        return {
          preset: parsed.preset,
          colors: qm === 'pastel' || qm === 'vivid' || qm === 'soft' ? applyMoodToColors(merged, qm) : merged,
        }
      }
    }
    if (qm === 'pastel' || qm === 'vivid' || qm === 'soft') {
      return { preset: fallback.id, colors: applyMoodToColors({ ...fallback.colors }, qm) }
    }
  } catch {
    // ignore storage errors
  }
  return { preset: fallback.id, colors: { ...fallback.colors } }
}

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (next: string) => void
}) {
  return (
    <label className="pal-row">
      <span className="pal-row-lbl">{label}</span>
      <span className="pal-row-ctrl">
        <span className="pal-hex">{value.toUpperCase()}</span>
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="pal-color-inp"
          aria-label={label}
        />
      </span>
    </label>
  )
}

function PairRow({
  label,
  v1,
  v2,
  onChange1,
  onChange2,
}: {
  label: string
  v1: string
  v2: string
  onChange1: (next: string) => void
  onChange2: (next: string) => void
}) {
  return (
    <div className="pal-row">
      <span className="pal-row-lbl">{label}</span>
      <span className="pal-pair">
        <span
          className="pal-grad-preview"
          style={{ background: `linear-gradient(128deg, ${v1}, ${v2})` }}
          aria-hidden="true"
        />
        <input type="color" value={v1} onChange={(e) => onChange1(e.target.value)} className="pal-color-inp sm" aria-label={`${label} (начало)`} />
        <input type="color" value={v2} onChange={(e) => onChange2(e.target.value)} className="pal-color-inp sm" aria-label={`${label} (конец)`} />
      </span>
    </div>
  )
}

export function PaletteConfigurator() {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'presets' | 'base' | 'banners'>('presets')
  const [preset, setPreset] = useState<PaletteId>('air')
  const [colors, setColors] = useState<PaletteColors>(PRESET_MAP.air.colors)
  const [copied, setCopied] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const initial = loadInitialState()
    setPreset(initial.preset)
    setColors(initial.colors)
    applyColorsToRoot(initial.colors)
    document.documentElement.dataset.palette = initial.preset
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    applyColorsToRoot(colors)
    document.documentElement.dataset.palette = preset
    try {
      window.localStorage.setItem(PALETTE_STORAGE_KEY, JSON.stringify({ preset, colors }))
    } catch {
      // ignore
    }
  }, [preset, colors, ready])

  const selectPreset = useCallback((id: PaletteId) => {
    setPreset(id)
    setColors({ ...PRESET_MAP[id].colors })
  }, [])

  const patchBaseColor = useCallback((key: keyof PaletteColors, value: string) => {
    setColors((prev) => {
      const next = { ...prev, [key]: value }
      if (key === 'green') {
        next.green700 = mixHex(value, '#000000', 0.24)
        next.green050 = mixHex(value, '#ffffff', 0.88)
      } else if (key === 'paper') {
        next.surface2 = mixHex(value, prev.ink, 0.045)
        next.topbarBg = mixHex(value, prev.ink, 0.035)
        next.line = mixHex(value, prev.ink, 0.11)
      } else if (key === 'cardBg') {
        next.cardBg2 = mixHex(value, prev.ink, 0.05)
        next.cardLine = mixHex(value, prev.ink, 0.09)
      }
      return next
    })
  }, [])

  const patchField = useCallback(<K extends keyof PaletteColors>(key: K, value: PaletteColors[K]) => {
    setColors((prev) => ({ ...prev, [key]: value }))
  }, [])

  const applyBannerMood = useCallback(
    (mood: BannerMood) => {
      setColors((prev) => {
        if (mood === 'soft') {
          const b = PRESET_MAP[preset].colors
          return {
            ...prev,
            bannerNewyear1: b.bannerNewyear1,
            bannerNewyear2: b.bannerNewyear2,
            bannerNewyearChipBg: b.bannerNewyearChipBg,
            bannerNewyearChipInk: b.bannerNewyearChipInk,
            bannerStrawberry1: b.bannerStrawberry1,
            bannerStrawberry2: b.bannerStrawberry2,
            bannerStrawberryChipBg: b.bannerStrawberryChipBg,
            bannerStrawberryChipInk: b.bannerStrawberryChipInk,
            bannerPots1: b.bannerPots1,
            bannerPots2: b.bannerPots2,
            bannerPotsChipBg: b.bannerPotsChipBg,
            bannerPotsChipInk: b.bannerPotsChipInk,
            tileStrawberry1: b.tileStrawberry1,
            tileStrawberry2: b.tileStrawberry2,
            tileBlueberry1: b.tileBlueberry1,
            tileBlueberry2: b.tileBlueberry2,
            tilePots1: b.tilePots1,
            tilePots2: b.tilePots2,
            tileCassettes1: b.tileCassettes1,
            tileCassettes2: b.tileCassettes2,
            bannerSat: b.bannerSat,
          }
        }
        return applyMoodToColors(prev, mood)
      })
    },
    [preset],
  )

  const activeName = useMemo(() => PRESET_MAP[preset]?.name ?? 'Своя', [preset])

  const copyCss = async () => {
    const css = `/* Палитра: ${activeName} */
:root {
  --paper: ${colors.paper};
  --surface: ${colors.surface};
  --surface-2: ${colors.surface2};
  --ink: ${colors.ink};
  --ink-2: ${colors.ink2};
  --line: ${colors.line};
  --green: ${colors.green};
  --green-700: ${colors.green700};
  --green-050: ${colors.green050};
  --clay: ${colors.clay};
  --sale: ${colors.sale};
  --card-bg: ${colors.cardBg};
  --card-bg-2: ${colors.cardBg2};
  --card-line: ${colors.cardLine};
  --tag-bg: ${colors.tagBg};
  --tag-ink: ${colors.tagInk};
  --topbar-bg: ${colors.topbarBg};
  --banner-newyear-1: ${colors.bannerNewyear1};
  --banner-newyear-2: ${colors.bannerNewyear2};
  --banner-newyear-chip-bg: ${colors.bannerNewyearChipBg};
  --banner-newyear-chip-ink: ${colors.bannerNewyearChipInk};
  --banner-strawberry-1: ${colors.bannerStrawberry1};
  --banner-strawberry-2: ${colors.bannerStrawberry2};
  --banner-strawberry-chip-bg: ${colors.bannerStrawberryChipBg};
  --banner-strawberry-chip-ink: ${colors.bannerStrawberryChipInk};
  --banner-pots-1: ${colors.bannerPots1};
  --banner-pots-2: ${colors.bannerPots2};
  --banner-pots-chip-bg: ${colors.bannerPotsChipBg};
  --banner-pots-chip-ink: ${colors.bannerPotsChipInk};
  --tile-strawberry-1: ${colors.tileStrawberry1};
  --tile-strawberry-2: ${colors.tileStrawberry2};
  --tile-blueberry-1: ${colors.tileBlueberry1};
  --tile-blueberry-2: ${colors.tileBlueberry2};
  --tile-pots-1: ${colors.tilePots1};
  --tile-pots-2: ${colors.tilePots2};
  --tile-cassettes-1: ${colors.tileCassettes1};
  --tile-cassettes-2: ${colors.tileCassettes2};
  --banner-sat: ${colors.bannerSat}%;
}`
    try {
      await navigator.clipboard.writeText(css)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="pal-cfg" aria-label="Конфигуратор цветовой палитры">
      {open && (
        <div className="pal-panel" role="dialog" aria-label="Настройка цветовой палитры">
          <div className="pal-head">
            <div className="pal-head-title">
              <b>Палитра сайта</b>
              <span>{activeName}</span>
            </div>
            <button type="button" className="pal-x" aria-label="Свернуть" onClick={() => setOpen(false)}>
              <Icon name="close" size={14} />
            </button>
          </div>

          <div className="pal-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'presets'} className={tab === 'presets' ? 'active' : ''} onClick={() => setTab('presets')}>
              Готовые
            </button>
            <button type="button" role="tab" aria-selected={tab === 'base'} className={tab === 'base' ? 'active' : ''} onClick={() => setTab('base')}>
              Цвета
            </button>
            <button type="button" role="tab" aria-selected={tab === 'banners'} className={tab === 'banners' ? 'active' : ''} onClick={() => setTab('banners')}>
              Баннеры
            </button>
          </div>

          <div className="pal-body">
            {tab === 'presets' && (
              <div className="pal-presets">
                {PALETTE_PRESETS.map((p) => {
                  const active = p.id === preset
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`pal-preset${active ? ' active' : ''}`}
                      onClick={() => selectPreset(p.id)}
                      aria-pressed={active}
                    >
                      <span className="pal-swatches" aria-hidden="true">
                        <i style={{ background: p.colors.green }} />
                        <i style={{ background: p.colors.paper }} />
                        <i style={{ background: p.colors.cardBg }} />
                        <i style={{ background: p.colors.bannerNewyear1 }} />
                        <i style={{ background: p.colors.tileBlueberry1 }} />
                      </span>
                      <span className="pal-preset-meta">
                        <b>{p.name}</b>
                        <small>{p.subtitle}</small>
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            {tab === 'base' && (
              <div className="pal-group">
                <ColorRow label="Основной акцент" value={colors.green} onChange={(v) => patchBaseColor('green', v)} />
                <ColorRow label="Акцент акций / бейджи" value={colors.sale} onChange={(v) => patchField('sale', v)} />
                <ColorRow label="Второй акцент (глина)" value={colors.clay} onChange={(v) => patchField('clay', v)} />
                <div className="pal-sep" />
                <ColorRow label="Фон страницы" value={colors.paper} onChange={(v) => patchBaseColor('paper', v)} />
                <ColorRow label="Шапка / поверхности" value={colors.surface} onChange={(v) => patchField('surface', v)} />
                <ColorRow label="Верхняя линия" value={colors.topbarBg} onChange={(v) => patchField('topbarBg', v)} />
                <ColorRow label="Фон фото товаров" value={colors.cardBg} onChange={(v) => patchBaseColor('cardBg', v)} />
                <div className="pal-sep" />
                <ColorRow label="Линии и рамки" value={colors.line} onChange={(v) => patchField('line', v)} />
                <ColorRow label="Основной текст" value={colors.ink} onChange={(v) => patchField('ink', v)} />
                <ColorRow label="Плашка типа (Литой)" value={colors.tagBg} onChange={(v) => patchField('tagBg', v)} />
              </div>
            )}

            {tab === 'banners' && (
              <div className="pal-group">
                <div className="pal-mini-h">Стиль баннеров и плиток</div>
                <div className="pal-mood-row">
                  <button type="button" className="pal-mood-btn" onClick={() => applyBannerMood('pastel')}>
                    Пастель
                  </button>
                  <button type="button" className="pal-mood-btn" onClick={() => applyBannerMood('soft')}>
                    Спокойные
                  </button>
                  <button type="button" className="pal-mood-btn" onClick={() => applyBannerMood('vivid')}>
                    Яркие
                  </button>
                </div>

                <div className="pal-mini-h" style={{ marginTop: 4 }}>Тинты главного баннера</div>
                <div className="pal-swatch-grid">
                  {READY_HERO_TINTS.map((t) => (
                    <button
                      key={t.label}
                      type="button"
                      className="pal-swatch-chip"
                      style={{ background: `linear-gradient(135deg, ${t.c1}, ${t.c2})` }}
                      title={t.label}
                      aria-label={`Главный баннер: ${t.label}`}
                      onClick={() =>
                        setColors((prev) => ({
                          ...prev,
                          bannerNewyear1: t.c1,
                          bannerNewyear2: t.c2,
                        }))
                      }
                    />
                  ))}
                </div>

                <div className="pal-mini-h" style={{ marginTop: 4 }}>Плитки разделов (мягкие)</div>
                <div className="pal-swatch-grid">
                  {READY_TILE_TINTS.map((t, i) => (
                    <button
                      key={t.label}
                      type="button"
                      className="pal-swatch-chip"
                      style={{ background: `linear-gradient(135deg, ${t.c1}, ${t.c2})` }}
                      title={`${t.label} → применить`}
                      aria-label={`Плитка: ${t.label}`}
                      onClick={() =>
                        setColors((prev) => {
                          const slot = i % 4
                          if (slot === 0) return { ...prev, tileBlueberry1: t.c1, tileBlueberry2: t.c2 }
                          if (slot === 1) return { ...prev, tilePots1: t.c1, tilePots2: t.c2 }
                          if (slot === 2) return { ...prev, tileCassettes1: t.c1, tileCassettes2: t.c2 }
                          return { ...prev, tileStrawberry1: t.c1, tileStrawberry2: t.c2 }
                        })
                      }
                    />
                  ))}
                </div>
                <span className="pal-swatch-hint">Нажмите на тинт, чтобы примерить на главном баннере или плитках. Цвет текста подбирается автоматически.</span>

                <div className="pal-sep" />
                <label className="pal-slider-row">
                  <div className="pal-slider-head">
                    <span>Насыщенность баннеров</span>
                    <b>{colors.bannerSat}%</b>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={115}
                    step={1}
                    value={colors.bannerSat}
                    onChange={(e) => patchField('bannerSat', Number(e.target.value))}
                  />
                </label>

                <div className="pal-sep" />
                <div className="pal-mini-h">Главные баннеры</div>
                <PairRow
                  label="Новогодняя распродажа"
                  v1={colors.bannerNewyear1}
                  v2={colors.bannerNewyear2}
                  onChange1={(v) => patchField('bannerNewyear1', v)}
                  onChange2={(v) => patchField('bannerNewyear2', v)}
                />
                <PairRow
                  label="Сезон клубники"
                  v1={colors.bannerStrawberry1}
                  v2={colors.bannerStrawberry2}
                  onChange1={(v) => patchField('bannerStrawberry1', v)}
                  onChange2={(v) => patchField('bannerStrawberry2', v)}
                />
                <PairRow
                  label="Цветные горшки"
                  v1={colors.bannerPots1}
                  v2={colors.bannerPots2}
                  onChange1={(v) => patchField('bannerPots1', v)}
                  onChange2={(v) => patchField('bannerPots2', v)}
                />

                <div className="pal-sep" />
                <div className="pal-mini-h">4 плитки разделов</div>
                <PairRow
                  label="Клубника"
                  v1={colors.tileStrawberry1}
                  v2={colors.tileStrawberry2}
                  onChange1={(v) => patchField('tileStrawberry1', v)}
                  onChange2={(v) => patchField('tileStrawberry2', v)}
                />
                <PairRow
                  label="Голубика"
                  v1={colors.tileBlueberry1}
                  v2={colors.tileBlueberry2}
                  onChange1={(v) => patchField('tileBlueberry1', v)}
                  onChange2={(v) => patchField('tileBlueberry2', v)}
                />
                <PairRow
                  label="Горшки"
                  v1={colors.tilePots1}
                  v2={colors.tilePots2}
                  onChange1={(v) => patchField('tilePots1', v)}
                  onChange2={(v) => patchField('tilePots2', v)}
                />
                <PairRow
                  label="Кассеты"
                  v1={colors.tileCassettes1}
                  v2={colors.tileCassettes2}
                  onChange1={(v) => patchField('tileCassettes1', v)}
                  onChange2={(v) => patchField('tileCassettes2', v)}
                />
              </div>
            )}
          </div>

          <div className="pal-foot">
            <button type="button" className="pal-btn-sec" onClick={() => selectPreset(preset)}>
              Сбросить
            </button>
            <button type="button" className="pal-btn-pri" onClick={copyCss}>
              <Icon name={copied ? 'check' : 'copy'} size={13} />
              <span>{copied ? 'CSS скопирован' : 'Скопировать CSS'}</span>
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        className={`pal-fab${open ? ' open' : ''}`}
        aria-expanded={open}
        aria-label="Открыть конфигуратор цветов"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="pal-fab-dots" aria-hidden="true">
          <i style={{ background: colors.green }} />
          <i style={{ background: colors.paper }} />
          <i style={{ background: colors.bannerNewyear1 }} />
        </span>
        <span>Палитра</span>
      </button>
    </div>
  )
}

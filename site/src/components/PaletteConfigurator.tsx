'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Icon } from './Icon'

export type PaletteId = 'current' | 'demo' | 'sage' | 'terracotta' | 'forest' | 'linen'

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

export const PALETTE_STORAGE_KEY = 'amina-palette-config-v1'

export const PALETTE_PRESETS: PalettePreset[] = [
  {
    id: 'demo',
    name: 'Старое демо',
    subtitle: 'Тёплый лён и спокойная хвоя — как в прежнем демо',
    colors: {
      paper: '#f5f6f2',
      surface: '#fcfcfa',
      surface2: '#edf0ea',
      ink: '#17201b',
      ink2: '#4f5b54',
      line: '#dde2d8',
      green: '#1d5c3c',
      green700: '#154530',
      green050: '#e7f1ea',
      clay: '#a85a35',
      sale: '#a85a35',
      cardBg: '#eff2eb',
      cardBg2: '#e6ebe1',
      cardLine: '#dbe0d6',
      tagBg: '#2e3d34',
      tagInk: '#f4f6f2',
      topbarBg: '#edf0ea',
      bannerNewyear1: '#7d4132',
      bannerNewyear2: '#55291f',
      bannerNewyearChipBg: '#f3e7ce',
      bannerNewyearChipInk: '#3a2216',
      bannerStrawberry1: '#8b434f',
      bannerStrawberry2: '#632c36',
      bannerStrawberryChipBg: '#f7ecee',
      bannerStrawberryChipInk: '#4c1f28',
      bannerPots1: '#2d5c45',
      bannerPots2: '#1c3e2e',
      bannerPotsChipBg: '#e7f0e6',
      bannerPotsChipInk: '#173426',
      tileStrawberry1: '#8c4a55',
      tileStrawberry2: '#64323b',
      tileBlueberry1: '#4c5775',
      tileBlueberry2: '#353e56',
      tilePots1: '#35604a',
      tilePots2: '#234232',
      tileCassettes1: '#466478',
      tileCassettes2: '#2f4656',
      bannerSat: 92,
    },
  },
  {
    id: 'sage',
    name: 'Шалфей и камень',
    subtitle: 'Тихий скандинавский минимализм, очень мягкий для глаз',
    colors: {
      paper: '#f4f3ef',
      surface: '#fbfaf7',
      surface2: '#eae9e3',
      ink: '#1f2421',
      ink2: '#565e59',
      line: '#dfddd5',
      green: '#456152',
      green700: '#334a3e',
      green050: '#e8eee9',
      clay: '#9a654b',
      sale: '#9a654b',
      cardBg: '#eeede7',
      cardBg2: '#e4e3dc',
      cardLine: '#dad8cf',
      tagBg: '#3e4a43',
      tagInk: '#f6f5f1',
      topbarBg: '#ecebe5',
      bannerNewyear1: '#7e5948',
      bannerNewyear2: '#593d30',
      bannerNewyearChipBg: '#f4ece1',
      bannerNewyearChipInk: '#3c2a21',
      bannerStrawberry1: '#885e64',
      bannerStrawberry2: '#614045',
      bannerStrawberryChipBg: '#f5edee',
      bannerStrawberryChipInk: '#452c30',
      bannerPots1: '#4c6859',
      bannerPots2: '#34493e',
      bannerPotsChipBg: '#eaefe9',
      bannerPotsChipInk: '#25362d',
      tileStrawberry1: '#8e6268',
      tileStrawberry2: '#664348',
      tileBlueberry1: '#5c667c',
      tileBlueberry2: '#41495b',
      tilePots1: '#4d6859',
      tilePots2: '#364a3f',
      tileCassettes1: '#556e78',
      tileCassettes2: '#3b4e56',
      bannerSat: 88,
    },
  },
  {
    id: 'terracotta',
    name: 'Глина и эвкалипт',
    subtitle: 'Тёплая керамика, слоновая кость и благородная зелень',
    colors: {
      paper: '#f6f2ec',
      surface: '#fdfbf8',
      surface2: '#ede6dc',
      ink: '#241f1b',
      ink2: '#5d534b',
      line: '#e2d9cd',
      green: '#2d5948',
      green700: '#204235',
      green050: '#e7efeb',
      clay: '#a15a3a',
      sale: '#a15a3a',
      cardBg: '#f1ebe2',
      cardBg2: '#e7dfd3',
      cardLine: '#dcd2c4',
      tagBg: '#463b33',
      tagInk: '#faf6f0',
      topbarBg: '#efe9e0',
      bannerNewyear1: '#995538',
      bannerNewyear2: '#6e3923',
      bannerNewyearChipBg: '#f7ece0',
      bannerNewyearChipInk: '#472515',
      bannerStrawberry1: '#8c4946',
      bannerStrawberry2: '#63302e',
      bannerStrawberryChipBg: '#f6ebe9',
      bannerStrawberryChipInk: '#44201e',
      bannerPots1: '#355f4d',
      bannerPots2: '#234235',
      bannerPotsChipBg: '#eaf1ec',
      bannerPotsChipInk: '#1b352a',
      tileStrawberry1: '#94534f',
      tileStrawberry2: '#6b3835',
      tileBlueberry1: '#565c72',
      tileBlueberry2: '#3b4052',
      tilePots1: '#365f4e',
      tilePots2: '#244235',
      tileCassettes1: '#5b6d74',
      tileCassettes2: '#3f4d53',
      bannerSat: 92,
    },
  },
  {
    id: 'forest',
    name: 'Глубокий лес',
    subtitle: 'Строгий премиальный B2B: тёмный кедр и прохладный туман',
    colors: {
      paper: '#f1f3f0',
      surface: '#fafbf9',
      surface2: '#e5e9e4',
      ink: '#141d18',
      ink2: '#49554e',
      line: '#d7ddd6',
      green: '#1b4332',
      green700: '#122e22',
      green050: '#e3ebe6',
      clay: '#8f523a',
      sale: '#8f523a',
      cardBg: '#e9ede8',
      cardBg2: '#dfe4dd',
      cardLine: '#d2d9d0',
      tagBg: '#1f3329',
      tagInk: '#f1f4f0',
      topbarBg: '#e7ebe6',
      bannerNewyear1: '#6e3730',
      bannerNewyear2: '#4a231e',
      bannerNewyearChipBg: '#f2e8da',
      bannerNewyearChipInk: '#361f18',
      bannerStrawberry1: '#6f3a48',
      bannerStrawberry2: '#4b252f',
      bannerStrawberryChipBg: '#f3eaec',
      bannerStrawberryChipInk: '#361a22',
      bannerPots1: '#1e4a38',
      bannerPots2: '#123024',
      bannerPotsChipBg: '#e5efe9',
      bannerPotsChipInk: '#123024',
      tileStrawberry1: '#723e4b',
      tileStrawberry2: '#4f2832',
      tileBlueberry1: '#3a4a63',
      tileBlueberry2: '#263245',
      tilePots1: '#23503d',
      tilePots2: '#153427',
      tileCassettes1: '#345364',
      tileCassettes2: '#223946',
      bannerSat: 90,
    },
  },
  {
    id: 'linen',
    name: 'Тёплый лён и олива',
    subtitle: 'Мягкий эко-люкс: кремовая бумага и приглушённая олива',
    colors: {
      paper: '#f7f5ee',
      surface: '#fdfcf8',
      surface2: '#ece8dc',
      ink: '#22241d',
      ink2: '#5a5d50',
      line: '#e0dbd0',
      green: '#52613b',
      green700: '#3d492b',
      green050: '#ecefe4',
      clay: '#9d6238',
      sale: '#9d6238',
      cardBg: '#f1eee4',
      cardBg2: '#e7e3d6',
      cardLine: '#dcd7c9',
      tagBg: '#414636',
      tagInk: '#f8f6ef',
      topbarBg: '#eeebe1',
      bannerNewyear1: '#8d5b34',
      bannerNewyear2: '#633e22',
      bannerNewyearChipBg: '#f6eedb',
      bannerNewyearChipInk: '#3d2815',
      bannerStrawberry1: '#8b5154',
      bannerStrawberry2: '#613538',
      bannerStrawberryChipBg: '#f6eceb',
      bannerStrawberryChipInk: '#432224',
      bannerPots1: '#53643d',
      bannerPots2: '#394628',
      bannerPotsChipBg: '#eff2e6',
      bannerPotsChipInk: '#2c371f',
      tileStrawberry1: '#92585a',
      tileStrawberry2: '#683c3e',
      tileBlueberry1: '#5b6376',
      tileBlueberry2: '#404656',
      tilePots1: '#566740',
      tilePots2: '#3c492b',
      tileCassettes1: '#5f6f6d',
      tileCassettes2: '#424f4d',
      bannerSat: 88,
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
      bannerNewyear1: '#c62831',
      bannerNewyear2: '#730e17',
      bannerNewyearChipBg: '#ffe44d',
      bannerNewyearChipInk: '#241400',
      bannerStrawberry1: '#e23b66',
      bannerStrawberry2: '#8d1035',
      bannerStrawberryChipBg: '#ffffff',
      bannerStrawberryChipInk: '#9e143e',
      bannerPots1: '#10a165',
      bannerPots2: '#055937',
      bannerPotsChipBg: '#e5ff7a',
      bannerPotsChipInk: '#083b24',
      tileStrawberry1: '#e02d5c',
      tileStrawberry2: '#850f2f',
      tileBlueberry1: '#7c4dff',
      tileBlueberry2: '#411b99',
      tilePots1: '#10a165',
      tilePots2: '#055937',
      tileCassettes1: '#2e6be6',
      tileCassettes2: '#14368e',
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

function applyColorsToRoot(c: PaletteColors) {
  const root = document.documentElement.style
  const surface3 = mixHex(c.surface2, c.ink, 0.06)
  const line2 = mixHex(c.line, c.ink, 0.1)
  const green500 = mixHex(c.green, '#ffffff', 0.16)
  const green300 = mixHex(c.green, '#ffffff', 0.52)
  const clay050 = mixHex(c.clay, '#ffffff', 0.88)
  const saleSoft = mixHex(c.sale, '#ffffff', 0.88)
  const ink3 = mixHex(c.ink2, c.paper, 0.35)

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
    '--banner-newyear-chip-bg': c.bannerNewyearChipBg,
    '--banner-newyear-chip-ink': c.bannerNewyearChipInk,
    '--banner-strawberry-1': c.bannerStrawberry1,
    '--banner-strawberry-2': c.bannerStrawberry2,
    '--banner-strawberry-chip-bg': c.bannerStrawberryChipBg,
    '--banner-strawberry-chip-ink': c.bannerStrawberryChipInk,
    '--banner-pots-1': c.bannerPots1,
    '--banner-pots-2': c.bannerPots2,
    '--banner-pots-chip-bg': c.bannerPotsChipBg,
    '--banner-pots-chip-ink': c.bannerPotsChipInk,
    '--tile-strawberry-1': c.tileStrawberry1,
    '--tile-strawberry-2': c.tileStrawberry2,
    '--tile-blueberry-1': c.tileBlueberry1,
    '--tile-blueberry-2': c.tileBlueberry2,
    '--tile-pots-1': c.tilePots1,
    '--tile-pots-2': c.tilePots2,
    '--tile-cassettes-1': c.tileCassettes1,
    '--tile-cassettes-2': c.tileCassettes2,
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

function loadInitialState(): StoredState {
  const fallback = PRESET_MAP.demo
  if (typeof window === 'undefined') {
    return { preset: fallback.id, colors: fallback.colors }
  }
  try {
    const qp = new URLSearchParams(window.location.search).get('palette')
    if (isPaletteId(qp)) {
      return { preset: qp, colors: { ...PRESET_MAP[qp].colors } }
    }
    const raw = window.localStorage.getItem(PALETTE_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>
      if (isPaletteId(parsed.preset) && parsed.colors) {
        return {
          preset: parsed.preset,
          colors: { ...PRESET_MAP[parsed.preset].colors, ...parsed.colors },
        }
      }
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
  const [preset, setPreset] = useState<PaletteId>('demo')
  const [colors, setColors] = useState<PaletteColors>(PRESET_MAP.demo.colors)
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

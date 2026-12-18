'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { formatMoney, unitPrice } from '@/lib/pricing'
import { KindIcon } from './Icon'

/**
 * Удерживает содержимое модалки/шторки смонтированным на время анимации закрытия (`data-closing="true"`).
 */
export function useClosingPresence<T>(value: T | null | false | undefined, duration = 160): {
  shown: T | null
  closing: boolean
} {
  const active = Boolean(value)
  const [cached, setCached] = useState<T | null>(() => (value ? value : null))
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    if (value) {
      setCached(value)
      setClosing(false)
      return
    }
    if (!cached) return
    setClosing(true)
    const id = setTimeout(() => {
      setCached(null)
      setClosing(false)
    }, duration)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, duration])

  return {
    shown: value ? value : cached,
    closing: !active && closing,
  }
}

function hexLuminance(hex: string): number {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return 0
  const n = Number.parseInt(clean, 16)
  if (!Number.isFinite(n)) return 0
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255
}

/** Чип выбранного цвета товара: мягкий тинт фона и текст в цвет. */
export function ColorBadge({ name, hex }: { name: string; hex?: string }) {
  let style: CSSProperties | undefined
  if (hex) {
    const lum = hexLuminance(hex)
    if (lum > 0.85) {
      style = { background: '#f5f6f8', color: '#4b5563', boxShadow: 'inset 0 0 0 1px #e2e6ee' }
    } else if (lum > 0.62) {
      style = {
        background: `color-mix(in srgb, ${hex} 18%, #ffffff)`,
        color: `color-mix(in srgb, ${hex} 48%, #422b00)`,
      }
    } else {
      style = {
        background: `color-mix(in srgb, ${hex} 13%, #ffffff)`,
        color: `color-mix(in srgb, ${hex} 84%, #0f172a)`,
      }
    }
  }
  return (
    <span className="ux-color-pill" style={style}>
      {name}
    </span>
  )
}

export function Price({ price, qty, unit, className = 'price' }: { price: number; qty?: number; unit?: string; className?: string }) {
  return (
    <span className={className}>
      {formatMoney(qty ? unitPrice(price, qty) : price)}
      {unit && <small> / {unit}</small>}
    </span>
  )
}

/** Заглушка фото: по типу товара (kind) или по разделу каталога (плитки разделов) */
const KIND_BY_CATEGORY: Record<string, string> = {
  // типы товаров
  'gorshki-myagkie': 'pot',
  'gorshki-litye': 'pot',
  gorshki: 'pot',
  kashpo: 'pot',
  kassety: 'cassette',
  grunt: 'bag',
  udobreniya: 'granules',
  agrotkan: 'roll',
  krepezh: 'pin',
  // разделы каталога
  'gorshki-i-kontejnery': 'pot',
  'sumki-dlya-rastenij': 'bag',
  'kassety-poddony-ramki': 'cassette',
  'kassety-i-poddony': 'cassette',
  'transportnye-ramki': 'cassette',
  'miniparniki-formovannye': 'cassette',
  'kashpo-i-vazony': 'pot',
  'grunty-i-udobreniya': 'bag',
  'pochvouluchshiteli-mulcha': 'bag',
  'ukryvnye-materialy': 'roll',
  spanbond: 'roll',
  'setka-zatenyayushaya': 'roll',
  'setka-dlya-komov': 'roll',
  meshkovina: 'roll',
  'opory-i-upakovka-koma': 'pin',
  'bambukovye-opory': 'pin',
  'tovary-dlya-podvyazki': 'pin',
}

/** Фото товара: WebP нужного размера через srcset; при отсутствии или ошибке загрузки — аккуратная заглушка. */
export function ProductImage({
  img,
  alt,
  cat,
  sizes = '(max-width: 760px) 50vw, 300px',
  eager = false,
  alpha = false,
}: {
  img: string | null
  alt: string
  cat?: string
  sizes?: string
  eager?: boolean
  alpha?: boolean
}) {
  const [failedImg, setFailedImg] = useState<string | null>(null)
  const broken = !img || failedImg === img

  if (broken) {
    return (
      <div className="ph" role="img" aria-label={alt ? `${alt}: нет фото` : 'Нет фото'}>
        <KindIcon kind={KIND_BY_CATEGORY[cat ?? ''] ?? 'pot'} />
      </div>
    )
  }
  const base = `/img/p/${img}`
  if (alpha) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={img}
        src={`${base}-a560.webp`}
        alt={alt}
        width={560}
        height={560}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={eager ? 'high' : undefined}
        onError={() => setFailedImg(img)}
      />
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={img}
      src={`${base}-480.webp`}
      srcSet={`${base}-240.webp 240w, ${base}-480.webp 480w, ${base}-800.webp 800w`}
      sizes={sizes}
      alt={alt}
      width={480}
      height={480}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : undefined}
      onError={() => setFailedImg(img)}
    />
  )
}

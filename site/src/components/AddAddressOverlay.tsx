'use client'

import dynamic from 'next/dynamic'
import type { Picked } from './MapPicker'
import type { Address } from '@/lib/model'

const FullscreenMapPicker = dynamic(
  () => import('./FullscreenMapPicker').then((m) => m.FullscreenMapPicker),
  { ssr: false, loading: () => <div className="ux-fsmap-loading" /> },
)

/**
 * Полноэкранная карта добавления адреса (Figma 47:871, стрелки 47:1037 и 47:1038):
 * используется из «Настроек профиля» и из страницы «Организации».
 */
export function AddAddressOverlay({
  saved = [],
  onClose,
  onPick,
}: {
  saved?: Address[]
  onClose: () => void
  onPick: (picked: Picked) => void
}) {
  return (
    <FullscreenMapPicker
      mode="address"
      saved={saved}
      allowSave={false}
      onBack={onClose}
      onConfirm={(picked) => onPick(picked)}
    />
  )
}

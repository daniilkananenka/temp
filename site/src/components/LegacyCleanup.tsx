'use client'

import { useEffect } from 'react'

/** Ключи браузера от прошлых версий сайта. amina-region — выбранная страна, когда сайт был на три страны. */
const LEGACY_KEYS = ['amina-region']

export function LegacyCleanup() {
  useEffect(() => {
    try {
      for (const k of LEGACY_KEYS) localStorage.removeItem(k)
    } catch {
      /* приватный режим — нечего чистить */
    }
  }, [])
  return null
}

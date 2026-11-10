'use client'

import { REGION_CODES, type RegionCode } from '../regions'
import { createStore } from './store'

export const REGION_KEY = 'amina-region'

export const regionStore = createStore<RegionCode>(
  REGION_KEY,
  () => 'by',
  (v) => ((REGION_CODES as readonly string[]).includes(v as string) ? (v as RegionCode) : null),
)

export function setRegion(code: RegionCode) {
  regionStore.set(code)
  document.documentElement.dataset.region = code
}

export const useRegion = () => regionStore.use()

/**
 * Скрипт в <head>: ставит страну до первой отрисовки, поэтому статичные страницы
 * сразу показывают нужные цены и контакты без мигания.
 */
export const REGION_BOOT = `try{var r=JSON.parse(localStorage.getItem('${REGION_KEY}'));if(r==='ru'||r==='kz'||r==='by')document.documentElement.dataset.region=r}catch(e){}`

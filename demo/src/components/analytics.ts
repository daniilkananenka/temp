'use client'

/**
 * События аналитики с параметром страны (Н7: сейчас .by и .ru пишут в одно GA4-свойство без разделения,
 * а калькулятор и мессенджеры вообще не превращены в цели). Здесь — dataLayer для GTM.
 */
type Params = Record<string, string | number | boolean | undefined>

export function track(event: string, params: Params = {}) {
  if (typeof window === 'undefined') return
  const country = document.cookie.match(/(?:^|; )amina-region=([^;]+)/)?.[1] ?? 'by'
  const w = window as unknown as { dataLayer?: object[] }
  w.dataLayer = w.dataLayer || []
  w.dataLayer.push({ event, country, site: { by: 'amina.by', ru: 'aminaplast.ru', kz: 'aminaplast.kz' }[country], ...params })
  if (process.env.NODE_ENV !== 'production') console.info('[analytics]', event, { country, ...params })
}

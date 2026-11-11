'use client'

/**
 * События для GA4/Метрики через dataLayer:
 * add_to_cart, begin_checkout, order_placed, lead_submit, sign_up, company_added, contact_click, search.
 */
type Params = Record<string, string | number | boolean | undefined>

export function track(event: string, params: Params = {}) {
  if (typeof window === 'undefined') return
  const w = window as unknown as { dataLayer?: object[] }
  w.dataLayer = w.dataLayer || []
  w.dataLayer.push({ event, ...params })
}

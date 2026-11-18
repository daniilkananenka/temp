import type { Metadata } from 'next'
import { PaymentPage } from '@/components/site/InfoPages'

export const metadata: Metadata = { title: 'Оплата', description: 'Оплата по счёту для организаций и ИП, ЕРИП, картой или наличными при самовывозе, наложенный платёж' }

export default function Page() {
  return <PaymentPage />
}

import type { Metadata } from 'next'
import { HowPage } from '@/components/site/InfoPages'

export const metadata: Metadata = { title: 'Как сделать заказ', description: 'Как заказать на сайте Amina: корзина, покупатель, получение, оплата' }

export default function Page() {
  return <HowPage />
}

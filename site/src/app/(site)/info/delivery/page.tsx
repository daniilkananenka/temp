import type { Metadata } from 'next'
import { DeliveryPage } from '@/components/site/InfoPages'

export const metadata: Metadata = { title: 'Доставка', description: 'Самовывоз из Гродно, доставка по Беларуси, Европочта и Автолайт Экспресс: способы, цены и сроки' }

export default function Page() {
  return <DeliveryPage />
}

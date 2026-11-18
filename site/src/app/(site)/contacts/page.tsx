import type { Metadata } from 'next'
import { ContactsPage } from '@/components/site/ContactsPage'

export const metadata: Metadata = { title: 'Контакты', description: 'Отдел продаж, логистика, бухгалтерия Amina. Склад и самовывоз: Гродно, ул. Горького, 91' }

export default function Page() {
  return <ContactsPage />
}

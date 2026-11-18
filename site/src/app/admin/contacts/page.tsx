import type { Metadata } from 'next'
import { ContactsEditor } from '@/components/admin/ContentEditors'

export const metadata: Metadata = { title: 'Контакты' }

export default function Page() {
  return <ContactsEditor />
}

import type { Metadata } from 'next'
import { PagesEditor } from '@/components/admin/ContentEditors'

export const metadata: Metadata = { title: 'Тексты страниц' }

export default function Page() {
  return <PagesEditor />
}

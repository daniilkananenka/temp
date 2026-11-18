import type { Metadata } from 'next'
import { ColorsEditor } from '@/components/admin/ContentEditors'

export const metadata: Metadata = { title: 'Цвета горшков' }

export default function Page() {
  return <ColorsEditor />
}

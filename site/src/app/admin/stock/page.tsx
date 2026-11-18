import type { Metadata } from 'next'
import { StockEditor } from '@/components/admin/ContentEditors'

export const metadata: Metadata = { title: 'Наличие' }

export default function Page() {
  return <StockEditor />
}

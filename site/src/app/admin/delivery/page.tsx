import type { Metadata } from 'next'
import { TariffsEditor } from '@/components/admin/ContentEditors'

export const metadata: Metadata = { title: 'Доставка' }

export default function Page() {
  return <TariffsEditor />
}

import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { AdminShell } from '@/components/admin/AdminShell'
import './admin.css'

export const metadata: Metadata = { title: { default: 'Управление сайтом', template: '%s · Управление сайтом Amina' } }

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>
}

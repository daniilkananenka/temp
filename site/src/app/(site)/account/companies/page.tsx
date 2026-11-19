'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/** Список организаций переехал в «Профиль» (18.11): старые ссылки ведём туда */
export default function CompaniesPage() {
  const router = useRouter()
  useEffect(() => router.replace('/account/profile#orgs'), [router])
  return null
}

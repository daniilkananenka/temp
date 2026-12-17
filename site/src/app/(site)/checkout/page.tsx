'use client'

import { useRouter } from 'next/navigation'
import { CheckoutFlow } from '@/components/CheckoutOverlay'

export default function CheckoutPage() {
  const router = useRouter()
  return <CheckoutFlow redirectIfUnauth onClose={() => router.replace('/cart')} />
}

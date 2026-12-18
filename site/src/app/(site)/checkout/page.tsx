'use client'

import { useRouter } from 'next/navigation'
import { CheckoutFlow } from '@/components/CheckoutOverlay'

export default function CheckoutPage() {
  const router = useRouter()
  return (
    <div className="ux-checkout-overlay" role="dialog" aria-modal="true" aria-label="Оформление заказа">
      <CheckoutFlow redirectIfUnauth onClose={() => router.replace('/cart')} />
    </div>
  )
}

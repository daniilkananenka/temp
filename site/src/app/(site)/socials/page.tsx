import type { Metadata } from 'next'
import { SocialsPage } from '@/components/site/SocialsPage'

export const metadata: Metadata = {
  title: 'Социальные сети',
  description: 'Официальные страницы Amina в Telegram, Instagram, YouTube и ВКонтакте',
}

export default function Page() {
  return <SocialsPage />
}

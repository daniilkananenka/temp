import type { Metadata, Viewport } from 'next'
import { Manrope } from 'next/font/google'
import React from 'react'
import { AuthModalHost } from '@/components/AuthForms'
import { DialogHost } from '@/components/ConfirmDialog'
import { DisclosureHelper } from '@/components/DisclosureHelper'
import { NavVariantScript } from '@/components/nav-variants'
import { SearchOverlayHost } from '@/components/SearchOverlay'
import { Toaster } from '@/components/Toaster'
import './globals.css'

// Единый современный шрифт для всего сайта
const sans = Manrope({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--f-display',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://amina.by'),
  title: { default: 'Amina: тара для рассады и питомников оптом', template: '%s · Amina' },
  description: 'Производитель пластиковых горшков, кассет для рассады и кашпо в Гродно. Опт для хозяйств и питомников: личный кабинет, счёт сразу после заказа, самовывоз из Гродно и доставка по Беларуси.',
  openGraph: { siteName: 'Amina', locale: 'ru_RU', type: 'website' },
  // Демо не индексируем: плюс X-Robots-Tag на всех ответах (firebase.json) и Disallow в robots.txt
  robots: { index: false, follow: false, nocache: true, noarchive: true, nosnippet: true, noimageindex: true, googleBot: { index: false, follow: false, noimageindex: true } },
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ffffff' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={sans.variable} suppressHydrationWarning>
      <head>
        <NavVariantScript />
      </head>
      <body>
        {children}
        <AuthModalHost />
        <SearchOverlayHost />
        <DialogHost />
        <Toaster />
        <DisclosureHelper />
      </body>
    </html>
  )
}

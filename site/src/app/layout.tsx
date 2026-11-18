import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Mono, IBM_Plex_Sans, Manrope } from 'next/font/google'
import React from 'react'
import { DialogHost } from '@/components/ConfirmDialog'
import { DisclosureHelper } from '@/components/DisclosureHelper'
import { Toaster } from '@/components/Toaster'
import './globals.css'

// Минимум начертаний: каждое — отдельный файл, который телефон должен скачать
const display = Manrope({ subsets: ['latin', 'cyrillic'], variable: '--f-display', display: 'swap' })
const body = IBM_Plex_Sans({ subsets: ['latin', 'cyrillic'], weight: ['400', '600'], variable: '--f-body', display: 'swap' })
const mono = IBM_Plex_Mono({ subsets: ['latin', 'cyrillic'], weight: ['500'], variable: '--f-mono', display: 'optional' }) // optional: цифры не «прыгают», когда шрифт догружается

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://amina.by'),
  title: { default: 'Amina: тара для рассады и питомников оптом', template: '%s · Amina' },
  description: 'Производитель пластиковых горшков, кассет для рассады и кашпо в Гродно. Опт для хозяйств и питомников: личный кабинет, счёт сразу после заказа, самовывоз из Гродно и доставка по Беларуси.',
  openGraph: { siteName: 'Amina', locale: 'ru_RU', type: 'website' },
  // Демо не индексируем: плюс X-Robots-Tag на всех ответах (firebase.json) и Disallow в robots.txt
  robots: { index: false, follow: false, nocache: true, noarchive: true, nosnippet: true, noimageindex: true, googleBot: { index: false, follow: false, noimageindex: true } },
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${display.variable} ${body.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        {children}
        <DialogHost />
        <Toaster />
        <DisclosureHelper />
      </body>
    </html>
  )
}

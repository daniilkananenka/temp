import type { NextConfig } from 'next'

/**
 * Статичная сборка (out/): страницы каталога готовы заранее и отдаются с CDN,
 * кабинет и корзина работают в браузере. Защитные заголовки — в public/_headers и vercel.json.
 */
const nextConfig: NextConfig = {
  output: 'export',
  poweredByHeader: false,
  images: { unoptimized: true },
  reactStrictMode: true,
  allowedDevOrigins: ['192.168.1.9'],
}

export default nextConfig

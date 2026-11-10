import type { MetadataRoute } from 'next'

export const dynamic = 'force-static'

// Демо закрыто от индексации
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', disallow: '/' }] }
}

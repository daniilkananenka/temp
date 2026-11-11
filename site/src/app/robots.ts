import type { MetadataRoute } from 'next'

export const dynamic = 'force-static'

// Демо закрыто для всех роботов; сами страницы дополнительно помечены noindex (мета-тег и заголовок X-Robots-Tag)
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', disallow: '/' }] }
}

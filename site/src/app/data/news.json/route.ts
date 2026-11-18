import news from '@/data/news.json'

export const dynamic = 'force-static'

/** Исходные «Акции и новости» (перенесены с amina.by): грузятся по требованию, в код страниц не попадают */
export function GET() {
  return Response.json(news)
}

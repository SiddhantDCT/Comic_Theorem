import { xmlText } from '@/lib/protection'
import { currentCatalog } from '@/lib/live'
import { weekly } from '@/lib/discovery'
export async function GET() {
  const base = 'https://comic-theorem.vercel.app'
  const { start, picks } = weekly(new Date(), (await currentCatalog()).books)
  const items = picks.map(
    (c) => `<item><title>${xmlText(c.title)}</title><link>${base}/series/${c.id}</link>
  <description>${xmlText(c.creator)} — ${xmlText(c.description)}</description>
  <guid isPermaLink="false">${start.getTime()}-${c.id}</guid><pubDate>${start.toUTCString()}</pubDate></item>`,
  )
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Comic Theorem Weekly</title>
  <link>${base}/weekly</link><description>Six comics and manga every Monday.</description>${items.join('')}</channel></rss>`,
    {
      headers: {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=900',
      },
    },
  )
}

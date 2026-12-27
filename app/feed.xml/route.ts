import { weekly } from '@/lib/discovery'
export function GET(request: Request) {
  const base = new URL(request.url).origin
  const { start, picks } = weekly()
  const items = picks.map(
    (c) => `<item><title><![CDATA[${c.title}]]></title><link>${base}/?series=${c.id}</link>
  <description><![CDATA[${c.creator} — ${c.description}]]></description>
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

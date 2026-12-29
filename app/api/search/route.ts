import { currentCatalog } from '@/lib/live'
import { type NextRequest } from 'next/server'
import { hybrid as search } from '@/lib/retrieval'
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams
  if ((p.get('q')?.length || 0) > 100) return Response.json({ error: 'Query too long.' }, { status: 400 })
  const matches = search(Object.fromEntries(p), (await currentCatalog()).books)
  const limit = Math.min(50, matches.length, Math.max(1, Number.parseInt(p.get('limit') ?? '') || 12))
  const offset = Math.max(0, Number.parseInt(p.get('offset') ?? '') || 0)
  const page = matches.slice(offset, offset + limit)
  const results =
    p.get('view') === 'suggest'
      ? page.map(({ id, title, creator, matchedIssue, reason }) => ({
          id,
          title,
          creator,
          matchedIssue,
          reason,
        }))
      : page
  return Response.json(
    { total: matches.length, results },
    {
      headers: { 'Cache-Control': 'public, max-age=300, s-maxage=3600' },
    },
  )
}

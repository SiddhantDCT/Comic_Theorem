import { currentCatalog } from '@/lib/live'
import { type NextRequest } from 'next/server'
import { search } from '@/lib/discovery'
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams
  const matches = search(Object.fromEntries(p), (await currentCatalog()).books)
  const limit = Math.min(matches.length, Math.max(1, Number.parseInt(p.get('limit') ?? '') || 12))
  const offset = Math.max(0, Number.parseInt(p.get('offset') ?? '') || 0)
  return Response.json(
    { total: matches.length, results: matches.slice(offset, offset + limit) },
    {
      headers: { 'Cache-Control': 'public, max-age=300, s-maxage=3600' },
    },
  )
}

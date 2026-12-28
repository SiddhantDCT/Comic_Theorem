import { currentCatalog } from '@/lib/live'
import { archive, batch } from '@/lib/archive'
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams
  const offset = Number(query.get('offset') || 0),
    seed = Number(query.get('seed') || 0)
  if (![offset, seed].every((n) => Number.isSafeInteger(n) && n >= 0 && n <= 2147483647))
    return Response.json({ error: 'Invalid page' }, { status: 400 })
  const books = (await currentCatalog()).books
  const count = books.reduce((sum, b) => sum + b.issues.length, 0)
  if (!count) return Response.json({ error: 'Archive unavailable' }, { status: 503 })
  const cards = archive(books, seed + Math.floor(offset / count))
  const start = offset % cards.length
  const entries = cards.slice(start, start + batch)
  return Response.json(
    { entries, total: cards.length, next: offset + entries.length },
    { headers: { 'Cache-Control': 'public, max-age=600, s-maxage=3600' } },
  )
}

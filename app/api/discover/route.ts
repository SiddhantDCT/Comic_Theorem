import { currentCatalog } from '@/lib/live'
import { publisherName } from '@/lib/publishers'
import { archive, batch, filterArchive } from '@/lib/archive'
let last: { checked: string; cycle: number; cards: ReturnType<typeof archive> } | undefined
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams
  const offset = Number(query.get('offset') || 0),
    seed = Number(query.get('seed') || 0)
  if (![offset, seed].every((n) => Number.isSafeInteger(n) && n >= 0 && n <= 2147483647))
    return Response.json({ error: 'Invalid page' }, { status: 400 })
  const mode = query.get('mode') || 'all'
  const publisher = publisherName(query.get('publisher') || '')
  const q = query.get('q') || ''
  if (!['all', 'first', 'preview'].includes(mode) || publisher.length > 70 || q.length > 80)
    return Response.json({ error: 'Invalid filters' }, { status: 400 })
  const filtered = !!(q.trim() || publisher || mode !== 'all')
  const { books, attempted } = await currentCatalog()
  const count = books.reduce((sum, b) => sum + b.issues.length, 0)
  if (!count) return Response.json({ error: 'Archive unavailable' }, { status: 503 })
  const cycle = seed + (filtered ? 0 : Math.floor(offset / count))
  if (!last || last.checked !== attempted || last.cycle !== cycle)
    last = { checked: attempted, cycle, cards: archive(books, cycle) }
  const { cards } = last
  if (!cards.length) return Response.json({ error: 'Archive unavailable' }, { status: 503 })
  const matches = filtered ? filterArchive(cards, mode, publisher, q) : cards
  const start = filtered ? offset : offset % cards.length
  const entries = matches.slice(start, start + batch)
  return Response.json(
    {
      entries,
      total: matches.length,
      next: offset + entries.length,
      end: filtered && offset + entries.length >= matches.length,
    },
    { headers: { 'Cache-Control': 'public, max-age=600, s-maxage=3600' } },
  )
}

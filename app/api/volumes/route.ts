import { byId } from '@/lib/catalog'
import { refreshShelf, shelf } from '@/lib/volumes'
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('series') || ''
  const book = byId.get(id)
  if (!book) return Response.json({ error: 'Unknown series' }, { status: 404 })
  const { checked, volumes } = await shelf(id)
  const list = checked === new Date().toISOString().slice(0, 10) ? volumes : await refreshShelf(book, volumes)
  return Response.json(
    { series: id, volumes: list },
    { headers: { 'Cache-Control': 'public, max-age=1800, s-maxage=10800, stale-while-revalidate=3600' } },
  )
}

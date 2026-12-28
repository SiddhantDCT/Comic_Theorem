import { latest, summary } from '@/lib/live'
export async function GET() {
  const snapshot = await latest()
  return Response.json(
    { ...summary(snapshot), releases: snapshot.releases, books: snapshot.books },
    { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=180' } },
  )
}

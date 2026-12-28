import { currentCatalog } from '@/lib/live'
import { findRelease, issueInfo } from '@/lib/issue-index'
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams,
    data = await currentCatalog()
  const number = p.get('number') || ''
  const book = data.books.find((b) => b.id === p.get('series'))
  const url = book?.issues.includes(number)
    ? book.source + '/' + number
    : findRelease(data, p.get('release') || '')?.url
  if (!url) return Response.json({ error: 'Issue not found' }, { status: 404 })
  const entry = await issueInfo(url)
  if (!entry) return Response.json({ error: 'No details available' }, { status: 503 })
  return Response.json(entry, {
    headers: { 'Cache-Control': 'public, max-age=900, s-maxage=21600, stale-while-revalidate=86400' },
  })
}

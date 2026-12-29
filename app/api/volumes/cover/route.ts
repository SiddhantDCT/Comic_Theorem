import { byId } from '@/lib/catalog'
import { mangaThumbnail } from '@/lib/volume-sources'
import { shelf } from '@/lib/volumes'
import { readBytes } from '@/lib/protection'

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams
  const book = byId.get(params.get('series') || '')
  const n = params.get('number') || ''
  if (book?.format !== 'Manga' || !/^[1-9]\d{0,2}$/.test(n)) return new Response(null, { status: 404 })
  const { volumes } = await shelf(book.id)
  const image = mangaThumbnail(
    book,
    volumes.find((v) => v.number === Number(n)),
  )
  if (!image) return new Response(null, { status: 404 })
  try {
    const response = await fetch(image, {
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      headers: { 'User-Agent': 'ComicTheorem/2.1 (+https://comic-theorem.vercel.app)' },
    })
    if (!response.ok || response.headers.get('content-type')?.split(';')[0] !== 'image/jpeg')
      throw Error('Cover unavailable')
    const bytes = await readBytes(response, 500_000)
    if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) throw Error('Invalid JPEG')
    return new Response(bytes, {
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
      },
    })
  } catch {
    return new Response(null, { status: 502, headers: { 'Cache-Control': 'no-store' } })
  }
}

import { index, modelVersion } from '@/lib/retrieval'
import { catalog } from '@/lib/catalog'
export const dynamic = 'force-static'
export function GET() {
  const { vectors } = index()
  return Response.json(
    {
      version: modelVersion,
      vectors: Object.fromEntries(catalog.map((c, i) => [c.id, vectors[i].map((n) => Math.round(n * 127))])),
    },
    { headers: { 'Cache-Control': 'public, max-age=86400' } },
  )
}

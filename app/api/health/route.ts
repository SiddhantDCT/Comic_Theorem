import { database } from '@/lib/db'
import { catalog } from '@/lib/catalog'
export const dynamic = 'force-dynamic'
export async function GET() {
  const headers = { 'Cache-Control': 'no-store' }
  if (!process.env.DATABASE_URL) return Response.json({ status: 'ok', storage: 'browser' }, { headers })
  try {
    const [row] =
      await database()`select attempted,(select count(*) from theorem.series) as titles from theorem.catalog`
    if (row && Number(row.titles) >= catalog.length)
      return Response.json({ status: 'ok', storage: 'postgres', catalogAttempt: row.attempted }, { headers })
  } catch {}
  return Response.json({ status: 'degraded' }, { headers, status: 503 })
}

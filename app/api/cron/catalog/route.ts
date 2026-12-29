import { refreshChannels } from '@/lib/channel-cache'
import { scheduledRequest } from '@/lib/refresh-policy'
import { daily } from '@/lib/live'
export const maxDuration = 300
export const dynamic = 'force-dynamic'
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!scheduledRequest(req.headers.get('authorization'), secret))
    return new Response(null, { status: 401, headers: { 'Cache-Control': 'no-store' } })
  const [catalog, channels] = await Promise.all([
    daily(),
    refreshChannels().catch(() => ({ status: 'unavailable' })),
  ])
  const result = { ...catalog, channels }
  return Response.json(result, {
    status: result.status === 'unavailable' ? 503 : 200,
    headers: { 'Cache-Control': 'no-store' },
  })
}

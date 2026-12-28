import { channels } from '@/lib/channel-cache'
import { headlines } from '@/lib/dispatch'
import heroes from '@/data/characters.json'
export async function GET() {
  const { press, screen, attempted } = await channels()
  return Response.json(
    {
      checked: press.checked,
      attempted,
      news: headlines(press),
      videos: press.videos,
      screen,
      characters: heroes,
    },
    { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' } },
  )
}

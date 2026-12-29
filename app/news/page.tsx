import { channels } from '@/lib/channel-cache'
import { headlines } from '@/lib/dispatch'
import Link from 'next/link'
import { Headlines, VideoDesk } from '@/components/headlines'
export const metadata = { title: 'News' }
export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const trailers = (await searchParams).view === 'trailers'
  const { press } = await channels()
  return (
    <>
      <h1 className="heading">News</h1>
      <div className="press-tabs">
        <Link href="/news" aria-current={!trailers ? 'page' : undefined}>
          Headlines
        </Link>
        <Link href="/news?view=trailers" aria-current={trailers ? 'page' : undefined}>
          Trailers & first looks
        </Link>
      </div>
      {trailers ? <VideoDesk clips={press.videos} /> : <Headlines stories={headlines(press)} />}
    </>
  )
}

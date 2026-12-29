import Link from 'next/link'
import { ArrowUpRight, Clapperboard, MessagesSquare, Tags, Swords } from 'lucide-react'
import { StudioBanner } from '@/components/studio/promo'
import { PackBanner } from '@/components/foil'
import { CastStrip } from '@/components/cast'
import { Headlines } from '@/components/headlines'
import { channels } from '@/lib/channel-cache'
import { Stream } from '@/components/stream'
import { Releases } from '@/components/releases'
import { currentCatalog } from '@/lib/live'
import { Showcase, Features } from '@/components/showcase'
import { ReadingStrip } from '@/components/reading-room'
import { samples } from '@/lib/samples'
import { Lists, Shelf, ForYou, ContinueReading } from '@/components/shelf'
import { byId, ranked, tile } from '@/lib/catalog'
import { weekly } from '@/lib/discovery'

import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { needsRefresh } from '@/lib/refresh-policy'

export const maxDuration = 300

export default async function Home({ searchParams }: { searchParams: Promise<{ series?: string }> }) {
  const { series } = await searchParams
  if (series && byId.has(series)) redirect('/series/' + series)
  const [data, { press, attempted }] = await Promise.all([currentCatalog(), channels()])
  if (process.env.VERCEL_ENV === 'production' && needsRefresh(new Date(), data.attempted, attempted)) {
    after(async () => {
      const [{ daily }, { refreshChannels }] = await Promise.all([
        import('@/lib/live'),
        import('@/lib/channel-cache'),
      ])
      const results = await Promise.allSettled([daily(), refreshChannels()])
      if (results.some((r) => r.status === 'rejected')) console.warn('Daily refresh incomplete')
    })
  }
  return (
    <>
      <div className="front-page">
        <Showcase />
        <StudioBanner />
        <PackBanner />
      </div>
      <ContinueReading />
      <Shelf
        title="Trending now"
        comics={ranked(data.books).slice(0, 12).map(tile)}
        kind="hot"
        href="/trending"
      />
      <ReadingStrip samples={samples().slice(0, 12)} />
      <Features />
      <ForYou />
      <CastStrip />
      <section className="more-shelves block" aria-label="Beyond the page">
        {(
          [
            [Swords, 'Compare characters', '/characters?compare=batman,spider-man'],
            [Clapperboard, 'Movies & TV', '/screen'],
            [MessagesSquare, 'Community ratings', '/community'],
            [Tags, 'Find a copy', '/shop'],
          ] as const
        ).map(([Icon, label, href]) => (
          <Link key={href} href={href} prefetch={false}>
            <Icon size={22} />
            {label}
            <ArrowUpRight size={16} />
          </Link>
        ))}
      </section>
      <Releases preview releases={data.releases} />
      <Headlines
        stories={[press.dc[0], press.image[0], press.idw[0]].sort((a, b) => b.date.localeCompare(a.date))}
        preview
      />
      <Lists preview />
      <Shelf
        title="Weekly picks"
        comics={weekly(new Date(), data.books).picks.map(tile)}
        kind="calendar"
        href="/weekly"
      />
      <Stream seed={Math.floor(Date.now() / 86400000)} />
    </>
  )
}

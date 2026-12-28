import { Stream } from '@/components/stream'
import { Releases } from '@/components/releases'
import { currentCatalog } from '@/lib/live'
import { Hero, Lists, Shelf, ForYou, ContinueReading } from '@/components/shelf'
import { byId, ranked, select, spotlight, tile } from '@/lib/catalog'
import { weekly } from '@/lib/discovery'

import { redirect } from 'next/navigation'
export default async function Home({ searchParams }: { searchParams: Promise<{ series?: string }> }) {
  const { series } = await searchParams
  if (series && byId.has(series)) redirect('/series/' + series)
  const data = await currentCatalog()
  return (
    <>
      <Hero featured={select(spotlight, data.books).map(tile)} />
      <ContinueReading />
      <Shelf
        title="Trending now"
        comics={ranked(data.books).slice(0, 12).map(tile)}
        kind="hot"
        href="/trending"
      />
      <ForYou />
      <Releases preview releases={data.releases} />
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

import {currentCatalog} from '@/lib/live'
import { Hero, Lists, Shelf, ForYou } from '@/components/shelf'
import { byId, ranked } from '@/lib/catalog'
import { weekly } from '@/lib/discovery'

export default async function Home() {
  return (
    <>
      <Hero />
      <Shelf title="Trending now" comics={ranked((await currentCatalog()).books).slice(0,12)} kind="hot" href="/trending" />
      <ForYou />
      <Lists preview />
      <Shelf title="Weekly picks" comics={weekly(new Date(),(await currentCatalog()).books).picks} kind="calendar" href="/weekly" />
    </>
  )
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ series?: string }> }) {
  const { series } = await searchParams
  const title = series && byId.get(series)
  if (!title) return {}
  const origin = process.env.VERCEL_PROJECT_PRODUCTION_URL || 'comic-theorem.vercel.app'
  return {
    title: title.title,
    description: title.description,
    openGraph: {
      title: title.title + ' · Comic Theorem',
      description: title.description,
      images: [{ url: 'https://' + origin + '/covers/' + title.id + '.webp', alt: title.title + ' cover' }],
    },
  }
}

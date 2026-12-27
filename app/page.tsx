import { Hero, Lists, Shelf, ForYou } from '@/components/shelf'
import { byId, trending } from '@/lib/catalog'
import { weekly } from '@/lib/discovery'

export default function Home() {
  return (
    <>
      <Hero />
      <Shelf title="Trending now" comics={trending} kind="hot" href="/trending" />
      <ForYou />
      <Lists preview />
      <Shelf title="Weekly picks" comics={weekly().picks} kind="calendar" href="/weekly" />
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

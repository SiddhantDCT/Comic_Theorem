import { tile } from '@/lib/catalog'
import { currentCatalog } from '@/lib/live'
import { Grid, Lists } from '@/components/shelf'
import { collections, select } from '@/lib/catalog'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
export const metadata = { title: 'Collections' }
export default async function Collections({ searchParams }: { searchParams: Promise<{ list?: string }> }) {
  const { list } = await searchParams
  const selected = collections.find((item) => item.slug === list)
  if (selected)
    return (
      <>
        <Link className="back" href="/collections">
          <ArrowLeft size={17} /> All collections
        </Link>
        <h1 className="heading">{selected.title}</h1>
        <p className="sub">{selected.description}</p>
        <Grid comics={select(selected.ids, (await currentCatalog()).books).map(tile)} />
      </>
    )
  return (
    <>
      <h1 className="heading">Collections</h1>
      <p className="sub">Handpicked reading lists for your next deep dive.</p>
      <Lists />
    </>
  )
}

import { publisherName } from '@/lib/publishers'
import { tile } from '@/lib/catalog'
import { Stream } from '@/components/stream'
import { currentCatalog } from '@/lib/live'
import { hybrid as search } from '@/lib/retrieval'
import { type Filters } from '@/lib/discovery'
import { FilterBar } from '@/components/filters'
import { Grid } from '@/components/shelf'
import Link from 'next/link'
export const metadata = { title: 'Browse' }
export default async function Browse({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const filters: Filters = {}
  for (const key of ['q', 'genre', 'publisher', 'format', 'sort'] as const) {
    const val = params[key]
    if (typeof val === 'string' && val) filters[key] = val.slice(0, 100)
  }
  if (filters.publisher) filters.publisher = publisherName(filters.publisher)
  const results = search(filters, (await currentCatalog()).books)
  return (
    <>
      <h1 className="heading">Browse</h1>
      <FilterBar filters={filters} key={JSON.stringify(filters)} />
      <p className="count">
        {results.length} {results.length === 1 ? 'title' : 'titles'}
        {filters.q ? ' for “' + filters.q + '”' : ''}
      </p>
      {results.length ? (
        <Grid comics={results.map(tile)} />
      ) : (
        <div className="empty">
          <h2>No matches</h2>
          <p>Try a different search or remove a filter.</p>
          <Link href="/browse" className="btn primary">
            Clear filters
          </Link>
        </div>
      )}
      {!Object.keys(filters).length && <Stream seed={Math.floor(Date.now() / 86400000)} />}
    </>
  )
}

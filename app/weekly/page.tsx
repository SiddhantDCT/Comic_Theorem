import { tile } from '@/lib/catalog'
import { currentCatalog } from '@/lib/live'
import { Grid } from '@/components/shelf'
import { weekly } from '@/lib/discovery'
import { Rss } from 'lucide-react'
export const metadata = { title: 'Weekly picks' }
export default async function Weekly() {
  const { start, picks } = weekly(new Date(), (await currentCatalog()).books)
  return (
    <>
      <h1 className="heading">Weekly picks</h1>
      <p className="sub">
        Six titles for the week of{' '}
        {start.toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
          timeZone: 'UTC',
        })}
        . A new set arrives every Monday.
      </p>
      <Grid comics={picks.map(tile)} />
      <a className="btn feed" href="/feed.xml">
        <Rss size={18} /> Weekly RSS feed
      </a>
    </>
  )
}

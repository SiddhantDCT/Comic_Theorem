import '../volumes.css'
import { Volumes } from '@/components/volumes'
import { shelf } from '@/lib/volumes'
import adaptations from '@/data/screen.json'
import { Personas } from '@/components/cast'
import { ReadLink } from '@/components/reading-history'
import { Episodes } from '@/components/reading-room'
import { Ninja } from '@/components/ninja'
import { tile } from '@/lib/catalog'
import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowUpRight, BookOpen, Star, ShoppingBag } from 'lucide-react'
import { currentCatalog } from '@/lib/live'
import { recommendations } from '@/lib/discovery'
import { references, bookPreview, type Reference } from '@/lib/references'
import { offerIndex } from '@/lib/offers'
import { samples } from '@/lib/samples'
import { initialIssue, indexed } from '@/lib/issue-index'
import { Journal, SeriesActions } from '@/components/series-actions'
import { IssuePane } from '@/components/issue'
import { Preview } from '@/components/preview'
import { Grid } from '@/components/shelf'
import type { Comic } from '@/lib/catalog'

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ issue?: string }> }
const date = (s: string) =>
  new Date(s).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
async function find(id: string) {
  const data = await currentCatalog(),
    book = data.books.find((b) => b.id === id)
  if (!book) notFound()
  return book
}
export async function generateMetadata({ params }: Props) {
  const book = await find((await params).id)
  const root = 'https://' + (process.env.VERCEL_PROJECT_PRODUCTION_URL || 'comic-theorem.vercel.app')
  return {
    title: book.title,
    description: book.description.slice(0, 170),
    alternates: { canonical: root + '/series/' + book.id },
    openGraph: {
      title: book.title + ' · Comic Theorem',
      description: book.description.slice(0, 220),
      images: [root + '/covers/' + book.id + '.webp'],
    },
  }
}
async function Sample({ book, refData }: { book: Comic; refData: Reference }) {
  const google = await bookPreview(refData)
  return (
    <>
      <Preview title={book.title} google={google} cover={'/covers/' + book.id + '.webp'} />
      {!google && <small className="availability">No embeddable sample found.</small>}
    </>
  )
}
function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRight size={15} />
    </a>
  )
}
export default async function Page({ params, searchParams }: Props) {
  const { id } = await params
  const c = await find(id),
    ref = references[id]
  const offer = ((await currentCatalog()).offers || offerIndex)[id]
  const number = initialIssue(c, (await searchParams).issue)
  const sample = number ? indexed[c.source + '/' + number] : undefined
  const { volumes, checked, guide } = await shelf(id)
  const today = new Date().toISOString().slice(0, 10)
  const source = new URL(c.source).hostname
  const meta = [
    ['Publisher', c.publisher],
    ['Publication', c.published],
    ['Language', c.language],
    ['Status', c.status],
    ['Original title', ref.native || (c.originalTitle !== c.title ? c.originalTitle : '')],
    ['Credits', c.creators.join(', ')],
    ['Volumes', c.unit === 'volume' && c.total],
    ['Chapters', c.chapters],
    ['Episodes', c.unit === 'episode' && c.total],
    ['Issues indexed', c.issues.length || (c.unit === 'issue' && c.total)],
    ['Audience', ref.demographic || ref.age],
    ['Diamond ID', ref.diamond],
  ]
  const edition = [
    ['Edition', ref.edition],
    ['ISBN-13', ref.isbn],
    ['Pages', ref.pages],
    ['Format', ref.binding],
    ['Edition date', ref.issued],
  ]
  const related = adaptations.filter((work) => work.series === id)
  const subjects = c.subjects.filter((s) => !c.genres.includes(s))
  return (
    <article className="series-page">
      <Link href="/browse" className="back">
        <ArrowLeft size={17} /> Browse
      </Link>
      <div className="series-intro">
        <div className="poster">
          <img src={'/covers/' + id + '.webp'} alt={c.title + ' cover'} fetchPriority="high" />
        </div>
        <div className="series-copy">
          <span className="eyebrow">
            {c.format} &nbsp; / &nbsp; {c.publisher} &nbsp; / &nbsp; {c.year}
          </span>
          <h1>{c.title}</h1>
          <p className="creator">{c.creator}</p>
          {(c.score || c.followers) && (
            <div className="metrics">
              {c.score && (
                <span>
                  <Star size={17} fill="currentColor" />
                  {c.score.toFixed(1)} / 10
                </span>
              )}
              {c.ratingCount
                ? c.ratingCount.toLocaleString('en-US') + ' critic reviews'
                : c.score
                  ? 'MangaDex score'
                  : ''}
              {!!c.followers && (
                <b>
                  {c.followers.toLocaleString('en-US')} {c.format === 'Manga' ? 'followers' : 'pull lists'}
                </b>
              )}
            </div>
          )}
          <div className="tags">
            {c.genres.map((g) => (
              <Link key={g} href={'/browse?genre=' + encodeURIComponent(g)}>
                {g}
              </Link>
            ))}
          </div>
          <p className="summary">{c.description}</p>
          <SeriesActions book={c}>
            {c.id === 'pepper-carrot' ? (
              <ReadLink className="btn primary" series />
            ) : number ? (
              <a className="btn sample" href="#issues">
                <BookOpen size={18} />
                {sample?.previews.length || ref.google ? 'Preview & reviews' : 'Issues & reviews'}
              </a>
            ) : (
              <Suspense fallback={<Ninja size="inline" label="Checking previews" />}>
                <Sample book={c} refData={ref} />
              </Suspense>
            )}
          </SeriesActions>
        </div>
      </div>
      <div className="series-sections">
        {!!volumes.length && <a href="#volumes">Volumes</a>}
        {number && <a href="#issues">Issues & reviews</a>}
        <a href="#details">Series details</a>
        <a href="#copies">Find a copy</a>
        <a href="#notes">My review</a>
        {!!related.length && <a href="#screen">On screen</a>}
      </div>
      {c.unit !== 'episode' && (
        <Volumes key={id} id={id} initial={volumes} today={today} checked={checked} issues={c.issues} />
      )}
      {number && (
        <IssuePane
          guide={guide}
          readable={samples()
            .filter((issue) => issue.series === id)
            .map((issue) => issue.number)}
          key={id + number}
          series={c}
          number={number}
          initial={sample}
          google={ref.google}
        />
      )}
      {c.id === 'pepper-carrot' && <Episodes />}
      <div className="info-columns" id="details">
        <section>
          <h2>Series details</h2>
          <dl>
            {meta.map(([k, v]) =>
              v ? (
                <div key={String(k)}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ) : null,
            )}
          </dl>
          {!!subjects.length && (
            <div className="tags">
              {subjects.map((s) => (
                <Link key={s} href={'/browse?q=' + encodeURIComponent(s)}>
                  {s}
                </Link>
              ))}
            </div>
          )}
          <p className="fine">Series checked {date(c.refreshed)}</p>
          <div className="sources">
            <Out href={c.source}>{source}</Out>
            {ref.library && <Out href={ref.library}>Open Library edition</Out>}
            {ref.publisher && ref.publisher !== c.source && <Out href={ref.publisher}>Publisher</Out>}
            <Out href={ref.coverCredit}>Cover credit</Out>
          </div>
        </section>
        <section id="copies">
          <h2>
            <ShoppingBag size={24} />
            Find a copy
          </h2>
          {offer && (
            <div className="offer">
              <span className="eyebrow">Apple Books · US digital</span>
              <Out href={offer.url}>{offer.name}</Out>
              <p>{offer.author}</p>
              <b>{offer.price ? '$' + offer.price.toFixed(2) : 'Free'}</b>
              <small> USD · Checked {date(offer.checked)}</small>
            </div>
          )}
          {ref.shop && (
            <div className="sources">
              <Out href={ref.shop}>{c.id === 'pepper-carrot' ? 'Artist’s shop' : 'Search Apple Books'}</Out>
              {c.id !== 'pepper-carrot' && (
                <Out
                  href={
                    'https://www.ebay.com/sch/i.html?_nkw=' +
                    encodeURIComponent(c.title + ' ' + c.year + ' ' + c.publisher + ' comic')
                  }
                >
                  Compare print listings
                </Out>
              )}
            </div>
          )}
          {ref.isbn && (
            <>
              <dl>
                {edition.map(([k, v]) =>
                  v ? (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ) : null,
                )}
              </dl>
              <div className="sources">
                <Out href={'https://www.abebooks.com/servlet/SearchResults?isbn=' + ref.isbn}>
                  Compare used copies
                </Out>
                <Out href={'https://www.barnesandnoble.com/s/' + ref.isbn}>Barnes & Noble</Out>
              </div>
            </>
          )}
          <p className="fine">Prices and availability vary by edition and region.</p>
        </section>
      </div>
      <Journal id={c.id} />
      <Personas series={c.id} />
      {related.length > 0 && (
        <section className="block" id="screen">
          <div className="section-bar">
            <h2>On screen</h2>
            <Link className="see-all" href="/screen">
              All movies & TV <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className="related-films">
            {related.map((work) => (
              <Link key={work.id} href={'/screen?work=' + work.id} prefetch={false}>
                <img src={work.image} alt="" loading="lazy" />
                <span>
                  {work.title}
                  <small>
                    {work.format} · {work.year}
                  </small>
                </span>
                <ArrowUpRight size={18} />
              </Link>
            ))}
          </div>
        </section>
      )}
      <section className="block">
        <div className="section-bar">
          <h2>More like this</h2>
        </div>
        <Grid comics={recommendations([c]).slice(0, 6).map(tile)} />
      </section>
    </article>
  )
}

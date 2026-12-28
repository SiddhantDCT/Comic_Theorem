'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ArrowRight, ArrowUpRight, Search, Heart, Star } from 'lucide-react'
import { byId } from '@/lib/catalog'
import { useReader } from './reader'
import { toggleList } from '@/lib/reader'
import type { Adaptation } from '@/lib/channel-cache'
import type { Offer } from '@/lib/offers'
import { Save } from './shelf'

function Lookup({ value, change, label }: { value: string; change: (s: string) => void; label: string }) {
  return (
    <label>
      <Search size={18} />
      <input
        type="search"
        aria-label={label}
        value={value}
        placeholder={label}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  )
}
function Empty({ clear }: { clear: () => void }) {
  return (
    <div className="empty">
      <h2>No matches</h2>
      <button className="btn" onClick={clear}>
        Clear filters
      </button>
    </div>
  )
}
const types = ['All', 'Movie', 'TV', 'Animation']
export function Screen({ list }: { list: Adaptation[] }) {
  const params = useSearchParams()
  const filter = params.get('type') || 'All'
  const type = types.includes(filter) ? filter : 'All'
  const id = params.get('work')
  const [q, query] = useState('')
  const found = list.filter(
    (r) =>
      (type === 'All' ||
        r.format === type ||
        (type === 'Animation' &&
          (r.detail.startsWith('Animation') || r.id === 'batman-the-doom-that-came-to-gotham-2023'))) &&
      [r.title, r.genres.join(' '), r.detail, byId.get(r.series)?.title]
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  )
  const selected = found.find((s) => s.id === id) || found[0]
  function select(t: string, work?: string) {
    const options = new URLSearchParams()
    if (t !== 'All') options.set('type', t)
    if (work) options.set('work', work)
    history.replaceState(null, '', '/screen' + (options.size ? '?' + options : ''))
  }
  function change(t: string) {
    query('')
    select(t)
  }
  return (
    <>
      <h1 id="screen-top" className="heading">
        Movies & TV
      </h1>
      <div className="channel-tools">
        <div className="filter-tabs">
          {types.map((t) => (
            <button key={t} aria-pressed={t === type} onClick={() => change(t)}>
              {t === 'Movie' ? 'Movies' : t === 'TV' ? 'TV series' : t}
            </button>
          ))}
        </div>
        <Lookup label="Search by title or network" value={q} change={query} />
      </div>
      {selected ? (
        <>
          <div className="feature-film" key={selected.id}>
            <img className="film-wash" src={selected.image} alt="" />
            <img className="film-poster" src={selected.image} alt={selected.title} />
            <div>
              <span className="eyebrow">
                {selected.format} &nbsp; / &nbsp; {selected.year} &nbsp; / &nbsp; {selected.genres.join(', ')}
              </span>
              <h2>{selected.title}</h2>
              <b>{selected.detail}</b>
              <p>
                {selected.format === 'Movie' ? 'Starring ' : ''}
                {selected.note}
              </p>
              <div className="entry-links">
                <Link href={'/series/' + selected.series}>
                  Explore {byId.get(selected.series)?.title}
                  <ArrowRight size={17} />
                </Link>
                <a href={selected.url} target="_blank" rel="noreferrer">
                  {selected.source} listing <ArrowUpRight size={16} />
                </a>
              </div>
            </div>
          </div>
          <div className="grid film-list">
            {found.map((s) => (
              <article key={s.id} className="comic" data-series={s.series}>
                <button
                  className="cover-link"
                  aria-pressed={s === selected}
                  onClick={() => {
                    select(type, s.id)
                    document.getElementById('screen-top')?.scrollIntoView({ block: 'start' })
                  }}
                >
                  <span className="cover">
                    <img src={s.image} alt="" loading="lazy" />
                  </span>
                  <strong>{s.title}</strong>
                  <span className="credit">
                    {s.format} · {s.year}
                  </span>
                </button>
              </article>
            ))}
          </div>
          <p className="channel-note">
            Film listings from DC. TV listings and summaries from{' '}
            <a href="https://www.tvmaze.com" target="_blank" rel="noreferrer">
              TVmaze
            </a>
            , shortened for display under{' '}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">
              CC BY-SA 4.0
            </a>
            . Availability varies by country.
          </p>
        </>
      ) : (
        <Empty clear={() => change('All')} />
      )}
    </>
  )
}
export function Shop({ offers }: { offers: Record<string, Offer> }) {
  const { reader, update, busy } = useReader()
  const [q, query] = useState(''),
    [sort, order] = useState('low'),
    [budget, limit] = useState('Any price'),
    [saved, only] = useState(false)
  const entries = Object.entries(offers).filter(
    ([id, r]) =>
      byId.has(id) &&
      (!saved || reader.items.some((item) => item.id === id && item.wishlist)) &&
      [r.name, r.author, byId.get(id)?.title].join(' ').toLowerCase().includes(q.trim().toLowerCase()) &&
      (budget === 'Any price' || r.price <= Number(budget)),
  )
  entries.sort((a, b) =>
    sort === 'title'
      ? a[1].name.localeCompare(b[1].name)
      : (sort === 'low' ? 1 : -1) * (a[1].price - b[1].price),
  )
  return (
    <>
      <h1 className="heading">Shop comics</h1>
      <p className="channel-note">
        Apple Books US digital editions · Prices in USD. Confirm the edition and price at checkout.
      </p>
      <div className="channel-tools">
        <Lookup value={q} change={query} label="Search editions" />
        <select value={sort} onChange={(e) => order(e.target.value)} aria-label="Sort prices">
          <option value="low">Lowest price</option>
          <option value="high">Highest price</option>
          <option value="title">Title A–Z</option>
        </select>
        <select value={budget} onChange={(e) => limit(e.target.value)} aria-label="Budget">
          <option>Any price</option>
          {[3, 5, 10, 15].map((n) => (
            <option key={n} value={n}>
              {'$' + n} or less
            </option>
          ))}
        </select>
        <button className="btn" aria-pressed={saved} onClick={() => only(!saved)}>
          <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
          Wishlist only
        </button>
        <span>{entries.length} editions</span>
      </div>
      <div className="grid shop-grid">
        {entries.map(([id, o]) => {
          const entry = reader.items.find((i) => i.id === id)
          return (
            <article key={id} className="comic">
              <Link prefetch={false} className="cover-link" href={'/series/' + id}>
                <span className="cover">
                  <img src={'/covers/' + id + '.webp'} alt="" loading="lazy" />
                </span>
                <strong>{o.name}</strong>
              </Link>
              <button
                className="queue-toggle"
                disabled={busy}
                onClick={() =>
                  update(
                    toggleList(entry, id, 'wishlist'),
                    entry?.wishlist ? 'Removed from wishlist' : 'Added to wishlist',
                  )
                }
                aria-label={'Wishlist ' + o.name}
                title="Wishlist"
                aria-pressed={!!entry?.wishlist}
              >
                <Heart size={17} fill={entry?.wishlist ? 'currentColor' : 'none'} />
              </button>
              <span className="credit">
                Checked{' '}
                {new Date(o.checked).toLocaleDateString('en-US', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  timeZone: 'UTC',
                })}
              </span>
              <a href={o.url} rel="noreferrer" target="_blank" className="price-link">
                {o.price ? '$' + o.price.toFixed(2) : 'Free'} <ArrowUpRight size={16} />
              </a>
            </article>
          )
        })}
      </div>
      {!entries.length && (
        <Empty
          clear={() => {
            only(false)
            query('')
            limit('Any price')
          }}
        />
      )}
    </>
  )
}
export type Vote = {
  id: string
  title: string
  reader: number
  critic: number
  count: number
  quote: string
  credit: string
  source: string
}
export function Community({ issues }: { issues: Vote[] }) {
  const [sort, order] = useState('Readers'),
    [q, query] = useState('')
  const [expanded, more] = useState(false)
  const results = issues.filter((i) => i.title.toLowerCase().includes(q.trim().toLowerCase()))
  const value = (v: Vote) =>
    sort === 'Readers' ? v.reader : sort === 'Critics' ? v.critic : Math.abs(v.reader - v.critic)
  results.sort((a, b) => value(b) - value(a) || b.count - a.count)
  return (
    <>
      <h1 className="heading">Community picks</h1>
      <p className="channel-note">
        Compare reader and critic scores for first issues on Comic Book Roundup. Open an issue to add a
        personal rating or write a private review.
      </p>
      <div className="channel-tools">
        <div className="filter-tabs">
          {['Readers', 'Critics', 'Biggest split'].map((s) => (
            <button key={s} aria-pressed={s === sort} onClick={() => order(s)}>
              {s}
            </button>
          ))}
        </div>
        <Lookup label="Search issues" value={q} change={query} />
      </div>
      <div className="review-list">
        {results.slice(0, expanded ? undefined : 12).map((r, i) => (
          <article key={r.id}>
            <Link href={'/series/' + r.id + '?issue=1#issues'} prefetch={false}>
              <img src={'/covers/' + r.id + '.webp'} alt="" loading="lazy" />
            </Link>
            <div>
              <div className="vote-head">
                <span>#{i + 1}</span>
                <Link href={'/series/' + r.id + '?issue=1#issues'}>{r.title}</Link>
              </div>
              <div className="votes">
                <span>
                  <Star fill="currentColor" size={15} />
                  Readers <b>{r.reader.toFixed(1)}</b>
                </span>
                <span>
                  Critics <b>{r.critic.toFixed(1)}</b>
                </span>
                {sort === 'Biggest split' && (
                  <span>
                    Gap <b>{value(r).toFixed(1)}</b>
                  </span>
                )}
              </div>
              {r.quote && <blockquote>“{r.quote}”</blockquote>}
              <a className="credit" href={r.source} target="_blank" rel="noreferrer">
                {r.credit}
                <ArrowUpRight size={14} />
              </a>
            </div>
            <Save id={r.id} />
          </article>
        ))}
      </div>
      {!expanded && results.length > 12 && (
        <button className="btn see-more" onClick={() => more(true)}>
          Show all {results.length} issues
        </button>
      )}
      {!results.length && <Empty clear={() => query('')} />}
    </>
  )
}

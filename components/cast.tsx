'use client'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Columns2, Search, X } from 'lucide-react'
import profiles from '@/data/characters.json'
import { byId } from '@/lib/catalog'
type Profile = (typeof profiles)[number]
const get = (id: string) => profiles.find((person) => person.id === id)
const featured = [
  'batman',
  'spider-man',
  'wonder-woman',
  'wolverine',
  'harley-quinn',
  'daredevil',
  'superman',
  'storm',
  'spawn',
  'hellboy',
]
const ordered = [
  ...featured.map((id) => get(id)!),
  ...profiles.filter((p) => !featured.includes(p.id)).sort((a, b) => a.name.localeCompare(b.name)),
]
export function CastStrip() {
  return (
    <section className="block">
      <div className="section-bar">
        <h2>Meet the characters</h2>
        <Link href="/characters" className="see-all">
          All characters <ArrowRight size={17} />
        </Link>
      </div>
      <div className="cast-strip">
        {ordered.slice(0, 10).map((p) => (
          <Link key={p.id} href={'/characters?hero=' + p.id} prefetch={false}>
            <img loading="lazy" alt="" src={p.image} />
            <b>{p.name}</b>
          </Link>
        ))}
      </div>
    </section>
  )
}
export function Personas({ series }: { series: string }) {
  const group = profiles.filter((p) => p.series.includes(series))
  if (!group.length) return null
  return (
    <section className="block">
      <div className="section-bar">
        <h2>Related characters</h2>
        <Link className="see-all" href="/characters">
          View all <ArrowRight size={17} />
        </Link>
      </div>
      <div className="cast-strip">
        {group.map((p) => (
          <Link key={p.id} href={'/characters?hero=' + p.id} prefetch={false}>
            <img loading="lazy" alt="" src={p.image} />
            <b>{p.name}</b>
          </Link>
        ))}
      </div>
    </section>
  )
}
function File({ profile: p, other }: { profile: Profile; other?: Profile }) {
  return (
    <article className="profile-card">
      <div className="file-top">
        <img src={p.image} alt={p.name} />
        <div>
          <span className="eyebrow">{p.publisher}</span>
          <h2>{p.name}</h2>
          {p.identity && p.identity !== p.name && <strong>{p.identity}</strong>}
          <small>First appearance</small>
          <p>{p.debut}</p>
          {p.powers && <p className="powers">{p.powers}</p>}
        </div>
      </div>
      <div className="power-grid">
        {Object.entries(p.stats).map(([skill, val]) => (
          <div key={skill}>
            <span>
              {skill}
              <b>{val}</b>
            </span>
            <div className="power-line">
              <i style={{ width: val + '%' }} />
              {other && <em style={{ left: other.stats[skill as keyof Profile['stats']] + '%' }} />}
            </div>
          </div>
        ))}
      </div>
      <div className="entry-links">
        {p.series.map((id) => (
          <Link key={id} href={'/series/' + id}>
            {byId.get(id)?.title}
            {p.series.some((other) => other !== id && byId.get(other)?.title === byId.get(id)?.title) &&
              ' (' + byId.get(id)?.year + ')'}
            <ArrowRight size={14} />
          </Link>
        ))}
      </div>
      <div className="file-sources">
        {p.official && (
          <a href={p.official} target="_blank" rel="noreferrer">
            DC profile <ArrowUpRight size={13} />
          </a>
        )}
        <a href={p.url} target="_blank" rel="noreferrer">
          Superhero API <ArrowUpRight size={13} />
        </a>
      </div>
    </article>
  )
}
export function Cast({ hero, compare }: { hero?: string; compare?: string }) {
  const pair = compare?.split(',') || []
  const [one, choose] = useState(get(pair[0] || hero || '') || ordered[0])
  const [two, second] = useState<Profile | undefined>(pair[1] !== pair[0] ? get(pair[1]) : undefined)
  const [query, search] = useState('')
  const [publisher, filter] = useState('')
  const list = ordered.filter(
    (p) =>
      (!publisher || p.publisher === publisher) &&
      (p.name + ' ' + p.identity).toLowerCase().includes(query.trim().toLowerCase()),
  )
  function update(a: Profile, b?: Profile) {
    choose(a)
    second(b)
    history.replaceState(
      null,
      '',
      b ? '/characters?compare=' + a.id + ',' + b.id : '/characters?hero=' + a.id,
    )
    document.getElementById('profiles')?.scrollIntoView({
      block: 'start',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return (
    <>
      <div id="profiles" className="channel-heading">
        <h1 className="heading">Characters</h1>
        <button
          className="btn primary"
          onClick={() => update(one, two ? undefined : one.id === 'spider-man' ? ordered[0] : ordered[1])}
        >
          {two ? <X size={17} /> : <Columns2 size={17} />}
          {two ? 'Exit comparison' : 'Compare characters'}
        </button>
      </div>
      <div className={'faceoff' + (two ? ' comparing' : '')} key={one.id + two?.id}>
        <File profile={one} other={two} />
        {two && <File profile={two} other={one} />}
      </div>
      <p className="channel-note">
        Power ratings are fan estimates out of 100 from Superhero API.{' '}
        {two
          ? 'White ticks mark the other character’s score. Choose another portrait to change the second character.'
          : 'Select a character to see their profile and related reading.'}
      </p>
      <div className="channel-tools">
        <label>
          <Search size={17} />
          <input
            aria-label="Search characters"
            type="search"
            placeholder="Name or secret identity"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <select aria-label="Publisher" value={publisher} onChange={(e) => filter(e.target.value)}>
          <option value="">All publishers</option>
          {Array.from(new Set(profiles.map((c) => c.publisher))).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <span>{list.length} characters</span>
      </div>
      <div className="people-grid">
        {list.map((p) => (
          <button
            key={p.id}
            className="person"
            aria-pressed={p === one || p === two}
            onClick={() => (two && p !== one ? update(one, p) : update(p, two))}
          >
            <img src={p.image} alt="" loading="lazy" />
            <strong>{p.name}</strong>
            <small>{p.publisher}</small>
          </button>
        ))}
      </div>
      {!list.length && (
        <div className="empty">
          <h2>No matches</h2>
          <button
            className="btn"
            onClick={() => {
              search('')
              filter('')
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </>
  )
}

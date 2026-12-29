'use client'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Play, Search } from 'lucide-react'
import type { Clip, Story } from '@/lib/dispatch'
import { Mark } from './mark'
function Art({ src, source }: { src: string; source: string }) {
  const [error, fail] = useState(false)
  return (
    <span className="dispatch-art">
      <Mark name={source} />
      {!error && src && (
        <img alt="" loading="lazy" src={src} onError={() => fail(true)} referrerPolicy="no-referrer" />
      )}
    </span>
  )
}
export function Headlines({ stories, preview = false }: { stories: Story[]; preview?: boolean }) {
  const [pub, filter] = useState('All')
  const [q, search] = useState('')
  const shown = stories.filter(
    (s) => (pub === 'All' || s.source === pub) && s.title.toLowerCase().includes(q.trim().toLowerCase()),
  )
  return (
    <section className={preview ? 'block' : ''}>
      {preview ? (
        <div className="section-bar">
          <h2>Latest news</h2>
          <Link href="/news" className="see-all">
            All news <ArrowRight size={18} />
          </Link>
        </div>
      ) : (
        <>
          <div className="channel-tools">
            <div className="filter-tabs">
              {['All', 'DC', 'Image Comics', 'IDW'].map((n) => (
                <button key={n} aria-pressed={pub === n} onClick={() => filter(n)}>
                  {n}
                </button>
              ))}
            </div>
            <label>
              <Search size={18} />
              <input
                type="search"
                aria-label="Search news"
                placeholder="Search headlines"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
            </label>
          </div>
        </>
      )}
      <div className="dispatch-grid">
        {shown.map((s) => (
          <a href={s.url} className="dispatch-card" key={s.url} target="_blank" rel="noreferrer">
            <Art src={s.image} source={s.source} />
            <div>
              <span>
                {s.source} ·{' '}
                {new Date(s.date).toLocaleDateString('en-US', {
                  month: 'short',
                  year: 'numeric',
                  day: 'numeric',
                  timeZone: 'UTC',
                })}{' '}
                <ArrowUpRight size={18} />
              </span>
              <h3>{s.title}</h3>
            </div>
          </a>
        ))}
      </div>
      {!shown.length && (
        <div className="empty">
          <h2>No headlines found</h2>
          <button
            onClick={() => {
              search('')
              filter('All')
            }}
            className="btn"
          >
            Clear filters
          </button>
        </div>
      )}
    </section>
  )
}
export function VideoDesk({ clips }: { clips: Clip[] }) {
  const group = (name: string) =>
    /interview/i.test(name) ? 'Interviews' : /teaser|first look/i.test(name) ? 'First looks' : 'Trailers'
  const [kind, filter] = useState('All')
  const [q, search] = useState('')
  const shown = clips.filter(
    (c) =>
      (kind === 'All' || group(c.kind) === kind) && c.title.toLowerCase().includes(q.trim().toLowerCase()),
  )
  return (
    <section>
      <div className="channel-tools">
        <div className="filter-tabs">
          {['All', ...new Set(clips.map((c) => group(c.kind)))].map((label) => (
            <button key={label} aria-pressed={kind === label} onClick={() => filter(label)}>
              {label}
            </button>
          ))}
        </div>
        <label>
          <Search size={18} />
          <input
            type="search"
            aria-label="Search videos"
            placeholder="Search videos"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      </div>
      {!shown.length && (
        <div className="empty">
          <h2>No videos found</h2>
          <button
            className="btn"
            onClick={() => {
              search('')
              filter('All')
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      <div className="dispatch-grid">
        {shown.map((c) => (
          <a className="dispatch-card clip" key={c.url} target="_blank" href={c.url} rel="noreferrer">
            <Art src={c.image} source="DC" />
            <div>
              <span>
                <Play size={14} fill="currentColor" /> DC · {c.kind} <ArrowUpRight size={18} />
              </span>
              <h3>{c.title}</h3>
            </div>
          </a>
        ))}
      </div>
    </section>
  )
}

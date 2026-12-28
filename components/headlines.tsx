'use client'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Play, Search } from 'lucide-react'
import type { Clip, Story } from '@/lib/dispatch'
import { LoopFilm } from './motion'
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
          <h1 className="heading">News</h1>
          <div className="channel-tools">
            <div className="filter-tabs">
              {['All', 'DC', 'Image', 'IDW'].map((n) => (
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
                {s.source === 'Image' ? 'Image Comics' : s.source} ·{' '}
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
  const [day, set] = useState(false)
  return (
    <>
      <h1 className="heading">Video</h1>
      <div className="screening">
        <LoopFilm film={day ? 'day' : 'night'} controls />
        <div>
          <span className="eyebrow">Panel Street · Gameplay</span>
          <h2>{day ? 'Day trip' : 'After dark'}</h2>
          <p>
            Take a short walk through our pixel city. Pick a route, then explore all fourteen neighborhoods in
            the game.
          </p>
          <div className="filter-tabs">
            {['Night', 'Day'].map((n, i) => (
              <button key={n} aria-pressed={day === !!i} onClick={() => set(!!i)}>
                {n}
              </button>
            ))}
          </div>
          <Link href="/street" prefetch={false} className="btn primary">
            Play Panel Street <ArrowRight size={18} />
          </Link>
        </div>
      </div>
      <section className="block">
        <div className="section-bar">
          <h2>Trailers & first looks</h2>
        </div>
        <p className="channel-note">Open a listing on DC’s video page to play the official clip.</p>
        <div className="dispatch-grid">
          {clips.map((c) => (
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
    </>
  )
}

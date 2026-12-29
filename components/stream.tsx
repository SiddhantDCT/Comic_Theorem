'use client'
import { Ninja } from '@/components/ninja'
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUp, Pause, Play, Shuffle, Search, BookOpen, ChevronUp } from 'lucide-react'
import { Save } from './shelf'
import { catalog } from '@/lib/catalog'
import { useMotion } from './motion'
import type { Card } from '@/lib/archive'

type Position = {
  path: string
  seed: number
  cards: Card[]
  paused: boolean
  offset: number
  top: number
  token: string
  filters: Filters
  total: number
  end: boolean
}
let bookmark: Position | undefined

const IssueCard = memo(function IssueCard({ item }: { item: Card }) {
  const [attempt, setAttempt] = useState(0)
  const [loaded, show] = useState(false)
  const images = [...new Set([item.cover, item.alternative].filter(Boolean))]
  return (
    <article className="comic" data-series={item.series}>
      <Link
        className="cover-link"
        prefetch={false}
        href={'/series/' + item.series + '?issue=' + item.number + '#issues'}
      >
        <span className="cover">
          {!loaded && !item.cover.startsWith('/') && (
            <span
              aria-hidden="true"
              className="archive-underlay"
              style={{ backgroundImage: 'url(/covers/' + item.series + '.webp)' }}
            />
          )}
          <img
            className={loaded ? 'ready' : ''}
            decoding="async"
            onLoad={() => show(true)}
            width="400"
            height="600"
            loading="lazy"
            alt=""
            src={images[attempt] || '/covers/' + item.series + '.webp'}
            onError={() => {
              if (attempt < images.length) setAttempt(attempt + 1)
            }}
            referrerPolicy="no-referrer"
          />
        </span>
        <strong title={item.title}>
          <span>{item.title.slice(0, -(item.number.length + 2))}</span> #{item.number}
        </strong>
        <span className="credit">
          {item.publisher}
          {attempt >= images.length ? ' · Series cover' : ''}
        </span>
      </Link>
      {item.preview && (
        <Link
          className="archive-preview"
          prefetch={false}
          href={'/read/' + item.series + '/' + item.number}
          aria-label={'Read preview of ' + item.title}
        >
          <BookOpen size={13} /> Preview
        </Link>
      )}
      <Save id={item.series} small />
    </article>
  )
})
const publishers = [...new Set(catalog.filter((b) => b.issues.length).map((b) => b.publisher))].sort()
type Filters = { mode: string; publisher: string; q: string; shuffle: number }
const base: Filters = { mode: 'all', publisher: '', q: '', shuffle: 0 }
export function Stream({ seed, standalone = false }: { seed: number; standalone?: boolean }) {
  const { playing } = useMotion()
  const [filters, setFilters] = useState(base)
  const [term, setTerm] = useState('')
  const [end, finish] = useState(false)
  const [total, count] = useState<number>()
  const section = useRef<HTMLElement>(null)
  const Heading = standalone ? 'h1' : 'h2'
  function change(update: Partial<Filters>) {
    lock.current?.abort()
    lock.current = null
    next.current = 0
    setLoading(false)
    setError(false)
    setCards([])
    count(undefined)
    finish(false)
    setFilters((old) => ({ ...old, ...update }))
  }
  useEffect(() => {
    if (term.trim() === filters.q) return
    const timer = window.setTimeout(() => change({ q: term.trim() }), 280)
    return () => clearTimeout(timer)
  }, [term, filters.q])

  const [cards, setCards] = useState<Card[]>([])
  const [paused, setPaused] = useState(false)
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)
  const target = useRef<HTMLDivElement>(null)
  const next = useRef(0)
  const lock = useRef<AbortController | null>(null)
  const grid = useRef<HTMLDivElement>(null)
  const returning = useRef<Position | undefined>(undefined)
  useLayoutEffect(() => {
    const saved = bookmark
    if (
      !saved ||
      saved.path !== location.pathname ||
      saved.token !== history.state?.archive ||
      saved.seed !== seed
    )
      return
    next.current = saved.cards.length
    setTerm(saved.filters.q)
    setFilters(saved.filters)
    count(saved.total)
    finish(saved.end)
    setCards(saved.cards)
    setPaused(saved.paused)
    returning.current = saved
  }, [seed])
  useLayoutEffect(() => {
    const saved = returning.current
    if (!cards.length || !saved) return
    const frame = requestAnimationFrame(() => {
      const card = grid.current?.children[saved.offset]
      if (card) window.scrollBy({ top: card.getBoundingClientRect().top - saved.top, behavior: 'instant' })
      returning.current = undefined
    })
    return () => cancelAnimationFrame(frame)
  }, [cards])
  function remember(e: React.MouseEvent) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    const link = (e.target as Element).closest('a')
    const card = link?.closest('article')
    if (!card || !grid.current) return
    const token = Date.now().toString()
    bookmark = {
      path: location.pathname,
      total: total ?? cards.length,
      end,
      filters,
      seed,
      cards,
      paused,
      token,
      offset: Array.prototype.indexOf.call(grid.current.children, card),
      top: card.getBoundingClientRect().top,
    }
    history.replaceState({ ...history.state, archive: token }, '')
  }
  const more = useCallback(async () => {
    if (lock.current) return
    const handle = new AbortController()
    lock.current = handle
    setError(false)
    setLoading(true)
    try {
      const params = new URLSearchParams({
        seed: String(seed + filters.shuffle),
        offset: String(next.current),
      })
      if (filters.mode !== 'all') params.set('mode', filters.mode)
      if (filters.q) params.set('q', filters.q)
      if (filters.publisher) params.set('publisher', filters.publisher)
      const res = await fetch('/api/discover?' + params, {
        signal: handle.signal,
      })
      if (!res.ok) throw Error()
      const data = await res.json()
      if (handle.signal.aborted) return
      if (!data.end && (!data.entries?.length || data.next <= next.current)) throw Error()
      count(data.total)
      finish(!!data.end)
      next.current = data.next
      setCards((old) => [...old, ...data.entries])
    } catch {
      if (!handle.signal.aborted) setError(true)
    } finally {
      if (lock.current === handle) {
        lock.current = null
        setLoading(false)
      }
    }
  }, [seed, filters])
  useEffect(
    () => () => {
      lock.current?.abort()
      lock.current = null
    },
    [],
  )
  useEffect(() => {
    if ((paused && cards.length) || error || loading || end) return
    if (!('IntersectionObserver' in window)) {
      if (!cards.length) void more()
      return
    }
    let stale = false
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !stale) void more()
      },
      { rootMargin: '0px 0px 960px' },
    )
    observer.observe(target.current!)
    return () => {
      stale = true
      observer.disconnect()
    }
  }, [more, paused, error, loading, cards.length, end])
  return (
    <section className={standalone ? 'stream' : 'block stream'} id="archive" ref={section}>
      <div className="archive-title">
        <div>
          <Heading>Issue archive</Heading>
          <span role="status">
            {total === undefined ? '' : total.toLocaleString('en-US') + (total === 1 ? ' issue' : ' issues')}
          </span>
        </div>
        <div>
          <button
            className="archive-action"
            onClick={() => change({ shuffle: filters.shuffle + 1 })}
            aria-label="Shuffle issues"
          >
            <Shuffle size={16} />
            <span>Shuffle</span>
          </button>
          <button
            className="archive-action"
            onClick={() => setPaused(!paused)}
            title={paused ? 'Resume infinite scroll' : 'Pause infinite scroll'}
            aria-label={paused ? 'Resume scroll' : 'Pause scroll'}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
            <span>{paused ? 'Resume scroll' : 'Pause scroll'}</span>
          </button>
        </div>
      </div>
      <div className="archive-tools">
        <div className="filter-tabs">
          {[
            ['all', 'All issues'],
            ['first', 'First issues'],
            ['preview', 'Previews'],
          ].map(([id, label]) => (
            <button
              key={id}
              aria-pressed={filters.mode === id}
              onClick={() => {
                if (filters.mode !== id) change({ mode: id })
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <label>
          <Search size={17} />
          <input
            aria-label="Search issue archive"
            type="search"
            value={term}
            maxLength={80}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Title or #number"
          />
        </label>
        <select
          aria-label="Archive publisher"
          value={filters.publisher}
          onChange={(e) => change({ publisher: e.target.value })}
        >
          <option value="">All publishers</option>
          {publishers.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>
      {total === 0 && (
        <div className="empty">
          <h2>No issues found</h2>
          <button
            className="btn"
            onClick={() => {
              setTerm('')
              change(base)
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      <div ref={grid} className="grid archive-grid" onClickCapture={remember} aria-busy={loading}>
        {cards.map((item, i) => (
          <IssueCard key={item.series + '/' + item.number + '/' + i} item={item} />
        ))}
        {loading && (
          <div className="archive-pending">
            <Ninja label="Loading issues" />
          </div>
        )}
      </div>
      <div className="load-more" ref={target}>
        {!end && (
          <button className="btn" disabled={loading} onClick={more}>
            {loading ? 'Loading issues…' : error ? 'Retry loading issues' : 'Load more issues'}
          </button>
        )}
        {cards.length > 0 && (
          <button
            className="btn"
            onClick={() => section.current?.scrollIntoView({ behavior: playing ? 'smooth' : 'instant' })}
          >
            <ChevronUp size={16} /> Filters
          </button>
        )}
        {!standalone && (
          <button
            className="btn"
            aria-label="Back to top"
            onClick={() => window.scrollTo({ top: 0, behavior: playing ? 'smooth' : 'instant' })}
          >
            <ArrowUp size={17} />
          </button>
        )}
      </div>
    </section>
  )
}

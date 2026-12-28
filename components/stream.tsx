'use client'
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUp, Layers, Pause, Play } from 'lucide-react'
import { Save } from './shelf'
import type { Card } from '@/lib/archive'

type Position = {
  path: string
  seed: number
  cards: Card[]
  paused: boolean
  offset: number
  top: number
  token: string
}
let bookmark: Position | undefined

const IssueCard = memo(function IssueCard({ item }: { item: Card }) {
  const [attempt, setAttempt] = useState(0)
  const [loaded, show] = useState(false)
  const images = [...new Set([item.cover, item.alternative].filter(Boolean))]
  return (
    <article className="comic">
      <Link
        className="cover-link"
        prefetch={false}
        href={'/series/' + item.series + '?issue=' + item.number + '#issues'}
      >
        <span className="cover">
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
      <Save id={item.series} small />
    </article>
  )
})
export function Stream({ seed }: { seed: number }) {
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
      const res = await fetch('/api/discover?seed=' + seed + '&offset=' + next.current, {
        signal: handle.signal,
      })
      if (!res.ok) throw Error()
      const data = await res.json()
      if (handle.signal.aborted) return
      if (!data.entries?.length || data.next <= next.current) throw Error()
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
  }, [seed])
  useEffect(
    () => () => {
      lock.current?.abort()
      lock.current = null
    },
    [],
  )
  useEffect(() => {
    if (paused || error || loading || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void more()
      },
      { rootMargin: '0px 0px 960px' },
    )
    observer.observe(target.current!)
    return () => observer.disconnect()
  }, [more, paused, error, loading, cards.length])
  return (
    <section className="block stream">
      <div className="section-bar">
        <h2>
          <Layers />
          Issue archive
        </h2>
        <button
          className="round archive-up"
          aria-label="Return to top"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            })
          }
        >
          <ArrowUp size={17} />
        </button>
        <button className="see-all" onClick={() => setPaused(!paused)}>
          {paused ? (
            <>
              <Play size={16} />
              Resume scroll
            </>
          ) : (
            <>
              <Pause size={16} />
              Pause scroll
            </>
          )}
        </button>
      </div>
      <div ref={grid} className="grid archive-grid" onClickCapture={remember} aria-busy={loading}>
        {cards.map((item, i) => (
          <IssueCard key={i} item={item} />
        ))}
        {loading &&
          Array.from({ length: 6 }, (_, i) => (
            <div key={'loading' + i} aria-hidden className="waiting">
              <span className="cover" />
            </div>
          ))}
      </div>
      <div className="load-more" ref={target}>
        <button className="btn" disabled={loading} onClick={more}>
          {loading ? 'Loading issues…' : error ? 'Retry loading issues' : 'Load more issues'}
        </button>
        <button
          className="btn"
          aria-label="Back to top"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            })
          }
        >
          <ArrowUp size={18} />
        </button>
      </div>
    </section>
  )
}

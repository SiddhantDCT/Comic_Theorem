'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUp, Layers, Pause, Play } from 'lucide-react'
import { Save } from './shelf'
import type { Card } from '@/lib/archive'

function IssueCard({ item }: { item: Card }) {
  const [attempt, setAttempt] = useState(0)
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
        <strong>{item.title}</strong>
        <span className="credit">
          {item.publisher}
          {attempt >= images.length ? ' · Series cover' : ''}
        </span>
      </Link>
      <Save id={item.series} small />
    </article>
  )
}
export function Stream({ seed }: { seed: number }) {
  const [batches, setBatches] = useState<Card[][]>([])
  const [paused, setPaused] = useState(false)
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)
  const target = useRef<HTMLDivElement>(null)
  const next = useRef(0)
  const lock = useRef<AbortController | null>(null)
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
      setBatches((old) => [...old, data.entries])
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
      { rootMargin: '600px' },
    )
    observer.observe(target.current!)
    return () => observer.disconnect()
  }, [more, paused, error, loading, batches.length])
  return (
    <section className="block stream">
      <div className="section-bar">
        <h2>
          <Layers />
          Issue archive
        </h2>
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
      {batches.map((cards, idx) => (
        <div className="grid archive-grid" key={idx}>
          {cards.map((item) => (
            <IssueCard key={item.series + '/' + item.number} item={item} />
          ))}
        </div>
      ))}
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

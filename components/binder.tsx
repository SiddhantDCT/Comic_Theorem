'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Bookmark, Check, Heart, Search } from 'lucide-react'
import { useReading } from './reading-history'
import { webcomic, type Choice } from '@/lib/episodes'
import { useReader } from './reader'
export function Binder({ cards, total, storage }: { cards: Choice[]; total: number; storage: string }) {
  const { state, queue, active, queueAll } = useReading()
  const { notify } = useReader()
  const [filter, setFilter] = useState('All')
  const [q, search] = useState('')
  const key = storage + '-hearts'
  const [hearts, setHearts] = useState<string[]>(() => {
    try {
      const values = JSON.parse(localStorage.getItem(key) || '[]')
      if (Array.isArray(values)) return values.filter((id) => typeof id === 'string')
    } catch {}
    return []
  })
  function favourite(id: string) {
    const next = hearts.includes(id) ? hearts.filter((s) => s !== id) : [id, ...hearts]
    setHearts(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      window.dispatchEvent(new Event('account-edit'))
    } catch {
      notify('Favourites could not be saved.', true)
    }
  }
  const visible = cards.filter((p) => {
    if (filter === 'Favourites' && !hearts.includes(p.id)) return false
    if (filter === 'Unread' && state.finished.includes(p.id)) return false
    if (filter === 'Finished' && !state.finished.includes(p.id)) return false
    return [p.title, p.publisher, ...p.genres].join(' ').toLowerCase().includes(q.trim().toLowerCase())
  })
  const unqueued = visible.filter((c) => !state.queue.includes(c.id) && !state.finished.includes(c.id))
  return (
    <section className="card-binder" aria-label="Card collection">
      {!cards.length ? (
        <div className="empty">
          <h2>Your first three cards are waiting.</h2>
          <p>Open a pack to start your collection. Each new card stays here after midnight.</p>
        </div>
      ) : (
        <>
          <div className="binder-summary">
            <div>
              <strong>
                {cards.length} of {total} cards
              </strong>
              <p>
                {cards.filter((p) => state.finished.includes(p.id)).length} finished · Saved in this browser
              </p>
            </div>
            <progress value={cards.length} max={total} aria-label="Collection progress" />
          </div>
          <div className="channel-tools">
            <div className="filter-tabs">
              {['All', 'Unread', 'Finished', 'Favourites'].map((k) => (
                <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>
                  {k}
                </button>
              ))}
            </div>
            <label>
              <Search size={17} />
              <input
                type="search"
                aria-label="Search cards"
                placeholder="Search cards or genres"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            {unqueued.length > 0 && (
              <button className="btn" disabled={!active} onClick={() => queueAll(unqueued.map((c) => c.id))}>
                <Bookmark size={16} /> Queue {unqueued.length} unread
              </button>
            )}
          </div>
          <div className="binder-grid">
            {visible.map((p) => {
              const saved = hearts.includes(p.id)
              const waiting = state.queue.includes(p.id)
              return (
                <article key={p.id}>
                  <Link href={'/read/' + p.id} prefetch={false}>
                    <span className="cover">
                      <img alt="" src={p.image} loading="lazy" referrerPolicy="no-referrer" />
                    </span>
                    <strong>{p.title}</strong>
                  </Link>
                  <small>
                    {p.series === webcomic ? 'Full episode' : p.count + ' page preview'}
                    {state.finished.includes(p.id) ? ' · Read' : ''}
                  </small>
                  <div>
                    <button
                      className="round"
                      aria-pressed={saved}
                      aria-label={'Favourite ' + p.title}
                      onClick={() => favourite(p.id)}
                    >
                      <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      className="round"
                      disabled={!active}
                      aria-pressed={waiting}
                      aria-label={(waiting ? 'Remove from queue: ' : 'Queue: ') + p.title}
                      onClick={() => queue(p.id)}
                    >
                      {waiting ? <Check size={16} /> : <Bookmark size={16} />}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
          {!visible.length && (
            <div className="empty">
              <h3>No matching cards</h3>
              <button
                className="btn"
                onClick={() => {
                  search('')
                  setFilter('All')
                }}
              >
                Show all cards
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

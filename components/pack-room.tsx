'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bookmark, Check, BookOpen, ArrowRight, Layers } from 'lucide-react'
import { useReading } from './reading-history'
import { useRemoteVersion } from './remote-version'
import { useReader } from './reader'
import { Binder } from './binder'
import { useRouter } from 'next/navigation'
import { webcomic, type Choice } from '@/lib/episodes'
import { Ninja } from './ninja'
import { Foil } from './foil'
import type { Pack } from '@/lib/pack'
import { useMotion } from './motion'
type Table = { day: number; packs: Pack[]; available: Choice[] }
export function PackRoom({ day, packs, available }: Table) {
  const router = useRouter()
  useEffect(() => {
    const sync = () => {
      if (!document.hidden && Math.floor(Date.now() / 86400000) !== day) router.refresh()
    }
    const timer = setInterval(sync, 60000)
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [day, router])
  const { user, ready } = useReader()
  const key = 'ct-pack-v1-' + (user?.uid || 'guest')
  const version = useRemoteVersion(key, key + '-hearts')
  return ready ? (
    <Daily key={key + ':' + version} storage={key} day={day} packs={packs} available={available} />
  ) : (
    <Ninja label="Getting your pack" />
  )
}
function Daily({ day, storage, packs, available }: Table & { storage: string }) {
  const [collection, showCollection] = useState(false)
  const [cards, collect] = useState<string[]>([])
  const byCard = new Map(available.map((c) => [c.id, c]))
  const [choice, choose] = useState(0)
  const { playing } = useMotion()
  const { state, active, queue, queueAll } = useReading()
  const { notify } = useReader()
  const [opened, reveal] = useState<number[]>([])
  const [visits, record] = useState<number[]>([])
  const [ready, loaded] = useState(false)
  const [tearing, tear] = useState(false)
  const [selecting, select] = useState(false)
  const { picks, name } = packs[choice]
  const finished = picks.filter((p) => state.finished.includes(p.id)).length
  const all = picks.every((p) => state.queue.includes(p.id) || state.finished.includes(p.id))
  const shown = opened.includes(choice) && !tearing && !selecting
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem(storage) || '{}')
      if (Array.isArray(data.visits))
        record([
          ...new Set<number>(
            data.visits.filter(
              (n: unknown) => Number.isInteger(n) && Number(n) > day - 7 && Number(n) <= day,
            ),
          ),
        ])
      const ids: string[] = Array.isArray(data.cards)
        ? data.cards.filter((id: unknown) => typeof id === 'string' && byCard.has(id))
        : []
      const allowed = (n: unknown): n is number => Number.isInteger(n) && !!packs[Number(n)]
      if (data.day === day && Array.isArray(data.opened)) {
        const active = data.opened.filter(allowed)
        for (const index of active) ids.push(...packs[index].picks.map((p) => p.id))
        reveal(active)
        if (active.includes(data.choice)) choose(data.choice)
      }
      collect([...new Set(ids)])
    } catch {}
    loaded(true)
  }, [storage, day, packs])
  useEffect(() => {
    if (!tearing) return
    const timer = setTimeout(() => tear(false), 540)
    return () => clearTimeout(timer)
  }, [tearing])
  function open() {
    const seen = [...new Set([...opened, choice])]
    const days = [...new Set([...visits, day])]
    if (!opened.includes(choice) && playing) tear(true)
    select(false)
    reveal(seen)
    record(days)
    const nextCards = [...new Set([...picks.map((p) => p.id), ...cards])]
    collect(nextCards)
    try {
      localStorage.setItem(
        storage,
        JSON.stringify({ day, opened: seen, choice, visits: days, cards: nextCards }),
      )
      window.dispatchEvent(new Event('account-edit'))
    } catch {
      notify('Pack opened. Browser storage is unavailable.', true)
    }
  }
  return (
    <div className="pack-room">
      <div className="pack-heading">
        <div>
          <h1 className="heading">Daily pack</h1>
          <p>Two previews and one complete Pepper&amp;Carrot episode. New picks at midnight UTC.</p>
        </div>
        <div className="week-record" title="Days you opened a pack">
          <small>Last 7 days</small>
          <div>
            {Array.from({ length: 7 }, (_, i) => {
              const n = day + i - 6
              return (
                <span
                  key={n}
                  data-hit={visits.includes(n)}
                  title={new Date(n * 86400000).toISOString().slice(0, 10)}
                >
                  {visits.includes(n) ? (
                    <Check size={14} />
                  ) : (
                    new Date(n * 86400000).toLocaleDateString('en-US', { weekday: 'narrow', timeZone: 'UTC' })
                  )}
                </span>
              )
            })}
          </div>
        </div>
      </div>
      <div className="press-tabs binder-tabs">
        <button aria-pressed={!collection} onClick={() => showCollection(false)}>
          Today’s packs
        </button>
        <button aria-pressed={collection} onClick={() => showCollection(true)}>
          My cards · {cards.length}
        </button>
      </div>
      {collection ? (
        <Binder
          cards={cards.flatMap((id) => byCard.get(id) ?? [])}
          total={available.length}
          storage={storage}
        />
      ) : shown ? (
        <section className="pulls">
          <div className="pack-top">
            <div>
              <h2>{name} pack</h2>
              <small>{finished === 3 ? 'Pack complete!' : finished + ' of 3 finished'}</small>
            </div>
            <div>
              <button className="btn" onClick={() => select(true)}>
                <Layers size={17} /> Other packs
              </button>
              {all ? (
                <Link className="btn primary" href="/read?view=queue">
                  Reading queue <ArrowRight size={17} />
                </Link>
              ) : (
                <button
                  className="btn primary"
                  disabled={!active}
                  onClick={() => queueAll(picks.map((p) => p.id))}
                >
                  <Bookmark size={16} />
                  Queue unread
                </button>
              )}
            </div>
          </div>
          <div className="pull-grid">
            {picks.map((p, i) => {
              const done = state.finished.includes(p.id),
                waiting = state.queue.includes(p.id)
              return (
                <article key={p.id}>
                  <Link
                    href={'/read/' + p.id}
                    className={'pull-art' + (i === 2 ? ' open-book' : '')}
                    prefetch={false}
                    aria-label={'Read ' + p.title}
                  >
                    <img src={p.image} alt="" referrerPolicy="no-referrer" />
                    <span>{done ? 'Finished' : i === 2 ? 'Full episode' : p.count + ' page preview'}</span>
                  </Link>
                  <div>
                    <Link href={'/series/' + p.series}>
                      <small>{p.series === webcomic ? 'Pepper&Carrot' : p.publisher}</small>
                      <h3>{p.title}</h3>
                    </Link>
                    <div>
                      <Link className="btn primary" href={'/read/' + p.id} prefetch={false}>
                        <BookOpen size={16} />
                        {done ? 'Read again' : state.positions[p.id] !== undefined ? 'Continue' : 'Read'}
                      </Link>
                      <button
                        disabled={!active}
                        aria-label={(waiting ? 'Remove from queue: ' : 'Queue: ') + p.title}
                        className="round"
                        aria-pressed={waiting}
                        onClick={() => queue(p.id)}
                      >
                        {waiting ? <Check size={17} /> : <Bookmark size={16} />}
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      ) : (
        <section className={'pack-box' + (tearing ? ' tearing' : '')}>
          <button
            type="button"
            className="pack-open"
            disabled={!ready || tearing}
            aria-label="Tear open pack"
            onClick={open}
            onPointerMove={(e) => {
              if (!playing || e.pointerType !== 'mouse') return
              const b = e.currentTarget.getBoundingClientRect()
              e.currentTarget.style.setProperty('--tilt', ((e.clientX - b.x) / b.width - 0.5) * 35 + 'deg')
              e.currentTarget.style.setProperty('--lift', ((e.clientY - b.y) / b.height - 0.5) * -30 + 'deg')
            }}
            onPointerLeave={(e) => {
              e.currentTarget.style.removeProperty('--tilt')
              e.currentTarget.style.removeProperty('--lift')
            }}
          >
            <Foil key={choice} name={name === 'Surprise' ? 'Mystery' : name} />
          </button>
          <div>
            <span className="eyebrow">
              Inky’s picks ·{' '}
              {new Date(day * 86400000).toLocaleDateString('en-US', {
                day: 'numeric',
                month: 'short',
                timeZone: 'UTC',
              })}
            </span>
            <h2>Pick a pack.</h2>
            <p>Choose a genre for your previews. The full episode is the same across today’s packs.</p>
            <div>
              {packs.map((p, i) => (
                <button
                  key={p.name}
                  disabled={!ready || tearing}
                  aria-pressed={choice === i}
                  onClick={() => choose(i)}
                >
                  {opened.includes(i) && <Check size={14} />}
                  {p.name}
                </button>
              ))}
            </div>
            <button className="btn primary" disabled={!ready || tearing} onClick={open}>
              {opened.includes(choice) && !tearing ? 'View pack' : 'Open pack'}
              <ArrowRight size={18} />
            </button>
          </div>
        </section>
      )}
    </div>
  )
}

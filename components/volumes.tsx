'use client'
import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import type { Volume } from '@/lib/volume-sources'
import { newEntry } from '@/lib/reader'
import { useReader } from './reader'
import { byId } from '@/lib/catalog'

const date = (value: string) =>
  new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
function editionName(v: Volume) {
  return v.number ? 'Volume ' + v.number : v.title
}
function Cover({ volume: v, id }: { volume: Volume; id: string }) {
  const src = v.number ? '/api/volumes/cover?series=' + id + '&number=' + v.number : v.image
  const [missing, setMissing] = useState(false)
  return (
    <span className="edition-cover">
      {v.image && !missing ? (
        <img loading="lazy" referrerPolicy="no-referrer" src={src} alt="" onError={() => setMissing(true)} />
      ) : (
        <b style={{ backgroundImage: 'linear-gradient(#15112580, #100c21f0), url(/covers/' + id + '.webp)' }}>
          {editionName(v)}
        </b>
      )}
    </span>
  )
}
export function Volumes({
  id,
  initial,
  today,
  issues,
  checked,
}: {
  id: string
  initial: Volume[]
  today: string
  issues: string[]
  checked: string
}) {
  const [list, setList] = useState(initial)
  const [query, find] = useState('')
  const [order, sort] = useState('Original order')
  const [limit, more] = useState(6)
  const [current, open] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const { reader, update, busy } = useReader()
  const item = reader.items.find((e) => e.id === id) ?? newEntry(id)
  const book = byId.get(id)!
  useEffect(() => {
    if (checked === today) return
    const ctrl = new AbortController()
    fetch('/api/volumes?series=' + encodeURIComponent(id), { signal: ctrl.signal })
      .then(async (r) => {
        if (!r.ok) return
        const result = await r.json()
        if (
          result.series === id &&
          Array.isArray(result.volumes) &&
          result.volumes.length >= initial.length &&
          !ctrl.signal.aborted
        )
          setList(result.volumes)
      })
      .catch(() => {})
    return () => ctrl.abort()
  }, [id, checked, today, initial.length])
  if (!list.length) return null
  const q = query.toLowerCase().trim()
  const selected = list.filter((v) => {
    if (!q) return true
    if (q.startsWith('#')) return v.issues?.includes(q.slice(1))
    if (/^\d+$/.test(q))
      return v.number === Number(q) || Number(v.title.match(/vol(?:ume)?\.?\s*(\d+)/i)?.[1]) === Number(q)
    return [v.title, v.format, v.isbn, v.date].join(' ').toLowerCase().includes(q)
  })
  if (order === 'Newest')
    selected.sort((a, b) =>
      book.unit === 'volume' ? (b.number || 0) - (a.number || 0) : (b.date || '').localeCompare(a.date || ''),
    )
  if (order === 'Highest rated') selected.sort((a, b) => Number(b.score || 0) - Number(a.score || 0))
  const v = current !== null ? selected[current] : undefined
  const trackedNumber = (v: Volume) => {
    if (book.unit === 'volume') return v.number
    if (!v.issues?.length || !v.issues.every((n) => issues.includes(n) && Number.isInteger(+n))) return
    const n = Math.max(...v.issues.map(Number))
    if (n > 0 && (!book.total || n <= book.total)) return n
  }
  const n = v && trackedNumber(v)
  const upcoming = !!v?.date && v.date > today
  const clear = () => {
    find('')
    more(6)
  }
  function turn(offset: number) {
    if (current === null || !selected[current + offset]) return
    open(current + offset)
    dialog.current?.scrollTo(0, 0)
  }
  return (
    <section id="volumes" className="editions block">
      <div className="section-bar">
        <h2>
          Volumes <span>{list.length}</span>
        </h2>
        {list.length > 1 && (
          <div className="edition-tools">
            <label>
              <Search size={16} />
              <input
                type="search"
                placeholder={book.unit === 'issue' ? 'Volume or #issue' : 'Find a volume'}
                aria-label="Search volumes"
                value={query}
                onChange={(e) => {
                  find(e.target.value)
                  more(6)
                }}
              />
            </label>
            <select
              aria-label="Sort volumes"
              value={order}
              onChange={(e) => {
                sort(e.target.value)
                more(6)
              }}
            >
              <option>Original order</option>
              <option>Newest</option>
              {list.some((v) => v.score) && <option>Highest rated</option>}
            </select>
          </div>
        )}
      </div>
      <p className="edition-source">
        {book.format === 'Manga'
          ? 'Japanese volume covers from MangaDex. US digital editions are linked where available.'
          : list[0].isbn
            ? 'Print editions from Penguin Random House.'
            : 'Collected editions from Comic Book Roundup. Some editions collect the same issues.'}
      </p>
      <div className="edition-grid" data-compact={selected.length <= 3}>
        {selected.slice(0, limit).map((v, i) => (
          <button
            key={v.url + (v.number || '')}
            onClick={() => {
              open(i)
              dialog.current?.showModal()
              dialog.current?.scrollTo(0, 0)
            }}
            aria-label={'View ' + editionName(v)}
          >
            <Cover id={id} key={v.image} volume={v} />
            <div>
              <strong>{v.title}</strong>
              <small>
                {v.date && v.date > today ? 'Upcoming · ' : ''}
                {[v.format, v.date?.slice(0, 4), v.score && '★ ' + v.score].filter(Boolean).join(' · ')}
              </small>
              {selected.length <= 3 && v.about && <p>{v.about}</p>}
            </div>
            {!!v.number && item.progress >= v.number && (
              <span className="edition-read">
                <Check size={16} /> Read
              </span>
            )}
          </button>
        ))}
      </div>
      {selected.length > 6 && (
        <div className="edition-more">
          <button
            className="btn"
            onClick={() => {
              if (limit >= selected.length) {
                more(6)
                document.getElementById('volumes')?.scrollIntoView()
              } else more(selected.length)
            }}
          >
            {limit >= selected.length ? 'Show fewer' : 'Show all ' + selected.length + ' volumes'}
          </button>
        </div>
      )}
      {!selected.length && (
        <div className="empty">
          <h3>No matching volumes</h3>
          <button onClick={clear} className="btn">
            Clear search
          </button>
        </div>
      )}
      <dialog
        className="edition-dialog"
        aria-label="Volume details"
        ref={dialog}
        onClose={() => open(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') turn(-1)
          if (e.key === 'ArrowRight') turn(1)
        }}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close()
        }}
      >
        {v && current !== null && (
          <div>
            <div className="edition-top">
              <button
                className="round"
                aria-label="Previous volume"
                disabled={!current}
                onClick={() => turn(-1)}
              >
                <ChevronLeft size={17} />
              </button>
              {current + 1} / {selected.length}
              <button
                className="round"
                aria-label="Next volume"
                disabled={current === selected.length - 1}
                onClick={() => turn(1)}
              >
                <ChevronRight size={17} />
              </button>
              <button className="icon" aria-label="Close volume" onClick={() => dialog.current?.close()}>
                <X />
              </button>
            </div>
            <div className="edition-info">
              <Cover id={id} volume={v} key={v.image} />
              <div>
                <span className="eyebrow">{book.title}</span>
                <h2>{v.title}</h2>
                <b>
                  {upcoming ? 'Upcoming · ' : ''}
                  {[
                    v.format,
                    v.date && date(v.date),
                    v.price && v.price + ' list price',
                    v.score && v.score + '/10 critics',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </b>
                {v.isbn && <p>ISBN {v.isbn}</p>}
                {v.about && <p>{v.about}</p>}
                {v.issues?.length ? (
                  <div className="edition-issues">
                    <strong>Includes</strong>
                    {v.issues.map((number) =>
                      issues.includes(number) ? (
                        <Link
                          key={number}
                          href={'/series/' + id + '?issue=' + number + '#issues'}
                          prefetch={false}
                          onClick={() => dialog.current?.close()}
                        >
                          #{number}
                        </Link>
                      ) : (
                        <span key={number}>#{number}</span>
                      ),
                    )}
                  </div>
                ) : v.count ? (
                  <p>{v.count} collected issues</p>
                ) : null}
                {v.digitalDate && (
                  <p>
                    US digital {v.digitalDate > today ? 'preorder' : 'edition'} · {date(v.digitalDate)}
                  </p>
                )}
                <div className="sources">
                  <a href={v.url} target="_blank" rel="noreferrer">
                    {v.isbn ? 'Publisher' : v.number ? 'MangaDex' : 'Edition & reviews'}{' '}
                    <ArrowUpRight size={15} />
                  </a>
                  {v.digital && (
                    <a href={v.digital} target="_blank" rel="noreferrer">
                      Apple Books <ArrowUpRight size={15} />
                    </a>
                  )}
                  <a
                    href={
                      'https://www.ebay.com/sch/i.html?_nkw=' +
                      encodeURIComponent(v.isbn || book.title + ' ' + v.title + ' ' + book.publisher)
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    Find print copies <ArrowUpRight size={15} />
                  </a>
                </div>
                {n &&
                  !upcoming &&
                  (item.progress >= n ? (
                    <span className="logged">
                      <Check size={16} /> Read through {book.unit} {n}
                    </span>
                  ) : (
                    <button
                      className="btn primary"
                      disabled={busy}
                      onClick={() =>
                        update(
                          {
                            action: 'save',
                            entry: { ...item, shelved: true, progress: n, done: book.total === n },
                          },
                          'Progress updated',
                        )
                      }
                    >
                      Mark read through {book.unit} {n}
                    </button>
                  ))}
              </div>
            </div>
          </div>
        )}
      </dialog>
    </section>
  )
}

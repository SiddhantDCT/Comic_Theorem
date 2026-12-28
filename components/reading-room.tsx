'use client'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, BookmarkPlus, BookmarkCheck, ChevronRight, Search, Check } from 'lucide-react'
import { chapters, type Choice, webcomic } from '@/lib/episodes'
import { useReading, ReadLink } from './reading-history'
import { byId } from '@/lib/catalog'

function Cards({ items, rail = false }: { items: Choice[]; rail?: boolean }) {
  const { state, active, queue } = useReading()
  return (
    <div className={'room-cards ' + (rail ? 'rail' : 'grid')}>
      {items.map((item) => {
        const book = item.series === webcomic
        const saved = state.queue.includes(item.id),
          done = state.finished.includes(item.id)
        const progress = state.positions[item.id]
        return (
          <article
            key={item.id}
            data-kind={item.genres[0]}
            className={'comic ' + (book ? 'short-story' : '')}
          >
            <Link prefetch={false} className="cover-link" href={'/read/' + item.id}>
              <span className="cover">
                <img loading="lazy" decoding="async" src={item.image} alt="" referrerPolicy="no-referrer" />
                {progress != null && (
                  <span
                    className="stripe"
                    style={{ width: (done ? 100 : ((progress + 1) / item.count) * 100) + '%' }}
                  />
                )}
              </span>
              <strong>{item.title}</strong>
              <span className="credit">
                {done ? (
                  <>
                    <Check size={14} /> Read
                  </>
                ) : progress != null ? (
                  'Page ' + (progress + 1) + ' of ' + item.count
                ) : book ? (
                  'Episode ' + item.number + ' · ' + item.count + ' pages'
                ) : (
                  item.publisher + ' · ' + item.count + ' page preview'
                )}
              </span>
            </Link>
            <button
              disabled={!active}
              className={'queue-toggle' + (saved ? ' in-queue' : '')}
              aria-label={(saved ? 'Remove from queue' : 'Add to queue') + ' — ' + item.title}
              title={saved ? 'Remove from queue' : 'Add to queue'}
              aria-pressed={saved}
              onClick={() => queue(item.id)}
            >
              {saved ? <BookmarkCheck size={18} /> : <BookmarkPlus size={18} />}
            </button>
          </article>
        )
      })}
    </div>
  )
}
export function ReadingStrip({ samples }: { samples: Choice[] }) {
  const { state } = useReading()
  const first = samples.slice(0, 6)
  return (
    <section className="block">
      <div className="section-bar">
        <h2>Try a first issue</h2>
        <Link href="/read?view=previews" className="see-all">
          All previews <ArrowRight size={17} />
        </Link>
      </div>
      <Cards items={first} rail />
      {!!state.queue.length && (
        <Link href="/read?view=queue" className="more-queue">
          {state.queue.length} in your reading queue <ChevronRight size={17} />
        </Link>
      )}
    </section>
  )
}
export function Episodes() {
  return (
    <section className="block chapters">
      <div className="section-bar">
        <h2>All episodes</h2>
        <span>{chapters.length} free to read</span>
      </div>
      <Cards items={chapters} />
      <Credits />
    </section>
  )
}
export function Credits() {
  return (
    <p className="comic-credit">
      <a target="_blank" rel="noreferrer" href="https://www.peppercarrot.com/en/webcomics/peppercarrot.html">
        Pepper&amp;Carrot
      </a>{' '}
      © David Revoy and contributors ·{' '}
      <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
        CC BY 4.0
      </a>{' '}
      · English edition. Thumbnails are cropped and some pages are compressed for the web.
    </p>
  )
}
const views = ['episodes', 'previews', 'queue', 'history']
export function ReadingRoom({ samples, initial = 'episodes' }: { samples: Choice[]; initial?: string }) {
  const [tab, choose] = useState(Math.max(views.indexOf(initial), 0))
  const [q, search] = useState(''),
    [genre, filter] = useState('')
  const { state } = useReading()
  const all = [...chapters, ...samples]
  const resolve = (ids: string[]) => ids.flatMap((id) => all.filter((c) => c.id === id))
  const items = [chapters, samples, resolve(state.queue), resolve(state.recent)][tab]
  const found = items.filter(
    (c) =>
      (!genre || c.genres.includes(genre)) &&
      [c.title, c.publisher, byId.get(c.series)?.title]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  )
  function change(i: number) {
    choose(i)
    search('')
    filter('')
    history.replaceState(null, '', '/read?view=' + views[i])
  }
  return (
    <>
      <h1 className="heading">Reading room</h1>
      <div className="room-tabs">
        {['Full episodes', 'Issue previews', 'My queue', 'History'].map((label, i) => (
          <button key={label} aria-pressed={i === tab} onClick={() => change(i)}>
            {label}
            {i === 2 && state.queue.length > 0 ? ' (' + state.queue.length + ')' : ''}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <div className="pepper-feature">
          <div>
            <small>FREE TO READ &nbsp; · &nbsp; {chapters.length} EPISODES</small>
            <h2>Pepper &amp; Carrot</h2>
            <p>A young witch, a ginger cat and a talent for magical disasters. A webcomic by David Revoy.</p>
            <ReadLink className="btn primary" series />
          </div>
          <span aria-hidden="true">
            {[37, 22, 34, 9].map((n) => (
              <img key={n} alt="" src={'/chapters/' + n + '.webp'} />
            ))}
          </span>
        </div>
      )}
      <div className="room-tools">
        <label>
          <Search size={18} />
          <input
            aria-label="Search reading room"
            placeholder={tab === 0 ? 'Find an episode' : 'Title or publisher'}
            type="search"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        {tab !== 0 && (
          <select aria-label="Filter by genre" value={genre} onChange={(e) => filter(e.target.value)}>
            <option value="">All genres</option>
            {Array.from(new Set(items.flatMap((b) => b.genres)))
              .sort()
              .map((g) => (
                <option key={g}>{g}</option>
              ))}
          </select>
        )}
        <span>
          {found.length} {tab === 0 ? 'episodes' : tab === 1 ? 'previews' : 'titles'}
        </span>
      </div>
      {found.length ? (
        <Cards items={found} />
      ) : (
        <div className="empty">
          <h2>
            {q || genre ? 'No matches' : tab === 2 ? 'Your queue is empty' : 'Start your reading history'}
          </h2>
          <p>
            {q || genre
              ? 'Try a different title or genre.'
              : tab === 2
                ? 'Tap the bookmark on any episode or preview to read it later.'
                : 'Recently opened episodes and previews will appear here.'}
          </p>
          <button className="btn primary" onClick={() => change(q || genre ? tab : 0)}>
            {q || genre ? 'Clear filters' : 'Explore episodes'}
          </button>
        </div>
      )}
      {tab === 0 ? (
        <Credits />
      ) : (
        <p className="comic-credit">
          Your queue and reading history are stored on this browser. Preview pages are supplied by the
          respective publishers via Comic Book Roundup.
        </p>
      )}
    </>
  )
}

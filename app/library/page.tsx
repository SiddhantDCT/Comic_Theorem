'use client'
import { PreferencesPanel } from '@/components/preferences'
import { useReader } from '@/components/reader'
import { Grid } from '@/components/shelf'
import { byId } from '@/lib/catalog'
import { useState } from 'react'
import Link from 'next/link'
import { started, tracked } from '@/lib/reader'
import { ArrowRight, BookOpen, Settings2 } from 'lucide-react'

export default function Library() {
  const {
    reader: { name, items },
    setProfile,
    replica,
    syncStatus,
    ready,
  } = useReader()
  const [tab, setTab] = useState(0)
  const [sort, setSort] = useState('recent')
  const saved = items.filter(tracked)
  const groups = [
    items,
    saved.filter((i) => !i.done && !started(i)),
    saved.filter((i) => !i.done && started(i)),
    saved.filter((i) => i.done),
    items.filter((i) => i.wishlist),
    items.filter((i) => i.bucket),
  ]
  const selected = groups[tab].slice()
  const amount = (unit: string) =>
    saved.reduce((n, e) => n + (byId.get(e.id)?.unit === unit ? e.progress : 0), 0)
  const chapters = saved.reduce((n, e) => n + Math.floor(e.chapter || 0), 0)
  const rated = saved.filter((e) => e.rating)
  const average = rated.length
    ? (rated.reduce((n, e) => n + e.rating, 0) / rated.length).toFixed(1) + '/5'
    : '—'

  if (sort === 'rating') selected.sort((a, b) => b.rating - a.rating)
  if (sort === 'title') selected.sort((a, b) => byId.get(a.id)!.title.localeCompare(byId.get(b.id)!.title))
  return (
    <>
      <div className="lib-title">
        <h1 className="heading">My library</h1>
        <button className="btn" disabled={!ready} onClick={() => setProfile(true)}>
          <Settings2 size={17} /> Profile
        </button>
      </div>
      <p className="sub">
        {name} · {groups[2].length} in progress · {groups[3].length} completed
        {amount('episode') > 0 &&
          ' · ' + amount('episode') + (amount('episode') === 1 ? ' episode read' : ' episodes read')}
      </p>
      <div className="sync-bar">
        <span role="status">{syncStatus.text}</span>
        {replica && syncStatus.conflict ? (
          <>
            <span>Both devices changed {syncStatus.conflict}. Replace the other version?</span>
            <button className="btn" onClick={() => replica.resolve(true)}>
              Keep this device
            </button>
            <button className="btn" onClick={() => replica.resolve(false)}>
              Use cloud
            </button>
          </>
        ) : replica && !!syncStatus.guests ? (
          <>
            <span>
              You have {syncStatus.guests} guest {syncStatus.guests === 1 ? 'item' : 'items'} to merge.
              Existing account entries take priority.
            </span>
            <button className="btn primary" onClick={() => replica.migrate(true)}>
              Merge guest data
            </button>
            <button className="btn" onClick={() => replica.migrate(false)}>
              Keep separate
            </button>
          </>
        ) : (
          replica && (
            <button className="btn" onClick={replica.run}>
              Sync now
            </button>
          )
        )}
      </div>
      {ready && <PreferencesPanel />}
      {!!items.length && (
        <div className="reading-stats">
          {[
            [amount('issue'), 'Issues read'],
            [amount('volume'), 'Volumes read'],
            [chapters, 'Chapters logged'],
            [average, 'Average rating'],
          ].map(([n, label]) => (
            <div key={label}>
              <strong>{n}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
      )}
      {!!items.length && (
        <div className="tabs">
          {['All', 'Plan to read', 'Reading', 'Completed', 'Wishlist', 'Bucket list'].map((t, i) => (
            <button key={t} aria-pressed={i === tab} onClick={() => setTab(i)}>
              {t} ({groups[i].length})
            </button>
          ))}
          <select aria-label="Library order" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="recent">Last updated</option>
            <option value="rating">My rating</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
      )}
      {tab === 4 && (
        <p className="sub">Books you’d like to own. Open a title to check available editions and prices.</p>
      )}
      {tab === 5 && (
        <p className="sub">
          Stories you want to read at least once. Finished titles stay here until you remove the flag.
        </p>
      )}
      {selected.length ? (
        <Grid comics={selected.map((i) => byId.get(i.id)!)} progress />
      ) : (
        <div className="empty">
          <BookOpen size={44} />
          <h2>{items.length ? 'No titles here yet' : 'Start your library'}</h2>
          <p>
            {items.length
              ? 'Open a series to change your progress or add it to a list.'
              : 'Save your first series to track progress and get recommendations.'}
          </p>
          <Link href={items.length ? '/' : '/browse'} className="btn primary">
            Discover comics <ArrowRight size={17} />
          </Link>
        </div>
      )}
    </>
  )
}

'use client'
import { useReader } from '@/components/reader'
import { Grid } from '@/components/shelf'
import { byId } from '@/lib/catalog'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, BookOpen, Settings2 } from 'lucide-react'

export default function Library() {
  const {
    reader: { name, items },
    setProfile,
  } = useReader()
  const [tab, setTab] = useState(0)
  const [sort, setSort] = useState('recent')
  const groups = [
    items,
    items.filter((i) => !i.done && !i.progress),
    items.filter((i) => !i.done && i.progress),
    items.filter((i) => i.done),
  ]
  const selected = groups[tab].slice()
  if (sort === 'rating') selected.sort((a, b) => b.rating - a.rating)
  if (sort === 'title') selected.sort((a, b) => byId.get(a.id)!.title.localeCompare(byId.get(b.id)!.title))
  return (
    <>
      <div className="lib-title">
        <h1 className="heading">My library</h1>
        <button className="btn" onClick={() => setProfile(true)}>
          <Settings2 size={17} /> Profile
        </button>
      </div>
      <p className="sub">
        {name} · {groups[2].length} in progress · {groups[3].length} completed
      </p>
      {!!items.length && (
        <div className="tabs">
          {['All', 'Want to read', 'Reading', 'Completed'].map((t, i) => (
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
      {selected.length ? (
        <Grid comics={selected.map((i) => byId.get(i.id)!)} progress />
      ) : (
        <div className="empty">
          <BookOpen size={44} />
          <h2>{items.length ? 'No titles here yet' : 'Start your library'}</h2>
          <p>
            {items.length
              ? 'Update your reading progress from any saved title.'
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

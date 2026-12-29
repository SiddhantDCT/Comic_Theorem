'use client'
import { Check, Link2, NotebookPen, Heart, Flag } from 'lucide-react'
import { useRemoteVersion } from './remote-version'
import { useState, useEffect } from 'react'
import { toggleList, tracked } from '@/lib/reader'
import { Tracker } from './dialogs'
import { Save } from './shelf'
import { useReader } from './reader'
import type { Comic } from '@/lib/catalog'
export function SeriesActions({ book, children }: { book: Comic; children: React.ReactNode }) {
  const { reader, notify, busy, update } = useReader()
  const entry = reader.items.find((i) => i.id === book.id)
  const [copy, setCopy] = useState('')
  async function share() {
    try {
      await navigator.clipboard.writeText(location.href)
      setCopy('copied')
      notify('Link copied')
      setTimeout(() => setCopy(''), 2000)
    } catch {
      setCopy(location.href)
    }
  }
  return (
    <>
      <div className="detail-actions">
        <Save id={book.id} />
        {children}
        <button className="btn" onClick={share} aria-label="Copy series link" title="Copy series link">
          {copy === 'copied' ? <Check size={18} /> : <Link2 size={18} />}
        </button>
      </div>
      {copy.startsWith('http') && (
        <input readOnly value={copy} onFocus={(e) => e.target.select()} aria-label="Series link" />
      )}
      <div className="personal-lists">
        {(['wishlist', 'bucket'] as const).map((key, i) => {
          const active = !!entry?.[key],
            Icon = i ? Flag : Heart
          const label = i ? 'Bucket list' : 'Wishlist'
          return (
            <button
              key={key}
              aria-pressed={active}
              disabled={busy}
              onClick={() =>
                update(
                  toggleList(entry, book.id, key),
                  (active ? 'Removed from ' : 'Added to ') + label.toLowerCase(),
                )
              }
            >
              <Icon size={17} fill={active ? 'currentColor' : 'none'} />
              {label}
            </button>
          )
        })}
      </div>
      {entry && tracked(entry) && <Tracker c={book} item={entry} />}
    </>
  )
}
export function Journal({ id }: { id: string }) {
  const { user, ready } = useReader()
  const key = 'ct-journal:' + (user?.uid || 'guest') + ':' + id
  return ready ? <Note key={key} storage={key} /> : null
}
function Note({ storage }: { storage: string }) {
  const version = useRemoteVersion(storage)
  const [value, setValue] = useState('')
  const [saved, setSaved] = useState('')
  const [error, setError] = useState(false)
  useEffect(() => {
    try {
      const text = localStorage.getItem(storage) || ''
      if (value === saved) setValue(text)
      setSaved(text)
    } catch {
      setError(true)
    }
  }, [storage, version])
  return (
    <section className="notebook" id="notes">
      <h2>
        <NotebookPen size={24} /> My review
      </h2>
      <textarea
        aria-label="My private review"
        rows={4}
        maxLength={4000}
        placeholder="What stood out? Leave yourself a note…"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <div>
        <span>
          {error
            ? 'Storage unavailable'
            : value !== saved
              ? 'Unsaved changes'
              : saved
                ? 'Review saved'
                : 'Private review'}
        </span>
        <button
          disabled={value === saved}
          className="btn primary"
          onClick={() => {
            try {
              localStorage.setItem(storage, value)
              window.dispatchEvent(new Event('account-edit'))
              setSaved(value)
              setError(false)
            } catch {
              setError(true)
            }
          }}
        >
          {!value && saved ? 'Delete review' : 'Save review'}
        </button>
      </div>
    </section>
  )
}

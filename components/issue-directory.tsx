'use client'
import { useState, useRef } from 'react'
import { BookOpen, ChevronDown, Search } from 'lucide-react'
import type { IssueBrief } from '@/lib/volume-sources'

export function IssueDirectory({
  numbers,
  guide,
  active,
  readable,
  choose,
}: {
  numbers: string[]
  guide: Record<string, IssueBrief>
  active: string
  readable: string[]
  choose: (n: string) => void
}) {
  const [q, search] = useState('')
  const [order, set] = useState('First to last')
  const [shown, expand] = useState(false)
  const details = useRef<HTMLDetailsElement>(null)
  const key = q.toLowerCase().trim()
  const rows = shown
    ? numbers.filter((n) => {
        if (order === 'With previews' && !readable.includes(n)) return false
        if (!key) return true
        if (/^#?\d+(\.\d+)?$/.test(key)) return n === key.replace('#', '')
        const v = guide[n]
        return [v?.writers, v?.artists].join(' ').toLowerCase().includes(key)
      })
    : []
  if (order === 'Critic rating' || order === 'Reader rating') {
    const k = order === 'Critic rating' ? 'critic' : 'reader'
    rows.sort((a, b) => Number(guide[b]?.[k] || 0) - Number(guide[a]?.[k] || 0))
  } else rows.sort((a, b) => (Number(a) - Number(b)) * (order === 'Last to first' ? -1 : 1))
  return (
    <details className="issue-directory" ref={details} onToggle={(e) => expand(e.currentTarget.open)}>
      <summary>
        Browse all {numbers.length} issues <ChevronDown size={17} />
      </summary>
      {shown && (
        <>
          <div className="edition-tools">
            <label>
              <Search size={16} />
              <input
                aria-label="Find issues"
                type="search"
                value={q}
                onChange={(e) => search(e.target.value)}
                placeholder="Issue or creator"
              />
            </label>
            <select value={order} aria-label="Sort issues" onChange={(e) => set(e.target.value)}>
              <option>First to last</option>
              <option>Last to first</option>
              <option>Critic rating</option>
              <option>Reader rating</option>
              {!!readable.length && <option>With previews</option>}
            </select>
          </div>
          <div className="issue-rows" key={order + key}>
            <div>
              <b>Issue</b>
              <b>Credits</b>
              <b>Critics</b>
              <b>Readers</b>
            </div>
            {rows.map((n) => {
              const record = guide[n]
              return (
                <button
                  key={n}
                  aria-label={'View issue ' + n}
                  aria-pressed={active === n}
                  onClick={() => {
                    if (n !== active) choose(n)
                    if (details.current) {
                      details.current.open = false
                      details.current.querySelector('summary')?.focus({ preventScroll: true })
                    }
                    document.getElementById('issues')?.scrollIntoView()
                  }}
                >
                  <strong>
                    #{n} {readable.includes(n) && <BookOpen size={15} />}
                  </strong>
                  <span>
                    {record?.writers && <span>Story · {record.writers}</span>}
                    {record?.artists && <span>Art · {record.artists}</span>}
                    {!record?.artists && !record?.writers && 'View details'}
                  </span>
                  <span>{record?.critic || '—'}</span>
                  <span>{record?.reader || '—'}</span>
                </button>
              )
            })}
            {!rows.length && <p>No matching issues.</p>}
          </div>
        </>
      )}
    </details>
  )
}

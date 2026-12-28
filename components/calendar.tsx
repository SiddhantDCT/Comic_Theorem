'use client'
import Link from 'next/link'
import { useState } from 'react'
import { ArrowUpRight, Search, Star } from 'lucide-react'
import type { Listing } from '@/lib/calendar'
import './calendar.css'

type Week = { date: string; checked: string; items: Array<Omit<Listing, 'url'> & { slug: string }> }
function dateLabel(date: string) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}
export function Calendar({ weeks }: { weeks: Week[] }) {
  const [index, choose] = useState(0)
  const [publisher, filter] = useState('')
  const [query, search] = useState('')
  const [sort, order] = useState('reviews')
  const [expanded, expand] = useState(false)
  const week = weeks[index]
  const publishers = Array.from(new Set(week.items.map((i) => i.publisher))).sort()
  const normalized = query.trim().toLowerCase()
  const visible = week.items.filter(
    (i) => (!publisher || publisher === i.publisher) && i.title.toLowerCase().includes(normalized),
  )
  if (sort === 'score') visible.sort((a, b) => (b.score || 0) - (a.score || 0))
  if (sort === 'title') visible.sort((a, b) => a.title.localeCompare(b.title, 'en', { numeric: true }))
  return (
    <section className="calendar" aria-label="Release calendar">
      <div className="date-select">
        <strong>Week of</strong>
        {weeks.map(({ date }, i) => (
          <button
            key={date}
            aria-pressed={index === i}
            onClick={() => {
              choose(i)
              filter('')
              expand(false)
            }}
          >
            {dateLabel(date)}
          </button>
        ))}
      </div>
      <div className="schedule-tools">
        <label>
          <Search size={17} />
          <input
            aria-label="Find an issue"
            type="search"
            value={query}
            placeholder="Find an issue"
            onChange={(e) => {
              search(e.target.value)
              expand(false)
            }}
          />
        </label>
        <select
          aria-label="Filter releases by publisher"
          value={publisher}
          onChange={(e) => {
            filter(e.target.value)
            expand(false)
          }}
        >
          <option value="">All publishers</option>
          {publishers.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <select aria-label="Order releases by" value={sort} onChange={(e) => order(e.target.value)}>
          <option value="reviews">Most reviewed</option>
          <option value="score">Highest rated</option>
          <option value="title">Title A–Z</option>
        </select>
      </div>
      <div className="schedule-rows" key={week.date}>
        {visible.slice(0, expanded ? undefined : 6).map((item) => (
          <Link key={item.slug} href={'/releases/' + item.slug} className="release-row" prefetch={false}>
            <strong>{item.title}</strong>
            <span>{item.publisher}</span>
            <span>
              {item.reviews} {item.reviews === 1 ? 'review' : 'reviews'}
            </span>
            <b>
              {item.score ? (
                <>
                  <Star size={13} fill="currentColor" />
                  {item.score.toFixed(1)}
                </>
              ) : (
                '—'
              )}
            </b>
            <ArrowUpRight size={16} />
          </Link>
        ))}
        {!visible.length && (
          <p>
            No matching reviews for this week.{' '}
            <button
              onClick={() => {
                filter('')
                search('')
              }}
            >
              Clear filters
            </button>
          </p>
        )}
      </div>
      <div className="schedule-foot">
        <a
          href={'https://comicbookroundup.com/comic-books/release-dates/' + week.date}
          rel="noopener noreferrer"
          target="_blank"
        >
          Comic Book Roundup <ArrowUpRight size={14} />
        </a>
        <span>Checked {dateLabel(week.checked)}</span>
        {visible.length > 6 && (
          <button
            className="see-all"
            aria-expanded={expanded}
            onClick={() => {
              if (expanded) document.querySelector('.calendar')?.scrollIntoView()
              expand(!expanded)
            }}
          >
            {expanded ? 'Show fewer' : 'Show all ' + visible.length}
          </button>
        )}
      </div>
    </section>
  )
}

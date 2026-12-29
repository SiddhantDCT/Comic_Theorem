'use client'
import Link from 'next/link'
import { IssueDirectory } from './issue-directory'
import type { IssueBrief } from '@/lib/volume-sources'
import { BookOpen } from 'lucide-react'
import { Ninja } from '@/components/ninja'
import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react'
import { useReader } from './reader'
import { newEntry } from '@/lib/reader'
import { Check } from 'lucide-react'
import { Preview } from './preview'
import type { Issue } from '@/lib/issues'
import type { Comic } from '@/lib/catalog'

export function Art({ src, alt, fallback }: { src: string; alt: string; fallback?: string }) {
  const [failedSrc, setFailed] = useState('')
  const failed = failedSrc === src
  if (failed && !fallback) return <span className="art-fallback">{alt}</span>
  return (
    <img
      src={failed ? fallback : src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(src)}
    />
  )
}
export function IssuePane({
  guide,
  initial,
  series,
  number,
  slug,
  listing,
  readable,
  google,
}: {
  guide?: Record<string, IssueBrief>
  initial?: Issue
  series?: Comic
  number?: string
  slug?: string
  readable?: string[]
  listing?: { title: string; url: string; score: number | null; reviews: number }
  google?: string
}) {
  const [n, setNumber] = useState(number || '')
  const [issue, setIssue] = useState<Issue | undefined>(initial)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const options = [...(series?.issues || [])].sort((a, b) => Number(b) - Number(a)),
    pos = options.indexOf(n)
  function choose(next: string) {
    setError(false)
    setNumber(next)
    setIssue(next === number ? initial : undefined)
    const url = new URL(location.href)
    url.searchParams.set('issue', next)
    url.hash = 'issues'
    window.history.replaceState(null, '', url)
  }
  const query = series
    ? 'series=' + series.id + '&number=' + encodeURIComponent(n)
    : 'release=' + encodeURIComponent(slug || '')
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/issue?' + query, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw Error()
        const data = await res.json()
        if (!controller.signal.aborted) setIssue(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true)
      })
    return () => controller.abort()
  }, [query, retry])
  return (
    <section className="issue-pane" id="issues">
      {series && (
        <div className="issue-selection">
          <h2>Inside the issue</h2>
          <div className="arrows">
            <button
              className="round"
              aria-label="Previous issue"
              disabled={pos === options.length - 1}
              onClick={() => choose(options[pos + 1])}
            >
              <ChevronLeft />
            </button>
            <select aria-label="Select issue" value={n} onChange={(e) => choose(e.target.value)}>
              {options.map((k) => (
                <option key={k} value={k}>
                  Issue #{k}
                </option>
              ))}
            </select>
            <button
              className="round"
              aria-label="Next issue"
              disabled={pos <= 0}
              onClick={() => choose(options[pos - 1])}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      )}
      {guide && options.length > 1 && (
        <IssueDirectory
          guide={guide}
          numbers={options}
          active={n}
          readable={readable || []}
          choose={choose}
        />
      )}
      {!issue ? (
        error ? (
          <div className="issue-retry">
            {series && (
              <>
                <h3>
                  {series.title} #{n}
                </h3>
                <LogIssue series={series} number={Number(n)} />
              </>
            )}
            {listing && (
              <>
                <h1>{listing.title}</h1>
                {!!listing.reviews && (
                  <span>
                    {listing.score ? listing.score.toFixed(1) + ' / 10 · ' : ''}
                    {listing.reviews} critic {listing.reviews === 1 ? 'review' : 'reviews'}
                  </span>
                )}
              </>
            )}
            <p>We couldn’t load the preview and full issue details.</p>
            {(listing || series) && (
              <a
                href={listing?.url || series!.source + '/' + n}
                className="source-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                View on Comic Book Roundup <ArrowUpRight size={15} />
              </a>
            )}
            <button
              className="btn"
              onClick={() => {
                setError(false)
                setRetry(retry + 1)
              }}
            >
              Try again
            </button>
          </div>
        ) : (
          <Ninja key={query} label="Opening issue" />
        )
      ) : (
        <IssueContent
          readerPath={
            series && readable?.includes(n) ? '/read/' + series.id + '/' + n + '?from=issue' : undefined
          }
          key={issue.url}
          issue={issue}
          series={series}
          google={n === '1' ? google : undefined}
        />
      )}
    </section>
  )
}
function LogIssue({ series, number }: { series: Comic; number: number }) {
  const { reader, update, busy } = useReader()
  const item = reader.items.find((i) => i.id === series.id) || newEntry(series.id)
  if (
    !Number.isInteger(number) ||
    number <= 0 ||
    series.unit !== 'issue' ||
    (series.total && series.total < number)
  )
    return null
  if (item.progress >= number)
    return (
      <span className="logged">
        <Check size={17} />
        Read
      </span>
    )
  return (
    <button
      className="btn log-issue"
      disabled={busy}
      onClick={() =>
        update(
          {
            action: 'save',
            entry: { ...item, shelved: true, progress: number, done: series.total === number },
          },
          'Progress updated',
        )
      }
    >
      Mark read through #{number}
    </button>
  )
}
function IssueContent({
  issue: i,
  series,
  google,
  readerPath,
}: {
  readerPath?: string
  issue: Issue
  series?: Comic
  google?: string
}) {
  return (
    <>
      <div className="issue-info">
        {i.cover && (
          <div className="issue-art">
            <Art
              src={i.cover}
              alt={i.title}
              fallback={series ? '/covers/' + series.id + '.webp' : undefined}
            />
          </div>
        )}
        <div>
          <span className="eyebrow">
            {i.publisher} · {i.date}
          </span>
          {series ? <h3>{i.title}</h3> : <h1>{i.title}</h1>}
          <div className="issue-credits">
            {i.credits.map(([k, v]) => (
              <span key={k}>
                <b>{k}</b> {v}
              </span>
            ))}
          </div>
          {i.description && i.description !== series?.description && <p>{i.description}</p>}
          <div className="issue-actions">
            {readerPath ? (
              <Link className="btn sample" prefetch={false} href={readerPath}>
                <BookOpen size={18} />
                Read preview
              </Link>
            ) : (
              (i.cover || i.previews.length > 0 || google) && (
                <Preview title={i.title} cover={i.cover} pages={i.previews} google={google} />
              )
            )}
            {series && <LogIssue series={series} number={Number(i.url.split('/').at(-1))} />}
            {i.critic && (
              <span>
                Critics <b>{i.critic}/10</b>
              </span>
            )}
            {i.reader && (
              <span>
                Readers <b>{i.reader}/10</b>
              </span>
            )}
          </div>
          {!readerPath && !i.previews.length && !google && (
            <small>No public sample found for this issue.</small>
          )}
        </div>
      </div>
      {!!i.reviews.length && (
        <div className="review-grid">
          {i.reviews.map((r) => (
            <blockquote key={r.url}>
              <p>“{r.text}”</p>
              <a href={r.url} target="_blank" rel="noreferrer">
                {r.name}
                <ArrowUpRight size={15} />
              </a>
            </blockquote>
          ))}
        </div>
      )}
      <a className="source-link" href={i.url} target="_blank" rel="noreferrer">
        Issue data and reviews via Comic Book Roundup <ArrowUpRight size={14} />
      </a>
    </>
  )
}

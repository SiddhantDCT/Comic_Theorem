'use client'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  BookmarkCheck,
  ChevronsDown,
  RectangleVertical,
  Expand,
  Minimize,
  ChevronLeft,
  ChevronRight,
  Check,
  RotateCw,
} from 'lucide-react'
import { webcomic, type Choice } from '@/lib/episodes'
import { useReading } from './reading-history'
import { useReader } from './reader'
import { newEntry } from '@/lib/reader'
import { Credits } from './reading-room'
import { Ninja } from './ninja'
type Panel = { src: string; original: string; ratio: number }
function Frame({
  panel,
  number,
  first,
  title,
  source,
}: {
  panel: Panel
  number: number
  first: boolean
  title: string
  source: string
}) {
  const [attempt, set] = useState(0),
    [loaded, show] = useState(false),
    [failed, error] = useState(false)
  return (
    <div className="story-frame" style={{ aspectRatio: panel.ratio }}>
      {failed ? (
        <div className="frame-error">
          <p>Page {number + 1} didn’t load.</p>
          <button
            className="btn"
            onClick={() => {
              error(false)
              set(attempt + 1)
            }}
          >
            <RotateCw size={16} />
            Retry
          </button>
          <a href={source} target="_blank" rel="noreferrer">
            Open source
          </a>
        </div>
      ) : (
        <>
          {!loaded && panel.ratio < 2 && first && <Ninja label="Loading page" />}
          <img
            key={attempt}
            loading={first ? 'eager' : 'lazy'}
            decoding="async"
            alt={title + ', page ' + (number + 1)}
            referrerPolicy="no-referrer"
            src={!attempt ? panel.src : panel.original + (attempt > 1 ? '?retry=' + attempt : '')}
            onLoad={() => show(true)}
            onError={() => {
              if (!attempt && panel.original !== panel.src) set(1)
              else error(true)
            }}
          />
        </>
      )}
    </div>
  )
}
type Story = { entry: Choice; pages: Panel[][]; next?: Choice; source: string }

export function FocusReader(props: Story) {
  const { user, ready } = useReader()
  return ready ? <StoryView key={user?.uid || 'guest'} {...props} /> : <Ninja label="Opening reader" />
}
function StoryView({ entry, pages, next, source }: Story) {
  const { active, state, queue, mark, restart } = useReading()
  const { reader, update, busy } = useReader()
  const [index, select] = useState(0),
    [scroll, setScroll] = useState(true),
    [wide, expand] = useState(false)
  const [mounted, mount] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLDivElement>(null)
  const episode = entry.series === webcomic
  const saved = state.queue.includes(entry.id)
  const queued = state.queue.find((id) => id !== entry.id && id !== next?.id)
  const fromIssue = useSearchParams().get('from') === 'issue' && !episode
  const router = useRouter()
  const details = '/series/' + entry.series + (episode ? '' : '?issue=' + entry.number + '#issues')
  const back = fromIssue ? details : episode ? '/read' : '/read?view=previews'
  const finished = state.finished.includes(entry.id)
  const last = pages.length - 1
  const start = useRef(false)
  const label = episode ? 'Episode ' + entry.number : 'Preview'
  function jump(to: number, mode = scroll) {
    const page = Math.max(0, Math.min(last, to))
    select(page)
    if (!mode) {
      root.current?.scrollTo(0, 0)
      return
    }
    requestAnimationFrame(() => {
      const target = root.current?.querySelector<HTMLElement>('[data-page="' + page + '"]')
      if (target && root.current) root.current.scrollTop = target.offsetTop
    })
  }
  useEffect(() => {
    if (!active || start.current) return
    start.current = true
    let mode = true
    try {
      mode = localStorage.getItem('ct-reading-mode') !== 'pages'
    } catch {}
    setScroll(mode)
    const position = state.positions[entry.id]
    mount(true)
    jump(finished ? 0 : position || 0, mode)
  }, [active])
  useEffect(() => {
    if (active && mounted && !finished) mark(entry.id, index)
  }, [active, mounted, index])
  useEffect(() => {
    const el = root.current
    if (!el || !scroll || !mounted) return
    let raf = 0
    const sync = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const y = el.scrollTop + Math.min(el.clientHeight * 0.22, 150)
        let current = 0
        for (const item of el.querySelectorAll<HTMLElement>('[data-page]'))
          if (item.offsetTop <= y) current = Number(item.dataset.page)
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 3) current = last
        select(current)
      })
    }
    el.addEventListener('scroll', sync, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('scroll', sync)
    }
  }, [scroll, wide, mounted, last])
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        document.querySelector('dialog[open]') ||
        (e.target instanceof Element && e.target.closest('input,select,textarea,[contenteditable]'))
      )
        return
      if (e.key === 'Escape') {
        router.push(back)
        return
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        jump(index + (e.key === 'ArrowRight' ? 1 : -1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  async function finish() {
    if (episode) {
      const book = reader.items.find((i) => i.id === webcomic) || newEntry(webcomic)
      if (book.progress < Number(entry.number)) {
        const ok = await update(
          { action: 'save', entry: { ...book, shelved: true, progress: Number(entry.number), done: !next } },
          'Episode logged',
        )
        if (!ok) return
      }
    }
    mark(entry.id, last, true)
  }
  const touch = useRef([0, 0])
  return (
    <section className={'focus-reader' + (scroll ? ' vertical' : ' single') + (wide ? ' wide' : '')}>
      <div className="book-top">
        <Link href={back} aria-label={fromIssue ? 'Back to issue' : 'Back to reading room'}>
          <ArrowLeft />
        </Link>
        <div>
          <small>{label}</small>
          <strong>{entry.title}</strong>
        </div>
        <button
          title="Reading queue"
          aria-label={saved ? 'Remove from queue' : 'Add to queue'}
          aria-pressed={saved}
          onClick={() => queue(entry.id)}
          disabled={!active}
        >
          {saved ? <BookmarkCheck /> : <BookmarkPlus />}
        </button>
        <button
          title={scroll ? 'Turn pages' : 'Read vertically'}
          aria-label={scroll ? 'Switch to pages' : 'Switch to vertical scroll'}
          onClick={() => {
            try {
              localStorage.setItem('ct-reading-mode', scroll ? 'pages' : 'scroll')
            } catch {}
            setScroll(!scroll)
            jump(index, !scroll)
          }}
        >
          {scroll ? <RectangleVertical /> : <ChevronsDown />}
        </button>
        <button
          title="Change width"
          aria-label={wide ? 'Fit to screen' : 'Enlarge pages'}
          onClick={() => {
            expand(!wide)
            jump(index)
          }}
        >
          {wide ? <Minimize /> : <Expand />}
        </button>
      </div>
      <div
        tabIndex={0}
        ref={root}
        className="story-pages"
        onTouchStart={(e) => (touch.current = [e.touches[0].clientX, e.touches[0].clientY])}
        onTouchEnd={(e) => {
          if (scroll || wide) return
          const dx = e.changedTouches[0].clientX - touch.current[0]
          if (Math.abs(dx) > Math.max(55, Math.abs(e.changedTouches[0].clientY - touch.current[1])))
            jump(index + (dx < 0 ? 1 : -1))
        }}
      >
        {!mounted ? (
          <Ninja label="Opening reader" />
        ) : (
          pages.map(
            (panel, n) =>
              (scroll || n === index) && (
                <div
                  className="story-leaf"
                  data-page={n}
                  key={n}
                  style={
                    {
                      '--fit': 100 / panel.reduce((height, part) => height + 1 / part.ratio, 0) + 'cqh',
                    } as CSSProperties
                  }
                >
                  {panel.map((piece) => (
                    <Frame
                      key={piece.src}
                      number={n}
                      panel={piece}
                      source={source}
                      title={entry.title}
                      first={n === index || n === index + 1}
                    />
                  ))}
                </div>
              ),
          )
        )}
        {mounted && (scroll || index === last) && (
          <div className="story-end" ref={end}>
            <strong>{episode ? 'End of episode ' + entry.number : 'End of preview'}</strong>
            <div>
              {finished ? (
                <button
                  className="btn"
                  disabled={!active || busy}
                  onClick={() => {
                    restart(entry.id)
                    jump(0)
                  }}
                >
                  <RotateCw size={17} /> Read again
                </button>
              ) : (
                <button disabled={!active || busy} className="btn" onClick={finish}>
                  <Check size={17} />
                  {episode ? 'Log episode' : 'Finish preview'}
                </button>
              )}
              {next && (
                <Link prefetch={false} href={'/read/' + next.id} className="btn primary">
                  {episode ? 'Next episode' : 'Next preview'}
                  <ArrowRight size={17} />
                </Link>
              )}
              {queued && (
                <Link className="btn" prefetch={false} href={'/read/' + queued}>
                  Next in queue <ArrowRight size={17} />
                </Link>
              )}
            </div>
            <Link href={details}>{episode ? 'View series' : 'View issue and reviews'}</Link>
            {episode ? (
              <Credits />
            ) : (
              <p>Public preview via Comic Book Roundup. Artwork belongs to its creators and publisher.</p>
            )}
            <a href={source} target="_blank" rel="noreferrer">
              Original {episode ? 'episode' : 'issue listing'}
            </a>
          </div>
        )}
      </div>
      <div className="book-bottom">
        <button aria-label="Previous page" disabled={index === 0} onClick={() => jump(index - 1)}>
          <ChevronLeft />
        </button>
        <input
          aria-label="Go to page"
          type="range"
          value={index + 1}
          min={1}
          max={pages.length}
          onChange={(e) => jump(Number(e.target.value) - 1)}
        />
        <span>
          {index + 1} / {pages.length}
        </span>
        <button
          aria-label={index === last ? 'Show ending' : 'Next page'}
          onClick={() => (index === last ? end.current?.scrollIntoView({ block: 'end' }) : jump(index + 1))}
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  )
}

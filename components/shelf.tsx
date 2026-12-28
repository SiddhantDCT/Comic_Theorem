'use client'
import { Ninja } from '@/components/ninja'
import teasers from '@/data/spotlight.json'

import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Star,
  CalendarDays,
  LibraryBig,
  Layers3,
  Heart,
} from 'lucide-react'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { collections, select, type Comic } from '@/lib/catalog'
import { recommendations } from '@/lib/discovery'
import { useReader } from './reader'
import { tracked, started } from '@/lib/reader'
import { byId } from '@/lib/catalog'

export function Save({ id, small = false }: { id: string; small?: boolean }) {
  const { reader, toggle, busy } = useReader()
  const saved = reader.items.some((e) => e.id === id && tracked(e))
  const label = saved ? 'Remove from library' : 'Add to library'
  return (
    <button
      className={(small ? 'quick-save' : 'btn save') + (saved ? ' saved' : '')}
      aria-label={label + ' — ' + byId.get(id)?.title}
      aria-pressed={saved}
      title={label}
      disabled={busy}
      onClick={() => toggle(id)}
    >
      {saved ? <BookmarkCheck size={19} /> : <Bookmark size={18} strokeWidth={2.2} />}
      {!small && (saved ? 'In library' : 'Add to library')}
    </button>
  )
}

type Tile = Pick<Comic, 'title' | 'id' | 'creator' | 'year' | 'format' | 'unit' | 'total'>
function artwork(id: string, small = false) {
  return '/spotlights/' + id + (small ? '-small' : '') + '.webp'
}
export function Hero({ featured }: { featured: Tile[] }) {
  const [index, setIndex] = useState(0)
  const [awaitingArt, waitForArt] = useState(true)
  const touch = useRef(0)
  const { openSeries } = useReader()
  const c = featured[index]
  const selected = useRef(0)
  const wrap = (value: number) => (value + featured.length) % featured.length
  const warm = (i: number) => {
    const img = new Image()
    img.src = artwork(featured[i].id, matchMedia('(max-width: 900px)').matches)
    return img
  }
  const show = async (i: number) => {
    selected.current = i
    const img = warm(i)
    try {
      await img.decode()
    } catch {}
    if (i === selected.current) setIndex(i)
  }
  const step = (by: number) => void show(wrap(selected.current + by))
  const startY = useRef(0)
  return (
    <section
      className={'hero slide-' + index}
      aria-label="Featured series"
      aria-roledescription="carousel"
      onTouchStart={(e) => {
        touch.current = e.touches[0].clientX
        startY.current = e.touches[0].clientY
      }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - touch.current
        if (Math.abs(dx) > Math.max(60, Math.abs(e.changedTouches[0].clientY - startY.current)))
          step(dx > 0 ? -1 : 1)
      }}
    >
      <div className="backdrop" key={c.id} aria-hidden="true">
        {awaitingArt && (
          <span className="ninja-art">
            <Ninja label="Loading artwork" />
          </span>
        )}
        <picture>
          <source media="(max-width:900px)" srcSet={artwork(c.id, true)} />
          <img
            onLoad={() => waitForArt(false)}
            onError={() => waitForArt(false)}
            src={artwork(c.id)}
            alt=""
            fetchPriority="high"
          />
        </picture>
      </div>
      <div className="feature-copy" key={'copy' + c.id} aria-live="polite">
        <div className="sticker">
          <Star size={14} fill="currentColor" strokeWidth={2.6} /> Spotlight
        </div>
        <h1>{c.title}</h1>
        <div className="byline">
          <span>{c.creator}</span>
          <i />
          {c.year}
          <i />
          {c.format}
        </div>
        <p>{teasers[c.id as keyof typeof teasers]}</p>
        <div className="action-row">
          <button className="btn primary" onClick={() => openSeries(c.id)}>
            View series <ArrowUpRight size={19} strokeWidth={2.5} />
          </button>
          <Save id={c.id} />
        </div>
      </div>
      <div className="dots">
        {featured.map((f, i) => (
          <button
            aria-label={'Show ' + f.title}
            aria-pressed={i === index}
            key={f.id}
            onPointerEnter={() => warm(i)}
            onClick={() => show(i)}
          />
        ))}
      </div>
      <div className="arrows">
        <span className="counter">
          0{index + 1} <span>/ 04</span>
        </span>
        <button
          className="round"
          aria-label="Previous spotlight"
          onPointerEnter={() => warm(wrap(index + -1))}
          onFocus={() => warm(wrap(index + -1))}
          onClick={() => step(-1)}
        >
          <ChevronLeft />
        </button>
        <button
          className="round"
          aria-label="Next spotlight"
          onPointerEnter={() => warm(wrap(index + 1))}
          onFocus={() => warm(wrap(index + 1))}
          onClick={() => step(1)}
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  )
}

export function Cover({ comic: c, progress = false }: { comic: Tile; progress?: boolean }) {
  const { reader } = useReader()
  const item = progress && reader.items.find((i) => i.id === c.id)
  return (
    <article className="comic">
      <Link prefetch={false} href={'/series/' + c.id} className="cover-link">
        <span className="cover">
          <img
            src={'/covers/' + c.id + '.webp'}
            alt=""
            width="400"
            height="600"
            decoding="async"
            loading="lazy"
          />
        </span>
        <strong>{c.title}</strong>
        <span className="credit">{c.creator}</span>
        {item && (
          <span className="progress">
            {item.done
              ? 'Completed'
              : item.chapter
                ? 'Ch. ' + item.chapter + (item.progress ? ' · Vol. ' + item.progress : '')
                : !tracked(item)
                  ? [item.wishlist ? 'Wishlist' : '', item.bucket ? 'Bucket list' : '']
                      .filter(Boolean)
                      .join(' · ')
                  : item.progress
                    ? (c.unit === 'issue' ? 'Issue ' : 'Vol. ') +
                      item.progress +
                      (c.total ? ' / ' + c.total : '')
                    : 'Plan to read'}
            {!!item.rating && (
              <span>
                <Star size={14} fill="#ffc522" />
                {item.rating}
              </span>
            )}
          </span>
        )}
      </Link>
      <Save id={c.id} small />
    </article>
  )
}
export function Grid({ comics, progress = false }: { comics: Tile[]; progress?: boolean }) {
  return (
    <div className="grid">
      {comics.map((c) => (
        <Cover key={c.id} comic={c} progress={progress} />
      ))}
    </div>
  )
}
export function Fire() {
  return (
    <svg viewBox="0 0 36 42" aria-hidden="true" className="fire">
      <path
        d="M16 2C20 14 4 13 3 26C2 34 9 40 17 40C31 40 36 28 30 17C30 21 28 22 26 22C29 13 24 6 16 2Z"
        fill="#ff5838"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M17 39C10 38 10 32 13 28C14 30 15 30 16 31C18 28 20 25 19 22C28 29 26 38 17 39Z"
        fill="#ffce27"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}
export function Shelf({
  title,
  comics,
  href,
  kind,
  progress = false,
}: {
  progress?: boolean
  title: string
  comics: Tile[]
  href?: string
  kind: 'hot' | 'calendar' | 'heart' | 'book'
}) {
  const track = useRef<HTMLDivElement>(null)
  function shift(direction: number) {
    const el = track.current!
    const end = el.scrollWidth - el.clientWidth
    const step = el.children[1].getBoundingClientRect().x - el.children[0].getBoundingClientRect().x
    const left =
      direction < 0 && el.scrollLeft < 2
        ? end
        : direction > 0 && el.scrollLeft >= end - 2
          ? 0
          : el.scrollLeft + direction * step * Math.round(el.clientWidth / step)
    el.scrollTo({
      left,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return (
    <section className="block">
      <div className="section-bar">
        <h2>
          {kind === 'hot' ? (
            <Fire />
          ) : kind === 'calendar' ? (
            <CalendarDays />
          ) : kind === 'heart' ? (
            <Heart />
          ) : (
            <LibraryBig />
          )}
          {title}
        </h2>
        {href && (
          <Link className="see-all" href={href}>
            View all <ArrowRight size={17} />
          </Link>
        )}
        {comics.length > 6 && (
          <div className="arrows rail-arrows">
            <button className="round" aria-label={'Previous ' + title} onClick={() => shift(-1)}>
              <ChevronLeft />
            </button>
            <button className="round" aria-label={'Next ' + title} onClick={() => shift(1)}>
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
      <div className="rail" ref={track}>
        {comics.map((c) => (
          <Cover key={c.id} comic={c} progress={progress} />
        ))}
      </div>
    </section>
  )
}
export function ContinueReading() {
  const { reader } = useReader()
  const active = reader.items
    .filter((i) => tracked(i) && started(i) && !i.done)
    .map((i) => byId.get(i.id)!)
    .filter(Boolean)
  if (!active.length) return null
  return <Shelf title="Continue reading" kind="book" href="/library" comics={active} progress />
}
export function ForYou() {
  const { reader } = useReader()
  const seeds = reader.items.filter((i) => !i.rating || i.rating > 2).map((i) => byId.get(i.id)!)
  if (!seeds.length) return null
  const picks = recommendations(seeds, new Set(reader.items.map((e) => e.id))).slice(0, 12)
  if (!picks.length) return null
  return <Shelf kind="heart" title="For you" comics={picks} />
}
export function Lists({ preview = false }: { preview?: boolean }) {
  return (
    <section className="block lists">
      {preview && (
        <div className="section-bar">
          <h2>
            <Layers3 />
            Collections
          </h2>
          <Link className="see-all" href="/collections">
            View all <ArrowRight size={17} />
          </Link>
        </div>
      )}
      <div className="list-grid">
        {collections.slice(0, preview ? 3 : undefined).map((list, i) => (
          <Link key={list.slug} className={'list color-' + i} href={'/collections?list=' + list.slug}>
            <span>
              <small>{list.ids.split(' ').length} titles</small>
              <b>{list.title}</b>
              <ArrowUpRight size={27} />
            </span>
            <span className="fan">
              {select(list.ids)
                .slice(0, 3)
                .reverse()
                .map((c) => (
                  <img key={c.id} src={'/covers/' + c.id + '.webp'} alt="" loading="lazy" />
                ))}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

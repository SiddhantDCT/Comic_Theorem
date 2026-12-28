'use client'
import Link from 'next/link'
import { useRef, useState, useEffect } from 'react'
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react'
import { byId } from '@/lib/catalog'
import { Ninja } from './ninja'
import { LoopFilm, PauseMotion, useMotion, useVisible } from './motion'
import { Save } from './shelf'
import { Mark } from './mark'
import { ReadLink } from './reading-history'
import dynamic from 'next/dynamic'
import teasers from '@/data/spotlight.json'

const StudioPanels = dynamic(() => import('./studio/promo'))
const row = [
  ['daredevil', '20th-century-boys', 'batman', 'one-piece'],
  ['monstress', 'absolute-batman', 'dandadan', 'x-men'],
  ['saga', 'chainsaw-man', 'wonder-woman', 'berserk'],
  ['death-note', 'invincible', 'paper-girls', 'naruto'],
  ['something-is-killing-the-children', 'superman', 'bleach', 'transformers'],
]
const publishers = [
  'BOOM! Studios',
  'Image Comics',
  'Marvel',
  'Kodansha',
  'IDW',
  'VIZ',
  'Dark Horse',
  'DC',
  'IDW',
  'Dark Horse',
  'Image Comics',
  'VIZ',
  'DC',
  'BOOM! Studios',
  'Marvel',
  'Kodansha',
  'DC',
  'Marvel',
  'IDW',
  'Image Comics',
  'Dark Horse',
]
export function PublisherWall() {
  return (
    <span aria-hidden="true" className="brand-wall">
      {publishers.map((name, i) => (
        <Mark key={i} name={name} />
      ))}
    </span>
  )
}
export function Features() {
  return (
    <section className="feature-pair block">
      <Link className="promo imprints" href="/publishers">
        <PublisherWall />
        <LoopFilm film="prism" />
        <span className="promo-copy">
          <strong>
            Big names.
            <br />
            Indie legends.
          </strong>
          <span>
            Explore publishers <ArrowRight />
          </span>
        </span>
      </Link>
      <Link className="promo city-card" href="/street" prefetch={false}>
        <LoopFilm film="night" />
        <span className="promo-copy">
          <strong>
            Walk down
            <br />
            Panel Street.
          </strong>
          <span>
            Play by genre <ArrowRight />
          </span>
        </span>
      </Link>
    </section>
  )
}
const slides = [
  'Discover',
  'Panel Studio',
  'Publishers',
  'Vagabond',
  'Chainsaw Man',
  'One Piece',
  'Bleach',
  'Panel Street',
]
const films = ['prism', 'prism', 'prism', 'petals', 'ink', 'confetti', 'shards'] as const
const duration = 9500
const choices = ['vagabond', 'chainsaw-man', 'one-piece', 'bleach']
export function Showcase() {
  const [slide, setSlide] = useState(0)
  const { playing } = useMotion()
  const { el, visible } = useVisible()
  const [focused, focus] = useState(false)
  const [hover, setHover] = useState(false)
  const autoplay = playing && visible && !focused && !hover
  const clock = useRef(duration)
  useEffect(() => {
    clock.current = duration
    focus(false)
    setHover(false)
  }, [slide, playing])
  useEffect(() => {
    if (!autoplay) return
    const start = performance.now()
    const timeout = window.setTimeout(() => setSlide((s) => (s + 1) % slides.length), clock.current)
    return () => {
      clearTimeout(timeout)
      clock.current = Math.max(0, clock.current - (performance.now() - start))
    }
  }, [autoplay, slide])
  const [waiting, wait] = useState('')
  const artwork = useRef<HTMLImageElement>(null)
  const touch = useRef({ x: 0, y: 0 })
  const book = byId.get(choices[slide - 3])
  const key = book?.id || slides[slide]
  useEffect(() => {
    const image = artwork.current
    if (!image || image.complete) return
    const timer = window.setTimeout(() => {
      if (!image.complete) wait(key)
    }, 220)
    function done() {
      clearTimeout(timer)
      wait('')
    }
    image.addEventListener('load', done)
    image.addEventListener('error', done)
    return () => {
      image.removeEventListener('load', done)
      image.removeEventListener('error', done)
      done()
    }
  }, [key])
  const next = (d: number) => setSlide((s) => (s + d + slides.length) % slides.length)
  return (
    <section
      ref={el}
      data-active={autoplay}
      aria-label="Discover Comic Theorem"
      aria-roledescription="carousel"
      className={'showcase exhibit-' + slide}
      onTouchStart={(e) => {
        touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      }}
      onTouchEnd={(e) => {
        const t = e.changedTouches[0],
          dx = t.clientX - touch.current.x
        if (Math.abs(dx) > Math.max(55, Math.abs(t.clientY - touch.current.y))) next(dx < 0 ? 1 : -1)
      }}
      onPointerMove={(e) => {
        if (!playing || e.pointerType !== 'mouse') return
        const box = e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.setProperty('--sway', ((e.clientX - box.left) / box.width - 0.5) * -24 + 'px')
        e.currentTarget.style.setProperty('--lift', ((e.clientY - box.top) / box.height - 0.5) * -16 + 'px')
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty('--sway')
        e.currentTarget.style.removeProperty('--lift')
      }}
    >
      <div className="exhibit" key={key} aria-hidden="true">
        {slide === 0 ? (
          <div className="mosaic">
            {row.map((books, i) => (
              <div key={i}>
                {books.map((slug, j) => (
                  <img
                    key={slug}
                    alt=""
                    draggable={false}
                    src={'/covers/' + slug + '.webp'}
                    width="400"
                    height="600"
                    fetchPriority={j === 1 ? 'high' : j === 3 ? 'low' : 'auto'}
                    ref={slug === 'absolute-batman' ? artwork : undefined}
                  />
                ))}
              </div>
            ))}
          </div>
        ) : slide === 1 ? (
          <StudioPanels />
        ) : slide === 2 ? (
          <PublisherWall />
        ) : slide === 7 ? (
          <LoopFilm film="night" />
        ) : (
          <picture>
            <source media="(max-width:900px)" srcSet={'/spotlights/' + key + '-small.webp'} />
            <img alt="" fetchPriority="high" src={'/spotlights/' + key + '.webp'} ref={artwork} />
          </picture>
        )}
        {films[slide] && <LoopFilm film={films[slide]} />}
      </div>
      {waiting === key && (
        <div className="exhibit-pending">
          <Ninja label="Loading artwork" />
        </div>
      )}
      <div
        key={'content' + key}
        className="exhibit-copy"
        aria-live={autoplay ? 'off' : 'polite'}
        onFocus={() => focus(true)}
        onBlur={() => focus(false)}
        onPointerOver={(e) => {
          if (e.pointerType === 'mouse') setHover(!!(e.target as Element).closest('a, button'))
        }}
        onPointerLeave={() => setHover(false)}
      >
        {slide === 0 ? (
          <>
            <h1>
              Just one
              <br />
              more page<span>.</span>
            </h1>
            <p>Read full episodes, preview new issues and pick up right where you left off.</p>
            <div className="exhibit-actions">
              <ReadLink className="btn primary" />
              <Link href="/browse">
                Browse catalog <ArrowRight />
              </Link>
            </div>
          </>
        ) : slide === 1 ? (
          <>
            <h1>
              Make a<br />
              comic<span>.</span>
            </h1>
            <p>Give Inky a story. Choose a scene, write the dialogue and print your own strip.</p>
            <div className="exhibit-actions">
              <Link className="btn primary" href="/studio">
                Open Panel Studio <ArrowRight />
              </Link>
            </div>
          </>
        ) : slide === 2 ? (
          <>
            <h1>
              Meet the
              <br />
              publishers<span>.</span>
            </h1>
            <p>From the biggest names in comics to independent storytellers. Find a new shelf to explore.</p>
            <div className="exhibit-actions">
              <Link className="btn primary" href="/publishers">
                All publishers <ArrowRight />
              </Link>
            </div>
          </>
        ) : slide === 7 ? (
          <>
            <h1>
              Panel
              <br />
              Street<span>.</span>
            </h1>
            <p>One street. Fourteen genres. Walk into a shop and find your next comic.</p>
            <div className="exhibit-actions">
              <Link className="btn primary" href="/street" prefetch={false}>
                Play now <ArrowRight />
              </Link>
            </div>
          </>
        ) : (
          book && (
            <>
              <span className="spot-caption">
                {book.format} &nbsp; / &nbsp; {book.creator}
              </span>
              <h1>{book.title}</h1>
              <p>{teasers[book.id as keyof typeof teasers]}</p>
              <div className="exhibit-actions">
                <Link className="btn primary" href={'/series/' + book.id}>
                  <BookOpen size={19} />
                  View series
                </Link>
                <Save id={book.id} />
              </div>
            </>
          )
        )}
      </div>
      <div className="slide-pips" key="dots">
        {slides.map((name, i) => (
          <button
            aria-label={'Show ' + name}
            key={name}
            aria-pressed={i === slide}
            onClick={() => setSlide(i)}
          />
        ))}
      </div>
      <div className="turns">
        <PauseMotion />
        <button className="round" aria-label="Previous spotlight" onClick={() => next(-1)}>
          <ChevronLeft />
        </button>
        <button className="round" aria-label="Next spotlight" onClick={() => next(1)}>
          <ChevronRight />
        </button>
      </div>
    </section>
  )
}

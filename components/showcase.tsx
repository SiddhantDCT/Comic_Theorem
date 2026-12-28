'use client'
import Link from 'next/link'
import { useRef, useState, useEffect } from 'react'
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react'
import { byId } from '@/lib/catalog'
import { Ninja } from './ninja'
import { Save } from './shelf'
import { Mark } from './mark'
import { ReadLink } from './reading-history'
import teasers from '@/data/spotlight.json'

const row = [
  ['daredevil', '20th-century-boys', 'batman', 'one-piece'],
  ['monstress', 'absolute-batman', 'dandadan', 'x-men'],
  ['saga', 'chainsaw-man', 'wonder-woman', 'berserk'],
  ['death-note', 'invincible', 'paper-girls', 'naruto'],
  ['something-is-killing-the-children', 'superman', 'bleach', 'transformers'],
]
const publishers = [
  'BOOM! Studios',
  'Image',
  'Marvel',
  'Kodansha',
  'IDW',
  'VIZ',
  'Dark Horse',
  'DC',
  'IDW',
  'Dark Horse',
  'Image',
  'VIZ',
  'DC',
  'BOOM! Studios',
  'Marvel',
  'Kodansha',
  'DC',
  'Marvel',
  'IDW',
  'Image',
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
        <img src="/street.webp" alt="" loading="lazy" />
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
const slides = ['Discover', 'Publishers', 'Vagabond', 'Chainsaw Man', 'One Piece', 'Bleach']
const choices = ['vagabond', 'chainsaw-man', 'one-piece', 'bleach']
export function Showcase() {
  const [slide, setSlide] = useState(0)
  const [waiting, wait] = useState('')
  const artwork = useRef<HTMLImageElement>(null)
  const touch = useRef({ x: 0, y: 0 })
  const book = byId.get(choices[slide - 2])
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
        if (e.pointerType !== 'mouse') return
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
          <PublisherWall />
        ) : (
          <picture>
            <source media="(max-width:900px)" srcSet={'/spotlights/' + key + '-small.webp'} />
            <img alt="" fetchPriority="high" src={'/spotlights/' + key + '.webp'} ref={artwork} />
          </picture>
        )}
      </div>
      {waiting === key && (
        <div className="exhibit-pending">
          <Ninja label="Loading artwork" />
        </div>
      )}
      <div key={'content' + key} className="exhibit-copy" aria-live="polite">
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
      <div className="slide-pips">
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

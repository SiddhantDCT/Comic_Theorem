'use client'
import { Ninja } from '@/components/ninja'
import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import {
  ArrowLeft,
  ArrowRight,
  Map,
  Gamepad2,
  X,
  Moon,
  Sun,
  Check,
  ArrowUpRight,
  BookOpen,
} from 'lucide-react'
import { catalog } from '@/lib/catalog'
import { useReader } from '../reader'
import { Save } from '../shelf'
import { height, names, nearest, step, stops, wrap } from './stations'
import { painter } from './paint'
import './street.css'

const Dash = dynamic(() => import('../dash'), {
  ssr: false,
  loading: () => (
    <div className="street-wait">
      <Ninja label="Loading Ink Dash" />
    </div>
  ),
})
type Mode = 'walk' | 'shop' | 'map' | 'dash'
const byGenre = names.map((genre) => catalog.filter((c) => c.genres.includes(genre)))
export function Street() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [painted, setPainted] = useState(false)
  const [mode, setMode] = useState<Mode>('walk')
  const overlay = useRef(false)
  useEffect(() => {
    overlay.current = mode !== 'walk'
  }, [mode])
  const [index, setIndex] = useState(0)
  const [day, setDay] = useState(false)
  const { user, ready } = useReader()
  const [visited, setVisited] = useState<string[]>([])
  const account = 'ct-passport-' + (user?.uid || 'guest')
  const target = useRef(0),
    position = useRef(0),
    theme = useRef(false)
  const moving = useRef(false),
    repaint = useRef(true)
  const [genre, color] = stops[index]
  const active = byGenre[index]
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    if (params.get('game') === 'dash') setMode('dash')
    const slug = params.get('genre')
    const n = names.indexOf(slug || '')
    if (n >= 0) {
      position.current = target.current = n
      setIndex(n)
    }
    try {
      const light = localStorage.getItem('ct-day') === 'day'
      setDay(light)
      theme.current = light
    } catch {}
  }, [])
  useEffect(() => {
    if (!ready) return
    try {
      const seen = JSON.parse(localStorage.getItem(account) || '[]')
      setVisited(names.filter((n) => Array.isArray(seen) && seen.includes(n)))
    } catch {
      setVisited([])
    }
  }, [account, ready])
  const go = useCallback((n: number) => {
    const i = wrap(n)
    target.current = n
    setIndex(i)
    setMode('walk')
    repaint.current = true
    const url = new URL(location.href)
    url.searchParams.set('genre', names[i])
    history.replaceState(null, '', url)
  }, [])
  const enter = useCallback(() => {
    const n = names[wrap(target.current)]
    const seen = Array.from(new Set([...visited, n]))
    setVisited(seen)
    if (ready)
      try {
        localStorage.setItem(account, JSON.stringify(seen))
      } catch {}
    setMode('shop')
  }, [visited, account, ready])
  const modal = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = modal.current
    if (!d) return
    if (mode === 'map' || mode === 'shop') {
      d.showModal()
      d.scrollTop = 0
    } else d.close()
    return () => d.close()
  }, [mode])
  useEffect(() => {
    const el = canvas.current!,
      scene = painter(el)
    let first = true
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0,
      previous = 0,
      background = 0,
      dir = 1,
      timer = 0
    const observer = new ResizeObserver(() => {
      scene.size()
      repaint.current = true
    })
    observer.observe(el)
    document.fonts.ready.then(() => (repaint.current = true))
    function tick(now: number) {
      if (overlay.current || document.hidden) {
        timer = window.setTimeout(() => {
          raf = requestAnimationFrame(tick)
        }, 120)
        return
      }
      const delta = Math.min(0.05, (now - previous) / 1000)
      previous = now
      const diff = target.current - position.current
      moving.current = Math.abs(diff) > 0.001
      if (moving.current) {
        dir = diff > 0 ? 1 : -1
        const velocity = Math.min(5.4, Math.max(1.1, Math.abs(diff) * 5.3))
        position.current += still.matches ? diff : dir * Math.min(Math.abs(diff), delta * velocity)
        repaint.current = true
      }
      if (repaint.current || (!still.matches && now - background > 85)) {
        scene.paint(
          position.current,
          still.matches ? 0 : now / 1000,
          moving.current && !still.matches,
          dir,
          theme.current,
        )
        if (first) {
          setPainted(true)
          first = false
        }
        repaint.current = false
        background = now
      }
      if (still.matches || !moving.current)
        timer = window.setTimeout(() => {
          raf = requestAnimationFrame(tick)
        }, 42)
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [])
  useEffect(() => {
    if (mode !== 'walk') return
    const el = canvas.current!
    let last = 0,
      pointer: number | undefined,
      start = 0
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const forward = ['ArrowRight', 'KeyD'].includes(e.code)
      if (forward || ['ArrowLeft', 'KeyA'].includes(e.code)) {
        e.preventDefault()
        if (e.repeat && performance.now() - last < 335) return
        last = performance.now()
        go(target.current + (forward ? 1 : -1))
      } else if (e.code === 'KeyM') setMode('map')
      else if (
        e.code === 'KeyE' ||
        e.code === 'ArrowUp' ||
        (e.code === 'Enter' && !(e.target as HTMLElement).closest('button,a'))
      ) {
        e.preventDefault()
        enter()
      }
    }
    function wheel(e: WheelEvent) {
      e.preventDefault()
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      if (Math.abs(dx) < 6 || performance.now() - last < 420) return
      last = performance.now()
      go(target.current + Math.sign(dx))
    }
    function down(e: PointerEvent) {
      start = e.clientX
      pointer = e.pointerId
      el.setPointerCapture(e.pointerId)
    }
    function up(e: PointerEvent) {
      if (pointer !== e.pointerId) return
      pointer = undefined
      const dx = e.clientX - start
      if (Math.abs(dx) > 28) {
        go(target.current - Math.sign(dx))
        return
      }
      const scale = height / el.clientHeight
      const n = Math.round(position.current + ((e.offsetX - el.clientWidth / 2) * scale) / step)
      if (n === target.current) enter()
      else go(n)
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointerup', up)
    el.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('keydown', key)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointerup', up)
    }
  }, [mode, enter, go])
  const back = () => setMode('walk')
  return (
    <section className="street">
      <canvas
        ref={canvas}
        aria-label="A street of comic shops. Move with A and D or the arrow keys. Press E to visit a shop or M to open the map."
      />
      {!painted && (
        <div className="street-wait">
          <Ninja label="Loading Panel Street" />
        </div>
      )}
      <div className="street-top">
        <Link className="street-icon" href="/" aria-label="Return to Discover">
          <ArrowLeft />
        </Link>
        <div className="street-title">
          <h1>Panel Street</h1>
          <span>
            {visited.length === names.length
              ? 'All stamps collected'
              : visited.length + ' / ' + names.length + ' shops visited'}
          </span>
        </div>
        <button
          className="street-icon"
          title="Play Ink Dash"
          aria-label="Play Ink Dash"
          onClick={() => setMode('dash')}
        >
          <Gamepad2 />
        </button>
        <button
          className="street-icon"
          title="Change the sky"
          aria-label="Change the sky"
          onClick={() => {
            theme.current = !day
            repaint.current = true
            setDay(!day)
            try {
              localStorage.setItem('ct-day', day ? 'night' : 'day')
            } catch {}
          }}
        >
          {day ? <Moon /> : <Sun />}
        </button>
        <button className="street-icon" onClick={() => setMode('map')} aria-label="Street map">
          <Map />
          <span>Map</span>
        </button>
      </div>
      <div className="street-controls">
        <div className="travel">
          <button className="street-icon" aria-label="Previous shop" onClick={() => go(target.current - 1)}>
            <ArrowLeft />
          </button>
          <button className="enter-shop" style={{ backgroundColor: color }} onClick={enter}>
            <BookOpen size={20} />
            <span>Explore {genre}</span>
            <b>{active.length}</b>
          </button>
          <button className="street-icon" aria-label="Next shop" onClick={() => go(target.current + 1)}>
            <ArrowRight />
          </button>
        </div>
        <div className="street-progress">
          {names.map((name, i) => (
            <button
              key={name}
              aria-label={'Walk to ' + name}
              title={name}
              aria-current={index === i ? 'location' : undefined}
              onClick={() => go(nearest(target.current, i))}
            >
              <span
                style={{
                  backgroundColor: index === i ? color : visited.includes(name) ? '#fcf7e2' : undefined,
                }}
              />
            </button>
          ))}
        </div>
        <span className="key-hint">
          Scroll or use ← → to walk &nbsp; · &nbsp; E to enter &nbsp; · &nbsp; M for map
        </span>
        <span className="swipe-hint">Swipe to walk · Tap a shop to explore</span>
      </div>
      <dialog
        className="street-dialog"
        ref={modal}
        aria-label={mode === 'shop' ? genre + ' shop' : 'Street map'}
        onCancel={(e) => {
          e.preventDefault()
          back()
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) back()
        }}
      >
        <div>
          <button className="icon" aria-label="Back to street" onClick={back}>
            <X />
          </button>
          {mode === 'map' ? (
            <>
              <div className="eyebrow">
                Passport &nbsp; / &nbsp; {visited.length} of {names.length}
              </div>
              <h2>Street map</h2>
              <p>Pick a stop, then enter the shop to collect its stamp.</p>
              <div className="station-grid">
                {stops.map(([name, c], i) => (
                  <button key={name} onClick={() => go(nearest(target.current, i))}>
                    <span style={{ color: c }}>
                      {visited.includes(name) ? <Check size={17} /> : String(i + 1).padStart(2, '0')}
                    </span>
                    {name}
                  </button>
                ))}
              </div>
            </>
          ) : mode === 'shop' ? (
            <>
              <div style={{ color }} className="eyebrow">
                Stop {String(index + 1).padStart(2, '0')} &nbsp; / &nbsp; Stamp collected
              </div>
              <h2>{genre}</h2>
              <Link className="full-shelf" href={'/browse?genre=' + encodeURIComponent(genre)}>
                Open genre in Browse <ArrowUpRight size={16} />
              </Link>
              <div className="station-books">
                {active.map((book) => (
                  <article key={book.id}>
                    <Link prefetch={false} href={'/series/' + book.id}>
                      <img src={'/covers/' + book.id + '.webp'} loading="lazy" alt="" />
                      <strong>{book.title}</strong>
                    </Link>
                    <Save small id={book.id} />
                  </article>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </dialog>
      {mode === 'dash' && <Dash close={back} />}
    </section>
  )
}

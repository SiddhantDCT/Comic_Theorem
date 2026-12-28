'use client'

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Pause, Play } from 'lucide-react'
import { byId } from '@/lib/catalog'

const Motion = createContext({ playing: false, toggle: () => {} })
export const useMotion = () => useContext(Motion)

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [playing, set] = useState(false)
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      let paused = false
      try {
        paused = localStorage.getItem('ct-motion') === 'off'
      } catch {}
      set(!mq.matches && !paused)
    }
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.motion = playing ? 'on' : 'off'
  }, [playing])
  function toggle() {
    try {
      localStorage.setItem('ct-motion', playing ? 'off' : 'on')
    } catch {}
    set(!playing)
  }
  return <Motion.Provider value={{ playing, toggle }}>{children}</Motion.Provider>
}
export function PauseMotion({ text = false }: { text?: boolean }) {
  const { playing, toggle } = useMotion()
  const label = playing ? 'Pause motion' : 'Play motion'
  return (
    <button
      className={text ? 'motion-switch' : 'round motion-switch'}
      aria-label={label}
      onClick={toggle}
      title={label}
    >
      {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
      {text && label}
    </button>
  )
}
export function useVisible() {
  const el = useRef<HTMLElement>(null)
  const [visible, set] = useState(false)
  useEffect(() => {
    const node = el.current
    if (!node) return
    let near = false
    const sync = () => set(near && !document.hidden)
    const watch = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting
      sync()
    })
    watch.observe(node)
    document.addEventListener('visibilitychange', sync)
    return () => {
      watch.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  return { el, visible }
}

type Film = 'night' | 'day' | 'prism' | 'petals' | 'ink' | 'confetti' | 'shards'

export function LoopFilm({ film, controls = false }: { film: Film; controls?: boolean }) {
  const street = film === 'night' || film === 'day'
  const { playing } = useMotion()
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const node = video.current!
    if (!playing) {
      node.pause()
      return
    }
    let inView = false,
      manualPause = false
    const rememberPause = () => {
      if (inView && !document.hidden) manualPause = true
    }
    const resume = () => {
      manualPause = false
    }
    const sync = () => {
      if (inView && !document.hidden && !manualPause) void node.play().catch(() => {})
      else node.pause()
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting
        sync()
      },
      { rootMargin: '70px' },
    )
    if (controls) {
      node.addEventListener('pause', rememberPause)
      node.addEventListener('play', resume)
    }
    io.observe(node)
    document.addEventListener('visibilitychange', sync)
    return () => {
      node.removeEventListener('pause', rememberPause)
      node.removeEventListener('play', resume)
      node.pause()
      io.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [playing, film, controls])
  return (
    <video
      className={controls ? 'film-player' : street ? 'street-loop' : 'print-loop ' + film}
      controls={controls}
      onPlaying={(e) => {
        e.currentTarget.dataset.ready = 'true'
      }}
      key={film}
      ref={video}
      aria-hidden={!controls}
      aria-label={controls ? 'Panel Street gameplay by ' + film : undefined}
      src={'/motion/' + film + '.mp4'}
      preload={controls ? 'metadata' : 'none'}
      muted
      loop
      playsInline
      poster={film === 'night' ? '/street.webp' : undefined}
    />
  )
}

const accents: Record<string, string> = {
  Superhero: '#fed158',
  Fantasy: '#bda0ff',
  Action: '#ff815e',
  'Sci-Fi': '#50eaff',
  Crime: '#5fafff',
  Horror: '#ff4269',
  Adventure: '#4ce6a7',
  Sports: '#45cffa',
  Mystery: '#60efd5',
  Comedy: '#ffb84d',
  Romance: '#ff8fc7',
  Drama: '#c89cff',
  Thriller: '#ff647c',
  Historical: '#fda968',
}
function Courier() {
  return (
    <svg viewBox="0 0 204 130" className="courier-pop" fill="none" aria-hidden="true">
      <path
        d="m10 107 22-14L6 55l42 8L35 22l35 24L92 3l18 37L148 8l-7 41 44-20-19 37 32 5-28 19 14 24-44-6-96 5Z"
        fill="var(--pulse)"
        stroke="#100f18"
        strokeWidth="3"
      />
      <g stroke="#100f18" strokeLinejoin="round" strokeWidth="4">
        <path className="scarf-tail" d="M78 79Q48 52 26 45L1 47l24 9L9 61q25 2 55 33" fill="#ff5347" />
        <path d="M55 107Q52 75 78 70h50q27 13 23 37" fill="#383554" />
        <path d="M66 75q35 15 71-8l-1 13-29 18-37-8Z" fill="#ff5247" />
        <path d="M102 17c27-1 45 14 44 40q-1 20-15 25-32 11-63-1C41 62 60 18 102 17Z" fill="#413f64" />
        <path d="M61 39Q80 6 120 18 83 20 61 52Z" fill="#8c8fba" stroke="none" />
        <path d="m55 51 5-14q44-14 84 3l4 12c-27-8-67-8-93-1Z" fill="var(--pulse)" />
        <path d="M72 56q34-10 71-1c1 16-10 23-38 23-25 1-38-9-33-22Z" fill="#131328" />
        <path
          className="courier-eyes"
          d="m86 56 18 6-1 7Q86 70 86 56Zm47 0-17 7 2 6q14-1 15-13Z"
          stroke="none"
          fill="#fff"
        />
        <path d="m100 29 15-2-7 10 7-1-16 16 3-12-8 1Z" fill="#fff" strokeWidth="2" />
        <path
          d="M33 108q-3-16 13-17h12q19 3 16 19l-4 8-10-1-5 6-10-1-3-4-8-2Zm106 1q0-19 15-19h13q14 4 12 18l-3 9-8 1-5 5h-9l-5-6h-8Z"
          fill="#f7f0df"
        />
        <path d="m43 107-1 11m15-11-1 11m107-12 3 13m-16-13-1 11" strokeWidth="3" />
      </g>
    </svg>
  )
}
export function Atmosphere() {
  const path = usePathname()
  const { playing } = useMotion()
  const sky = useRef<HTMLDivElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const [caption, set] = useState('')
  useEffect(() => {
    const field = sky.current,
      node = tip.current
    if (!playing || !field || !node || path === '/street' || path.startsWith('/read/')) return
    let candidate: HTMLElement | null = null,
      timer = 0,
      frame = 0
    let x = innerWidth / 2,
      y = innerHeight / 2
    function clear() {
      clearTimeout(timer)
      candidate?.removeAttribute('data-lit')
      candidate = null
      field!.classList.remove('lit')
      node!.classList.remove('shown')
    }
    function show(target: HTMLElement) {
      const card = target.closest<HTMLElement>('article.comic')
      if (!card || card === candidate || !card.querySelector('.cover')) return
      clear()
      candidate = card
      timer = window.setTimeout(() => {
        if (!candidate?.isConnected) return
        const cover = card.querySelector<HTMLElement>('.cover')!
        const r = cover.getBoundingClientRect()
        if (r.width < 80 || r.y < 4 || r.y > innerHeight - 35) return
        const url = card.querySelector('a')?.getAttribute('href') || ''
        const slug = card.dataset.series || url.split(/[/?#]/)[2]
        const book = byId.get(slug)
        const genre = book?.genres[0] || card.dataset.kind || 'Comics'
        const color = accents[genre] || '#c8fa39'
        const score = Number(card.dataset.score)
        const label = score > 0 ? genre + '  ★ ' + score.toFixed(1) : genre
        set(label)
        card.dataset.lit = 'true'
        node!.style.cssText =
          'left:' +
          r.left +
          'px;top:' +
          r.top +
          'px;width:' +
          r.width +
          'px;height:' +
          r.height +
          'px;--pulse:' +
          color
        node!.classList.toggle('low', r.y < Math.min(145, r.width * 0.62) + 36)
        field!.style.setProperty('--pulse', color)
        field!.style.setProperty('--px', r.left + r.width / 2 + 'px')
        field!.style.setProperty('--py', r.top + r.height / 2 + 'px')
        field!.classList.add('lit')
        node!.classList.add('shown')
      }, 460)
    }
    function move(e: PointerEvent) {
      if (e.pointerType === 'touch') return
      x = e.clientX
      y = e.clientY
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0
          field!.style.setProperty('--mx', x + 'px')
          field!.style.setProperty('--my', y + 'px')
          if (candidate && node!.classList.contains('shown'))
            node!.style.setProperty(
              '--look',
              Math.max(-7, Math.min(7, ((x - node!.offsetLeft) / node!.offsetWidth) * 14 - 7)) + 'px',
            )
        })
    }
    function over(e: PointerEvent) {
      if (e.pointerType !== 'touch' && e.target instanceof HTMLElement) show(e.target)
    }
    function leave(e: PointerEvent) {
      if (candidate && !(e.relatedTarget instanceof Node && candidate.contains(e.relatedTarget))) clear()
    }
    function focus(e: FocusEvent) {
      if (e.target instanceof HTMLElement && e.target.matches(':focus-visible')) show(e.target)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') clear()
    }
    const listen = new AbortController()
    const opt = { signal: listen.signal }
    document.addEventListener('pointerover', over, opt)
    document.addEventListener('pointerout', leave, opt)
    document.addEventListener('pointermove', move, { ...opt, passive: true })
    document.addEventListener('focusin', focus, opt)
    document.addEventListener('focusout', clear, opt)
    document.addEventListener('keydown', key, opt)
    document.addEventListener('scroll', clear, { ...opt, capture: true, passive: true })
    window.addEventListener('resize', clear, opt)
    window.addEventListener('blur', clear, opt)
    return () => {
      clear()
      cancelAnimationFrame(frame)
      listen.abort()
    }
  }, [path, playing])
  if (path === '/street' || path.startsWith('/read/')) return null
  return (
    <>
      <div className="ink-sky" ref={sky} aria-hidden="true">
        <div className="ink-glow" />
        <div className="ink-burst" />
        <div className="ink-grain" />
      </div>
      <div className="cover-reaction" ref={tip} aria-hidden="true">
        <Courier />
        <span>{caption}</span>
      </div>
    </>
  )
}

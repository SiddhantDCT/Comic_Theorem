'use client'
import { ChannelNav } from './channels-nav'
import { Ninja, NinjaStage } from '@/components/ninja'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ChevronDown,
  Menu,
  Rss,
  Search,
  X,
  Bookmark,
  Zap,
  PenTool,
  Flame,
  Orbit,
  Sun,
  Moon,
} from 'lucide-react'
import { catalog, type Comic } from '@/lib/catalog'
import { useReader } from './reader'

export function Logo() {
  return (
    <Link className="brand" href="/" aria-label="Comic Theorem home">
      <img className="inky-logo" src="/inky.svg" width="48" height="43" alt="" />
      <span>Comic Theorem</span>
    </Link>
  )
}
export function Avatar({ id }: { id: number }) {
  const Icon = [Zap, PenTool, Flame, Orbit][id] || Zap
  return (
    <span className={'avatar avatar-' + id}>
      <Icon size={21} strokeWidth={2.3} />
    </span>
  )
}
function QuickSearch() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<Comic[]>([])
  const [status, setStatus] = useState('')
  const [index, setIndex] = useState(-1)
  const input = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const { openSeries } = useReader()
  useEffect(() => {
    function press(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'k' &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault()
        setOpen(true)
        requestAnimationFrame(() => input.current?.focus())
      }
    }
    function outside(e: PointerEvent) {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', press)
    window.addEventListener('pointerdown', outside)
    return () => {
      window.removeEventListener('keydown', press)
      window.removeEventListener('pointerdown', outside)
    }
  }, [])
  useEffect(() => {
    if (!open) return
    setIndex(-1)
    setStatus('')
    if (!query.trim()) {
      setHits(catalog.slice(0, 4))
      return
    }
    const controller = new AbortController()
    setStatus('Searching…')
    setHits([])
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/search?view=suggest&limit=5&q=' + encodeURIComponent(query.trim()), {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error()
        const { results } = await res.json()
        if (!controller.signal.aborted) {
          setHits(results)
          setStatus(results.length ? '' : 'No matches. Try a title, creator or genre.')
        }
      } catch {
        if (!controller.signal.aborted) setStatus('Can’t reach search. Try browsing the catalog.')
      }
    }, 150)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, open])
  function close() {
    setOpen(false)
    setQuery('')
    input.current?.blur()
  }
  function go(c?: Comic & { matchedIssue?: string }) {
    if (c?.matchedIssue) router.push('/series/' + c.id + '?issue=' + c.matchedIssue + '#issues')
    else if (c) openSeries(c.id)
    else router.push('/browse' + (query.trim() ? '?q=' + encodeURIComponent(query.trim()) : ''))
    close()
  }
  return (
    <div
      className={'quick' + (open ? ' open' : '')}
      ref={box}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <button
        className="mobile-search icon"
        aria-label="Open search"
        onClick={() => {
          setOpen(true)
          requestAnimationFrame(() => input.current?.focus())
        }}
      >
        <Search />
      </button>
      <div className="search-input">
        <Search size={19} />
        <input
          ref={input}
          placeholder="Search comics..."
          aria-label="Search comics"
          maxLength={100}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') close()
            if (e.key === 'Enter') go(hits[index])
            if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
              e.preventDefault()
              setIndex((i) => Math.min(hits.length - 1, Math.max(-1, i + (e.key === 'ArrowDown' ? 1 : -1))))
            }
          }}
        />
        {open ? (
          <button className="icon" aria-label="Close search" onClick={close}>
            <X size={18} />
          </button>
        ) : (
          <kbd>⌘ K</kbd>
        )}
      </div>
      {open && (
        <div className="suggestions">
          <span className="eyebrow">{query.trim() ? 'Search results' : 'Popular searches'}</span>
          {status === 'Searching…' ? (
            <Ninja label="Searching" size="inline" />
          ) : (
            status && <p role="status">{status}</p>
          )}
          {hits.map((c, i) => (
            <button key={c.id} className={index === i ? 'selected' : ''} onClick={() => go(c)}>
              <img src={'/covers/' + c.id + '.webp'} alt="" width="34" height="50" />
              <span>
                {c.title}
                <small>{(c as Comic & { reason?: string }).reason || c.creator}</small>
              </span>
            </button>
          ))}
          <button className="all-results" onClick={() => go()}>
            {query.trim() ? 'See all results' : 'Browse all titles'} <ArrowRight size={17} />
          </button>
        </div>
      )}
    </div>
  )
}
function ThemeButton({ initial }: { initial: boolean }) {
  const [light, setLight] = useState(initial)
  const title = light ? 'Switch to dark mode' : 'Switch to light mode'
  function swap() {
    const name = light ? 'dark' : 'light'
    document.cookie = 'ct-theme=' + name + '; Path=/; Max-Age=31536000; SameSite=Lax'
    const apply = () => {
      document.documentElement.dataset.theme = name
      setLight(!light)
    }
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      document.startViewTransition(apply)
    else apply()
  }
  return (
    <button aria-label={title} title={title} className="icon theme" onClick={swap}>
      {light ? <Moon size={20} /> : <Sun size={21} />}
    </button>
  )
}
export function Header({ light }: { light: boolean }) {
  const { reader, setProfile, user, setAccount, ready } = useReader()
  const pathname = usePathname()
  const [menu, setMenu] = useState(false)
  return (
    <header>
      <div className="wrap topbar">
        <button
          aria-label="Toggle navigation"
          aria-expanded={menu}
          className="mobile-menu icon"
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
        <Logo />
        <ChannelNav menu={menu} close={() => setMenu(false)} />
        <div className="tools">
          <QuickSearch />
          <ThemeButton initial={light} />
          <Link
            className="icon library-shortcut"
            href="/library"
            onClick={() => setMenu(false)}
            aria-label="My Library"
            title="My Library"
          >
            <Bookmark size={20} fill={pathname === '/library' ? 'currentColor' : 'none'} />
          </Link>
          {!user ? (
            <button
              className="btn primary sign-in"
              onClick={() => {
                setMenu(false)
                setAccount(true)
              }}
            >
              Sign in
            </button>
          ) : (
            <button
              className="profile"
              disabled={!ready}
              aria-label="Reader profile"
              onClick={() => {
                setMenu(false)
                setProfile(true)
              }}
            >
              <Avatar id={reader.avatar} />
              <ChevronDown size={16} strokeWidth={2.4} />
            </button>
          )}
        </div>
      </div>
      {menu && <button className="menu-shade" aria-label="Close menu" onClick={() => setMenu(false)} />}
    </header>
  )
}
export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="footer-brand">
          <Logo />
          <span>
            Built by{' '}
            <a href="https://github.com/SiddhantDCT" target="_blank" rel="noreferrer">
              Siddhant Bhuyar
            </a>
            <small>Cover art belongs to its creators and publishers.</small>
          </span>
        </div>
        <Link
          className="footer-runner"
          href="/dash"
          prefetch={false}
          aria-label="Play Ink Dash with Inky"
          title="Play Ink Dash"
        >
          <NinjaStage scene />
          <span className="footer-game-title">Ink Dash</span>
        </Link>
        <div className="footer-links">
          <Link href="/publishers">Publishers</Link>
          <Link href="/releases">New releases</Link>
          <Link href="/community">Community</Link>
          <Link href="/screen">Movies &amp; TV</Link>
          <a href="/feed.xml">
            <Rss size={16} /> RSS
          </a>
        </div>
      </div>
    </footer>
  )
}

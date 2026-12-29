'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronDown, Shuffle } from 'lucide-react'
import { PauseMotion } from './motion'
import { catalog } from '@/lib/catalog'
import { useReader } from './reader'
type Channel = { name: string; href?: string; links?: string[][] }
const channels: Channel[] = [
  {
    name: 'Comics',
    links: [
      ['Browse catalog', '/browse'],
      ['Manga', '/browse?format=Manga'],
      ['Issue archive', '/archive'],
      ['New releases', '/releases'],
      ['Trending', '/trending'],
      ['Weekly picks', '/weekly'],
      ['Collections', '/collections'],
      ['Publishers', '/publishers'],
      ['Compare prices', '/shop'],
    ],
  },
  {
    name: 'Read',
    links: [
      ['Full episodes', '/read'],
      ['Issue previews', '/read?view=previews'],
      ['My library', '/library'],
      ['Reading queue', '/read?view=queue'],
      ['Reading history', '/read?view=history'],
    ],
  },
  { name: 'Studio', href: '/studio' },
  { name: 'Daily pack', href: '/pack' },
  {
    name: 'Play',
    links: [
      ['Ink Dash', '/dash'],
      ['Panel Street · Genres', '/street'],
      ['Compare characters', '/characters?compare=batman,spider-man'],
    ],
  },
  {
    name: 'Explore',
    links: [
      ['Characters', '/characters'],
      ['News', '/news'],
      ['Trailers & first looks', '/news?view=trailers'],
      ['Movies & TV', '/screen'],
      ['Movies', '/screen?type=Movie'],
      ['TV series', '/screen?type=TV'],
      ['Animation', '/screen?type=Animation'],
      ['Community', '/community'],
    ],
  },
]
export function ChannelNav({ menu, close }: { menu: boolean; close: () => void }) {
  const ref = useRef<HTMLElement>(null)
  const { openSeries } = useReader()
  const path = usePathname()
  const [selected, select] = useState('')
  const timer = useRef(0)
  const pinned = useRef('')
  const reset = () => {
    clearTimeout(timer.current)
    pinned.current = ''
    select('')
    close()
  }
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node) && !(e.target as Element).closest('.mobile-menu')) reset()
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      clearTimeout(timer.current)
      pinned.current = ''
      if (selected) ref.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus()
      else if (menu) document.querySelector<HTMLButtonElement>('.mobile-menu')?.focus()
      if (selected) select('')
      else close()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [menu, selected])
  useEffect(() => {
    reset()
  }, [path])
  useEffect(() => () => clearTimeout(timer.current), [])
  function enter(name: string) {
    if (menu) return
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      if (pinned.current !== name) pinned.current = ''
      select(name)
    }, 135)
  }
  return (
    <nav
      ref={ref}
      className={'channel-nav' + (menu ? ' expanded' : '')}
      aria-label="Main"
      onMouseLeave={() => enter('')}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) select('')
      }}
    >
      {channels.map(({ name, href, links }) => {
        const expanded = selected === name
        const active = href
          ? path.startsWith(href)
          : links?.some(([, link]) => link === path) ||
            (name === 'Comics' && /^\/(series|releases)\//.test(path)) ||
            (name === 'Read' && path.startsWith('/read/'))
        return href ? (
          <Link
            key={name}
            href={href}
            prefetch={false}
            onClick={reset}
            onMouseEnter={() => enter('')}
            aria-current={active ? 'page' : undefined}
          >
            {name}
          </Link>
        ) : (
          <div
            key={name}
            className={'nav-group' + (expanded ? ' is-open' : '')}
            onMouseEnter={() => enter(name)}
          >
            <button
              onClick={() => {
                clearTimeout(timer.current)
                pinned.current = expanded && (menu || pinned.current === name) ? '' : name
                select(pinned.current)
              }}
              className={active ? 'selected' : ''}
              aria-expanded={expanded}
              aria-controls={'menu-' + name.split(' ')[0]}
            >
              {name}
              <ChevronDown size={14} strokeWidth={2.5} />
            </button>
            <div className="nav-panel" id={'menu-' + name.split(' ')[0]} hidden={!expanded}>
              {links?.map(([label, link]) => (
                <Link key={link} href={link} prefetch={false} onClick={reset}>
                  {label}
                  <ArrowUpRight size={15} />
                </Link>
              ))}
              {name === 'Read' && (
                <>
                  <button
                    onClick={() => {
                      reset()
                      openSeries(catalog[Math.floor(Math.random() * catalog.length)].id)
                    }}
                  >
                    <Shuffle size={16} />
                    Surprise me
                  </button>
                  <PauseMotion text />
                </>
              )}
            </div>
          </div>
        )
      })}
    </nav>
  )
}

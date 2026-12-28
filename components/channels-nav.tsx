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
  { name: 'Characters', href: '/characters' },
  {
    name: 'Comics',
    links: [
      ['Browse catalog', '/browse'],
      ['Issue archive', '/archive'],
      ['Daily pack', '/pack'],
      ['New releases', '/releases'],
      ['Manga', '/browse?format=Manga'],
      ['Publishers', '/publishers'],
      ['Collections', '/collections'],
      ['Trending', '/trending'],
      ['Weekly picks', '/weekly'],
    ],
  },
  { name: 'Read', href: '/read' },
  {
    name: 'Movies & TV',
    links: [
      ['All adaptations', '/screen'],
      ['Movies', '/screen?type=Movie'],
      ['TV series', '/screen?type=TV'],
      ['Animation', '/screen?type=Animation'],
    ],
  },
  {
    name: 'Games',
    links: [
      ['Panel Street', '/street'],
      ['Ink Dash', '/street?game=dash'],
    ],
  },
  { name: 'Studio', href: '/studio' },
  { name: 'News', href: '/news' },
  { name: 'Video', href: '/videos' },
  { name: 'Shop', href: '/shop' },
  { name: 'Community', href: '/community' },
  {
    name: 'More',
    links: [
      ['My Library', '/library'],
      ['Reading queue', '/read?view=queue'],
      ['History', '/read?view=history'],
      ['Compare characters', '/characters?compare=batman,spider-man'],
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
          : name === 'More'
            ? path === '/library'
            : links?.some((pair) => pair[1].split('?')[0] === path)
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
              {name === 'More' && (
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

'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BookOpen } from 'lucide-react'
import { useReader } from './reader'
import { webcomic, chapters } from '@/lib/episodes'
type History = { queue: string[]; positions: Record<string, number>; recent: string[]; finished: string[] }
const blank: History = { queue: [], positions: {}, recent: [], finished: [] }
const valid = (id: unknown) => typeof id === 'string' && /^[a-z0-9-]+\/\d+(?:\.\d+)?$/.test(id)
function get(key: string): History {
  try {
    const d = JSON.parse(localStorage.getItem(key) || 'null')
    if (
      !d ||
      ![d.queue, d.recent, d.finished].every((a) => Array.isArray(a) && a.every(valid)) ||
      !d.positions ||
      !Object.values(d.positions).every((n) => Number.isInteger(n) && Number(n) >= 0)
    )
      return blank
    return d
  } catch {
    return blank
  }
}
export function useReading() {
  const { user, ready, notify } = useReader()
  const key = 'ct-room-v1-' + (user?.uid || 'guest')
  const [loaded, set] = useState<{ key: string; data: History }>()
  useEffect(() => {
    if (!ready) return
    const sync = () => set({ key, data: get(key) })
    sync()
    window.addEventListener('storage', sync)
    window.addEventListener('reading-change', sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('reading-change', sync)
    }
  }, [key, ready])
  const active = ready && loaded?.key === key
  const state = active ? loaded.data : blank
  function change(fn: (s: History) => History) {
    if (!active) return
    try {
      localStorage.setItem(key, JSON.stringify(fn(get(key))))
      window.dispatchEvent(new Event('account-edit'))
      window.dispatchEvent(new Event('reading-change'))
    } catch {
      notify('Allow browser storage to keep your reading place.', true)
    }
  }
  function queue(id: string) {
    change((s) => ({
      ...s,
      queue: s.queue.includes(id) ? s.queue.filter((i) => i !== id) : [id, ...s.queue],
    }))
  }
  function queueAll(ids: string[]) {
    change((s) => ({
      ...s,
      queue: [...new Set([...s.queue, ...ids.filter((id) => valid(id) && !s.finished.includes(id))])],
    }))
  }
  function mark(id: string, page: number, done = false) {
    change((s) => ({
      ...s,
      positions: { ...s.positions, [id]: page },
      recent: [id, ...s.recent.filter((i) => i !== id)].slice(0, 24),
      finished: done ? [id, ...s.finished.filter((i) => i !== id)] : s.finished,
      queue: done ? s.queue.filter((i) => i !== id) : s.queue,
    }))
  }
  function restart(id: string) {
    change((s) => ({
      ...s,
      positions: { ...s.positions, [id]: 0 },
      recent: [id, ...s.recent.filter((i) => i !== id)].slice(0, 24),
      finished: s.finished.filter((i) => i !== id),
    }))
  }
  return { state, active, queue, mark, queueAll, restart }
}
export function ReadLink({ className, series = false }: { className: string; series?: boolean }) {
  const { state } = useReading()
  const last = state.recent.find(
    (id) => (!series || id.startsWith(webcomic + '/')) && !state.finished.includes(id),
  )
  const next = chapters.find((c) => !state.finished.includes(c.id))
  const queued = !series && state.queue[0]
  const link = last || queued || next?.id || chapters[0].id
  return (
    <Link className={className} href={'/read/' + link} prefetch={false}>
      <BookOpen size={19} />
      {last
        ? 'Continue reading'
        : queued
          ? 'Read my queue'
          : state.finished.some((id) => id.startsWith(webcomic + '/')) && next
            ? 'Continue reading'
            : 'Start reading'}
    </Link>
  )
}

import { publisherName } from './publishers'
import calendar from '../data/calendar.json'
import { readText } from './protection'
import { offerIndex } from './offers'
import { cache } from 'react'
import { getCache } from '@vercel/functions'
import initial from '../data/snapshot.json'
import type { Snapshot } from './sources'

const key = 'catalog-v7'
const store = getCache({ namespace: 'comic-theorem' })
const fallback: Snapshot = { weeks: calendar, offers: offerIndex, ...initial }
export async function latest(): Promise<Snapshot> {
  try {
    const snapshot = (await store.get(key)) as Snapshot | null
    if (
      snapshot?.books?.length === fallback.books.length &&
      snapshot.releases?.length &&
      snapshot.attempted >= fallback.attempted
    )
      return {
        ...snapshot,
        books: snapshot.books.map((b) => ({ ...b, publisher: publisherName(b.publisher) })),
        weeks: snapshot.weeks?.map((w) => ({
          ...w,
          items: w.items.map((i) => ({ ...i, publisher: publisherName(i.publisher) })),
        })),
      }
  } catch {
    console.warn('Using bundled catalog')
  }
  return fallback
}
export const currentCatalog = cache(latest)
export function summary(snapshot: Snapshot) {
  const refreshed = snapshot.books.filter((b) => b.refreshed.slice(0, 10) === snapshot.attempted.slice(0, 10))
  return {
    offersChecked: Object.values(snapshot.offers || {}).filter(
      (o) => o.checked.slice(0, 10) === snapshot.attempted.slice(0, 10),
    ).length,
    titles: snapshot.books.length,
    checkedAt: snapshot.attempted,
    refreshed: refreshed.length,
    calendarIssues: snapshot.weeks?.reduce((sum, w) => sum + w.items.length, 0) ?? 0,
    calendarWeeks: snapshot.weeks?.map((w) => ({ date: w.date, checked: w.checked })),
    latestReleases: snapshot.releases.length,
    releasesCheckedAt: snapshot.releaseDate,
  }
}
export async function daily() {
  const previous = await latest()
  const date = new Date().toISOString().slice(0, 10)
  const last = await store.get(key + '-run')
  if (last === date) return { ...summary(previous), status: 'current' }
  if (await store.get(key + '-busy')) return { ...summary(previous), status: 'running' }
  await store.set(key + '-busy', true, { ttl: 300 })
  try {
    const started = Date.now()
    const { refresh } = await import('./sources')
    const next = await refresh(
      previous,
      async (url) => {
        if (Date.now() - started > 230000) throw Error('Refresh time limit')
        const response = await fetch(url, {
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(12500),
          headers: { 'User-Agent': 'ComicTheorem/2.1 (+https://comic-theorem.vercel.app)' },
        })
        if (!response.ok) throw Error(new URL(url).hostname + ' responded ' + response.status)
        return readText(response, 3_000_000)
      },
      800,
    )
    const updated = next.books.filter((b, i) => b.refreshed !== previous.books[i].refreshed).length
    if (
      next.weeks?.some((w) => !previous.weeks?.some((old) => old === w)) ||
      updated ||
      next.releaseDate !== previous.releaseDate ||
      next.offers !== previous.offers
    )
      await store.set(key, next, { ttl: 2592000 })
    await store.set(key + '-run', date, { ttl: updated >= next.books.length * 0.9 ? 86400 : 10800 })
    return {
      ...summary(next),
      updated,
      status: updated === next.books.length ? 'complete' : updated ? 'partial' : 'unavailable',
    }
  } finally {
    await store.delete(key + '-busy')
  }
}

import { getCache } from '@vercel/functions'
import data from '../data/volumes.json'
import guides from '../data/issue-guide.json'
import { issueDirectory, volumeList, type Volume, type IssueBrief } from './volume-sources'
import { readText } from './protection'
import type { Comic } from './sources'

const bundled: Record<string, Volume[]> = data
const briefs: Record<string, Record<string, IssueBrief>> = guides
const store = getCache({ namespace: 'comic-theorem-volumes' })
export async function shelf(id: string) {
  const baseline = bundled[id] || []
  try {
    const stored = (await store.get(id)) as {
      checked: string
      volumes: Volume[]
      guide: Record<string, IssueBrief>
    } | null
    if (stored?.guide && stored.volumes.length >= baseline.length) return stored
  } catch {}
  return { checked: '', volumes: baseline, guide: briefs[id] || {} }
}
async function read(url: string) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(6400),
    redirect: 'error',
    cache: 'no-store',
    headers: { 'User-Agent': 'ComicTheorem/2.1 (+https://comic-theorem.vercel.app)' },
  })
  if (!response.ok) throw Error('Volume source unavailable')
  return readText(response, 3_000_000)
}
export async function refreshShelf(book: Comic, volumes: Volume[]) {
  const day = new Date().toISOString().slice(0, 10)
  try {
    const guide = { ...briefs[book.id] }
    const fresh = await volumeList(book, volumes, async (url) => {
      const html = await read(url)
      if (url === book.source && book.issues.length) Object.assign(guide, issueDirectory(url, html))
      return html
    })
    await store.set(book.id, { checked: day, volumes: fresh, guide }, { ttl: 2592000 })
    return fresh
  } catch {
    return volumes
  }
}

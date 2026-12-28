import { publisherName } from './publishers'
import { getCache } from '@vercel/functions'
import { cache } from 'react'
import { refreshDispatch, type Dispatch } from './dispatch'
import { readText } from './protection'
import initial from '../data/dispatch.json'
import shows from '../data/screen.json'

const store = getCache({ namespace: 'comic-theorem' })
const key = 'channels-v1'
export type Adaptation = (typeof shows)[number]
type Archive = { press: Dispatch; screen: Adaptation[]; attempted: string }
const defaults: Archive = { press: initial, screen: shows, attempted: '' }
async function readArchive(): Promise<Archive> {
  try {
    const data = (await store.get(key)) as Archive | null
    if (
      data?.press?.dc?.length &&
      data.press.image?.length &&
      data.press.idw?.length &&
      data.press.videos?.length &&
      data.screen?.length === shows.length
    ) {
      const image = data.press.image.map((story) => ({ ...story, source: publisherName(story.source) }))
      return { ...data, press: { ...data.press, image } }
    }
  } catch {}
  return defaults
}
export const channels = cache(readArchive)
async function download(url: string) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(7500),
    cache: 'no-store',
    redirect: 'error',
    headers: { 'User-Agent': 'ComicTheorem/2.2 (+https://comic-theorem.vercel.app)' },
  })
  if (!res.ok) throw Error('Provider unavailable')
  return readText(res, 3_500_000)
}
export async function refreshChannels() {
  const previous = await readArchive()
  const attempted = new Date().toISOString()
  if (previous.attempted.startsWith(attempted.slice(0, 10))) return { status: 'current' }
  if (await store.get(key + '-busy')) return { status: 'running' }
  await store.set(key + '-busy', true, { ttl: 300 })
  try {
    const { next: press, updated } = await refreshDispatch(previous.press, download)
    const screen = previous.screen.slice()
    let series = 0
    const until = Date.now() + 65000
    for (const [i, show] of screen.entries()) {
      if (!show.tvId || Date.now() > until) continue
      try {
        const record = JSON.parse(await download('https://api.tvmaze.com/shows/' + show.tvId))
        if (record.id !== show.tvId || record.name !== show.title || record.url !== show.url) continue
        const detail = [record.type, record.network?.name || record.webChannel?.name, record.status].filter(
          Boolean,
        )
        if (!detail.length || !detail.every((x) => typeof x === 'string' && x.length < 100)) continue
        screen[i] = { ...show, detail: detail.join(' · ') }
        series++
      } catch {}
      await new Promise((r) => setTimeout(r, 650))
    }
    await store.set(key, { press, screen, attempted }, { ttl: 2592000 })
    return {
      status: updated === 4 && series === shows.filter((s) => s.tvId).length ? 'complete' : 'partial',
      feeds: updated,
      series,
    }
  } finally {
    await store.delete(key + '-busy')
  }
}

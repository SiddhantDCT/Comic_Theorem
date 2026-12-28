import { parseWeek, wednesdays, scheduleUrl, type Week } from './calendar'
import { type Offer, offerIndex, lookup, verifyOffers } from './offers'
import { attr, byId, documentOf, elements, inside, textOf } from './html'
import { z } from 'zod'
import editions from '../data/editions.json'

type Edition = (typeof editions)[number]
export type Comic = Edition & {
  description: string
  refreshed: string
  originalTitle: string
  creators: string[]
  status: string
  score: number | null
  ratingCount: number | null
  followers: number | null
  issues: string[]
  chapters: number | null
  subjects: string[]
  published: string
  language: string
}
export type Release = { title: string; cover: string; url: string; score: number | null; reviews: number }
export type Snapshot = {
  weeks?: Week[]
  offers?: Record<string, Offer>
  books: Comic[]
  releases: Release[]
  attempted: string
  releaseDate: string
}
type Read = (url: string) => Promise<string>
const now = () => new Date().toISOString()
const unique = (items: string[]) => [...new Set(items.filter(Boolean))]
const number = (v: string | number | undefined | null) =>
  Number(v) > 0 && Number.isFinite(Number(v)) ? Number(v) : null
const score = (v: string | number | undefined | null) =>
  number(v) && Number(v) <= 10 ? Math.round(Number(v) * 10) / 10 : null
const trim = (v: string) => v.replace(/\s+/g, ' ').trim()
function plain(text: string) {
  const out = trim(
    text
      .split(/\n\s*(?:---|\*\*(?:Notes?|Links?|Awards?)|\[\d+\]:)/i)[0]
      .replace(/^From [^:\n]{1,38}:\s*/i, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\*\*|__|\[\d+\]/g, ''),
  )
  if (out.length < 18 || out.includes('<script')) throw Error('Incomplete synopsis')
  return out.length > 1450 ? out.slice(0, 1449).replace(/\s+\S*$/, '') + '…' : out
}
function base(e: Edition, description: string): Comic {
  return {
    ...e,
    description: plain(description),
    refreshed: now(),
    originalTitle: e.title,
    creators: e.creator.split(' & '),
    status: e.total ? 'Completed' : '',
    score: null,
    ratingCount: null,
    followers: null,
    issues: [],
    chapters: null,
    subjects: [],
    published: String(e.year),
    language: 'English',
  }
}
export function seriesPage(e: Edition, html: string) {
  const page = documentOf(html)
  const section = inside(page, 'issue-details')
  const title = textOf(elements(section, 'h1')[0]).replace(/\s+\(\d{4}\)$/, '')
  if (!title || !inside(section, 'issue-subhead')) throw Error('Missing series')
  const prefix = new URL(e.source).pathname + '/'
  const data = base(e, textOf(byId(page, 'description')))
  const dates = textOf(elements(inside(section, 'issue-subhead'), 'span').at(-1))
  const rows = elements(page, 'tr').flatMap((row) => {
    const links = elements(row, 'a')
    const path = links
      .map((l) => attr(l, 'href'))
      .find((path) => path.startsWith(prefix) && /^\d+(\.\d+)?$/.test(path.slice(prefix.length)))
    return path ? [{ number: path.slice(prefix.length), links }] : []
  })
  if (!rows.length) throw Error('Series identity changed')
  const issues = unique(rows.map((row) => row.number))
  const first = rows.find((row) => row.number === '1') || rows[rows.length - 1]
  const credits = unique(
    first.links.filter((a) => attr(a, 'href').includes('/writer-artist/')).map((a) => textOf(a)),
  )
  const reviews = inside(section, 'review-section')
  const count = number(textOf(inside(reviews, 'review-count')).replace(/\D/g, ''))
  const critic = elements(reviews, undefined, 'review').find((e) => !attr(e, 'class').includes('user'))
  return {
    ...data,
    title,
    originalTitle: title,
    creator: credits.length ? credits.join(' & ') : e.creator,
    creators: credits.length ? credits : data.creators,
    year: Number(dates.match(/\d{4}/)?.[0]) || e.year,
    published: /\d{4}/.test(dates) ? dates : data.published,
    status: dates.includes('Present') ? 'Ongoing' : data.status,
    score: score(textOf(elements(critic, 'span')[0])),
    ratingCount: count,
    followers: number(textOf(byId(page, 'pull-lists-tab')).replace(/\D/g, '')),
    issues,
  }
}

const manga = z.object({
  id: z.string(),
  attributes: z.object({
    title: z.record(z.string(), z.string()),
    year: z.number().nullable(),
    description: z.object({ en: z.string() }),
    status: z.string(),
    lastChapter: z.string().nullable(),
    lastVolume: z.string().nullable(),
    tags: z.array(
      z.object({ attributes: z.object({ name: z.object({ en: z.string() }), group: z.string() }) }),
    ),
  }),
  relationships: z.array(
    z.object({ type: z.string(), attributes: z.object({ name: z.string().optional() }).optional() }),
  ),
})

function mangaBook(
  e: Edition,
  item: unknown,
  metrics?: { rating?: { bayesian?: number }; follows?: number },
) {
  const { attributes: a, relationships, id } = manga.parse(item)
  if (!e.source.endsWith('/' + id)) throw Error('Mismatched edition')
  const book = base(e, a.description.en)
  const subjects = unique(
    a.tags
      .filter((t) => t.attributes.group === 'genre' || t.attributes.group === 'theme')
      .map((t) => t.attributes.name.en),
  )
  const creators = unique(
    relationships.filter((c) => ['author', 'artist'].includes(c.type)).map((c) => c.attributes?.name || ''),
  )
  return {
    ...book,
    subjects,
    creators: creators.length ? creators : book.creators,
    originalTitle: Object.values(a.title)[0] || e.title,
    language: 'Japanese',
    year: a.year || e.year,
    published: String(a.year || e.year),
    status: a.status[0].toUpperCase() + a.status.slice(1),
    chapters: number(a.lastChapter),
    total: number(a.lastVolume) || e.total,
    score: score(metrics?.rating?.bayesian),
    followers: number(metrics?.follows),
  }
}

export function releasesPage(html: string): Release[] {
  const entries = new Map<string, Release>()
  for (const a of elements(documentOf(html), 'a', 'cover-image')) {
    const path = attr(a, 'href'),
      image = elements(a, 'img')[0],
      src = attr(image, 'src')
    const title = trim(attr(image, 'alt'))
    if (
      !title ||
      !/^\/comic-books\/reviews\/[\w!()-]+\/[\w!()-]+\/[\w.-]+$/i.test(path) ||
      !src.startsWith('https://images.comicbookroundup.com/img/covers/')
    )
      continue
    entries.set(path, {
      title,
      cover: src.replace('_small.', '.'),
      url: 'https://comicbookroundup.com' + path,
      score: score(textOf(inside(a.parentNode, 'review'))),
      reviews: number(textOf(inside(a.parentNode, 'review-count')).replace(/\D/g, '')) || 0,
    })
    if (entries.size === 24) break
  }
  if (entries.size < 4) throw Error('Missing releases')
  return Array.from(entries.values())
}
async function single(e: Edition, read: Read) {
  if (e.source.startsWith('https://openlibrary.org/')) {
    const work = JSON.parse(await read(e.source + '.json'))
    if (work.key !== new URL(e.source).pathname) throw Error('Work changed')
    const data = base(e, work.description?.value || work.description)
    data.originalTitle = work.title
    data.subjects = (work.subjects || []).filter((v: unknown) => typeof v === 'string').slice(0, 8)
    return data
  }
  const html = await read(e.source)
  if (e.source.startsWith('https://comicbookroundup.com/')) return seriesPage(e, html)
  if (e.id === 'pepper-carrot') {
    if (!html.includes('ep39_The-Tavern') || !html.includes('Pepper')) throw Error('Episode listing changed')
    return {
      ...base(
        e,
        'Pepper is a young witch learning the magic of Chaosah. Her orange cat Carrot keeps her company through potion contests, magical mishaps and adventures across Hereva.',
      ),
      status: '',
      originalTitle: 'Pepper&Carrot',
    }
  }
  const desc = elements(documentOf(html), 'meta').find((el) => attr(el, 'name') === 'description')
  return base(e, attr(desc, 'content'))
}

export async function refresh(previous: Snapshot | undefined, read: Read, pace = 400): Promise<Snapshot> {
  const books = new Map(previous?.books.map((c) => [c.id, c]))
  let releases = previous?.releases || [],
    releaseDate = previous?.releaseDate || ''
  let offers = previous?.offers || offerIndex
  const jobs: Array<() => Promise<void>> = []
  jobs.push(async () => {
    offers = verifyOffers(offers, await read(lookup))
  })
  jobs.push(async () => {
    releases = releasesPage(await read('https://comicbookroundup.com/'))
    releaseDate = now()
  })
  const weeks = new Map(previous?.weeks?.map((w) => [w.date, w]))
  for (const date of wednesdays())
    jobs.push(async () => {
      weeks.set(date, parseWeek(date, await read(scheduleUrl(date))))
    })
  const md = editions.filter((e) => e.source.startsWith('https://mangadex.org/'))
  for (let i = 0; i < md.length; i += 12) {
    const batch = md.slice(i, i + 12)
    jobs.push(async () => {
      const ids = batch.map((e) => e.source.split('/').pop()!)
      const records = JSON.parse(
        await read(
          'https://api.mangadex.org/manga?limit=20&includes[]=artist&includes[]=author&contentRating[]=safe&contentRating[]=suggestive&contentRating[]=erotica&' +
            ids.map((id) => 'ids[]=' + id).join('&'),
        ),
      )
      const stats = await read(
        'https://api.mangadex.org/statistics/manga?' + ids.map((id) => 'manga[]=' + id).join('&'),
      )
        .then((v) => JSON.parse(v).statistics)
        .catch(() => null)
      for (const item of records.data) {
        const edition = batch.find((e) => e.source.endsWith('/' + item.id))
        if (!edition) continue
        try {
          const prior = books.get(edition.id)
          const updated = mangaBook(edition, item, stats?.[item.id])
          if (!stats?.[item.id] && prior) {
            updated.score = prior.score
            updated.followers = prior.followers
          }
          books.set(edition.id, updated)
        } catch {
          console.warn('Invalid manga metadata', edition.id)
        }
      }
    })
  }
  for (const e of editions.filter((e) => !md.includes(e)))
    jobs.push(async () => {
      books.set(e.id, await single(e, read))
    })
  let job = 0
  async function worker() {
    while (job < jobs.length) {
      const index = job++
      try {
        await jobs[index]()
      } catch (error) {
        console.warn(
          'Source unavailable',
          index,
          error instanceof Error ? error.message.slice(0, 110) : 'Fetch failed',
        )
      }
      if (pace) await new Promise((resolve) => setTimeout(resolve, pace))
    }
  }
  await Promise.all([worker(), worker(), worker()])
  const ordered = editions.map((e) => books.get(e.id))
  if (ordered.some((e) => !e) || !releases.length)
    throw Error(
      'No complete snapshot available. Missing ' +
        editions
          .filter((e) => !books.has(e.id))
          .map((e) => e.id)
          .join(','),
    )
  return {
    weeks: [...weeks.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4),
    offers,
    books: ordered as Comic[],
    releases,
    releaseDate,
    attempted: now(),
  }
}

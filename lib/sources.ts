import { type Offer, offerIndex, lookup, verifyOffers } from './offers'
import { load } from 'cheerio'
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
  const $ = load(html)
  const section = $('.issue-details').first()
  const title = trim(section.find('h1').text()).replace(/\s+\(\d{4}\)$/, '')
  if (!title || !section.find('.issue-subhead').length) throw Error('Missing series')
  const source = new URL(e.source)
  const data = base(e, $('#description').text())
  const dates = trim(section.find('.issue-subhead span').last().text())
  if (
    !section
      .find('a[href]')
      .toArray()
      .some((a) =>
        $(a)
          .attr('href')
          ?.startsWith(source.pathname + '/'),
      ) &&
    !$('a[href]')
      .toArray()
      .some((a) =>
        $(a)
          .attr('href')
          ?.startsWith(source.pathname + '/'),
      )
  )
    throw Error('Series identity changed')
  const issueRows = $('tr').filter((_, row) =>
    $(row)
      .find('td a[href]')
      .toArray()
      .some((a) => {
        const path = $(a).attr('href') || ''
        return (
          path.startsWith(source.pathname + '/') &&
          /^\d+(\.\d+)?$/.test(path.slice(source.pathname.length + 1))
        )
      }),
  )
  const issues = unique(
    issueRows.toArray().map((row) =>
      $(row)
        .find('a[href^="' + source.pathname + '/"]')
        .first()
        .text()
        .trim(),
    ),
  ).filter((i) => /^\d+(\.\d+)?$/.test(i))
  const first = issueRows.filter((_, row) => $(row).find('a[href="' + source.pathname + '/1"]').length > 0)
  const credits = unique(
    (first.length ? first : issueRows.last())
      .find('a[href*="/writer-artist/"]')
      .toArray()
      .map((a) => trim($(a).text())),
  )
  const reviews = section.find('.review-section')
  const count = number(reviews.find('.review-count').first().text().replace(/\D/g, ''))
  return {
    ...data,
    title,
    originalTitle: title,
    creator: credits.length ? credits.join(' & ') : e.creator,
    creators: credits.length ? credits : data.creators,
    year: Number(dates.match(/\d{4}/)?.[0]) || e.year,
    published: /\d{4}/.test(dates) ? dates : data.published,
    status: dates.includes('Present') ? 'Ongoing' : data.status,
    score: score(reviews.find('.review:not(.user) span').first().text()),
    ratingCount: count,
    followers: number($('#pull-lists-tab').text().replace(/\D/g, '')),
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
  const $ = load(html),
    entries = new Map<string, Release>()
  $('a.cover-image').each((_, el) => {
    const a = $(el),
      path = a.attr('href') || '',
      image = a.find('img'),
      src = image.attr('src') || ''
    const title = trim(image.attr('alt') || '')
    if (
      !title ||
      !/^\/comic-books\/reviews\/[\w!()-]+\/[\w!()-]+\/[\w.-]+$/i.test(path) ||
      !src.startsWith('https://images.comicbookroundup.com/img/covers/')
    )
      return
    entries.set(path, {
      title,
      cover: src.replace('_small.', '.'),
      url: 'https://comicbookroundup.com' + path,
      score: score(a.parent().find('.review span').text()),
      reviews: number(a.parent().find('.review-count').text().replace(/\D/g, '')) || 0,
    })
    if (entries.size === 24) return false
  })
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
  const $ = load(html)
  return base(e, $('meta[name=description]').attr('content') || '')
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
  return { offers, books: ordered as Comic[], releases, releaseDate, attempted: now() }
}

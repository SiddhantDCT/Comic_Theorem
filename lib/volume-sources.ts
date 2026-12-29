import { attr, byId, documentOf, elements, inside, textOf } from './html'
import type { Comic } from './sources'

export type Volume = {
  title: string
  url: string
  number?: number
  image?: string
  format?: string
  issues?: string[]
  date?: string
  price?: string
  isbn?: string
  score?: string
  count?: number
  about?: string
  digital?: string
  digitalDate?: string
}

const roundup = 'https://comicbookroundup.com'
const extra: Record<string, string> = {
  monstress: 'image-comics/monstress-(2015)',
  'department-of-truth': 'image-comics/the-department-of-truth-(2020)',
  'something-is-killing-the-children': 'boom-studios/something-is-killing-the-children-(2019)',
  sandman: 'vertigo/sandman',
  'v-for-vendetta': 'vertigo/v-for-vendetta',
  hellboy: 'dark-horse-comics/hellboy',
}
export function tradeSource(book: Comic) {
  if (book.source.startsWith(roundup + '/comic-books/reviews/')) return book.source
  if (extra[book.id]) return roundup + '/comic-books/reviews/' + extra[book.id]
}
function excerpt(raw: string) {
  let text = raw
    .replace(/\s+more$/, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (/[âÃÂ]/.test(text)) {
    const decoded = Buffer.from(
      text
        .replaceAll('€', '\x80')
        .replaceAll('™', '\x99')
        .replaceAll('œ', '\x9c')
        .replaceAll('”', '\x94')
        .replaceAll('“', '\x93')
        .replaceAll('–', '\x96')
        .replaceAll('—', '\x97'),
      'latin1',
    ).toString()
    if (!decoded.includes('�')) text = decoded
  }
  return text.length > 340 ? text.slice(0, 338).replace(/\s+\S*$/, '') + '…' : text
}
export function tradeList(source: string, html: string): Volume[] {
  const path = new URL(source).pathname.replace('/reviews/', '/trades/') + '/'
  const page = documentOf(html)
  const table = byId(page, 'trades')
  const rows = new Map<string, Volume>()
  for (const row of elements(table, 'tr')) {
    const link = elements(row, 'a').find((a) => attr(a, 'href').startsWith(path))
    const href = attr(link, 'href')
    const title = textOf(link)
    if (!title || !/^[\w.()!-]+$/.test(href.slice(path.length))) continue
    const url = roundup + href
    const score = textOf(inside(inside(row, 'critic-rating'), 'review'))
    const count = Number(textOf(elements(row, 'td').at(-1)))
    rows.set(url, {
      title,
      url,
      score: /^\d+(\.\d+)?$/.test(score) ? score : undefined,
      count: count || undefined,
    })
  }
  return [...rows.values()]
}
export function tradeDetails(source: string, v: Volume, html: string): Volume {
  const page = documentOf(html)
  const path = new URL(source).pathname
  const details = inside(page, 'issue-details')
  const title = elements(details, 'h1')[0]
  const ref = elements(page, 'meta').find((el) => attr(el, 'property') === 'og:url')
  if (attr(elements(title, 'a')[0], 'href') !== path || (ref && attr(ref, 'content') !== v.url))
    throw Error('Unrelated edition')
  const image = attr(elements(details, 'img', 'current')[0], 'src')
  const info = elements(inside(details, 'issue-info'), 'tr')
    .map((row) => elements(row, 'td'))
    .find(([, cell]) =>
      elements(cell, 'a').some((a) => attr(a, 'href').startsWith('/comic-books/release-dates/')),
    )
  const date = attr(elements(info?.[1], 'a')[0], 'href').match(/\d{4}-\d\d-\d\d$/)?.[0]
  const format = textOf(info?.[0]).replace(/:$/, '')
  const price = textOf(elements(info?.[1], 'span')[0])
  const issues = elements(page, 'td', 'issues').flatMap((cell) => {
    const href = attr(elements(cell, 'a')[0], 'href')
    const n = href.slice(path.length + 1)
    return href.startsWith(path + '/') && /^\d+(\.\d+)?$/.test(n) ? [n] : []
  })
  return {
    ...v,
    date,
    format: format || undefined,
    price: /^\$[\d.]+$/.test(price) ? price : undefined,
    about: excerpt(textOf(byId(page, 'description'))) || undefined,
    image: image.startsWith('https://images.comicbookroundup.com/img/covers/') ? image : undefined,
    issues: issues.length ? [...new Set(issues)] : undefined,
  }
}
export function mangaThumbnail(book: Comic, volume?: Volume) {
  const prefix = 'https://uploads.mangadex.org/covers/' + book.source.split('/').pop() + '/'
  if (
    book.format === 'Manga' &&
    volume?.image?.startsWith(prefix) &&
    /^[\da-f-]{36}\.(png|jpe?g|webp)\.256\.jpg$/i.test(volume.image.slice(prefix.length))
  )
    return volume.image
}
export type Read = (url: string) => Promise<string>
export async function mangaVolumes(book: Comic, read: Read) {
  const id = book.source.split('/').pop()!
  const titles = new Map<number, Volume>()
  for (let offset = 0; offset < 500; offset += 100) {
    const payload = JSON.parse(
      await read(
        'https://api.mangadex.org/cover?manga[]=' +
          id +
          '&limit=100&order[volume]=asc&locales[]=ja&offset=' +
          offset,
      ),
    )
    if (payload.result !== 'ok' || !Array.isArray(payload.data)) throw Error('Invalid cover response')
    for (const item of payload.data) {
      const a = item.attributes,
        n = Number(a?.volume)
      if (
        !a ||
        a.locale !== 'ja' ||
        !Number.isInteger(n) ||
        n < 1 ||
        n > 999 ||
        (book.total && n > book.total) ||
        titles.has(n) ||
        !/^[\da-f-]{36}\.(png|jpg|jpeg|webp)$/i.test(a.fileName) ||
        !item.relationships?.some((x: { type: string; id: string }) => x.type === 'manga' && x.id === id)
      )
        continue
      titles.set(n, {
        number: n,
        title: 'Volume ' + n,
        url: book.source + '?tab=art',
        format: 'Japanese edition',
        image: 'https://uploads.mangadex.org/covers/' + id + '/' + a.fileName + '.256.jpg',
      })
    }
    if (offset + 100 >= payload.total) break
  }
  return [...titles.values()].sort((a, b) => a.number! - b.number!)
}
const normalize = (s: string) =>
  s
    .toLowerCase()
    .replaceAll('×', 'x')
    .replace(/[^a-z0-9]/g, '')
export function addDigital(book: Comic, volumes: Volume[], raw: string) {
  if (
    ['vinland-saga', 'goodnight-punpun', 'vagabond', 'monster', '20th-century-boys', 'slam-dunk'].includes(
      book.id,
    )
  )
    return
  const results = JSON.parse(raw).results
  for (const d of results) {
    const match = /^(.+?)\s*,?\s+vol(?:ume|\.)?\s*(\d+)$/i.exec(d.trackName)
    if (
      !match ||
      normalize(match[1]) !== normalize(book.title) ||
      !d.artistName ||
      !normalize(d.artistName).startsWith(normalize(book.creator.split(' & ')[0])) ||
      !/^https:\/\/books\.apple\.com\/us\/book\/[\w%-]+\/id\d+/.test(d.trackViewUrl)
    )
      continue
    const volume = volumes.find((v) => v.number === Number(match[2]))
    if (!volume || volume.digital) continue
    volume.digital = d.trackViewUrl.split('?')[0]
    volume.digitalDate = d.releaseDate?.slice(0, 10)
    if (d.description) volume.about = excerpt(textOf(documentOf(d.description)))
  }
}
export async function volumeList(book: Comic, previous: Volume[], read: Read, limit = 6) {
  if (book.source.startsWith('https://mangadex.org/')) {
    const list = await mangaVolumes(book, read)
    if (!list.length || list.length < previous.length) return previous
    const added = list.some((v) => !previous.some((old) => old.number === v.number))
    if (added || limit === Infinity) {
      const q = encodeURIComponent(book.title + ' ' + book.creator.split(' & ')[0])
      try {
        addDigital(
          book,
          list,
          await read(
            'https://itunes.apple.com/search?country=us&media=ebook&entity=ebook&limit=200&term=' + q,
          ),
        )
      } catch {}
    }
    return list.map((v) => ({ ...previous.find((old) => old.number === v.number), ...v }))
  }
  const source = tradeSource(book)
  if (!source) return previous
  const list = tradeList(source, await read(source))
  if (!list.length) return previous
  const saved = new Map(previous.map((v) => [v.url, v]))
  for (const v of list) {
    const known = saved.get(v.url)
    let volume = { ...known, ...v }
    if ((!known || !known.image || limit === Infinity) && limit > 0) {
      limit--
      try {
        volume = tradeDetails(source, volume, await read(v.url))
      } catch {}
    }
    saved.set(v.url, volume)
  }
  return [...saved.values()]
}

export type IssueBrief = { writers?: string; artists?: string; critic?: string; reader?: string }
export function issueDirectory(source: string, html: string) {
  const page = documentOf(html)
  const prefix = new URL(source).pathname + '/'
  const index: Record<string, IssueBrief> = {}
  for (const row of elements(byId(page, 'issues'), 'tr')) {
    const cells = elements(row, 'td')
    const path = attr(elements(cells[1], 'a')[0], 'href')
    const number = path.slice(prefix.length)
    if (!path.startsWith(prefix) || !/^\d+(\.\d+)?$/.test(number)) continue
    const creators = (i: number) =>
      [
        ...new Set(
          elements(cells[i], 'a')
            .filter((a) => attr(a, 'href').startsWith('/comic-books/writer-artist/'))
            .map((a) => textOf(a)),
        ),
      ].join(', ') || undefined
    const rating = (type: string) =>
      textOf(inside(inside(cells[0], type + '-rating'), 'review')).match(/^\d+(?:\.\d+)?$/)?.[0]
    index[number] = {
      writers: creators(2),
      artists: creators(3),
      critic: rating('critic'),
      reader: rating('user'),
    }
  }
  return index
}

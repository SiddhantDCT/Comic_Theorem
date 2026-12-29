import { publisherName } from './publishers'
import { catalog, type Comic } from './catalog'

export type Filters = {
  status?: string
  access?: string
  year?: string
  author?: string
  artist?: string
  q?: string
  genre?: string
  format?: string
  publisher?: string
  sort?: string
}
export const facets = {
  genre: [...new Set(catalog.flatMap((c) => c.genres))].sort(),
  publisher: [...new Set(catalog.map((c) => c.publisher))].sort(),
  format: [...new Set(catalog.map((c) => c.format))].sort(),
}
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/×/g, 'x')
    .replace(/[^a-z0-9]/g, '')

export function search({ q = '', genre, publisher, format, sort }: Filters, books = catalog) {
  const searchable = books.map((c) =>
    [
      c.title,
      c.originalTitle,
      c.creator,
      c.publisher,
      c.format,
      ...c.genres,
      ...c.creators,
      ...c.subjects,
    ].map(normalize),
  )
  const words = q.slice(0, 100).split(/\s+/).map(normalize).filter(Boolean)
  if (q.trim() && !words.length) return []
  const key = normalize(q)
  const results = books.filter(
    (c, i) =>
      (!genre || c.genres.includes(genre)) &&
      (!publisher || c.publisher === publisherName(publisher)) &&
      (!format || c.format === format) &&
      words.every((word) => searchable[i].some((s) => s.includes(word))),
  )
  if (sort === 'score') return results.sort((a, b) => (b.score || 0) - (a.score || 0))
  if (sort === 'newest') return results.sort((a, b) => b.year - a.year)
  if (sort === 'oldest') return results.sort((a, b) => a.year - b.year)
  if (sort === 'title') return results.sort((a, b) => a.title.localeCompare(b.title))
  if (key) {
    const score = (c: Comic) =>
      normalize(c.title) === key
        ? 3
        : normalize(c.title).startsWith(key)
          ? 2
          : normalize(c.title).includes(key)
            ? 1
            : 0
    results.sort((a, b) => score(b) - score(a))
  }
  return results
}

export function weekly(date = new Date(), books = catalog) {
  const week = Math.floor((date.getTime() - Date.UTC(2024, 0, 1)) / 604800000)
  const start = new Date(Date.UTC(2024, 0, 1) + week * 604800000)
  const picks = Array.from(
    { length: 6 },
    (_, i) => books[((((week * 6 + i) * 17) % catalog.length) + catalog.length) % catalog.length],
  )
  return { start, picks }
}
export function recommendations(seeds: Comic[], exclude = new Set(seeds.map((c) => c.id))) {
  const score = (c: Comic) =>
    seeds.reduce(
      (s, seed) =>
        s +
        (seed.format === c.format ? 2 : 0) +
        (seed.creator === c.creator ? 5 : 0) +
        (seed.publisher === c.publisher ? 1 : 0) +
        c.genres.filter((g) => seed.genres.includes(g)).length * 3,
      0,
    )
  return catalog
    .filter((c) => !exclude.has(c.id))
    .map((c) => ({ c, s: score(c) }))
    .sort((a, b) => b.s - a.s)
    .map(({ c }) => c)
}

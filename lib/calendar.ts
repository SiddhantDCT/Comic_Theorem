import { documentOf, elements, inside, textOf, attr } from './html'
export type Listing = { title: string; publisher: string; url: string; score: number | null; reviews: number }
export type Week = { date: string; items: Listing[]; checked: string }
export function wednesdays(day = new Date()) {
  const latest =
    Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()) -
    ((day.getUTCDay() + 4) % 7) * 86400000
  return [0, 1, 2, 3].map((n) => new Date(latest - 604800000 * n).toISOString().slice(0, 10))
}
export function scheduleUrl(date: string) {
  return 'https://comicbookroundup.com/comic-books/release-dates/' + date
}
export function parseWeek(date: string, html: string): Week {
  const doc = documentOf(html)
  const heading = textOf(elements(doc, 'title')[0])
  const day = new Date(date + 'T12:00:00Z')
  const label = day.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
  if (!heading.replace(/\b0(\d)\b/g, '$1').includes(label)) throw Error('Mismatched release week')
  const entries = new Map<string, Listing>()
  for (const row of elements(doc, 'tr')) {
    const link = elements(row, 'a').find((a) =>
      /^\/comic-books\/reviews\/[\w!()-]+\/[\w!()-]+\/[\w-]+(?:\.\d+)?$/.test(attr(a, 'href')),
    )
    if (!link) continue
    const title = textOf(link),
      path = attr(link, 'href')
    const score = Number(textOf(inside(row, 'critic-rating'))),
      reviews = Number(textOf(inside(row, 'review-count-critic')))
    if (!title || title.length > 180 || !Number.isInteger(reviews) || reviews < 1) continue
    const slug = path.split('/')[3]
    const publisher =
      (
        {
          'dc-comics': 'DC',
          'marvel-comics': 'Marvel',
          'image-comics': 'Image Comics',
          'idw-publishing': 'IDW',
          'boom-studios': 'BOOM! Studios',
        } as Record<string, string>
      )[slug] || slug.replaceAll('-', ' ').replace(/\b\w/g, (ch) => ch.toUpperCase())
    entries.set(path, {
      title,
      publisher,
      url: 'https://comicbookroundup.com' + path,
      reviews,
      score: score > 0 && score <= 10 ? score : null,
    })
  }
  if (entries.size < 3) throw Error('No verified release listings')
  return {
    date,
    items: [...entries.values()].sort((a, b) => b.reviews - a.reviews),
    checked: new Date().toISOString(),
  }
}

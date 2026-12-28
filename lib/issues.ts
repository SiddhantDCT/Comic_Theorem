import { publisherName } from './publishers'
import { readText } from './protection'
import { attr, byId, documentOf, elements, inside, textOf } from './html'
import type { Release } from './sources'

export type Critic = { name: string; url: string; text: string; score: string }
export type Issue = {
  title: string
  url: string
  cover: string
  date: string
  publisher: string
  description: string
  credits: string[][]
  critic: string
  reader: string
  previews: string[]
  reviews: Critic[]
  checked: string
}
export function parseIssue(url: string, html: string): Issue {
  const page = documentOf(html),
    root = inside(page, 'issue-details')
  const title = textOf(elements(root, 'h1')[0])
  const image = elements(root, 'img', 'current')[0]
  const source = attr(image, 'src')
  const noArt = source === '/images/cover-default.png' && attr(image, 'alt') === title
  const cover = noArt ? '' : source
  const published = elements(inside(root, 'issue-subhead'), 'span')
  const date = textOf(published.at(-1)),
    publisher = publisherName(textOf(published[0]))
  const number = url.split('/').pop()
  if (number && /^\d+$/.test(number) && !title.endsWith('#' + number)) throw Error('Mismatched issue number')
  if (
    !title ||
    (!noArt && !cover.startsWith('https://images.comicbookroundup.com/img/covers/')) ||
    !date ||
    !publisher
  )
    throw Error('Issue not found')
  const credits = elements(inside(root, 'issue-info'), 'tr')
    .map((row) => elements(row, 'td').map((cell) => textOf(cell)))
    .filter((pair) => pair.length === 2 && pair.every(Boolean))
  const reviews: Critic[] = []
  for (const item of elements(page, 'li')) {
    if (!inside(item, 'list-review')) continue
    const p = elements(item, 'p')[0]
    const link = elements(p, 'a').find((el) => textOf(el).includes('Read Full Review'))
    const href = attr(link, 'href')
    if (!/^https:\/\/[a-z0-9.-]+\//i.test(href) || reviews.some((r) => r.url === href)) continue
    const name = textOf(elements(item, 'h3')[0])
    const quote = textOf(p, 'a').split(/(?<=[.!?])\s/)[0]
    if (name && quote.length >= 15 && quote.length <= 240)
      reviews.push({ name, url: href, text: quote, score: textOf(inside(item, 'review')) })
    if (reviews.length === 3) break
  }
  const previews = [
    ...new Set(
      html.match(/https:\/\/images\.comicbookroundup\.com\/img\/previews\/[\w!()\/.\-]+?\.webp/g) || [],
    ),
  ].slice(0, 18)
  const rating = (id: string) => textOf(inside(byId(root, id), 'review')).match(/^\d+(\.\d+)?$/)?.[0] || ''
  return {
    title,
    cover,
    url,
    date,
    publisher,
    credits,
    critic: rating('scrollToCriticTab'),
    reader: rating('scrollToUserTab'),
    description: textOf(byId(page, 'description')).slice(0, 1800),
    reviews,
    previews,
    checked: new Date().toISOString(),
  }
}
export function releaseSlug(release: Pick<Release, 'url'>) {
  return release.url.split('/').slice(-3).join('-').replace(/[()!]/g, '')
}
export async function getIssue(url: string) {
  if (!/^https:\/\/comicbookroundup\.com\/comic-books\/reviews\/[\w!()-]+\/[\w!()-]+\/[\w.-]+$/.test(url))
    throw Error('Unknown source')
  const response = await fetch(url, {
    next: { revalidate: 86400 },
    redirect: 'error',
    signal: AbortSignal.timeout(11000),
  })
  if (!response.ok) throw Error('Issue unavailable')
  return parseIssue(url, await readText(response, 3_000_000))
}

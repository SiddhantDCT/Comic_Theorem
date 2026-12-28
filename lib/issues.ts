import { load } from 'cheerio'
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
const compact = (s: string) => s.replace(/\s+/g, ' ').trim()
export function parseIssue(url: string, html: string): Issue {
  const $ = load(html),
    root = $('.issue-details').first()
  const title = compact(root.find('h1').text())
  const cover = root.find('img.current').attr('src') || ''
  const published = root.find('.issue-subhead span')
  const date = compact(published.last().text()),
    publisher = compact(published.first().text())
  const number = url.split('/').pop()
  if (number && /^\d+$/.test(number) && !title.endsWith('#' + number)) throw Error('Mismatched issue number')
  if (!title || !cover.startsWith('https://images.comicbookroundup.com/img/covers/') || !date)
    throw Error('Issue not found')
  const credits = root
    .find('.issue-info tr')
    .toArray()
    .map((el) =>
      $(el)
        .find('td')
        .toArray()
        .map((td) => compact($(td).text())),
    )
    .filter((pair) => pair.length === 2 && pair.every(Boolean))
  const reviews: Critic[] = []
  $('li:has(.list-review):has(h3)').each((_, el) => {
    const item = $(el),
      p = item.children('p').first()
    const link = p.find('a[href^="https://"]').last()
    const href = link.attr('href')
    if (!href || !link.text().includes('Read Full Review') || reviews.some((r) => r.url === href)) return
    const name = compact(item.find('h3').first().text())
    const quote = compact(p.clone().children('a').remove().end().text()).split(/(?<=[.!?])\s/)[0]
    if (name && quote.length >= 15 && quote.length <= 240)
      reviews.push({ name, url: href, text: quote, score: compact(item.find('.review span').first().text()) })
    if (reviews.length === 3) return false
  })
  const previews = [
    ...new Set(
      html.match(/https:\/\/images\.comicbookroundup\.com\/img\/previews\/[\w!()\/.\-]+?\.webp/g) || [],
    ),
  ].slice(0, 18)
  const rating = (selector: string) =>
    compact(
      root
        .find(selector + ' .review span')
        .first()
        .text(),
    ).match(/^\d+(\.\d+)?$/)?.[0] || ''
  return {
    title,
    cover,
    url,
    date,
    publisher,
    credits,
    critic: rating('#scrollToCriticTab'),
    reader: rating('#scrollToUserTab'),
    description: compact($('#description').text()).slice(0, 1800),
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
  return parseIssue(url, await response.text())
}

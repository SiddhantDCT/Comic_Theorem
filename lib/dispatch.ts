import { attr, documentOf, elements, inside, textOf } from './html'
export type Story = { source: string; title: string; date: string; url: string; image: string }
export type Clip = { title: string; kind: string; image: string; url: string }
export const feeds = {
  dc: 'https://www.dc.com/comics',
  image: 'https://imagecomics.com/news',
  idw: 'https://idwpublishing.com/blogs/news.atom',
  videos: 'https://www.dc.com/videos',
}
export type Feed = keyof typeof feeds
export type Dispatch = {
  dc: Story[]
  image: Story[]
  idw: Story[]
  videos: Clip[]
  checked: Record<string, string>
}
const approved: Record<string, string> = {
  DC: 'static.dc.com',
  IDW: 'cdn.shopify.com',
  'Image Comics': 'cdn.imagecomics.com',
}
function valid(s: string, host: string, prefix = '/') {
  try {
    const u = new URL(s)
    return u.origin === 'https://' + host && !u.username && !u.password && u.pathname.startsWith(prefix)
      ? u.href
      : ''
  } catch {
    return ''
  }
}
const clean = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, 210)
export function reports(source: Exclude<Feed, 'videos'>, body: string) {
  const items = new Map<string, Story>()
  function add(name: string, title: string, date: string, url: string, art: string) {
    title = clean(title)
    if (title.length < 6 || !url || !Number.isFinite(Date.parse(date)) || items.has(url)) return
    items.set(url, {
      source: name,
      title,
      date: new Date(date).toISOString().slice(0, 10),
      url,
      image: valid(art, approved[name]),
    })
  }
  if (source === 'dc') {
    const page = documentOf(body)
    for (const card of elements(page, undefined, 'card-container')) {
      const link = elements(card, 'a')[0]
      let path = attr(link, 'href')
      if (path.startsWith('/blog/')) path = 'https://www.dc.com' + path
      const url = valid(path, 'www.dc.com', '/blog/')
      const date = url.match(/blog\/(\d{4}-\d\d-\d\d)\//)?.[1] || ''
      const pic = elements(card, 'img')[0]
      add(
        'DC',
        attr(link, 'title') || attr(pic, 'alt'),
        date,
        url,
        attr(pic, 'src').replace(/\?w=\d+$/, '?w=640'),
      )
    }
  } else if (source === 'image') {
    for (const item of elements(documentOf(body), undefined, 'u-mb1')) {
      const title = elements(item, 'h2')[0],
        link = elements(title, 'a')[0]
      const url = valid(attr(link, 'href'), 'imagecomics.com')
      if (!/^https:\/\/imagecomics\.com\/(features|press-releases|news|solicitations)\//.test(url)) continue
      add(
        'Image Comics',
        textOf(title),
        textOf(inside(item, 'date')),
        url,
        attr(elements(item, 'img')[0], 'src'),
      )
    }
  } else {
    for (const entry of body.split('<entry>').slice(1, 16)) {
      const title = entry.match(/<title>([^<]+)<\/title>/)?.[1]
      if (!title) continue
      const url = valid(entry.match(/<id>([^<]+)<\/id>/)?.[1] || '', 'idwpublishing.com', '/blogs/news/')
      const pic = entry.match(/<img\b[^>]*?src="([^"]+)"/i)?.[1] || ''
      add(
        'IDW',
        textOf(documentOf(title)),
        entry.match(/<published>([^<]+)/)?.[1] || '',
        url,
        pic.replaceAll('&amp;', '&'),
      )
    }
  }
  const out = [...items.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12)
  if (!out.length) throw Error('Missing publisher articles')
  return out
}
export function videos(body: string) {
  const list: Clip[] = []
  for (const card of elements(documentOf(body), undefined, 'video-card')) {
    const id = attr(card, 'id')
    const title = clean(attr(inside(card, 'card-button'), 'title'))
    const pic = elements(card, 'img')[0]
    const image = valid(attr(pic, 'src').replace(/\?w=\d+$/, '?w=640'), 'static.dc.com')
    const kind = clean(attr(pic, 'alt').split(' - ').at(-1) || '')
    if (
      !/^page\d+-band\d+-Card\d+/.test(id) ||
      !image ||
      !title ||
      !/trailer|teaser|first look|interview|sneak peek/i.test(kind)
    )
      continue
    if (!list.some((v) => v.title === title)) list.push({ title, kind, image, url: feeds.videos + '#' + id })
  }
  if (!list.length) throw Error('Missing video listings')
  return list.slice(0, 12)
}
export function headlines(d: Dispatch) {
  return [...d.dc, ...d.idw, ...d.image].sort((a, b) => b.date.localeCompare(a.date))
}
export async function refreshDispatch(prev: Dispatch | undefined, read: (url: string) => Promise<string>) {
  const next: Dispatch = prev
    ? { ...prev, checked: { ...prev.checked } }
    : { dc: [], idw: [], image: [], videos: [], checked: {} }
  let updated = 0
  for (const feed of Object.keys(feeds) as Feed[]) {
    try {
      const body = await read(feeds[feed])
      if (feed === 'videos') next.videos = videos(body)
      else next[feed] = reports(feed, body)
      next.checked[feed] = new Date().toISOString()
      updated++
    } catch {
      if (!prev?.[feed]?.length) throw Error('No usable records from ' + feed)
    }
  }
  return { next, updated }
}

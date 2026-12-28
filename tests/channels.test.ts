import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { byId } from '../lib/catalog'
import cast from '../data/characters.json'
import screen from '../data/screen.json'
import press from '../data/dispatch.json'
import { headlines, refreshDispatch, reports, videos, feeds } from '../lib/dispatch'

test('every profile and adaptation points to credited artwork and real catalog titles', () => {
  assert.equal(new Set(cast.map((p) => p.id)).size, cast.length)
  assert.equal(new Set(screen.map((p) => p.id)).size, screen.length)
  for (const item of [...cast, ...screen]) {
    assert.ok(existsSync('public' + item.image))
    assert.ok(item.imageCredit.startsWith('https://'))
    assert.ok(item.url.startsWith('https://'))
    const links = typeof item.series === 'string' ? [item.series] : item.series
    assert.ok(links.length && links.every((id) => byId.has(id)), item.id)
  }
  for (const p of cast) {
    assert.equal(Object.keys(p.stats).length, 6)
    assert.ok(Object.values(p.stats).every((n) => Number.isInteger(n) && n >= 0 && n <= 100))
    assert.ok(p.debut && !p.debut.includes('GALLERY'))
  }
})
test('news and video links stay on publisher sites', () => {
  const items = headlines(press)
  assert.ok(items.length >= 30)
  assert.equal(new Set(items.map((i) => i.url)).size, items.length)
  for (const r of items) {
    assert.ok(['www.dc.com', 'imagecomics.com', 'idwpublishing.com'].includes(new URL(r.url).hostname))
    assert.ok(
      !r.image ||
        ['static.dc.com', 'cdn.shopify.com', 'cdn.imagecomics.com'].includes(new URL(r.image).hostname),
    )
    assert.ok(Number.isFinite(Date.parse(r.date)))
  }
  assert.ok(press.videos.every((c) => c.url.startsWith(feeds.videos + '#page')))
})
test('invalid URLs, untrusted markup and non-video cards are rejected', () => {
  const card = (host: string) =>
    '<div class="card-container"><a href="https://' +
    host +
    '/blog/2026-01-31/story" title="One &amp; Two"></a><img src="https://elsewhere.test/track"></div>'
  assert.throws(() => reports('dc', card('www.dc.com.evil.test')))
  assert.throws(() => videos(card('www.dc.com')))
  assert.deepEqual(reports('dc', card('www.dc.com')), [
    {
      title: 'One & Two',
      image: '',
      date: '2026-01-31',
      source: 'DC',
      url: 'https://www.dc.com/blog/2026-01-31/story',
    },
  ])
  const atom =
    '<entry><id>https://idwpublishing.com/blogs/news/one</id><title>News &amp; updates</title><published>2026-02-02</published></entry>'
  assert.equal(reports('idw', atom)[0].title, 'News & updates')
  assert.throws(() => reports('idw', atom.replace('idwpublishing.com', 'idwpublishing.com@evil.test')))
})
test('publisher outages keep the most recent good listings and their original check dates', async () => {
  const { next, updated } = await refreshDispatch(press, async () => '<html>503</html>')
  assert.equal(updated, 0)
  assert.deepEqual(next, press)
})
test('all gameplay and motion loops contain video only', () => {
  for (const title of ['night', 'day', 'prism', 'ink', 'confetti', 'petals', 'shards']) {
    const bytes = readFileSync('public/motion/' + title + '.mp4')
    assert.ok(bytes.includes('vide'))
    assert.ok(!bytes.includes('soun'))
  }
})

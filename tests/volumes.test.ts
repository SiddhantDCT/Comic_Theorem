import { test } from 'node:test'
import assert from 'node:assert/strict'
import { byId, catalog } from '../lib/catalog'
import {
  mangaVolumes,
  mangaThumbnail,
  tradeDetails,
  tradeList,
  tradeSource,
  type Volume,
  type IssueBrief,
} from '../lib/volume-sources'
import { readFragment, shareFragment, templates } from '../lib/studio'
import records from '../data/volumes.json'
import credits from '../data/issue-guide.json'
import { readBytes, SizeLimit } from '../lib/protection'

const titles: Record<string, Volume[]> = records
const guides: Record<string, Record<string, IssueBrief>> = credits

test('each indexed issue has its own creator credits', () => {
  for (const book of catalog) {
    for (const n of book.issues) {
      const row = guides[book.id][n]
      assert(row?.writers || row?.artists, book.id + ' #' + n)
    }
  }
})
test('volume covers, linked sources, and numbers match the series', () => {
  for (const book of catalog) {
    const list = titles[book.id] || []
    if (book.unit === 'volume') {
      assert(list.length)
      assert.deepEqual(
        list.map((v) => v.number),
        Array.from({ length: book.total || list.length }, (_, i) => i + 1),
      )
    }
    const ids = new Set()
    for (const v of list) {
      const key = v.url + '#' + v.number
      assert(!ids.has(key))
      ids.add(key)
      assert(v.title)
      if (v.image)
        assert.match(
          v.image,
          /^(https:\/\/(images\.comicbookroundup\.com|uploads\.mangadex\.org|images\.penguinrandomhouse\.com)\/|\/covers\/)/,
        )
      if (v.digital) assert.match(v.digital, /^https:\/\/books\.apple\.com\/us\/book\/.+\/id\d+$/)
      if (v.isbn) assert.equal(v.url, 'https://prhcomics.com/book/?isbn=' + v.isbn)
      else if (v.number) assert.equal(v.url, book.source + '?tab=art')
      else assert(v.url.startsWith(tradeSource(book)!.replace('/reviews/', '/trades/') + '/'))
    }
  }
})
test('trade references never leave the expected publisher and series', () => {
  const source = byId.get('saga')!.source
  const cell = (path: string) => '<tr><td><a href="' + path + '">Volume</a></td><td>6</td></tr>'
  const list = tradeList(
    source,
    '<div id="trades"><table>' +
      cell('/comic-books/trades/image-comics/saga/vol-1') +
      cell('/comic-books/trades/image-comics/another/vol-1') +
      cell('https://example.org/') +
      '</table></div>',
  )
  assert.equal(list.length, 1)
  assert.throws(() => tradeDetails(source, list[0], '<h1>Other</h1>'))
  assert.deepEqual(titles['absolute-batman'][0].issues, ['1', '2', '3', '4', '5', '6'])
})
test('foreign covers and bonus editions cannot inflate a completed manga run', async () => {
  const book = byId.get('akira')!,
    id = book.source.split('/').pop()
  const cover = (volume: string, owner = id) => ({
    attributes: { locale: 'ja', volume, fileName: '59ade418-3590-4d7b-91b0-24c8feaa845f.png' },
    relationships: [{ id: owner, type: 'manga' }],
  })
  const list = await mangaVolumes(book, async () =>
    JSON.stringify({
      result: 'ok',
      data: [cover('1'), cover('2', 'other'), cover('1'), cover('7'), cover('1.5')],
      total: 5,
    }),
  )
  assert.deepEqual(
    list.map((v) => v.number),
    [1],
  )
})
test('shared comics preserve Unicode and reject invalid or oversized drafts', () => {
  for (const t of templates) {
    const draft = { ...t, title: 'Mumbai #2 🥷' }
    assert.deepEqual(readFragment(shareFragment(draft)), draft)
  }
  for (const hash of [
    '',
    '#strip=%',
    '#strip=' + encodeURIComponent('{"title":"x","frames":[]}'),
    '#strip=' + 'a'.repeat(7500),
  ])
    assert.equal(readFragment(hash), undefined)
})

test('thumbnail requests use catalog images from the expected Japanese series', () => {
  for (const book of catalog.filter((b) => b.format === 'Manga')) {
    for (const volume of titles[book.id]) {
      assert(volume.image)
      assert.equal(mangaThumbnail(book, volume), volume.image)
    }
  }
  const book = byId.get('akira')!
  const sample = titles.akira[0]
  assert.equal(mangaThumbnail(book, titles['one-piece'][0]), undefined)
  for (const image of ['https://example.org/accept.jpg', sample.image + '?id=1', sample.image + '/more'])
    assert.equal(mangaThumbnail(book, { ...sample, image }), undefined)
})
test('binary responses respect the byte limit with and without a content length', async () => {
  const data = Uint8Array.of(255, 216, 255, 0, 1)
  assert.deepEqual(await readBytes(new Response(data), 5), data)
  await assert.rejects(readBytes(new Response(data), 4), SizeLimit)
  await assert.rejects(readBytes(new Response(data, { headers: { 'Content-Length': '20' } }), 10), SizeLimit)
})

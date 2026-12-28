import test from 'node:test'
import assert from 'node:assert/strict'
import { refresh, seriesPage } from '../lib/sources'
import weeks from '../data/calendar.json'
import initial from '../data/snapshot.json'
import editions from '../data/editions.json'
import { ranked } from '../lib/catalog'
test('published catalog records have a usable source and a dated synopsis', () => {
  for (const book of initial.books) {
    assert.match(
      book.source,
      /^https:\/\/(openlibrary.org|mangadex.org|comicbookroundup.com|imagecomics.com|prhcomics.com|www\.peppercarrot\.com)\//,
    )
    assert.ok(Number.isFinite(Date.parse(book.refreshed)))
    assert.ok(book.description.trim().length >= 18)
  }
  assert.equal(initial.books.length, editions.length)
  assert.ok(initial.releases.length >= 4)
  const top = ranked(initial.books)
  assert.ok(top.length > 6)
  assert.ok(Number(top[0].followers) >= Number(top[2].followers))
})
test('a provider outage retains all previous data and never overwrites source timestamps', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const stale = await refresh(
    { ...initial, weeks },
    async () => {
      throw Error('offline')
    },
    0,
  )
  assert.deepEqual(stale.weeks, weeks)
  assert.deepEqual(stale.books, initial.books)
  assert.deepEqual(stale.releases, initial.releases)
  assert.equal(stale.releaseDate, initial.releaseDate)
  assert.throws(() => seriesPage(editions[0], '<html><h1>Moved</h1></html>'))
})

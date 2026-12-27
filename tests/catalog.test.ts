import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { byId, catalog, collections, select } from '../lib/catalog'
import { search, recommendations, weekly } from '../lib/discovery'

test('unique title identifiers, valid collection references and shipped covers', () => {
  assert.equal(byId.size, catalog.length)
  for (const series of catalog) assert.ok(existsSync('public/covers/' + series.id + '.webp'), series.id)
  for (const list of collections) assert.ok(select(list.ids).every(Boolean), list.slug)
})
test('search handles punctuation, creators, intersecting filters and release order', () => {
  assert.equal(search({ q: 'SPIDERMAN', sort: 'oldest' })[0].id, 'ultimate-spider-man')
  assert.deepEqual(
    search({ q: 'inoue', genre: 'Sports' }).map((c) => c.id),
    ['slam-dunk'],
  )
  assert.equal(search({ q: 'x men', publisher: 'Marvel' })[0].id, 'x-men')
  assert.equal(search({ q: 'spy x family', format: 'Manga' })[0].id, 'spy-family')
  assert.deepEqual(search({ q: 'Batman', publisher: 'VIZ' }), [])
  assert.equal(search({ q: 'xermanico' })[0].id, 'green-lantern')
})
test('recommendations omit saved books and include related creators and genres', () => {
  const picks = recommendations(select('vagabond'))
  assert.ok(!picks.some((c) => c.id === 'vagabond'))
  assert.ok(picks.slice(0, 6).some((c) => c.id === 'vinland-saga'))
})
test('weekly feed changes at Monday midnight UTC and never duplicates titles', () => {
  const monday = weekly(new Date('2026-05-04T00:00:00Z'))
  assert.deepEqual(weekly(new Date('2026-05-10T23:59:59Z')), monday)
  assert.notDeepEqual(weekly(new Date('2026-05-11T00:00:00Z')).picks, monday.picks)
  assert.equal(new Set(monday.picks).size, 6)
})

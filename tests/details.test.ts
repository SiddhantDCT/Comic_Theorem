import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from '../lib/catalog'
import { indexed, initialIssue } from '../lib/issue-index'
import { references } from '../lib/references'
import { verifyOffers, offerIndex } from '../lib/offers'
import { releaseSlug } from '../lib/issues'
import seed from '../data/snapshot.json'
test('edition identifiers, issue selections and releases resolve to known records', () => {
  const entries = new Set<string>()
  for (const c of catalog) {
    const ref = references[c.id]
    assert.ok(ref.coverCredit.startsWith('https://'))
    assert.ok(
      offerIndex[c.id] ||
        ref.isbn ||
        (ref.shop &&
          /^https:\/\/(books\.apple\.com\/us\/search\?term=|www\.davidrevoy\.com\/static9\/shop)/.test(
            ref.shop,
          )),
      c.id,
    )
    if (ref.isbn)
      assert.equal([...ref.isbn].reduce((n, d, i) => n + Number(d) * (i % 2 ? 3 : 1), 0) % 10, 0, c.id)
    if (c.issues.length) {
      const selected = initialIssue(c, '999999')
      assert.ok(selected && c.issues.includes(selected))
      assert.ok(indexed[c.source + '/' + selected], c.id)
    }
  }
  for (const r of seed.releases) {
    assert.ok(indexed[r.url])
    assert.ok(!entries.has(releaseSlug(r)))
    entries.add(releaseSlug(r))
  }
  for (const i of Object.values(indexed)) {
    assert.ok(i.previews.every((s) => s.startsWith('https://images.comicbookroundup.com/img/previews/')))
    assert.ok(i.reviews.every((r) => r.url.startsWith('https://')))
  }
})
test('only matched editions update prices, including legitimate free copies', () => {
  const b = offerIndex['one-piece']
  const item = {
    trackId: b.id,
    trackName: b.name,
    artistName: b.author,
    trackViewUrl: b.url,
    currency: 'USD',
    kind: 'ebook',
    price: 0,
  }
  const check = (override: object) =>
    verifyOffers({}, JSON.stringify({ results: [{ ...item, ...override }] }))['one-piece']
  assert.equal(check({}).price, 0)
  for (const bad of [
    { trackId: 3 },
    { trackName: 'A different volume' },
    { artistName: 'Unknown' },
    { currency: 'EUR' },
    { price: -1 },
    { trackViewUrl: 'https://example.com/' },
  ])
    assert.equal(check(bad), undefined)
})
import { archive } from '../lib/archive'
test('archive visits every listed issue once before rotating to a new order', () => {
  const cards = archive(catalog, 88)
  assert.equal(
    cards.length,
    catalog.reduce((n, b) => n + b.issues.length, 0),
  )
  assert.equal(new Set(cards.map((c) => c.series + '/' + c.number)).size, cards.length)
  assert.deepEqual(cards, archive(catalog, 88))
  assert.notDeepEqual(cards.slice(0, 6), archive(catalog, 89).slice(0, 6))
})

test('long series remain interleaved even at the end of the archive', () => {
  for (let seed = 21; seed < 33; seed++) {
    const cards = archive(catalog, seed)
    assert.ok(cards.every((item, i) => i === 0 || item.series !== cards[i - 1].series))
    assert.ok(new Set(cards.slice(-50).map((c) => c.series)).size >= 9)
  }
})

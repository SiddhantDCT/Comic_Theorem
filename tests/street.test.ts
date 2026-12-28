import test from 'node:test'
import assert from 'node:assert/strict'
import { names, nearest, wrap } from '../components/street/stations'
import { catalog } from '../lib/catalog'

test('each indexed genre has one shop and each shop has books', () => {
  assert.deepEqual(names.slice().sort(), [...new Set(catalog.flatMap((c) => c.genres))].sort())
  assert.ok(names.every((n) => catalog.some((c) => c.genres.includes(n))))
})
test('walking loops both ways and map directions take the short route', () => {
  for (let from = -100; from < 100; from++) {
    assert.equal(wrap(from), wrap(from + names.length))
    for (let i = 0; i < names.length; i++) {
      const target = nearest(from, i)
      assert.equal(wrap(target), i)
      assert.ok(Math.abs(from - target) <= names.length / 2)
    }
  }
})

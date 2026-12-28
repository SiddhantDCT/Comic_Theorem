import test from 'node:test'
import assert from 'node:assert/strict'
import { applyChange, decode, encode, mutation } from '../lib/library'
import { guest, newEntry } from '../lib/reader'
import { catalog } from '../lib/catalog'

test('saving, updating and removing preserve unique entries and other titles', () => {
  const one = newEntry('vagabond')
  const two = newEntry('one-piece')
  const a = applyChange(guest, { action: 'save', entry: one })
  const b = applyChange(a, { action: 'save', entry: two })
  const c = applyChange(b, { action: 'save', entry: { ...one, progress: 2 } })
  assert.deepEqual(c.items, [{ ...one, progress: 2 }, two])
  assert.deepEqual(applyChange(c, { action: 'remove', id: one.id }).items, [two])
})
test('invalid progress, titles, ratings, duplicate restores and corrupt storage are rejected', () => {
  const e = newEntry('vagabond')
  for (const bad of [
    { id: 'no-such-book' },
    { progress: -1 },
    { progress: 38 },
    { progress: 37 },
    { progress: 1.5 },
    { done: true },
    { rating: 9 },
    { rating: -3 },
  ]) {
    assert.equal(mutation.safeParse({ action: 'save', entry: { ...e, ...bad } }).success, false)
  }
  assert.ok(mutation.safeParse({ action: 'save', entry: { ...e, done: true, progress: 37 } }).success)
  assert.equal(mutation.safeParse({ action: 'restore', reader: { ...guest, items: [e, e] } }).success, false)
  assert.deepEqual(decode('broken'), guest)
  assert.deepEqual(decode(encode({ ...guest, avatar: 5 })), guest)
})
test('full catalog round-trips within cookie budget', () => {
  const reader = {
    name: '読者',
    avatar: 3,
    items: catalog.map((c, i) => ({ id: c.id, progress: c.total ?? i, done: !!c.total, rating: i % 6 })),
  }
  const cookie = encode(reader)
  assert.ok(cookie.length < 3800)
  assert.deepEqual(decode(cookie), reader)
})
import { tracked, toggleList } from '../lib/reader'
test('planning, wishlisting and bucket lists are independent and preserve progress', () => {
  const id = 'one-piece'
  let reader = applyChange(guest, toggleList(undefined, id, 'wishlist'))
  assert.equal(tracked(reader.items[0]), false)
  reader = applyChange(reader, toggleList(reader.items[0], id, 'shelved'))
  assert.equal(tracked(reader.items[0]), true)
  reader = applyChange(reader, toggleList({ ...reader.items[0], chapter: 237.5, progress: 31 }, id, 'bucket'))
  assert.deepEqual(decode(encode(reader)), reader)
  assert.equal(reader.items[0].chapter, 237.5)
  assert.equal(reader.items[0].wishlist, true)
  reader = applyChange(reader, toggleList(reader.items[0], id, 'shelved'))
  assert.ok(reader.items[0].wishlist && reader.items[0].bucket)
  assert.equal(tracked(reader.items[0]), false)
  assert.deepEqual(decode(encode(reader)), reader)
  for (const changes of [
    { id: 'bleach', chapter: 687 },
    { chapter: -1 },
    { chapter: 3.12 },
    { id: 'absolute-batman', chapter: 12 },
  ]) {
    assert.equal(
      mutation.safeParse({ action: 'save', entry: { ...newEntry(id), ...changes } }).success,
      false,
    )
  }
})

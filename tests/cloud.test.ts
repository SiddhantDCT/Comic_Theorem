import test from 'node:test'
import assert from 'node:assert/strict'
import { database } from '../lib/db'
import { ingest } from '../lib/ingest'
import { fallback } from '../lib/live'
import { guest, newEntry } from '../lib/reader'
import { mergeReaders, mergeHistory, guestRoomCount } from '../lib/replica'
import { write, readAccount, saveDocument } from '../lib/sync-store'
import { NextRequest } from 'next/server'
import { GET, PUT } from '../app/api/sync/route'

const reader = { ...guest, items: [newEntry('saga')] }
const make = (value = reader, base = 0) =>
  write.parse({ operation: crypto.randomUUID(), kind: 'library', base, value })
test('guest merge preserves account progress and is replay safe', () => {
  const old = { ...guest, items: [{ ...newEntry('saga'), progress: 2 }, newEntry('berserk')] }
  const merged = mergeReaders(reader, old)
  assert.equal(merged.items.length, 2)
  assert.equal(merged.items[0].progress, 0)
  assert.deepEqual(mergeReaders(merged, old), merged)
  const a = JSON.stringify({
    positions: { 'saga/1': 0 },
    recent: ['saga/1'],
    queue: [],
    finished: ['saga/1'],
  })
  const b = JSON.stringify({
    positions: { 'saga/1': 11 },
    recent: ['saga/1'],
    queue: ['saga/1'],
    finished: [],
  })
  assert.deepEqual(mergeHistory(a, b), JSON.parse(a))
})
test('sync rejects ownership injection and invalid documents', () => {
  for (const edit of [
    { owner: 'other' },
    { kind: '__proto__' },
    { kind: 'note:unknown' },
    { kind: 'draft' },
    { base: -1 },
    { value: { ...reader, items: [...reader.items, ...reader.items] } },
  ]) {
    assert.equal(write.safeParse({ ...make(), ...edit }).success, false)
  }
})
test(
  'isolated Postgres replay, ownership, concurrency, reset and deletion',
  { skip: process.env.TEST_DB !== '1' },
  async (t) => {
    assert.ok(['localhost', '127.0.0.1'].includes(new URL(process.env.DATABASE_URL!).hostname))
    const sql = database()
    t.after(() => sql.end())
    const url = 'http://localhost/api/sync'
    assert.equal((await GET(new NextRequest(url))).status, 401)
    assert.equal(
      (await PUT(new NextRequest(url, { method: 'PUT', headers: { origin: 'https://evil.invalid' } })))
        .status,
      403,
    )
    const rejected = await GET(new NextRequest(url, { headers: { authorization: 'Bearer invalid' } }))
    assert.equal(rejected.status, 401)
    assert.match(rejected.headers.get('cache-control') || '', /no-store/)
    const result = await ingest(fallback)
    assert.deepEqual([result.series, result.issues, result.editions], [0, 0, 0])
    await assert.rejects(ingest({ ...fallback, books: fallback.books.slice(1) }))
    const recovered = await ingest(fallback)
    assert.deepEqual([recovered.series, recovered.issues, recovered.editions], [0, 0, 0])
    const owner = crypto.randomUUID(),
      other = crypto.randomUUID()
    const one = make()
    assert.equal(await saveDocument(owner, one), 'saved')
    assert.equal(await saveDocument(owner, one), 'duplicate')
    assert.deepEqual(await readAccount(other), {})
    const edits = await Promise.all([
      saveDocument(owner, make(reader, 1)),
      saveDocument(owner, make(reader, 1)),
    ])
    assert.deepEqual(edits.sort(), ['conflict', 'saved'])
    assert.equal(await saveDocument(owner, make(guest, 2)), 'saved')
    assert.equal(await saveDocument(owner, make(reader, 1)), 'conflict')
    assert.deepEqual((await readAccount(owner)).library.value, guest)
    for (const [base, page] of [11, 0].entries()) {
      const data = write.parse({
        kind: 'room',
        operation: crypto.randomUUID(),
        base,
        value: { queue: [], finished: [], recent: ['saga/1'], positions: { 'saga/1': page } },
      })
      assert.equal(await saveDocument(owner, data), 'saved')
      assert.equal((await readAccount(owner)).room.value.positions['saga/1'], page)
    }
  },
)
test('an old guest completion cannot undo a signed-in restart', () => {
  const account = { positions: { 'saga/1': 0 }, queue: [], finished: [], recent: ['saga/1'] }
  const local = { positions: { 'saga/1': 12 }, queue: ['saga/2'], finished: ['saga/1'], recent: ['saga/1'] }
  const merged = mergeHistory(JSON.stringify(account), JSON.stringify(local))
  assert.deepEqual(merged, { ...account, queue: ['saga/2'] })
})

test('guest migration surfaces queue-only items and counts a reading session once', () => {
  const room = { queue: ['saga/2'], positions: {}, recent: [], finished: [] }
  assert.equal(guestRoomCount(JSON.stringify(room)), 1)
  assert.equal(guestRoomCount(JSON.stringify({ ...room, positions: { 'saga/2': 2 }, recent: ['saga/2'] })), 1)
  assert.equal(guestRoomCount(JSON.stringify({ ...room, positions: { 'saga/3': -1 } })), 0)
  assert.equal(guestRoomCount('broken'), 0)
  assert.equal(guestRoomCount(null), 0)
})

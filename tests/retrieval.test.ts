import assert from 'node:assert/strict'
import test from 'node:test'
import { hybrid, semantic } from '../lib/retrieval'
import { personalize } from '../lib/personalize'
import { newEntry } from '../lib/reader'
import { sourceText } from '../lib/source-fetch'
test('hybrid respects issue identity, aliases, structured filters and typos', () => {
  const hit = hybrid({ q: 'Saga #1' })[0]
  assert.equal(hit.id, 'saga')
  assert.equal(hit.matchedIssue, '1')
  assert.deepEqual(hybrid({ q: 'Saga #9999' }), [])
  assert.equal(hybrid({ q: 'Bersrek' })[0].id, 'berserk')
  assert.equal(hybrid({ q: 'SPY × FAMILY' })[0].id, 'spy-family')
  assert.deepEqual(hybrid({ q: 'Batman', publisher: 'VIZ' }), [])
  assert.deepEqual(
    hybrid({ q: 'completed manga under 130 chapters' })
      .map((c) => c.id)
      .sort(),
    ['akira', 'death-note'],
  )
  assert.deepEqual(hybrid({ q: 'zzzzzzzzzz' }), [])
})
test('semantic retrieval is reproducible and excludes the reference title', () => {
  const q = 'similar to Invincible'
  const a = hybrid({ q })
  assert.ok(a.length > 0 && !a.some((c) => c.id === 'invincible'))
  assert.deepEqual(a, hybrid({ q }))
  assert.ok(semantic('zombie apocalypse')[0].score > 0)
})
test('personalization respects exclusions, ratings and explanations', () => {
  const seed = { ...newEntry('saga'), rating: 5 }
  const picks = personalize([seed], ['descender'])
  assert.equal(picks.length, 12)
  assert.ok(picks.every((p) => !['saga', 'descender'].includes(p.id) && p.reason.includes('Saga')))
  assert.equal(new Set(picks.map((c) => c.id)).size, picks.length)
  assert.deepEqual(personalize([{ ...seed, rating: 1 }], []), [])
})
test('bounded source retry only on transient errors', async () => {
  let calls = 0
  const url = 'https://example.invalid'
  const request = async () => (++calls === 1 ? new Response(null, { status: 503 }) : new Response('ok'))
  assert.equal(await sourceText(url, Date.now() + 5000, request), 'ok')
  assert.equal(calls, 2)
  await assert.rejects(sourceText(url, Date.now() - 1, request))
  await assert.rejects(sourceText(url, Date.now() + 5000, async () => new Response(null, { status: 403 })))
  assert.equal(calls, 2)
})
test('verified credits, access, date, identity and completion filters intersect', () => {
  assert.deepEqual(
    hybrid({ access: 'full' }).map((c) => c.id),
    ['pepper-carrot'],
  )
  assert.ok(
    hybrid({ author: 'Scott Snyder', artist: 'Nick Dragotta', year: '2024' }).some(
      (c) => c.id === 'absolute-batman',
    ),
  )
  assert.ok(hybrid({ q: 'Bruce Wayne' }).some((c) => c.id === 'batman'))
  assert.ok(hybrid({ access: 'preview', status: 'Completed' }).every((c) => c.status === 'Completed'))
})
test('narrative synonyms bridge descriptions and concept queries', () => {
  assert.ok(hybrid({ q: 'zombie apocalypse' }).some((c) => c.id === 'walking-dead'))
  assert.deepEqual(hybrid({ q: '!!' }), [])
})
test('length constraints narrow the requested title instead of replacing it', () => {
  assert.deepEqual(hybrid({ q: 'Batman under 130 chapters' }), [])
  assert.deepEqual(
    hybrid({ q: 'Akira under 130 chapters' }).map((c) => c.id),
    ['akira'],
  )
  assert.deepEqual(
    hybrid({ q: 'completed manga with fewer than 130 chapters' })
      .map((c) => c.id)
      .sort(),
    ['akira', 'death-note'],
  )
  assert.deepEqual(
    hybrid({ q: 'Saga issue #1' }).map((c) => [c.id, c.matchedIssue]),
    [['saga', '1']],
  )
})
test('comparisons exclude the source title and honor a lighter mood using catalog tags', () => {
  const similar = hybrid({ q: 'Comics similar to Berserk but less dark' })
  assert.ok(similar.length > 0)
  for (const c of similar) {
    assert.notEqual(c.id, 'berserk')
    assert.ok(![...c.subjects, ...c.genres].some((tag) => ['Horror', 'Tragedy'].includes(tag)))
    assert.match(c.reason || '', /Berserk.*tags/i)
  }
})

import { test } from 'node:test'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { catalog } from '../lib/catalog'
import { search } from '../lib/discovery'
import { archive, filterArchive } from '../lib/archive'
import { samples } from '../lib/samples'
import { chapters } from '../lib/episodes'
import { dailyPacks } from '../lib/pack'
import { moveFrame, place, script, starter } from '../lib/studio'
import characters from '../data/characters.json'
import calendar from '../data/calendar.json'
import dispatch from '../data/dispatch.json'

test('Image Comics has one publisher label across books, characters, releases and news', () => {
  const stories = dispatch.image.map((x) => x.source)
  const names = [...characters, ...catalog, ...calendar.flatMap((c) => c.items)].map((c) => c.publisher)
  assert.ok(![...names, ...stories].includes('Image'))
  assert.ok(stories.every((s) => s === 'Image Comics'))
  assert.equal(characters.find((c) => c.name === 'Spawn')?.publisher, 'Image Comics')
  const current = search({ publisher: 'Image Comics' })
  assert.ok(current.some((b) => b.title === 'Invincible'))
  assert.deepEqual(current, search({ publisher: 'Image' }))
})
test('archive filters match the complete issue number, publisher, and on-site preview', () => {
  const cards = archive(catalog, 103)
  assert.ok(cards.slice(0, 12).every((c) => c.cover.startsWith('/') && existsSync('public' + c.cover)))
  assert.equal(new Set(cards.slice(0, 12).map((c) => c.series)).size, 12)
  const one = filterArchive(cards, 'all', 'Image Comics', 'saga #1')
  assert.equal(one.length, 1)
  assert.equal(one[0].title, 'Saga #1')
  assert.equal(filterArchive(cards, 'all', 'DC', 'saga #1').length, 0)
  assert.ok(filterArchive(cards, 'first', '', '').every((c) => c.number === '1'))
  const valid = samples().map((s) => s.id)
  assert.deepEqual(
    filterArchive(cards, 'preview', '', '')
      .map((c) => c.series + '/' + c.number)
      .sort(),
    valid.sort(),
  )
})
test('daily packs contain two different readable series and one full episode', () => {
  const valid = samples().map((s) => s.id)
  for (let day = 20600; day < 20632; day++) {
    const packs = dailyPacks(day)
    assert.equal(packs.length, 6)
    for (const { name, picks } of packs) {
      const [a, b, c] = picks
      assert.ok(valid.includes(a.id) && valid.includes(b.id))
      assert.notEqual(a.series, b.series)
      assert.equal(c.id, chapters[day % chapters.length].id)
      if (name !== 'Surprise') assert.ok(a.genres.includes(name) && b.genres.includes(name))
    }
  }
  assert.deepEqual(dailyPacks(21234), dailyPacks(21234))
  assert.notDeepEqual(dailyPacks(21234), dailyPacks(21235))
})
test('comic drafts validate limits, stay on the page, and reorder without changing history', () => {
  assert.ok(script.safeParse(starter).success)
  for (const frames of [
    [],
    [...starter.frames, starter.frames[0]],
    [{ ...starter.frames[0], line: 'x'.repeat(79) }],
    [{ ...starter.frames[0], scene: 'https://example.com' }],
  ]) {
    assert.equal(script.safeParse({ title: 'Story', frames }).success, false)
  }
  const edited = moveFrame(starter, 0, 3)
  assert.equal(edited.frames[3].scene, 'Midnight')
  assert.equal(starter.frames[0].scene, 'Midnight')
  const moved = place({ ...edited.frames[0], size: 1.24 }, 3, 7)
  assert.ok(moved.x < 0.7 && moved.y < 0.7)
  assert.equal(moveFrame(starter, 0, -1), starter)
})

test('every preview and episode can enter the card collection', () => {
  const available = [...samples(), ...chapters].map((c) => c.id)
  const opened = new Set<string>()
  for (let day = 21000; day < 21000 + available.length; day++)
    for (const card of dailyPacks(day)[0].picks) opened.add(card.id)
  assert.deepEqual([...opened].sort(), available.sort())
})

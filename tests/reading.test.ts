import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { byId } from '../lib/catalog'
import { episodes, webcomic, chapters, panels, readingPages, episodeUrl } from '../lib/episodes'
import { samples } from '../lib/samples'
import { indexed } from '../lib/issue-index'
import { mutation } from '../lib/library'
import { newEntry } from '../lib/reader'

test('every full episode has contiguous pages, a source, artwork and a cover', () => {
  assert.equal(episodes.length, byId.get(webcomic)?.total)
  assert.equal(byId.get(webcomic)?.source, 'https://www.peppercarrot.com/en/webcomics/peppercarrot.html')
  assert.ok(episodes.length >= 39)
  episodes.forEach((ep, i) => {
    const list = panels(ep)
    const pages = readingPages(ep)
    assert.equal(chapters[i].count, pages.length)
    assert.deepEqual(
      pages.flat().map((p) => p.src),
      list.map((p) => p.src),
    )
    assert.equal(ep.number, i + 1)
    assert.equal(chapters[i].id, webcomic + '/' + ep.number)
    assert.ok(existsSync('public' + chapters[i].image))
    assert.ok(episodeUrl(ep).startsWith('https://www.peppercarrot.com/en/webcomic/ep'))
    assert.equal(ep.pages, ep.ratios.length)
    assert.equal(list.length, ep.pages)
    assert.equal(new Set(list.map((p) => p.original)).size, list.length)
    list.forEach((page, n) => {
      assert.ok(ep.ratios[n] > 0)
      assert.match(
        page.original,
        /^https:\/\/www\.peppercarrot\.com\/0_sources\/ep\d+_[\w-]+\/low-res\/en_Pepper-and-Carrot_by-David-Revoy_E\d+P\d+\.(gif|jpg)$/,
      )
      if (ep.number <= 3) assert.ok(existsSync('public' + page.src))
      else assert.equal(page.src, page.original)
    })
  })
})
test('reader routes identify distinct issues with public samples', () => {
  const previews = samples()
  assert.ok(previews.length > 75)
  assert.equal(new Set(previews.map((i) => i.id)).size, previews.length)
  for (const p of previews) {
    assert.match(p.id, /^[a-z0-9-]+\/\d+(\.\d+)?$/)
    const series = byId.get(p.series)!
    const issue = indexed[series.source + '/' + p.number]
    if (p.image.startsWith('/')) assert.ok(existsSync('public' + p.image))
    assert.equal(p.title, issue.title)
    assert.ok(series.issues.includes(p.number))
    assert.equal(p.count, issue.previews.length)
    assert.ok(p.count > 0)
  }
})
test('episode tracking validates intermediate and final checkpoints', () => {
  const log = (progress: number, done = false) =>
    mutation.safeParse({ action: 'save', entry: { ...newEntry(webcomic), shelved: true, progress, done } })
      .success
  assert.ok(log(1))
  assert.ok(log(episodes.length, true))
  assert.ok(!log(episodes.length + 1, true))
  assert.ok(!log(episodes.length))
})

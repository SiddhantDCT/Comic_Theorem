import test from 'node:test'
import assert from 'node:assert/strict'
import { readText, SizeLimit, xmlText, sameSiteMutation, pagePolicy } from '../lib/protection'
test('XML text remains text even when content includes markup or closes CDATA', () => {
  assert.equal(xmlText('<X> & ]]>\u0001'), '&lt;X&gt; &amp; ]]&gt;')
})
test('stream limits count bytes even if Content-Length is missing or inaccurate', async () => {
  assert.equal(await readText(new Response('東京'), 6), '東京')
  await assert.rejects(readText(new Response('東京', { headers: { 'Content-Length': '2' } }), 4), SizeLimit)
  await assert.rejects(readText(new Response('abc'), 2), SizeLimit)
})
test('library requests reject foreign origins and cross-site form posts', () => {
  const check = (headers: Record<string, string>) =>
    sameSiteMutation(new Request('https://site.test/api/library', { headers }))
  assert.ok(check({ origin: 'https://site.test' }))
  assert.equal(check({ origin: 'https://site.test.evil.test' }), false)
  assert.equal(check({ 'sec-fetch-site': 'cross-site' }), false)
  assert.equal(check({ origin: 'null' }), false)
})
test('document policy restricts scripts, embedding and remote image hosts', () => {
  const policy = pagePolicy('nonceValue', 'auth.example', false)
  assert.match(policy, /script-src 'self' 'nonce-nonceValue' 'strict-dynamic'/)
  assert.match(policy, /frame-ancestors 'none'/)
  assert.doesNotMatch(policy, /unsafe-eval/)
})
import { parseIssue } from '../lib/issues'
import { seriesPage } from '../lib/sources'
import editions from '../data/editions.json'
test('source parsing checks identities and extracts preview and critic metadata', () => {
  const series = editions[0]
  const url = series.source + '/1'
  const html = `<main class="issue-details"><div class="issue-subhead"><span>Publisher</span><span>June 2026</span></div>
 <h1>Test #1</h1><img class="current" src="https://images.comicbookroundup.com/img/covers/test/1.jpg">
 <p id="description">A synopsis with &amp; another character</p>
 <table><tr><td><a href="${new URL(url).pathname}">1</a></td><td><a href="/writer-artist/test">Author</a></td></tr></table>
 <ul><li><div class="list-review"><div class="review">8</div></div><h3>Reviewer</h3><p>A review of the first issue. <a href="https://example.org/review">Read Full Review</a></p></li></ul></main>`
  const issue = parseIssue(url, html)
  assert.equal(issue.description, 'A synopsis with & another character')
  assert.equal(issue.reviews[0].text, 'A review of the first issue.')
  assert.throws(() => parseIssue(series.source + '/2', html))
  assert.deepEqual(seriesPage(series, html).issues, ['1'])
  assert.throws(() => seriesPage(editions[2], html))
})

test('review-only issues require a matching title and the known empty-cover marker', () => {
  const url = 'https://comicbookroundup.com/comic-books/reviews/mad-cave-studios/egg-hunt-(2026)/2'
  const html = `<main class="issue-details"><div class="issue-subhead"><span>Mad Cave Studios</span><span>December 23, 2026</span></div><h1>Egg Hunt #2</h1><img class="current" src="/images/cover-default.png" alt="Egg Hunt #2"><div id="scrollToCriticTab"><div class="review">8.4</div></div></main>`
  const result = parseIssue(url, html)
  assert.equal(result.critic, '8.4')
  assert.equal(result.cover, '')
  assert.throws(() => parseIssue(url, html.replace('alt="Egg Hunt #2"', 'alt="Another title"')))
  assert.throws(() =>
    parseIssue(url, html.replace('/images/cover-default.png', 'https://example.net/cover.png')),
  )
})

import { needsRefresh, scheduledRequest } from '../lib/refresh-policy'
test('the scheduler requires a configured secret, even when the caller sends no header', () => {
  for (const s of [undefined, '', '   ']) {
    assert.equal(scheduledRequest(null, s), false)
    assert.equal(scheduledRequest('Bearer ' + s, s), false)
  }
  assert.equal(scheduledRequest(null, 'test-only'), false)
  assert.equal(scheduledRequest('Bearer test', 'test-only'), false)
  assert.equal(scheduledRequest('Bearer test-only', 'test-only'), true)
})
test('a missed scheduled run can recover after the UTC scheduling window', () => {
  const day = '2026-06-01'
  assert.equal(needsRefresh(new Date(day + 'T04:59:59Z'), '', ''), false)
  const now = new Date(day + 'T05:00:00Z')
  assert.equal(needsRefresh(now, day, ''), true)
  assert.equal(needsRefresh(now, '2026-05-31', day), true)
  assert.equal(needsRefresh(now, now.toISOString(), day), false)
})

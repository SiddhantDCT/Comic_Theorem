import test from 'node:test'
import assert from 'node:assert/strict'
import { parseWeek, wednesdays } from '../lib/calendar'
import { releaseSlug } from '../lib/issues'
import { findRelease } from '../lib/issue-index'
import initial from '../data/snapshot.json'
import weeks from '../data/calendar.json'
test('weekly release dates use Wednesday in UTC, including year rollovers', () => {
  assert.deepEqual(wednesdays(new Date('2027-01-05T23:59:59Z')), [
    '2026-12-30',
    '2026-12-23',
    '2026-12-16',
    '2026-12-09',
  ])
  assert.equal(wednesdays(new Date('2027-01-06T00:00:00Z'))[0], '2027-01-06')
})
test('release listings require the right date and deduplicate links', () => {
  const row = (n: number) =>
    '<tr><td><a href="/comic-books/reviews/dc-comics/series/' +
    n +
    '">Series #' +
    n +
    '</a></td><td class="critic-rating">8.5</td><td class="review-count-critic">3</td></tr>'
  const html =
    '<title>Comic Book Reviews For December 2, 2026</title><table>' +
    [1, 2, 3, 3].map(row).join('') +
    '</table>'
  assert.throws(() => parseWeek('2026-12-09', html))
  const { items } = parseWeek('2026-12-02', html)
  assert.equal(items.length, 3)
  assert.equal(items[1].score, 8.5)
  assert.equal(items[0].publisher, 'DC')
})
test('every bundled calendar issue resolves to its own source', () => {
  for (const week of weeks)
    for (const item of week.items) {
      assert.equal(findRelease({ ...initial, weeks }, releaseSlug(item))?.url, item.url)
    }
})

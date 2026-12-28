import { getIssue, releaseSlug, type Issue } from './issues'
import type { Comic, Snapshot } from './sources'
import records from '../data/issues.json'
export const indexed: Record<string, Issue> = records
export function initialIssue(c: Comic, value?: string) {
  const numbers = c.issues
  const fallback =
    [...numbers].reverse().find((n) => indexed[c.source + '/' + n]?.previews.length) ||
    (numbers.includes('1') ? '1' : numbers.at(-1))
  return value && numbers.includes(value) ? value : fallback
}
export function findRelease(data: Snapshot, slug: string) {
  return (
    data.releases.find((r) => releaseSlug(r) === slug) ||
    Object.values(indexed).find((r) => releaseSlug(r) === slug) ||
    data.weeks?.flatMap((w) => w.items).find((i) => releaseSlug(i) === slug)
  )
}
export async function issueInfo(url: string) {
  try {
    const result = await getIssue(url)
    if (indexed[url] && result.title !== indexed[url].title) return indexed[url]
    return result
  } catch {
    return indexed[url] || null
  }
}

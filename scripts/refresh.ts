import calendar from '../data/calendar.json'
import { readText } from '../lib/protection'
import { writeFile, rename } from 'node:fs/promises'
import { refresh } from '../lib/sources'
import initial from '../data/snapshot.json'
async function main() {
  const result = await refresh(
    { ...initial, weeks: calendar },
    async (url) => {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'ComicTheorem/2.1 (+https://comic-theorem.vercel.app)' },
        signal: AbortSignal.timeout(30000),
      })
      if (!res.ok) throw Error(String(res.status))
      return readText(res, 3_000_000)
    },
    900,
  )
  const updated = result.books.filter((b, i) => b.refreshed !== initial.books[i].refreshed).length
  if (!updated) throw Error('No catalog records refreshed')
  const { weeks, offers, ...snapshot } = result
  for (const [name, value] of Object.entries({ calendar: weeks, offers, snapshot })) {
    if (!value) continue
    await writeFile('data/' + name + '.tmp', JSON.stringify(value, null, 2) + '\n')
    await rename('data/' + name + '.tmp', 'data/' + name + '.json')
  }
  console.log('Updated', updated, 'of', result.books.length, 'records')
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})

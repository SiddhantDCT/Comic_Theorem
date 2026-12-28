import { writeFile, rename } from 'node:fs/promises'
import { refresh } from '../lib/sources'
import initial from '../data/snapshot.json'
async function main() {
  const result = await refresh(
    initial,
    async (url) => {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'ComicTheorem/2.1 (+https://comic-theorem.vercel.app)' },
        signal: AbortSignal.timeout(30000),
      })
      if (!res.ok) throw Error(String(res.status))
      return res.text()
    },
    900,
  )
  const updated = result.books.filter((b, i) => b.refreshed !== initial.books[i].refreshed).length
  if (!updated) throw Error('No catalog records refreshed')
  await writeFile('data/snapshot.tmp', JSON.stringify(result, null, 2) + '\n')
  await rename('data/snapshot.tmp', 'data/snapshot.json')
  console.log('Updated', updated, 'of', result.books.length, 'records')
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})

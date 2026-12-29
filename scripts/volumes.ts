import { rename, writeFile } from 'node:fs/promises'
import { setTimeout as pause } from 'node:timers/promises'
import { catalog } from '../lib/catalog'
import { issueDirectory, volumeList, type Volume, type IssueBrief } from '../lib/volume-sources'
import { readText } from '../lib/protection'
import volumes from '../data/volumes.json'
import credits from '../data/issue-guide.json'

async function main() {
  const listings: Record<string, Volume[]> = volumes
  const index: Record<string, Record<string, IssueBrief>> = credits
  const only = process.argv.slice(2)
  if (only.some((id) => !catalog.some((b) => b.id === id))) throw Error('Unknown series')
  let checked = 0
  for (const book of catalog) {
    if (only.length && !only.includes(book.id)) continue
    try {
      const result = await volumeList(
        book,
        listings[book.id] || [],
        async (url) => {
          await pause(800)
          const res = await fetch(url, {
            redirect: 'error',
            signal: AbortSignal.timeout(20000),
            headers: { 'User-Agent': 'ComicTheorem/2.1 (+https://comic-theorem.vercel.app)' },
          })
          if (!res.ok) throw Error('Source unavailable')
          const html = await readText(res, 3_000_000)
          if (url === book.source && book.issues.length) {
            const rows = issueDirectory(url, html)
            index[book.id] = { ...index[book.id], ...rows }
          }
          return html
        },
        Infinity,
      )
      if (result.length) listings[book.id] = result
      checked++
    } catch {
      console.warn('Keeping prior records for', book.id)
    }
  }
  if (!checked) throw Error('No records checked')
  for (const [key, data] of Object.entries({ volumes: listings, 'issue-guide': index })) {
    const file = 'data/' + key
    await writeFile(file + '.tmp', JSON.stringify(data, null, 2) + '\n')
    await rename(file + '.tmp', file + '.json')
  }
  console.log('Checked', checked, 'series')
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

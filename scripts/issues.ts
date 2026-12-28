import { writeFile, readFile } from 'node:fs/promises'
import { parseIssue, type Issue } from '../lib/issues'
import { indexed } from '../lib/issue-index'
import snapshot from '../data/snapshot.json'
async function main() {
  const entries = Object.fromEntries(
    snapshot.books.flatMap((b) =>
      !b.issues.length
        ? []
        : [
            [b.id, b.source + '/1'],
            [b.id + '-last', b.source + '/' + b.issues[0]],
          ],
    ),
  )
  snapshot.releases.forEach((r, i) => {
    entries['new' + i] = r.url
  })
  const output: Record<string, Issue> = {}
  for (const [id, url] of Object.entries(entries)) {
    if (output[url]) continue
    try {
      const path = process.env.HTML_DIR
      const response = path
        ? await readFile(path + '/' + id, 'utf8')
        : await fetch(url, { signal: AbortSignal.timeout(15000) }).then((r) => r.text())
      output[url] = parseIssue(url, response)
    } catch {
      if (indexed[url]) output[url] = indexed[url]
      console.warn('Skipped', id)
    }
    if (!process.env.HTML_DIR) await new Promise((r) => setTimeout(r, 800))
  }
  const results = Object.values(output)
  if (results.length < snapshot.releases.length) throw Error('Insufficient issue records')
  console.log(
    'Issues',
    results.length,
    'Samples',
    results.filter((r) => r.previews.length).length,
    'Reviews',
    results.reduce((n, r) => n + r.reviews.length, 0),
  )
  await writeFile('data/issues.json', JSON.stringify(output, null, 2) + '\n')
}
void main()

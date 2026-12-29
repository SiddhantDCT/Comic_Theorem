import { readFile } from 'node:fs/promises'
import { database } from '../lib/db'
import { ingest } from '../lib/ingest'
import { fallback } from '../lib/live'
async function run() {
  const db = database()
  try {
    switch (process.argv[2]) {
      case 'migrate':
        await db.unsafe(await readFile('db/001.sql', 'utf8')).simple()
        break
      case 'import':
        console.log(await ingest(fallback))
        break
      case 'status':
        console.log(
          await db`select (select count(*) from theorem.series) as series,(select count(*) from theorem.issues) as issues,(select count(*) from theorem.editions) as editions,(select max(finished) from theorem.imports) as last_import`,
        )
        break
      default:
        throw Error('Use migrate, import or status')
    }
  } finally {
    await db.end()
  }
}
run().catch((e) => {
  console.error(e.code || 'Database command failed', e.message?.slice(0, 100))
  process.exitCode = 1
})

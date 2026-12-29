import { database } from './db'
import type { Snapshot } from './sources'
import { catalog } from './catalog'
import guide from '../data/issue-guide.json'
import volumes from '../data/volumes.json'

const issues = Object.entries(guide).flatMap(([id, rows]) =>
  Object.entries(rows).map(([key, data]) => ({ id, key, data })),
)
const editions = Object.entries(volumes).flatMap(([id, rows]) =>
  rows.map((data) => ({
    id,
    key: JSON.stringify([
      'number' in data ? data.number : null,
      'format' in data ? data.format : null,
      data.url,
    ]),
    data,
  })),
)
export async function ingest(snapshot: Snapshot) {
  const db = database()
  const [job] = await db`insert into theorem.imports(outcome) values('running') returning id`
  try {
    const ids = new Set(snapshot.books.map((b) => b.id))
    if (
      ids.size !== snapshot.books.length ||
      catalog.some((b) => !ids.has(b.id)) ||
      snapshot.books.some((b) => !b.title || !b.source)
    )
      throw Error('Incomplete catalog')
    const stats = await db.begin(async (sql) => {
      await sql`select pg_advisory_xact_lock(14271)`
      const [existing] = await sql`select attempted > ${snapshot.attempted} as newer from theorem.catalog`
      if (existing?.newer) return { outcome: 'stale' }
      const series = await sql`insert into theorem.series(id,title,publisher,source,metadata)
 select b->>'id',b->>'title',b->>'publisher',b->>'source',b from jsonb_array_elements(${JSON.stringify(snapshot.books)}::text::jsonb) b
 on conflict(id) do update set title=excluded.title, publisher=excluded.publisher,source=excluded.source,metadata=excluded.metadata,updated_at=now()
 where series.metadata is distinct from excluded.metadata`
      const chapters =
        await sql`insert into theorem.issues select id,key,data from jsonb_to_recordset(${JSON.stringify(issues)}::text::jsonb) as r(id text,key text,data jsonb)
 on conflict(series_id,label) do update set metadata=excluded.metadata where issues.metadata is distinct from excluded.metadata`
      const books =
        await sql`insert into theorem.editions select id,key,data from jsonb_to_recordset(${JSON.stringify(editions)}::text::jsonb) as r(id text,key text,data jsonb)
 on conflict(series_id,edition_key) do update set metadata=excluded.metadata where editions.metadata is distinct from excluded.metadata`
      await sql`insert into theorem.catalog(attempted,snapshot) values(${snapshot.attempted},${JSON.stringify(snapshot)}::text::jsonb) on conflict(slot) do update set attempted=excluded.attempted,snapshot=excluded.snapshot where catalog.snapshot is distinct from excluded.snapshot`
      const stale = snapshot.books
        .filter((b) => b.refreshed.slice(0, 10) !== snapshot.attempted.slice(0, 10))
        .map((b) => b.id)
      return {
        outcome: stale.length ? 'partial' : 'complete',
        stale,
        series: series.count,
        issues: chapters.count,
        editions: books.count,
      }
    })
    await db`update theorem.imports set finished=now(),outcome=${stats.outcome},stats=${JSON.stringify(stats)}::text::jsonb where id=${job.id}`
    return stats
  } catch (e) {
    await db`update theorem.imports set finished=now(),outcome='failed' where id=${job.id}`
    throw e
  }
}

import { z } from 'zod'
import { database } from './db'
import { schema } from './library'
import { byId } from './catalog'
import { script } from './studio'
import type { Reader } from './reader'

const issue = z
  .string()
  .max(120)
  .regex(/^[a-z0-9-]+\/\d+(?:\.\d+)?$/)
const ids = z.array(issue).max(5000)
const number = z.int().nonnegative()
const schemas = {
  library: schema,
  room: z.strictObject({
    queue: ids,
    positions: z.record(issue, number.max(100000)),
    recent: ids.max(24),
    finished: ids,
  }),
  projects: script.array().max(24),
  draft: script,
  pack: z.strictObject({
    cards: ids,
    day: number,
    choice: number,
    opened: number.array().max(100),
    visits: number.array().max(100),
  }),
  hearts: ids,
  preferences: z.strictObject({
    hidden: z.array(z.string().refine((id) => byId.has(id))).max(500),
    enabled: z.boolean(),
  }),
}
export const write = z
  .strictObject({ kind: z.string().max(140), base: number, operation: z.uuid(), value: z.unknown() })
  .transform((input, ctx) => {
    const kind = input.kind
    const validator = Object.hasOwn(schemas, kind)
      ? schemas[kind as keyof typeof schemas]
      : kind.startsWith('note:') && byId.has(kind.slice(5))
        ? z.string().max(4000)
        : undefined
    const parsed = validator?.safeParse(input.value)
    if (!parsed?.success) {
      ctx.addIssue({ code: 'custom', message: 'Invalid document' })
      return z.NEVER
    }
    return { ...input, value: parsed.data }
  })
export async function readAccount(owner: string) {
  const sql = database()
  const rows =
    await sql`select kind,revision,case when kind='library' then payload || jsonb_build_object('items',
 coalesce((select jsonb_agg(entry order by ordinal) from theorem.entries where owner=${owner}),'[]'::jsonb))
 else payload end as value from theorem.documents where owner=${owner}`
  return Object.fromEntries(rows.map((r) => [r.kind, { revision: r.revision, value: r.value }]))
}
export async function saveDocument(owner: string, change: z.output<typeof write>) {
  const { kind, operation, base, value } = change
  return database().begin(async (sql) => {
    await sql`insert into theorem.accounts(owner) values(${owner}) on conflict do nothing`
    await sql`select owner from theorem.accounts where owner=${owner} for update`
    const [duplicate] =
      await sql`select 1 from theorem.receipts where owner=${owner} and operation=${operation}`
    if (duplicate) return 'duplicate'
    const [doc] = await sql`select revision from theorem.documents where owner=${owner} and kind=${kind}`
    if ((doc?.revision ?? 0) !== base) return 'conflict'
    let payload: unknown = value
    if (kind === 'library') {
      const { items, ...profile } = value as Reader
      payload = profile
      await sql`delete from theorem.entries where owner=${owner}`
      if (items.length)
        await sql`insert into theorem.entries(owner,series_id,ordinal,entry)
 select ${owner},item->>'id',position-1,item from jsonb_array_elements(${JSON.stringify(items)}::text::jsonb) with ordinality as t(item,position)`
    }
    await sql`insert into theorem.documents(owner,kind,revision,payload) values(${owner},${kind},${base + 1},${JSON.stringify(payload)}::text::jsonb)
 on conflict(owner,kind) do update set revision=excluded.revision,payload=excluded.payload,updated_at=now()`
    await sql`insert into theorem.receipts(owner,operation) values(${owner},${operation})`
    return 'saved'
  })
}

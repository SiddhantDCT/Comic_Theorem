import { catalog, byId } from '../lib/catalog'
import { newEntry } from '../lib/reader'
import { search, recommendations } from '../lib/discovery'
import { hybrid, index, semantic } from '../lib/retrieval'
import { personalize } from '../lib/personalize'
import { database } from '../lib/db'
const queries = {
  'Saga #1': ['saga'],
  'SPY x Family': ['spy-family'],
  Bersrek: ['berserk'],
  'Chainsaw Man': ['chainsaw-man'],
  Inoue: ['vagabond', 'slam-dunk'],
  'Robert Kirkman': ['walking-dead', 'invincible'],
  'Absolute Batman': ['absolute-batman'],
  'X Men': ['x-men', 'uncanny-x-men'],
  'Completed manga under 130 chapters': ['akira', 'death-note'],
  'space opera': ['saga', 'descender', 'star-wars-the-fall-of-kylo-ren'],
  'supernatural detective stories': ['hellboy', 'death-note', 'gideon-falls'],
  'zombie apocalypse': ['walking-dead', 'marvel-zombies-war-zone'],
}
const related = {
  vagabond: ['vinland-saga', 'berserk', 'slam-dunk'],
  saga: ['descender', 'paper-girls', 'black-science'],
  'absolute-batman': ['batman', 'batman-year-one', 'batman-2016', 'dark-knight-returns'],
  'chainsaw-man': ['jujutsu-kaisen', 'dandadan', 'demon-slayer'],
  'walking-dead': ['marvel-zombies-war-zone', 'invincible'],
  'ice-cream-man': ['wytches', 'gideon-falls', 'something-is-killing-the-children'],
}
type Rank = (q: string) => string[] | Promise<string[]>
async function evaluate(set: Record<string, string[]>, models: Record<string, Rank>) {
  for (const [name, rank] of Object.entries(models)) {
    const metrics = [0, 0, 0, 0]
    const gain = (i: number) => 1 / Math.log2(i + 2)
    for (const [q, labels] of Object.entries(set)) {
      const ids = (await rank(q)).slice(0, 10)
      const hits = ids.map((id, i) => (labels.includes(id) ? i : -1)).filter((i) => i >= 0)
      metrics[0] += hits.length / 10
      metrics[1] += hits.length / labels.length
      metrics[2] += hits.reduce((s, i) => s + gain(i), 0) / labels.reduce((s, _, i) => s + gain(i), 0)
      metrics[3] += hits.length ? 1 / (1 + hits[0]) : 0
    }
    console.log(name, ...metrics.map((n) => (n / Object.keys(set).length).toFixed(3)))
  }
}
async function main() {
  const start = performance.now()
  const { vectors } = index()
  const data = Object.fromEntries(catalog.map((c, i) => [c.id, vectors[i].map((n) => Math.round(n * 127))]))
  console.log('index ms', performance.now() - start)
  const sql = process.env.TEST_DB === '1' ? database() : null
  const models: Record<string, Rank> = {
    keyword: (q) => search({ q }).map((c) => c.id),
    semantic: (q) => semantic(q).map((x) => x.c.id),
    hybrid: (q) => hybrid({ q }).map((c) => c.id),
  }
  if (sql)
    models.postgres = async (q) =>
      (
        await sql`with rows as (select id,to_tsvector('english',title||' '||publisher||' '||(metadata->>'creator')||' '||(metadata->>'description')) as terms from theorem.series) select id from rows,plainto_tsquery('english',${q}) query where terms @@ query order by ts_rank(terms,query) desc,id limit 10`
      ).map((row) => row.id)
  try {
    await evaluate(queries, models)
  } finally {
    await sql?.end()
  }
  await evaluate(related, {
    popularity: (q) =>
      catalog
        .filter((c) => c.id !== q)
        .sort((a, b) => (b.followers || 0) - (a.followers || 0))
        .map((c) => c.id),
    metadata: (q) => recommendations([byId.get(q)!]).map((c) => c.id),
    vector: (q) =>
      semantic('', catalog, byId.get(q))
        .map((x) => x.c.id)
        .filter((id) => id !== q),
    experimental: (q) => personalize([{ ...newEntry(q), rating: 5 }], [], data, 12, true).map((c) => c.id),
    personalized: (q) => personalize([{ ...newEntry(q), rating: 5 }], [], data).map((c) => c.id),
  })
}
main()

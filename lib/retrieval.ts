import { samples } from './samples'
import { webcomic } from './episodes'
import credits from '../data/issue-guide.json'
import characters from '../data/characters.json'
import { EigenvalueDecomposition, Matrix } from 'ml-matrix'
import { type Comic, catalog } from './catalog'
import { search, type Filters } from './discovery'

const previews = new Set(samples().map((c) => c.series))
const issueCredits: Record<string, Record<string, { writers?: string; artists?: string }>> = credits
export const modelVersion = 'lsa-48-v2'
const normalize = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/×/g, 'x')
const compact = (s: string) => normalize(s).replace(/[^\p{L}\p{N}]/gu, '')
const stop = new Set(
  'i a an the of and or as was who up about also this that his her their from with have has in at by on for to are is be into it he she they but what which when how can will more than something stories story comics comic books book'.split(
    ' ',
  ),
)
const synonyms = new Map([
  ['undead', 'zombie'],
  ['sleuth', 'detective'],
  ['investigator', 'detective'],
  ['paranormal', 'supernatural'],
  ['extraterrestrial', 'alien'],
])
const tokens = (s: string) =>
  (normalize(s).match(/[\p{L}\p{N}]+/gu) || [])
    .filter((x) => !stop.has(x))
    .map((x) => (x.length > 4 ? x.replace(/s$/, '') : x))
    .map((x) => synonyms.get(x) || x)
const dot = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0)
function unit(v: number[]) {
  const scale = Math.sqrt(dot(v, v)) || 1
  return v.map((x) => x / scale)
}
function describe(c: Comic) {
  const themes = [...c.genres, ...c.subjects].join(' ')
  return [c.title, c.originalTitle, c.creator, c.publisher, themes, themes, themes, c.description].join(' ')
}
function train(books: Comic[]) {
  const df = new Map<string, number>()
  const corpus = books.map((c) => tokens(describe(c)))
  for (const doc of corpus) for (const token of new Set(doc)) df.set(token, (df.get(token) || 0) + 1)
  function encode(words: string[]) {
    const tf = new Map<string, number>()
    for (const word of words) if (df.has(word)) tf.set(word, (tf.get(word) || 0) + 1)
    let length = 0
    for (const [word, n] of tf) {
      const weight = (1 + Math.log(n)) * Math.log(1 + books.length / df.get(word)!)
      tf.set(word, weight)
      length += weight ** 2
    }
    for (const [word, n] of tf) tf.set(word, n / Math.sqrt(length))
    return tf
  }
  const rows = corpus.map(encode)
  const similarities = (row: Map<string, number>) =>
    rows.map((other) => {
      let score = 0
      for (const [term, n] of row) score += n * (other.get(term) || 0)
      return score
    })
  const eig = new EigenvalueDecomposition(new Matrix(rows.map(similarities)), { assumeSymmetric: true })
  const values = eig.realEigenvalues.slice(-48).map((n) => Math.sqrt(Math.max(1e-8, n)))
  const basis = eig.eigenvectorMatrix.to2DArray().map((row) => row.slice(-48))
  const vectors = basis.map((row) => unit(row.map((n, i) => n * values[i])))
  const project = (q: string) => {
    const sim = similarities(encode(tokens(q)))
    return unit(values.map((v, k) => sim.reduce((sum, n, i) => sum + n * basis[i][k], 0) / v))
  }
  return { vectors, project }
}
let cache: { key: string; model: ReturnType<typeof train> } | undefined
export function index(books = catalog) {
  const key = books.map((c) => c.id + c.refreshed).join('|')
  if (cache?.key !== key) cache = { key, model: train(books) }
  return cache.model
}
export function semantic(query: string, books = catalog, seed?: Comic) {
  const { vectors, project } = index(books)
  const v = seed ? vectors[books.indexOf(seed)] : project(query)
  return books.map((c, i) => ({ c, score: dot(v, vectors[i]) })).sort((a, b) => b.score - a.score)
}
function near(a: string, b: string) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false
  let pos = 0
  while (pos < a.length && a[pos] === b[pos]) pos++
  if (a.length !== b.length)
    return a.length > b.length ? a.slice(pos + 1) === b.slice(pos) : b.slice(pos + 1) === a.slice(pos)
  return (
    a.slice(pos + 1) === b.slice(pos + 1) ||
    (a[pos] === b[pos + 1] && a[pos + 1] === b[pos] && a.slice(pos + 2) === b.slice(pos + 2))
  )
}
export type Match = Comic & { matchedIssue?: string; reason?: string }
export function hybrid(filters: Filters, books = catalog): Match[] {
  const query = filters.q?.trim().slice(0, 100) || ''
  const issue = query.match(/(?:#\s*|\bissue\s+#?\s*)(\d+(?:\.\d+)?)$/i)
  const phrase = query.slice(0, issue?.index ?? query.length).trim()
  if (!compact(phrase) && !issue && query) return []
  const length = phrase.match(
    /\b(?:with\s+)?(?:fewer than|under|less than)\s+(\d+)\s+(chapters|issues|volumes)\b/i,
  )
  const manga = /\bmanga\b/i.test(phrase)
  const complete = /\bcompleted\b/i.test(phrase)
  const subject = (length ? phrase.replace(length[0], ' ') : phrase)
    .replace(/\b(?:manga|completed)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const comparison = subject.match(
    /^(?:(?:something|comics?|series|books?) )?(?:similar to|like) (.+?)(?: but (less dark|lighter))?$/i,
  )
  const matchesTitle = (book: Comic, title: string) =>
    !!title && [book.title, book.originalTitle, book.id].some((t) => compact(t) === title)
  const seed = comparison ? books.find((book) => matchesTitle(book, compact(comparison[1]))) : undefined
  const lighter = !!seed && !!comparison?.[2]
  const text = seed ? seed.title : subject
  const key = compact(text)
  const exact = (book: Comic) => matchesTitle(book, key)
  const titleQuery = books.some(exact)
  const credited = (c: Comic) =>
    Object.values(issueCredits[c.id] || {}).some(
      (row) =>
        (!filters.author || compact(row.writers || '').includes(compact(filters.author))) &&
        (!filters.artist || compact(row.artists || '').includes(compact(filters.artist))),
    )
  const eligible = search({ ...filters, q: '' }, books).filter(
    (c) =>
      (!filters.status || c.status === filters.status) &&
      (!filters.year || String(c.year) === filters.year) &&
      (!filters.access ||
        (filters.access === 'full'
          ? c.id === webcomic
          : filters.access === 'preview' && previews.has(c.id))) &&
      (!(filters.artist || filters.author) || credited(c)) &&
      (!issue || c.issues.includes(issue[1])) &&
      (!lighter || ![...c.genres, ...c.subjects].some((tag) => tag === 'Horror' || tag === 'Tragedy')) &&
      (!manga || c.format === 'Manga') &&
      (!complete || c.status === 'Completed') &&
      (!length ||
        ((length[2].toLowerCase() === 'chapters'
          ? c.chapters
          : c.unit + 's' === length[2].toLowerCase()
            ? c.total
            : null) ?? Infinity) < Number(length[1])),
  )
  if (!key)
    return issue
      ? eligible.map((c) => ({ ...c, matchedIssue: issue[1], reason: 'Issue #' + issue[1] }))
      : eligible
  const lexical = search({ q: text }, eligible)
  const character = key
    ? characters.find((row) => compact(row.identity || '') === key || compact(row.name) === key)
    : undefined
  const concepts = tokens(text).filter((t) => Array.from(synonyms.values()).includes(t))
  const narrative = (c: Comic) =>
    !issue && !seed && concepts.length && concepts.some((word) => tokens(c.description).includes(word))
  const weight = (c: Comic) =>
    exact(c)
      ? 10
      : compact(c.title).startsWith(key)
        ? 6
        : compact(c.title).includes(key)
          ? 4
          : lexical.includes(c) || character?.series.includes(c.id)
            ? 3
            : near(key, compact(c.title))
              ? 2
              : narrative(c)
                ? 1
                : 0
  const weighted = (seed ? [] : eligible)
    .map((c) => ({ c, n: weight(c) }))
    .filter((r) => r.n)
    .sort((a, b) => b.n - a.n)
  const hits = new Map(weighted.map(({ c, n }, i) => [c, { rank: 1 / (10 + i), n }]))
  const sem = new Map<Comic, number>()
  if (!issue && (seed || (!titleQuery && (!hits.size || tokens(text).length > 1)))) {
    try {
      const scores = semantic(text, books, seed).filter((x) => x.c !== seed && eligible.includes(x.c))
      const threshold = Math.max(0.24, (scores[0]?.score || 0) * 0.56)
      scores.slice(0, 16).forEach(({ c, score }, i) => {
        if (score >= threshold) sem.set(c, 1 / (10 + i))
      })
    } catch {
      console.warn('Semantic index unavailable')
    }
  }
  const rank = (c: Comic) => (exact(c) ? 10 : 0) + (hits.get(c)?.rank || 0) + (sem.get(c) || 0)
  const found = eligible.filter((c) => c !== seed && (hits.has(c) || sem.has(c)))
  if (!filters.sort || filters.sort === 'relevance') found.sort((a, b) => rank(b) - rank(a))
  return found.map((c) => ({
    ...c,
    matchedIssue: issue?.[1],
    reason: issue
      ? 'Issue #' + issue[1]
      : seed
        ? 'Similar to ' + seed.title + (lighter ? ' · no horror or tragedy tags' : '')
        : character?.series.includes(c.id)
          ? 'Featuring ' + character.name
          : hits.get(c)?.n === 2
            ? 'Close title match'
            : hits.get(c)?.n === 1
              ? 'Synopsis match'
              : !hits.has(c) && sem.has(c)
                ? 'Related themes'
                : undefined,
  }))
}

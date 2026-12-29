import { recommendations } from './discovery'
import { byId, catalog, type Comic } from './catalog'
import { started, type Entry } from './reader'
export type Vectors = Record<string, number[]>
export function personalize(
  items: Entry[],
  hidden: string[],
  vectors: Vectors = {},
  limit = 12,
  mixedSingle = false,
) {
  const known = new Set([...items.map((e) => e.id), ...hidden])
  const seeds = items.flatMap((e, i) => {
    const book = byId.get(e.id)
    const weight = e.rating
      ? (e.rating - 2.5) / 2.5
      : e.done
        ? 0.85
        : started(e)
          ? 0.7
          : e.wishlist
            ? 0.45
            : 0.35
    return book ? [{ book, weight: weight / (1 + i * 0.035) }] : []
  })
  if (!seeds.some((x) => x.weight > 0)) return []
  const affinity = (a: Comic, b: Comic) => {
    const shared = a.genres.filter((g) => b.genres.includes(g))
    const creator = a.creator === b.creator || a.creators.some((c) => b.creators.includes(c))
    const v = vectors[a.id],
      w = vectors[b.id]
    const similarity = v && w ? v.reduce((s, n, i) => s + n * w[i], 0) / 127 ** 2 : 0
    const score =
      shared.length * 3 +
      Number(creator) * 5 +
      similarity +
      Number(a.format === b.format) * 2 +
      Number(a.publisher === b.publisher)
    return {
      score,
      reason: creator
        ? 'Shared creator with ' + b.title
        : shared.length
          ? shared[0] + ' like ' + b.title
          : similarity > 0.2
            ? 'Similar themes to ' + b.title
            : a.format === b.format
              ? 'Same format as ' + b.title
              : '',
    }
  }
  if (seeds.length === 1 && !mixedSingle) {
    const seed = seeds[0].book
    return recommendations([seed], known)
      .map((c) => ({ ...c, reason: affinity(c, seed).reason }))
      .filter((c) => c.reason)
      .slice(0, limit)
  }
  const candidates = catalog
    .filter((c) => !known.has(c.id))
    .map((c) => {
      let score = 0,
        best = 0,
        reason = ''
      for (const { book, weight } of seeds) {
        const signal = affinity(c, book)
        const value = signal.score * weight
        score += value
        if (value > best && signal.reason && weight > 0) {
          best = value
          reason = signal.reason
        }
      }
      return { c, score, reason }
    })
    .filter((r) => r.score > 0 && r.reason)
  const selected: (Comic & { reason: string })[] = []
  while (candidates.length && selected.length < limit) {
    const scores = candidates.map(
      ({ c, score }) =>
        score /
        (1 +
          selected.reduce(
            (s, b) =>
              s + Number(c.publisher === b.publisher) * 0.08 + Number(c.genres[0] === b.genres[0]) * 0.08,
            0,
          )),
    )
    const [{ c, reason }] = candidates.splice(scores.indexOf(Math.max(...scores)), 1)
    selected.push({ ...c, reason })
  }
  return selected
}

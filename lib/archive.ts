import type { Comic } from './sources'
import { indexed } from './issue-index'
export type Card = {
  series: string
  number: string
  title: string
  cover: string
  alternative?: string
  publisher: string
}
export const batch = 18
function random(seed: number) {
  let state = seed | 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}
function shuffle<T>(items: T[], next: () => number) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}
export function archive(books: Comic[], seed: number) {
  const next = random(seed)
  const mix = books
    .filter((c) => c.issues.length && indexed[c.source + '/1'])
    .map((series) => ({ series, issues: shuffle(series.issues.slice(), next) }))
  const order: Card[] = []
  while (mix.some((m) => m.issues.length)) {
    const round = shuffle(
      mix.filter((m) => m.issues.length),
      next,
    )
    if (round.length > 1 && round[0].series.id === order.at(-1)?.series) round.reverse()
    for (const { series: c, issues } of round) {
      const number = issues.pop()!
      const known = indexed[c.source + '/' + number]
      const first = indexed[c.source + '/1'].cover
      const last = indexed[c.source + '/' + c.issues[0]]?.cover
      const cover = known?.cover || first.replace(/\/1\.(webp|jpg)$/, '/' + number + '.$1')
      const alternative =
        last && first.split('.').pop() !== last.split('.').pop()
          ? last.replace(/\/\d+\.(webp|jpg)$/, '/' + number + '.$1')
          : undefined
      order.push({
        series: c.id,
        number,
        title: c.title + ' #' + number,
        publisher: c.publisher,
        cover,
        alternative,
      })
    }
  }
  return order
}

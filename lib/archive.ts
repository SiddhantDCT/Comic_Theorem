import type { Comic } from './sources'
import covers from '../data/issue-covers.json'
import { references } from './references'
import { indexed } from './issue-index'
export type Card = {
  series: string
  number: string
  title: string
  preview: boolean
  cover: string
  alternative?: string
  publisher: string
}
export const batch = 18
const local = new Map(Object.entries(covers))
function localArt(id: string, url?: string) {
  if (!url) return
  return local.get(url) || (references[id]?.coverCredit === url ? '/covers/' + id + '.webp' : undefined)
}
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
  let deck = books
    .filter((c) => c.issues.length && indexed[c.source + '/1']?.cover)
    .flatMap((series) => {
      const numbers = shuffle([...series.issues], next)
      return numbers.map((number, i) => ({ series, number, position: (i + next()) / numbers.length }))
    })
    .sort((a, b) => a.position - b.position)
  const shelf = deck.filter(({ series, number }) =>
    localArt(series.id, indexed[series.source + '/' + number]?.cover),
  )
  const premieres = shuffle(
    shelf.filter((entry) => entry.number === '1'),
    next,
  )
  const later = shuffle(
    shelf.filter((entry) => entry.number !== '1'),
    next,
  )
  const opening = new Set<(typeof deck)[number]>()
  const seen = new Set<string>()
  for (const entry of premieres.flatMap((item, i) => [item, later[i]])) {
    if (!entry || seen.has(entry.series.id)) continue
    seen.add(entry.series.id)
    opening.add(entry)
    if (opening.size === 12) break
  }
  deck = [...opening, ...deck.filter((entry) => !opening.has(entry))]
  for (let i = 1; i < deck.length; i++) {
    const id = deck[i].series.id
    if (id !== deck[i - 1].series.id) continue
    let j = i + 1
    while (j < deck.length && deck[j].series.id === id) j++
    if (j === deck.length) {
      j = 1
      while (j < i - 1 && [deck[j - 1], deck[j], deck[j + 1]].some((x) => x.series.id === id)) j++
      if (j >= i - 1) continue
    }
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck.map(({ series: c, number }): Card => {
    const known = indexed[c.source + '/' + number]
    const first = indexed[c.source + '/1'].cover
    const cover = known?.cover || first.replace(/\/1\.(webp|jpg)$/, '/' + number + '.$1')
    const alternative = known?.cover
      ? undefined
      : cover.replace(/\.(webp|jpg)$/, cover.endsWith('.jpg') ? '.webp' : '.jpg')
    return {
      series: c.id,
      number,
      title: c.title + ' #' + number,
      publisher: c.publisher,
      cover: localArt(c.id, cover) || cover,
      preview: !!known?.previews.length && !!known.cover,
      alternative,
    }
  })
}

export function filterArchive(cards: Card[], mode: string, publisher: string, q: string) {
  const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean)
  return cards.filter(
    (c) =>
      (!publisher || c.publisher === publisher) &&
      (mode !== 'first' || c.number === '1') &&
      (mode !== 'preview' || c.preview) &&
      words.every((word) =>
        word.startsWith('#') ? c.number === word.slice(1) : c.title.toLowerCase().includes(word),
      ),
  )
}

import list from '../data/episodes.json'
export const episodes = list
export const webcomic = 'pepper-carrot'
export type Choice = {
  id: string
  title: string
  series: string
  publisher: string
  image: string
  count: number
  genres: string[]
  number: string
}
export const chapters: Choice[] = list.map((c) => ({
  id: webcomic + '/' + c.number,
  title: c.title,
  series: webcomic,
  publisher: 'David Revoy',
  number: String(c.number),
  count: c.pages - 1 - Number(c.ratios[c.pages - 1] > 2),
  genres: ['Fantasy', 'Comedy', 'Adventure'],
  image: '/chapters/' + c.number + '.webp',
}))
function pad(n: number) {
  return String(n).padStart(2, '0')
}
export function panels(ep: (typeof list)[number]) {
  return Array.from({ length: ep.pages }, (_, i) => {
    const ext = ep.animated.includes(i) ? 'gif' : 'jpg'
    const file = 'en_Pepper-and-Carrot_by-David-Revoy_E' + pad(ep.number) + 'P' + pad(i) + '.' + ext
    const original = 'https://www.peppercarrot.com/0_sources/' + ep.slug + '/low-res/' + file
    return { src: ep.number <= 3 ? '/pepper/' + pad(ep.number) + '-' + pad(i) + '.webp' : original, original }
  })
}
export function readingPages(ep: (typeof list)[number]) {
  const [header, ...rest] = panels(ep).map((panel, i) => ({ ...panel, ratio: ep.ratios[i] }))
  const groups = rest.map((piece) => [piece])
  groups[0].unshift(header)
  if (rest[rest.length - 1].ratio > 2) {
    const footer = groups.pop()!
    groups[groups.length - 1].push(...footer)
  }
  return groups
}
export function episodeUrl(ep: (typeof list)[number]) {
  return 'https://www.peppercarrot.com/en/webcomic/' + ep.slug + '.html'
}

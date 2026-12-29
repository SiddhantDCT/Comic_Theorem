import snapshot from '../data/snapshot.json'
import type { Comic } from './sources'
export type { Comic } from './sources'

export const catalog: Comic[] = snapshot.books
export const byId = new Map(catalog.map((c) => [c.id, c]))
export function select(ids: string, books = catalog) {
  const index = new Map(books.map((c) => [c.id, c]))
  return ids.split(' ').map((id) => index.get(id)!)
}
export function ranked(books: Comic[]) {
  const top = (manga: boolean) =>
    books
      .filter((c) => (c.format === 'Manga') === manga && c.followers)
      .sort((a, b) => Number(b.followers) - Number(a.followers))
  const comics = top(false),
    manga = top(true)
  return Array.from({ length: 12 }, (_, i) => [comics[i], manga[i]])
    .flat()
    .filter(Boolean)
}
export const spotlight = 'vagabond chainsaw-man one-piece bleach'
export const collections = [
  {
    slug: 'after-dark',
    title: 'After dark',
    description: 'Hauntings, bargains and a very hungry bookworm. Read with the lights on.',
    ids: 'hellboy chainsaw-man sandman tokyo-ghoul monstress something-is-killing-the-children walking-dead spawn',
  },
  {
    slug: 'the-long-road',
    title: 'The long road',
    description: 'Wandering fighters and unlikely companions, a long way from home.',
    ids: 'vinland-saga vagabond berserk frieren one-piece hunter-x-hunter demon-slayer',
  },
  {
    slug: 'under-the-mask',
    title: 'Under the mask',
    description: 'Look twice at the people keeping watch over the city.',
    ids: 'daredevil batman-year-one watchmen invincible absolute-batman nightwing moon-knight ultimate-spider-man',
  },
  {
    slug: 'other-worlds',
    title: 'Other worlds',
    description: 'Time slips, deep space and strange encounters in the suburbs.',
    ids: 'paper-girls saga void-rivals supergirl akira dandadan fantastic-four transformers',
  },
  {
    slug: 'mind-games',
    title: 'Mind games',
    description: 'Crimes with no simple answers and detectives who can’t let go.',
    ids: 'death-note monster 20th-century-boys department-of-truth v-for-vendetta',
  },
  {
    slug: 'quick-reads',
    title: 'In one weekend',
    description: 'Short, self-contained stories with plenty to say.',
    ids: 'supergirl hellboy maus batman-year-one dark-knight-returns',
  },
  {
    slug: 'gotham-after-hours',
    title: 'Gotham after hours',
    description: 'A tour of Gotham through the eyes of its thieves, vigilantes and troublemakers.',
    ids: 'catwoman batgirl batwoman harley-quinn batman-2016 poison-ivy nightwing barbara-gordon-breakout',
  },
  {
    slug: 'out-of-orbit',
    title: 'Out of orbit',
    description: 'Lost robots, collapsing dimensions and a few familiar starships.',
    ids: 'descender star-trek star-trek-zero-point star-wars-the-fall-of-kylo-ren black-science legion-of-super-heroes the-last-starfighter',
  },
  {
    slug: 'small-town-secrets',
    title: 'Something in the woods',
    description: 'The woods are whispering. Even the ice cream truck sounds a little off.',
    ids: 'gideon-falls ice-cream-man beneath-the-trees wytches feral hyde-street the-twilight-zone',
  },
  {
    slug: 'witching-hour',
    title: 'A little magic',
    description: 'Potions, spells and the consequences of getting them wrong.',
    ids: 'pepper-carrot sabrina-the-teenage-witch zatanna doctor-strange frieren monstress',
  },
]

export function tile({
  title,
  id,
  creator,
  year,
  format,
  unit,
  total,
  score,
  matchedIssue,
  reason,
}: Comic & { matchedIssue?: string; reason?: string }) {
  return { title, id, creator, year, format, unit, total, score, matchedIssue, reason }
}

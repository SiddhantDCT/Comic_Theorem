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
]

export function tile({ title, id, creator, year, format, unit, total }: Comic) {
  return { title, id, creator, year, format, unit, total }
}

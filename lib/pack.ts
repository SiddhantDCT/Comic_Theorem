import { chapters, type Choice } from './episodes'
import { samples } from './samples'
const themes = ['Surprise', 'Superhero', 'Sci-Fi', 'Fantasy', 'Horror', 'Crime'] as const
export type Pack = { name: string; picks: Choice[] }
export function dailyPacks(day: number): Pack[] {
  const previews = samples()
  return themes
    .map((name, i) => {
      const eligible = previews.filter((s) => !i || s.genres.includes(name))
      if (eligible.length < 2 || !chapters.length) return null
      const first = (day + i * 3) % eligible.length
      const offset = first + Math.floor(eligible.length / 2)
      const second = eligible
        .map((_, j) => eligible[(offset + j) % eligible.length])
        .find((s) => s.series !== eligible[first].series)
      if (!second) return null
      return { name, picks: [eligible[first], second, chapters[day % chapters.length]] }
    })
    .filter((p) => p !== null)
}

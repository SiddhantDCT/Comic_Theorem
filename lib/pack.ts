import { chapters, type Choice } from './episodes'
import { samples } from './samples'
const themes = ['Surprise', 'Superhero', 'Sci-Fi', 'Fantasy', 'Horror', 'Crime'] as const
export type Pack = { name: string; picks: Choice[] }
export function dailyPacks(day: number): Pack[] {
  const previews = samples()
  return themes
    .map((name, i) => {
      const seen = new Set<string>()
      const eligible = previews.filter((s) => {
        if ((i && !s.genres.includes(name)) || seen.has(s.series)) return false
        seen.add(s.series)
        return true
      })
      if (eligible.length < 2 || !chapters.length) return null
      const first = (day + i * 3) % eligible.length
      const second = (first + Math.floor(eligible.length / 2)) % eligible.length
      return { name, picks: [eligible[first], eligible[second], chapters[day % chapters.length]] }
    })
    .filter((p) => p !== null)
}

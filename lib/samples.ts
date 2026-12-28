import { indexed } from './issue-index'
import { catalog } from './catalog'
import type { Choice } from './episodes'
export function samples(): Choice[] {
  const choices: Choice[] = []
  for (const series of catalog) {
    for (const number of series.issues) {
      const issue = indexed[series.source + '/' + number]
      if (!issue?.previews.length || !issue.cover) continue
      choices.push({
        id: series.id + '/' + number,
        title: issue.title,
        series: series.id,
        publisher: series.publisher,
        number,
        count: issue.previews.length,
        genres: series.genres,
        image: number === '1' ? '/covers/' + series.id + '.webp' : issue.cover,
      })
    }
  }
  return choices.sort((a, b) => Number(b.number === '1') - Number(a.number === '1'))
}

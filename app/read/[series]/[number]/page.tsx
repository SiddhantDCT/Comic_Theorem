import { notFound } from 'next/navigation'
import { chapters, webcomic, episodeUrl, episodes, panels } from '@/lib/episodes'
import { samples } from '@/lib/samples'
import { byId } from '@/lib/catalog'
import { indexed } from '@/lib/issue-index'
import { FocusReader } from '@/components/focus-reader'
type Props = { params: Promise<{ series: string; number: string }> }
function lookup(series: string, number: string) {
  const list = series === webcomic ? chapters : samples()
  const index = list.findIndex((c) => c.id === series + '/' + number)
  if (index < 0) return
  const entry = list[index]
  const next = list[index + 1]
  const episode = episodes.find((c) => String(c.number) === number)
  if (series === webcomic && episode) {
    return {
      entry,
      source: episodeUrl(episode),
      next,
      pages: panels(episode).map((p, i) => ({ ...p, ratio: episode.ratios[i] })),
    }
  }
  const issue = indexed[byId.get(series)?.source + '/' + number]
  if (!issue?.previews.length) return
  return {
    entry,
    source: issue.url,
    next,
    pages: issue.previews.map((src) => ({ src, original: src, ratio: 0.66 })),
  }
}
export async function generateMetadata({ params }: Props) {
  const { series, number } = await params
  return { title: lookup(series, number)?.entry.title || 'Reading room' }
}
export default async function Page({ params }: Props) {
  const { series, number } = await params
  const result = lookup(series, number)
  if (!result) notFound()
  return <FocusReader key={result.entry.id} {...result} />
}

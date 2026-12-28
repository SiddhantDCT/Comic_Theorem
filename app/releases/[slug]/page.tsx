import { currentCatalog } from '@/lib/live'
import { IssuePane } from '@/components/issue'
import { indexed, findRelease } from '@/lib/issue-index'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props) {
  return { title: findRelease(await currentCatalog(), (await params).slug)?.title || 'Issue' }
}
export default async function Page({ params }: Props) {
  const { slug } = await params
  const data = await currentCatalog()
  const item = findRelease(data, slug)
  if (!item) notFound()
  const number = item.url.split('/').at(-1)!
  const c = data.books.find((c) => item.url === c.source + '/' + number && c.issues.includes(number))
  if (c) redirect('/series/' + c.id + '?issue=' + number + '#issues')
  return (
    <article className="release-page">
      <Link href="/releases" className="back">
        <ArrowLeft size={18} /> New releases
      </Link>
      <IssuePane
        key={slug}
        slug={slug}
        initial={indexed[item.url]}
        listing={
          typeof item.reviews === 'number' && 'score' in item
            ? { title: item.title, url: item.url, reviews: item.reviews, score: item.score }
            : undefined
        }
      />
      <Link href="/browse" className="btn">
        Browse all series
      </Link>
    </article>
  )
}

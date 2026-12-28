import { catalog } from '@/lib/catalog'
import { indexed } from '@/lib/issue-index'
import { Community } from '@/components/guide'
export const metadata = { title: 'Community picks' }
export default function Page() {
  const issues = catalog.flatMap(({ source, id }) => {
    const item = indexed[source + '/1']
    if (!item?.reader || !item.critic || !item.reviews?.length) return []
    const review = item.reviews[0]
    return [
      {
        id,
        title: item.title,
        reader: Number(item.reader),
        critic: Number(item.critic),
        count: item.reviews.length,
        quote: review.text,
        credit: review.name,
        source: review.url,
      },
    ]
  })
  return <Community issues={issues} />
}

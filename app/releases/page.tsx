import { Calendar } from '@/components/calendar'
import { releaseSlug } from '@/lib/issues'
import { Stream } from '@/components/stream'
import { currentCatalog } from '@/lib/live'
import { Releases } from '@/components/releases'
export const metadata = { title: 'New releases' }
export default async function Page() {
  const data = await currentCatalog()
  return (
    <>
      <h1 className="heading">New releases</h1>
      {!!data.weeks?.length && (
        <Calendar
          weeks={data.weeks.map(({ date, checked, items }) => ({
            date,
            checked,
            items: items.map(({ url, ...item }) => ({ ...item, slug: releaseSlug({ url }) })),
          }))}
        />
      )}
      <div className="section-bar">
        <h2>On the stands</h2>
      </div>
      <p className="sub">
        Newly reviewed issues from Comic Book Roundup · Checked {data.releaseDate.slice(0, 10)}
      </p>
      <Releases releases={data.releases} />
      <Stream seed={Math.floor(Date.now() / 86400000)} />
    </>
  )
}

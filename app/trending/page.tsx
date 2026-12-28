import { tile } from '@/lib/catalog'
import { currentCatalog } from '@/lib/live'
import { Fire, Grid } from '@/components/shelf'
import { ranked } from '@/lib/catalog'
export const metadata = { title: 'Trending now' }
export default async function Trending() {
  return (
    <>
      <h1 className="heading">
        <Fire />
        Trending now
      </h1>
      <p className="sub">
        Most followed series on Comic Book RoundUp and MangaDex. Each source is ranked separately and updated
        daily.
      </p>
      <Grid comics={ranked((await currentCatalog()).books).map(tile)} />
    </>
  )
}

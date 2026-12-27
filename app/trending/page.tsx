import { Fire, Grid } from '@/components/shelf'
import { trending } from '@/lib/catalog'
export const metadata = { title: 'Trending now' }
export default function Trending() {
  return (
    <>
      <h1 className="heading">
        <Fire />
        Trending now
      </h1>
      <p className="sub">Our editorial shortlist of popular series, from fresh starts to fan favorites.</p>
      <Grid comics={trending} />
    </>
  )
}

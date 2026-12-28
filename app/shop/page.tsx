import { currentCatalog } from '@/lib/live'
import { offerIndex } from '@/lib/offers'
import { Shop } from '@/components/guide'
export const metadata = { title: 'Shop comics' }
export default async function Page() {
  return <Shop offers={(await currentCatalog()).offers || offerIndex} />
}

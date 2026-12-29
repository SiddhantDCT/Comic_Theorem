import { samples } from '@/lib/samples'
import { chapters } from '@/lib/episodes'
import { dailyPacks } from '@/lib/pack'
import { PackRoom } from '@/components/pack-room'
export const metadata = { title: 'Daily pack' }
export default function Page() {
  const day = Math.floor(Date.now() / 86400000)
  return <PackRoom key={day} day={day} packs={dailyPacks(day)} available={[...samples(), ...chapters]} />
}

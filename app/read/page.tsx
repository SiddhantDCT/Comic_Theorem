import { ReadingRoom } from '@/components/reading-room'
import { samples } from '@/lib/samples'
export const metadata = { title: 'Reading room' }
export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams
  return <ReadingRoom key={view} initial={view} samples={samples()} />
}

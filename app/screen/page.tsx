import { channels } from '@/lib/channel-cache'
import { Screen } from '@/components/guide'
export const metadata = { title: 'Movies & TV' }
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ type?: string | string[] }>
}) {
  const { type } = await searchParams
  return <Screen key={typeof type === 'string' ? type : 'All'} list={(await channels()).screen} />
}

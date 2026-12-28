import { channels } from '@/lib/channel-cache'
import { headlines } from '@/lib/dispatch'
import { Headlines } from '@/components/headlines'
export const metadata = { title: 'News' }
export default async function Page() {
  return <Headlines stories={headlines((await channels()).press)} />
}

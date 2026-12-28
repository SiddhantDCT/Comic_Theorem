import { channels } from '@/lib/channel-cache'
import { VideoDesk } from '@/components/headlines'
export const metadata = { title: 'Video' }
export default async function Page() {
  return <VideoDesk clips={(await channels()).press.videos} />
}

import { Stream } from '@/components/stream'
export const metadata = { title: 'Issue archive' }
export default function ArchivePage() {
  return <Stream seed={Math.floor(Date.now() / 86400000)} standalone />
}

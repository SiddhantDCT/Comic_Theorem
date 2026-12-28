import { Studio } from '@/components/studio/editor'
import './studio.css'
export const metadata = {
  title: 'Panel Studio',
  description:
    'Make a four-panel comic with Inky, the Comic Theorem ninja, and download a PNG or animated GIF.',
}
export default function Page() {
  return <Studio />
}

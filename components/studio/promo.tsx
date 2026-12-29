import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { FrameArt } from './art'
import { starter } from '@/lib/studio'

export function StudioBanner() {
  return (
    <Link href="/studio" className="feature-tile studio-banner" prefetch={false}>
      <div>
        <h2>
          Make your
          <br />
          own comic
        </h2>
        <span className="pack-go">
          Open Studio <ArrowRight size={18} />
        </span>
      </div>
      <div className="print-sample" aria-hidden="true">
        <FrameArt frame={{ ...starter.frames[1], scene: 'Impact', sound: 'POW!' }} animated thumbnail />
      </div>
    </Link>
  )
}

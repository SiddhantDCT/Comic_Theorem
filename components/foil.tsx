import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
export function Foil({ name = 'Mystery' }: { name?: string }) {
  return (
    <div className="foil" data-theme-name={name} aria-hidden="true">
      <div className="crimp" />
      <div className="skin">
        <span>COMIC THEOREM</span>
        <b>{name}</b>
        <img src="/inky.svg" alt="" />
        <strong>DAILY PACK</strong>
        <i>3 READS</i>
      </div>
      <div className="crimp" />
    </div>
  )
}
export function PackBanner() {
  return (
    <Link href="/pack" className="feature-tile pack-banner" prefetch={false}>
      <div>
        <h2>
          Surprise
          <br />
          comic cards
        </h2>
        <span className="pack-go">
          Open daily pack <ArrowRight size={18} />
        </span>
      </div>
      <div className="pack-stack" aria-hidden="true">
        <Foil name="Crime" />
        <Foil name="Fantasy" />
        <Foil />
      </div>
    </Link>
  )
}

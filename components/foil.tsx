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
    <Link href="/pack" className="block pack-banner" prefetch={false}>
      <div>
        <span className="eyebrow">Inky’s daily pack</span>
        <h2>What’s in the pack?</h2>
        <p>Two comic previews and a full episode, fresh every day.</p>
        <span className="pack-go">
          Open your pack <ArrowRight size={20} />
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

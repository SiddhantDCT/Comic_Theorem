import { ArrowRight, Newspaper } from 'lucide-react'
import Link from 'next/link'
import { releaseSlug } from '@/lib/issues'
import type { Release } from '@/lib/sources'
import { Art } from './issue'
export function Releases({ releases, preview = false }: { releases: Release[]; preview?: boolean }) {
  return (
    <section className={preview ? 'block' : ''}>
      {preview && (
        <div className="section-bar">
          <h2>
            <Newspaper />
            New releases
          </h2>
          <Link className="see-all" href="/releases">
            Release calendar <ArrowRight size={17} />
          </Link>
        </div>
      )}
      <div className="grid">
        {releases.slice(0, preview ? 6 : undefined).map((r) => (
          <article key={r.url} className="comic" data-kind="New issue" data-score={r.score}>
            <Link prefetch={false} className="cover-link" href={'/releases/' + releaseSlug(r)}>
              <span className="cover">
                <Art src={r.cover} alt={r.title} />
              </span>
              <strong>{r.title}</strong>
              <span className="credit">
                {r.score ? r.score.toFixed(1) + ' / 10 · ' : ''}
                {r.reviews ? r.reviews + ' critic review' + (r.reviews === 1 ? '' : 's') : 'Issue details'}
              </span>
            </Link>
          </article>
        ))}
      </div>
    </section>
  )
}

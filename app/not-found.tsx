import Link from 'next/link'
export default function MissingPage() {
  return (
    <section className="empty">
      <h2>Page missing</h2>
      <p>We couldn’t find that page in this edition.</p>
      <Link href="/" className="btn primary">
        Back to Discover
      </Link>
    </section>
  )
}

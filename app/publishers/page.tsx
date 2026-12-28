import { currentCatalog } from '@/lib/live'
import { Mark } from '@/components/mark'
import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
export const metadata = { title: 'Publishers' }
export default async function Page() {
  const { books } = await currentCatalog()
  const names = Array.from(new Set(books.map((c) => c.publisher)))
    .map((name) => ({ name, list: books.filter((c) => c.publisher === name) }))
    .sort((a, b) => b.list.length - a.list.length)
  return (
    <>
      <h1 className="heading">Publishers</h1>
      <p className="sub">
        {books.length} series from {names.length} publishers and independent creators
      </p>
      <div className="publisher-index">
        {names.map(({ name, list }) => (
          <Link
            key={name}
            className="publisher-card"
            href={'/browse?publisher=' + encodeURIComponent(name)}
            prefetch={false}
          >
            <span className="publisher-shelf">
              {list.slice(0, 4).map((b) => (
                <img loading="lazy" key={b.id} src={'/covers/' + b.id + '.webp'} alt="" />
              ))}
            </span>
            <Mark name={name} />
            <strong>{name}</strong>
            <span>
              {list.length} series <ArrowUpRight size={17} />
            </span>
          </Link>
        ))}
      </div>
    </>
  )
}

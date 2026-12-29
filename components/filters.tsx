'use client'
import { Search, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { facets, type Filters } from '@/lib/discovery'
import { useState } from 'react'
export function FilterBar({ filters }: { filters: Filters }) {
  const router = useRouter()
  const [q, setQ] = useState(filters.q || '')
  function apply(extra: Filters) {
    const params = new URLSearchParams()
    for (const [key, val] of Object.entries({ ...filters, q: q.trim(), ...extra }))
      if (val) params.set(key, val)
    router.push('/browse?' + params, { scroll: false })
  }
  return (
    <form
      className="filters"
      onSubmit={(e) => {
        e.preventDefault()
        apply({})
      }}
    >
      <div>
        <input
          type="search"
          maxLength={100}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Title, creator or genre"
          aria-label="Search catalog"
        />
        <button className="icon" aria-label="Search">
          <Search size={19} />
        </button>
      </div>
      {(['genre', 'format', 'publisher'] as const).map((key) => (
        <select
          key={key}
          aria-label={key}
          value={filters[key] || ''}
          onChange={(e) => apply({ [key]: e.target.value })}
        >
          <option value="">All {key}s</option>
          {facets[key].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      ))}
      <select
        aria-label="Publication status"
        value={filters.status || ''}
        onChange={(e) => apply({ status: e.target.value })}
      >
        <option value="">All statuses</option>
        {['Completed', 'Ongoing', 'Hiatus'].map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <select
        aria-label="Reading access"
        value={filters.access || ''}
        onChange={(e) => apply({ access: e.target.value })}
      >
        <option value="">All access</option>
        <option value="preview">Issue previews</option>
        <option value="full">Full episodes</option>
      </select>
      <select
        aria-label="Sort by"
        value={filters.sort || ''}
        onChange={(e) => apply({ sort: e.target.value })}
      >
        <option value="">Recommended</option>
        <option value="score">Top rated</option>
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
        <option value="title">Title A–Z</option>
      </select>
      {!!Object.keys(filters).length && (
        <Link href="/browse">
          <X size={16} /> Reset
        </Link>
      )}
    </form>
  )
}

'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
export function Arcade() {
  const path = usePathname()
  if (path === '/dash' || path === '/street' || path === '/studio') return null
  return (
    <Link
      href="/street"
      className="game-launch"
      prefetch={false}
      title="Panel Street · Genres"
      aria-label="Play Panel Street"
    >
      <img className="arcade-guide" src="/inky.svg" alt="" />
      <svg viewBox="0 0 24 18" width="28" shapeRendering="crispEdges" aria-hidden="true">
        <path fill="#151414" d="M4 1h16v2h2v4h1v4h1v5h-2v2h-4v-2h-2v-2H8v2H6v2H2v-2H0v-5h1V7h1V3h2z" />
        <path fill="#ffcf29" d="M6 5h2v2h2v2H8v2H6V9H4V7h2zm9 3h2v2h-2zm3-3h2v2h-2z" />
      </svg>
    </Link>
  )
}

import { Cast } from '@/components/cast'
export const metadata = { title: 'Characters' }
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ hero?: string; compare?: string }>
}) {
  const { hero, compare } = await searchParams
  const selected = typeof hero === 'string' ? hero : undefined,
    versus = typeof compare === 'string' ? compare : undefined
  return <Cast key={selected || versus || 'cast'} hero={selected} compare={versus} />
}

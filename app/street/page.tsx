import { redirect } from 'next/navigation'
import { Street } from '@/components/street/world'
export const metadata = { title: 'Panel Street · Explore by genre' }
export default async function Page({ searchParams }: { searchParams: Promise<{ game?: string }> }) {
  if ((await searchParams).game === 'dash') redirect('/dash')
  return <Street />
}

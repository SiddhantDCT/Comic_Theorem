import { readText, sameSiteMutation } from '@/lib/protection'
import { NextRequest, NextResponse } from 'next/server'
import { applyChange, decode, encode, mutation } from '@/lib/library'
import { cookieName } from '@/lib/library'
import { readAccount } from '@/lib/sync-store'
import { identify } from '@/lib/account'
const headers = { 'Cache-Control': 'private, no-store' }
export async function GET(req: NextRequest) {
  const account = await identify(req)
  if (account instanceof NextResponse) return account
  const data = req.cookies.get(account.cookie)?.value
  if (account.cookie !== cookieName && process.env.DATABASE_URL) {
    try {
      const library = (await readAccount(account.cookie)).library
      if (library) return NextResponse.json(library.value, { headers })
    } catch {
      return new Response(null, { status: 503, headers })
    }
  }
  const reader = decode(data)
  return NextResponse.json(!data && account.name ? { ...reader, name: account.name } : reader, { headers })
}
export async function PATCH(req: NextRequest) {
  if (!sameSiteMutation(req)) return new Response(null, { status: 403 })
  if (
    !req.headers
      .get('content-type')
      ?.split(';')[0]
      .trim()
      .toLowerCase()
      .match(/^application\/json$/)
  )
    return new Response(null, { status: 415 })
  const body = await readText(req, 32768).catch(() => null)
  if (body === null) return new Response(null, { status: 413, headers })
  let payload: unknown
  try {
    payload = JSON.parse(body)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400, headers })
  }
  const change = mutation.safeParse(payload)
  if (!change.success) return NextResponse.json({ error: 'Invalid reading data.' }, { status: 400, headers })
  const account = await identify(req)
  if (account instanceof NextResponse) return account
  const data = req.cookies.get(account.cookie)?.value
  if (account.cookie !== cookieName && process.env.DATABASE_URL)
    return NextResponse.json({ error: 'Reload to synchronize your library.' }, { status: 409, headers })
  const previous = decode(data)
  const reader = applyChange(
    !data && account.name ? { ...previous, name: account.name } : previous,
    change.data,
  )
  const value = encode(reader)
  if (value.length > 3800) return new Response(null, { status: 413 })
  const response = NextResponse.json(reader, { headers })
  response.cookies.set(account.cookie, value, {
    maxAge: 31536000,
    sameSite: 'lax',
    httpOnly: true,
    secure: process.env.VERCEL === '1' || req.nextUrl.protocol === 'https:',
    path: '/',
  })
  return response
}

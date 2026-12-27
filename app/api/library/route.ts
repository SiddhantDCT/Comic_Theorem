import { NextRequest, NextResponse } from 'next/server'
import { applyChange, cookieName, decode, encode, mutation } from '@/lib/library'
const headers = { 'Cache-Control': 'private, no-store' }
export function GET(req: NextRequest) {
  return NextResponse.json(decode(req.cookies.get(cookieName)?.value), { headers })
}
export async function PATCH(req: NextRequest) {
  const site = req.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin') return new Response(null, { status: 403 })
  if (!req.headers.get('content-type')?.startsWith('application/json'))
    return new Response(null, { status: 415 })
  if (Number(req.headers.get('content-length')) > 16384) return new Response(null, { status: 413 })
  const body = await req.text()
  if (body.length > 16384) return new Response(null, { status: 413 })
  let data: unknown
  try {
    data = JSON.parse(body)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400, headers })
  }
  const change = mutation.safeParse(data)
  if (!change.success) return NextResponse.json({ error: 'Invalid reading data.' }, { status: 400, headers })
  const reader = applyChange(decode(req.cookies.get(cookieName)?.value), change.data)
  const value = encode(reader)
  if (value.length > 3800) return new Response(null, { status: 413 })
  const response = NextResponse.json(reader, { headers })
  response.cookies.set(cookieName, value, {
    maxAge: 31536000,
    sameSite: 'lax',
    httpOnly: true,
    secure: req.nextUrl.protocol === 'https:',
    path: '/',
  })
  return response
}

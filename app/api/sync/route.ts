import { NextRequest, NextResponse } from 'next/server'
import { identify } from '@/lib/account'
import { cookieName, decode } from '@/lib/library'
import { readText, sameSiteMutation } from '@/lib/protection'
import { readAccount, saveDocument, write } from '@/lib/sync-store'
const headers = { 'Cache-Control': 'private, no-store' }
const reply = (status: number, data: unknown = {}) => NextResponse.json(data, { headers, status })
export async function GET(req: NextRequest) {
  if (!process.env.DATABASE_URL) return reply(404)
  const account = await identify(req)
  if (account instanceof NextResponse) return account
  if (account.cookie === cookieName) return reply(401)
  try {
    const docs = await readAccount(account.cookie)
    const cookie = req.cookies.get(account.cookie)?.value
    return reply(200, { docs, legacy: cookie ? decode(cookie) : { ...decode(), name: account.name } })
  } catch {
    return reply(503)
  }
}
export async function PUT(req: NextRequest) {
  if (!sameSiteMutation(req)) return reply(403)
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply(415)
  if (!process.env.DATABASE_URL) return reply(404)
  const account = await identify(req)
  if (account instanceof NextResponse) return account
  if (account.cookie === cookieName) return reply(401)
  const body = await readText(req, 262144).catch(() => null)
  if (body === null) return reply(413)
  let input
  try {
    input = JSON.parse(body)
  } catch {
    return reply(400)
  }
  const parsed = write.safeParse(input)
  if (!parsed.success) return reply(422)
  try {
    const result = await saveDocument(account.cookie, parsed.data)
    return reply(result === 'conflict' ? 409 : 200, { result })
  } catch {
    return reply(503)
  }
}

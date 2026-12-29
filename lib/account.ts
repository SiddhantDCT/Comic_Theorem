import { firebaseConfig } from './firebase-config'
import { cookieName } from './library'
import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'

export async function identify(req: Request) {
  const header = req.headers.get('authorization')
  if (header === null) return { cookie: cookieName, name: '' }
  const reject = (status: number) =>
    NextResponse.json(
      { error: status === 401 ? 'Sign in again.' : 'Account service unavailable.' },
      { status, headers: { 'Cache-Control': 'no-store' } },
    )
  if (!/^Bearer [a-zA-Z0-9_\-.]{32,8192}$/.test(header)) return reject(401)
  const idToken = header.slice(7)
  try {
    const response = await fetch(
      'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + firebaseConfig.apiKey,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(8500),
      },
    )
    if (!response.ok) return reject(response.status === 400 ? 401 : 503)
    const user = (await response.json()).users?.[0]
    if (!user?.localId || user.disabled) return reject(401)
    const claims = JSON.parse(Buffer.from(idToken.split('.')[1], 'base64url').toString())
    if (
      claims.aud !== firebaseConfig.projectId ||
      claims.iss !== 'https://securetoken.google.com/' + firebaseConfig.projectId ||
      claims.sub !== user.localId ||
      !Number.isSafeInteger(claims.exp) ||
      !Number.isSafeInteger(claims.auth_time) ||
      claims.exp * 1000 <= Date.now() ||
      Number(user.validSince) > claims.auth_time
    )
      return reject(401)
    const suffix = createHash('sha256').update(user.localId).digest('hex').slice(0, 32)
    const name =
      String(user.displayName || '')
        .slice(0, 32)
        .trim() || 'Reader'
    return { cookie: cookieName + '-' + suffix, name }
  } catch {
    return reject(503)
  }
}

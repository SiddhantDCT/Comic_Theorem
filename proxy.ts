import { NextResponse, type NextRequest } from 'next/server'
import { pagePolicy } from './lib/protection'
import { firebaseConfig } from './lib/firebase-config'
export function proxy(req: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const policy = pagePolicy(nonce, firebaseConfig.authDomain, process.env.NODE_ENV !== 'production')
  const headers = new Headers(req.headers)
  headers.set('Content-Security-Policy', policy)
  const response = NextResponse.next({ request: { headers } })
  response.headers.set('Content-Security-Policy', policy)
  return response
}
export const config = {
  matcher: [
    '/((?!api/|_next/|covers/|spotlights/|courier.png|rooftops.svg|icon.svg|favicon.ico|feed.xml|robots.txt|sitemap.xml).*)',
  ],
}

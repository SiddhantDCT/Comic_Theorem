export function pagePolicy(nonce: string, authHost: string, dev: boolean) {
  return [
    "default-src 'self'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "form-action 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://apis.google.com${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data: blob: https://static.dc.com https://cdn.shopify.com https://cdn.imagecomics.com https://www.peppercarrot.com https://images.comicbookroundup.com https://uploads.mangadex.org https://images.penguinrandomhouse.com",
    'frame-src https://books.google.com https://' + authHost + ' https://accounts.google.com',
    "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com https://apis.google.com https://" +
      authHost +
      (dev ? ' ws: wss:' : ''),
    "worker-src 'self' blob:",
  ].join('; ')
}
export class SizeLimit extends Error {}
export async function readText(input: Request | Response, limit: number) {
  if (Number(input.headers.get('content-length')) > limit) throw new SizeLimit()
  if (!input.body) return ''
  const stream = input.body.getReader(),
    decoder = new TextDecoder()
  let size = 0,
    text = ''
  try {
    for (;;) {
      const { done, value } = await stream.read()
      if (done) break
      size += value.byteLength
      if (size > limit) {
        await stream.cancel()
        throw new SizeLimit()
      }
      text += decoder.decode(value, { stream: true })
    }
    return text + decoder.decode()
  } finally {
    stream.releaseLock()
  }
}
export function sameSiteMutation(req: Request) {
  const site = req.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin') return false
  const origin = req.headers.get('origin')
  if (!origin) return true
  try {
    const url = new URL(origin)
    const target = new URL(req.url)
    return (
      url.origin === origin &&
      url.protocol === target.protocol &&
      url.host === (req.headers.get('host') || target.host)
    )
  } catch {
    return false
  }
}
export const xmlText = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')

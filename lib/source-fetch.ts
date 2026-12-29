import { readText } from './protection'
export async function sourceText(url: string, deadline: number, request: typeof fetch = fetch) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const remaining = deadline - Date.now()
    if (remaining <= 0) throw Error('Refresh time limit')
    const response = await request(url, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(Math.min(12500, remaining)),
      headers: { 'User-Agent': 'ComicTheorem/2.1 (+https://comic-theorem.vercel.app)' },
    })
    if (response.ok) return readText(response, 3000000)
    await response.body?.cancel()
    const delay = Math.max(400, Number(response.headers.get('Retry-After') || 0) * 1000)
    if (
      attempt ||
      ![429, 502, 503, 504].includes(response.status) ||
      !Number.isFinite(delay) ||
      delay > 2500 ||
      remaining <= delay
    )
      throw Error(new URL(url).hostname + ' responded ' + response.status)
    await new Promise((resolve) => setTimeout(resolve, delay))
  }
  throw Error('Retry exhausted')
}

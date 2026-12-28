import { readText } from './protection'
import refs from '../data/references.json'
export type Reference = {
  coverCredit: string
  shop?: string
  edition?: string
  pages?: number
  issued?: string
  isbn?: string
  binding?: string
  publisher?: string
  library?: string
  native?: string
  demographic?: string
  diamond?: string
  age?: string
  google?: string
}
export const references: Record<string, Reference> = refs
export async function bookPreview(ref: Reference) {
  if (!ref.isbn && !ref.google) return
  const key = ref.google || 'ISBN:' + ref.isbn
  try {
    const res = await fetch('https://books.google.com/books?bibkeys=' + key + '&jscmd=viewapi&callback=cb', {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(4500),
    })
    if (!res.ok) throw Error()
    const text = await readText(res, 128_000)
    const book = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))[key]
    if (
      !book ||
      book.bib_key !== key ||
      book.embeddable !== true ||
      !['partial', 'full'].includes(book.preview)
    )
      return
    return /^https:\/\/books\.google\.com\/books\?id=([\w-]+)/.exec(book.preview_url)?.[1]
  } catch {
    return ref.google
  }
}

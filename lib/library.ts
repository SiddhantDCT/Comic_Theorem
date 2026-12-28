import { z } from 'zod'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { byId, catalog } from './catalog'
import { guest, type Change, type Reader } from './reader'

export const cookieName = 'ct-books-v1'
const id = z.string().refine((value) => byId.has(value))
const profile = { name: z.string().trim().min(1).max(32), avatar: z.int().min(0).max(3) }
const entry = z
  .strictObject({
    id,
    chapter: z.number().min(0).max(99999).multipleOf(0.1).optional(),
    shelved: z.boolean().optional(),
    wishlist: z.boolean().optional(),
    bucket: z.boolean().optional(),
    progress: z.int().min(0).max(9999),
    done: z.boolean(),
    rating: z.int().min(0).max(5),
  })
  .refine((e) => {
    const book = byId.get(e.id)
    if (!book) return false
    const { total, format, chapters } = book
    if (e.shelved === false && (!(e.wishlist || e.bucket) || e.done || e.progress || e.chapter || e.rating))
      return false
    if (e.chapter !== undefined && (format !== 'Manga' || (chapters && e.chapter > chapters))) return false
    return !total || (e.progress <= total && e.done === (e.progress === total))
  })
const schema = z
  .strictObject({ ...profile, items: z.array(entry).max(catalog.length) })
  .refine((r) => new Set(r.items.map((i) => i.id)).size === r.items.length)
export const mutation = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('save'), entry }),
  z.strictObject({ action: z.literal('remove'), id }),
  z.strictObject({ action: z.literal('profile'), ...profile }),
  z.strictObject({ action: z.literal('restore'), reader: schema }),
])
export function applyChange(prev: Reader, change: Change): Reader {
  switch (change.action) {
    case 'profile':
      return { ...prev, name: change.name, avatar: change.avatar }
    case 'restore':
      return change.reader
    case 'remove':
      return { ...prev, items: prev.items.filter((item) => item.id !== change.id) }
    case 'save':
      return { ...prev, items: [change.entry, ...prev.items.filter((item) => item.id !== change.entry.id)] }
  }
}
export function encode(reader: Reader) {
  return deflateRawSync(JSON.stringify(reader)).toString('base64url')
}
export function decode(cookie?: string): Reader {
  if (!cookie || cookie.length > 3800) return guest
  try {
    const body = inflateRawSync(Buffer.from(cookie, 'base64url'), { maxOutputLength: 16384 })
    return schema.parse(JSON.parse(body.toString()))
  } catch {
    return guest
  }
}

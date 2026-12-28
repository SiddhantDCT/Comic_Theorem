export type Entry = {
  id: string
  progress: number
  rating: number
  done: boolean
  chapter?: number
  wishlist?: boolean
  bucket?: boolean
  shelved?: boolean
}
export type Reader = { name: string; avatar: number; items: Entry[] }
export const guest: Reader = { name: 'Reader', avatar: 0, items: [] }
export const newEntry = (id: string): Entry => ({ id, progress: 0, rating: 0, done: false })
export type Change =
  | { action: 'save'; entry: Entry }
  | { action: 'remove'; id: string }
  | { action: 'profile'; name: string; avatar: number }
  | { action: 'restore'; reader: Reader }

export const tracked = (e: Entry) => e.shelved !== false
export const started = (e: Entry) => !!(e.chapter || e.progress)
export function toggleList(
  entry: Entry | undefined,
  id: string,
  list: 'wishlist' | 'bucket' | 'shelved',
): Change {
  const e = entry ?? { ...newEntry(id), shelved: false }
  const next =
    list === 'shelved' && tracked(e)
      ? { ...newEntry(id), wishlist: e.wishlist, bucket: e.bucket, shelved: false }
      : { ...e, [list]: list === 'shelved' || !e[list] }
  if (!tracked(next) && !next.wishlist && !next.bucket) return { action: 'remove', id }
  return { action: 'save', entry: next }
}

export type Entry = { id: string; progress: number; rating: number; done: boolean }
export type Reader = { name: string; avatar: number; items: Entry[] }
export const guest: Reader = { name: 'Reader', avatar: 0, items: [] }
export const newEntry = (id: string): Entry => ({ id, progress: 0, rating: 0, done: false })
export type Change =
  | { action: 'save'; entry: Entry }
  | { action: 'remove'; id: string }
  | { action: 'profile'; name: string; avatar: number }
  | { action: 'restore'; reader: Reader }

import type { User } from 'firebase/auth'
import { applyChange, type Change, type Reader } from './reader'
import { roomSchema } from './room-schema'

type Doc = { revision: number; value: unknown }
type Snapshot = { docs: Record<string, Doc>; legacy: Reader }
type Local = { base: number; clean: string | null; operation?: string; pending?: string }
export type SyncStatus = { text: string; conflict?: string; guests?: number }
const keyMap = (uid: string): Record<string, string> => ({
  library: 'ct-library-' + uid,
  room: 'ct-room-v1-' + uid,
  projects: 'ct-studio-v1-' + uid + '-projects',
  draft: 'ct-studio-v1-' + uid,
  pack: 'ct-pack-v1-' + uid,
  hearts: 'ct-pack-v1-' + uid + '-hearts',
  preferences: 'ct-preferences-' + uid,
})
export function mergeReaders(account: Reader, guest: Reader) {
  const known = new Set(account.items.map((i) => i.id))
  return { ...account, items: [...account.items, ...guest.items.filter((i) => !known.has(i.id))] }
}
export function mergeHistory(account: string | null, guest: string | null) {
  const empty = { positions: {}, queue: [], finished: [], recent: [] }
  const a = JSON.parse(account || 'null') || empty
  const b = JSON.parse(guest || 'null') || empty
  const union = (k: string) => Array.from(new Set<string>([...a[k], ...b[k]]))
  const finished = union('finished').filter(
    (id) => a.finished.includes(id) || !Object.hasOwn(a.positions, id),
  )
  return {
    positions: { ...b.positions, ...a.positions },
    finished,
    queue: union('queue').filter((id) => !finished.includes(id)),
    recent: union('recent').slice(0, 24),
  }
}
export function guestRoomCount(raw: string | null) {
  if (!raw) return 0
  try {
    const { positions, queue, finished, recent } = roomSchema.parse(JSON.parse(raw))
    return new Set([...Object.keys(positions), ...queue, ...finished, ...recent]).size
  } catch {
    return 0
  }
}
export class Replica {
  private stopped = false
  private running = false
  private rerun = false
  private timer?: ReturnType<typeof setTimeout>
  private retry = 2000
  private conflict?: { kind: string; local: string; remote: Doc }
  private guest?: Reader
  private keys: Record<string, string>
  private prefix: string
  constructor(
    private user: User,
    private render: (r: Reader) => void,
    private status: (s: SyncStatus) => void,
  ) {
    this.keys = keyMap(user.uid)
    this.prefix = 'ct-rev:' + user.uid + ':'
  }
  private key(kind: string) {
    return kind.startsWith('note:') ? 'ct-journal:' + this.user.uid + ':' + kind.slice(5) : this.keys[kind]
  }
  private read(kind: string): Local {
    return JSON.parse(localStorage.getItem(this.prefix + kind) || 'null') || { base: 0, clean: null }
  }
  private set(kind: string, state: Local) {
    localStorage.setItem(this.prefix + kind, JSON.stringify(state))
  }
  private show(kind: string, value: string) {
    localStorage.setItem(this.key(kind), value)
    if (kind === 'library') this.render(JSON.parse(value))
    else {
      window.dispatchEvent(new Event(kind === 'room' ? 'reading-change' : 'account-change'))
      window.dispatchEvent(new CustomEvent('remote-document', { detail: this.key(kind) }))
    }
  }
  private async request(body?: object) {
    const token = await this.user.getIdToken()
    if (this.stopped) throw Error()
    const res = await fetch('/api/sync', {
      method: body ? 'PUT' : 'GET',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    })
    if (res.status === 409) return { result: 'conflict' }
    if (!res.ok) throw Error(String(res.status))
    return res.json()
  }
  start() {
    for (const name of ['focus', 'online', 'storage', 'account-edit'])
      window.addEventListener(name, this.changed)
    this.run()
  }
  stop() {
    this.stopped = true
    clearTimeout(this.timer)
    for (const name of ['focus', 'online', 'storage', 'account-edit'])
      window.removeEventListener(name, this.changed)
  }
  private changed = (event: Event) => {
    if (event instanceof StorageEvent && (!event.key || event.key.startsWith('ct-rev:'))) return
    if (event.type === 'account-edit') this.status({ text: 'Saving…', conflict: this.conflict?.kind })
    this.schedule(300)
  }
  private schedule(ms: number) {
    clearTimeout(this.timer)
    if (!this.stopped)
      this.timer = setTimeout(() => {
        if (ms < 60000 || !document.hidden) this.run()
      }, ms)
  }
  update(change: Change) {
    const raw = localStorage.getItem(this.keys.library)
    if (!raw) return false
    this.show('library', JSON.stringify(applyChange(JSON.parse(raw), change)))
    this.changed(new Event('account-edit'))
    return true
  }
  resolve(local: boolean) {
    const c = this.conflict
    if (c && localStorage.getItem(this.key(c.kind)) === c.local) {
      const clean = this.serialize(c.kind, c.remote.value)
      if (!local) this.show(c.kind, clean)
      this.set(c.kind, { base: c.remote.revision, clean })
    }
    this.conflict = undefined
    this.run()
  }
  migrate(accept: boolean) {
    if (accept && this.guest) {
      const account = JSON.parse(localStorage.getItem(this.keys.library)!)
      const room = localStorage.getItem(keyMap('guest').room)
      const merged = guestRoomCount(room)
        ? mergeHistory(localStorage.getItem(this.keys.room), room)
        : null
      this.show('library', JSON.stringify(mergeReaders(account, this.guest)))
      if (merged) this.show('room', JSON.stringify(merged))
    }
    localStorage.setItem(this.prefix + 'guest', 'skip')
    this.guest = undefined
    this.run()
  }
  private serialize(kind: string, value: unknown) {
    return kind.startsWith('note:') ? String(value) : JSON.stringify(value)
  }
  private async exchange() {
    const { docs, legacy }: Snapshot = await this.request()
    if (this.stopped) return
    const notes = 'ct-journal:' + this.user.uid + ':'
    const kinds = new Set([
      ...Object.keys(this.keys),
      ...Object.keys(docs),
      ...Object.keys(localStorage)
        .filter((k) => k.startsWith(notes))
        .map((k) => 'note:' + k.slice(notes.length)),
    ])
    if (
      !localStorage.getItem(this.keys.library) &&
      (!docs.library || (legacy.items.length && !this.read('library').base))
    )
      this.show('library', JSON.stringify(legacy))
    this.conflict = undefined
    for (const kind of kinds) {
      if (this.stopped) return
      const key = this.key(kind)
      const state = this.read(kind)
      const local = localStorage.getItem(key)
      const remote = docs[kind]
      const clean = remote ? this.serialize(kind, remote.value) : null
      if (remote && state.base > remote.revision) throw Error('stale')
      if (remote && !state.operation && (local === null || local === clean || local === state.clean)) {
        if (local !== clean) this.show(kind, clean!)
        if (state.base !== remote.revision || state.operation || state.clean !== clean)
          this.set(kind, { base: remote.revision, clean })
        continue
      }
      if (local === null) continue
      if (remote && remote.revision !== state.base && !state.operation) {
        this.conflict ??= { kind, local, remote }
        continue
      }
      const pending = state.pending ?? local
      const operation = state.operation ?? crypto.randomUUID()
      this.set(kind, { ...state, pending, operation })
      const { result } = await this.request({
        kind,
        base: state.base,
        operation,
        value: kind.startsWith('note:') ? pending : JSON.parse(pending),
      }).catch((error) => {
        if (['413', '422'].includes(error.message)) this.set(kind, { base: state.base, clean: state.clean })
        throw error
      })
      if (this.stopped) return
      if (result === 'conflict') {
        this.set(kind, { base: state.base, clean: state.clean })
        this.rerun = true
        continue
      }
      this.set(kind, { base: state.base + 1, clean: pending })
      if (result === 'duplicate' || localStorage.getItem(key) !== pending) this.rerun = true
    }
    if (!this.stopped && !localStorage.getItem(this.prefix + 'guest') && !this.guest) {
      const response = await fetch('/api/library', { cache: 'no-store' })
      if (response.ok) this.guest = await response.json()
    }
  }
  run = async () => {
    if (this.stopped) return
    if (this.running) {
      this.rerun = true
      return
    }
    this.running = true
    this.rerun = false
    try {
      if (navigator.locks)
        await navigator.locks.request(this.prefix, () => (this.stopped ? undefined : this.exchange()))
      else await this.exchange()
      if (this.stopped) return
      const raw = localStorage.getItem(this.keys.library)
      if (raw) this.render(JSON.parse(raw))
      const count =
        (this.guest?.items.length || 0) +
        (this.guest ? guestRoomCount(localStorage.getItem(keyMap('guest').room)) : 0)
      this.status({
        text: this.conflict ? 'Choose a version' : this.rerun ? 'Saving…' : 'Synced',
        conflict: this.conflict?.kind,
        guests: count,
      })
      this.retry = 2000
      this.schedule(this.rerun ? 100 : 60000)
    } catch (error) {
      if (this.stopped) return
      try {
        const raw = localStorage.getItem(this.keys.library)
        if (raw) this.render(JSON.parse(raw))
      } catch {}
      const code = (error as Error).message
      this.status({
        text:
          code === '401'
            ? 'Sign in again'
            : ['413', '422'].includes(code)
              ? 'Check saved data'
              : navigator.onLine
                ? 'Sync pending'
                : 'Offline',
      })
      if (!['401', '413', '422'].includes(code)) this.schedule((this.retry = Math.min(this.retry * 2, 60000)))
    } finally {
      this.running = false
    }
  }
}

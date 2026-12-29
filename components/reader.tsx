'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { type Reader, type Change, toggleList, guest } from '@/lib/reader'
import { CheckCircle2, CircleAlert } from 'lucide-react'

import { watchUser } from '@/lib/firebase-client'
import type { Replica, SyncStatus } from '@/lib/replica'
import type { User } from 'firebase/auth'
async function identity(user: User | null): Promise<Record<string, string>> {
  return user ? { Authorization: 'Bearer ' + (await user.getIdToken()) } : {}
}
type State = {
  replica?: Replica
  syncStatus: SyncStatus
  user: User | null
  account: boolean
  setAccount: (open: boolean) => void
  ready: boolean
  reader: Reader
  update: (change: Change, message?: string) => Promise<boolean>
  toggle: (id: string) => void
  busy: boolean
  notify: (text: string, error?: boolean) => void
  openSeries: (id: string, replace?: boolean) => void
  profile: boolean
  setProfile: (open: boolean) => void
}
const Context = createContext<State | null>(null)
export const useReader = () => useContext(Context)!
export function ReaderProvider({
  cloud,
  initial,
  children,
}: {
  cloud: boolean
  initial: Reader
  children: React.ReactNode
}) {
  const [user, setUser] = useState<User | null>(null)
  const [account, setAccount] = useState(false)
  const [ready, setReady] = useState(false)
  const remote = useRef<Replica | undefined>(undefined)
  const [syncStatus, status] = useState<SyncStatus>({ text: 'Saved on this device' })
  const active = useRef<User | null>(null)
  const revision = useRef(0)
  const [reader, setReader] = useState(initial)
  const [profile, setProfile] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState({ text: '', error: false })
  const lock = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const router = useRouter()
  const notify = useCallback((text: string, error = false) => {
    clearTimeout(timer.current)
    setToast({ text, error })
    timer.current = setTimeout(() => setToast({ text: '', error: false }), 2600)
  }, [])
  useEffect(() => {
    let mounted = true
    async function sync(current: User | null, changed: boolean) {
      if (!changed && lock.current) return
      const tick = ++revision.current
      try {
        const res = await fetch('/api/library', { headers: await identity(current), cache: 'no-store' })
        if (!res.ok) throw new Error()
        const data = await res.json()
        if (mounted && tick === revision.current) setReader(data)
      } catch {
        if (mounted && tick === revision.current)
          notify('Library unavailable. Check your connection and retry.', true)
      } finally {
        if (mounted && tick === revision.current) setReady(true)
      }
    }
    let first = true
    const off = watchUser((next) => {
      remote.current?.stop()
      remote.current = undefined
      revision.current++
      status({ text: 'Saved on this device' })
      active.current = next
      setUser(next)
      setProfile(false)
      if (first && !next) {
        setReady(true)
        first = false
        return
      }
      first = false
      setReady(false)
      setReader(guest)
      if (next && cloud) {
        status({ text: 'Connecting…' })
        const tick = revision.current
        void import('@/lib/replica')
          .then(({ Replica }) => {
            if (!mounted || tick !== revision.current) return
            remote.current = new Replica(
              next,
              (r) => {
                setReader(r)
                setReady(true)
              },
              (s) => {
                status(s)
                setReady(true)
              },
            )
            remote.current.start()
          })
          .catch(() => {
            if (mounted && tick === revision.current) {
              status({ text: 'Reload to reconnect' })
              setReady(true)
            }
          })
      } else void sync(next, true)
    })
    function focus() {
      if (!first && !(active.current && cloud)) void sync(active.current, false)
    }
    window.addEventListener('focus', focus)
    return () => {
      mounted = false
      remote.current?.stop()
      off()
      window.removeEventListener('focus', focus)
      clearTimeout(timer.current)
    }
  }, [notify, cloud])
  async function update(change: Change, message?: string) {
    if (lock.current || !ready || active.current?.uid !== user?.uid) return false
    if (cloud && user) {
      try {
        if (remote.current?.update(change)) {
          if (message) notify(message)
          return true
        }
      } catch {}
      notify('Unable to save. Check your connection and browser storage.', true)
      return false
    }
    const tick = ++revision.current
    lock.current = true
    setBusy(true)
    try {
      const res = await fetch('/api/library', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...(await identity(user)) },
        body: JSON.stringify(change),
      })
      if (!res.ok) throw new Error()
      const data = await res.json()
      if (tick !== revision.current) return false
      setReader(data)
      if (message) notify(message)
      return true
    } catch {
      if (tick !== revision.current) return false
      notify(
        change.action === 'restore'
          ? 'Unable to restore this backup.'
          : 'Couldn’t save changes. Please retry.',
        true,
      )
      return false
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  function toggle(id: string) {
    const change = toggleList(
      reader.items.find((e) => e.id === id),
      id,
      'shelved',
    )
    void update(
      change,
      change.action === 'save' && change.entry.shelved ? 'Added to library' : 'Removed from library',
    )
  }
  function openSeries(id: string, replace = false) {
    const url = '/series/' + encodeURIComponent(id)
    if (replace) router.replace(url)
    else router.push(url)
  }
  return (
    <Context.Provider
      value={{
        replica: remote.current,
        syncStatus,
        reader: ready ? reader : guest,
        user,
        ready,
        account,
        setAccount,
        update,
        busy: busy || !ready,
        notify,
        toggle,
        profile,
        setProfile,
        openSeries,
      }}
    >
      {children}
      <div className={'toast' + (toast.text ? ' visible' : '')} role="status">
        {toast.error ? <CircleAlert size={19} /> : <CheckCircle2 size={19} />}
        {toast.text}
      </div>
    </Context.Provider>
  )
}

'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { type Reader, type Change, newEntry, guest } from '@/lib/reader'
import { CheckCircle2, CircleAlert } from 'lucide-react'

import {watchUser} from '@/lib/firebase-client'
import type {User} from 'firebase/auth'
async function identity(user:User|null):Promise<Record<string,string>>{
  return user?{Authorization:'Bearer '+await user.getIdToken()}:{}
}
type State = {
  user:User|null
  account:boolean
  setAccount:(open:boolean)=>void
  ready:boolean
  reader: Reader
  update: (change: Change, message?: string) => Promise<boolean>
  toggle: (id: string) => void
  busy: boolean
  notify: (text: string, error?: boolean) => void
  openSeries: (id: string, replace?: boolean) => void
  closeSeries: () => void
  profile: boolean
  setProfile: (open: boolean) => void
}
const Context = createContext<State | null>(null)
export const useReader = () => useContext(Context)!
export function ReaderProvider({ initial, children }: { initial: Reader; children: React.ReactNode }) {
  const [user,setUser]=useState<User|null>(null)
  const [account,setAccount]=useState(false)
  const [ready,setReady]=useState(false)
  const active=useRef<User|null>(null)
  const revision=useRef(0)
  const [reader, setReader] = useState(initial)
  const [profile, setProfile] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState({ text: '', error: false })
  const lock = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pathname = usePathname()
  const params = useSearchParams()
  const notify = useCallback((text: string, error = false) => {
    clearTimeout(timer.current)
    setToast({ text, error })
    timer.current = setTimeout(() => setToast({ text: '', error: false }), 2600)
  }, [])
  useEffect(()=>{
    let mounted=true
    async function sync(current:User|null,changed:boolean){
      if(!changed&&lock.current)return
      const tick=++revision.current
      try{
        const res=await fetch('/api/library',{headers:await identity(current),cache:'no-store'})
        if(!res.ok)throw new Error()
        const data=await res.json()
        if(mounted&&tick===revision.current)setReader(data)
      }catch{
        if(mounted&&tick===revision.current)notify('Library unavailable. Check your connection and retry.',true)
      } finally{
        if(mounted&&tick===revision.current)setReady(true)
      }
    }
    let first=true
    const off=watchUser(next=>{
      active.current=next
      setUser(next)
      setProfile(false)
      if(first&&!next){setReady(true);first=false;return}
      first=false
      setReady(false)
      setReader(guest)
      void sync(next,true)
    })
    function focus(){if(!first)void sync(active.current,false)}
    window.addEventListener('focus',focus)
    return ()=>{mounted=false;off();window.removeEventListener('focus',focus);clearTimeout(timer.current)}
  },[notify])
  async function update(change: Change, message?: string) {
    if (lock.current||!ready) return false
    const tick=++revision.current
    lock.current = true
    setBusy(true)
    try {
      const res = await fetch('/api/library', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json',...await identity(user) },
        body: JSON.stringify(change),
      })
      if (!res.ok) throw new Error()
      const data=await res.json()
      if(tick!==revision.current)return false
      setReader(data)
      if (message) notify(message)
      return true
    } catch {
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
    if (reader.items.some((e) => e.id === id)) void update({ action: 'remove', id }, 'Removed from library')
    else void update({ action: 'save', entry: newEntry(id) }, 'Added to library')
  }
  function openSeries(id: string, replace = false) {
    const q = new URLSearchParams(params)
    q.set('series', id)
    const url = pathname + '?' + q
    if (replace) window.history.replaceState({ fromGrid: history.state?.fromGrid }, '', url)
    else window.history.pushState({ fromGrid: true }, '', url)
  }
  const closeSeries = useCallback(() => {
    if (history.state?.fromGrid) {
      history.back()
      return
    }
    const url = new URL(location.href)
    url.searchParams.delete('series')
    window.history.replaceState({}, '', url.pathname + url.search)
  }, [])
  return (
    <Context.Provider
      value={{ reader, user, ready, account, setAccount, update, busy:busy||!ready, notify, toggle, profile, setProfile, openSeries, closeSeries }}
    >
      {children}
      <div className={'toast' + (toast.text ? ' visible' : '')} role="status">
        {toast.error ? <CircleAlert size={19} /> : <CheckCircle2 size={19} />}
        {toast.text}
      </div>
    </Context.Provider>
  )
}

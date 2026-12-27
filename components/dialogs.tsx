'use client'

import { useEffect, useRef, useState } from 'react'
import { Download, Minus, Plus, Star, Upload, X } from 'lucide-react'
import { useReader } from './reader'
import { Account } from './account'
import { logout,rename } from '@/lib/firebase-client'
import { Avatar } from './header'
import { type Comic } from '@/lib/catalog'
import { type Entry, type Reader } from '@/lib/reader'

export function Modal({
  children,
  close,
  small = false,
}: {
  children: React.ReactNode
  close: () => void
  small?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = old
    }
  }, [])
  return (
    <dialog
      className={small ? 'compact' : ''}
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="dialog-body">
        <button aria-label="Close dialog" className="close icon" onClick={close}>
          <X size={23} />
        </button>
        {children}
      </div>
    </dialog>
  )
}

export function Tracker({ c, item }: { c: Comic; item: Entry }) {
  const { update, busy } = useReader()
  const [value, setValue] = useState(String(item.progress))
  const [error, setError] = useState(false)
  const limit = c.total || 9999
  useEffect(() => {
    setValue(String(item.progress))
  }, [item.progress])
  async function write(entry: Entry) {
    const ok = await update({ action: 'save', entry })
    setError(!ok)
    if (!ok) setValue(String(item.progress))
  }
  function progress(n: number) {
    const next = Math.max(0, Math.min(limit, Math.floor(n)))
    setValue(String(next))
    if (next !== item.progress) void write({ ...item, progress: next, done: next === c.total })
  }
  return (
    <div className="tracker">
      <div className="stat-row">
        <b>{item.done ? 'Completed' : item.progress ? 'Reading' : 'Want to read'}</b>
        <button
          className="done-link"
          disabled={busy}
          onClick={() =>
            write({
              ...item,
              done: !item.done,
              progress: c.total ? (item.done ? c.total - 1 : c.total) : item.progress,
            })
          }
        >
          {item.done ? 'Reopen' : 'Mark complete'}
        </button>
      </div>
      {c.total && <progress max={c.total} value={item.progress} aria-label="Reading progress" />}
      <div className="stat-row">
        <span>{c.unit === 'issue' ? 'Issues' : 'Volumes'} read</span>
        <div className="stepper">
          <button
            className="icon"
            title="Decrease progress"
            aria-label="Decrease progress"
            disabled={!item.progress || busy}
            onClick={() => progress(item.progress - 1)}
          >
            <Minus size={16} />
          </button>
          <input
            aria-label="Reading progress"
            inputMode="numeric"
            disabled={busy}
            value={value}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              if (/^\d{0,4}$/.test(e.target.value)) setValue(e.target.value)
            }}
            onBlur={() => progress(Number(value))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
          />
          {c.total && <span>/ {c.total}</span>}
          <button
            className="icon"
            title="Increase progress"
            aria-label="Increase progress"
            disabled={item.progress >= limit || busy}
            onClick={() => progress(item.progress + 1)}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      <div className="stat-row">
        <span>Your rating</span>
        <div className="stars">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              aria-label={n + ' stars'}
              title={item.rating === n ? 'Clear rating' : n + ' stars'}
              aria-pressed={item.rating === n}
              disabled={busy}
              onClick={() => write({ ...item, rating: item.rating === n ? 0 : n })}
            >
              <Star size={21} fill={n <= item.rating ? '#ffc221' : 'none'} />
            </button>
          ))}
        </div>
      </div>
      {error && <small role="alert">Save failed. Please try again.</small>}
    </div>
  )
}
function Profile() {
  const { reader, update, busy, setProfile,user,setAccount,notify } = useReader()
  const [name, setName] = useState(reader.name)
  const [avatar, setAvatar] = useState(reader.avatar)
  const [backup, setBackup] = useState<Reader | null>(null)
  const [error, setError] = useState('')
  const close = () => setProfile(false)
  async function importFile(file: File) {
    try {
      if (file.size > 16384) throw new Error()
      const data = JSON.parse(await file.text())
      if (!Array.isArray(data?.items) || !Number.isInteger(data.avatar) || typeof data.name !== 'string')
        throw new Error()
      setError('')
      setBackup(data)
    } catch {
      setError('Choose a Comic Theorem library backup.')
    }
  }
  return (
    <Modal close={close} small>
      <h2 id="dialog-title">Reader profile</h2>
      <p>{user?<b className="user-email">{user.email}</b>:'Guest profile'} · Library saved in this browser</p>
        {user?<button className="auth-link" onClick={async()=>{try{await logout();close();notify('Signed out')}catch{setError('Could not sign out. Try again.')}}}>Sign out</button>:<button className="auth-link" onClick={()=>{close();setAccount(true)}}>Sign in to your account</button>}
      <div className="profile-avatars">
        {[0, 1, 2, 3].map((n) => (
          <button
            key={n}
            onClick={() => setAvatar(n)}
            aria-label={'Avatar ' + (n + 1)}
            aria-pressed={avatar === n}
          >
            <Avatar id={n} />
          </button>
        ))}
      </div>
      <label className="eyebrow" htmlFor="name">
        Display name
      </label>
      <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={32} />
      <button
        disabled={busy || !name.trim()}
        className="btn primary"
        onClick={async () => {
          if (await update({ action: 'profile', avatar, name: name.trim() }, 'Profile updated')) {
            if(user)try{await rename(name.trim())}catch{setError('Saved locally. Please sign in again to update your Firebase name.');return}
            close()
          }
          else setError('Couldn’t update your profile.')
        }}
      >
        Save changes
      </button>
      <hr />
      {backup ? (
        <>
          <p>
            Replace your library with the {backup.items.length} titles in this backup? Your current profile
            and progress will be replaced.
          </p>
          <div className="backup">
            <button className="btn" onClick={() => setBackup(null)}>
              Cancel
            </button>
            <button
              disabled={busy}
              className="btn primary"
              onClick={async () => {
                if (await update({ action: 'restore', reader: backup }, 'Library restored')) close()
                else {
                  setBackup(null)
                  setError('Invalid backup or connection error.')
                }
              }}
            >
              Replace library
            </button>
          </div>
        </>
      ) : (
        <div className="backup">
          <a
            className="btn"
            href={'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(reader))}
            download="comic-theorem.json"
          >
            <Download size={17} />
            Export
          </a>
          <label className="btn">
            <Upload size={17} />
            Import
            <input
              type="file"
              accept=".json"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void importFile(file)
                e.target.value = ''
              }}
            />
          </label>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </Modal>
  )
}
export function DialogLayer() {
  const { profile,account,setAccount } = useReader()
  if(account)return <Modal close={()=>setAccount(false)} small><Account/></Modal>
  return profile ? <Profile /> : null
}

'use client'
import { useEffect, useRef, useState } from 'react'
import { FolderOpen, Link2, Save, Trash2, X } from 'lucide-react'
import { readFragment, shareFragment, script, templates, type Strip } from '@/lib/studio'
import { useReader } from '../reader'
import { FrameArt } from './art'

export function Projects({
  strip,
  storage,
  load,
}: {
  strip: Strip
  storage: string
  load: (s: Strip) => void
}) {
  const key = storage + '-projects'
  const { notify } = useReader()
  const [projects, set] = useState<Strip[]>([])
  const [shared, setShared] = useState<Strip>()
  const [url, fallback] = useState('')
  const [removing, confirm] = useState(-1)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    try {
      const data = script
        .array()
        .max(24)
        .parse(JSON.parse(localStorage.getItem(key) || '[]'))
      set(data)
    } catch {
      notify('Could not load projects from this browser.', true)
    }
    function receive() {
      if (!location.hash.startsWith('#strip=')) return
      const incoming = readFragment(location.hash)
      if (!incoming) {
        notify('This comic link is incomplete.', true)
        return
      }
      setShared(incoming)
      if (!dialog.current?.open) dialog.current?.showModal()
    }
    receive()
    window.addEventListener('hashchange', receive)
    return () => window.removeEventListener('hashchange', receive)
  }, [key, notify])
  function store(next: Strip[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next))
      window.dispatchEvent(new Event('account-edit'))
      set(next)
      confirm(-1)
      return true
    } catch {
      notify('No space for the project. Copy a link to keep it.', true)
      return false
    }
  }
  function save() {
    if (projects.length >= 24) return
    const next = [strip, ...projects.filter((p) => JSON.stringify(p) !== JSON.stringify(strip))]
    if (store(next)) notify('Saved a copy in Projects')
  }
  function choose(s: Strip) {
    load(s)
    dialog.current?.close()
  }
  async function share() {
    const href = location.origin + '/studio' + shareFragment(strip)
    try {
      await navigator.clipboard.writeText(href)
      notify('Comic link copied. Anyone with it can open a copy.')
      fallback('')
    } catch {
      fallback(href)
    }
  }
  return (
    <>
      <div className="project-actions">
        <button className="btn" onClick={() => dialog.current?.showModal()}>
          <FolderOpen size={17} /> Projects
        </button>
        <button className="btn" onClick={share}>
          <Link2 size={17} /> Copy link
        </button>
        {url && <input readOnly aria-label="Comic link" value={url} onFocus={(e) => e.target.select()} />}
      </div>
      <dialog
        className="studio-projects"
        aria-label="Comic projects"
        ref={dialog}
        onClose={() => {
          confirm(-1)
          if (shared) {
            setShared(undefined)
            history.replaceState(null, '', location.pathname + location.search)
          }
        }}
      >
        <div>
          <h2>{shared ? 'Shared comic' : 'Projects'}</h2>
          <button aria-label="Close projects" onClick={() => dialog.current?.close()} className="icon">
            <X />
          </button>
        </div>
        {shared ? (
          <section>
            <h3>{shared.title || 'Untitled'}</h3>
            <div className="shared-strip">
              {shared.frames.map((f, i) => (
                <FrameArt key={i} frame={f} animated />
              ))}
            </div>
            <p>Editing a copy will replace the current draft. You can undo this in the editor.</p>
            <button className="btn primary" onClick={() => choose(shared)}>
              Edit a copy
            </button>
          </section>
        ) : (
          <>
            <p>
              Save up to 24 copies. Opening a project or template replaces the current draft. Use Undo to go
              back.
            </p>
            <button className="btn primary" onClick={save} disabled={projects.length >= 24}>
              <Save size={16} /> Save a copy · {projects.length}/24
            </button>
            {!!projects.length && <h3>Saved comics</h3>}
            <div className="project-grid">
              {projects.map((s, i) => (
                <div key={i}>
                  <button aria-label={s.title || 'Untitled'} onClick={() => choose(s)}>
                    <FrameArt frame={s.frames[0]} thumbnail />
                    <strong>{s.title || 'Untitled'}</strong>
                  </button>
                  {removing === i ? (
                    <div className="project-remove">
                      <button onClick={() => store(projects.filter((_, j) => j !== i))}>Delete</button>
                      <button onClick={() => confirm(-1)}>Cancel</button>
                    </div>
                  ) : (
                    <button
                      className="icon"
                      aria-label={'Delete ' + (s.title || 'untitled')}
                      onClick={() => confirm(i)}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <h3>Start from a template</h3>
            <div className="project-grid">
              {templates.map((t) => (
                <button key={t.title} aria-label={t.title} onClick={() => choose(t)}>
                  <FrameArt frame={t.frames[0]} thumbnail />
                  <strong>{t.title}</strong>
                </button>
              ))}
            </div>
          </>
        )}
      </dialog>
    </>
  )
}

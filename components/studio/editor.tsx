'use client'
import { useEffect, useState, useRef } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FlipHorizontal,
  Plus,
  Redo2,
  Trash2,
  Undo2,
  Play,
  Pause,
  X,
  Move,
  Check,
} from 'lucide-react'
import { useRemoteVersion } from '../remote-version'
import { useReader } from '../reader'
import { useMotion } from '../motion'
import { Ninja } from '../ninja'
import {
  blankFrame,
  moveFrame,
  poses,
  place,
  scenes,
  script,
  stamps,
  starter,
  type Strip,
  type Frame,
} from '@/lib/studio'
import { exportStrip } from './paint'
import { FrameArt } from './art'
import { Projects } from './projects'

type Draft = { strip: Strip; index: number }
const initial: Draft = { strip: starter, index: 0 }
export function Studio() {
  const { ready, user } = useReader()
  const id = 'ct-studio-v1-' + (user?.uid || 'guest')
  const version = useRemoteVersion(id, id + '-projects')
  return ready ? <Editor key={id + ':' + version} storage={id} /> : <Ninja label="Opening studio" />
}
function Editor({ storage }: { storage: string }) {
  const [draft, set] = useState(initial)
  const [saved, save] = useState<'loading' | 'saved' | 'local' | 'blocked'>('loading')
  const [past, remember] = useState<Draft[]>([])
  const [future, forward] = useState<Draft[]>([])
  const [pending, wait] = useState('')
  const [progress, setProgress] = useState(0)
  const exportTask = useRef<AbortController | null>(null)
  useEffect(() => () => exportTask.current?.abort(), [])
  const [show, showPanel] = useState<number | null>(null)
  const [animate, play] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const lastEdit = useRef('')
  const { notify } = useReader()
  const { playing } = useMotion()
  const { strip, index } = draft,
    { frames } = strip,
    frame = frames[index]
  const full = frames.length === 4
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storage)
      if (raw) {
        const result = script.safeParse(JSON.parse(raw))
        if (result.success) set({ strip: result.data, index: 0 })
      }
      save(raw ? 'saved' : 'local')
    } catch {
      save('blocked')
    }
  }, [storage])
  useEffect(() => {
    if (saved !== 'local') return
    try {
      localStorage.setItem(storage, JSON.stringify(strip))
      window.dispatchEvent(new Event('account-edit'))
      save('saved')
    } catch {
      save('blocked')
    }
  }, [saved, storage, strip])
  function change(next: Draft, key = '') {
    if (!key || lastEdit.current !== key) remember((old) => [...old.slice(-49), draft])
    lastEdit.current = key
    forward([])
    set(next)
    save('local')
  }
  function edit(changes: Partial<Frame>, key = '') {
    const current = { ...frame, ...changes }
    change(
      {
        strip: {
          ...strip,
          frames: frames.map((f, i) => (i === index ? place(current, current.x, current.y) : f)),
        },
        index,
      },
      key,
    )
  }
  function undo(redo = false) {
    const next = (redo ? future : past).at(-1)
    if (!next) return
    lastEdit.current = ''
    if (redo) {
      forward(future.slice(0, -1))
      remember([...past, draft])
    } else {
      remember(past.slice(0, -1))
      forward([...future, draft])
    }
    set(next)
    save('local')
  }
  function shift(to: number) {
    change({ strip: moveFrame(strip, index, to), index: to })
  }
  function add(insert: Frame) {
    if (full) return
    const items = frames.slice()
    items.splice(index + 1, 0, insert)
    change({ strip: { ...strip, frames: items }, index: index + 1 })
  }
  async function download(format: 'gif' | 'png') {
    if (exportTask.current) return
    const task = new AbortController()
    exportTask.current = task
    wait(format)
    setProgress(0)
    try {
      const file =
        format === 'png'
          ? await exportStrip(strip)
          : await (await import('./animate')).animateStrip(strip, setProgress, task.signal)
      if (task.signal.aborted) return
      const url = URL.createObjectURL(file)
      const a = document.createElement('a')
      a.download =
        (strip.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') || 'comic') +
        '.' +
        format
      a.href = url
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    } catch {
      if (!task.signal.aborted) notify('Could not export the comic. Reload the studio and try again.', true)
    } finally {
      exportTask.current = null
      wait('')
    }
  }
  useEffect(() => {
    if (!animate || show === null || frames.length === 1) return
    const timer = window.setInterval(
      () => showPanel((n) => (n === null ? null : (n + 1) % frames.length)),
      3400,
    )
    return () => clearInterval(timer)
  }, [animate, show, frames.length])
  function preview() {
    showPanel(0)
    play(playing)
    dialog.current?.showModal()
  }
  function turn(d: number) {
    play(false)
    showPanel((n) => ((n ?? 0) + d + frames.length) % frames.length)
  }
  if (saved === 'loading') return <Ninja label="Opening studio" />
  return (
    <div className="studio">
      <div className="studio-bar">
        <div>
          <h1 className="heading">Panel Studio</h1>
          <small>
            {saved === 'saved' ? (
              <>
                <Check size={14} /> Saved in this browser
              </>
            ) : saved === 'blocked' ? (
              'Storage unavailable. Download before leaving.'
            ) : (
              'Saving…'
            )}
          </small>
        </div>
        <div>
          <button
            className="round"
            title="Undo"
            aria-label="Undo"
            disabled={!past.length}
            onClick={() => undo()}
          >
            <Undo2 size={17} />
          </button>
          <button
            className="round"
            title="Redo"
            aria-label="Redo"
            disabled={!future.length}
            onClick={() => undo(true)}
          >
            <Redo2 size={17} />
          </button>
          <button className="btn" onClick={preview}>
            <Play size={16} />
            Preview
          </button>
          <button className="btn" aria-label="Save PNG" onClick={() => download('png')} disabled={!!pending}>
            <Download size={16} />
            PNG
          </button>
          <button
            className="btn primary"
            aria-label="Save GIF"
            onClick={() => download('gif')}
            disabled={!!pending}
          >
            <Download size={16} />
            {pending === 'gif' ? progress + '%' : 'GIF'}
          </button>
        </div>
      </div>
      <div className="workbench">
        <div className="studio-sheet">
          <label className="strip-title">
            <input
              value={strip.title}
              maxLength={46}
              onBlur={() => (lastEdit.current = '')}
              onChange={(e) => change({ strip: { ...strip, title: e.target.value }, index }, 'title')}
              placeholder="Title your comic"
              aria-label="Comic title"
            />
          </label>
          <FrameArt
            frame={frame}
            move={(x, y, start) => {
              if (start) lastEdit.current = ''
              edit({ x, y }, 'drag')
            }}
          />
          <small>
            <Move size={14} /> Drag Inky or use the arrow keys to move.
          </small>
          <div className="strip-frames">
            {frames.map((f, i) => (
              <button
                key={i}
                aria-label={'Select panel ' + (i + 1)}
                aria-pressed={index === i}
                onClick={() => {
                  lastEdit.current = ''
                  set({ ...draft, index: i })
                }}
              >
                <FrameArt frame={f} thumbnail />
                <span>{i + 1}</span>
              </button>
            ))}
            {!full && (
              <button className="new-panel" aria-label="Add panel" onClick={() => add(blankFrame)}>
                <Plus size={22} />
              </button>
            )}
          </div>
        </div>
        <section className="studio-desk">
          <div className="desk-head">
            <h2>
              Panel {index + 1} <small> / {frames.length}</small>
            </h2>
            <div>
              {[
                { name: 'Move panel left', icon: ArrowLeft, run: () => shift(index - 1), off: !index },
                {
                  name: 'Move panel right',
                  icon: ArrowRight,
                  run: () => shift(index + 1),
                  off: index === frames.length - 1,
                },
                { name: 'Duplicate panel', icon: Copy, run: () => add({ ...frame }), off: full },
                {
                  name: 'Delete panel',
                  icon: Trash2,
                  run: () =>
                    change({
                      strip: { ...strip, frames: frames.filter((_, i) => i !== index) },
                      index: Math.min(index, frames.length - 2),
                    }),
                  off: frames.length < 2,
                },
              ].map(({ name, icon: Icon, run, off }) => (
                <button
                  key={name}
                  className="icon"
                  aria-label={name}
                  title={name}
                  onClick={run}
                  disabled={off}
                >
                  <Icon size={17} />
                </button>
              ))}
            </div>
          </div>
          <label>
            Dialogue <small>{frame.line.length} / 78</small>
            <textarea
              value={frame.line}
              onChange={(e) => edit({ line: e.target.value }, 'line')}
              onBlur={() => (lastEdit.current = '')}
              placeholder="Give Inky something to say…"
              maxLength={78}
              rows={2}
            />
          </label>
          <fieldset>
            <legend>Scene</legend>
            <div className="scene-choices">
              {scenes.map((s, i) => (
                <button key={s} aria-pressed={s === frame.scene} onClick={() => edit({ scene: s })}>
                  <i className={'place-' + i} />
                  {s}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="studio-row">
            <label>
              Pose
              <select value={frame.pose} onChange={(e) => edit({ pose: e.target.value as Frame['pose'] })}>
                {poses.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Sound effect
              <select value={frame.sound} onChange={(e) => edit({ sound: e.target.value as Frame['sound'] })}>
                {stamps.map((p) => (
                  <option key={p} value={p}>
                    {p || 'None'}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="studio-row">
            <label>
              Size <small>{Math.round(frame.size * 100)}%</small>
              <input
                aria-label="Size"
                type="range"
                min="65"
                max="124"
                value={Math.round(frame.size * 100)}
                onChange={(e) => edit({ size: Number(e.target.value) / 100 }, 'size')}
                onPointerUp={() => (lastEdit.current = '')}
              />
            </label>
            <button className="btn" aria-pressed={frame.flip} onClick={() => edit({ flip: !frame.flip })}>
              <FlipHorizontal size={18} />
              Flip
            </button>
          </div>
          <Projects strip={strip} storage={storage} load={(strip) => change({ strip, index: 0 })} />
          <button
            className="btn studio-clear"
            onClick={() => change({ strip: { title: '', frames: [blankFrame] }, index: 0 })}
          >
            <Plus size={16} />
            New comic
          </button>
        </section>
      </div>
      <dialog
        className="strip-play"
        ref={dialog}
        aria-label="Comic preview"
        onClose={() => {
          showPanel(null)
          play(false)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') turn(1)
          if (e.key === 'ArrowLeft') turn(-1)
        }}
      >
        {show !== null && (
          <>
            <div>
              <b>{strip.title || 'Untitled'}</b>
              <button aria-label="Close preview" className="icon" onClick={() => dialog.current?.close()}>
                <X />
              </button>
            </div>
            <FrameArt key={show} frame={frames[show]} animated={animate} />
            <div>
              <span>
                {show + 1} / {frames.length}
              </span>
              <button
                className="round"
                disabled={frames.length === 1}
                aria-label="Previous panel"
                onClick={() => turn(-1)}
              >
                <ChevronLeft size={17} />
              </button>
              <button
                className="btn primary"
                aria-label={animate ? 'Pause preview' : 'Play preview'}
                onClick={() => play(!animate)}
              >
                {animate ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button
                className="round"
                disabled={frames.length === 1}
                aria-label="Next panel"
                onClick={() => turn(1)}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  )
}

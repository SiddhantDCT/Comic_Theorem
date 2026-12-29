'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Pause, Play, RotateCw } from 'lucide-react'
type Phase = 'ready' | 'running' | 'paused' | 'over'
const pixels = {
  runner: [
    '      kkkkkk',
    '    kkwwwwwwkk',
    '   kwwwwwwwwwwk',
    '   kwwkkkkkkkkk',
    '   kwkkbbbbbbbk',
    '  kwwkbbbybbybk',
    '  kwwkbbbybbybk',
    '   kwwkbbbbbbkk',
    '    kkkkkkkkkk',
    '    kryyyyyyrk',
    '    krrryrrrk',
    '   kbkkkkkkbk',
    '   kwkkwwkkwk',
    '    kkbkkbkk',
  ],
  runA: ['    kbkkkbk', '   kwwk  kwwk', '   kkkk  kkkk'],
  runB: ['     kbkkbk', '     kwwkk', '     kkkk'],
  leap: ['   kbkk  kbkk', '  kwwk    kwwk', '  kkk     kkkk'],
  page: [
    '  kkkkkkk',
    ' kwwwwwkkk',
    ' kwwwwwwyk',
    ' kwrrrrrwk',
    ' kwrrrrrwk',
    ' kwyyyyywk',
    ' kwwwwwwwk',
    ' kwkkkwwwk',
    ' kwwwwwwwk',
    ' kkkkkkkkk',
  ],
  spill: [
    '   w      w',
    '  wrw    wrw',
    '  wrww  wwrw',
    ' wrrrwwwwrrrw',
    ' wrkkkkkkkkrw',
    ' wrkwykkwykrw',
    'wrkkkkkkkkkkrw',
    'wrrrrrrrrrrrrw',
  ],
}
const ink: Record<string, string> = { k: '#151322', w: '#fffceb', r: '#ff623c', b: '#2b2342', y: '#ffda30' }
const W = 320,
  H = 168,
  ground = 140
function engine(
  canvas: HTMLCanvasElement,
  report: (s: Phase) => void,
  score: (n: number) => void,
  collect: (n: number) => void,
  practice: boolean,
) {
  const ctx = canvas.getContext('2d')!
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function sprite(lines: string[], x: number, y: number, scale = 1) {
    lines.forEach((line, j) =>
      [...line].forEach((ch, i) => {
        if (ink[ch]) rect(x + i * scale, y + j * scale, scale, scale, ink[ch])
      }),
    )
  }
  let tick = 0,
    last = 0,
    raf = 0,
    phase: Phase = 'ready',
    distance = 0,
    y = 0,
    vy = 0,
    total = 0,
    next = 205,
    combo = 0,
    flash = 0,
    buffer = 0
  const objects: { x: number; h: number; obstacle: boolean }[] = []
  function set(state: Phase) {
    phase = state
    report(state)
  }
  function start() {
    tick = y = vy = distance = combo = buffer = flash = total = 0
    collect(0)
    next = 175
    objects.length = 0
    score(0)
    set('running')
    objects.push({ x: 152, h: 18, obstacle: false })
  }
  function jump() {
    if (phase === 'ready' || phase === 'over') {
      start()
      return
    }
    if (phase === 'paused') {
      set('running')
      return
    }
    buffer = 0.12
  }
  function pause() {
    if (phase === 'running') set('paused')
    else if (phase === 'paused') set('running')
  }
  function update(dt: number) {
    const speed = practice ? 89 : Math.min(205, 97 + tick * 2.7)
    flash = Math.max(0, flash - dt)
    tick += dt
    distance += speed * dt
    if (buffer > 0 && y === 0) {
      vy = 261
      buffer = 0
    }
    buffer = Math.max(0, buffer - dt)
    vy -= 599 * dt
    y = Math.max(0, y + vy * dt)
    if (!y) vy = 0
    next -= dt * speed
    if (next < 0) {
      objects.push({ x: W + 20, h: 0, obstacle: true }, { x: W + 18, h: 44, obstacle: false })
      next = speed * (1.15 + Math.random() * 0.65) + 28
    }
    for (let j = objects.length - 1; j >= 0; j--) {
      const o = objects[j]
      o.x -= dt * speed
      if (o.x < -32) {
        objects.splice(j, 1)
        continue
      }
      if (o.obstacle && o.x < 65 && o.x + 23 > 48 && y < 12) {
        if (practice) {
          objects.splice(j, 1)
          flash = 0.38
          continue
        }
        set('over')
        return
      }
      if (!o.obstacle && o.x < 68 && o.x + 17 > 46 && o.h + 17 >= y && o.h < y + 34) {
        collect(++combo)
        objects.splice(j, 1)
      }
    }
    const n = Math.floor(distance / 17) + combo * 25
    if (n !== total) {
      total = n
      score(n)
    }
  }
  function spill(x: number) {
    rect(x - 2, ground - 1, 32, 5, '#ff294a')
    for (let i = 0; i < 4; i++) rect(x + i * 8, ground + 1, 4, 2, '#fff079')
    sprite(pixels.spill, x, ground - 16, 2)
    const top = ground - 31 + Math.round(Math.sin(tick * 7) * 1.5)
    rect(x + 9, top - 2, 10, 14, ink.k)
    rect(x + 10, top - 1, 8, 12, '#fc2046')
    rect(x + 13, top, 2, 6, ink.w)
    rect(x + 13, top + 7, 2, 2, ink.w)
  }
  function paint() {
    const sky = ctx.createLinearGradient(0, 0, 0, 130)
    sky.addColorStop(0, '#7761b1')
    sky.addColorStop(0.62, '#eb888b')
    sky.addColorStop(1, '#ffca77')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)
    for (let i = 0; i < 60; i++) rect((i * 137) % W, (i * i) % 66, 1, 1, '#fff7bf99')
    for (let i = -24; i < 25; i++) {
      const w = Math.round(Math.sqrt(625 - i * i))
      if (i < 6 || i % 5 !== 1) rect(243 - w, 57 + i, w * 2, 1, '#ffdc76')
    }
    for (let l = 0; l < 3; l++) {
      const width = [17, 26, 40][l]
      const scroll = distance * [0.07, 0.16, 0.33][l]
      const color = ['#a25d87', '#66436e', '#35294c'][l]
      for (let j = 0; j <= Math.ceil(W / width); j++) {
        const x = j * width - (scroll % width)
        const n = j + Math.floor(scroll / width)
        const top = 68 + l * 18 + ((n * 17 + 13 * l) % 31)
        rect(x, top, width - 1, 150 - top, color)
        if (n % 3 === 1) {
          rect(x + 3, top - 7, 7, 7, color)
          rect(x + 5, top - 17, 1, 13, color)
        }
        for (let a = 4; a < width - 4; a += 6)
          for (let b = top + 6; b < 138; b += 8)
            if ((a + b + n) % 7 < 3) rect(x + a, b, 3, 4, l === 2 ? '#ffb565' : '#ed92a3')
      }
    }
    rect(0, ground, W, 28, ink.k)
    rect(0, ground, W, 3, '#ffca45')
    for (let j = 0; j < 19; j++) rect(20 * j - (distance % 20), 146, 15, 3, '#675272')
    for (let j = 0; j < 12; j++) rect(30 * j - ((distance + 8) % 30), 154, 21, 2, '#433350')
    const bob = y ? 0 : Math.floor(tick * 10) % 2
    rect(27, ground - y - 15 + bob, 22, 4, ink.r)
    rect(32, ground - y - 18 + bob, 14, 3, ink.y)
    sprite(pixels.runner, 38, ground - 34 - y + bob, 2)
    sprite(y ? pixels.leap : bob ? pixels.runA : pixels.runB, 38, ground - 6 - y, 2)
    if (phase === 'ready') {
      sprite(pixels.page, 74, 77, 2)
      spill(222)
    }
    for (const o of objects) {
      if (o.obstacle) spill(o.x)
      else sprite(pixels.page, o.x, ground - 19 - o.h + Math.sin(tick * 6) * 2, 2)
    }
    if (flash || phase === 'over') {
      rect(0, ground, W, 3, '#ff3053')
      rect(0, 0, W, 3, '#ff3053')
    }
  }
  function frame(time: number) {
    let elapsed = last ? Math.min(0.05, (time - last) / 1000) : 0
    last = time
    if (phase === 'running') {
      while (elapsed > 0 && phase === 'running') {
        const dt = Math.min(1 / 120, elapsed)
        update(dt)
        elapsed -= dt
      }
      paint()
    }
    if (phase === 'running') raf = requestAnimationFrame(frame)
    else raf = 0
  }
  function act(fn: () => void) {
    fn()
    if (!raf && phase === 'running') {
      last = 0
      raf = requestAnimationFrame(frame)
    }
  }
  paint()
  return {
    jump: () => act(jump),
    pause: () => act(pause),
    restart: () => act(start),
    sleep: () => {
      if (phase === 'running') set('paused')
    },
    stop: () => cancelAnimationFrame(raf),
  }
}
export default function Game() {
  const [practice, setPractice] = useState(false)
  const [pages, collect] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const controller = useRef<ReturnType<typeof engine> | null>(null)
  const [phase, setPhase] = useState<Phase>('ready')
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(0)
  useEffect(() => {
    setPhase('ready')
    setScore(0)
    collect(0)
    const game = engine(canvas.current!, setPhase, setScore, collect, practice)
    controller.current = game
    try {
      setBest(Number(localStorage.getItem('ct-arcade-best')) || 0)
    } catch {}
    function press(e: KeyboardEvent) {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector('dialog[open]') ||
        (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]'))
      )
        return
      if (e.code === 'Space' && e.target instanceof Element && e.target.closest('button:not(.playfield),a'))
        return
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault()
        if (!e.repeat) game.jump()
      }
      if (e.code === 'KeyP' && !e.repeat) game.pause()
    }
    window.addEventListener('keydown', press)
    window.addEventListener('blur', game.sleep)
    document.addEventListener('visibilitychange', game.sleep)
    return () => {
      game.stop()
      window.removeEventListener('keydown', press)
      window.removeEventListener('blur', game.sleep)
      document.removeEventListener('visibilitychange', game.sleep)
    }
  }, [practice])
  useEffect(() => {
    if (!practice && phase === 'over' && score > best) {
      setBest(score)
      try {
        localStorage.setItem('ct-arcade-best', String(score))
      } catch {}
    }
  }, [phase, score, best, practice])
  return (
    <section className="dash-page" aria-label="Ink Dash arcade">
      <Link className="back" href="/">
        <ArrowLeft size={16} /> Home
      </Link>
      <div className="dash-bar">
        <h1 className="heading">Ink Dash</h1>
        <div className="filter-tabs">
          {['Classic', 'Practice'].map((label, i) => (
            <button
              key={label}
              aria-pressed={practice === !!i}
              disabled={phase === 'running'}
              onClick={() => setPractice(!!i)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="game">
        <div className="game-head">
          <span>{practice ? 'PRACTICE' : 'BEST ' + String(best).padStart(4, '0')}</span>
          <span>
            {pages} {pages === 1 ? 'PAGE' : 'PAGES'}
          </span>
        </div>
        <button aria-label="Jump" className="playfield" onClick={() => controller.current?.jump()}>
          <canvas ref={canvas} width={W} height={H}>
            Press Space to jump and collect pages.
          </canvas>
          <span className="score">{String(score).padStart(4, '0')}</span>
          {phase !== 'running' && (
            <span className="start-label">
              {phase === 'ready' ? 'Start run' : phase === 'over' ? 'Run again' : 'Resume'}
            </span>
          )}
        </button>
        <div className="game-actions">
          <p role="status">
            {phase === 'over'
              ? 'Game over · ' + score + ' points'
              : phase === 'paused'
                ? 'Run paused'
                : 'Tap or press Space to jump'}
          </p>
          {['running', 'paused'].includes(phase) && (
            <button
              className="icon"
              aria-label={phase === 'running' ? 'Pause game' : 'Resume game'}
              onClick={() => controller.current?.pause()}
            >
              {phase === 'running' ? <Pause size={18} /> : <Play size={18} />}
            </button>
          )}
          {phase !== 'ready' && (
            <button className="icon" aria-label="Restart game" onClick={() => controller.current?.restart()}>
              <RotateCw size={17} />
            </button>
          )}
        </div>
        <p className="game-help">
          Jump over the red spills. Each page earns 25 points.{' '}
          {practice
            ? 'Practice runs are slower, with unlimited lives and no high score.'
            : 'Press P to pause.'}
        </p>
      </div>
    </section>
  )
}

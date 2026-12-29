'use client'
import { useEffect, useRef, useState } from 'react'
import type { Frame } from '@/lib/studio'
import { draw, toolsReady } from './paint'
import { useMotion } from '../motion'

export function FrameArt({
  frame,
  animated = false,
  move,
  thumbnail = false,
}: {
  frame: Frame
  animated?: boolean
  move?: (x: number, y: number, start: boolean) => void
  thumbnail?: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { playing } = useMotion()
  const [failed, fail] = useState(false)
  useEffect(() => {
    const target = canvas.current
    if (!target) return
    const ctx = target.getContext('2d')
    if (!ctx) {
      fail(true)
      return
    }
    let stopped = false,
      timer = 0,
      intersecting = false,
      tick = 0,
      watch: IntersectionObserver | undefined
    let sprite: HTMLImageElement
    function paint() {
      if (stopped || !ctx || !target) return
      ctx.setTransform(target.width / 800, 0, 0, target.height / 640, 0, 0)
      draw(ctx, sprite, frame, tick++)
    }
    function sync() {
      clearInterval(timer)
      if (!stopped && intersecting && !document.hidden) timer = window.setInterval(paint, 100)
    }
    toolsReady()
      .then((img) => {
        if (stopped) return
        sprite = img
        paint()
        if (animated && playing) {
          watch = new IntersectionObserver(([e]) => {
            intersecting = e.isIntersecting
            sync()
          })
          watch.observe(target)
          document.addEventListener('visibilitychange', sync)
        }
      })
      .catch(() => {
        if (!stopped) fail(true)
      })
    return () => {
      stopped = true
      clearInterval(timer)
      watch?.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [frame, playing, animated])
  const drag = useRef<{ x: number; y: number; start: boolean }>(null)
  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }
  }
  if (failed) return <span role="alert">This browser couldn’t draw the comic.</span>
  return (
    <canvas
      ref={canvas}
      className={'frame-art' + (move ? ' draggable' : '')}
      width={thumbnail ? 240 : 800}
      height={thumbnail ? 192 : 640}
      aria-label={
        move
          ? 'Move Inky with the arrow keys or by dragging. ' + frame.line
          : 'Inky, ' + frame.scene + ' • ' + frame.line + ' ' + frame.sound
      }
      tabIndex={move ? 0 : undefined}
      onPointerDown={(e) => {
        if (!move || e.button !== 0) return
        const p = point(e)
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { x: p.x - frame.x, y: p.y - frame.y, start: true }
      }}
      onPointerMove={(e) => {
        if (!move || !drag.current) return
        const p = point(e),
          d = drag.current
        move(p.x - d.x, p.y - d.y, d.start)
        d.start = false
      }}
      onLostPointerCapture={() => {
        drag.current = null
      }}
      onKeyDown={(e) => {
        if (!move || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
        e.preventDefault()
        move(
          frame.x + (e.key === 'ArrowRight' ? 0.025 : e.key === 'ArrowLeft' ? -0.025 : 0),
          frame.y + (e.key === 'ArrowUp' ? -0.025 : e.key === 'ArrowDown' ? 0.025 : 0),
          !e.repeat,
        )
      }}
    />
  )
}

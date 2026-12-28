import { GIFEncoder, quantize, applyPalette } from 'gifenc'
import type { Strip } from '@/lib/studio'
import { draw, toolsReady } from './paint'

export async function animateStrip(strip: Strip, progress: (n: number) => void, signal: AbortSignal) {
  const sprite = await toolsReady()
  const canvas = document.createElement('canvas')
  const width = 500,
    height = 400
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.scale(width / 800, height / 640)
  const gif = GIFEncoder()
  for (const [i, frame] of strip.frames.entries()) {
    const read = frame.pose === 'Read'
    const steps = read ? 8 : 24
    let palette: number[][] | undefined
    for (let j = 0; j < steps; j++) {
      signal.throwIfAborted()
      draw(ctx, sprite, frame, read ? j * 4 : j)
      const rgba = ctx.getImageData(0, 0, width, height).data
      palette ??= quantize(rgba, 256)
      const pixels = applyPalette(rgba, palette)
      gif.writeFrame(pixels, width, height, { palette, delay: read ? 400 : 130, repeat: 0 })
      progress(Math.round((100 * (i + (j + 1) / steps)) / strip.frames.length))
      await new Promise<void>((done) => setTimeout(done, 0))
    }
  }
  gif.finish()
  return new Blob([new Uint8Array(gif.bytes())], { type: 'image/gif' })
}

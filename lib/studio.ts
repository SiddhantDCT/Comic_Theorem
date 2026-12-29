import { z } from 'zod'
export const scenes = ['Midnight', 'Sunset', 'Impact', 'Orbit', 'Rush', 'Dawn'] as const
export const poses = ['Run', 'Leap', 'Read', 'Sprint'] as const
export const stamps = ['', 'POW!', 'WHOOSH!', 'ZAP!', 'GASP!', 'BOOM!', '?!', 'SHH!'] as const
export const frame = z.object({
  scene: z.enum(scenes),
  pose: z.enum(poses),
  sound: z.enum(stamps),
  line: z.string().max(78),
  flip: z.boolean(),
  size: z.number().min(0.65).max(1.24),
  x: z.number().min(0.2).max(0.8),
  y: z.number().min(0.48).max(0.79),
})
export const script = z.object({ title: z.string().max(46), frames: z.array(frame).min(1).max(4) })
export type Frame = z.infer<typeof frame>
export type Strip = z.infer<typeof script>
export const starter: Strip = {
  title: 'The midnight issue',
  frames: [
    {
      scene: 'Midnight',
      pose: 'Run',
      line: 'The last copy is mine!',
      sound: '',
      flip: false,
      size: 1,
      x: 0.5,
      y: 0.65,
    },
    { scene: 'Rush', pose: 'Sprint', line: '', sound: 'WHOOSH!', flip: false, size: 1.18, x: 0.54, y: 0.61 },
    { scene: 'Impact', pose: 'Leap', line: '', sound: '?!', flip: true, size: 1.08, x: 0.54, y: 0.6 },
    {
      scene: 'Sunset',
      pose: 'Read',
      line: 'Wait. I already own this one.',
      sound: '',
      flip: false,
      size: 1,
      x: 0.47,
      y: 0.66,
    },
  ],
}
export const blankFrame: Frame = {
  scene: 'Orbit',
  pose: 'Leap',
  line: '',
  sound: '',
  flip: false,
  size: 1,
  x: 0.5,
  y: 0.6,
}
export function place(f: Frame, x: number, y: number): Frame {
  const halfWidth = 0.26 * f.size
  const halfHeight = 0.245 * f.size
  return {
    ...f,
    x: Math.max(halfWidth, 0.2, Math.min(1 - halfWidth, 0.8, x)),
    y: Math.max(0.48, Math.min(0.79, 1 - halfHeight, y)),
  }
}
export function moveFrame(strip: Strip, index: number, to: number) {
  if (index < 0 || index >= strip.frames.length || to < 0 || to >= strip.frames.length || index === to)
    return strip
  const frames = strip.frames.slice()
  frames.splice(to, 0, ...frames.splice(index, 1))
  return { ...strip, frames }
}

export const templates: Strip[] = [
  starter,
  {
    title: 'One small leap',
    frames: [
      { ...blankFrame, pose: 'Read', line: 'The map says to turn left at the moon.' },
      { ...blankFrame, scene: 'Rush', flip: true, sound: 'ZAP!' },
      { ...blankFrame, scene: 'Dawn', pose: 'Run', line: 'My other left.' },
    ],
  },
  {
    title: 'The quiet zone',
    frames: [
      { ...blankFrame, scene: 'Sunset', pose: 'Sprint', sound: 'BOOM!' },
      { ...blankFrame, scene: 'Impact', pose: 'Read', sound: 'SHH!', flip: true },
      { ...blankFrame, scene: 'Midnight', pose: 'Read', line: 'Right. Library rules.' },
    ],
  },
]

export function shareFragment(strip: Strip) {
  return '#strip=' + encodeURIComponent(JSON.stringify(script.parse(strip)))
}
export function readFragment(hash: string) {
  if (!hash.startsWith('#strip=') || hash.length > 7500) return
  try {
    const result = script.safeParse(JSON.parse(decodeURIComponent(hash.slice(7))))
    if (result.success) return result.data
  } catch {}
}

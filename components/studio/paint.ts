import { type Frame, type Strip } from '@/lib/studio'
const w = 800,
  h = 640,
  ink = '#111121',
  paper = '#fff8e8'
type Pen = CanvasRenderingContext2D
const random = (n: number) => {
  const seed = Math.sin(n * 98.71 + 5) * 317.14
  return seed - Math.floor(seed)
}
function box(c: Pen, x: number, y: number, a: number, b: number, fill: string) {
  c.fillStyle = fill
  c.fillRect(x, y, a, b)
}
function disc(c: Pen, x: number, y: number, r: number, fill: string) {
  c.fillStyle = fill
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}
function sky(c: Pen, scene: Frame['scene']) {
  const night = scene === 'Midnight',
    space = scene === 'Orbit',
    dawn = scene === 'Dawn'
  const gradient = c.createLinearGradient(0, 0, 0, 640)
  const colors = night
    ? ['#111335', '#63358f', '#ff795f']
    : space
      ? ['#141130', '#49228b', '#3761c9']
      : dawn
        ? ['#179cda', '#68e4fc', '#ffe6ac']
        : ['#ed495a', '#ff8c4d', '#ffe386']
  colors.forEach((color, i) => gradient.addColorStop(i * 0.5, color))
  c.fillStyle = gradient
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < (space ? 110 : 48); i++) {
    const x = Math.floor(random(i) * 160) * 5,
      y = Math.floor(random(i + 234) * 100) * 5
    if (night || space) {
      box(c, x, y, 5, 5, paper)
      if (i % 6 === 0) {
        box(c, x - 6, y + 1, 17, 3, paper)
        box(c, x + 1, y - 6, 3, 17, paper)
      }
    } else if (i % 4 === 1) {
      box(c, x - 50, y + 5, 210, 8, '#fffce887')
      box(c, x, y, 114, 6, '#fffce887')
    }
  }
  const cx = space ? 180 : 635,
    cy = space ? 284 : 216,
    r = space ? 107 : 90
  disc(c, cx, cy, r + 34, '#fffabc16')
  disc(c, cx, cy, r + 16, '#fffabc2e')
  disc(c, cx, cy, r, space ? '#ff9060' : '#fff0ae')
  if (space) {
    c.save()
    c.translate(cx, cy)
    c.rotate(-0.35)
    for (let i = -3; i < 4; i++) box(c, -78, 14 * i, 156, 9, i % 2 ? '#ff406d' : '#ffbc58')
    c.strokeStyle = '#ffd796'
    c.lineWidth = 16
    c.beginPath()
    c.ellipse(0, 0, 170, 27, 0, -0.5, Math.PI + 0.5)
    c.stroke()
    c.restore()
    for (let i = 0; i < 20; i++)
      disc(c, i * 47, 630 + random(i) * 64, 64 + random(i + 33) * 48, i % 2 ? '#282359' : '#20234a')
    return
  }
  for (let layer = 0; layer < 3; layer++) {
    const gap = [48, 72, 98][layer],
      tone = night
        ? ['#613e81', '#32215c', '#16142f']
        : dawn
          ? ['#60b1cd', '#216493', '#183857']
          : ['#c94a59', '#722960', '#291a42']
    for (let i = -1; i < 22; i++) {
      const x = gap * i - 12 * layer,
        y = Math.floor(42 + layer * 11 + random(80 * layer + i) * 32) * 6
      if (i % 3 === 0) {
        box(c, x + 16, y - 52, 5, 60, tone[layer])
        box(c, x + 15, y - 56, 7, 7, '#ff6540')
        box(c, x + 4, y - 19, gap - 14, 20, tone[layer])
      }
      box(c, x, y, gap - 4, h - y, tone[layer])
      box(c, x + gap - 20, y, 16, h - y, '#18134238')
      for (let col = 0; col < Math.floor(gap / 20); col++)
        for (let row = 0; row < 11; row++) {
          const lit = random(i * 349 + col * 52 + row)
          if (lit > 0.3)
            box(
              c,
              x + 9 + col * 16,
              y + 14 + row * 22,
              9,
              12,
              lit > 0.86 ? '#ffdc74' : night ? '#aa8bdb55' : '#ffd6a04a',
            )
        }
    }
  }
  box(c, 0, 550, w, 90, ink)
  box(c, 0, 550, w, 8, night ? '#ff9572' : '#ffcd74')
  for (let i = 0; i < 10; i++) box(c, i * 90, 562, 84, 32, night ? '#3c305d' : '#3b2847')
  for (let i = 0; i < 10; i++) box(c, -45 + i * 90, 602, 84, 32, night ? '#302351' : '#332042')
}
function impact(c: Pen, rush: boolean) {
  box(c, 0, 0, w, h, rush ? '#1bccef' : '#ff6641')
  c.fillStyle = rush ? '#a1fcf9' : '#ffe556'
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20
    const x = rush ? -150 : 400,
      y = 330
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + Math.cos(a) * 1100, y + Math.sin(a) * 1100)
    c.lineTo(x + Math.cos(a + 0.082) * 1100, y + Math.sin(a + 0.082) * 1100)
    c.fill()
  }
  for (let j = 0; j < 36; j++)
    for (let i = 0; i < 48; i++) {
      const x = i * 18 + (j % 2) * 9,
        y = j * 18
      disc(c, x, y, Math.abs(x - 400) * 0.012 + 0.3, '#20133647')
    }
  if (rush)
    for (let i = 0; i < 60; i++) {
      box(
        c,
        random(210 + i) * 900 - 120,
        random(34 + i) * 640,
        random(61 + i) * 270,
        i % 2 ? 2 : 5,
        i % 3 ? '#ffffffad' : '#0049a55e',
      )
    }
}
function stamp(c: Pen, word: string, x: number, y: number, width: number) {
  c.save()
  c.translate(x, y)
  c.rotate(-0.12)
  c.font = '400 136px Bangers, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  for (const [dy, color, stroke] of [
    [10, ink, 26],
    [0, paper, 22],
    [0, ink, 13],
  ] as const) {
    c.strokeStyle = color
    c.lineWidth = stroke
    c.strokeText(word, 0, dy, width)
  }
  c.fillStyle = '#d9ff30'
  c.fillText(word, 0, 0, width)
  c.restore()
}
function bubble(c: Pen, f: Frame) {
  const text = f.line.trim().replace(/\s+/g, ' ')
  const center = f.sound ? 263 : 388
  const max = f.sound ? 388 : 582
  let lines: string[] = []
  for (let size = 48; size >= 18; size -= 2) {
    c.font = '800 ' + size + 'px "Inter Tight Variable", sans-serif'
    lines = ['']
    for (const word of text.split(' ')) {
      let i = lines.length - 1
      if (lines[i] && c.measureText(lines[i] + ' ' + word).width > max) {
        lines.push('')
        i++
      }
      for (const letter of (lines[i] ? ' ' : '') + word) {
        if (c.measureText(lines[i] + letter).width > max) {
          lines.push('')
          i++
        }
        lines[i] += letter
      }
    }
    if (lines.length * size * 1.1 <= 123 || size === 18) {
      const width = Math.min(max, Math.max(180, ...lines.map((line) => c.measureText(line).width))) + 76
      const height = Math.ceil(lines.length * size * 1.1) + 54
      const x = center - width / 2,
        y = 38
      const tailX = Math.min(x + width - 58, Math.max(x + 58, f.x * w)),
        base = y + height,
        tip = Math.min(f.y * h - f.size * 131, base + 84)
      c.strokeStyle = ink
      c.lineWidth = 7
      c.lineJoin = 'round'
      c.fillStyle = paper
      c.beginPath()
      c.roundRect(x, y, width, height, height * 0.46)
      c.stroke()
      c.fill()
      if (tip > base + 9) {
        c.beginPath()
        c.moveTo(tailX - 26, base - 2)
        c.lineTo(f.x * w, tip)
        c.lineTo(tailX + 20, base - 2)
        c.stroke()
        c.fill()
      }
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = ink
      lines.forEach((l, i) =>
        c.fillText(l, center, y + height / 2 + (i - (lines.length - 1) / 2) * size * 1.1, max),
      )
      return
    }
  }
}
let artwork: Promise<HTMLImageElement> | undefined
export function toolsReady() {
  if (!artwork) {
    const image = new Image()
    image.src = '/courier.png'
    artwork = Promise.all([
      image.decode(),
      document.fonts.load('400 100px Bangers'),
      document.fonts.load('800 42px "Inter Tight Variable"'),
    ])
      .then(() => image)
      .catch((error) => {
        artwork = undefined
        throw error
      })
  }
  return artwork
}
export function draw(c: Pen, sprite: HTMLImageElement, f: Frame, step = 0) {
  c.save()
  c.beginPath()
  c.rect(0, 0, w, h)
  c.clip()
  if (f.scene === 'Impact' || f.scene === 'Rush') impact(c, f.scene === 'Rush')
  else sky(c, f.scene)
  const read = f.pose === 'Read',
    jump = f.pose === 'Leap'
  const frame = read ? Math.floor(step / 4) % 8 : jump ? 2 : (step + (f.pose === 'Sprint' ? 4 : 0)) % 8
  const wave = Math.sin((step * Math.PI) / 12)
  const offset = read
    ? 0
    : wave *
      Math.min(f.pose === 'Sprint' ? 44 : 16, Math.max(0, (Math.min(f.x, 1 - f.x) - 0.25 * f.size) * w))
  const x = Math.round(w * f.x + offset),
    y = Math.round(h * f.y + (jump ? -Math.abs(wave) * 28 : 0))
  c.save()
  c.translate(x, y)
  c.scale(f.size * (f.flip ? -1 : 1), f.size)
  c.imageSmoothingEnabled = false
  const paint = (a: number, b: number) =>
    c.drawImage(sprite, frame * 40, read ? 32 : 0, 40, 32, a - 200, b - 160, 400, 320)
  c.shadowColor = '#1010208a'
  c.shadowOffsetY = 12
  paint(0, 0)
  c.restore()
  if (f.line.trim()) bubble(c, f)
  if (f.sound)
    stamp(c, f.sound, f.line.trim() ? 624 : 402, f.line.trim() ? 142 : 128, f.line.trim() ? 265 : 554)
  c.restore()
}
export async function exportStrip(strip: Strip) {
  const sprite = await toolsReady()
  const col = strip.frames.length === 4 ? 2 : strip.frames.length
  const canvas = document.createElement('canvas')
  canvas.width = col * 820 + 60
  canvas.height = (strip.frames.length === 4 ? 2 : 1) * 660 + 210
  const c = canvas.getContext('2d')!
  box(c, 0, 0, canvas.width, canvas.height, paper)
  c.fillStyle = ink
  c.font = '400 94px Bangers, sans-serif'
  c.fillText(strip.title.trim() || 'Untitled', 40, 109, canvas.width - 80)
  strip.frames.forEach((f, i) => {
    const x = 40 + (i % col) * 820,
      y = 156 + Math.floor(i / col) * 660
    box(c, x - 7, y - 7, 814, 654, ink)
    c.save()
    c.translate(x, y)
    draw(c, sprite, f)
    c.restore()
  })
  c.font = '740 24px "Inter Tight Variable", sans-serif'
  c.fillText('COMIC THEOREM   /   PANEL STUDIO', 36, canvas.height - 26)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not export'))), 'image/png'),
  )
}

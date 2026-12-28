import { height, step, stops, wrap } from './stations'
const motifs = {
  bolt: ['00001110', '00011100', '00111000', '01111110', '00001100', '00011000', '00110000', '00100000'],
  star: ['00011000', '00011000', '11111111', '01111110', '00111100', '01111110', '01100110'],
  planet: ['00111000', '01111101', '11111011', '11100110', '10011110', '01111100', '10111000'],
  ghost: ['00111100', '01111110', '11011011', '11011011', '11111111', '11111111', '10110101'],
  eye: ['00011000', '01111110', '11000011', '10011001', '10011001', '11000011', '01111110', '00011000'],
  peak: ['00000100', '00001100', '00101110', '01111110', '11011111', '11111111'],
  smile: ['00111100', '01111110', '11011011', '11111111', '10111101', '11000011', '01111110', '00111100'],
  heart: ['01100110', '11111111', '11111111', '11111111', '01111110', '00111100', '00011000'],
  ball: ['00111100', '01011010', '11011011', '11111111', '00000000', '11011011', '01011010', '00111100'],
}
const hero = [
  '       kkkkkk    ',
  '     kkwywwwwkk  ',
  '    kwwwwwwwwwwk ',
  '   kwwwkkkkkkkkk ',
  '   kywkbbbbbbbbk ',
  '   kywkbbbybbybk ',
  '   kwwkbbbybbybk ',
  '    kwwkbbbbbbkk ',
  '     kkkkkkkkkk  ',
  '     kyyyyyyyrk  ',
  '    kyrrryyrrk   ',
  '    kkbbbbbbkk   ',
  '   kbwkwyykwbk   ',
  '   kwwkbwwkbwk   ',
  '    kkkbbbbkk    ',
  '     kkkkkkk     ',
]
const colors: Record<string, string> = {
  k: '#0d1021',
  w: '#fff4d9',
  y: '#ffdc35',
  b: '#2c2950',
  r: '#fe6139',
}
const night = '#101128'
const round = Math.round
function random(n: number) {
  const v = Math.sin(n * 7877.75 + 4.6) * 8297.53
  return v - Math.floor(v)
}
function graphics(g: CanvasRenderingContext2D) {
  function box(x: number, y: number, w: number, h: number, col: string) {
    g.fillStyle = col
    g.fillRect(round(x), round(y), round(w), round(h))
  }
  function line(x: number, y: number, x2: number, y2: number, col: string) {
    const length = Math.ceil(Math.max(Math.abs(x2 - x), Math.abs(y2 - y), 1))
    for (let t = 0; t <= length; t++) box(x + ((x2 - x) * t) / length, y + ((y2 - y) * t) / length, 1, 1, col)
  }
  function disc(x: number, y: number, r: number, col: string) {
    for (let j = -r; j <= r; j++) {
      const half = round(Math.sqrt(r * r - j * j))
      box(x - half, y + j, 2 * half + 1, 1, col)
    }
  }
  function sprite(rows: string[], x: number, y: number, scale = 1, color?: string) {
    rows.forEach((row, j) =>
      [...row].forEach((ch, i) => {
        if (ch !== '0' && ch !== ' ') box(x + i * scale, y + j * scale, scale, scale, color || colors[ch])
      }),
    )
  }
  function glow(x: number, y: number, size: number, col: string) {
    const gradient = g.createRadialGradient(x, y, 0, x, y, size)
    gradient.addColorStop(0, col + '88')
    gradient.addColorStop(1, col + '00')
    g.fillStyle = gradient
    g.fillRect(x - size, y - size, size * 2, size * 2)
  }
  return { box, line, disc, sprite, glow }
}

function shop(index: number) {
  const [, accent, logo, roof] = stops[index]
  const art = document.createElement('canvas')
  art.width = 166
  art.height = 254
  const g = art.getContext('2d')!
  const { box, line, sprite, glow, disc } = graphics(g)
  const mid = 83
  const stripe = index % 3 === 1 ? '#604565' : index % 3 === 0 ? '#854958' : '#345476'
  const dark = index % 2 === 0 ? '#261e40' : '#1a263f'
  const wall = index % 2 === 0 ? '#442c51' : '#30345d'
  const a = accent
  const top = 113
  function trim(x: number, y: number, w: number) {
    box(x - 2, y, w + 4, 6, night)
    box(x, y, w, 2, stripe)
    box(x + 1, y, w - 2, 1, a)
  }
  box(17, top, 132, 120, night)
  box(20, top + 1, 126, 114, wall)
  for (let i = 0; i < 5; i++) {
    const x = 24 + i * 24
    box(x, top + 5, 20, 18, night)
    for (let j = 0; j < 3; j++)
      box(x + 2 + j * 6, top + 7, 5, 12, random(i * 2 + j + index) > 0.42 ? '#ffb871' : stripe)
    box(x, top + 12, 20, 1, night)
    box(x, top + 15, 20, 5, '#11102a55')
  }
  if (roof === 'pagoda') {
    for (let j = 0; j < 2; j++) {
      const w = 72 + j * 42,
        y = 81 + j * 19
      box(mid - w / 2 + 9, y, w - 18, 14, dark)
      for (let i = 0; i < 9; i++) box(mid - w / 2 + 14 + (i * (w - 25)) / 9, y + 1, 3, 9, a)
      for (let i = 0; i < 11; i++)
        box(mid - w / 2 + 10 - i * 2, y - 10 + i, w - 20 + 4 * i, 1, i % 3 ? night : stripe)
      trim(mid - w / 2 - 10, y, w + 20)
      for (const sign of [-1, 1])
        for (let i = 0; i < 7; i++) box(mid + sign * (w / 2 + 7 + i), y + 1 - i, 2, 5, night)
    }
    box(mid - 1, 59, 2, 15, night)
    disc(mid, 60, 2, a)
  } else if (roof === 'spire' || roof === 'castle') {
    for (const sign of [-1, 0, 1]) {
      const x = mid + sign * 43,
        y = sign ? 96 : 79
      box(x - 12, y, 24, 116 - y, dark)
      for (let j = 0; j < 21; j++)
        box(x - Math.floor(j * 0.77), y - 20 + j, 1 + Math.floor(j * 0.77) * 2, 1, j === 20 ? stripe : night)
      box(x - 4, y + 5, 8, 10, a)
      box(x - 1, y + 5, 2, 11, night)
      box(x - 4, y + 9, 8, 2, night)
      if (roof === 'castle') {
        box(x, y - 28, 1, 9, night)
        box(x, y - 29, 10, 5, a)
      } else {
        box(x, y - 27, 1, 8, night)
        box(x - 3, y - 24, 7, 1, night)
      }
    }
  } else if (roof === 'dish') {
    box(74, 91, 16, 22, night)
    for (let i = -19; i < 20; i++)
      box(90 + i, 86 + i * 0.55, 2, Math.max(0, 14 - (i * i) / 24), i % 4 ? stripe : night)
    line(70, 75, 98, 72, a)
    line(108, 96, 98, 72, a)
    disc(98, 72, 2, a)
    box(32, 81, 2, 33, night)
    box(24, 90, 20, 2, night)
    box(24, 86, 20, 2, night)
  } else if (roof === 'clock') {
    box(61, 89, 44, 26, night)
    disc(mid, 89, 22, night)
    disc(mid, 89, 18, stripe)
    disc(mid, 89, 16, '#ffe2a6')
    for (let i = 0; i < 12; i++)
      box(mid + 13 * Math.cos(i * 0.524), 89 + 13 * Math.sin(i * 0.524), 2, 2, night)
    line(mid, 89, 75, 81, night)
    line(mid, 89, 89, 86, night)
  } else {
    for (let i = 0; i < 4; i++) {
      box(36 + 10 * i, 104 - 8 * i, 94 - 20 * i, 10, night)
      box(37 + 10 * i, 104 - 8 * i, 92 - 20 * i, 2, a)
    }
    box(mid - 1, 54, 2, 31, night)
    disc(mid, 54, 2, a)
  }
  trim(12, top - 2, 142)
  box(19, 138, 128, 92, night)
  box(16, 171, 134, 61, dark)
  for (let side = 0; side < 2; side++) {
    const x = side ? 104 : 22
    box(x - 3, 181, 43, 44, night)
    box(x, 182, 38, 39, '#fb9468')
    for (let j = 0; j < 3; j++) {
      const y = 194 + 11 * j
      for (let k = 0; k < 12; k++) {
        const high = 4 + Math.floor(random(k + j * 34 + index * 31 + side * 14) * 6)
        box(
          x + k * 3 + 1,
          y - high,
          2,
          high,
          [wall, '#cb5852', '#ffce72', stripe, night, '#543059'][
            Math.floor(random(k * 30 + j + index * 405) * 6)
          ],
        )
      }
      box(x, y, 38, 2, night)
    }
    box(x + 17, 182, 2, 40, night)
    box(x + 32, 182, 1, 40, '#ffe7ae')
    box(x + 1, 182, 36, 3, '#ffdf87')
    glow(x + 19, 187, 24, '#ffb748')
    for (let j = 0; j < 11; j++) line(x + 11 + j, 184, x + j, 201, '#ffe6c230')
  }
  box(65, 178, 36, 55, night)
  box(68, 182, 30, 49, stripe)
  box(70, 184, 26, 32, '#f98459')
  for (let i = 0; i < 3; i++) {
    box(72 + i * 8, 186, 6, 30, '#ffc171')
    box(72 + i * 8, 192, 6, 23, wall)
  }
  box(70, 200, 26, 2, night)
  box(92, 206, 2, 7, '#ffdb7c')
  box(64, 231, 38, 3, stripe)
  box(61, 234, 44, 3, night)
  if (index % 2 === 0) {
    for (let i = 0; i < 18; i++) {
      const x = 11 + i * 8
      box(x, 169, 8, 12, i % 2 ? stripe : a)
      box(x + 1, 181, 6, 2, i % 2 ? stripe : a)
      box(x, 169, 8, 3, '#14132e66')
    }
  } else {
    trim(11, 169, 144)
    for (let i = 0; i < 7; i++) {
      const x = 22 + i * 20
      box(x, 174, 1, 5, night)
      disc(x, 181, 4, a)
      box(x - 2, 180, 1, 3, '#fff5b0')
    }
  }
  for (let i = 0; i < 4; i++) box(14 + i * 44, 181, 3, 51, night)
  box(13, 137, 140, 33, night)
  box(15, 139, 136, 29, a)
  box(16, 140, 134, 27, dark)
  box(18, 142, 130, 23, night)
  box(16, 141, 1, 23, '#ffe483')
  box(21, 144, 19, 19, a)
  sprite(motifs[logo], 23, 146, 2, night)
  box(143, 144, 2, 19, a)
  for (let j = 0; j < 2; j++) {
    box(24 + j * 107, 132, 12, 5, night)
    box(25 + j * 107, 135, 10, 1, '#ffe676')
  }
  glow(mid, 147, 69, a + '')
  box(3, 183, 3, 51, night)
  box(2, 193, 5, 37, dark)
  box(0, 164, 10, 26, night)
  box(2, 166, 6, 21, a)
  for (let j = 0; j < 5; j++) box(3, 168 + j * 4, 4, 2, '#1715287a')
  if (index % 2) {
    box(136, 205, 21, 29, night)
    box(138, 207, 17, 25, stripe)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++) box(139 + 4 * i, 208 + j * 4, 3, 3, j === 1 ? a : '#ffe7a7')
    box(141, 226, 10, 3, night)
  } else {
    for (let i = 0; i < 2; i++) {
      const x = 144 + i * 10
      box(x, 222, 8, 11, night)
      box(x + 1, 223, 6, 7, stripe)
      disc(x + 4, 218, 6, '#185268')
      disc(x + 2, 214, 4, '#288073')
      box(x, 211, 4, 2, '#68af83')
    }
  }
  return art
}

export function painter(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d', { alpha: false })!
  const { box, line, sprite, disc, glow } = graphics(g)
  const cache = new Map<number, HTMLCanvasElement>()
  let width = 0
  function size() {
    width = Math.max(130, round((canvas.clientWidth * height) / canvas.clientHeight))
    canvas.width = width
    canvas.height = height
    g.imageSmoothingEnabled = false
  }
  size()
  function paint(position: number, seconds: number, moving: boolean, dir: number, day: boolean) {
    const scroll = position * step,
      center = width / 2
    const sky = g.createLinearGradient(0, 0, 0, 164)
    sky.addColorStop(0, day ? '#276aaf' : '#13152f')
    sky.addColorStop(0.48, day ? '#66c5d7' : '#574286')
    sky.addColorStop(0.81, day ? '#ffd786' : '#ea7381')
    sky.addColorStop(1, '#ffc171')
    g.fillStyle = sky
    g.fillRect(0, 0, width, 240)
    const moon = round(width * 0.75 - Math.sin(scroll / 500) * 12)
    glow(moon, 66, 53, day ? '#ffee79' : '#ff9d95')
    disc(moon, 66, 19, day ? '#fffacc' : '#ffdcaa')
    if (!day) {
      disc(moon + 7, 60, 4, '#fac8a3')
      disc(moon - 6, 73, 2, '#fac8a3')
      for (let i = 1; i < width / 5; i++) {
        const x = (((random(151 * i) * width - scroll * 0.015) % width) + width) % width,
          y = random(i) * 112
        box(x, y, 1, 1, Math.sin(i * 3 + seconds * 1.1) > 0.25 ? '#fff3ca' : '#f7ddee74')
        if (i % 11 === 0) {
          box(x - 1, y, 3, 1, '#f7ddee88')
          box(x, y - 1, 1, 3, '#f7ddee88')
        }
      }
    }
    for (let i = 0; i < 11; i++) {
      const x =
        ((((i * 143 - scroll * 0.08 + seconds * 1.6) % (width + 95)) + width + 95) % (width + 95)) - 75
      const y = 44 + random(i * 43) * 76
      for (let j = 0; j < 6; j++)
        box(
          x + random(i + j) * 52,
          y + j * 2,
          9 + random(j) * 42,
          (j % 2) + 1,
          day ? '#fffbf075' : '#ffc2bf30',
        )
    }
    for (let l = 0; l < 3; l++) {
      const span = [12, 21, 28][l],
        offset = scroll * [0.14, 0.24, 0.4][l]
      const base = Math.floor(offset / span)
      for (let i = -1; i < width / span + 2; i++) {
        const n = base + i,
          x = i * span - (offset - base * span),
          y = 80 + l * 27 + Math.floor(random(16 * n + l) * 43)
        const color = (day ? ['#b38592', '#7b647d', '#543958'] : ['#5d417d', '#382e61', '#252349'])[l]
        box(x, y, span - 1, 212 - y, color)
        box(x + 3, y - 3, span * 0.62, 5, color)
        if (n % 3 === 0) {
          box(x + 6, y - 17, 1, 16, color)
          box(x + 6, y - 17, 1, 2, '#ff7b68')
        }
        for (let j = 3; j < span - 2; j += 4)
          for (let k = y + 4; k < 178; k += 6) {
            if (random(j * 13 + k + n * 222) > 0.62) box(x + j, k, 2, 3, l === 1 ? '#ffb47891' : '#fab09870')
          }
      }
    }
    box(0, 225, width, 103, '#1a1931')
    box(0, 232, width, 14, day ? '#73607b' : '#433863')
    box(0, 247, width, 4, '#666292')
    box(0, 251, width, 2, night)
    const offset = scroll - Math.floor(scroll / step) * step
    for (let i = -1; i < width / step + 2; i++) {
      const x = center + (i - Math.ceil(width / step / 2)) * step - offset - 83
      const ix = wrap(Math.floor(position) + i - Math.ceil(width / step / 2))
      if (x < -166 || x > width) continue
      const a = stops[ix][1]
      if (!cache.has(ix)) cache.set(ix, shop(ix))
      g.drawImage(cache.get(ix)!, round(x), 0)
      g.fillStyle = a
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = '16px Anton, sans-serif'
      g.fillText(stops[ix][0].toUpperCase(), round(x + 92), 154, 92)
      if (wrap(round(position)) !== ix) box(x, 137, 166, 98, '#12112d29')
      for (let j = 0; j < 53; j++) {
        const dx = random(j * 192 + ix) * 133
        const y = random(j * 13) * 43
        box(x + dx, 254 + y, random(j + 4) * 23 + 2, 1, j % 3 ? a + '2b' : '#827eef49')
      }
      for (let j = 0; j < 5; j++) {
        box(x + j * 33, 236, 1, 10, night)
        box(x + j * 33, 247, 1, 4, '#191a34')
      }
      box(x + 16, 266, 61, 2, '#ffdcb272')
      box(x + 160, 143, 2, 94, night)
      box(x + 156, 141, 10, 5, night)
      box(x + 157, 145, 8, 5, '#ffdb7c')
      box(x + 158, 150, 6, 2, night)
      box(x + 159, 137, 4, 4, night)
      glow(x + 161, 149, 18, '#ffbf55')
    }
    const cable = 169
    for (let j = -1; j < width / cable + 2; j++) {
      const x = j * cable - ((((scroll * 0.58) % cable) + cable) % cable)
      for (let t = 0; t < cable; t++) {
        const sag = (4 * t * (cable - t)) / (cable * cable)
        box(x + t, 38 + sag * 14, 1, 1, '#201b3c')
        box(x + t, 41 + sag * 18, 1, 1, '#201b3c')
        if (t % 17 === 4) {
          box(x + t, 41 + sag * 18, 1, 2, night)
          box(x + t - 1, 43 + sag * 18, 3, 2, '#ffcf7a')
        }
      }
    }
    const tick = Math.floor(seconds * 9) % 4,
      bob = moving ? tick % 2 : Math.sin(seconds * 3) > 0.55 ? 1 : 0
    const px = width / 2
    box(px - 15, 241, 30, 2, '#161329aa')
    box(px - 11, 242, 22, 2, '#1412258c')
    g.save()
    g.translate(round(px), 0)
    g.scale(dir, 1)
    box(-21, 227 - bob, 18, 3, '#fb5436')
    box(-17, 226 - bob, 12, 2, '#ffcc27')
    sprite(hero, -17, 204 - bob, 2)
    if (moving && tick % 2 === 0)
      sprite(['   kkbbk  kbkk', '  kwywk    kywk', '  kkkk     kkkk'], -17, 235, 2)
    else sprite(['    kbbkkbbk', '    kwykkwywk', '    kkkk kkkk'], -17, 235, 2)
    g.restore()
    if (!moving) {
      const y = 191 + Math.sin(seconds * 3) * 2
      for (let i = 0; i < 5; i++) box(px - 5 + i, y + i, 11 - i * 2, 1, '#ffdd3c')
    }
    const shade = g.createLinearGradient(0, 257, 0, height)
    shade.addColorStop(0, '#0b0c1b00')
    shade.addColorStop(1, '#080817')
    g.fillStyle = shade
    g.fillRect(0, 257, width, height - 257)
  }
  return { paint, size }
}

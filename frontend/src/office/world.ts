// Coordinates belong to the feet, never to the top left of a sprite.
const cell = (x: number, y: number) => ({ x, y })
export const desks = [cell(11, 5), cell(4, 5), cell(18, 5), cell(4, 15), cell(11, 15)]
export const expansion = cell(25, 5)
export const meeting = [cell(18, 12), cell(16, 14), cell(20, 14), cell(16, 16), cell(20, 16)]
export const lounge = [cell(25, 13), cell(23, 15), cell(27, 15), cell(24, 17), cell(26, 17)]

const partitions = [7, 15, 22]
const doorways = [4, 11, 18, 25]
const stations = [...desks, expansion]
const planters = [[1, 3], [8, 3], [14, 3], [21, 3], [28, 3], [1, 13], [14, 13], [21, 12], [28, 17]]
const cabinets = [[1, 6], [8, 6], [20, 6], [27, 6], [1, 17], [13, 17]]
export const blocked: boolean[][] = Array.from({ length: 19 }, (_, y) =>
  Array.from({ length: 30 }, (_, x) => {
    if (!x || x === 29 || y < 3 || y === 18) return true
    if (y === 7 || y === 10 || y === 11) return !doorways.some(d => x === d || x === d + 1)
    if (y === 8 || y === 9) return false
    return partitions.includes(x)
      || stations.some(p => Math.abs(x - p.x) <= 1 && y === p.y - 1)
      || planters.some(([a, b]) => x === a && y === b)
      || cabinets.some(([a, b]) => x >= a && x <= a + 1 && y === b)
      || (x >= 17 && x <= 19 && y >= 13 && y <= 14)
      || (x >= 24 && x <= 26 && y === 15)
      || (x >= 27 && y === 12)
      || (x === 23 && y === 12)
      || (x === 16 && y === 3)
  })
)

const palettes = {
  warm: {
    ink: '#493544', wall: '#f2ce99', trim: '#a96748', light: '#fff1be',
    floor: ['#dfa96e', '#eab779', '#e7b276', '#efbe82'], seam: '#c88c61',
    wood: '#ffc981', edge: '#c77a46', rug: '#b95e48', sky: '#7fc8cf', glow: '#ffe994'
  },
  modern: {
    ink: '#263846', wall: '#dae8e2', trim: '#66878c', light: '#fbfff4',
    floor: ['#c5d5d4', '#cbdad9', '#c7d7d6', '#d2dedc'], seam: '#acbfc3',
    wood: '#fff2ce', edge: '#b79171', rug: '#398583', sky: '#73bdec', glow: '#b1ffed'
  },
  future: {
    ink: '#161631', wall: '#494978', trim: '#272951', light: '#aca8f3',
    floor: ['#353958', '#393e61', '#343957', '#393f60'], seam: '#222640',
    wood: '#7779ac', edge: '#3c3b6d', rug: '#694991', sky: '#453976', glow: '#65fbf6'
  }
}

export type Occluder = {x:number,y:number,w:number,h:number,sort:number}

// Rectangles copied back over anyone whose feet are behind the furniture.
export function occluders(): Occluder[] {
  const add = (x:number,y:number,w:number,h:number,sort=y+h) => ({x,y,w,h,sort})
  return [
    // Only the monitor band. The seated body stays in front of the chair.
    ...stations.map(d=>add(d.x*32-16, d.y*32-66, 40, 32, d.y*32+22)),
    ...planters.map(([x,y])=>add(x*32-4, y*32-30, 40, 58, y*32+28)),
    ...cabinets.map(([x,y])=>add(x*32, y*32-10, 64, 42, y*32+32)),
    add(508, 60, 40, 72, 136),
    add(546, 418, 100, 62, 484),
    add(768, 458, 110, 58, 520),
    add(888, 354, 42, 48, 404),
    ...partitions.flatMap(x=>[
      add(x*32+4, 0, 24, 242, 242),
      add(x*32+4, 320, 24, 268, 588)
    ]),
    ...[[0,128],[192,160],[416,160],[640,160],[864,96]].flatMap(([x,w])=>[
      add(x, 220, w, 40, 260), add(x, 316, w, 70, 388)
    ]),
    add(0, 572, 960, 36, 608)
  ]
}

export function drawWorld(ctx: CanvasRenderingContext2D, theme: 'modern' | 'warm' | 'future' = 'warm'): void {
  const p = palettes[theme], night = theme === 'future', oak = theme === 'warm'
  const { ink, wall, trim, light, wood, edge, glow } = p
  const dark = '#223044', steel = '#506481', paper = '#fff4d9'
  const accents = ['#e99741', '#65ad77', '#439abc', '#bb6580', '#8e75bd', '#8a9b9b']
  ctx.save()
  ctx.imageSmoothingEnabled = false
  const r = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  const frame = (x: number, y: number, w: number, h: number, c: string, border = ink) => {
    r(x, y, w, h, border)
    r(x + 2, y + 2, w - 4, h - 4, c)
  }
  const shadow = (x: number, y: number, w: number, h: number) => {
    r(x + 6, y + 8, w, h, '#26153229')
    r(x + 2, y + 4, w, h, '#26153238')
  }
  // Stepped corners and highlights keep silhouettes crisp at native resolution.
  const cushion = (x: number, y: number, w: number, h: number, c: string) => {
    r(x + 4, y, w - 8, h, ink)
    r(x, y + 4, w, h - 8, ink)
    r(x + 2, y + 2, w - 4, h - 4, c)
    r(x + 4, y + 2, w - 8, 4, '#ffffff47')
    r(x + 4, y + h - 6, w - 8, 4, '#25133442')
  }
  const bloom = (x: number, y: number, radius: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius)
    g.addColorStop(0, color + '60')
    g.addColorStop(1, color + '00')
    ctx.fillStyle = g
    ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
  }
  // Fixed grain, including when a room is redrawn during playback.
  let seed = 127
  function dice(n: number) {
    seed = (seed * 16807) % 2147483647
    return Math.floor(seed / 2147483647 * n)
  }
  function floor() {
    r(0, 0, 960, 608, p.seam)
    const w = oak ? 96 : 32, h = oak ? 16 : 32
    for (let y = 0; y < 608; y += h) {
      for (let x = oak ? -32 * ((y / h) % 3) : 0; x < 960; x += w) {
        r(x, y, w - 1, h - 1, p.floor[dice(4)])
        r(x, y, w - 1, 2, '#fffada24')
        if (oak) {
          r(x + dice(60), y + 4 + dice(4) * 2, 8 + dice(12) * 2, 2, '#8e462217')
          r(x + 2 + dice(64), y + 10, 10, 2, '#ffefaa46')
        } else if (night) {
          r(x + 2, y + 2, 4, 2, '#858dc280')
          r(x + 26, y + 28, 4, 2, '#16163288')
        }
      }
    }
    r(0, 256, 960, 64, night ? '#222443' : oak ? '#73433d40' : '#697c9266')
    r(20, 268, 920, 40, night ? '#42436a' : oak ? '#a84e40' : '#446c76')
    for (const y of [272, 302]) {
      r(0, y, 960, 2, night ? glow : light)
      for (let x = 32; x < 944; x += 16) r(x, y - 2, 6, 6, trim)
    }
    for (let x = 48; x < 944; x += 32) {
      for (let j = -4; j <= 4; j++) {
        const dx = (4 - Math.abs(j)) * 2
        for (const side of [-1, 1]) r(x + side * dx - 2, 288 + 2 * j, 4, 2, '#fff0b83b')
      }
      if (x % 224 === 48) r(x - 2, 286, 4, 4, glow)
    }
    for (const x of doorways) {
      for (const y of [250, 316]) {
        r(x * 32, y, 64, 10, trim)
        r(x * 32, y + 2, 64, 4, night ? glow : wood)
      }
    }
  }
  function rug(x: number, y: number, w: number, h: number, c: string) {
    r(x + 2, y + 4, w, h, '#26153238')
    frame(x, y, w, h, c, '#33253477')
    frame(x + 6, y + 6, w - 12, h - 12, c, '#fff1bc85')
    for (let i = 12; i < w - 6; i += 12) {
      for (const j of [y + 3, y + h - 5]) r(x + i, j, 4, 2, '#faf1c979')
      for (let j = 14; j < h - 8; j += 12) r(x + i, y + j, 4, 2, '#27203918')
    }
    for (const a of [x + 12, x + w - 14]) for (const b of [y + 12, y + h - 14]) {
      r(a - 4, b, 10, 2, light)
      r(a, b - 4, 2, 10, light)
    }
  }
  function wallFace(x: number, y: number, w: number, h: number) {
    shadow(x, y, w, h)
    frame(x, y, w, h, wall)
    for (let i = 8; i < w - 4; i += oak ? 16 : 32) r(x + i, y + 6, 2, h - 10, '#422c511e')
    r(x, y + h - 10, w, 8, trim)
    r(x, y + h - 10, w, 2, light)
    frame(x, y, w, 12, trim)
    r(x + 2, y + 2, w - 4, 2, night ? glow : light)
    r(x + 2, y + 12, w - 4, 4, '#25143234')
  }
  function post(x: number, y: number, h: number) {
    shadow(x, y, 20, h)
    frame(x, y, 20, h, trim)
    r(x + 4, y + 2, 10, h - 4, wall)
    r(x + 4, y + 2, 2, h - 4, light)
    for (let j = 12; j < h - 12; j += 64) {
      frame(x, y + j, 20, 10, trim)
      r(x + 4, y + j + 2, 12, 4, glow)
    }
  }
  function windowBay(x: number) {
    shadow(x, 18, 116, 62)
    frame(x, 18, 116, 62, trim)
    frame(x + 4, 22, 108, 54, p.sky)
    r(x + 6, 40, 104, 34, night ? '#855797' : '#a9e3dd')
    r(x + 6, 52, 104, 22, night ? '#fa869c' : '#ffebad')
    r(x + 20, 32, 32, 4, '#fff6db99')
    r(x + 26, 28, 14, 4, '#fff6db99')
    for (let i = 6; i < 110; i += 8) {
      const top = 36 + 2 * dice(12)
      if (oak) {
        const pine = i % 16 === 6 ? '#76b696' : '#428680'
        for (let j = 0; j < 4; j++) {
          const a = x + i + 4 - j
          r(a, top + j * 2, j * 2 + 2, 74 - top - j * 2, pine)
          r(a, top + j * 2, 2, 2, '#bbdb83')
        }
        r(x + i + 2, 68, 6, 6, '#33736a')
      } else {
        r(x + i, top, 8, 74 - top, night ? '#302e61' : '#6fa0b0')
        for (let j = top + 2; j < 72; j += 6) r(x + i + 2, j, 4, 2, dice(3) ? glow : '#516493')
      }
    }
    for (let j = 0; j < 20; j++) r(x + 78 - j * 2, 24 + j * 2, 10, 2, '#ffffff40')
    for (const i of [36, 76]) frame(x + i, 22, 6, 54, light)
    r(x + 4, 38, 108, 4, trim)
    frame(x - 4, 74, 124, 8, light)
    for (let j = 0; j < 36; j++) {
      for (const i of [6, 44, 82]) r(x + i + j, 96 + j * 2, 26, 2, night ? '#bd9fff12' : '#fffcc24d')
    }
  }
  function plant(x: number, y: number) {
    shadow(x - 12, y - 10, 24, 10)
    frame(x - 10, y - 16, 20, 18, '#cd7351')
    r(x - 8, y - 12, 4, 10, '#ffa878')
    frame(x - 14, y - 20, 28, 8, paper)
    r(x - 2, y - 46, 4, 28, '#315443')
    for (const [dx, dy, s] of [[-8, -56, 1], [-20, -44, 1], [6, -48, -1], [-18, -32, 1], [4, -34, -1], [-8, -40, 1]]) {
      const a = x + dx, b = y + dy
      r(a + 4, b, 10, 18, '#204840')
      r(a, b + 4, 18, 10, '#204840')
      r(a + 2, b + 4, 14, 8, '#388465')
      r(a + 4, b + 2, 10, 6, '#77b55b')
      for (let j = 0; j < 3; j++) r(a + 6 + (j - 1) * s * 2, b + j * 2 + 4, 4, 2, '#b9d765')
    }
  }
  function chair(x: number, y: number, c: string) {
    shadow(x - 14, y - 12, 28, 20)
    for (const a of [-14, 8]) r(x + a, y + 4, 6, 8, dark)
    cushion(x - 16, y - 18, 32, 24, steel)
    cushion(x - 14, y - 10, 28, 18, c)
  }
  function display(x: number, y: number, i: number) {
    const c = accents[i]
    if (i === 1) {
      r(x - 8, y - 10, 16, 10, paper)
      for (let j = 0; j < 5; j++) r(x - 2 - j * 2, y - 18 + j * 2, 4 + j * 4, 2, c)
      r(x - 2, y - 6, 4, 6, edge)
    } else if (i === 3) {
      frame(x - 6, y - 18, 12, 14, dark, paper)
      r(x - 8, y - 12, 16, 12, c)
      r(x - 2, y - 10, 4, 6, paper)
    } else if (i === 4) {
      for (let j = 0; j < 4; j++) {
        r(x - 14 + (j % 3) * 4, y - 16 + j * 4, 10 + j * 2, 2, j % 2 ? glow : '#f49892')
      }
    } else {
      for (let j = 0; j < 5; j++) {
        const h = 4 + 2 * dice(5)
        r(x - 14 + j * 6, y - h, 4, h, j % 2 ? glow : c)
      }
    }
  }
  function shelf(x: number, y: number) {
    shadow(x, y, 60, 38)
    frame(x, y, 60, 38, trim)
    r(x + 2, y + 2, 56, 8, wood)
    r(x + 4, y + 12, 52, 20, ink)
    for (let i = 6; i < 54; i += 6) {
      const h = 12 + dice(4) * 2
      r(x + i, y + 32 - h, 5, h, accents[dice(6)])
      r(x + i, y + 34 - h, 4, 2, paper)
    }
    r(x + 2, y + 32, 56, 2, wood)
  }
  function lamp(x: number, y: number) {
    r(x - 2, y, 4, 20, ink)
    r(x - 6, y + 16, 12, 12, ink)
    frame(x - 10, y + 20, 20, 12, night ? '#9a7af0' : '#e99346')
    r(x - 8, y + 28, 16, 4, glow)
    r(x - 4, y + 32, 8, 4, paper)
    bloom(x, y + 36, 42, glow)
  }
  function mug(x: number, y: number, c: string) {
    frame(x + 6, y + 2, 8, 8, c)
    frame(x, y, 10, 12, c)
    r(x + 2, y + 2, 6, 2, '#743a37')
  }
  function table(x: number, y: number, w: number, h: number) {
    shadow(x, y, w, h + 8)
    for (const a of [x + 4, x + w - 14]) frame(a, y + h - 6, 10, 16, trim)
    frame(x, y, w, h + 4, edge)
    frame(x, y, w, h - 2, wood)
    r(x + 2, y + 2, w - 4, 4, light)
    for (let i = 10; i < h - 4; i += 8) r(x + 2, y + i, w - 4, 2, '#6d304419')
    r(x + 2, y + h - 6, w - 4, 2, light)
  }
  function station(x: number, y: number, i: number) {
    const c = accents[i]
    table(x - 48, y - 54, 96, 32)
    frame(x - 14, y - 44, 28, 8, steel)
    r(x - 4, y - 52, 8, 12, dark)
    const w = i === 0 ? 56 : 44
    cushion(x - w / 2, y - 74, w, 30, dark)
    r(x - w / 2 + 4, y - 70, w - 8, 20, '#193449')
    if (i !== 5) {
      r(x - w / 2 + 4, y - 70, w - 8, 4, c)
      display(x, y - 52, i)
      bloom(x, y - 60, 30, '#61eafa')
      mug(x + 30, y - 44, i % 2 ? paper : c)
      frame(x - 42, y - 40, 16, 12, c)
      r(x - 38, y - 38, 2, 8, paper)
    }
    frame(x - 16, y - 36, 32, 10, steel)
    for (let j = -12; j < 14; j += 4) r(x + j, y - 34, 2, 4, paper)
    r(x + 20, y - 34, 6, 8, dark)
    chair(x, y, c)
  }

  floor()
  for (const [i, d] of stations.entries()) {
    const colors = [p.rug, '#759569', '#51859a', '#a86068', '#8e7192', '#918475']
    rug(d.x * 32 - 56, d.y * 32 - 44, 144, 96, colors[i])
    if (night) r(d.x * 32 - 56, d.y * 32 - 44, 144, 96, '#23154860')
  }
  rug(508, 390, 172, 168, night ? '#355981' : '#608eac')
  rug(732, 400, 164, 170, night ? '#276061' : '#89ac79')
  wallFace(0, 0, 960, 96)
  for (const x of [72, 312, 536, 764]) windowBay(x)
  for (const x of [0, 940]) post(x, 0, 608)
  for (const x of partitions) {
    post(x * 32 + 6, 0, 242)
    post(x * 32 + 6, 320, 268)
  }
  for (const [x, w] of [[0, 128], [192, 160], [416, 160], [640, 160], [864, 96]]) {
    wallFace(x, 224, w, 32)
    wallFace(x, 320, w, 64)
    for (const a of [x, x + w - 12]) {
      frame(a, 222, 12, 34, trim)
      frame(a, 318, 12, 66, trim)
      r(a + 2, 324, 8, 6, glow)
    }
  }
  wallFace(0, 576, 960, 32)
  for (const a of [42, 206, 276, 454, 510, 678, 748, 900]) lamp(a, 10)
  for (const a of [104, 214, 328, 438, 554, 778, 884]) lamp(a, 330)
  for (const [x, y] of cabinets) shelf(x * 32 + 2, y * 32 - 8)
  for (const [x, y] of planters) plant(x * 32 + 16, y * 32 + 26)
  for (const [i, d] of stations.entries()) station(d.x * 32 + 16, d.y * 32 + 16, i)

  // Infrastructure: rack with slotted trays and paired status lamps.
  frame(508, 64, 36, 64, dark)
  for (let i = 68; i < 124; i += 10) {
    frame(510, i, 32, 10, steel)
    r(514, i + 4, 12, 2, dark)
    r(530, i + 4, 4, 2, '#7bffb9')
    r(536, i + 4, 2, 2, glow)
  }
  // Pinboards on the workshop wall.
  for (const x of [260, 462]) {
    frame(x, 338, 58, 34, edge)
    for (let i = 0; i < 3; i++) {
      const y = 344 + dice(4) * 2
      r(x + 6 + i * 16, y, 12, 14, [paper, '#ffc86b', '#a8eac8'][i])
      r(x + 10 + i * 16, y, 4, 4, '#bb4545')
    }
  }
  // Four miniature feeds and a security camera on a bracket.
  frame(30, 336, 58, 38, dark)
  for (const x of [34, 60]) for (const y of [340, 356]) {
    r(x, y, 24, 14, '#568e96')
    r(x + 2, y + 2, 10, 6, '#c2ead0')
    r(x + 14, y + 6, 8, 8, steel)
    r(x + 18, y + 2, 4, 2, '#ff9977')
  }
  frame(26, 324, 8, 18, steel)
  frame(20, 330, 22, 10, paper)
  r(38, 332, 6, 6, ink)
  // Boardroom: shared screen, five seats and planning material.
  frame(654, 334, 54, 32, dark)
  for (let i = 0; i < 6; i++) {
    const h = 6 + dice(10) * 2
    r(658 + i * 8, 362 - h, 6, h, i % 2 ? '#5bcaca' : '#9ee1bb')
  }
  for (const seat of meeting) chair(seat.x * 32 + 16, seat.y * 32 + 16, '#92b8c5')
  table(546, 422, 92, 48)
  for (const x of [552, 610]) {
    frame(x, 430, 20, 24, paper, edge)
    r(x + 4, 434, 10, 4, '#7caebc')
    r(x + 4, 442, 12, 2, '#a5978d')
  }
  cushion(580, 436, 24, 14, dark)
  r(586, 440, 12, 2, glow)
  mug(600, 450, '#cf6644')
  // Coffee bar, espresso machine and upholstered sofa.
  table(862, 386, 64, 20)
  frame(898, 360, 26, 36, steel)
  frame(900, 372, 22, 20, dark)
  r(904, 364, 10, 4, glow)
  mug(906, 378, paper)
  mug(870, 382, '#c45649')
  plant(750, 412)
  shadow(772, 474, 88, 32)
  cushion(770, 468, 92, 40, '#28615d')
  for (const x of [778, 804, 830]) cushion(x, 480, 26, 22, '#59a37f')
  cushion(776, 466, 80, 18, '#509979')
  cushion(782, 474, 16, 16, '#f2ad4d')
  cushion(834, 474, 16, 16, '#f2d89a')
  ctx.restore()
}

import { T, scene, group, rand, pick, TAU, cos, sin, min, abs, round, hypot, quality, floor } from './base.js'
import { Batch, basic, shade } from './geo.js'
import { texture, canvas, night } from './sky.js'
import { castBox, castLine } from './ground.js'
import { palm, shrub } from './flora.js'
export const buildings = [],
  props = [],
  sectors = [],
  lights = []
const plaster = [0xffeba9, 0xffd3d1, 0xabdfd5, 0xffabb1, 0xd7bde8, 0x97d2e3, 0xffddbd, 0xf5efdd, 0x8bd5ce]
const trim = [0x34b3b7, 0xe85b73, 0xfba649, 0x43bdcb, 0xf67d6d, 0x5e8eb8, 0xd04176, 0x6e6099]
const glassColors = [0x86c9ee, 0xc794b6, 0x80cfdb, 0xffdfdb, 0x908cd1, 0xa2d7e1, 0xe7eeff]
const shops = [
  ['Mirage', '#fd536e', '#fff5c5', 'OCEAN  CLUB'],
  ['HORIZON', '#223047', '#8feaec', 'S U I T E S'],
  ['Mambo', '#ec8251', '#fff', 'BAR   &   GRILL'],
  ['PARADISO', '#59bebe', '#112338', 'H O T E L'],
  ['Sugar', '#803a63', '#ffb6dc', 'NIGHT  CLUB'],
  ['ALTA', '#1c3147', '#fff2be', 'R E S O R T'],
  ['Surfside', '#2a7793', '#f7ffe2', 'S U R F    S H O P'],
  ['VAPOR', '#483766', '#fe8195', 'A R C A D E'],
  ['Solana', '#fff1cc', '#f34b6e', 'PALMA  BEACH'],
  ['CALYPSO', '#eb6385', '#ffe6ce', 'D I N E R'],
  ['Pico', '#257f87', '#eeffcc', 'E S P R E S S O'],
  ['VALERO', '#272a44', '#ffc17e', 'M O T O R S'],
  ['Marlin', '#224563', '#7cfbda', 'SEAFOOD'],
  ['METRO', '#faac40', '#47213e', 'M A R K E T'],
  ['Sunset', '#ffedc1', '#f84a66', 'R E C O R D S'],
  ['DRIFT', '#191d36', '#fef4df', 'S N E A K E R S'],
]
function facades(type) {
  const tile = canvas(1024, 1024, (c, w, h) => {
    c.fillStyle = '#fcf6ec'
    c.fillRect(0, 0, w, h)
    for (let a = 0; a < 8; a++)
      for (let b = 0; b < 8; b++) {
        c.save()
        c.translate(a * 128, b * 128)
        let office = type === 1,
          hotel = type === 0,
          shop = type === 2
        const x = hotel ? 19 : shop ? 6 : 0,
          y = hotel ? 16 : shop ? 20 : 1,
          W = 128 - 2 * x,
          H = hotel ? 73 : shop ? 100 : 127
        let col = pick(['#353459', '#364963', '#254268', '#523958', '#23344a', '#3b4560'])
        const g = c.createLinearGradient(0, y, 0, y + H)
        g.addColorStop(0, col)
        g.addColorStop(0.52, office ? '#72869e' : '#5d6983')
        g.addColorStop(0.9, office ? '#c79897' : '#815977')
        g.addColorStop(1, col)
        if (shop) {
          c.fillStyle = '#25344b'
          c.fillRect(0, 0, 128, 127)
          c.fillStyle = pick(['#755177', '#d58f64', '#538987', '#465574'])
          c.fillRect(0, 0, 128, 16)
          c.fillRect(0, 117, 128, 11)
          c.fillStyle = '#ffe1a7'
          c.fillRect(4, 13, 120, 3)
        }
        c.fillStyle = '#393149'
        c.fillRect(x - 3, y - 2, W + 6, H + 5)
        c.fillStyle = g
        c.fillRect(x, y, W, H)
        if (rand() < 0.19) {
          c.fillStyle = pick(['#ffc797', '#ffe6bb', '#fb947e', '#ffd7a6'])
          c.fillRect(x + 3, y + 6, W - 6, H - 11)
        }
        if (hotel || shop) {
          c.fillStyle = 'rgba(254,225,198,.46)'
          c.fillRect(x + 2, y, rand() * 21 + 8, H)
          c.fillRect(x + W - 16, y, 14, H)
          c.fillStyle = 'rgba(15,17,40,.36)'
          c.fillRect(x + 4, y, W - 8, rand() ** 2 * H * 0.72 + 9)
        }
        c.fillStyle = '#343654'
        c.fillRect(62, y, 4, H)
        c.fillRect(x, y + H * 0.24, W, 3)
        if (shop) {
          c.fillStyle = '#f7ac88'
          c.fillRect(x + 5, y + H * 0.2, W - 10, 2)
          c.fillStyle = '#122739aa'
          c.fillRect(x + 3, y + H * 0.6, 33, H * 0.39)
          c.fillStyle = '#fbc68c'
          for (let j = 0; j < 2; j++) c.fillRect(x + 10 + j * 44, y + 9, 29, 3)
          c.fillStyle = '#282844'
          c.fillRect(6, 116, 114, 4)
        }
        if (office) {
          c.fillStyle = 'rgba(18,20,45,.35)'
          c.fillRect(0, 2, 128, 22)
          c.fillRect(0, 112, 128, 16)
          c.fillStyle = '#c3b1bb'
          c.fillRect(0, 1, 128, 3)
          c.fillRect(1, 0, 3, 128)
          c.fillStyle = '#34344c'
          c.fillRect(0, 4, 128, 3)
          c.fillRect(4, 0, 4, 128)
        }
        if (hotel) {
          c.fillStyle = '#b6a6ab'
          c.fillRect(10, 92, 108, 6)
          c.fillStyle = '#f6e4de'
          c.fillRect(11, 90, 106, 4)
          c.fillStyle = '#aba9af'
          c.fillRect(0, 0, 128, 6)
          c.fillStyle = 'rgba(80,51,80,.25)'
          c.fillRect(0, 6, 128, 6)
          c.fillStyle = '#e9dfd6'
          c.fillRect(0, 115, 128, 12)
        }
        c.restore()
      }
  })
  const material = new T.MeshLambertMaterial({
    map: texture(tile, true),
    vertexColors: true,
    side: T.DoubleSide,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.night = night
    shader.fragmentShader =
      'uniform float night;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
 #include <emissivemap_fragment>
 if(night>.002){
  vec3 fc=texture2D(map,vMapUv).rgb;
  float glow=smoothstep(.5,.93,fc.r)*(1.-smoothstep(.4,.725,fc.b));
  float cool=smoothstep(.19,.44,fc.b)*(1.-smoothstep(.41,.58,fc.r));
  totalEmissiveRadiance+=night*(vec3(1.24,.431,.168)*glow+vec3(.034,.138,.31)*cool);
 }`,
      )
  }
  return material
}
const walls = [facades(0), facades(1), facades(2)]
let signMat
export function makeSigns() {
  const atlas = canvas(2048, 2048, (c) => {
    shops.forEach(([title, bg, fg, desc], i) => {
      let x = (i % 4) * 512,
        y = floor(i / 4) * 512
      c.save()
      c.translate(x, y)
      c.fillStyle = bg
      c.fillRect(0, 0, 512, 512)
      c.strokeStyle = fg
      c.lineWidth = 4
      c.strokeRect(10, 10, 492, 211)
      c.textAlign = 'center'
      c.fillStyle = fg
      c.shadowColor = fg
      c.shadowBlur = 7
      c.font = title.toUpperCase() === title ? '700 120px Cond,sans-serif' : '400 137px Script,cursive'
      c.fillText(title, 256, 137, 452)
      c.font = '800 34px Barlow,sans-serif'
      c.shadowBlur = 0
      c.fillText(desc, 256, 195, 442)
      c.strokeStyle = fg
      c.lineWidth = 3
      c.strokeRect(219, 264, 74, 239)
      const letters = (i % 2 ? 'HOTEL' : title.toUpperCase()).split('')
      c.fillStyle = fg
      c.shadowColor = fg
      c.shadowBlur = 5
      c.textBaseline = 'middle'
      let fs = 219 / letters.length
      c.font = '800 ' + fs * 1.19 + 'px Barlow,sans-serif'
      for (let j = 0; j < letters.length; j++)
        c.fillText(letters[j], 256, 385 + (j - (letters.length - 1) * 0.5) * fs, 62)
      c.restore()
    })
  })
  signMat = new T.MeshBasicMaterial({ map: texture(atlas), side: T.DoubleSide, vertexColors: true })
}
export class Sector {
  constructor(x, z) {
    this.x = x
    this.z = z
    this.g = group(scene)
    this.near = group(this.g)
    this.mid = group(this.g)
    this.base = new Batch()
    this.detail = new Batch()
    this.color = new Batch()
    this.sign = new Batch()
    this.faces = [new Batch(), new Batch(), new Batch()]
    this.extra = new Batch()
  }
  publish() {
    this.base.add(this.g)
    this.detail.add(this.near)
    this.extra.add(this.mid)
    this.color.add(this.near, basic)
    this.sign.add(this.mid, signMat)
    this.faces.forEach((b, i) => b.add(i === 2 ? this.mid : this.g, walls[i]))
    sectors.push({ g: this.g, x: this.x, z: this.z, near: this.near, mid: this.mid })
  }
}
export function cullCity(x, z, vx, vz) {
  let q = quality === 0 ? 0.73 : 1
  for (const s of sectors) {
    let dx = s.x - x,
      dz = s.z - z,
      d = hypot(dx, dz)
    s.g.visible = d < 500 * q && dx * vx + dz * vz > d * 0.245 - 78
    s.near.visible = d < 172 * q
    s.mid.visible = d < 288 * q
  }
}
function facade(batch, c, x, z, w, d, y, h, m, n) {
  const a = x - w / 2,
    b = x + w / 2,
    f = z - d / 2,
    g = z + d / 2,
    t = y + h
  batch.quad([a, y, g], [b, y, g], [b, t, g], [a, t, g], c, c, m / 8, n / 8)
  batch.quad([b, y, f], [a, y, f], [a, t, f], [b, t, f], c, c, m / 8, n / 8)
  batch.quad([b, y, g], [b, y, f], [b, t, f], [b, t, g], c, c, m / 8, n / 8)
  batch.quad([a, y, f], [a, y, g], [a, t, g], [a, t, f], c, c, m / 8, n / 8)
}
function mark(b, idx, x, y, z, w, h, axis, vertical = false, facing = 1) {
  const u = (idx % 4) * 0.25 + 0.002,
    v = 0.75 - floor(idx / 4) * 0.25
  // Reverse the horizontal direction on the opposite side of the building.
  let a = (w * facing) / 2,
    k = h / 2
  const q = (s, t) => (axis === 'z' ? [x + s, y + t, z] : [x, y + t, z - s])
  if (vertical)
    b.quad(q(-a, -k), q(a, -k), q(a, k), q(-a, k), 0xffffff, 0xffffff, 0.039, 0.119, u + 0.1035, v + 0.002)
  else b.quad(q(-a, -k), q(a, -k), q(a, k), q(-a, k), 0xffffff, 0xffffff, 0.246, 0.108, u, v + 0.14)
}
export function building(s, x, z, w, d, floors, modern, coast, signIdx, side) {
  const l = s.base,
    m = s.extra,
    b = s.detail
  const h = 4.5 + floors * 3.22,
    W = w / 2,
    D = d / 2
  let accent = pick(trim),
    c = pick(modern ? glassColors : plaster)
  if (x > -40 && z > 160 && z < 202) {
    c = 0xffccbb
    accent = 0x22b0b0
    signIdx = 0
  }
  const line = modern ? 0xcac9da : 0xfff3e3
  buildings.push({ x, z, w: W, d: D, h })
  castBox(x, z, w, d, h)
  const n = round(w / 3.2)
  facade(s.faces[modern ? 1 : 0], c, x, z, w, d, 4.39, h - 4.39, n, floors)
  facade(s.faces[2], 0xffffff, x, z, w - 0.15, d - 0.15, 0, 4.52, n, 1)
  l.box(line, x, h, z, w + 0.53, 0.33, d + 0.53)
  l.box(accent, x, 4.47, z, w + 0.66, 0.326, d + 0.66)
  if (modern) {
    if (floors > 11) {
      l.box(shade(c, 0.63), x, h + 1.33, z, w * 0.7, 2.69, d * 0.685)
      m.cyl(0xe8cabe, x - 2, h + 4.71, z + 2, 0.106, 8, 5)
    }
    for (let i of [-1, 1])
      for (let j of [-1, 1]) l.box(line, x + i * (W - 0.3), h * 0.5, z + j * (D - 0.3), 0.72, h, 0.72)
    for (let j = 4; j < floors; j += 6) m.box(0xcaccde, x, 4.52 + j * 3.22, z, w + 0.36, 0.375, d + 0.36)
  } else {
    const deco = coast || rand() < 0.36
    m.box(accent, x, h - 0.48, z, w + 0.31, 0.25, d + 0.31)
    if (deco) {
      for (let y = 7.65; y < h - 0.86; y += 3.22) m.box(line, x, y, z, w + 0.86, 0.214, d + 0.86)
      for (let side of [-1, 1]) {
        m.box(c, x + side * (W + 0.18), h * 0.5 + 0.72, z, 0.585, h + 1.22, 4.25)
        m.box(accent, x + side * (W + 0.49), h * 0.5 + 0.72, z, 0.134, h + 1.68, 1.5)
        for (let j of [-1, 1])
          b.box(line, x + side * (W + 0.627), h * 0.5 + 1, z + j * 0.504, 0.173, h + 0.96, 0.13)
      }
    } else {
      for (let y = 5.1; y < h - 0.99; y += 3.22)
        for (let i of [-1, 1]) {
          m.box(line, x, y, z + i * (D + 0.44), w * 0.76, 0.16, 1.03)
          b.box(accent, x, y + 0.63, z + i * (D + 0.86), w * 0.76, 0.089, 0.097)
        }
    }
  }
  for (let i of [-1, 1]) {
    for (let j = -1; j <= 1; j++) {
      b.box(line, x + i * (W - 0.12), 2.1, z + j * (D - 0.36), 0.595, 4.26, 0.53)
      b.box(line, x + j * (W - 0.36), 2.1, z + i * (D - 0.12), 0.53, 4.26, 0.595)
    }
    b.box(accent, x + i * (W + 0.55), 3.31, z, 1.54, 0.213, d * 0.89)
    b.box(accent, x, 3.31, z + i * (D + 0.55), w * 0.89, 0.21, 1.51)
    b.box(line, x + i * (W + 1.3), 3.22, z, 0.083, 0.159, d * 0.89)
    b.box(line, x, 3.22, z + i * (D + 1.3), w * 0.89, 0.159, 0.083)
  }
  let sw = min(w * 0.53, 8.7)
  for (let i of [-1, 1]) {
    m.box(0x252442, x, 4.59, z + i * (D + 0.52), sw + 0.175, 1.94, 0.31)
    mark(s.sign, signIdx, x, 4.59, z + i * (D + 0.69), sw, 1.8, 'z', false, i)
  }
  m.box(0x252442, x + side * (W + 0.7), 4.537, z, 0.33, 2, sw + 0.12)
  mark(s.sign, signIdx, x + side * (W + 0.9), 4.537, z, sw, 1.939, 'x', false, side)
  if (coast || rand() < 0.24) {
    let px = x + side * (W + 1.32),
      pz = z + D - 2.22,
      py = min(h - 0.47, 9.35)
    m.box(0x332d49, px, py, pz, 1.96, 7.7, 0.63)
    for (let i of [-1, 1]) {
      mark(s.sign, signIdx, px, py, pz + i * 0.327, 1.83, 7.54, 'z', true, i)
      s.color.box(0xffd97e, px + i * 0.992, py, pz, 0.07, 7.44, 0.37)
    }
  }
  b.box(0x8a7781, x + 2, h + 0.7, z, 2.74, 1.25, 3.43)
}
const dark = 0x364057,
  metal = 0x767689,
  ivory = 0xf6f2dc,
  wood = 0xb06b46
export function lamp(s, x, z, side, signal = false) {
  const b = s.detail,
    c = s.color
  lights.push({ x: x + side * (signal ? 5.8 : 2.5), y: signal ? 5.51 : 7.27, z, signal })
  b.cyl(dark, x, 0.35, z, 0.173, 0.7, 7)
  b.cyl(metal, x, 3.45, z, 0.089, 6.9, 6, 'y', 0.054, false)
  castLine(x, z, 0, 0, 0, 0.153, 6.9)
  if (signal) {
    b.beam(metal, [x, 6.2, z], [x + side * 2.4, 6.64, z], 0.095)
    b.box(metal, x + side * 4.2, 6.59, z, 8.52, 0.131, 0.145)
    for (let k of [4.21, 7.49]) {
      let a = x + side * k
      b.box(0x252439, a, 5.93, z, 0.563, 1.415, 0.416)
      b.box(0xe99227, a, 5.889, z + 0.162, 0.546, 1.342, 0.164)
      for (let i = -1; i <= 1; i++) {
        b.cyl(dark, a, 5.9 + 0.398 * i, z + 0.291, 0.196, 0.164, 9, 'z')
        c.cyl(i === -1 ? 0x61ffa5 : 0x362d44, a, 5.9 + 0.398 * i, z + 0.393, 0.146, 0.03, 10, 'z')
      }
    }
    castLine(x, z, 6.62, 8.51 * side, 0, 0.15)
  } else {
    b.beam(metal, [x, 6.84, z], [x + side * 2.5, 7.48, z], 0.108)
    b.box(dark, x + side * 2.5, 7.45, z, 1.13, 0.143, 0.34)
    c.box(0xffedaa, x + side * 2.5, 7.36, z, 1, 0.072, 0.283)
  }
}
export function bench(b, x, z) {
  for (let s of [-1, 1]) {
    b.box(dark, x, 0.26, z + s * 0.84, 0.65, 0.43, 0.11)
    b.box(dark, x + 0.31, 0.56, z + s * 0.84, 0.091, 0.87, 0.111)
  }
  for (let j = 0; j < 3; j++) {
    b.box(wood, x + 0.32, 0.633 + j * 0.153, z, 0.105, 0.114, 2.23)
    b.box(wood, x - 0.23 + 0.2 * j, 0.465, z, 0.16, 0.091, 2.23)
  }
  castBox(x, z, 0.76, 2.24, 0.95)
}
function umbrella(b, x, z) {
  const c = pick([0xff7455, 0xf75686, 0x489bc9, 0xf6ae32, 0x22b6b6])
  b.cyl(ivory, x, 1.19, z, 0.034, 2.49, 4)
  const p = (i, r, h) => [x + r * cos((i * TAU) / 10), h, z + r * sin((i * TAU) / 10)]
  for (let i = 0; i < 10; i++) {
    let k = i % 2 ? c : ivory
    b.tri([x, 2.82, z], p(i, 0.805, 2.57), p(i + 1, 0.805, 2.57), k)
    b.quad(p(i, 0.805, 2.57), p(i + 1, 0.805, 2.57), p(i + 1, 1.73, 2.065), p(i, 1.73, 2.065), k)
  }
  for (let i of [-1, 1]) {
    b.box(ivory, x + 0.5, 0.21, z + i * 0.754, 1.86, 0.125, 0.657)
    b.beam(c, [x - 0.407, 0.654, z + i * 0.754], [x + 0.094, 0.25, z + i * 0.754], 0.656, 0.118)
  }
  castBox(x, z, 2.64, 2.64, 2.34)
}
export function coast(s, z) {
  for (let k = 0; k < 4; k++) {
    let p = z + 12.6 + k * 17 + rand() * 1.5
    palm(11.5, p, 7.5 + rand() * 3.3)
    if (k !== 2) palm(20.3 + rand() * 2, p + 6, 5 + rand() * 4)
    shrub(s.detail, 17.9, p + 4)
    if (k % 2) bench(s.detail, 15.3, p - 6)
    umbrella(s.extra, 30 + rand() * 17, p + rand() * 6)
    if (k === 1) lamp(s, 10.53, p + 2, -1)
  }
  lamp(s, 10.62, z + 70, -1, true)
  if ((z / 80) % 2 === 0) {
    let b = s.extra,
      x = 27,
      y = z + 27,
      c = pick([0xe8889f, 0x45bcc6, 0xff8259, 0xffca58])
    for (let i of [-1, 1])
      for (let j of [-1, 1]) b.box(wood, x + i * 1.61, 1, y + j * 1.97, 0.197, 2.2, 0.206)
    b.box(ivory, x, 2.16, y, 5.9, 0.255, 5.42)
    b.box(c, x, 3.21, y, 3.96, 2.02, 3.83)
    b.box(0x2c6478, x, 4.09, y, 4.01, 1.276, 3.87)
    b.box(c, x, 4.83, y, 5.22, 0.328, 4.91)
    b.box(ivory, x, 4.972, y, 5.35, 0.129, 5.08)
    b.box(c, x - 1.97, 3.63, y, 2.12, 0.13, 4.85)
    for (let j of [-1, 1]) {
      b.box(ivory, x + 2 * j, 3.66, y - 0.01, 0.14, 2.42, 0.15)
      b.box(ivory, x - 2.67, 2.98, y + 2.44 * j, 0.13, 1.46, 0.14)
      b.box(ivory, x - 0.55, 2.93, y + j * 2.48, 4.79, 0.124, 0.116)
    }
    b.beam(c, [x - 2.9, 2.23, y], [x - 6.15, 0.06, y], 1.55, 0.15)
    b.cyl(metal, x, 5.76, y - 0.72, 0.042, 3.71, 5)
    b.tri([x, 7.65, y - 0.72], [x, 6.53, y - 0.72], [x + 2, 7.12, y - 0.729], 0xfe3651)
    castBox(x, y, 5.3, 5.2, 4.84)
    buildings.push({ x, z: y, w: 2, d: 2, h: 5.2 })
  }
}
export function canal(s, z) {
  for (let i of [-1, 1]) {
    let x = -200 + i * 23.4
    s.base.box(0x91808b, x, -0.51, z + 40, 0.89, 1.075, 80)
    for (let k of [16, 36, 57]) {
      palm(x + i * 3, z + k, 6.65 + rand() * 2.42)
      if (k === 36) bench(s.detail, x + i * 1.3, z + k - 4)
    }
  }
  if (z % 160 === 0) {
    for (let i of [-1, 1]) {
      let a = z + i * 9.97
      s.extra.box(ivory, -200, 0.64, a, 46, 0.23, 0.276)
      for (let j = -22; j <= 22; j += 4) s.detail.box(metal, -200 + j, 0.295, a, 0.19, 0.674, 0.21)
    }
  }
}
export function skyscraper(s, x, z, h, w, col) {
  facade(s.faces[1], col, x, z, w, w, 0, h, round(w / 3), round(h / 3.4))
  s.base.box(0xd3d3dc, x, h, z, w + 0.66, 0.55, w + 0.67)
  s.base.box(0x706c85, x, -0.04, z, w + 6, 1.4, w + 8)
  s.base.box(0x655d74, x + 112, -0.614, z, 226, 1.97, 32)
  s.base.box(0xaf9bad, x, h + 1.83, z, w * 0.76, 3.71, w * 0.76)
  for (let y = 8; y < h - 1; y += 10.1) s.extra.box(0x9d9eba, x, y, z, w + 0.36, 0.43, w + 0.36)
}
export function designCity() {
  makeSigns()
  for (let i = -8; i <= 0; i++)
    for (let j = -6; j < 6; j++) {
      const x = i * 80,
        z = j * 80,
        s = new Sector(x + 40, z + 40)
      if (i === 0) coast(s, z)
      else if (i === -3) canal(s, z)
      else {
        let beach = i === -1,
          west = i <= -6,
          downtown = (i === -4 || i === -5) && abs(j) < 4
        for (let a of [24.8, 55.2])
          for (let b of [24.8, 55.2]) {
            let w = 19 + rand() * 3.7,
              d = 19 + rand() * 4.5,
              tower = downtown ? rand() < 0.86 : !beach && !west && rand() < 0.57
            let floors = tower
              ? floor(8 + rand() * (downtown ? 22 : 15))
              : floor(2 + rand() * (west ? 3 : beach ? 4 : 6))
            if (beach && j === 2 && a > 40) floors = 4
            if (beach && j < 1 && j >= -2 && a < 40) {
              tower = true
              floors = floor(14 + rand() * 13)
            }
            if (
              (i === -5 && j === 1 && a > 40) ||
              (i === -2 && j === -2 && b > 40) ||
              (west && rand() < 0.19)
            ) {
              for (let k = -1; k <= 1; k++) palm(x + a + 6 * k, z + b + rand() * 5, 7 + rand() * 3)
              continue
            }
            building(
              s,
              x + a,
              z + b,
              w,
              d,
              floors,
              tower,
              beach && a > 40,
              floor(rand() * 16),
              a > 40 ? 1 : -1,
            )
          }
        for (let a of [12, 68]) {
          for (let b of [15, 37, 64]) {
            if (beach || rand() < 0.55) palm(x + a, z + b + rand() * 3, 6.9 + rand() * 3.75)
            if (beach) shrub(s.detail, x + a, z + b + 2.25)
          }
          lamp(s, x + (a < 40 ? 10.45 : 69.55), z + 51, a < 40 ? -1 : 1)
          if (a > 40) lamp(s, x + 69.51, z + 10.4, 1, true)
        }
      }
      s.publish()
    }
  // Hotel silhouettes across the bay.
  for (let j = 0; j < 12; j++) {
    let z = -440 + j * 80,
      x = 177 + rand() * 41,
      s = new Sector(x, z)
    s.base.box(0x696476, 272, -0.35, z, 213, 1.523, 80)
    s.base.box(0x47767a, 272, 0.41, z, 213, 0.26, 80)
    for (let i = 0; i < 4; i++)
      skyscraper(s, x + rand() * 92, z - 37 + i * 21, 15 + rand() * 60, 14 + rand() * 7, pick(glassColors))
    s.publish()
  }
}

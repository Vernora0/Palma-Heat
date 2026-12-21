import { scene, cam, group, TAU, sin, cos, abs, dist } from './base.js'
import './sky.js'
import { Batch, basic } from './geo.js'
import { buildings, Sector } from './city.js'
import { castBox, castLine } from './ground.js'
const ivory = 0xfce7cb,
  red = 0xf24d59,
  steel = 0x738298,
  navy = 0x223757,
  melon = 0xff9860,
  cyan = 0x3cd0d8,
  plum = 0x634d80,
  gold = 0xffcd36
let wheelBase,
  wheel,
  boats = [],
  pods = [],
  birds,
  ship
const hubColors = [red, cyan, melon, plum]
function obsWheel() {
  const x = 41,
    z = 54
  const b = new Batch(),
    metal = new Batch(),
    edge = new Batch()
  wheelBase = group(scene, x, 0, z)
  wheelBase.rotation.y = -0.311
  wheel = group(wheelBase, 0, 22, 0)
  const R = 19.45,
    count = 22
  for (let j of [-1, 1]) {
    for (let i of [-1, 1]) {
      b.beam(navy, [i * 11, 0.24, 5 * j], [0, 22, 1.86 * j], 0.81, 0.9)
      b.beam(ivory, [i * 11, 0.24, 5.58 * j], [0, 22, 2.41 * j], 0.24, 0.31)
    }
  }
  for (let i = 0; i < count; i++) {
    const a = (i * TAU) / count,
      b = ((i + 1) * TAU) / count
    const pt = (d, r, z) => [r * cos(d), r * sin(d), z]
    for (let s of [-1, 1]) {
      const q = (d, r) => pt(d, r, s * 1.06)
      metal.beam(ivory, q(a, R), q(b, R), 0.194)
      metal.beam(red, q(a, R - 2), q(b, R - 2), 0.13)
      metal.beam(ivory, q(a, R), q(b, R - 2), 0.082)
      metal.beam(ivory, pt(a, 1.29, s * 1.54), q(a, R), 0.091)
      edge.beam(i % 2 === 0 ? 0xffe8a4 : 0xff6896, pt(a, R, s * 1.23), pt(b, R, s * 1.23), 0.12)
    }
    metal.beam(navy, pt(a, R, -1.28), pt(a, R, 1.28), 0.154)
    let cab = group(wheel, ...pt(a, R, 0)),
      m = new Batch(),
      c = hubColors[i % 4]
    m.box(c, 0, -1.98, 0, 2.42, 0.81, 2.31)
    m.box(0x34556d, 0, -1.245, 0, 2.331, 0.9, 2.24)
    m.box(c, 0, -0.699, 0, 2.57, 0.236, 2.58)
    m.box(ivory, 0, -0.524, 0, 2.35, 0.097, 2.41)
    for (let k of [-1, 1]) m.box(navy, 0, -0.27, k, 0.156, 0.62, 0.118)
    m.add(cab)
    pods.push(cab)
  }
  metal.cyl(navy, 0, 0, 0, 2.341, 3.91, 22, 'z')
  for (let s of [-1, 1]) {
    metal.cyl(red, 0, 0, 2 * s, 2.084, 0.32, 16, 'z')
    edge.cyl(0xffd279, 0, 0, 2.25 * s, 1.565, 0.236, 13, 'z')
  }
  b.box(0xbc7963, 0, 0.336, 0, 29, 0.651, 13.27)
  for (let s of [-1, 1]) {
    for (let x = -14; x < 14; x += 1.75) b.box(ivory, x, 1.1, 6.55 * s, 0.099, 1.08, 0.098)
    b.box(ivory, 0, 1.64, 6.55 * s, 28.6, 0.121, 0.122)
  }
  b.add(wheelBase)
  metal.add(wheel)
  edge.add(wheel, basic)
  buildings.push({ x, z, w: 14, d: 7, h: 2 })
  castBox(x, z, 27, 11, 2.27)
  castLine(x, z, 2, -8, 0, 1.4, 22)
}
function yacht(x, z, theta, sail, k) {
  const g = group(scene, x, 0, z),
    b = new Batch()
  const c = k % 2 ? cyan : navy
  const points = [
    [-7, 0.18, 0.67],
    [-4, 1.86, 0.48],
    [-1, 2.35, 0.47],
    [5.84, 2.24, 0.45],
    [6.85, 1.71, 0.44],
  ]
  for (let j = 1; j < points.length; j++) {
    let [a, w, y] = points[j - 1],
      [d, u, v] = points[j]
    for (let side of [-1, 1]) {
      b.quad(
        [side * w * 0.66, -0.666, a],
        [side * u * 0.66, -0.666, d],
        [side * u, v, d],
        [side * w, y, a],
        navy,
        0x387687,
      )
      b.quad([side * w, y, a], [side * u, v, d], [side * u, v + 0.495, d], [side * w, y + 0.495, a], ivory)
    }
    b.quad([-w, y + 0.492, a], [w, y + 0.492, a], [u, v + 0.493, d], [-u, v + 0.493, d], 0xd3ad7a)
  }
  b.box(ivory, 0, 1.441, 0.69, 3.341, 1.21, 4.53)
  b.box(navy, 0, 2.233, 0.87, 3.32, 0.651, 4.41)
  b.box(ivory, 0, 2.648, 0.847, 3.757, 0.32, 5.11)
  if (sail) {
    b.cyl(steel, 0, 7.41, -1.3, 0.078, 13.99, 6)
    b.tri([0, 14.384, -1.425], [0, 2.671, -6.52], [0, 3.39, -1.56], c)
    b.tri([0, 14.156, -1.1], [0, 3.24, 6.26], [0, 3.4, -1.106], ivory)
    b.tri([0.031, 4, -1.13], [0.031, 6.8, 3.62], [0.031, 3.95, 5.25], red)
  } else {
    b.box(0x466885, 0, 3.05, 1.3, 2.361, 0.75, 2.79)
    b.box(ivory, 0, 3.482, 1.36, 2.67, 0.133, 3.09)
    b.cyl(steel, 0, 4.47, 0.94, 0.05, 2.75, 6)
    b.box(ivory, 0, 5.42, 0.93, 1.41, 0.214, 0.206)
  }
  b.add(g)
  g.rotation.y = theta
  boats.push({ g, z, k })
}
function flock() {
  let b = new Batch()
  for (let i = 0; i < 12; i++) {
    let x = cos(i * 1.9) * i * 1.37,
      z = sin(i) * 3.68,
      y = sin(i * 12) * 1.77
    for (let s of [-1, 1]) {
      b.tri([x, y, z], [x + s * 0.49, y + 0.239, z - 0.113], [x + s * 0.201, y + 0.127, z + 0.22], 0x633e54)
      b.tri(
        [x + s * 0.49, y + 0.239, z - 0.113],
        [x + s * 1.08, y + 0.113, z + 0.348],
        [x + s * 0.201, y + 0.127, z + 0.22],
        0x433753,
      )
    }
  }
  birds = b.add(scene, basic)
}
function docks() {
  for (let k = 0; k < 4; k++) {
    const x = -664,
      z = 225 + k * 64,
      s = new Sector(x, z),
      b = s.base,
      d = s.detail
    for (let offset of [-1, 1]) {
      b.box(melon, x, 13, z + offset * 5.8, 2.125, 26, 1.6)
      b.beam(melon, [x - 4, 0.12, z + offset * 6], [x, 20, z + offset * 5.8], 0.83, 0.895)
      b.beam(melon, [x + 4, 0.12, z + offset * 6], [x, 20, z + offset * 5.8], 0.83, 0.895)
      b.box(melon, x - 6.15, 26.6, z + offset * 5.81, 45, 1.26, 1.75)
      b.beam(melon, [x + 5, 26.27, z + offset * 5.91], [x, 37, z + offset * 5.91], 0.785)
      b.beam(steel, [x, 37, z + offset * 5.91], [x - 25, 26.71, z + offset * 5.91], 0.17)
      b.beam(steel, [x, 37, z + offset * 5.91], [x + 12, 26.71, z + offset * 5.91], 0.17)
      d.box(navy, x - 16, 19, z + offset * 4.81, 0.103, 14, 0.13)
    }
    b.box(red, x, 26, z, 4.65, 1.34, 14.35)
    b.box(gold, x - 16, 12, z, 1.64, 1.31, 14)
    b.box(ivory, x + 11, 29, z, 4, 4, 8)
    for (let n = 0; n < 7; n++) {
      let a = x + (n % 2) * 4.2,
        h = n % 3 === 1 ? 2.95 : 1.5,
        v = z - 26 + n * 8.43
      s.extra.box(hubColors[(n + k) % 4], a, h, v, 3.62, h * 2, 7.71)
      d.box(steel, a + 1.821, h, v, 0.073, 0.093, 7.56)
      for (let j = 0; j < 9; j++)
        d.box(0x393546, a + 1.812, h, v - 3.39 + j * 0.82, 0.041, 2 * h - 0.32, 0.052)
    }
    s.publish()
  }
  const b = new Batch()
  b.box(navy, 0, 0, 0, 25, 6.75, 192)
  b.box(red, 0, 3.6, 0, 25, 1.29, 189)
  b.box(0x91a3b2, 0, 10, 74, 21, 14, 20)
  b.box(ivory, 0, 17, 73, 27, 3.5, 18)
  b.box(navy, 0, 18, 73, 27.41, 1.6, 19)
  for (let j = -77; j < 56; j += 13)
    for (let i = -2; i <= 2; i++) {
      let h = (1 + ((j + 100 + i * 3) % 3)) * 2
      b.box(hubColors[abs(j + i) % 4], i * 4.49, 4.11 + h * 0.5, j, 4.44, h, 12.64)
    }
  ship = b.add(scene)
  ship.position.set(-724, 0, 345)
}
function terraces() {
  for (const [x, z] of [
    [-360, 120],
    [-120, -120],
  ]) {
    const s = new Sector(x, z)
    const px = x === -360 ? x + 15 : x,
      pz = z === 120 ? z : z + 15
    const w = x === -360 ? 19 : 48,
      d = w === 19 ? 48 : 19
    s.extra.box(0x477648, px, 0.02, pz, w, 0.08, d, 0x649459)
    s.extra.box(0xbeb6ae, px, 0.066, pz, w === 19 ? 3 : w, 0.065, d === 19 ? 3 : d)
    for (let i = 0; i < 26; i++) {
      let a = sin(i * 2.9) * w * 0.423,
        b = cos(i * 4.13) * d * 0.403
      s.detail.cyl(0x50843e, px + a, 0.42, pz + b, 0.821, 0.788, 6, 'y', 0.53, true, 0x9ab64a)
    }
    s.publish()
  }
}
export function landmarks() {
  obsWheel()
  flock()
  docks()
  terraces()
  for (let i = 0; i < 18; i++)
    yacht(138 + ((i * 59) % 18), -468 + i * 54, 0.4 + sin(i * 36) * 1.92, i % 3 !== 0, i)
}
export function updateLandmarks(t) {
  wheelBase.visible = dist(cam.position, wheelBase.position) < 306
  wheel.rotation.z = t * 0.068
  for (let c of pods) c.rotation.z = -wheel.rotation.z
  birds.position.set(13 + sin(t * 0.062) * 70, 27 + 3 * cos(t * 0.41), 43 + 29 * sin(t * 0.17))
  birds.rotation.z = 0.09 * sin(t * 0.291)
  for (let { g, z, k } of boats) {
    g.visible = dist(cam.position, g.position) < 274
    g.position.z = z + 4.5 * sin(t * 0.083 + k)
    g.rotation.z = 0.038 * sin(1.16 * t + k)
    g.rotation.x = 0.02 * cos(1.43 * t + k)
    g.position.y = -0.419 + 0.096 * cos(t * 1.55 + k)
  }
  ship.visible = dist(cam.position, ship.position) < 457
}

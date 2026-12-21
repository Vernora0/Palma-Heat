import { T, scene, group, mesh, box, PI, TAU, sin, cos } from './base.js'
import { Batch, basic, lit } from './geo.js'
import { env, canvas, texture, shadow } from './sky.js'

const steel = 0xabadbe,
  black = 0x111321,
  white = 0xfffcdf
const shiny = new T.MeshPhongMaterial({
  vertexColors: true,
  envMap: env,
  combine: T.MixOperation,
  reflectivity: 0.16,
  specular: 0xffefdf,
  shininess: 52,
  side: T.DoubleSide,
})
const glass = new T.MeshPhongMaterial({
  color: 0x0b192c,
  envMap: env,
  combine: T.MixOperation,
  reflectivity: 0.31,
  specular: 0xffc999,
  shininess: 45,
  side: T.DoubleSide,
})
const lens = new T.MeshBasicMaterial({ color: 0xff2511, side: T.DoubleSide })
const glow = new T.MeshBasicMaterial({
  map: texture(
    canvas(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
      g.addColorStop(0, 'rgba(255,82,22,.92)')
      g.addColorStop(0.22, 'rgba(255,32,12,.44)')
      g.addColorStop(1, 'rgba(255,20,0,0)')
      c.fillStyle = g
      c.fillRect(0, 0, 64, 64)
    }),
  ),
  depthWrite: false,
  transparent: true,
  blending: T.AdditiveBlending,
})
const plateMat = new T.MeshBasicMaterial({
  map: texture(
    canvas(256, 112, (c, w, h) => {
      c.fillStyle = '#291837'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#fff3ca'
      c.fillRect(5, 5, w - 10, h - 10)
      c.fillStyle = '#d2494d'
      c.font = 'bold 20px sans-serif'
      c.textAlign = 'center'
      c.fillText('P A L M A', 128, 27)
      c.fillStyle = '#243554'
      c.font = 'bold 72px monospace'
      c.fillText('H E A T', 128, 92, 222)
      c.fillRect(11, 19, 9, 8)
      c.fillRect(236, 19, 9, 8)
    }),
  ),
})
const unitPlane = new T.PlaneGeometry()
const hub = new Batch(),
  tires = new Batch()
tires.cyl(0x10111a, 0, 0, 0, 0.379, 0.325, 24, 'x')
for (let k of [-1, 1]) {
  tires.cyl(0x22202b, 0.164 * k, 0, 0, 0.346, 0.044, 24, 'x')
  tires.cyl(0x13151f, 0.181 * k, 0, 0, 0.322, 0.016, 24, 'x')
  hub.cyl(steel, 0.195 * k, 0, 0, 0.278, 0.016, 24, 'x')
  hub.cyl(0x29283a, 0.208 * k, 0, 0, 0.241, 0.015, 22, 'x')
  hub.cyl(0x9b8892, 0.213 * k, 0, 0, 0.185, 0.007, 18, 'x')
  for (let i = 0; i < 7; i++) {
    let a = (TAU * i) / 7
    hub.beam(steel, [0.227 * k, 0, 0], [0.219 * k, 0.251 * cos(a), 0.251 * sin(a)], 0.029, 0.052)
  }
  hub.cyl(black, 0.232 * k, 0, 0, 0.066, 0.028, 12, 'x')
  hub.cyl(0xef9d38, 0.248 * k, 0, 0, 0.034, 0.014, 8, 'x')
}
const wheel = group(null)
tires.add(wheel)
hub.add(wheel, shiny)
const cache = new Map()
function shell(type) {
  const sports = type === 'sport',
    police = type === 'police',
    muscle = type === 'muscle',
    van = type === 'van',
    suv = type === 'suv',
    tall = suv || van
  const g = group(null),
    paint = new Batch(),
    trim = new Batch(),
    glassB = new Batch(),
    litB = new Batch(),
    rear = new Batch(),
    p = 0xffffff
  const H = tall ? 1.12 : sports ? 0.85 : 0.93,
    Y = tall ? 0.11 : 0
  // Cross sections from the splitter, across the wheel arches, to the tail.
  const stations = [
    [-2.37, 0.88, H - 0.28],
    [-2.24, 1.005, H - 0.17],
    [-1.75, 1.068, H - 0.04],
    [-1.4, 1.08, H],
    [-1.03, 1.04, H - 0.005],
    [-0.25, 1.016, H],
    [0.57, 1.03, H + 0.026],
    [1.15, 1.08, H + 0.044],
    [1.6, 1.092, H + 0.069],
    [2.18, 1.04, H + 0.057],
    [2.33, 0.995, H + 0.02],
  ]
  const row = ([z, w, h]) => {
    let rows = [
      [0.87, 0.195 + Y],
      [0.974, 0.26 + Y],
      [1, h - 0.14],
      [0.983, h - 0.047],
      [0.93, h],
      [0.78, h + 0.018],
      [0.52, h + 0.024],
    ]
    return [
      ...rows,
      ...rows
        .slice()
        .reverse()
        .map(([k, y]) => [-k, y]),
    ].map(([k, y]) => [k * w, y, z])
  }
  const profiles = stations.map(row)
  for (let n = 1; n < profiles.length; n++) {
    let a = profiles[n - 1],
      b = profiles[n]
    for (let j = 0; j < a.length - 1; j++) paint.quad(a[j], b[j], b[j + 1], a[j + 1], p)
  }
  for (let k of [0, profiles.length - 1]) {
    let a = profiles[k]
    for (let j = 0; j < 6; j++) paint.quad(a[j], a[j + 1], a[12 - j], a[13 - j], p)
  }
  const roofHeight = van ? 2.22 : suv ? 1.94 : sports ? 1.318 : muscle ? 1.37 : 1.49
  const cabZ = tall
    ? [-1.25, -0.72, 1.84, 2.15]
    : sports
      ? [-1.15, -0.24, 0.56, 1.43]
      : muscle
        ? [-1.12, -0.38, 0.61, 1.42]
        : [-1.32, -0.54, 0.7, 1.48]
  const [f, a, b, e] = cabZ,
    r = roofHeight,
    rw = tall ? 0.89 : 0.777,
    w = 0.933,
    v = H + 0.011
  const roof = [
    [a - 0.075, r - 0.061, rw],
    [a + 0.08, r + 0.006, rw],
    [b - 0.12, r + 0.012, rw + 0.01],
    [b + 0.055, r - 0.047, rw],
  ]
  for (let i = 1; i < roof.length; i++) {
    const A = roof[i - 1],
      B = roof[i]
    paint.quad([-A[2], A[1], A[0]], [-B[2], B[1], B[0]], [B[2], B[1], B[0]], [A[2], A[1], A[0]], p)
  }
  glassB.quad([-w, v, f], [w, v, f], [rw, r - 0.043, a], [-rw, r - 0.043, a], p)
  glassB.quad([w, v + 0.04, e], [-w, v + 0.04, e], [-rw, r - 0.026, b], [rw, r - 0.026, b], p)
  for (let s of [-1, 1]) {
    let A = [s * w, v, f],
      B = [s * rw, r - 0.046, a],
      C = [s * rw, r - 0.032, b],
      D = [s * w, v + 0.04, e]
    glassB.quad(A, B, C, D, p)
    paint.beam(p, A, B, 0.079, 0.062)
    paint.beam(p, C, D, tall ? 0.125 : 0.165, 0.094)
    paint.beam(p, B, C, 0.099, 0.095)
    paint.beam(p, [s * w, v - 0.014, f], [s * w, v + 0.021, e], 0.067, 0.068)
    if (!sports) trim.beam(black, [s * w, v + 0.02, 0.29], [s * rw, r - 0.039, 0.3], 0.066, 0.074)
    if (van) paint.quad([s * w, v + 0.02, 0.3], [s * rw, r - 0.039, 0.3], C, D, p)
    // Mirrors, door handles and sculpted rocker panels.
    trim.beam(black, [s * 0.94, H + 0.04, -0.82], [s * 1.13, H + 0.13, -0.73], 0.044)
    paint.box(p, s * 1.142, H + 0.136, -0.754, 0.235, 0.114, 0.167)
    trim.box(black, s * 1.142, H + 0.136, -0.665, 0.193, 0.087, 0.013)
    trim.box(black, s * 1.034, H - 0.102, 0.366, 0.016, 0.036, 0.199)
    trim.box(black, s * 0.965, 0.21 + Y, 0, 0.143, 0.094, 2.097)
    if (sports) {
      trim.quad(
        [s * 1.022, 0.356, 0.85],
        [s * 1.031, 0.33, 0.12],
        [s * 1.041, 0.661, 0.61],
        [s * 1.06, 0.684, 0.86],
        black,
      )
      for (let i = 0; i < 3; i++)
        paint.beam(
          p,
          [s * 1.035, 0.36 + i * 0.074, 0.18 + i * 0.12],
          [s * 1.062, 0.39 + i * 0.088, 0.91],
          0.036,
          0.028,
        )
    }
    // The wheels have separate, dark flared surrounds.
    for (let z of [-1.466, 1.493]) {
      for (let j = 0; j < 12; j++) {
        const u = ((j / 12) * 1.19 - 0.095) * PI,
          o = (((j + 1) / 12) * 1.19 - 0.095) * PI
        const pt = (a, r, x) => [s * x, 0.388 + sin(a) * r, z + cos(a) * r]
        trim.quad(pt(u, 0.409, 1.086), pt(o, 0.409, 1.086), pt(o, 0.442, 1.087), pt(u, 0.442, 1.087), black)
        paint.quad(pt(u, 0.437, 1.09), pt(o, 0.437, 1.09), pt(o, 0.457, 1.057), pt(u, 0.457, 1.057), p)
      }
    }
  }
  // Rear fascia, separate lamps and license plate.
  trim.box(black, 0, H - 0.139, 2.337, 1.975, 0.266, 0.039)
  trim.box(0x272633, 0, H - 0.145, 2.363, 0.69, 0.234, 0.038)
  for (let s of [-1, 1]) {
    if (sports || muscle) {
      for (let x of [0.525, 0.812]) {
        trim.cyl(0x671529, x * s, H - 0.134, 2.372, 0.123, 0.067, 24, 'z')
        rear.cyl(p, x * s, H - 0.134, 2.408, 0.105, 0.021, 24, 'z')
        trim.cyl(0x740e20, x * s, H - 0.134, 2.421, 0.071, 0.014, 24, 'z')
        litB.cyl(0xff7550, x * s, H - 0.134, 2.43, 0.031, 0.012, 14, 'z')
      }
    } else {
      rear.box(p, s * 0.682, H - 0.125, 2.375, 0.528, 0.145, 0.07)
      litB.box(0xffc574, s * 0.69, H - 0.172, 2.418, 0.35, 0.021, 0.025)
    }
    trim.box(black, s * 0.724, 0.36 + Y, 2.338, 0.445, 0.154, 0.072)
    for (let x of [0.625, 0.812]) {
      trim.cyl(steel, s * x, 0.346 + Y, 2.408, 0.078, 0.154, 14, 'z')
      trim.cyl(0x0b0a15, s * x, 0.346 + Y, 2.49, 0.061, 0.011, 14, 'z')
    }
    // Projector lamps and front air intakes.
    trim.box(0x29232a, s * 0.658, H - 0.295, -2.359, 0.528, 0.162, 0.066)
    litB.box(white, s * 0.66, H - 0.288, -2.399, 0.467, 0.081, 0.011)
    litB.box(0xff9c3b, s * 0.907, H - 0.295, -2.398, 0.041, 0.108, 0.014)
    trim.box(black, s * 0.71, 0.33 + Y, -2.36, 0.406, 0.107, 0.073)
  }
  trim.box(black, 0, 0.225 + Y, 2.284, 1.883, 0.112, 0.2)
  for (let i = -2; i <= 2; i++) trim.box(0x151423, i * 0.19, 0.244 + Y, 2.363, 0.032, 0.123, 0.162)
  trim.box(black, 0, 0.33 + Y, -2.366, 0.937, 0.161, 0.065)
  trim.box(black, 0, 0.203 + Y, -2.29, 1.97, 0.084, 0.271)
  if (!tall) {
    paint.box(p, 0, H + 0.062, 2.243, 2.035, 0.078, 0.203)
    if (sports) {
      for (let i = 0; i < 6; i++)
        trim.box(0x171623, 0, H + 0.108, 1.45 + i * 0.11, 1.37 - i * 0.038, 0.036, 0.065)
      for (let s of [-1, 1]) {
        paint.beam(p, [s * 0.763, r - 0.052, b], [s * 0.874, H + 0.086, 2.17], 0.139, 0.095)
        trim.box(black, s * 0.82, H + 0.114, 2.135, 0.07, 0.132, 0.161)
      }
      trim.box(black, 0, H + 0.2, 2.21, 2.14, 0.064, 0.273)
      paint.box(p, 0, H + 0.234, 2.233, 2.141, 0.044, 0.208)
    }
    if (muscle) {
      for (let s of [-1, 1]) trim.box(black, 0.264 * s, H + 0.105, 1.835, 0.292, 0.016, 0.526)
      trim.box(black, 0, H + 0.074, -1.407, 0.645, 0.077, 0.485)
    }
  } else {
    trim.box(black, 0, 1.05, 2.279, 1.925, 0.091, 0.16)
    for (let s of [-1, 1]) trim.box(black, s * 0.798, r + 0.068, 0.641, 0.052, 0.082, 2.05)
  }
  if (police) {
    for (let s of [-1, 1]) {
      trim.box(0xeeeae1, s * 1.024, 0.611, 0.013, 0.046, 0.51, 1.878)
      trim.cyl(0x132038, s * 1.067, 0.644, 0, 0.212, 0.028, 8, 'x')
      trim.cyl(0xf4c469, s * 1.09, 0.644, 0, 0.143, 0.031, 6, 'x')
    }
    trim.box(black, 0, r + 0.085, 0.094, 1.467, 0.083, 0.364)
  }
  paint.add(g, shiny).name = 'paint'
  glassB.add(g, glass)
  trim.add(g, lit)
  litB.add(g, basic)
  rear.add(g, lens).name = 'brakes'
  mesh(g, unitPlane, plateMat, 0, H - 0.14, 2.39).scale.set(0.495, 0.211, 1)
  for (let x of [-1, 1]) {
    let lamp = mesh(g, unitPlane, glow, x * 0.66, H - 0.13, 2.45)
    lamp.scale.set(0.899, 0.485, 1)
    lamp.name = 'lamp' + x
  }
  return g
}
export const specs = {
  sport: { name: 'Caldera GT', top: 52, acc: 17, turn: 1.84, grip: 8.1 },
  muscle: { name: 'Tornado V8', top: 48, acc: 18.3, turn: 1.76, grip: 6.8 },
  sedan: { name: 'Regal LS', top: 40, acc: 13.5, turn: 1.81, grip: 8.8 },
  police: { name: 'Interceptor', top: 50, acc: 17.5, turn: 1.9, grip: 8.5 },
  suv: { name: 'Mojave 4x4', top: 39, acc: 13.1, turn: 1.68, grip: 8.4 },
  van: { name: 'Viento XL', top: 34, acc: 10.8, turn: 1.63, grip: 7.2 },
}
export function makeCar(color, type = 'sport') {
  let root = group(scene)
  if (!cache.has(type)) cache.set(type, shell(type))
  const body = cache.get(type).clone()
  root.add(body)
  const paint = body.getObjectByName('paint')
  paint.material = shiny.clone()
  paint.material.color.set(color)
  const brakes = body.getObjectByName('brakes')
  brakes.material = lens.clone()
  const lamps = [body.getObjectByName('lamp-1'), body.getObjectByName('lamp1')]
  const wheels = []
  for (let x of [-1, 1])
    for (let z of [-1.466, 1.493]) {
      const axle = group(root, x * 0.953, 0.384, z),
        rim = wheel.clone()
      axle.add(rim)
      wheels.push(axle)
    }
  const strobes = []
  if (type === 'police')
    for (let s of [-1, 1]) {
      const light = box(
        body,
        new T.MeshBasicMaterial({ color: s > 0 ? 0x217bff : 0xff1533 }),
        s * 0.36,
        1.666,
        0.09,
        0.692,
        0.123,
        0.334,
      )
      strobes.push(light)
    }
  const blob = shadow(root, 4.12, 7.95)
  root.userData = { paint, body, wheels, lamps, brakes, strobes, blob }
  return root
}

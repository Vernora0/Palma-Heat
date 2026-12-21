import {
  T,
  scene,
  cam,
  group,
  mesh,
  PI,
  TAU,
  sin,
  cos,
  min,
  max,
  damp,
  abs,
  dist,
  rand,
  round,
  quality,
  clamp,
  hypot,
  atan2,
  delta,
} from './base.js'
import { Batch, shade } from './geo.js'
import { shadow, texture, canvas } from './sky.js'
import { collide } from './world.js'
import { isWater } from './nav.js'
const white = 0xf8ecd9,
  ink = 0x171522,
  leather = 0x292536,
  gold = 0xefad4e
const tones = [0xab603d, 0xc88459, 0x76412e, 0xe0a579, 0xd69168, 0x925034, 0xeab08b]
const shirts = [0x72ebbe, 0xff7559, 0xffdb51, 0xe84983, 0x52e0f0, 0xede9de, 0x526ad8, 0x374561]
const pants = [0x23223b, 0x37577a, 0x4b93b0, 0xe4c6a2, 0x424466, 0x242539, 0x3c4d6c]
const hair = [0x231c26, 0x3c2833, 0x341d22, 0x7b3a26, 0xe5b675, 0x271d2a]
function tube(b, color, rows, n = 8, centerX = 0) {
  let pt = (a, i) => [
    centerX + a[1] * cos((TAU * (i + 0.5)) / n),
    a[0],
    (a[3] || 0) - a[2] * sin((TAU * (i + 0.5)) / n),
  ]
  for (let k = 0; k < n; k++) {
    for (let i = 1; i < rows.length; i++) {
      const A = rows[i - 1],
        B = rows[i]
      b.quad(pt(A, k), pt(A, k + 1), pt(B, k + 1), pt(B, k), A[4] || color, B[4] || color)
    }
    let r = rows.at(-1),
      a = rows[0]
    b.tri(pt(r, k), pt(r, k + 1), [centerX, r[0], r[3] || 0], r[4] || color)
    b.tri(pt(a, k + 1), pt(a, k), [centerX, a[0], a[3] || 0], a[4] || color)
  }
}
function bean(b, c, x, y, z, w, h, d) {
  tube(
    b,
    c,
    [
      [y - h * 0.5, w * 0.54, d * 0.54, z],
      [y - h * 0.2, w, d, z],
      [y + h * 0.26, w * 0.96, d * 0.96, z],
      [y + h * 0.5, w * 0.43, d * 0.44, z],
    ],
    7,
    x,
  )
}
function emblem() {
  const t = texture(
    canvas(256, 256, (c, w, h) => {
      c.beginPath()
      c.arc(128, 121, 104, 0, TAU)
      c.clip()
      let g = c.createLinearGradient(0, 19, 0, 217)
      g.addColorStop(0, '#ffe693')
      g.addColorStop(0.5, '#ff8166')
      g.addColorStop(0.95, '#ee4683')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 10; i++) c.clearRect(0, 103 + i * 14, w, i * 0.64 + 1)
      c.fillStyle = '#19253e'
      c.beginPath()
      c.moveTo(56, 242)
      c.quadraticCurveTo(123, 112, 93, 73)
      c.quadraticCurveTo(140, 105, 95, 242)
      c.fill()
      c.save()
      c.translate(97, 79)
      for (let i = 0; i < 9; i++) {
        c.rotate(TAU / 9)
        c.beginPath()
        c.moveTo(0, 0)
        c.quadraticCurveTo(14, -51, 71, -17)
        c.quadraticCurveTo(38, -30, 0, 0)
        c.fill()
      }
      c.restore()
      c.font = '400 78px Script,cursive'
      c.fillStyle = '#fff5d2'
      c.strokeStyle = '#132f46'
      c.lineWidth = 10
      c.textAlign = 'center'
      c.strokeText('Palma', 128, 168)
      c.fillText('Palma', 128, 168)
    }),
  )
  return new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3, depthWrite: false })
}
export function makePerson(hero = true, idx = 0) {
  const look = idx % 7,
    slim = !hero && idx % 2
  const skin = hero ? 0xae694a : tones[look],
    shirt = hero ? 0x20a4a2 : shirts[(idx * 3) % 8],
    bottom = hero ? 0x252437 : pants[(idx * 4) % 7],
    locks = hero ? 0x281d27 : hair[idx % 6]
  const root = group(hero ? scene : null),
    hip = group(root, 0, 0.938, 0),
    body = group(hip),
    head = group(body, 0, 0.607, -0.025)
  const b = new Batch(),
    skull = new Batch()
  tube(b, bottom, [
    [-0.101, 0.175, 0.119],
    [0.018, 0.211, 0.138],
    [0.101, 0.193, 0.112],
  ])
  tube(b, leather, [
    [0.078, 0.21, 0.139],
    [0.132, 0.21, 0.133],
  ])
  tube(b, skin, [
    [0.49, 0.09, 0.093],
    [0.696, 0.077, 0.084, -0.029],
  ])
  let wide = slim ? 0.208 : 0.26
  tube(
    b,
    shirt,
    [
      [0.022, 0.231, 0.146, 0, shade(shirt, 0.63)],
      [0.119, 0.22, 0.142],
      [0.203, slim ? 0.151 : 0.206, 0.134],
      [0.416, wide, 0.158, -0.01],
      [0.492, wide + 0.012, 0.127],
      [0.546, 0.125, 0.09],
    ],
    8,
  )
  if (hero) {
    b.tri([0, 0.246, -0.15], [-0.106, 0.521, -0.124], [0.106, 0.521, -0.124], white)
    b.tri([0, 0.28, -0.161], [-0.134, 0.549, -0.106], [-0.151, 0.42, -0.151], 0x67d6bc)
    b.tri([0, 0.28, -0.161], [0.134, 0.549, -0.106], [0.151, 0.42, -0.151], 0x67d6bc)
    for (let s of [-1, 1]) {
      b.beam(gold, [0, 0.333, -0.177], [s * 0.103, 0.548, -0.128], 0.009)
      b.box(0x1b2034, s * 0.19, 0.042, 0, 0.092, 0.096, 0.212)
      b.box(0x36cabb, s * 0.152, 0.087, 0.104, 0.088, 0.023, 0.045)
    }
    b.cyl(gold, 0, 0.323, -0.176, 0.023, 0.009, 7, 'z')
    let logo = mesh(body, new T.PlaneGeometry(0.331, 0.33), emblem(), 0, 0.317, 0.147)
    logo.rotation.x = 0.003
  }
  b.add(body)
  tube(
    skull,
    skin,
    [
      [-0.048, 0.068, 0.08, -0.038],
      [0.012, 0.105, 0.111, -0.023],
      [0.111, 0.122, 0.131, -0.01],
      [0.205, 0.119, 0.127],
      [0.255, 0.081, 0.087],
    ],
    hero ? 10 : 7,
  )
  tube(
    skull,
    locks,
    [
      [0.147, 0.127, 0.14, 0.004],
      [0.214, 0.134, 0.151],
      [0.263, 0.118, 0.128],
      [0.287, 0.068, 0.076],
    ],
    8,
  )
  skull.box(locks, 0, 0.119, 0.093, 0.182, 0.125, 0.063)
  if (hero) {
    for (let n = 0; n < 11; n++) {
      const a = (n * TAU) / 11
      bean(skull, locks, 0.089 * cos(a), 0.229 + 0.024 * sin(a * 5), 0.095 * sin(a), 0.067, 0.119, 0.073)
    }
    bean(skull, 0x342332, 0, 0.274, -0.017, 0.114, 0.105, 0.13)
    tube(
      skull,
      0x553034,
      [
        [-0.055, 0.067, 0.075, -0.046],
        [-0.016, 0.092, 0.104, -0.04],
        [0.008, 0.108, 0.112, -0.028],
      ],
      8,
    )
    skull.box(skin, 0, 0.059, -0.147, 0.034, 0.057, 0.042)
    skull.box(ink, 0, 0.113, -0.144, 0.21, 0.016, 0.021)
    for (let s of [-1, 1]) {
      skull.box(ink, s * 0.061, 0.097, -0.142, 0.098, 0.055, 0.028)
      skull.box(0x5c7995, s * 0.061, 0.104, -0.158, 0.078, 0.018, 0.006)
      skull.beam(gold, [s * 0.108, 0.11, -0.14], [s * 0.123, 0.106, 0.025], 0.01)
      skull.box(skin, s * 0.115, 0.084, 0.004, 0.034, 0.064, 0.046)
      skull.cyl(gold, s * 0.133, 0.052, 0.002, 0.014, 0.009, 6, 'x')
    }
  } else if (slim) {
    bean(skull, locks, 0, 0.206, 0.114, 0.137, 0.272, 0.11)
  }
  skull.add(head)
  let arms = [],
    legs = [],
    hands = []
  for (let s of [-1, 1]) {
    const shoulder = group(body, s * (wide - 0.009), 0.45, 0),
      elbow = group(shoulder, 0, -0.289, 0)
    const upper = group(hip, s * 0.107, -0.019, 0),
      lower = group(upper, 0, -0.424, 0),
      foot = group(lower, 0, -0.404, 0)
    let a = new Batch(),
      fore = new Batch(),
      thigh = new Batch(),
      shin = new Batch(),
      shoe = new Batch()
    tube(
      a,
      skin,
      [
        [-0.31, 0.059, 0.057],
        [-0.18, 0.073, 0.071],
        [0.01, 0.065, 0.068],
      ],
      7,
    )
    tube(
      a,
      shirt,
      [
        [-0.164, 0.086, 0.093],
        [-0.124, 0.088, 0.098],
        [0.003, 0.097, 0.098],
        [0.068, 0.063, 0.066],
      ],
      7,
    )
    if (hero)
      tube(
        a,
        0x72dcc6,
        [
          [-0.165, 0.09, 0.096],
          [-0.142, 0.092, 0.102],
        ],
        7,
      )
    a.add(shoulder)
    tube(
      fore,
      skin,
      [
        [-0.262, 0.041, 0.044],
        [-0.1, 0.064, 0.061],
        [-0.044, 0.061, 0.065],
        [0.018, 0.053, 0.058],
      ],
      7,
    )
    bean(fore, skin, 0, -0.289, -0.008, 0.047, 0.134, 0.057)
    if (hero) {
      tube(
        fore,
        s < 0 ? gold : leather,
        [
          [-0.234, 0.053, 0.049],
          [-0.197, 0.052, 0.056],
        ],
        7,
      )
      fore.box(gold, 0.049 * s, -0.206, 0, 0.028, 0.052, 0.049)
    }
    fore.add(elbow)
    tube(
      thigh,
      bottom,
      [
        [-0.453, 0.087, 0.086],
        [-0.226, 0.105, 0.12],
        [-0.066, 0.118, 0.131],
        [0.043, 0.102, 0.114],
      ],
      7,
    )
    if (hero) thigh.box(0x333046, s * 0.084, -0.212, 0.012, 0.045, 0.149, 0.139)
    thigh.add(upper)
    tube(
      shin,
      bottom,
      [
        [-0.394, 0.064, 0.078],
        [-0.33, 0.067, 0.08],
        [-0.147, 0.079, 0.093, 0.019],
        [0.014, 0.086, 0.083],
      ],
      7,
    )
    shin.add(lower)
    shoe.box(white, 0, -0.061, -0.048, 0.14, 0.052, 0.265)
    tube(
      shoe,
      hero ? 0xf9ece0 : white,
      [
        [-0.055, 0.074, 0.145, -0.048],
        [0.011, 0.073, 0.139, -0.042],
        [0.054, 0.066, 0.078, 0.01],
      ],
      7,
    )
    if (hero) {
      shoe.box(0xe75052, 0, 0.026, 0.081, 0.088, 0.049, 0.022)
      shoe.box(0xde453a, s * 0.069, -0.003, -0.055, 0.011, 0.021, 0.113)
    }
    shoe.add(foot)
    arms.push([shoulder, elbow])
    legs.push([upper, lower, foot])
    hands.push(elbow)
  }
  const blob = shadow(root, 1.28, 1.34)
  root.userData = { hip, body, head, arms, legs, hands, blob }
  return root
}
export function pose(root, p, phase, t, hero = false) {
  root.position.set(p.x, p.y || 0, p.z)
  root.rotation.y = -p.a
  const { hip, body, head, arms, legs, blob } = root.userData
  const k = clamp(abs(p.v) / 4.9, 0, 1),
    run = clamp((abs(p.v) - 3) / 5, 0, 1),
    air = p.y > 0.055
  hip.position.y = 0.943 - 0.032 * k + 0.048 * k * sin(phase * 2 + 1)
  hip.rotation.y = cos(phase) * 0.139 * k
  body.rotation.x = -0.06 - run * 0.216 + (1 - k) * sin(t * 2.6) * 0.022
  body.rotation.y = -cos(phase) * 0.3 * k
  body.rotation.z = 0.031 * sin(phase) * k
  head.rotation.y = (1 - k) * 0.21 * sin(t * 0.81) + 0.131 * cos(phase) * k
  head.rotation.x = 0.032 + run * 0.143
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      q = phase + PI * i
    let [a, b] = arms[i],
      [th, sh, shoe] = legs[i]
    a.rotation.x = -0.155 - sin(q) * k * (0.59 + run * 0.2)
    a.rotation.z = s * (0.124 + run * 0.076 + (air ? 0.62 : 0))
    b.rotation.x = 0.31 + k * 0.264 + run * 0.624
    th.rotation.x = 0.051 + k * (0.16 + sin(q) * (0.62 + 0.235 * run))
    sh.rotation.x = -0.11 - k * (0.146 + max(0, cos(q)) * (0.65 + 0.541 * run))
    shoe.rotation.x = -0.34 * (th.rotation.x + sh.rotation.x)
    if (air) {
      th.rotation.x = i ? 0.91 : -0.27
      sh.rotation.x = i ? -1.1 : -0.568
    }
    if (hero && p.attack > 0 && i) {
      a.rotation.x = 1.32 + p.attack * 0.86
      a.rotation.z = -0.2
      b.rotation.x = 0.333
    }
  }
  if (p.swim) {
    body.rotation.x = -0.77
    head.rotation.x = 0.77
    for (let i = 0; i < 2; i++) {
      arms[i][0].rotation.x = (phase * 0.81 + PI * i) % TAU
      legs[i][0].rotation.x = 0.31 * sin(phase + PI * i) - 0.76
    }
  }
  blob.visible = !p.swim
  blob.position.y = 0.034 - (p.y || 0)
}

const crowds = [],
  supply = [],
  supplyLow = []
export function populate(g) {
  let seq = 0
  for (let x = -8; x <= 0; x++)
    for (let z = -6; z < 6; z++) {
      let n = (x === 0 ? 8 : 2) + round(rand() * 2)
      for (let i = 0; i < n; i++) {
        let side = i % 2 ? 1 : -1,
          k = side * (x === 0 && side === 1 ? 12.6 + rand() * 1.6 : 10.57 + rand() * 0.79)
        let x0 = 80 * x + k,
          t = 12 + rand() * 55
        if (x === 0 && i === 2) x0 = 24
        let a = rand() < 0.5 ? 0 : PI
        crowds.push({
          x: x0,
          z: z * 80 + t,
          y: 0,
          v: 0.97 + rand() * 0.925,
          baseX: x0,
          baseZ: z * 80,
          a,
          dir: a,
          phase: rand() * TAU,
          fear: 0,
          index: seq++ % 12,
        })
      }
    }
  g.people = crowds
}
function pedestrian(i) {
  const r = group(null),
    b = new Batch(),
    v = tones[i % 7],
    pantsColor = pants[(i * 4) % 7]
  b.box(shirts[(i * 3) % 8], 0, 1.219, 0, 0.445, 0.513, 0.267)
  b.box(v, 0, 1.633, -0.02, 0.23, 0.32, 0.247)
  b.box(hair[i % 6], 0, 1.765, 0.007, 0.26, 0.149, 0.258)
  b.box(pantsColor, 0, 0.856, 0, 0.392, 0.218, 0.26)
  for (let s of [-1, 1]) {
    b.beam(v, [s * 0.243, 1.38, 0], [s * 0.259, 0.899, 0.177 * s], 0.129, 0.134)
    b.beam(pantsColor, [s * 0.105, 0.883, 0], [s * 0.108, 0.064, -s * 0.176], 0.161, 0.167)
    b.box(white, s * 0.102, 0.071, -s * 0.175 - 0.042, 0.16, 0.11, 0.262)
  }
  b.add(r)
  return r
}
export function updatePeople(g, dt) {
  const p = g.player
  if (!g.car) {
    p.phase = (p.phase || 0) + dt * (3 + abs(p.v) * 1.58)
    p.attack = max(0, (p.attack || 0) - dt)
  }
  for (let h of crowds) {
    if (abs(h.x - p.x) > 125 || abs(h.z - p.z) > 125) continue
    let d = dist(h, p)
    h.fear = max(0, h.fear - dt)
    if ((g.car && d < 7.7 && abs(p.v) > 4) || (g.honk > 0 && d < 14) || (g.pulse > 0 && d < 16)) {
      h.fear = 2.58
      h.dir = atan2(h.x - p.x, p.z - h.z)
    }
    if (h.fear <= 0) {
      if (h.z - h.baseZ < 11.4) h.dir = PI
      if (h.z - h.baseZ > 68.6) h.dir = 0
      if (abs(h.baseX - h.x) > 0.38) h.dir = atan2(h.baseX - h.x, h.dir === 0 ? 2 : -2)
      else h.dir = h.z - h.baseZ < 11.4 ? PI : h.z - h.baseZ > 68.6 ? 0 : cos(h.dir) > 0 ? 0 : PI
    }
    h.v = damp(h.v, h.fear > 0 ? 5.7 : 1.2 + (h.index % 5) * 0.145, 5, dt)
    h.a += delta(h.a, h.dir) * min(dt * 7, 1)
    h.phase += dt * (3.48 + abs(h.v) * 1.58)
    let ox = h.x,
      oz = h.z
    h.x += sin(h.a) * dt * h.v
    h.z -= cos(h.a) * dt * h.v
    if ((h.fear > 0 && collide(h, 0.32)) || isWater(h)) {
      h.x = ox
      h.z = oz
      h.dir += PI * 0.53
    }
    if (d < 1.92 && g.car) {
      let side = (h.x - p.x) * cos(p.a) + (h.z - p.z) * sin(p.a) > 0 ? 1 : -1
      h.x += cos(p.a) * side * dt * 10
      h.z += sin(p.a) * side * dt * 10
      if (abs(p.v) > 8 && g.incident <= 0) g.wanted(1)
    }
  }
}
export function renderPeople(g) {
  const hero = g.heroMesh
  hero.visible = !g.car
  if (!g.car) pose(hero, g.hero, g.hero.phase || 0, g.time, true)
  let fx = sin(g.camYaw),
    fz = -cos(g.camYaw)
  for (let h of crowds) {
    let x = h.x - cam.position.x,
      z = h.z - cam.position.z,
      d = hypot(x, z)
    const show = d < (quality === 0 ? 66 : 114) && x * fx + z * fz > d * 0.3 - 3
    const hi = d < (quality === 0 ? 9.5 : 21)
    if (h.mesh && (!show || h.hi !== hi)) {
      h.mesh.visible = false
      let pool = h.hi ? supply : supplyLow
      ;(pool[h.index] ??= []).push(h.mesh)
      h.mesh = null
    }
    if (!show) continue
    if (!h.mesh) {
      const r =
        (hi ? supply : supplyLow)[h.index]?.pop() || (hi ? makePerson(false, h.index) : pedestrian(h.index))
      h.mesh = r
      h.hi = hi
      r.visible = true
      if (!r.parent) scene.add(r)
      r.scale.setScalar(0.91 + (h.index % 6) * 0.029)
    }
    if (hi) pose(h.mesh, h, h.phase, g.time)
    else {
      h.mesh.position.set(h.x, abs(sin(h.phase)) * 0.062, h.z)
      h.mesh.rotation.y = -h.a
      h.mesh.rotation.z = 0.046 * sin(h.phase)
    }
  }
}

import { T, scene, cam, group, PI, sin, cos, max, min, abs, clamp, damp, dist } from './base.js'
import { texture, canvas } from './sky.js'
import { Batch, basic } from './geo.js'
import { castBox } from './ground.js'
const ivory = 0xfef4dc,
  ink = 0x191d33,
  steel = 0x8d909d,
  wood = 0xca815a
const dockZ = [-398, -189, 4, 204, 391]
const paint = [0xff4c37, 0x01a4be, 0xf99c22, 0xea3958, 0xff8649]
let trail,
  trailMat,
  plane = new T.PlaneGeometry(),
  wake = [],
  elapsed = 0
function speedboat(x, z, a, color) {
  const root = group(scene),
    b = new Batch()
  let hull = [
    [-4.35, 0.18, 1.51],
    [-3.12, 0.896, 1.178],
    [-1.22, 1.157, 1.04],
    [0.366, 1.242, 0.962],
    [2.854, 1.248, 0.86],
    [3.38, 1.08, 0.752],
  ]
  for (let j = 1; j < hull.length; j++) {
    let [z0, w, h] = hull[j - 1],
      [z1, w1, h1] = hull[j]
    for (let s of [-1, 1]) {
      const q = (m, r, y) => (m ? [w1 * s * r, h1 * y, z1] : [w * s * r, h * y, z0])
      for (let [y, Y, k, K, c] of [
        [-0.34, 0.314, 0.55, 0.884, ink],
        [0.314, 0.49, 0.884, 0.946, color],
        [0.49, 0.62, 0.946, 0.964, ivory],
        [0.62, 0.875, 0.964, 1, color],
        [0.875, 0.989, 1, 1, ink],
        [0.989, 1.034, 1, 0.923, ivory],
        [1.034, 1.046, 0.923, 0.83, color],
      ]) {
        b.quad(q(0, k, y), q(1, k, y), q(1, K, Y), q(0, K, Y), c)
      }
      if (j < 3 || j > 3) {
        b.quad(q(0, 0.83, 1.046), q(1, 0.83, 1.046), q(1, 0, 1.103), q(0, 0, 1.103), ivory)
        b.quad(q(0, 0.46, 1.085), q(1, 0.46, 1.085), q(1, 0.23, 1.105), q(0, 0.23, 1.105), color)
      }
    }
  }
  b.box(ink, 0, 0.484, 0, 1.95, 0.466, 3.985)
  b.box(ivory, 0, 0.534, 3.323, 2.073, 0.456, 0.179)
  b.box(ink, 0, 0.113, 3.328, 1.855, 0.469, 0.195)
  for (let s of [-1, 1]) {
    b.box(ink, s * 0.47, 0.744, 3.602, 0.636, 0.852, 0.704)
    b.box(steel, s * 0.47, 1.158, 3.603, 0.591, 0.095, 0.648)
    b.box(color, s * 0.47, 0.939, 3.983, 0.64, 0.081, 0.021)
    b.box(ink, s * 0.47, 0.245, 3.843, 0.25, 0.637, 0.255)
    b.box(0xf1d3b5, s * 0.511, 1.028, 0.641, 0.682, 0.882, 0.24)
    b.box(ivory, s * 0.511, 1.337, 0.64, 0.454, 0.351, 0.251)
    b.box(color, s * 0.511, 1.022, 0.775, 0.485, 0.48, 0.019)
    b.box(ivory, s * 0.509, 0.918, 0.129, 0.68, 0.128, 0.877)
    b.box(0xc1c9cd, s * 0.47, 1.153, 1.661, 0.684, 0.213, 0.978)
    for (let j = 0; j < 5; j++) b.box(ink, s * 0.47, 1.273, 1.36 + 0.15 * j, 0.529, 0.039, 0.056)
    b.beam(steel, [s * 0.99, 1.134, -1.38], [s * 0.927, 1.541, -0.758], 0.044)
  }
  b.quad(
    [-1.013, 1.05, -1.32],
    [1.013, 1.05, -1.32],
    [0.926, 1.52, -0.762],
    [-0.926, 1.52, -0.762],
    0x286689,
    0x3688a9,
  )
  b.beam(ink, [-0.93, 1.526, -0.764], [0.93, 1.526, -0.764], 0.049)
  b.box(ink, 0, 1.026, -0.93, 1.89, 0.28, 0.522)
  const person = group(root, -0.48, 0, 0.185),
    d = new Batch()
  d.cyl(0x20aaa6, 0, 1.361, 0, 0.225, 0.527, 8, 'y', 0.255)
  d.cyl(0xbd764a, 0, 1.756, -0.04, 0.126, 0.297, 8)
  d.cyl(0x221827, 0, 1.866, -0.04, 0.151, 0.181, 9)
  for (let s of [-1, 1]) d.beam(0xba7857, [s * 0.199, 1.522, 0], [s * 0.183, 1.341, -0.43], 0.11, 0.114)
  d.add(person)
  b.add(root)
  return {
    boat: true,
    type: 'boat',
    x,
    z,
    a,
    paint: color,
    model: root,
    driverMesh: person,
    v: 0,
    y: -0.514,
    roll: 0,
    pitch: 0,
    turn: 0,
    side: 0,
    hp: 100,
    spec: { name: 'Marea 27', top: 39 },
  }
}
export function setupMarina(g) {
  const b = new Batch(),
    light = new Batch()
  for (let z of dockZ) {
    for (let j = 0; j < 14; j++) {
      b.box(j % 2 === 0 ? wood : 0xb37752, 51.111 + j * 0.472, 0.106, z, 0.451, 0.245, 3.21)
    }
    for (let s of [-1, 1])
      for (let x of [51.1, 54.149, 57.225]) {
        b.cyl(0x7e4a3d, x, 0.111, z + 1.57 * s, 0.122, 1.7, 6)
        b.cyl(ivory, x, 0.86, z + 1.57 * s, 0.136, 0.189, 6)
      }
    b.cyl(ink, 52, 1.621, z - 1.62, 0.065, 3.195, 6)
    b.tri([52, 3.27, z - 1.62], [52, 2.25, z - 1.62], [52.51, 2.723, z - 3.59], 0x44f9d5)
    b.tri([52, 3.27, z - 1.62], [52, 2.25, z - 1.62], [50.184, 2.723, z - 1.86], 0xff9533)
    castBox(53, z, 6.54, 3.28, 0.49)
  }
  g.boats = dockZ.map((z, i) => speedboat(60, z, z < 0 ? PI : 0, paint[i]))
  const limit = (x, z) => {
    b.cyl(0xff7539, x, 0.117, z, 0.648, 1.331, 9, 'y', 0.271)
    light.cyl(ivory, x, 0.26, z, 0.462, 0.173, 9, 'y', 0.432)
    light.cyl(0xffc937, x, 0.86, z, 0.138, 0.173, 7)
  }
  for (let z = -498; z <= 499; z += 24) limit(159, z)
  for (let x = 61; x < 160; x += 12) {
    limit(x, -498)
    limit(x, 498)
  }
  b.add(scene)
  light.add(scene, basic)
  const tex = texture(
    canvas(128, 128, (c, w, h) => {
      let r = c.createRadialGradient(64, 64, 5, 64, 64, 62)
      r.addColorStop(0, '#e8feff')
      r.addColorStop(0.4, '#bdf9ffc0')
      r.addColorStop(1, '#eaffff00')
      c.fillStyle = r
      c.fillRect(0, 0, w, h)
    }),
  )
  trailMat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.68 })
  trail = new T.InstancedMesh(plane, trailMat, 160)
  trail.count = 0
  trail.frustumCulled = false
  scene.add(trail)
}
export function nearbyBoat(g) {
  let r = null,
    d = 5.5
  if (g.car) return null
  for (const o of g.boats) {
    let d1 = dist(o, g.hero)
    if (d1 < d) {
      d = d1
      r = o
    }
  }
  return r
}
export function tryBoat(g) {
  const c = g.car,
    h = g.hero
  if (c?.boat) {
    c.v = 0
    c.roll = 0
    c.boost = false
    c.turn = 0
    g.car = null
    h.x = max(54.33, c.x - 3.54)
    h.z = c.z
    h.a = -PI / 2
    h.y = h.vy = 0
    h.swim = h.x >= 56
    if (h.swim) h.y = -1.873
    g.camYaw = -PI / 2
    g.orbit = 0
    g.sound('door')
    return true
  }
  let b = nearbyBoat(g)
  if (!b) return false
  g.car = b
  h.swim = false
  g.camYaw = b.a
  g.orbit = 0
  g.pitch = 0
  g.shake = 0.129
  g.note('Marea 27', 'Boost across the bay')
  g.sound('door')
  return true
}
export function driveBoat(g, dt) {
  const c = g.car,
    { turn, acc, hand, shift } = g.input
  c.boost = !!(shift && acc > 0 && g.nitro > 0 && !g.cooldown)
  g.nitro = clamp(g.nitro + (c.boost ? -25 : 9) * dt, 0, 100)
  if (g.nitro === 0) g.cooldown = true
  if (g.nitro > 24) g.cooldown = false
  c.brake = hand || c.v * acc < 0
  c.v += dt * acc * (c.brake ? 27 : c.boost ? 23 : 14.5)
  c.v *= Math.exp(-dt * (hand ? 2.49 : acc ? 0.208 : 0.69))
  c.v = clamp(c.v, -11, c.boost ? 52 : 39)
  c.turn = damp(c.turn, turn, 7, dt)
  let angle = c.turn * clamp(c.v * 0.35, -1, 1) * dt * (1.65 - min(0.48, abs(c.v) * 0.011))
  c.a += angle
  c.side = (c.side - c.v * angle) * Math.exp(-4.59 * dt)
  c.x += (sin(c.a) * c.v + cos(c.a) * c.side) * dt
  c.z += (sin(c.a) * c.side - cos(c.a) * c.v) * dt
  c.roll = damp(c.roll, c.turn * clamp(c.v * 0.013, -0.156, 0.254), 6, dt)
  c.pitch = 0.012 + 0.069 * min(1, c.v * 0.1) + 0.034 * sin(g.time * 5.3)
  let x = clamp(c.x, 58.8, 158),
    z = clamp(c.z, -496, 496)
  if (x !== c.x || z !== c.z) {
    if (abs(c.v) > 5) {
      g.shake = 0.17
      if (x < 60) g.note('At the beach', g.mobile ? 'Tap Exit to go ashore' : 'F to go ashore', 1.5)
      else g.note('Open sea', 'Turn back to the bay', 1.36)
    }
    c.v *= -0.216
    c.side = 0
    c.x = x
    c.z = z
  }
}
const obj = new T.Object3D()
function froth(x, z, w, d, a, i) {
  obj.rotation.order = 'YXZ'
  obj.rotation.set(-PI / 2, -a, 0)
  obj.position.set(x, -0.426, z)
  obj.scale.set(w, d, 1)
  obj.updateMatrix()
  trail.setMatrixAt(i, obj.matrix)
}
export function renderMarina(g, dt) {
  let n = 0
  for (let o of g.boats) {
    const m = o.model
    m.visible = dist(cam.position, o) < 204
    if (!m.visible) continue
    o.y = -0.498 + 0.045 * sin(g.time * 3 + o.z * 0.027)
    m.position.set(o.x, o.y, o.z)
    m.rotation.order = 'YXZ'
    m.rotation.set(o.pitch + 0.012 * cos(g.time * 1.89), -o.a, o.roll + 0.018 * sin(g.time * 2.34))
    o.driverMesh.visible = g.car === o
  }
  let c = g.car?.boat ? g.car : !g.car && g.hero.swim ? g.hero : null
  elapsed -= dt
  if (c && abs(c.v) > 1 && elapsed <= 0) {
    let r = c.boat ? 1 : 0.28
    wake.push({ x: c.x - sin(c.a) * r * 2, z: c.z + cos(c.a) * r * 2, a: c.a, t: 0, r })
    elapsed = 0.032
  }
  for (let i = wake.length - 1; i >= 0; i--) {
    const w = wake[i]
    w.t += dt
    if (w.t > 1.8 || n > 155) {
      wake.splice(i, 1)
      continue
    }
    for (let s of [-1, 1]) {
      const k = (1 + w.t * 2.74) * s * w.r
      froth(
        w.x + cos(w.a) * k,
        w.z + sin(w.a) * k,
        (1.81 + 0.44 * w.t) * w.r * (1 - w.t / 1.8),
        4.7 * w.r,
        w.a - 0.275 * s,
        n++,
      )
    }
  }
  trail.count = n
  trail.instanceMatrix.needsUpdate = true
}

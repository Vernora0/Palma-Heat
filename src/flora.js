import { T, scene, rand, pick, PI, TAU, cos, sin, max, abs, hypot } from './base.js'
import { Batch, staticMat, shade } from './geo.js'
import { castPalm } from './ground.js'

function palmShape(near) {
  const b = new Batch()
  const cx = (t) => 0.7 * t * t + 0.124 * sin(4 * t),
    cz = (t) => 0.37 * t * t
  const steps = near ? 14 : 3,
    N = near ? 7 : 4
  const point = (t, j, k = 1) => [
    cx(t) + (0.15 + 0.121 * (1 - t) ** 3) * k * cos((j * TAU) / N),
    9 * t,
    cz(t) + (0.153 + 0.118 * (1 - t) ** 3) * k * sin((j * TAU) / N),
  ]
  for (let i = 0; i < steps; i++) {
    let t = i / steps,
      t1 = (i + 1) / steps,
      c = pick([0x926854, 0x8e6253, 0x855853, 0x97715a])
    for (let j = 0; j < N; j++) {
      const a = point(t, j),
        u = point(t, j + 1),
        v = point(t1, j + 1, 1.12),
        w = point(t1, j, 1.12)
      b.quad(a, u, v, w, c, 0x59414a)
      if (near && i > 11)
        b.quad(point(t, j), point(t, j + 1), point(t1, j + 1, 1.52), point(t1, j, 1.52), 0x593b34, 0x43382e)
    }
  }
  const fronds = near ? 14 : 10
  for (let i = 0; i < fronds; i++) {
    let a = 2.4 * i,
      dx = cos(a),
      dz = sin(a),
      u = i / fronds
    const l = (3.3 + rand() * 1.2) * (1 - max(0, u - 0.66) * 1.51),
      h = 1.47 + u * 2.69,
      k = 3.57 - u * 1.91
    const green = pick([0x2d7554, 0x246752, 0x396e4c, 0x55824b, 0x2d6950, 0x3e8050])
    const base = shade(green, 0.37 + u * 0.54),
      tip = shade(green, 0.89 + u * 0.8)
    const q = (t, s = 0) => [
      cx(1) + l * dx * t - dz * s,
      8.97 + h * t - k * t * t - 0.45 * abs(s),
      cz(1) + l * dz * t + dx * s,
    ]
    if (!near) {
      b.tri(q(0), q(0.5, 0.68), q(0.53), base, green)
      b.tri(q(0), q(0.5, -0.68), q(0.53), base, green)
      b.tri(q(0.53), q(0.5, 0.68), q(1), green, tip)
      b.tri(q(0.53), q(0.5, -0.68), q(1), green, tip)
      continue
    }
    for (let n = 0; n < 7; n++) {
      const t = n / 7,
        t1 = (n + 1) / 7
      let c = base.clone().lerp(tip, t)
      let W = (t) => 0.035 + 0.58 * sin(PI * t) ** 0.74
      for (let s of [-1, 1]) {
        let a = q(t),
          d = q(t1),
          m = q(t + 0.07)
        let v = q(t + 0.042, s * W(t) * 0.58),
          e = q(t1 + 0.02, s * W(t1) * 0.59)
        b.quad(a, d, e, v, c, shade(c, 0.82))
        b.tri(v, q(t1 + 0.047, s * W(t + 0.071) * (0.97 + rand() * 0.27)), e, c, shade(c, 1.23))
        b.tri(v, q(t + 0.113, s * W(t + 0.09) * 1.14), m, c, shade(c, 0.84))
      }
    }
  }
  return b.geom()
}
const transforms = []
let closeTrees, farTrees
export function palm(x, z, height = 9) {
  const s = height / 9
  transforms.push({
    x,
    z,
    m: new T.Matrix4()
      .makeRotationY(rand() * TAU)
      .scale(new T.Vector3(s, s, s))
      .setPosition(x, 0, z),
  })
  castPalm(x, z, height, 4.18 * s)
}
// Resolve solid trunk contacts separately from the much wider foliage.
export function trunkContact(body, radius) {
  for (const tree of transforms) {
    let dx = body.x - tree.x,
      dz = body.z - tree.z
    const r = radius + 0.215
    if (abs(dx) > r || abs(dz) > r) continue
    let d = hypot(dx, dz)
    if (d >= r) continue
    if (d < 0.001) {
      dx = 1
      dz = 0
      d = 1
      body.x = tree.x + r
      return true
    }
    body.x += dx * (r / d - 1)
    body.z += dz * (r / d - 1)
    return true
  }
  return false
}
export function initPalms() {
  closeTrees = new T.InstancedMesh(palmShape(true), staticMat, transforms.length)
  farTrees = new T.InstancedMesh(palmShape(false), staticMat, transforms.length)
  closeTrees.frustumCulled = farTrees.frustumCulled = false
  scene.add(closeTrees, farTrees)
}
export function updatePalms(x, z, dirX, dirZ, range = 1) {
  let n = 0,
    f = 0
  for (const p of transforms) {
    const dx = p.x - x,
      dz = p.z - z,
      d = dx * dx + dz * dz
    if (d > 62000 * range || dx * dirX + dz * dirZ < Math.sqrt(d) * 0.33 - 13) continue
    if (d < 3950 * range) closeTrees.setMatrixAt(n++, p.m)
    else farTrees.setMatrixAt(f++, p.m)
  }
  closeTrees.count = n
  farTrees.count = f
  closeTrees.instanceMatrix.needsUpdate = true
  farTrees.instanceMatrix.needsUpdate = true
}
export function shrub(b, x, z, size = 1) {
  for (let i = 0; i < 12; i++) {
    const t = i / 12,
      a = i * 2.4,
      h = (0.46 + 0.92 * t) * size,
      r = (1 - t * 0.66) * size,
      c = pick([0x2e754f, 0x598644, 0x2a654e])
    let A = [x, 0.04, z],
      B = [x + cos(a) * r * 0.44, h * 0.81, z + sin(a) * r * 0.44],
      C = [B[0] - sin(a) * 0.24 * size, h * 0.7, B[2] + cos(a) * 0.24 * size],
      D = [x + r * cos(a), h, z + r * sin(a)]
    b.tri(A, B, C, 0x223942, c)
    b.tri(B, C, D, c, 0x91ae59)
  }
}

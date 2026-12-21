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
  max,
  min,
  abs,
  random,
  hypot,
  atan2,
  dist,
} from './base.js'
import { texture, canvas } from './sky.js'
import './geo.js'
const plane = new T.PlaneGeometry(1, 1)
const mist = texture(
  canvas(96, 96, (c, w, h) => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48)
    g.addColorStop(0, '#ffffffff')
    g.addColorStop(0.31, '#ffffffc2')
    g.addColorStop(0.69, '#ffffff48')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  }),
)
const plume = texture(
  canvas(128, 256, (c, _, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.16, '#9bffff')
    g.addColorStop(0.38, '#0fbfff')
    g.addColorStop(0.65, '#115effad')
    g.addColorStop(1, '#f660f000')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(24, 0)
    c.quadraticCurveTo(17, 55, 64, 256)
    c.quadraticCurveTo(111, 51, 104, 0)
    c.fill()
  }),
)
const glowMaterial = new T.MeshBasicMaterial({
  color: 0x36c9ff,
  map: mist,
  transparent: true,
  blending: T.AdditiveBlending,
  opacity: 0.72,
  depthWrite: false,
  side: T.DoubleSide,
})
const flame = new T.MeshBasicMaterial({
  map: plume,
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  side: T.DoubleSide,
})
const matrix = new T.Object3D(),
  white = new T.Color(0xffffff)
const sparks = [],
  smoke = [],
  tracks = [],
  pool = [],
  burstMax = 168,
  trailMax = 190
let sparkMesh,
  trackMesh,
  nitro,
  trailT = 0,
  smokeT = 0,
  aura,
  streaks,
  roadLights,
  exhaust
const glowPool = []
function inst(geo, material, count) {
  const m = new T.InstancedMesh(geo, material, count)
  m.frustumCulled = false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.count = 0
  scene.add(m)
  return m
}
function commit(m, count) {
  m.count = count
  m.instanceMatrix.needsUpdate = true
  if (m.instanceColor) m.instanceColor.needsUpdate = true
}
function part(m, i, x, y, z, w, h, d, rx, ry, rz, col) {
  matrix.position.set(x, y, z)
  matrix.scale.set(w, h, d)
  matrix.rotation.set(rx, ry, rz, 'YXZ')
  matrix.updateMatrix()
  m.setMatrixAt(i, matrix.matrix)
  if (col) m.setColorAt(i, col)
}
function burst(x, y, z, c, n = 10, k = 1) {
  for (let j = 0; j < n && sparks.length < burstMax; j++) {
    let a = random() * TAU,
      v = (2 + random() * 6) * k
    sparks.push({
      x,
      y,
      z,
      c: new T.Color(c),
      vx: cos(a) * v,
      vy: (0.3 + random() * 5) * k,
      vz: sin(a) * v,
      life: 0.28 + random() * 0.62,
    })
  }
}
function puff(x, y, z, color, size = 1) {
  let obj =
    pool.pop() ||
    mesh(scene, plane, new T.MeshBasicMaterial({ transparent: true, map: mist, depthWrite: false }))
  obj.material.color.set(color)
  obj.visible = true
  smoke.push({
    obj,
    x,
    y,
    z,
    size,
    turn: random() * TAU,
    vx: random() - 0.5,
    vz: random() - 0.5,
    vy: 0.6 + random() * 0.9,
    life: 1,
  })
}
export function setupEffects(g) {
  sparkMesh = inst(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), burstMax)
  trackMesh = inst(
    plane,
    new T.MeshBasicMaterial({ color: 0x17132b, transparent: true, opacity: 0.56, depthWrite: false }),
    trailMax,
  )
  roadLights = inst(
    plane,
    new T.MeshBasicMaterial({
      map: mist,
      depthWrite: false,
      transparent: true,
      opacity: 0.39,
      blending: T.AdditiveBlending,
    }),
    28,
  )
  nitro = group(scene)
  exhaust = group(nitro)
  for (let x of [-0.812, -0.625, 0.625, 0.812]) {
    const jet = mesh(exhaust, plane, flame, x, 0.341, 0.565)
    jet.scale.set(0.256, 1.11, 1)
    jet.rotation.x = -PI / 2
    const cross = mesh(exhaust, plane, flame, x, 0.34, 0.565)
    cross.scale.copy(jet.scale)
    cross.rotation.order = 'ZXY'
    cross.rotation.x = -PI / 2
    cross.rotation.z = PI / 2
    let p = mesh(exhaust, plane, glowMaterial, x, 0.353, 0.08)
    p.scale.set(0.778, 0.56, 1)
  }
  aura = mesh(nitro, plane, glowMaterial, 0, 0.045, 0.893)
  aura.rotation.x = -PI / 2
  aura.scale.set(3.71, 3.04, 1)
  const lines = []
  for (let j = 0; j < 54; j++) {
    let a = random() * TAU,
      r = 0.9 + random() * 1.416,
      z = -random() * 5
    lines.push(cos(a) * r, sin(a) * r, z, cos(a) * r, sin(a) * r, z - 0.17 - random() * 0.49)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(lines, 3))
  streaks = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({ color: 0xe2fdff, transparent: true, opacity: 0.24, depthWrite: false }),
  )
  scene.add(streaks)
  g.burst = burst
}
function wheels(g, c, dt) {
  const fx = sin(c.a),
    fz = -cos(c.a)
  const s = (c.brake && abs(c.v) > 12) || abs(c.side) > 4.67
  smokeT -= dt
  trailT -= dt
  let emit = s && smokeT <= 0 && c.y < 0.04
  for (let side of [-1, 1]) {
    let x = c.x - 1.49 * fx - 0.925 * fz * side,
      z = c.z - 1.49 * fz + 0.925 * fx * side
    if (emit) puff(x, 0.389, z, c.x > 17 ? 0xfad697 : 0xf6e3d8, 1.12)
    if (s && c.y < 0.06 && trailT <= 0) {
      let t = max(0.35, abs(c.v) * max(dt, 0.029) * 1.44),
        along = c.a + atan2(c.side, max(1, abs(c.v)))
      tracks.push({ x, z, a: along, t, life: 12 })
    }
  }
  if (emit) smokeT = 0.036
  if (trailT <= 0) trailT = 0.022
  if (c.hp < 33 && random() < dt * 13) puff(c.x + fx * 1.4, 1, c.z + fz * 1.4, 0x302535, 1.29)
  nitro.position.set(c.x - fx * 2.53, c.y, c.z - fz * 2.53)
  nitro.rotation.order = 'YXZ'
  nitro.rotation.y = -c.a
  nitro.rotation.x = c.pitch
  exhaust.scale.z = 0.56 + random() * 0.72
  if (c.boost) {
    streaks.position.copy(cam.position)
    streaks.quaternion.copy(cam.quaternion)
    streaks.position.y += sin(g.time * 13) * 0.08
    streaks.rotateZ(sin(g.time * 1.6) * 0.21)
    streaks.material.opacity = 0.11 + random() * 0.23
  }
}
export function effects(g, dt) {
  let c = g.car?.boat ? null : g.car
  nitro.visible = streaks.visible = !!c && c.boost && !g.down
  if (g.photo) streaks.visible = false
  else if (c) wheels(g, c, dt)
  let i = 0,
    glowIdx = 0
  for (let j = sparks.length - 1; j >= 0; j--) {
    let p = sparks[j]
    p.life -= dt
    p.x += p.vx * dt
    p.z += p.vz * dt
    p.y += p.vy * dt
    p.vy -= 15 * dt
    if (p.y < 0.05) {
      p.y = 0.05
      p.vy = abs(p.vy) * 0.47
      p.vx *= 0.63
      p.vz *= 0.63
    }
    if (p.life <= 0) {
      sparks.splice(j, 1)
      continue
    }
    part(
      sparkMesh,
      i++,
      p.x,
      p.y,
      p.z,
      0.034,
      0.034,
      0.33 * p.life,
      -atan2(p.vy, hypot(p.vx, p.vz)),
      atan2(p.vx, p.vz),
      0,
      p.c,
    )
  }
  commit(sparkMesh, i)
  i = 0
  for (let j = tracks.length - 1; j >= 0; j--) {
    let t = tracks[j]
    t.life -= dt
    if (t.life <= 0 || j < tracks.length - trailMax) {
      tracks.splice(j, 1)
      continue
    }
    part(trackMesh, i++, t.x, 0.035, t.z, 0.272 * min(1, t.life * 1.8), t.t, 1, -PI * 0.5, -t.a, 0)
  }
  commit(trackMesh, min(i, trailMax))
  for (let j = smoke.length - 1; j >= 0; j--) {
    let p = smoke[j],
      m = p.obj
    p.life -= dt * 1.06
    if (p.life <= 0) {
      m.visible = false
      pool.push(m)
      smoke.splice(j, 1)
      continue
    }
    p.x += p.vx * dt
    p.z += p.vz * dt
    p.y += p.vy * dt
    m.material.opacity = 0.71 * p.life
    m.position.set(p.x, p.y, p.z)
    m.scale.setScalar((2.82 - 1.99 * p.life) * p.size)
    m.quaternion.copy(cam.quaternion)
    m.rotateZ(p.turn + p.life)
  }
  i = 0
  for (let o of g.cars) {
    if (!o.model || o.y > 0.07 || dist(o, g.player) > 45 || i > 23) continue
    let fx = sin(o.a),
      fz = -cos(o.a)
    if (o.type === 'police' && o.driver === 'police') {
      let parity = (g.time * 7) % 2 < 1
      part(
        roadLights,
        i++,
        o.x,
        0.046,
        o.z,
        7.82,
        10,
        1,
        -PI / 2,
        -o.a,
        0,
        white.set(parity ? 0xff154a : 0x009cff),
      )
      for (let s of [-1, 1]) {
        let glow = (glowPool[glowIdx++] ??= mesh(scene, plane, glowMaterial.clone()))
        glow.visible = true
        glow.position.set(o.x - fz * s * 0.42, 1.73, o.z + fx * s * 0.42)
        glow.scale.set(2.31, 1.89, 1)
        glow.quaternion.copy(cam.quaternion)
        glow.material.color.set(s < 0 ? 0xff1036 : 0x129cff)
        glow.material.opacity = parity === s < 0 ? 0.99 : 0.16
        glow.userData.tick = g.time
      }
    } else if (o.brake || o === c) {
      part(
        roadLights,
        i++,
        o.x - fx * 2.48,
        0.048,
        o.z - fz * 2.48,
        3.67,
        2.16,
        1,
        -PI / 2,
        -o.a,
        0,
        white.set(o.brake ? 0xff1d03 : 0x801a0a),
      )
    }
  }
  for (let q of glowPool) if (q && q.userData.tick !== g.time) q.visible = false
  commit(roadLights, i)
}

import { night } from './sky.js'
import { lights } from './city.js'
let streetGlow, streetPools
export function nightLights(g) {
  if (!streetGlow) {
    streetGlow = inst(
      plane,
      new T.MeshBasicMaterial({
        map: mist,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity: 0.71,
      }),
      224,
    )
    streetPools = inst(
      plane,
      new T.MeshBasicMaterial({
        map: mist,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        opacity: 0.48,
      }),
      210,
    )
  }
  let l = night.value
  streetGlow.visible = streetPools.visible = l > 0.02
  if (l < 0.02) return
  let b = 0,
    p = 0
  function lamp(x, y, z, w, h, col) {
    if (b > 221) return
    matrix.position.set(x, y, z)
    matrix.scale.set(w, h, 1)
    matrix.quaternion.copy(cam.quaternion)
    matrix.updateMatrix()
    streetGlow.setMatrixAt(b, matrix.matrix)
    streetGlow.setColorAt(b++, white.set(col).multiplyScalar(l))
  }
  function patch(x, z, w, d, theta, col, intensity = 1) {
    if (p > 207) return
    part(
      streetPools,
      p++,
      x,
      0.069,
      z,
      w,
      d,
      1,
      -PI / 2,
      -theta,
      0,
      white.set(col).multiplyScalar(l * intensity),
    )
  }
  for (let o of g.cars) {
    if (!o.model || o.hp <= 0 || o.y > 0.1 || dist(o, g.player) > 92) continue
    let dx = sin(o.a),
      dz = -cos(o.a),
      front = o.driver !== 'parked'
    if (!front) continue
    const high = o.type === 'van' || o.type === 'suv'
    let y = high ? 0.88 : o.type === 'sport' ? 0.59 : 0.699
    for (let s of [-1, 1]) {
      lamp(o.x + dx * 2.43 - dz * s * 0.7, y, o.z + dz * 2.43 + dx * s * 0.7, 2.04, 1.23, 0xffffcd)
      lamp(o.x - dx * 2.51 - dz * s * 0.68, y + 0.113, o.z - dz * 2.51 + dx * s * 0.68, 1.48, 1.13, 0xff293a)
      patch(o.x + dx * 7.65 - dz * s * 1.12, o.z + dz * 7.65 + dx * s * 1.12, 6.78, 14.5, o.a, 0xffecc8, 0.74)
      patch(
        o.x - dx * 3.29 - dz * s * 0.711,
        o.z - dz * 3.29 + dx * s * 0.711,
        2.2,
        4.92,
        o.a,
        0xff1e46,
        o.brake ? 1.42 : 0.64,
      )
    }
  }
  for (let f of lights) {
    if (dist(f, g.player) > 148) continue
    lamp(f.x, f.y, f.z, f.signal ? 1.87 : 4.61, f.signal ? 1.77 : 3.38, f.signal ? 0x42ffcc : 0xffda8f)
    if (!f.signal) patch(f.x, f.z, 9.45, 12.6, 0, 0xff9946, 0.495)
  }
  commit(streetGlow, b)
  commit(streetPools, p)
}

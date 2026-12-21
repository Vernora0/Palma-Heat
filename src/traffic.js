import { night } from './sky.js'
import {
  scene,
  cam,
  group,
  PI,
  sin,
  cos,
  max,
  min,
  abs,
  clamp,
  damp,
  rand,
  pick,
  round,
  hypot,
  atan2,
  dist,
  quality,
  delta,
  sign,
} from './base.js'
import { Batch, lit } from './geo.js'
import { shadow } from './sky.js'
import { specs, makeCar } from './cars.js'
import { nodes, edges, isWater } from './nav.js'
import { groundAt } from './stunts.js'
import { collide } from './world.js'
export const paintColors = [
  0xff2a25, 0xffa82a, 0x51e0c0, 0x3482de, 0xef4396, 0xf2f3e9, 0x313041, 0x7e42dc, 0x98c94b, 0x972939,
  0x2d4560, 0xbec0bf,
]
export function createCar(type, paint, x, z, a = 0, driver = 'parked') {
  return {
    type,
    paint,
    x,
    y: 0,
    z,
    a,
    v: 0,
    side: 0,
    vy: 0,
    driver,
    roll: 0,
    pitch: 0,
    hp: 100,
    turn: 0,
    travel: 0,
    boost: false,
    brake: false,
    hit: 0,
    wait: 0,
    owned: false,
    air: 0,
    angle: 0,
    prevRamp: null,
    light: rand() * 6,
    spec: specs[type],
  }
}
const normalTypes = ['sedan', 'sedan', 'muscle', 'van', 'suv', 'sport', 'suv']
function nextTurn(a, b) {
  const straight = b.links.find((p) => p.x === 2 * b.x - a.x && p.z === 2 * b.z - a.z)
  return straight && rand() < 0.69 ? straight : pick(b.links.filter((n) => n !== a))
}
function trafficCar(a, b, t = 35, lane = 2.38) {
  let c = createCar(pick(normalTypes), pick(paintColors), 0, 0, 0, 'traffic')
  c.nav = { a, b, next: nextTurn(a, b), t, lane, cruise: 10 + rand() * 8.6 }
  c.v = c.nav.cruise
  moveNPC(c, 0)
  return c
}
function moveNPC(c, dt) {
  let { a, b, next, t, lane } = c.nav
  t += dt * c.v
  if (t >= 90) {
    a = b
    b = next
    next = nextTurn(a, b)
    t -= 80
  }
  c.nav.t = t
  c.nav.a = a
  c.nav.b = b
  c.nav.next = next
  let ax = (b.x - a.x) / 80,
    az = (b.z - a.z) / 80,
    bx = (next.x - b.x) / 80,
    bz = (next.z - b.z) / 80
  if (t < 70 || (ax === bx && az === bz)) {
    c.x = a.x + ax * t - az * lane
    c.z = a.z + az * t + ax * lane
    c.a = atan2(ax, -az)
  } else {
    const f = (t - 70) * 0.05,
      u = 1 - f
    const x1 = b.x - ax * 10 - az * lane,
      z1 = b.z - az * 10 + ax * lane,
      x2 = b.x + bx * 10 - bz * lane,
      z2 = b.z + bz * 10 + bx * lane
    const cx = b.x - (az + bz) * lane,
      cz = b.z + (ax + bx) * lane
    c.x = x1 * u * u + 2 * u * f * cx + x2 * f * f
    c.z = z1 * u * u + 2 * u * f * cz + z2 * f * f
    c.a = atan2(u * (cx - x1) + f * (x2 - cx), u * (z1 - cz) + f * (cz - z2))
  }
}
export function spawnTraffic() {
  const cars = []
  for (let x = -8; x <= 0; x++)
    for (let z = -6; z < 6; z++) {
      if (rand() < 0.52 || x === 0) {
        let south = rand() < 0.5
        let c = createCar(
          pick(normalTypes),
          pick(paintColors),
          80 * x + (south ? -7.768 : 7.768),
          z * 80 + 17 + rand() * 44,
          south ? PI : 0,
        )
        if (
          dist(c, { x: 3, z: 202 }) > 15 &&
          dist(c, { x: -7.708, z: 188 }) > 10 &&
          dist(c, { x: 7.682, z: 179 }) > 10
        )
          cars.push(c)
      }
    }
  for (let e of edges)
    if (rand() < 0.48) {
      let [a, b] = rand() < 0.5 ? [e.a, e.b] : [e.b, e.a],
        c = trafficCar(a, b, 14 + rand() * 48, rand() < 0.84 ? 2.38 : 5.44)
      if (c.x < -20 || abs(c.z - 189) > 100) cars.push(c)
    }
  let nd = (x, z) => nodes.find((n) => n.x === x && n.z === z)
  let oncoming = trafficCar(nd(0, 160), nd(0, 240), 15, 2.6)
  oncoming.paint = 0x45cccd
  oncoming.type = 'sedan'
  oncoming.spec = specs.sedan
  let ahead = trafficCar(nd(0, 160), nd(0, 80), 23, 5.78)
  ahead.paint = 0xe9c368
  cars.push(
    oncoming,
    ahead,
    createCar('muscle', 0x9f4ac1, -7.708, 188, PI),
    createCar('sport', 0xffbf29, 7.682, 179, 0),
  )
  return cars
}
export function driveTraffic(g, dt) {
  let player = g.player
  for (let c of g.cars) {
    c.hit = max(0, c.hit - dt)
    c.wait = max(0, c.wait - dt)
    if (c.driver === 'traffic') {
      const n = c.nav
      let v = n.t > 59 && n.t < 86 ? min(n.cruise, 11) : n.cruise
      if (c.wait > 0) v = 0
      if (dist(c, player) < 145) {
        const fx = sin(c.a),
          fz = -cos(c.a)
        for (let o of g.cars) {
          if (o === c || abs(o.x - c.x) > 15 || abs(o.z - c.z) > 15) continue
          let dx = o.x - c.x,
            dz = o.z - c.z,
            d = dx * fx + dz * fz
          if (d > 0 && d < 14 && abs(dx * fz - dz * fx) < 2.1) {
            if (o.driver === 'traffic' && abs(delta(o.a, c.a)) > 1 && c.nav.t > o.nav.t) continue
            v = min(v, max(0, (d - 5) * 1.7))
          }
        }
        if (!g.car) {
          let d = (g.hero.x - c.x) * fx + (g.hero.z - c.z) * fz
          if (d > 0 && d < 10 && abs((g.hero.x - c.x) * fz - (g.hero.z - c.z) * fx) < 1.4) v = 0
        }
      }
      if (v < 1) c.jam = (c.jam || 0) + dt
      else c.jam = 0
      if (c.jam > 4.5 && c.wait <= 0) v = 3.7
      c.brake = c.v - v > 2
      c.v = damp(c.v, v, 5, dt)
      moveNPC(c, dt)
    } else if (c.driver === 'loose') {
      c.v = damp(c.v, 0, 1.74, dt)
      c.side = damp(c.side, 0, 2.9, dt)
      c.x += (sin(c.a) * c.v + cos(c.a) * c.side) * dt
      c.z += (-cos(c.a) * c.v + sin(c.a) * c.side) * dt
      c.a += c.spin * dt
      c.spin *= Math.exp(-dt * 3)
      if (collide(c, 1.43)) c.v = 0
      if (abs(c.v) + abs(c.side) < 0.51) {
        c.driver = 'parked'
        c.v = c.side = 0
      }
    }
    if (c.driver !== 'player') c.travel += c.v * dt
  }
}
const compact = new Map()
function distant(c) {
  if (!compact.has(c.type)) {
    const g = group(null),
      b = new Batch(),
      w = new Batch(),
      p = 0xffffff
    const h = c.type === 'sport' ? 0.86 : c.type === 'van' ? 1.11 : 0.95,
      r = c.type === 'sport' ? 1.34 : c.type === 'van' ? 2.21 : c.type === 'suv' ? 1.93 : 1.49
    const e = r > 1.6 ? 1.99 : 0.71
    b.box(p, 0, 0.206 + h * 0.405, 0, 2.033, h - 0.19, 4.59)
    for (let s of [-1, 1]) b.box(p, s * 1.049, h + 0.092, -0.752, 0.277, 0.146, 0.182)
    b.box(p, 0, r, (e - 0.48) / 2, 1.671, 0.11, e + 0.59)
    b.box(p, 0, h - 0.068, 2.315, 2.061, 0.125, 0.125)
    b.add(g, lit).name = 'color'
    const black = 0x172236
    for (let s of [-1, 1]) {
      w.quad(
        [s * 0.93, h, -1.37],
        [s * 0.815, r, -0.52],
        [s * 0.82, r, e],
        [s * 0.93, h, e + 0.61],
        black,
        0x394b69,
      )
      w.quad(
        [-0.927, h, s > 0 ? e + 0.61 : -1.37],
        [0.927, h, s > 0 ? e + 0.61 : -1.37],
        [0.82, r, s > 0 ? e : -0.52],
        [-0.82, r, s > 0 ? e : -0.52],
        black,
        0x394b69,
      )
      for (let z of [-1.43, 1.43]) w.cyl(0x15131c, s * 0.932, 0.356, z, 0.365, 0.31, 8, 'x')
      w.box(0xff4021, s * 0.673, h - 0.226, 2.325, 0.556, 0.156, 0.102)
      w.box(0xfff3ca, s * 0.67, h - 0.207, -2.323, 0.597, 0.131, 0.077)
    }
    w.box(0x100f21, 0, 0.17, 0, 1.756, 0.17, 4.45)
    w.box(0x231f32, 0, 0.277, 2.316, 1.96, 0.132, 0.09)
    w.box(0x121525, 0, 0.32, -2.306, 1.84, 0.201, 0.129)
    w.box(0xffedbe, 0, h - 0.258, 2.32, 0.452, 0.191, 0.069)
    w.box(0x1b1b29, 0, h - 0.222, -2.316, 0.67, 0.135, 0.056)
    for (let s of [-1, 1])
      for (let z of [-1.43, 1.43]) w.cyl(0x9999aa, s * 1.092, 0.356, z, 0.23, 0.023, 8, 'x')
    if (c.type === 'police') {
      w.box(0xff1540, -0.352, 1.66, 0, 0.682, 0.177, 0.331)
      w.box(0x368bff, 0.352, 1.66, 0, 0.682, 0.177, 0.331)
    }
    w.add(g)
    shadow(g, 4.27, 7.9)
    compact.set(c.type, g)
  }
  let model = compact.get(c.type).clone()
  let body = model.getObjectByName('color')
  body.material = lit.clone()
  body.material.color.set(c.paint)
  scene.add(model)
  return model
}
const pool = new Map()
function recycle(c) {
  if (!c.model) return
  let k = c.type + '-' + c.hi
  if (!pool.has(k)) pool.set(k, [])
  pool.get(k).push(c.model)
  c.model.visible = false
  c.model = null
}
export function removeCar(g, c) {
  recycle(c)
  let i = g.cars.indexOf(c)
  if (i >= 0) g.cars.splice(i, 1)
}
export function renderCars(g) {
  let p = cam.position,
    fx = sin(g.camYaw),
    fz = -cos(g.camYaw),
    q = quality === 0
  for (let c of g.cars) {
    let dx = c.x - p.x,
      dz = c.z - p.z,
      d = hypot(dx, dz)
    if (c !== g.car && (d > (q ? 116 : 174) || dx * fx + dz * fz < d * 0.275 - 6)) {
      recycle(c)
      continue
    }
    let hi = c === g.car || d < (q ? 15 : quality === 2 ? 48 : 36)
    if (c.model && c.hi !== hi) recycle(c)
    if (!c.model) {
      c.hi = hi
      c.model = pool.get(c.type + '-' + hi)?.pop() || (hi ? makeCar(c.paint, c.type) : distant(c))
      c.model.visible = true
    }
    const m = c.model
    m.position.set(c.x, c.y, c.z)
    m.rotation.order = 'YXZ'
    m.rotation.y = -c.a
    m.rotation.x = c.pitch
    if (hi) {
      let { body, wheels, lamps, brakes, paint, strobes, blob } = m.userData
      paint.material.color.set(c.paint)
      paint.material.emissive.copy(paint.material.color).multiplyScalar(night.value * 0.161)
      body.rotation.z = c.roll
      body.rotation.x = c.tilt || 0
      for (let w of wheels) {
        w.rotation.y = w.position.z < 0 ? -c.turn * 0.39 : 0
        w.children[0].rotation.x = -c.travel * 2.611
      }
      brakes.material.color.set(c.brake ? 0xff7850 : 0xff200d)
      lamps.forEach((light) => {
        light.scale.set(c.brake ? 1.52 : 0.875, c.brake ? 0.83 : 0.47, 1)
      })
      for (let j = 0; j < strobes.length; j++) {
        strobes[j].material.color.set(
          (g.time * 7) % 2 < 1 === !!j ? (j ? 0x4ec3ff : 0xff3322) : j ? 0x162788 : 0x6e071a,
        )
      }
      blob.position.y = 0.038 - c.y
      blob.visible = abs(c.pitch) < 0.06
    } else {
      m.getObjectByName('color').material.color.set(c.paint)
    }
  }
}

export function nearbyCar(g) {
  let best = null,
    d = 4.86
  for (let c of g.cars) {
    let v = dist(c, g.hero)
    if (c.driver !== 'racer' && v < d && c.hp > 0 && abs(c.y - g.hero.y) < 2.4) {
      d = v
      best = c
    }
  }
  return best
}
export function switchCar(g) {
  const h = g.hero,
    c = g.car
  if (c) {
    if (c.y > 1.4) return
    const dir = cos(c.a),
      dz = sin(c.a)
    for (let s of [-1, 1]) {
      const p = { x: c.x + dir * 2.05 * s, z: c.z + dz * 2.05 * s }
      if ((!collide(p, 0.4) && !isWater(p)) || s === 1) {
        h.x = p.x
        h.z = p.z
        break
      }
    }
    h.a = c.a
    h.y = 0
    h.vy = 0
    c.driver = 'loose'
    c.spin = 0
    c.brake = false
    c.boost = false
    c.turn = c.roll = c.pitch = c.tilt = 0
    c.owned = true
    c.v *= 0.52
    g.lastCar = c
    g.car = null
    g.orbit = 0
    g.orbitTime = 0
    g.sound('door')
  } else {
    let t = nearbyCar(g)
    if (!t) {
      g.note('Find a ride', 'Get closer to a car')
      return
    }
    if (t.driver === 'police') {
      g.wanted(2)
      g.note('Interceptor taken', 'Lose the patrol')
    } else if (t.driver === 'traffic') {
      g.wanted(1)
      g.note('Hot ride', t.spec.name)
    } else g.note(t.spec.name, 'Engine on')
    g.car = t
    t.driver = 'player'
    t.owned = true
    t.v *= 0.58
    t.side = 0
    t.hit = 0.41
    g.camYaw = t.a
    g.orbit = 0
    g.orbitTime = 0
    g.sound('door')
  }
}
function impact(g, c, force) {
  if (c.hit > 0 || force < 5.7) return
  c.hit = 0.6
  g.shake = min(0.54, 0.05 + force * 0.011)
  g.sound('crash')
  g.burst?.(c.x, c.y + 0.48, c.z, 0xffc682, 12)
  let dmg = clamp((force - 5) * 0.46, 2, 22) * (c.type === 'suv' ? 0.69 : 1) * (1 - 0.15 * (c.armor || 0))
  c.hp -= dmg
  if (c.hp <= 0) {
    c.hp = 0
    g.rescue('Wrecked')
  }
}
export function drivePlayer(g, dt) {
  const c = g.car,
    inp = g.input
  const { turn, acc, hand, shift } = inp
  const { spec } = c
  const oldSpeed = c.v
  // Longitudinal engine, drag, reverse, and a speed-sensitive steering rack.
  c.boost = !!(shift && acc > 0 && g.nitro > 0 && !g.cooldown)
  if (c.boost) {
    g.nitro = max(0, g.nitro - 29 * dt)
    if (g.nitro === 0) g.cooldown = true
  } else {
    g.nitro = min(100, g.nitro + dt * (hand && abs(c.v) > 11 ? 21 : 6.9))
    if (g.nitro > 24) g.cooldown = false
  }
  c.brake = hand || acc * c.v < -0.1
  let thrust = acc > 0 ? spec.acc : 12.5
  if (acc * c.v < 0) thrust = 33
  else if (hand) thrust *= 0.78
  if (c.boost) thrust += 16.3
  const grounded = c.y <= 0.04 || c.prevRamp
  if (grounded) {
    c.v += acc * thrust * dt
    if (!acc) c.v = sign(c.v) * max(0, abs(c.v) - dt * 3.65)
    c.v *= Math.exp(-dt * (0.092 + abs(c.v) * 0.0027 + (hand ? 1.01 : 0)))
    const cap = c.boost ? spec.top * 1.235 : spec.top
    if (c.v > cap) c.v = damp(c.v, cap, 3.2, dt)
    c.v = clamp(c.v, -16.8, cap * 1.2)
    if (c.x > 17 || c.x < -657 || abs(c.z) > 496) c.v *= Math.exp(-dt * 0.47)
  }
  c.turn = damp(c.turn, turn, turn ? 9.45 : 13.4, dt)
  let da =
    c.turn *
    spec.turn *
    dt *
    clamp(c.v * 0.21, -1, 1) *
    clamp(1.35 - abs(c.v) * 0.015, 0.68, 1.16) *
    (hand ? 1.63 : 1) *
    (grounded ? 1 : 0.29)
  c.a += da
  c.side = (c.side - c.v * da) * Math.exp(-dt * (grounded ? (hand ? 1.96 : spec.grip) : 0.65))
  if (grounded) c.v *= Math.exp(-abs(da) * 0.058)
  c.roll = damp(c.roll, c.turn * clamp(c.v * 0.005, -0.062, 0.084), 8, dt)
  c.tilt = damp(c.tilt, clamp(((c.v - oldSpeed) * 0.0026) / dt, -0.062, 0.041), 6, dt)
  const fx = sin(c.a),
    fz = -cos(c.a)
  let vx = fx * c.v - fz * c.side,
    vz = fz * c.v + fx * c.side
  c.x += vx * dt
  c.z += vz * dt
  c.travel += c.v * dt
  // A launch takes the slope's vertical velocity into the air.
  const { r, height } = groundAt(c)
  const alongRamp = r ? vx * r.dx + vz * r.dz : 0
  if (r && height >= c.y - 0.21 && (height - c.y < 1 || c.prevRamp || alongRamp > 0)) {
    c.y = height
    c.vy = 0
    c.prevRamp = r
    c.pitch = damp(c.pitch, Math.atan(r.height / r.length) * (fx * r.dx + fz * r.dz), 16, dt)
  } else {
    if (c.prevRamp && c.y > 1.3) {
      let q = c.prevRamp
      c.vy = clamp(((vx * q.dx + vz * q.dz) * q.height) / q.length, 0, 13.8)
      if (c.vy > 0) {
        g.sound('jump')
        c.launch = { x: c.x, z: c.z }
      }
    }
    c.prevRamp = null
    c.vy -= 21.5 * dt
    c.y += c.vy * dt
    if (c.y > 0) {
      c.air += dt
      c.pitch = damp(c.pitch, clamp(c.vy * 0.024, -0.27, 0.29), 6, dt)
    } else {
      if (c.air > 0.25 && c.launch && !isWater(c)) {
        const meters = round(dist(c, c.launch)),
          bonus = round(meters * 2.5)
        g.shake = 0.24
        if (meters > 8) {
          g.reward(bonus)
          g.note('Air time', meters + ' m  ·  +$' + bonus)
        }
        g.sound('land')
      }
      c.y = 0
      c.air = 0
      c.vy = 0
      c.launch = null
      c.pitch = damp(c.pitch, 0, 19, dt)
    }
  }
  if (c.y < 0.03 && isWater(c)) {
    g.rescue('Overboard')
    return
  }
  // Two contact circles approximate the body, allowing a glancing wall slide.
  for (let side of [-1, 1]) {
    let p = { x: c.x + fx * side * 1.19, z: c.z + fz * side * 1.19 }
    let ox = p.x,
      oz = p.z
    if (collide(p, 1.115, true)) {
      const dx = p.x - ox,
        dz = p.z - oz
      c.x += dx
      c.z += dz
      const mag = max(0.00001, hypot(dx, dz)),
        nx = dx / mag,
        nz = dz / mag
      let force = max(0, -(vx * nx + vz * nz))
      vx += nx * force * 1.18
      vz += nz * force * 1.18
      c.v = vx * fx + vz * fz
      c.side = -vx * fz + vz * fx
      impact(g, c, force)
    }
  }
  // Contact response for moving and parked traffic.
  for (let o of g.cars) {
    if (o === c || abs(o.x - c.x) > 5.2 || abs(o.z - c.z) > 5.2 || c.y > 1.6) continue
    let ax = sin(o.a),
      az = -cos(o.a)
    let D = 2.21,
      nx = 0,
      nz = 0
    for (let u of [-1.04, 1.04])
      for (let v of [-1.04, 1.04]) {
        let dx = c.x + fx * u - o.x - ax * v,
          dz = c.z + fz * u - o.z - az * v,
          d = hypot(dx, dz)
        if (d < D) {
          D = d
          nx = dx / max(0.001, d)
          nz = dz / max(0.001, d)
        }
      }
    if (D >= 2.21) continue
    let dvx = vx - o.v * ax + o.side * az,
      dvz = vz - o.v * az - o.side * ax
    let force = max(0, -dvx * nx - dvz * nz)
    if (force > 4 && o.driver !== 'police' && o.driver !== 'racer') {
      if ((o.driver === 'traffic' || o.driver === 'parked') && force > 11 && o.hit <= 0 && !o.owned)
        g.wanted(1)
      o.driver = 'loose'
      o.spin = clamp((-dvx * nz + dvz * nx) * 0.071, -2.6, 2.6)
    }
    if (o.driver === 'police' && force > 8 && o.hit <= 0) {
      o.hp -= max(11, force * 2)
      o.stun = 0.77
      o.hit = 0.7
    }
    if (o.driver === 'traffic') o.wait = 0.84
    c.x += nx * (2.21 - D) * 0.62
    c.z += nz * (2.21 - D) * 0.62
    if (o.driver === 'loose' || o.driver === 'police') {
      o.x -= nx * (2.21 - D) * 0.51
      o.z -= nz * (2.21 - D) * 0.51
      o.v -= force * 0.7 * (nx * ax + nz * az)
      o.side -= force * 0.79 * (-nx * az + nz * ax)
    }
    if (force > 0) {
      c.v += force * 0.56 * (nx * fx + nz * fz)
      c.side += force * 0.68 * (-nx * fz + nz * fx)
      impact(g, c, force)
    }
  }
  if (hand && abs(c.side) > 4 && abs(c.v) > 8) {
    g.drift += dt * abs(c.side) * 1.7
    g.driftTimer = 0.71
  }
  if (g.driftTimer > 0) {
    g.driftTimer -= dt
    if (g.driftTimer <= 0) {
      if (g.drift > 5) {
        let money = round(g.drift)
        g.reward(money)
        g.note('Drift', '+$' + money)
      }
      g.drift = 0
    }
  }
}

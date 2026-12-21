import { sin, cos, max, min, abs, clamp, damp, rand, pick, round, atan2, dist, delta } from './base.js'
import { nodes, route, along, isWater } from './nav.js'
import { createCar, removeCar } from './traffic.js'
import { collide } from './world.js'
export function wanted(g, n = 1) {
  if (g.down || g.peace > 0) return
  let before = g.stars
  if (!g.stars) {
    g.stars = n
    g.spawn = 0
    g.evade = 0
    g.chaseTime = 0
    g.capture = 0
  } else if (g.stars < n || g.incident <= 0) g.stars = min(5, max(g.stars + 1, n))
  g.incident = 4.8
  if (g.stars !== before) {
    g.sound('heat')
    g.flash = 1.2
  }
}
export function clearHeat(g) {
  for (const o of [...g.cars])
    if (o.driver === 'police') {
      if (dist(o, g.player) > 52) removeCar(g, o)
      else {
        o.driver = 'loose'
        o.spin = 0
        o.retired = true
      }
    }
  g.stars = 0
  g.capture = 0
  g.evade = 0
  g.peace = 3
}
function spawnPolice(g) {
  let p = g.player
  let fx = sin(p.a),
    fz = -cos(p.a),
    front = g.stars > 1 && rand() < 0.53
  let candidates = nodes.filter((n) => {
    let d = dist(n, p)
    return d > 56 && d < 141
  })
  if (!candidates.length) return
  const score = (n) => abs(dist(n, p) - 84) + ((n.x - p.x) * fx + (n.z - p.z) * fz) * (front ? -0.47 : 0.65)
  candidates.sort((a, b) => score(a) - score(b))
  let n =
    candidates.find((q) => g.cars.every((c) => c.driver !== 'police' || dist(c, q) > 33)) || pick(candidates)
  let t = along(route(n, p), 12)
  const car = createCar('police', 0x162039, n.x, n.z, atan2(t.x - n.x, n.z - t.z), 'police')
  car.v = 18
  car.stun = 0
  car.age = 0
  car.jam = 0
  g.cars.push(car)
}
export function updatePolice(g, dt) {
  g.peace = max(0, g.peace - dt)
  g.incident = max(0, g.incident - dt)
  g.flash = max(0, g.flash - dt)
  const p = g.player
  g.closest = 1e5
  let count = 0
  if (!g.stars || g.down) return
  g.spawn -= dt
  g.chaseTime += dt
  for (let c of [...g.cars]) {
    if (c.driver !== 'police') continue
    let d = dist(c, p)
    c.age += dt
    if (c.hp <= 0 || isWater(c)) {
      c.driver = 'loose'
      c.spin = 1.32
      c.hp = 0
      if (c.hit > 0) {
        g.reward(180)
        g.note('Patrol disabled', '+$180')
        g.sound('land')
      }
      continue
    }
    if ((d > 210 && c.age > 6) || c.jam > 3) {
      removeCar(g, c)
      continue
    }
    count++
    g.closest = min(g.closest, d)
    if (c.stun > 0) {
      c.stun -= dt
      c.v *= Math.exp(-3 * dt)
    } else {
      // Approach on roads, then cut the corner to close on the player's predicted position.
      let goal = { x: p.x + sin(p.a) * p.v * 0.29, z: p.z - cos(p.a) * p.v * 0.29 }
      if (d > 23 || (abs(c.x + 200) < 30 && abs(c.z - 160 * round(c.z / 160)) > 9)) {
        let r = route(c, p)
        goal = along(r, clamp(abs(c.v) * 0.39 + 5.6, 8, 19))
      }
      const target = atan2(goal.x - c.x, c.z - goal.z)
      let turn = delta(c.a, target)
      c.a += clamp(turn * 4, -2.95, 2.95) * dt
      let v = min(27 + g.stars * 4 + d * 0.055, 48) * clamp(1.12 - abs(turn) * 0.64, 0.19, 1)
      if (d < 12) v = min(v, max(3, d * 1.39 + abs(p.v) * 0.87))
      if (d < 3.5 && abs(p.v) < 3) v = 0
      c.v = damp(c.v, v, c.v > v ? 3.5 : 0.91, dt)
      c.turn = clamp(turn * 1.6, -1, 1)
      c.roll = c.turn * 0.078
    }
    c.side *= Math.exp(-dt * 4)
    let ox = c.x,
      oz = c.z
    c.x += (sin(c.a) * c.v + cos(c.a) * c.side) * dt
    c.z += (-cos(c.a) * c.v + sin(c.a) * c.side) * dt
    for (let o of g.cars) {
      if (o === c || o.driver !== 'police' || dist(o, c) > 4.1) continue
      c.x += (c.x - o.x) * dt * 1.35
      c.z += (c.z - o.z) * dt * 1.35
    }
    if (collide(c, 1.45)) {
      c.v *= 0.64
      c.jam += dt
    } else c.jam = max(0, c.jam - dt * 0.5)
    if (!g.car && d < 2.75) {
      c.x = ox
      c.z = oz
      c.v = 0
    }
  }
  if (g.spawn <= 0 && count < min(5, g.stars + (g.stars > 1 ? 1 : 0)) && g.evade < 0.25) {
    spawnPolice(g)
    g.spawn = 3.7
  }
  g.capture = clamp(
    g.capture + dt * (g.closest < (g.car ? 6.1 : 4.25) && abs(p.v) < 4.9 ? 1 / 3.25 : -0.64),
    0,
    1,
  )
  if (g.capture >= 1) {
    g.rescue('Busted')
    return
  }
  if (g.chaseTime > 2.65) {
    const safe = g.closest > 42 + g.stars * 5.15 && (!g.air.caught || p.boat)
    g.evade = clamp(g.evade + dt * (safe ? 1 / (4.6 + g.stars * 0.94) : -0.53), 0, 1)
    if (g.evade >= 1) {
      const amount = g.stars * 225
      clearHeat(g)
      g.reward(amount)
      g.note('Lost the heat', '+$' + amount)
      g.sound('win')
    }
  }
}

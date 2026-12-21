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
  clamp,
  random,
  round,
  hypot,
  atan2,
  dist,
  delta,
  sign,
  $,
} from './base.js'
import { texture, canvas, shadow } from './sky.js'
import { Batch } from './geo.js'
import { buildings } from './city.js'
import './traffic.js'
import './law.js'
import './jobs.js'
const cashSpots = [
  [13.75, 145],
  [-10.65, 46],
  [-39, -11.5],
  [36, 254],
  [-85, 350],
  [-167, 407],
  [-221, 323],
  [-45, -347],
  [18, -248],
  [-132, -310],
  [-126, 112],
  [-284, 13],
  [-321, 347],
  [-348, -228],
  [-435, -152],
  [-550, 55],
  [-489, 319],
  [-572, -328],
  [-598, 166],
  [-641, -72],
  [-81, -412],
  [32, -127],
  [-221, -80],
  [-225, 456],
  [-401, -419],
  [-323, -220],
  [-169, 12],
  [-252, -40],
  [-647, 453],
  [-6, 395],
]
const holdups = [
  [-12.53, 211, 'Mirage'],
  [-67.41, 125, 'Alta'],
  [-12.52, -57, 'Seaside club'],
  [-147.8, -262, 'Bayside'],
  [-252, 214, 'Quay club'],
  [-332.94, -25, 'Central'],
  [-389, -293, 'West Plaza'],
  [-492.3, 54, 'West End'],
  [-587.96, 296, 'The port'],
  [-547, -426, 'North Star'],
]
let beam,
  bolt,
  flash,
  wave,
  missionCase,
  aim,
  boltTime = 0
function createLoot() {
  const r = group(null),
    b = new Batch()
  b.box(0x09433d, 0, 0, 0, 0.678, 0.424, 0.371)
  b.box(0x20b398, 0, 0.091, 0, 0.686, 0.09, 0.375)
  b.box(0x123234, 0, 0.288, 0, 0.22, 0.044, 0.048)
  for (let s of [-1, 1]) {
    b.box(0xe2c668, s * 0.192, 0.011, 0, 0.071, 0.46, 0.38)
    b.box(0x123234, s * 0.094, 0.246, 0, 0.036, 0.086, 0.048)
  }
  b.box(0xffce55, 0, 0.071, 0.209, 0.112, 0.082, 0.041)
  b.add(r)
  return r
}
function badge(text, col) {
  let tex = texture(
    canvas(128, 128, (c) => {
      c.fillStyle = '#14172c'
      c.beginPath()
      c.arc(64, 64, 57, 0, TAU)
      c.fill()
      c.strokeStyle = col
      c.lineWidth = 6
      c.stroke()
      c.fillStyle = col
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '800 82px Barlow,sans-serif'
      c.fillText(text, 64, 61)
    }),
  )
  return new T.SpriteMaterial({ map: tex, depthWrite: false })
}
const pulseColors = [0x62ecff, 0xff3469]
function ring(col, r = 0.94, w = 0.06) {
  const m = mesh(
    null,
    new T.RingGeometry(r, r + w, 46),
    new T.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.86,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  m.rotation.x = -PI * 0.5
  return m
}
function buildKiosk() {
  let r = group(null),
    b = new Batch()
  b.box(0x2d2345, 0, 0.87, 0, 1.06, 1.71, 0.72)
  b.box(0xdb5369, 0, 1.695, 0, 1.119, 0.216, 0.756)
  b.box(0x1b1e32, 0, 1.017, 0, 0.851, 0.806, 0.811)
  b.box(0x9bfdc8, 0, 1.194, 0, 0.668, 0.281, 0.854)
  b.box(0xc1245a, 0, 0.781, 0, 0.604, 0.069, 0.843)
  b.add(r)
  return r
}
export function setupAction(g) {
  const cash = createLoot(),
    kiosk = buildKiosk(),
    dollar = badge('$', '#52f8b0'),
    vault = badge('$', '#ff6285')
  g.loot = []
  g.honk = 0
  g.pulse = 0
  g.pulseCooldown = 0
  g.zapTime = 0
  g.wound = 0
  g.hurt = 0
  g.hold = 0
  g.robCount = 0
  g.raid = null
  g.context = ''
  g.collected = g.collected || 0
  function place(x, z, name = null, i) {
    // Locate each target just outside the nearest wall.
    for (let j = 0; j < 3; j++)
      for (let b of buildings) {
        let dx = x - b.x,
          dz = z - b.z
        if (abs(dx) < b.w + 1.28 && abs(dz) < b.d + 1.28) {
          if (b.w - abs(dx) < b.d - abs(dz)) x = b.x + sign(dx) * (b.w + 1.4)
          else z = b.z + sign(dz) * (b.d + 1.4)
        }
      }
    const root = group(scene, x, 0, z),
      thing = (name ? kiosk : cash).clone()
    root.add(thing)
    const ico = new T.Sprite(name ? vault : dollar)
    root.add(ico)
    ico.position.y = name ? 2.95 : 2.41
    ico.scale.setScalar(1.21)
    const hoop = ring(name ? 0xff5176 : 0x38ffac)
    hoop.position.y = 0.051
    root.add(hoop)
    shadow(root, 1.75, 1.51)
    g.loot.push({
      x,
      z,
      name,
      i,
      thing,
      root,
      ico,
      hoop,
      active: !!name || !(g.collected & (1 << i)),
      cool: 0,
    })
  }
  cashSpots.forEach(([x, z], i) => place(x, z, null, i))
  holdups.forEach(([x, z, name], i) => place(x, z, name, i))
  missionCase = cash.clone()
  scene.add(missionCase)
  missionCase.scale.setScalar(1.54)
  wave = ring(0x63eaff, 0.965, 0.035)
  scene.add(wave)
  flash = mesh(
    scene,
    new T.SphereGeometry(1, 12, 8),
    new T.MeshBasicMaterial({
      color: 0x56cdff,
      wireframe: true,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  )
  beam = mesh(
    scene,
    new T.CylinderGeometry(0.018, 0.031, 1, 7),
    new T.MeshBasicMaterial({ color: 0xeeffff, transparent: true, depthWrite: false }),
  )
  bolt = mesh(
    scene,
    new T.CylinderGeometry(0.069, 0.104, 1, 7),
    new T.MeshBasicMaterial({
      color: 0x2bbfff,
      transparent: true,
      depthWrite: false,
      opacity: 0.47,
      blending: T.AdditiveBlending,
    }),
  )
  aim = new T.Vector3()
  g.attack = () => fire(g)
  g.special = () => emp(g)
}
function visible(a, b) {
  for (let block of buildings) {
    const dx = b.x - a.x,
      dz = b.z - a.z
    if (abs(a.x - block.x) > block.w + abs(dx) || abs(a.z - block.z) > block.d + abs(dz)) continue
    let x1 = (block.x - block.w - a.x) / (dx || 1e-5),
      x2 = (block.x + block.w - a.x) / (dx || 1e-5)
    let z1 = (block.z - block.d - a.z) / (dz || 1e-5),
      z2 = (block.z + block.d - a.z) / (dz || 1e-5)
    if (max(0, min(x1, x2), min(z1, z2)) < min(1, max(x1, x2), max(z1, z2))) return false
  }
  return true
}
function target(g) {
  const p = g.hero
  let closest = null,
    best = 1e5
  for (const car of g.cars) {
    if (car.driver === 'racer' || car.hp <= 0 || car.y > 2.5 || car === g.lastCar || car === g.prize) continue
    const d = dist(p, car)
    if (d > 43) continue
    const angle = abs(delta(g.camYaw, atan2(car.x - p.x, p.z - car.z)))
    if (angle > 0.32 + 1.45 / max(3, d)) continue
    let score = angle * 33 + d * 0.39 - (car.driver === 'police' ? 10 : 0)
    if (score < best && visible(p, car)) {
      closest = car
      best = score
    }
  }
  return closest
}
function zap(g, c, amount, knock = 0) {
  const patrol = c.driver === 'police',
    a = atan2(c.x - g.player.x, g.player.z - c.z)
  if (c.driver === 'traffic') {
    c.driver = 'loose'
    c.spin = knock * 0.03
  }
  c.v *= 0.13
  c.hp = max(0, c.hp - amount)
  c.stun = 2.5
  c.hit = 0.56
  c.side = knock * sin(a - c.a)
  c.v += knock * cos(a - c.a)
  c.sparkTime = 1.15
  g.burst(c.x, 0.92, c.z, 0x67f5ff, 17)
  if (c.hp <= 0) {
    g.burst(c.x, 0.78, c.z, 0xff7327, 28)
    if (!patrol) g.sound('land')
  }
}
const up = new T.Vector3(0, 1, 0)
function shoot(origin, end, hostile = false) {
  let axis = new T.Vector3().subVectors(end, origin)
  const len = axis.length()
  axis.normalize()
  for (let m of [beam, bolt]) {
    m.position.copy(origin).lerp(end, 0.5)
    m.quaternion.setFromUnitVectors(up, axis)
    m.scale.y = len
    m.visible = true
  }
  bolt.material.color.set(pulseColors[hostile ? 1 : 0])
  beam.material.color.set(hostile ? 0xff8d9b : 0xffffff)
  boltTime = 0.215
}
export function fire(g) {
  if (g.car || g.zapTime > 0 || g.down || g.paused) return
  let h = g.hero,
    t = target(g)
  h.a = t ? atan2(t.x - h.x, h.z - t.z) : g.camYaw
  let origin = new T.Vector3(
    h.x + 0.24 * cos(h.a) + 0.55 * sin(h.a),
    h.y + 1.38,
    h.z + 0.24 * sin(h.a) - 0.55 * cos(h.a),
  )
  let end = new T.Vector3(t ? t.x : h.x + sin(h.a) * 37, t ? 0.91 : 1, t ? t.z : h.z - cos(h.a) * 37)
  shoot(origin, end)
  g.zapTime = 0.35
  h.attack = 0.25
  g.pulse = 0.125
  g.sound('pulse')
  g.shake = 0.08
  if (t) {
    zap(g, t, 37, 3.42)
    g.wanted(t.driver === 'police' ? 2 : 1)
  } else g.burst(end.x, end.y, end.z, 0x7affee, 7)
}
export function emp(g) {
  if (!g.car) {
    fire(g)
    return
  }
  if (g.paused || g.down || g.pulseCooldown > 0) return
  if (g.nitro < 40) {
    g.note('Low charge', 'Pulse needs 40% nitro', 1.1)
    return
  }
  const c = g.car
  g.pulse = 0.62
  g.pulseCooldown = 2.05
  g.nitro -= 40
  g.shake = 0.24
  wave.position.set(c.x, c.y + 0.19, c.z)
  flash.position.set(c.x, c.y + 0.32, c.z)
  g.sound('pulse')
  let hit = 0
  for (let o of g.cars) {
    if (o === c || o === g.prize || o.hp <= 0 || dist(o, c) > 20 || !visible(c, o)) continue
    if (o.driver === 'police' || o.driver === 'traffic') {
      zap(g, o, 58, 14)
      hit++
    }
  }
  if (hit) {
    g.wanted(1)
    g.note('Pulse', hit + ' vehicle' + (hit === 1 ? '' : 's') + ' stunned', 1.22)
  }
}
function hurt(g, dmg) {
  if (g.hurt > 0) return
  let p = g.player
  g.hurt = 1.3
  g.wound = 6.5
  g.shake = 0.195
  p.hp -= dmg
  g.sound('land')
  g.burst(p.x, 1, p.z, 0xff5854, 8)
  if (p.hp <= 0) {
    p.hp = 0
    g.rescue(g.car ? 'Wrecked' : 'Knocked out')
  }
}
export function tickAction(g, dt) {
  const p = g.player
  for (let k of ['pulse', 'pulseCooldown', 'zapTime', 'hurt', 'wound']) g[k] = max(0, g[k] - dt)
  if (!g.wound) g.hero.hp = min(100, g.hero.hp + dt * 5.6)
  if (!g.car && (g.keys.KeyJ || g.shooting || g.touch.fire || g.pad.fire)) fire(g)
  for (let c of g.cars) {
    if (c.sparkTime > 0) c.sparkTime -= dt
    if (abs(c.x - p.x) > 22 || abs(c.z - p.z) > 22 || c === g.car) continue
    let d = dist(c, p)
    if (!g.car && d < 2.86) {
      let dx = p.x - c.x,
        dz = p.z - c.z
      let along = clamp(dx * sin(c.a) - dz * cos(c.a), -1.185, 1.185)
      let offsetX = dx - along * sin(c.a),
        offsetZ = dz + along * cos(c.a),
        o = hypot(offsetX, offsetZ)
      if (o < 1.35 && p.y < 0.9) {
        p.x += (offsetX / max(0.001, o)) * (1.35 - o)
        p.z += (offsetZ / max(0.001, o)) * (1.35 - o)
        if (abs(c.v) > 7 && c.driver !== 'loose') hurt(g, 18)
      }
    }
    if (c.driver === 'police' && c.stun <= 0 && d < 17 && (g.stars >= 2 || !g.car) && visible(p, c)) {
      c.taser = (c.taser ?? 1.81) - dt
      if (c.taser < 0) {
        c.taser = 2.8
        if (g.hurt <= 0) {
          shoot(new T.Vector3(c.x, 1.45, c.z), new T.Vector3(p.x, p.y + 0.93, p.z), true)
          hurt(g, g.car ? 6 : 12)
        }
      }
    }
  }
  g.context = ''
  let old = g.raid
  g.raid = null
  for (const o of g.loot) {
    if (o.cool > 0) {
      o.cool -= dt
      if (o.cool <= 0) o.active = true
    }
    if (!o.active || abs(o.x - p.x) > 9 || abs(o.z - p.z) > 9) continue
    let d = dist(o, p)
    if (!o.name && d < (g.car ? 2.922 : 1.78) && p.y < 1.9) {
      o.active = false
      g.collected |= 1 << o.i
      let amount = g.collected === (1 << cashSpots.length) - 1 ? 3500 : 175
      g.reward(amount)
      g.sound('pickup')
      g.burst(o.x, 0.86, o.z, 0x8affc1, 18)
      g.nitro = min(100, g.nitro + 40)
      let n = g.loot.filter((q) => !q.name && !q.active).length
      g.note('Hidden cash', '+$' + amount + '  ·  ' + n + ' / ' + cashSpots.length, 1.92)
      g.save()
    } else if (o.name && d < 7) {
      if (g.car && abs(p.v) < 4.1) g.context = 'Exit to rob ' + o.name
      else if (!g.car && d < 3.46) {
        g.raid = o
        g.context =
          g.hold > 0
            ? 'Taking cash  ·  ' + round(g.hold * 100) + '%'
            : (g.mobile ? 'Hold ROB' : 'Hold E') + '  ·  Rob ' + o.name + '  +$900'
      }
    }
  }
  if (!g.raid || old !== g.raid) g.hold = 0
  if (g.raid && (g.keys.KeyE || g.touch.interact || g.pad.interact)) {
    if (!g.hold) g.sound('alarm')
    g.hold += dt / 1.58
    if (g.hold >= 1) {
      let o = g.raid
      g.robCount++
      o.active = false
      o.cool = 98
      g.hold = 0
      g.raid = null
      g.context = ''
      g.reward(900)
      g.note('Cash grab', '+$900  ·  Lose the patrol')
      g.sound('pickup')
      g.peace = 0
      g.wanted(2)
      g.burst(o.x, 1.4, o.z, 0xffca74, 24)
      g.save()
    }
  } else g.hold = 0
}
export function renderAction(g, dt) {
  const p = g.player
  const cross = $('cross')
  cross.hidden = !!g.car || g.down > 0
  if (!g.car) {
    let t = target(g)
    if (t) aim.set(t.x, 0.97, t.z).project(cam)
    cross.style.left = (t ? 50 + aim.x * 50 : 50) + '%'
    cross.style.top = (t ? 50 - aim.y * 50 : 45) + '%'
    cross.classList.toggle('lock', !!t)
  }
  for (let o of g.loot) {
    o.root.visible = o.active && dist(p, o) < (o.name ? 75 : 60)
    if (!o.root.visible) continue
    let k = sin(g.time * 2.4 + o.x)
    if (!o.name) {
      o.thing.rotation.y = g.time * 1.8
      o.thing.position.y = 0.86 + k * 0.165
    }
    o.ico.visible = o.hoop.visible = !g.photo
    o.ico.position.y = (o.name ? 2.92 : 2.19) + k * 0.15
    o.hoop.scale.setScalar((o.name ? 1.91 : 1.179) + 0.11 * k)
  }
  missionCase.visible = g.job === 3 && !g.stage
  if (missionCase.visible) {
    missionCase.position.set(-69, 0.88 + sin(g.time * 3) * 0.077, 14)
    missionCase.rotation.y = g.time
  }
  wave.visible = flash.visible = g.pulse > 0 && !!g.car && g.pulseCooldown > 1.33
  if (wave.visible) {
    let f = clamp(1 - g.pulse / 0.62, 0, 1)
    wave.scale.setScalar(1 + f * 21)
    wave.material.opacity = 1 - f
    flash.scale.set(2 + 10 * f, 2.5 + f, 2 + 10 * f)
    flash.material.opacity = 0.35 * (1 - f)
  }
  boltTime -= dt
  beam.visible = bolt.visible = boltTime > 0
  beam.material.opacity = boltTime * 4.8
  bolt.material.opacity = boltTime * 2.35
  for (let c of g.cars) if (c.sparkTime > 0 && random() < dt * 17) g.burst(c.x, 1, c.z, 0x65ecff, 3)
}

import { T, scene, group, mesh, PI, TAU, sin, cos, max, min, clamp, hypot, atan2, dist } from './base.js'
import { canvas, texture, night } from './sky.js'
import { Batch } from './geo.js'
const steel = 0x374058,
  ink = 0x191b2e,
  cream = 0xe2e8f1
const axis = new T.Vector3(0, 1, 0),
  target = new T.Vector3(),
  origin = new T.Vector3()
let chopper, rotor, tail, red, lamp, shaft, pool
function body() {
  const p = group(chopper)
  const b = new Batch()
  const hull = [
    [-2.81, 0.215, -0.29, 0.469],
    [-2.62, 0.66, -0.22, 0.874],
    [-1.51, 1.041, 0.075, 1.153],
    [-0.48, 1.155, 0.011, 1.221],
    [1.014, 1.121, 0.023, 1.169],
    [2.078, 0.765, 0.086, 0.812],
    [2.782, 0.314, 0.274, 0.39],
  ]
  const pt = ([z, w, cy, h], i) => [sin((i * TAU) / 10) * w, cy + cos((i * TAU) / 10) * h, z]
  for (let j = 1; j < hull.length; j++) {
    for (let i = 0; i < 10; i++) {
      let a = hull[j - 1],
        c = hull[j],
        v = min(i, 9 - i),
        screen = v < 3 && j >= 2 && j <= 4
      let fill = screen ? 0x265776 : v === 4 ? ink : v === 3 ? cream : steel
      b.quad(pt(a, i), pt(a, i + 1), pt(c, i + 1), pt(c, i), fill)
      if (screen) b.beam(steel, pt(a, i), pt(a, i + 1), 0.067)
    }
  }
  b.cyl(ink, 0, -0.28, -2.808, 0.419, 0.22, 10, 'z')
  b.cyl(steel, 0, 0.98, 0.315, 0.583, 2.881, 9, 'z')
  b.cyl(ink, 0, 1.437, 0.05, 0.13, 1.19, 8)
  b.cyl(steel, 0, 1.828, 0.05, 0.404, 0.19, 8)
  b.beam(steel, [0, 0.277, 1.46], [0, 1.239, 7.61], 0.42, 0.516)
  b.beam(cream, [0, 1.044, 7.206], [0, 2.984, 7.837], 0.31, 0.71)
  b.box(cream, 0, 1.197, 6.578, 3.683, 0.153, 0.467)
  for (let s of [-1, 1]) {
    b.box(0x1d4072, s * 1.111, -0.386, 0.036, 0.084, 0.168, 1.925)
    b.cyl(0xffc03a, s * 1.162, -0.513, -0.151, 0.261, 0.076, 6, 'x')
    b.cyl(ink, s * 0.591, 0.963, 1.226, 0.286, 1.746, 8, 'z')
    for (let j of [-1, 1])
      b.beam(steel, [s * 0.684, -0.827, j * 1.034], [s * 1.219, -1.657, j * 1.155], 0.121)
    b.box(ink, s * 1.22, -1.657, -0.152, 0.14, 0.122, 4.49)
    b.beam(ink, [s * 1.22, -1.657, -2.39], [s * 1.22, -1.36, -2.856], 0.129)
  }
  b.cyl(ink, 0, -1.12, -1.53, 0.388, 0.511, 8)
  b.add(p)
  rotor = group(p, 0, 2.018, 0.05)
  tail = group(p, 0.245, 1.76, 7.425)
  const blades = new Batch(),
    blip = new Batch()
  for (let i = 0; i < 4; i++) {
    let a = (TAU / 4) * i
    blades.beam(steel, [0, 0, 0], [cos(a) * 6.59, 0, sin(a) * 6.59], 0.321, 0.063)
    blades.beam(cream, [cos(a) * 6.256, 0, sin(a) * 6.256], [cos(a) * 6.59, 0, sin(a) * 6.59], 0.337, 0.079)
    blip.beam(ink, [0, 0, 0], [0, cos(a) * 1.22, sin(a) * 1.22], 0.11, 0.173)
  }
  blades.add(rotor)
  blip.add(tail)
  red = mesh(
    p,
    new T.SphereGeometry(0.186, 7, 5),
    new T.MeshBasicMaterial({ color: 0xff2452 }),
    0,
    3.05,
    7.84,
  )
  lamp = mesh(
    p,
    new T.SphereGeometry(0.291, 8, 6),
    new T.MeshBasicMaterial({ color: 0xfffcce }),
    0,
    -1.361,
    -1.533,
  )
}
export function setupAir(g) {
  chopper = group(scene)
  body()
  const halo = texture(
    canvas(128, 128, (c) => {
      let gr = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      gr.addColorStop(0, '#ffffe2e8')
      gr.addColorStop(0.67, '#f7edcbba')
      gr.addColorStop(1, '#ffffdf00')
      c.fillStyle = gr
      c.fillRect(0, 0, 128, 128)
    }),
  )
  pool = mesh(
    scene,
    new T.PlaneGeometry(18.32, 18.32),
    new T.MeshBasicMaterial({
      map: halo,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity: 0.68,
    }),
  )
  pool.rotation.x = -PI * 0.5
  shaft = mesh(
    scene,
    new T.CylinderGeometry(0.196, 7.963, 1, 24, 1, true),
    new T.MeshBasicMaterial({
      color: 0xfff3ce,
      transparent: true,
      opacity: 0.115,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  shaft.renderOrder = 15
  g.air = { x: 0, z: 0, beamX: 0, beamZ: 0, active: false, caught: false }
}
export function tickAir(g, dt) {
  let air = g.air,
    p = g.player,
    t = g.time
  if (g.stars < 3 || g.down > 0 || g.chaseTime < 1.7) {
    air.active = air.caught = false
    return
  }
  const dx = sin(p.a),
    dz = -cos(p.a)
  const tx = p.x + dx * 49 + sin(t * 0.411) * 21,
    tz = p.z + dz * 49 + cos(t * 0.411) * 21
  if (!air.active) {
    air.x = tx
    air.z = tz
    air.beamX = p.x + 18
    air.beamZ = p.z - 13
    air.active = true
  }
  let d = max(0.001, hypot(tx - air.x, tz - air.z)),
    k = min(dt * 1.39, ((27 + g.stars * 2) * dt) / d)
  air.x += (tx - air.x) * k
  air.z += (tz - air.z) * k
  const focusX = p.x + sin(t * 1.26) * 12,
    focusZ = p.z + cos(t * 1.73) * 9.56
  let f = min(1, dt * 1.51)
  air.beamX += (focusX - air.beamX) * f
  air.beamZ += (focusZ - air.beamZ) * f
  air.caught = hypot(p.x - air.beamX, p.z - air.beamZ) < 7.05 && dist(air, p) < 92
}
export function renderAir(g) {
  let a = g.air,
    t = g.time,
    p = g.player
  chopper.visible = shaft.visible = pool.visible = a.active
  if (!a.active) return
  let d = dist(a, p),
    h = 17.42 + sin(0.764 * t) * 2.464
  chopper.position.set(a.x, h, a.z)
  chopper.rotation.order = 'YXZ'
  chopper.rotation.y = atan2(a.x - p.x, p.z - a.z)
  chopper.rotation.z = 0.113 * sin(0.77 * t)
  chopper.rotation.x = -0.1
  rotor.rotation.y = t * 39
  tail.rotation.x = t * 67
  red.visible = (t * 2.64) % 1 > 0.41
  lamp.getWorldPosition(origin)
  target.set(a.beamX, 0.124, a.beamZ)
  pool.position.copy(target)
  shaft.position.copy(origin).lerp(target, 0.5)
  shaft.scale.y = origin.distanceTo(target)
  shaft.quaternion.setFromUnitVectors(axis, origin.sub(target).normalize())
  shaft.material.opacity = (0.074 + 0.022 * night.value) * clamp((108 - d) / 36, 0, 1)
  pool.material.opacity = (0.27 + 0.042 * night.value) * clamp((108 - d) / 36, 0, 1)
}

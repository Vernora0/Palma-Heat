import { T, scene, min, abs, clamp, damp, hypot, atan2, dist, delta } from './base.js'
import { createCar, removeCar } from './traffic.js'
import { canvas, texture } from './sky.js'
const route = [
  [5.71, 114],
  [5.65, 78],
  [5.63, 39],
  [5.54, 21],
  [4.83, 12],
  [1.53, 4.13],
  [-6.83, -1.54],
  [-24, -2.142],
  [-82, -2.167],
  [-121, -2.51],
  [-145, -2.57],
  [-154, -1.71],
  [-160, 2],
  [-163.5, 11],
  [-164.125, 33],
  [-164.125, 92],
  [-164.26, 175],
  [-164.25, 219],
  [-163.88, 232],
  [-159.5, 240],
  [-151, 243.69],
  [-131, 244],
  [-78, 244],
  [-32, 244],
  [1.27, 244],
]
const course = new T.CatmullRomCurve3(route.map(([x, z]) => new T.Vector3(x, 0, z)))
course.arcLengthDivisions = 640
const full = course.getLength()
const pointer = new T.Sprite(
  new T.SpriteMaterial({
    map: texture(
      canvas(192, 96, (c, w) => {
        c.fillStyle = '#261531'
        c.beginPath()
        c.roundRect(8, 6, w - 16, 58, 14)
        c.fill()
        c.fillStyle = '#ff7085'
        c.font = '800 37px Barlow,sans-serif'
        c.textAlign = 'center'
        c.fillText('RIVAL', 96, 48)
        c.beginPath()
        c.moveTo(61, 67)
        c.lineTo(131, 67)
        c.lineTo(96, 96)
        c.fill()
      }),
    ),
    transparent: true,
    depthWrite: false,
  }),
)
pointer.scale.set(2.94, 1.47, 1)
export function prepareRace(g) {
  if (g.rival) removeCar(g, g.rival)
  g.rival = null
  g.pace = 0
  g.ahead = true
  g.rivalTime = 0
  pointer.visible = false
  if (g.job !== 0) return
  const c = createCar('sport', 0x1af2c8, 5.72, 114, 0, 'racer')
  c.owned = true
  c.v = 12
  g.rival = c
  g.cars.push(c)
  if (!pointer.parent) scene.add(pointer)
}
function point(s) {
  return course.getPointAt(clamp(s / full, 0, 1))
}
export function tickRace(g, dt) {
  const c = g.rival
  if (!c || g.job !== 0 || g.jobBeat || g.stage === 0 || g.rivalTime) return
  const p = point(g.pace),
    near = point(g.pace + 2.5),
    far = point(g.pace + 18)
  let angle = atan2(near.x - p.x, p.z - near.z),
    target = atan2(far.x - p.x, p.z - far.z)
  let turning = abs(delta(angle, target))
  c.a = angle
  c.x = p.x
  c.z = p.z
  c.v = damp(c.v, 24.3 - min(13.7, turning * 29), 4.04, dt)
  c.brake = turning > 0.23
  c.roll = clamp(delta(angle, target), -0.111, 0.111)
  g.pace += c.v * dt
  if (g.pace > full - 7) {
    g.rivalTime = g.time
    c.v = 0
  }
  let cum = [0, 0, 111, 212, 271, 414, 518, 619, full]
  const goals = [
    [0, 0],
    [1, 6],
    [-91, 0],
    [-158, 0],
    [-161, 137],
    [-160, 236],
    [-76, 241],
    [0, 240],
  ]
  let q = goals[g.stage]
  if (q) {
    let estimate = cum[g.stage + 1] - hypot(g.player.x - q[0], g.player.z - q[1])
    g.ahead = estimate >= g.pace - 5
  }
}
export function showRival(g) {
  let c = g.rival
  pointer.visible = !g.photo && !!c && g.job === 0 && dist(g.player, c) < 87 && g.jobBeat <= 0
  if (pointer.visible) {
    const k = clamp(dist(g.player, c) * 0.056, 1, 2.3)
    pointer.position.set(c.x, 2.08 + k * 0.774, c.z)
    pointer.scale.set(2.94 * k, 1.47 * k, 1)
  }
}
export function scoreJob(g, j) {
  let pay = j.pay,
    won = g.job === 0 && !g.rivalTime
  if (won) pay += 500
  let line = (won ? 'Rival beaten' : j.name) + '  ·  +$' + pay.toLocaleString('en-US')
  if (j.seconds && g.timer > 0) {
    let secs = j.seconds - g.timer
    let faster = !g.best[g.job] || secs < g.best[g.job]
    if (faster) g.best[g.job] = secs
    line += '  ·  ' + secs.toFixed(1) + 's' + (faster ? ' PB' : '')
  }
  g.lastPay = pay
  g.reward(pay)
  g.note('Job complete', line, 3.49)
}

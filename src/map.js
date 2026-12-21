import { PI, TAU, sin, cos, hypot, atan2, dist, $ } from './base.js'
import { edges, project, ramps } from './nav.js'
import { canvas } from './sky.js'
import { buildings } from './city.js'
import { objective, updateNav } from './jobs.js'
const water = '#236781',
  land = '#303042',
  road = '#777685',
  gold = '#ffd253',
  turq = '#55ead7'
let tiles
export function makeMap() {
  tiles = canvas(1664, 2176, (c) => {
    c.scale(2, 2)
    c.translate(712, 544)
    c.fillStyle = water
    c.fillRect(-720, -550, 900, 1140)
    c.fillStyle = land
    c.fillRect(-674, -504, 730, 1008)
    c.fillStyle = '#4a5560'
    c.fillRect(10, -503, 45, 1006)
    c.fillStyle = '#436467'
    c.fillRect(16, -503, 13, 1006)
    c.fillStyle = water
    c.fillRect(-223, -504, 46, 1008)
    for (let b of buildings) {
      c.fillStyle = b.h > 30 ? '#1c1f32' : '#25273b'
      c.fillRect(b.x - b.w, b.z - b.d, b.w * 2, b.d * 2)
    }
    c.beginPath()
    for (let e of edges) {
      c.moveTo(e.a.x, e.a.z)
      c.lineTo(e.b.x, e.b.z)
    }
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.lineWidth = 18
    c.strokeStyle = '#232635'
    c.stroke()
    c.lineWidth = 14.5
    c.strokeStyle = road
    c.stroke()
    c.lineWidth = 0.85
    c.strokeStyle = '#aaa4ac'
    c.stroke()
    c.fillStyle = '#9c866f'
    c.fillRect(48, -503, 7, 1006)
  })
}
function disc(c, x, y, r, fill, border = null, n = 1) {
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.fillStyle = fill
  c.fill()
  if (border) {
    c.lineWidth = n
    c.strokeStyle = border
    c.stroke()
  }
}
function pointer(c, x, y, angle, size, fill) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.beginPath()
  c.moveTo(0, -size)
  c.lineTo(size * 0.7, size * 0.79)
  c.lineTo(0, size * 0.48)
  c.lineTo(-size * 0.7, size * 0.79)
  c.closePath()
  c.lineWidth = size * 0.24
  c.strokeStyle = '#161625'
  c.stroke()
  c.fillStyle = fill
  c.fill()
  c.restore()
}
function mark(c, x, y, r, col, icon) {
  c.save()
  c.translate(x, y)
  if (icon) {
    disc(c, 0, 0, r, col, '#15162c', 2.3)
    c.fillStyle = '#15142b'
    c.font = '800 ' + r * 1.28 + 'px Barlow'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.fillText(icon, 0, -0.5)
  } else {
    c.rotate(PI * 0.25)
    c.strokeStyle = '#18132a'
    c.lineWidth = 3
    c.strokeRect(-r, -r, r * 2, r * 2)
    c.fillStyle = col
    c.fillRect(-r, -r, r * 2, r * 2)
    c.fillStyle = '#241f39'
    c.fillRect(-r * 0.4, -r * 0.4, r * 0.8, r * 0.8)
  }
  c.restore()
}
function drawMap(c, g, big) {
  const p = g.player,
    W = c.canvas.width,
    H = c.canvas.height,
    S = big ? 0.993 : 1.46,
    a = big ? 0 : -g.camYaw,
    X = big ? -309 : p.x,
    Z = big ? 0 : p.z
  const transform = (o) => {
    let dx = (o.x - X) * S,
      dz = (o.z - Z) * S
    return [W * 0.5 + dx * cos(a) - dz * sin(a), H * 0.5 + dz * cos(a) + dx * sin(a)]
  }
  c.save()
  c.clearRect(0, 0, W, H)
  if (!big) {
    c.beginPath()
    c.arc(230, 230, 215, 0, TAU)
    c.clip()
  }
  c.fillStyle = water
  c.fillRect(0, 0, W, H)
  c.save()
  c.translate(W * 0.5, H * 0.5)
  c.rotate(a)
  c.scale(S, S)
  c.translate(-X, -Z)
  c.drawImage(tiles, -712, -544, 832, 1088)
  c.restore()
  if (big) {
    c.fillStyle = '#fff8'
    c.textAlign = 'center'
    c.font = 'italic 700 22px Cond'
    for (let [name, x, z] of [
      ['NORTH BEACH', -40, -360],
      ['MIRAGE HEIGHTS', -80, -120],
      ['WEST END', -520, -183],
      ['SOLANA BEACH', -40, 119],
      ['DOWNTOWN', -360, 39],
      ['PORT AZUL', -560, 363],
      ['CORAL POINT', -49, 440],
      ['SUNDOWN', -355, 280],
    ])
      c.fillText(name, ...transform({ x, z }))
  }
  for (const r of ramps) {
    if (!big && dist(r, p) > 170) continue
    let [x, y] = transform(r)
    c.save()
    c.translate(x, y)
    c.rotate(a + atan2(r.dx, -r.dz))
    c.strokeStyle = '#66e9e3'
    c.lineWidth = big ? 3 : 3.8
    c.beginPath()
    c.moveTo(-8, 3)
    c.lineTo(0, -5)
    c.lineTo(8, 3)
    c.stroke()
    c.restore()
  }
  for (const b of g.boats)
    if (b !== g.car && (big || dist(p, b) < 115)) {
      const [x, y] = transform(b)
      mark(c, x, y, big ? 10 : 13, '#7bd8ff', 'B')
    }
  let nav = g.navigation
  if (nav) {
    c.beginPath()
    for (let [i, t] of nav.points.entries()) {
      let uv = transform(i ? t : p)
      if (i) c.lineTo(...uv)
      else c.moveTo(...uv)
    }
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.lineWidth = big ? 9 : 13
    c.strokeStyle = '#18142b9a'
    c.stroke()
    c.lineWidth = big ? 5.5 : 8
    c.strokeStyle = g.pin ? '#ee84fe' : gold
    c.stroke()
  }
  for (let o of g.cars) {
    if (o === g.rival) {
      mark(c, ...transform(o), big ? 9 : 11, '#ff7194', 'R')
      continue
    }
    let cop = o.driver === 'police'
    if (!cop && (o !== g.lastCar || g.car === o)) {
      if (!g.car && !big && dist(o, p) < 80) disc(c, ...transform(o), 4.1, '#e8edf6', '#1e1f32', 2)
      continue
    }
    let [x, y] = transform(o)
    if (cop) disc(c, x, y, big ? 8 : 10, (g.time * 4) % 2 > 1 ? '#ff475d' : '#529bff', 'white', 2.1)
    else mark(c, x, y, big ? 12 : 15, '#e1e6ff', 'C')
  }
  if (g.loot)
    for (const o of g.loot)
      if (o.active && (big || dist(o, p) < 103))
        mark(c, ...transform(o), big ? 10 : 13, o.name ? '#ff6683' : turq, '$')
  if (g.air.active) {
    disc(c, ...transform({ x: g.air.beamX, z: g.air.beamZ }), 10, '#ff88464f', '#ffe98b', 1.4)
    mark(c, ...transform(g.air), big ? 11 : 13, '#ff737e', 'H')
  }
  let target = nav?.end || objective(g)
  if (target) {
    let [x, y] = transform(target)
    if (!big) {
      let dx = x - 230,
        dy = y - 230,
        d = hypot(dx, dy)
      if (d > 193) {
        x = 230 + (dx / d) * 193
        y = 230 + (dy / d) * 193
      }
    }
    mark(c, x, y, big ? 10.5 : 13, g.pin ? '#ee84fe' : gold)
  }
  pointer(c, ...transform(p), a + p.a, big ? 20 : 27, '#fff')
  c.restore()
  if (!big) {
    c.beginPath()
    c.arc(230, 230, 215, 0, TAU)
    c.lineWidth = 11
    c.strokeStyle = '#101120cc'
    c.stroke()
    c.lineWidth = 3
    c.strokeStyle = g.stars ? ((g.time * 3) % 2 < 1 ? '#ef5566' : '#459ffa') : '#fff8'
    c.stroke()
    const x = 230 + 201 * sin(a),
      y = 230 - 201 * cos(a)
    disc(c, x, y, 23, '#15182c', '#ffffff94', 2)
    c.fillStyle = '#fff'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '800 26px Barlow'
    c.fillText('N', x, y - 1)
  }
}
export function radar(g) {
  drawMap($('radar').getContext('2d'), g, false)
}
export function atlas(g) {
  updateNav(g)
  drawMap($('map').getContext('2d'), g, true)
}
export function pin(g, e) {
  const rect = $('map').getBoundingClientRect()
  let x = (((e.clientX - rect.left) / rect.width - 0.5) * 1000) / 0.993 - 309,
    z = (((e.clientY - rect.top) / rect.height - 0.5) * 1140) / 0.993
  const t = project({ x, z })
  if (g.pin && dist(t, g.pin) < 23) g.pin = null
  else if (x > 54 && x < 160 && g.car?.boat) g.pin = { x, z }
  else if (t.off < 85) g.pin = { x: t.x, z: t.z }
  else g.pin = null
  g.navigation = null
  atlas(g)
  $('mapCaption').textContent = g.pin
    ? 'Waypoint set  ·  Tap again to clear'
    : 'Click the map to drop a waypoint'
}

import { T, renderer, group, max, min, clamp, round, $, resize, lite } from './base.js'
import { makeCar, specs } from './cars.js'
import { texture, canvas } from './sky.js'
import { Batch, basic } from './geo.js'

const studio = new T.Scene(),
  eye = new T.PerspectiveCamera(34, 1, 0.05, 100)
let rig,
  selected,
  angle = 0.831,
  wasShowing = false,
  isDragging = false,
  mx = 0
const previews = new Map()
function initStudio() {
  studio.background = texture(
    canvas(16, 1024, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#15152a')
      g.addColorStop(0.33, '#593049')
      g.addColorStop(0.56, '#c5666c')
      g.addColorStop(0.75, '#8d3e5e')
      g.addColorStop(1, '#211a37')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
    }),
  )
  const sun = new T.DirectionalLight(0xfff0df, 2.41),
    rim = new T.DirectionalLight(0xc2d7ff, 2.56),
    fill = new T.DirectionalLight(0xff7172, 1.5)
  sun.position.set(4, 7, 3)
  rim.position.set(-9, 2.8, -4)
  fill.position.set(-1, 1, 7)
  studio.add(sun, rim, fill, new T.HemisphereLight(0xf5f6ff, 0x747395, 1.881))
  const b = new Batch(),
    glow = new Batch()
  b.cyl(0x323046, 0, -0.253, 0, 4.235, 0.502, 84)
  b.cyl(0x1f1d2d, 0, -0.493, 0, 4.353, 0.194, 84)
  glow.cyl(0xf59a57, 0, -0.092, 0, 4.252, 0.047, 84, 'y', 4.25, false)
  b.box(0x121325, 0, -0.779, 0, 39, 0.1, 35)
  for (let i = -6; i <= 6; i++) {
    b.box(0x262341, i * 2, -0.189, -6.48, 1.997, 5.32, 0.859)
    b.box(0x353052, i * 2, -0.51, -6.48, 2.026, 1.925, 0.913)
    glow.box(i > 0 ? 0x4be4d5 : 0xff727c, i * 2 + 0.93, 0.822, -5.9, 0.038, 3.285, 0.068)
  }
  glow.box(0xff7d84, 0, 0.49, -5.88, 29, 0.06, 0.034)
  glow.box(0xfcae9a, 0, 0.33, -5.89, 29, 0.022, 0.034)
  b.add(studio)
  glow.add(studio, basic)
  rig = group(studio)
  let el = $('garageView')
  el.addEventListener('pointerdown', (e) => {
    isDragging = true
    mx = e.clientX
    el.setPointerCapture(e.pointerId)
  })
  el.addEventListener('lostpointercapture', () => (isDragging = false))
  el.addEventListener('pointermove', (e) => {
    if (!isDragging) return
    angle += (e.clientX - mx) * 0.013
    mx = e.clientX
    draw()
  })
  addEventListener('resize', () => {
    if (wasShowing) draw()
  })
}
function draw() {
  if (!wasShowing) return
  const el = $('garageView'),
    w = max(1, el.clientWidth),
    h = max(1, el.clientHeight)
  let scale = lite ? 1 : min(1.7, devicePixelRatio * 1.36)
  el.width = round(w * scale)
  el.height = round(h * scale)
  eye.aspect = w / h
  eye.updateProjectionMatrix()
  eye.position.set(0, 2.76, clamp(10.95 / eye.aspect, 8.35, 24.85))
  eye.lookAt(0, 0.757, 0)
  rig.rotation.y = angle
  renderer.setPixelRatio(1)
  renderer.setSize(el.width, el.height, false)
  renderer.render(studio, eye)
  el.getContext('2d').drawImage(renderer.domElement, 0, 0)
}
export function showroom(g, open) {
  $('atlas').hidden = open
  $('showroom').hidden = !open
  if (!open) {
    if (wasShowing) {
      wasShowing = false
      renderer.domElement.style.visibility = ''
      resize()
    }
    return
  }
  if (!rig) initStudio()
  const c = g.car,
    type = c.type
  if (!previews.has(type)) {
    let m = makeCar(c.paint, type)
    rig.add(m)
    previews.set(type, m)
  }
  for (const m of previews.values()) m.visible = false
  selected = previews.get(type)
  selected.visible = true
  selected.userData.paint.material.color.set(c.paint)
  $('garageTitle').textContent = specs[type].name
  $('garageStats').innerHTML = [
    ['TOP SPEED', round(c.spec.top * 2.237) + ' mph'],
    ['GRIP', round(c.spec.grip * 10) + '%'],
    ['CONDITION', round(c.hp) + '%'],
  ]
    .map(([k, v]) => '<span>' + k + '<strong>' + v + '</strong></span>')
    .join('')
  wasShowing = true
  renderer.domElement.style.visibility = 'hidden'
  draw()
}
export function prepareCar(g, c) {
  if (!c || c.boat) return
  const rec = g.fleet[c.type]
  let base = specs[c.type],
    power = rec?.power || 0,
    grip = rec?.grip || 0
  c.spec = {
    ...base,
    top: base.top * (1 + 0.04 * power),
    acc: base.acc * (1 + 0.13 * power),
    grip: base.grip + 0.74 * grip,
    turn: base.turn + grip * 0.077,
  }
  c.armor = rec?.armor || 0
}
export function deliver(g, c) {
  if (!g.fleet[c.type]) g.fleet[c.type] = { color: c.paint }
  c.paint = g.fleet[c.type].color
  prepareCar(g, c)
  g.preferred = c.type
}

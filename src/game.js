import { togglePhoto, photoCamera, photoKeys, setupPhoto } from './photo.js'
import { deliver } from './showroom.js'
import { setupAir, tickAir, renderAir } from './air.js'
import { tickRace, showRival } from './race.js'
import { night } from './sky.js'
import { setupMarina, tryBoat, driveBoat, renderMarina } from './marina.js'
import { setupControls, gamepad, syncTouch } from './controls.js'
import { setupAction, tickAction, renderAction } from './action.js'
import { setupEffects, effects, nightLights } from './effects.js'
import { setupAudio, updateAudio, radio } from './sound.js'
import {
  moving,
  scene,
  cam,
  renderer,
  PI,
  cos,
  sin,
  min,
  max,
  abs,
  clamp,
  round,
  damp,
  delta,
  dist,
  $,
  quality,
  setQuality,
  atan2,
} from './base.js'
import { makeWorld, collide, updateWorld } from './world.js'
import { populate, updatePeople, renderPeople, makePerson } from './models.js'
import { project, isWater } from './nav.js'
import { createCar, spawnTraffic, driveTraffic, renderCars, drivePlayer, switchCar } from './traffic.js'
import { wanted, updatePolice, clearHeat } from './law.js'
import { setJob, tickJob, updateNav } from './jobs.js'
import { setupUI, drawUI, showMenu } from './ui.js'

const keys = {}
let last = 0
const g = {
  car: null,
  hero: { x: 0, y: 0, z: 0, a: 0, v: 0, vy: 0, hp: 100 },
  time: 0,
  camYaw: 0,
  orbit: 0,
  orbitTime: 0,
  pitch: 0,
  money: 250,
  best: {},
  fleet: { sport: { color: 0xff3527 } },
  preferred: 'sport',
  stars: 0,
  nitro: 100,
  drift: 0,
  driftTimer: 0,
  job: 0,
  stage: 0,
  peace: 0,
  capture: 0,
  evade: 0,
  incident: 0,
  closest: 1e5,
  flash: 0,
  down: 0,
  gateFlash: 0,
  shake: 0,
  free: false,
  completed: 0,
  paused: false,
  active: 0,
  lastInput: 0,
  toast: 0,
  keys,
  camMode: 0,
  input: { turn: 0, acc: 0, shift: false, hand: false },
  touch: {},
  settings: { audio: true, radio: 1 },
  get player() {
    return this.car || this.hero
  },
  sound() {},
  reward(amount) {
    this.money += amount
  },
  note(title, sub = '', duration = 2.35) {
    this.toast = duration
    this.headline = title
    this.subtitle = sub
  },
  wanted(n) {
    wanted(this, n)
  },
  save() {
    try {
      localStorage.setItem(
        'PalmaHeat-1',
        JSON.stringify({
          fleet: this.fleet,
          preferred: this.preferred,
          best: this.best,
          collected: this.collected,
          completed: this.completed,
          money: this.money,
          settings: this.settings,
        }),
      )
    } catch {}
  },
  rescue(reason) {
    if (this.down) return
    this.down = 2.32
    this.downReason = reason
    this.money = max(0, this.money - 150)
    clearHeat(this)
    this.sound('fail')
  },
  restart() {
    let c = this.car?.boat ? this.lastCar : this.car || this.lastCar
    this.hero.swim = false
    let origin = project(this.player)
    if (isWater(this.player) || this.downReason === 'Stuck') {
      origin = { x: round(this.player.x / 80) * 80, z: round(this.player.z / 80) * 80 }
      origin.x = clamp(origin.x, -640, 0)
      origin.z = clamp(origin.z, -480, 480)
    }
    if (c) {
      c.x = origin.x + 2.46
      c.z = origin.z
      c.a = 0
      c.y = c.v = c.vy = c.side = c.roll = c.pitch = c.tilt = c.turn = c.air = 0
      c.boost = false
      c.prevRamp = null
      c.hp = 100
      c.driver = 'player'
      this.car = c
    }
    this.hero.hp = 100
    this.camYaw = 0
    this.orbit = 0
    this.pitch = 0
    this.nitro = 100
    this.cooldown = false
    this.down = 0
    this.peace = 4
    this.note('Back on the road', this.downReason === 'Stuck' ? 'Vehicle recovered' : 'Recovery  ·  −$150')
  },
}
function controls() {
  const k = keys,
    v = g.input,
    t = g.touch
  v.turn = clamp(
    (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + (t.turn || 0) + (g.pad.turn || 0),
    -1,
    1,
  )
  v.acc = clamp(
    (k.KeyW || k.ArrowUp || t.gas ? 1 : 0) -
      (k.KeyS || k.ArrowDown || t.reverse ? 1 : 0) +
      (t.acc || 0) +
      (g.pad.acc || 0),
    -1,
    1,
  )
  v.hand = k.Space || t.space || g.pad.hand || false
  v.shift = k.ShiftLeft || k.ShiftRight || t.shift || g.pad.shift || false
  if (v.turn || v.acc || v.hand || v.shift) {
    g.active += 1
    g.lastInput = g.time
  }
}
function action(code) {
  if (g.photo) {
    photoKeys(g, code)
    return
  }
  if (code === 'KeyV') {
    togglePhoto(g)
    return
  }
  if (code === 'Escape' || code === 'KeyM' || code === 'KeyP') {
    showMenu(g, !g.paused)
    return
  }
  if (code === 'KeyG') {
    showMenu(
      g,
      !g.paused || !document.querySelector('[data-tab="garage"]').classList.contains('selected'),
      'garage',
    )
    return
  }
  if (g.paused || g.down) return
  if (code === 'KeyF' || (code === 'KeyE' && !g.raid)) {
    if (!tryBoat(g)) switchCar(g)
  }
  if (code === 'KeyJ' && !g.car) g.attack()
  if (code === 'KeyX' && g.car) g.special()
  if (code === 'Space' && !g.car && g.hero.y < 0.02) {
    g.hero.vy = 6.45
    g.sound('jump')
  }
  if (code === 'KeyR') {
    g.downReason = 'Stuck'
    g.restart()
  }
  if (code === 'KeyC') {
    g.camMode = (g.camMode + 1) % 3
    g.orbit = g.pitch = 0
  }
  if (code === 'KeyH') {
    g.honk = 0.45
    g.sound('horn')
  }
  if (code === 'KeyT') radio(g)
  if (code === 'KeyN') {
    g.settings.night = !g.settings.night
    g.note(g.settings.night ? 'Midnight' : 'Golden hour', 'Palma Bay')
    g.save()
  }
  if (code === 'KeyQ') {
    setQuality((quality + 1) % 3)
    g.note(['Performance', 'Balanced', 'High detail'][quality], 'Graphics  ·  Q')
  }
}
g.action = action
function bindInput() {
  const block = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'Tab']
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (block.includes(e.code) && !g.paused) e.preventDefault()
    keys[e.code] = true
    if (!e.repeat) action(e.code)
  })
  addEventListener('keyup', (e) => (keys[e.code] = false))
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false
    g.touch = {}
    g.drag = false
    g.shooting = false
  })
  addEventListener('pagehide', () => g.save())
  addEventListener('visibilitychange', () => {
    if (document.hidden && !g.photo && g.active > 0) showMenu(g, true)
  })
  const el = renderer.domElement
  el.addEventListener('contextmenu', (e) => e.preventDefault())
  el.addEventListener('pointerdown', (e) => {
    if (g.paused) return
    if (!g.photo && !g.car && e.pointerType === 'mouse' && e.button === 0) {
      g.shooting = true
      g.attack()
    }
    g.drag = e.pointerId
    g.mx = e.clientX
    g.my = e.clientY
    el.setPointerCapture(e.pointerId)
  })
  el.addEventListener('pointermove', (e) => {
    if (g.drag !== e.pointerId || g.paused) return
    let dx = (e.clientX - g.mx) * 0.006,
      dy = (e.clientY - g.my) * 0.004
    if (g.photo) {
      g.camYaw -= dx
      g.photo.pitch = clamp(g.photo.pitch - dy, -0.21, 1.42)
      g.photo.dirty = true
    } else {
      if (g.car) {
        g.orbit -= dx
        g.orbitTime = 1.6
      } else g.camYaw -= dx
      g.pitch = clamp(g.pitch - dy, -0.13, 0.73)
    }
    g.mx = e.clientX
    g.my = e.clientY
  })
  el.addEventListener('lostpointercapture', () => {
    g.drag = false
    g.shooting = false
  })
}
function walk(dt) {
  const h = g.hero,
    { acc, turn, shift } = g.input
  const speed = (shift ? 9.2 : 5.39) * (h.swim ? 0.739 : 1)
  h.v = damp(h.v, acc || turn ? speed : 0, 18, dt)
  if (acc || turn) {
    let target = g.camYaw + atan2(turn, acc)
    h.a += delta(h.a, target) * (1 - Math.exp(-17 * dt))
  }
  h.x += sin(h.a) * h.v * dt
  h.z -= cos(h.a) * h.v * dt
  h.x = clamp(h.x, -670, 157)
  h.z = clamp(h.z, -497, 497)
  if (h.x < 54) collide(h, 0.36, true)
  let onPier = g.boats.some((_, i) => abs(h.z - [-398, -189, 4, 204, 391][i]) < 1.55) && h.x < 57.446
  h.swim = !!(isWater(h) && !onPier)
  if (h.swim) {
    h.vy = 0
    h.y = -1.886 + 0.05 * sin(g.time * 4.5)
  } else {
    h.vy -= 18 * dt
    h.y = max(0, h.y + h.vy * dt)
    if (h.y === 0) h.vy = 0
  }
}
function tick(dt) {
  if (!dt) return
  g.time += dt
  g.toast = max(0, g.toast - dt)
  g.gateFlash = max(0, g.gateFlash - dt)
  g.shake *= Math.exp(-dt * 6.5)
  if (g.down) {
    g.down -= dt
    if (g.down <= 0) g.restart()
    return
  }
  controls()
  if (g.car?.boat) driveBoat(g, dt)
  else if (g.car) drivePlayer(g, dt)
  else walk(dt)
  g.honk = max(0, (g.honk || 0) - dt)
  updatePeople(g, dt)
  tickRace(g, dt)
  driveTraffic(g, dt)
  tickAir(g, dt)
  updatePolice(g, dt)
  if (!g.down) tickAction(g, dt)
  if (!g.down) tickJob(g, dt)
}
function camera(dt) {
  const p = g.player,
    c = g.car
  let v = abs(p.v)
  g.orbitTime -= dt
  if (c) {
    if (g.orbitTime <= 0 && !g.drag) {
      g.orbit = damp(g.orbit, 0, 5, dt)
      g.pitch = damp(g.pitch, 0, 4, dt)
    }
    const target = c.a + g.orbit + (keys.KeyB || g.pad.rear ? PI : 0)
    g.camYaw += delta(g.camYaw, target) * (1 - Math.exp(-(g.drag ? 17 : 7.5) * dt))
  }
  if (!c && (keys.KeyZ || keys.KeyX)) g.camYaw += (keys.KeyX ? 1 : -1) * dt * 2.4
  const y = g.camYaw,
    dx = sin(y),
    dz = -cos(y)
  let d = c ? [7.65, 9.53, 4.37][g.camMode] : 4.22
  let height = c ? [2.88, 4.52, 1.79][g.camMode] : 2.18
  if (c?.boat) {
    d += 2.14
    height += 1.12
  }
  // Mount the bonnet view above the windscreen, with clearance for pitch on ramps.
  if (c && g.camMode === 2) {
    d = c.boat ? -0.53 : -0.78
    height =
      (c.boat
        ? 1.955
        : c.type === 'van'
          ? 2.32
          : c.type === 'suv'
            ? 2.03
            : c.type === 'police'
              ? 1.81
              : c.type === 'sedan'
                ? 1.64
                : 1.5) +
      max(0, c.pitch) * 1.25
  }
  if (!c && p.swim) height = 3.5
  let fov = (c ? 60 : 59) + min(8, v * 0.17) + (c?.boost ? 7 : 0)
  cam.fov = damp(cam.fov, fov, 6.8, dt)
  cam.updateProjectionMatrix()
  if (c && g.camMode !== 2) {
    height += v * 0.019
    d += v * 0.026
  }
  let lift = clamp(g.pitch, -0.13, 0.73)
  let ty = p.y + (c ? 1.08 : 1.28)
  if (!c && p.swim) ty = -0.62
  let look = c ? 6 : 3.32
  let focusX = p.x + dx * look,
    focusZ = p.z + dz * look
  let h = height + p.y + lift * d
  let back = d
  for (let l = 0.6; l <= d; l += 0.44) {
    let probe = { x: p.x - dx * l, z: p.z - dz * l }
    if (collide(probe, 0.21)) {
      back = max(0.27, l - 0.34)
      break
    }
  }
  if (back < d && c) {
    h += min(2.74, (d - back) * 0.83)
    look = 1.3
    focusX = p.x + dx * look
    focusZ = p.z + dz * look
  }
  let s = g.shake
  cam.position.set(
    p.x - dx * back + (Math.random() - 0.5) * s,
    h + (Math.random() - 0.5) * s,
    p.z - dz * back + (Math.random() - 0.5) * s,
  )
  cam.lookAt(focusX, ty - lift * look, focusZ)
  cam.rotateZ(c ? -c.roll * 0.277 : 0)
  cam.updateMatrixWorld()
}
function render(dt) {
  if (g.photo) {
    dt = 0
    photoCamera(g)
  } else {
    moving((g.active > 0 && g.time - g.lastInput < 3) || g.stars > 0 || abs(g.player.v) > 1 || !!g.drag)
    night.value = damp(night.value, g.settings.night ? 1 : 0, 2.51, dt)
    camera(dt)
  }
  renderPeople(g)
  updateNav(g)
  updateWorld(g.time, g.camYaw)
  renderAir(g)
  renderMarina(g, dt)
  renderCars(g)
  showRival(g)
  renderAction(g, dt)
  effects(g, dt)
  nightLights(g)
  drawUI(g)
  syncTouch(g)
  renderer.render(scene, cam)
}
function simulate(dt) {
  const n = max(1, Math.ceil(dt * 75))
  for (let i = 0; i < n; i++) tick(dt / n)
}
function frame(now) {
  let dt = last ? clamp((now - last) / 1000, 0, 0.18) : 0.016
  last = now
  if (!g.photo) gamepad(g, dt)
  updateAudio(g)
  if (g.photo) {
    if (g.photo.dirty) render(0)
  } else if (!g.paused) {
    simulate(dt)
    render(dt)
  }
  requestAnimationFrame(frame)
}
async function start() {
  await Promise.all(
    ['400 36px Script', '700 24px Cond', '800 20px Barlow'].map((f) => document.fonts.load(f)),
  )
  try {
    let save = JSON.parse(localStorage.getItem('PalmaHeat-1'))
    if (save) {
      if (save.fleet && save.fleet[save.preferred]) {
        g.fleet = save.fleet
        g.preferred = save.preferred
      }
      g.best = save.best || {}
      g.collected = save.collected || 0
      g.completed = save.completed
      g.money = save.money
      Object.assign(g.settings, save.settings)
    }
  } catch {}
  night.value = g.settings.night ? 1 : 0
  makeWorld()
  const car = createCar(g.preferred, 0xff3527, 2.52, 202)
  deliver(g, car)
  car.driver = 'player'
  car.owned = true
  g.heroMesh = makePerson()
  g.car = car
  g.lastCar = car
  g.prize = createCar('muscle', 0xffb01c, -87.25, 183, 0)
  g.cars = [car, g.prize, ...spawnTraffic().filter((c) => dist(c, g.prize) > 5.2)]
  populate(g)
  setJob(g, 0)
  setupAir(g)
  setupMarina(g)
  setupControls(g)
  setupAction(g)
  setupEffects(g)
  setupAudio(g)
  setupUI(g)
  setupPhoto(g)
  bindInput()
  frame(performance.now())
}
start().catch((e) => {
  console.error(e.stack)
  $('loadtext').textContent = 'Unable to start. ' + e.message
})

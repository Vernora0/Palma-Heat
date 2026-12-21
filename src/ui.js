import { nearbyBoat } from './marina.js'
import {
  T,
  scene,
  cam,
  mesh,
  group,
  PI,
  sin,
  max,
  min,
  abs,
  clamp,
  round,
  dist,
  $,
  atan2,
  delta,
  floor,
} from './base.js'
import { jobs, objective, jobText } from './jobs.js'
import { district, route } from './nav.js'
import { nearbyCar } from './traffic.js'
import { setupMenu, showMenu } from './menu.js'
import { radar } from './map.js'
export { showMenu }
const label = (id, text) => {
  let el = $(id)
  if (el.textContent !== text) el.textContent = text
}
const content = (id, html) => {
  let el = $(id)
  if (el._last !== html) {
    el.innerHTML = html
    el._last = html
  }
}
const pct = (id, value) => ($(id).style.width = clamp(value, 0, 100) + '%')
const yellow = '#ffcf55',
  purple = '#fa87ff'
let ring,
  gates,
  wash,
  previous = 0,
  deltaCash = 0,
  deltaTime = 0,
  radarTime = -1
let v3 = new T.Vector3()
function key(code, name) {
  return '<span><kbd>' + code + '</kbd>' + name + '</span>'
}
function arrowSign(c) {
  return '<svg viewBox="0 0 36 36"><path d="M3 8l15 10L33 8v9L18 28 3 17z" fill="' + c + '"/></svg>'
}
export function setupUI(g) {
  setupMenu(g)
  previous = g.money
  ring = group(scene)
  const light = new T.MeshBasicMaterial({
    color: yellow,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const soft = new T.MeshBasicMaterial({
    color: yellow,
    transparent: true,
    opacity: 0.251,
    depthWrite: false,
    side: T.DoubleSide,
  })
  gates = mesh(ring, new T.TorusGeometry(5.24, 0.105, 8, 64, PI), light, 0, 0.05, 0)
  wash = mesh(ring, new T.TorusGeometry(5.24, 0.365, 8, 64, PI), soft, 0, 0.05, 0)
  mesh(
    ring,
    new T.CircleGeometry(5.24, 48, 0, PI),
    new T.MeshBasicMaterial({
      color: 0xffc341,
      opacity: 0.108,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    0,
    0.04,
    0,
  )
  mesh(ring, new T.RingGeometry(4.69, 5.25, 44), light, 0, 0.082, 0).rotation.x = -PI * 0.5
  $('loading').hidden = true
  $('hud').hidden = false
  $('locator').innerHTML = '<span></span>' + arrowSign(yellow)
}
function worldMarker(g) {
  const p = g.player,
    nav = g.navigation,
    t = nav?.end
  const l = $('locator')
  ring.visible = !!t
  l.hidden = !t
  if (!t) return
  let D = dist(p, t),
    bearing = atan2(t.x - p.x, p.z - t.z)
  ring.position.set(t.x, 0, t.z)
  ring.rotation.y = -bearing
  let scale =
    g.job === 5 && p.boat ? 1.54 : g.job === 3 && !g.stage ? 0.44 : g.job === 1 && !g.stage ? 0.69 : 1
  ring.scale.setScalar(scale)
  gates.material.color.set(g.pin ? purple : yellow)
  wash.material.color.copy(gates.material.color)
  wash.material.opacity = 0.195 + sin(g.time * 3) * 0.084
  const dir = delta(g.camYaw, bearing),
    front = abs(dir) < PI * 0.48
  v3.set(t.x, 5.24 * scale + 0.6 + 0.23 * sin(g.time * 2.6), t.z).project(cam)
  const x = clamp(front ? v3.x : Math.sign(dir), -0.88, 0.88),
    y = front ? clamp(v3.y, -0.26, 0.52) : 0
  l.hidden = D < 10.6 || g.down > 0 || (g.toast > 0 && y > 0.2)
  l.style.left = (x * 0.5 + 0.5) * 100 + '%'
  l.style.top = (0.5 - y * 0.5) * 100 + '%'
  l.children[0].textContent = round(D) + ' m'
  l.children[1].style.transform = abs(x) > 0.865 ? 'rotate(' + -90 * Math.sign(x) + 'deg)' : 'none'
  l.querySelector('path').setAttribute('fill', g.pin ? purple : yellow)
}
function directions(g) {
  const nav = g.navigation,
    p = g.player
  let txt = ''
  if (nav) {
    let pts = nav.points.filter((o) => dist(o, p) > 10)
    let next = pts[0],
      after = next && pts.find((o) => dist(o, next) > 15)
    if (next && !after && !g.pin && g.job !== 5 && g.job >= 0 && jobs[g.job]?.points[g.stage + 1]) {
      const [x, z] = jobs[g.job].points[g.stage + 1]
      after = route(next, { x, z }).find((o) => dist(o, next) > 16)
    }
    if (next) {
      let a = atan2(next.x - p.x, p.z - next.z),
        dir = delta(g.camYaw, a),
        m = dist(next, p)
      let t = after ? delta(a, atan2(after.x - next.x, next.z - after.z)) : 0
      function icon(right, uturn = false) {
        return (
          '<svg width="23" height="23" viewBox="0 0 26 26" style="transform:scaleX(' +
          (right ? 1 : -1) +
          ')" fill="none" stroke="#ffcb52" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
          (uturn ? 'M21 23V10a7 7 0 0 0-14 0v6m-5-5 5 6 5-6' : 'M6 23v-9q0-6 6-6h10M16 2l6 6-6 6') +
          '"/></svg>'
        )
      }
      if (abs(dir) > 2.07) txt = icon(true, true) + ' Turn around'
      else if (abs(dir) > 0.69) txt = icon(dir > 0) + ' ' + round(m) + ' m'
      else if (after && abs(t) > 0.51 && m < 98) txt = icon(t > 0) + ' ' + (m < 15 ? 'Now' : round(m) + ' m')
    }
  }
  content('guidance', txt)
}
function speedometer(g) {
  const c = g.car
  $('dash').hidden = !c
  if (!c) return
  let speed = round(abs(c.v) * 2.237)
  label('gear', c.v < -0.4 ? 'R' : speed < 1 ? 'N' : String(clamp(1 + floor(speed / 25), 1, 6)))
  label('mph', String(speed))
  label('ride', c.spec.name)
  pct('nitro', g.nitro)
  $('nitro').style.background = g.cooldown ? '#ec725a' : c.boost ? '#f4fdff' : '#59efdb'
}
function info(g) {
  let stars = ''
  for (let i = 0; i < 5; i++) {
    const on = i < g.stars
    stars +=
      '<svg viewBox="0 0 30 30"><path d="m15 2 4.1 8.2 9.1 1.3-6.6 6.5 1.55 9.1-8.15-4.26-8.16 4.26 1.58-9.1-6.6-6.5 9.1-1.3z" fill="' +
      (on ? yellow : '#1711247d') +
      '" stroke="' +
      (on ? '#fff2be' : '#ffffffc4') +
      '" stroke-width="1.73" stroke-linejoin="round"/></svg>'
  }
  content('stars', stars)
  if (previous !== g.money) {
    deltaCash = g.money - previous
    deltaTime = g.time
    previous = g.money
  }
  label('cash', '$' + g.money.toLocaleString('en-US'))
  label(
    'delta',
    deltaCash && g.time - deltaTime < 1.9
      ? (deltaCash > 0 ? '+' : '−') + '$' + abs(deltaCash).toLocaleString('en-US')
      : '',
  )
  $('delta').style.color = deltaCash > 0 ? '#75ffb0' : '#ff898d'
  let s = ''
  if (g.stars) {
    let pct = g.capture > 0 ? g.capture : g.evade
    s =
      (g.capture > 0
        ? 'GET MOVING'
        : g.evade > 0.01
          ? 'LOSING HEAT'
          : g.air.caught
            ? 'IN SPOTLIGHT'
            : g.air.active
              ? 'AIR PATROL'
              : 'IN PURSUIT') +
      '<i style="background:linear-gradient(90deg,' +
      (g.capture > 0 ? '#ff415f' : '#73ecfe') +
      ' ' +
      round(pct * 100) +
      '%,#211b32b8 0)"></i>'
  }
  content('heat', s)
  pct('hp', g.hero.hp)
  pct('carHp', g.car?.hp || 0)
  $('carHp').parentElement.hidden = !g.car
  $('carHp').style.background = g.car?.hp < 30 ? '#ff6759' : '#6cbbff'
  $('redFlash').style.opacity = max(
    g.hurt * 0.36,
    g.capture * 0.6,
    g.flash * 0.265,
    min(0.625, g.shake * 1.7),
  )
}
function jobUI(g) {
  let j = jobs[g.job]
  label('className', j?.type || 'Palma Heat')
  label('jobNo', j ? '0' + (g.job + 1) + ' / 06' : '')
  label('jobName', j?.name || 'Free roam')
  let text = jobText(g)
  if (g.job === 1 && g.stage > 0 && g.car !== g.prize && g.jobBeat === 0) text = 'Get back in the gold coupe'
  label('goal', text)
  content(
    'progress',
    j && g.stage >= 1
      ? j.points.map((_, i) => '<i class="' + (g.stage > i ? 'ok' : '') + '"></i>').join('')
      : '',
  )
  const sec = Math.ceil(g.timer)
  label('timer', g.timer > 0 ? floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') : '')
  $('timer').style.color = g.timer < 10 ? '#ff7083' : yellow
}
function hints(g) {
  let c = g.car
  let html = ''
  if (c)
    html =
      key('WASD', 'Drive') +
      key('SHIFT', 'Boost') +
      key('SPACE', 'Drift') +
      key('F', 'Exit') +
      key('M', 'Map')
  else
    html =
      key('WASD', 'Move') + key('SHIFT', 'Sprint') + key('J', 'Pulse') + key('F', 'Enter') + key('M', 'Map')
  content('tip', html)
  let idle = !g.active || g.time - g.lastInput > 4
  $('tip').style.opacity = idle ? 1 : 0
  let prompt = ''
  if (!c) {
    let near = nearbyBoat(g) || nearbyCar(g)
    if (near)
      prompt = key(
        'F',
        (near.driver === 'traffic' || near.driver === 'police' ? 'Take ' : 'Enter ') + near.spec.name,
      )
  } else if (g.job === 1 && !g.stage && dist(c, g.prize) < 10)
    prompt = key('F', 'Exit and take the gold coupe')
  else if (g.job === 3 && !g.stage && dist(c, objective(g)) < 12)
    prompt = key('F', 'Get out to grab the case')
  else if (g.driftTimer > 0 && g.drift > 4) prompt = 'DRIFT &nbsp; +$' + round(g.drift)
  else if (c.air > 0.26) prompt = 'AIR TIME &nbsp; ' + c.air.toFixed(1) + ' s'
  if (g.car?.boat && g.car.x < 63 && abs(g.car.v) < 3) prompt = key('F', 'Go ashore')
  if (g.context) prompt = g.context
  else if (g.stars && c && !prompt && g.closest < 24 && g.nitro >= 40 && g.pulseCooldown <= 0)
    prompt = key('X', 'Shockwave')
  content('prompt', prompt)
}
function locationText(g) {
  let p = g.player,
    name = district(p)
  const v = clamp(round(-p.x / 80), 0, 8),
    h = clamp(round(p.z / 80) + 6, 0, 12)
  let road =
    abs(p.x + 80 * v) < abs(p.z - (h - 6) * 80)
      ? [
          'Ocean Drive',
          'Biscayne Ave',
          'East Quay',
          'West Quay',
          'Palm Avenue',
          'Central Blvd',
          'Alta Street',
          'Granite Ave',
          'Harbor Drive',
        ][v]
      : [
          'Lakeshore',
          'Orchid Way',
          'Mirage Blvd',
          'Vista Avenue',
          'Coconut Lane',
          'Lagoon Ave',
          'Sunset Blvd',
          'Coral Way',
          'Paradise Rd',
          'South Avenue',
          'Marina Way',
          'Seabird Ave',
          'Keys Road',
        ][h]
  if (p.x > 16) road = 'The Boardwalk'
  if (p.x > 55) {
    road = 'Offshore'
    name = 'Palma Bay'
  }
  label('district', name)
  label('street', road)
}
export function drawUI(g) {
  if (g.photo) {
    ring.visible = false
    return
  }
  worldMarker(g)
  directions(g)
  jobUI(g)
  speedometer(g)
  info(g)
  locationText(g)
  hints(g)
  if (g.time - radarTime > 0.034 || g.time < 0.03) {
    radar(g)
    radarTime = g.time
  }
  $('toast').hidden = g.toast <= 0 || !!g.down
  if (g.toast > 0) {
    label('title', g.headline)
    label('sub', g.subtitle)
    $('toast').style.opacity = min(1, g.toast * 3.6)
  }
  $('bust').hidden = !g.down
  if (g.down) {
    $('bust').children[0].textContent = g.downReason
    $('bust').children[1].textContent = 'Recovering your ride…'
  }
}

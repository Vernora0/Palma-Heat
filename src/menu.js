import { showroom, deliver, prepareCar } from './showroom.js'
import { $, quality, setQuality, round } from './base.js'
import { jobs, setJob } from './jobs.js'
import { paintColors, createCar, removeCar } from './traffic.js'
import { specs } from './cars.js'
import { makeMap, atlas, pin } from './map.js'
let tab = 'jobs'
const num = (n) => '$' + n.toLocaleString('en-US')
const controls = [
  ['Drive, run or reverse', 'WASD', 'Arrows'],
  ['Handbrake or jump', 'Space'],
  ['Nitro or sprint', 'Shift'],
  ['Shockwave from a car (40% nitro)', 'X'],
  ['On-foot pulse', 'J', 'Click'],
  ['Rob pink $ kiosks on foot', 'Hold E'],
  ['Enter or exit a vehicle', 'F'],
  ['Orbit camera', 'Drag'],
  ['Turn on foot', 'Z', 'X'],
  ['Look back', 'Hold B'],
  ['Change camera', 'C'],
  ['Photo mode', 'V'],
  ['Horn', 'H'],
  ['Cycle radio stations', 'T'],
  ['Recover vehicle', 'R'],
  ['Map, jobs & pause', 'M', 'Esc'],
  ['Garage', 'G'],
  ['Graphics quality', 'Q'],
  ['Sunset or night', 'N'],
]
const pricing = { sedan: 500, van: 750, muscle: 1250, suv: 1600, sport: 2800, police: 4200 }
function row(id, tag, name, caption, amount = '', active = false) {
  return (
    '<button class="option' +
    (active ? ' active' : '') +
    '" data-id="' +
    id +
    '"><i>' +
    tag +
    '</i><div><b>' +
    name +
    '</b><span>' +
    caption +
    '</span></div><strong>' +
    amount +
    '</strong></button>'
  )
}
function render(g) {
  $('menuMoney').textContent = num(g.money)
  $('graphics').textContent = ['Performance', 'Balanced', 'High detail'][quality]
  $('hour').textContent = g.settings.night ? 'Midnight' : 'Sunset'
  $('mute').textContent = g.settings.audio ? 'Sound on' : 'Sound off'
  $('legend').innerHTML =
    '<span style="color:#ffd057">Job</span> <span style="color:#69f7ee">Ramp</span> <span>You</span> <span style="color:#ffa0fc">Pin</span> <span style="color:#ff6285">$ Heist</span> <span style="color:#5afabf">$ Cash</span> <span style="color:#84dcff">B Boat</span>'
  document
    .querySelectorAll('[data-tab]')
    .forEach((el) => el.classList.toggle('selected', el.dataset.tab === tab))
  let content = ''
  showroom(g, tab === 'garage' && !!g.car && !g.car.boat && !g.stars && g.car.y < 0.25 && !g.down)
  if (tab === 'jobs') {
    content = jobs
      .map((j, i) => {
        const select = row(
          i,
          (g.completed >> i) & 1 ? 'OK' : '0' + (i + 1),
          j.name,
          j.desc + (g.best[i] ? '  ·  Best ' + g.best[i].toFixed(1) + ' s' : ''),
          num(j.pay),
          i === g.job,
        )
        const start = g.stars
          ? ''
          : '<button class="quick" title="Travel to the start of ' +
            j.name +
            '" aria-label="Quick start ' +
            j.name +
            '" data-id="start' +
            i +
            '"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 2L14 8L3 14Z" fill="currentColor"/></svg>Start</button>'
        return '<div class="jobChoice">' + select + start + '</div>'
      })
      .join('')
    content += row(-1, '--', 'Free roam', 'Explore the city at your own pace', '', g.job < 0)
  } else if (tab === 'help') {
    content =
      '<div class="helper"><b>Behind the wheel &amp; on foot</b>' +
      controls
        .map(
          ([name, ...codes]) =>
            '<div class="helpRow"><span>' +
            name +
            '</span>' +
            codes.map((t) => '<kbd>' + t + '</kbd>').join('') +
            '</div>',
        )
        .join('') +
      '<p>Drive through gold gates to earn cash. Crashes and hot cars draw patrols. Put distance between yourself and the police to clear your stars.</p><p>Blue shows vehicle condition. Green shows health. Nitro refills as you drive, faster during a slide.</p></div>'
  } else {
    const c = g.car
    if (c?.boat) content = '<div class="helper"><b>Palma Marina</b>Return to a car to use the garage.</div>'
    else if (!c)
      content = '<div class="helper"><b>Garage</b>Get in a vehicle to repair, repaint or swap it.</div>'
    else if (g.stars)
      content = '<div class="helper"><b>Too much heat</b>Lose the patrol to access the garage.</div>'
    else if (c.y > 0.25 || g.down) content = '<div class="helper">Return to the road to use the garage.</div>'
    else {
      let price = round(100 - c.hp) * 3
      content =
        '<div class="helper"><b>' +
        c.spec.name +
        '</b>Choose a paint color &nbsp; · &nbsp; $50</div><div class="palette">' +
        paintColors
          .map(
            (v, i) =>
              '<button aria-label="Select paint ' +
              (i + 1) +
              '" class="paint ' +
              (c.paint === v ? 'picked' : '') +
              '" data-id="paint' +
              i +
              '" style="background:#' +
              v.toString(16).padStart(6, '0') +
              '"></button>',
          )
          .join('') +
        '</div>'
      content += row(
        'repair',
        '+',
        'Repair',
        round(c.hp) + '% vehicle condition',
        price > 0 ? num(price) : 'Full',
      )
      if (g.fleet[c.type]) {
        for (let [key, name, desc] of [
          ['power', 'Engine', 'Acceleration & top speed'],
          ['grip', 'Handling', 'Cornering & road grip'],
          ['armor', 'Reinforce', 'Less collision damage'],
        ]) {
          let n = g.fleet[c.type][key] || 0
          content += row(
            'tune' + key,
            '+',
            name + '  ' + n + ' / 3',
            desc,
            n >= 3 ? 'Max' : num(350 * (n + 1)),
          )
        }
      } else if (c !== g.prize)
        content += row(
          'register',
          '+',
          'Keep this vehicle',
          'Add this model to your garage',
          num(round(pricing[c.type] * 0.65)),
        )
      content += '<div class="helper"><b>Vehicle delivery</b></div>'
      for (let type in pricing)
        if (type !== c.type) {
          let s = specs[type]
          content += row(
            type,
            '+',
            s.name,
            type.toUpperCase() + '  ·  ' + round(s.top * 2.237) + ' MPH',
            g.fleet[type] ? 'Owned' : num(pricing[type]),
          )
        }
    }
  }
  $('panel').innerHTML = content
}
// Job rows keep normal navigation. The adjacent Start button goes straight
// to the event, on a fresh approach with the player's own vehicle.
function quickStart(g, index) {
  if (g.stars || g.down) return
  const starts = [
    [2.52, 202, 0],
    [-83.52, 183, 0],
    [-288, 84, Math.PI / 2],
    [-67, 14, 0],
    [-477.5, -211, 0],
    [49, -398, Math.PI / 2],
  ]
  const [x, z, a] = starts[index]
  if (g.car?.boat) Object.assign(g.car, { v: 0, turn: 0, boost: false, roll: 0 })
  let c = g.car?.boat || !g.car ? g.lastCar : g.car
  if (c === g.prize || !c || !g.cars.includes(c)) {
    if (c === g.prize) Object.assign(c, { driver: 'parked', v: 0, side: 0, x: -87.25, z: 183 })
    c = g.cars.find((o) => o !== g.prize && o.owned && o.driver !== 'racer' && o.type === g.preferred)
    if (!c) {
      c = createCar(g.preferred, 0xff3527, x, z, a)
      deliver(g, c)
      g.cars.push(c)
    }
  }
  if (index === 1)
    Object.assign(g.prize, {
      x: -87.25,
      z: 183,
      a: 0,
      v: 0,
      side: 0,
      y: 0,
      hp: 100,
      paint: 0xffb01c,
      driver: 'parked',
    })
  Object.assign(c, {
    x,
    z,
    a,
    driver: 'player',
    owned: true,
    y: 0,
    vy: 0,
    side: 0,
    v: 0,
    turn: 0,
    roll: 0,
    pitch: 0,
    tilt: 0,
    prevRamp: null,
    launch: null,
    air: 0,
    hit: 0,
    boost: false,
    brake: false,
  })
  Object.assign(g, {
    car: c,
    lastCar: c,
    camYaw: a,
    orbit: 0,
    pitch: 0,
    shake: 0,
    nitro: 100,
    cooldown: false,
    drift: 0,
    driftTimer: 0,
    pulse: 0,
    raid: null,
    context: '',
  })
  Object.assign(g.hero, { swim: false, y: 0, v: 0, vy: 0 })
  if (index === 5) {
    Object.assign(g.boats[0], { x: 60, z: -398, a: Math.PI, v: 0, side: 0, turn: 0, roll: 0, boost: false })
    c.driver = 'parked'
    g.car = null
    Object.assign(g.hero, { x: 55.54, z: -398, a })
  }
  setJob(g, index)
  const intro = [
    'Pass the first gate to start the clock',
    'Exit and take the gold coupe',
    'Accelerate and boost straight ahead',
    'Step out to pick up the case',
    'Pass the first gate to start the chase',
    g.mobile ? 'Tap Enter to board' : 'Press F to board the boat',
  ]
  g.note(jobs[index].name, intro[index], 2.2)
  showMenu(g, false)
}
function choose(g, id) {
  if (tab === 'jobs' && id.startsWith('start')) {
    quickStart(g, Number(id.slice(5)))
    return
  }
  if (tab === 'jobs') {
    if (+id !== g.job || g.jobBeat > 0) setJob(g, +id, true)
    else if (g.job >= 0) g.note(jobs[g.job].name, 'Job resumed')
    showMenu(g, false)
  } else if (tab === 'garage' && g.car && !g.stars) {
    const c = g.car
    let price = id.startsWith('paint') ? 50 : id === 'repair' ? round(100 - c.hp) * 3 : pricing[id]
    if (id.startsWith('paint') && c.paint === paintColors[+id.slice(5)]) return
    if (id.startsWith('tune')) {
      let level = g.fleet[c.type][id.slice(4)] || 0
      if (level >= 3) return
      price = 350 * (level + 1)
    } else if (id === 'register') price = round(pricing[c.type] * 0.65)
    else if (g.fleet[id]) price = 0
    else if (!price) return
    if (g.money < price) {
      $('menuMoney').textContent = 'Need ' + num(price - g.money)
      g.sound('fail')
      return
    }
    if (id.startsWith('paint')) {
      c.paint = paintColors[+id.slice(5)]
      if (g.fleet[c.type]) g.fleet[c.type].color = c.paint
    } else if (id.startsWith('tune')) {
      let rec = g.fleet[c.type],
        key = id.slice(4)
      rec[key] = (rec[key] || 0) + 1
      prepareCar(g, c)
    } else if (id === 'register') deliver(g, c)
    else if (id === 'repair') c.hp = 100
    else {
      const t = createCar(id, paintColors[Object.keys(pricing).indexOf(id) + 1], c.x, c.z, c.a, 'player')
      if (id === 'police') t.paint = 0x162139
      if (c === g.prize) {
        c.driver = 'parked'
        c.x = -87.25
        c.z = 183
        c.v = 0
        c.side = 0
        if (g.job === 1 && g.stage > 0) setJob(g, 1)
      } else removeCar(g, c)
      deliver(g, t)
      g.cars.push(t)
      g.car = g.lastCar = t
      t.owned = true
    }
    g.money -= price
    g.save()
    g.sound('gate')
    let y = $('panel').scrollTop
    render(g)
    $('panel').scrollTop = y
  }
}
export function showMenu(g, on, select = null) {
  if (g.down && on) return
  g.paused = on
  g.drag = false
  g.shooting = false
  for (let k in g.keys) g.keys[k] = false
  g.touch = {}
  $('hud').hidden = on
  $('menu').hidden = !on
  if (on) {
    if (select) tab = select
    else tab = 'jobs'
    render(g)
    $('panel').scrollTop = 0
    atlas(g)
    $('mapCaption').textContent = g.pin
      ? 'Waypoint set  ·  Tap again to clear'
      : 'Click the map to drop a waypoint'
  } else {
    showroom(g, false)
    g.save()
  }
}
export function setupMenu(g) {
  makeMap()
  $('resume').onclick = () => showMenu(g, false)
  $('mapOpen').onclick = () => showMenu(g, true, 'jobs')
  $('map').onclick = (e) => pin(g, e)
  $('fullscreen').onclick = () => {
    try {
      if (document.fullscreenElement) document.exitFullscreen()
      else
        document.documentElement.requestFullscreen().catch(() => {
          $('fullscreen').textContent = 'Unavailable'
        })
    } catch {
      $('fullscreen').textContent = 'Unavailable'
    }
  }
  $('graphics').onclick = () => {
    setQuality((quality + 1) % 3)
    render(g)
  }
  $('hour').onclick = () => {
    g.settings.night = !g.settings.night
    g.save()
    render(g)
  }
  $('mute').onclick = () => {
    g.settings.audio = !g.settings.audio
    g.save()
    render(g)
  }
  document.querySelectorAll('[data-tab]').forEach(
    (el) =>
      (el.onclick = () => {
        tab = el.dataset.tab
        render(g)
        $('panel').scrollTop = 0
      }),
  )
  $('panel').onclick = (e) => {
    let b = e.target.closest('button')
    if (b) choose(g, b.dataset.id)
  }
}

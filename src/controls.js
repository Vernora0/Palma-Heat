import { $, params, clamp, max, abs, hypot, sign } from './base.js'
let latched = [],
  padActive = false,
  activeFinger = null
function dead(v, f = 0.17) {
  return abs(v) < f ? 0 : (v - sign(v) * f) / (1 - f)
}
export function setupControls(g) {
  g.mobile = params.has('touch') || matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 2
  g.pad = {}
  if (!g.mobile) return
  document.body.classList.add('mobile')
  const el = $('touch')
  el.innerHTML = `<div id="steer"><div id="stick"></div></div>
 <div id="pedals">
 <button data-input="reverse" id="reverse">BRAKE</button><button data-input="gas" id="gas">GAS</button>
 <button data-input="space" id="brake">DRIFT</button><button data-input="shift" id="boostKey">BOOST</button>
 <button data-input="fire" id="fire">PULSE</button><button data-input="enter" id="enter">EXIT</button>
 </div>
 <button data-input="recover" id="reset">RESET</button>
 <button data-input="pause" id="pause" aria-label="Pause"><svg width="18" height="19" viewBox="0 0 18 19" fill="currentColor"><path d="M3 2h4v15H3zm8 0h4v15h-4z"/></svg></button>`
  const steer = $('steer'),
    stick = $('stick')
  let handle = (e) => {
    if (activeFinger !== e.pointerId) return
    const rect = steer.getBoundingClientRect()
    let x = (e.clientX - rect.left - rect.width / 2) / (rect.width * 0.35),
      z = (e.clientY - rect.top - rect.height / 2) / (rect.height * 0.35)
    if (g.car) z = 0
    let scale = 1 / max(1, hypot(x, z))
    x *= scale
    z *= scale
    g.touch.turn = dead(x, 0.085)
    g.touch.acc = -dead(z, 0.13)
    stick.style.transform = 'translate(' + x * rect.width * 0.35 + 'px,' + z * rect.height * 0.35 + 'px)'
  }
  steer.addEventListener('pointerdown', (e) => {
    activeFinger = e.pointerId
    steer.setPointerCapture(e.pointerId)
    handle(e)
    e.preventDefault()
  })
  steer.addEventListener('pointermove', handle)
  steer.addEventListener('lostpointercapture', (e) => {
    if (activeFinger === e.pointerId) {
      activeFinger = null
      g.touch.turn = g.touch.acc = 0
      stick.style.transform = ''
    }
  })
  for (let b of el.querySelectorAll('button')) {
    const key = b.dataset.input
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      b.classList.add('pressed')
      g.touch[key] = true
      if (key === 'space') g.action('Space')
      if (key === 'enter') {
        if (g.raid) g.touch.interact = true
        else g.action('KeyF')
      }
      if (key === 'fire') g.special()
      if (key === 'pause') g.action('KeyM')
      if (key === 'recover') g.action('KeyR')
    })
    b.addEventListener('lostpointercapture', () => {
      b.classList.remove('pressed')
      g.touch[key] = false
      if (key === 'enter') g.touch.interact = false
    })
  }
}
export function syncTouch(g) {
  if (!g.mobile) return
  const d = !!g.car,
    l = $('touch')
  l.classList.toggle('walking', !d)
  const set = (s, t) => {
    if ($(s).textContent !== t) $(s).textContent = t
  }
  set('brake', d ? 'DRIFT' : 'JUMP')
  set('boostKey', d ? 'BOOST' : 'SPRINT')
  set('enter', d ? 'EXIT' : g.raid ? 'ROB' : 'ENTER')
}
export function gamepad(g, dt) {
  if (!navigator.getGamepads) return
  let pad
  try {
    pad = Array.from(navigator.getGamepads()).find((p) => p?.connected && p.mapping === 'standard')
  } catch {
    return
  }
  if (!pad) {
    if (padActive) {
      padActive = false
      g.pad = {}
      latched = []
    }
    return
  }
  const down = (i) => !!pad.buttons[i]?.pressed
  let p = g.pad
  if (!padActive) {
    padActive = true
    g.note('Gamepad connected', 'RT to drive  ·  Y to switch cars')
  }
  let hit = (i) => down(i) && !latched[i]
  if (hit(9)) g.action('KeyM')
  else if (g.paused) {
    if (hit(1)) g.action('KeyM')
    const btn = [...$('menu').querySelectorAll('button')].filter((e) => e.offsetWidth > 0)
    let idx = btn.indexOf(document.activeElement)
    if (hit(12) || hit(14)) btn[(idx + btn.length - 1) % btn.length]?.focus()
    if (hit(13) || hit(15)) btn[(idx + 1) % btn.length]?.focus()
    if (hit(0)) btn[idx]?.click()
  } else {
    p.turn = dead(pad.axes[0] || 0)
    p.acc = g.car ? (pad.buttons[7]?.value || 0) - (pad.buttons[6]?.value || 0) : -dead(pad.axes[1] || 0)
    p.hand = down(0)
    p.shift = down(1)
    p.interact = down(2)
    p.fire = down(7) && !g.car
    p.rear = down(11)
    if (hit(0)) g.action('Space')
    if (hit(3)) g.action('KeyF')
    if (hit(4)) g.special()
    if (hit(5)) g.action('KeyC')
    if (hit(10)) g.action('KeyH')
    if (hit(14)) g.action('KeyT')
    if (hit(12)) g.action('KeyR')
    const x = dead(pad.axes[2] || 0),
      z = dead(pad.axes[3] || 0)
    if (x || z) {
      if (g.car) {
        g.orbit += x * dt * 3.51
        g.orbitTime = 1.41
      } else g.camYaw += x * dt * 3.51
      g.pitch = clamp(g.pitch + z * dt * 1.62, -0.13, 0.73)
    }
  }
  latched = pad.buttons.map((b) => b.pressed)
}

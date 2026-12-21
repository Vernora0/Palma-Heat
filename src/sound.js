import { abs, max, min, sin, clamp, floor } from './base.js'
export const stations = ['Radio off', '94.7  ·  Palm FM', '103.2  ·  Bahía', '88.9  ·  Afterdark']
let rotorBeat,
  ctx,
  bus,
  music,
  noise,
  vehicle,
  patrol,
  engine = [],
  wind,
  skid,
  road,
  carrier,
  master,
  clock = 0,
  step = 0,
  prevBoost = false,
  shiftNum = -1,
  walkTime = 0
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12)
function gain(dest, amount = 0) {
  let g = ctx.createGain()
  g.gain.value = amount
  g.connect(dest)
  return g
}
function filter(dest, type, freq, q = 0.85) {
  let f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  f.connect(dest)
  return f
}
function osc(type, freq, dest, time = ctx.currentTime) {
  let o = ctx.createOscillator()
  o.type = type
  o.frequency.value = freq
  o.connect(dest)
  o.start(time)
  return o
}
function hiss(dest, loop = false, time = ctx.currentTime) {
  let src = ctx.createBufferSource()
  src.buffer = noise
  src.loop = loop
  src.connect(dest)
  src.start(time)
  return src
}
function note(type, f, f2, dur, vol, at = ctx.currentTime, dest = bus, attack = 0.006) {
  let envelope = gain(dest),
    o = osc(type, f, envelope, at)
  o.frequency.exponentialRampToValueAtTime(max(1, f2), at + dur)
  envelope.gain.setValueAtTime(0, at)
  envelope.gain.linearRampToValueAtTime(vol, at + attack)
  envelope.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  o.stop(at + dur + 0.008)
}
function hit(freq, dur, vol, at = ctx.currentTime, dest = bus, type = 'bandpass') {
  const amp = gain(dest),
    f = filter(amp, type, freq, 0.83),
    n = hiss(f, false, at)
  amp.gain.setValueAtTime(vol, at)
  amp.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  n.stop(at + dur + 0.02)
}
function init(g) {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    return
  }
  if (!window.AudioContext) return
  try {
    ctx = new AudioContext({ latencyHint: 'interactive' })
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -12
    compressor.knee.value = 14
    compressor.ratio.value = 5
    compressor.connect(ctx.destination)
    master = gain(compressor, g.settings.audio ? 0.57 : 0)
    bus = gain(master, 0.87)
    music = gain(master, 0.32)
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const arr = noise.getChannelData(0)
    for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1
    vehicle = gain(bus)
    carrier = filter(vehicle, 'lowpass', 320, 1.6)
    engine = [
      osc('sawtooth', 47, gain(carrier, 0.51)),
      osc('triangle', 63, gain(carrier, 0.48)),
      osc('square', 61, gain(carrier, 0.19)),
      osc('sine', 42, gain(carrier, 0.66)),
    ]
    wind = gain(bus)
    hiss(filter(wind, 'lowpass', 750), true)
    road = gain(bus)
    hiss(filter(road, 'bandpass', 182, 2.1), true)
    skid = gain(bus)
    hiss(filter(skid, 'bandpass', 1350, 2.64), true)
    rotorBeat = gain(bus)
    hiss(filter(rotorBeat, 'bandpass', 89, 1.29), true)
    patrol = gain(bus)
    patrol.a = osc('sine', 770, patrol)
    patrol.b = osc('triangle', 775, gain(patrol, 0.19))
    clock = ctx.currentTime + 0.08
    step = 0
    ctx.resume().catch(() => {})
  } catch (e) {
    console.warn('Audio unavailable', e.message)
  }
}
function play(name) {
  if (!ctx || !bus) return
  const t = ctx.currentTime
  switch (name) {
    case 'door':
      hit(450, 0.12, 0.38)
      note('sine', 142, 49, 0.18, 0.51)
      hit(1170, 0.061, 0.23, t + 0.065)
      break
    case 'horn':
      for (let f of [330, 421]) note('sawtooth', f, f * 0.98, 0.49, 0.116)
      break
    case 'crash':
      hit(573, 0.42, 0.88)
      hit(2100, 0.34, 0.36)
      note('triangle', 145, 26, 0.42, 0.95)
      for (let k = 0; k < 4; k++) hit(7200, 0.086, 0.127, t + 0.09 + k * 0.049)
      break
    case 'land':
      hit(230, 0.295, 1.91)
      note('sine', 128, 34, 0.34, 0.51)
      break
    case 'jump':
      note('sine', 106, 292, 0.35, 0.105)
      break
    case 'gate':
      ;[76, 83].forEach((n, i) => note('sine', hz(n), hz(n), 0.313, 0.28, t + 0.081 * i))
      break
    case 'pickup':
      ;[79, 84, 91].forEach((n, i) => note('triangle', hz(n), hz(n), 0.235, 0.218, t + 0.067 * i))
      break
    case 'heat':
      note('sine', 422, 910, 0.21, 0.213)
      note('sine', 910, 560, 0.32, 0.196, t + 0.155)
      break
    case 'pulse':
      hit(2430, 0.21, 0.36)
      note('sawtooth', 550, 76, 0.18, 0.147)
      note('sine', 191, 38, 0.32, 0.44)
      break
    case 'boost':
      hit(1800, 0.66, 0.44)
      note('triangle', 88, 468, 0.51, 0.38)
      break
    case 'win':
      ;[62, 69, 73, 76, 81, 85].forEach((n, i) => note('triangle', hz(n), hz(n), 0.78, 0.22, t + 0.095 * i))
      break
    case 'fail':
      ;[55, 50, 44].forEach((n, i) => note('triangle', hz(n), hz(n - 1), 0.725, 0.31, t + 0.169 * i))
      break
    case 'radio':
      hit(2322, 0.285, 0.24)
      break
    case 'alarm':
      note('square', 880, 880, 0.18, 0.065)
      note('square', 1060, 1060, 0.19, 0.058, t + 0.15)
      break
  }
}
const tracks = [
  null,
  {
    bpm: 107,
    chords: [
      [42, 49, 57, 61, 64],
      [38, 45, 54, 57, 61],
      [45, 52, 56, 61, 64],
      [40, 47, 56, 59, 62],
    ],
    lead: [0, 2, 3, 4, 2, 1, 4, 3, 2, 0, 2, 3, 4, 2, 3, 1],
  },
  {
    bpm: 98,
    chords: [
      [38, 45, 53, 57, 60],
      [43, 50, 58, 62, 65],
      [41, 48, 57, 60, 64],
      [45, 52, 56, 61, 64],
    ],
    lead: [3, 1, 2, 4, 1, 2, 1, 2, 1, 3, 4, 2, 4, 1, 3, 2],
  },
  {
    bpm: 126,
    chords: [
      [36, 43, 51, 55, 58],
      [36, 43, 51, 55, 58],
      [32, 39, 48, 51, 55],
      [34, 41, 50, 53, 57],
    ],
    lead: [2, 4, 3, 1, 4, 3, 2, 4, 2, 1, 3, 4, 1, 4, 2, 1],
  },
]
function sequence(index, t, i) {
  const track = tracks[index]
  const slot = i % 16,
    measure = floor(i / 16) % 16,
    chord = track.chords[measure % 4],
    root = chord[0]
  const latin = index === 2,
    club = index === 3,
    unit = 15 / track.bpm
  // Every station uses a different drum groove, bass part, voicing and melody.
  if (slot === 0 || slot === 8 || (!latin && slot % 4 === 0) || (latin && slot === 10))
    note('sine', 143, 36, 0.259, 0.91, t, music)
  if (slot % 8 === 4 || (latin && slot === 11)) {
    hit(1780, 0.193, 0.56, t, music)
    hit(6170, 0.12, 0.183, t + 0.019, music)
    note('triangle', 207, 115, 0.14, 0.181, t, music)
  }
  if (slot % 2 === 0 || (club && measure % 4 === 3))
    hit(6745, slot % 4 === 2 ? 0.147 : 0.055, slot % 4 === 2 ? 0.117 : 0.06, t, music, 'highpass')
  if (latin && (slot === 3 || slot === 6 || slot === 13)) note('triangle', 560, 270, 0.088, 0.19, t, music)
  if ((latin ? [0, 3, 6, 8, 11, 14] : club ? [2, 6, 10, 14] : [0, 2, 4, 6, 8, 10, 12, 14]).includes(slot)) {
    const f = hz(root + (slot === 6 || slot === 14 ? 12 : slot === 10 ? 7 : 0))
    note('triangle', f, f, unit * 2.51, 0.44, t, music)
    note('sine', f * 0.5, f * 0.5, unit * 2.2, 0.466, t, music)
  }
  if (latin ? [2, 5, 10, 13].includes(slot) : slot === 0 || (slot === 8 && club)) {
    for (let j = 1; j < chord.length; j++) {
      const f = hz(chord[j])
      note(
        latin ? 'triangle' : 'sine',
        f,
        f * 1.001,
        unit * (latin ? 2.7 : 14),
        latin ? 0.125 : 0.154,
        t + 0.005 * j,
        music,
        latin ? 0.012 : 0.12,
      )
      note('triangle', f * 1.006, f, unit * (latin ? 2.8 : 12), 0.051, t + 0.012 * j, music, 0.022)
    }
  }
  if ((slot % 4 === 2 || slot === 1 || slot === 8 || slot === 15) && measure % 8 !== 7) {
    const m = track.lead[(floor(i / 2) + floor(measure / 4) * 3) % 16]
    let f = hz(chord[m] + 12 + ((m < 2 || slot === 15) && !club ? 12 : 0))
    note(club ? 'triangle' : 'sine', f, f * 0.999, unit * 3.52, 0.156, t, music, 0.011)
    note('sine', f * 2, f * 2, 0.137, 0.043, t, music)
    note('sine', f, f, unit * 3, 0.065, t + 3 * unit, music)
  }
}
function slew(param, value, t, d = 0.047) {
  param.setTargetAtTime(value, t, d)
}
export function setupAudio(g) {
  g.sound = play
  g.audioReady = () => init(g)
  const activate = () => init(g)
  addEventListener('keydown', activate, true)
  addEventListener('pointerdown', activate, true)
  addEventListener('blur', () => {
    if (ctx && master) slew(master.gain, 0, ctx.currentTime)
  })
  document.addEventListener('visibilitychange', () => {
    if (ctx && master && document.hidden) slew(master.gain, 0, ctx.currentTime, 0.025)
  })
}
export function radio(g) {
  const i = (g.settings.radio = ((Number(g.settings.radio) || 0) + 1) % stations.length)
  step = 0
  clock = ctx ? ctx.currentTime + 0.12 : 0
  play('radio')
  g.note(stations[i], i ? ['', 'Synth pop', 'Latin grooves', 'Night drive'][i] : '', 1.95)
  g.save()
}
export function updateAudio(g) {
  if (!ctx || !vehicle) return
  const t = ctx.currentTime,
    c = g.car,
    v = abs(g.player.v),
    boost = c?.boost || false
  const enabled = g.settings.audio && !g.paused && !g.photo && !document.hidden
  slew(master.gain, enabled ? 0.56 : 0, t, 0.04)
  if (!enabled) return
  const gear = clamp(floor(v / 11.18), 0, 5),
    rpm = 46 + min(v, 55) * 1.1 + (v - gear * 11.18) * 5.48 + (boost ? 12 : 0)
  if (c && gear > shiftNum && shiftNum >= 0 && g.input.acc > 0) hit(812, 0.126, 0.143)
  shiftNum = c ? gear : -1
  const throttle = abs(g.input.acc)
  slew(vehicle.gain, c ? 0.074 + throttle * 0.121 + min(1, v / 60) * 0.081 : 0, t)
  slew(carrier.frequency, 330 + v * 9 + throttle * 196, t)
  engine.forEach((o, i) => slew(o.frequency, rpm * [1, 1.51, 2.005, 0.501][i] + 1.8 * sin(t * 12), t, 0.067))
  slew(wind.gain, 0.042 + v * 0.0035 + (boost ? 0.19 : 0), t)
  slew(road.gain, 0.017 + v * 0.0041, t)
  slew(skid.gain, c && c.y < 0.1 ? clamp((abs(c.side) - 2.2) * 0.041, 0, 0.259) : 0, t)
  if (boost && !prevBoost) play('boost')
  prevBoost = boost
  slew(rotorBeat.gain, g.air?.active ? 0.8 * (0.7 + 0.3 * sin(t * 44)) : 0, t, 0.014)
  slew(patrol.gain, g.stars ? clamp(0.165 - g.closest * 0.00152, 0, 0.129) : 0, t, 0.1)
  let pitch = 895 + 278 * sin(t * (g.stars > 2 ? 11.8 : 4.81))
  slew(patrol.a.frequency, pitch, t)
  slew(patrol.b.frequency, pitch * 1.006, t)
  if (!c && v > 1 && g.hero.y === 0 && t > walkTime) {
    hit(235, 0.131, 0.38)
    hit(1050, 0.064, 0.073)
    walkTime = t + 0.391 - v * 0.021
  }
  const station = +g.settings.radio
  slew(music.gain, c && station ? (g.stars ? 0.24 : 0.372) : 0, t, 0.18)
  if (!station || !tracks[station] || !c) return
  if (clock < t - 0.09) clock = t + 0.03
  while (clock < t + 0.37) {
    sequence(station, clock, step)
    step++
    clock += 15 / tracks[station].bpm
  }
}

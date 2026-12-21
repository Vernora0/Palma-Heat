import { prepareRace, scoreJob } from './race.js'
import { min, abs, dist } from './base.js'
import { route, length, isWater } from './nav.js'
import './law.js'
export const jobs = [
  {
    name: 'Coast Run',
    type: 'Checkpoint race',
    pay: 1200,
    seconds: 68,
    points: [
      [2.45, 114],
      [1, 6],
      [-91, 0],
      [-158, 0],
      [-161, 137],
      [-160, 236],
      [-76, 241],
      [0, 240],
    ],
    desc: 'Beat the clock and outrun your rival',
  },
  {
    name: 'Borrowed Time',
    type: 'Vehicle theft',
    pay: 2100,
    points: [
      [-78, 183],
      [-400, 160],
      [-562, 327],
    ],
    desc: 'Take the marked coupe and deliver it',
  },
  {
    name: 'Canal Flyer',
    type: 'Stunt run',
    pay: 2600,
    points: [
      [-279, 84],
      [-202, 84],
      [-118, 81],
    ],
    desc: 'Boost east across the canal',
  },
  {
    name: 'Night Market',
    type: 'Courier job',
    pay: 3150,
    seconds: 105,
    points: [
      [-69, 14],
      [-80, -162],
      [-320, -163],
      [-482, -319],
    ],
    desc: 'Collect the case and deliver it',
  },
  {
    name: 'Heatwave',
    type: 'Getaway',
    pay: 6000,
    seconds: 132,
    points: [
      [-481, -243],
      [-399, -80],
      [-319, 0],
      [-160, 0],
      [-79, 80],
      [-2, 80],
      [3, -237],
      [1, -398],
    ],
    desc: 'Hit every gate and lose the chase',
  },
  {
    name: 'Wake Runner',
    type: 'Offshore sprint',
    pay: 4200,
    seconds: 72,
    points: [
      [60, -398],
      [84, -304],
      [117, -162],
      [94, -42],
      [108, 77],
      [86, 199],
      [119, 296],
      [76, 389],
    ],
    desc: 'Board a speedboat and race down the bay',
  },
]
export function setJob(g, i, notify = false) {
  g.job = i
  g.stage = 0
  g.timer = -1
  g.jobBeat = 0
  g.navigation = null
  g.free = i < 0
  g.pin = null
  if (i === 1 && g.prize !== g.car && (isWater(g.prize) || g.prize.hp <= 0)) {
    Object.assign(g.prize, { x: -87.25, z: 183, a: 0, v: 0, side: 0, hp: 100, driver: 'parked' })
  }
  prepareRace(g)
  if (notify && i >= 0) g.note(jobs[i].name, jobs[i].desc)
}
export function objective(g) {
  const j = jobs[g.job]
  if (!j || g.jobBeat > 0) return null
  if (g.job === 1 && (g.stage === 0 || (g.stage < j.points.length && g.car !== g.prize))) return g.prize
  if (g.job === 5 && !g.car?.boat)
    return g.boats.reduce((a, b) => (dist(a, g.player) < dist(b, g.player) ? a : b))
  if (g.stage >= j.points.length) return null
  let [x, z] = j.points[g.stage]
  return { x, z }
}
export function jobText(g) {
  let j = jobs[g.job],
    s = g.stage
  if (!j) return g.pin ? 'Follow your waypoint' : 'Explore Palma Bay'
  if (g.jobBeat > 0) return 'Complete  ·  +$' + (g.lastPay || j.pay).toLocaleString('en-US')
  if (s >= j.points.length) return 'Lose the police'
  if (g.job === 5)
    return !g.car?.boat
      ? 'Board a speedboat  ·  ' + (g.mobile ? 'Enter' : 'F')
      : 'Buoy ' + (s + 1) + ' of ' + j.points.length
  if (g.job === 0)
    return s === 0
      ? 'Drive through the gold gates'
      : (g.ahead && !g.rivalTime ? '1st' : '2nd') + '  ·  Gate ' + (s + 1) + ' of ' + j.points.length
  if (g.job === 1)
    return !s
      ? 'Take the gold coupe  ·  ' + (g.mobile ? 'Enter' : 'F')
      : g.car !== g.prize
        ? 'Return to the gold coupe'
        : s === 1
          ? 'Get the coupe across the canal'
          : 'Deliver it to Port Azul'
  if (g.job === 2)
    return [
      'Line up east on the marked road',
      g.mobile ? 'Boost and hit the ramp' : 'Hold Shift and hit the ramp',
      'Reach the landing gate',
    ][s]
  if (g.job === 3) return !s ? 'Get out and grab the case' : 'Take the case to West End'
  return !s ? 'Start the getaway' : 'Gate ' + (s + 1) + ' of ' + j.points.length + '  ·  Keep moving'
}
export function tickJob(g, dt) {
  const j = jobs[g.job],
    p = g.player
  if (g.pin && dist(g.pin, p) < 8) {
    g.pin = null
    g.note('Arrived', 'Waypoint reached')
  }
  if (!j) return
  if (g.jobBeat > 0) {
    g.jobBeat -= dt
    if (g.jobBeat <= 0) {
      let n = g.job + 1
      if (n === jobs.length) {
        setJob(g, -1)
        if (g.completed === (1 << jobs.length) - 1)
          g.note('Palma Legend', 'All six jobs complete  ·  M for replays', 5)
        else g.note('Free roam', 'Choose your next job on the map')
      } else setJob(g, n, true)
    }
    return
  }
  if (g.timer > 0) {
    g.timer -= dt
    if (g.timer <= 0) {
      g.note('Out of time', 'Retry at the first gate')
      setJob(g, g.job)
      g.sound('fail')
      return
    }
  }
  const goal = objective(g)
  if (goal) {
    let hit = dist(p, goal) < (g.job === 3 && !g.stage ? 3.2 : 10.35) && !!g.car
    if (g.job === 5) hit = !!p.boat && (g.stage === 0 || dist(p, goal) < 13.5)
    if (g.job === 1 && g.stage === 0) hit = g.car === g.prize
    if (g.job === 1 && g.stage > 0 && g.car !== g.prize) hit = false
    if (g.job === 2 && g.stage === 1) hit = !!g.car && p.y > 1.29 && dist(p, goal) < 13
    if (g.job === 3 && !g.stage) hit = !g.car && dist(p, goal) < 3.2
    if (!hit) return
    if (g.stage === 0 && j.seconds) g.timer = j.seconds
    if (g.stage === 0 && g.job === 0) g.note('Race on', 'Beat the teal car for an extra $500', 1.85)
    if (!g.stage && (g.job === 1 || g.job === 3 || g.job === 4)) {
      g.peace = 0
      g.wanted(g.job === 4 ? 3 : 2)
    }
    if (g.job === 4 && g.stage === 4) {
      g.peace = 0
      g.wanted(4)
    }
    g.stage++
    g.reward(75)
    g.sound('gate')
    g.gateFlash = 0.62
    g.navigation = null
    g.nitro = min(100, g.nitro + 27)
  }
  if (g.stage >= j.points.length) {
    if (g.stars && (g.job === 1 || g.job === 4)) return
    g.jobBeat = 3.7
    scoreJob(g, j)
    g.timer = -1
    g.sound('win')
    g.completed |= 1 << g.job

    g.save()
  }
}
export function updateNav(g) {
  let p = g.player,
    target = g.pin || objective(g)
  if (g.job === 1 && g.stage > 0 && g.jobBeat <= 0 && g.car !== g.prize) target = g.prize
  if (!target) {
    g.navigation = null
    return
  }
  if (!g.navigation || g.time - g.navigation.t > 0.17 || dist(g.navigation.end, target) > 2) {
    let pts = route(p, target)
    if (
      g.car?.boat ||
      p.swim ||
      (g.job === 5 && p.x > 0) ||
      (g.job === 2 && g.stage > 0 && abs(p.z - 84) < 38)
    )
      pts = [{ x: p.x, z: p.z }, target]
    g.navigation = { points: pts, total: length(pts), end: { x: target.x, z: target.z }, t: g.time }
  }
}

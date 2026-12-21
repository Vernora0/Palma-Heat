import { dist, round, max, clamp, abs } from './base.js'

export const nodes = [],
  edges = []
for (let i = -8; i <= 0; i++)
  for (let j = -6; j <= 6; j++) {
    nodes.push({ x: i * 80, z: j * 80, id: nodes.length, links: [] })
  }
const n = nodes.length
const steps = new Int16Array(n * n),
  next = new Int16Array(n * n)
steps.fill(999)
for (const a of nodes)
  for (const b of nodes) {
    const k = a.id * n + b.id
    if (a === b) {
      steps[k] = 0
      next[k] = b.id
    } else if (dist(a, b) === 80 && !(a.x + b.x === -400 && a.z % 160 !== 0)) {
      a.links.push(b)
      steps[k] = 1
      next[k] = b.id
      if (a.id < b.id) edges.push({ a, b, x: (a.x + b.x) * 0.5, z: (a.z + b.z) * 0.5, vertical: a.x === b.x })
    }
  }
for (let i = 0; i < n; i++)
  for (let j = 0; j < n; j++)
    for (let k = 0; k < n; k++) {
      let alt = steps[j * n + i] + steps[i * n + k]
      if (alt < steps[j * n + k]) {
        steps[j * n + k] = alt
        next[j * n + k] = next[j * n + i]
      }
    }
export function project(p) {
  let near = null,
    best = 1e9,
    x,
    z
  for (const e of edges) {
    const dx = max(0, abs(e.x - p.x) - (e.vertical ? 0 : 40))
    const dz = max(0, abs(e.z - p.z) - (e.vertical ? 40 : 0))
    let d = dx * dx + dz * dz
    if (d < best) {
      near = e
      best = d
      x = e.vertical ? e.x : clamp(p.x, e.x - 40, e.x + 40)
      z = !e.vertical ? e.z : clamp(p.z, e.z - 40, e.z + 40)
    }
  }
  return { x, z, edge: near, off: Math.sqrt(best) }
}
export function route(a, b) {
  let src = project(a),
    dst = project(b)
  let out = [{ x: a.x, z: a.z }, src]
  if (src.edge !== dst.edge) {
    let lo = 1e6,
      u = null,
      v = null
    for (const x of [src.edge.a, src.edge.b])
      for (const y of [dst.edge.a, dst.edge.b]) {
        let d = dist(src, x) + steps[x.id * n + y.id] * 80 + dist(y, dst)
        if (d < lo) {
          lo = d
          u = x
          v = y
        }
      }
    out.push(u)
    for (let i = 0; u !== v && i < 36; i++) {
      u = nodes[next[u.id * n + v.id]]
      out.push(u)
    }
  }
  out.push(dst, { x: b.x, z: b.z })
  // Remove redundant points while retaining the actual turns for the HUD.
  const path = []
  for (const p of out) {
    if (path.length && dist(p, path.at(-1)) < 0.5) continue
    if (path.length > 1) {
      let q = path.at(-1),
        r = path.at(-2)
      if (
        (p.x === q.x && q.x === r.x && (p.z - q.z) * (q.z - r.z) >= 0) ||
        (p.z === q.z && q.z === r.z && (p.x - q.x) * (q.x - r.x) >= 0)
      )
        path.pop()
    }
    path.push({ x: p.x, z: p.z })
  }
  return path
}
export function along(path, meters) {
  let a = path[0]
  for (let i = 1; i < path.length; i++) {
    let b = path[i],
      d = dist(a, b)
    if (meters < d) return { x: a.x + ((b.x - a.x) * meters) / d, z: a.z + ((b.z - a.z) * meters) / d }
    meters -= d
    a = b
  }
  return a
}
export function length(path) {
  let d = 0
  for (let i = 1; i < path.length; i++) d += dist(path[i - 1], path[i])
  return d
}
export function district(p) {
  if (p.x > -43) return p.z < -206 ? 'North Beach' : p.z > 310 ? 'Coral Point' : 'Solana Beach'
  if (p.x > -154) return p.z > 0 ? 'Little Palma' : 'Mirage Heights'
  if (p.x > -245) return 'Canal District'
  if (p.x > -466) return p.z < -252 ? 'Vista Park' : p.z > 245 ? 'Sundown' : 'Downtown'
  return p.z > 128 ? 'Port Azul' : 'West End'
}
export const ramps = []
for (let z = -400; z <= 400; z += 160)
  for (let side of [-1, 1]) {
    // The two sides are offset to leave room for the landing.
    ramps.push({
      x: -200 + side * 29,
      z: z - side * 4,
      dx: -side,
      dz: 0,
      length: 12,
      width: 7.7,
      height: 3.8,
      canal: true,
    })
  }
for (let [x, z, dx, dz] of [
  [6.5, -207, 0, -1],
  [-86.25, 283, 0, 1],
  [-400, -76.1, 1, 0],
  [-316, -372, 0, -1],
  [-600, 326, 1, 0],
  [29, 317, 0, -1],
  [-480, 199, 0, 1],
])
  ramps.push({ x, z, dx, dz, length: 9.2, width: 5.7, height: 2.55 })
export function isWater(p) {
  return (
    p.x > 55 ||
    p.x < -673 ||
    abs(p.z) > 503 ||
    (abs(p.x + 200) < 23 && abs(p.z - 160 * round(p.z / 160)) > 10)
  )
}

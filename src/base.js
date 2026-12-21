import * as T from 'three'
export { T }
export const { sin, cos, max, min, abs, PI, sqrt, atan2, hypot, round, sign, floor, random, pow } = Math
export const TAU = PI * 2,
  clamp = (x, a, b) => max(a, min(b, x)),
  damp = (x, y, k, dt) => x + (y - x) * (1 - Math.exp(-k * dt)),
  delta = (a, b) => atan2(sin(b - a), cos(b - a))
export const params = new URLSearchParams(location.search)
const surface = document.createElement('canvas')
const gl = surface.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' })
if (!gl) {
  document.body.innerHTML =
    '<main style="margin:10vw"><h1>Palma Heat</h1>This game needs WebGL 2. Open it in an up-to-date browser with graphics acceleration enabled.</main>'
  throw Error('WebGL 2 is unavailable')
}
let dbg = gl.getExtension('WEBGL_debug_renderer_info')
export const software =
  !!dbg && /swiftshader|llvmpipe|software/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
export let quality = params.has('hd') ? 2 : software ? 0 : 1
export const lite = software && quality === 0
if (lite) document.body.classList.add('lite')
const antialias = quality !== 0
export const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(62, innerWidth / innerHeight, 0.08, 850),
  renderer = new T.WebGLRenderer({
    antialias,
    canvas: antialias ? undefined : surface,
    context: antialias ? undefined : gl,
    powerPreference: 'high-performance',
  })
document.body.prepend(renderer.domElement)
export const $ = (s) => document.getElementById(s)
export function setQuality(n) {
  quality = n
  resize()
}
let running = false
export function moving(on) {
  if (lite && quality === 0 && running !== on) {
    running = on
    resize()
  }
}
export function resize() {
  renderer.setPixelRatio(
    quality === 2
      ? min(devicePixelRatio * 1.25, 1.65, 2200 / innerWidth)
      : quality === 1
        ? min(devicePixelRatio, 1.35, 1800 / innerWidth)
        : min(1, Math.sqrt((software ? (running ? 146000 : 810000) : 850000) / (innerWidth * innerHeight))),
  )
  renderer.setSize(innerWidth, innerHeight)
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
}
resize()
addEventListener('resize', resize)
export function group(p, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  p?.add(g)
  return g
}
export const boxG = new T.BoxGeometry(),
  mats = new Map()
export function mat(c) {
  if (c.isMaterial) return c
  if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c }))
  return mats.get(c)
}
export function mesh(p, geo, c, x = 0, y = 0, z = 0) {
  let m = new T.Mesh(geo, mat(c))
  p?.add(m)
  m.position.set(x, y, z)
  return m
}
export function box(p, c, x, y, z, w, h, d) {
  let m = mesh(p, boxG, c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export const dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
let seed = 123
export function rand() {
  seed = (1664525 * seed + 1013904223) >>> 0
  return seed / 4294967296
}
export const pick = (a) => a[floor(rand() * a.length)]

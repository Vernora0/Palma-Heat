import { scene, abs } from './base.js'
import { Batch, basic } from './geo.js'
import { ramps } from './nav.js'
import './ground.js'
export function makeRamps() {
  const b = new Batch(),
    light = new Batch()
  for (const r of ramps) {
    let { x, z, dx, dz, width, length, height } = r
    const p = (a, c, k = 0) => [
      x + (a - 0.5) * length * dx - dz * c * width,
      height * a + k + 0.035,
      z + (a - 0.5) * length * dz + dx * c * width,
    ]
    b.quad(p(0, -0.5), p(0, 0.5), p(1, 0.5), p(1, -0.5), 0x323344, 0x605169)
    b.quad(p(1, -0.5, -height), p(1, 0.5, -height), p(1, 0.5), p(1, -0.5), 0x211c33)
    for (let s of [-1, 1]) {
      b.tri(p(0, 0.5 * s), p(1, 0.5 * s), p(1, 0.5 * s, -height), 0xf58b32)
      light.quad(
        p(0, 0.5 * s, 0.03),
        p(0, 0.455 * s, 0.03),
        p(1, 0.455 * s, 0.03),
        p(1, 0.5 * s, 0.03),
        0xffb740,
      )
      for (let i = 0; i < 4; i++) {
        let t = 0.04 + i * 0.21
        light.quad(
          p(t, s * 0.384, 0.034),
          p(t + 0.123, 0, 0.034),
          p(t + 0.189, 0, 0.034),
          p(t + 0.066, s * 0.384, 0.034),
          i % 2 ? 0xffbf38 : 0xfffadc,
        )
      }
    }
  }
  b.add(scene)
  light.add(scene, basic)
}
export function groundAt(p) {
  for (const r of ramps) {
    let x = p.x - r.x,
      z = p.z - r.z
    let d = r.dx * x + r.dz * z
    if (abs(d) <= 0.5 * r.length && abs(r.dx * z - r.dz * x) <= r.width * 0.5)
      return { r, height: (d / r.length + 0.5) * r.height }
  }
  return { r: null, height: 0 }
}

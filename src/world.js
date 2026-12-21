import { landmarks, updateLandmarks } from './landmarks.js'
import { makeRamps } from './stunts.js'
import { cam, cos, sin, abs, clamp, quality } from './base.js'
import { initPalms, updatePalms, trunkContact } from './flora.js'
import { setupSky, updateSky } from './sky.js'
import { makeGround, updateGround } from './ground.js'
import { designCity, cullCity, buildings } from './city.js'
export const limits = { w: -670, e: 55, n: -503, s: 503 },
  solids = buildings
export function collide(p, r, solid = false) {
  const x = p.x,
    z = p.z
  p.x = clamp(p.x, limits.w + r, limits.e - r)
  p.z = clamp(p.z, limits.n + r, limits.s - r)
  for (const b of solids) {
    const dx = p.x - b.x,
      dz = p.z - b.z,
      ox = b.w + r - abs(dx),
      oz = b.d + r - abs(dz)
    if (ox > 0 && oz > 0) {
      if (ox < oz) p.x += (Math.sign(dx) || 1) * ox
      else p.z += (Math.sign(dz) || 1) * oz
      return true
    }
  }
  return solid && (p.x !== x || p.z !== z || trunkContact(p, r))
}
export function makeWorld() {
  setupSky()
  designCity()
  landmarks()
  initPalms()
  makeRamps()
  makeGround()
}
export function updateWorld(t, yaw) {
  const { x, z } = cam.position
  updateGround(t)
  updateSky(t)
  updatePalms(x, z, sin(yaw), -cos(yaw), quality === 0 ? 0.54 : 1)
  updateLandmarks(t)
  cullCity(x, z, sin(yaw), -cos(yaw))
}

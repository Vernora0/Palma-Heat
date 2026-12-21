import { cam, scene, renderer, cos, sin, clamp, max, $, moving } from './base.js'
import { collide } from './world.js'

export function togglePhoto(g) {
  if (g.paused || g.down) return
  g.drag = false
  g.shooting = false
  if (g.photo) {
    g.camYaw = g.photo.originalYaw
    cam.fov = g.photo.originalFov
    cam.updateProjectionMatrix()
    g.photo = null
  } else {
    moving(false)
    g.photo = {
      originalYaw: g.camYaw,
      originalFov: cam.fov,
      distance: g.car?.boat ? 12.6 : g.car ? 8.7 : 4.62,
      pitch: 0.189,
      fov: 44,
      dirty: true,
    }
  }
  g.touch = {}
  for (const k in g.keys) g.keys[k] = false
  $('hud').hidden = !!g.photo
  $('photoTools').hidden = !g.photo
}
export function photoKeys(g, code) {
  if (['KeyV', 'KeyM', 'Escape', 'KeyP'].includes(code)) {
    togglePhoto(g)
    return
  }
  if (code === 'KeyH') $('photoTools').hidden = !$('photoTools').hidden
  if (code === 'Enter') saveFrame(g)
}
function saveFrame(g) {
  if (!g.photo) return
  renderer.render(scene, cam)
  const btn = $('saveShot')
  btn.textContent = 'Saving…'
  renderer.domElement.toBlob((blob) => {
    if (!blob) {
      btn.textContent = 'Try again'
      return
    }
    const a = document.createElement('a'),
      url = URL.createObjectURL(blob)
    a.href = url
    a.download = 'Palma-Heat-' + Date.now() + '.png'
    a.click()
    btn.textContent = 'Save PNG'
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }, 'image/png')
}
export function setupPhoto(g) {
  $('saveShot').onclick = () => saveFrame(g)
  $('closePhoto').onclick = () => togglePhoto(g)
  renderer.domElement.addEventListener(
    'wheel',
    (e) => {
      if (!g.photo) return
      e.preventDefault()
      g.photo.distance = clamp(
        g.photo.distance * Math.exp(e.deltaY * 0.0012),
        g.car?.boat ? 5 : g.car ? 3.1 : 1.9,
        27,
      )
      g.photo.dirty = true
    },
    { passive: false },
  )
  addEventListener('resize', () => {
    if (g.photo) g.photo.dirty = true
  })
}
export function photoCamera(g) {
  const p = g.player,
    view = g.photo,
    fx = sin(g.camYaw),
    fz = -cos(g.camYaw)
  const y = p.y + (g.car?.boat ? 1.1 : g.car ? 0.85 : g.hero.swim ? 1.51 : 1.04)
  let r = view.distance * cos(view.pitch)
  for (let s = 0.5; s <= r; s += 0.3) {
    const at = { x: p.x - s * fx, z: p.z - s * fz }
    if (collide(at, 0.19)) {
      r = max(0.38, s - 0.25)
      break
    }
  }
  cam.fov = view.fov
  cam.updateProjectionMatrix()
  cam.position.set(p.x - r * fx, max(0.24, y + view.distance * sin(view.pitch)), p.z - r * fz)
  cam.lookAt(p.x, y, p.z)
  cam.updateMatrixWorld()
  view.dirty = false
}

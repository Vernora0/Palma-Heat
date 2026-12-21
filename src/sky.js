import { lowTone } from './geo.js'
import { T, lite, scene, cam, renderer, mesh, rand, PI } from './base.js'

export function canvas(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d', { willReadFrequently: true }), w, h)
  return c
}
export function texture(c, repeat = false) {
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = lite ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy())
  return t
}
export const sun = new T.DirectionalLight(0xffd198, 2.52),
  ambient = new T.HemisphereLight(0xfff0ff, 0xa597bf, 1.98)
sun.position.set(57, 62, -84)
const noise = texture(
  canvas(256, 256, (c, w, h) => {
    const data = c.getImageData(0, 0, w, h)
    for (let n = 0; n < data.data.length; n += 4) {
      data.data[n] = rand() * 255
      data.data[n + 1] = rand() * 255
      data.data[n + 2] = rand() * 255
      data.data[n + 3] = 255
    }
    c.putImageData(data, 0, 0)
  }),
  true,
)
noise.colorSpace = T.NoColorSpace
noise.anisotropy = 1
export const night = lowTone
const clock = { value: 0 }
const skyMat = new T.ShaderMaterial({
  side: T.BackSide,
  depthWrite: false,
  depthTest: true,
  uniforms: { night, noiseMap: { value: noise }, time: clock },
  vertexShader: `varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
  fragmentShader: `varying vec3 dir;
 uniform sampler2D noiseMap;
 uniform float time, night;
 float clouds(vec2 p) {
  vec2 q=p*vec2(0.6,1.);
  vec4 n=vec4(texture2D(noiseMap,q*0.028).r,texture2D(noiseMap,q*0.057).g,texture2D(noiseMap,q*0.14).b,texture2D(noiseMap,q*0.36).r);
  return dot(n,vec4(.52,.265,.145,.07));
 }
 void main(){
  vec3 d=normalize(dir);
  vec3 s=normalize(vec3(.161,.144,-1.0));
  float h=max(0.0,d.y);
  float sunD=length(d-s);
  float sunny=pow(max(dot(d,s),0.0),5.);
  vec3 c=mix(vec3(1.,.62,.53),vec3(1.,.54,.54),smoothstep(0.,.20,h));
  c=mix(c,vec3(.47,.42,.73),smoothstep(.11,.48,h));
  c=mix(c,vec3(.12,.36,.66),smoothstep(.28,.88,h));
  c+=vec3(.115,.20,.055)*sunny;
  vec2 uv=d.xz/(h+.065);
  vec2 uv2=vec2(uv.x+time*.002,uv.y*2.0);
  float f=clouds(uv2*.78);
  float edge=smoothstep(.472,.62,f);
  float cloud=edge*smoothstep(.015,.14,h)*(1.-smoothstep(.45,1.,h)*.55);
  vec3 cc=mix(vec3(1.,.68,.65),vec3(.57,.38,.65),smoothstep(.3,.85,f));
  cc+=sunny*vec3(.21,.16,.02)+vec3(.3,.2,.1)*(1.-edge);
  c=mix(c,cc,cloud*.8);
  c+=vec3(1.,.79,.32)*(.15*exp(-sunD*4.)+.46*exp(-sunD*16.));
  float disk=1.-smoothstep(.056,.059,sunD);
  c=mix(c,vec3(1.,1.,.86),disk*.98);
  c=mix(vec3(.99,.69,.62),c,smoothstep(-.015,.04,h));
  if(night>0.001){
   vec3 nc=mix(vec3(.52,.235,.448),vec3(.14,.124,.365),smoothstep(0.,.214,h));
   nc=mix(nc,vec3(.017,.026,.134),smoothstep(.15,.6,h));
   nc=mix(nc,vec3(.324,.216,.49),cloud*.61);
   float star=texture2D(noiseMap,uv2*.43).g;
   nc+=.87*smoothstep(.923,.99,star)*smoothstep(.05,.45,h)*(1.-cloud);
   float moon=length(d-normalize(vec3(.18,.237,-1.)));
   nc+=vec3(.33,.52,.95)*(.36*exp(-moon*8.)+.41*exp(-moon*28.));
   nc=mix(nc,vec3(.85,.99,1.),(1.-smoothstep(.037,.039,moon))*(1.-.33*cloud));
   c=mix(c,nc,night);
  }
  gl_FragColor=vec4(c,1.);
 }`,
})
if (lite) {
  skyMat.fragmentShader = skyMat.fragmentShader.replace(
    /vec4 n=vec4[^;]*;[^}]*}/,
    'return texture2D(noiseMap,q*0.028).r*.63+texture2D(noiseMap,q*0.057).g*.37;}',
  )
}
const dome = mesh(null, new T.SphereGeometry(10, 24, 16), skyMat)
dome.renderOrder = 900
export function setupSky() {
  scene.background = new T.Color(0xffbd9d)
  scene.fog = new T.FogExp2(0xf7ac9c, 0.00485)
  scene.add(sun, ambient, dome)
}
const dusk = new T.Color(0x48336f),
  moonBlue = new T.Color(0x808dfe),
  ambition = new T.Color(0xa9bbff),
  groundTone = new T.Color(0x675084)
export function updateSky(t) {
  const k = night.value
  scene.fog.color.set(0xf7ac9c).lerp(dusk, k)
  scene.fog.density = 0.00485 - k * 0.00102
  sun.color.set(0xffd198).lerp(moonBlue, k)
  sun.intensity = 2.52 - k * 1.19
  ambient.color.set(0xfff0ff).lerp(ambition, k)
  ambient.groundColor.set(0xa597bf).lerp(groundTone, k)
  ambient.intensity = 1.98 - k * 0.962
  clock.value = t
  dome.position.copy(cam.position)
}

// A lightweight panoramic city reflection, shared by glass, chrome and paint.
export const env = new T.CubeTexture(
  Array.from({ length: 6 }, (_, i) =>
    canvas(256, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#647acc')
      g.addColorStop(0.32, '#ff9da3')
      g.addColorStop(0.47, '#ffe6ba')
      g.addColorStop(0.5, '#ffbd83')
      g.addColorStop(0.51, '#66525d')
      g.addColorStop(1, '#202236')
      c.fillStyle = i === 2 ? '#687fd2' : i === 3 ? '#2e293d' : g
      c.fillRect(0, 0, w, h)
      if (i === 2 || i === 3) return
      for (let x = 0; x < 256; ) {
        let y = 130 - rand() ** 2 * (i === 1 ? 19 : 70)
        const width = 6 + rand() * 24
        c.fillStyle = rand() < 0.5 ? '#594c6a' : '#8f6b78'
        c.fillRect(x, y, width, 140 - y)
        c.fillStyle = '#f1ae8e'
        for (let r = y + 2; r <= 130; r += 4) c.fillRect(x, r, width - 2, 1)
        x += width + rand() * 6
      }
      if (i === 5) {
        c.fillStyle = '#fffce1'
        c.fillRect(74, 86, 52, 21)
      }
    }),
  ),
)
env.colorSpace = T.SRGBColorSpace
env.needsUpdate = true
const shadowMap = texture(
  canvas(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(64, 64, 2, 64, 64, 64)
    g.addColorStop(0, '#130d29fa')
    g.addColorStop(0.47, '#120d24e0')
    g.addColorStop(0.77, '#1e132c65')
    g.addColorStop(1, '#21143500')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  }),
)
const blobMat = new T.MeshBasicMaterial({ map: shadowMap, depthWrite: false, transparent: true })
const plane = new T.PlaneGeometry()
export function shadow(g, w, d, y = 0.028) {
  let p = mesh(g, plane, blobMat, 0, y, 0)
  p.rotation.x = -PI / 2
  p.scale.set(w, d, 1)
  return p
}

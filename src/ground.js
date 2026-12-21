import { T, lite, scene, mesh, rand, PI, TAU, cos, sin } from './base.js'
import { texture, canvas, night } from './sky.js'

const texSize = 1536
const street = canvas(texSize, texSize, (c, w, h) => {
  const N = w / 80
  c.scale(N, N)
  c.fillStyle = '#514d59'
  c.fillRect(0, 0, 80, 80)
  c.translate(40, 40)
  for (let axis = 0; axis < 2; axis++) {
    for (let s of [-1, 1]) {
      c.save()
      c.scale(s, 1)
      const edge = c.createLinearGradient(0, 0, 10, 0)
      for (let [a, b] of [
        [0, 0.03],
        [0.12, 0.01],
        [0.2, 0.09],
        [0.32, 0.01],
        [0.41, 0.08],
        [0.52, 0.03],
        [0.61, 0.1],
        [0.72, 0.012],
        [0.82, 0.08],
        [0.91, 0.04],
        [1, 0.32],
      ])
        edge.addColorStop(a, 'rgba(9,7,19,' + b + ')')
      c.fillStyle = edge
      for (let z of [-40, 10]) {
        c.fillRect(0, z, 10, 30)
        c.fillStyle = '#c6bbc0'
        c.fillRect(8.67, z, 0.112, 30)
        c.fillStyle = '#80737a'
        c.fillRect(9.58, z, 0.42, 30)
        c.fillStyle = '#3c3545'
        c.fillRect(9.5, z, 0.046, 30)
        c.fillStyle = '#eeb356'
        c.fillRect(0.119, z, 0.132, 30)
        c.fillStyle = '#d7cfd2'
        for (let j = 0; j < 4; j++) c.fillRect(4.35, z + 1.4 + j * 8, 0.114, 3.12)
        c.fillStyle = edge
      }
      // Crosswalk bars and stop lines.
      c.fillStyle = '#cfc2bf'
      for (let x = 0; x < 8; x += 1.21) c.fillRect(0.63 + x, -9.18, 0.64, 2.41)
      c.fillStyle = '#dfd3c9'
      c.fillRect(0.28, s === 1 ? 10.45 : -10.76, 8.5, 0.31)
      for (let i = 0; i < 2; i++) {
        let z = i === 0 ? -20 : 24
        c.fillStyle = '#312f3c'
        c.fillRect(9.09, z, 0.75, 1.25)
        c.fillStyle = '#86777b'
        for (let j = 0; j < 9; j++) c.fillRect(9.09, z + 0.06 + 0.137 * j, 0.75, 0.049)
      }
      // Road repairs, small cracks and flecks in the paint.
      c.lineWidth = 0.022
      for (let k = 0; k < 21; k++) {
        let x = rand() * 9.5,
          y = rand() * 80 - 40
        c.strokeStyle = 'rgba(20,13,31,.35)'
        c.beginPath()
        c.moveTo(x, y)
        for (let j = 0; j < 6; j++) {
          x += rand() * 0.6 - 0.1
          y += rand() * 0.42 - 0.22
          c.lineTo(x, y)
        }
        c.stroke()
      }
      c.restore()
    }
    c.rotate(PI / 2)
  }
  // Circular utility covers.
  for (let [x, y] of [
    [-5.8, 23],
    [26, -3.3],
  ]) {
    c.beginPath()
    c.arc(x, y, 0.495, 0, TAU)
    c.fillStyle = '#3f3a49'
    c.fill()
    c.strokeStyle = '#79707a'
    c.lineWidth = 0.06
    c.stroke()
    c.beginPath()
    c.arc(x, y, 0.38, 0, TAU)
    c.stroke()
  }
  c.resetTransform()
  const img = c.getImageData(0, 0, w, h)
  for (let i = 0; i < img.data.length; i += 4) {
    let n = (rand() + rand() - 1) * 22
    if (img.data[i] > 120 && rand() < 0.135) n -= 62
    for (let j = 0; j < 3; j++) img.data[i + j] += n
  }
  c.putImageData(img, 0, 0)
})
function valueNoise(w) {
  let c = canvas(w, w, (ctx, w, h) => {
    let im = ctx.getImageData(0, 0, w, h)
    for (let i = 0; i < im.data.length; i += 4) {
      im.data[i] = rand() * 255
      im.data[i + 1] = rand() * 255
      im.data[i + 2] = rand() * 255
      im.data[i + 3] = 255
    }
    ctx.putImageData(im, 0, 0)
  })
  return c
}
const pixels = texture(valueNoise(256), true)
pixels.colorSpace = T.NoColorSpace
pixels.anisotropy = 1
const road = texture(street, true)
road.colorSpace = T.NoColorSpace
road.flipY = false
const shadeW = lite ? 1536 : 3072,
  shadeH = lite ? 2048 : 4096
const shadowCanvas = canvas(shadeW, shadeH, (c, w, h) => {
  c.fillStyle = 'white'
  c.fillRect(0, 0, w, h)
  c.scale(w / 768, h / 1024)
  c.translate(688, 512)
})
const shadowCtx = shadowCanvas.getContext('2d')
export function castPoly(points, color = '#343434') {
  const c = shadowCtx
  c.beginPath()
  c.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) c.lineTo(...points[i])
  c.closePath()
  c.fillStyle = color
  c.fill()
}
export function castLine(x, z, y, dx, dz, r = 0.1, top = y) {
  const c = shadowCtx
  c.strokeStyle = '#414141'
  c.lineWidth = r
  c.beginPath()
  c.moveTo(x - y * 0.85, z + y * 1.3)
  c.lineTo(x + dx - top * 0.85, z + dz + top * 1.3)
  c.stroke()
}
export function castBox(x, z, w, d, h) {
  let x0 = x - w * 0.5,
    x1 = x + w * 0.5,
    z0 = z - d * 0.5,
    z1 = z + d * 0.5
  castPoly([
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x1 - h * 0.85, z1 + h * 1.3],
    [x0 - h * 0.85, z1 + h * 1.3],
    [x0 - h * 0.85, z0 + h * 1.3],
  ])
  const c = shadowCtx
  c.lineWidth = 1.3
  c.strokeStyle = '#696969'
  c.strokeRect(x0, z0, w, d)
}
export function castPalm(x, z, h, r) {
  castLine(x, z, 0, 0, 0, 0.36, h)
  x -= h * 0.85
  z += h * 1.3
  for (let i = 0; i < 11; i++) {
    let a = (TAU / 11) * i + rand() * 0.43,
      dx = r * cos(a),
      dz = r * sin(a),
      s = 0.116 + rand() * 0.064
    castPoly(
      [
        [x, z],
        [x + dx * 0.36 - dz * s, z + dz * 0.36 + dx * s],
        [x + dx * 0.76 - dz * s * 0.5, z + dz * 0.76 + dx * s * 0.5],
        [x + dx, z + dz],
        [x + dx * 0.52 + dz * s, z + dz * 0.52 - dx * s],
      ],
      '#494949',
    )
  }
}
const groundVS = `varying vec3 pos;void main(){vec4 world=modelMatrix*vec4(position,1.);pos=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`
const clock = { value: 0 }
export function makeGround() {
  const baked = texture(shadowCanvas)
  baked.flipY = false
  baked.colorSpace = T.NoColorSpace
  baked.anisotropy = lite ? 1 : 4
  let mat = new T.ShaderMaterial({
    uniforms: { night, road: { value: road }, baked: { value: baked }, noiseTex: { value: pixels } },
    vertexShader: groundVS,
    fragmentShader: `varying vec3 pos; uniform float night;uniform sampler2D road,baked,noiseTex;
 void main(){
 vec2 p=pos.xz;
 vec2 k=abs(mod(p+40.,80.)-40.);
 vec2 canal=vec2(abs(p.x+200.),abs(mod(p.y+80.,160.)-80.));
 if(canal.x<23.&&canal.y>10.)discard;
 vec3 col=texture2D(road,p/80.+.5).rgb;
 float n=texture2D(noiseTex,p*.0015).r-.5;
 float g=texture2D(noiseTex,p*.042).g-.5;
 float f=texture2D(noiseTex,p*.124).b-.5;
 float sh=texture2D(baked,(p+vec2(688.,512.))/vec2(768.,1024.)).r;
 bool promenade=p.x>10.||p.x< -650.||abs(p.y)>490.;
 bool walk=promenade||(k.x>=10.&&k.y>=10.)||(canal.x<30.&&canal.y>10.);
 if(walk){
 vec2 seam=abs(fract(p*.5)-.5);
 float line=smoothstep(.466,.51,max(seam.x,seam.y));
 col=vec3(.785,.691,.633)-line*.108+vec3(g*.038+n*.044);
 if(k.x<10.3||k.y<10.3) col+=.097;
 if((p.x>16.||abs(p.y)>496.||p.x< -656.)&&canal.x>23.){
 col=vec3(.979,.765,.516)+n*.074+g*.079;
 if(p.x>51.)col-=.14*smoothstep(51.,57.,p.x);
 if(p.x<25.&&p.x>16.)col=mix(vec3(.42,.535,.276),col,smoothstep(18.,23.,p.x+3.*n));
 }
 }else{
 col+=vec3(n*.038+g*.043+f*.025);
 vec2 ray=normalize(p-cameraPosition.xz);
 col+=vec3(1.,.56,.22)*(.15+n*.06)*pow(max(dot(ray,normalize(vec2(.245,-1.))),0.),13.)*sh;
 }
 col*=mix(vec3(.57,.618,.83),vec3(1.05,.985,.944),sh);
 col+=f*.043;
 float d=length(p-cameraPosition.xz);
 col=mix(col,vec3(.97,.671,.619),1.-exp(-d*d*.000024));
 if(night>.001){
  vec3 dark=col*vec3(.355,.34,.59);
  vec2 modp=mod(p,80.);
  float lamppool=length(vec2(k.x-7.85,modp.y-51.));
  float crosslight=length(vec2(k.x-4.95,k.y-10.));
  float shop=length(vec2(k.x-11.,k.y-25.));
  float front=exp(-.22*abs(k.x-9.))+exp(-.23*abs(k.y-9.));
  float gleam=clamp(.5+g*.82+n*.31+.3*f,0.,1.);
  vec3 neon=mix(vec3(.034,.58,.61),vec3(.95,.042,.291),smoothstep(-.17,.19,sin(p.y*.09+p.x*.039)));
  dark+=neon*(exp(-.105*shop)*.69+front*.24)*gleam;
  dark+=vec3(.89,.493,.275)*exp(-.183*lamppool)*(.37+gleam*.37);
  dark+=vec3(.156,.524,.449)*exp(-.31*crosslight)*gleam*.61;
  dark+=vec3(.28,.103,.39)*max(0.,.52-n)*smoothstep(9.,66.,d)*.44;
  dark=mix(dark,vec3(.283,.20,.438),1.-exp(-d*d*.000016));
  col=mix(col,dark,night);
 }
 gl_FragColor=vec4(col,1.);
 }`,
  })
  if (lite)
    mat.fragmentShader = mat.fragmentShader
      .replace('float g=texture2D(noiseTex,p*.042).g-.5;', 'float g=n;')
      .replace('float f=texture2D(noiseTex,p*.124).b-.5;', 'float f=g;')
  const ground = mesh(scene, new T.PlaneGeometry(730, 1008), mat, -309, 0, 0)
  ground.rotation.x = -PI * 0.5
  ground.renderOrder = 712
  const sea = new T.ShaderMaterial({
    uniforms: { night, time: clock, noiseTex: { value: pixels } },
    vertexShader: groundVS,
    fragmentShader: `varying vec3 pos; uniform float night;
 uniform sampler2D noiseTex;
 uniform float time;
 void main(){
 vec2 p=pos.xz;
 vec3 view=normalize(pos-cameraPosition);
 float d=distance(pos,cameraPosition);
 float f=texture2D(noiseTex,p*vec2(.014,.003)+time*.008).r;
 float n=texture2D(noiseTex,p*vec2(.041,.012)-time*.02).b;
 float rim=sin(p.x*1.1+p.y*.24+time*2.8)*.5+.5;
 vec3 c=mix(vec3(.105,.625,.656),vec3(.063,.41,.62),smoothstep(16.,128.,d));
 c+=vec3(.19,.14,.19)*(f+n-.92)+.04*rim;
 float sun=pow(max(0.,dot(normalize(view.xz),normalize(vec2(.21,-1.)))),17.);
 c+=vec3(1.,.64,.23)*sun*smoothstep(.6,1.45,f+n)*1.6;
 c+=vec3(.19,.156,.131)*smoothstep(1.26,1.74,f+n+.3*rim);
 float edge=min(abs(56.-p.x),abs(abs(p.y)-504.));
 c+=vec3(.56,.37,.28)*(1.-smoothstep(0.,2.5,edge+f*1.9-.7*rim));
 c=mix(c,vec3(1.,.693,.624),1.-exp(-d*.0056));
 vec3 deep=c*vec3(.23,.23,.52);
 deep+=vec3(.9,.22,.54)*smoothstep(.57,1.52,n+f)*(.4+.32*rim)*exp(-.024*abs(55.-p.x));
 deep+=vec3(.17,.39,.74)*sun*rim;
 c=mix(c,mix(deep,vec3(.29,.196,.42),1.-exp(-d*.0048)),night);
 gl_FragColor=vec4(c,1.);
 }`,
  })
  const water = mesh(scene, new T.PlaneGeometry(2300, 2600), sea, -300, -0.48, 0)
  water.rotation.x = -PI * 0.5
  water.renderOrder = 755
}
export function updateGround(t) {
  clock.value = t
}

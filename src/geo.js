import { T, lite, TAU, sin, cos, mesh } from './base.js'
const colors = new Map()
export function color(c) {
  if (c?.isColor) return c
  if (!colors.has(c)) colors.set(c, new T.Color(c))
  return colors.get(c)
}
export function shade(c, k) {
  return color(c).clone().multiplyScalar(k)
}
const v1 = new T.Vector3(),
  v2 = new T.Vector3(),
  v3 = new T.Vector3()
export const basic = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  lit = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })

// On software WebGL the city's static geometry is vertex-lit. Keep accurate
// Phong highlights on the player's vehicle and the full shaders on the GPU.
export const lowTone = { value: 0 }
const fast = new T.ShaderMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  uniforms: { dusk: lowTone },
  vertexShader: `uniform float dusk;
 varying vec3 shade;
 void main(){
 vec3 p=position,n=normal;
 #ifdef USE_INSTANCING
 p=(instanceMatrix*vec4(p,1.)).xyz;
 n=normalize(mat3(instanceMatrix)*n);
 #endif
 n=normalize(mat3(modelMatrix)*n);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 float lambert=dot(n,vec3(.48,.52,-.71));
 vec3 light=vec3(.69,.67,.81)+vec3(.139,.148,.115)*n.y+vec3(.45,.28,.13)*max(0.,lambert);
 vec3 fog=mix(vec3(.967,.67,.61),vec3(.28,.2,.43),dusk);
 float depth=-mv.z;
 shade=mix(sqrt(color)*light*mix(vec3(1.),vec3(.46,.55,.83),dusk),fog,1.-exp(-depth*depth*.000023));
 gl_Position=projectionMatrix*mv;
 }`,
  fragmentShader: `varying vec3 shade;void main(){gl_FragColor=vec4(shade,1.);}`,
})
export const staticMat = lite ? fast : lit
export class Batch {
  constructor() {
    this.pos = []
    this.col = []
    this.uv = []
    this.idx = []
  }
  v(p, c, u = 0, v = 0) {
    const { r, g, b } = color(c)
    this.col.push(r, g, b)
    this.pos.push(p[0], p[1], p[2])
    this.uv.push(u, v)
  }
  quad(a, b, c, d, t, top = t, u = 1, v = 1, s = 0, l = 0) {
    let i = this.pos.length / 3
    this.v(a, t, s, l)
    this.v(b, t, s + u, l)
    this.v(c, top, s + u, l + v)
    this.v(d, top, s, l + v)
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  tri(a, b, c, t, tip = t) {
    let i = this.pos.length / 3
    this.v(a, t)
    this.v(b, t, 1)
    this.v(c, tip, 0.5, 1)
    this.idx.push(i, i + 1, i + 2)
  }
  box(t, x, y, z, w, h, d, top = t, omitBottom = false) {
    let a = x - w / 2,
      b = x + w / 2,
      f = z - d / 2,
      g = z + d / 2,
      m = y - h / 2,
      n = y + h / 2
    this.quad([a, m, g], [b, m, g], [b, n, g], [a, n, g], t, top)
    this.quad([b, m, f], [a, m, f], [a, n, f], [b, n, f], t, top)
    this.quad([b, m, g], [b, m, f], [b, n, f], [b, n, g], t, top)
    this.quad([a, m, f], [a, m, g], [a, n, g], [a, n, f], t, top)
    this.quad([a, n, g], [b, n, g], [b, n, f], [a, n, f], top)
    if (!omitBottom) this.quad([a, m, f], [b, m, f], [b, m, g], [a, m, g], t)
  }
  // A bar running between two arbitrary points. The first axis stays level.
  beam(t, a, b, w, h = w) {
    v1.fromArray(a)
    v2.fromArray(b).sub(v1).normalize()
    v3.set(v2.z, 0, -v2.x)
    if (v3.lengthSq() < 0.0001) v3.set(1, 0, 0)
    v3.normalize()
    v1.crossVectors(v2, v3)
      .normalize()
      .multiplyScalar(h * 0.5)
    v3.multiplyScalar(w * 0.5)
    const pt = (p, i, j) => [p[0] + i * v3.x + j * v1.x, p[1] + j * v1.y, p[2] + i * v3.z + j * v1.z]
    const coords = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ]
    const u = coords.map((c) => pt(a, ...c)),
      v = coords.map((c) => pt(b, ...c))
    for (let j = 0; j < 4; j++) {
      let k = (j + 1) % 4
      this.quad(u[j], u[k], v[k], v[j], t)
    }
    this.quad(u[3], u[2], u[1], u[0], t)
    this.quad(...v, t)
  }
  // A capped frustum aligned with x, y or z.
  cyl(t, x, y, z, r, h, n = 12, axis = 'y', r2 = r, caps = true, top = t) {
    const pt = (i, r, d) => {
      let a = cos((i * TAU) / n) * r,
        b = sin((i * TAU) / n) * r
      return axis === 'y'
        ? [x + a, y + d, z - b]
        : axis === 'x'
          ? [x + d, y + a, z + b]
          : [x + a, y + b, z + d]
    }
    for (let j = 0; j < n; j++) {
      let a = pt(j, r, -h / 2),
        b = pt(j + 1, r, -h / 2),
        c = pt(j + 1, r2, h / 2),
        d = pt(j, r2, h / 2)
      this.quad(a, b, c, d, t, top)
      if (caps) {
        this.tri(b, a, pt(0, 0, -h / 2), t)
        this.tri(d, c, pt(0, 0, h / 2), top)
      }
    }
  }
  geom(normals = true) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.idx)
    if (normals) g.computeVertexNormals()
    return g
  }
  add(p, material = staticMat) {
    return this.pos.length ? mesh(p, this.geom(!material.isMeshBasicMaterial), material) : null
  }
}

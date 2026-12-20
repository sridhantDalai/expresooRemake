// A cloud of glossy beads on springs. Each bead is a point drawn as a lit sphere, moved on the CPU so it can be pushed around.
import * as THREE from 'three'

export const calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const mat = () => new THREE.ShaderMaterial({
  alphaToCoverage: true,
  uniforms: { uPx: { value: 1 }, uFade: { value: 1 }, uSize: { value: .05 } },
  vertexShader: `attribute vec3 aN,aC;uniform float uPx,uFade,uSize;varying vec3 vN,vC;
  void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;float s=length(modelMatrix[0].xyz);
  gl_PointSize=max(1.5,uSize*s*uPx*projectionMatrix[1][1]/-m.z)*uFade;vN=normalize(normalMatrix*aN);vC=aC;}`,
  fragmentShader: `varying vec3 vN,vC;
  void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p),a=1.-smoothstep(1.-fwidth(r)*1.2,1.,r);if(a<=.02)discard;
  vec3 n=vec3(p.x,-p.y,sqrt(max(0.,1.-r))),L=normalize(vec3(-.45,.75,.6)),H=normalize(L+vec3(0,0,1));
  float d=dot(n,L)*.5+.5,m=dot(vN,L)*.5+.5;
  vec3 c=vC*mix(.2,1.2,m*.62+d*.38)*mix(.5,1.,smoothstep(0.,.75,n.z))*mix(.5,1.,smoothstep(-.35,.25,vN.z));
  c+=pow(max(dot(n,H),0.),38.)*.42*(.35+m);
  gl_FragColor=vec4(c,a);
  #include <colorspace_fragment>
  }`,
})

export class Beads {
  constructor(n) {
    this.n = n
    for (const k of ['pos', 'vel', 'tgt', 'nrm', 'tn', 'col', 'tc']) this[k] = new Float32Array(n * 3)
    this.delay = new Float32Array(n).fill(-1); this.k = new Float32Array(n).map(() => 34 + Math.random() * 46)
    this.next = null; this.size = .05; this.tsize = .05; this.clock = 0; this.moving = 0
    const g = new THREE.BufferGeometry(), at = (k, a) => { const b = new THREE.BufferAttribute(a, 3); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b }
    this.aP = at('position', this.pos); this.aN = at('aN', this.nrm); this.aC = at('aC', this.col)
    this.mesh = new THREE.Points(g, mat()); this.mesh.frustumCulled = false
  }
  /** Send every bead to its place in another form, in a wave from the bottom up. */
  shape(f, { burst = 1, spread = .55 } = {}) {
    this.flush()
    let lo = 1e9, hi = -1e9; for (let i = 1; i < f.p.length; i += 3) { lo = Math.min(lo, f.p[i]); hi = Math.max(hi, f.p[i]) }
    for (let i = 0; i < this.n; i++) this.delay[i] = calm ? 0 : ((f.p[i * 3 + 1] - lo) / (hi - lo || 1) * .6 + Math.random() * .4) * spread
    this.next = f; this.clock = 0; this.burst = calm ? 0 : burst; this.tsize = f.size; this.moving = 2.6
  }
  flush() { if (this.next) for (let i = 0; i < this.n; i++) if (this.delay[i] >= 0) this.take(i) }
  take(i) {
    const f = this.next, j = i * 3, b = this.burst; this.delay[i] = -1
    for (let a = 0; a < 3; a++) { this.tgt[j + a] = f.p[j + a]; this.tn[j + a] = f.n[j + a]; this.tc[j + a] = f.c[j + a] }
    if (b) {
      const x = this.pos[j], y = this.pos[j + 1], z = this.pos[j + 2], l = Math.hypot(x, y, z) + .4, r = b * (5 + Math.random() * 9)
      this.vel[j] += (x / l + z / l * .9) * r; this.vel[j + 1] += (y / l + Math.random() - .3) * r * .7; this.vel[j + 2] += (z / l - x / l * .9) * r
    }
  }
  kick(x, y, z, power, radius = 1.6) {
    for (let j = 0; j < this.n * 3; j += 3) {
      const a = this.pos[j] - x, b = this.pos[j + 1] - y, c = this.pos[j + 2] - z, d = Math.hypot(a, b, c) + .05, f = power * Math.exp(-d * d / radius / radius) / d
      this.vel[j] += a * f; this.vel[j + 1] += b * f; this.vel[j + 2] += c * f
    }
  }
  /** ray: {o, d} in local space, pushes beads away from the pointer */
  step(dt, ray, reach = .75, push = 60) {
    dt = Math.min(dt, .033)
    if (this.next) { this.clock += dt; let left = 0; for (let i = 0; i < this.n; i++) if (this.delay[i] >= 0) { if (this.delay[i] <= this.clock) this.take(i); else left++ } if (!left) this.next = null }
    const { pos, vel, tgt, k, n } = this, ox = ray?.o.x, oy = ray?.o.y, oz = ray?.o.z, dx = ray?.d.x, dy = ray?.d.y, dz = ray?.d.z, R = reach * reach
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const s = k[i], c = Math.exp(-1.15 * Math.sqrt(s) * dt)
      let vx = vel[j] + (tgt[j] - pos[j]) * s * dt, vy = vel[j + 1] + (tgt[j + 1] - pos[j + 1]) * s * dt, vz = vel[j + 2] + (tgt[j + 2] - pos[j + 2]) * s * dt
      if (ray) {
        const ax = pos[j] - ox, ay = pos[j + 1] - oy, az = pos[j + 2] - oz, t = ax * dx + ay * dy + az * dz
        const ex = ax - dx * t, ey = ay - dy * t, ez = az - dz * t, q = ex * ex + ey * ey + ez * ez
        if (q < R) { const e = Math.sqrt(q) + .001, f = (1 - e / reach) * push * dt / e; vx += ex * f; vy += ey * f; vz += ez * f }
      }
      pos[j] += (vel[j] = vx * c) * dt; pos[j + 1] += (vel[j + 1] = vy * c) * dt; pos[j + 2] += (vel[j + 2] = vz * c) * dt
    }
    if (this.moving > 0) {
      this.moving -= dt; const e = 1 - Math.exp(-dt * 6)
      for (let j = 0; j < n * 3; j++) { this.nrm[j] += (this.tn[j] - this.nrm[j]) * e; this.col[j] += (this.tc[j] - this.col[j]) * e }
      this.aN.needsUpdate = this.aC.needsUpdate = true
    }
    this.size += (this.tsize - this.size) * (1 - Math.exp(-dt * 4)); this.mesh.material.uniforms.uSize.value = this.size
    this.aP.needsUpdate = true
  }
}

/** Spread n beads evenly over coloured solids: random candidates, kept only when far enough from the rest. */
export function scatter(parts, n) {
  const T = [], cum = []; let area = 0
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3()
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (const { g, color } of parts) {
    const p = g.attributes.position, m = g.attributes.normal, nn = i => [m.getX(i), m.getY(i), m.getZ(i)]
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2)
      const s = q.copy(b).sub(a).cross(c.clone().sub(a)).length() / 2; if (!(s > 1e-9)) continue
      for (const v of [a, b, c]) v.toArray().forEach((x, k) => { lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x) })
      area += s; cum.push(area); T.push([a.toArray(), b.toArray(), c.toArray(), nn(i), nn(i + 1), nn(i + 2), color])
    }
  }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let r = .78 * Math.sqrt(area / n), count = 0
  for (let pass = 0; pass < 8; pass++) {
    const w = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / r) + 1), head = new Int32Array(w[0] * w[1] * w[2]).fill(-1), link = new Int32Array(n); count = 0
    for (let t = 0; t < n * 7 && count < n; t++) {
      const x = Math.random() * area; let L = 0, H = cum.length - 1; while (L < H) { const m = (L + H) >> 1; if (cum[m] < x) L = m + 1; else H = m }
      let u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v }
      const s = 1 - u - v, t3 = T[L], mix = (o, k) => t3[o][k] * s + t3[o + 1][k] * u + t3[o + 2][k] * v, X = mix(0, 0), Y = mix(0, 1), Z = mix(0, 2)
      const cx = (X - lo[0]) / r | 0, cy = (Y - lo[1]) / r | 0, cz = (Z - lo[2]) / r | 0; let ok = true
      for (let i = Math.max(0, cx - 1); ok && i <= Math.min(w[0] - 1, cx + 1); i++) for (let j = Math.max(0, cy - 1); ok && j <= Math.min(w[1] - 1, cy + 1); j++) for (let k = Math.max(0, cz - 1); ok && k <= Math.min(w[2] - 1, cz + 1); k++)
        for (let e = head[(i * w[1] + j) * w[2] + k]; e >= 0; e = link[e]) { const A = P[e * 3] - X, B = P[e * 3 + 1] - Y, D = P[e * 3 + 2] - Z; if (A * A + B * B + D * D < r * r) { ok = false; break } }
      if (!ok) continue
      const h = (cx * w[1] + cy) * w[2] + cz, o = count * 3; link[count] = head[h]; head[h] = count++
      P[o] = X; P[o + 1] = Y; P[o + 2] = Z; N[o] = mix(3, 0); N[o + 1] = mix(3, 1); N[o + 2] = mix(3, 2); C.set(t3[6], o)
    }
    if (count > n * .95) break
    r *= .94
  }
  for (let i = count; i < n; i++) { const s = Math.random() * count | 0; for (const A of [P, N, C]) A.copyWithin(i * 3, s * 3, s * 3 + 3) }
  return { p: P, n: N, c: C, size: r * .8 }
}

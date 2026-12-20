// A wire of cloth banners in the dark. Pull it along and the next event swings into the light.
import * as THREE from 'three'
import { World, damp } from './stage.js'
import { calm } from './beads.js'
import { texture } from './art.js'
import { content } from '../ui/lib.js'
import * as snd from '../sound.js'

export const BG = '#0c4a3e'
export class Events extends World {
  constructor(stage, on, list) {
    super(stage); this.on = on; this.glow = .55; this.s = -1.5; this.to = 0; this.vel = 0; this.lean = 0; this.cur = -1; this.g = new THREE.Group(); this.scene.add(this.g)
    this.scene.add(new THREE.HemisphereLight('#fff', '#0c4a3e', 1.4)); const L = new THREE.DirectionalLight('#fff', 2); L.position.set(0, 6, 8); this.scene.add(L)
    const geo = new THREE.PlaneGeometry(1, 1, 22, 26), rod = new THREE.CylinderGeometry(.055, .055, 1, 14), knob = new THREE.SphereGeometry(.12, 16, 12), gold = new THREE.MeshStandardMaterial({ color: '#ffb52e', roughness: .35, metalness: .25 }), rope = new THREE.MeshBasicMaterial({ color: '#2b6a5e' }), line = new THREE.CylinderGeometry(.012, .012, 1, 6), bg = { value: new THREE.Color(BG) }
    const blank = new THREE.DataTexture(new Uint8Array([210, 214, 210, 255]), 1, 1); blank.needsUpdate = true
    this.all = list.map((e, i) => {
      const [iw, ih] = content.dims[e.images[0]], m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
        side: THREE.DoubleSide, uniforms: { map: { value: blank }, t: { value: 0 }, v: { value: 0 }, ph: { value: i * 1.7 }, dim: { value: 1 }, hov: { value: 0 }, hp: { value: new THREE.Vector2(.5, .5) }, size: { value: new THREE.Vector2(1, 1) }, bg },
        vertexShader: `uniform float t,v,ph,hov;uniform vec2 hp,size;varying vec2 u;varying vec3 P;void main(){u=uv;float h=1.-uv.y;vec3 p=vec3(position.xy*size,0.);
        p.z=(sin(uv.x*6.+t*1.5+ph)*.07+sin(uv.x*3.-t*.9+h*5.+ph)*.09)*h*size.y*.3;p.z+=sin(h*3.14)*abs(v)*.35;p.x-=v*h*h*size.y*.34;p.y+=abs(v)*h*h*size.y*.09;
        vec2 d=(uv-hp)*size;p.z-=hov*.55*exp(-dot(d,d)*1.8)*smoothstep(0.,.25,h);vec4 m=modelViewMatrix*vec4(p,1.);P=m.xyz;gl_Position=projectionMatrix*m;}`,
        fragmentShader: `varying vec2 u;varying vec3 P;uniform sampler2D map;uniform float dim;uniform vec3 bg;void main(){vec3 n=normalize(cross(dFdx(P),dFdy(P)));if(n.z<0.)n=-n;
        float l=.2+.95*max(0.,dot(n,normalize(vec3(.35,.4,.9))));vec3 c=texture2D(map,u).rgb*l;c=mix(c,bg*.8,dim);gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }`,
      }))
      const o = new THREE.Group(), r = new THREE.Mesh(rod, gold), ks = [-1, 1].map(s => { const k = new THREE.Mesh(knob, gold); k.userData.s = s; return k }), ls = [-1, 1].map(() => new THREE.Mesh(line, rope)); r.rotation.z = Math.PI / 2; o.add(m, r, ...ks, ...ls); this.g.add(o)
      return { e, o, m, r, ks, ls, ar: iw / ih, x: 0, dim: 1 }
    })
    this.list = this.all; this.layout()
  }
  layout() {
    if (!this.all) return; const [x, y, w, h] = this.on.box(), c = this.at(x + w / 2, y + h / 2), W = w * this.unit, H = h * this.unit; this.g.position.set(c[0], c[1], 0); this.H = H; let at = 0, prev = 0
    for (const b of this.all) {
      b.h = Math.min(H, W / b.ar); b.w = b.h * b.ar; const top = H / 2 // all hang from the same wire
      b.m.material.uniforms.size.value.set(b.w, b.h); b.m.position.y = top - b.h / 2; b.r.position.y = top; b.r.scale.y = b.w + .3; for (const k of b.ks) k.position.set(k.userData.s * (b.w / 2 + .2), top, 0)
      b.ls.forEach((l, i) => { l.scale.y = 8; l.position.set((i ? 1 : -1) * b.w * .36, top + 4, 0) })
    }
    for (const b of this.list) { b.x = at + (prev ? prev / 2 + b.w / 2 + .7 : 0); at = b.x; prev = b.w }
  }
  filter(list) { this.list = this.all.filter(b => list.includes(b.e)); for (const b of this.all) b.o.visible = this.list.includes(b); this.layout(); this.s = -.8; this.to = 0; this.cur = -1 }
  async load(b) { if (b.l) return; b.l = 1; const u = b.m.material.uniforms; try { u.map.value = await texture(`/img/${b.e.images[0]}.s.webp`) } catch { b.l = 0 } }
  async sharp(b) { if (b.big) return; b.big = 1; try { const t = await texture(`/img/${b.e.images[0]}.webp`); b.m.material.uniforms.map.value = t } catch { b.big = 0 } }
  enter(_, fresh) { if (fresh) { this.s = this.to - (calm ? 0 : 2.2); this.cur = -1 } }
  clamp(v) { return Math.max(0, Math.min(this.list.length - 1, v)) }
  go(d) { this.to = this.clamp(Math.round(this.to) + d) }
  drag(x) { this.held = 1; this.to = Math.max(-.4, Math.min(this.list.length - .6, this.to - x * this.unit / 3.6)) }
  release(vx) { this.held = 0; this.to = this.clamp(Math.round(this.to - Math.max(-2, Math.min(2, vx * .04)))) }
  wheel(d) { this.acc = (this.acc || 0) + d; if (Math.abs(this.acc) > 60 && performance.now() - (this.lw || 0) > 260) { this.go(Math.sign(this.acc)); this.acc = 0; this.lw = performance.now() } }
  key(e) { if (e.key === 'ArrowRight') this.go(1); else if (e.key === 'ArrowLeft') this.go(-1); else if (e.key === 'Enter' && document.activeElement === document.body) this.on.open(this.list[this.cur].e) }
  pick(p) { this.g.updateMatrixWorld(true); const R = this.ray(p), m = new THREE.Vector3(); let best = null; for (const b of this.list) { if (!b.o.visible) continue; const z = b.o.position.z, r = R.ray, k = (z - r.origin.z) / r.direction.z; m.copy(r.origin).addScaledVector(r.direction, k).sub(this.g.position); const u = (m.x - b.o.position.x) / b.w / Math.cos(b.o.rotation.y) + .5, v = (m.y - b.m.position.y - b.o.position.y) / b.h + .5; if (u > 0 && u < 1 && v > 0 && v < 1 && (!best || z > best.z)) best = { b, u, v, z } } return best }
  hover(p) { const h = this.hit = this.pick(p); this.stage.canvas.style.cursor = h ? 'pointer' : '' }
  tap(p) { const h = this.pick(p); if (!h) return; const i = this.list.indexOf(h.b); if (i === this.cur) this.on.open(h.b.e); else this.to = i }
  update(dt, t) {
    const last = this.s; this.s = damp(this.s, this.to, this.held ? 14 : 4.6, dt); const v = (this.s - last) / Math.max(dt, .001); this.lean = damp(this.lean, Math.max(-1.3, Math.min(1.3, v * .34)), v * this.lean < 0 ? 4 : 7, dt)
    const L = this.list, f = this.clamp(Math.floor(this.s)), k = this.s - f, A = L[f], B = L[Math.min(L.length - 1, f + 1)], x = A.x + (B.x - A.x) * k, c = this.clamp(Math.round(this.s)), up = this.want ? (1 - this.k) ** 3 * 9 : (1 - this.k) * 9
    if (c !== this.cur) { if (this.cur >= 0) snd.tick(c); this.cur = c; this.on.at(c, L[c].e, L.length) }
    L.forEach((b, i) => {
      const d = b.x - x, q = Math.min(1, Math.abs(d) / 4.4); b.o.visible = Math.abs(d) < 15; if (!b.o.visible) return; if (Math.abs(i - this.cur) < 5) this.load(b); if (Math.abs(i - this.cur) < 1) this.sharp(b)
      b.o.position.set(d * (1 - q * .12), up * (1 + (i % 3) * .25), -q * q * 3.2); b.o.rotation.y = -Math.sign(d) * q * .5; const u = b.m.material.uniforms; u.t.value = calm ? 0 : t; u.v.value = calm ? 0 : this.lean * (1 - q * .2); b.dim = u.dim.value = damp(u.dim.value, Math.min(.72, q * .9), 8, dt)
      const h = this.hit?.b === b && this.stage.inside; u.hov.value = damp(u.hov.value, h && !calm ? 1 : 0, 5, dt); if (h) u.hp.value.lerp(new THREE.Vector2(this.hit.u, this.hit.v), 1 - Math.exp(-dt * 9))
    })
  }
}

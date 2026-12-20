// Every artwork the club has shown, as one thing you can spin, re-hang or walk into.
import * as THREE from 'three'
import { World, damp } from './stage.js'
import { calm } from './beads.js'
import { content, artist } from '../ui/lib.js'
import * as snd from '../sound.js'

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0), loader = new THREE.TextureLoader()
export const texture = u => loader.loadAsync(u).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t })
export const BG = '#f1f2f5'

export class Art extends World {
  constructor(stage, on) {
    super(stage); this.on = on; this.g = new THREE.Group(); this.scene.add(this.g); this.mode = 'globe'; this.who = ''; this.focus = -1; this.hov = -1; this.yaw = 0; this.pitch = 0; this.vx = 0; this.vy = 0; this.gz = 0
    const geo = new THREE.PlaneGeometry(1, 1), blank = new THREE.DataTexture(new Uint8Array([214, 217, 224, 255]), 1, 1); blank.needsUpdate = true
    this.fog = { value: new THREE.Vector2(12, 24) }; const bg = { value: new THREE.Color(BG) }
    this.cards = content.art.map((a, i) => {
      const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
        side: THREE.DoubleSide, uniforms: { map: { value: blank }, bg, fog: this.fog, dim: { value: 0 }, on: { value: 0 } },
        vertexShader: 'varying vec2 u;varying float z;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);z=-m.z;gl_Position=projectionMatrix*m;}',
        fragmentShader: `varying vec2 u;varying float z;uniform sampler2D map;uniform vec3 bg;uniform vec2 fog;uniform float dim,on;void main(){vec3 c=gl_FrontFacing?texture2D(map,u).rgb:bg*.82;
        c=mix(c,bg,max(dim,smoothstep(fog.x,fog.y,z)*.82*(1.-on)));gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }`,
      }))
      const ar = a.w / a.h; m.position.set((Math.random() - .5) * 40, (Math.random() - .5) * 30, -20 - Math.random() * 20); m.scale.setScalar(.001); this.g.add(m)
      return { i, m, sx: Math.sqrt(ar), sy: 1 / Math.sqrt(ar), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 0, cs: 0, sp: 2.4 + Math.random() * 2.6, wait: 0, who: artist(a.by) }
    })
    this.arrange()
  }
  load() {
    if (this.loading) return; this.loading = true; const q = [...this.cards]
    const run = async () => { while (q.length) { const c = q.shift(); try { c.m.material.uniforms.map.value = c.small = await texture(`/img/${content.art[c.i].img}.s.webp`) } catch { /* keep the blank card */ } } }
    for (let i = 0; i < 6; i++) run()
  }
  layout() {
    const s = this.stage, [x, y, w, h] = this.on.box(), c = this.at(x + w / 2, y + h / 2); this.cx = c[0]; this.cy = c[1]; this.fw = w * this.unit / 2; this.fh = h * this.unit / 2; this.tall = s.h > s.w; if (this.cards) this.arrange()
  }
  arrange(mode = this.mode, who = this.who, jolt) {
    this.mode = mode; this.who = who; const list = this.list = this.cards.filter(c => !who || c.who === who), n = list.length, R = Math.min(this.fw * 1.02, this.fh * 1.02) || 3, set = new Set(list), o = new THREE.Object3D()
    this.vy += jolt ? 1.6 : 0; this.pitch = 0
    list.forEach((c, i) => {
      if (mode === 'globe') {
        const s = Math.min(R * .95, Math.sqrt(4 * Math.PI * R * R / (n * 1.26))), y = n > 1 ? 1 - (i + .5) / n * 2 : 0, r = Math.sqrt(1 - y * y), a = i * 2.39996
        o.position.set(Math.cos(a) * r * R, y * R, Math.sin(a) * r * R); o.lookAt(o.position.clone().multiplyScalar(2)); c.s = s
      } else if (mode === 'spiral') {
        const r = Math.min(this.fw * .86, this.fh * 1.1), H = this.fh * 1.62, s = Math.min(r * .8, Math.sqrt(H * TAU * r / (n * 1.42))), a = i * s * 1.12 / r, turns = n * s * 1.12 / r / TAU
        o.position.set(Math.sin(a) * r, (.5 - (i + .5) / n) * Math.min(H, turns * s * 1.3 + s * .4), Math.cos(a) * r); o.lookAt(o.position.x * 2, o.position.y, o.position.z * 2); c.s = s
      } else {
        // two rows on the wall, kept clear of the title and the buttons
        const rows = n < 6 ? 1 : 2, cols = Math.ceil(n / rows), r = 10, tall = this.fh * 2 * r / 16, s = tall / rows / 1.22, st = cols > 30 ? TAU / cols : Math.min(s * 1.2 / r, TAU / cols), a = (Math.floor(i / rows) - (cols - 1) / 2) * st
        o.position.set(Math.sin(a) * r, ((rows - 1) / 2 - i % rows) * s * 1.2 + this.cy * r / 16, -Math.cos(a) * r); o.lookAt(0, o.position.y, 0); c.s = Math.min(s, st * r * .93 / c.sx, s * 1.16 / c.sy)
      }
      c.p.copy(o.position); c.q.copy(o.quaternion); c.wait = jolt && !calm ? Math.random() * .35 : 0
    })
    for (const c of this.cards) if (!set.has(c)) c.s = 0
    const g = mode === 'globe' ? R : this.fw * .86; this.fog.value.set(...(mode === 'room' ? [98, 99] : [16 - g * .2, 16 + g * 1.5]))
  }
  set(mode, who) { if (this.focus >= 0) this.open(-1); this.arrange(mode, who, true); snd.swish() }
  enter() { this.load() }
  leave() { this.focus = -1; this.on.focus(-1) }
  open(i) {
    this.focus = i; this.on.focus(i, i < 0 ? 0 : this.list.findIndex(c => c.i === i), this.list.length); if (i < 0) return
    const c = this.cards[i]; snd.page(); this.vx = this.vy = 0
    if (!c.big) { c.big = true; texture(`/img/${content.art[i].img}.webp`).then(t => { c.m.material.uniforms.map.value = t }).catch(() => {}) }
  }
  step(d) { const k = this.list.findIndex(c => c.i === this.focus); this.open(this.list[(k + d + this.list.length) % this.list.length].i) }
  pick(p) { this.g.updateMatrixWorld(); const h = this.ray(p).intersectObjects(this.list.map(c => c.m), false)[0]; return h ? this.cards.findIndex(c => c.m === h.object) : -1 }
  hover(p) { if (this.focus >= 0) { this.stage.canvas.style.cursor = 'zoom-out'; return } this.hov = this.pick(p); this.stage.canvas.style.cursor = this.hov >= 0 ? 'pointer' : '' }
  tap(p) { if (this.focus >= 0) { this.open(-1); return } const i = this.pick(p); if (i >= 0) this.open(i) }
  drag(x, y) { if (this.focus >= 0) { this.sw = (this.sw || 0) + x; return } const k = this.mode === 'room' ? -.0022 : .0055; this.yaw += x * k; this.pitch += y * .004; this.vy = x * k * 55; this.vx = 0; this.hov = -1 }
  release() { if (this.focus >= 0 && Math.abs(this.sw) > 50) this.step(this.sw > 0 ? -1 : 1); this.sw = 0 }
  wheel(d) { if (this.focus >= 0) return; this.vy += d * .0016 * (this.mode === 'room' ? .5 : 1) }
  key(e) { if (this.focus >= 0) { if (e.key === 'ArrowRight') this.step(1); else if (e.key === 'ArrowLeft') this.step(-1); else if (e.key === 'Escape') this.open(-1); else return } else if (e.key === 'ArrowRight') this.vy -= 1; else if (e.key === 'ArrowLeft') this.vy += 1; else return; e.preventDefault() }
  update(dt) {
    const room = this.mode === 'room', busy = this.focus >= 0, lim = this.mode === 'globe' ? .9 : room ? .12 : .35
    if (!busy) { this.yaw += this.vy * dt; this.vy = damp(this.vy, calm ? 0 : room ? .025 : .1, 1.5, dt) } this.pitch = Math.max(-lim, Math.min(lim, this.pitch))
    this.gz = damp(this.gz, room ? 16 : 0, 3, dt); const z = 1 - (1 - this.k) ** 3; this.g.position.set(room ? 0 : this.cx, room ? 0 : this.cy, this.gz - (1 - z) * (this.want ? 14 : -6)); this.g.rotation.set(this.pitch, this.yaw, 0, 'XYZ'); this.g.updateMatrixWorld()
    const inv = new THREE.Quaternion().copy(this.g.quaternion).invert(), v = new THREE.Vector3(), D = 7, un = this.unit * D / 16
    for (const c of this.cards) {
      if (c.wait > 0) { c.wait -= dt; continue }
      const f = c.i === this.focus, u = c.m.material.uniforms, e = calm ? 1 : 1 - Math.exp(-dt * (f || c.out > 0 ? 5 : c.sp)); let s = c.s * (this.want ? 1 : this.k)
      if (f) {
        const [x, y, w, h] = this.on.box(true), b = this.at(x + w / 2, y + h / 2); v.set(b[0] * D / 16, b[1] * D / 16, 16 - D); this.g.worldToLocal(v); c.m.position.lerp(v, e); c.m.quaternion.slerp(inv, e); s = Math.min(w * un / c.sx, h * un / c.sy); c.out = .9
      } else { c.out -= dt; c.m.position.lerp(c.p, e); c.m.quaternion.slerp(c.q, e); if (c.i === this.hov && !busy) s *= 1.18 }
      c.cs += (s - c.cs) * (calm ? 1 : 1 - Math.exp(-dt * 5)); c.m.visible = c.cs > .004; c.m.scale.set(c.cs * c.sx, c.cs * c.sy, 1)
      u.dim.value = damp(u.dim.value, busy && !f ? .86 : 0, 6, dt); u.on.value = damp(u.on.value, f ? 1 : 0, 6, dt)
    }
  }
}

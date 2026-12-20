// The infinite mind, and the finite forms it takes.
import * as THREE from 'three'
import { World, damp } from './stage.js'
import { Beads, calm } from './beads.js'
import { form, FORMS, INK, WHITE, RED, BLUE } from './forms.js'
import * as snd from '../sound.js'

const TAU = Math.PI * 2, at = id => FORMS.findIndex(f => f.id === id)
export class Home extends World {
  constructor(stage, on) {
    super(stage); this.on = on; const N = this.N = stage.w < 760 ? 5000 : 9000
    this.b = new Beads(N); this.yaw = 0; this.pitch = 0; this.vy = 0; this.id = 'infinity'; this.drift = 0; this.base = 1
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(90,30,0,.5)'); gr.addColorStop(.5, 'rgba(90,30,0,.16)'); gr.addColorStop(1, 'rgba(90,30,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128)
    this.sh = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); this.sh.position.set(0, -3.75, -1)
    this.g = new THREE.Group(); this.g.add(this.b.mesh); this.hold = new THREE.Group(); this.hold.add(this.sh, this.g); this.scene.add(this.hold)
    // a rope of six strands that flows round an infinity sign for ever
    const p = new Float32Array(N * 3), n = new Float32Array(N * 3), col = new Float32Array(N * 3), cs = [INK, RED, INK, WHITE, INK, BLUE].map(h => new THREE.Color(h))
    this.u = new Float32Array(N); this.a = new Float32Array(N); this.r = new Float32Array(N)
    for (let i = 0; i < N; i++) { const s = i % 6; this.u[i] = i / N * TAU; this.a[i] = (s + (Math.random() - .5) * .62) / 6 * TAU; this.r[i] = .6 + Math.random() * .08; cs[s].toArray(col, i * 3) }
    this.inf = { p, n, c: col, size: stage.w < 760 ? .07 : .056 }; this.flow(0)
    for (let i = 0; i < N * 3; i++) this.b.pos[i] = (Math.random() - .5) * 34
    this.b.col.set(col); this.b.nrm.set(n); this.b.shape(this.inf, { burst: 0, spread: .9 })
    for (const k of ['painting', 'music', 'writing', 'speech', 'theatre', ...FORMS.map(f => f.id)]) form(k, N).catch(() => {}) // ready before they are asked for
  }
  flow(t) {
    const { p, n } = this.inf
    for (let i = 0, j = 0; i < this.N; i++, j += 3) {
      const u = this.u[i] + t * .22, s = Math.sin(u), c = Math.cos(u), q = 1 / (1 + s * s), x = 4.3 * c * q, y = 3.7 * s * c * q, z = s * .75
      const s2 = Math.sin(u + .01), c2 = Math.cos(u + .01), q2 = 1 / (1 + s2 * s2); let tx = 4.3 * c2 * q2 - x, ty = 3.7 * s2 * c2 * q2 - y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l
      const a = this.a[i] + u * 3, ca = Math.cos(a), sa = Math.sin(a), nx = -ty * ca, ny = tx * ca, r = this.r[i]
      p[j] = x + nx * r; p[j + 1] = y + ny * r; p[j + 2] = z + sa * r; n[j] = nx; n[j + 1] = ny; n[j + 2] = sa
    }
  }
  layout() { const [x, y, w, h] = this.on.box(), [cx, cy] = this.at(x + w / 2, y + h / 2); this.hold.position.set(cx, cy, 0); this.base = Math.min(w / 9.6, h / 7.6) * this.unit }
  async show(id, quiet) {
    if (this.id === id) return
    this.id = id; this.on.form(id); const f = id === 'infinity' ? this.inf : await form(id, this.N); if (this.id !== id) return
    this.b.shape(f, { burst: quiet ? .35 : 1 }); this.vy = quiet ? 0 : 2.4; this.yaw %= TAU; this.drift = 0
    if (!quiet) snd.morph(Math.max(0, at(id)))
  }
  next(d = 1) { const i = at(this.id); this.show(FORMS[(i < 0 && d < 0 ? FORMS.length - 1 : i + d + FORMS.length) % FORMS.length].id) }
  enter(id = 'infinity') { this.show(id, true) }
  leave() { if (!calm) this.b.kick(0, 0, 0, 46, 5) }
  drag(x, y) { this.vy = x * .35; this.yaw += x * .007; this.pitch = Math.max(-.8, Math.min(.8, this.pitch + y * .005)); this.held = 1 }
  release() { this.held = 0 }
  tap() { this.next() }
  wheel(d) { this.acc = (this.acc || 0) + d; if (Math.abs(this.acc) > 90 && performance.now() - (this.lw || 0) > 750) { this.next(Math.sign(this.acc)); this.acc = 0; this.lw = performance.now() } }
  key(e) { if (e.key === 'ArrowRight' || e.key === ' ') this.next(); else if (e.key === 'ArrowLeft') this.next(-1); else return; e.preventDefault() }
  update(dt, t) {
    const b = this.b
    if (!this.held) {
      this.yaw += this.vy * dt; this.vy = damp(this.vy, 0, 2.2, dt); this.pitch = damp(this.pitch, 0, 1.2, dt)
      if (Math.abs(this.vy) < .25) { this.drift += dt; this.yaw = damp(this.yaw, Math.round(this.yaw / TAU) * TAU + (calm ? 0 : Math.sin(this.drift * .55) * .5), 1.6, dt) }
    }
    if (this.id === 'infinity' && !calm) { this.flow(t); if (b.next !== this.inf) { b.tgt.set(this.inf.p); b.tn.set(this.inf.n); if (b.moving <= 0) { b.nrm.set(this.inf.n); b.aN.needsUpdate = true } } }
    this.g.rotation.set(this.pitch + (this.stage.inside ? -this.stage.pointer.y * .08 : 0), this.yaw, 0); this.g.position.y = calm ? 0 : Math.sin(t * 1.1) * .12
    this.hold.scale.setScalar(this.base * (1 + (this.want ? 0 : (1 - this.k) * 1.6))); this.hold.updateMatrixWorld(true)
    b.step(dt, this.stage.inside && this.want ? this.ray(this.stage.pointer, b.mesh) : null, .95, 110 * this.stage.stir)
    const u = b.mesh.material.uniforms; u.uPx.value = this.stage.h * this.stage.dpr; u.uFade.value = this.want ? 1 : this.k; this.sh.material.opacity = this.want ? this.k : 0
  }
}

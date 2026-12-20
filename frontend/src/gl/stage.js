// One canvas, several small worlds. Only the one you are in (and the one you are leaving) is drawn.
import * as THREE from 'three'
import { calm } from './beads.js'

const FOV = 30, DIST = 16
export const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))

export class World {
  constructor(stage) { this.stage = stage; this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, .1, 100); this.camera.position.z = DIST; this.k = 0; this.want = 0; this.age = 0 }
  resize() { this.camera.aspect = this.stage.w / this.stage.h; this.camera.updateProjectionMatrix() }
  /** one screen pixel in units on the z = 0 plane */
  get unit() { return 2 * Math.tan(FOV * Math.PI / 360) * DIST / this.stage.h }
  at(x, y) { return [(x - this.stage.w / 2) * this.unit, (this.stage.h / 2 - y) * this.unit] }
  ray(p, obj) {
    const r = this.rc ||= new THREE.Raycaster(); this.camera.updateMatrixWorld(); r.setFromCamera(p, this.camera); if (!obj) return r
    const m = new THREE.Matrix4().copy(obj.matrixWorld).invert(); return { o: r.ray.origin.clone().applyMatrix4(m), d: r.ray.direction.clone().transformDirection(m) }
  }
  layout() {} enter() {} leave() {} update() {} drag() {} release() {} tap() {} wheel() {} key() {} hover() {}
}

export class Stage {
  constructor(canvas) {
    this.canvas = canvas; this.worlds = {}; this.cur = null; this.paused = false; this.pointer = new THREE.Vector2(9, 9); this.inside = false; this.time = 0; this.stir = 0
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.autoClear = false
    this.dpr = Math.min(devicePixelRatio, 2)
    // the new floor colour floods in as a circle from wherever you clicked
    this.bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { a: { value: new THREE.Color('#ffb52e') }, b: { value: new THREE.Color('#ffb52e') }, t: { value: 1 }, o: { value: new THREE.Vector2() }, asp: { value: 1 }, glow: { value: 0 } },
      vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `varying vec2 v;uniform vec3 a,b;uniform float t,asp,glow;uniform vec2 o;
      void main(){float r=t*t*length(vec2(asp,1.))*2.1,k=1.-smoothstep(r-.006,r,length((v-o)*vec2(asp,1.)));vec2 g=v*vec2(asp*.9,.75)-vec2(0.,.15);
      vec3 c=mix(a,b,t>=1.?1.:k);c*=1.+glow*(.9*exp(-dot(g,g)*1.6)-.25);gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`,
    }))
    this.bg.frustumCulled = false; this.bgs = new THREE.Scene(); this.bgs.add(this.bg); this.bgc = new THREE.Camera()
    this.events(); this.resize(); addEventListener('resize', () => this.resize())
    this.last = performance.now(); this.slow = 0; r.setAnimationLoop(() => this.frame())
  }
  resize() {
    this.w = innerWidth; this.h = innerHeight; this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.w, this.h, false); this.bg.material.uniforms.asp.value = this.w / this.h
    for (const w of Object.values(this.worlds)) { w.resize(); w.layout() }
  }
  add(id, w) { this.worlds[id] = w; w.resize(); w.layout(); return w }
  go(id, color, from, arg) {
    const n = this.worlds[id], u = this.bg.material.uniforms, old = this.cur
    if (old && old !== n) { old.want = 0; old.leave() }
    this.cur = n; if (old !== n) { n.want = 1; if (n.k < .01) n.age = 0; n.layout() } n.enter(arg, old !== n)
    u.a.value.copy(u.t.value > .5 ? u.b.value : u.a.value); u.b.value.set(color); u.t.value = calm ? 1 : 0
    if (from) u.o.value.set(from[0] / this.w * 2 - 1, 1 - from[1] / this.h * 2); else u.o.value.set(0, 0)
  }
  frame() {
    const now = performance.now(), raw = (now - this.last) / 1000, dt = Math.min(raw, .05); this.last = now; if (this.paused || document.hidden) return
    // drop resolution a step if the machine keeps struggling
    if (raw < .3) { this.slow = this.slow * .97 + (raw > .045 ? .03 : 0); if (this.slow > .7 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - .5); this.slow = 0; this.resize() } }
    const u = this.bg.material.uniforms; u.t.value = Math.min(1, u.t.value + dt * 1.1); u.glow.value = damp(u.glow.value, this.cur?.glow || 0, 3, dt)
    this.time += dt; this.stir *= Math.exp(-dt * 1.6); this.renderer.clear(); this.renderer.render(this.bgs, this.bgc)
    for (const w of Object.values(this.worlds)) {
      w.k = calm ? w.want : Math.max(0, Math.min(1, w.k + (w.want ? dt / 1.1 : -dt / .55))); if (w.k <= 0 && !w.want) continue
      w.age += dt; w.update(dt, this.time); this.renderer.clearDepth(); this.renderer.render(w.scene, w.camera)
    }
  }
  events() {
    const c = this.canvas, set = e => { this.stir = 1; this.pointer.set(e.clientX / this.w * 2 - 1, 1 - e.clientY / this.h * 2) }; let d = null
    c.addEventListener('pointerdown', e => { set(e); this.inside = true; c.setPointerCapture(e.pointerId); d = { x: e.clientX, y: e.clientY, m: 0, vx: 0, vy: 0 }; this.cur?.press?.(e.clientX, e.clientY) })
    addEventListener('pointermove', e => {
      set(e); this.inside = e.target === c || !!d || e.target.dataset?.pass !== undefined; if (!d) { if (this.inside && e.pointerType === 'mouse') this.cur?.hover(this.pointer); return }
      const x = e.clientX - d.x, y = e.clientY - d.y; d.m += Math.hypot(x, y); d.x = e.clientX; d.y = e.clientY; d.vx = x; d.vy = y; if (d.m > 6) { c.classList.add('drag'); this.cur?.drag(x, y) }
    })
    const up = e => { if (!d) return; c.classList.remove('drag'); const s = d; d = null; if (e.pointerType !== 'mouse') this.inside = false; if (e.type === 'pointerup' && s.m <= 6) this.cur?.tap(this.pointer, e.clientX, e.clientY); else this.cur?.release(s.vx, s.vy) }
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); document.addEventListener('pointerleave', () => { this.inside = false })
    c.addEventListener('wheel', e => { e.preventDefault(); this.cur?.wheel(Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) }, { passive: false })
  }
}

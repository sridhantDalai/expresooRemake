// A book whose letters lift off the page and arrange themselves into what a writer said.
import * as THREE from 'three'
import { World, damp, ease } from './stage.js'
import { calm } from './beads.js'
import { content } from '../ui/lib.js'
import * as snd from '../sound.js'

const Q = content.quotes.map(q => ({ text: q.text, by: q.by, img: q.img })), W = 2.5, H = 3.4, SEG = 22, CELL = 128, FS = 84
const CHARS = [...new Set(Q.flatMap(q => [...(q.text + q.by)]).filter(c => c !== ' '))], COLS = 10
const lift = x => .2 + .34 * Math.sin(Math.min(1, x * 1.06) * Math.PI * .92) * (1 - x * .55)

function sheet() { const g = new THREE.PlaneGeometry(1, 1, SEG, 1); g.userData.u = g.attributes.uv.array.slice(); return g }
/** lay a sheet along a curve that leaves the spine: 0 rests on the right, PI on the left */
function bend(g, a, up = 0) {
  const p = g.attributes.position, row = SEG + 1, k = Math.sin(a), side = Math.cos(a); let x = 0, y = 0; const X = [0], Y = [lift(0)], ds = W / SEG
  for (let i = 1; i <= SEG; i++) { const s = i / SEG, f = a + k * .95 * (1 - s * 1.5) * Math.sign(side || 1) * .8; x += Math.cos(f) * ds; y += Math.sin(f) * ds; X.push(x); Y.push(Math.max(0, y) * (k > .001 ? 1 : 0) + lift(s) * (1 - k * .75)) }
  for (let r = 0; r < 2; r++) for (let i = 0; i < row; i++) p.setXYZ(r * row + i, X[i], Y[i] + up, r ? H / 2 : -H / 2)
  p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere()
}

export class Literature extends World {
  constructor(stage, on) {
    super(stage); this.on = on; this.i = 0; this.mode = 'read'; this.turns = []; this.turned = 0
    this.scene.add(new THREE.HemisphereLight('#fff', '#d8b8a0', 1.9)); const L = new THREE.DirectionalLight('#fff', 2.2); L.position.set(-3, 8, 5); this.scene.add(L)
    const B = this.book = new THREE.Group(); this.scene.add(B); this.side = []
    const cover = new THREE.MeshStandardMaterial({ color: '#ffb52e', roughness: .5 }), edge = new THREE.MeshStandardMaterial({ color: '#f3e9dc', roughness: 1 })
    for (const s of [-1, 1]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(W + .16, .09, H + .26), cover); c.position.set(s * (W + .16) / 2, -.05, 0)
      const sh = new THREE.Shape(); sh.moveTo(0, 0); for (let i = 0; i <= 20; i++) sh.lineTo(s * i / 20 * W, lift(i / 20) - .015); sh.lineTo(s * W, 0); const e = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: H, bevelEnabled: false }), edge); e.position.z = -H / 2
      const g = sheet(), m = new THREE.Mesh(g, this.paper(THREE.DoubleSide)); bend(g, s > 0 ? 0 : Math.PI, .004); B.add(c, e, m); this.side.push(m)
      if (s < 0) this.mirror(g)
    }
    this.leaves = [0, 1, 2].map(() => { const g = sheet(), b = g.clone(); b.userData = { u: g.userData.u }; this.mirror(b); const f = new THREE.Mesh(g, this.paper(THREE.FrontSide)), k = new THREE.Mesh(b, this.paper(THREE.BackSide)), o = new THREE.Group(); o.add(f, k); o.visible = false; B.add(o); return { o, f, k } })
    this.tex = []; this.ready = this.prepare()
  }
  paper(side) { return new THREE.MeshStandardMaterial({ color: '#fff', roughness: .95, side }) }
  mirror(g) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)) }
  async prepare() {
    await document.fonts.load('84px "Rozha One"')
    const rows = Math.ceil(CHARS.length / COLS), c = document.createElement('canvas'); c.width = COLS * CELL; c.height = rows * CELL; const x = c.getContext('2d'); x.font = `${FS}px "Rozha One"`; x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.fillStyle = '#fff'
    CHARS.forEach((ch, i) => x.fillText(ch, (i % COLS + .5) * CELL, (Math.floor(i / COLS) + .7) * CELL)); const t = new THREE.CanvasTexture(c); t.anisotropy = 8
    const max = Math.max(...Q.map(q => q.text.length + q.by.length)), g = new THREE.PlaneGeometry(1, 1)
    this.aC = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); this.aA = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); g.setAttribute('aC', this.aC); g.setAttribute('aA', this.aA)
    this.ink = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, uniforms: { map: { value: t }, n: { value: new THREE.Vector2(COLS, rows) } },
      vertexShader: 'attribute vec2 aC,aA;uniform vec2 n;varying vec2 u,a;void main(){u=vec2((aC.x+uv.x)/n.x,1.-(aC.y+1.-uv.y)/n.y);a=aA;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u,a;uniform sampler2D map;void main(){float k=texture2D(map,u).a*a.x;if(k<.01)discard;gl_FragColor=vec4(mix(vec3(1.,.97,.93),vec3(1.,.47,.03),a.y),k);
      #include <colorspace_fragment>
      }`,
    }), max); this.ink.frustumCulled = false; this.ink.count = 0; this.scene.add(this.ink); this.letters = []
    this.tex = await Promise.all(Q.map(async (q, i) => {
      const im = new Image(); im.src = `/img/${q.img}.webp`; await im.decode().catch(() => {}); const mk = f => { const c = document.createElement('canvas'); c.width = 750; c.height = 1020; const x = c.getContext('2d'); x.fillStyle = '#fffdf8'; x.fillRect(0, 0, 750, 1020); f(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
      return {
        r: mk(x => { const a = 750 / 1020, w = im.width, h = im.height; if (w / h > a) x.drawImage(im, (w - h * a) / 2, 0, h * a, h, 0, 0, 750, 1020); else x.drawImage(im, 0, (h - w / a) / 2, w, w / a, 0, 0, 750, 1020) }),
        l: mk(x => { x.fillStyle = '#4a1c0a'; x.textAlign = 'center'; x.font = '112px "Rozha One"'; q.by.replace('- ', '').split(' ').forEach((s, k) => x.fillText(s, 375, 470 + k * 118)); x.fillRect(315, 660, 120, 7); x.font = '40px "Rozha One"'; x.fillText(String(i + 1), 375, 950) }),
      }
    }))
    this.map(this.side[0], this.tex[0].l); this.map(this.side[1], this.tex[0].r); if (this.want) this.write()
  }
  map(m, t) { m.material.map = t; m.material.needsUpdate = true }
  layout() {
    const [x, y, w, h] = this.on.text(), [bx, by, bw] = this.on.book(), c = this.at(bx, by); this.book.position.set(c[0], c[1], 0); this.bs = bw * this.unit / (W * 2.15); this.rect = [x, y, w, h]; if (this.letters?.length) { this.place(); for (const l of this.letters) l.moved = 1 }
  }
  /** flow the text into its box at the largest size that fits */
  place() {
    const q = Q[this.i], [x0, y0, w, h] = this.rect, c = this.cv ||= document.createElement('canvas').getContext('2d'), words = q.text.split(' '); let lines, fs, lh
    for (fs = Math.min(52, w / 9); fs > 15; fs -= 1) { c.font = `${fs}px "Rozha One"`; lh = fs * 1.28; lines = []; let l = ''; for (const s of words) { const t = l ? l + ' ' + s : s; if (c.measureText(t).width > w && l) { lines.push(l); l = s } else l = t } lines.push(l); if ((lines.length + 1.5) * lh <= h) break }
    const top = y0 + Math.max(0, (h - (lines.length + 1.5) * lh) / 2), mid = this.stage.w >= 760, out = []
    ;[...lines, q.by].forEach((s, r) => { const x = mid ? x0 + (w - c.measureText(s).width) / 2 : x0, y = top + (r + .8) * lh + (r === lines.length ? lh * .45 : 0); for (let i = 0; i < s.length; i++) if (s[i] !== ' ') { const a = c.measureText(s.slice(0, i)).width, b = c.measureText(s.slice(0, i + 1)).width, p = this.at(x + (a + b) / 2, y); out.push({ ch: s[i], x: p[0], y: p[1], by: r === lines.length }) } })
    this.fs = fs; const s = CELL / FS * fs * this.unit; out.forEach((o, i) => { const l = this.letters[i]; if (l) { l.tx = o.x; l.ty = o.y + s * .2; l.s = s } }); return { out, s }
  }
  spot() { const s = Math.random() < .5 ? -1 : 1, u = .12 + Math.random() * .76, v = new THREE.Vector3(s * u * W, lift(u) + .03, (Math.random() - .5) * H * .85); return this.book.localToWorld(v) }
  write(type) {
    this.letters = []; const { out, s } = this.place(); this.book.updateMatrixWorld(true)
    this.letters = out.map((o, i) => { const f = this.spot(); return { x: o.x, y: o.y, tx: o.x, ty: o.y + s * .2, s, by: o.by, f, r: [(Math.random() - .5) * 7, (Math.random() - .5) * 7, (Math.random() - .5) * 7], c: CHARS.indexOf(o.ch), ch: o.ch, t: type ? 1 : -(i * .0052 + Math.random() * .35) - .15, ox: 0, oy: 0, vx: 0, vy: 0, a: type ? (o.by ? 1 : .3) : 1, ghost: !!type && !o.by } })
    this.letters.forEach((l, i) => this.aC.setXY(i, l.c % COLS, Math.floor(l.c / COLS))); this.aC.needsUpdate = true; this.ink.count = this.letters.length; this.out = 0; if (calm) for (const l of this.letters) l.t = 1
  }
  enter() { this.mode = 'read'; this.letters = []; if (this.ink) { this.ink.count = 0; if (this.tex.length) setTimeout(() => this.want && this.write(), 450) } this.on.quote(this.i, Q[this.i]) }
  leave() { this.away(); this.mode = 'read'; this.on.typing(false) }
  away() { if (!this.letters) return; this.book.updateMatrixWorld(true); for (const l of this.letters) { l.f = this.spot(); l.t = Math.min(1, Math.max(0, l.t)) + Math.random() * .25 } this.out = 1 }
  turn(d) {
    if (this.busy || !this.tex.length) return; this.busy = true; const a = this.i, b = (a + d + Q.length) % Q.length, A = this.tex[a], B = this.tex[b]; this.away(); this.i = b; this.on.quote(b, Q[b]); this.mode = 'read'; this.on.typing(false)
    const first = d > 0 ? 0 : 2; this.leaves.forEach((l, k) => { const z = d > 0 ? k : 2 - k; this.map(l.f, k === first ? (d > 0 ? A.r : null) : null); this.map(l.k, k === first ? (d > 0 ? null : A.l) : null); if (z === 2) { if (d > 0) this.map(l.k, B.l); else this.map(l.f, B.r) } })
    this.turns = this.leaves.map((l, k) => ({ l, d, t: calm ? .99 : -(d > 0 ? k : 2 - k) * .16 - .35, snd: 0, k: d > 0 ? k : 2 - k })); this.done = () => { this.map(this.side[0], B.l); this.map(this.side[1], B.r); this.busy = false; if (this.want) this.write() }
    this.swap = () => { if (d > 0) this.map(this.side[1], B.r); else this.map(this.side[0], B.l) }
  }
  // type the passage: each right key calls its letter out of the book
  type(on) { if (!this.letters || this.busy) return; this.mode = on ? 'type' : 'read'; this.pos = 0; this.miss = 0; this.t0 = 0; this.write(on); this.on.typing(on) }
  press1(ch) {
    if (this.mode !== 'type') return; const t = this.letters.filter(l => !l.by), l = t[this.pos]; if (!l || ch === ' ') return
    const n = c => c.replace(/[\u2018\u2019]/g, "'").toLowerCase(); if (!this.t0) this.t0 = performance.now()
    if (n(ch) !== n(l.ch)) { this.miss++; l.vx += 9; snd.thud(.5) } else { l.ghost = false; l.a = 1; l.t = calm ? 1 : 0; l.fast = 2.2; this.book.updateMatrixWorld(); l.f = this.spot(); this.pos++; snd.clack() }
    const min = Math.max(.02, (performance.now() - this.t0) / 6e4), end = this.pos >= t.length; if (end) snd.ding()
    this.on.score(Math.round(this.pos * 1.2 / 5 / min), Math.round(this.pos / (this.pos + this.miss) * 100), end); if (end) { this.mode = 'read' }
  }
  drag(x, y) { this.spin = (this.spin || 0) + x * .004; this.tip = Math.max(-.35, Math.min(.35, (this.tip || 0) + y * .003)); this.dx = (this.dx || 0) + x; this.held = 1 }
  release() { this.held = 0; if (Math.abs(this.dx) > 90) this.turn(this.dx < 0 ? 1 : -1); this.dx = 0 }
  tap(p) { const [bx, by] = this.on.book(); if (p.y < 1 - 2 * (by - 130) / this.stage.h) this.turn(p.x * this.stage.w / 2 + this.stage.w / 2 < bx ? -1 : 1) }
  wheel(d) { this.acc = (this.acc || 0) + d; if (Math.abs(this.acc) > 100) { this.turn(Math.sign(this.acc)); this.acc = 0 } }
  key(e) { if (this.mode === 'type') return; if (e.key === 'ArrowRight') this.turn(1); else if (e.key === 'ArrowLeft') this.turn(-1) }
  update(dt, t) {
    const z = 1 - (1 - this.k) ** 3, P = this.stage.pointer, ins = this.stage.inside; if (!this.held) { this.spin = damp(this.spin || 0, 0, 3, dt); this.tip = damp(this.tip || 0, 0, 3, dt) }
    const [, by] = this.on.book(), y = this.at(0, by)[1]; this.book.position.y = y - (1 - z) * 7 + (calm ? 0 : Math.sin(t * .9) * .07); this.book.scale.setScalar(this.bs); this.book.rotation.set(.82 + this.tip + (1 - z) * 1.2, this.spin + (ins ? P.x * .08 : 0), 0)
    for (const T of this.turns) {
      T.t += dt / .95; const l = T.l, e = ease(Math.max(0, Math.min(1, T.t))); l.o.visible = T.t > 0 && T.t < 1; if (T.t > 0 && !T.snd) { T.snd = 1; snd.page(); if (T.k === 2) this.swap() }
      if (l.o.visible) { const a = (T.d > 0 ? e : 1 - e) * Math.PI; for (const m of l.o.children) { bend(m.geometry, a, .012 + (2 - T.k) * .004) } }
    }
    if (this.turns.length && this.turns.every(T => T.t >= 1)) { this.turns = []; this.done() }
    if (!this.ink) return
    const o = this.dummy ||= new THREE.Object3D(), mx = P.x * this.stage.w / 2 * this.unit, my = P.y * this.stage.h / 2 * this.unit, cur = this.mode === 'type' ? this.letters.filter(l => !l.by)[this.pos] : null
    this.letters.forEach((l, i) => {
      l.t += this.out ? -dt / .55 : dt / 1.25 * (l.fast || 1); const k = Math.max(0, Math.min(1, l.t)), e = ease(k), w = 1 - e; l.x = damp(l.x, l.tx, 8, dt); l.y = damp(l.y, l.ty, 8, dt)
      // the pointer brushes settled letters aside
      let fx = -l.ox * 90, fy = -l.oy * 90; if (ins && k > .95 && !this.out) { const a = l.x + l.ox - mx, b = l.y + l.oy - my, d = Math.hypot(a, b) + .01, R = .75; if (d < R) { const f = (1 - d / R) * 170 / d; fx += a * f; fy += b * f } }
      l.vx = (l.vx + fx * dt) * Math.exp(-9 * dt); l.vy = (l.vy + fy * dt) * Math.exp(-9 * dt); l.ox += l.vx * dt; l.oy += l.vy * dt
      const arc = Math.sin(k * Math.PI); o.position.set(l.f.x * w + l.x * e + l.ox + Math.sin(l.f.x * 3 + k * 5) * arc * .9, l.f.y * w + l.y * e + l.oy + arc * .5, l.f.z * w + arc * 3)
      o.rotation.set(l.r[0] * w - w * .7, l.r[1] * w + l.vx * .05, l.r[2] * w - l.ox * .6); o.scale.setScalar(l.s * (.35 + .65 * e)); o.updateMatrix(); this.ink.setMatrixAt(i, o.matrix)
      this.aA.setXY(i, (l === cur ? .75 + .25 * Math.sin(t * 6) : l.a) * Math.min(1, k * 8), l === cur || l.by ? 1 : 0)
    })
    this.ink.instanceMatrix.needsUpdate = this.aA.needsUpdate = true
  }
}

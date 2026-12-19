import * as THREE from 'three'
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js'
import { Font } from 'three/addons/loaders/FontLoader.js'
import { Page, W, D, height } from './page.js'
import { shared, sketchMaterial, newReveal, artMaterial, Parts } from './sketch.js'
import { build, buildLogo, canvasFrame, C } from './models.js'
import { SECTIONS, TOYS, INK } from '../places.js'
import * as snd from './sound.js'
import content from '../content.json'

const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt))
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const FRAMED = [75, 43, 33, 40, 79, 2] // artworks standing along the top of the art page

export class World {
  constructor(canvas, on) {
    this.on = on; this.canvas = canvas
    this.small = Math.min(innerWidth, innerHeight) < 700
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap
    this.dpr = Math.min(devicePixelRatio, this.small ? 1.75 : 2)
    const s = this.s = new THREE.Scene(); s.background = new THREE.Color('#5fc9b8')
    this.cam = new THREE.PerspectiveCamera(34, 1, 2, 900)
    const sun = this.sun = new THREE.DirectionalLight('#fffaf0', 2.15); sun.castShadow = true
    sun.shadow.mapSize.setScalar(this.small ? 1024 : 2048); const c = sun.shadow.camera; c.left = c.bottom = -34; c.right = c.top = 34; c.far = 130; sun.shadow.bias = -.0006; sun.shadow.normalBias = .05
    s.add(sun, sun.target, new THREE.AmbientLight('#dfe0ff', 1.35))
    this.mode = 'intro'; this.t = 0; this.keys = new Set(); this.zoom = 1; this.color = new THREE.Color(INK); this.tweens = []
    this.blot = { x: 0, z: -8.5, y: 0, vx: 0, vz: 0, vy: 0, face: 0, lx: 0, lz: 0 }
    this.focus = V(0, 6, -18); this.eye = V(0, 9, 20); this.shift = [0, 0]; this.wantShift = [0, 0]
    this.found = new Set(); this.met = new Set()
  }

  async load(progress) {
    const face = u => fetch(u).then(r => r.arrayBuffer()).then(b => new Font(new TTFLoader().parse(b)))
    const tl = new THREE.TextureLoader(), tex = i => tl.loadAsync(`/img/${content.art[i].img}.s.webp`).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t })
    let n = 0; const step = p => p.then(v => { progress(++n / 12); return v })
    const [font, fontHi, svg, main, ...arts] = await Promise.all([
      step(face('/fonts/rozha-one-latin-400-normal.woff')), step(face('/fonts/rozha-one-devanagari-400-normal.woff')),
      step(fetch('/brand/logo-3d.svg').then(r => r.text())), step(tex(4 + 37)), ...FRAMED.map(i => step(tex(i))),
      step(document.fonts.load('10px "Rozha One"')), step(document.fonts.load('600 10px "Anek Devanagari Variable"'))])
    this.page = new Page(this.r, this.small); this.s.add(this.page.group)
    this.solids = []; this.pick = []
    const put = (o, p) => { o.position.set(p.x, height(p.x), p.z); this.s.add(o); if (p.r) this.solids.push({ x: p.x, z: p.z, r: p.r, id: p.id }); o.traverse(m => { m.placeId = p.id }); this.pick.push(o) }
    this.logoRv = { letters: SECTIONS.map(() => newReveal(0, 2, -21)) }
    this.places = {}
    for (const p of SECTIONS) {
      const rv = newReveal(p.x, 0, p.z); let o
      if (p.id === 'about') { o = buildLogo(svg, this.logoRv); o.position.y = 1.4 } else o = build[p.id](sketchMaterial(rv), rv, { font, fontHi, artTex: main })
      this.places[p.id] = { ...p, rv, o, section: true }
      if (p.id === 'about') { put(o, { ...p, r: 0 }); o.position.y = -.5; for (let x = -7; x <= 7; x += 2) this.solids.push({ x, z: p.z, r: 2, id: 'about' }) } else put(o, p)
      if (p.id === 'contact') this.solids.push({ x: p.x + 5, z: p.z + 2.3, r: 0, id: p.id })
    }
    this.logoRv.icon.uCenter.value.set(0, 8, -21)
    for (const p of TOYS) {
      const rv = newReveal(p.x, 0, p.z), mat = sketchMaterial(rv), P = this.places[p.id] = { ...p, rv }
      if (p.id === 'cranes') {
        this.cranes = [C.red, C.sky, C.white, C.pink, C.lime, C.gold, C.plum].map((c, i) => { const g = build.crane(mat, c), a = i * 2.4, d = 1.2 + i * .62; g.home = V(p.x + Math.cos(a) * d, .75, p.z + Math.sin(a) * d * .7); g.ry = a; g.position.copy(g.home); g.traverse(m => { m.placeId = p.id }); this.s.add(g); this.pick.push(g); return g }); this.flight = 0
      } else if (p.id === 'blocks') {
        const cs = [C.red, C.gold, C.sky, C.pink, C.lime, '#2fd0b0', '#ff8fc0']; this.blocks = []
        ;[...'INFINITE'].forEach((ch, i) => this.blocks.push([ch, p.x - 7.7 + i * 2.2, p.z - 2.4])); [...'IDEAS'].forEach((ch, i) => this.blocks.push([ch, p.x - 4.4 + i * 2.2, p.z + .6]))
        this.blocks = this.blocks.map(([ch, x, z], i) => { const o = build.block(mat, font, ch, cs[(i * 3) % 7]); o.traverse(m => { m.placeId = p.id }); this.s.add(o); this.pick.push(o); return { o, x, z, vx: 0, vz: 0, a: (i % 3 - 1) * .07, w: 0, y: 0, vy: 0 } })
      } else { P.o = build[p.id](mat); put(P.o, p) }
    }
    this.toy = Object.fromEntries(TOYS.map(t => [t.id, this.places[t.id].o]))
    // framed work from the real gallery
    const gv = this.places.gallery.rv
    this.frames = arts.slice(0, 6).map((t, i) => {
      const a = content.art[FRAMED[i]], k = Math.sqrt(8.4 / (t.image.width * t.image.height)), w = t.image.width * k, h = t.image.height * k, g = new THREE.Group(), P = new Parts(); canvasFrame(P, w, h, h / 2 + .4, 0, -.12)
      g.add(P.build(sketchMaterial(gv))); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), artMaterial(t, gv)); m.position.set(0, h / 2 + .42, .135); m.rotation.x = -.12; g.add(m)
      g.position.set([9.6, 13.4, 24.6, 28.6, 32.6, 36.6][i], 0, i < 2 ? -26.5 : -28); g.traverse(o => { o.placeId = 'art:' + FRAMED[i]; o.credit = a.by }); this.s.add(g); this.pick.push(g); this.solids.push({ x: g.position.x, z: g.position.z, r: 1.4 }); return g
    })
    const on = newReveal(); on.uReveal.value = 999; this.s.add(build.desk(sketchMaterial(on)))
    const bl = this.blotMat = sketchMaterial(on, { color: INK }); this.me = build.blot(bl); this.s.add(this.me)
    this.#input(); this.resize(); addEventListener('resize', () => this.resize())
    this.sun.position.set(-26, 46, 12); this.cam.position.set(0, 60, 70); this.cam.lookAt(0, 0, 0); await this.r.compileAsync(this.s, this.cam); this.r.render(this.s, this.cam); progress(1)
    this.clock = performance.now(); this.r.setAnimationLoop(() => this.frame())
  }

  // --- opening --------------------------------------------------------------
  splash() {
    this.tween(1.5, k => { this.logoRv.icon.uReveal.value = k * 14 - 1 })
    const cs = SECTIONS.map(s => new THREE.Color(s.color))
    const spots = [[-12, -13, 2.6], [12.5, -12, 2.9], [-8.6, -9.6, 1.6], [7.4, -8.4, 1.5], [-14, -19, 2.2], [14, -20, 1.9], [-4, -14.6, 1.3], [4.6, -15.4, 1.7]]
    spots.forEach(([x, z, r], i) => setTimeout(() => this.page.splat(x, z, r, cs[i], 12), calm ? 0 : 260 + i * 110))
  }
  enter() { this.mode = 'play'; snd.wake(); snd.plop(); this.fpsT = 0; this.fpsN = 0 }

  restore(ids, toys) { ids.forEach(id => { if (this.places[id]) this.#discover(this.places[id], true) }); toys.forEach(id => { if (this.places[id]) { this.met.add(id); this.places[id].rv.uReveal.value = 30 } }) }

  reveal(p) { this.#discover(p) }
  #discover(p, quiet) {
    if (this.found.has(p.id)) return
    this.found.add(p.id); const i = SECTIONS.findIndex(s => s.id === p.id), c = new THREE.Color(p.color)
    const L = this.logoRv.letters[i]
    if (quiet) { p.rv.uReveal.value = 40; L.uReveal.value = 40; return }
    this.setColor(p.color); snd.found(i)
    this.tween(1.6, k => { p.rv.uReveal.value = k * (p.id === 'gallery' ? 24 : 16) })
    this.tween(1.4, k => { L.uReveal.value = k * 18 })
    let n = 0; const R = p.r + 2.4, burst = () => { if (n++ > 16) return; for (let k = 0; k < 4; k++) { const a = Math.random() * 6.28, d = R * n / 17; this.page.stamp(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d * .9, 1.5 + Math.random() * 1.2, c) } setTimeout(burst, 45) }; burst()
    this.on.found(p, i)
    if (this.found.size === SECTIONS.length) setTimeout(() => this.#finale(), 1900)
  }
  #finale() {
    snd.finale(); this.startle()
    TOYS.forEach((t, i) => setTimeout(() => this.#meet(this.places[t.id], true), i * 120))
    let n = 0; const go = () => { if (n++ > 120) return; for (let i = 0; i < 2; i++) this.page.splat((Math.random() - .5) * 94, (Math.random() - .5) * 60, 1 + Math.random() * 1.8, new THREE.Color(SECTIONS[Math.floor(Math.random() * 8)].color), 5); setTimeout(go, 45) }; go()
    this.on.finale()
  }
  #meet(p, quiet) { if (this.met.has(p.id)) return; this.met.add(p.id); this.tween(1, k => { p.rv.uReveal.value = k * 18 }); if (!quiet) this.on.met(p) }

  setColor(hex) { this.color.set(hex); this.blotMat.color.set(hex); this.on.color(hex) }
  tween(len, fn, done) { if (calm) len = .01; this.tweens.push({ t: 0, len, fn, done }) }

  // --- input ----------------------------------------------------------------
  #input() {
    const ray = new THREE.Raycaster(), p = new THREE.Vector2(), plane = new THREE.Plane(V(0, 1, 0), 0), hit = V()
    const at = e => { p.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(p, this.cam) }
    const ground = () => ray.ray.intersectPlane(plane, hit) && { x: hit.x, z: hit.z }
    const model = () => { const h = ray.intersectObjects(this.pick, true)[0]; return h && h.object.placeId }
    const touches = new Map(); let pinch = 0, down = null
    this.canvas.addEventListener('pointerdown', e => {
      if (this.mode !== 'play') return
      touches.set(e.pointerId, e); this.canvas.setPointerCapture(e.pointerId); snd.wake()
      if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); this.hold = null; down = null; return }
      at(e); down = { x: e.clientX, y: e.clientY, t: performance.now(), id: model() }; this.hold = e; this.goal = null
    })
    this.canvas.addEventListener('pointermove', e => {
      if (touches.has(e.pointerId)) touches.set(e.pointerId, e)
      if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); this.setZoom(this.zoom * pinch / d); pinch = d; return }
      if (this.hold) this.hold = e
      else if (e.pointerType === 'mouse' && this.mode === 'play') { at(e); this.canvas.style.cursor = model() ? 'pointer' : 'default' }
    })
    const up = e => {
      touches.delete(e.pointerId); if (!this.hold) return
      const quick = down && performance.now() - down.t < 280 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12
      at(e); this.hold = null
      if (!quick || e.type === 'pointercancel') return
      if (down.id) this.goTo(down.id); else { const g = ground(); if (g) this.goal = { ...g, left: 4 } }
    }
    this.canvas.addEventListener('pointerup', up); this.canvas.addEventListener('pointercancel', up)
    this.canvas.addEventListener('wheel', e => { if (this.mode === 'play') { e.preventDefault(); this.setZoom(this.zoom * Math.exp(e.deltaY * .0011)) } }, { passive: false })
    this.steer = () => { if (!this.hold) return null; at(this.hold); return ground() }
    const map = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }
    addEventListener('keydown', e => {
      if (this.mode !== 'play' || e.target.closest?.('input,textarea,select') || e.metaKey || e.ctrlKey || e.altKey) return
      if (map[e.code]) { this.keys.add(map[e.code]); this.goal = null; e.preventDefault() }
      if (e.target.closest?.('button,a')) return
      if (e.code === 'Space') { e.preventDefault(); this.hop() }
      if (e.code === 'Enter' && this.near) { e.preventDefault(); this.act(this.near) }
    })
    addEventListener('keyup', e => this.keys.delete(map[e.code])); addEventListener('blur', () => this.keys.clear())
  }
  setZoom(z) { this.zoom = clamp(z, .62, this.fit); this.on.zoom?.(this.zoom) }
  hop() { const b = this.blot; if (this.ride || b.y > .02) return; b.vy = 11.5; b.air = true; snd.hop() }
  goTo(id) {
    if (id.startsWith('art:')) { this.on.art(+id.slice(4)); return }
    const p = this.places[id]; this.goal = { x: p.stop[0], z: p.stop[1], left: 7, then: id }
    if (Math.hypot(p.stop[0] - this.blot.x, p.stop[1] - this.blot.z) < 1.6) { this.goal = null; this.act(p) }
  }
  act(p) { if (p.section) { this.#discover(p); this.on.open(p.id) } else this.play(p.id) }

  // --- toys -----------------------------------------------------------------
  play(id) {
    const p = this.places[id], o = this.toy[id], now = this.t
    if (now - (p.last ?? -9) < .45) return
    p.last = now; this.#meet(p)
    if (id === 'tabla') { const i = this.blot.x > p.x ? 1 : 0; this.drum(i); setTimeout(() => this.drum(1 - i), 170) }
    if (id === 'gramophone') { this.spinning = !this.spinning; snd.record(this.spinning) }
    if (id === 'pottery') { o.reshape(); this.wheelV = 16; snd.thud() }
    if (id === 'camera') this.snapshot()
    if (id === 'film') { this.clap = 1; snd.clack(); setTimeout(snd.clack, 60); if (this.mode === 'play') { this.mode = 'film'; this.filmT = 0; this.on.film(true) } }
    if (id === 'dance') { this.jingle = 1; snd.bells() }
    if (id === 'golghar' && !this.ride) { this.ride = { t: 0, path: o.path.map(v => v.clone().add(o.position)) }; snd.hop() }
    if (id === 'cranes') this.startle()
    if (id === 'piano') [60, 64, 67, 72].forEach((m, i) => setTimeout(() => snd.key(m), i * 110))
    if (id === 'blocks') { this.blocks.forEach(b => { b.vy = 5 + Math.random() * 5; b.vx += (Math.random() - .5) * 7; b.vz += (Math.random() - .5) * 5; b.w = (Math.random() - .5) * 8 }); snd.thud() }
  }
  drum(i) { snd.tabla(i); this.toy.tabla.drums[i].hit = 1 }
  startle() { if (this.flight > 0) return; this.flight = .001; this.#meet(this.places.cranes); snd.page(); setTimeout(snd.page, 160) }
  snapshot() { snd.shutter(); this.on.flash(); this.face = 1; requestAnimationFrame(() => { this.r.render(this.s, this.cam); const s = this.r.domElement, w = Math.min(s.width, s.height), c = document.createElement('canvas'); c.width = c.height = 720; c.getContext('2d').drawImage(s, (s.width - w) / 2, (s.height - w) / 2, w, w, 0, 0, 720, 720); this.on.photo(c) }) }

  // --- loop -----------------------------------------------------------------
  resize() {
    const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h
    this.r.getDrawingBufferSize(shared.uRes.value); shared.uPx.value = (w < 700 ? 1.25 : 1.7) * this.dpr
    this.base = clamp(8.2 / (Math.tan(.297) * this.cam.aspect), 33, 50); this.fit = Math.max(112 / (.6115 * this.cam.aspect), 118) / this.base; this.zoom = Math.min(this.zoom, this.fit)
  }
  frame() {
    const now = performance.now(), raw = (now - this.clock) / 1000; this.clock = now
    if (this.paused) return
    const dt = Math.min(.05, raw); this.t += dt
    for (const t of this.tweens) { t.t = Math.min(1, t.t + dt / t.len); t.fn(1 - (1 - t.t) ** 2.4); if (t.t === 1) t.done?.() } this.tweens = this.tweens.filter(t => t.t < 1)
    this.#move(dt); this.#animate(dt); this.#camera(dt); this.page.flush(); this.r.render(this.s, this.cam); this.on.frame(this)
    if (this.mode === 'play' && this.fpsN !== null && raw < .5) { this.fpsT += raw; if (++this.fpsN === 120) { if (this.fpsT / 120 > .045 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr * .66); this.resize(); this.fpsT = this.fpsN = 0 } else this.fpsN = null } }
  }

  #move(dt) {
    const b = this.blot
    if (this.ride) { const r = this.ride; r.t += dt / 3.6; const n = r.path.length - 1, f = Math.min(r.t, 1) * n, i = Math.min(n - 1, Math.floor(f)), p = r.path[i].clone().lerp(r.path[i + 1], f - i); b.vx = (p.x - b.x) * 6; b.vz = (p.z - b.z) * 6; b.x = p.x; b.z = p.z; b.y = p.y; if (r.t > 1.12) { this.ride = null; b.vx = -9; b.vz = 13; b.vy = 7; b.air = true; b.free = .9 } return }
    let dx = 0, dz = 0
    if (this.mode === 'play') {
      const k = this.keys; dx = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0); dz = (k.has('d') ? 1 : 0) - (k.has('u') ? 1 : 0); let l = Math.hypot(dx, dz); if (l) { dx /= l; dz /= l }
      const g = this.steer?.() || this.goal
      if (g && !l) {
        dx = g.x - b.x; dz = g.z - b.z; l = Math.hypot(dx, dz); const s = Math.min(1, l / 3) / (l || 1); dx *= s; dz *= s
        if (g === this.goal) { g.left -= dt; if (l < 1.1 || g.left < 0) { this.goal = null; if (g.then) this.act(this.places[g.then]) } else if (g.then) this.#around(g, b, v => { dx = v[0]; dz = v[1] }, dx, dz) }
        else if (l < .9) dx = dz = 0
      }
    }
    b.free = Math.max(0, (b.free || 0) - dt)
    const K = b.free ? .6 : 5.2, S = 15; b.vx = damp(b.vx, dx * S, K, dt); b.vz = damp(b.vz, dz * S, K, dt)
    b.x += b.vx * dt; b.z += b.vz * dt
    // solid things push back, and react
    for (const s of this.solids) {
      if (!s.r || b.y > 5) continue
      const ex = b.x - s.x, ez = b.z - s.z, d = Math.hypot(ex, ez), R = s.r + .8
      if (d < R) { const nx = ex / (d || 1), nz = ez / (d || 1), v = b.vx * nx + b.vz * nz; b.x = s.x + nx * R; b.z = s.z + nz * R; if (v < 0) { b.vx -= nx * v * 1.35; b.vz -= nz * v * 1.35; if (v < -3.5 && s.id && !this.places[s.id].section && this.mode === 'play' && !(this.goal?.then && this.goal.then !== s.id)) { this.goal = null; this.play(s.id) } } }
    }
    const lx = W / 2 - 1.2, lz = D / 2 - 1.2; if (Math.abs(b.x) > lx) { b.x = Math.sign(b.x) * lx; b.vx *= -.3 } if (Math.abs(b.z) > lz) { b.z = Math.sign(b.z) * lz; b.vz *= -.3 }
    // hop
    if (b.air) { b.vy -= 34 * dt; b.y += b.vy * dt; if (b.y <= 0) { b.y = 0; b.air = false; this.squash = 1; snd.plop(); this.page.splat(b.x, b.z, clamp(-b.vy * .13, 1.3, 2.6), this.color, 12); this.#shock(b) } }
    // paint the trail
    if (!b.air && this.mode !== 'intro') { const d = Math.hypot(b.x - b.lx, b.z - b.lz); if (d > .22) { const n = Math.min(10, Math.ceil(d / .4)); for (let i = 1; i <= n; i++) this.page.stamp(lerp(b.lx, b.x, i / n), lerp(b.lz, b.z, i / n), 1.02 + Math.random() * .16, this.color); b.lx = b.x; b.lz = b.z } } else { b.lx = b.x; b.lz = b.z }
    // letters
    const ks = this.blocks; for (const k of ks) {
      const ex = k.x - b.x, ez = k.z - b.z, d = Math.hypot(ex, ez)
      if (d < 1.95 && b.y < 1.6) { const nx = ex / (d || 1), nz = ez / (d || 1), p = Math.max(1.5, b.vx * nx + b.vz * nz); k.x = b.x + nx * 1.95; k.z = b.z + nz * 1.95; k.vx = nx * p * 1.25; k.vz = nz * p * 1.25; k.w = (b.vx * nz - b.vz * nx) * .25; b.vx *= .96; b.vz *= .96; if (p > 4 && this.t - (k.last || 0) > .25) { k.last = this.t; snd.thud(.6) } this.#meet(this.places.blocks) }
      for (const j of ks) if (j !== k) { const fx = j.x - k.x, fz = j.z - k.z, e = Math.hypot(fx, fz); if (e < 2.1 && e > .001) { const q = (2.1 - e) / 2 / e; j.x += fx * q; j.z += fz * q; k.x -= fx * q; k.z -= fz * q; const ux = fx / e, uz = fz / e, rv = (j.vx - k.vx) * ux + (j.vz - k.vz) * uz; if (rv < 0) { j.vx -= rv * ux * .9; j.vz -= rv * uz * .9; k.vx += rv * ux * .9; k.vz += rv * uz * .9 } } }
      for (const s of this.solids) { const R = s.r + 1; if (!s.r) continue; const fx = k.x - s.x, fz = k.z - s.z, e = Math.hypot(fx, fz); if (e < R) { k.x = s.x + fx / e * R; k.z = s.z + fz / e * R; k.vx *= -.4; k.vz *= -.4 } }
      const f = Math.exp(-2.6 * dt); k.vx *= f; k.vz *= f; k.w *= f; k.x = clamp(k.x + k.vx * dt, -lx, lx); k.z = clamp(k.z + k.vz * dt, -lz, lz); k.a += k.w * dt
      if (k.y > 0 || k.vy > 0) { k.vy -= 30 * dt; k.y = Math.max(0, k.y + k.vy * dt); if (!k.y) k.vy = k.vy < -5 ? -k.vy * .3 : 0 }
      k.o.position.set(k.x, height(k.x) + .95 + k.y, k.z); k.o.rotation.y = k.a
    }
    // nearest place
    let best = null, bd = 1e9; for (const p of Object.values(this.places)) { const d = Math.hypot(b.x - p.x, b.z - p.z) - (p.near || p.r + 3.6); if (d < 0 && d < bd) { bd = d; best = p } }
    this.near = this.mode === 'play' ? best : null
    if (this.near?.section && !this.found.has(best.id)) this.#discover(best)
    if (this.mode === 'play' && Math.hypot(b.x + 25, b.z - 22) < 4 && Math.hypot(b.vx, b.vz) > 4) this.startle()
    // piano
    const pn = this.places.piano, px = b.x - pn.x, on = Math.abs(b.z - pn.z) < 2.7 && Math.abs(px) < 7.4 && !b.air && this.mode !== 'intro', ki = on ? Math.floor(px / 1.05 + 7) : -1
    if (ki !== this.lastKey) { if (ki >= 0 && ki < 14) { snd.key(60 + [0, 2, 4, 5, 7, 9, 11][ki % 7] + 12 * Math.floor(ki / 7)); this.toy.piano.keys[ki].hit = 1; this.#meet(pn) } this.lastKey = ki } b.lift = damp(b.lift || 0, on ? .3 : 0, 14, dt)
  }
  /** steer round obstacles on an automatic trip */
  #around(g, b, set, dx, dz) {
    const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; let nearest = 99, o = null
    for (const s of this.solids) { if (!s.r) continue; const ex = s.x - b.x, ez = s.z - b.z, f = ex * ux + ez * uz, side = Math.abs(ex * uz - ez * ux); if (f > 0 && f < s.r + 5 && side < s.r + 1 && f < nearest && f < Math.hypot(g.x - b.x, g.z - b.z) + s.r) { nearest = f; o = s } }
    if (o) { const ex = b.x - o.x, ez = b.z - o.z, s = Math.sign(ex * uz - ez * ux) || 1, q = Math.hypot(ex, ez) || 1; const tx = -s * -ez / q, tz = -s * ex / q, dir = tx * ux + tz * uz < 0 ? -1 : 1; set([lerp(dx, tx * dir * l, .8), lerp(dz, tz * dir * l, .8)]) }
  }
  #shock(b) { for (const k of this.blocks) { const d = Math.hypot(k.x - b.x, k.z - b.z); if (d < 5) { k.vy = 7 * (1 - d / 5) + 2; k.w += (Math.random() - .5) * 5 } } if (this.near && !this.near.section && this.near.id !== 'piano' && this.near.id !== 'blocks' && this.near.id !== 'golghar') this.play(this.near.id) }

  #animate(dt) {
    const b = this.blot, m = this.me, sp = Math.hypot(b.vx, b.vz), t = this.t
    if (sp > .6) { let d = Math.atan2(b.vx, b.vz) - b.face; d = Math.atan2(Math.sin(d), Math.cos(d)); b.face += d * (1 - Math.exp(-9 * dt)) } else if (this.mode !== 'play' || sp < .1) b.face = damp(b.face, 0, 2, dt)
    this.squash = damp(this.squash || 0, 0, 7, dt); const q = this.squash * .4 * Math.cos(this.squash * 9) + (calm ? 0 : Math.sin(t * 3) * .025) - (b.air ? clamp(Math.abs(b.vy) * .012, 0, .2) : 0)
    m.position.set(b.x, (this.ride ? 0 : height(b.x)) + b.y + (b.lift || 0) + .8 * (1 - q * .6), b.z); m.rotation.y = b.face
    m.inner.rotation.x = damp(m.inner.rotation.x, -clamp(sp * .035, 0, .42), 7, dt); m.inner.scale.set(1 + q * .5, 1 - q, 1 + q * .5)
    m.eyes.scale.y = t % 4.2 < .12 ? .1 : 1
    const y = this.toy; if (this.spinning) y.gramophone.disc.rotation.y -= dt * 5
    this.wheelV = damp(this.wheelV || 0, 1.2, .8, dt); y.pottery.wheel.rotation.y += this.wheelV * dt; y.pottery.tick(dt)
    y.film.reel.rotation.z -= dt * (this.mode === 'film' ? 5 : .5); this.clap = damp(this.clap || 0, 0, 3, dt); y.film.bar.rotation.z = this.clap > .85 ? 0 : .34 * (1 - this.clap)
    this.jingle = damp(this.jingle || 0, 0, 1.6, dt); y.dance.bells.rotation.set(Math.sin(t * 38) * this.jingle * .14, Math.sin(t * 24) * this.jingle * .5, 0); y.dance.ribbon.rotation.y = t * (.5 + this.jingle * .4); y.dance.ribbon.scale.y = 1 + Math.sin(t * 2) * .04
    for (const k of y.piano.keys) { k.hit = damp(k.hit || 0, 0, 5, dt); k.position.y = -.16 * k.hit } for (const d of y.tabla.drums) { d.hit = damp(d.hit || 0, 0, 8, dt); d.scale.set(1 + d.hit * .08, 1 - d.hit * .13, 1 + d.hit * .08) }
    const car = this.places.words.o.carriage; car.position.x = damp(car.position.x, this.typing == null ? 0 : 1.6 - (this.typing % 30) / 30 * 3.2, 12, dt)
    if (this.flight > 0) { this.flight += dt / 9; if (this.flight >= 1) this.flight = 0 }
    this.cranes.forEach((c, i) => { const f = this.flight, up = Math.sin(f * Math.PI) ** .6, a = f * Math.PI * 4 + c.ry, r = 9 * up; const px = c.position.x, pz = c.position.z; c.position.set(c.home.x + Math.sin(a) * r * 1.5 - Math.sin(c.ry) * r * 1.5, c.home.y + up * (6 + i * .6), c.home.z + Math.cos(a) * r - Math.cos(c.ry) * r); if (f) c.rotation.y = Math.atan2(c.position.x - px, c.position.z - pz); const w = f ? Math.sin(t * 13 + i) * .7 + .25 : .5 + (calm ? 0 : Math.sin(t * 1.5 + i) * .07); c.wings.forEach(g => { g.rotation.z = g.side * w }) })
  }

  #camera(dt) {
    const b = this.blot, want = V(), eye = V(); let k = 3.4
    const port = this.cam.aspect < .8
    if (this.mode === 'intro') { const s = calm ? 0 : Math.sin(this.t * .25) * 3; want.set(0, port ? 3 : 4.2, -18); eye.set(s, port ? 17 : 9.5, port ? 33 : 16); k = 2 }
    else if (this.mode === 'panel') { const p = this.places[this.panelId]; want.set(p.x, p.look, p.z); const wide = port ? innerWidth / (innerHeight * .34) : (innerWidth - 2 * this.wantShift[0]) / innerHeight, vis = port ? .34 : 1, d = clamp(Math.max((p.r + 1.2) / (.306 * wide * vis), (p.look + 3) / (.306 * vis)), 16, 90); eye.set(p.x + d * .06, p.look + d * .34, p.z + d * .94); k = 2.6 }
    else if (this.mode === 'film') { this.filmT += dt; const a = this.filmT * .75 - .6; want.set(b.x, 1.5, b.z); eye.set(b.x + Math.sin(a) * 15, 4 + this.filmT * .9, b.z + Math.cos(a) * 15); if (this.filmT > 6) { this.mode = 'play'; this.on.film(false) } }
    else {
      const p = this.near?.section && this.zoom < 1.3 ? this.near : null; this.lean = damp(this.lean || 0, p ? 1 : 0, 2.4, dt); if (p) this.leanTo = p
      const z = this.base * this.zoom * (1 + this.lean * .2), q = this.leanTo || b, L = this.lean, o = clamp((this.zoom - 1.3) / (this.fit - 1.3), 0, 1); want.set(lerp(b.x + b.vx * .16, b.x * .12, o), lerp(1 + b.y * .5, 0, o), lerp(b.z + b.vz * .1 - 1.5, 3, o)); want.x = lerp(want.x, (b.x + q.x) / 2, L * .7); want.y += L * (q.look || 0) * .42; want.z = lerp(want.z, (b.z + q.z) / 2, L * .5); eye.copy(want).add(V(0, lerp(.69, .9, o), lerp(.72, .44, o)).normalize().multiplyScalar(z)); k = 4.2
    }
    this.focus.lerp(want, 1 - Math.exp(-k * dt)); this.eye.lerp(eye, 1 - Math.exp(-k * .8 * dt)); this.cam.position.copy(this.eye); this.cam.lookAt(this.focus)
    const w = innerWidth, h = innerHeight; for (const i of [0, 1]) this.shift[i] = damp(this.shift[i], this.mode === 'panel' ? this.wantShift[i] : 0, 4, dt)
    this.cam.setViewOffset(w, h, this.shift[0], this.shift[1], w, h); this.cam.updateMatrixWorld()
    const c = this.mode === 'play' && this.zoom > 1.3 ? V(0, 0, 0) : this.focus, e = this.mode === 'play' && this.zoom > 1.3 ? 60 : 34
    if (this.sun.shadow.camera.right !== e) { const q = this.sun.shadow.camera; q.left = q.bottom = -e; q.right = q.top = e; q.updateProjectionMatrix() }
    this.sun.target.position.set(Math.round(c.x), 0, Math.round(c.z)); this.sun.position.set(this.sun.target.position.x - 26, 46, this.sun.target.position.z + 30)
  }
  project(x, y, z) { const v = V(x, y, z).project(this.cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, ok: v.z < 1 } }
  openPanel(id, shift) { this.mode = 'panel'; this.panelId = id; this.wantShift = shift; this.keys.clear(); this.goal = this.hold = null }
  closePanel() { if (this.mode === 'panel') this.mode = 'play'; this.typing = null }
}

// The finite expressions: every art form as simple coloured solids, about 6 units tall, centred on the origin.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { scatter } from './beads.js'

export const INK = '#4a1c0a', WHITE = '#fffaf0', RED = '#ee3a22', BLUE = '#2238d8'
const PI = Math.PI, V2 = p => new THREE.Vector2(...p), V3 = p => new THREE.Vector3(...p)
const box = (w, h, d, r = .08) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1))
const cyl = (a, b, h, s = 32) => new THREE.CylinderGeometry(a, b, h, s), sph = r => new THREE.SphereGeometry(r, 28, 20)
const tor = (r, t) => new THREE.TorusGeometry(r, t, 10, 40), lathe = pts => new THREE.LatheGeometry(pts.map(V2), 44)
const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), 40, r, 10)
const ext = (s, d = .3, b = .05) => { const g = new THREE.ExtrudeGeometry(s, { depth: d, curveSegments: 14, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return g }
const poly = pts => new THREE.Shape(pts.map(V2)), hole = (s, f) => { const h = new THREE.Path(); f(h); s.holes.push(h) }

class Kit {
  parts = []
  add(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    const g = geo.index ? geo.toNonIndexed() : geo
    g.applyMatrix4(new THREE.Matrix4().compose(V3(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V3(s)))
    const c = new THREE.Color(color); this.parts.push({ g, color: [c.r, c.g, c.b] }); return this
  }
  /** turn everything together, then fit to a size and centre */
  fit(size, r = [0, 0, 0]) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)), b = new THREE.Box3()
    for (const { g } of this.parts) { g.applyMatrix4(m); g.computeBoundingBox(); b.union(g.boundingBox) }
    const c = b.getCenter(new THREE.Vector3()), d = b.getSize(new THREE.Vector3()), k = size / Math.max(d.x, d.y, d.z)
    for (const { g } of this.parts) g.translate(-c.x, -c.y, -c.z).scale(k, k, k)
    return this.parts
  }
}

const make = {
  painting(k) {
    const s = new THREE.Shape(); s.moveTo(0, -2.4); s.bezierCurveTo(3.8, -3.1, 4.6, 1.6, 1.6, 2.6); s.bezierCurveTo(-.8, 3.4, -4.4, 2.2, -4, -.4); s.bezierCurveTo(-3.8, -1.9, -2.2, -.7, -1.5, -1.3); s.bezierCurveTo(-.9, -1.75, -1.1, -2.2, 0, -2.4)
    hole(s, h => h.absarc(1.5, -1.2, .52, 0, PI * 2)); k.add(ext(s, .3, .1), INK)
    ;[[RED, -2.7, .7], [WHITE, -1.4, 1.75], [BLUE, .3, 1.85], [RED, 1.8, 1.3], [WHITE, 2.5, 0]].forEach(([c, x, y]) => k.add(sph(.6), c, [x, y, .3], [0, 0, 0], [1, 1, .55]))
    const b = [0, 0, -.75]; k.add(cyl(.13, .2, 5), WHITE, [2, .2, .9], b).add(cyl(.24, .2, .7), BLUE, [3.95, 2.3, .9], b).add(lathe([[.24, 0], [.36, .4], [.26, .9], [0, 1.5]]), RED, [4.2, 2.55, .9], b)
    return k.fit(6.2)
  },
  music(k) {
    k.add(lathe([[0, -1.5], [.9, -1.35], [1.6, -.7], [1.65, .1], [1.1, .9], [.45, 1.5], [.3, 1.9]]), RED, [0, 0, -.15], [0, 0, 0], [1, 1, .8]).add(cyl(1.45, 1.45, .1), WHITE, [0, -.15, 1.05], [PI / 2, 0, 0], [1, 1, 1.05]).add(box(.9, .12, .3), INK, [0, -.5, 1.25])
    k.add(box(.62, 6.2, .34), INK, [0, 4.2, .1]); for (let i = 0; i < 11; i++) k.add(box(.72, .12, .3, .04), WHITE, [0, 1.9 + i * .48, .32])
    k.add(sph(.72), RED, [0, 6.5, -.65]); for (let i = 0; i < 4; i++) k.add(cyl(.09, .09, .8), INK, [i % 2 ? .62 : -.62, 5.4 + i * .5, .1], [0, 0, PI / 2]).add(sph(.2), WHITE, [i % 2 ? 1.05 : -1.05, 5.4 + i * .5, .1])
    return k.fit(7, [0, 0, -.62])
  },
  theatre(k) {
    const mask = (sad, c, p, r) => {
      const s = new THREE.Shape(), m = sad ? -1 : 1; s.moveTo(-1.7, 1.5); s.quadraticCurveTo(0, 2.05, 1.7, 1.5); s.bezierCurveTo(2, -.3, 1.2, -1.8, 0, -2.4); s.bezierCurveTo(-1.2, -1.8, -2, -.3, -1.7, 1.5)
      for (const e of [-.78, .78]) hole(s, h => h.absellipse(e, .5, .5, .3, 0, PI * 2, false, e * (sad ? -.6 : .45)))
      const y = sad ? -1.35 : -.6; hole(s, h => { h.moveTo(-.95, y); h.quadraticCurveTo(0, y - 1.35 * m, .95, y); h.quadraticCurveTo(0, y - .45 * m, -.95, y) })
      const g = ext(s, .3, .08), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) - q.getX(i) ** 2 * .2); g.computeVertexNormals(); k.add(g, c, p, r)
    }
    mask(false, WHITE, [-1.35, .55, .5], [0, -.22, .16]); mask(true, RED, [1.6, -.65, -.45], [0, .25, -.16])
    return k.fit(6.6)
  },
  dance(k) {
    const g = lathe([[.6, 1.4], [1.7, .5], [2.95, .2], [2.9, .3], [1.9, .7], [.95, 1.5], [.5, 2.3], [.42, 2.6]]), q = g.attributes.position
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); if (r > .6) q.setY(i, q.getY(i) + Math.sin(a * 8) * .13 * (r - .6) + Math.sin(a * 2) * .1 * r) } g.computeVertexNormals()
    k.add(g, RED).add(tor(2.92, .09), WHITE, [0, .25, 0], [PI / 2, 0, 0])
    k.add(lathe([[.4, 2.5], [.62, 3.1], [.66, 3.6], [.3, 3.95], [.2, 4.3]]), BLUE, [0, 0, 0], [0, 0, 0], [1, 1, .75]).add(sph(.5), INK, [.04, 4.75, 0], [0, 0, -.15], [.88, 1.12, .95]).add(sph(.3), INK, [-.3, 5.25, -.2]).add(tor(.3, .07), WHITE, [-.3, 5.25, -.2], [.5, .5, 0])
    k.add(tube([[-.55, 3.7, 0], [-1.35, 4.1, .1], [-1.5, 5.1, .2], [-.75, 5.95, .2]], .15), INK).add(tube([[.55, 3.7, 0], [1.4, 3.35, .2], [2.3, 3.6, .3], [2.9, 4.2, .3]], .15), INK).add(sph(.2), WHITE, [-.7, 6, .2]).add(sph(.2), WHITE, [2.95, 4.25, .3])
    k.add(tube([[.15, 1, 0], [.1, 0, 0], [.1, -1.1, 0]], .19), INK).add(tube([[-.2, 1, .1], [-.7, .1, .35], [0, -.5, .35]], .18), INK).add(tor(.24, .09), WHITE, [.1, -.85, 0], [PI / 2, 0, 0]).add(box(.35, .18, .8), INK, [.1, -1.15, .18])
    return k.fit(6.8, [0, 0, -.05])
  },
  pottery(k) {
    const pr = t => .62 + 1.75 * Math.sin(Math.min(1, t * 1.12) * PI) ** 1.15 * (1 - t * .25) + (t > .86 ? (t - .86) * 4.2 : 0)
    const band = (a, b, c) => { const p = []; for (let i = 0; i <= 14; i++) { const t = a + (b - a) * i / 14; p.push([pr(t) || .62, t * 6]) } k.add(lathe(p), c) }
    band(0, .1, INK); band(.1, .3, RED); band(.3, .36, WHITE); band(.36, .5, BLUE); band(.5, .56, WHITE); band(.56, .84, RED); band(.84, 1, INK)
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, r = pr(.43); k.add(sph(.24), WHITE, [Math.cos(a) * r, 2.6, Math.sin(a) * r]) }
    for (const s of [-1, 1]) k.add(tube([[s * .9, 5.1, 0], [s * 2.1, 5.2, 0], [s * 2.5, 4.3, 0], [s * 1.9, 3.5, 0]], .2), INK)
    return k.fit(6.2, [.12, 0, 0])
  },
  photography(k) {
    k.add(box(6, 3.6, 1.8, .4), INK).add(box(6.06, 1, 1.86, .1), WHITE, [0, .8, 0]).add(box(2, .9, 1.4, .2), INK, [0, 2.1, 0])
    k.add(cyl(1.5, 1.6, 1.1), WHITE, [0, -.1, 1.3], [PI / 2, 0, 0]).add(cyl(1.2, 1.2, .2), BLUE, [0, -.1, 1.85], [PI / 2, 0, 0]).add(tor(1.4, .16), RED, [0, -.1, 1.88]).add(sph(.28), WHITE, [.42, .35, 2])
    k.add(cyl(.45, .45, .5), RED, [2.1, 2, 0]).add(box(.9, .5, .2, .05), RED, [-2.1, .85, 1]).add(cyl(.5, .5, .35), WHITE, [-2.1, 1.95, 0])
    return k.fit(6.2, [.08, -.12, 0])
  },
  film(k) {
    k.add(box(6, 3.9, .5, .1), INK, [0, -1, 0])
    for (const y of [.4, -1.2]) k.add(box(5.4, .14, .62, .02), WHITE, [0, y, 0])
    for (const x of [-.9, .9]) k.add(box(.14, 1.5, .62, .02), WHITE, [x, -2, 0])
    k.add(sph(.5), RED, [0, -.4, .25], [0, 0, 0], [1, 1, .5])
    const bar = (y, a, off) => { for (let i = 0; i < 6; i++) { const x = .5 + i; k.add(box(1, .85, .52, .03), i % 2 === off ? WHITE : INK, [-3 + Math.cos(a) * x - Math.sin(a) * .42, y + Math.sin(a) * x + Math.cos(a) * .42, 0], [0, 0, a]) } }
    bar(1, 0, 0); bar(1.95, .42, 1)
    return k.fit(6.4, [.04, -.2, .06])
  },
  writing(k) {
    const lift = x => .75 * Math.sin(x * PI * .9) * (1 - x * .45)
    for (const s of [-1, 1]) {
      const p = [[0, 0]]; for (let i = 0; i <= 14; i++) p.push([s * i / 14 * 3, .42 + lift(i / 14)]); p.push([s * 3, 0]); k.add(ext(poly(p), 4.3, 0), WHITE)
      k.add(box(3.25, .16, 4.7, .05), RED, [s * 1.62, -.1, 0])
      for (let r = 0; r < 6; r++) { const q = []; for (let i = 0; i <= 6; i++) { const x = .14 + i / 6 * (r === 5 ? .4 : .72), X = s > 0 ? x : 1 - x; q.push([s * X * 3, .52 + lift(X), -1.5 + r * .58]) } k.add(tube(q, .07), INK) }
    }
    const a = [0, .5, -.5]; k.add(cyl(.22, .22, 3.6, 6), BLUE, [1.9, 3, .5], a).add(cyl(.22, .02, .6, 6), INK, [.9, 1.15, .5], a).add(cyl(.23, .23, .4), RED, [2.85, 4.75, .5], a)
    return k.fit(6.4, [.62, 0, 0])
  },
  speech(k) {
    k.add(sph(1.5), WHITE, [0, 3, 0], [0, 0, 0], [1, 1.1, 1]).add(tor(1.54, .17), RED, [0, 3, 0], [PI / 2, 0, 0]).add(lathe([[0, -2.8], [.5, -2.8], [.6, -2.6], [.95, 1.3], [1.15, 1.6], [1.2, 1.9]]), INK).add(box(.42, .95, .3, .1), RED, [0, .4, .78], [-.09, 0, 0])
    k.add(tube([[0, -2.8, 0], [.1, -3.6, 0], [1.2, -3.9, .3], [2.2, -3.2, .2], [3, -3.6, 0]], .14), BLUE)
    return k.fit(6.6, [0, 0, -.42])
  },
  architecture(k) {
    const pr = t => [4 * Math.max(0, Math.cos(t * PI / 2)) ** .62, 6 * Math.sin(t * PI / 2)], pts = []; for (let i = 0; i <= 24; i++) pts.push(pr(i / 24)); pts[24][0] = 0
    k.add(lathe(pts), WHITE).add(cyl(4.35, 4.5, .5), INK, [0, .1, 0]).add(cyl(.5, .7, .6), RED, [0, 6.15, 0]).add(sph(.3), INK, [0, 6.7, 0]).add(box(1.3, 2, .7), INK, [0, 1.3, 3.75]).add(cyl(.65, .65, .7), INK, [0, 2.3, 3.72], [PI / 2, 0, 0])
    for (let i = 0; i < 66; i++) { const t = .03 + i / 66 * .9, [r, y] = pr(t), a = .75 + i / 66 * PI * 2.15; k.add(box(.5, .4, .9, .04), RED, [Math.cos(a) * (r + .18), y + .08, Math.sin(a) * (r + .18)], [0, -a + PI / 2, 0]) }
    return k.fit(6.6, [.1, 0, 0])
  },
  calligraphy(k, A) {
    for (const { shape } of A) k.add(ext(new THREE.Shape().fromJSON(shape), 130, 8), INK)
    k.fit(5.4); k.add(sph(.36), RED, [3.3, -2.2, 0])
    return k.fit(6)
  },
  origami(k) {
    const t = (pts, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); const n = g.attributes.normal; if (n.getY(0) < 0) for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; k.add(g, c) }
    for (const s of [-1, 1]) {
      t([[0, .4, 1], [0, .4, -1.1], [s * 2.2, 1.9, -.1]], RED); t([[0, .4, 1], [s * 2.2, 1.9, -.1], [s * 4, 1.5, .9]], WHITE); t([[0, .4, -1.1], [s * 2.2, 1.9, -.1], [s * 4, 1.5, .9]], RED)
      t([[0, .4, 1.2], [0, .4, -1.2], [s * .75, -.5, 0]], WHITE); t([[0, -1, 0], [s * .75, -.5, 0], [0, .4, 1.2]], RED); t([[0, -1, 0], [s * .75, -.5, 0], [0, .4, -1.2]], RED)
      t([[0, .4, 1], [s * .3, 0, 1.1], [0, 2.4, 2.9]], WHITE); t([[0, -.5, 1.1], [s * .3, 0, 1.1], [0, 2.4, 2.9]], WHITE); t([[0, 2.45, 2.8], [s * .16, 2.2, 2.8], [0, 1.7, 3.8]], INK)
      t([[0, .4, -1], [s * .3, 0, -1], [0, 2.6, -3.4]], WHITE); t([[0, -.5, -1], [s * .3, 0, -1], [0, 2.6, -3.4]], WHITE)
    }
    return k.fit(6.6, [.15, -.75, 0])
  },
  logo(k, A) {
    for (const { first, shape } of A) k.add(ext(new THREE.Shape().fromJSON(shape), 26, 1.5), first ? WHITE : INK, [0, 0, 0], [PI, 0, 0])
    return k.fit(6.4)
  },
}

export const FORMS = Object.entries({ painting: 'Painting', music: 'Music', theatre: 'Theatre', dance: 'Dance', writing: 'Writing', pottery: 'Pottery', photography: 'Photography', speech: 'Public speaking', film: 'Film', calligraphy: 'Calligraphy', architecture: 'Architecture', origami: 'Origami' }).map(([id, name]) => ({ id, name }))

// ---------- runs in the worker
export async function build(id, n, extra) {
  if (id === 'bubble') return scatter(new Kit().add(sph(2), extra.color, [0, 0, 0], [0, 0, 0], [1.22, 1, .95]).add(new THREE.ConeGeometry(.75, 2, 24), extra.color, [extra.side * 1.7, -1.75, 0], [0, 0, extra.side * (PI - .75)]).parts, n)
  return scatter(make[id](new Kit(), extra), n)
}

// ---------- runs on the page
let worker; const waiting = new Map(), cache = new Map()
function ask(key, id, n, extra) {
  if (!cache.has(key)) cache.set(key, new Promise((ok, no) => {
    waiting.set(key, [ok, no])
    if (!worker) { worker = new Worker(new URL('./forms.worker.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data: [k, f, e] }) => { const [y, x] = waiting.get(k); waiting.delete(k); if (f) y(f); else { cache.delete(k); x(new Error(e)) } } }
    worker.postMessage([key, id, n, extra])
  }))
  return cache.get(key)
}
/** the logo and the letter are SVG outlines, and only the page can read those */
const DOTS = id => id > 20 || (id >= 3 && id <= 10) || (id >= 13 && id <= 19)
const outline = file => fetch(`/brand/${file}.svg`).then(r => r.text()).then(s => new SVGLoader().parse(s).paths.flatMap(p => { const id = +(p.userData.node.id.split('_')[1] || 1); return DOTS(id) ? [] : p.toShapes().map(s => ({ first: id === 1, shape: s.toJSON() })) }))
const FILES = { logo: 'logo-3d', calligraphy: 'letter-a' }
export const form = async (id, n) => ask(id, id, n, FILES[id] && await (FILES[id + '!'] ||= outline(FILES[id])))
/** speech bubble for the debate floor */
export const bubble = (n, side, color) => ask('bubble' + side, 'bubble', n, { side, color })

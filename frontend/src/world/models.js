// Every model is built in code from simple solids. y = 0 is the page surface.
import * as THREE from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { Parts, box, cyl, sph, tor, lathe, tube, ext, sketchMaterial, artMaterial, newReveal } from './sketch.js'

const C = { ink: '#17152b', brown: '#733818', wood: '#c98243', dark: '#8a5127', gold: '#ffb238', white: '#ffffff', red: '#f4502f', pink: '#e8237f', blue: '#2f46e4', sky: '#1ba3ee', green: '#00a47c', lime: '#8fc31f', plum: '#7b45d6', brass: '#e9b13c', grey: '#a9b0c2', steel: '#dfe4ee' }
const PI = Math.PI
const poly = pts => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); return s }
const leg = (P, a, b, r, c) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q), m = A.add(B).multiplyScalar(.5); P.add(cyl(r, r, d.length(), 10), c, m.toArray(), [e.x, e.y, e.z]) }

export function buildLogo(svgText, reveals) {
  const { paths } = new SVGLoader().parse(svgText)
  const s = .0192, g = new THREE.Group(), icon = new Parts(), letters = [...Array(8)].map(() => new Parts()), base = new Parts()
  const slot = { 21: 0, 22: 1, 23: 2, 24: 2, 25: 3, 26: 3, 27: 4, 28: 5, 29: 6, 30: 7 }
  for (const p of paths) {
    const id = +(p.userData.node.id.split('_')[1] || 1), shapes = p.toShapes()
    for (const sh of shapes) {
      if (id >= 3 && id <= 10 || id >= 13 && id <= 19) continue // pin-prick joints, invisible at this scale
      const geo = ext(sh, id > 20 ? 34 : 30, 1.5, 8)
      const [to, col] = id <= 20 ? [icon, id === 1 ? C.gold : C.brown] : id <= 30 ? [letters[slot[id]], C.gold] : [base, C.gold]
      to.add(geo, col, [-347 * s, 711 * s + .5, 0], [PI, 0, 0], s)
    }
  }
  base.add(box(16, .9, 3.4, .25), C.brown, [0, .1, 0]).add(box(14.6, .5, 2.6, .2), '#9c5a2c', [0, .7, 0])
  const on = newReveal(); reveals.icon = on
  g.add(base.build(sketchMaterial(on)))
  const i = icon.build(sketchMaterial(on)); g.add(i)
  g.letters = letters.map((p, k) => { const m = p.build(sketchMaterial(reveals.letters[k])); g.add(m); return m })
  return g
}

export function canvasFrame(P, w, h, y, z, tilt) {
  P.add(box(w + .34, h + .34, .24, .05), C.dark, [0, y, z], [tilt, 0, 0])
}

export const build = {
  gallery(mat, rv, { artTex }) {
    const g = new THREE.Group(), P = new Parts()
    leg(P, [-2.5, 0, 1], [-.5, 8, -.7], .15, C.wood); leg(P, [2.5, 0, 1], [.5, 8, -.7], .15, C.wood); leg(P, [0, 0, -3], [0, 7.6, -.7], .15, C.wood)
    P.add(box(5.4, .28, .9, .08), C.dark, [0, 1.9, .85]).add(box(.5, .5, .5, .08), C.dark, [0, 7.2, -.35])
    canvasFrame(P, 3.7, 4.9, 4.55, .42, -.2)
    // palette with paint
    const s = new THREE.Shape(); s.moveTo(0, -1.3); s.bezierCurveTo(2, -1.7, 2.5, .8, .9, 1.4); s.bezierCurveTo(-.4, 1.9, -2.4, 1.2, -2.2, -.2); s.bezierCurveTo(-2.1, -1, -1.2, -.4, -.8, -.7); s.bezierCurveTo(-.5, -.95, -.6, -1.2, 0, -1.3)
    const h = new THREE.Path(); h.absarc(1, -.55, .3, 0, PI * 2); s.holes.push(h)
    P.add(ext(s, .16), '#d9995a', [4.1, 1.15, 1.2], [-1.05, .2, -.2])
    ;[[C.red, -1.4, .35], [C.gold, -.6, .9], [C.sky, .3, .8], [C.lime, 1.1, .5], [C.pink, -.4, -.1]].forEach(([c, x, y]) => {
      const v = new THREE.Vector3(x, y, .16).applyEuler(new THREE.Euler(-1.05, .2, -.2)); P.add(sph(.3, 12, 8), c, [4.1 + v.x, 1.15 + v.y, 1.2 + v.z], [-1.05, 0, 0], [1, 1, .6]) })
    // tubes
    ;[[C.sky, -4, 1.6, .5], [C.red, -3.9, 2.9, -.3], [C.lime, -4.9, .6, .9]].forEach(([c, x, z, r]) => P.add(cyl(.36, .42, 1.5, 16), c, [x, .42, z], [0, r, PI / 2]).add(cyl(.16, .16, .35, 10), C.ink, [x + Math.cos(r) * .9, .42, z - Math.sin(r) * .9], [0, r, PI / 2]))
    g.add(P.build(mat))
    const art = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 4.9), artMaterial(artTex, rv)); art.position.set(0, 4.55 + .03, .42 + .13); art.rotation.x = -.2; g.add(art)
    g.art = art
    return g
  },

  words(mat) {
    const g = new THREE.Group(), P = new Parts(), K = new Parts()
    P.add(ext(poly([[-3, 0], [3, 0], [3, 1], [.2, 2], [-.6, 3], [-3, 3]]), 6.6, .18), '#2fc9b4', [0, .2, 0], [0, -PI / 2, 0])
    for (const x of [-2.9, 2.9]) for (const z of [-2.5, 2.5]) P.add(cyl(.3, .34, .34, 12), C.ink, [x, .12, z])
    for (let r = 0; r < 4; r++) for (let k = 0; k < 10; k++) P.add(cyl(.23, .23, .26, 14), r === 3 && k > 1 && k < 8 ? C.red : C.white, [-2.55 + k * .56 + r * .08, 2.42 - r * .207, .55 + r * .58], [.34, 0, 0])
    P.add(box(3.4, .2, .4, .08), C.white, [0, 1.5, 2.86], [.34, 0, 0])
    P.add(box(4.6, .5, 1.3, .15), '#17907f', [0, 3.35, -.9])
    P.add(lathe([[0, 0], [1.2, 0], [1.2, .12], [.2, .12], [0, .1]], 24), C.ink, [0, 3.1, -.55], [1.1, 0, 0], [1.2, 1, 1])
    K.add(cyl(.5, .5, 6.8, 20), C.ink, [0, 3.85, -1.9], [0, 0, PI / 2]).add(cyl(.62, .62, .5, 16), C.grey, [-3.75, 3.85, -1.9], [0, 0, PI / 2]).add(cyl(.62, .62, .5, 16), C.grey, [3.75, 3.85, -1.9], [0, 0, PI / 2])
    const sh = new THREE.PlaneGeometry(4.6, 4.2, 1, 12), q = sh.attributes.position
    for (let i = 0; i < q.count; i++) { const y = q.getY(i) + 2.1; q.setZ(i, -.35 * Math.sin(y * .75) - y * .16) } sh.computeVertexNormals()
    const back = sh.clone().scale(-1, 1, 1); back.computeVertexNormals(); const idx = back.index.array; for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; back.computeVertexNormals()
    K.add(box(4.6, 3.4, .07, .02), C.white, [0, 5.7, -2.35], [-.2, 0, 0])
    for (let i = 0; i < 5; i++) K.add(box(i === 4 ? 1.8 : 3.5, .13, .06, 0), C.ink, [i === 4 ? -.85 : 0, 6.7 - i * .46, -2.48 + i * .093], [-.2, 0, 0])
    leg(K, [-3.5, 4, -1.5], [-4.1, 4.8, -.6], .09, C.grey)
    g.add(P.build(mat)); g.carriage = K.build(mat); g.add(g.carriage)
    return g
  },

  faq(mat, rv, { font }) {
    const g = new THREE.Group(), P = new Parts()
    const bk = (w, h, d, c, y, r, x = 0, z = 0) => {
      const off = (a, b) => [x + a * Math.cos(r) + b * Math.sin(r), z - a * Math.sin(r) + b * Math.cos(r)]
      P.add(box(w - .1, h - .26, d - .34, .02), C.white, [x, y + h / 2, z], [0, r, 0])
      for (const t of [.07, h - .07]) P.add(box(w, .15, d, .05), c, [x, y + t, z], [0, r, 0])
      const [sx, sz] = off(0, -d / 2 + .05); P.add(box(w, h, .18, .08), c, [sx, y + h / 2, sz], [0, r, 0])
      const [fx, fz] = off(w * .34, d / 2 - .16); P.add(box(.2, h * .9, .05, 0), C.gold, [fx, y + h / 2, fz], [0, r, 0])
    }
    bk(6.4, 1.1, 4.6, C.sky, 0, .1); bk(5.8, .9, 4.2, C.gold, 1.1, -.14); bk(5.4, 1.2, 4, C.plum, 2, .2); bk(4.6, .8, 3.5, C.red, 3.2, -.05)
    const q = ext(font.generateShapes('?', 3.6), .7, .08); q.computeBoundingBox(); q.translate(-(q.boundingBox.max.x + q.boundingBox.min.x) / 2, -q.boundingBox.min.y, 0)
    P.add(q, C.gold, [0, 4.02, .2], [0, .12, 0])
    // open reading copy and spectacles
    P.add(box(1.8, .16, 2.5, .05), C.white, [4.5, .25, 1.9], [0, .2, .12]).add(box(1.8, .16, 2.5, .05), C.white, [6.2, .25, 1.55], [0, .2, -.12])
    P.add(tor(.55, .07, PI * 2, 20), C.ink, [-3.8, .18, 3.2], [PI / 2, 0, .2]).add(tor(.55, .07, PI * 2, 20), C.ink, [-2.5, .18, 3.4], [PI / 2, 0, .2]); leg(P, [-3.3, .2, 3.25], [-3, .2, 3.3], .06, C.ink)
    g.add(P.build(mat)); return g
  },

  sahitya(mat, rv, { fontHi }) {
    const g = new THREE.Group(), P = new Parts()
    for (const x of [-2.9, 2.9]) P.add(cyl(.17, .22, 8.6, 12), C.dark, [x, 4.3, 0]).add(box(.7, .35, 2.4, .12), C.brown, [x, .18, 0]).add(sph(.32, 14, 10), C.gold, [x, 8.75, 0])
    P.add(cyl(.24, .24, 6.6, 14), C.dark, [0, 8, 0], [0, 0, PI / 2]).add(cyl(.28, .28, 5.6, 14), C.brown, [0, 1.35, .12], [0, 0, PI / 2])
    P.add(box(4.8, 6.6, .12, .02), C.gold, [0, 4.7, .05]).add(box(3.9, 5.2, .16, .02), C.white, [0, 4.7, .08])
    const a = ext(fontHi.generateShapes('अ', 3.5), .32, .04); a.computeBoundingBox(); const b = a.boundingBox
    P.add(a.translate(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, 0), C.ink, [0, 4.75, .32])
    // reed pen resting in a pot
    P.add(lathe([[0, 0], [.8, 0], [1, .5], [.7, 1.1], [.75, 1.3], [.55, 1.3], [.5, 1]], 22), C.sky, [3.9, 0, 2.4])
    leg(P, [3.8, .6, 2.4], [5, 4, 1.9], .13, C.wood); leg(P, [4, .6, 2.3], [3.4, 3.8, 1.7], .12, C.gold)
    g.add(P.build(mat)); return g
  },

  contact(mat) {
    const g = new THREE.Group(), P = new Parts()
    P.add(lathe([[0, 0], [2.1, 0], [2.4, .3], [2.4, 1.6], [2, 2.3], [1.05, 2.6], [1, 3.1], [1.25, 3.2], [1.25, 3.5], [.8, 3.5], [.8, 2.7], [0, 2.6]], 40), '#a9dcff').add(cyl(.8, .8, .05, 24), C.ink, [0, 3.3, 0])
    P.add(box(2.3, 1.2, .1, .03), C.white, [0, 1.1, 2.38]).add(box(1.6, .12, .06, 0), C.ink, [0, 1.3, 2.46]).add(box(1.1, .12, .06, 0), C.ink, [-.2, .95, 2.46])
    const f = new THREE.Shape(); f.moveTo(0, 0); f.bezierCurveTo(1.3, 1.6, 1.7, 4, .5, 7); f.bezierCurveTo(-.6, 6, -1.4, 4, -.9, 2.4); f.lineTo(-.45, 2.5); f.lineTo(-.7, 1.8); f.bezierCurveTo(-.5, 1.1, -.2, .5, 0, 0)
    P.add(ext(f, .07, .03), C.gold, [.8, 4.1, 0], [0, 0, -.42]).add(tube([[-.2, 1.8, 0], [.6, 3.6, 0], [1.9, 6.6, 0], [3.8, 10.4, 0]], .09), C.white, [0, 0, .02])
    // letter
    P.add(box(4.4, .14, 2.9, .04), C.white, [5, .12, 2.3], [0, .25, 0])
    P.add(ext(poly([[-2.15, 1.4], [2.15, 1.4], [0, -.3]]), .06, .02), '#dfe3ea', [5, .24, 2.3], [-PI / 2, 0, .25]).add(cyl(.42, .46, .16, 18), C.red, [4.96, .36, 2.35])
    g.add(P.build(mat)); return g
  },

  team(mat) {
    const g = new THREE.Group(), P = new Parts(), s = '#e6dcf7'
    P.add(box(4.6, .5, 4.6, .1), C.gold, [0, .25, 0]).add(lathe([[0, 0], [1.9, 0], [1.9, .3], [1.5, .55], [1.45, 2.6], [1.8, 2.9], [1.8, 3.2], [0, 3.2]], 20), C.white, [0, .5, 0]).add(box(4, .4, 4, .1), C.gold, [0, 3.9, 0])
    P.add(lathe([[0, 0], [1.1, 0], [1, .4], [1.5, .9], [2.1, 1.6], [1.9, 2.2], [.75, 2.6], [.62, 3.4], [0, 3.5]], 32), s, [0, 4.1, 0], [0, 0, 0], [1, 1, .66])
    P.add(sph(1.12, 28, 20), s, [0, 8.1, .12], [0, 0, 0], [.86, 1.12, .95]).add(sph(.62, 18, 12), s, [0, 7.25, .5], [0, 0, 0], [.85, .7, .8])
    P.add(new THREE.ConeGeometry(.2, .62, 4), s, [0, 8, 1.16], [.18, PI / 4, 0]).add(sph(.2, 10, 8), s, [-.95, 7.95, .1], [0, 0, 0], [.5, 1.2, .8]).add(sph(.2, 10, 8), s, [.95, 7.95, .1], [0, 0, 0], [.5, 1.2, .8])
    for (const x of [-.4, .4]) P.add(box(.5, .12, .22, .05), C.plum, [x, 8.45, 1.02], [0, x * .7, x * -.3]).add(sph(.13, 10, 8), C.ink, [x, 8.16, 1.03])
    P.add(box(.5, .1, .16, .04), C.pink, [0, 7.42, 1.0])
    const hair = [[0, 9.25, -.1, .7], [-.6, 9.05, .1, .55], [.6, 9.05, .1, .55], [-.95, 8.6, -.2, .5], [.95, 8.6, -.2, .5], [0, 8.8, -.75, .85], [-.5, 8.3, -.85, .65], [.5, 8.3, -.85, .65], [0, 9.75, -.7, .6], [.28, 9.2, .5, .42], [-.3, 9.22, .5, .42]]
    hair.forEach(([x, y, z, r]) => P.add(sph(r, 14, 10), C.red, [x, y, z]))
    // mallet, chisel and chips
    leg(P, [2.6, .25, 3.2], [5, .25, 2.4], .14, C.wood); P.add(cyl(.5, .5, 1.1, 16), C.dark, [5, .5, 2.4], [PI / 2, 0, .3]); leg(P, [-4, .2, 3], [-2.6, .2, 3.6], .13, C.grey)
    ;[[-3.2, 1.8], [-3.7, .9], [3.3, 1.2], [3.8, .2]].forEach(([x, z], i) => P.add(new THREE.DodecahedronGeometry(.3 + i * .05), s, [x, .22, z], [i, i, 0]))
    g.add(P.build(mat)); return g
  },

  events(mat) {
    const g = new THREE.Group(), P = new Parts()
    P.add(cyl(6.8, 7, .9, 48), C.wood, [0, .45, 0]).add(cyl(6.3, 6.3, .12, 48), '#e2a35f', [0, .93, 0])
    for (const x of [-1, 0, 1]) P.add(box(2, .45, 1, .08), C.dark, [x * 2, .22, 7])
    const wave = (w, n, a) => { const s = new THREE.Shape(); const N = n * 8; s.moveTo(-w / 2, 0); for (let i = 0; i <= N; i++) s.lineTo(-w / 2 + w * i / N, Math.sin(i / 8 * PI * 2) * a + .3); s.lineTo(w / 2, -.35); s.lineTo(-w / 2, -.35); return s }
    P.add(ext(wave(10.4, 9, .22), 7.4, 0), '#c32517', [0, 4.65, -3.9], [PI / 2, 0, 0])
    for (const x of [-1, 1]) P.add(ext(wave(2.3, 3, .25), 7.6, 0), C.red, [x * 5.1, 4.7, -2.6], [PI / 2, 0, 0]).add(box(.6, 9.2, .6, .1), C.gold, [x * 6.5, 4.8, -2.9])
    P.add(box(14.4, 1, .9, .15), C.gold, [0, 9, -2.8]); for (let i = 0; i < 7; i++) P.add(cyl(.95, .95, .3, 24), i % 2 ? C.red : '#c32517', [-5.4 + i * 1.8, 8.5, -2.4], [PI / 2, 0, 0])
    // masks
    const mask = (sad, c, x) => {
      const s = new THREE.Shape(); s.moveTo(-1.1, 1); s.quadraticCurveTo(0, 1.35, 1.1, 1); s.bezierCurveTo(1.3, -.2, .8, -1.2, 0, -1.6); s.bezierCurveTo(-.8, -1.2, -1.3, -.2, -1.1, 1)
      for (const e of [-.5, .5]) { const h = new THREE.Path(); h.absellipse(e, .35, .34, .25, 0, PI * 2, false, e * (sad ? -.8 : .5)); s.holes.push(h) }
      const m = new THREE.Path(), k = sad ? -1 : 1; m.moveTo(-.55, -.35 - (sad ? .45 : 0)); m.quadraticCurveTo(0, -.6 * k - (sad ? .9 : 0) + (sad ? .05 : -.45), .55, -.35 - (sad ? .45 : 0)); m.quadraticCurveTo(0, (sad ? -.62 : -.5), -.55, -.35 - (sad ? .45 : 0)); s.holes.push(m)
      P.add(ext(s, .25, .06), c, [x, 5.7, -2.2], [0, x * -.06, x * -.06], 1.25)
    }
    mask(false, C.gold, -2.1); mask(true, C.sky, 2.1)
    // microphone
    P.add(cyl(.9, 1, .18, 24), C.ink, [0, 1.05, 2.4]).add(cyl(.09, .09, 4, 10), C.grey, [0, 3, 2.4]).add(cyl(.2, .3, .9, 16), C.ink, [0, 5.2, 2.45], [.35, 0, 0]).add(sph(.48, 18, 14), C.grey, [0, 5.8, 2.66]).add(tor(.48, .06, PI * 2, 20), C.ink, [0, 5.8, 2.66], [PI / 2 + .35, 0, 0])
    for (const x of [-5, 5]) P.add(box(1.3, 1.7, 1.2, .12), C.ink, [x, 1.8, .6], [0, x * -.07, 0]).add(cyl(.42, .42, .1, 20), C.grey, [x * .985, 1.7, 1.22], [PI / 2, 0, x * .07])
    g.add(P.build(mat)); return g
  },

  piano(mat) {
    const g = new THREE.Group(), B = new Parts(); g.keys = []
    B.add(box(15.4, .5, .7, .1), C.ink, [0, .3, -2.85])
    for (let i = 0; i < 14; i++) {
      const k = new Parts().add(box(.98, .3, 5, .06), C.white, [0, .16, 0]).build(mat); k.position.x = (i - 6.5) * 1.05; g.add(k); g.keys.push(k)
      if (![2, 6].includes(i % 7) && i < 13) B.add(box(.58, .3, 3, .06), C.ink, [(i - 6) * 1.05, .42, -1])
    }
    g.add(B.build(mat)); return g
  },
  tabla(mat) {
    const g = new THREE.Group(); g.drums = []
    for (const [x, pr, c, r] of [[-1.5, [[0, 0], [.9, 0], [1.55, .8], [1.6, 1.5], [1.35, 2.1]], C.brass, 1.35], [1.6, [[0, 0], [1.1, 0], [1.25, .6], [1.05, 2.5]], C.brown, 1.05]]) {
      const h = pr.at(-1)[1], P = new Parts().add(lathe([...pr, [0, h]], 32), c).add(cyl(r, r, .16, 32), C.white, [0, h + .05, 0]).add(cyl(r * .46, r * .46, .06, 24), C.ink, [0, h + .16, 0]).add(tor(r, .12, PI * 2, 32), C.red, [0, h, 0], [PI / 2, 0, 0])
      for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; P.add(box(.1, h * .55, .1, 0), C.gold, [Math.cos(a) * r * 1.07, h * .68, Math.sin(a) * r * 1.07], [0, -a, 0]) }
      const d = P.build(mat); d.position.x = x; g.add(d); g.drums.push(d)
    }
    return g
  },
  gramophone(mat) {
    const g = new THREE.Group(), P = new Parts()
    P.add(box(3.8, 1.5, 3.8, .16), C.brown, [0, .85, 0]).add(box(4.2, .28, 4.2, .1), C.dark, [0, .14, 0]).add(box(2, .5, .08, .02), C.gold, [0, .85, 1.94])
    const hp = [-.9, 2.7, -1.3], hr = [.62, 0, .34]
    P.add(lathe([[.16, 0], [.3, 1], [.6, 2], [1.3, 2.9], [2.5, 3.5], [2.42, 3.6], [2.2, 3.5]], 12), C.brass, hp, hr).add(lathe([[2.3, 3.53], [1.25, 3.02], [.62, 2.3]], 12), '#c4643a', hp, hr).add(lathe([[.7, 2.4], [.3, 1.6], [0, 1.4]], 12), C.ink, hp, hr)
    P.add(tube([[-.6, 3, -1.2], [-1, 2.4, -1.7], [-1.3, 2.6, -.8], [-.9, 2.1, .2], [-.5, 1.85, .5]], .13), C.brass); leg(P, [1.9, .9, 0], [2.6, .9, 0], .09, C.grey); leg(P, [2.6, .9, 0], [2.6, 1.5, .3], .1, C.ink)
    g.add(P.build(mat))
    const d = new Parts().add(cyl(1.6, 1.6, .12, 40), C.ink).add(cyl(.55, .55, .15, 24), C.red).add(box(.3, .02, .9, 0), C.grey, [0, .07, 1.05]); g.disc = d.build(mat); g.disc.position.set(.1, 1.72, .15); g.add(g.disc)
    return g
  },
  pottery(mat) {
    const g = new THREE.Group(), P = new Parts()
    P.add(cyl(1.9, 2.1, .4, 32), C.dark, [0, .2, 0]).add(cyl(.5, .7, 1.3, 20), C.wood, [0, 1, 0]).add(box(1.2, .5, 1.2, .1), '#c4643a', [3, .28, .8], [0, .5, 0])
    g.add(P.build(mat)); g.wheel = new THREE.Group(); g.wheel.position.y = 1.7; g.add(g.wheel)
    g.wheel.add(new Parts().add(cyl(1.7, 1.7, .24, 32), C.grey).add(box(.35, .06, .8, 0), C.ink, [1.1, .13, 0]).build(mat))
    const pots = [[.9, 1.1, 1.15, .7, .55, .85], [.7, .9, 1.3, 1.3, .6, .5], [.5, 1.2, .8, .5, .45, .9], [1.1, 1.3, 1.4, 1.5, 1.6, 1.7], [.8, .6, .9, 1.25, .9, .45]]
    const geo = r => { const c = new THREE.SplineCurve([[0, 0], ...r.map((v, i) => [v, .06 + i * .5])].map(p => new THREE.Vector2(...p))).getPoints(26).map(p => [Math.max(0, p.x), Math.max(0, p.y)]); const t = c.at(-1); return new Parts().add(lathe([...c, [t[0] - .14, t[1]], [t[0] * .7, t[1] - .5], [0, .5]], 30), '#d8703f').add(tor(r[2] + .02, .06, PI * 2, 30), C.gold, [0, 1.06, 0], [PI / 2, 0, 0]).geometry() }
    g.pot = new THREE.Group(); const b = new Parts().add(box(1, 1, 1), C.red).build(mat); g.pot = b; b.position.y = .12; g.wheel.add(b)
    let cur = pots[0]; const set = r => { b.body.geometry.dispose(); b.body.geometry = b.line.geometry = geo(r) }; set(cur)
    let n = 0, from = cur, to = cur, t = 1
    g.reshape = () => { from = cur; to = pots[++n % pots.length]; t = 0 }
    g.tick = dt => { if (t < 1) { t = Math.min(1, t + dt * 1.3); const e = t * t * (3 - 2 * t); cur = from.map((v, i) => v + (to[i] - v) * e); set(cur) } }
    return g
  },
  camera(mat) {
    const g = new THREE.Group(), P = new Parts()
    leg(P, [0, 4.4, 0], [-1.7, 0, 1.2], .12, C.ink); leg(P, [0, 4.4, 0], [1.7, 0, 1.2], .12, C.ink); leg(P, [0, 4.4, 0], [0, 0, -1.9], .12, C.ink)
    P.add(box(3.3, 2.1, 1.3, .2), C.sky, [0, 5.5, 0]).add(box(3.36, .7, 1.34, .1), C.ink, [0, 5.5, 0]).add(cyl(.8, .86, .9, 28), C.ink, [0, 5.4, 1], [PI / 2, 0, 0]).add(cyl(.6, .6, .1, 28), C.plum, [0, 5.4, 1.48], [PI / 2, 0, 0]).add(sph(.18, 10, 8), C.white, [.22, 5.65, 1.5]).add(box(1.1, .5, .8, .1), C.sky, [0, 6.7, 0]).add(cyl(.22, .22, .25, 14), C.red, [1.15, 6.65, 0]).add(box(.6, .35, .1, .03), C.gold, [1.15, 6.1, .68])
    g.add(P.build(mat)); return g
  },
  film(mat) {
    const g = new THREE.Group(), P = new Parts()
    P.add(box(3.6, 2.4, .35, .06), C.ink, [-.4, 1.3, .7], [-.12, 0, 0]); for (let i = 0; i < 3; i++) P.add(box(3, .07, .05, 0), C.white, [-.4, .7 + i * .55, .99 - i * .066], [-.12, 0, 0])
    const bar = new Parts().add(box(3.6, .5, .35, .05), C.ink, [1.8, .25, 0]); for (let i = 0; i < 4; i++) bar.add(box(.45, .46, .39, 0), C.white, [.5 + i * .9, .25, 0], [0, 0, 0])
    g.bar = bar.build(mat); g.bar.position.set(-2.2, 2.52, .55); g.add(g.bar)
    const s = new THREE.Shape(); s.absarc(0, 0, 1.75, 0, PI * 2); for (let i = 0; i < 5; i++) { const h = new THREE.Path(), a = i / 5 * 2 * PI; h.absarc(Math.cos(a) * 1.02, Math.sin(a) * 1.02, .42, 0, PI * 2); s.holes.push(h) }
    g.reel = new Parts().add(ext(s, .12, .03), C.grey, [0, 0, .32]).add(ext(s, .12, .03), C.grey, [0, 0, -.32]).add(cyl(1.35, 1.35, .5, 30), C.ink, [0, 0, 0], [PI / 2, 0, 0]).build(mat); g.reel.position.set(.9, 1.8, -.9); g.reel.rotation.y = .25; g.add(g.reel)
    P.add(tube([[.9, .12, -.9], [2.4, .12, .2], [2, .12, 1.8], [3.4, .12, 2.6]], .1), C.ink)
    g.add(P.build(mat)); return g
  },
  dance(mat) {
    const g = new THREE.Group(), P = new Parts(); g.bells = new THREE.Group(); g.add(g.bells)
    for (const [y, r] of [[.5, 1.5], [1.1, 1.42], [1.7, 1.34]]) { P.add(tor(r, .2, PI * 2, 36), C.red, [0, y, 0], [PI / 2, 0, 0]); for (let i = 0; i < 14; i++) { const a = (i + y * .8) / 14 * 2 * PI; P.add(sph(.27, 10, 8), C.brass, [Math.cos(a) * (r + .3), y, Math.sin(a) * (r + .3)]) } }
    g.bells.add(P.build(mat))
    const pts = []; for (let i = 0; i < 26; i++) { const a = i * .55, r = .5 + Math.sin(i / 25 * PI) * .75; pts.push([Math.cos(a) * r, 1.4 + i * .17, Math.sin(a) * r]) }
    g.ribbon = new Parts().add(tube(pts, .13, 120), C.pink).add(sph(.25, 12, 8), C.gold, pts.at(-1)).build(mat); g.add(g.ribbon); return g
  },
  golghar(mat) {
    const g = new THREE.Group(), P = new Parts(), prof = t => [4 * Math.cos(t * PI / 2) ** .62, 6.6 * Math.sin(t * PI / 2)], pts = []
    for (let i = 0; i <= 20; i++) pts.push(prof(i / 20)); pts[20][0] = 0
    P.add(lathe(pts, 44), '#fff1d6').add(cyl(4.3, 4.45, .4, 44), C.gold, [0, .2, 0]).add(cyl(.55, .7, .5, 16), C.gold, [0, 6.75, 0]).add(sph(.28, 12, 8), C.red, [0, 7.2, 0])
    P.add(box(1.3, 2.1, .5, .1), C.brown, [0, 1.2, 3.75]).add(cyl(.65, .65, .5, 24), C.brown, [0, 2.25, 3.72], [PI / 2, 0, 0])
    g.path = []
    const N = 58; for (let i = 0; i < N; i++) { const t = .03 + i / N * .9, [r, y] = prof(t), a = .75 + i / N * PI * 2.15; P.add(box(.34, .3, .95, .04), C.red, [Math.cos(a) * (r + .18), y + .05, Math.sin(a) * (r + .18)], [0, -a + PI / 2, 0]); g.path.push(new THREE.Vector3(Math.cos(a) * (r + .3), y + .2, Math.sin(a) * (r + .3))) }
    g.path.push(new THREE.Vector3(0, 7.5, 0)); g.add(P.build(mat)); return g
  },
  crane(mat, c) {
    const g = new THREE.Group(), tri = (a, b, c2) => ext(poly([a, b, c2]), .05, .015, 1)
    g.add(new Parts().add(new THREE.OctahedronGeometry(.5), c, [0, 0, 0], [0, 0, 0], [.55, .6, 1.3]).add(tri([0, 0], [1.1, .95], [.5, -.25]), c, [0, 0, .3], [0, -PI / 2, 0]).add(tri([0, -.1], [1.15, 1], [.35, .25]), c, [0, 0, -.2], [0, PI / 2, 0]).add(tri([0, 0], [.5, -.12], [0, .22]), C.gold, [0, 1, 1.36], [0, -PI / 2, 0]).build(mat))
    g.wings = [-1, 1].map(s => { const w = new Parts().add(ext(poly([[0, -.85], [s * 1.8, .15], [0, .6]]), .05, .015, 1), c, [0, 0, 0], [-PI / 2, 0, 0]).build(mat); w.position.y = .15; g.add(w); w.side = s; return w })
    return g
  },
  block(mat, font, ch, c) {
    const P = new Parts().add(box(1.9, 1.9, 1.9, .16), c), on = C.ink
    const q = ext(font.generateShapes(ch, 1.25), .06, .01, 6); q.computeBoundingBox(); const b = q.boundingBox; q.translate(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, 0)
    for (const r of [0, PI / 2, PI, -PI / 2]) P.add(q, on, [Math.sin(r) * .96, 0, Math.cos(r) * .96], [0, r, 0]); P.add(q, on, [0, .96, 0], [-PI / 2, 0, 0])
    return P.build(mat)
  },
  /** things lying on the desk around the book */
  desk(mat) {
    const g = new THREE.Group(), P = new Parts()
    const pencil = (x, z, r, c, L = 26) => { const d = (k) => [x + Math.cos(r) * k, -1.7, z - Math.sin(r) * k], R = [0, r, -PI / 2]; P.add(cyl(1.2, 1.2, L, 6), c, d(0), R).add(cyl(.3, 1.2, 3, 6), '#f0c48e', d(L / 2 + 1.5), R).add(cyl(.02, .3, .8, 6), C.ink, d(L / 2 + 3.4), R).add(cyl(1.24, 1.24, 1.2, 12), C.grey, d(-L / 2 - .5), R).add(cyl(1.15, 1.15, 1.4, 12), C.pink, d(-L / 2 - 1.7), R) }
    pencil(-22, -41, .08, C.red); pencil(22, 40, -.06, C.blue, 30); pencil(61, 4, 1.5, C.green, 28)
    P.add(box(8, 3, 5, .5), C.white, [-12, -1.4, 40], [0, .3, 0]).add(box(5, 3.1, 5.1, .2), C.blue, [-13.6, -1.4, 40.5], [0, .3, 0])
    // the espresso
    P.add(cyl(9, 7, .7, 48), C.white, [-65, -2.4, -12]).add(lathe([[0, 0], [3, 0], [5.4, 2.6], [6, 6], [5.6, 6], [5, 2.8]], 44), C.white, [-65, -2.1, -12]).add(cyl(5.6, 5.4, .2, 40), C.brown, [-65, 2.9, -12]).add(tor(2, .5, PI * 2, 24), C.white, [-58.6, 1, -12])
    P.add(box(7, 2.2, 4, .5), C.sky, [62, -1.7, -26], [0, .5, 0]).add(cyl(2, 2, 1, 32), C.pink, [-58, -2.3, 18]).add(cyl(2, 2, 1, 32), C.lime, [-62, -2.3, 22]).add(cyl(2, 2, 1, 32), C.red, [-57, -2.3, 25])
    g.add(P.build(mat)); return g
  },
  blot(mat) {
    const g = new THREE.Group(); g.inner = new THREE.Group(); g.add(g.inner)
    const pr = []; for (let i = 0; i <= 22; i++) { const t = i / 22 * PI, k = t / PI; pr.push([Math.sin(t) * .92 * (1 - k ** 3 * .62), -Math.cos(t) * .8 + k ** 4 * .75]) } pr[0][0] = pr[22][0] = 0
    g.body = new Parts().add(lathe(pr, 32), C.white).build(mat); g.inner.add(g.body)
    const E = new Parts(); for (const x of [-.3, .3]) E.add(sph(.25, 14, 10), C.white, [x, .14, .72], [0, 0, 0], [.85, 1.1, .6]).add(sph(.12, 10, 8), C.ink, [x, .14, .88], [0, 0, 0], [.9, 1.2, .5])
    const on = newReveal(); on.uReveal.value = 999; g.eyes = E.build(sketchMaterial(on)); g.inner.add(g.eyes); return g
  },
}
export { C }

// The open sketchbook: printed ink layer, GPU paint layer, and the page mesh that shows both.
import * as THREE from 'three'
import { NOISE, Parts, box, sketchMaterial, newReveal } from './sketch.js'
import { SECTIONS, TOYS } from '../places.js'

export const W = 100, D = 64
export const height = x => -1.7 * Math.exp(-(x * x) / 14)
const MAX = 220

export class Page {
  constructor(renderer, small) {
    this.renderer = renderer
    this.group = new THREE.Group()
    this.rw = small ? 1280 : 2048
    this.rh = Math.round(this.rw * D / W)
    this.rt = new THREE.WebGLRenderTarget(this.rw, this.rh, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
    this.rt.texture.anisotropy = 4
    this.cells = new Uint8Array(W * D); this.covered = 0
    this.#brush()
    this.inkCanvas = this.#print(small ? 2048 : 4096)
    const ink = new THREE.CanvasTexture(this.inkCanvas)
    ink.anisotropy = renderer.capabilities.getMaxAnisotropy()
    this.#mesh(ink)
  }

  #brush() {
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
    this.aPos = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4)
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3)
    g.setAttribute('aPos', this.aPos); g.setAttribute('aCol', this.aCol)
    const m = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 aPos;attribute vec3 aCol;varying vec2 q;varying vec3 c;varying float s;
      void main(){q=position.xy;c=aCol;s=aPos.w;gl_Position=projectionMatrix*viewMatrix*vec4(aPos.xy+position.xy*aPos.z*1.5,0.,1.);}`,
      fragmentShader: `varying vec2 q;varying vec3 c;varying float s;${NOISE}
      void main(){vec2 p=q*1.5;float a=atan(p.y,p.x);
      float w=vnoise(vec3(cos(a)*1.6,sin(a)*1.6,s))*.5+vnoise(vec3(cos(a)*5.,sin(a)*5.,s+9.))*.16;
      float d=length(p)/(.72+w);float al=1.-smoothstep(.72,1.,d);gl_FragColor=vec4(c*al,al);}`,
    })
    this.stamps = new THREE.Mesh(g, m); this.stamps.frustumCulled = false
    this.bScene = new THREE.Scene(); this.bScene.add(this.stamps)
    this.bCam = new THREE.OrthographicCamera(-W / 2, W / 2, D / 2, -D / 2, -1, 1)
    this.queue = []
    const r = this.renderer, c = r.getClearColor(new THREE.Color()), al = r.getClearAlpha()
    r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); r.setRenderTarget(null); r.setClearColor(c, al)
  }

  stamp(x, z, r, color) {
    this.queue.push([x, z, r, color])
    const r2 = r * .9
    for (let i = Math.max(0, Math.floor(x - r2 + W / 2)); i <= Math.min(W - 1, x + r2 + W / 2); i++)
      for (let j = Math.max(0, Math.floor(z - r2 + D / 2)); j <= Math.min(D - 1, z + r2 + D / 2); j++)
        if (!this.cells[j * W + i] && (i + .5 - W / 2 - x) ** 2 + (j + .5 - D / 2 - z) ** 2 < r2 * r2) { this.cells[j * W + i] = 1; this.covered++ }
  }
  splat(x, z, r, color, n = 9) {
    this.stamp(x, z, r, color)
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, d = r * (1 + Math.random() * 1.1); this.stamp(x + Math.cos(a) * d, z + Math.sin(a) * d, r * (.08 + Math.random() * .24), color) }
  }
  get percent() { return this.covered / this.cells.length * 100 }

  flush() {
    if (!this.queue.length) return
    const q = this.queue.splice(0, MAX)
    q.forEach(([x, z, r, c], i) => { this.aPos.setXYZW(i, x, -z, r, Math.random() * 99); this.aCol.setXYZ(i, c.r, c.g, c.b) })
    this.aPos.needsUpdate = this.aCol.needsUpdate = true
    this.stamps.geometry.instanceCount = q.length
    const r = this.renderer, ac = r.autoClear, sm = r.shadowMap.autoUpdate
    r.autoClear = false; r.shadowMap.autoUpdate = false
    r.setRenderTarget(this.rt); r.render(this.bScene, this.bCam); r.setRenderTarget(null)
    r.autoClear = ac; r.shadowMap.autoUpdate = sm
  }

  #print(w) {
    const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * D / W)
    const g = c.getContext('2d'); g.scale(w / W, w / W); g.translate(W / 2, D / 2)
    g.strokeStyle = g.fillStyle = '#17152b'; g.lineCap = g.lineJoin = 'round'
    // left page: ruled writing paper
    g.globalAlpha = .2; g.lineWidth = .06
    for (let z = -25; z < 31; z += 2) { g.beginPath(); g.moveTo(-49, z); g.lineTo(-3, z); g.stroke() }
    g.globalAlpha = .34; for (const x of [-45.6, -45.1]) { g.beginPath(); g.moveTo(x, -31.4); g.lineTo(x, 31.4); g.stroke() }
    // right page: dot grid and a Madhubani-style border
    g.globalAlpha = .3
    for (let x = 4; x < 48; x += 2) for (let z = -28; z < 29; z += 2) { g.beginPath(); g.arc(x, z, .07, 0, 7); g.fill() }
    g.globalAlpha = .75
    const a = 3, b = 49.2, t = -31.2, u = 31.2
    g.lineWidth = .09; g.strokeRect(a, t, b - a, u - t); g.strokeRect(a + 1.1, t + 1.1, b - a - 2.2, u - t - 2.2)
    const motif = (x, z, r) => {
      g.save(); g.translate(x, z); g.rotate(r); g.lineWidth = .06
      g.beginPath(); g.moveTo(-.62, .5); g.quadraticCurveTo(0, -.95, .62, .5); g.stroke()
      g.beginPath(); g.moveTo(-.34, .5); g.quadraticCurveTo(0, -.4, .34, .5); g.fill()
      g.beginPath(); g.arc(.75, -.2, .1, 0, 7); g.fill(); g.restore()
    }
    for (let x = a + 1.6; x < b - 1; x += 1.5) { motif(x, t + .55, Math.PI); motif(x, u - .55, 0) }
    for (let z = t + 1.9; z < u - 1; z += 1.5) { motif(a + .55, z, Math.PI / 2); motif(b - .55, z, -Math.PI / 2) }
    // page titles, drawn hollow so you can colour them in
    g.globalAlpha = .9; g.textBaseline = 'alphabetic'; g.textAlign = 'center'
    g.font = '8.6px "Rozha One"'; g.lineWidth = .13
    g.strokeText('Literature', -21.5, 10); g.strokeText('Art', 20, 15.8)
    // motto across the spread
    g.font = '2.5px "Rozha One"'; g.globalAlpha = 1
    g.fillText('Literature and Art are the', -25, 29.9); g.font = '2.05px "Rozha One"'
    // keep clear of the border on the art page
    g.fillText('Finite Expressions of the Infinite Mind', 25, 29.4)
    // names of the small art forms, printed on the floor beside them
    g.font = '1.5px "Rozha One"'
    for (const y of TOYS) if (y.id !== 'cranes') g.fillText(y.title, y.id === 'golghar' ? 34.6 : y.x, y.z + ({ piano: 4.4, golghar: 2.6, blocks: 4.6, dance: 3.3, film: 3.3 }[y.id] || 3.9))
    g.fillText('Origami', -25, 26.2)
    // dotted trails from the logo to every section
    g.globalAlpha = .55; g.lineWidth = .16; g.setLineDash([.02, .85])
    for (const s of SECTIONS.slice(1)) {
      const [x, z] = s.stop, sx = Math.sign(x) * 2
      g.beginPath(); g.moveTo(sx, -8); g.bezierCurveTo(x * .3, -7 + (z + 8) * .1, x * .6, z + 2, x - Math.sign(x) * 2, z); g.stroke()
    }
    g.setLineDash([])
    // margin doodles
    g.globalAlpha = .6; g.lineWidth = .1
    const spiral = (x, z, s) => { g.beginPath(); for (let i = 0; i < 60; i++) { const q = i * .3; g.lineTo(x + Math.cos(q) * q * s, z + Math.sin(q) * q * s) } g.stroke() }
    const star = (x, z, r) => { g.beginPath(); for (let i = 0; i < 11; i++) { const q = i * Math.PI / 5 - 1.57, k = i % 2 ? r * .42 : r; g.lineTo(x + Math.cos(q) * k, z + Math.sin(q) * k) } g.stroke() }
    const wave = (x, z) => { for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i < 30; i++) g.lineTo(x + i * .16, z + k * .5 + Math.sin(i * .6) * .22); g.stroke() } }
    spiral(29, 2, .1); spiral(12, -7, .08); spiral(-27, -11, .08); star(31.5, -22, 1); star(13, 26, .8); star(34.4, -26, .6); star(-43, 3, .9); star(-29, 2.4, .6); wave(38, -4.5); wave(12, 13); wave(-42.6, 24)
    return c
  }

  #mesh(ink) {
    const g = new THREE.PlaneGeometry(W, D, 160, 1); g.rotateX(-Math.PI / 2)
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i)))
    g.computeVertexNormals()
    const m = new THREE.MeshLambertMaterial({ color: '#ffffff' })
    m.onBeforeCompile = s => {
      s.uniforms.uPaint = { value: this.rt.texture }; s.uniforms.uInk = { value: ink }
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec2 vP;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vP=uv;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP;varying vec2 vP;uniform sampler2D uPaint,uInk;${NOISE}`)
        .replace('#include <opaque_fragment>', `
        float lum=clamp(dot(outgoingLight,vec3(.333)),0.,1.);
        vec4 pt=texture2D(uPaint,vP);float n=vnoise(vWP*2.2),n2=vnoise(vWP*9.);
        float edge=pt.a+(n2-.5)*.12,fw=fwidth(edge)+.02;
        float k=smoothstep(.5-fw,.5+fw,edge);
        vec3 pc=pt.rgb/max(pt.a,.01);
        pc*=mix(.8,1.,smoothstep(.5,.86,edge))*(.95+.09*n);
        float crease=1.-.42*exp(-vWP.x*vWP.x*.22);
        vec3 paper=vec3(.9,.915,.94)*crease;
        float d=(vWP.x+vWP.z)*1.9+n*.5;
        float sh=1.-smoothstep(.46,.72,lum);
        vec3 ik=${'vec3(.0086,.0075,.0242)'};
        paper=mix(paper,ik,sh*(.1+hatch(d,.085)*.6));
        pc*=mix(1.,.6,sh)*crease;
        vec3 base=mix(paper,pc,k);
        float ia=texture2D(uInk,vP).a;
        vec3 ic=mix(ik,vec3(1.),k*step(dot(pc,vec3(.3,.59,.11)),.19));
        outgoingLight=mix(base,ic,ia);
        #include <opaque_fragment>`)
    }
    this.mesh = new THREE.Mesh(g, m); this.mesh.receiveShadow = true
    this.group.add(this.mesh)
    // page block, cover and desk
    const on = newReveal(); on.uReveal.value = 999
    const b = new Parts()
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.add(box(W / 2 - 9 + i * .25, .42, D + i * .3, .05), i % 2 ? '#dfe3ea' : '#ffffff', [s * (W / 4 + 4.5 + i * .12), -.42 - i * .42, 0])
    for (const s of [-1, 1]) b.add(box(W / 2 + 1.6, .7, D + 3.4, .2), '#733818', [s * (W / 4 + .8), -2.25, 0])
    b.add(box(3, .7, D + 3.4, .2), '#4d2410', [0, -2.5, 0])
    this.group.add(b.build(sketchMaterial(on)))
    const desk = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.ShadowMaterial({ color: '#17152b', opacity: .28 }))
    desk.rotation.x = -Math.PI / 2; desk.position.y = -2.9; desk.receiveShadow = true
    this.group.add(desk)
  }

  /** Flattens the painted page into a PNG the visitor can keep. */
  async poster() {
    const { rw, rh } = this, buf = new Uint8Array(rw * rh * 4)
    this.renderer.readRenderTargetPixels(this.rt, 0, 0, rw, rh, buf)
    const id = new ImageData(rw, rh), enc = v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055))
    const dark = new Uint8Array(rw * rh)
    for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
      const i = ((rh - 1 - y) * rw + x) * 4, o = (y * rw + x) * 4, a = buf[i + 3]
      const c = a > 127 ? [0, 1, 2].map(k => enc(Math.min(1, buf[i + k] / a))) : [244, 246, 249]
      id.data.set([...c, 255], o); dark[y * rw + x] = 0
    }
    const c = document.createElement('canvas'), m = Math.round(rw * .03), f = Math.round(rw * .075)
    c.width = rw + m * 2; c.height = rh + m * 2 + f
    const g = c.getContext('2d'); g.fillStyle = '#ffb238'; g.fillRect(0, 0, c.width, c.height)
    g.putImageData(id, m, m); g.drawImage(this.inkCanvas, m, m, rw, rh)
    g.fillStyle = 'rgba(23,21,43,.16)'; g.fillRect(m + rw / 2 - 2, m, 4, rh)
    g.fillStyle = '#17152b'; g.textBaseline = 'middle'; g.font = `${f * .62}px "Rozha One"`
    g.fillText('Painted at Expresso', m, rh + m * 1.5 + f / 2)
    g.textAlign = 'right'; g.font = `600 ${f * .34}px "Anek Devanagari Variable"`
    g.fillText('Literary & Arts Club, NIT Patna', c.width - m, rh + m * 1.5 + f / 2)
    return new Promise(r => c.toBlob(r, 'image/png'))
  }
}

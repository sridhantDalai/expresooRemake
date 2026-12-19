// The look: every model is a pencil drawing until its pigment reaches it.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const shared = { uRes: { value: new THREE.Vector2(1, 1) }, uPx: { value: 2 } }
const ramp = new THREE.DataTexture(new Uint8Array([40, 150, 255, 255]), 4, 1, THREE.RedFormat)
ramp.minFilter = ramp.magFilter = THREE.NearestFilter
ramp.needsUpdate = true

export const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float hatch(float c,float w){float f=abs(fract(c)-.5),a=fwidth(c);return (1.-smoothstep(w,w+a*1.2,f))*(1.-smoothstep(.35,.8,a));}
`
const INKV = 'vec3(.0086,.0075,.0242)'

export function newReveal(x = 0, y = 0, z = 0) {
  return { uReveal: { value: -2 }, uCenter: { value: new THREE.Vector3(x, y, z) } }
}

export function sketchMaterial(reveal, opts = {}) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...opts })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, reveal)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP;uniform float uReveal;uniform vec3 uCenter;${NOISE}`)
      .replace('#include <opaque_fragment>', `
      vec3 W=vec3(.3,.59,.11);
      float lum=dot(outgoingLight,W)/max(.02,dot(diffuseColor.rgb,W));
      float n=vnoise(vWP*1.3);
      float k=smoothstep(-.12,.12,uReveal-distance(vWP,uCenter)+(n-.5)*2.2);
      float d=(vWP.x+vWP.y-vWP.z)*2.6+n*.5, e=(vWP.x-vWP.y+vWP.z)*2.6+n*.5;
      float tone=dot(diffuseColor.rgb,W);
      float hh=hatch(d,.07)*step(lum,.82);
      hh=max(hh,hatch(e,.07)*step(lum,.6));
      hh=max(hh,hatch(d*1.0+.5,.05)*step(tone,.1));
      vec3 sk=mix(vec3(.94,.95,.97)*mix(.62,1.,sqrt(clamp(tone,0.,1.))),${INKV},hh*.62);
      outgoingLight=mix(sk,outgoingLight,k);
      #include <opaque_fragment>`)
  }
  return m
}

const outlineMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: shared,
  vertexShader: `attribute vec3 oNormal;uniform vec2 uRes;uniform float uPx;
  void main(){vec4 c=projectionMatrix*modelViewMatrix*vec4(position,1.);
  vec3 n=normalMatrix*oNormal;vec2 o=n.xy/max(length(n.xy),.001);
  c.xy+=o*uPx/uRes*2.*c.w*min(1.,42./c.w);c.z+=.0004*c.w;gl_Position=c;}`,
  fragmentShader: `void main(){gl_FragColor=vec4(${INKV},1.);\n#include <colorspace_fragment>\n}`,
})

// geometry shorthands
export const box = (w, h, d, r = 0.08) => r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d)
export const cyl = (a, b, h, s = 28) => new THREE.CylinderGeometry(a, b, h, s)
export const sph = (r, a = 24, b = 16) => new THREE.SphereGeometry(r, a, b)
export const tor = (r, t, arc = Math.PI * 2, s = 36) => new THREE.TorusGeometry(r, t, 10, s, arc)
export const lathe = (pts, s = 36) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), s)
export const tube = (pts, r, seg = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 8)
export const ext = (shape, depth, bevel = 0.04, curve = 10) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, curveSegments: curve, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 })
  g.translate(0, 0, -depth / 2)
  return g
}

function smoothNormals(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, c = p.length / 3, o = new Float32Array(p.length), ids = new Int32Array(c), map = new Map(), sum = []
  for (let i = 0; i < c; i++) {
    const j = i * 3, k = (Math.round(p[j] * 400) + 60000) * 1.6e10 + (Math.round(p[j + 1] * 400) + 60000) * 125000 + Math.round(p[j + 2] * 400) + 60000
    let v = map.get(k); if (v === undefined) { map.set(k, v = sum.length); sum.push([]) }
    ids[i] = v; const s = sum[v]; let dup = false
    for (let q = 0; q < s.length; q += 3) if (s[q] * n[j] + s[q + 1] * n[j + 1] + s[q + 2] * n[j + 2] > .985) { dup = true; break }
    if (!dup) s.push(n[j], n[j + 1], n[j + 2])
  }
  const av = sum.map(s => { let x = 0, y = 0, z = 0; for (let q = 0; q < s.length; q += 3) { x += s[q]; y += s[q + 1]; z += s[q + 2] } const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l] })
  for (let i = 0; i < c; i++) o.set(av[ids[i]], i * 3)
  g.setAttribute('oNormal', new THREE.BufferAttribute(o, 3))
}

/** Collects coloured primitives and bakes them to one mesh plus its ink outline. */
export class Parts {
  constructor() { this.list = [] }
  add(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone()
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
    const sc = Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), sc))
    g.normalizeNormals()
    smoothNormals(g)
    const c = new THREE.Color(color), a = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3))
    g.morphAttributes = {}; g.groups = []
    this.list.push(g)
    return this
  }
  geometry() { return mergeGeometries(this.list) }
  build(mat, outline = true) {
    const g = this.geometry(), o = new THREE.Group()
    const m = new THREE.Mesh(g, mat)
    m.castShadow = m.receiveShadow = true
    o.add(m); o.body = m
    if (outline) { const l = new THREE.Mesh(g, outlineMat); l.raycast = () => {}; o.add(l); o.line = l }
    return o
  }
}

export function artMaterial(tex, reveal) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, ...reveal },
    vertexShader: 'varying vec2 vUv;varying vec3 vWP;void main(){vUv=uv;vWP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vUv;varying vec3 vWP;uniform sampler2D map;uniform float uReveal;uniform vec3 uCenter;${NOISE}
    void main(){vec3 c=texture2D(map,vUv).rgb;float g=dot(c,vec3(.3,.59,.11));
    float k=smoothstep(-.12,.12,uReveal-distance(vWP,uCenter)+(vnoise(vWP*1.3)-.5)*2.2);
    gl_FragColor=vec4(mix(vec3(mix(.25,.95,sqrt(g))),c,k),1.);\n#include <colorspace_fragment>\n}`,
  })
}

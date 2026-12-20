// Two speech bubbles share one crowd of beads. Every good argument pulls beads across the floor.
import * as THREE from 'three'
import { World, damp } from './stage.js'
import { Beads, calm } from './beads.js'
import { bubble } from './forms.js'
import * as snd from '../sound.js'

export const FOR = '#e5301c', AGAINST = '#2336d6', LEN = 18
export class Debate extends World {
  constructor(stage, on) {
    super(stage); this.on = on; const N = this.N = stage.w < 760 ? 3400 : 5600; this.b = new Beads(N); this.b.mesh.material.transparent = true; this.scene.add(this.b.mesh); this.share = .5; this.shown = .5; this.talk = [0, 0]; this.owner = new Uint8Array(N); this.flip = 0; this.playing = false
    for (let i = 0; i < N; i++) this.owner[i] = i / N < .5 ? 0 : 1
    this.b.mesh.visible = false; Promise.all([bubble(N, -1, '#ffffff'), bubble(N, 1, '#ffc24a')]).then(s => { for (let i = 0; i < N; i++) this.b.col.set(s[this.owner[i]].c.subarray(i * 3, i * 3 + 3), i * 3); this.b.size = this.b.tsize = s[0].size; this.shape = s; this.b.mesh.visible = true })
    for (let i = 0; i < N * 3; i++) this.b.pos[i] = (Math.random() - .5) * 24
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: { a: { value: new THREE.Color(FOR) }, b: { value: new THREE.Color(AGAINST) }, f: { value: .5 }, k: { value: 0 }, t: { value: 0 }, w: { value: 0 }, tall: { value: 0 }, asp: { value: 1 } },
      vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `varying vec2 v;uniform vec3 a,b;uniform float f,k,t,w,tall,asp;void main(){float x=mix(v.x,1.-v.y,tall),y=mix(v.y,v.x,tall);
      float e=f+(y-.5)*.1+sin(y*7.+t*2.2)*.006+sin(y*15.-t*9.)*w*.02;float s=smoothstep(-.0012,.0012,x-e);float o=k*k*(3.-2.*k);
      // the two halves slide in from their own sides
      float h=mix(step(x,o*1.1),step(1.-o*1.1,x),s);gl_FragColor=vec4(mix(a,b,s),h);
      #include <colorspace_fragment>
      }`,
    })); this.floor.frustumCulled = false; this.floor.renderOrder = -1; this.scene.add(this.floor)
  }
  layout() { const s = this.stage; this.tall = s.h > s.w * 1.05; this.c = this.on.spots().map(([x, y, r]) => [...this.at(x, y), r * this.unit / 2.1]); this.floor.material.uniforms.tall.value = +this.tall }
  enter() { this.reset() }
  leave() { this.playing = false; if (!calm) this.b.kick(0, 0, 0, 40, 6) }
  reset() { this.playing = false; this.share = .5; this.you = null; this.turned = false; this.on.state('idle') }
  start(you) { this.you = you; this.playing = true; this.turned = false; this.left = LEN; this.share = .5; this.on.state('play', you); snd.ding() }
  push(side, n = .021) { this.share = Math.max(.04, Math.min(.96, this.share + (side ? -n : n))); this.talk[side] = 1; this.floor.material.uniforms.w.value = 1; snd.pop(side) }
  coat() {
    this.turned = true; this.you = 1 - this.you; this.share = 1 - this.share; snd.swish(); snd.ding(); this.on.state('coat', this.you)
    if (!calm) for (let j = 0; j < this.N * 3; j += 3) { this.b.vel[j + 1] += (Math.random() - .5) * 26; this.b.vel[j + 2] += Math.random() * 20 }
  }
  sideAt(x, y) { const s = this.stage, u = this.tall ? y / s.h : x / s.w; return u < this.shown ? 0 : 1 }
  press(x, y) { if (this.playing) this.push(this.you); else { const s = this.sideAt(x, y); this.talk[s] = 1; snd.pop(s); const r = this.ray(this.stage.pointer).ray, k = -r.origin.z / r.direction.z; this.b.kick(r.origin.x + r.direction.x * k, r.origin.y + r.direction.y * k, .8, 13, 1.2) } }
  key(e) { if (e.key === ' ' && !e.repeat && this.playing) { e.preventDefault(); this.push(this.you) } }
  update(dt, t) {
    if (this.playing) {
      this.left -= dt; const pace = .062 + .05 * (1 - this.left / LEN); this.share = Math.max(.04, Math.min(.96, this.share + (this.you ? pace : -pace) * dt)); this.rt = (this.rt || 0) - dt; if (this.rt < 0) { this.rt = .18 + Math.random() * .3; this.talk[1 - this.you] = 1 }
      if (!this.turned && this.left < LEN / 2) this.coat()
      this.on.tick(this.left / LEN, this.share)
      if (this.left <= 0) { this.playing = false; const mine = this.you ? 1 - this.share : this.share, win = mine > .5; win ? snd.finale() : snd.thud(); this.on.state('end', this.you, Math.round(mine * 100)) }
    }
    const u = this.floor.material.uniforms, b = this.b, N = this.N; this.shown = damp(this.shown, .5 + (this.share - .5) * (this.tall ? .5 : .62), 7, dt); u.f.value = this.shown; u.k.value = calm ? +this.want : this.k; u.t.value = calm ? 0 : t; u.w.value = damp(u.w.value, 0, 5, dt)
    this.talk[0] = damp(this.talk[0], 0, 7, dt); this.talk[1] = damp(this.talk[1], 0, 7, dt)
    if (!this.shape) return
    const bar = this.share * N, M = [0, 1].map(s => { const part = Math.max(.02, s ? 1 - this.share : this.share), k = this.c[s][2] * Math.sqrt(part * 2), a = (calm ? 0 : Math.sin(t * .6 + s * 2) * .3) + (s ? -.25 : .25), q = this.talk[s]; return { k, sx: k * (1 + q * .1), sy: k * (1 - q * .16 + (calm ? 0 : Math.sin(t * 1.6 + s) * .015)), ca: Math.cos(a), sa: Math.sin(a), x: this.c[s][0] + (this.tall ? 0 : (this.shown - .5) * 5), y: this.c[s][1] - (this.tall ? (this.shown - .5) * 4 : 0) } })
    let moved = false
    for (let i = 0, j = 0; i < N; i++, j += 3) {
      const s = i < bar ? 0 : 1; if (s !== this.owner[i]) { this.owner[i] = s; moved = true; b.vel[j + 1] += 3 + Math.random() * 9; b.vel[j + 2] += (Math.random() - .3) * 12 }
      const f = this.shape[s], m = M[s], x = f.p[j], y = f.p[j + 1], z = f.p[j + 2], nx = f.n[j], nz = f.n[j + 2]
      b.tgt[j] = m.x + (x * m.ca + z * m.sa) * m.sx; b.tgt[j + 1] = m.y + y * m.sy; b.tgt[j + 2] = (z * m.ca - x * m.sa) * m.k
      b.tn[j] = nx * m.ca + nz * m.sa; b.tn[j + 1] = f.n[j + 1]; b.tn[j + 2] = nz * m.ca - nx * m.sa; b.tc[j] = f.c[j]; b.tc[j + 1] = f.c[j + 1]; b.tc[j + 2] = f.c[j + 2]
    }
    b.moving = 1; b.tsize = this.shape[0].size * (this.c[0][2] + this.c[1][2]) * .72
    b.step(dt, this.stage.inside && this.want && !this.playing ? this.ray(this.stage.pointer, b.mesh) : null, .7, 90 * this.stage.stir); const v = b.mesh.material.uniforms; v.uPx.value = this.stage.h * this.stage.dpr; v.uFade.value = this.want ? Math.min(1, this.k * 1.6) : this.k
  }
}

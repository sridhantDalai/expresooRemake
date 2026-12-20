// All sound is synthesised, nothing to download.
let ctx, out, muted = false
export function wake() {
  if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : .5; const c = ctx.createDynamicsCompressor(); out.connect(c).connect(ctx.destination) }
  if (ctx.state === 'suspended') ctx.resume()
}
export const setMuted = v => { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : .5, ctx.currentTime, .03) }
function tone(f, { t = 0, len = .5, type = 'triangle', vol = .3, to } = {}) {
  if (!ctx || muted) return
  const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + t
  o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + len)
  g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + len)
  o.connect(g).connect(out); o.start(s); o.stop(s + len + .02)
}
function hiss({ t = 0, len = .08, f = 2500, vol = .2, q = 1 } = {}) {
  if (!ctx || muted) return
  const b = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = b; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; g.gain.value = vol
  s.connect(fl).connect(g).connect(out); s.start(ctx.currentTime + t)
}
const midi = n => 440 * 2 ** ((n - 69) / 12)
export const key = n => { const f = midi(n); tone(f, { len: 1.3, vol: .34 }); tone(f * 2, { len: .7, vol: .1, type: 'sine' }) }
export const plop = () => { tone(260, { to: 90, len: .16, type: 'sine', vol: .5 }); hiss({ f: 900, len: .09, vol: .18 }) }
export const hop = () => tone(220, { to: 480, len: .13, type: 'sine', vol: .25 })
export const thud = (v = 1) => tone(150, { to: 70, len: .1, type: 'sine', vol: .35 * v })
export const clack = () => hiss({ f: 3200, len: .035, vol: .5, q: 2 })
export const ding = () => { tone(2093, { len: .9, type: 'sine', vol: .22 }); tone(3140, { len: .6, type: 'sine', vol: .08 }) }
export const page = () => hiss({ f: 1800, len: .26, vol: .22, q: .6 })
export const shutter = () => { hiss({ f: 4000, len: .04, vol: .5 }); hiss({ t: .09, f: 2600, len: .06, vol: .4 }) }
export const bells = () => { for (let i = 0; i < 12; i++) tone(2600 + Math.random() * 2600, { t: i * .045 + Math.random() * .03, len: .22, type: 'sine', vol: .07 }) }
export const tabla = i => { if (i) { tone(310, { len: .42, type: 'sine', vol: .5 }); tone(620, { len: .16, type: 'sine', vol: .2 }); hiss({ f: 2400, len: .03, vol: .3 }) } else { tone(88, { to: 132, len: .5, type: 'sine', vol: .7 }); hiss({ f: 500, len: .04, vol: .3 }) } }
export const found = i => [0, 4, 7, 12, 16].forEach((s, k) => tone(midi(57 + i + s), { t: k * .075, len: .7, vol: .24 }))
export const finale = () => [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((s, k) => tone(midi(57 + s), { t: k * .13, len: 1.4, vol: .24 }))
let rec
export function record(on) {
  clearInterval(rec); rec = null
  if (!on) return
  const scale = [57, 60, 62, 64, 67, 69, 72, 74, 76]; let i = 4, b = 0
  rec = setInterval(() => {
    if (document.hidden) return
    if (b % 8 === 0) tone(midi([45, 41, 48, 43][(b / 8) % 4]), { len: 1.8, vol: .2 })
    i = Math.max(0, Math.min(8, i + Math.floor(Math.random() * 5) - 2))
    if (Math.random() < .74) tone(midi(scale[i]), { len: .55, vol: .16 })
    if (b % 2) hiss({ f: 6500, len: .03, vol: .05 })
    b++
  }, 240)
}
export const morph = i => { [0, 7, 12].forEach((s, k) => tone(midi(57 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][i % 12] + s), { t: k * .06, len: .5, vol: .13, type: 'sine' })); hiss({ f: 5200, len: .4, vol: .07, q: .5 }) }
export const tick = (n = 0) => tone(midi(72 + n % 12), { len: .12, vol: .07, type: 'sine' })
export const pop = s => tone(s ? 520 : 340, { to: s ? 760 : 520, len: .09, vol: .2, type: 'sine' })
export const swish = () => hiss({ f: 900, len: .3, vol: .16, q: .7 })

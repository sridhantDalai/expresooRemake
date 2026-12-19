import '@fontsource/rozha-one/latin-400.css'
import '@fontsource/rozha-one/latin-ext-400.css'
import '@fontsource/rozha-one/devanagari-400.css'
import '@fontsource-variable/anek-devanagari/index.css'
import './style.css'
import { SECTIONS, TOYS, INK } from './places.js'
import { mount, lightbox } from './ui/panels.js'
import * as snd from './world/sound.js'
import content from './content.json'

const $ = s => document.querySelector(s), root = document.documentElement
const coarse = matchMedia('(pointer: coarse)').matches
const store = { get found() { return JSON.parse(localStorage.ex_found || '[]') }, get met() { return JSON.parse(localStorage.ex_met || '[]') } }
let world = null, entered = false, muted = false, ink = INK, hintStep = 0
const panel = $('#panel'), toc = $('#contents')

// ---------- pigments bar
const letters = $('#hud .letters')
letters.innerHTML = `<button class="well has" data-ink="${INK}" style="--c:${INK}" aria-label="Ink" title="Ink"></button>` + SECTIONS.map((s, i) => `<button data-sec="${s.id}" style="--c:${s.color};--on:${s.on}">${'EXPRESSO'[i]}</button>`).join('')
const hasFound = id => world ? world.found.has(id) : store.found.includes(id)
function paintBar() {
  letters.querySelectorAll('[data-sec]').forEach(b => { const s = SECTIONS.find(x => x.id === b.dataset.sec), f = hasFound(s.id); b.classList.toggle('has', f); b.classList.toggle('now', f && ink === s.color); const l = f ? `Paint with ${s.pigment}` : `Not found yet: go to ${s.title}`; b.title = l; b.setAttribute('aria-label', l) })
  letters.firstChild.classList.toggle('now', ink === INK)
}
letters.onclick = e => { const b = e.target.closest('button'); if (!b || !world) return; if (b.dataset.ink) world.setColor(INK); else if (hasFound(b.dataset.sec)) world.setColor(SECTIONS.find(s => s.id === b.dataset.sec).color); else world.goTo(b.dataset.sec) }

// ---------- floating name tags
const labels = $('#labels'), tags = [...SECTIONS.map(s => ({ ...s, section: true })), ...TOYS].map(p => {
  const b = document.createElement('button'); b.className = p.section ? 'tag' : 'tag toy'; b.style.setProperty('--c', p.color || '#fff'); b.style.setProperty('--on', p.on || INK)
  b.innerHTML = p.section ? `<span>${p.title}</span>` : `<span>${p.hint}</span>`; b.tabIndex = p.section ? 0 : -1
  b.onclick = () => { if (world.near?.id === p.id) world.act(world.places[p.id]); else world.goTo(p.id) }
  labels.append(b); return { p, b }
})
let lastPct = -1, saveT = 0
function frame(w) {
  const on = w.mode === 'play', far = w.zoom > 1.3
  labels.classList.toggle('off', !on)
  if (on) for (const { p, b } of tags) {
    const near = !far && w.near?.id === p.id, show = (p.section && !(far && innerWidth < 700)) || (near && !far)
    if (!show) { if (b.shown !== 0) { b.style.visibility = 'hidden'; b.shown = 0 } continue }
    const q = w.project(p.x, p.label, p.z + (p.lz || 0)), hw = b.w ||= b.offsetWidth / 2
    const vis = q.ok && q.x > -60 && q.x < innerWidth + 60 && q.y > -10 && q.y < innerHeight + 20
    if (!vis) { if (b.shown !== 0) { b.style.visibility = 'hidden'; b.shown = 0 } continue }
    const x = Math.max(hw + 8, Math.min(innerWidth - hw - 8, q.x)), y = Math.max(104, Math.min(innerHeight - 100, q.y))
    b.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.style.visibility = 'visible'; b.shown = 1
    if (b.near !== near || b.far !== far) { b.near = near; b.far = far; b.classList.toggle('near', near); b.classList.toggle('far', far); if (p.section) b.innerHTML = near ? `<span>${p.title}</span><i>Open${coarse ? '' : ' <kbd>Enter</kbd>'}</i>` : `<span>${p.title}</span>`; b.w = b.offsetWidth / 2 }
    b.classList.toggle('done', w.found.has(p.id))
  }
  const pct = Math.round(w.page.percent); if (pct !== lastPct) { lastPct = pct; $('.painted b').textContent = pct + '%' }
  if (on && hintStep === 1 && !$('#toast').classList.contains('on') && Math.hypot(w.blot.x, w.blot.z + 8.5) > 6) { hintStep = 2; hint(coarse ? 'Roll up to anything to bring it to life. Pinch to zoom.' : 'Roll up to anything to bring it to life. Space to hop, scroll to zoom.', 7000) }
}
let hintT; function hint(t, ms) { const h = $('#hint'); h.textContent = t; h.classList.add('on'); clearTimeout(hintT); if (ms) hintT = setTimeout(() => h.classList.remove('on'), ms) }
let toastT; function toast(html, color, on) { const t = $('#toast'); t.innerHTML = html; t.style.setProperty('--c', color || INK); t.style.setProperty('--on', on || '#fff'); t.classList.add('on'); $('#hint').classList.remove('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3400) }
const save = () => { if (world) { localStorage.ex_found = JSON.stringify([...world.found]); localStorage.ex_met = JSON.stringify([...world.met]) } }

const events = {
  frame, art: i => lightbox(content.art, i),
  open: id => { location.hash = id },
  color: c => { ink = c; paintBar() },
  found: p => { save(); paintBar(); toast(`<b>${p.pigment}</b> is in your ink. ${world.found.size} of 8 pigments.`, p.color, p.on) },
  met: () => { save(); const n = world.met.size; toast(`<b>${n} of ${TOYS.length}</b> art forms brought to life.`) },
  finale: () => toast('<b>Infinite Ideas, One Place.</b> All eight pigments are yours. Save your painting from the top bar.', '#ffb238', INK),
  film: on => root.classList.toggle('film', on),
  flash: () => { const f = $('#flash'); f.getAnimations().forEach(a => a.cancel()); f.animate([{ opacity: .95 }, { opacity: 0 }], 500) },
  photo: c => { const d = $('#photo'), u = c.toDataURL('image/jpeg', .9); d.innerHTML = `<figure><img src="${u}" alt="Your photo"><figcaption>Expresso NITP</figcaption></figure><p><a class="btn gold" download="expresso-photo.jpg" href="${u}">Save photo</a><button class="btn line">Close</button></p>`; d.querySelector('button').onclick = () => d.close(); setTimeout(() => d.showModal(), 350) },
}

// ---------- sections (the address bar is the source of truth, so links and Back work)
let opener
function shiftFor() { return innerWidth < 820 ? [0, innerHeight * .34] : [panel.offsetWidth / 2, 0] }
function route() {
  const id = location.hash.slice(1), s = SECTIONS.find(x => x.id === id)
  toc.hidden = true
  if (s) { if (!entered) enter(true); opener ||= document.activeElement; panel.hidden = false; mount(panel, id, world, close); root.classList.add('reading'); panel.style.animation = 'none'; panel.offsetWidth; panel.style.animation = ''; panel.focus({ preventScroll: true }); snd.page(); world?.openPanel(id, shiftFor()); if (world && !world.found.has(id)) world.discover(id); document.title = `${s.title} | Expresso NITP` }
  else if (!panel.hidden) { panel.hidden = true; panel.innerHTML = ''; root.classList.remove('reading'); world?.closePanel(); document.title = 'Expresso NITP | Literary & Arts Club, NIT Patna'; if (!world) contents(); opener?.focus?.({ preventScroll: true }); opener = null }
}
function close() { history.pushState(null, '', location.pathname); route() }
addEventListener('hashchange', route); addEventListener('popstate', route)
addEventListener('resize', () => { if (world?.mode === 'panel') world.wantShift = shiftFor() })
addEventListener('keydown', e => { if (e.key !== 'Escape' || $('dialog[open]')) return; if (!toc.hidden && world) hideToc(); else if (!panel.hidden) close() })

function contents() {
  toc.innerHTML = `<div class="in"><div class="bar"><h2>Contents</h2>${world ? '<button class="btn gold" data-x>Close</button>' : ''}</div>
  <ol>${SECTIONS.map(s => `<li style="--c:${s.color}"><a href="#${s.id}"><span>${s.title}</span><i></i><em>${hasFound(s.id) ? s.pigment : 'Uncoloured'}</em></a></li>`).join('')}</ol>
  ${world ? `<h3>Art forms to bring to life</h3><ul>${TOYS.map(t => `<li><button data-toy="${t.id}" class="${world.met.has(t.id) ? 'has' : ''}">${t.title}</button></li>`).join('')}</ul>` : '<p>Your browser could not start the 3D sketchbook, so here is everything in it.</p>'}
  <footer>© Expresso NITP 2021</footer></div>`
  toc.hidden = false; toc.focus(); if (world) world.keys.clear()
}
function hideToc() { toc.hidden = true; $('[data-do=contents]').focus() }
toc.onclick = e => { if (e.target.closest('[data-x]')) return hideToc(); const a = e.target.closest('a'), t = e.target.closest('[data-toy]'); if (a && a.hash === location.hash) toc.hidden = true; if (t) { toc.hidden = true; if (!panel.hidden) close(); world.goTo(t.dataset.toy) } }

// ---------- buttons
function enter(quiet) {
  if (entered) return; entered = true
  $('#intro').classList.add('gone'); for (const s of ['#top', '#hud', '#jump']) $(s).inert = false; root.classList.add('in')
  if (!world) return; world.enter()
  if (!quiet) { hintStep = 1; hint(coarse ? 'Touch and hold where you want to roll. Tap a model to visit it.' : 'WASD or arrow keys to roll, or hold the mouse where you want to go.') } else hintStep = 1
}
const acts = {
  enter: () => { enter(); if (!world) contents() }, more: () => { location.hash = 'faq' }, contents,
  home: () => { if (!panel.hidden) close(); world?.goTo('about') },
  overview: () => world?.setZoom(world.zoom > 1.3 ? 1 : 99),
  hop: () => world?.hop(),
  sound: () => { muted = !muted; snd.setMuted(muted); $('[data-do=sound]').setAttribute('aria-pressed', !muted) },
  save: async () => { if (!world) return; const b = await world.page.poster(), u = URL.createObjectURL(b), a = Object.assign(document.createElement('a'), { href: u, download: 'my-expresso-page.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 9000); toast('<b>Saved.</b> Your page is in your downloads.') },
}
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) { acts[b.dataset.do](); if (b.dataset.do !== 'contents' && e.detail) b.blur() } })

// ---------- start
paintBar()
;(async () => {
  const bar = $('.load i'), words = document.querySelectorAll('.load span')
  const prog = k => { bar.style.transform = `scaleX(${k})`; words.forEach((w, i) => w.classList.toggle('on', k > i / 3)) }
  prog(.04)
  try {
    const { World } = await import('./world/world.js')
    const w = new World($('#world'), events); await w.load(prog); world = w
    world.discover = id => { const p = world.places[id]; world.reveal(p) }
    world.restore(store.found, store.met); if (import.meta.env.DEV) window.__world = world
  } catch (e) { console.error(e); world = null; root.classList.add('flat') }
  paintBar(); $('#intro').classList.add('ready'); world?.splash()
  if (location.hash) route()
})()

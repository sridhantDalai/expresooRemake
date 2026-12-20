import '@fontsource/rozha-one/latin-400.css'
import '@fontsource/rozha-one/latin-ext-400.css'
import '@fontsource/rozha-one/devanagari-400.css'
import '@fontsource-variable/anek-devanagari/index.css'
import './style.css'
import { content } from './ui/lib.js'
import { all, ofKind, sheet as sheetOf, club, bind, artists, quotesHtml } from './ui/pages.js'
import * as snd from './sound.js'

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], body = document.body
const PAGES = { home: '#ffb52e', art: '#f1f2f5', literature: '#4a1c0a', debate: '#e5301c', events: '#0c4a3e', club: '#ffb52e' }
const OLD = { gallery: 'art', words: 'literature', sahitya: 'literature/sahitya', about: 'club' }, PARTS = ['team', 'faq', 'contact']
const touch = matchMedia('(pointer: coarse)').matches
let stage, W = {}, page = '', last = null, flat = false, forms = [], found = new Set(JSON.parse(localStorage.ex_forms || '[]'))

const rect = s => { const r = $(s).getBoundingClientRect(); return [r.left, r.top, r.width, r.height] }
let tt; const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 4200) }

// ---------- home: the sculpture and its twelve forms
function dots(id) { $('#dots').innerHTML = forms.map(f => `<button data-f="${f.id}" class="${found.has(f.id) ? 'has' : ''}${f.id === id ? ' now' : ''}" aria-label="${f.name}" title="${f.name}"></button>`).join('') }
let pressed = false
const onForm = id => {
  const f = forms.find(x => x.id === id); dots(id); if (!f || page !== 'home') { if (id === 'infinity') $('#form').textContent = found.size ? 'The infinite mind' : 'Press the sculpture'; if (id === 'logo' && page === 'home') $('#form').textContent = 'Infinite Ideas, One Place'; return }
  $('#form').textContent = f.name; if (!pressed) return
  const n = found.size; found.add(id); if (found.size === n) return; localStorage.ex_forms = JSON.stringify([...found]); dots(id)
  if (found.size === forms.length) setTimeout(() => { if (page === 'home') { W.home.show('logo'); snd.finale(); toast('All 12 art forms found. Infinite Ideas, One Place.') } }, 2600)
}
$('#dots').onclick = e => { const b = e.target.closest('button'); if (b) { pressed = true; W.home?.show(b.dataset.f) } }
for (const a of $$('.words a')) { a.onpointerenter = e => { if (e.pointerType === 'mouse') { pressed = false; W.home?.show(a.dataset.form, true) } }; a.onfocus = () => { if (a.matches(':focus-visible')) { pressed = false; W.home?.show(a.dataset.form, true) } } }

// ---------- art
const onFocus = (i, n, len) => { const [a, b] = $$('#art .foot'); a.hidden = i >= 0; b.hidden = i < 0; if (i >= 0) { $('#by').textContent = content.art[i].by; $('#num').textContent = `${n + 1} of ${len}` } }
$('#who').innerHTML = artists()
$('#who').onchange = e => W.art?.set(W.art.mode, e.target.value)

// ---------- literature
const typing = on => { $('#literature').classList.toggle('typing', !!on); const b = $('[data-do=type]'); b.textContent = on ? 'Stop typing' : 'Type it yourself'; $('#litline').textContent = on ? 'Type the passage. Every right key calls its letter out of the book.' : 'Swipe the book to turn the page.'; if (!on) $('#keys').blur() }
const score = (wpm, acc, end) => { let t = `${wpm} words a minute, ${acc}% accurate.`; if (end) { const best = Math.max(wpm, +(localStorage.ex_wpm || 0)); localStorage.ex_wpm = best; t = `Done: ${t} Your best is ${best}.`; $('#keys').blur(); $('#literature').classList.remove('typing'); $('[data-do=type]').textContent = 'Type it again' } $('#litline').textContent = t }
$('#keys').oninput = e => { for (const c of e.target.value) W.literature.press1(c); e.target.value = '' }

// ---------- debate
const MOTIONS = ['The book is always better than the film', 'Painting says more than poetry', 'Every engineer should learn to draw', 'Handwriting still matters', 'Chai beats coffee']; let mo = 0
const motion = () => { $('#motion').textContent = MOTIONS[mo] }; motion()
const shout = (t, ms = 1800) => { const e = $('.shout'); e.textContent = t; e.classList.remove('on'); e.offsetWidth; if (t) e.classList.add('on'); clearTimeout(shout.t); shout.t = setTimeout(() => e.classList.remove('on'), ms) }
const deb = {
  spots: () => { const w = innerWidth, h = innerHeight; return h > w * 1.05 ? [[w / 2, h * .33, Math.min(w * .25, h * .115)], [w / 2, h * .59, Math.min(w * .25, h * .115)]] : [[w * .26, h * .55, Math.min(w * .115, h * .185)], [w * .74, h * .55, Math.min(w * .115, h * .185)]] },
  state: (s, you, n) => {
    const el = $('#debate'), act = touch ? 'Tap anywhere, fast' : 'Click or press Space, fast', side = you ? 'against' : 'for'; el.dataset.state = s; el.dataset.you = you ?? ''
    if (s === 'play') { $('#debline').textContent = act; shout(`Argue ${side}!`, 1300) } else if (s === 'coat') { $('#debline').textContent = `Now you argue ${side}. ${act}`; shout('Turn coat!') }
    else if (s === 'end') { $('#debline').textContent = n > 50 ? `You won ${n}% of the room. Argue again?` : `You held ${n}% of the room. Try once more.`; shout(n > 50 ? (you ? 'Motion defeated' : 'Motion carried') : 'So close', 2600) } else { $('#debline').textContent = 'Pick a side. Win the room in 18 seconds.'; $('.shout').classList.remove('on') }
    if (s === 'idle' || s === 'end') $('.time').style.transform = 'scaleX(0)'; if (s === 'idle') deb.tick(0, .5)
  },
  tick: (t, s) => { $('.time').style.transform = `scaleX(${Math.max(0, t)})`; $('.side.a span').textContent = Math.round(s * 100) + '%'; $('.side.b span').textContent = Math.round(100 - s * 100) + '%' },
}

// ---------- events
let ev = all[0]
const onEvent = (i, e, n) => { ev = e; $('#evtitle').textContent = e.title; $('#evgroup').textContent = `${e.group}, ${i + 1} of ${n}` }
$('#kind').onchange = e => W.events?.filter(ofKind(e.target.value))

// ---------- sheet
const sheet = $('#sheet'); let opener
function openSheet(p, key) {
  const [t, html] = sheetOf(p, key); opener ||= document.activeElement; sheet.innerHTML = `<div class="head"><h2 id="shead">${t}</h2><button class="btn fill" data-do="close">Close</button></div><div class="in">${flat && p === 'literature' ? quotesHtml() : ''}${html}</div>`
  sheet.hidden = false; sheet.scrollTop = 0; bind(sheet); body.classList.add('covered'); sheet.focus({ preventScroll: true }); snd.page()
}
function shut() { if (sheet.hidden) return; sheet.hidden = true; sheet.innerHTML = ''; body.classList.remove('covered'); opener?.focus?.({ preventScroll: true }); opener = null }
const close = () => { if (flat && page !== 'home') location.hash = ''; else location.hash = page === 'home' ? '' : page }

// ---------- routing: the address bar decides what is open, so links and Back work
const clubEl = $('#club'); let clubMade = false
function route() {
  let h = decodeURIComponent(location.hash.slice(1)); h = OLD[h] || h; let [p, key] = h.split('/'); let part = ''
  if (PARTS.includes(p)) { part = p; p = 'club' } if (!PAGES[p]) { p = 'home'; key = '' }
  const changed = p !== page; page = p
  if (changed) {
    body.dataset.page = p; $$('.ui').forEach(u => { u.classList.toggle('on', u.id === p); u.inert = u.id !== p }); $$('#nav a').forEach(a => a.hash === '#' + p ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); menu(false)
    if (p === 'club' && !clubMade) { club(clubEl); clubMade = true } clubEl.hidden = p !== 'club'; if (p === 'club') clubEl.scrollTop = 0; body.classList.remove('rolled', 'past')
    document.title = (p === 'home' ? '' : p[0].toUpperCase() + p.slice(1) + ' | ') + 'Expresso NITP | Literary & Arts Club, NIT Patna'; $('meta[name=theme-color]').content = PAGES[p]
    if (stage) { stage.paused = false; stage.canvas.style.cursor = ''; const id = p === 'club' ? 'home' : p; pressed = false; make(id); stage.go(id, PAGES[p], last, p === 'club' ? 'logo' : 'infinity'); W.home.layout() } last = null
  }
  if (part) requestAnimationFrame(() => $('#c-' + part).scrollIntoView({ behavior: changed ? 'auto' : 'smooth' }))
  if (key || (flat && ['art', 'literature', 'debate', 'events'].includes(p))) openSheet(p, key || 'list'); else shut()
}
clubEl.onscroll = () => { const y = clubEl.scrollTop; body.classList.toggle('rolled', page === 'club' && y > 24); body.classList.toggle('past', page === 'club' && y > innerHeight - 70); if (stage) stage.paused = page === 'club' && clubEl.scrollTop > innerHeight * 1.05 }
addEventListener('hashchange', route)
addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; snd.wake() }, true)
addEventListener('keydown', e => {
  snd.wake(); if ($('dialog[open]')) return
  if (e.key === 'Escape') { if (!sheet.hidden) return close(); if (body.classList.contains('menu')) return menu(false) }
  if (!sheet.hidden) { if (e.key === 'Tab') { const f = $$('a,button,select', sheet), a = document.activeElement; if (e.shiftKey && (a === f[0] || a === sheet)) { e.preventDefault(); f.at(-1).focus() } else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0].focus() } } return }
  if (page === 'club' || /SELECT|TEXTAREA|INPUT/.test(e.target.tagName) || (e.key === ' ' || e.key === 'Enter') && e.target.closest?.('a,button')) return
  if (page === 'home') pressed = true; stage?.cur?.key(e)
})
$('#gl').addEventListener('pointerdown', () => { if (page === 'home') pressed = true }, true); $('#gl').addEventListener('wheel', () => { if (page === 'home') pressed = true }, { capture: true, passive: true })

const menu = on => { body.classList.toggle('menu', on); $('[data-do=menu]').setAttribute('aria-expanded', on) }
let muted = false
const acts = {
  sound: b => { muted = !muted; snd.setMuted(muted); b.setAttribute('aria-pressed', !muted) }, menu: () => menu(!body.classList.contains('menu')), close,
  type: () => { const on = !$('#literature').classList.contains('typing'); W.literature?.type(on); if (on) $('#keys').focus({ preventScroll: true }) }, motion: () => { mo = (mo + 1) % MOTIONS.length; motion(); W.debate?.reset() },
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-do],[data-mode],[data-art],[data-turn],[data-argue],[data-ev],#nav a'); if (!b) return; const d = b.dataset
  if (d.do) acts[d.do](b); else if (d.mode) { $$('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b)); W.art?.set(d.mode, $('#who').value) }
  else if (d.art) { +d.art ? W.art.step(+d.art) : W.art.open(-1) } else if (d.turn) W.literature?.turn(+d.turn); else if (d.argue) { W.debate?.start(+d.argue); b.blur() } else if (d.ev) { +d.ev ? W.events?.go(+d.ev) : location.hash = 'events/' + ev.slug } else menu(false)
})

// ---------- start. Worlds are built the first time they are opened.
let C
function make(id) {
  if (W[id]) return; const box = () => rect(`#${id} .slot`)
  if (id === 'home') W.home = new C.Home(stage, { box: () => rect(page === 'club' ? '#club .slot' : '#home .slot'), form: onForm })
  if (id === 'art') W.art = new C.Art(stage, { box: f => rect(f ? '#art .focus' : '#art .slot'), focus: onFocus })
  if (id === 'literature') W.literature = new C.Literature(stage, { text: box, book: () => { const [x, y, w, h] = rect('#literature .bookslot'); return [x + w / 2, y + h / 2, w] }, quote: (i, q) => { $('#quote').textContent = `${q.text} ${q.by}` }, typing, score })
  if (id === 'debate') W.debate = new C.Debate(stage, deb)
  if (id === 'events') W.events = new C.Events(stage, { box, at: onEvent, open: e => { location.hash = 'events/' + e.slug } }, all)
  stage.add(id, W[id])
}
;(async () => {
  try {
    const [s, h, f, a, l, d, e] = await Promise.all([import('./gl/stage.js'), import('./gl/home.js'), import('./gl/forms.js'), import('./gl/art.js'), import('./gl/literature.js'), import('./gl/debate.js'), import('./gl/events.js'), document.fonts.load('40px "Rozha One"')])
    C = { ...h, Art: a.Art, Literature: l.Literature, Debate: d.Debate, Events: e.Events }; forms = f.FORMS; stage = new s.Stage($('#gl')); make('home'); dots()
    if (import.meta.env.DEV) window.__x = { stage, W, form: f.form }
  } catch (err) { console.error(err); flat = true; stage = null; body.classList.add('flat') }
  body.classList.add('ready'); route()
})()

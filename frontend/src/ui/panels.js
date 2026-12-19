import content from '../content.json'
import { SECTIONS } from '../places.js'
import * as snd from '../world/sound.js'

const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const pic = (s, alt, extra = '') => `<img src="/img/${s}.s.webp" alt="${esc(alt)}" loading="lazy" decoding="async" ${extra}>`
const ext = h => h.replace(/<a href="(http[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener"')
const btn = l => `<a class="btn ink" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)}</a>`
const ICON = {
  mail: '<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>', facebook: '<path d="M14 21v-8h3l.5-3.5H14V7.4c0-1 .4-1.7 1.8-1.7h1.8V2.6A22 22 0 0 0 15 2.500c-2.700 0-4.500 1.600-4.500 4.500v2.500h-3V13h3v8z"/>',
  instagram: '<rect x="3.500" y="3.500" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>', linkedin: '<path d="M4 9v11M4 4.500h.01M9.500 20V9m0 5c0-3 1.700-5 4.500-5s4.500 1.500 4.500 5v6"/>',
  github: '<path d="M9 20c-4 1.200-4-2-6-2.500M15 22v-3.500c0-1 .1-1.400-.5-2 2.800-.3 5.500-1.400 5.500-6a4.600 4.600 0 0 0-1.300-3.200 4.200 4.200 0 0 0-.1-3.200s-1.100-.3-3.500 1.300a12.300 12.300 0 0 0-6.200 0C6.500 3.800 5.400 4.100 5.400 4.100a4.200 4.200 0 0 0-.1 3.200A4.600 4.600 0 0 0 4 10.500c0 4.600 2.700 5.700 5.500 6-.6.600-.6 1.200-.5 2V22"/>',
}
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`
const IG = 'https://instagram.com/expresso_nitp?igshid=17svyt8qfdx46', FB = 'https://www.facebook.com/expresso.nitp/', GH = 'https://github.com/Expresso-NITP'
const MAP = 'https://www.google.com/maps/place/National+Institute+of+Technology+Patna,+Patna+University+Campus,+Patna,+Bihar+800005/@25.6204054,85.1694904,17z/data=!3m1!4b1!4m5!3m4!1s0x39ed58dce1098af7:0xd3ab2e3afc171805!8m2!3d25.6207284!4d85.1728858'
const foot = '<footer>© Expresso NITP 2021</footer>'

// the old credits spell some names several ways; the captions keep them, the filter groups them
const artist = by => { const n = by.toUpperCase(); if (/TAN+ZEEL|THATXEEL/.test(n)) return 'Tanzeel'; if (/PUR/.test(n)) return 'Purnendu'; if (/NITIN/.test(n)) return 'Nitin'; if (/AKASH DEEP/.test(n)) return 'Akash Deep'; return n.startsWith('_') ? '' : n.split(' ').map(w => w[0] + w.slice(1).toLowerCase()).join(' ') }

const eventCard = e => `<article class="event"><button class="shot" data-set="${e.images.join('|')}" data-cap="${esc(e.title)}" aria-label="Open photos of ${esc(e.title)}">${pic(e.images[0], e.title + ' poster')}</button>
  ${e.images.length > 1 ? `<div class="thumbs">${e.images.slice(1).map((s, i) => `<button data-set="${e.images.join('|')}" data-i="${i + 1}" data-cap="${esc(e.title)}" aria-label="Photo ${i + 2}">${pic(s, '')}</button>`).join('')}</div>` : ''}
  <h3>${esc(e.title)}</h3><p>${ext(e.html)}</p>${e.links.length ? `<div class="links">${e.links.map(btn).join('')}</div>` : ''}</article>`

const V = {
  about: () => `<blockquote class="motto">${content.about[0].replace(/<\/?b>/g, '')}</blockquote>
    <div class="prose"><p>${content.about[1]}</p><p>${content.about[2]}</p></div>
    <img class="biglogo" src="/brand/logoexpresso-black.svg" alt="Expresso, Literary and Arts Club, NIT Patna" loading="lazy">
    <p class="links"><a class="btn ink" href="#team">Meet the team</a><a class="btn ink" href="#events">Apply here for events</a></p>`,
  words: () => `<section class="typer" aria-label="Typing challenge"><p>Take a seat at the typewriter. Type the passage below; the carriage outside moves with you.</p>
    <div class="pick">${content.quotes.map((q, i) => `<button data-q="${i}" aria-pressed="${!i}">${esc(q.by.replace('- ', ''))}</button>`).join('')}</div>
    <label class="sheet"><span class="line"></span><textarea aria-label="Type here" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea></label><p class="score" role="status">Click the paper and start typing.</p></section>
    ${content.quotes.map(q => `<figure class="quote">${pic(q.img, '')}<blockquote>${esc(q.text)}</blockquote><figcaption>${esc(q.by)}</figcaption></figure>`).join('')}`,
  faq: () => `<div class="faqs">${content.faq.map((f, i) => `<details ${i ? '' : 'open'}><summary><b>${i + 1}</b><span>${esc(f.q)}</span></summary><p>${ext(f.html)}</p></details>`).join('')}</div>`,
  team: () => content.team.map(g => `<section class="crew"><h3>${esc(g.title.replace('bearers', 'BEARERS'))}</h3><ul>${g.people.map(p => `<li>${pic(p.photo, p.name)}<div>${p.role ? `<em>${esc(p.role)}</em>` : ''}<strong>${esc(p.name)}</strong>${p.detail ? `<span>${esc(p.detail)}</span>` : ''}
    ${p.links.length ? `<p>${p.links.map(([k, h]) => `<a href="${esc(h)}" ${k === 'mail' ? '' : 'target="_blank" rel="noopener"'} aria-label="${esc(p.name)}, ${k}">${icon(k)}</a>`).join('')}</p>` : ''}</div></li>`).join('')}</ul></section>`).join(''),
  events: () => content.events.map(g => `<section class="evs"><h3 class="group">${esc(g.title.replace(/\.\./g, ' ').replace('FUN😍', 'FUN😍 ').trim())}</h3><div class="cols">${g.items.map(eventCard).join('')}</div></section>`).join('') + `<p class="links"><a class="btn ink" href="#sahitya">See the Sahitya Varta programme</a></p>`,
  sahitya: () => `${pic(content.sahitya.img, 'Sahitya Varta', 'class="wide"')}<div class="cols">${content.sahitya.items.map(eventCard).join('')}</div><p class="links"><a class="btn ink" href="/docs/sahitya-varta-rulebook.pdf" target="_blank">Rulebook</a></p>`,
  contact: () => `<a class="mailto" href="mailto:expresso.nit@gmail.com">expresso.nit<wbr>@gmail.com</a>
    <form class="letter"><label>What is it about?<select name="s"><option>Share my work</option><option>Joining Expresso</option><option>Events</option><option>Something else</option></select></label>
    <label>Your letter<textarea name="b" rows="5" required></textarea></label><button class="btn ink">Open in your mail app</button></form>
    <div class="prose"><p><strong>About the Club</strong><br>This is the official club of NIT Patna named Expresso NITP related to Literary and Arts.</p><p><strong>NIT Patna</strong><br><a href="${MAP}" target="_blank" rel="noopener">Bihar, India</a></p></div>
    <p class="links"><a class="btn ink" href="${IG}" target="_blank" rel="noopener">${icon('instagram')}Instagram</a><a class="btn ink" href="${FB}" target="_blank" rel="noopener">${icon('facebook')}Facebook</a><a class="btn ink" href="${GH}" target="_blank" rel="noopener">${icon('github')}GitHub</a></p>`,
  gallery: () => { const n = {}; content.art.forEach(a => { const k = artist(a.by); if (k) n[k] = (n[k] || 0) + 1 }); return `<div class="pick" role="group" aria-label="Filter by artist"><button data-a="" aria-pressed="true">Everyone ${content.art.length}</button>${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, c]) => `<button data-a="${k}" aria-pressed="false">${k} ${c}</button>`).join('')}</div><div class="wall"></div>` },
}

export function mount(el, id, world, close) {
  const s = SECTIONS.find(p => p.id === id)
  el.className = 'p-' + id; el.style.setProperty('--c', s.color); el.style.setProperty('--on', s.on)
  el.innerHTML = `<div class="head"><button class="btn back" data-close><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg>Back to the page</button><h2 id="ptitle">${s.title}</h2></div><div class="body">${V[id]()}${foot}</div>`
  el.querySelector('[data-close]').onclick = close
  el.scrollTop = 0
  if (id === 'gallery') wall(el)
  if (id === 'words') typer(el, world)
  if (id === 'contact') el.querySelector('form').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); location.href = `mailto:expresso.nit@gmail.com?subject=${encodeURIComponent(f.get('s'))}&body=${encodeURIComponent(f.get('b'))}` }
  el.onclick = e => { const b = e.target.closest('[data-set]'); if (b) lightbox(b.dataset.set.split('|').map(i => ({ img: i, by: b.dataset.cap })), +(b.dataset.i || 0)) }
}

function wall(el) {
  const w = el.querySelector('.wall'); let list
  const draw = a => {
    list = content.art.filter(x => !a || artist(x.by) === a)
    const n = el.clientWidth > 900 ? 4 : el.clientWidth > 560 ? 3 : 2, cols = [...Array(n)].map(() => ({ h: 0, s: '' }))
    list.forEach((x, i) => { const c = cols.reduce((p, q) => q.h < p.h - .01 ? q : p); c.h += x.h / x.w + .16; c.s += `<button data-n="${i}" aria-label="Open artwork by ${esc(x.by)}">${pic(x.img, 'Artwork by ' + x.by, `width="${x.w}" height="${x.h}"`)}<span>${esc(x.by)}</span></button>` })
    w.innerHTML = cols.map(c => `<div>${c.s}</div>`).join('')
  }
  draw('')
  w.onclick = e => { const b = e.target.closest('[data-n]'); if (b) lightbox(list, +b.dataset.n) }
  el.querySelector('.pick').onclick = e => { const b = e.target.closest('button'); if (!b) return; el.querySelectorAll('.pick button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(b.dataset.a) }
}

export function lightbox(list, i) {
  const d = document.querySelector('#box'), show = () => {
    const x = list[i]
    d.innerHTML = `<figure><img src="/img/${x.img}.webp" style="background-image:url(/img/${x.img}.s.webp)" alt="${esc(x.by)}"><figcaption>${esc(x.by)}${list.length > 1 ? `<span>${i + 1} / ${list.length}</span>` : ''}</figcaption></figure><button class="btn gold x">Close</button>${list.length > 1 ? '<button class="nav prev" aria-label="Previous"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><button class="nav next" aria-label="Next"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button>' : ''}`
  }, go = n => { if (list.length < 2) return; i = (i + n + list.length) % list.length; show(); snd.page() }
  show(); if (!d.open) d.showModal()
  d.onclick = e => { if (e.target.closest('.prev')) go(-1); else if (e.target.closest('.next')) go(1); else if (e.target.closest('.x') || e.target === d || e.target.tagName === 'FIGURE') d.close() }
  d.onkeydown = e => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); e.stopPropagation() }
  let sx = null; d.ontouchstart = e => { sx = e.touches.length === 1 ? e.touches[0].clientX : null }; d.ontouchend = e => { if (sx !== null) { const m = e.changedTouches[0].clientX - sx; if (Math.abs(m) > 50) go(m > 0 ? -1 : 1) } sx = null }
}

function typer(el, world) {
  const line = el.querySelector('.line'), ta = el.querySelector('.sheet textarea'), score = el.querySelector('.score'); let q, t0, last = 0
  const draw = () => {
    const v = ta.value, t = q.text; let bad = 0, out = ''
    for (let i = 0; i < t.length; i++) { const c = i < v.length ? (v[i] === t[i] ? 'ok' : (bad++, 'no')) : i === v.length ? 'cur' : ''; out += c ? `<i class="${c}">${esc(t[i])}</i>` : esc(t[i]) }
    line.innerHTML = out; if (world) world.typing = v.length || null
    if (!v.length) return
    const min = (performance.now() - t0) / 60000, wpm = Math.round(v.length / 5 / Math.max(min, .02)), acc = Math.round((1 - bad / v.length) * 100)
    if (v.length >= t.length) { ta.disabled = true; snd.ding(); const best = Math.max(wpm, +(localStorage.ex_wpm || 0)); localStorage.ex_wpm = best; score.innerHTML = `<b>${wpm} words a minute, ${acc}% accurate.</b> Your best is ${best}. Pick another writer to go again.` }
    else score.textContent = `${wpm} words a minute, ${acc}% accurate`
  }
  const start = i => { q = content.quotes[i]; ta.value = ''; ta.disabled = false; t0 = 0; last = 0; score.textContent = 'Click the paper and start typing.'; draw() }
  ta.oninput = () => { ta.value = ta.value.replace(/[\u2018\u2019]/g, "'").replace(/\n/g, ' ').slice(0, q.text.length); if (!t0) t0 = performance.now(); if (ta.value.length > last) { snd.wake(); snd.clack(); if (ta.value.length % 45 === 0) snd.ding() } last = ta.value.length; draw() }
  el.querySelector('.typer .pick').onclick = e => { const b = e.target.closest('button'); if (!b) return; el.querySelectorAll('.typer .pick button').forEach(x => x.setAttribute('aria-pressed', x === b)); start(+b.dataset.q); ta.focus() }
  start(0)
}

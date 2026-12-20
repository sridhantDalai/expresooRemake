// Plain reading pages: the club page and the side sheet. All wording comes from content.json.
import { content, esc, pic, ext, btn, icon, artist, lightbox, IG, FB, GH, MAP } from './lib.js'

export const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const KIND = { art: ['AMORE', 'DIGITAL ART WORKSHOP', 'INKTOBER 2020', 'WATER COLOR PAINTING WORKSHOP', 'SKETCHING WORKSHOP', 'INKTOBER 2019'], literature: ['Sahitya Varta', 'LIVE WEBINAR (TALKSHOW)', 'OPEN MIC'], debate: ['WAR OF WORDS', 'TURN COAT', 'MOCK MUN SESSION', 'MOCK PARLIAMENTARY DEBATE'] }
export const all = content.events.flatMap(g => g.items.map(e => Object.assign(e, { group: g.title.replace(/\.\./g, ' ').replace('FUN😍', 'FUN😍 ').trim(), slug: slug(e.title) })))
export const ofKind = k => k ? all.filter(e => KIND[k].includes(e.title)) : all
const [vak, ...lit] = content.sahitya.items

const card = e => `<article class="event" id="e-${e.slug || slug(e.title)}">
  <button class="shot" data-set="${e.images.join('|')}" data-cap="${esc(e.title)}" aria-label="Open photos of ${esc(e.title)}">${pic(e.images[0], e.title + ' poster')}</button>
  ${e.images.length > 1 ? `<div class="thumbs">${e.images.slice(1).map((s, i) => `<button data-set="${e.images.join('|')}" data-i="${i + 1}" data-cap="${esc(e.title)}" aria-label="Photo ${i + 2}">${pic(s, '')}</button>`).join('')}</div>` : ''}
  <h3>${esc(e.title)}</h3><p>${ext(e.html)}</p>${e.links.length || e.title === 'Sahitya Varta' ? `<p class="links">${e.links.map(btn).join('')}${e.title === 'Sahitya Varta' ? '<a class="btn" href="#literature/sahitya">See the programme</a>' : ''}</p>` : ''}</article>`
const rule = '<p class="links"><a class="btn" href="/docs/sahitya-varta-rulebook.pdf" target="_blank">Rulebook</a></p>'

export function sheet(page, key) {
  const one = all.find(e => e.slug === key); if (one) return [one.group, card(one)]
  if (key === 'sahitya') return ['Sahitya Varta', pic(content.sahitya.img, 'Sahitya Varta', 'class="wide"') + content.sahitya.items.map(card).join('') + rule]
  if (page === 'art' && key === 'list') { const n = {}; content.art.forEach(a => { const k = artist(a.by); if (k) n[k] = 1 }); return ['Gallery', `<label class="sel"><span class="sr">Artist</span><select data-wall>${artists()}</select></label><div class="wall"></div>`] }
  if (page === 'art') return ['Art events', ofKind('art').map(card).join('')]
  if (page === 'literature') return ['Literary events', ofKind('literature').map(card).join('') + lit.map(card).join('') + rule]
  if (page === 'debate') return ['Debate events', ofKind('debate').map(card).join('') + card(vak) + rule]
  return ['Events', content.events.map(g => `<h3 class="group">${esc(g.items[0].group)}</h3>${g.items.map(card).join('')}`).join('')]
}
export const quotesHtml = () => content.quotes.map(q => `<figure class="quote">${pic(q.img, '')}<blockquote>${esc(q.text)}</blockquote><figcaption>${esc(q.by)}</figcaption></figure>`).join('')
export const artists = () => { const n = {}; content.art.forEach(a => { const k = artist(a.by); if (k) n[k] = (n[k] || 0) + 1 }); return `<option value="">All artists (${content.art.length})</option>` + Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, c]) => `<option value="${esc(k)}">${esc(k)} (${c})</option>`).join('') }

export function bind(el) {
  el.onclick = e => { const b = e.target.closest('[data-set]'); if (b) lightbox(b.dataset.set.split('|').map(i => ({ img: i, by: b.dataset.cap })), +(b.dataset.i || 0)) }
  const s = el.querySelector('[data-wall]'), w = el.querySelector('.wall'); if (!s) return
  let list; const draw = a => {
    list = content.art.filter(x => !a || artist(x.by) === a); const n = el.clientWidth > 620 ? 3 : 2, cols = [...Array(n)].map(() => ({ h: 0, s: '' }))
    list.forEach((x, i) => { const c = cols.reduce((p, q) => q.h < p.h - .01 ? q : p); c.h += x.h / x.w + .18; c.s += `<button data-n="${i}" aria-label="Open artwork by ${esc(x.by)}">${pic(x.img, 'Artwork by ' + x.by, `width="${x.w}" height="${x.h}"`)}<span>${esc(x.by)}</span></button>` }); w.innerHTML = cols.map(c => `<div>${c.s}</div>`).join('')
  }
  draw(''); s.onchange = () => draw(s.value); w.onclick = e => { const b = e.target.closest('[data-n]'); if (b) lightbox(list, +b.dataset.n) }
}

const person = p => `<li>${pic(p.photo, p.name)}<div>${p.role ? `<em>${esc(p.role)}</em>` : ''}<strong>${esc(p.name)}</strong>${p.detail ? `<span>${esc(p.detail)}</span>` : ''}${p.links.length ? `<p>${p.links.map(([k, h]) => `<a href="${esc(h)}" ${k === 'mail' ? '' : 'target="_blank" rel="noopener"'} aria-label="${esc(p.name)}, ${k}">${icon(k)}</a>`).join('')}</p>` : ''}</div></li>`
export function club(el) {
  el.innerHTML = `<div class="hero" data-pass><div class="slot" data-pass></div><div><h2>About Expresso</h2><blockquote>${content.about[0].replace(/<\/?b>/g, '')}</blockquote></div></div>
  <div class="page"><section class="about"><p>${content.about[1]}</p><p>${content.about[2]}</p></section>
  <nav class="jump" aria-label="On this page"><a href="#team">Team</a><a href="#faq">FAQ</a><a href="#contact">Contact</a></nav>
  <section id="c-team" class="team"><h2>Team</h2>${content.team.map(g => `<h3>${esc(g.title.replace('bearers', 'BEARERS'))}</h3><ul class="n${Math.min(8, g.people.length)}">${g.people.map(person).join('')}</ul>`).join('')}</section>
  <section id="c-faq" class="faq"><h2>FAQ</h2><div>${content.faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${ext(f.html)}</p></details>`).join('')}</div></section>
  <section id="c-contact" class="contact"><div><h2>Contact</h2><a class="mailto" href="mailto:expresso.nit@gmail.com">expresso.nit<wbr>@gmail.com</a>
    <p><strong>About the Club</strong><br>This is the official club of NIT Patna named Expresso NITP related to Literary and Arts.</p><p><strong>NIT Patna</strong><br><a href="${MAP}" target="_blank" rel="noopener">Bihar, India</a></p>
    <p class="links"><a class="btn" href="${IG}" target="_blank" rel="noopener">${icon('instagram')}Instagram</a><a class="btn" href="${FB}" target="_blank" rel="noopener">${icon('facebook')}Facebook</a><a class="btn" href="${GH}" target="_blank" rel="noopener">${icon('github')}GitHub</a></p></div>
    <form><label>What is it about?<select name="s"><option>Share my work</option><option>Joining Expresso</option><option>Events</option><option>Something else</option></select></label><label>Your letter<textarea name="b" rows="6" required></textarea></label><button class="btn fill">Open in your mail app</button></form></section>
  <footer><img src="/brand/logoexpresso-white.svg" alt="Expresso, Literary and Arts Club, NIT Patna" loading="lazy"><span>© Expresso NITP 2021</span></footer></div>`
  el.querySelector('form').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); location.href = `mailto:expresso.nit@gmail.com?subject=${encodeURIComponent(f.get('s'))}&body=${encodeURIComponent(f.get('b'))}` }
}

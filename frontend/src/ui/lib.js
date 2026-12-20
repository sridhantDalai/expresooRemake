import content from '../content.json'
export { content }
export const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
export const pic = (s, alt, extra = '') => `<img src="/img/${s}.s.webp" alt="${esc(alt)}" loading="lazy" decoding="async" ${extra}>`
export const ext = h => h.replace(/<a href="(http[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener"')
export const btn = l => `<a class="btn" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)}</a>`
export const ICON = {
  mail: '<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>', facebook: '<path d="M14 21v-8h3l.5-3.5H14V7.4c0-1 .4-1.7 1.8-1.7h1.8V2.6A22 22 0 0 0 15 2.500c-2.700 0-4.500 1.600-4.500 4.500v2.500h-3V13h3v8z"/>',
  instagram: '<rect x="3.500" y="3.500" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>', linkedin: '<path d="M4 9v11M4 4.500h.01M9.500 20V9m0 5c0-3 1.700-5 4.500-5s4.500 1.500 4.500 5v6"/>',
  github: '<path d="M9 20c-4 1.200-4-2-6-2.500M15 22v-3.500c0-1 .1-1.400-.5-2 2.800-.3 5.500-1.400 5.500-6a4.600 4.600 0 0 0-1.300-3.200 4.200 4.200 0 0 0-.1-3.200s-1.100-.3-3.500 1.300a12.300 12.300 0 0 0-6.200 0C6.500 3.800 5.400 4.100 5.400 4.100a4.200 4.200 0 0 0-.1 3.200A4.600 4.600 0 0 0 4 10.500c0 4.600 2.700 5.700 5.500 6-.6.600-.6 1.200-.5 2V22"/>',
}
export const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`
export const IG = 'https://instagram.com/expresso_nitp?igshid=17svyt8qfdx46'
export const FB = 'https://www.facebook.com/expresso.nitp/'
export const GH = 'https://github.com/Expresso-NITP'
export const MAP = 'https://www.google.com/maps/place/National+Institute+of+Technology+Patna,+Patna+University+Campus,+Patna,+Bihar+800005/@25.6204054,85.1694904,17z/data=!3m1!4b1!4m5!3m4!1s0x39ed58dce1098af7:0xd3ab2e3afc171805!8m2!3d25.6207284!4d85.1728858'
// the old credits spell some names several ways; the captions keep them, the filter groups them
export const artist = by => { const n = by.toUpperCase(); if (/TAN+ZEEL|THATXEEL/.test(n)) return 'Tanzeel'; if (/PUR/.test(n)) return 'Purnendu'; if (/NITIN/.test(n)) return 'Nitin'; if (/AKASH DEEP/.test(n)) return 'Akash Deep'; return n.startsWith('_') ? '' : n.split(' ').map(w => w[0] + w.slice(1).toLowerCase()).join(' ') }

export function lightbox(list, i) {
  const d = document.querySelector('#box'), show = () => {
    const x = list[i]
    d.innerHTML = `<figure><img src="/img/${x.img}.webp" style="background-image:url(/img/${x.img}.s.webp)" alt="${esc(x.by)}"><figcaption>${esc(x.by)}${list.length > 1 ? `<span>${i + 1} / ${list.length}</span>` : ''}</figcaption></figure><button class="btn x">Close</button>${list.length > 1 ? '<button class="nav prev" aria-label="Previous"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><button class="nav next" aria-label="Next"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button>' : ''}`
  }, go = n => { if (list.length < 2) return; i = (i + n + list.length) % list.length; show() }
  show(); if (!d.open) d.showModal()
  d.onclick = e => { if (e.target.closest('.prev')) go(-1); else if (e.target.closest('.next')) go(1); else if (e.target.closest('.x') || e.target === d || e.target.tagName === 'FIGURE') d.close() }
  d.onkeydown = e => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); e.stopPropagation() }
  let sx = null; d.ontouchstart = e => { sx = e.touches.length === 1 ? e.touches[0].clientX : null }; d.ontouchend = e => { if (sx !== null) { const m = e.changedTouches[0].clientX - sx; if (Math.abs(m) > 50) go(m > 0 ? -1 : 1) } sx = null }
}


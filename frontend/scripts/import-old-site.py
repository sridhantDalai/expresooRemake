"""Extracts every piece of content from the old Expresso site into src/content.json
and converts its photos to WebP. Text is copied verbatim; only decorative unicode
"maths" letters (which show as boxes on many phones) become real bold letters."""
import json,re,os,sys,unicodedata
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
from bs4 import BeautifulSoup,NavigableString,Comment
from PIL import Image,ImageOps
OLD=Path(sys.argv[1]); HERE=Path(__file__).resolve().parent.parent; OUT=HERE/'public/img'
jobs={}
def img(path,kind,big=1600,small=560):
    p=(OLD/path).resolve()
    slug=kind+'/'+re.sub(r'[^a-z0-9]+','-',p.stem.lower()).strip('-')
    while slug in jobs and jobs[slug][0]!=str(p): slug+='x'
    jobs[slug]=(str(p),big,small); return slug
def work(a):
    slug,(p,big,small)=a
    i=Image.open(p); i.draft('RGB',(big,big)); i=ImageOps.exif_transpose(i)
    if i.mode in('P','LA','RGBA'):
        i=i.convert('RGBA'); b=Image.new('RGBA',i.size,'white'); b.alpha_composite(i); i=b
    i=i.convert('RGB'); o=OUT/slug; o.parent.mkdir(parents=True,exist_ok=True)
    b=i.copy(); b.thumbnail((big,big),Image.LANCZOS); b.save(str(o)+'.webp',quality=80,method=4)
    s=i.copy(); s.thumbnail((small,small),Image.LANCZOS); s.save(str(o)+'.s.webp',quality=76,method=4)
    return slug,b.size
MATH=re.compile('[\U0001D400-\U0001D7FF]+(?:[ .]*[\U0001D400-\U0001D7FF]+)*')
def esc(t): return t.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')
def txt(t): return re.sub(r'\s+',' ',unicodedata.normalize('NFKC',t) if MATH.search(t) else t)
def html(n):
    o=''
    for c in n.children:
        if isinstance(c,Comment): continue
        if isinstance(c,NavigableString):
            s=re.sub(r'\s+',' ',str(c)); k=0
            for m in MATH.finditer(s):
                o+=esc(s[k:m.start()])+'<b>'+esc(unicodedata.normalize('NFKC',m.group()))+'</b>'; k=m.end()
            o+=esc(s[k:])
        elif c.name=='br': o+='<br>'
        elif c.name=='a':
            i=html(c)
            if i.strip(): o+=f'<a href="{link(c["href"])}">{i}</a>' if c.get('href') else i
        elif c.name in('span','b','mark','h'): o+='<b>'+html(c)+'</b>' if c.get_text().strip() else html(c)
        elif c.name=='p': o+='<br>'+html(c)+'<br>'
        else: o+=html(c)
    return o
def link(h):
    h=h.strip().replace('mailto:mailto:','mailto:')
    if 'Rulebook.pdf' in h: return '/docs/sahitya-varta-rulebook.pdf'
    if '@nitp.ac.in' in h and not h.startswith('mailto:'): return 'mailto:'+h
    if 'team_members' in h: return '#team'
    if 'events.html' in h: return '#events'
    return h
def clean(h):
    h=re.sub(r'<b>Instagram Page</b>','<a href="https://www.instagram.com/expresso_nitp/">Instagram Page</a>',h) if 'instagram.com/expresso_nitp' not in h else h
    h=re.sub(r'(\s*<br>\s*){3,}','<br><br>',h); h=re.sub(r'^(\s|<br>)+|(\s|<br>)+$','',h)
    return re.sub(r'\s+([.])','\\1',h).strip()
def soup(p): return BeautifulSoup((OLD/p).read_text(encoding='utf8'),'html.parser')
def src(p): return 'html_file/'+p
ev=soup('html_file/event.html')
modals={}
for m in ev.select('div.modal'):
    t=m.select_one('h5').get_text(' ',strip=True)
    modals[t]=[img(src(i['src']),'events') for i in m.select('.carousel-inner img') if i.get('src')]
def cards(s):
    r=[]
    for c in s.select('.project-card'):
        info=c.select_one('.project-card__info'); t=txt(info.h3.get_text(' ',strip=True)); info.h3.extract()
        btn=[]
        for b in info.select('a.btn,button'):
            if b.name=='a': btn.append({'label':b.get_text(strip=True),'href':link(b['href'])})
            b.extract()
        pics=[img(src(c.select_one('img')['src']),'events')]
        for x in modals.get(t,[]):
            if x not in pics: pics.append(x)
        r.append({'title':t,'html':clean(html(info)),'links':btn,'images':pics})
    return r
allc=[]; groups=[]
heads=[h for h in ev.select('h2')]
for h in heads:
    title=txt(h.get_text(' ',strip=True)); sec=[]
    for e in h.find_all_next():
        if e.name=='h2': break
        if 'project-card' in (e.get('class') or []): sec.append(e)
    w=BeautifulSoup('<div></div>','html.parser')
    for s in sec: w.div.append(s.__copy__())
    groups.append({'title':title,'items':cards(w)})
sv=cards(soup('html_file/Sahitya Varta.html'))
svb=img('images/Events/sahitya varta.png','events')
def team(p):
    s=soup(p); out=[]; cur=None
    for e in s.select('h2,.post-cards__card'):
        if e.name=='h2': cur={'title':e.get_text(strip=True).replace('👈',''),'people':[]}; out.append(cur); continue
        ls=[]
        for a in e.select('.footer-icons a'):
            h=link(a['href']); ls.append([next(k for k in('mail','github','facebook','instagram','linkedin') if k in h),h])
        ds=[x.get_text(' ',strip=True) for x in e.select('.post-cards__info p,.post-cards__info1 p') if x.get_text(strip=True)]
        role=e.select_one('.post-cards__date1'); role=role.get_text(strip=True) if role else ''
        if role: ds=[d for d in ds if d!=role]
        cur['people'].append({'role':role,'name':ds[0],'detail':' '.join(ds[1:]),'photo':img(src(e.img['src']),'team',900,560),'links':ls})
    return [g for g in out if g['people']]
tm=team('html_file/team_members.html')+team('html_file/bearers2020-21.html')
g=soup('Art_Gallery/gallery.html'); css=(OLD/'Art_Gallery/css/gallery.css').read_text(encoding='utf8')
thumb={}
for a,b in re.findall(r'\.img(\d+)\s*\{[^}]*?thumbs/img(\d+)',css): thumb[a]=b
art=[]
for d in g.select('.gallery-img'):
    n=d['class'][1][3:]; f=thumb[n]
    p=f'Art_Gallery/Img/img{f}.jpg'
    if not (OLD/p).exists(): p=f'Art_Gallery/thumbs/img{f}.jpg'
    art.append({'img':img(p,'art'),'by':d.get_text(strip=True)})
home=soup('home.html'); qs=[]
for c in home.select('.project-card'):
    q={'text':re.sub(r'\s+',' ',c.h3.get_text(strip=True)),'by':c.p.get_text(strip=True),'img':img(c.img['src'],'quotes')}
    if q not in qs: qs.append(q)
ab=[clean(html(p)) for p in home.select('#About .expresso p') if p.get_text(strip=True)]
fq=[]
for c in soup('html_file/faq.html').select('.card'):
    h=c.h5; h.select_one('.badge').extract()
    for x in h.select('.more'): x.extract()
    q=re.sub(r'\s+',' ',h.get_text(' ')).strip()
    fq.append({'q':q,'html':'<br><br>'.join(clean(html(p)) for p in c.select('.card-body p'))})
data={'about':ab,'quotes':qs,'events':groups,'sahitya':{'title':'SAHITYA VARTA','img':svb,'items':sv},'team':tm,'art':art,'faq':fq}
if __name__=='__main__':
    with ProcessPoolExecutor(6) as ex: dims=dict(ex.map(work,jobs.items(),chunksize=4))
    for a in art: a['w'],a['h']=dims[a['img']]
    data['dims']={k:v for k,v in dims.items() if k.startswith('events')}
    (HERE/'src/content.json').write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')
    print(len(art),'artworks',[(x['title'],len(x['people'])) for x in tm],[(x['title'],[i['title'] for i in x['items']]) for x in groups],len(fq),len(jobs),'images')

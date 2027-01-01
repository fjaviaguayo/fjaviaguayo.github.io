"""Fail the build for broken internal links, inconsistent metadata, or missing content."""
from pathlib import Path
from urllib.parse import urlparse,unquote
from html.parser import HTMLParser
import xml.etree.ElementTree as ET
import re,json
from PIL import Image
root=Path(__file__).resolve().parent
out=root/'_site'
origin='https://javieraguayo.net'
raw=(root/'content.js').read_text()
data=json.loads(re.fullmatch(r'\s*window\.PUBLICATION\s*=\s*([\s\S]*?)\s*;\s*',raw)[1])
class Parse(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.meta={};self.links=[];self.canonical=None;self.h1s=0;self.in_main=False;self.maintext=[];self.ld=[];self.in_ld=False
    def handle_starttag(self,t,attrs):
        a=dict(attrs)
        if t=='meta':
            self.meta[a.get('property',a.get('name',''))]=a.get('content')
        if t=='link' and a.get('rel')=='canonical':self.canonical=a['href']
        if t in ('a','link','script','img'):
            ref=a.get('href') or a.get('src')
            if ref:self.links.append(ref)
        if t=='main':self.in_main=True
        if t=='h1':self.h1s+=1
        if t=='script' and a.get('type')=='application/ld+json':self.in_ld=True
    def handle_endtag(self,t):
        if t=='main':self.in_main=False
        if t=='script':self.in_ld=False
    def handle_data(self,txt):
        if self.in_main:self.maintext.append(txt)
        if self.in_ld:self.ld.append(txt)
def get(path):
    parser=Parse()
    parser.feed(path.read_text())
    return parser
def check(p):
    parser=get(p)
    rel=p.relative_to(out).as_posix()
    canonical=origin+'/'+rel.removesuffix('index.html')
    assert parser.canonical==canonical,(p,parser.canonical,canonical)
    assert parser.meta['og:url']==canonical
    assert parser.meta.get('og:title') and parser.meta.get('description') and parser.meta.get('og:description')
    assert parser.h1s==1 and ''.join(parser.maintext).strip(),p
    image=parser.meta['og:image']
    assert image.startswith(origin+'/social/')
    with Image.open(out/urlparse(image).path.lstrip('/')) as im:assert im.size==(1200,627) and im.format=='JPEG'
    for ref in parser.links:
        u=urlparse(ref)
        if not ref.startswith('/') or u.netloc:continue
        dest=out/unquote(u.path).lstrip('/')
        assert dest.exists(),(p,ref)
        if dest.is_dir():assert (dest/'index.html').is_file(),(p,ref)
    return canonical,parser
expected={}
for p in sorted(out.rglob('index.html')):
    link,parser=check(p);expected[link]=parser
sitemap=ET.parse(out/'sitemap.xml')
locs={el.text for el in sitemap.findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
assert locs==set(expected)
assert (out/'robots.txt').read_text().find(origin+'/sitemap.xml')!=-1
assert get(out/'editor.html').meta.get('robots')=='noindex,nofollow'
assert get(out/'404.html').meta.get('robots')=='noindex'
home=(out/'index.html').read_text()
assert 'data-static-site="true"' in home
assert '/privacy/' in home
for a in data['articles']:
    url=origin+'/analysis/'+a['id']+'/'
    page=expected[url]
    assert page.meta['og:title']==a['title']
    assert page.meta['og:type']=='article'
    assert a['title'] in ''.join(page.maintext)
    if a.get('body'):assert 'article-body' in (out/'analysis'/a['id']/'index.html').read_text()
    schema=json.loads(''.join(page.ld))
    assert schema['headline']==a['title'] and schema['url']==url and schema['@type']=='Article'
    assert '/analysis/'+a['id']+'/' in home or '/analysis/'+a['id']+'/' in (out/'analysis/index.html').read_text()
privacy=(out/'privacy/index.html').read_text()
for text in ('ImprovMX','Gmail','GitHub Pages','Federal Act on Data Protection',data.get('contactEmail') or 'contact@javieraguayo.net'):
    assert text in privacy
assert len({p.meta['og:image'] for p in expected.values()})==len(expected)
print('PASS:',len(expected),'crawlable HTML pages, distinct social images, sitemap, article bodies, metadata, privacy, noindex and internal assets.')

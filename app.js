(() => {
'use strict';
const model=window.PublicationModel, main=document.getElementById('main');
const published=model.normalize(window.PUBLICATION);
let data=published,draftMode=false;
const draftRequested=new URLSearchParams(location.search).get('draft')==='1';
try{if(draftRequested){const saved=JSON.parse(localStorage.getItem(model.draftKey)||'null');if(saved&&saved.content&&saved.base===model.fingerprint(published)){data=model.normalize(saved.content);draftMode=true;}}}catch{}
const clean=document.body.dataset?.staticSite==='true'&&!draftRequested;
const view=window.PublicationView.create(model,data,{clean});
const {esc,safeUrl}=view,enc=encodeURIComponent;
if(draftRequested&&document.head){
 const robots=document.createElement('meta');robots.name='robots';robots.content='noindex,nofollow';document.head.append(robots);
}
if(draftMode){const banner=document.createElement('div');banner.className='draft-banner';banner.textContent='Draft preview on this device — not published';const link=document.createElement('a');link.href='/editor.html';link.textContent='Return to editor';banner.append(link);document.body.prepend(banner);}
const navigation=document.querySelector('.nav-links');
const footerNavigation=document.getElementById('footer-navigation'),footerNote=document.getElementById('footer-note');
if(!clean){
 if(navigation)navigation.replaceChildren(...data.navigation.filter(x=>x.visible).map(n=>{const a=document.createElement('a');a.href=view.link(n.key);a.dataset.page=n.key;a.textContent=n.label;return a;}));
 if(footerNavigation)footerNavigation.replaceChildren(...data.navigation.filter(x=>x.visible&&x.key!=='home').map(n=>{const a=document.createElement('a');a.href=view.link(n.key);a.textContent=n.label;return a;}));
 if(footerNote){const personal=document.createElement('span');personal.textContent='Personal publication';footerNote.replaceChildren(personal);if(data.disclaimer){const a=document.createElement('a');a.href=view.link('about/disclaimer');a.textContent='Disclaimer';footerNote.append(a);}const a=document.createElement('a');a.href=view.link('privacy');a.textContent='Privacy & legal notice';footerNote.append(a);}
 // A generated home page also serves local draft previews.
 if(document.body.dataset?.staticSite==='true'){
  const brand=document.querySelector('.brand'),footerBrand=document.querySelector('.footer-brand');
  if(brand)brand.href='#home';if(footerBrand)footerBrand.href='#home';
 }
}
let selected='All',selectedSource='';
function bindArchive(route){
 if(route==='analysis'){
  const buttons=main.querySelectorAll('[data-filter]');
  buttons.forEach(b=>b.onclick=()=>{
   selected=b.dataset.filter;
   buttons.forEach(btn=>{const active=btn.dataset.filter===selected;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active))});
   const entries=view.matchingArticles(selected);
   document.getElementById('analysis-results').innerHTML=view.archiveArticles(entries);
   document.getElementById('analysis-count').textContent=view.itemCount(entries.length,'article');
  });
 }else if(route==='news'){
  const select=document.getElementById('news-source-filter');
  if(select)select.onchange=()=>{selectedSource=select.value;const entries=view.matchingNews(selectedSource);document.getElementById('news-results').innerHTML=view.archiveNewsList(entries);document.getElementById('news-count').textContent=view.itemCount(entries.length,'item');};
 }
}
function hashRoute(){
 let [route,id]=location.hash.slice(1).split('/');
 try{id=decodeURIComponent(id||'')}catch{id=''}
 return [route||'home',id];
}
function legacyRedirect(){
 if(!clean||!location.hash)return false;
 const [route,id]=hashRoute();
 if(route==='main'||route==='author-disclaimer'||!view.exists(route,id))return false;
 const url=view.pathFor(route,id);
 // Older hash bookmarks remain usable; the final address is shareable.
 location.replace(url);
 return true;
}
function render(initial=false){
 if(legacyRedirect())return;
 let [route,id]=clean?view.routeFromPath(location.pathname):hashRoute();
 if(route==='main'||route==='author-disclaimer')return;
 if(!clean&&route==='news'&&id&&window.history?.replaceState)window.history.replaceState(null,'','#news');
 const current=view.currentKey(route,id);
 document.querySelectorAll('[data-page]').forEach(a=>{const active=a.dataset.page===current;a.classList.toggle('active',active);active?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
 // Generated live HTML already contains the complete page. Do not reflow it on startup.
 if(!clean||!initial||main.innerHTML.trim()===''){
  main.innerHTML=view.page(route,id,selected,selectedSource);
 }
 bindArchive(route);
 document.title=view.pageInfo(route,id).title;
}
const menuToggle=document.getElementById('menu-toggle');
function menuOpen(v){menuToggle?.setAttribute('aria-expanded',String(v));navigation?.setAttribute('data-open',String(v));}
if(navigation)navigation.addEventListener('click',e=>{if(e.target.closest('a'))menuOpen(false)});
if(menuToggle)menuToggle.onclick=()=>menuOpen(menuToggle.getAttribute('aria-expanded')!=='true');
const toggle=document.getElementById('search-toggle'),box=document.getElementById('search-box'),input=document.getElementById('site-search'),results=document.getElementById('search-results');
function searchOpen(v){box.hidden=!v;toggle.setAttribute('aria-expanded',String(v));if(v)input.focus();else toggle.focus()}
toggle.onclick=()=>{menuOpen(false);searchOpen(box.hidden)};
document.getElementById('search-close').onclick=()=>searchOpen(false);
input.oninput=()=>{
 const q=input.value.trim().toLowerCase();if(!q){results.innerHTML='';return}
 const a=data.articles.filter(x=>[x.title,x.category,x.excerpt,x.body].join(' ').toLowerCase().includes(q)).map(x=>({title:x.title,href:view.link('article/'+enc(x.id))}));
 const n=data.news.filter(x=>[x.title,x.source].join(' ').toLowerCase().includes(q)).map(x=>({title:x.title,href:safeUrl(x.url),external:true})).filter(x=>x.href);
 const p=data.pages.filter(x=>[x.title,...x.blocks.map(b=>b.text)].join(' ').toLowerCase().includes(q)).map(x=>({title:x.title,href:view.link('page/'+enc(x.id))}));
 results.innerHTML=[...a,...n,...p].map(x=>'<a class="search-result" href="'+esc(x.href)+'"'+(x.external?' target="_blank" rel="noopener noreferrer" aria-label="'+esc(x.title+' (opens in a new tab)')+'"':'')+'>'+esc(x.title)+(x.external?' <span class="news-external-mark" aria-hidden="true">↗</span>':'')+'</a>').join('')||'<p class="empty">No results found.</p>';
};
results.onclick=e=>{if(e.target.closest('a')){box.hidden=true;toggle.setAttribute('aria-expanded','false')}};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!box.hidden)searchOpen(false);else if(menuToggle?.getAttribute('aria-expanded')==='true'){menuOpen(false);menuToggle.focus()}}});
function focusRoute(){
 const disclaimer=['#about/disclaimer','#author-disclaimer'].includes(location.hash)?document.getElementById('author-disclaimer'):null;
 if(disclaimer){disclaimer.focus({preventScroll:true});disclaimer.scrollIntoView({block:'start'});return}
 window.scrollTo(0,0);main.focus({preventScroll:true});
}
window.addEventListener('hashchange',()=>{menuOpen(false);if(clean){if(location.hash==='#author-disclaimer')focusRoute();else legacyRedirect();}else{render();focusRoute();}});
document.querySelector('.skip')?.addEventListener('click',e=>{e.preventDefault();main.focus();main.scrollIntoView({block:'start'});});
render(true);
if(['#about/disclaimer','#author-disclaimer'].includes(location.hash))focusRoute();
})();

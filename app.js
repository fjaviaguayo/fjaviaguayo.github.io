(() => {
const model=window.PublicationModel, main=document.getElementById('main');
const published=model.normalize(window.PUBLICATION);
let data=published,draftMode=false;
try{if(new URLSearchParams(location.search).get('draft')==='1'){const saved=JSON.parse(localStorage.getItem(model.draftKey)||'null');if(saved&&saved.content&&saved.base===model.fingerprint(published)){data=model.normalize(saved.content);draftMode=true;}}}catch{}
if(draftMode){const banner=document.createElement('div');banner.className='draft-banner';banner.textContent='Draft preview on this device — not published';const link=document.createElement('a');link.href='editor.html';link.textContent='Return to editor';banner.append(link);document.body.prepend(banner);}
const navigation=document.querySelector('.nav-links');
if(navigation){navigation.replaceChildren(...data.navigation.filter(x=>x.visible).map(n=>{const a=document.createElement('a');a.href='#'+n.key;a.dataset.page=n.key;a.textContent=n.label;return a;}));}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Match the footer to the visible menu, including any new custom pages.
const footerNavigation=document.getElementById('footer-navigation'),footerNote=document.getElementById('footer-note');
if(footerNavigation)footerNavigation.replaceChildren(...data.navigation.filter(x=>x.visible&&x.key!=='home').map(n=>{const a=document.createElement('a');a.href='#'+n.key;a.textContent=n.label;return a;}));
if(footerNote&&data.disclaimer){const a=document.createElement('a');a.href='#about/disclaimer';a.textContent='Disclaimer';footerNote.append(a);}
const enc=s=>encodeURIComponent(s);
const date=s=>{if(!s)return '';const d=new Date(s.length===7?s+'-01T12:00:00':s);return isNaN(d)?s:new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'}).format(d)};
const meta=a=>'<div class="meta"><span class="category">'+esc(a.category)+'</span>'+(a.date?'<span aria-hidden="true">·</span><span>'+esc(date(a.date))+'</span>':'')+'</div>';
const readingTime=a=>{const words=String(a.body||'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').trim().split(/\s+/).filter(Boolean).length;return words?Math.max(1,Math.ceil(words/230))+' min read':''};
// Preserve the underlying byline and dates; format their display only.
const exactDate=(y,m,d)=>{const dt=new Date(Date.UTC(y,m-1,d));return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(dt):''};
function bylineParts(a){
 const input=String(a.byline||'Javier Aguayo').trim();
 const match=input.match(/^(.*?)\s*[-–—·]\s*(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})$/);
 const precise=match?exactDate(+match[4],+match[3],+match[2]):'';
 let author=precise?match[1].trim():input;
 if(/^javier aguayo$/i.test(author))author='Javier Aguayo';
 const iso=String(a.date||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
 const publicationDate=precise||(iso?exactDate(+iso[1],+iso[2],+iso[3]):date(a.date));
 return {author,publicationDate:publicationDate||''};
}
const articleIllustrations={
 'de-risking':{src:'geneva-corraterie.webp',alt:'Swiss and Geneva flags along the historic buildings of Rue de la Corraterie, Geneva',width:960,height:720}
};
function featureIllustration(article){
 const image=articleIllustrations[article.id];
 if(!image)return '';
 return '<figure class="feature-illustration"><img src="'+esc(image.src)+'" alt="'+esc(image.alt)+'" width="'+image.width+'" height="'+image.height+'" fetchpriority="high"><figcaption><a href="https://commons.wikimedia.org/wiki/File:Gen%C3%A8ve_-_Immeubles_Rue_de_la_Corraterie.jpg" title="Photo by Aniacra, Wikimedia Commons" target="_blank" rel="noopener noreferrer">Aniacra</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · cropped</figcaption></figure>';
}
function featureArticle(a){
 const picture=featureIllustration(a);
 return '<article class="feature'+(picture?' feature-with-image':'')+'"><div class="feature-copy">'+meta(a)+'<h2><a href="#article/'+enc(a.id)+'">'+esc(a.title)+'</a></h2><p>'+esc(a.excerpt)+'</p><div class="feature-bottom"><a class="feature-link" href="#article/'+enc(a.id)+'">Read analysis <span aria-hidden="true">→</span></a>'+(readingTime(a)?'<span class="feature-duration">'+esc(readingTime(a))+'</span>':'')+'</div></div>'+picture+'</article>';
}
const article=(a)=>'<article class="article-item">'+meta(a)+'<h3><a href="#article/'+enc(a.id)+'">'+esc(a.title)+'</a></h3><p>'+esc(a.excerpt)+'</p><a class="small-link" href="#article/'+enc(a.id)+'">Read analysis</a></article>';
const news=(n)=>{
 const url=safeUrl(n.url);
 const title=esc(n.title);
 return '<article class="news-entry"><h3>'+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(n.title+' (opens in a new tab)')+'">'+title+' <span class="news-external-mark" aria-hidden="true">↗</span></a>':title)+'</h3>'+(n.source?'<div class="meta">'+esc(n.source)+'</div>':'')+(!url?'<div class="meta">Source link unavailable</div>':'')+'</article>';
};
const newsList=(limit)=>data.news.slice(0,limit??data.news.length).map(news).join('')||'<p class="empty">No news items yet.</p>';
const safeUrl=s=>{try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}};
function inlineMarkdown(s){
  let result='',last=0;
  const re=/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  for(const m of String(s).matchAll(re)){
    result+=esc(s.slice(last,m.index));
    if(m[1]){const url=safeUrl(m[2]);result+=url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(m[1])+'</a>':esc(m[1]);}
    else if(m[3])result+='<strong>'+esc(m[3])+'</strong>';
    else result+='<em>'+esc(m[4])+'</em>';
    last=m.index+m[0].length;
  }
  return result+esc(s.slice(last));
}
function renderArticleBody(a){
  if(a.bodyFormat!=='markdown')return '<div class="article-body">'+esc(a.body)+'</div>';
  return '<div class="article-body rich">'+a.body.split(/\n\s*\n/).filter(p=>p.trim()).map(p=>p.startsWith('## ')?'<h2'+(/^##\s+(?:\*\*)?References(?:\*\*)?\s*$/i.test(p)?' class="references-heading"':'')+'>'+inlineMarkdown(p.slice(3))+'</h2>':'<p>'+inlineMarkdown(p)+'</p>').join('')+'</div>';
}
let selected='All';
function authorPanel(){
  const photo=data.portrait==='portrait.jpg'?'<img src="portrait.jpg" alt="Javier Aguayo" width="403" height="576" loading="lazy">':'';
  return '<section class="author-panel"><div class="author-panel-inner">'+photo+'<div><h2>Javier Aguayo</h2><p>Banking &amp; compliance professional</p><a class="text-link" href="#about">About the author <span aria-hidden="true">↗</span></a></div></div></section>';
}
function home(){const f=data.articles.find(a=>a.featured)||data.articles[0];const more=data.articles.filter(a=>a!==f);
  main.innerHTML='<section class="intro"><h1>Swiss banking, regulation &amp; compliance.</h1><p>Independent analysis and perspectives from a compliance practitioner.</p></section><div class="layout"><div class="primary"><div class="section-head"><h2>Featured analysis</h2><a class="small-link" href="#analysis">All analysis <span aria-hidden="true">↗</span></a></div>'+(f?featureArticle(f):'<p class="empty">No articles yet.</p>')+'<section class="latest"><div class="section-head"><h2>Latest analysis</h2></div><div class="article-list homepage-articles">'+(more.map(article).join('')||'<p class="empty">More analysis coming soon.</p>')+'</div></section></div><aside class="side">'+authorPanel()+'<section class="news-sidebar"><div class="section-head"><h2>Regulatory news</h2></div>'+newsList(3)+'<a class="small-link all-news" href="#news">All regulatory news <span aria-hidden="true">↗</span></a></section></aside></div>';
}
function articlePage(a){
  const related=data.articles.filter(x=>x.id!==a.id).sort((x,y)=>Number(y.category===a.category)-Number(x.category===a.category)).slice(0,2);
  const i=data.articles.indexOf(a), prev=data.articles[i-1], next=data.articles[i+1];
  const byline=bylineParts(a);
  const txt=a.body?(a.bodyFormat==='markdown'?renderArticleBody(a):'<p>'+esc(a.excerpt)+'</p>'+renderArticleBody(a)):'<div class="notice">This article has not been added yet.</div>';
  return '<article class="page reading-page"><a class="back" href="#analysis">← Back to analysis</a><header class="reading-header">'+'<div class="meta"><span class="category">'+esc(a.category)+'</span></div><h1>'+esc(a.title)+'</h1><div class="reading-byline">'+(data.portrait==='portrait.jpg'?'<img src="portrait.jpg" alt="" width="32" height="32">':'')+'<span class="reading-author">'+esc(byline.author)+'</span>'+(byline.publicationDate?'<span class="reading-date"><span aria-hidden="true">·</span> '+esc(byline.publicationDate)+'</span>':'')+(readingTime(a)?'<span class="reading-time"><span aria-hidden="true">·</span> '+esc(readingTime(a))+'</span>':'')+'</div></header><div class="reading-content">'+txt+'</div></article>'+(related.length?'<section class="related-reading" aria-label="Related analysis"><div class="section-head"><h2>Related analysis</h2><a href="#analysis" class="small-link">All analysis</a></div><div class="related-grid">'+related.map(article).join('')+'</div></section>':'')+((prev||next)?'<nav class="article-pager" aria-label="Article navigation">'+(prev?'<a href="#article/'+enc(prev.id)+'"><small>← Previous analysis</small><strong>'+esc(prev.title)+'</strong></a>':'<span></span>')+(next?'<a href="#article/'+enc(next.id)+'"><small>Next analysis →</small><strong>'+esc(next.title)+'</strong></a>':'')+'</nav>':'');
}
// A browsable editorial archive. All entries come from the same publication data.
const itemCount=(n,noun)=>n+' '+noun+(n===1?'':'s');
const archiveArticle=a=>{
 const when=bylineParts(a).publicationDate;
 return '<article class="archive-row"><a class="archive-entry" href="#article/'+enc(a.id)+'"><div class="archive-meta">'+(a.category?'<span class="category">'+esc(a.category)+'</span>':'')+(when?'<span>'+esc(when)+'</span>':'')+(readingTime(a)?'<span>'+esc(readingTime(a))+'</span>':'')+'</div><div class="archive-copy"><h2>'+esc(a.title)+'</h2>'+(a.excerpt?'<p>'+esc(a.excerpt)+'</p>':'')+'</div><span class="archive-arrow" aria-hidden="true">→</span></a></article>';
};
const matchingArticles=()=>data.articles.filter(a=>selected==='All'||a.category===selected);
const archiveArticles=items=>items.map(archiveArticle).join('')||'<p class="empty archive-empty">No analysis for this topic.</p>';
function analysis(){
 const cats=['All',...new Set(data.articles.map(a=>a.category).filter(Boolean))];
 if(!cats.includes(selected))selected='All';
 const items=matchingArticles();
 const intro=model.introduction(data,'analysis');
 main.innerHTML='<section class="page archive-page analysis-archive"><header class="archive-heading"><h1>Analysis</h1>'+ (intro?'<p class="archive-intro">'+esc(intro)+'</p>':'') +'</header><div class="archive-toolbar"><div class="filters archive-filters" role="group" aria-label="Filter by topic">'+cats.map(c=>'<button type="button" class="'+(selected===c?'active':'')+'" data-filter="'+esc(c)+'" aria-pressed="'+(selected===c)+'">'+esc(c==='All'?'All topics':c)+'</button>').join('')+'</div><p id="analysis-count" class="archive-count" role="status">'+itemCount(items.length,'article')+'</p></div><div id="analysis-results" class="archive-list">'+archiveArticles(items)+'</div></section>';
 const buttons=main.querySelectorAll('[data-filter]');
 buttons.forEach(b=>b.onclick=()=>{
  selected=b.dataset.filter;
  buttons.forEach(btn=>{const active=btn.dataset.filter===selected;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active))});
  const entries=matchingArticles();
  document.getElementById('analysis-results').innerHTML=archiveArticles(entries);
  document.getElementById('analysis-count').textContent=itemCount(entries.length,'article');
 });
}
let selectedSource='';
function archiveNews(n){
 const url=safeUrl(n.url);
 const inner='<div class="archive-meta"><span class="news-source">'+esc(n.source||'News')+'</span></div><div class="archive-copy"><h2>'+esc(n.title)+'</h2>'+(!url?'<p>Source link unavailable</p>':'')+'</div>'+(url?'<span class="archive-arrow" aria-hidden="true">↗</span>':'');
 return '<article class="archive-row news-archive-row">'+(url?'<a class="archive-entry" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(n.title+(n.source?' — '+n.source:'')+' (opens in a new tab)')+'">'+inner+'</a>':'<div class="archive-entry news-unlinked">'+inner+'</div>')+'</article>';
}
const matchingNews=()=>data.news.filter(n=>!selectedSource||n.source===selectedSource);
const archiveNewsList=items=>items.map(archiveNews).join('')||'<p class="empty archive-empty">No news from this source.</p>';
function regulatoryNews(){
 const sources=[...new Set(data.news.map(n=>n.source).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 if(!sources.includes(selectedSource))selectedSource='';
 const items=matchingNews();
 const intro=model.introduction(data,'news');
 main.innerHTML='<section class="page archive-page news-archive"><header class="archive-heading"><h1>Regulatory news</h1>'+(intro?'<p class="archive-intro">'+esc(intro)+'</p>':'')+'</header><div class="archive-toolbar news-toolbar"><label class="source-filter" for="news-source-filter">Source <select id="news-source-filter"><option value="">All sources</option>'+sources.map(source=>'<option value="'+esc(source)+'"'+(source===selectedSource?' selected':'')+'>'+esc(source)+'</option>').join('')+'</select></label><p id="news-count" class="archive-count" role="status">'+itemCount(items.length,'item')+'</p></div><div id="news-results" class="archive-list">'+archiveNewsList(items)+'</div></section>';
 const select=document.getElementById('news-source-filter');
 select.onchange=()=>{
  selectedSource=select.value;
  const entries=matchingNews();
  document.getElementById('news-results').innerHTML=archiveNewsList(entries);
  document.getElementById('news-count').textContent=itemCount(entries.length,'item');
 };
}
const paragraphs=s=>String(s||'').split(/\n\s*\n/).filter(Boolean).map(v=>'<p>'+esc(v)+'</p>').join('');
function aboutPage(){
 const portrait=data.portrait==='portrait.jpg'?'<figure class="author-portrait"><img src="portrait.jpg" alt="Portrait of Javier Aguayo" width="403" height="576"></figure>':'';
 return '<section class="page about-page profile-page"><header class="profile-heading"><h1>About Javier Aguayo</h1></header><div class="about-layout'+(portrait?'':' about-without-portrait')+'"><div class="about-copy"><section class="biography">'+paragraphs(data.about)+'</section>'+(data.aboutWebsite?'<section class="about-website"><h2>About this website</h2>'+paragraphs(data.aboutWebsite)+'</section>':'')+'<a class="profile-action" href="#contact">Get in touch <span aria-hidden="true">→</span></a></div>'+portrait+'</div>'+(data.disclaimer?'<aside class="author-disclaimer profile-disclaimer" id="author-disclaimer" tabindex="-1" aria-labelledby="disclaimer-title"><h2 id="disclaimer-title">Disclaimer</h2><p>'+esc(data.disclaimer)+'</p></aside>':'')+'</section>';
}
function contactPage(){
 const email=String(data.contactEmail||'').trim();
 const source=String(data.contactText||'').trim();
 let message=email?source.replace(email,'').trim():source;
 // The address is displayed separately; remove a dangling "to" before it.
 if(email&&source.endsWith(email))message=message.replace(/\s+to$/i,'').trim();
 if(message&&!/[.!?:]$/.test(message))message+='.';
 return '<section class="page profile-page contact-page"><header class="profile-heading"><h1>Contact</h1></header><div class="contact-panel">'+(email?'<div class="contact-copy">'+(message?'<p>'+esc(message)+'</p>':'')+'</div><div class="contact-method"><span class="contact-label">Email</span><a class="contact-address" href="mailto:'+esc(email)+'">'+esc(email)+' <span aria-hidden="true">↗</span></a></div>':'<p>'+esc(message||'Contact details are currently unavailable.')+'</p>')+'</div></section>';
}
function render(){let [route,id]=location.hash.slice(1).split('/');route=route||'home';try{id=decodeURIComponent(id||'')}catch{id=''}const current=route==='article'?'analysis':route==='page'?'page/'+id:route;document.querySelectorAll('[data-page]').forEach(a=>{const active=a.dataset.page===current;a.classList.toggle('active',active);active?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
if(route==='home')home();
else if(route==='analysis')analysis();
else if(route==='article'){const a=data.articles.find(a=>a.id===id);main.innerHTML=a?articlePage(a):'<section class="page"><h1>Article not found</h1><a href="#analysis">View all analysis</a></section>'}
else if(route==='news'){
 // Old news bookmarks now lead to the archive, not empty intermediary pages.
 if(id&&window.history?.replaceState)window.history.replaceState(null,'','#news');
 regulatoryNews();
}
else if(route==='about')main.innerHTML=aboutPage();
else if(route==='page'){const p=data.pages.find(p=>p.id===id);const block=b=>{const tx=esc(b.text);if(b.type==='heading')return '<h2>'+tx+'</h2>';if(b.type==='list')return '<ul>'+b.text.split(/\n/).filter(l=>l.trim()).map(l=>'<li>'+esc(l)+'</li>').join('')+'</ul>';if(b.type==='link'){const url=safeUrl(b.url);return url?'<p><a class="custom-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+tx+'</a></p>':''}return b.text.split(/\n\s*\n/).filter(p=>p.trim()).map(v=>'<p>'+esc(v)+'</p>').join('')};main.innerHTML=p?'<article class="page custom-page"><h1>'+esc(p.title)+'</h1><div class="article-body rich">'+p.blocks.map(block).join('')+'</div></article>':'<section class="page"><h1>Page not found</h1><a class="small-link" href="#home">Return home</a></section>';}
else if(route==='contact')main.innerHTML=contactPage();
else home();
document.title=(route==='page'?(data.pages.find(p=>p.id===id)?.title||'Page not found'):route==='home'?'Swiss Banking & Compliance':route==='article'?(data.articles.find(a=>a.id===id)?.title||'Analysis'):route.charAt(0).toUpperCase()+route.slice(1))+' | Javier Aguayo';}
const menuToggle=document.getElementById('menu-toggle');
function menuOpen(v){menuToggle?.setAttribute('aria-expanded',String(v));navigation?.setAttribute('data-open',String(v));}
if(navigation)navigation.addEventListener('click',e=>{if(e.target.closest('a'))menuOpen(false)});
if(menuToggle)menuToggle.onclick=()=>menuOpen(menuToggle.getAttribute('aria-expanded')!=='true');
const toggle=document.getElementById('search-toggle'),box=document.getElementById('search-box'),input=document.getElementById('site-search'),results=document.getElementById('search-results');function searchOpen(v){box.hidden=!v;toggle.setAttribute('aria-expanded',String(v));if(v)input.focus();else toggle.focus()}toggle.onclick=()=>{menuOpen(false);searchOpen(box.hidden)};document.getElementById('search-close').onclick=()=>searchOpen(false);input.oninput=()=>{const q=input.value.trim().toLowerCase();if(!q){results.innerHTML='';return}const a=data.articles.filter(x=>[x.title,x.category,x.excerpt,x.body].join(' ').toLowerCase().includes(q)).map(x=>({title:x.title,hash:'#article/'+enc(x.id)}));const n=data.news.filter(x=>[x.title,x.source].join(' ').toLowerCase().includes(q)).map(x=>({title:x.title,hash:safeUrl(x.url),external:true})).filter(x=>x.hash);const p=data.pages.filter(x=>[x.title,...x.blocks.map(b=>b.text)].join(' ').toLowerCase().includes(q)).map(x=>({title:x.title,hash:'#page/'+enc(x.id)}));results.innerHTML=[...a,...n,...p].map(x=>'<a class="search-result" href="'+esc(x.hash)+'"'+(x.external?' target="_blank" rel="noopener noreferrer" aria-label="'+esc(x.title+' (opens in a new tab)')+'"':'')+'>'+esc(x.title)+(x.external?' <span class="news-external-mark" aria-hidden="true">↗</span>':'')+'</a>').join('')||'<p class="empty">No results found.</p>'};results.onclick=e=>{if(e.target.closest('a')){box.hidden=true;toggle.setAttribute('aria-expanded','false')}};document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!box.hidden)searchOpen(false);else if(menuToggle?.getAttribute('aria-expanded')==='true'){menuOpen(false);menuToggle.focus()}}});function focusRoute(){
 const disclaimer=location.hash==='#about/disclaimer'?document.getElementById('author-disclaimer'):null;
 if(disclaimer){disclaimer.focus({preventScroll:true});disclaimer.scrollIntoView({block:'start'});return}
 window.scrollTo(0,0);main.focus({preventScroll:true});
}
window.addEventListener('hashchange',()=>{menuOpen(false);render();focusRoute()});document.querySelector('.skip')?.addEventListener('click',e=>{e.preventDefault();main.focus();main.scrollIntoView({block:'start'});});render();if(location.hash==='#about/disclaimer')focusRoute();})();

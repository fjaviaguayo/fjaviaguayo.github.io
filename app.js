(() => {
const data=window.PUBLICATION, main=document.getElementById('main');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=s=>encodeURIComponent(s);
const date=s=>{if(!s)return '';const d=new Date(s.length===7?s+'-01T12:00:00':s);return isNaN(d)?s:new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'}).format(d)};
const meta=a=>'<div class="meta"><span class="category">'+esc(a.category)+'</span>'+(a.date?'<span aria-hidden="true">·</span><span>'+esc(date(a.date))+'</span>':'')+'</div>';
const article=(a)=>'<article class="article-item">'+meta(a)+'<h3><a href="#article/'+enc(a.id)+'">'+esc(a.title)+'</a></h3><p>'+esc(a.excerpt)+'</p><a class="small-link" href="#article/'+enc(a.id)+'">Read analysis</a></article>';
const news=(n)=>'<article class="news-entry"><h3><a href="#news/'+enc(n.id)+'">'+esc(n.title)+'</a></h3>'+(n.source?'<div class="meta">'+esc(n.source)+'</div>':'')+'</article>';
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
  return '<div class="article-body rich">'+a.body.split(/\n\s*\n/).filter(p=>p.trim()).map(p=>p.startsWith('## ')?'<h2>'+inlineMarkdown(p.slice(3))+'</h2>':'<p>'+inlineMarkdown(p)+'</p>').join('')+'</div>';
}
let selected='All';
function home(){const f=data.articles.find(a=>a.featured)||data.articles[0];const more=data.articles.filter(a=>a!==f);
main.innerHTML='<section class="intro"><h1>Swiss banking,<br>regulation &amp; compliance.</h1><p>Independent analysis and perspectives from a compliance practitioner.</p></section><div class="layout"><div class="primary"><div class="section-head"><h2>Featured analysis</h2><a class="small-link" href="#analysis">All analysis</a></div>'+(f?'<article class="feature">'+meta(f)+'<h2>'+esc(f.title)+'</h2><p>'+esc(f.excerpt)+'</p><a class="feature-link" href="#article/'+enc(f.id)+'">Read analysis</a></article>':'<p class="empty">No articles yet.</p>')+'<section class="latest"><div class="section-head"><h2>Latest analysis</h2></div><div class="article-list">'+(more.map(article).join('')||'<p class="empty">More analysis coming soon.</p>')+'</div></section></div><aside class="side"><div class="section-head"><h2>Regulatory news</h2></div>'+newsList(3)+'<a class="small-link all-news" href="#news">All regulatory news</a><div class="side-note"><h3>About the author</h3><p>Javier Aguayo writes about Swiss banking, regulation and compliance from a practitioner’s perspective.</p><a class="small-link" href="#about">About Javier</a></div></aside></div>';
}
function analysis(){let cats=['All',...new Set(data.articles.map(a=>a.category).filter(Boolean))];if(!cats.includes(selected))selected='All';main.innerHTML='<section class="page"><div class="eyebrow">Analysis</div><h1>Perspectives on compliance.</h1><p>Explore the independent analysis by topic.</p><div class="filters" role="group" aria-label="Filter articles">'+cats.map(c=>'<button class="'+(selected===c?'active':'')+'" data-filter="'+esc(c)+'" aria-pressed="'+(selected===c)+'">'+esc(c)+'</button>').join('')+'</div><div class="article-list">'+(data.articles.filter(a=>selected==='All'||a.category===selected).map(article).join('')||'<p class="empty">No analysis for this topic.</p>')+'</div></section>';main.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{selected=b.dataset.filter;analysis()})}
function render(){let [route,id]=location.hash.slice(1).split('/');route=route||'home';try{id=decodeURIComponent(id||'')}catch{id=''}const current=route==='article'?'analysis':route;document.querySelectorAll('[data-page]').forEach(a=>{const active=a.dataset.page===current;a.classList.toggle('active',active);active?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
if(route==='home')home();
else if(route==='analysis')analysis();
else if(route==='article'){const a=data.articles.find(a=>a.id===id);main.innerHTML=a?'<article class="page"><a class="back" href="#analysis">Back to analysis</a>'+meta(a)+'<h1>'+esc(a.title)+'</h1>'+(a.byline?'<p class="article-byline">'+esc(a.byline)+'</p>':'')+(a.body?(a.bodyFormat==='markdown'?renderArticleBody(a):'<p>'+esc(a.excerpt)+'</p>'+renderArticleBody(a)):'<div class="notice">Design preview: the original article text has not been imported. Only the supplied introduction is shown.</div>')+'</article>':'<section class="page"><h1>Article not found</h1><a href="#analysis">View all analysis</a></section>'}
else if(route==='news'&&id){const n=data.news.find(n=>n.id===id);const url=n?safeUrl(n.url):'';main.innerHTML=n?'<article class="page"><a class="back" href="#news">Back to regulatory news</a><div class="eyebrow">Regulatory news</div><h1>'+esc(n.title)+'</h1>'+(n.source?'<p>'+esc(n.source)+'</p>':'')+(url?'<a class="contact-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Read the original source</a>':'<div class="notice">Design preview: this headline was provided in the original screenshot. A verified source link still needs to be added.</div>')+'</article>':'<section class="page"><h1>News item not found</h1><a href="#news">View news</a></section>'}
else if(route==='news')main.innerHTML='<section class="page news-page"><div class="eyebrow">Regulatory news</div><h1>Developments to follow.</h1><p>'+esc(data.newsIntro||'Updates and headlines relevant to Swiss banking and compliance.')+'</p>'+newsList()+'</section>';
else if(route==='about')main.innerHTML='<section class="page"><div class="eyebrow">About</div><h1>Javier Aguayo</h1><p>'+esc(data.about)+'</p><p>This is a personal publication focused on questions relevant to compliance practice.</p></section>';
else if(route==='contact')main.innerHTML='<section class="page"><div class="eyebrow">Contact</div><h1>Get in touch.</h1>'+(data.contactEmail?'<p>'+esc(data.contactText?data.contactText.replace(data.contactEmail,'').trim():'For professional correspondence:')+' <a class="contact-link" href="mailto:'+esc(data.contactEmail)+'">'+esc(data.contactEmail)+'</a>.</p>':'<p>Contact details will be added before the website goes live.</p>')+'</section>';
else home();
document.title=(route==='home'?'Swiss Banking & Compliance':route==='article'?'Analysis':route.charAt(0).toUpperCase()+route.slice(1))+' | Javier Aguayo';}
const toggle=document.getElementById('search-toggle'),box=document.getElementById('search-box'),input=document.getElementById('site-search'),results=document.getElementById('search-results');function searchOpen(v){box.hidden=!v;toggle.setAttribute('aria-expanded',String(v));if(v)input.focus();else toggle.focus()}toggle.onclick=()=>searchOpen(box.hidden);document.getElementById('search-close').onclick=()=>searchOpen(false);input.oninput=()=>{const q=input.value.trim().toLowerCase();if(!q){results.innerHTML='';return}const a=data.articles.filter(x=>[x.title,x.category,x.excerpt,x.body].join(' ').toLowerCase().includes(q)).map(x=>({title:x.title,hash:'#article/'+enc(x.id)}));const n=data.news.filter(x=>[x.title,x.source].join(' ').toLowerCase().includes(q)).map(x=>({title:x.title,hash:'#news/'+enc(x.id)}));results.innerHTML=[...a,...n].map(x=>'<a class="search-result" href="'+x.hash+'">'+esc(x.title)+'</a>').join('')||'<p class="empty">No results found.</p>'};results.onclick=e=>{if(e.target.closest('a')){box.hidden=true;toggle.setAttribute('aria-expanded','false')}};document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.hidden)searchOpen(false)});window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);main.focus({preventScroll:true})});render();})();

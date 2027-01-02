/* Shared editorial templates: static HTML build and browser draft preview. */
(function(root){
'use strict';
const create=(model,data,{clean=false}={})=>{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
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
// Match the new article by title as well as its eventual readable slug, so the photo
// works even while the article is still a local draft with a temporary ID.
const transparencyIllustration={src:'federal-palace-bern.webp',alt:'The Federal Palace of Switzerland in Bern, with its domed roof and stone facade',width:960,height:838};
function featureIllustration(article){
 const isTransparency=/^(?:the )?swiss transparency register\b/i.test(String(article.title||'').trim())||/^the-swiss-transparency-register(?:-|$)/.test(String(article.id||''));
 const image=isTransparency?transparencyIllustration:articleIllustrations[article.id];
 if(!image)return '';
 const caption=isTransparency?'<a href="https://commons.wikimedia.org/wiki/File:Federal_Palace_of_Switzerland_Bundeshaus_im_Bern_by_Robbie_Conceptuel.png" title="Photo by Robbie Conceptuel, CC0, Wikimedia Commons" target="_blank" rel="noopener noreferrer">Federal Palace, Bern</a>':'<a href="https://commons.wikimedia.org/wiki/File:Gen%C3%A8ve_-_Immeubles_Rue_de_la_Corraterie.jpg" title="Photo by Aniacra, Wikimedia Commons" target="_blank" rel="noopener noreferrer">Aniacra</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · cropped';
 return '<figure class="feature-illustration"><img src="'+esc(image.src)+'" alt="'+esc(image.alt)+'" width="'+image.width+'" height="'+image.height+'"'+(isTransparency?' style="object-position:50% 18%"':'')+' fetchpriority="high"><figcaption>'+caption+'</figcaption></figure>';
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

function authorPanel(){
  const photo=data.portrait==='portrait.jpg'?'<img src="portrait.jpg" alt="Javier Aguayo" width="403" height="576" loading="lazy">':'';
  return '<section class="author-panel"><div class="author-panel-inner">'+photo+'<div><h2>Javier Aguayo</h2><p>Banking &amp; compliance professional</p><a class="text-link" href="#about">About the author <span aria-hidden="true">↗</span></a></div></div></section>';
}
function home(){const f=data.articles.find(a=>a.featured)||data.articles[0];const more=data.articles.filter(a=>a!==f);
  return '<section class="intro"><h1>Swiss banking, regulation &amp; compliance.</h1><p>Independent analysis and perspectives from a compliance practitioner.</p></section><div class="layout"><div class="primary"><div class="section-head"><h2>Featured analysis</h2><a class="small-link" href="#analysis">All analysis <span aria-hidden="true">↗</span></a></div>'+(f?featureArticle(f):'<p class="empty">No articles yet.</p>')+'<section class="latest"><div class="section-head"><h2>Latest analysis</h2></div><div class="article-list homepage-articles">'+(more.map(article).join('')||'<p class="empty">More analysis coming soon.</p>')+'</div></section></div><aside class="side">'+authorPanel()+'<section class="news-sidebar"><div class="section-head"><h2>Regulatory news</h2></div>'+newsList(3)+'<a class="small-link all-news" href="#news">All regulatory news <span aria-hidden="true">↗</span></a></section></aside></div>';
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
const matchingArticles=(selected='All')=>data.articles.filter(a=>selected==='All'||a.category===selected);
const archiveArticles=items=>items.map(archiveArticle).join('')||'<p class="empty archive-empty">No analysis for this topic.</p>';
function analysis(selected='All'){
 const cats=['All',...new Set(data.articles.map(a=>a.category).filter(Boolean))];
 if(!cats.includes(selected))selected='All';
 const items=matchingArticles(selected);
 const intro=model.introduction(data,'analysis');
 return '<section class="page archive-page analysis-archive"><header class="archive-heading"><h1>Analysis</h1>'+ (intro?'<p class="archive-intro">'+esc(intro)+'</p>':'') +'</header><div class="archive-toolbar"><div class="filters archive-filters" role="group" aria-label="Filter by topic">'+cats.map(c=>'<button type="button" class="'+(selected===c?'active':'')+'" data-filter="'+esc(c)+'" aria-pressed="'+(selected===c)+'">'+esc(c==='All'?'All topics':c)+'</button>').join('')+'</div><p id="analysis-count" class="archive-count" role="status">'+itemCount(items.length,'article')+'</p></div><div id="analysis-results" class="archive-list">'+archiveArticles(items)+'</div></section>';
}
function archiveNews(n){
 const url=safeUrl(n.url);
 const inner='<div class="archive-meta"><span class="news-source">'+esc(n.source||'News')+'</span></div><div class="archive-copy"><h2>'+esc(n.title)+'</h2>'+(!url?'<p>Source link unavailable</p>':'')+'</div>'+(url?'<span class="archive-arrow" aria-hidden="true">↗</span>':'');
 return '<article class="archive-row news-archive-row">'+(url?'<a class="archive-entry" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(n.title+(n.source?' — '+n.source:'')+' (opens in a new tab)')+'">'+inner+'</a>':'<div class="archive-entry news-unlinked">'+inner+'</div>')+'</article>';
}
const matchingNews=(selectedSource='')=>data.news.filter(n=>!selectedSource||n.source===selectedSource);
const archiveNewsList=items=>items.map(archiveNews).join('')||'<p class="empty archive-empty">No news from this source.</p>';
function regulatoryNews(selectedSource=''){
 const sources=[...new Set(data.news.map(n=>n.source).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 if(!sources.includes(selectedSource))selectedSource='';
 const items=matchingNews(selectedSource);
 const intro=model.introduction(data,'news');
 return '<section class="page archive-page news-archive"><header class="archive-heading"><h1>Regulatory news</h1>'+(intro?'<p class="archive-intro">'+esc(intro)+'</p>':'')+'</header><div class="archive-toolbar news-toolbar"><label class="source-filter" for="news-source-filter">Source <select id="news-source-filter"><option value="">All sources</option>'+sources.map(source=>'<option value="'+esc(source)+'"'+(source===selectedSource?' selected':'')+'>'+esc(source)+'</option>').join('')+'</select></label><p id="news-count" class="archive-count" role="status">'+itemCount(items.length,'item')+'</p></div><div id="news-results" class="archive-list">'+archiveNewsList(items)+'</div></section>';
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

function customPage(id){const p=data.pages.find(p=>p.id===id);const block=b=>{const tx=esc(b.text);if(b.type==='heading')return '<h2>'+tx+'</h2>';if(b.type==='list')return '<ul>'+b.text.split(/\n/).filter(l=>l.trim()).map(l=>'<li>'+esc(l)+'</li>').join('')+'</ul>';if(b.type==='link'){const url=safeUrl(b.url);return url?'<p><a class="custom-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+tx+'</a></p>':''}return b.text.split(/\n\s*\n/).filter(p=>p.trim()).map(v=>'<p>'+esc(v)+'</p>').join('')};return p?'<article class="page custom-page"><h1>'+esc(p.title)+'</h1><div class="article-body rich">'+p.blocks.map(block).join('')+'</div></article>':'<section class="page"><h1>Page not found</h1><a class="small-link" href="#home">Return home</a></section>';}

const pathFor=(route,id='')=>{
 if(route==='home')return '/';
 if(route==='article')return '/analysis/'+encodeURIComponent(id)+'/';
 if(route==='page')return '/pages/'+encodeURIComponent(id)+'/';
 if(route==='news')return '/regulatory-news/';
 if(route==='about'&&id==='disclaimer')return '/about/#author-disclaimer';
 if(['analysis','about','contact','privacy'].includes(route))return '/'+route+'/';
 return '/';
};
const exists=(route,id='')=>route==='article'?data.articles.some(a=>a.id===id):route==='page'?data.pages.some(p=>p.id===id):['home','analysis','news','about','contact','privacy'].includes(route);
const routeFromPath=pathname=>{
 const parts=String(pathname||'/').replace(/\/index\.html$/,'/').split('/').filter(Boolean);
 let id='';try{id=decodeURIComponent(parts[1]||'')}catch{}
 if(!parts.length)return ['home',''];
 if(parts[0]==='analysis'&&id)return ['article',id];
 if(parts[0]==='pages'&&id)return ['page',id];
 if(parts[0]==='regulatory-news')return ['news',''];
 return [parts[0],''];
};
function link(key){
 if(!clean)return '#'+key;
 const [route,encoded='']=key.split('/');
 let id='';try{id=decodeURIComponent(encoded)}catch{}
 return pathFor(route,id);
}
function prepare(markup){
 if(!clean)return markup;
 // Transform internal route links, not in-page anchors or external links.
 return markup.replace(/href="#((?:home|analysis|news|about|contact|privacy|article\/[^"]+|page\/[^"]+)(?:\/disclaimer)?)"/g,(_,key)=>'href="'+esc(link(key))+'"')
 .replace(/src="(portrait\.jpg|geneva-corraterie\.webp|federal-palace-bern\.webp)"/g,'src="/$1"');
}
function navigationMarkup(footer=false,active=''){
 return data.navigation.filter(n=>n.visible&&(!footer||n.key!=='home')).map(n=>'<a href="'+esc(link(n.key))+'"'+(!footer?' data-page="'+esc(n.key)+'"'+(n.key===active?' class="active" aria-current="page"':''):'')+'>'+esc(n.label)+'</a>').join('');
}
function footerNoteMarkup(){
 return '<span>Personal publication</span>'+(data.disclaimer?'<a href="'+esc(link('about/disclaimer'))+'">Disclaimer</a>':'')+'<a href="'+esc(link('privacy'))+'">Privacy &amp; legal notice</a>';
}
function privacyPage(){
 const email=String(data.contactEmail||'contact@javieraguayo.net').trim();
 return '<article class="page profile-page legal-page"><header class="profile-heading"><h1>Privacy &amp; legal notice</h1></header><div class="legal-copy">'+
 '<p>This notice explains how this independent publication handles personal data and the terms under which its articles are made available.</p>'+
 '<h2>Publisher and privacy contact</h2><p>Javier Aguayo, independent publisher. For questions about this site or personal data, contact <a href="mailto:'+esc(email)+'">'+esc(email)+'</a>.</p>'+
 '<h2>Website hosting and technical data</h2><p>The website is hosted on GitHub Pages. GitHub logs visitors’ IP addresses for security purposes and processes technical information to deliver and protect the site. GitHub describes its processing, retention and international transfers, including to the United States, in its <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">privacy statement</a>.</p>'+
 '<h2>Cookies and tracking</h2><p>The public website does not add analytics, advertising cookies, tracking pixels or embedded social media widgets. Fonts and images are served from this website. The optional editorial tool stores unpublished drafts in the editor’s browser using local storage; these drafts are not sent to the website when saved locally.</p>'+
 '<h2>Email correspondence</h2><p>If you contact the publisher, your email address, message, attachments and any other information you provide are processed to respond to your enquiry and manage correspondence. The contact address uses ImprovMX for email forwarding and Gmail for receipt and storage. ImprovMX describes email processing in France and the United States in its <a href="https://improvmx.com/transparency/gdpr-compliance/" target="_blank" rel="noopener noreferrer">data protection information</a>, including contractual safeguards for transfers outside the EEA. Google processes data internationally as described in its <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">privacy policy</a>. Please do not send confidential banking records or other sensitive information through ordinary email.</p>'+
 '<h2>Retention and your rights</h2><p>The publisher’s retention policy is to keep correspondence only for as long as necessary to deal with the enquiry, document relevant communications or meet applicable legal obligations. Under the Swiss Federal Act on Data Protection, you may request information about personal data held about you and, where applicable, correction or deletion. Contact the publisher at the address above. Further information is available from the <a href="https://www.edoeb.admin.ch/en" target="_blank" rel="noopener noreferrer">Federal Data Protection and Information Commissioner</a>.</p>'+
 '<h2>Editorial independence and disclaimer</h2><p>'+esc(data.disclaimer||'This independent publication is provided for general information and does not constitute legal, regulatory or investment advice.')+'</p><p>Articles reflect their publication date and may not reflect subsequent developments. Readers should consult original official sources and obtain appropriate professional advice for their own circumstances.</p>'+
 '<h2>External links and copyright</h2><p>Regulatory news links lead to third-party websites. Their own privacy and legal terms apply. Original articles and the site’s design are protected by applicable copyright law; third-party images and material remain subject to their own licences and attribution requirements.</p>'+
 '<p class="legal-updated">Last reviewed: 1 January 2027</p></div></article>';
}
const defaultDescription='Independent analysis and perspectives on Swiss banking, regulation and compliance.';
function pageInfo(route,id=''){
 const a=route==='article'?data.articles.find(x=>x.id===id):null;
 const p=route==='page'?data.pages.find(x=>x.id===id):null;
 const heading=a?.title||p?.title||({home:'Swiss banking, regulation & compliance',analysis:'Analysis',news:'Regulatory news',about:'About Javier Aguayo',contact:'Contact',privacy:'Privacy & legal notice'})[route]||'Page not found';
 const description=a?.excerpt|| (route==='analysis'||route==='news'?model.introduction(data,route):route==='privacy'?'Privacy information, publisher contact and editorial disclaimer.':p?.blocks.find(b=>b.type==='text')?.text)||defaultDescription;
 return {heading,title:heading+' | Javier Aguayo',description:String(description).replace(/\s+/g,' ').trim().slice(0,300),path:pathFor(route,id),article:a,category:a?.category||({home:'Banking & compliance',analysis:'Analysis',news:'Regulatory news',about:'About',contact:'Contact',privacy:'Privacy & legal notice'})[route]||'Publication'};
}
function page(route,id='',selected='All',selectedSource=''){
 let html;
 switch(route){
 case 'home':html=home();break;
 case 'analysis':html=analysis(selected);break;
 case 'article':{const a=data.articles.find(a=>a.id===id);html=a?articlePage(a):'<section class="page"><h1>Article not found</h1><a href="#analysis">View all analysis</a></section>';break;}
 case 'news':html=regulatoryNews(selectedSource);break;
 case 'about':html=aboutPage();break;
 case 'contact':html=contactPage();break;
 case 'privacy':html=privacyPage();break;
 case 'page':html=customPage(id);break;
 default:html='<section class="page"><h1>Page not found</h1><a href="#home">Return home</a></section>';
 }
 return prepare(html);
}
const currentKey=(route,id='')=>route==='article'?'analysis':route==='page'?'page/'+id:route;
return {page,pageInfo,prepare,link,pathFor,routeFromPath,exists,currentKey,navigationMarkup,footerNoteMarkup,archiveArticles:items=>prepare(archiveArticles(items)),archiveNewsList:items=>prepare(archiveNewsList(items)),matchingArticles,matchingNews,itemCount,safeUrl,esc,bylineParts};
};
if(typeof module==='object'&&module.exports)module.exports={create};
else root.PublicationView={create};
})(typeof window!=='undefined'?window:globalThis);

(() => {
'use strict';
const M=window.PublicationModel, base=M.normalize(window.PUBLICATION), baseId=M.fingerprint(base);
let state=M.copy(base), activePage='', activePanel='pages';
const $=id=>document.getElementById(id), el=(tag,props={},text)=>{const e=document.createElement(tag);Object.assign(e,props);if(text!==undefined)e.textContent=text;return e};
const status=message=>{$('editor-status').textContent=message};
const btn=(text,handler,cls='',disabled=false)=>{const b=el('button',{type:'button',className:cls,disabled},text);b.onclick=handler;return b};
const uid=()=>Math.random().toString(36).slice(2)+Date.now().toString(36);
let draftRestored=false, staleDraft=false;
try{const draft=JSON.parse(localStorage.getItem(M.draftKey)||'null');if(draft&&draft.content){if(draft.base===baseId){state=M.normalize(draft.content);draftRestored=true}else{staleDraft=true}}}catch{}
function field(container,obj,key,label,type='text',change){
 const l=el('label',{},label), input=el(type==='textarea'?'textarea':'input');if(type!=='textarea')input.type=type;input.value=obj[key]||'';input.addEventListener('input',()=>{let previous=obj[key];obj[key]=input.value;if(change)change(input.value,previous)});l.append(input);container.append(l);return input;
}
function navigate(panel){activePanel=panel;document.querySelectorAll('[data-section]').forEach(x=>x.hidden=x.dataset.section!==panel);document.querySelectorAll('[data-panel]').forEach(x=>{const selected=x.dataset.panel===panel;x.classList.toggle('chosen',selected);x.setAttribute('aria-pressed',String(selected))});if(panel==='pages')renderPages();else if(panel==='navigation')renderNav()}
document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>navigate(b.dataset.panel));
function renderPageList(){
 const list=$('page-list');list.replaceChildren();
 if(!state.pages.length){list.append(el('p',{className:'editor-empty'},'No custom pages yet. Create your first page above.'));return}
 for(const p of state.pages){const item=btn(p.title,()=>{activePage=p.id;renderPages()},'page-choice'+(activePage===p.id?' selected':''));item.dataset.pageId=p.id;item.setAttribute('aria-pressed',String(activePage===p.id));list.append(item)}
}
const blockNames={text:'Paragraphs',heading:'Section heading',list:'Bullet list',link:'Link'};
function renderPages(){
 renderPageList();const form=$('page-form');form.replaceChildren();const p=state.pages.find(x=>x.id===activePage);if(!p)return;
 const intro=el('div',{className:'page-edit-header'});intro.append(el('h3',{},'Edit page'),el('p',{className:'editor-url'},'#page/'+p.id));form.append(intro);
 const titleInput=field(form,p,'title','Page heading','text',(value,previous)=>{const nav=state.navigation.find(n=>n.key==='page/'+p.id);if(nav&&nav.label===previous)nav.label=value;const choice=Array.from($('page-list').children).find(e=>e.dataset.pageId===p.id);if(choice)choice.textContent=value||'Untitled page'});
 titleInput.required=true;
 const nav=state.navigation.find(n=>n.key==='page/'+p.id);
 if(nav){field(form,nav,'label','Menu label');const l=el('label',{className:'editor-check'}),c=el('input',{type:'checkbox',checked:nav.visible});c.onchange=()=>nav.visible=c.checked;l.append(c,document.createTextNode('Show in navigation menu'));form.append(l);}
 const blocks=el('div',{className:'page-blocks'});form.append(el('h3',{},'Page content'),blocks);
 if(!p.blocks.length)blocks.append(el('p',{className:'editor-empty'},'Use the buttons below to add content.'));
 p.blocks.forEach((b,i)=>{
  const card=el('section',{className:'page-block'}), top=el('div',{className:'editor-block-top'}), actions=el('div',{className:'block-actions'});
  top.append(el('strong',{},blockNames[b.type]));actions.append(btn('Move up',()=>{M.move(p.blocks,i,-1);renderPages()},'',i===0),btn('Move down',()=>{M.move(p.blocks,i,1);renderPages()},'',i===p.blocks.length-1),btn('Remove',()=>{p.blocks.splice(i,1);renderPages()},'danger'));top.append(actions);card.append(top);
  field(card,b,'text',b.type==='link'?'Link label':b.type==='heading'?'Heading':b.type==='list'?'One bullet per line':'Text',b.type==='text'||b.type==='list'?'textarea':'text');
  if(b.type==='link')field(card,b,'url','Destination URL','url');blocks.append(card);
 });
 const add=el('div',{className:'block-add'});for(const type of ['text','heading','list','link'])add.append(btn('+ '+blockNames[type],()=>{p.blocks.push({type,text:'',url:''});renderPages()}));form.append(add);
 const tools=el('div',{className:'page-edit-tools'});tools.append(btn('Preview this page',()=>preview('#page/'+p.id),'primary-btn'),btn('Delete page',()=>{if(confirm('Remove "'+p.title+'" from this draft? The live website is unchanged until you publish.')){M.removePage(state,p.id);activePage=state.pages[0]?.id||'';renderPages();status('Page removed from this draft.')}},'danger'));form.append(tools);
}
$('create-page').onsubmit=e=>{e.preventDefault();try{const p=M.addPage(state,$('new-page-title').value);activePage=p.id;$('new-page-title').value='';renderPages();status('Page created in your draft. Add its content below.')}catch(err){status(err.message)}};
function renderNav(){const list=$('nav-items');list.replaceChildren();state.navigation.forEach((n,i)=>{
 const row=el('section',{className:'nav-edit-row'}), fields=el('div',{className:'nav-edit-fields'}), ref=el('small',{},n.key.startsWith('page/')?'Custom page · #'+n.key:'Built-in page · #'+n.key);fields.append(ref);const input=field(fields,n,'label','Menu label');input.required=true;
 const visibility=el('label',{className:'editor-check'}),check=el('input',{type:'checkbox',checked:n.visible,disabled:n.key==='home'});check.onchange=()=>n.visible=check.checked;visibility.append(check,document.createTextNode(n.key==='home'?'Always in menu':'Show in menu'));fields.append(visibility);
 const moves=el('div',{className:'block-actions'});moves.append(btn('Move up',()=>{M.move(state.navigation,i,-1);renderNav()},'',i===0),btn('Move down',()=>{M.move(state.navigation,i,1);renderNav()},'',i===state.navigation.length-1));row.append(fields,moves);list.append(row)
})}
function renderArticles(){
 const list=$('articles');list.replaceChildren();
 state.articles.forEach((a,i)=>{const details=el('details',{className:'entry editor-entry',open:!a.title});details.append(el('summary',{},a.title||'New article'));const body=el('div',{className:'entry-content'});details.append(body);
 field(body,a,'title','Title','text',v=>details.querySelector('summary').textContent=v||'New article');field(body,a,'category','Category');field(body,a,'date','Publication month (optional)','month');field(body,a,'byline','Byline / exact date (optional)');field(body,a,'excerpt','Introduction','textarea');field(body,a,'body','Complete article','textarea');const l=el('label',{className:'editor-check'}),c=el('input',{type:'radio',name:'featured',checked:!!a.featured});c.onchange=()=>{state.articles.forEach(x=>x.featured=x===a)};l.append(c,document.createTextNode('Featured on homepage'));body.append(l);const actions=el('div',{className:'block-actions'});const reorder=to=>{state.articles.splice(i,1);state.articles.splice(to,0,a);renderArticles();const moved=list.children[to];moved.open=true;moved.scrollIntoView({block:'nearest'});moved.querySelector('summary').focus()};actions.append(btn('Move to top',()=>reorder(0),'',i===0),btn('Move up',()=>reorder(i-1),'',i===0),btn('Move down',()=>reorder(i+1),'',i===state.articles.length-1),btn('Remove article',()=>{if(confirm('Remove this article from the draft?')){state.articles.splice(i,1);renderArticles()}},'danger'));body.append(actions);list.append(details)})
}
function renderNews(){
 const list=$('news');list.replaceChildren();state.news.forEach((n,i)=>{const details=el('details',{className:'entry editor-entry',open:!n.title});details.append(el('summary',{},n.title||'New news item'));const body=el('div',{className:'entry-content'});details.append(body);field(body,n,'title','Headline','text',v=>details.querySelector('summary').textContent=v||'New news item');field(body,n,'source','Source name');field(body,n,'url','Original source URL','url');const actions=el('div',{className:'block-actions'});const reorder=(to)=>{state.news.splice(i,1);state.news.splice(to,0,n);renderNews();const moved=list.children[to];moved.open=true;moved.scrollIntoView({block:'nearest'});moved.querySelector('summary').focus();};actions.append(btn('Move to top',()=>reorder(0),'',i===0),btn('Move up',()=>reorder(i-1),'',i===0),btn('Move down',()=>reorder(i+1),'',i===state.news.length-1),btn('Remove news item',()=>{if(confirm('Remove this news item from the draft?')){state.news.splice(i,1);renderNews()}},'danger'));body.append(actions);list.append(details)})
}
function renderProfile(){
 $('about').value=state.about||'';$('about-website').value=state.aboutWebsite||'';$('disclaimer').value=state.disclaimer||'';$('email').value=state.contactEmail||'';$('contact-text').value=(state.contactText||'').replace(state.contactEmail||'','').trim();$('news-intro').value=M.introduction(state,'news');$('analysis-intro').value=M.introduction(state,'analysis');
}
$('about').oninput=e=>state.about=e.target.value;$('about-website').oninput=e=>state.aboutWebsite=e.target.value;$('disclaimer').oninput=e=>state.disclaimer=e.target.value;$('email').oninput=e=>{state.contactEmail=e.target.value;state.contactText=$('contact-text').value};$('contact-text').oninput=e=>state.contactText=e.target.value;$('news-intro').oninput=e=>state.newsIntro=e.target.value;$('analysis-intro').oninput=e=>state.analysisIntro=e.target.value;
$('add-article').onclick=()=>{state.articles.unshift({id:uid(),pendingSlug:true,title:'',category:'AML',date:new Date().toISOString().slice(0,7),excerpt:'',body:'',bodyFormat:'markdown',byline:'',featured:state.articles.length===0});renderArticles();const first=$('articles').children[0];first.scrollIntoView({block:'start'});first.querySelector('summary').focus()};
$('add-news').onclick=()=>{state.news.unshift({id:uid(),title:'',source:'',url:''});renderNews();const first=$('news').children[0];first.scrollIntoView({block:'start'});first.querySelector('summary').focus();};
function saveDraft(){try{localStorage.setItem(M.draftKey,JSON.stringify({base:baseId,content:state}));return true}catch{status('Local storage is unavailable. Download content.js instead.');return false}}
$('save').onclick=()=>{if(saveDraft())status('Draft saved on this device. Nothing has been published.')};
function preview(hash='#home'){if(saveDraft()){window.open('index.html?draft=1'+hash,'_blank','noopener');status('Draft saved. Preview opens in a new browser tab; nothing has been published.')}}
$('preview').onclick=()=>preview(activePanel==='pages'&&activePage?'#page/'+activePage:activePanel==='articles'?'#analysis':activePanel==='news'?'#news':activePanel==='profile'?'#about':'#home');
$('reset').onclick=()=>{if(confirm('Discard this local draft and return to the published content?')){try{localStorage.removeItem(M.draftKey)}catch{}state=M.copy(base);activePage=state.pages[0]?.id||'';renderProfile();renderArticles();renderNews();navigate(activePanel);status('Draft discarded. Showing downloaded website content.')}};
$('export').onclick=()=>{const error=M.validate(state);if(error){status(error);return}if($('email').value&&!$('email').checkValidity()){status('Enter a valid contact email.');return}// Assign a readable ID once, before the first publication; never rename published URLs.
for(const a of state.articles){if(a.pendingSlug){const used=state.articles.filter(x=>x!==a);const stem=String(a.title).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,70).replace(/-+$/,'')||'analysis';let id=stem,i=2;while(used.some(x=>x.id===id))id=stem+'-'+i++;a.id=id;delete a.pendingSlug;}}
const blob=new Blob(['window.PUBLICATION = '+JSON.stringify(state,null,2)+';\n'],{type:'text/javascript'}),a=el('a',{href:URL.createObjectURL(blob),download:'content.js'});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);saveDraft();status('Content file downloaded. Upload only content.js to GitHub and commit your changes.')};
activePage=state.pages[0]?.id||'';renderProfile();renderArticles();renderNews();navigate('pages');
if(draftRestored)status('Your saved local draft has been restored.');else if(staleDraft)status('Published content has changed since your saved draft. The current published version is loaded to prevent overwriting newer work.');
})();

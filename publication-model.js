(function(root){
  'use strict';
  const builtins=[{key:'home',label:'Home'},{key:'analysis',label:'Analysis'},{key:'news',label:'Regulatory news'},{key:'about',label:'About'},{key:'contact',label:'Contact'}];
  const blockTypes=['text','heading','list','link'];
  const copy=x=>JSON.parse(JSON.stringify(x));
  function slugify(s){return String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,70)}
  function uniqueSlug(s,pages){const base=slugify(s)||'new-page';const occupied=new Set(pages.map(p=>p.id));let id=base,i=2;while(occupied.has(id))id=base+'-'+i++;return id}
  function normalize(source){
    const d=copy(source||{});d.articles=Array.isArray(d.articles)?d.articles:[];d.news=Array.isArray(d.news)?d.news:[];
    const ids=new Set();d.pages=(Array.isArray(d.pages)?d.pages:[]).filter(p=>p&&typeof p.id==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.id)&&!ids.has(p.id)&&(ids.add(p.id),true)).map(p=>({...p,title:String(p.title||'Untitled page'),blocks:(Array.isArray(p.blocks)?p.blocks:[]).filter(b=>b&&blockTypes.includes(b.type)).map(b=>({type:b.type,text:String(b.text||''),url:String(b.url||'')}))}));
    const available=[...builtins,...d.pages.map(p=>({key:'page/'+p.id,label:p.title}))], tab=new Map(available.map(x=>[x.key,x])),seen=new Set();
    d.navigation=(Array.isArray(d.navigation)?d.navigation:[]).filter(n=>n&&tab.has(n.key)&&!seen.has(n.key)&&(seen.add(n.key),true)).map(n=>({key:n.key,label:String(n.label||tab.get(n.key).label),visible:n.key==='home'||n.visible!==false}));
    available.filter(n=>!seen.has(n.key)).forEach(n=>d.navigation.push({...n,visible:true}));
    return d;
  }
  function addPage(d,title){title=String(title||'').trim();if(!title)throw Error('Enter a page title.');const p={id:uniqueSlug(title,d.pages),title,blocks:[{type:'text',text:'',url:''}]};d.pages.push(p);d.navigation.push({key:'page/'+p.id,label:title,visible:true});return p}
  function removePage(d,id){d.pages=d.pages.filter(p=>p.id!==id);d.navigation=d.navigation.filter(n=>n.key!=='page/'+id)}
  function move(arr,index,by){const to=index+by;if(index<0||to<0||index>=arr.length||to>=arr.length)return false;[arr[index],arr[to]]=[arr[to],arr[index]];return true}
  function safeUrl(s){try{const a=new URL(s);return ['http:','https:'].includes(a.protocol)?a.href:''}catch{return ''}}
  function validate(d){
    if(d.articles.some(a=>!String(a.title||'').trim()||!String(a.category||'').trim()))return 'Complete every article title and category.';
    if(d.news.some(n=>!String(n.title||'').trim()||(n.url&&!safeUrl(n.url))))return 'Complete all news headlines and use valid HTTP or HTTPS source links.';
    if(d.pages.some(p=>!p.title.trim()))return 'Every custom page needs a title.';
    if(d.navigation.some(n=>!n.label.trim()))return 'Every navigation item needs a label.';
    for(const p of d.pages){for(const b of p.blocks){if(b.type==='link'&&(!b.text.trim()||!safeUrl(b.url)))return 'Complete every link block on '+p.title+' with a label and an HTTP or HTTPS URL.'}}
    return '';
  }
  function fingerprint(d){let h=2166136261;for(const c of JSON.stringify(d)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0).toString(16)}
  root.PublicationModel={builtins,copy,normalize,addPage,removePage,move,safeUrl,validate,fingerprint,draftKey:'aguayo-editor-draft-v4'};
})(typeof window!=='undefined'?window:globalThis);

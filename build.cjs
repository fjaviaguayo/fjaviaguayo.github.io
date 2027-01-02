/* Dependency-light static publication build. Run from repo root: node build.cjs.
   The editor's exported content.js is the sole editorial content source. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const root=__dirname,out=path.join(root,'_site'),origin='https://javieraguayo.net';
require('./publication-model.js');
const model=globalThis.PublicationModel;
const {create}=require('./publication-view.js');
const raw=fs.readFileSync(path.join(root,'content.js'),'utf8');
const source=raw.match(/^\s*window\.PUBLICATION\s*=\s*([\s\S]*?)\s*;\s*$/);
if(!source)throw Error('content.js must be the JSON export from the publication editor.');
const data=model.normalize(JSON.parse(source[1]));
const seen=new Set();
for(const a of data.articles){if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.id)||seen.has(a.id))throw Error('Missing, unsafe or duplicate article ID: '+a.id);seen.add(a.id);}
const view=create(model,data,{clean:true}),esc=view.esc;
const version=crypto.createHash('sha256').update(raw).digest('hex').slice(0,12);
const template=fs.readFileSync(path.join(root,'index.html'),'utf8');
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const required=['style.css','editorial.css','app.js','publication-view.js','publication-model.js','content.js','editor.html','editor.js','ja-favicon.png','ja-lora-regular.woff','ja-lora-bold.woff','ja-lora-italic.woff','ja-inter-regular.woff','ja-inter-bold.woff','geneva-corraterie.webp','federal-palace-bern.webp','portrait.jpg'];
for(const name of required){fs.copyFileSync(path.join(root,name),path.join(out,name));}
for(const name of ['LICENSE-inter.txt','LICENSE-lora.txt','ja-private-banking.webp'])if(fs.existsSync(path.join(root,name)))fs.copyFileSync(path.join(root,name),path.join(out,name));
// Refresh changed code automatically, including the draft editor and preview renderer.
const scriptVersions=Object.fromEntries(['editor.js','publication-view.js'].map(name=>[name,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex').slice(0,12)]));
const versionScripts=html=>html.replace(/(editor\.js|publication-view\.js)(?:\?v=[^"]*)?(?=")/g,(match,name)=>name+'?v='+scriptVersions[name]);
fs.writeFileSync(path.join(out,'editor.html'),versionScripts(fs.readFileSync(path.join(out,'editor.html'),'utf8').replace(/content\.js\?v=[^"]+/g,'content.js?v='+version)));
fs.writeFileSync(path.join(out,'.nojekyll'),'');
const pages=[['home',''],['analysis',''],['news',''],['about',''],['contact',''],['privacy',''],...data.articles.map(a=>['article',a.id]),...data.pages.map(p=>['page',p.id])];
const cards=[];
function socialName(route,id){return route+(id?'-'+id:'')+'.jpg'}
function metadata(route,id,info){
 const canonical=origin+info.path,image=origin+'/social/'+socialName(route,id);
 const meta=(name,content)=>'<meta name="'+name+'" content="'+esc(content)+'">';
 const og=(name,content)=>'<meta property="'+name+'" content="'+esc(content)+'">';
 const metaDesc=info.description||'Independent perspectives on Swiss banking and compliance.';
 const article=info.article;
 const exact=article?.byline?.match(/(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})$/);
 const iso=exact?exact[3]+'-'+exact[2].padStart(2,'0')+'-'+exact[1].padStart(2,'0'):/^\d{4}-\d{2}-\d{2}$/.test(article?.date||'')?article.date:null;
 const published=iso&&!Number.isNaN(Date.parse(iso))?iso:null;
 const schema=article?{'@context':'https://schema.org','@type':'Article',headline:info.heading,description:metaDesc,image:[image],mainEntityOfPage:canonical,url:canonical,author:{'@type':'Person',name:view.bylineParts(article).author,url:origin+'/about/'},publisher:{'@type':'Person',name:'Javier Aguayo',url:origin+'/about/'},...(published?{datePublished:published}:{})}:null;
 return [
 '<link rel="canonical" href="'+esc(canonical)+'">',
 og('og:type',article?'article':'website'),og('og:site_name','Javier Aguayo | Banking & Compliance'),og('og:title',info.heading),og('og:description',metaDesc),og('og:url',canonical),og('og:image',image),og('og:image:secure_url',image),og('og:image:type','image/jpeg'),og('og:image:width','1200'),og('og:image:height','627'),og('og:image:alt',info.heading+' — Javier Aguayo'),og('og:locale','en_GB'),
 ...(article?[og('article:author',origin+'/about/'),og('article:section',info.category),...(published?[og('article:published_time',published)]:[])]:[]),
 meta('twitter:card','summary_large_image'),meta('twitter:title',info.heading),meta('twitter:description',metaDesc),meta('twitter:image',image),meta('twitter:image:alt',info.heading+' — Javier Aguayo'),
 ...(schema?['<script type="application/ld+json">'+JSON.stringify(schema).replace(/</g,'\\u003c')+'</script>']:[])
 ].join('\n');
}
function render(route,id,notFound=false){
 const info=view.pageInfo(route,id);
 let html=template
  .replace(/<title>[^<]*<\/title>/,()=>'<title>'+esc(info.title)+'</title>')
  .replace(/<meta name="description" content="[^"]*">/,()=>'<meta name="description" content="'+esc(info.description)+'">')
  .replace('</head>',()=> (notFound?'<meta name="robots" content="noindex">':metadata(route,id,info))+'\n</head>')
  .replace('<body class="publication">','<body class="publication" data-static-site="true">')
  .replace(/(href|src)="((?:ja-|style\.css|editorial\.css|publication-model\.js|publication-view\.js|content\.js|app\.js)[^"]*)"/g,'$1="/$2"')
  .replace(/content\.js\?v=[^"]+/g,'content.js?v='+version)
  .replace(/(<div class="nav-links" id="navigation-links">)[\s\S]*?(<\/div>)/,(_,a,b)=>a+view.navigationMarkup(false,view.currentKey(route,id))+b)
  .replace(/(<nav class="footer-navigation"[^>]*>)[\s\S]*?(<\/nav>)/,(_,a,b)=>a+view.navigationMarkup(true)+b)
  .replace(/(<div class="footer-note" id="footer-note">)[\s\S]*?(<\/div>)/,(_,a,b)=>a+view.footerNoteMarkup()+b)
  .replace(/(<main id="main"[^>]*>)[\s\S]*?(<\/main>)/,(_,a,b)=>a+view.page(route,id)+b);
 return view.prepare(versionScripts(html));
}
for(const [route,id] of pages){
 const info=view.pageInfo(route,id),dest=path.join(out,info.path.slice(1),'index.html');
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.writeFileSync(dest,render(route,id));
 cards.push({file:socialName(route,id),title:info.heading,category:info.category});
}
fs.writeFileSync(path.join(out,'404.html'),render('missing','',true));
fs.writeFileSync(path.join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.map(([r,id])=>'  <url><loc>'+esc(origin+view.pathFor(r,id))+'</loc></url>').join('\n')+'\n</urlset>\n');
fs.writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
fs.mkdirSync(path.join(out,'social'),{recursive:true});
const result=spawnSync(process.env.PYTHON||'python3',[path.join(root,'social-cards.py'),root,path.join(out,'social')],{input:JSON.stringify(cards),encoding:'utf8'});
if(result.status!==0)throw Error('Social card generation failed: '+(result.stderr||result.error));
console.log(result.stdout);
console.log('Built '+pages.length+' static pages, sitemap, robots.txt and '+cards.length+' share images.');

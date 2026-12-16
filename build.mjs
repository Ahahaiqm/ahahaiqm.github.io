import {readFile, writeFile, readdir, mkdir, cp, unlink} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
await mkdir(dist, {recursive:true});
const assets = path.join(dist,'assets');
await mkdir(assets, {recursive:true});
for (const name of await readdir(root)) {
 if (/^[a-z0-9_-]+\.(?:webp|jpe?g|png|gif|avif|svg)$/i.test(name) || ['site.js','site.css'].includes(name))
  await cp(path.join(root,name),path.join(assets,name));
}
await writeFile(path.join(dist,'.nojekyll'),'');
const escape = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const base = process.env.SITE_URL?.replace(/\/$/,'');
const icons = {
 home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
 user:'<circle cx="12" cy="7.5" r="4"/><path d="M4.5 21v-2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v2"/>',
 archive:'<path d="M4 8v11a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19V8M10 12h4"/><rect x="2.5" y="3.5" width="19" height="4.5" rx="1"/>',
 tag:'<path d="M4 3h8l9 9a1.6 1.6 0 0 1 0 2l-7 7a1.6 1.6 0 0 1-2 0l-9-9V4z"/><circle cx="8" cy="8" r="1.2"/>',
 calendar:'<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4m8-4v4"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 up:'<path d="M12 21V4m-7 7 7-7 7 7"/>',
 hash:'<path d="M10 3 6 21M18 3l-4 18M4 9h17M3 15h17"/>',
 github:'<path d="M9 21v-3c-4 1-4-2-6-2.5M15 21v-3.5c0-1-.2-1.6-.7-2 3.6-.4 6.2-1.7 6.2-6a5 5 0 0 0-1.4-3.6c.3-1.1.3-2.4-.2-3.6-1.3-.1-2.5.6-3.9 1.5a14 14 0 0 0-6 0C7.6 2.9 6.4 2.2 5.1 2.3c-.5 1.2-.5 2.5-.2 3.6a5 5 0 0 0-1.4 3.6c0 4.3 2.6 5.6 6.2 6-.5.4-.7 1-.7 2V21"/>',
 orbit:'<ellipse cx="12" cy="12" rx="6.4" ry="7.3" transform="rotate(-28 12 12)"/><ellipse cx="12" cy="12" rx="11.5" ry="3.4" transform="rotate(-28 12 12)"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.7"/><path d="m16 16 5 5"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 moon:'<path d="M20 15.5A9 9 0 0 1 8.5 4a9 9 0 1 0 11.5 11.5Z"/>',
 clock:'<circle cx="12" cy="12" r="8.4"/><path d="M12 7v5l3.5 2"/>',
 list:'<path d="M4 6h2m3 0h11M4 12h2m3 0h11M4 18h2m3 0h11"/>',
 bookmark:'<path d="M6 3.5h12v17L12 17l-6 3.5Z"/>',
 rss:'<path d="M4 5c8.3 0 15 6.7 15 15M4 11c5 0 9 4 9 9"/><circle cx="5" cy="19" r="1" fill="currentColor"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>', link:'<path d="m9 15 6-6m-4-2 2-2a4 4 0 0 1 6 6l-2 2m-4 4-2 2a4 4 0 0 1-6-6l2-2"/>'
};
const icon=(n,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${icons[n]}</svg>`;
function inline(s) {return escape(s).replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');}
function renderMarkdown(raw){
 const blocks=raw.trim().split(/(\x60{3}[^\n]*\n[\s\S]*?\n\x60{3})/g);
 const heads=[]; let html='';
 for(const block of blocks){
  if(block.startsWith('```')){html+='\n<pre><code>'+escape(block.split('\n').slice(1,-1).join('\n'))+'</code></pre>';continue;}
  for(const part of block.trim().split(/\r?\n\s*\n/).filter(Boolean)){
   if(/^## /.test(part)){const name=part.slice(3); heads.push(name);html+=`\n<h2 id="s${heads.length}">${inline(name)}</h2>`;}
   else html+='\n<p>'+inline(part)+'</p>';
  }
 } return {html,heads};
}
const posts=[];
for(const file of await readdir(root)){
 if(file==='README.md'||!file.endsWith('.md'))continue;
 const source=(await readFile(path.join(root,file),'utf8')).replaceAll('\r\n','\n');
 const match=/^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(source);
 if(!match)throw Error('文章头部格式有误 '+file);
 const meta=Object.fromEntries(match[1].split('\n').map(l=>{const i=l.indexOf(':');return [l.slice(0,i),l.slice(i+1).trim()]}));
 const slug=file.slice(0,-3); if(!/^[a-z0-9-]+$/.test(slug))throw Error('请使用英文短链接 '+file);
 for(const k of ['title','category','date','tags','description'])if(!meta[k])throw Error(file+' 缺少 '+k);
 if(!/^\d{4}-\d\d-\d\d$/.test(meta.date)) throw Error(file+' 日期格式有误');
 const body=match[2]; posts.push({...meta,slug,tags:meta.tags.split(/[,，]/).map(t=>t.trim()).filter(Boolean),body,minutes:Math.max(1,Math.ceil(body.length/280)),...renderMarkdown(body)});
}
posts.sort((a,b)=>b.date.localeCompare(a.date));
const postsDir=path.join(dist,'posts');
await mkdir(postsDir,{recursive:true});
const currentFiles=new Set(posts.map(p=>p.slug+'.html'));
for(const old of await readdir(postsDir)){
 if(/^[a-z0-9-]+\.html$/.test(old) && !currentFiles.has(old))await unlink(path.join(postsDir,old));
}
const readConfig = async name => JSON.parse(await readFile(path.join(root,name),'utf8'));
const [hero, friends, site] = await Promise.all([
  readConfig('home.json'),
  readConfig('friends.json'),
  readConfig('site.json')
]);
if (typeof site?.author !== 'string' || !site.author.trim()) {
  throw Error('请在 site.json 中填写 author');
}
const author = escape(site.author.trim());
if (!hero || typeof hero !== 'object' || Array.isArray(hero)) throw Error('home.json 应为一个对象');
const featured=hero.featuredPost ? posts.find(p=>p.slug===hero.featuredPost) : posts[0];
if(!featured)throw Error('请确认 仓库根目录至少有一篇文章，且首页指定的文章存在。');
const cats=[...new Set(posts.map(p=>p.category))];
const tags=[...new Set(posts.flatMap(p=>p.tags))];
const url=p=>'posts/'+p.slug+'.html';
const nav=[['首页','index.html','home'],['归档','archive.html','archive'],['标签','tags.html','tag'],['友链','friends.html','link'],['关于','about.html','user']];
const years=[...new Set(posts.map(p=>p.date.slice(0,4)))];
const tagLink=(t,pre='')=>`<a href="${pre}tags.html#tag-${tags.indexOf(t)}">${escape(t)}</a>`;
const widget=(sym,name,content)=>`<section class="widget"><h2>${icon(sym,19)}${name}</h2>${content}</section>`;
const rail=`<button class="find surface search-open">${icon('search',19)}<span>搜索文章</span><kbd>Ctrl K</kbd></button>
${widget('archive','归档',`<div class="surface years">${years.map(y=>`<a href="archive.html#year-${y}">${y}<span>${posts.filter(p=>p.date.startsWith(y)).length}</span></a>`).join('')}</div>`)}
${widget('hash','分类',`<div class="cloud">${cats.map((c,i)=>`<a href="tags.html#cat-${i}">${escape(c)}</a>`).join('')}</div>`)}
${widget('tag','标签',`<div class="cloud">${tags.map(t=>tagLink(t)).join('')}</div>`)}`;
function postHead(p,detail=false){
 const pre=detail?'../':'';
 const img=p.cover?`<div class="cover ${p.cover==='orbit.webp'?'planet':''}"><img src="${pre}assets/${escape(p.cover)}" alt=""></div>`:'';
 const link=body=>detail?body:`<a href="${url(p)}" aria-label="${escape(p.title)}">${body}</a>`;
 return `${img?link(img):''}<header class="post-head">
    <a class="category" href="${pre}tags.html#cat-${cats.indexOf(p.category)}">${escape(p.category)}</a>
    <h1>${link(escape(p.title))}</h1>
    <p>${escape(p.description)}</p>
    <div class="meta">
      <time datetime="${p.date}">${icon('calendar',16)}${p.date}</time>
      <span>${icon('clock',16)}阅读约 ${p.minutes} 分钟</span>
      ${detail?'':`<a class="read" aria-label="阅读全文" href="${url(p)}">阅读全文 ${icon('arrow',17)}</a>`}
    </div>
  </header>`;
}
async function page(file,title,content,active,description=site.author+' 的个人博客，记录编程、声音与日常观察。',right=rail){
 const prefix=file.startsWith('posts/')?'../':'';
 const text=`<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="description" content="${escape(description)}">
  <title>${escape(title)} · 夜航手记</title>
  <link rel="icon" href="${prefix}assets/favicon.svg">
  <link rel="alternate" type="application/atom+xml" href="${prefix}feed.xml">
  <script>try{if(localStorage.getItem('nightlog-theme')==='dark')document.documentElement.dataset.theme='dark'}catch{}</script>
  <link rel="stylesheet" href="${prefix}assets/site.css">
  <script defer src="${prefix}assets/search-index.js"></script>
  <script defer src="${prefix}assets/site.js"></script>
</head>
<body data-base="${prefix}" id="top">
  <a href="#main" class="skip">跳到正文</a>
  <div class="layout">
    <aside class="profile">
      <a class="brand" href="${prefix}index.html">
        <div class="portrait"><img src="${prefix}assets/${escape(site.avatar||'about-duet.webp')}" alt=""><i>${icon('orbit',22)}</i></div>
        <div><b>夜航手记</b><span>${author}</span></div>
      </a>
      <div class="social">
        ${/^https:\/\/github\.com\//.test(site.github)?`<a href="${escape(site.github)}" target="_blank" rel="noopener" aria-label="GitHub" title="GitHub">${icon('github',20)}</a>`:''}
        <a href="${prefix}feed.xml" aria-label="订阅" title="订阅">${icon('rss',20)}</a>
      </div>
      <nav aria-label="主导航">
        ${nav.map(([name,f,sym])=>`<a href="${prefix}${f}" ${active===name?'aria-current="page"':''}>${icon(sym,19)}${name}</a>`).join('\n        ')}
      </nav>
      <button class="search-open compact-search" aria-label="搜索文章">${icon('search',19)}<span>搜索</span></button>
      <button class="theme" aria-label="切换主题">${icon('moon',19)}${icon('sun',19)}<span></span></button>
    </aside>
    <div class="center">
      <main id="main">${content}</main>
      <footer><span>© ${new Date().getUTCFullYear()} ${author}</span><a href="${prefix}feed.xml">RSS 订阅 ${icon('rss',14)}</a></footer>
    </div>
    <aside class="widgets">${right}</aside>
  </div>
  <dialog id="search-dialog" aria-label="搜索文章">
    <form method="dialog" class="search-bar">${icon('search',21)}<input id="query" type="search" aria-label="搜索文章" placeholder="搜索标题、标签或正文…" autocomplete="off">
      <button title="关闭搜索" aria-label="关闭搜索">${icon('close')}</button>
    </form>
    <div id="search-results" aria-live="polite"></div>
  </dialog>
  <div id="notice" role="status"></div>
</body>
</html>`;
 await writeFile(path.join(dist,file),text);
}
const home=[featured,...posts.filter(p=>p!==featured)].map(p=>`<article class="surface preview">${postHead(p)}</article>`).join('\n');
await page('index.html','首页',home,'首页');
const listRow=p=>`<a class="row-link" href="${url(p)}"><time>${p.date}</time><strong>${escape(p.title)}</strong>${icon('arrow',17)}</a>`;
const archive=`<div class="surface sheet"><h1>文章归档</h1>
  <div class="filters">
    <button data-archive="all" aria-pressed="true">全部文章</button>
    <button data-archive="saved" aria-pressed="false">${icon('bookmark',15)} 我的收藏</button>
  </div>
  ${years.map(y=>`<section class="month" id="year-${y}"><h2>${y}</h2>
    ${posts.filter(p=>p.date.startsWith(y)).map(p=>`<div data-archive-slug="${p.slug}">${listRow(p)}</div>`).join('')}
  </section>`).join('')}
  <p id="empty-saved" hidden>还没有收藏。在文章页点击「收藏」，就能在这里找到它。</p>
</div>`;
await page('archive.html','文章归档',archive,'归档');
const topics=[...tags.map((t,i)=>({key:'tag-'+i,label:t,matches:posts.filter(p=>p.tags.includes(t))})),
 ...cats.map((c,i)=>({key:'cat-'+i,label:c,matches:posts.filter(p=>p.category===c)}))];
const tagPage=`<div class="surface sheet"><h1>标签与分类</h1>
  <div class="filters"><a href="#all" data-topic="all">全部</a>
  ${topics.map(t=>`<a href="#${t.key}" data-topic="${t.key}">${escape(t.label)}</a>`).join('')}</div>
  ${posts.map(p=>`<div data-topics="${topics.filter(t=>t.matches.includes(p)).map(t=>t.key).join(' ')}">${listRow(p)}</div>`).join('')}
</div>`;
await page('tags.html','标签与分类',tagPage,'标签');
if (!Array.isArray(friends)) throw Error('friends.json 应为一个列表，用 [ ] 包住所有友链。');
function friendCard(friend, index) {
 const hint = 'friends.json 第 '+(index+1)+' 条';
 if (!friend || typeof friend.name !== 'string' || !friend.name.trim()) throw Error(hint+' 缺少 name');
 let target;
 try { target = new URL(friend.url); } catch { throw Error(hint+' 的 url 需要填写完整网址'); }
 if (!['https:','http:'].includes(target.protocol) || target.username || target.password) throw Error(hint+' 请使用普通 http 或 https 网址');
 if (friend.description != null && typeof friend.description !== 'string') throw Error(hint+' 的 description 应为文字');
 const name = friend.name.trim();
 return `<a class="friend-card" href="${escape(target.href)}" target="_blank" rel="noopener noreferrer">
<span class="friend-initial" aria-hidden="true">${escape([...name][0])}</span>
<div>
  <h2>${escape(name)}</h2>
  <span class="friend-host">${escape(target.host)}</span>${friend.description ? '<p>'+escape(friend.description)+'</p>' : ''}</div>
  </a>`;
}

const friendList = friends.length ? friends.map(friendCard).join('\n') : '<p class="muted">暂时还没有友链。</p>';
await page('friends.html','友链','<div class="surface sheet"><h1>友链</h1>'+friendList+'</div>','友链');
const about=(await readFile(path.join(root,'about.html'),'utf8')).replaceAll('{{author}}',()=>author);
await page('about.html','关于','<div class="surface sheet">'+about+'</div>','关于');
for(const [i,p] of posts.entries()){
 const next=posts[(i+1)%posts.length];
 const toc=`<nav class="toc" aria-label="文章目录">${p.heads.map((h,j)=>`<a href="#s${j+1}"><small>${String(j+1).padStart(2,'0')}</small>${escape(h)}</a>`).join('')}</nav>`;
 const article=`<div class="reading-progress" aria-hidden="true"></div>
  <article class="surface reader" data-post="${p.slug}">
    ${postHead(p,true)}
    ${p.heads.length?`<details class="mobile-toc"><summary>文章目录</summary>${toc}</details>`:''}
    <div class="prose">${p.html}</div>
    <div class="post-actions">
      <div class="post-tags">${p.tags.map(t=>tagLink(t,'../')).join('')}</div>
      <button id="save-post" aria-pressed="false">${icon('bookmark',17)}<span>收藏</span></button>
      <button id="copy-url">${icon('link',17)}复制链接</button>
    </div>
  </article>
  ${posts.length>1?`<a class="next" href="${next.slug}.html">下一篇　${escape(next.title)} ${icon('arrow')}</a>`:''}`;
 const right=`${p.heads.length?widget('list','文章目录',`<div class="surface">${toc}</div>`):''}
   <a class="to-top" href="#top">${icon('up',16)}回到顶部</a>`;
 await page(url(p),p.title,article,'',p.description,right);
}
await writeFile(path.join(dist,'assets/search-index.js'),'window.NIGHTLOG_SEARCH='+JSON.stringify(posts.map(({slug,title,tags,category,body,description})=>({slug,title,tags,category,body,description}))).replaceAll('<','\\u003c')+';');
const feedBase=base||'.';
const entryUrl=p=>feedBase+'/posts/'+p.slug+'.html';
const atom=`<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>夜航手记</title><id>urn:nightlog:42</id><updated>${posts[0].date}T00:00:00Z</updated><author><name>${author}</name></author><link href="${escape(feedBase)}/"/><link rel="self" href="${escape(feedBase)}/feed.xml"/>${posts.map(p=>`<entry><title>${escape(p.title)}</title><id>urn:nightlog:42:${p.slug}</id><updated>${p.date}T00:00:00Z</updated><link href="${escape(entryUrl(p))}"/><summary>${escape(p.description)}</summary></entry>`).join('\n')}</feed>`;
await writeFile(path.join(dist,'feed.xml'),atom);
if(base)await writeFile(path.join(dist,'sitemap.xml'),`<?xml version="1.0" encoding="utf-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...nav.map(n=>n[1]),...posts.map(p=>'posts/'+p.slug+'.html')].map(f=>'<url><loc>'+escape(base+'/'+f)+'</loc></url>').join('\n')}</urlset>`);
console.log('Built '+posts.length+' posts in dist.');

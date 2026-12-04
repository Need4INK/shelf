/* Home: Latest Addition, ready-gate fade-in, banner sayings, offline + auto-update. Loaded after scene.js. */
/* ---------- latest addition card ---------- */
let BOOKS=[];
function newestBook(){return BOOKS.reduce((a,b)=>b&&b.status!=='wishlist'&&(!a||(b.added||0)>(a.added||0))?b:a,null)}   // owned books only
function whenText(ms){
  if(!ms)return '';const d=new Date(ms),n=new Date(),day=864e5;
  const diff=Math.floor((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/day);
  if(diff<=0)return 'Added today';if(diff===1)return 'Added yesterday';
  return 'Added '+d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:d.getFullYear()===n.getFullYear()?undefined:'numeric'});
}
function renderGenres(){
  const n={};BOOKS.forEach(b=>{if(b.status==='wishlist')return;const g=GENRES.includes(b.genre)?b.genre:'Other';n[g]=(n[g]||0)+1});   // owned books only
  document.querySelectorAll('#genres .gc').forEach(c=>{const k=n[c.dataset.g]||0;c.querySelector('.gn').textContent=k;
    c.setAttribute('aria-label',c.dataset.g+', '+k+' book'+(k===1?'':'s'));
    const l=c.querySelector('.gl');l.style.fontSize='';let f=40;while(l.scrollWidth>111&&f>25){l.style.fontSize=--f+'px'}});
}
// genre tiles open the shelf with her owned books of that genre
document.querySelectorAll('#genres .gc').forEach(c=>c.addEventListener('click',()=>{location.href='library.html?genre='+encodeURIComponent(c.dataset.g)}));
let seenMark=null;   // Store's change mark when the books were last read
async function loadBooks(){
  seenMark=Store.changedAt();
  BOOKS=await Store.list();   // light copies: only what Home shows
  // books from before genres: guess one once from the full record (she can change it on the book page)
  const todo=BOOKS.filter(b=>!GENRES.includes(b.genre)),full=[];
  for(const b of todo){const f=await Store.get(b.id).catch(()=>null);b.genre=guessGenre(f||b);if(f){f.genre=b.genre;full.push(f)}}
  renderLatest();renderWish();renderGenres();
  for(const f of full)await Store.put(f,false).catch(()=>{});
  if(full.length)seenMark=Store.changedAt();   // her own genre tidy-up is not news
}
// coming back: read the books again only if something changed meanwhile; otherwise just keep "Added today" up to date
function backHome(){if(Store.changedAt()!==seenMark)return loadBooks();const b=newestBook();if(b)document.getElementById('laWhen').textContent=whenText(b.added)}
function renderLatest(){
  const b=newestBook();
  const title=b?(b.title||'Untitled'):'No books yet';
  const tEl=document.getElementById('laTitle');tEl.textContent=title;
  tEl.style.fontSize='';let fs=35;while(tEl.scrollWidth>tEl.clientWidth&&fs>27){tEl.style.fontSize=--fs+'px'}   // long titles shrink a little, then …
  document.getElementById('laAuthor').textContent=b?((b.authors||[]).join(', ')||'Unknown author'):'Add your first book';
  document.getElementById('laWhen').textContent=b?whenText(b.added):'';
  setBook(document.getElementById('laBook'),b?{...b,title}:null);
}
/* ---------- You might like: a trending book (Open Library, saved once a day, kept 7 days) that isn't hers yet,
   else a random wishlist book; a new one each time Home opens ---------- */
const SUG_SUBJ=['fantasy','romance','witchcraft'],SUG_KEEP=7*864e5,SUG_CAP=30;
const sugGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},sugSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const sugPlain=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(':')[0].replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^(the|a|an) /,'');
function sugList(){const c=sugGet('suggest.cache',null);return c&&c.v===2&&Date.now()-c.at<SUG_KEEP?c.list:[]}   // v2: only books from the last 5 years
function sugFree(){const l=sugList();if(!l.length)return l;const hid=new Set(sugGet('suggest.hidden',[])),isb=new Set(),tit=new Set();
  BOOKS.forEach(b=>{if(b.isbn13)isb.add(b.isbn13);if(b.isbn10)isb.add(b.isbn10);const t=sugPlain(b.title);if(t)tit.add(t)});
  return l.filter(s=>!hid.has(s.k)&&!s.i.some(i=>isb.has(i))&&!tit.has(sugPlain(s.t)))}
// once a day, a few seconds after Home is up or when she comes back to it (failed tries wait 10 min); the card picks it up on the next Home visit
function sugRefresh(){const day=new Date().toDateString(),c=sugGet('suggest.cache',null);
  if(c&&c.v===2&&c.day===day||!navigator.onLine||Date.now()-sugGet('suggest.try',0)<6e5)return;sugSet('suggest.try',Date.now());
  const one=s=>{const ctl=new AbortController();setTimeout(()=>ctl.abort(),20000);
    return fetch('https://openlibrary.org/search.json?q='+encodeURIComponent('subject:'+s+' language:eng first_publish_year:['+(new Date().getFullYear()-5)+' TO *]')+'&sort=trending&limit=20&fields=key,title,author_name,cover_i,editions,editions.isbn',{signal:ctl.signal}).then(r=>r.ok?r.json():Promise.reject())};
  Promise.allSettled(SUG_SUBJ.map(one)).then(rs=>{const seen=new Set(),list=[];
    rs.forEach(r=>{if(r.status==='fulfilled')(r.value.docs||[]).forEach(d=>{if(!d.cover_i||!d.title||!d.key||seen.has(d.key))return;seen.add(d.key);
      const e=d.editions&&d.editions.docs&&d.editions.docs[0];list.push({k:d.key,t:d.title,a:(d.author_name||[]).slice(0,2),c:d.cover_i,i:(e&&e.isbn||[]).slice(0,4)})})});
    if(list.length)sugSet('suggest.cache',{v:2,day,at:Date.now(),list})})}
setTimeout(sugRefresh,3000);
// covers kept on the phone (newest 30) so a pick seen before still has its cover offline
let sugURL=null;
async function sugCover(id){const u='https://covers.openlibrary.org/b/id/'+id+'-M.jpg';
  try{let r;const c='caches' in window?await caches.open('shelf-sug'):null;if(c)r=await c.match(u);
    if(!r){r=await fetch(u);if(!r.ok)return null;if(c){await c.put(u,r.clone());c.keys().then(ks=>ks.slice(0,Math.max(0,ks.length-SUG_CAP)).forEach(k=>c.delete(k)))}}
    return URL.createObjectURL(await r.blob())}catch(e){return null}}
let wishId=null,lastWish=null,sug=null;
function pickWish(){sug=null;const f=sugFree();
  if(f.length){let seen=sugGet('suggest.seen',[]),pool=f.filter(s=>!seen.includes(s.k));if(!pool.length){seen=[];pool=f}   // no repeats until all were shown
    sug=pool[Math.floor(Math.random()*pool.length)];seen.push(sug.k);sugSet('suggest.seen',seen.slice(-100));wishId='sug';return}
  const w=BOOKS.filter(b=>b.status==='wishlist');if(!w.length){wishId=null;return}
  const pool=w.length>1?w.filter(b=>b.id!==lastWish):w;wishId=pool[Math.floor(Math.random()*pool.length)].id;lastWish=wishId}
function renderWish(){
  if(wishId==='sug'&&!(sug&&sugFree().some(s=>s.k===sug.k)))wishId=null;   // added or hidden since: pick again
  let b=wishId==='sug'?null:BOOKS.find(x=>x.id===wishId&&x.status==='wishlist');
  if(!b&&wishId!=='sug'){pickWish();b=wishId==='sug'?null:BOOKS.find(x=>x.id===wishId)}
  if(sug&&wishId==='sug')b={title:sug.t,authors:sug.a};
  const title=b?(b.title||'Untitled'):'No wishes yet';
  const tEl=document.getElementById('wiTitle');tEl.textContent=title;
  tEl.style.fontSize='';let fs=35;while(tEl.scrollWidth>tEl.clientWidth&&fs>27){tEl.style.fontSize=--fs+'px'}
  document.getElementById('wiAuthor').textContent=b?((b.authors||[]).join(', ')||'Unknown author'):'Add a book to your wishlist';
  document.getElementById('wiNote').textContent=b?(wishId==='sug'?'Trending now':'On your wishlist'):'';
  const el=document.getElementById('wiBook');
  if(wishId!=='sug'){el._sugK=null;setBook(el,b?{...b,title}:null);return}
  const s=sug;if(el._sugK===s.k)return;el._sugK=s.k;   // same pick: keep its cover
  setBook(el,{title});sugCover(s.c).then(url=>{if(sug!==s||!url){if(url)URL.revokeObjectURL(url);return}
    if(sugURL)URL.revokeObjectURL(sugURL);sugURL=url;setBook(el,{title,cover:url})});
}
document.querySelectorAll('#nook .cr-title,#nook .cr-author,#nook .la-when,#wiBook').forEach(e=>{e.style.cursor='pointer';e.addEventListener('click',()=>{
  if(wishId==='sug'&&sug){const q=new URLSearchParams({list:'wishlist',suggest:sug.k,title:sug.t});if(sug.a[0])q.set('author',sug.a[0]);if(sug.i[0])q.set('isbn',sug.i[0]);location.href='add.html?'+q}
  else if(wishId)location.href='book.html?id='+encodeURIComponent(wishId)})});
addEventListener('pageshow',()=>{wishId=null});   // coming back to Home: a new teaser
document.querySelectorAll('#reading .cr-title,#reading .cr-author,#reading .la-when,#laBook').forEach(e=>{e.style.cursor='pointer';e.addEventListener('click',()=>{
  const b=newestBook();if(b&&b.id)location.href='book.html?id='+encodeURIComponent(b.id)})});
const booksP=loadBooks();if(window.__ip){__ip.mark('home.js runs');booksP.then(()=>__ip.mark('books loaded'),()=>{})}
Store.onChange(loadBooks);{const ti=document.querySelector('#tabbar img');if(ti&&!ti.complete)ti.addEventListener('load',layoutCards);}layoutCards();if(document.fonts)document.fonts.ready.then(()=>{renderGenres();renderLatest();renderWish()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){backHome();setTimeout(sugRefresh,3000)}});

/* ---------- show Home only when it's ready: pictures decoded, fonts, books (max 2.5 s; 15 s while the intro plays,
   so a first open on a slow connection keeps the closing mist up until the art is really in) ---------- */
(function(){
  const urls=new Set(PICS.map(i=>i.src)),re=/url\(\s*['"]?([^'")]+)['"]?\s*\)/g;
  const add=t=>{let m;re.lastIndex=0;while((m=re.exec(t)))if(m[1].includes('img/'))urls.add(new URL(m[1],location.href).href)};
  document.querySelectorAll('img[src]').forEach(i=>{if(i.getAttribute('src'))urls.add(i.src)});
  for(const sh of document.styleSheets){try{for(const r of sh.cssRules)add(r.cssText)}catch(e){}}
  document.querySelectorAll('[style*="url("]').forEach(el=>add(el.getAttribute('style')));
  // all pictures download together, but are decoded one after another, so no single frame carries them all
  const imgs=[...urls].map(u=>{const i=new Image();i.src=u;return i});
  const pics=[imgs.reduce((p,i)=>p.then(()=>(i.decode?i.decode():new Promise(r=>{if(i.complete)r();else i.onload=i.onerror=r})).catch(()=>{}).then(()=>{window.__ip&&__ip.mark('picture ready: '+i.src.split('/').pop())})),Promise.resolve())];
  const fonts=document.fonts?document.fonts.ready.catch(()=>{}):null;
  const show=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.add('ready')));
  Promise.race([Promise.all([...pics,fonts,booksP.catch(()=>{})]),new Promise(r=>setTimeout(r,document.documentElement.classList.contains('spell-on')?15000:2500))]).then(show);
})();

/* ---------- banner: a random magical saying (her list of 300, quotes.json) ---------- */
let QUOTES=null;
/* one line if it fits; otherwise two balanced lines, each with at least two words; shrinks the font only if needed */
const qCtx=document.createElement('canvas').getContext('2d');
function fitQuote(q){
  const text=(q.dataset.t||q.textContent).trim(),words=text.split(/\s+/),ff=getComputedStyle(q).fontFamily,maxW=584;
  const wd=t=>qCtx.measureText(t).width;let best=null,f=30;
  for(;f>=20;f--){qCtx.font=f+'px '+ff;
    if(wd(text)<=maxW){best=[text];break}
    let pick=null;for(let k=2;k<=words.length-2;k++){const a=words.slice(0,k).join(' '),b=words.slice(k).join(' '),m=Math.max(wd(a),wd(b));if(!pick||m<pick.m)pick={m,a,b}}
    if(pick&&pick.m<=maxW){best=[pick.a,pick.b];break}}
  if(!best){f=20;best=[text]}
  q.style.fontSize=f+'px';q.textContent='';
  best.forEach((t,i)=>{if(i)q.appendChild(document.createElement('br'));q.appendChild(document.createTextNode(t))});
}
function showQuote(){
  if(!QUOTES||!QUOTES.length)return;
  let last=-1;try{last=+(localStorage.getItem('home.quote')??-1)}catch(e){}
  let i;do{i=Math.floor(Math.random()*QUOTES.length)}while(QUOTES.length>1&&i===last);   // never the same one twice in a row
  try{localStorage.setItem('home.quote',i)}catch(e){}
  const q=document.getElementById('quote');q.style.opacity=0;
  setTimeout(()=>{q.dataset.t=QUOTES[i];fitQuote(q);q.style.opacity=1},q.textContent?350:0);
}
try{QUOTES=JSON.parse(localStorage.getItem('quotes.cache')||'null')}catch(e){}if(QUOTES)showQuote();   // saved copy: the saying is there at once
setTimeout(()=>fetch('quotes.json').then(r=>r.json()).then(a=>{const first=!QUOTES;QUOTES=a;try{localStorage.setItem('quotes.cache',JSON.stringify(a))}catch(e){}if(first)showQuote()}).catch(()=>{}),300);   // after the scene is up
// a new saying each time Home is entered: app opened, or back from another screen / app
addEventListener('pageshow',e=>{if(e.persisted)showQuote()});
// back from a Book page (kept in memory): it may have been changed or removed; Undo puts a book back
addEventListener('pageshow',e=>{if(e.persisted){if(Store.changedAt()!==seenMark)loadBooks();else{backHome();renderWish()}}});addEventListener('shelf-undo',()=>loadBooks());
if(document.fonts)document.fonts.ready.then(()=>{const q=document.getElementById('quote');if(q.dataset.t)fitQuote(q)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)showQuote()});

/* ---------- offline + auto-update ---------- */
const APP_VERSION='home-238';
// fetch fresh copies of the saved pictures in the background; a picture is swapped only once its new copy
// has fully arrived, and unchanged ones are left alone (the server answers 'not changed' cheaply).
// Resolves true if any picture actually changed.
function refreshArt(){
  if(!('caches' in window))return Promise.resolve(false);
  const tag=r=>r.headers.get('etag')||r.headers.get('last-modified')||'';
  return caches.open('shelf-v3').then(c=>c.keys().then(ks=>Promise.all(ks.filter(k=>/\.(png|jpe?g|webp|gif|svg)$/i.test(new URL(k.url).pathname)).map(k=>
    c.match(k).then(old=>fetch(k.url+'?check=1',{cache:'no-cache'}).then(async r=>{
      if(!r.ok)return false;
      const b=await r.blob();
      if(old){const t=tag(r);if(t&&t===tag(old))return false;if(!t&&(await old.blob()).size===b.size)return false}
      await c.put(k,new Response(b,{headers:r.headers}));return true
    })).catch(()=>false))))).then(a=>a.includes(true)).catch(()=>false)
}
// a new version arrived: refresh the pictures once; reload only if new art actually came in
try{const v=localStorage.getItem('home.ver');
  if(v!==APP_VERSION){localStorage.setItem('home.ver',APP_VERSION);
    if(v)refreshArt().then(ch=>{if(ch)location.reload()})}}catch(e){}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
// refresh every saved page file from the web, so the reload opens the new version (and it still works offline)
function dropCode(){return 'caches' in window?caches.open('shelf-v3').then(c=>c.keys().then(ks=>Promise.all(ks.filter(k=>!/\.(png|jpe?g|webp|gif|svg|woff2?)$/i.test(new URL(k.url).pathname)).map(k=>fetch(k.url,{cache:'no-store'}).then(r=>r.ok?c.put(k,r):c.delete(k)).catch(()=>{}))))).catch(()=>{}):Promise.resolve()}
async function checkUpdate(){
  try{
    const html=await (await fetch('./?check='+Date.now(),{cache:'no-store'})).text();
    const m=html.match(/name="app-version" content="([^"]+)"/);
    if(m&&m[1]!==APP_VERSION){let tried='';try{tried=sessionStorage.getItem('home.reloadFor')||''}catch(e){}
      if(tried!==m[1]){try{sessionStorage.setItem('home.reloadFor',m[1])}catch(e){}await Promise.all([dropCode(),refreshArt()]);location.reload()}}
  }catch(e){}
}
// on opening, then at most every 30 minutes when she comes back
let checkedAt=0;
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-checkedAt>18e5){checkedAt=Date.now();checkUpdate()}});
checkedAt=Date.now();checkUpdate();

/* Framed book: the book from the design, tinted with the cover's colour, cover in a gold frame.
   Use: <div class="bk"> markup (see bookFrameHTML) + setBook(el, book). Shared by every page. No web links: covers are pictures saved on the phone. */
function bookFrameHTML(){return '<img class="bk-shadow" src="img/book.png" alt=""><div class="bk-tint"></div><img class="bk-shade" src="img/book_shade.png" alt=""><img class="bk-gold" src="img/book_gold.png" alt=""><div class="bk-frame"><img class="bk-cover" alt="" hidden><div class="bk-ph"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M24 6a14 14 0 1 0 10 24A11 11 0 1 1 24 6z" fill="#e9c873"/><path d="M31 9l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill="#f6dc96"/></svg><span></span></div></div>'}
/* dominant colour of a cover: strongest hue family, weighted by how vivid it is */
function coverColor(img){
  const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d',{willReadFrequently:true});
  x.drawImage(img,0,0,32,32);const d=x.getImageData(0,0,32,32).data;
  const bins=Array.from({length:12},()=>({w:0,r:0,g:0,b:0}));let gr=0,gg=0,gb=0,n=0,vivid=0;
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),s=mx?(mx-mn)/mx:0,v=mx/255;
    gr+=r;gg+=g;gb+=b;n++;if(s<.25||v<.15)continue;vivid++;
    let h=mx===r?((g-b)/(mx-mn))%6:mx===g?(b-r)/(mx-mn)+2:(r-g)/(mx-mn)+4;h=(h*60+360)%360;
    const k=bins[Math.floor(h/30)],w=s*v;k.w+=w;k.r+=r*w;k.g+=g*w;k.b+=b*w}
  const best=bins.reduce((a,b)=>b.w>a.w?b:a);
  const hex=(r,g,b)=>'#'+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
  if(vivid<n*.12||!best.w)return hex(gr/n,gg/n,gb/n);         // mostly grey / black / white
  return hex(best.r/best.w,best.g/best.w,best.b/best.w);
}
/* the book's own colour: a deep, leather-like version of the cover's main colour */
function bookTint(hex){
  if(!hex)return null;
  const r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;
  if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?((g-b)/d+(g<b?6:0)):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}
  if(s<.12)return l>.6?'hsl(30 12% 70%)':'hsl(260 8% 24%)';      // white covers: pale cloth; grey/black: charcoal
  return `hsl(${Math.round(h)} ${Math.round(Math.min(.7,.3+s*.45)*100)}% ${l>.7?50:40}%)`;
}
function paintBook(el,hex){const t=bookTint(hex);if(t)el.style.setProperty('--tint',t);else el.style.removeProperty('--tint')}
/* lazy covers in lists: load when within about a screen of the view, free the memory when scrolled far away */
const bkLazy=(()=>{
  if(typeof IntersectionObserver==='undefined')return null;
  const obs=new Map();   // scroller → { near, far }
  const scroller=el=>{for(let p=el.parentElement;p&&p!==document.documentElement;p=p.parentElement){const o=getComputedStyle(p).overflowY;if(o==='auto'||o==='scroll')return p}return null};
  const pair=root=>{let o=obs.get(root);if(o)return o;
    o={near:new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting&&e.target._bkLoad)e.target._bkLoad()}),{root,rootMargin:'100% 0px'}),
       far:new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting&&e.target._bkFree)e.target._bkFree()}),{root,rootMargin:'250% 0px'})};
    obs.set(root,o);return o};
  const watch=el=>{const root=scroller(el);if(!root)return false;const o=pair(root);o.near.unobserve(el);o.far.unobserve(el);o.near.observe(el);o.far.observe(el);return true};
  // lists build a book before putting it on the page: look for its scroller once it is there
  const lazy=el=>{if(el.isConnected)return watch(el);requestAnimationFrame(()=>{if(!watch(el)&&el._bkLoad)el._bkLoad()});return true};
  lazy.drop=el=>obs.forEach(o=>{o.near.unobserve(el);o.far.unobserve(el)});
  return lazy;
})();
/* a list removed these books from the page: stop watching them and free their covers
   (a cover is kept if the same book is still shown elsewhere on the page, e.g. it just moved to the next slot) */
function bkForget(root){
  if(!root||!root.querySelectorAll)return;
  const els=root.matches&&root.matches('[data-bid]')?[root]:[];els.push(...root.querySelectorAll('[data-bid]'));
  els.forEach(el=>{
    if(bkLazy)bkLazy.drop(el);clearTimeout(el._bkT);
    const id=el.dataset.bid,on=!!el._bkFree;el._bkLoad=el._bkFree=null;el._bkBook=null;
    // checked after the list has finished rebuilding, so a book that only moved keeps its picture (no flash)
    if(on&&id&&typeof Store!=='undefined'&&Store.release)queueMicrotask(()=>{if(!document.querySelector('[data-bid="'+CSS.escape(id)+'"]'))Store.release(id)});
  });
}
/* small spots (Library, Search…) take the cover's small copy: only when the spot is no bigger than it on this screen */
function bkSmall(el){if(typeof Store==='undefined'||!Store.thumbURL)return false;const f=el.querySelector('.bk-frame');if(!f)return false;
  const r=f.getBoundingClientRect(),d=window.devicePixelRatio||1;return r.width>0&&r.width*d<=260&&r.height*d<=390}
/* the book: saved picture (book.cover 'pic:…', by id), a picture not saved yet (book.cover = blob:/data: URL, no id), else the plain mushroom cover */
function setBook(el,b){
  const im=el.querySelector('.bk-cover'),ph=el.querySelector('.bk-ph'),sp=ph.querySelector('span');
  const title=b?(b.title||''):'';
  if(b&&b.id)el.dataset.bid=b.id;else delete el.dataset.bid;
  el._bkBook=b;el._bkLoad=el._bkFree=null;clearTimeout(el._bkT);
  const showPh=()=>{im.hidden=true;ph.hidden=false};
  const key=b?(b.id||'')+'|'+(b.cover||''):'';el.dataset.cover=key;
  const cv=b&&b.cover||'',direct=/^(blob:|data:)/.test(cv),saved=!direct&&typeof Store!=='undefined'&&Store.hasPic(cv)&&b.id;
  paintBook(el,saved||direct?(b.color||null):null);
  // a cover being looked for: small "finding cover…" until it slots in or the 5 s are up
  const fd=!saved&&!direct&&b&&b.id&&typeof Store!=='undefined'?Store.finding(b.id):0;
  sp.textContent=fd?'finding cover…':title;ph.classList.toggle('finding',!!fd);
  if(fd)Store.resume(b);
  if(fd)el._bkT=setTimeout(()=>{if(el._bkBook===b)setBook(el,b)},fd-Date.now()+50);
  if(!saved&&!direct){im.removeAttribute('src');showPh();return}
  const show=url=>{
    if(el.dataset.cover!==key)return;
    if(!url){showPh();return}
    im.onload=()=>{if(el.dataset.cover===key){im.hidden=false;ph.hidden=true}};
    im.onerror=showPh;
    if(im.getAttribute('src')!==url)im.src=url;else if(im.complete&&im.naturalWidth){im.hidden=false;ph.hidden=true}
  };
  if(direct){show(cv);return}
  // until the picture is ready the mushroom holds the spot (same size, no jumps)
  if(im.getAttribute('src')&&!im.hidden){}else showPh();
  let on=false;
  el._bkLoad=()=>{if(on)return;on=true;(bkSmall(el)?Store.thumbURL(b.id,cv):Store.coverURL(b.id)).then(show)};
  el._bkFree=()=>{if(!on)return;on=false;im.removeAttribute('src');showPh();Store.release(b.id)};
  if(!(bkLazy&&bkLazy(el)))el._bkLoad();
}
/* a cover arrived (download / Find cover): every framed book of it on this page updates */
document.addEventListener('shelf-cover',e=>{const b=e.detail;if(!b||!b.id)return;
  document.querySelectorAll('.bk[data-bid]').forEach(el=>{if(el.dataset.bid===b.id&&el._bkBook&&el._bkBook.id===b.id)setBook(el,{...el._bkBook,cover:b.cover,color:b.color})})});

/* Hidden measuring mode for Home and Library (not loaded otherwise: each page only adds this file when the
   address ends in #perf). Open in a new Safari tab, Low Power Mode off, e.g.
     index.html#perf            Home as it is now, 30 s
     index.html#perf-night      Home at 23:00 (candle and pumpkin lit)       also: -day (13:00), -dusk (19:00)
     index.html#perf-night-storm-60   any weather name (clear partly overcast rain snow fog storm), any seconds
     index.html#perf-night-sky60      the sky and the book letters at every frame (as before step 4), to compare
     index.html#perf-night-noglow     test only: the big glowing layers hidden, to see what they cost
     index.html#perf-night-noblend    test only: the same layers shown without their 'screen' blending
     index.html#perf-night-glowold    the glows as before home-207 (repainted, not just faded), to compare
     library.html#perf
   It waits for the intro to finish, settles 3 s, records, then shows a report: Copy it and paste it into chat.
   It counts frames, the time each animation loop takes, and which canvases are redrawn. The counting itself
   costs a little, so compare reports with each other, not with the phone's own figures. */
(function(){
  const tok=location.hash.slice(1).split('-').slice(1);
  const secs=+(tok.find(t=>/^\d+$/.test(t))||30),HOURS={day:13,dusk:19,night:23};
  const hour=tok.find(t=>t in HOURS),TEST=['sky60','noglow','noblend','glowold'],wx=tok.find(t=>!/^\d+$/.test(t)&&!(t in HOURS)&&!TEST.includes(t));
  const now=()=>performance.now();
  let rec=false,t0=0;
  const frames=[],loops=new Map(),cvs=new Map();   // loops: file -> {n, ms[]}; cvs: canvas -> {name, frames, calls}
  let frameCalls=0,curFrame=-1;

  // which script a loop comes from: worked out once per callback function
  const src=new WeakMap();
  function where(fn){let s=src.get(fn);if(s)return s;
    const st=(new Error().stack||'').split('\n').map(l=>(l.match(/([\w-]+\.(?:js|html))/)||[])[1]).filter(f=>f&&f!=='perf.js');
    s=st[0]||'page';src.set(fn,s);return s}
  const rAF=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=function(fn){const s=where(fn);
    return rAF(ts=>{if(!rec){fn(ts);return}
      if(ts!==curFrame){curFrame=ts;frames.push(ts)}
      const a=now();fn(ts);const d=now()-a;
      let L=loops.get(s);if(!L){L={n:0,ms:[]};loops.set(s,L)}L.n++;L.ms.push(d)})};

  // canvas use: which canvases are touched in a frame, and how many drawing calls
  const C2=CanvasRenderingContext2D.prototype;
  ['clearRect','fillRect','drawImage','fill','stroke','fillText','putImageData'].forEach(m=>{const o=C2[m];
    C2[m]=function(){if(rec){const cv=this.canvas;let r=cvs.get(cv);
      if(!r){r={name:cv.id||(cv.className?'.'+cv.className:'')||(cv.isConnected?'canvas':'offscreen'),frames:new Set(),calls:0};cvs.set(cv,r)}
      r.frames.add(curFrame);r.calls++;frameCalls++}
      return o.apply(this,arguments)}});

  const pct=(a,p)=>{if(!a.length)return 0;const b=a.slice().sort((x,y)=>x-y);return b[Math.min(b.length-1,Math.floor(p*b.length))]};
  const f1=v=>v.toFixed(1);
  function report(){rec=false;
    const T=(now()-t0)/1000,gaps=[];for(let i=1;i<frames.length;i++)gaps.push(frames[i]-frames[i-1]);
    const med=pct(gaps,.5)||16.7,slow=gaps.filter(g=>g>med*1.6&&g>20).length;
    const out=[`Shelf perf — ${location.pathname.split('/').pop()||'index.html'}${location.hash} — ${document.querySelector('meta[name=app-version]')?.content||''}`,
      `${navigator.userAgent.match(/OS [\d_]+/)||''}, screen ${screen.width}x${screen.height} @${devicePixelRatio}x`,
      `recorded ${f1(T)} s`,'',
      `FRAMES: ${f1(frames.length/T)} per second · usual gap ${f1(med)} ms · 95% under ${f1(pct(gaps,.95))} ms · slow frames ${slow}`,'',
      'LOOPS (script · runs/s · usual ms · 95% ms · total ms/s):'];
    let tot=0;
    for(const [s,L] of [...loops].sort((a,b)=>b[1].ms.reduce((x,y)=>x+y,0)-a[1].ms.reduce((x,y)=>x+y,0))){
      const sum=L.ms.reduce((x,y)=>x+y,0);tot+=sum;
      out.push(`  ${s} · ${f1(L.n/T)} · ${L.ms.length?pct(L.ms,.5).toFixed(2):0} · ${pct(L.ms,.95).toFixed(2)} · ${f1(sum/T)}`)}
    out.push(`  all loops: ${f1(tot/T)} ms of script per second`,'',
      'CANVASES ON SCREEN (name · size · redrawn/s · drawing calls/s · megapixels/s if fully redrawn):');
    let mp=0;
    for(const [cv,r] of [...cvs].filter(([cv])=>cv.isConnected).sort((a,b)=>b[1].frames.size-a[1].frames.size)){
      const m=cv.width*cv.height/1e6*r.frames.size/T;mp+=m;
      out.push(`  ${r.name} · ${cv.width}x${cv.height} · ${f1(r.frames.size/T)} · ${Math.round(r.calls/T)} · ${f1(m)}`)}
    out.push(`  total: ${f1(mp)} MP/s (upper bound), ${Math.round(frameCalls/T)} drawing calls/s`);
    const off=[...cvs].filter(([cv])=>!cv.isConnected);
    if(off.length)out.push(`  off-screen pictures redrawn: ${off.length}, ${Math.round(off.reduce((x,[,r])=>x+r.calls,0)/T)} calls/s`);
    const txt=out.join('\n');
    const d=document.createElement('div');
    d.style.cssText='position:fixed;inset:10px;z-index:99999;background:#000e;color:#cfc;font:11px/1.35 ui-monospace,monospace;padding:calc(var(--sat,env(safe-area-inset-top)) + 8px) 10px 10px;overflow:auto;white-space:pre-wrap;border-radius:10px';
    const b=(t,fn)=>{const x=document.createElement('button');x.textContent=t;x.style.cssText='font:14px system-ui;margin:0 8px 10px 0;padding:6px 12px';x.onclick=fn;d.appendChild(x)};
    b('Copy',()=>navigator.clipboard&&navigator.clipboard.writeText(txt).then(()=>{d.firstChild.textContent='Copied'}));
    b('Again',()=>location.reload());b('Close',()=>d.remove());
    d.appendChild(document.createTextNode(txt));document.body.appendChild(d)}

  // test only: what do the big glowing layers cost? (hidden, or shown without blending; never used outside #perf)
  const GLOWS='#glow,#faceGlow,#pkGlow,#wandGlow';
  if(tok.includes('glowold')){const st=document.createElement('style');st.textContent=GLOWS+',#pkLight{will-change:auto!important}';document.head.appendChild(st)}   // as before home-207
  if(tok.includes('noglow')||tok.includes('noblend')){const st=document.createElement('style');
    st.textContent=tok.includes('noglow')?GLOWS+'{display:none!important}':GLOWS+'{mix-blend-mode:normal!important}';document.head.appendChild(st)}
  function begin(){
    // Home: freeze the time of day and pick the weather, so runs are comparable
    if(hour&&window.__preview)window.__preview(HOURS[hour]);
    if(wx&&typeof Weather!=='undefined'){const i=Weather.NAMES.indexOf(wx);if(i>=0)try{wxDemo=i}catch(e){}}
    const tag=document.createElement('div');
    tag.style.cssText='position:fixed;right:8px;top:calc(var(--sat,env(safe-area-inset-top)) + 4px);z-index:99999;font:11px ui-monospace,monospace;color:#cfc;background:#000a;padding:2px 6px;border-radius:6px;pointer-events:none';
    document.body.appendChild(tag);
    let left=3;tag.textContent='settling '+left;
    const tick=setInterval(()=>{left--;
      if(left>0){tag.textContent=(rec?'measuring ':'settling ')+left;return}
      if(!rec){rec=true;t0=now();left=secs;tag.textContent='measuring '+left;return}
      clearInterval(tick);tag.remove();report()},1000)}
  // start once the page is up and the intro (Home) has gone
  addEventListener('load',()=>{const wait=setInterval(()=>{if(document.getElementById('intro'))return;clearInterval(wait);begin()},300)});
})();

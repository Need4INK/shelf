/* Intro on app launch only (not when coming back from another screen). Words come from intro.txt
   (one per line, edited by the owner — don't change its contents). Tuned version ("Moonlit Mist &
   Smoke-Word Intro"): mist clears over 3.9 s; words form as fuzzy wisps, hold, then melt into a smoke
   puff. The last word (2x) waits for Home to be ready (html.ready, hard limit), then puffs over Home. */
(function(){
  'use strict';
  const ov=document.getElementById('intro'),root=document.documentElement;
  if(!ov){root.classList.remove('intro-on');return}
  let seen=false;try{seen=sessionStorage.getItem('intro.shown')==='1';sessionStorage.setItem('intro.shown','1')}catch(e){}
  if(seen||matchMedia('(prefers-reduced-motion: reduce)').matches){ov.remove();root.classList.remove('intro-on');return}
  root.classList.add('intro-on');

  const CFG={mistClearDur:3.9,wispFuzz:0.85,
    words:[{start:1.5,grow:.4,hold:.35,fade:1.0},{start:2.5,grow:.4,hold:.35,fade:1.0}],
    last:{gap:.9,grow:.4,hold:.45,fade:1.1},maxEnd:5.5};   // last word starts .9 s after the one before; holds until Home is ready, at most until 5.5 s
  const LAYOUT=[
    {dx:-.013,dy:-.128,rot:-12.1*Math.PI/180,scale:1},
    {dx:.064,dy:.012,rot:10.2*Math.PI/180,scale:1},
    {dx:.030,dy:-.091,rot:-9.4*Math.PI/180,scale:2}];   // last word always uses the 2x entry
  const FONT='IntroFell, "Palatino Linotype", "Book Antiqua", Georgia, serif';
  const SLOW=location.hash==='#slowintro'?6:1;   // test hook: 6x slower

  const cv=ov.querySelector('canvas'),ctx=cv.getContext('2d');
  let W=1,H=1,DPR=1;
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const sm=(a,b,v)=>{const x=clamp((v-a)/Math.max(.0001,b-a),0,1);return x*x*(3-2*x)};
  function mulberry32(seed){let a=seed>>>0;return function(){a|=0;a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}

  /* ---------- opening mist: same gradient as the launch image + first paint (#intro.mist, html.intro-on) ---------- */
  const mg=document.createElement('canvas'),gx=mg.getContext('2d');let puffs=null,spr=null,mistDone=false;
  function mistGrad(x,w,h){const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#faf7ff');g.addColorStop(1,'#beb0dc');x.save();x.translate(w/2,h*.46);x.scale(w*.526,h*.957);x.fillStyle=g;x.fillRect(-2,-2,4,4);x.restore()}
  function makeSprites(){return[0,1,2,3].map(()=>{const s=document.createElement('canvas'),x=s.getContext('2d');s.width=s.height=128;
    for(let i=0;i<16;i++){const a=Math.random()*6.28,d=Math.sqrt(Math.random())*36,cx=64+Math.cos(a)*d,cy=64+Math.sin(a)*d*.8,r=10+Math.random()*16,g=x.createRadialGradient(cx,cy,0,cx,cy,r);
      g.addColorStop(0,'rgba(255,255,255,.3)');g.addColorStop(.6,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}return s})}
  function makePuffs(){const P=[],cols=7,rows=Math.ceil(cols*H/W)+1,cw=W/(cols-1),ch=H/(rows-1);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=(i+(Math.random()-.5)*.8)*cw,y=(j+(Math.random()-.5)*.8)*ch,dx=x-W/2,dy=y-H*.46,L=Math.hypot(dx,dy)+1;
      P.push({x,y,ux:dx/L,uy:dy/L,L,s:spr[P.length%4],r:W*(.17+Math.random()*.15),rot:Math.random()*6.28,spin:(Math.random()-.5)*1.4,ph:Math.random()*6.28,
        go:Math.min(1,L/(H*.5))*.28+Math.random()*.1,sp:.55+Math.random()*.6})}
    return P}
  function clearBackdropOverrides(){
    root.style.removeProperty('background');
    document.body&&document.body.style.removeProperty('background');
  }
  function mistDraw(T){
    if(mistDone)return;
    const p=T/CFG.mistClearDur;
    if(p>=1){mistDone=true;puffs=null;ov.classList.remove('mist');root.classList.add('misted');return}
    if(!spr)spr=makeSprites();if(!puffs)puffs=makePuffs();
    const gw=Math.max(1,Math.min(960,Math.ceil(W*DPR))),gh=Math.max(1,Math.min(960,Math.ceil(H*DPR))),k=gw/W;
    if(mg.width!==gw||mg.height!==gh){mg.width=gw;mg.height=gh}
    gx.globalCompositeOperation='source-over';gx.clearRect(0,0,gw,gh);gx.fillStyle='#fff';
    gx.globalAlpha=1-sm(0,.22,p);if(gx.globalAlpha>0)gx.fillRect(0,0,gw,gh);
    const e=1-Math.pow(1-p,2.2);
    for(const q of puffs){const a=1-sm(q.go,q.go+.5,p);if(a<=.01)continue;
      const go=(W*.16+q.L*.45)*q.sp*e,x=q.x+q.ux*go+Math.sin(p*4.2+q.ph)*W*.05*p,y=q.y+q.uy*go*.8-H*.13*q.sp*e,r=q.r*(1+1.1*e);
      gx.globalAlpha=a;gx.save();gx.translate(x*k,y*k);gx.rotate(q.rot+q.spin*p);gx.drawImage(q.s,-r*k,-r*k,r*2*k,r*2*k);gx.restore()}
    gx.globalAlpha=1;gx.globalCompositeOperation='source-in';mistGrad(gx,gw,gh);gx.globalCompositeOperation='source-over';
    ctx.drawImage(mg,0,0,W,H);ov.classList.remove('mist');
    // behind the overlay (status-bar edge): follow the mist into the dark, so no pale strip shows
    const f=Math.pow(1-p,2),col=`rgb(${14+176*f|0},${4+172*f|0},${22+198*f|0})`;root.style.setProperty('background',col,'important');document.body&&document.body.style.setProperty('background',col,'important')}

  /* ---------- fuzzy multi-lobed wisp sprites ---------- */
  const wispSprites=(function(fuzz){const f=clamp(fuzz,.2,2.5),diff=.65+.35*f;
    return[0,1,2,3,4,5,6,7].map(idx=>{const s=document.createElement('canvas');s.width=s.height=64;const x=s.getContext('2d');
      for(let i=0;i<6;i++){const ang=(i/6)*Math.PI*2+idx*.71,dist=(4.5+((i*3+idx)%4)*2.8)*diff,cx=32+Math.cos(ang)*dist,cy=32+Math.sin(ang)*dist,rad=(11.5+((i+idx)%3)*3.4)*diff,g=x.createRadialGradient(cx,cy,0,cx,cy,rad);
        g.addColorStop(0,'rgba(252,249,255,.44)');g.addColorStop(.35,'rgba(232,224,248,.25)');g.addColorStop(.7,'rgba(196,180,228,.08)');g.addColorStop(1,'rgba(196,180,228,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}
      const core=x.createRadialGradient(32,32,0,32,32,16*diff);core.addColorStop(0,'rgba(246,240,255,.36)');core.addColorStop(.55,'rgba(218,204,245,.14)');core.addColorStop(1,'rgba(218,204,245,0)');x.fillStyle=core;x.fillRect(0,0,64,64);
      return s})})(CFG.wispFuzz);

  function makePuffCloudNodes(fs,wordWidth,index){const rand=mulberry32(7331+index*2111),nodes=[],count=26,rx=clamp((wordWidth/Math.max(1,fs))*.14,.18,.30),ry=.17;
    for(let i=0;i<count;i++){const a=(i/count)*Math.PI*2+(rand()-.5)*.45,d=Math.pow(rand(),.58);
      nodes.push({nx:Math.cos(a)*d*rx,ny:Math.sin(a)*d*ry,vx:Math.cos(a)*(.10+rand()*.12),vy:Math.sin(a)*(.09+rand()*.11)-(.03+rand()*.035),baseR:.26+rand()*.12,ph:rand()*Math.PI*2,alpha:.42+rand()*.24})}
    return nodes}

  function buildWordModel(text,index,spec){
    const baseFs=Math.min(W*.115,H*.135),fs=baseFs*spec.scale,fuzz=clamp(CFG.wispFuzz,.2,2.5);
    const normFs=baseFs*Math.pow(spec.scale,.55),densityScale=1/Math.pow(Math.max(.5,spec.scale),.45),fuzzAlphaScale=1/Math.pow(fuzz,.52);
    const sFs=Math.min(normFs,96),mctx=document.createElement('canvas').getContext('2d');
    mctx.font=`italic 600 ${sFs.toFixed(2)}px ${FONT}`;const mw=Math.max(20,mctx.measureText(text).width);
    const rawW=mw+sFs*1.1,rawH=sFs*1.75,fit=Math.min(1,220/Math.max(rawW,rawH));
    const bw=Math.max(48,Math.ceil(rawW*fit)),bh=Math.max(48,Math.ceil(rawH*fit)),drawFs=sFs*fit,worldScale=fs/drawFs;
    const off=document.createElement('canvas');off.width=bw;off.height=bh;const octx=off.getContext('2d');
    octx.font=`italic 600 ${drawFs.toFixed(2)}px ${FONT}`;octx.textAlign='center';octx.textBaseline='middle';octx.fillStyle='#fff';octx.fillText(text,bw*.5,bh*.52);
    // flood-fill from the border so the holes inside letters stay open
    const data=octx.getImageData(0,0,bw,bh).data,total=bw*bh,visited=new Uint8Array(total),queue=new Int32Array(total);let head=0,tail=0;
    const push=n=>{if(!visited[n]&&data[n*4+3]<48){visited[n]=1;queue[tail++]=n}};
    for(let x=0;x<bw;x++){push(x);push((bh-1)*bw+x)}for(let y=0;y<bh;y++){push(y*bw);push(y*bw+bw-1)}
    while(head<tail){const cur=queue[head++],cx=cur%bw,cy=(cur/bw)|0;if(cx>0)push(cur-1);if(cx+1<bw)push(cur+1);if(cy>0)push(cur-bw);if(cy+1<bh)push(cur+bw)}
    const rand=mulberry32(5501+index*4099),step=Math.max(1.8,drawFs/32),rawPts=[];
    for(let y=1;y<bh-1;y+=step)for(let x=1;x<bw-1;x+=step){const idx=Math.round(y)*bw+Math.round(x),aVal=data[idx*4+3];
      if(aVal>84&&!visited[idx])rawPts.push({x:(x-bw*.5)*worldScale,y:(y-bh*.52)*worldScale,baseR:normFs*(.058+rand()*.036),core:(aVal<215?.56:.88)*densityScale*.64*fuzzAlphaScale,ph:rand()*Math.PI*2,ang:rand()*Math.PI*2,sprIdx:Math.floor(rand()*wispSprites.length)})}
    const maxPts=Math.round(520*Math.pow(densityScale,.6)),pts=rawPts.length>maxPts?rawPts.filter(()=>rand()<maxPts/rawPts.length):rawPts;
    // faint halo, masked to an oval
    const halo=document.createElement('canvas');halo.width=bw;halo.height=bh;const hx=halo.getContext('2d');
    hx.save();hx.font=`italic 600 ${drawFs.toFixed(2)}px ${FONT}`;hx.textAlign='center';hx.textBaseline='middle';hx.shadowColor='#c3b4e2';hx.shadowBlur=Math.max(5,drawFs*.12);
    hx.fillStyle=`rgba(235,228,250,${(.09*densityScale).toFixed(3)})`;hx.fillText(text,bw*.5,bh*.52);hx.restore();
    hx.save();hx.globalCompositeOperation='destination-in';hx.translate(bw*.5,bh*.5);hx.scale(bw*.5,bh*.5);
    const mk=hx.createRadialGradient(0,0,.58,0,0,1);mk.addColorStop(0,'rgba(255,255,255,1)');mk.addColorStop(.65,'rgba(255,255,255,.35)');mk.addColorStop(1,'rgba(255,255,255,0)');
    hx.fillStyle=mk;hx.beginPath();hx.arc(0,0,1,0,Math.PI*2);hx.fill();hx.restore();
    const puffBuf=document.createElement('canvas');puffBuf.width=puffBuf.height=280;
    const worldWordW=mw*(fs/sFs),puffDrawW=Math.max(worldWordW*1.9,fs*3.5);
    return{index,fs,dx:spec.dx,dy:spec.dy,rot:spec.rot,pts,halo,haloW:bw*worldScale,haloH:bh*worldScale,puffBuf,puffCtx:puffBuf.getContext('2d'),
      puffNodes:makePuffCloudNodes(fs,worldWordW,index),puffDrawW,puffDrawH:Math.max(fs*3.1,puffDrawW*.88)};
  }

  function drawWord(it,now){
    const tm=it.t,age=now-tm.start,totalDur=tm.grow+tm.hold+tm.fade;if(age<0||age>totalDur)return;
    if(!it.m)it.m=buildWordModel(it.w,it.i,it.spec);const model=it.m,idx=it.i;
    const cx=W*.5+model.dx*W,cy=H*.5+model.dy*H;
    const conv=1-sm(0,.18,age),sc=.82+.32*sm(0,Math.max(.05,tm.grow),age);
    const inHold=age>=tm.grow&&age<tm.grow+tm.hold,holdElapsed=clamp(age-tm.grow,0,tm.hold);
    const puffAge=Math.max(0,age-(tm.grow+tm.hold)),p=clamp(puffAge/Math.max(.01,tm.fade),0,1);
    const tremorAmp=inHold?.45:(puffAge>0?Math.max(0,1-p*4.5):.15*sm(tm.grow*.4,tm.grow,age));
    const tx=Math.sin(now*28+idx)*0.8*tremorAmp,ty=Math.cos(now*23+idx)*0.7*tremorAmp;
    const wispAlpha=sm(0,.15,age)*(1-sm(0,.25,p)),fuzz=clamp(CFG.wispFuzz,.2,2.5);
    ctx.save();ctx.translate(cx+tx,cy+ty);ctx.rotate(model.rot);
    if(wispAlpha>.002){
      ctx.save();ctx.scale(sc,sc);
      ctx.globalAlpha=wispAlpha*(inHold?.94+.08*Math.sin(now*14+idx):.84);
      ctx.drawImage(model.halo,-model.haloW*.5,-model.haloH*.5,model.haloW,model.haloH);
      const scatter=model.fs*.38*conv*(.65+.35*fuzz),driftAmt=model.fs*.012*(.65+.35*fuzz);
      for(const pt of model.pts){
        const wx=pt.x+Math.cos(pt.ang)*scatter+Math.sin(now*2.4+pt.ph)*driftAmt,
              wy=pt.y+Math.sin(pt.ang)*scatter+Math.cos(now*2.1+pt.ph)*driftAmt-holdElapsed*model.fs*.006,
              r=pt.baseR*fuzz*(1+conv*.45);
        ctx.globalAlpha=clamp(wispAlpha*pt.core,0,1);ctx.drawImage(wispSprites[pt.sprIdx%wispSprites.length],wx-r,wy-r,r*2,r*2)}
      ctx.restore()}
    if(puffAge>0){
      const puffAlpha=sm(0,.2,p)*(1-sm(.32,1,p));
      if(puffAlpha>.002){
        const pc=model.puffCtx;pc.clearRect(0,0,280,280);pc.globalCompositeOperation='source-over';
        if(!spr)spr=makeSprites();const swell=1+.45*sm(0,1,p),nodes=model.puffNodes;
        for(let i=0;i<nodes.length;i++){const q=nodes[i],px=140+(q.nx+q.vx*p+Math.sin(p*3.4+q.ph)*.032*p)*280,py=140+(q.ny+q.vy*p+Math.cos(p*3+q.ph)*.032*p)*280,rad=q.baseR*swell*140;
          pc.save();pc.translate(px,py);pc.rotate(q.ph+p);pc.globalAlpha=q.alpha;pc.drawImage(spr[i%4],-rad,-rad,rad*2,rad*2);pc.restore()}
        pc.globalCompositeOperation='destination-in';
        const ef=pc.createRadialGradient(140,140,28,140,140,136);ef.addColorStop(0,'rgba(255,255,255,1)');ef.addColorStop(.55,'rgba(255,255,255,.52)');ef.addColorStop(.85,'rgba(255,255,255,.12)');ef.addColorStop(1,'rgba(255,255,255,0)');
        pc.fillStyle=ef;pc.beginPath();pc.arc(140,140,136,0,Math.PI*2);pc.fill();
        ctx.globalAlpha=puffAlpha;ctx.drawImage(model.puffBuf,-model.puffDrawW*.5,-model.puffDrawH*.5,model.puffDrawW,model.puffDrawH)}}
    ctx.restore();
  }

  function size(){W=Math.max(1,innerWidth);H=Math.max(1,innerHeight);DPR=Math.min(devicePixelRatio||1,1.5);
    cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);puffs=null;for(const it of seq)it.m=null}
  let seq=[];size();addEventListener('resize',size);

  // words: last saved copy straight away; the file is checked quickly and remembered for next time
  const parse=t=>t.split(/\r?\n/).map(w=>w.trim()).filter(Boolean).slice(0,6);
  let words=null;try{words=JSON.parse(localStorage.getItem('intro.words')||'null')}catch(e){}
  if(!Array.isArray(words)||!words.length)words=['bibiddi','bobiddi','boo'];
  const fresh=fetch('intro.txt',{cache:'no-store'}).then(r=>r.ok?r.text():null).then(t=>{const w=t&&parse(t);if(w&&w.length){try{localStorage.setItem('intro.words',JSON.stringify(w))}catch(e){}return w}return null}).catch(()=>null);
  function setWords(list){const n=list.length;
    seq=list.map((w,i)=>{const fin=i===n-1&&n>1,base=CFG.words[i]||{start:CFG.words[0].start+i*1.0,grow:.3,hold:.1,fade:1.0};
      return{w:String(w),i,spec:fin?LAYOUT[2]:LAYOUT[i%2],fin,t:fin?null:{...base},m:null}});
    const L=seq[n-1];if(L.fin){const prev=seq[n-2].t;L.t={start:prev.start+CFG.last.gap,grow:CFG.last.grow,hold:CFG.last.hold,fade:CFG.last.fade}}}
  setWords(words);

  // one clock (seconds since launch) for mist and words
  let T=0,lastTs=0,wordsOn=false,out=false;
  function frame(now){
    const dt=lastTs?Math.min(.05,Math.max(0,(now-lastTs)/1000))/SLOW:0;lastTs=now;T+=dt;
    ctx.clearRect(0,0,W,H);mistDraw(T);
    const L=seq[seq.length-1],lt=L.t;
    if(wordsOn){
      // the last word holds until Home is ready (hard limit), then puffs out over Home
      if(T>=lt.start+lt.grow+lt.hold&&!out&&!root.classList.contains('ready')&&T<CFG.maxEnd)lt.hold+=dt;
      for(const it of seq)drawWord(it,T);
      if(!out&&T>lt.start+lt.grow+lt.hold+.25){out=true;ov.classList.add('out')}
      if(out&&mistDone&&T>lt.start+lt.grow+lt.hold+lt.fade){clearBackdropOverrides();ov.remove();root.classList.remove('intro-on');return}
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // words start once the lettering is ready (it's saved in the app, so this is quick), with the freshest words
  const font=document.fonts?document.fonts.load('italic 64px IntroFell').catch(()=>{}):null;
  Promise.race([Promise.all([font,Promise.race([fresh,new Promise(r=>setTimeout(r,350))])]),new Promise(r=>setTimeout(r,500))])
    .then(([,w]=[])=>{if(Array.isArray(w)&&w.length)setWords(w);wordsOn=true});
})();

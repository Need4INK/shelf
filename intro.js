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

  const CFG={mistClearDur:3.9,wispFuzz:1.15,
    words:[{start:1.5,grow:.35,hold:.22,fade:1.0},{start:2.5,grow:.35,hold:.22,fade:1.0}],
    last:{gap:.9,grow:.35,hold:.32,fade:1.1},maxEnd:5.5};   // last word starts .9 s after the one before; holds until Home is ready, at most until 5.5 s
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
      if(aVal>84&&!visited[idx])rawPts.push({x:(x-bw*.5)*worldScale,y:(y-bh*.52)*worldScale,baseR:normFs*(.072+rand()*.045),core:(aVal<215?.56:.88)*densityScale*.64*fuzzAlphaScale,ph:rand()*Math.PI*2,ang:rand()*Math.PI*2,sprIdx:Math.floor(rand()*wispSprites.length)})}
    const maxPts=Math.round(520*Math.pow(densityScale,.6)),pts=rawPts.length>maxPts?rawPts.filter(()=>rand()<maxPts/rawPts.length):rawPts;
    // faint halo, masked to an oval
    const halo=document.createElement('canvas');halo.width=bw;halo.height=bh;const hx=halo.getContext('2d');
    hx.save();hx.font=`italic 600 ${drawFs.toFixed(2)}px ${FONT}`;hx.textAlign='center';hx.textBaseline='middle';hx.shadowColor='#c3b4e2';hx.shadowBlur=Math.max(6,drawFs*.19);
    hx.fillStyle=`rgba(235,228,250,${(.14*densityScale).toFixed(3)})`;hx.fillText(text,bw*.5,bh*.52);hx.restore();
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
    const tremorAmp=inHold?.72:(puffAge>0?Math.max(0,1-p*4.5):.18*sm(tm.grow*.4,tm.grow,age));
    const tx=Math.sin(now*28+

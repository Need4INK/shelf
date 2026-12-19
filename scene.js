/* Home: the animated scene — layout/fit, sky, castle, flyers, candle, wand, pumpkin, cat, ghost, sun, frame loop.
   Shares globals with home.js (classic scripts, loaded in order: store.js, book-frame.js, scene.js, home.js). */
const W=852,H=400,FW=150,FH=170,WICK={x:75,y:156}; // wick in flame-canvas coords
const stage=document.getElementById('stage'),sky=document.getElementById('sky'),fl=document.getElementById('flame');
const pkLight=document.getElementById('pkLight'),pkGlow=document.getElementById('pkGlow');
const glow=document.getElementById('glow');
// F13: the candle/pumpkin glows are big blend layers; write their opacity only when it moves by 1% or more (or reaches 0), so no restyle for steps nobody can see
function setOp(el,v){if(v<=0?el._op!==0:!(Math.abs(v-el._op)<.01)){el._op=v<=0?0:v;el.style.opacity=v<=0?'0':v.toFixed(3)}}
const sx=sky.getContext('2d'),fx=fl.getContext('2d');
let S=1,SKYX=0,skyD=1,skyGen=0;   // skyGen: bumped on every re-fit so the cached backdrop layers are redrawn at the new size
// the stage starts below the iPhone's notch / Dynamic Island; the sky colour fills the strip above it
const probe=document.createElement('div');probe.style.cssText='position:fixed;top:0;height:var(--sat,env(safe-area-inset-top,0px));width:0;visibility:hidden';document.body.appendChild(probe);

/* the three cards share the space between the round-button bar and the tab bar, on any phone */
function layoutCards(){
  const tb=document.getElementById('tabbar'),img=tb&&tb.querySelector('img');
  if(!img||!img.offsetHeight||!S)return;
  const safeTop=probe.offsetHeight||0;
  const tabTop=img.getBoundingClientRect().top+img.offsetHeight*10/171;   // painted top edge of the tab bar
  const avail=(tabTop-safeTop)/S;
  const BAR=693;                                                          // bar's painted bottom
  let G=14,H=(avail-BAR-4*G)/3;
  if(H<210){G=8;H=(avail-BAR-4*G)/3}                                      // small phones (SE): tighter gaps
  H=Math.max(185,Math.min(330,H));
  const c1=BAR+G,c2=c1+H+G,c3=c2+H+G;
  const r=document.getElementById('reading'),hb=H*259/240;
  r.style.top=(c1-7*hb/259)+'px';r.style.height=hb+'px';r.style.setProperty('--bk',(143*hb/246)+'px');
  const n=document.getElementById('nook');n.style.top=c2+'px';n.style.height=H+'px';n.style.setProperty('--bk',(143*hb/246)+'px');
  const g=document.getElementById('genres'),f=.4014,he=H+27*f;
  g.style.top=(c3-10*f)+'px';g.style.height=he+'px';
  stage.style.setProperty('--dimH',(c3-10*f+he+20-440)+'px');   // night dimming ends just under the genre card
  const band=he-6.8-50.2,tt=(band-146.9)/2,sc=Math.min(1,(band-12)/146.9);   // centre tiles; shrink a little on small phones
  g.querySelectorAll('.gc').forEach(c=>{c.style.top=tt+'px';c.style.transform=sc<1?`scale(${sc.toFixed(3)})`:''});
}
let fitKey='';
// returns false (and changes nothing) when the screen size is the same as last time: no canvas is cleared or reallocated
function fit(){
  const top=probe.offsetHeight||0,vw=innerWidth,vh=innerHeight-top,fk=vw+'x'+innerHeight+'|'+top+'|'+(devicePixelRatio||1);
  if(fk===fitKey)return false;fitKey=fk;S=Math.max(vw/852,vh/1810);
  stage.style.transform=`translateX(-50%) scale(${S})`;document.documentElement.style.setProperty('--S',S);
  const d=Math.min(devicePixelRatio||1,3)*S;
  const ext=Math.max(0,(probe.offsetHeight||0)/S);SKYX=ext;
  sky.style.top=(-ext)+'px';sky.style.height=(H+ext)+'px';
  skyD=d;skyGen++;sky.width=Math.round(W*d);sky.height=Math.round((H+ext)*d);sx.setTransform(d,0,0,d,0,ext*d);
  fl.width=Math.round(FW*d);fl.height=Math.round(FH*d);fx.setTransform(d,0,0,d,0,0);
  if(window.__fxResize)window.__fxResize(d);if(window.__tcResize)window.__tcResize(d);
  layoutCards();
  const cn=document.getElementById('canopy');if(cn){const hh=Math.max(60,top/S);cn.style.top=(-hh)+'px';cn.style.height=(hh+80)+'px'}   // arch fills exactly the strip above the scene
  return true;
}
addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,300));const refit=()=>{if(!fit())layoutCards()};   // same size: only the cards are re-checked (cheap, no canvas touched)
addEventListener('pageshow',()=>{refit();setTimeout(refit,400)});
if(window.visualViewport)visualViewport.addEventListener('resize',fit);
fit();setTimeout(refit,500);setTimeout(refit,1500);   // iOS can settle the screen size a moment after launch

/* ---------- helpers ---------- */
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ss=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const rgb=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const noise=t=>Math.sin(t*1.7)*.5+Math.sin(t*3.1+1.3)*.3+Math.sin(t*7.3+.4)*.2;

/* palette keyframes by hour: skyTop, skyBottom, far mountains, hills, castle, castle light, haze */
const K=[
 [0,  '#0c0422','#2e1150','#241047','#161430','#26103f','#3a1d5c','#3a1a60'],
 [4.6,'#130631','#3b1a5e','#2a1450','#1a0c34','#2a1244','#40205f','#432068'],
 [5.8,'#2d1652','#b4527c','#4b2a6c','#2c2a46','#3c2258','#9a4c78','#a04c7c'],
 [6.6,'#45418e','#f5a46a','#7a5a92','#4a5240','#5b4478','#f0a070','#e9a27c'],
 [8,  '#4f84cc','#f2d8b4','#8d9cc4','#5a8c46','#7d78a8','#f4dcb8','#d9d4e6'],
 [12, '#3f8ad6','#bfe2f6','#93acd2','#62a04a','#8a86b6','#ffffff','#cfe2f2'],
 [16.6,'#5384c6','#f1d2a6','#8f9cc2','#5a8e44','#7f76a6','#f8d8a8','#e4d2c4'],
 [18, '#6a4b9c','#ff9b58','#7a5a90','#5a6038','#5e4274','#ffa060','#f0a070'],
 [19, '#381c66','#c54e7a','#4d2c70','#2a2a40','#3a1f56','#a64a74','#a24a78'],
 [20.2,'#190a3a','#4a2369','#2c1652','#1b0d36','#2a1344','#432262','#43226a'],
 [22, '#0d0524','#30124f','#241047','#170a2e','#26103f','#3a1d5c','#3a1a60'],
 [24, '#0c0422','#2e1150','#241047','#170a2e','#26103f','#3a1d5c','#3a1a60']
].map(r=>[r[0],...r.slice(1).map(hex)]);
function pal(h){
  let i=0;while(K[i+1][0]<=h)i++;
  const a=K[i],b=K[i+1],t=ss(0,1,(h-a[0])/(b[0]-a[0]));
  return a.slice(1).map((c,j)=>mix(c,b[j+1],t));
}

/* ---------- static scene data ---------- */
const stars=[];for(let i=0;i<150;i++)stars.push({x:rnd()*W,y:rnd()*330,r:rnd()*1.3+.3,p:rnd()*6.3,s:.6+rnd()*2,g:rnd()<.12});
// stars are drawn in groups of equal brightness (32 steps): white ones first, then gold ones; colours made once
const STQ=32,STARB=[],STARC=[];for(let i=0;i<=2*STQ+1;i++){STARB.push([]);const g=i>STQ,a=((g?i-STQ-1:i)/STQ).toFixed(4);STARC.push(g?`rgba(255,215,130,${a})`:`rgba(255,245,225,${a})`)}
const clouds=[];for(let i=0;i<6;i++){const c={x:rnd()*1100-120,y:40+rnd()*140,v:3+rnd()*5,p:[]};const n=4+(rnd()*4|0);for(let j=0;j<n;j++)c.p.push([j*22-n*11+rnd()*10,rnd()*12-6,18+rnd()*20]);clouds.push(c)}
/* ---------- weather (forecast from weather.js; drawn here on the same sky canvas, same loop) ---------- */
// wxV = what is shown now: [cloud cover, gloom, rain, snow, fog, storm] 0..1, eased toward the forecast (wxT)
const wxV=[.3,0,0,0,0,0],wxT=[.3,0,0,0,0,0],wxPW=[0,1,2,3,4,5,6].map(()=>[0,0,0]),wxFogC=[0,0,0];
const wxReduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
// more clouds for grey days: the six above stay as they are; these only fade in as the cover grows
seed=57;for(let i=0;i<10;i++){const c={x:rnd()*1100-120,y:15+rnd()*170,v:2.5+rnd()*4,p:[]};const n=5+(rnd()*4|0);for(let j=0;j<n;j++)c.p.push([j*26-n*13+rnd()*12,rnd()*14-7,24+rnd()*22]);clouds.push(c)}
// one soft puff, made once (the clouds used to build a new gradient for every puff, every frame)
const wxPuff=document.createElement('canvas');wxPuff.width=wxPuff.height=64;
{const q=wxPuff.getContext('2d'),g=q.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,64,64)}
// coloured copies of the puff (one for clouds, one for fog), redrawn only when their colour changes
function wxTinted(){const cv=document.createElement('canvas');cv.width=cv.height=64;return {cv,q:cv.getContext('2d'),key:''}}
const wxCloudP=wxTinted(),wxFogP=wxTinted();
function wxTint(sp,col){const k=rgb(col);if(k===sp.key)return sp.cv;sp.key=k;const q=sp.q;
  q.globalCompositeOperation='copy';q.drawImage(wxPuff,0,0);q.globalCompositeOperation='source-in';q.fillStyle=k;q.fillRect(0,0,64,64);q.globalCompositeOperation='source-over';return sp.cv}
// fog banks: long, flat, slowly drifting (b = behind the castle, else in front)
seed=63;const wxFog=[];for(let i=0;i<9;i++)wxFog.push({x:rnd()*W,y:i<5?175+rnd()*70:200+rnd()*80,w:260+rnd()*260,h:34+rnd()*30,v:(4+rnd()*6)*(i%2?1:-1),b:i<5});
// rain and snow: fixed pools, only part of them used for lighter weather (snow: sqrt, so light snow still shows)
const wxDrops=[],wxFlakes=[];
for(let i=0;i<110;i++)wxDrops.push({x:Math.random()*(W+80),y:Math.random()*360-20,z:.4+Math.random()*.6});
for(let i=0;i<200;i++)wxFlakes.push({x:Math.random()*W,y:Math.random()*360-20,z:.35+Math.random()*.65,p:Math.random()*6.3});
let wxBolt=-1,wxNextBolt=6;
// hidden demo (no UI): index.html#weather shows all seven in turn, 8 s each; #weather-rain (or -clear, -partly,
// -overcast, -snow, -fog, -storm) holds one. Day and night still run as usual (the wand works too).
let wxDemo=-2;
function wxHash(){const m=/^#weather(?:-(\w+))?$/.exec(location.hash);wxDemo=!m?-2:!m[1]||typeof Weather==='undefined'?-1:Weather.NAMES.indexOf(m[1])}
wxHash();addEventListener('hashchange',wxHash);
self.TestPanel&&TestPanel.add('Time of day',{Dawn:()=>{wandCycle=false;__preview(RISE)},Day:()=>{wandCycle=false;__preview((RISE+SET)/2)},Dusk:()=>{wandCycle=false;__preview(SET)},Night:()=>{wandCycle=false;__preview(23)},'Fast day':()=>{wandCycle=false;setMode('live');setMode('demo');wandCycle=true;cycleLeft=24},Live:()=>{wandCycle=false;setMode('live')}},()=>{wandCycle=false;setMode('live')});   // test panel (#test)
self.TestPanel&&typeof Weather!=='undefined'&&TestPanel.add('Weather',Object.fromEntries(['cycle',...Weather.NAMES].map((n,i)=>[n,()=>{wxDemo=i-1}])),()=>{wxDemo=-2});   // test panel (#test)
// weather greys and darkens the scene colours (sky, mountains, castle, hills, haze); the moon keeps the real ones
function wxPal(P,day,night){
  const g=wxV[1],fg=wxV[4],sn=wxV[3],ds=Math.min(1,g*.9+sn*.25),dk=1-g*(.2+.12*day);
  for(let j=0;j<3;j++)wxFogC[j]=mix(mix([200,204,214],[54,48,76],night),P[6],.3)[j];
  for(let j=0;j<7;j++){const c=P[j],o=wxPW[j],L=.3*c[0]+.59*c[1]+.11*c[2];
    o[0]=(c[0]+(L*.95-c[0])*ds)*dk;o[1]=(c[1]+(L*.98-c[1])*ds)*dk;o[2]=(c[2]+(L*1.07-c[2])*ds)*dk;
    if(fg>0&&(j===1||j===2||j===6)){const f=fg*(j===1?.3:.55);for(let k=0;k<3;k++)o[k]+=(wxFogC[k]-o[k])*f}}
  return wxPW;
}
function wxFogBanks(c,back,t,dt){
  const a=wxV[4]*(back?.48:.4);if(a<.01)return;
  const sp=wxTint(wxFogP,wxFogC);c.globalAlpha=a;
  for(const f of wxFog){if(f.b!==back)continue;f.x+=f.v*dt*(wxReduce?.3:1);if(f.x>W+f.w/2)f.x=-f.w/2;if(f.x<-f.w/2)f.x=W+f.w/2;
    c.drawImage(sp,f.x-f.w/2,f.y-f.h/2+Math.sin(t*.2+f.w)*3,f.w,f.h)}
  c.globalAlpha=1;
}
function wxFall(c,dt,night){
  const sp=wxReduce?.35:1;
  const nr=Math.round(wxDrops.length*wxV[2]);
  if(nr>0){c.beginPath();
    for(let i=0;i<nr;i++){const d=wxDrops[i];d.y+=(480+320*d.z)*dt*sp;d.x-=(80+50*d.z)*dt*sp;
      if(d.y>340){d.y-=370;d.x=Math.random()*(W+80)}if(d.x<-20)d.x+=W+80;
      const L=8+10*d.z;c.moveTo(d.x,d.y);c.lineTo(d.x+L*.17,d.y-L)}
    c.strokeStyle=rgb(mix([225,232,245],[160,156,205],night),.3+.2*wxV[2]);c.lineWidth=1;c.lineCap='round';c.stroke()}
  const ns=Math.round(wxFlakes.length*Math.sqrt(wxV[3]));
  if(ns>0){c.beginPath();
    for(let i=0;i<ns;i++){const f=wxFlakes[i];f.y+=(16+22*f.z)*dt*sp;f.x+=(Math.sin(f.y*.03+f.p)*10*f.z-4)*dt*sp;
      if(f.y>338){f.y=-8;f.x=Math.random()*W}if(f.x<-5)f.x+=W+10;
      const r=.8+1.5*f.z;c.moveTo(f.x+r,f.y);c.arc(f.x,f.y,r,0,7)}
    c.fillStyle=rgb(mix([255,255,255],[226,220,250],night),.85-.15*night);c.fill()}
}
// storms: now and then a soft, quick double flash in the clouds (never with reduced motion)
function wxLightning(c,t,dt){
  if(wxV[5]<.5||wxReduce){wxBolt=-1;return}
  if(wxBolt<0){if(t>wxNextBolt){wxBolt=0;wxNextBolt=t+7+Math.random()*10}return}
  wxBolt+=dt;const u=wxBolt,k=u<.07?1:u<.15?.25:u<.22?.75:u<.6?.75*(1-(u-.22)/.38):0;
  if(u>.6){wxBolt=-1;return}
  c.fillStyle=`rgba(226,222,255,${(.26*k*wxV[5]).toFixed(3)})`;c.fillRect(0,-SKYX,W,H+SKYX);
}
const ridge=(y0,amp,step,seedv)=>{seed=seedv;const p=[];for(let x=-20;x<=W+20;x+=step)p.push([x,y0-rnd()*amp]);return p};
const far=ridge(250,80,46,31);
// near hills: low in the middle so the castle stays clear, rising toward the right edge
const mid=[[-20,250],[100,256],[300,270],[420,281],[470,289],[520,295],[600,297],[680,292],[740,278],[800,264],[872,256]];
const ridgeY=x=>{for(let i=1;i<mid.length;i++)if(x<=mid[i][0]){const a=mid[i-1],b=mid[i],k=(x-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*(k*k*(3-2*k))}return mid[mid.length-1][1]};
seed=91;const blades=[];for(let x=-10;x<=W+10;x+=2.2)blades.push({x:x+rnd()*1.5,h:4+rnd()*7,l:(rnd()-.5)*3,p:rnd()*6,d:rnd()<.5});
for(const b of blades)b.y=ridgeY(b.x)+2.5;   // F5: the ground under each blade never moves, so it is worked out once
// castle: towers [x, width, top, roofHeight]
const towers=[[455,16,205,40],[488,24,150,58],[530,60,120,80],[612,26,140,58],[662,20,190,42],[702,15,215,34],[420,12,240,26]];
const wins=[[552,165],[568,165],[560,205],[497,190],[621,182],[505,230],[620,235],[560,245],[669,222],[462,232],[588,262],[532,262],[706,240]];
seed=11;const winP=wins.map(()=>rnd()*9);

/* ---------- painted castle (falls back to the drawn one until loaded) ---------- */
const CX=401,CY=28,CW=328,CH=320;
const PICS=[];const img=src=>{const i=new Image();i.src=src;PICS.push(i);return i};
const cShape=img('img/castle_shape.png'),cDay=img('img/castle_day.webp'),cLa=img('img/castle_lights_a.png'),cLb=img('img/castle_lights_b.png');
const ready=i=>i.complete&&i.naturalWidth>0;
const oc=document.createElement('canvas');oc.width=CW*2;oc.height=CH*2;const o=oc.getContext('2d');
let ocKey='',gc=null,castleLit=true;   // the tinted castle is rebuilt only when its colours change; gc: grey copy of the day painting
function greyDay(w,h){   // made once: the day castle in greys, same shape and edges
  gc=document.createElement('canvas');gc.width=w;gc.height=h;const q=gc.getContext('2d');
  q.drawImage(cDay,0,0,w,h);q.globalCompositeOperation='saturation';q.fillStyle='#808080';q.fillRect(0,0,w,h);
  q.globalCompositeOperation='destination-in';q.drawImage(cDay,0,0,w,h);
}
function drawCastleImg(c,P,day,night,warm,t){
  const w=oc.width,h=oc.height,da=Math.round(day*255)/255,dOk=ready(cDay);
  // weather greys and darkens the day painting by the same amounts wxPal uses for the rest of the scene
  const g=wxV[1],wg=Math.round(Math.min(1,g*.9+wxV[3]*.25)*255)/255,wd=Math.round(g*(.2+.12*day)*255)/255;
  const k=rgb(P[4])+rgb(P[5],.38*warm*da)+rgb(P[6])+da+dOk+'|'+wg+'|'+wd;
  const changed=k!==ocKey;
  if(changed){ocKey=k;
  o.globalAlpha=1;o.globalCompositeOperation='source-over';o.clearRect(0,0,w,h);
  o.drawImage(cShape,0,0,w,h);o.globalCompositeOperation='source-in';o.fillStyle=rgb(P[4]);o.fillRect(0,0,w,h); // night silhouette in scene colour
  o.globalCompositeOperation='source-over';
  if(da>0&&dOk){o.globalAlpha=da;o.drawImage(cDay,0,0,w,h);
    if(wg>0){if(!gc)greyDay(w,h);o.globalAlpha=da*wg;o.drawImage(gc,0,0)}   // stormy / snowy: greyer
    o.globalAlpha=1}
  o.globalCompositeOperation='source-atop';
  if(da>0&&dOk&&wd>0){o.fillStyle=rgb([0,0,0],da*wd);o.fillRect(0,0,w,h)}   // stormy: darker, like the hills and sky
  if(da>0){o.fillStyle=rgb(P[5],.38*warm*da);o.fillRect(0,0,w,h)} // golden-hour warmth
  o.fillStyle=rgb(P[6],.16);o.fillRect(0,0,w,h);                      // a touch of distance haze
  o.globalCompositeOperation='source-over';
  }
  // castle canvas: redrawn when the castle changed, after a re-fit, and every frame while its window lights flicker
  const lights=night>.01;   // window lights flicker with the sky (30 a second when calm); wiped once when night ends
  if(!fitBand(castleB)&&!changed&&!(lights&&skyNow)&&!(castleLit&&!lights))return;
  wipe(castleB);castleLit=lights;
  c.drawImage(oc,CX,CY,CW,CH);
  if(night>.01){
    c.globalAlpha=night*clamp(.78+.22*noise(t*2.1));if(ready(cLa))c.drawImage(cLa,CX,CY,CW,CH);
    c.globalAlpha=night*clamp(.78+.22*noise(t*2.6+5));if(ready(cLb))c.drawImage(cLb,CX,CY,CW,CH);
    c.globalAlpha=1;
  }
}
/* ---------- cached backdrop layers ----------
   Drawn at the sky canvas's own pixel size and copied 1:1, so they look exactly the same as drawing live.
   Redrawn only when their colours change (or after a re-fit); otherwise each frame is just one copy. */
function layer(top){return{top,cv:document.createElement('canvas'),ctx:null,key:'',gen:-1,row:0}}
function useLayer(c,L,key,paint){
  if(L.gen!==skyGen){L.gen=skyGen;L.key='';
    const row=Math.max(0,Math.floor((L.top+SKYX)*skyD));L.row=row;   // only the rows the layer can cover
    L.cv.width=sky.width;L.cv.height=Math.max(1,sky.height-row);
    L.ctx=L.cv.getContext('2d');L.ctx.setTransform(skyD,0,0,skyD,0,SKYX*skyD-row)}
  if(key!==L.key){L.key=key;const x=L.ctx;x.save();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,L.cv.width,L.cv.height);x.restore();paint(x)}
  c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(L.cv,0,L.row);c.restore();
}
const skyL=layer(-1e9),farL=layer(Math.min(170,...far.map(p=>p[1]))-2);
/* ---------- stacked canvases above the sky ----------
   The castle, the hills (with grass and edge shade) and the front weather each have a canvas of their own, stacked in
   the same order they used to be drawn in. They are redrawn only when they change (castle: colours, or its window
   lights at night; hills: colours; weather: while there is any), and the phone stacks them on screen for free.
   Each covers only its own area, lined up with the sky canvas's pixels, so the picture is the same as before. */
function band(id,x0,y0,x1,y1,res=1){const cv=document.createElement('canvas');cv.id=id;cv.style.pointerEvents='none';return{cv,ctx:cv.getContext('2d'),x0,y0,x1,y1,res,gen:-1,key:null,on:false}}
function fitBand(B){   // (re)size to the sky's pixel grid after every re-fit; true when it was (re)made
  if(B.gen===skyGen)return false;B.gen=skyGen;B.key=null;B.on=true;
  const d=skyD*B.res,y0=B.y0==='top'?-SKYX:B.y0,px0=Math.floor(B.x0*d),py0=Math.floor((y0+SKYX)*d),px1=Math.ceil(B.x1*d),py1=Math.ceil((B.y1+SKYX)*d),st=B.cv.style;
  B.cv.width=Math.max(1,px1-px0);B.cv.height=Math.max(1,py1-py0);
  st.left=px0/d+'px';st.top=(py0/d-SKYX)+'px';st.width=(px1-px0)/d+'px';st.height=(py1-py0)/d+'px';
  B.ctx.setTransform(d,0,0,d,-px0,SKYX*d-py0);return true}
function wipe(B){const x=B.ctx;x.save();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,B.cv.width,B.cv.height);x.restore()}
const castleB=band('skyCastle',CX-6,CY-2,CX+CW+6,CY+CH+2),hillB=band('skyHills',0,Math.min(...mid.map(p=>p[1]))-16,W,H),frontB=band('skyMist',0,'top',W,H,1/3),fallB=band('skyFall',0,'top',W,H);   // 'top': from the very top of the sky (above the notch too)
// mist and fog are soft blurs: drawn at a third of the resolution (a ninth of the pixels), they look the same scaled up.
// Rain and snow have crisp lines, so they keep full resolution on a canvas of their own, used only while it falls.
sky.after(castleB.cv,hillB.cv,frontB.cv,fallB.cv);
/* ---------- drawing ---------- */
function smoothRidge(c,pts,base){c.beginPath();c.moveTo(pts[0][0],base);c.lineTo(pts[0][0],pts[0][1]);
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];c.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}
  c.lineTo(pts[pts.length-1][0],base);c.closePath()}
function body(c,y,col,litCol,lit){
  const g=c.createLinearGradient(0,40,0,300);g.addColorStop(0,rgb(mix(col,litCol,lit*.55)));g.addColorStop(1,rgb(col));return g;
}
function drawCastle(c,P,lit,night,t){
  const col=P[4],lc=P[5];c.fillStyle=body(c,0,col,lc,lit);
  // walls with crenellations
  c.beginPath();c.rect(415,250,315,80);
  for(let x=417;x<728;x+=12)c.rect(x,243,7,8);
  c.rect(520,210,100,45);for(let x=522;x<618;x+=11)c.rect(x,203,6,8);
  c.fill();
  for(const [x,w,top,rh] of towers){
    c.beginPath();c.rect(x,top,w,330-top);c.fill();
    c.beginPath();c.moveTo(x-4,top+2);c.lineTo(x+w/2,top-rh);c.lineTo(x+w+4,top+2);c.closePath();c.fill();
    c.fillRect(x+w/2-.6,top-rh-12,1.2,12);
    // little pennant
    const f=Math.sin(t*3+x)*2;c.beginPath();c.moveTo(x+w/2,top-rh-12);c.lineTo(x+w/2+9,top-rh-9+f*.3);c.lineTo(x+w/2,top-rh-6);c.fill();
  }
  // shaded side of towers
  c.fillStyle=rgb([10,2,24],.18+.1*night);
  for(const [x,w,top] of towers)c.fillRect(x+w*.62,top,w*.38,330-top);
  // windows
  for(let i=0;i<wins.length;i++){
    const [x,y]=wins[i],on=night*clamp(.75+.25*noise(t*2+winP[i]));
    c.fillStyle=on>.05?rgb([255,205,110],on):rgb(mix(col,[0,0,0],.4));
    c.beginPath();c.moveTo(x-2.5,y+8);c.lineTo(x-2.5,y+2);c.arc(x,y+2,2.5,Math.PI,0);c.lineTo(x+2.5,y+8);c.fill();
    if(on>.05){const g=c.createRadialGradient(x,y+4,0,x,y+4,12);g.addColorStop(0,rgb([255,190,90],.35*on));g.addColorStop(1,'rgba(255,190,90,0)');c.fillStyle=g;c.fillRect(x-12,y-8,24,24)}
  }
}
/* real moon phase: age in days since a known new moon (6 Jan 2000, 18:14 UTC) */
const SYNODIC=29.530588853,NEW0=Date.UTC(2000,0,6,18,14);
function moonPhase(when){const age=(((when-NEW0)/864e5)%SYNODIC+SYNODIC)%SYNODIC;const ph=age/SYNODIC*2*Math.PI;return {age,ph,lit:(1-Math.cos(ph))/2}}
window.__moon=()=>moonPhase(Date.now());
/* F4: the disc, craters and soft shadow are drawn once into their own canvas (at the sky's pixel size)
   and redrawn only when the phase, the shadow colour or the screen size changes; each frame is one copy */
const moonC={cv:document.createElement('canvas'),key:''};
function drawMoon(c,x,y,a,P){
  if(a<=0)return;const m=moonPhase(Date.now());
  c.save();c.globalAlpha=a;c.translate(x,y);c.scale(1.25,1.25);c.translate(-x,-y);
  let g=c.createRadialGradient(x,y,40,x,y,150);g.addColorStop(0,`rgba(255,220,150,${(.08+.27*m.lit).toFixed(3)})`);g.addColorStop(1,'rgba(255,220,150,0)');c.fillStyle=g;c.fillRect(x-150,y-150,300,300);
  const wax=m.ph<Math.PI,crescentSide=wax?m.ph<Math.PI/2:m.ph>Math.PI*1.5;
  let k=+Math.cos(m.ph).toFixed(4);if(Math.abs(k)<.28)k=crescentSide?.28:-.28;
  const col=mix(P[0],[20,10,40],.35),E=54,sc=1.25*skyD,key=skyGen+'|'+rgb(col)+'|'+wax+'|'+k+'|'+(m.lit<.995);
  if(key!==moonC.key){moonC.key=key;const px=Math.ceil(2*E*sc);moonC.cv.width=moonC.cv.height=px;
    const q=moonC.cv.getContext('2d');q.setTransform(px/(2*E),0,0,px/(2*E),px/2,px/2);moonDisc(q,0,0,m,k,wax,col)}
  c.drawImage(moonC.cv,x-E,y-E,2*E,2*E);
  c.restore();
}
function moonDisc(c,x,y,m,k,wax,col){
  let g=c.createRadialGradient(x-14,y-14,6,x,y,52);g.addColorStop(0,'#fff3c4');g.addColorStop(.7,'#f6d58c');g.addColorStop(1,'#e2b265');
  c.fillStyle=g;c.beginPath();c.arc(x,y,50,0,7);c.fill();
  c.fillStyle='rgba(190,140,80,.28)';for(const [dx,dy,r] of [[-14,-10,9],[12,6,12],[-4,20,6],[20,-18,5],[-24,12,5]]){c.beginPath();c.arc(x+dx,y+dy,r,0,7);c.fill()}
  // shadow over the unlit part (lit on the right while waxing, on the left while waning)
  // the terminator is never drawn as a straight line: near a half moon it keeps a gentle curve,
  // and its edge is softened by layering a few slightly different shadows
  // (k is kept at least .28 from zero so a near-half moon keeps its curve; less than half lit → crescentSide)
  const R=50.5,N=40;
  if(m.lit<.995){
    c.save();c.beginPath();c.arc(x,y,R,0,7);c.clip();
    for(let j=0;j<9;j++){
      const kk=k+(j-4)*.035,L=[],Rt=[];
      for(let i=0;i<=N;i++){const yy=-R+2*R*i/N,w=Math.sqrt(Math.max(0,R*R-yy*yy));
        if(wax){L.push([-w-2,yy]);Rt.push([kk*w,yy])}else{L.push([-kk*w,yy]);Rt.push([w+2,yy])}}
      c.beginPath();L.forEach(([px,py],i)=>i?c.lineTo(x+px,y+py):c.moveTo(x+px,y+py));for(let i=N;i>=0;i--)c.lineTo(x+Rt[i][0],y+Rt[i][1]);c.closePath();
      c.fillStyle=rgb(col,.23);c.fill();            // nine layers build up to a soft, faintly see-through shadow
    }
    c.restore();
  }
}
/* F3: each ray is a pre-drawn sprite instead of a new gradient and three wedge fills every frame.
   24 lengths per ray layer are drawn once (about 3 px apart) and each ray uses the nearest one
   (same pixels to the eye: the ray ends are fully faded). Redrawn only when the ray colour or screen size changes. */
const RAYS=[[12,150,.13,.13,.085],[8,110,.2,-.19,.07]],RAYN=24,RAYA=.3,RAYU=.44;   // RAYA: sprite strength (three stacked wedges stay below full)
const raySp={key:'',s:[]};
function raySprites(ray){
  const key=skyGen+'|'+rgb(ray);if(key===raySp.key)return raySp.s;raySp.key=key;
  const sc=1.25*skyD;
  raySp.s=RAYS.map(([n,len,wid])=>{const out=[];for(let b=0;b<RAYN;b++){const L=len*(RAYU+(1-RAYU)*b/(RAYN-1));
    const cv=document.createElement('canvas'),w=Math.ceil(L*sc)+2,hh=Math.ceil(L*Math.sin(wid)*sc)+2;cv.width=w;cv.height=hh*2;
    const q=cv.getContext('2d');q.setTransform(sc,0,0,sc,1,hh);q.globalCompositeOperation='lighter';
    const rg=q.createRadialGradient(0,0,0,0,0,L);rg.addColorStop(0,rgb(ray,0));const r0=Math.min(.4,42/L),r1=Math.min(.6,78/L);rg.addColorStop(r0,rgb(ray,0));rg.addColorStop(r1,rgb(ray,RAYA));rg.addColorStop(Math.max(r1+.05,.75),rgb(ray,RAYA*.4));rg.addColorStop(1,rgb(ray,0));q.fillStyle=rg;
    for(const k of [1,.62,.3]){q.beginPath();q.moveTo(0,0);q.arc(0,0,L*(.85+.15*k),-wid*k,wid*k);q.closePath();q.fill()}
    out.push({cv,x:-1/sc,y:-hh/sc,w:w/sc,h:hh*2/sc})}return out});
  return raySp.s;
}
function drawSun(c,x,y,a,warm,t){
  if(a<=0)return;c.save();c.globalAlpha=a;c.translate(x,y);c.scale(1.25,1.25);
  const core=mix([255,250,225],[255,170,90],warm),ray=mix([255,240,190],[255,150,70],warm);
  let g=c.createRadialGradient(0,0,10,0,0,170);g.addColorStop(0,rgb(core,.55));g.addColorStop(1,rgb(core,0));c.fillStyle=g;c.fillRect(-170,-170,340,340);
  // slowly turning rays, two layers turning opposite ways, gently pulsing
  c.globalCompositeOperation='lighter';
  const sps=raySprites(ray);
  RAYS.forEach(([n,len,wid,spd,al0],j)=>{const sp=sps[j];
    c.save();c.rotate(t*spd);
    for(let i=0;i<n;i++){const u=.72+.28*Math.sin(t*1.5+i*1.7),al=al0*(.55+.45*Math.sin(t*1.9+i*2.3));
      const s=sp[Math.round(clamp((u-RAYU)/(1-RAYU))*(RAYN-1))];c.globalAlpha=a*al/RAYA;c.drawImage(s.cv,s.x,s.y,s.w,s.h);
      c.rotate(Math.PI*2/n)}
    c.restore()});
  c.globalAlpha=a;
  // soft corona over the ray roots so nothing sharp meets the disc
  const br=1+.08*Math.sin(t*1.3);g=c.createRadialGradient(0,0,30,0,0,85*br);g.addColorStop(0,rgb(core,.5+.08*Math.sin(t*1.3)));g.addColorStop(.45,rgb(core,.22));g.addColorStop(1,rgb(core,0));c.fillStyle=g;c.beginPath();c.arc(0,0,85*br,0,7);c.fill();
  c.globalCompositeOperation='source-over';
  g=c.createRadialGradient(-8,-8,4,0,0,32);g.addColorStop(0,'#ffffff');g.addColorStop(.6,rgb(mix([255,250,220],[255,205,130],warm)));g.addColorStop(1,rgb(mix([255,225,150],[255,150,70],warm)));
  c.fillStyle=g;c.beginPath();c.arc(0,0,32,0,7);c.fill();
  c.strokeStyle=rgb(mix([255,255,235],[255,190,110],warm),.25);c.lineWidth=4;c.beginPath();c.arc(0,0,36,0,7);c.stroke();
  c.restore();
}
function drawHills(c,P,t,day){
  const g0=rgb(mix(P[3],[190,255,140],.22*day+.05)),g1=rgb(P[3]),g2=rgb(mix(P[3],[8,4,16],.92));
  const dk=rgb(mix(P[3],[0,0,0],.3)),lt=rgb(mix(P[3],[230,255,180],.18*day+.04)),key=g0+g1+g2+dk+lt;
  if(!fitBand(hillB)&&key===hillB.key)return;   // unchanged: the hills canvas already shows it
  hillB.key=key;wipe(hillB);
  c.beginPath();c.moveTo(-20,H);for(let i=-20;i<=W+20;i+=6)c.lineTo(i,ridgeY(i));c.lineTo(W+20,H);c.closePath();
  const q=c.createLinearGradient(0,255,0,330);q.addColorStop(0,g0);q.addColorStop(.3,g1);q.addColorStop(1,g2);c.fillStyle=q;c.fill();
  c.lineWidth=1.1;c.lineCap='round';
  // F5: all dark blades in one path, all light blades in another (two strokes instead of one per blade); still grass
  for(const d of [true,false]){c.strokeStyle=d?dk:lt;c.beginPath();
    for(const b of blades){if(b.d!==d)continue;const y=b.y;
      c.moveTo(b.x,y);c.quadraticCurveTo(b.x+b.l*.5,y-b.h*.6,b.x+b.l,y-b.h)}
    c.stroke()}
  // shadow toward the edges so the grass sinks into the dark frame
  c.save();c.beginPath();c.moveTo(-20,H);for(let x=-20;x<=W+20;x+=6)c.lineTo(x,ridgeY(x)-14);c.lineTo(W+20,H);c.closePath();c.clip();
  const sh=c.createLinearGradient(0,0,W,0);sh.addColorStop(0,'rgba(8,4,16,.7)');sh.addColorStop(.35,'rgba(8,4,16,0)');sh.addColorStop(.72,'rgba(8,4,16,0)');sh.addColorStop(.9,'rgba(8,4,16,.6)');sh.addColorStop(1,'rgba(8,4,16,.8)');
  c.fillStyle=sh;c.fillRect(0,200,W,H);c.restore();
}
/* flyers */
const fly=[];let nextSpawn=2;
function spawn(night,day,now){
  if(day>.5){const n=3+(Math.random()*4|0),dir=Math.random()<.5?1:-1,y=50+Math.random()*150,v=(45+Math.random()*25)*dir;
    for(let i=0;i<n;i++)fly.push({k:'b',x:dir>0?-30-i*18-Math.random()*20:W+30+i*18+Math.random()*20,y:y+(i%2?1:-1)*i*7,v,s:.8+Math.random()*.4,ph:Math.random()*6});
  }else if(night>.6&&santaNight()){   // Christmas nights: Santa's sleigh instead of dragons, one at a time
    if(!fly.some(f=>f.k==='s')){const dir=Math.random()<.5?1:-1;
      fly.push({k:'s',x:dir>0?-100:W+100,y:55+Math.random()*140,v:(35+Math.random()*20)*dir,s:.55+Math.random()*.25,ph:Math.random()*6})}
  }else if(night>.6){const dir=Math.random()<.5?1:-1,s=.55+Math.random()*.6;
    const v=(22+Math.random()*22)*dir*s;
    fly.push({k:'d',x:dir>0?-80:W+80,y:40+Math.random()*170,v,s,ph:Math.random()*6,fire:Math.random()<.45?.3+Math.random()*.4:-1,ft:0,sp:Math.abs(v),fp:0,f:0,wf:.6,pitch:0,jx:20,jy:-10,ha:0,co:2.5});
  }
  nextSpawn=now+(day>.5?5+Math.random()*7:8+Math.random()*10);
}
function drawBird(c,b,t,col){
  const f=Math.sin(t*11+b.ph);c.save();c.translate(b.x,b.y+Math.sin(t*1.5+b.ph)*3);c.scale(b.s,b.s);
  c.strokeStyle=col;c.lineWidth=1.6;c.lineCap='round';c.beginPath();
  c.moveTo(-8,-f*4);c.quadraticCurveTo(-3,-3-f*2,0,0);c.quadraticCurveTo(3,-3-f*2,8,-f*4);c.stroke();c.restore();
}
function wing(c,f,shade){
  c.fillStyle=shade;c.beginPath();c.moveTo(4,-3);
  c.quadraticCurveTo(0,-14*f,-6,-26*f);c.quadraticCurveTo(-19,-27*f,-30,-20*f);
  c.quadraticCurveTo(-24,-12*f,-26,-8*f);c.quadraticCurveTo(-18,-6*f,-18,-3*f);c.quadraticCurveTo(-10,-3,-8,0);c.closePath();c.fill();
}
function drawDragon(c,d,t,dt,P){
  // old steady flight: level path, gentle bob, even wingbeat, constant speed
  const dir=d.v>0?1:-1;d.sp=Math.abs(d.v);d.pitch=0;
  d.fp=t*4.2+d.ph;d.f=Math.sin(d.fp);d.wf=.25+.95*(d.f*.5+.5);
  // sinuous neck: head held steady, glances around, ripple up the neck each wingbeat
  const reach=0,up=0;
  const look=Math.sin(t*.37+d.ph*1.7)>.75?Math.sin(t*1.3+d.ph)*.35:0,k=dt*14;
  d.jx=L1(d.jx,20+6*reach-up,k);
  d.jy=L1(d.jy,-10+3*reach-5*up+d.f*2+1.8*Math.sin(d.fp-1.9),k);
  d.ha=L1(d.ha,.18*reach-.35*up+look-d.pitch*.5+.16*Math.sin(d.fp-2.6),k);
  d.co=L1(d.co,2.8*(1-reach)+1.5*up+3.2*Math.sin(d.fp-1.1),k);
  const wf=d.wf,y=d.y+Math.sin(t*1.1+d.ph)*6-d.f*2;
  c.save();c.translate(d.x,y);c.rotate(d.pitch*dir);c.scale(d.s*dir,d.s);
  const dark='#0f0420',rim=rgb(mix(P[6],[0,0,0],.4));
  wing(c,-wf*.8+.25,rim);                   // far wing
  const ty=6+Math.sin(t*2+d.ph)*4,jx=d.jx,jy=d.jy,ca=Math.cos(d.ha),sa=Math.sin(d.ha);
  const sx=jx-10,ln=Math.hypot(sx,jy)||1,nx=jy/ln,ny=-sx/ln,mx=(10+jx)/2+nx*d.co,my=jy/2+ny*d.co;
  c.fillStyle=dark;c.beginPath();           // tail, body, neck (all curves: no hard corners)
  c.moveTo(-46,ty);c.quadraticCurveTo(-30,-2,-14,-2);c.quadraticCurveTo(0,-6,10,-4);
  c.quadraticCurveTo(mx+nx*3.2,my+ny*3.2,jx+sa*2.6,jy-ca*2.6);c.lineTo(jx-sa*3.2,jy+ca*3.2);c.quadraticCurveTo(mx-nx*3.6+1,my-ny*3.6,10,4);
  c.quadraticCurveTo(-4,7,-14,4);c.quadraticCurveTo(-30,6,-46,ty);c.fill();
  c.beginPath();c.moveTo(-45,ty);c.quadraticCurveTo(-51,ty-7,-56,ty-4);c.quadraticCurveTo(-53,ty,-56,ty+5);c.quadraticCurveTo(-50,ty+4,-45,ty);c.fill();   // tail spade
  c.beginPath();c.moveTo(-1,3);c.quadraticCurveTo(0,8,5,9);c.quadraticCurveTo(3,6,3,3);c.fill();                                                           // legs, tucked
  c.beginPath();c.moveTo(-11,3.5);c.quadraticCurveTo(-10,8.5,-5,9.5);c.quadraticCurveTo(-7,6.5,-7,3.5);c.fill();
  c.save();c.translate(jx,jy);c.rotate(d.ha);                                                       // head and swept-back horn, at the end of the neck
  c.beginPath();c.moveTo(-1.5,-2.8);c.quadraticCurveTo(3,-6,9,-4.5);c.quadraticCurveTo(14,-2.8,13.5,-1);c.quadraticCurveTo(10,.7,6,1);c.quadraticCurveTo(2,1.8,-1.5,3.4);c.closePath();c.fill();
  c.beginPath();c.moveTo(1,-3);c.quadraticCurveTo(-2,-8,-7,-10);c.quadraticCurveTo(-1,-7.5,4.5,-4.5);c.fill();
  c.restore();
  wing(c,wf,dark);                                                                                  // near wing
  // fire breath, from the mouth: follows the head
  if(d.fire>0){const pos=d.v>0?d.x/W:1-d.x/W;
    if(Math.abs(pos-d.fire)<.06){d.ft=Math.min(1,d.ft+dt*3)}else d.ft=Math.max(0,d.ft-dt*2);
    if(d.ft>0){c.translate(jx,jy);c.rotate(d.ha);c.globalCompositeOperation='lighter';
      for(let i=0;i<9;i++){const k=i/9,r=(3+k*9)*d.ft,xx=14+k*38*d.ft,yy=-.5+Math.sin(t*20+i)*2*k+k*6;
        const g=c.createRadialGradient(xx,yy,0,xx,yy,r);g.addColorStop(0,`rgba(255,${230-k*120|0},120,${.9*(1-k)*d.ft})`);g.addColorStop(1,'rgba(255,80,20,0)');
        c.fillStyle=g;c.beginPath();c.arc(xx,yy,r,0,7);c.fill()}}
  }
  c.restore();
}
const L1=(a,b,k)=>a+(b-a)*Math.min(1,k);
// Santa (Christmas nights: the evenings of 24, 25 and 26 December, until the next morning; #santa forces it, for testing)
let santaOn=false;self.TestPanel&&TestPanel.add('Santa',{Santa:()=>{santaOn=!santaOn;if(santaOn){if(lastAlt>-.3)__preview(23);nextSpawn=0}return santaOn}},()=>{santaOn=false});   // test panel (#test)
function santaNight(){if(santaOn||/santa/.test(location.hash))return true;const d=new Date(simMs-12*3600e3);return d.getMonth()===11&&d.getDate()>=24&&d.getDate()<=26}
let santaGlow=null;
function drawSanta(c,f,t){
  const dir=f.v>0?1:-1,dark='#0f0420',y=f.y+Math.sin(t*1.1+f.ph)*5;
  c.save();c.translate(f.x,y);c.scale(f.s*dir,f.s);
  // his own soft golden glow, so the team shows on a dark or cloudy sky too (made once, then copied)
  if(!santaGlow){santaGlow=document.createElement('canvas');santaGlow.width=128;santaGlow.height=64;const q=santaGlow.getContext('2d');
    const g=q.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,230,180,.62)');g.addColorStop(.45,'rgba(255,216,160,.3)');g.addColorStop(1,'rgba(255,200,140,0)');
    q.setTransform(2,0,0,1,0,0);q.fillStyle=g;q.fillRect(0,0,64,64)}
  c.globalAlpha=.85+.15*Math.sin(t*1.7+f.ph);c.drawImage(santaGlow,-96,-30,172,52);c.globalAlpha=1;
  // gold sparkle trail behind the sleigh; every fourth one twinkles as a little star
  for(let k=0;k<18;k++){const q=k/18,a=(1-q)*(.55+.45*Math.sin(t*9+k*2.3+f.ph));if(a<=.03)continue;
    const xx=-82-k*3.8,yy=6+Math.sin(t*3+k*.7)*3*q+q*5,r=2.3*(1-q*.5);
    c.fillStyle=`rgba(255,232,165,${a.toFixed(2)})`;c.fillRect(xx-r/2,yy-r/2,r,r);
    if(k%4===1&&a>.5){const l=r*2.2;c.fillRect(xx-l,yy-.4,2*l,.8);c.fillRect(xx-.4,yy-l,.8,2*l)}}
  c.fillStyle=dark;c.strokeStyle=dark;c.lineCap='round';c.lineJoin='round';
  // reins: from Santa's hand over the team to the lead reindeer
  const rb=i=>Math.sin(t*7+f.ph-i*.9)*1.5;
  c.lineWidth=.9;c.beginPath();c.moveTo(-47,-6);c.quadraticCurveTo(10,-2+rb(1),50,-5+rb(3));c.stroke();
  // sleigh: runner with a front curl, struts, body
  c.lineWidth=1.8;c.beginPath();c.moveTo(-80,11);c.lineTo(-38,11);c.quadraticCurveTo(-29,11,-29,4);c.quadraticCurveTo(-29,0,-33,1);c.stroke();
  c.lineWidth=1.4;c.beginPath();c.moveTo(-70,5);c.lineTo(-71,11);c.moveTo(-46,5);c.lineTo(-45,11);c.stroke();
  c.beginPath();c.moveTo(-77,-11);c.quadraticCurveTo(-79,-1,-74,6);c.lineTo(-44,6);c.quadraticCurveTo(-36,5,-35,-3);
  c.quadraticCurveTo(-35,-8,-40,-7);c.quadraticCurveTo(-43,-1,-50,-1);c.lineTo(-70,-1);c.quadraticCurveTo(-72,-9,-77,-11);c.fill();
  // sack, Santa (body, head, hat with bobble, arm on the reins)
  c.beginPath();c.arc(-69,-8,6.5,0,7);c.fill();c.beginPath();c.moveTo(-71,-14);c.lineTo(-67,-17);c.lineTo(-66,-13);c.fill();
  c.beginPath();c.arc(-57,-6,7.5,0,7);c.fill();c.beginPath();c.arc(-54,-15.5,3.8,0,7);c.fill();
  c.beginPath();c.moveTo(-58,-17);c.quadraticCurveTo(-54,-21,-50,-17);c.quadraticCurveTo(-57,-21,-62,-25);c.closePath();c.fill();
  c.beginPath();c.arc(-62.5,-25,1.5,0,7);c.fill();
  c.lineWidth=2.6;c.beginPath();c.moveTo(-54,-9);c.lineTo(-47,-6);c.stroke();
  // four reindeer, galloping in the air; the lead one has the red nose
  for(let i=0;i<4;i++){const x=-18+i*23,by=rb(i),g=t*7+f.ph-i*.9;
    c.beginPath();c.ellipse(x,by,8,3.6,0,0,7);c.fill();                                     // body
    c.beginPath();c.moveTo(x-8,by-1);c.lineTo(x-10.5,by-3);c.lineTo(x-8.5,by+.5);c.fill();   // tail
    c.lineWidth=3;c.beginPath();c.moveTo(x+5,by-1);c.quadraticCurveTo(x+8,by-4,x+11,by-8);c.stroke();   // neck
    c.beginPath();c.ellipse(x+13,by-8.5,3.3,1.9,.25,0,7);c.fill();                          // head
    c.lineWidth=1;c.beginPath();                                                           // antlers and ear
    c.moveTo(x+11.5,by-10);c.quadraticCurveTo(x+10,by-15,x+7,by-17);c.moveTo(x+10,by-13.5);c.lineTo(x+12.5,by-16);c.moveTo(x+8.6,by-15.8);c.lineTo(x+9.5,by-18.5);
    c.moveTo(x+12.5,by-10);c.quadraticCurveTo(x+12.5,by-14.5,x+10.5,by-17.5);c.moveTo(x+12,by-13.5);c.lineTo(x+14.5,by-15.5);
    c.moveTo(x+10.5,by-9.5);c.lineTo(x+8.5,by-10.5);c.stroke();
    c.lineWidth=1.5;c.beginPath();                                                          // legs: front tucked forward, back stretched behind
    const a=.9+.5*Math.sin(g),b=-.9+.5*Math.sin(g+2);
    for(const [sx,an,bend] of [[x+5,a,-1.5],[x+3.5,a-.3,-1.5],[x-5,b,1.2],[x-6.5,b+.3,1.2]]){
      const kx=sx+5*Math.sin(an),ky=by+2+5*Math.cos(an);c.moveTo(sx,by+2);c.lineTo(kx,ky);c.lineTo(kx+4*Math.sin(an+bend),ky+4*Math.cos(an+bend))}
    c.stroke();
    if(i===3){const nx=x+16.2,ny=by-8,p=.75+.25*Math.sin(t*5+f.ph);                       // Rudolph's nose
      const gl=c.createRadialGradient(nx,ny,0,nx,ny,6);gl.addColorStop(0,`rgba(255,70,50,${(.55*p).toFixed(2)})`);gl.addColorStop(1,'rgba(255,40,30,0)');
      c.fillStyle=gl;c.fillRect(nx-6,ny-6,12,12);c.fillStyle='#ff4a36';c.beginPath();c.arc(nx,ny,1.3,0,7);c.fill();c.fillStyle=dark}}
  c.restore();
}
// Fireworks (the nights of 31 December and 23 March, until the next morning; #fireworks forces it, for testing):
// rockets rise from behind the hills and burst over the castle, on the flyers' canvas (behind the castle, like the flyers)
let fwOn=false;self.TestPanel&&TestPanel.add('Fireworks',{Fireworks:()=>{fwOn=!fwOn;if(fwOn){if(lastAlt>-.3)__preview(23);fwNext=0}return fwOn}},()=>{fwOn=false});   // test panel (#test)
function fireworksNight(){if(fwOn||/fireworks/.test(location.hash))return true;const d=new Date(simMs-12*3600e3),m=d.getMonth(),n=d.getDate();return m===11&&n===31||m===2&&n===23}
const FWCOL=[[255,214,120],[255,125,175],[195,155,255],[125,220,255],[255,115,95],[150,255,175],[255,246,232]];
const fws=[];let fwNext=0,fwGlow=null;
function fwStep(t,dt,night){
  if(night>.6&&fireworksNight()&&t>fwNext&&fws.length<6){
    const x=150+Math.random()*(W-270),s=.75+Math.random()*.3,y0=ridgeY(x)+12;
    fws.push({k:'r',x,y:y0,x0:x,y0,ty:45+Math.random()*105,age:0,L:1.15+Math.random()*.45,wob:(Math.random()-.5)*14,s});
    // just after midnight on New Year's Day: a busier show for ten minutes
    const d=new Date(simMs),rush=d.getMonth()===0&&d.getDate()===1&&d.getHours()===0&&d.getMinutes()<10;
    fwNext=t+(rush?.25+Math.random()*.55:.8+Math.random()*2.2)}
  const drag=Math.exp(-2.4*dt);
  for(let i=fws.length-1;i>=0;i--){const f=fws[i];f.age+=dt;
    if(f.k==='r'){const p=Math.min(1,f.age/f.L),e=1-(1-p)*(1-p);f.x=f.x0+f.wob*p*p;f.y=f.y0+(f.ty-f.y0)*e;
      if(p>=1){const n=64+(Math.random()*24|0),R=(180+Math.random()*60)*f.s,c1=FWCOL[Math.random()*FWCOL.length|0],c2=Math.random()<.35?FWCOL[Math.random()*FWCOL.length|0]:c1,pt=[];
        for(let j=0;j<n;j++){const a=(j+Math.random()*.6)/n*6.2832,v=R*(.9+Math.random()*.15)*Math.sqrt(1-Math.random()**2);   // a ball of sparks seen from the side: a full disc, densest at the rim
          pt.push({x:f.x,y:f.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v})}
        fws[i]={k:'b',x:f.x,y:f.y,s:f.s,age:0,L:2+Math.random()*.6,c1,c2,p:pt}}
    }else{if(f.age>=f.L){fws.splice(i,1);continue}
      for(const q of f.p){q.vx*=drag;q.vy=q.vy*drag+30*dt;q.x+=q.vx*dt;q.y+=q.vy*dt}}}
}
function drawFireworks(c,t,rects){
  if(!fws.length)return;
  if(!fwGlow){fwGlow=document.createElement('canvas');fwGlow.width=fwGlow.height=64;const q=fwGlow.getContext('2d'),g=q.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,240,215,.9)');g.addColorStop(.35,'rgba(255,215,170,.35)');g.addColorStop(1,'rgba(255,200,150,0)');q.fillStyle=g;q.fillRect(0,0,64,64)}
  c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
  for(const f of fws){
    if(f.k==='r'){const p=f.age/f.L,tl=(20-12*p)*f.s;   // rising rocket: a bright head with a short fading tail
      c.strokeStyle='rgba(255,215,165,.55)';c.lineWidth=1.4*f.s;c.beginPath();c.moveTo(f.x,f.y);c.lineTo(f.x-f.wob*.1,f.y+tl);c.stroke();
      c.fillStyle='rgba(255,245,225,.95)';c.fillRect(f.x-1.2,f.y-1.2,2.4,2.4);
      if(rects)rects.push([f.x-8,f.y-6,16,tl+12]);continue}
    const q=f.age/f.L,a=Math.pow(1-q,1.3),tw=q>.55;   // burst: streaks fade and slow; at the end they twinkle out
    if(f.age<.35&&!wxReduce){c.globalAlpha=(1-f.age/.35)*.75;const r=60*f.s;c.drawImage(fwGlow,f.x-r,f.y-r,2*r,2*r);c.globalAlpha=1}
    let x0=f.x,x1=f.x,y0=f.y,y1=f.y;
    for(let pass=0;pass<2;pass++){const core=pass===1;
      for(const col of f.c1===f.c2?[f.c1]:[f.c1,f.c2]){
        c.strokeStyle=rgb(core?mix(col,[255,255,255],.6):col,core?a*.8:a);c.lineWidth=(core?1:2.2)*f.s;c.beginPath();
        for(let j=col===f.c1?0:1;j<f.p.length;j+=f.c1===f.c2?1:2){const p=f.p[j];if(tw&&Math.sin(t*22+j*1.7)<-.25)continue;
          c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.06,p.y-p.vy*.06);
          if(!pass){if(p.x<x0)x0=p.x;if(p.x>x1)x1=p.x;if(p.y<y0)y0=p.y;if(p.y>y1)y1=p.y}}
        c.stroke()}}
    if(rects){const r=f.age<.35?62*f.s:0;x0=Math.min(x0-12,f.x-r);x1=Math.max(x1+12,f.x+r);y0=Math.min(y0-12,f.y-r);y1=Math.max(y1+12,f.y+r);rects.push([x0,y0,x1-x0,y1-y0])}
  }
  c.restore();
}

/* ---------- candle ---------- */
const DIM=.6,dimL=document.getElementById('dimL'),dimR=document.getElementById('dimR'),dimSL=document.getElementById('dimSL'),dimSR=document.getElementById('dimSR');let dimLv='',dimRv='';
let lit=0,want=0,smoke=[],override=null,autoPrev=null,pkLit=0,pkWant=0,pkOverride=null;
let fxDrawn=true;
function drawFlame(t,dt){
  if(lit<=.01&&!smoke.length){if(fxDrawn){fx.clearRect(0,0,FW,FH);fxDrawn=false}return 0}   // nothing to show: leave the empty canvas alone
  fx.clearRect(0,0,FW,FH);fxDrawn=true;
  for(const s of smoke){s.y-=dt*18;s.x+=Math.sin(t*2+s.p)*dt*8;s.a-=dt*.28;s.r+=dt*5}
  smoke=smoke.filter(s=>s.a>0);
  for(const s of smoke){const g=fx.createRadialGradient(s.x,s.y,0,s.x,s.y,s.r);g.addColorStop(0,`rgba(200,190,210,${s.a*.35})`);g.addColorStop(1,'rgba(200,190,210,0)');fx.fillStyle=g;fx.beginPath();fx.arc(s.x,s.y,s.r,0,7);fx.fill()}
  if(lit<=.01)return 0;
  const n=noise(t*6),n2=noise(t*9+4),h=(42+n*5+n2*3)*lit,w=(9+n2*1.2)*Math.min(1,lit*1.4),sw=noise(t*2.4+9)*4*lit;
  const x=WICK.x,y=WICK.y;
  fx.globalCompositeOperation='lighter';
  let g=fx.createRadialGradient(x,y-h*.45,0,x,y-h*.45,h*1.4);g.addColorStop(0,`rgba(255,180,80,${.45*lit})`);g.addColorStop(1,'rgba(255,120,40,0)');
  fx.fillStyle=g;fx.fillRect(0,0,FW,FH);
  const shape=(sc,col)=>{fx.fillStyle=col;fx.beginPath();fx.moveTo(x,y+2);
    fx.bezierCurveTo(x-w*sc*1.3,y-h*sc*.15,x-w*sc*.7,y-h*sc*.7,x+sw*sc,y-h*sc);
    fx.bezierCurveTo(x+w*sc*.7,y-h*sc*.7,x+w*sc*1.3,y-h*sc*.15,x,y+2);fx.fill()};
  g=fx.createLinearGradient(0,y-h,0,y);g.addColorStop(0,'rgba(255,110,30,.0)');g.addColorStop(.3,'rgba(255,140,40,.85)');g.addColorStop(1,'rgba(255,190,80,.9)');
  shape(1,g);
  g=fx.createLinearGradient(0,y-h*.7,0,y);g.addColorStop(0,'rgba(255,230,150,.6)');g.addColorStop(1,'rgba(255,250,220,1)');
  shape(.62,g);
  fx.fillStyle='rgba(120,160,255,.45)';fx.beginPath();fx.ellipse(x,y-1,w*.45,4,0,0,7);fx.fill();
  fx.globalCompositeOperation='source-over';
  return .78+.22*clamp(n*.6+n2*.4+.5);
}

/* ---------- magic wand ---------- */
const fxc=document.getElementById('fx'),gx=fxc.getContext('2d'),FXW=852,FXH=620;
window.__fxResize=d=>{fxc.width=Math.round(FXW*d);fxc.height=Math.round(FXH*d);gx.setTransform(d,0,0,d,0,0)};window.__fxResize(Math.min(devicePixelRatio||1,3)*S);
const wGlowEl=document.getElementById('wandGlow'),wAnim=document.getElementById('wandAnim'),wShadow=document.getElementById('wandShadow');
const wGlows=[...document.querySelectorAll('#wandAnim circle')].filter(c=>c.getAttribute('fill')==='url(#glowP)');
const wGlowR=wGlows.map(c=>+c.getAttribute('r'));
const PIV=[640,441];                       // grip, near the handle
const C4=Math.cos(4*Math.PI/180),S4=Math.sin(4*Math.PI/180);
const TIP0=[680-226*C4,441-226*S4];        // crystal in stage coords at rest
let wand=null,parts=[],wandCycle=false,cycleLeft=0,lastAlt=1,ghost=null,boo=null;
const gEl=document.getElementById('ghost'),gHeart=document.getElementById('gHeart'),gHeartGlow=document.getElementById('gHeartGlow');
const easeOut=u=>1-(1-u)**3,easeInOut=u=>u<.5?4*u*u*u:1-(-2*u+2)**3/2;
const easeBack=u=>{const c=2.2;return 1+(c+1)*(u-1)**3+c*(u-1)**2};
// pose over time: [angle deg (clockwise lifts the tip), dx, dy, glow boost]
function pose(t){
  const T1=.45,T2=1.45,T3=1.68,T4=2.45;
  if(t<T1){const u=easeOut(t/T1);return [38*u,-18*u,-74*u,1+.6*u]}
  if(t<T2){const u=(t-T1)/(T2-T1),th=u*Math.PI*2*1.5,k=Math.sin(Math.PI*u);       // one and a half loops
    return [38+14*Math.sin(th)*k,-18+16*Math.cos(th)*k-16*k*0,-74-14*Math.sin(th+1.2)*k,1.6+.5*k]}
  if(t<T3){const u=easeBack((t-T2)/(T3-T2));return [38-30*u,-18-30*u,-74+26*u,2.1]}    // swift flick
  if(t<T4){const u=easeInOut((t-T3)/(T4-T3));return [8*(1-u),-48*(1-u),-48*(1-u),1+1.1*(1-u)]}
  return null;
}
function tipAt(p){const a=p[0]*Math.PI/180,x=TIP0[0]-PIV[0],y=TIP0[1]-PIV[1];
  return [PIV[0]+x*Math.cos(a)-y*Math.sin(a)+p[1],PIV[1]+x*Math.sin(a)+y*Math.cos(a)+p[2]]}
function sparkle(x,y,big){const a=Math.random()*6.28,v=big?60+Math.random()*120:8+Math.random()*28;
  parts.push({k:'s',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(big?10:14),life:0,max:big?.7+Math.random()*.5:.5+Math.random()*.5,r:big?4+Math.random()*5:2.6+Math.random()*3,c:Math.random()<.55?[255,222,120]:[214,160,255],tw:Math.random()*6})}
function poof(x,y){
  for(let i=0;i<14;i++){const a=Math.random()*6.28,v=25+Math.random()*45;parts.push({k:'p',x:x+Math.cos(a)*6,y:y+Math.sin(a)*6,vx:Math.cos(a)*v,vy:Math.sin(a)*v-14,life:0,max:.9+Math.random()*.6,r:12+Math.random()*9})}
  for(let i=0;i<34;i++)sparkle(x,y,true);
  parts.push({k:'f',x,y,life:0,max:.45});
}
function starPath(c,x,y,r){c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x+r*.15,y-r*.15,x+r,y);c.quadraticCurveTo(x+r*.15,y+r*.15,x,y+r);c.quadraticCurveTo(x-r*.15,y+r*.15,x-r,y);c.quadraticCurveTo(x-r*.15,y-r*.15,x,y-r);c.fill()}
let emitAcc=0,fxDirty=false;
/* the wand's clock: a brass table clock that appears on the shelf in front of the big book (behind the wand);
   its hands run with the fast day and it vanishes when the day stops. Drawn in the photo's own units (case radius 120). */
const tcc=document.getElementById('tclock'),tc=tcc.getContext('2d'),TCX=320,TCY=240,TCW=220,TCH=210;
let tcD=1;window.__tcResize=d=>{tcD=d;tcc.width=Math.round(TCW*d);tcc.height=Math.round(TCH*d)};window.__tcResize(Math.min(devicePixelRatio||1,3)*S);
const CK=.39,FOOT=[395,439],CLK=[395,439-145*CK],CLR=46;   // feet on the shelf; centre of the case
let clk={a:0,on:false,t:0,drawn:false};
function clockFrame(dt){
  const on=wandCycle&&mode==='demo'&&!scrubbing;
  if(on!==clk.on){clk.on=on;
    if(on){for(let i=0;i<20;i++)sparkle(CLK[0]+(Math.random()-.5)*60,CLK[1]+(Math.random()-.5)*60,i<10);parts.push({k:'f',x:CLK[0],y:CLK[1],life:0,max:.4})}
  }
  const was=clk.a;clk.a=on?Math.min(1,clk.a+dt/.55):Math.max(0,clk.a-dt/.55);clk.t+=dt;
  if(!on&&was>0&&clk.a===0){for(let i=0;i<20;i++)sparkle(CLK[0]+(Math.random()-.5)*60,CLK[1]+(Math.random()-.5)*60,i<10);parts.push({k:'f',x:CLK[0],y:CLK[1],life:0,max:.4})}   // shrinks back to its feet, then the puff: appearing in reverse
  if(on&&clk.a>.6&&Math.random()<dt*4){const a=Math.random()*6.28;sparkle(CLK[0]+Math.cos(a)*CLR,CLK[1]+Math.sin(a)*CLR,false)}
  if(clk.a>0||clk.drawn){tc.setTransform(tcD,0,0,tcD,0,0);tc.clearRect(0,0,TCW,TCH);clk.drawn=clk.a>0;
    if(clk.a>0){tc.translate(-TCX,-TCY);drawClock(tc)}}
}
/* bell mottle: fixed random spots inside each dome (x, y, r, dark?) */
const MOT=(n,x0,y0,w,h,m,sd)=>{let s=sd;const r=()=>(s=(s*16807)%2147483647)/2147483647,o=[];for(let i=0;i<n;i++)o.push([x0+r()*w,y0+r()*h,2+r()*m,r()<.55]);return o};
const BELLMOT=MOT(40,-50,-44,100,48,6,3),CASEMOT=MOT(120,113,128,224,224,9,5),DRUMMOT=MOT(30,91,130,224,224,7,7);
const motDraw=(c,list)=>{for(const m of list){c.fillStyle=m[3]?'rgba(30,8,14,.13)':'rgba(255,236,190,.08)';c.beginPath();c.arc(m[0],m[1],m[2],0,7);c.fill()}};
function drawClock(c){
  const u=clk.a,k=easeBack(u);
  c.save();c.globalAlpha=Math.min(1,u*1.6);
  // glow on the book behind
  let g=c.createRadialGradient(CLK[0],CLK[1],10,CLK[0],CLK[1],90);g.addColorStop(0,`rgba(214,160,255,${(.3+.1*Math.sin(clk.t*3))*u})`);g.addColorStop(1,'rgba(160,90,255,0)');
  c.fillStyle=g;c.fillRect(CLK[0]-90,CLK[1]-90,180,180);
  // gold outer glow hugging the case, slowly breathing
  const HX=FOOT[0]+11*CK*k,HY=FOOT[1]-160*CK*k,hb=.8+.12*Math.sin(clk.t*1.6);
  g=c.createRadialGradient(HX,HY,37*k,HX,HY,70*k);g.addColorStop(0,`rgba(255,200,90,${hb*u})`);g.addColorStop(.45,`rgba(255,200,90,${hb*.4*u})`);g.addColorStop(1,'rgba(255,200,90,0)');
  c.fillStyle=g;c.beginPath();c.arc(HX,HY,70*k,0,7);c.fill();
  // grows up from its feet; photo coords from here on (feet at 215,385)
  c.translate(FOOT[0],FOOT[1]);c.scale(CK*k,CK*k);c.translate(-215,-385);
  // soft contact shadow
  c.fillStyle='rgba(12,3,20,.45)';c.beginPath();c.ellipse(232,384,105,7,0,0,7);c.fill();
  const lin=(x0,y0,x1,y1,st)=>{const q=c.createLinearGradient(x0,y0,x1,y1);st.forEach(([o,col])=>q.addColorStop(o,col));return q};
  const BR=[[0,'#f3c98a'],[.3,'#b97a3e'],[.65,'#6b3f1a'],[1,'#a8703a']];
  const ball=(x,y,r)=>{const q=c.createRadialGradient(x-r*.4,y-r*.45,0,x,y,r);q.addColorStop(0,'#ffe0a8');q.addColorStop(.5,'#b07236');q.addColorStop(1,'#4a2a10');c.fillStyle=q;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
  // back foot
  ball(213,371,8);
  // legs: from under the case, curving out to ball feet
  c.lineCap='round';c.strokeStyle='#7a4a20';c.lineWidth=7;
  c.beginPath();c.moveTo(178,338);c.quadraticCurveTo(160,352,152,374);c.stroke();
  c.beginPath();c.moveTo(270,336);c.quadraticCurveTo(300,348,314,366);c.stroke();
  c.strokeStyle='rgba(255,220,160,.5)';c.lineWidth=2;
  c.beginPath();c.moveTo(176,340);c.quadraticCurveTo(160,352,153,370);c.stroke();
  c.beginPath();c.moveTo(270,338);c.quadraticCurveTo(298,349,311,364);c.stroke();
  ball(150,380,9);ball(316,370,9);
  // twin alarm bells on posts, with the hammer between them
  const bell=(x,y,rot)=>{c.save();c.translate(x,y);c.rotate(rot);
    c.fillStyle=lin(-6,0,6,0,BR);c.fillRect(-4,0,8,30);                 // post down to the case
    const q=c.createRadialGradient(-12,-22,3,0,-10,46);q.addColorStop(0,'#fff0c4');q.addColorStop(.35,'#d29a52');q.addColorStop(.8,'#7a4a1e');q.addColorStop(1,'#4a2a10');
    c.fillStyle=q;c.beginPath();c.moveTo(-50,4);c.bezierCurveTo(-50,-36,-28,-44,0,-44);c.bezierCurveTo(28,-44,50,-36,50,4);c.closePath();c.fill();
    c.save();c.clip();motDraw(c,BELLMOT);c.restore();   // worn mottle
    c.fillStyle='#5a3414';c.beginPath();c.ellipse(0,4,50,8,0,0,7);c.fill();
    c.strokeStyle='rgba(255,236,190,.75)';c.lineWidth=2.5;c.beginPath();c.moveTo(-36,-4);c.bezierCurveTo(-36,-28,-20,-36,-4,-38);c.stroke();
    ball(0,-47,6);c.restore()};
  bell(170,122,-.55);bell(280,122,.55);
  c.strokeStyle='#8a5624';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(225,132);c.lineTo(225,96);c.stroke();
  const hz=clk.on?Math.sin(clk.t*40)*3*(Math.sin(clk.t*1.3)>.92?1:0):0;   // now and then the hammer rattles
  c.lineWidth=4;c.beginPath();c.moveTo(225,100);c.lineTo(225+hz,84);c.stroke();ball(225+hz,82,8);
  // case drum (depth on the left), then the front rim
  for(let i=0;i<=10;i++){const f=i/10,cx=203+22*f,cy=242-2*f;
    c.fillStyle=`rgb(${Math.round(70+70*f)},${Math.round(40+44*f)},${Math.round(14+18*f)})`;c.beginPath();c.arc(cx,cy,112,0,7);c.fill()}
  c.save();c.beginPath();c.arc(203,242,112,0,7);c.clip();motDraw(c,DRUMMOT);c.restore();   // worn mottle
  c.strokeStyle='rgba(255,215,150,.35)';c.lineWidth=2;c.beginPath();c.arc(203,242,112,1.9,4.4);c.stroke();
  c.fillStyle=lin(125,140,335,345,BR);c.beginPath();c.arc(225,240,112,0,7);c.fill();
  c.save();c.clip();motDraw(c,CASEMOT);c.restore();
  c.strokeStyle='rgba(255,238,200,.85)';c.lineWidth=3;c.beginPath();c.arc(225,240,109,3.5,5.2);c.stroke();
  c.fillStyle='#3a210c';c.beginPath();c.arc(226,240,100,0,7);c.fill();
  // face
  const FX=227,FY=240,FR=97;
  g=c.createRadialGradient(FX-30,FY-35,5,FX,FY,FR);g.addColorStop(0,'#ffffff');g.addColorStop(.82,'#f4f1ea');g.addColorStop(1,'#bdb5a6');
  c.fillStyle=g;c.beginPath();c.arc(FX,FY,FR,0,7);c.fill();
  c.fillStyle='#24201d';
  for(let i=0;i<60;i++){const a=i*Math.PI/30;c.beginPath();c.arc(FX+Math.sin(a)*FR*.6,FY-Math.cos(a)*FR*.6,i%5?1.4:2.4,0,7);c.fill()}
  c.font='700 31px "EB Garamond", Georgia, serif';c.textAlign='center';c.textBaseline='middle';
  for(let i=1;i<=12;i++){const a=i*Math.PI/6;c.fillText(i,FX+Math.sin(a)*FR*.8,FY-Math.cos(a)*FR*.8+1)}
  // hands follow the fast day
  const h=demoH,ha=(h%12)/12*Math.PI*2,ma=(h%1)*Math.PI*2;
  const hand=(a,len,w)=>{c.save();c.translate(FX,FY);c.rotate(a);c.fillStyle='#3a1c10';c.strokeStyle='#1c0812';c.lineWidth=2.5;c.beginPath();
    c.moveTo(-w*.5,16);c.lineTo(-w*.6,0);c.lineTo(-w*.3,-len*.62);c.bezierCurveTo(-w*2.2,-len*.66,-w*1.4,-len*.86,0,-len);c.bezierCurveTo(w*1.4,-len*.86,w*2.2,-len*.66,w*.3,-len*.62);c.lineTo(w*.6,0);c.lineTo(w*.5,16);c.closePath();c.fill();c.stroke();c.restore()};
  hand(ha,FR*.52,6);hand(ma,FR*.8,4.5);
  ball(FX,FY,9);
  // glass
  g=c.createLinearGradient(FX-FR,FY-FR,FX+FR*.3,FY+FR*.3);g.addColorStop(0,'rgba(255,255,255,.38)');g.addColorStop(.45,'rgba(255,255,255,0)');
  c.fillStyle=g;c.beginPath();c.arc(FX,FY,FR,0,7);c.fill();
  c.restore();
}
function wandFrame(dt){
  if(wand){
    wand.t+=dt;const p=pose(wand.t);
    if(!p){wand=null;wAnim.removeAttribute('transform');wShadow.setAttribute('opacity','.7');wGlows.forEach((c,i)=>c.setAttribute('r',wGlowR[i]));wGlowEl.style.transform=''}
    else{
      wAnim.setAttribute('transform',`translate(${p[1].toFixed(2)} ${p[2].toFixed(2)}) rotate(${p[0].toFixed(2)} ${PIV[0]} ${PIV[1]})`);
      wShadow.setAttribute('opacity',(.7*Math.max(.15,1+p[2]/60)).toFixed(3));
      wGlows.forEach((c,i)=>c.setAttribute('r',(wGlowR[i]*p[3]).toFixed(1)));
      const tip=tipAt(p);wandTip=tip;
      wGlowEl.style.transform=`translate(${(tip[0]-TIP0[0]).toFixed(1)}px,${(tip[1]-TIP0[1]).toFixed(1)}px) scale(${(.6+.4*p[3]).toFixed(2)})`;
      if(wand.t>.3&&wand.t<1.68){emitAcc+=dt*70;while(emitAcc>1){emitAcc--;sparkle(tip[0]+(Math.random()-.5)*6,tip[1]+(Math.random()-.5)*6,false)}}
      if(!wand.poofed&&wand.t>=1.68&&wand.toggle){wand.poofed=true;
        if(wandCycle)scrubbing=!scrubbing;
        for(let i=0;i<26;i++)sparkle(tip[0]+(Math.random()-.5)*10,tip[1]+(Math.random()-.5)*10,i<10)}
      if(!wand.poofed&&wand.t>=1.68){wand.poofed=true;poof(tip[0],tip[1]);
        if(!wandCycle){setMode('demo');wandCycle=true;cycleLeft=24}}   // a running cycle just carries on to its end
    }
  }
  ghostFrame(dt);catFrame(dt);clockFrame(dt);
  if(parts.length||fxDirty||boo){
    gx.clearRect(0,0,FXW,FXH);fxDirty=parts.length>0;
    for(const q of parts){q.life+=dt;if(q.k!=='f'){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=1-dt*2.2;q.vy=q.vy*(1-dt*2.2)+(q.k==='s'?14:-10)*dt}}
    parts=parts.filter(q=>q.life<q.max);fxDirty=fxDirty||!!boo;
    if(boo)drawBoo(dt);
    gx.globalCompositeOperation='lighter';
    for(const q of parts){const u=q.life/q.max;
      if(q.k==='f'){const r=25+95*Math.sqrt(u),g=gx.createRadialGradient(q.x,q.y,0,q.x,q.y,r);g.addColorStop(0,`rgba(255,245,255,${1-u})`);g.addColorStop(.35,`rgba(210,150,255,${.7*(1-u)})`);g.addColorStop(1,'rgba(160,90,255,0)');gx.fillStyle=g;gx.beginPath();gx.arc(q.x,q.y,r,0,7);gx.fill()}
      else if(q.k==='s'){const tw=.6+.4*Math.sin(q.life*22+q.tw),a=(1-u)*tw;gx.fillStyle=`rgba(${q.c[0]},${q.c[1]},${q.c[2]},${a})`;starPath(gx,q.x,q.y,q.r*(1-u*.4));
        gx.fillStyle=`rgba(255,255,255,${a*.8})`;gx.beginPath();gx.arc(q.x,q.y,q.r*.25,0,7);gx.fill()}}
    gx.globalCompositeOperation='source-over';
    for(const q of parts)if(q.k==='p'){const u=q.life/q.max,r=q.r*(1+2.2*u),g=gx.createRadialGradient(q.x,q.y,0,q.x,q.y,r);
      g.addColorStop(0,`rgba(240,228,255,${.8*(1-u)})`);g.addColorStop(.6,`rgba(180,150,225,${.45*(1-u)})`);g.addColorStop(1,'rgba(150,120,200,0)');gx.fillStyle=g;gx.beginPath();gx.arc(q.x,q.y,r,0,7);gx.fill()}
  }
}
// tapping the big "My Book Collection" book calls the ghost (sunset to sunrise)
document.getElementById('bookHit').addEventListener('click',()=>{if(!ghost&&lastAlt<0){ghost={t:0,x:510,y:346,booed:false}}});
self.TestPanel&&TestPanel.add('Ghost',{'Ghost (any time)':()=>{if(!ghost)ghost={t:0,x:510,y:346,booed:false}}});   // test panel (#test)
document.getElementById('wandHit').addEventListener('click',()=>{
  if(wand)return;
  // during the fast day the same lift-swirl-flick pauses it (or carries on) instead of poofing
  wand={t:0,poofed:false,toggle:wandCycle};emitAcc=0});

/* ghost: pops out of the poof at night, then leaves a smoky "Boo!" */
function startBoo(x,y){
  const oc=document.createElement('canvas'),W2=220,H2=90;oc.width=W2;oc.height=H2;const o=oc.getContext('2d');
  o.fillStyle='#fff';o.font='italic 64px "IM Fell English SC", Georgia, serif';o.textAlign='center';o.textBaseline='middle';o.fillText('Boo!',W2/2,H2/2+4);
  const px=o.getImageData(0,0,W2,H2).data,pts=[];
  for(let yy=0;yy<H2;yy+=2)for(let xx=0;xx<W2;xx+=2)if(px[(yy*W2+xx)*4+3]>128&&Math.random()<.75)pts.push({x:x-W2/2+xx,y:y-H2/2+yy,ox:0,oy:0,r:1.5+Math.random()*1.1,d:.4+Math.random()*1.4,p:Math.random()*6.28,vx:(Math.random()-.5)*16,vy:-(8+Math.random()*18)});
  boo={t:0,pts,x,y};
}
function drawBoo(dt){
  boo.t+=dt;const t=boo.t;if(t>3.4){boo=null;return}
  gx.save();
  for(const q of boo.pts){
    const k=Math.max(0,t-q.d*.5);                     // each wisp starts drifting a little later
    q.oy+=dt*q.vy*k*1.4;q.ox+=dt*(q.vx*k+Math.sin(t*1.8+q.p+q.y*.06)*(3+k*8));
    const a=Math.max(0,1-Math.max(0,t-.6-q.d*.5)/1.3)/(1+k*1.8),r=q.r*(1+k*1.5);if(a<=.01)continue;
    const g=gx.createRadialGradient(q.x+q.ox,q.y+q.oy,0,q.x+q.ox,q.y+q.oy,r*2.2);
    g.addColorStop(0,`rgba(232,222,255,${.5*a})`);g.addColorStop(1,'rgba(200,180,255,0)');gx.fillStyle=g;
    gx.beginPath();gx.arc(q.x+q.ox,q.y+q.oy,r*2.2,0,7);gx.fill();
  }
  gx.restore();
}
const gBodyImg=img('img/ghost_body.png'),gBc=document.getElementById('gBody'),gb=gBc.getContext('2d');
function drawSheet(t){
  if(!ready(gBodyImg))return;const W2=324,H2=312,y0=H2*.5;
  gb.clearRect(0,0,W2,H2);gb.drawImage(gBodyImg,0,0,W2,y0,0,0,W2,y0);
  for(let y=y0;y<H2;y+=2){
    const k=((y-y0)/(H2-y0))**1.6;                            // more movement toward the hem
    const off=k*(9*Math.sin(t*3.2-y*.045)+4*Math.sin(t*5.1-y*.09+1.3));
    const st=1+k*.04*Math.sin(t*2.6-y*.03);                     // slight billow
    gb.drawImage(gBodyImg,0,y,W2,2,off-(st-1)*W2/2,y,W2*st,2.2);
  }
}
// mouth: closed "B" -> round "oo", as if saying Boo
function drawMouth(t){
  let o;
  if(t<.3)o=0;else if(t<.42)o=easeOut((t-.3)/.12)*1.1;else if(t<.55)o=1.1-.1*((t-.42)/.13);
  else if(t<1.05)o=1+.06*Math.sin((t-.55)*14);else o=Math.max(.55,1-(t-1.05)*1.2);
  const cx=152.4,cy=93,w=4+5.2*o,h=.9+11.5*o;
  gb.save();
  // soft puckered shading around the lips
  let g=gb.createRadialGradient(cx,cy,0,cx,cy,w*2.2+4);g.addColorStop(0,'rgba(60,80,120,.35)');g.addColorStop(1,'rgba(60,80,120,0)');
  gb.fillStyle=g;gb.beginPath();gb.ellipse(cx,cy,w*1.9+4,h*1.5+4,0,0,7);gb.fill();
  if(o<.05){gb.strokeStyle='#3a1a34';gb.lineWidth=1.8;gb.lineCap='round';gb.beginPath();gb.moveTo(cx-5,cy);gb.quadraticCurveTo(cx,cy+1.2,cx+5,cy);gb.stroke()}
  else{gb.fillStyle='#26101f';gb.beginPath();gb.ellipse(cx,cy,w,h,0,0,7);gb.fill();
    g=gb.createRadialGradient(cx,cy+h*.55,0,cx,cy+h*.55,w*1.1);g.addColorStop(0,'rgba(170,60,90,.95)');g.addColorStop(1,'rgba(120,40,62,0)');
    gb.fillStyle=g;gb.beginPath();gb.ellipse(cx,cy,w*.92,h*.94,0,0,7);gb.fill();
    gb.strokeStyle='rgba(255,255,255,.35)';gb.lineWidth=1;gb.beginPath();gb.ellipse(cx,cy,w+.6,h+.6,0,3.6,4.4);gb.stroke()}
  gb.restore();
}
/* ---------- the big pumpkin in the witch hat ---------- */
const bpC=document.getElementById('bpC'),bp=bpC.getContext('2d'),faceGlow=document.getElementById('faceGlow');
const EYE=[[197.5,163.5],[270,166.5]],CHEEK=[[180,177],[281,183]],BUCKLE=[218,80];
let bk={hop:-1,startle:-1,blush:9,wink:-1,winkEye:0,nextWink:5+Math.random()*6,glint:-1,nextGlint:3,eyeO:0,look:[0,0]};
let wandTip=null,bpDrawn=true;
function bpFrame(dt,t){
  bk.hop>=0&&(bk.hop+=dt);bk.startle>=0&&(bk.startle+=dt);bk.blush+=dt;bk.wink>=0&&(bk.wink+=dt);bk.glint>=0&&(bk.glint+=dt);
  if(bk.hop>=0&&bk.hop>1.2)bk.hop=-1;if(bk.startle>=0&&bk.startle>1.6)bk.startle=-1;
  // eyes: open while the wand works, wide on Boo, an occasional wink
  let target=0,look=[0,0];
  const wandOn=wand&&wand.t<2.45,boo=bk.startle>=0&&bk.startle<1.5;
  if(boo){target=1.25;look=[2.6,1.2]}
  else if(wandOn&&wandTip){target=1;const ex=(EYE[0][0]+EYE[1][0])/2+90,ey=EYE[0][1];const vx=wandTip[0]-ex,vy=wandTip[1]-ey,l=Math.hypot(vx,vy)||1;look=[vx/l*2.6,vy/l*2.4]}
  if(t>bk.nextWink&&bk.wink<0&&!wandOn&&!boo){bk.wink=0;bk.winkEye=Math.random()<.5?0:1;bk.nextWink=t+7+Math.random()*9}
  let wo=0;if(bk.wink>=0){const u=bk.wink;wo=u<.12?u/.12:u<.55?1:u<.7?1-(u-.55)/.15:0;if(u>.7)bk.wink=-1}
  bk.eyeO+=(target-bk.eyeO)*Math.min(1,dt*14);bk.look[0]+=(look[0]-bk.look[0])*Math.min(1,dt*10);bk.look[1]+=(look[1]-bk.look[1])*Math.min(1,dt*10);
  if(t>bk.nextGlint&&bk.glint<0){bk.glint=0;bk.nextGlint=t+5+Math.random()*5}
  // ---- draw ----
  const bl=bk.blush<1.4?.55*Math.sin(Math.PI*Math.min(1,bk.blush/1.4)):0;
  const need=bl>.01||bk.eyeO>=.03||wo>=.03||bk.glint>=0;      // anything to show this frame?
  if(!need&&!bpDrawn)return;                                   // eyes closed and already wiped: leave it alone
  bpDrawn=need;
  bp.setTransform(2,0,0,2,0,0);bp.clearRect(0,0,360,260);
  // blush
  if(bl>.01)for(const [x,y] of CHEEK){const g=bp.createRadialGradient(x,y,0,x,y,17);g.addColorStop(0,`rgba(255,70,90,${bl})`);g.addColorStop(1,'rgba(255,70,90,0)');bp.fillStyle=g;bp.beginPath();bp.arc(x,y,17,0,7);bp.fill()}
  // eyes: dark and glossy with sparkles
  for(let i=0;i<2;i++){const o=Math.max(bk.eyeO,i===bk.winkEye?wo:0);if(o<.03)continue;
    const [x,y]=EYE[i],lk=bk.eyeO>wo?bk.look:[0,0],k=Math.min(1,o);
    let g=bp.createRadialGradient(x,y,0,x,y,17);g.addColorStop(0,`rgba(232,114,33,${k})`);g.addColorStop(.72,`rgba(230,112,32,${.95*k})`);g.addColorStop(1,'rgba(230,112,32,0)');
    bp.fillStyle=g;bp.beginPath();bp.ellipse(x,y,17,13,0,0,7);bp.fill();                        // cover the closed-eye line
    const rx=Math.max(.2,10.5*Math.min(1.12,o)),ry=Math.max(.2,12.5*o),cy=y-1;
    bp.fillStyle='#2b0f08';bp.beginPath();bp.ellipse(x,cy,rx,ry,0,0,7);bp.fill();
    bp.save();bp.beginPath();bp.ellipse(x,cy,rx,ry,0,0,7);bp.clip();
    bp.fillStyle='#140604';bp.beginPath();bp.ellipse(x+lk[0],cy+lk[1],rx*.62,ry*.62,0,0,7);bp.fill();
    bp.fillStyle='#fff';bp.beginPath();bp.arc(x-3.3+lk[0]*.6,cy-5.6*k+lk[1]*.6,3.4*k,0,7);bp.fill();
    bp.beginPath();bp.arc(x+3+lk[0]*.6,cy+2.3*k+lk[1]*.6,1.5*k,0,7);bp.fill();
    bp.restore();
  }
  // buckle glint (the hat itself stays painted in the picture)
  if(bk.glint>=0){const u=bk.glint/.6;if(u>=1)bk.glint=-1;else{const r=9*Math.sin(Math.PI*u),[gx2,gy2]=BUCKLE;
    bp.globalCompositeOperation='lighter';const gg=bp.createRadialGradient(gx2,gy2,0,gx2,gy2,r*1.6);gg.addColorStop(0,'rgba(255,250,210,.9)');gg.addColorStop(1,'rgba(255,220,120,0)');bp.fillStyle=gg;bp.beginPath();bp.arc(gx2,gy2,r*1.6,0,7);bp.fill();
    bp.fillStyle='rgba(255,255,235,.95)';starPath(bp,gx2,gy2,r);bp.globalCompositeOperation='source-over'}}
}
document.getElementById('bigPkHit').addEventListener('click',()=>{if(bk.hop<0&&bk.startle<0){bk.hop=0;bk.blush=0;if(bk.wink<0){bk.wink=0;bk.winkEye=Math.random()<.5?0:1}}});

/* ---------- the cat: startled by the Boo, then back to sleep ---------- */
const catImg=img('img/cat.png'),catC=document.getElementById('catC'),cx2=catC.getContext('2d');
let cat=null,catDrawn=false,catIdle=0;
// iPhones can wipe a still canvas from memory (e.g. around an update reload), so the sleeping cat is re-drawn now and then
addEventListener('pageshow',()=>{catDrawn=false});document.addEventListener('visibilitychange',()=>{if(!document.hidden)catDrawn=false});
function drawCat(eye,look){
  cx2.setTransform(2,0,0,2,0,0);cx2.clearRect(0,0,264,108);
  if(ready(catImg))cx2.drawImage(catImg,0,0,264,108);
  if(eye<=.02)return;
  for(const [ex,ey] of [[54.3,74.8],[88.2,74]]){
    cx2.save();cx2.translate(ex,ey);
    const r=7.4,ry=r*eye;                                   // big round eyes
    cx2.fillStyle='#160a0a';cx2.beginPath();cx2.ellipse(0,0,r+1.3,ry+1.3,0,0,7);cx2.fill();
    cx2.save();cx2.beginPath();cx2.ellipse(0,0,r,ry,0,0,7);cx2.clip();
    const g=cx2.createRadialGradient(0,2,1,0,0,r);g.addColorStop(0,'#c8f08a');g.addColorStop(.7,'#8cc850');g.addColorStop(1,'#4f8a2a');
    cx2.fillStyle=g;cx2.fillRect(-r,-r,2*r,2*r);
    cx2.fillStyle='#120a10';cx2.beginPath();cx2.arc(look,.6,5.2,0,7);cx2.fill();          // large round pupil
    cx2.fillStyle='#fff';cx2.beginPath();cx2.arc(look-2.3,-2.4,2.3,0,7);cx2.fill();        // sparkles
    cx2.beginPath();cx2.arc(look+2,2,1,0,7);cx2.fill();
    cx2.restore();cx2.restore();
  }
}
function catFrame(dt){
  if(!cat){catIdle+=dt;if((!catDrawn||catIdle>2)&&ready(catImg)){drawCat(0,0);catDrawn=true;catIdle=0}return}
  cat.t+=dt;const t=cat.t;
  if(t>2.4){cat=null;catC.style.transform='';drawCat(0,0);return}
  let dy=0,sx=1,sy=1,rot=0;
  if(t<.14){const u=easeOut(t/.14);dy=-16*u;sy=1+.08*u;sx=1-.04*u}
  else if(t<.26){const u=(t-.14)/.12;dy=-16*(1-u*u);sy=1.08-.08*u;sx=.96+.04*u}
  else if(t<.4){const u=(t-.26)/.14,k=Math.sin(u*Math.PI);sy=1-.07*k;sx=1+.05*k}
  if(t>.26&&t<.7)rot=1.6*Math.sin(t*48)*(1-(t-.26)/.44);          // a little shiver
  const eye=t<.06?t/.06*1.15:t<1.85?1.15-.15*Math.min(1,(t-.06)/.2):Math.max(0,1-(t-1.85)/.45);
  const L0=cat.look,look=t<1.5?L0:L0*(1-(t-1.5)/.35);
  catC.style.transform=`translate(0,${dy.toFixed(2)}px) rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
  drawCat(eye,L0<0?Math.max(L0,look):look);
}
document.getElementById('catHit').addEventListener('click',()=>{if(!cat)cat={t:0,look:0}});
function ghostFrame(dt){
  if(!ghost)return;ghost.t+=dt;const t=ghost.t;
  const B=1;let sc,op,dy;
  if(t<.32){const u=t/.32;dy=60*(1-easeBack(u));sc=B*(.85+.15*u);op=Math.min(1,u*2.5)}          // pops up from behind the books
  else if(t<1.15){dy=-4*Math.sin((t-.32)*4);sc=B;op=1}
  else if(t<1.5){const u=(t-1.15)/.35;dy=-6*u;sc=B*(1+.12*u);op=1-u}
  else{gEl.style.opacity=0;ghost=null;return}
  if(!ghost.booed&&t>=.4){ghost.booed=true;startBoo(ghost.x+2,ghost.y-218)}
  if(!ghost.cat&&t>=.52){ghost.cat=true;cat={t:0,look:-1.8};bk.startle=0;bk.blush=0}      // the word appears as her mouth opens
  const wob=Math.sin(t*4.5)*3;
  gEl.style.opacity=op.toFixed(3);drawSheet(t);drawMouth(t);
  gEl.style.transform=`translate(${(ghost.x-105).toFixed(1)}px,${(ghost.y-203+dy).toFixed(1)}px) rotate(${wob.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
  const hb=`scale(${(1+.12*Math.max(0,Math.sin(t*9))).toFixed(3)})`;gHeart.style.transform=hb;gHeartGlow.style.transform=hb;
  const cp=.5+.5*Math.sin(t*5);   // colour pulse: soft pink -> bright rose
  gHeart.style.filter=`brightness(${(.85+.5*cp).toFixed(2)}) saturate(${(.8+.7*cp).toFixed(2)}) hue-rotate(${(-12*cp).toFixed(1)}deg)`;
  gHeartGlow.style.opacity=(.4+.6*cp).toFixed(2);
}

/* ---------- real sunrise & sunset (Cluj-Napoca), SunCalc-style maths ---------- */
const LAT=46.77,LON=23.59;
function sunTimes(date){
  const rad=Math.PI/180,dayMs=864e5,J1970=2440588,J2000=2451545,J0=.0009,e=rad*23.4397;
  const noon=new Date(date.getFullYear(),date.getMonth(),date.getDate(),12);
  const d=noon/dayMs-.5+J1970-J2000,lw=rad*-LON,phi=rad*LAT;
  const n=Math.round(d-J0-lw/(2*Math.PI)),ds=J0+lw/(2*Math.PI)+n;
  const M=rad*(357.5291+.98560028*ds),C=rad*(1.9148*Math.sin(M)+.02*Math.sin(2*M)+.0003*Math.sin(3*M));
  const L=M+C+rad*102.9372+Math.PI,dec=Math.asin(Math.sin(L)*Math.sin(e));
  const Jnoon=J2000+ds+.0053*Math.sin(M)-.0069*Math.sin(2*L);
  const w=Math.acos((Math.sin(-.833*rad)-Math.sin(phi)*Math.sin(dec))/(Math.cos(phi)*Math.cos(dec)));
  const Jset=J2000+J0+(w+lw)/(2*Math.PI)+n+.0053*Math.sin(M)-.0069*Math.sin(2*L),Jrise=Jnoon-(Jset-Jnoon);
  const hrs=j=>{const t=new Date((j+.5-J1970)*dayMs);return t.getHours()+t.getMinutes()/60+t.getSeconds()/3600};
  return [hrs(Jrise),hrs(Jset)];
}
let sunKey='',RISE=6.5,SET=18.5;
// maps the real time of day onto the scene's 6:30-sunrise / 18:30-sunset timeline
function toScene(h){
  const now=new Date(),k=now.toDateString();
  if(k!==sunKey){sunKey=k;[RISE,SET]=sunTimes(now)}
  if(h>=RISE&&h<=SET)return 6.5+(h-RISE)/(SET-RISE)*12;
  const since=(h-SET+24)%24;return (18.5+since/(24-(SET-RISE))*12)%24;
}
window.__sun=()=>[RISE,SET];

/* ---------- clock ---------- */
let mode='live',demoH=17.5,last=performance.now()/1000;
function setMode(m){const was=mode;mode=m;scrubbing=false;if(m==='demo'&&was!=='demo'){const d=new Date();demoH=d.getHours()+d.getMinutes()/60;simMs=d.getTime()}}
// the scene's own moment (ms): real time, or running on with the wand's fast day — it picks the forecast hour
let simMs=Date.now();
let scrubbing=false;
window.__preview=(h,freeze=true)=>{mode='demo';demoH=h;scrubbing=freeze;const d=new Date();d.setHours(h|0,Math.round(h%1*60),0,0);simMs=d.getTime()}; // for screenshots only
window.__weather=v=>{if(v)for(let k=0;k<6;k++)wxV[k]=wxT[k]=v[k];return wxV.slice()};   // tests: force a look (until the forecast moves on)
const DEMO_SPEED=24/60; // a full day in 1 minute
// the wand's fast day (running or paused) survives a trip to another page, even when Safari reloads Home on the way back
const DAY_KEY='home.fastDay';
try{const s=JSON.parse(sessionStorage.getItem(DAY_KEY)||'null');sessionStorage.removeItem(DAY_KEY);
  if(s&&s.c){mode='demo';demoH=s.h;simMs=s.m;scrubbing=s.p;wandCycle=true;cycleLeft=s.l}}catch(e){}
const saveDay=()=>{try{if(wandCycle&&mode==='demo')sessionStorage.setItem(DAY_KEY,JSON.stringify({c:1,h:demoH,m:simMs,p:scrubbing,l:cycleLeft}));else sessionStorage.removeItem(DAY_KEY)}catch(e){}};
addEventListener('pagehide',saveDay);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveDay()});

let lastFrame=0,raf=0,lastSkyTop='';
function frame(){
  lastFrame=Date.now();
  try{draw()}catch(e){console.error(e)}
  raf=requestAnimationFrame(frame);
}
const SKY60=/sky60/.test(location.hash);let skyAcc=0,skyNow=true,skyDrawnGen=-1,flyDt=0,birdCol='';
const flyB=band('skyFly',0,'top',W,H),flyR=[];castleB.cv.before(flyB.cv);   // flyers' canvas: above the sky, below the castle
function drawFlyers(c,t,P,rects){
  for(const f of fly){if(f.k==='b')drawBird(c,f,t,birdCol);else if(f.k==='s')drawSanta(c,f,t);else drawDragon(c,f,t,flyDt,P);
    if(rects){if(f.k==='s'){const r=150*f.s+10;rects.push([f.x-r,f.y-30*f.s-12,2*r,46*f.s+24]);continue}   // sleigh, team and sparkle trail: long and low
      const r=f.k==='b'?12*f.s+5:66*f.s+10;rects.push([f.x-r,f.y-r,2*r,2*r])}}   // the area each one may cover (wings, bob)
  drawFireworks(c,t,rects);
}
function draw(){
  const t=performance.now()/1000,dt=Math.max(0,Math.min(.1,t-last));last=t;
  let h;
  if(mode==='live'){const d=new Date();h=d.getHours()+d.getMinutes()/60+d.getSeconds()/3600;simMs=d.getTime()}
  else{const run=!scrubbing;if(run){demoH=(demoH+dt*DEMO_SPEED)%24;simMs+=dt*DEMO_SPEED*3600e3}h=demoH;
    if(wandCycle&&run){cycleLeft-=dt*DEMO_SPEED;if(cycleLeft<=0){wandCycle=false;setMode('live')}}}
  wandFrame(dt);
  const vh=toScene(h);
  const alt=Math.sin(2*Math.PI*(vh-6.5)/24); // sun altitude, -1..1
  const day=ss(-.05,.15,alt),night=1-ss(-.2,.02,alt),warm=1-ss(.08,.45,Math.abs(alt));lastAlt=alt;
  // weather: the forecast at the scene's moment, eased so changes are never sudden
  if(typeof Weather!=='undefined'){if(wxDemo===-2)Weather.at(simMs,wxT);else Weather.sample(wxDemo>=0?wxDemo:Math.floor(t/8)%7,wxT)}
  {const e=Math.min(1,dt/1.2);for(let k=0;k<6;k++)wxV[k]+=(wxT[k]-wxV[k])*e}
  const P0=pal(vh),P=wxPal(P0,day,night),skyTop=rgb(P[0]);if(skyTop!==lastSkyTop){lastSkyTop=skyTop;document.documentElement.style.setProperty('--skyTop',skyTop)}
  const c=sx;
  // F4 (owner's OK, Dec 2026): the sky canvas (sky, stars, sun, moon, clouds, far mountains) is redrawn 30 times a
  // second while only slow things move there; every frame while birds or the dragon fly, lightning flashes, the day
  // runs fast, or the wand works. Movement uses the real time passed, so nothing moves slower. #sky60 in the address
  // keeps it at every frame, to compare.
  // flyers (behind castle for depth): move every frame
  if(t>nextSpawn&&fly.length<9)spawn(night,day,t);
  for(const f of fly){f.x+=(f.k==='d'?(f.v>0?f.sp:-f.sp):f.v)*dt}
  fwStep(t,dt,night);
  for(let i=fly.length-1;i>=0;i--)if(fly[i].x<-140||fly[i].x>W+140)fly.splice(i,1);
  flyDt=dt;birdCol=rgb(mix([40,30,60],[20,10,35],warm));
  skyAcc+=dt;
  // a dragon breathing fire (or about to): its fire is additive, so the flyers go on the sky canvas, at every frame
  const fire=fly.some(f=>f.k==='d'&&(f.ft>0||f.fire>0&&Math.abs((f.v>0?f.x/W:1-f.x/W)-f.fire)<.07));
  const skyFast=SKY60||fire||wxBolt>=0||(mode!=='live'&&!scrubbing)||(wand&&wand.t<2.45);
  skyNow=skyFast||skyAcc>=.029||skyGen!==skyDrawnGen;
  if(skyNow){const sdt=skyAcc;skyAcc=0;skyDrawnGen=skyGen;
    // sky
    const s0=rgb(P[0]),s1=rgb(P[1]);
    useLayer(c,skyL,s0+s1,x=>{const q=x.createLinearGradient(0,0,0,330);q.addColorStop(0,s0);q.addColorStop(1,s1);x.fillStyle=q;x.fillRect(0,-SKYX,W,H+SKYX)});
    let g;
    // stars
    if(night>0){for(const b of STARB)b.length=0;
      for(const s of stars){const a=night*(.45+.55*Math.sin(t*s.s+s.p));if(a<=0)continue;
        const q=Math.round((s.g?a:a*.85)*STQ);if(q>0)STARB[(s.g?STQ+1:0)+q].push(s)}
      for(let i=0;i<STARB.length;i++){const B=STARB[i];if(!B.length)continue;
        c.fillStyle=STARC[i];c.beginPath();
        for(const s of B)if(s.g){const r=s.r*2.6;c.moveTo(s.x,s.y-r);c.lineTo(s.x+r*.25,s.y);c.lineTo(s.x,s.y+r);c.lineTo(s.x-r*.25,s.y);c.closePath();c.moveTo(s.x-r,s.y);c.lineTo(s.x,s.y+r*.25);c.lineTo(s.x+r,s.y);c.lineTo(s.x,s.y-r*.25);c.closePath()}
          else c.rect(s.x,s.y,s.r,s.r);
        c.fill()}}
    // sun & moon on an arc; x 200→880, peak above the castle
    const sp=(vh-6.5)/12,mp=((vh+5.5)%24)/12;
    if(sp>-.1&&sp<1.1)drawSun(c,200+680*sp,320-248*Math.sin(Math.PI*clamp(sp,-.1,1.1)),ss(-.08,.02,alt),warm,t);
    if(mp>-.1&&mp<1.1)drawMoon(c,200+680*mp,320-234*Math.sin(Math.PI*clamp(mp,-.1,1.1)),ss(-.02,.12,-alt)*.98+.02*0,P0);
    // clouds
    // (weather: grey days turn them grey and bring in more; the first six are the scene's own clouds)
    const A=wxV[0],cc=mix(mix(mix([255,255,255],[255,180,170],warm),[90,60,130],night),mix(mix([172,176,190],[54,48,76],night),mix([104,104,120],[34,30,52],night),wxV[5]),Math.min(1,wxV[1]*1.3));
    const ca=Math.min(1,(.5-.3*night)*(1+.6*ss(.5,1,A)));
    const cp=wxTint(wxCloudP,cc);
    for(let i=0;i<clouds.length;i++){const cl=clouds[i];cl.x+=cl.v*sdt*(1+.8*wxV[5]);if(cl.x>W+160)cl.x=-160;
      const f=i<6?.6+.4*Math.min(1,A/.3):clamp((A-.32-(i-6)*.06)/.15);if(f<=0)continue;
      c.globalAlpha=ca*f;for(const [dx,dy,r] of cl.p)c.drawImage(cp,cl.x+dx-r,cl.y+dy-r,2*r,2*r)}
    c.globalAlpha=1;
    // a full cloud deck: veils the sun, moon and stars (they keep moving underneath)
    const deck=ss(.55,1,A)*(.6+.3*wxV[1]);
    if(deck>.01){g=c.createLinearGradient(0,-SKYX,0,320);g.addColorStop(0,rgb(cc,deck));g.addColorStop(1,rgb(cc,deck*.45));c.fillStyle=g;c.fillRect(0,-SKYX,W,330+SKYX)}
    wxLightning(c,t,sdt);
    // far mountains + haze
    const fr=rgb(P[2]),h0=rgb(P[6],0),h1=rgb(P[6],.45);
    useLayer(c,farL,fr+h0+h1,x=>{smoothRidge(x,far,H);x.fillStyle=fr;x.fill();
      const q=x.createLinearGradient(0,170,0,330);q.addColorStop(0,h0);q.addColorStop(1,h1);x.fillStyle=q;x.fillRect(0,170,W,H)});
    wxFogBanks(c,true,t,sdt);
    if(fire)drawFlyers(c,t,P);   // a dragon breathing fire: the flyers are drawn here, where its fire adds light to the sky and mountains
  }
  // flyers (behind castle for depth): on their own canvas at every frame, unless a dragon breathes fire (moved above)
  const fb=fitBand(flyB),fq=flyB.ctx;
  if(fb)flyR.length=0;
  for(const r of flyR)fq.clearRect(r[0],r[1],r[2],r[3]);flyR.length=0;   // wipe only where flyers were last frame
  if(!fire)drawFlyers(fq,t,P,flyR);
  // castle and hills
  if(ready(cShape))drawCastleImg(castleB.ctx,P,day,night,warm,t);
  else{fitBand(castleB);wipe(castleB);castleLit=true;drawCastle(castleB.ctx,P,day*(.5+.5*warm)+.15,night,t)}   // until the picture loads: the drawn castle, every frame
  drawHills(hillB.ctx,P,t,day);
  // front weather: mist and fog on one canvas, rain and snow on another; each drawn while there is any, wiped once when it ends
  const mNeed=wxV[4]>.01;
  if(fitBand(frontB)||mNeed||frontB.on){const fc=frontB.ctx;wipe(frontB);frontB.on=mNeed;
    if(mNeed){const g=fc.createLinearGradient(0,60,0,290);g.addColorStop(0,rgb(wxFogC,.1*wxV[4]));g.addColorStop(1,rgb(wxFogC,.5*wxV[4]));fc.fillStyle=g;fc.fillRect(0,60,W,H-60);   // mist in front of the castle too
      wxFogBanks(fc,false,t,dt)}}
  const rNeed=Math.round(wxDrops.length*wxV[2])>0||Math.round(wxFlakes.length*Math.sqrt(wxV[3]))>0;
  if(fitBand(fallB)||rNeed||fallB.on){wipe(fallB);fallB.on=rNeed;if(rNeed)wxFall(fallB.ctx,dt,night)}
  // candle
  const auto=alt<.06?1:0;
  if(auto!==autoPrev){override=null;pkOverride=null;autoPrev=auto} // a manual choice lasts until the next sunset or sunrise
  want=override===null?auto:override;
  pkWant=pkOverride===null?auto:pkOverride;
  pkLit=pkWant?Math.min(1,pkLit+dt*.8):Math.max(0,pkLit-dt*1.4);
  if(want&&lit<1)lit=Math.min(1,lit+dt*.9);
  if(!want&&lit>0){lit=Math.max(0,lit-dt*1.6);if(lit===0)for(let i=0;i<10;i++)smoke.push({x:WICK.x+(Math.random()-.5)*3,y:WICK.y-4-i*6,r:3+i*.6,a:.9-i*.05,p:Math.random()*6})}
  const fk=drawFlame(t,dt);setOp(glow,lit*fk);setOp(faceGlow,lit*fk*.55);bpFrame(dt,t);
  // jack-o'-lantern: its own candle, lit together with the big one, flickering on its own rhythm
  const fl=clamp(noise(t*3.1+11)*.6+noise(t*5.3+3)*.4+.5),pulse=.5+.5*Math.sin(t*.9)*Math.sin(t*.31+1);
  setOp(pkLight,pkLit*(.62+.25*pulse+.13*fl));setOp(pkGlow,pkLit*(.12+.38*pulse)*(.85+.15*fl));
  // night only: each light that is out gently dims its side of the cards below (written only when it changes)
  const dl=(DIM*night*(1-lit)).toFixed(3),dr=(DIM*night*(1-pkLit)).toFixed(3);
  if(dl!==dimLv){dimLv=dl;dimL.style.opacity=dimSL.style.opacity=dl}if(dr!==dimRv){dimRv=dr;dimR.style.opacity=dimSR.style.opacity=dr}
  // the wand's crystal: a faint glow by day, stronger at night, brightest with the candle and pumpkin out
  setOp(wGlowEl,.14*(1-night)+night*(.5+.5*(1-(lit+pkLit)/2)));
}
// keep the loop alive when the page is reopened, restored or woken
// same size: no re-fit, but the cached sky layers are still repainted (iOS may have wiped them while away)
function kick(){if(document.hidden)return;if(Date.now()-lastFrame>700){last=performance.now()/1000;if(!fit())skyGen++;cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)}}
addEventListener('pageshow',kick);addEventListener('focus',kick);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)kick()});
setInterval(kick,1000);
document.getElementById('pumpkinHit').addEventListener('click',()=>{const v=pkWant?0:1;pkOverride=(v===autoPrev)?null:v});
document.getElementById('candleHit').addEventListener('click',()=>{const v=want?0:1;override=(v===autoPrev)?null:v});
raf=requestAnimationFrame(frame);


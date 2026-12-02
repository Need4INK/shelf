/* Home: real weather for the scene (Cluj-Napoca), from the free Open-Meteo forecast.
   Only data here — no drawing. scene.js asks Weather.at(ms) for the weather at the scene's own time.
   Forecast hours come as unix timestamps, so no time-zone or summer-time maths is needed. */
const Weather=(()=>{
  const URL='https://api.open-meteo.com/v1/forecast?latitude=46.77&longitude=23.59'
    +'&hourly=weather_code,cloud_cover,precipitation,rain,snowfall&timezone=Europe%2FBucharest'
    +'&timeformat=unixtime&past_days=1&forecast_days=2';
  const KEY='weather.cache',FRESH=3600e3,MAX_AGE=36*3600e3,REFRESH=3*3600e3;
  const NAMES=['clear','partly','overcast','rain','snow','fog','storm'];
  // what the scene draws: [cloud cover, gloom, rain, snow, fog, storm], all 0..1
  const DEFAULT=[.3,0,0,0,0,0];          // a gentle partly-cloudy day = the scene as it always looked
  let hours=[],loadedAt=0,busy=false,tried=0;   // hours: {t, s (scenario), v (visual numbers)}

  // Open-Meteo weather code -> one of the seven scenarios
  function classify(code,cc){
    if(code>=95)return 6;                                  // thunderstorm (with or without hail)
    if(code>=71&&code<=77||code===85||code===86)return 4;  // snow, snow grains, snow showers
    if(code>=51&&code<=67||code>=80&&code<=82)return 3;    // drizzle, freezing drizzle/rain, rain, showers
    if(code===45||code===48)return 5;                      // fog, rime fog
    if(code===3)return 2;
    if(code===2||code===1&&cc>.6)return 1;
    return cc>.6?1:0;
  }
  function visual(s,code,cc,rain,snow){
    const ri=rain>0?clamp(.15+.85*Math.sqrt(rain/6)):.25;   // mm/h -> 0..1
    const si=snow>0?clamp(.2+.8*Math.sqrt(snow/2)):.3;      // cm/h -> 0..1
    switch(s){
      case 0:return [.05+.25*Math.min(cc,1),0,0,0,0,0];
      case 1:return [.35+.25*cc,.05,0,0,0,0];
      case 2:return [.85+.15*cc,.45,0,0,.08,0];
      case 3:return [.8+.2*cc,.45+.2*ri,ri,0,.15,0];
      case 4:return [.8+.2*cc,.35,0,si,.12,0];
      case 5:return [.3+.4*cc,.25,0,0,code===48?.9:.75,0];
      default:return [1,.8,Math.max(.65,ri),0,.2,1];
    }
  }
  const clamp=v=>Math.max(0,Math.min(1,v));

  function normalise(d){
    const h=d&&d.hourly;if(!h||!Array.isArray(h.time))return [];
    const out=[];
    for(let i=0;i<h.time.length;i++){
      const code=+h.weather_code[i];if(!isFinite(code))continue;
      const cc=clamp((+h.cloud_cover[i]||0)/100),pr=+h.precipitation[i]||0;
      const rain=Math.max(+h.rain[i]||0,code<70||code>=80&&code<=82||code>=95?pr:0),snow=+h.snowfall[i]||0;
      const s=classify(code,cc);
      out.push({t:h.time[i]*1000,s,v:visual(s,code,cc,rain,snow)});
    }
    return out;
  }
  function use(list,at){hours=list;loadedAt=at}
  function fromCache(maxAge){
    try{const c=JSON.parse(localStorage.getItem(KEY)||'null');
      if(c&&Date.now()-c.at<maxAge&&c.hours&&c.hours.length){use(c.hours,c.at);return true}}catch(e){}
    return false;
  }
  function load(){
    if(busy)return;
    if(fromCache(FRESH))return;            // opened again within the hour: no new request
    if(Date.now()-tried<600e3)return;tried=Date.now();busy=true;
    const ctl=window.AbortController?new AbortController():null,timer=setTimeout(()=>ctl&&ctl.abort(),10000);
    fetch(URL,ctl?{signal:ctl.signal}:{}).then(r=>r.ok?r.json():Promise.reject(r.status)).then(d=>{
      const list=normalise(d);if(!list.length)throw 0;
      use(list,Date.now());
      try{localStorage.setItem(KEY,JSON.stringify({at:loadedAt,hours:list}))}catch(e){}
    }).catch(()=>{if(!hours.length)fromCache(MAX_AGE)})   // offline: last forecast if not too old, else the default
      .finally(()=>{clearTimeout(timer);busy=false});
  }

  // the weather at a moment (ms): blended between the two forecast hours around it.
  // Before the first / after the last hour it keeps that hour's weather. Writes into `out` (no garbage per frame).
  let idx=0;
  function at(ms,out){
    if(!hours.length){for(let k=0;k<6;k++)out[k]=DEFAULT[k];return -1}
    const n=hours.length;
    if(idx>=n||hours[idx].t>ms)idx=0;
    while(idx<n-1&&hours[idx+1].t<=ms)idx++;
    const a=hours[idx],b=hours[Math.min(n-1,idx+1)];
    let u=b.t>a.t?(ms-a.t)/(b.t-a.t):0;u=clamp(u);if(ms<a.t)u=0;
    u=u*u*(3-2*u);
    for(let k=0;k<6;k++)out[k]=a.v[k]+(b.v[k]-a.v[k])*u;
    return u<.5?a.s:b.s;
  }

  setTimeout(load,1200);   // after the scene is up
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-loadedAt>REFRESH)load()});   // reopened much later
  // a typical hour of each scenario (for the hidden demo: index.html#weather)
  const SAMPLE=[[0,.05,0,0],[2,.45,0,0],[3,1,0,0],[63,.95,3,0],[73,.95,0,1.2],[45,.6,0,0],[95,1,8,0]];
  function sample(i,out){const [c,cc,r,s]=SAMPLE[i],v=visual(i,c,cc,r,s);for(let k=0;k<6;k++)out[k]=v[k];return i}
  return {load,at,sample,classify,normalise,NAMES,get hours(){return hours}};
})();

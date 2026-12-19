/* Hidden test panel for Home. Loads only when the address ends in #test (index.html head script).
   Effects sign up with ONE line each, next to their own code, so a new effect shows up here by itself:
     self.TestPanel&&TestPanel.add('Group',{Label:()=>{...},...},()=>{...undo, for Reset...});
   A button whose function returns true/false shows on/off; other buttons stay lit as the group's last pick.
   Without #test, TestPanel doesn't exist and those lines do nothing. */
(function(){
  const groups=[],tail=[];let root=null,body=null;   // tail: the panel's own buttons, shown last
  const TP=self.TestPanel={
    add(name,buttons,reset){groups.push({name,buttons,reset,on:{}});render()},
    reset(){for(const g of groups){g.on={};try{g.reset&&g.reset()}catch(e){console.error(e)}}render()}
  };
  const go=h=>{location.hash=h;location.reload()};   // perf.js loads only when the page opens
  const own=(name,buttons)=>tail.push({name,buttons,on:{}});
  own('Intro',{'Replay intro':()=>{try{sessionStorage.removeItem('intro.shown')}catch(e){}location.reload()}});
  own('Perf (30 s, Safari, Low Power off)',{
    now:()=>go('perf'),night:()=>go('perf-night'),'day storm 60':()=>go('perf-day-storm-60'),
    library:()=>{location.href='library.html#perf'}});

  function render(){
    if(!body)return;body.textContent='';
    for(const g of groups.concat(tail)){
      const h=document.createElement('div');h.className='tpH';h.textContent=g.name;body.append(h);
      const row=document.createElement('div');row.className='tpR';body.append(row);
      for(const [label,fn] of Object.entries(g.buttons)){
        const b=document.createElement('button');b.textContent=label;if(g.on[label])b.className='on';
        b.onclick=()=>{let r;try{r=fn()}catch(e){console.error(e)}
          if(typeof r==='boolean')g.on[label]=r;
          else{for(const k in g.on)if(g.on[k]==='pick')delete g.on[k];g.on[label]='pick'}
          render()};
        row.append(b)}}
    const r=document.createElement('button');r.textContent='Reset all';r.className='tpX';r.onclick=()=>TP.reset();body.append(r);
  }
  function build(){
    const st=document.createElement('style');
    st.textContent=`#tp{position:fixed;z-index:99999;top:calc(var(--sat,env(safe-area-inset-top,0px)) + 4px);left:4px;max-width:calc(100vw - 8px);font:13px/1.2 -apple-system,system-ui,sans-serif;color:#f3e9ff}
#tp>.tpT{background:rgba(20,8,30,.8);border:1px solid #a58bd0;border-radius:8px;color:#f3e9ff;padding:4px 9px;font:inherit}
#tp>.tpB{display:none;margin-top:4px;max-height:70vh;overflow:auto;background:rgba(20,8,30,.9);border:1px solid #a58bd0;border-radius:10px;padding:6px 8px 8px}
#tp.open>.tpB{display:block}
#tp .tpH{margin:6px 0 3px;opacity:.75;font-size:11px;text-transform:uppercase;letter-spacing:.04em}
#tp .tpR{display:flex;flex-wrap:wrap;gap:4px}
#tp button{-webkit-appearance:none;appearance:none;font:inherit;color:inherit;background:#3a2456;border:1px solid #6d5596;border-radius:6px;padding:5px 8px}
#tp button.on{background:#c9a24a;border-color:#f0d58a;color:#1c0812}
#tp .tpX{margin-top:8px;width:100%;background:#5a1f2e}`;
    document.head.append(st);
    root=document.createElement('div');root.id='tp';
    const t=document.createElement('button');t.className='tpT';t.textContent='Test';t.onclick=()=>root.classList.toggle('open');
    body=document.createElement('div');body.className='tpB';
    root.append(t,body);document.body.append(root);render();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
})();

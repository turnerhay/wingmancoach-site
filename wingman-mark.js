/* Wingman living mark — the dot-matrix W and its animations.
   Drop-in, no dependencies. Usage:
     const m = WingmanMark.mount(el, {size:120, icon:true, small:false});
     m.play('boot'|'trace'|'save'|'rep'|'setDone'|'rest'|'scan'|'pulse'|'progress'|'celebrate'|'sleep', opts)
     m.set(level 0..1)   // static fill from the bottom (e.g. day progress)
     m.still()           // full W, no motion
   Reduced motion: every play() shows the still W and calls opts.onDone right away. */
(function(global){
  const BIG=["X.....X","X.....X","X.....X","X..X..X","X..X..X","X.X.X.X",".X...X."];
  const SMALL=["X...X","X...X","X.X.X","X.X.X",".X.X."];
  const ORDER_BIG=[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[1,6],[2,5],[3,4],[3,3],[4,5],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0]];
  const ORDER_SMALL=[[0,0],[0,1],[0,2],[0,3],[1,4],[2,3],[2,2],[3,4],[4,3],[4,2],[4,1],[4,0]];
  const COLORS={lit:'#D02AB6',dim:'#DCE1E7',dimOp:.1,lightLit:'#A3128C',lightDim:'#2B3037'};
  const DIM=.13;
  let uid=0;
  const RM=()=>global.matchMedia&&global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function svgFor({small=false,icon=false,lit=COLORS.lit,dim=COLORS.dim,dimOp=COLORS.dimOp,bg='default'}){
    const g=small?SMALL:BIG,n=g.length,step=small?14:10.6,r=small?5.4:3.9,o=50-(n-1)*step/2;
    let off='',on='';
    g.forEach((row,y)=>[...row].forEach((c,x)=>{
      const cx=(o+x*step).toFixed(2),cy=(o+y*step).toFixed(2);
      if(c==='X')on+=`<circle class="wm-on" data-x="${x}" data-y="${y}" cx="${cx}" cy="${cy}" r="${r}" fill="${lit}"/>`;
      else off+=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${dim}" opacity="${dimOp}"/>`;
    }));
    let back='',open='',close='';
    if(icon){
      const id='wmg'+(uid++);
      back=bg==='dark'?`<rect width="100" height="100" rx="22.4" fill="#0A0B0D"/>`
        :`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3C434C"/><stop offset="1" stop-color="#1B1F24"/></linearGradient></defs><rect width="100" height="100" rx="22.4" fill="url(#${id})"/><rect x=".5" y=".5" width="99" height="99" rx="22" fill="none" stroke="#fff" stroke-opacity=".09"/>`;
      open='<g transform="translate(50 50) scale(.8) translate(-50 -50)">';close='</g>';
    }
    return `<svg viewBox="0 0 100 100" role="img" aria-label="Wingman">${back}${open}${off}${on}${close}</svg>`;
  }

  function mount(el,opts={}){
    const small=!!opts.small;
    el.innerHTML=svgFor(opts);
    const svg=el.querySelector('svg');
    if(opts.size){svg.setAttribute('width',opts.size);svg.setAttribute('height',opts.size);}
    const dots=[...svg.querySelectorAll('.wm-on')];
    const find=(x,y)=>dots.find(d=>+d.dataset.x===x&&+d.dataset.y===y);
    const ord=(small?ORDER_SMALL:ORDER_BIG).map(([x,y])=>find(x,y));
    const rows=(small?SMALL:BIG).length, cols=(small?SMALL:BIG)[0].length;
    const N=ord.length;
    let raf=0;
    const setOp=(d,v)=>d.setAttribute('opacity',v);
    const all=v=>dots.forEach(d=>setOp(d,v));
    function stop(){cancelAnimationFrame(raf);raf=0;svg.style.transform='';}
    function still(){stop();all(1);}
    function set(level){stop();dots.forEach(d=>setOp(d,(rows-1-+d.dataset.y)/(rows-1)<=level*1.0001&&level>0?1:DIM));}
    function run(step,o){
      stop();
      if(RM()){still();o.onDone&&o.onDone();return api;}
      const t0=performance.now();
      const tick=now=>{const t=(now-t0)/1000;const done=step(t);if(o.onTick)o.onTick(t);
        if(done){if(o.loop){run(step,o);}else{o.onDone&&o.onDone();}return;}raf=requestAnimationFrame(tick);};
      raf=requestAnimationFrame(tick);
      return api;
    }
    const PLAYS={
      // App launch / page load: lights along the stroke, ~0.8s
      boot:o=>run(t=>{const k=t*22;ord.forEach((d,i)=>setOp(d,k>i?1:DIM));return t>(o.hold??1.2)+N/22;},o),
      // Loading / Wingman thinking: magenta trail runs the W
      trace:o=>run(t=>{const h=(t*14)%(N+8);ord.forEach((d,i)=>{const g=h-i;setOp(d,g>=0&&g<6?(1-g*.15).toFixed(2):DIM)});return o.duration?t>o.duration:false;},o),
      // Saving: columns fill left to right, then one confirm pulse
      save:o=>run(t=>{const c=t*cols/0.7;
        if(t<0.7)dots.forEach(d=>setOp(d,+d.dataset.x<c?1:DIM));
        else{all(1);const p=Math.max(0,1-(t-0.7)/0.35);svg.style.transform=`scale(${1+0.06*Math.sin(p*Math.PI)})`;}
        return t>1.05;},o),
      // Rep: fill from bottom on the way up, drain on the way down. o.up/o.down seconds, o.reps count
      rep:o=>{const up=o.up??0.9,hold=o.hold??0.2,down=o.down??1.3,pause=o.pause??0.2,R=up+hold+down+pause,reps=o.reps??1;
        return run(t=>{
          if(t<R*reps){const r=t%R;let lv=r<up?r/up:r<up+hold?1:r<up+hold+down?1-(r-up-hold)/down:0;
            dots.forEach(d=>setOp(d,(rows-1-+d.dataset.y)/(rows-1)<=lv+.001?1:DIM));o.onRep&&o.onRep(Math.floor(t/R)+1);return false;}
          const f=Math.floor((t-R*reps)*5)%2;all(f?DIM:1);return t>R*reps+(o.flash??1.2);},o);},
      // Set done: three quick flashes
      setDone:o=>run(t=>{all(Math.floor(t*5)%2?DIM:1);return t>1.2;},o),
      // Rest: dots go out one by one over o.seconds
      rest:o=>{const L=o.seconds??90;return run(t=>{const left=Math.max(0,1-t/L),lit=Math.ceil(left*N);ord.forEach((d,i)=>setOp(d,i<lit?1:DIM));o.onSecond&&o.onSecond(Math.ceil(left*L));return t>=L;},o);},
      // Food photo scan: a bright row sweeps down and back
      scan:o=>run(t=>{const p=(t*1.4)%2,row=p<1?p*(rows-1):(2-p)*(rows-1);dots.forEach(d=>{const g=Math.abs(+d.dataset.y-row);setOp(d,g<0.6?1:g<1.6?.45:DIM)});return o.duration?t>o.duration:false;},o),
      // Heart rate: whole W beats at o.bpm
      pulse:o=>run(t=>{const bpm=typeof o.bpm==='function'?o.bpm():(o.bpm??72),ph=(t*bpm/60)%1,v=ph<.12?1:ph<.3?.55+.45*(1-(ph-.12)/.18):.55;all(v.toFixed(2));svg.style.transform=`scale(${1+(ph<.12?.04*(1-ph/.12):0)})`;return o.duration?t>o.duration:false;},o),
      // Day progress: animate to a fill level
      progress:o=>{const to=o.level??0.5;return run(t=>{const lv=Math.min(1,t/0.8)*to;dots.forEach(d=>setOp(d,(rows-1-+d.dataset.y)/(rows-1)<=lv+.001&&lv>0?1:DIM));return t>0.8;},o);},
      // PR / stamp earned: dots twinkle at random, then the full W pops
      celebrate:o=>{const seed=dots.map(()=>Math.random()*6.28);return run(t=>{if(t<1.3)dots.forEach((d,i)=>setOp(d,(Math.sin(t*18+seed[i])>.2?1:DIM)));else{all(1);const p=Math.max(0,1-(t-1.3)/.3);svg.style.transform=`scale(${1+.08*Math.sin(p*Math.PI)})`;}return t>1.6;},o);},
      // Evening debrief / bedtime: dots fade out top to bottom
      sleep:o=>run(t=>{dots.forEach(d=>setOp(d,Math.max(DIM,1-Math.max(0,t*1.4-+d.dataset.y*0.18)).toFixed(2)));return t>2.2;},o)
    };
    const api={el,svg,still,set,stop,play(name,o={}){return (PLAYS[name]||PLAYS.boot)(o);}};
    still();
    return api;
  }
  global.WingmanMark={mount,svg:svgFor,COLORS};
})(window);

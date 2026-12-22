/* ───────── Settings › Accessibility (13 December 2026) ─────────
   A tab of its own in Look and feel, after Display. It took Display's text size, motion and accessibility card and
   grew them into: quick set-ups, a sample that shows the choices as they are made, what the device asks for, text
   (size 90–150% of the whole page, the smallest size, a reading font, plain headings, roomier lines, a reading
   ruler), contrast and colour (Automatic, Standard, More, Maximum; four kinds of colour blindness; a strong focus
   ring), the map (thicker borders, bigger names, more names, a flat map), motion (Automatic, Full, Reduced, None)
   and no flashing, button size (Normal, Bigger, Biggest), a screen reader mode, and a way to report a barrier.
   Everything is kept on this device, in localStorage statehood.access (v:2; the switches before it, hc, big and cb,
   are read once and turned into these). Display's own "Motion" (CZ.disp.rm) and "Text size"
   (CZ.disp.size) follow from here: rm is 1 under Reduced and None, and the size is always Normal, since the scale
   here does the work.
   The map reads its choices through axMapB, axMapL, axMapMore and axMapFlat; the effects that flash ask axNoFlash,
   and those that would still move under Reduced ask axStill. AX and AXE are var, so a part that draws before this
   file has run (none does) finds them undefined rather than in their temporal dead zone. */
SG_TABS.splice((i=>i<0?SG_TABS.length:i+1)(SG_TABS.findIndex(t=>t[0]==='display')),0,['access','Accessibility']);
SG_RESET.add('access');

const AX_DEF={ct:'auto',ts:100,min:0,fn:'std',hp:0,rmy:0,rl:0,fo:0,cb:'off',mb:0,ml:0,mn:0,mf:0,mo:'auto',nf:0,bt:'n',sr:0};
const AX_OPT={ct:['auto','std','more','max'],ts:[90,100,115,130,150],min:[0,12,14],fn:['std','atk','lex','dev'],cb:['off','pro','deu','tri','mono'],mo:['auto','full','red','none'],bt:['n','b','h']};
/* the map's nation colours for each kind of colour blindness: neighbours never share one (cbRecolour) */
const AX_PAL={pro:['#E69F00','#56B4E9','#009E73','#F0E442','#0072B2','#D55E00','#CC79A7','#8C6D31','#7FB7BE'],
  deu:['#E69F00','#56B4E9','#009E73','#F0E442','#0072B2','#D55E00','#CC79A7','#8C6D31','#7FB7BE'],
  tri:['#CC3311','#009988','#332288','#DDCC77','#BBBBBB','#EE3377','#999933','#882255','#88CCEE'],
  mono:['#1f1f1f','#9a9a9a','#e2e2e2','#555555','#c4c4c4','#3a3a3a','#7a7a7a','#f2f2f2','#2c2c2c']};
var AX=axLoad(),AXE={ct:'std',mo:'full',dev:null,ak:''},AXS={railY:0,say:''};
function axLoad(){
  const d=sgJSON('statehood.access'),o={...AX_DEF};
  if(d.v===2){for(const k of Object.keys(AX_DEF)){const v=d[k];if(AX_OPT[k]?AX_OPT[k].includes(v):(v===0||v===1))o[k]=v;}return o;}
  /* the switches from before this tab: high contrast, bigger buttons, the colour-blind map, and Display's text size and motion */
  if(d.hc===1)o.ct='more';if(d.big===1)o.bt='b';if(d.cb===1)o.cb='deu';
  try{if(CZ.disp.size==='l')o.ts=115;if(CZ.disp.rm===1)o.mo='red';}catch(e){}
  return o;
}
function axSave(){sgLS('statehood.access',JSON.stringify({v:2,...AX}));}

/* ── what the device asks of every website ── */
const axMM=q=>{try{return !!(window.matchMedia&&window.matchMedia(q).matches);}catch(e){return false;}};
/* (the game answers "prefers-reduced-motion: reduce" itself once Reduced is chosen: the bare feature asks the browser) */
function axDev(){return {ct:axMM('(prefers-contrast: more)'),fc:axMM('(forced-colors: active)'),rm:axMM('(prefers-reduced-motion)')};}
function axCt(d){d=d||AXE.dev||axDev();return AX.ct==='auto'?(d.ct?'more':'std'):AX.ct;}
function axMo(d){d=d||AXE.dev||axDev();return AX.mo==='auto'?(d.rm?'red':'full'):AX.mo;}
for(const q of ['(prefers-contrast: more)','(forced-colors: active)','(prefers-reduced-motion)','(prefers-color-scheme: dark)'])
  try{const m=window.matchMedia&&window.matchMedia(q);if(m&&m.addEventListener)m.addEventListener('change',()=>{AXE.ak='';axApply();if(S.view==='settings')render();});}catch(e){}

/* ── for the map and the effects ── */
function axMapB(){return AX&&AX.mb?2.2:1;}
function axMapL(){return AX&&AX.ml?1.3:1;}
function axMapMore(){return !!(AX&&AX.mn);}
function axMapFlat(){return !!(AX&&AX.mf);}
function axNoFlash(){return !!(AX&&AX.nf);}
function axStill(){return !!(AXE&&AXE.mo==='none');}
/* for a puzzle: whether the player may not tell colours apart (Spot the forgery leaves its colour clues out) */
function axCb(){return !!(AX&&AX.cb!=='off');}
const axCalm=()=>document.documentElement.getAttribute('data-motion')==='reduce';

/* ── text size: every font size in the game's stylesheets, scaled, with the smallest raised. Each sheet is read once,
   as written, before anything is changed in it; a sheet the game adds later (a city's paper, a letter's) is read when
   the page is next drawn ── */
const AXF={list:[],seen:new WeakSet(),on:false};
const axNewSheet=()=>{for(const s of document.styleSheets)if(!AXF.seen.has(s))return true;return false;};
function axFontList(){
  const L=AXF.list,re=/^(\d*\.?\d+)(px|rem)$/,sh=/(^|\s)(\d*\.?\d+)px(\/(\d*\.?\d+)px)?(?=\s|\/|$)/;
  const walk=rules=>{for(const r of rules){
    const st=r.style;
    if(st&&r.type!==5){/* not @font-face */
      const fs=st.getPropertyValue('font-size').trim(),m=re.exec(fs);
      if(m)L.push({st,p:'font-size',v0:fs,pr:st.getPropertyPriority('font-size'),px:+m[1]*(m[2]==='rem'?16:1),lh:0});
      else{const f=st.getPropertyValue('font').trim(),q=f&&sh.exec(f);/* a font shorthand with a var() in it keeps its size only there */
        if(q)L.push({st,p:'font',v0:f,pr:st.getPropertyPriority('font'),px:+q[2],lh:q[4]?+q[4]:0});}
    }
    if(r.cssRules&&r.cssRules.length)walk(r.cssRules);}};
  for(const s of document.styleSheets){if(AXF.seen.has(s))continue;AXF.seen.add(s);let rs=null;try{rs=s.cssRules;}catch(e){}if(rs)walk(rs);}
  return L;
}
function axScale(){
  const k=(+AX.ts||100)/100,min=+AX.min||0;if(k===1&&!min&&!AXF.on)return;
  const r2=x=>Math.round(x*100)/100;
  for(const e of axFontList()){
    let v=e.v0;
    if(k!==1||min){const px=Math.max(e.px*k,min&&e.px*k<min?min:0),f=px/e.px;
      v=e.p==='font-size'?r2(px)+'px':e.v0.replace(/(^|\s)(\d*\.?\d+)px(\/(\d*\.?\d+)px)?/,(a,s0,n,sl,lh)=>`${s0}${r2(px)}px${lh?'/'+r2(+lh*f)+'px':''}`);}
    if(e.st.getPropertyValue(e.p).trim()!==v)e.st.setProperty(e.p,v,e.pr);
  }
  AXF.on=k!==1||!!min;
}

/* ── contrast: More and Maximum lift the accent, the seal colour and the up and down colours to 4.5:1 and 7:1 ── */
function axRGB(s){s=String(s||'').trim();let m=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if(m){let h=m[1];if(h.length===3)h=h.replace(/./g,c=>c+c);return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16));}
  m=/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(s);return m?[+m[1],+m[2],+m[3]]:null;}
function axLum(c){const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c[0])+0.7152*f(c[1])+0.0722*f(c[2]);}
function axRatio(a,b){const x=axLum(a),y=axLum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);}
const axHex=c=>'#'+c.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
/* towards black on a light page, towards white on a dark one, in twentieths, until it stands out from every background */
function axFix(c,bgs,need){const t=axLum(bgs[0])<0.25?[255,255,255]:[0,0,0];let x=c;
  for(let k=1;k<=20&&bgs.some(b=>axRatio(x,b)<need);k++)x=c.map((v,i)=>v+(t[i]-v)*k/20);return x;}
function axAccent(ct){
  const r=document.documentElement;if(!r||!r.style||typeof r.style.removeProperty!=='function'||typeof getComputedStyle!=='function')return;
  for(const p of ['--accent','--accent-hi','--guill','--stamp','--up','--down'])r.style.removeProperty(p);
  AXE.ak=(r.getAttribute('data-accent')||'')+'|'+(r.getAttribute('data-theme')||'')+'|'+ct+'|'+(AX.cb||'');
  if(ct!=='more'&&ct!=='max')return;
  const cs=getComputedStyle(r),bgs=['--sheet','--paper'].map(p=>axRGB(cs.getPropertyValue(p))).filter(Boolean);if(!bgs.length)return;
  const need=ct==='max'?7:4.5;
  for(const p of ['--accent','--stamp','--up','--down']){const c=axRGB(cs.getPropertyValue(p));if(!c)continue;const x=axFix(c,bgs,need);if(x===c)continue;
    r.style.setProperty(p,axHex(x));if(p==='--accent'){r.style.setProperty('--guill',axHex(x));r.style.setProperty('--accent-hi',axHex(axFix(x,bgs,need+1.5)));}}
}
/* Display's own choices (the accent, the theme) come through here: the contrast follows them */
czApplyDisplay=(f=>function(){const r=f.apply(this,arguments),el=document.documentElement;if(el.hasAttribute('data-size'))el.removeAttribute('data-size');
  try{if(AX&&AXE.ak!==(el.getAttribute('data-accent')||'')+'|'+(el.getAttribute('data-theme')||'')+'|'+axCt()+'|'+(AX.cb||''))axAccent(axCt());}catch(e){}return r;})(czApplyDisplay);
applyTheme=(f=>function(){const r=f.apply(this,arguments);try{if(AX)axAccent(axCt());}catch(e){}return r;})(applyTheme);

/* ── putting it all on the page ── */
function axApply(){
  const r=document.documentElement,d=AXE.dev=axDev(),ct=axCt(d),mo=axMo(d);AXE.ct=ct;AXE.mo=mo;
  const set=(a,v)=>{if(v){if(r.getAttribute(a)!==v)r.setAttribute(a,v);}else if(r.hasAttribute(a))r.removeAttribute(a);};
  set('data-contrast',ct==='more'||ct==='max'?'high':'');set('data-cmax',ct==='max'?'1':'');
  set('data-targets',AX.bt==='b'?'big':AX.bt==='h'?'huge':'');
  set('data-font',AX.fn==='std'?'':AX.fn);set('data-hplain',AX.hp?'1':'');set('data-roomy',AX.rmy?'1':'');set('data-focus',AX.fo?'strong':'');
  set('data-cb',AX.cb==='off'?'':AX.cb);set('data-still',mo==='none'?'1':'');set('data-noflash',AX.nf?'1':'');set('data-sr',AX.sr?'1':'');
  try{ACC.hc=ct==='std'?0:1;ACC.big=AX.bt==='n'?0:1;ACC.cb=AX.cb==='off'?0:1;const pal=AX_PAL[AX.cb]||AX_PAL.deu;if(CB_PAL.join()!==pal.join())CB_PAL.splice(0,CB_PAL.length,...pal);}catch(e){}
  try{const rm=mo==='red'||mo==='none'?1:0;let ch=false;if(CZ.disp.rm!==rm){CZ.disp.rm=rm;ch=true;}if(CZ.disp.size!=='n'){CZ.disp.size='n';ch=true;}if(ch)czSaveDisp();}catch(e){}
  try{czApplyDisplay();}catch(e){}
  axScale();axAccent(ct);axRuler();
}
accApply=axApply;
/* a change the map draws: the drawn pictures it keeps are made again */
function axMapRedraw(colours){
  try{if(colours)cbRecolourAll();}catch(e){}
  try{mtpDrop();}catch(e){}tbmp=null;tbmpKey='';
  for(const c of document.querySelectorAll('canvas.map-cv'))if(c._mm)c._mm.plate=null;
  try{redrawMaps();}catch(e){}
}
function axSet(k,v,quiet){
  if(!(k in AX_DEF))return false;
  if(AX_OPT[k]){const o=AX_OPT[k].find(x=>String(x)===String(v));if(o===undefined)return false;v=o;}else v=v?1:0;
  if(AX[k]===v)return false;AX[k]=v;axSave();axApply();
  if(['mb','ml','mn','mf','cb'].includes(k))axMapRedraw(k==='cb');
  axCountSoon();if(!quiet)render();return true;
}
/* several at once (a quick set-up, Reset): one drawing, one redraw of the maps */
function axSetMany(o){let map=false,col=false,any=false;
  for(const [k,v] of Object.entries(o)){if(!(k in AX_DEF))continue;const w=AX_OPT[k]?AX_OPT[k].find(x=>String(x)===String(v)):(v?1:0);if(w===undefined||AX[k]===w)continue;AX[k]=w;any=true;if(['mb','ml','mn','mf','cb'].includes(k))map=true;if(k==='cb')col=true;}
  if(!any)return false;axSave();axApply();if(map)axMapRedraw(col);axCountSoon();render();return true;}

/* ── the reading ruler: a clear band across the screen that follows the pointer, or the focus ── */
const AXR={el:null,y:-1};
function axRuler(){
  if(!AX.rl){if(AXR.el){AXR.el.remove();AXR.el=null;}return;}
  if(!AXR.el){const d=document.createElement('div');d.className='ax-ruler';d.setAttribute('aria-hidden','true');d.innerHTML='<i class="ax-r-t"></i><i class="ax-r-b"></i>';document.body.appendChild(d);AXR.el=d;}
  axRulerAt(AXR.y<0?Math.round(window.innerHeight/3):AXR.y);
}
function axRulerAt(y){AXR.y=y;const el=AXR.el;if(!el)return;let h=40;try{h=Math.round(parseFloat(getComputedStyle(document.body).fontSize)*2.6)||40;}catch(e){}
  el.style.setProperty('--ry',Math.round(y-h/2)+'px');el.style.setProperty('--rh',h+'px');}
document.addEventListener('pointermove',e=>{if(AXR.el)axRulerAt(e.clientY);},{passive:true});
document.addEventListener('focusin',e=>{if(!AXR.el||!e.target||!e.target.getBoundingClientRect)return;const b=e.target.getBoundingClientRect();if(b.height&&b.height<window.innerHeight)axRulerAt(b.top+b.height/2);});

/* ── under Reduced and None: no smooth scrolling, even where a page asks for it; no SMIL; under None, still GIFs ── */
(()=>{const fix=o=>o&&typeof o==='object'&&o.behavior==='smooth'&&axCalm()?{...o,behavior:'auto'}:o;
  const wrap=(obj,k)=>{const f=obj&&obj[k];if(typeof f!=='function')return;obj[k]=function(a,...b){return f.call(this,fix(a),...b);};};
  try{wrap(Element.prototype,'scrollIntoView');wrap(Element.prototype,'scrollTo');wrap(Element.prototype,'scrollBy');wrap(window,'scrollTo');wrap(window,'scrollBy');}catch(e){}})();
function axStopSmil(){const stop=axCalm()||axNoFlash();
  for(const a of document.querySelectorAll('svg animate,svg animateTransform,svg animateMotion')){const s=a.ownerSVGElement;if(!s||!s.pauseAnimations||!!s.__axP===stop)continue;
    try{if(stop){s.pauseAnimations();s.setCurrentTime&&s.setCurrentTime(0);}else s.unpauseAnimations();}catch(e){}s.__axP=stop?1:0;}}
gifShowMode=(f=>function(){const m=f.apply(this,arguments);return m==='play'&&axStill()?'still':m;})(gifShowMode);

/* ── the tab ── */
const AX_PRE=[['read','Easier to read','Larger text, a clearer font, roomier lines and more contrast.'],
  ['tap','Easier to tap','The biggest buttons, and slightly larger text.'],
  ['calm','Calmer','Nothing moves and nothing flashes.'],
  ['cb','Colour-blind','Map and chart colours anyone can tell apart, and thicker borders.'],
  ['sr','Screen reader','Quieter announcements, page names read out, and the map as a list.']];
function axPreVals(k){
  switch(k){
    case 'read':return {ts:Math.max(AX.ts,130),min:Math.max(AX.min,12),fn:AX.fn==='std'?'atk':AX.fn,hp:1,rmy:1,ct:AX.ct==='max'?'max':'more'};
    case 'tap':return {bt:'h',ts:Math.max(AX.ts,115)};
    case 'calm':return {mo:'none',nf:1};
    case 'cb':return {cb:AX.cb==='off'?'deu':AX.cb,mb:1};
    case 'sr':return {sr:1,fo:1,mo:AX.mo==='none'?'none':'red'};
  }return {};
}
const axPreOn=k=>{const o=axPreVals(k);return Object.keys(o).every(x=>AX[x]===o[x]);};
const AX_L={ct:{auto:'Automatic',std:'Standard',more:'More',max:'Maximum'},cb:{off:'Off',pro:'Red-weak',deu:'Green-weak',tri:'Blue-weak',mono:'Greyscale'},
  mo:{auto:'Automatic',full:'Full',red:'Reduced',none:'None'},bt:{n:'Normal',b:'Bigger',h:'Biggest'},fn:{std:'Public Sans',atk:'Atkinson Hyperlegible',lex:'Lexend',dev:'Your device’s'}};
const axSeg=(label,id,f,opts,lab)=>czSeg(label,id,opts.map(v=>[String(v),lab?lab(v):String(v)]),String(AX[f]),'ax',f);
const axTog=(f,l,h)=>`<label class="tog"><input type="checkbox" id="ax-t-${f}" data-ax="${f}"${AX[f]?' checked':''}> ${l}</label>${h?`<p class="hint">${h}</p>`:''}`;
function axQuick(){
  return `<section class="sg-card" id="set-ax-quick"><h3 class="sg-ch">Quick set-ups</h3>
    <p class="hint fs-hint">Each turns on a few of the settings below at once. Press one again to turn its settings back off, or change any of them yourself.</p>
    <div class="ax-pres">${AX_PRE.map(([k,l,h])=>{const on=axPreOn(k);return `<button type="button" class="ax-pre${on?' on':''}" id="ax-pre-${k}" data-act="ax-pre" data-v="${k}" aria-pressed="${on}"><b>${l}</b><span>${h}</span></button>`;}).join('')}</div></section>`;
}
/* the sample: a heading, a line with a link and the up and down colours, two buttons, a piece of map, a chart, something moving */
function axPreview(){
  const B=axMapB(),L=axMapL(),cb=AX.cb!=='off',pal=cb?CB_PAL:['#c8553d','#3f7cac','#6a994e'],R=15,H=R*Math.sqrt(3)/2;
  const pts=(x,y)=>[0,1,2,3,4,5].map(k=>{const a=Math.PI/180*(60*k-30);return (x+R*Math.cos(a)).toFixed(1)+','+(y+R*Math.sin(a)).toFixed(1);}).join(' ');
  const cells=[[0,0,0],[2*H,0,0],[-2*H,0,1],[H,1.5*R,0],[-H,1.5*R,1],[H,-1.5*R,2],[-H,-1.5*R,2]];
  const hex=cells.map(([x,y,o])=>`<polygon points="${pts(64+x,46+y)}" fill="${pal[o]}" fill-opacity=".55" stroke="${pal[o]}" stroke-width="${(1.3*B).toFixed(1)}"/>`).join('');
  const relief=AX.mf?'':`<path d="M${64-2*H-5} ${46+3}l5-7 5 7" fill="none" stroke="var(--coast)" stroke-width="1.2"/>`;
  return `<section class="sg-card" id="set-ax-preview"><h3 class="sg-ch">How it looks</h3>
    <div class="ax-pv" role="group" aria-label="A sample of the game with these settings">
      <div class="ax-pv-t"><p class="eyebrow">A sample edict</p><h4 class="ax-pv-h">The harbour at Avel</h4>
        <p>Your merchants ask for a deeper harbour at <span class="linkish">Port Avel</span>. Trade <b class="ax-up">+12%</b>, timber <b class="ax-dn">−3%</b>.</p>
        <p class="hint">A hint in small type, like the ones under each setting.</p>
        <div class="ax-pv-b"><span class="btn">Seal it</span><span class="btn ghost">Not now</span><span class="ax-pv-dot" title="This dot pulses unless motion is reduced"></span></div></div>
      <div class="ax-pv-m"><svg viewBox="0 0 128 92" width="128" height="92" aria-hidden="true">${hex}${relief}<text x="${64+H}" y="${46+4}" text-anchor="middle" font-size="${Math.round(10*L)}" font-weight="${AX.ml?700:600}" fill="var(--ink)" style="font-family:${MAP_FONT.replace(/"/g,"'")};paint-order:stroke" stroke="var(--sheet)" stroke-width="3">Avel</text></svg>
        <div class="ax-pv-c" aria-hidden="true">${[1,2,3,4].map(i=>`<i style="background:var(--series-${i});height:${[70,45,85,30][i-1]}%"></i>`).join('')}</div></div>
    </div></section>`;
}
function axDeviceCard(){
  const d=AXE.dev||axDev(),fol=(k,l)=>AX[k]==='auto'?`<span class="ax-fol">Followed: ${esc(l)} is set to Automatic</span>`:`<span class="ax-fol off">Not followed: ${esc(l)} is set to ${esc(AX_L[k][AX[k]])}</span>`;
  return `<section class="sg-card" id="set-ax-device"><h3 class="sg-ch">Your device</h3>
    <p class="hint fs-hint">What this phone or computer asks of every website. A setting left on Automatic follows it, and changes when it does.</p>
    <ul class="ax-dev">
      <li><b>${d.ct?'More contrast: asked for':'More contrast: not asked for'}</b> ${fol('ct','Contrast')}</li>
      <li><b>${d.rm?'Less motion: asked for':'Less motion: not asked for'}</b> ${fol('mo','Motion')}</li>
      <li><b>${d.fc?'Its own colours: on':'Its own colours: off'}</b> <span class="ax-fol">${d.fc?'A contrast theme of the device sets the colours of every page, the game’s included.':'Shown when a contrast theme (Windows) sets every page’s colours.'}</span></li>
    </ul>${AX.ct==='auto'&&AX.mo==='auto'?'':`<button type="button" class="btn ghost small-btn" data-act="ax-follow">Follow my device</button>`}</section>`;
}
function axPane(){
  const pc=v=>v+'%';
  return `${sgHead('access','','Ways to make the game easier to read, to see, to hear and to touch. All of it applies at once and is kept on this device.')}
    ${axQuick()}${axPreview()}${axDeviceCard()}
    <section class="sg-card" id="set-ax-text"><h3 class="sg-ch">Text</h3>
      <div class="cz-disp">${axSeg('Text size','ax-ts','ts',AX_OPT.ts,pc)}${axSeg('Smallest text','ax-min','min',AX_OPT.min,v=>v?v+' px':'As drawn')}${axSeg('Reading font','ax-fn','fn',AX_OPT.fn,v=>AX_L.fn[v])}</div>
      <p class="hint">Text size makes every word in the game larger or smaller, menus and maps’ side panels included. Smallest text raises the game’s smallest labels to at least that size. Atkinson Hyperlegible was drawn for readers with low vision, and Lexend for easier reading.</p>
      ${axTog('hp','Plain headings','Headings in the reading font instead of the thin, high-contrast Bodoni.')}
      ${axTog('rmy','Roomier lines','More space between lines, letters and words.')}
      ${axTog('rl','Reading ruler','A clear band across the screen that follows your pointer or the focus, with the rest dimmed, to keep your place in long text.')}</section>
    <section class="sg-card" id="set-access"><h3 class="sg-ch">Contrast and colour</h3>
      <div class="cz-disp">${axSeg('Contrast','ax-ct','ct',AX_OPT.ct,v=>AX_L.ct[v])}</div>
      <p class="hint">More darkens text and lines, underlines links, and lifts faint colours to 4.5:1. Maximum is black on white (or white on black in the dark theme), with every colour at 7:1. Automatic is More when your device asks for more contrast.</p>
      <div class="cz-disp">${axSeg('Colour blindness','ax-cb','cb',AX_OPT.cb,v=>AX_L.cb[v])}</div>
      <p class="hint">Nations on the map take colours that people with that kind of colour blindness can tell apart, no two neighbours alike, and charts and the up and down colours change with them. Spot the forgery in the Dispatch never asks you to find a wrong colour. Your own map colour is kept for everyone else.</p>
      ${axTog('fo','Strong focus ring','A thick outline round whatever the keyboard is on, in every theme.')}</section>
    <section class="sg-card" id="set-ax-map"><h3 class="sg-ch">The map</h3>
      ${axTog('mb','Thicker borders','Borders between nations about twice as wide, and the outlines of your nation, your allies and the chosen nation wider too.')}
      ${axTog('ml','Bigger names','Nation, city and capital names about a third larger.')}
      ${axTog('mn','More names','City names from further out, and capitals named at more zoom levels.')}
      ${axTog('mf','Flat map','No hill shading, mountain marks, trees or landscape drawings: land in flat colours, so borders and names stand out.')}</section>
    <section class="sg-card" id="set-ax-motion"><h3 class="sg-ch">Motion and flashing</h3>
      <div class="cz-disp">${axSeg('Motion','ax-mo','mo',AX_OPT.mo,v=>AX_L.mo[v])}</div>
      <p class="hint">Reduced stops animations, slides and smooth scrolling, and the dice show their result at once. None also stops chat GIFs, and the map’s claim and conquest marks. Automatic is Reduced when your device asks for less motion.</p>
      ${axTog('nf','No flashing','Even with motion on: no fireworks, lightning, flashes of conquest, rolling dice, twinkling, shimmering or blinking. For anyone sensitive to flashing light.')}</section>
    <section class="sg-card" id="set-ax-touch"><h3 class="sg-ch">Buttons and touch</h3>
      <div class="cz-disp">${axSeg('Button size','ax-bt','bt',AX_OPT.bt,v=>AX_L.bt[v])}</div>
      <p class="hint">Bigger makes every button, switch and link at least the size of a fingertip (44 pixels). Biggest makes them larger still, with more room between them.</p></section>
    <section class="sg-card" id="set-ax-sr"><h3 class="sg-ch">Screen readers</h3>
      ${axTog('sr','Screen reader mode','The census, the map’s side panel and the Space panels stop reading themselves out each time a number changes; each new page is read out by name, with the focus on its heading; and the World map gets a list of every nation, how far away and in which direction.')}</section>
    <section class="sg-card" id="set-ax-help"><h3 class="sg-ch">Something still in the way?</h3>
      <p class="hint fs-hint">Tell us what stopped you, and what you use (a screen reader, zoom, the keyboard, a phone). It goes to the team as a bug report marked Accessibility.</p>
      <div class="ax-hb"><button type="button" class="btn ghost" data-act="ax-barrier">Report a barrier</button><button type="button" class="linkish" data-act="ax-help">Accessibility in How to play</button></div></section>`;
}
sgTabOfId=(f=>function(id){const s=String(id||'').replace(/^#/,'');if(/^(set-access|set-ax-|ax-|set-gloss)/.test(s))return 'access';return f.apply(this,arguments);})(sgTabOfId);
sgTabSub=(f=>function(k,n){if(k!=='access')return f.apply(this,arguments);
  const p=[];if(AX.ts!==100)p.push('Text '+AX.ts+'%');const ct=axCt();if(ct!=='std')p.push(AX_L.ct[ct]+' contrast');if(AX.cb!=='off')p.push(AX_L.cb[AX.cb]);
  const mo=axMo();if(mo==='red'||mo==='none')p.push('Motion '+AX_L.mo[mo].toLowerCase());if(AX.bt!=='n')p.push(AX_L.bt[AX.bt]+' buttons');if(AX.sr)p.push('Screen reader mode');
  return p.length?p.slice(0,3).join(' · '):'Text, contrast, motion, the map';})(sgTabSub);
/* Display keeps the theme, the accent and density; its text size and motion live here now, and so does the old card */
czDispRows=(f=>function(){return f.apply(this,arguments).replace(/<div class="cz-drow"><span class="cz-dl" id="cz-l-(?:sz|rm)">[\s\S]*?<\/div><\/div>/g,'');})(czDispRows);
sgAccessCard=()=>'';
sgArrange=(f=>function(R,n){
  const sg=R.querySelector('#sg'),body=sg&&sg.querySelector('.sg-body');
  if(body&&!R.querySelector('#sg-p-access')){const d=document.createElement('div');d.className='sg-pane';d.id='sg-p-access';d.dataset.sg='access';d.setAttribute('role','tabpanel');d.setAttribute('aria-labelledby','sg-tab-access');
    try{d.innerHTML=axPane();}catch(e){console.error(e);}body.appendChild(d);}
  const r=f.apply(this,arguments);
  const gl=R.querySelector('#set-gloss'),tx=R.querySelector('#set-ax-text');if(gl&&tx)tx.after(gl);
  return r;})(sgArrange);
Object.assign(SG_SCOPE,{'set-ax-quick':'dev','set-ax-preview':'','set-ax-device':'','set-ax-text':'dev','set-ax-map':'dev','set-ax-motion':'dev','set-ax-touch':'dev','set-ax-sr':'dev','set-ax-help':''});
Object.assign(SG_WORDS,{'set-ax-quick':'accessibility easier read tap calmer colour blind screen reader presets quick',
  'set-ax-text':'text size font larger bigger zoom smallest dyslexia dyslexic atkinson hyperlegible lexend headings line spacing ruler reading low vision',
  'set-access':'contrast high contrast maximum black white colour blind color blind colorblind protanopia deuteranopia tritanopia greyscale grayscale focus ring outline keyboard',
  'set-ax-map':'map borders thicker names labels bigger flat terrain relief',
  'set-ax-motion':'motion animation reduce reduced none still flashing flashes epilepsy photosensitive seizure fireworks lightning',
  'set-ax-touch':'buttons bigger tap targets touch fingers motor size',
  'set-ax-sr':'screen reader blind voiceover talkback nvda jaws narrator announcements live regions',
  'set-ax-device':'device system operating windows contrast theme forced colours colors automatic follow',
  'set-ax-help':'report barrier bug problem accessibility help'});

/* the controls */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="ax"],[data-act^="ax-"]');if(!el)return;const a=el.dataset.act;
  if(a==='ax'){axSet(el.dataset.f,el.dataset.v);return;}
  if(a==='ax-pre'){const k=el.dataset.v,p=document.getElementById('sg-p-access'),was=p?sgSnap(p):[],on=axPreOn(k),o=axPreVals(k);
    if(on)for(const x of Object.keys(o))o[x]=AX_DEF[x];
    if(axSetMany(o)){const l=(AX_PRE.find(x=>x[0]===k)||['',''])[1];sgOffer(was,`${l}: ${on?'off':'on'}.`);}return;}
  if(a==='ax-follow'){axSetMany({ct:'auto',mo:'auto'});return;}
  if(a==='ax-barrier'){axBarrier();return;}
  if(a==='ax-help'){try{helpOpenAt('access');}catch(err){go('help');}return;}
});
document.addEventListener('change',e=>{const t=e.target,k=t&&t.dataset&&t.dataset.ax;if(!k||!(k in AX_DEF))return;axSet(k,t.checked?1:0);});
/* Reset this tab: everything back as it started, with Undo */
sgReset=(f=>function(k){if(k!=='access')return f.apply(this,arguments);const p=document.getElementById('sg-p-access'),was=p?sgSnap(p):[];
  if(axSetMany({...AX_DEF}))sgOffer(was,'Accessibility is back as it started.');})(sgReset);

/* ── screen reader mode ── */
function axSay(t){let el=document.getElementById('ax-say');
  if(!el){el=document.createElement('div');el.id='ax-say';el.className='sr-only';el.setAttribute('aria-live','polite');el.setAttribute('aria-atomic','true');document.body.appendChild(el);}
  el.textContent='';setTimeout(()=>{el.textContent=t;},60);}
/* a new page is read out by its heading, and the focus goes to that heading when it was in the menu */
function axSayPage(){
  const m=document.getElementById('main'),h=m&&m.querySelector('h1');const t=((h&&h.textContent)||navLabel(S.view)||'').trim().replace(/\s+/g,' ');if(t)axSay(t+', page');
  const a=document.activeElement;
  if(h&&(!a||a===document.body||(a.closest&&a.closest('.side,.bnav,.nav-sheet,[data-act="go"],.qj')))){h.setAttribute('tabindex','-1');try{h.focus({preventScroll:true});}catch(e){}}
}
go=(f=>function(v){const was=S.view,r=f.apply(this,arguments);if(AX&&AX.sr&&S.view!==was)AXS.say=S.view;return r;})(go);
/* the regions that read themselves out at every change are quiet (their content is still there to read) */
shell=(f=>function(){const h=f.apply(this,arguments);if(!AX||!AX.sr)return h;
  return h.replace(/(<aside class="board" id="board") aria-live="polite"/,'$1 aria-live="off"').replace(/(id="map-panel") aria-live="polite"/,'$1 aria-live="off"')
    .replace(/(id="(?:sp|bt)-panel"[^>]*?) aria-live="polite"/g,'$1 aria-live="off"').replace(/class="ntr-wait" role="status"/g,'class="ntr-wait"');})(shell);
/* the World map as a list: every nation, nearest to your capital first */
function axMapList(){
  /* without a capital on this map (before the land is drawn, or a nation with none) the nations come by size */
  const T=territory(),me=T.list.findIndex(x=>x.me),mc=me<0?-1:T.list[me].cap,A=new Set(alliesOf(myId())),C=['east','south-east','south','south-west','west','north-west','north','north-east'];
  const dir=b=>{const dx=MAP.cx[b]-MAP.cx[mc],dy=MAP.cy[b]-MAP.cy[mc];if(!dx&&!dy)return 'at your capital';return C[((Math.round(Math.atan2(dy,dx)/(Math.PI/4))%8)+8)%8];};
  const rows=T.list.map((x,i)=>({x,i,d:mc<0?0:hexDist(mc,x.cap)})).filter(r=>T.count[r.i]>0).sort((a,b)=>mc<0?T.count[b.i]-T.count[a.i]:a.d-b.d).slice(0,80);
  if(!rows.length)return '';
  const rel=x=>{if(x.me)return 'You';try{if(atWar(myId(),x.id))return 'At war with you';}catch(e){}return A.has(x.id)?'Your ally':'';};
  return `<details class="ax-maplist" id="ax-maplist"><summary>The map as a list</summary>
    <p class="hint">${mc<0?`Every nation on the map of ${esc(REGION)} with land, largest first. Once your nation has a capital here, they are listed nearest first, with their direction and distance.`:`Every nation on the map of ${esc(REGION)} with land, nearest to your capital first: the direction and distance are from your capital to theirs.`}</p>
    <div class="ng-wrap"><table class="tbl ax-ml-t"><thead><tr><th scope="col">Nation</th><th scope="col">Direction</th><th scope="col">Distance</th><th scope="col">Land</th><th scope="col">Population</th><th scope="col">With you</th></tr></thead>
    <tbody>${rows.map(r=>`<tr><th scope="row">${esc(String(r.x.n&&r.x.n.name||''))}</th><td>${r.x.me||mc<0?'':dir(r.x.cap)}</td><td>${r.x.me||mc<0?'':r.d===1?'1 hex':r.d+' hexes'}</td><td>${T.count[r.i]} ${T.count[r.i]===1?'hex':'hexes'}</td><td>${esc(fmtPop(r.x.pop||0))}</td><td>${rel(r.x)}</td></tr>`).join('')}</tbody></table></div></details>`;
}
worldMapView=(f=>function(){const h=f.apply(this,arguments);if(!AX||!AX.sr||!S.nation||OBS)return h;let L='';try{L=axMapList();}catch(e){console.error(e);}return h+L;})(worldMapView);

/* after each drawing: the list down the side of Settings keeps its place and shows the open tab, and SMIL stops when
   motion is reduced */
function axRailShow(){const rail=document.querySelector('.sg-side .sg-rail');if(!rail||rail.scrollHeight<=rail.clientHeight)return;if(Math.abs(rail.scrollTop-AXS.railY)>1)rail.scrollTop=AXS.railY;
  const on=rail.querySelector('.sg-tab.on');if(on){const a=on.offsetTop-rail.offsetTop,b=a+on.offsetHeight;if(a<rail.scrollTop)rail.scrollTop=a-8;else if(b>rail.scrollTop+rail.clientHeight)rail.scrollTop=b-rail.clientHeight+8;AXS.railY=rail.scrollTop;}}
sgShow=(f=>function(){const r=f.apply(this,arguments);try{axRailShow();}catch(e){}return r;})(sgShow);
document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('sg-rail')&&t.closest('.sg-side'))AXS.railY=t.scrollTop;},true);
/* a window made shorter keeps the open tab in view */
window.addEventListener('resize',()=>{clearTimeout(AXS.rz);AXS.rz=setTimeout(()=>{try{if(S.view==='settings')axRailShow();}catch(e){}},120);});
uxAfter=(f=>function(){const r=f.apply(this,arguments);
  try{if(S.view==='settings')axRailShow();}catch(e){}
  try{axStopSmil();}catch(e){}
  try{if(AXF.on&&axNewSheet())axScale();}catch(e){}
  if(AXS.say){const v=AXS.say;AXS.say='';if(v===S.view&&AX.sr)setTimeout(axSayPage,0);}
  try{if(!AXC.once&&S.nation){AXC.once=true;axCountSoon();}}catch(e){}
  return r;})(uxAfter);

/* ── counted, never shown one by one: which settings were changed, for a player who allowed visit statistics ── */
const AXC={tm:0,once:false};
function axTags(){const t=[];for(const k of Object.keys(AX_DEF)){const v=AX[k];if(v===AX_DEF[k])continue;t.push(AX_OPT[k]?k+':'+v:k);}return t;}
function axCountSoon(){clearTimeout(AXC.tm);AXC.tm=setTimeout(axCount,4000);}
function axCount(){
  const n=S.nation;if(!n||OBS||PV||(typeof FR_IN!=='undefined'&&FR_IN))return;
  let ok=false;try{ok=localStorage.getItem('edictum.analytics')==='y';}catch(e){}
  const code=ok?axTags().join(' '):'';if((n.ax||'')===code)return;
  const m=clone(n);if(code)m.ax=code;else delete m.ax;try{commit(m);}catch(e){}
}
NORM_HOOKS.push((n,d)=>{const a=d&&d.ax;if(typeof a==='string'&&a&&a.length<=200&&/^[a-z0-9: ]+$/.test(a))n.ax=a;});
const AX_TAG_L={'ct:auto':'Contrast: Automatic','ct:std':'Contrast: Standard','ct:more':'Contrast: More','ct:max':'Contrast: Maximum','ts:90':'Text 90%','ts:115':'Text 115%','ts:130':'Text 130%','ts:150':'Text 150%',
  'min:12':'Smallest text 12 px','min:14':'Smallest text 14 px','fn:atk':'Font: Atkinson Hyperlegible','fn:lex':'Font: Lexend','fn:dev':'Font: the device’s','hp':'Plain headings','rmy':'Roomier lines','rl':'Reading ruler','fo':'Strong focus ring',
  'cb:pro':'Colours: red-weak','cb:deu':'Colours: green-weak','cb:tri':'Colours: blue-weak','cb:mono':'Colours: greyscale','mb':'Map: thicker borders','ml':'Map: bigger names','mn':'Map: more names','mf':'Map: flat',
  'mo:full':'Motion: Full','mo:red':'Motion: Reduced','mo:none':'Motion: None','nf':'No flashing','bt:b':'Buttons: Bigger','bt:h':'Buttons: Biggest','sr':'Screen reader mode'};
function stAccess(d,sec){
  const A=d&&d.access||{},rows=Object.entries(A).filter(([k])=>AX_TAG_L[k]).sort((a,b)=>b[1]-a[1]);
  return sec('Accessibility settings',`Which settings in Settings › Accessibility the ${stN(d.active30||0)} nations active this month changed, counted only for players who allowed visit statistics. Nobody’s choices are shown one by one.`,
    rows.length?`<div class="adst-rows">${rows.map(([k,v])=>stBar(esc(AX_TAG_L[k]),v,d.active30||0)).join('')}</div>`:'<p class="hint">None counted yet.</p>');
}

/* ── Help › Accessibility, and a barrier reported ── */
function axBarrier(){
  BG.f={ti:'Accessibility: ',x:'What I was trying to do:\n\nWhat got in the way:\n\nWhat I use (a screen reader, zoom, the keyboard, a phone…):\n',where:'access',often:'always',wset:true};BG.sent='';BG.err='';go('bugs');
  setTimeout(()=>{const i=document.querySelector('#main input[type="text"],#main textarea');if(i){try{i.focus();}catch(e){}}},120);
}
/* the place a barrier report names: Accessibility on the form, in its list and on the bug desk */
navLabel=(f=>function(v){return v==='access'?'Accessibility':f.apply(this,arguments);})(navLabel);
bgWhereOpts=(f=>function(cur){return f.apply(this,arguments).replace(/^(<option value=""[^>]*>[^<]*<\/option>)/,`$1<option value="access"${cur==='access'?' selected':''}>Accessibility (something in the way)</option>`);})(bgWhereOpts);
HELP_EXT.push({k:'access',t:'Accessibility',body:()=>`<p>Settings › <button type="button" class="linkish" data-act="sg-jump" data-to="#set-ax-quick">Accessibility</button> gathers what makes the game easier to read, see, hear and touch. It applies at once, is kept on each device, and a quick set-up turns on several settings in one go: <b>Easier to read</b>, <b>Easier to tap</b>, <b>Calmer</b>, <b>Colour-blind</b> and <b>Screen reader</b>.</p>
  <ul class="help-list">
    <li><b>Text</b>: the whole game at 90 to 150%, a smallest size for the small labels, the Atkinson Hyperlegible or Lexend font, plain headings, roomier lines, and a reading ruler that keeps your place.</li>
    <li><b>Contrast</b>: Standard, More (4.5:1) or Maximum (black and white, 7:1). On Automatic it follows your device, and a Windows contrast theme sets the game’s colours as it does every page’s.</li>
    <li><b>Colour</b>: map, chart and up-and-down colours for red-weak, green-weak and blue-weak sight, or greyscale. Rarities also show as one to four diamonds, and the second line of a chart is dashed.</li>
    <li><b>The map</b>: thicker borders, bigger names, more names, a flat map; it pans and zooms with the arrow keys and + and −.</li>
    <li><b>Motion</b>: Full, Reduced or None, and no flashing at all, for anyone sensitive to flashing light.</li>
    <li><b>Touch</b>: Bigger and Biggest buttons.</li>
    <li><b>The keyboard</b>: every page is reached from the menu or the search (Ctrl+K, or ⌘K), the first Tab offers Skip to content, and Escape closes a window.</li>
    <li><b>Screen readers</b>: the screen reader mode quiets the regions that would read every changing number, reads each new page out by name, and lists every nation on the World map with its direction and distance.</li>
  </ul>
  <p>Still not right? We want to know what stopped you. <button type="button" class="btn ghost small-btn" data-act="ax-barrier">Report a barrier</button></p>`});
{const c=HELP_CH.find(x=>x[0]==='acct');if(c&&!c[2].includes('access')){const i=c[2].indexOf('settings');c[2].splice(i<0?c[2].length:i+1,0,'access');}}
HELP_SUM.access='Text size, fonts, contrast, colour blindness, the map, motion, flashing, buttons and screen readers.';

/* ── the search, and the words in French ── */
{const e=UX_SETTINGS.find(x=>x.v==='focus:set-access');if(e)Object.assign(e,{l:'Accessibility: contrast and colour blindness',words:e.words+' maximum protanopia deuteranopia tritanopia greyscale focus ring'});}
UX_SETTINGS.push(
  {v:'focus:set-ax-quick',l:'Accessibility: quick set-ups',g:'Settings',words:'accessibility easier to read easier to tap calmer colour blind screen reader',view:'settings',target:'#set-ax-quick'},
  {v:'focus:set-ax-text',l:'Text size and reading font',g:'Settings',words:'text size font bigger larger zoom dyslexia atkinson lexend line spacing reading ruler',view:'settings',target:'#set-ax-text'},
  {v:'focus:set-ax-motion',l:'Motion and flashing',g:'Settings',words:'motion animation reduce none flashing epilepsy photosensitive',view:'settings',target:'#set-ax-motion'},
  {v:'focus:set-ax-touch',l:'Button size',g:'Settings',words:'buttons bigger tap targets touch',view:'settings',target:'#set-ax-touch'},
  {v:'focus:set-ax-map',l:'Map borders, names and flat map',g:'Settings',words:'map borders thicker names bigger flat terrain',view:'settings',target:'#set-ax-map'},
  {v:'focus:set-ax-sr',l:'Screen reader mode',g:'Settings',words:'screen reader blind voiceover talkback nvda jaws narrator',view:'settings',target:'#set-ax-sr'},
  {v:'focus:set-ax-help',l:'Report an accessibility barrier',g:'Settings',words:'accessibility barrier report problem screen reader',view:'settings',target:'#set-ax-help'});
for(const [k,v] of Object.entries({'Quick set-ups':'Réglages rapides','Easier to read':'Plus facile à lire','Easier to tap':'Plus facile à toucher','Calmer':'Plus calme','Colour-blind':'Daltonisme','Screen reader':'Lecteur d’écran',
  'How it looks':'Aperçu','Your device':'Votre appareil','Text':'Texte','Text size':'Taille du texte','Smallest text':'Texte le plus petit','As drawn':'Tel quel','Reading font':'Police de lecture','Your device’s':'Celle de l’appareil',
  'Plain headings':'Titres simples','Roomier lines':'Lignes plus aérées','Reading ruler':'Règle de lecture','Contrast and colour':'Contraste et couleur','Contrast':'Contraste','Standard':'Standard','More':'Plus','Maximum':'Maximum',
  'Colour blindness':'Daltonisme','Red-weak':'Rouge faible','Green-weak':'Vert faible','Blue-weak':'Bleu faible','Greyscale':'Niveaux de gris','Strong focus ring':'Contour de focus marqué',
  'The map':'La carte','Thicker borders':'Frontières plus épaisses','Bigger names':'Noms plus grands','More names':'Plus de noms','Flat map':'Carte plate','Motion and flashing':'Mouvement et clignotements',
  'Motion':'Mouvement','Full':'Complet','Reduced':'Réduit','None':'Aucun','No flashing':'Aucun clignotement','Buttons and touch':'Boutons et toucher','Button size':'Taille des boutons','Normal':'Normale','Bigger':'Plus grands','Biggest':'Les plus grands',
  'Screen readers':'Lecteurs d’écran','Screen reader mode':'Mode lecteur d’écran','Something still in the way?':'Encore un obstacle ?','Report a barrier':'Signaler un obstacle','Accessibility in How to play':'L’accessibilité dans Comment jouer',
  'Follow my device':'Suivre mon appareil','The map as a list':'La carte sous forme de liste','Nation':'Nation','Direction':'Direction','Distance':'Distance','Land':'Terres','Population':'Population','With you':'Avec vous'}))if(!(k in FR_UI))FR_UI[k]=v;

try{axApply();}catch(e){console.error(e);}

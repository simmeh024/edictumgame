/* ───────── Settings › Numbers and units (31 December 2026) ─────────
   A tab of its own in Look and feel, after Accessibility (docs/numbers-units.md). The choices themselves, and the way they
   are applied, are in 2026-12-31-numbers-core.js. Here: quick sets, what the browser suggests (an offer, never applied by
   itself), a sample, the choices, where they are kept, and the full number shown under the pointer.
   A sample on a button is written the way that button would write it (fmuWith), so it is marked data-no-tr and nothing
   rewrites it again; the sample card is ordinary text of the game, rewritten like any page. */
SG_TABS.splice((i=>i<0?SG_TABS.length:i+1)(SG_TABS.findIndex(t=>t[0]==='access')),0,['numbers','Numbers and units']);
SG_RESET.add('numbers');
const FMU_PRE=[['us','American',{nm:'us',sp:'us',d:'us',c:'12',u:'mi',t:'f',r:'in'}],['gb','British',{nm:'us',sp:'us',d:'gb',c:'24',u:'mi',t:'c',r:'mm'}],
  ['eu','European',{nm:'eu',sp:'eu',d:'gb',c:'24',u:'km',t:'c',r:'mm'}],['in','Indian',{nm:'in',sp:'us',d:'gb',c:'12',u:'km',t:'c',r:'mm'}]];
/* on a page in French or Spanish the names are that language's own, and a date never puts the month first */
function fmuFit(o){const r={...o};if(FMUX.lang!=='en'){delete r.nm;if(r.d==='us')r.d='gb';}if('sp' in r&&r.sp===fmuOwnSep())r.sp='';return r;}
const fmuOwnSep=()=>FMUX.lang==='fr'?'sp':'us';
const fmuIs=o=>Object.entries(fmuFit(o)).every(([k,v])=>NUMP[k]===v);
/* a text as it would read with these choices */
function fmuWith(o,fn){
  const p={...NUMP},on=FMUX.on,sep=FMUX.sep;Object.assign(NUMP,numpClean({...NUMP,...o,tp:'0'}));fmuRefresh();FMUX.on=true;FMU_CACHE.clear();
  try{return fmuText(fn(),false);}finally{Object.assign(NUMP,p);FMUX.on=on;FMUX.sep=sep;FMU_CACHE.clear();}
}
/* the sample's date and currency in the page's language */
const fmuDay=()=>FMUX.lang!=='en'&&frTr('31 Dec 2026')||'31 Dec 2026';
const fmuCrowns=n=>FMUX.lang==='en'?plural(n.currency):frCurFr(plural(n.currency));
const fmuTag=t=>`<span data-no-tr>${esc(t)}</span>`;
const FMU_T0=()=>Date.UTC(2026,11,31,14,5)+new Date(Date.UTC(2026,11,31,14,5)).getTimezoneOffset()*60000;
/* (in French and Spanish a sample has no currency to tell money by, so its style is set for both) */
const fmuBigW=(o,v,k)=>fmuWith(k==='m'&&o.m?{...o,n:o.m}:o,()=>numAs(v,k,()=>k==='m'?(v/1e12).toFixed(2)+' trillion':(v/1e9).toFixed(2)+' billion'));

/* what the browser's language usually writes */
function fmuBrowser(){
  try{
    const l=(navigator.languages&&navigator.languages[0])||navigator.language;if(!l)return null;
    const P=new Intl.NumberFormat(l).formatToParts(1234567.8),g=(P.find(x=>x.type==='group')||{}).value||',',d=(P.find(x=>x.type==='decimal')||{}).value||'.';
    const R=(new Intl.Locale(l).maximize().region)||'',D=new Intl.DateTimeFormat(l,{year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date()).map(x=>x.type);
    const o={nm:/^(IN|PK|BD|NP|LK)$/.test(R)?'in':'us',sp:d===','?(g==='.'?'eu':'sp'):/[’']/.test(g)?'ch':'us',d:D.indexOf('year')<D.indexOf('day')?'iso':D.indexOf('month')<D.indexOf('day')?'us':'gb',
      c:new Intl.DateTimeFormat(l,{hour:'numeric'}).resolvedOptions().hour12?'12':'24',u:/^(US|GB|LR|MM)$/.test(R)?'mi':'km',t:/^(US|LR|BS|BZ|KY|PW|FM|MH)$/.test(R)?'f':'c',r:/^(US|LR)$/.test(R)?'in':'mm'};
    let nm=l;try{nm=new Intl.DisplayNames([uiLang()],{type:'language'}).of(l)||l;}catch(e){}
    return {o:fmuFit(o),nm:nm.charAt(0).toUpperCase()+nm.slice(1)};
  }catch(e){return null;}
}
/* five samples of a set, for its button and for the offer */
function fmuLine(o){
  const L=FMUX.lang==='en',a=[fmuWith(o,()=>'1,234.56')];if(L)a.push(fmuBigW({n:'w',dc:'a',...o},1.17e9,'p'));
  a.push(fmuWith(o,fmuDay),fmuWith(o,()=>fmtTime(FMU_T0())),(o.u==='mi'?L?'miles':FMUX.lang==='es'?'millas':'miles':'km')+', '+(o.t==='f'?'°F':'°C'));return a;
}
function fmuPresets(){
  return `<section class="sg-card" id="set-fmu-pre"><h3 class="sg-ch">Quick sets</h3>
    <p class="hint fs-hint">Each sets the names, the separators, dates, the clock and the units below at once. The game starts with American numbers, and with the day first, 24 hours, kilometres and Celsius.</p>
    <div class="ax-pres">${FMU_PRE.map(([k,l,o])=>{const on=fmuIs(o);return `<button type="button" class="ax-pre fmu-pre${on?' on':''}" id="fmu-pre-${k}" data-act="fmu-pre" data-v="${k}" aria-pressed="${on}"><b>${l}</b><span data-no-tr>${fmuLine(fmuFit(o)).map(esc).join(' · ')}</span></button>`;}).join('')}</div></section>`;
}
function fmuOffer(){
  if(FMU_PRE.some(p=>fmuIs(p[2])))return '';const b=fmuBrowser();if(!b||fmuIs(b.o))return '';
  return `<section class="sg-card fmu-sug" id="set-fmu-sug"><h3 class="sg-ch">From your browser</h3>
    <p class="hint fs-hint">Your browser is set to this language. This is how people there usually write; nothing changes unless you ask for it.</p>
    <p class="fmu-sug-l" data-no-tr><b>${esc(b.nm)}</b><span>${fmuLine(b.o).map(esc).join(' · ')}</span></p>
    <button type="button" class="btn ghost small-btn" id="fmu-use" data-act="fmu-use">Write them that way</button></section>`;
}
/* the sample: the game's own words, so what stands here is what every page does */
function fmuPreview(n){
  const now=Date.now(),end=Math.floor(now/6e4)*6e4+12e6,R=[['Population',esc(fmtPop(1169.4))+' people'],['Economic output',esc(fmtBig(23.6e12))+' '+esc(curPl(n))+' a year'],
    ['Land','4,120,500 km²'],['Next city','at 1.25 billion people'],['The nearest town','84 km away'],['Climate','12.4 °C, with 640 mm of rain a year'],['Founded',esc(fmtDate(n.founded>0?n.founded:now))],['Now',esc(fmtTime(now))],
    ['The Farm',`ready in <b data-live="build" data-d="${end}">${esc(fmtDur(end-now))}</b>`]];
  return `<section class="sg-card" id="set-fmu-preview"><h3 class="sg-ch">How it looks</h3>
    <dl class="fmu-pv">${R.map(([l,v])=>`<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`;
}
/*@lazy-view*/
function fmuPane(n){
  const en=FMUX.lang==='en',seg=(l,k,opts,cur)=>czSeg(l,'fmt-'+k,opts,cur===undefined?NUMP[k]:cur,'sg-fmt',k),st=(v,k)=>['w','s','f','p'].map(x=>[x,fmuTag(fmuBigW({[k]:x,...(k==='m'?{}:{m:''})},v,k==='m'?'m':'p'))]);
  const sync=fmuSynced(n)?'1':'0',money=fmuBigW({m:''},23.6e12,'m');fmuCurAdd(n);
  return `${sgHead('numbers','','How the game writes amounts, dates, times and measures. It changes what you see, on every page. What you send, and what others see, stays the same.')}
    ${fmuPresets()}${fmuOffer()}${fmuPreview(n)}
    <section class="sg-card" id="set-fmt"><h3 class="sg-ch">Numbers</h3>
      <div class="cz-disp">${en?seg('Names','nm',[['us',fmuTag(fmuBigW({nm:'us',n:'w'},1.17e9,'p'))],['eu',fmuTag(fmuBigW({nm:'eu',n:'w'},1.17e9,'p'))],['in',fmuTag(fmuBigW({nm:'in',n:'w'},1.17e9,'p'))]]):''}
      ${seg('Big numbers','n',st(1.17e9,'n'))}
      ${seg('Sums of money','m',[['','Like people'],...st(23.6e12,'m')])}
      ${seg('Decimals','dc',[['a','Automatic'],['0','0'],['1','1'],['2','2'],['3','3']])}
      ${seg('Separators','sp',['us','eu','sp','ch'].map(x=>[x,fmuTag(fmuWith({sp:x,nm:'us'},()=>'1,234.56'))]),FMUX.sep)}
      ${seg('Currency','cu',[['n',fmuTag(fmuWith({cu:'n',m:''},()=>'1,234 '+fmuCrowns(n)))],['s',fmuTag(fmuWith({cu:'s'},()=>'1,234 '+fmuCrowns(n)))]])}</div>
      ${en?'<p class="hint">American names go million, billion, trillion. The European ones are the older long scale: million, milliard, billion, so a billion there is a million million. The Indian ones count in lakh (a hundred thousand) and crore (ten million).</p>':''}
      <label class="tog"><input type="checkbox" id="fmu-tp" data-fmu="tp"${NUMP.tp==='1'?' checked':''}> Show a rounded number in full</label><p class="hint">Rest the pointer on a number such as ${fmuTag(fmuBigW({n:NUMP.n==='f'?'w':NUMP.n},1.17e9,'p'))}, or tap it.</p></section>
    <section class="sg-card" id="set-fmu-time"><h3 class="sg-ch">Dates and times</h3>
      <div class="cz-disp">${seg('Dates','d',(en?['gb','us','iso']:['gb','iso']).map(x=>[x,fmuTag(fmuWith({d:x},fmuDay))]),!en&&NUMP.d==='us'?'gb':NUMP.d)}
      ${seg('Clock','c',[['24',fmuTag('14:05')],['12',fmuTag('2:05 PM')]])}
      ${seg('Waiting','w',[['d','Time left'],['c','Clock time'],['b','Both']])}</div>
      <p class="hint">Waiting is for what is still under way: ready in 3 hours, ready at a time of day, or both.</p></section>
    <section class="sg-card" id="set-fmu-units"><h3 class="sg-ch">Measures</h3>
      <div class="cz-disp">${seg('Distance and land','u',[['km','Kilometres'],['mi','Miles']])}
      ${seg('Temperature','t',[['c',fmuTag('°C')],['f',fmuTag('°F')]])}
      ${seg('Rain','r',[['mm','Millimetres'],['in','Inches']])}</div></section>
    <section class="sg-card" id="set-fmu-sync"><h3 class="sg-ch">Where these are kept</h3>
      <div class="cz-disp">${czSeg('Use them on','fmu-sy',[['0','This device'],['1','All my devices']],sync,'fmu-sync','')}</div>
      <p class="hint">On all your devices they are kept with your nation, so your phone and your computer write the same way. A device set to itself keeps its own.</p></section>
    <p class="hint">Edicts and stories, and what other players write, keep their own words.</p>`;
}
sgTabSub=(f=>function(k,n){if(k!=='numbers')return f.apply(this,arguments);
  return [fmuWith({},()=>numAs(1.17e9,'p',()=>'1.17 billion')),'1,234.56',fmtTime(FMU_T0()),(NUMP.u==='mi'?'miles':'km')+', '+(NUMP.t==='f'?'°F':'°C')].join(' · ');})(sgTabSub);
sgArrange=(f=>function(R,n){
  const body=R.querySelector('#sg .sg-body'),k=fmuSynced(n)?'nat':'dev';for(const id of ['set-fmt','set-fmu-time','set-fmu-units','set-fmu-pre'])SG_SCOPE[id]=k;
  if(body&&!R.querySelector('#sg-p-numbers')){const d=document.createElement('div');d.className='sg-pane';d.id='sg-p-numbers';d.dataset.sg='numbers';d.setAttribute('role','tabpanel');d.setAttribute('aria-labelledby','sg-tab-numbers');
    try{d.innerHTML=fmuPane(n);}catch(e){console.error(e);}body.appendChild(d);}
  return f.apply(this,arguments);})(sgArrange);
Object.assign(SG_SCOPE,{'set-fmu-preview':'','set-fmu-sug':'','set-fmu-sync':''});
Object.assign(SG_WORDS,{'set-fmt':'numbers format million billion trillion quadrillion milliard billiard lakh crore names short full words decimals separators comma point space money currency symbol scientific powers of ten tooltip exact',
  'set-fmu-pre':'numbers units american british european indian quick sets region locale','set-fmu-sug':'browser language suggestion automatic locale',
  'set-fmu-time':'dates date format time clock 24 hour 12 hour am pm iso countdown time left ready at','set-fmu-units':'units kilometres kilometers miles distance area temperature celsius fahrenheit rain inches millimetres metric imperial',
  'set-fmu-sync':'numbers units devices sync phone computer'});

/* the controls: the choices themselves go through sg-fmt (0930) */
sgReplay=(f=>function(L){const a=(L||[]).filter(x=>x.k==='fmu');for(const x of a)fmuSet(fmuUnpack(x.v));return a.length?f.call(this,L.filter(x=>x.k!=='fmu')):f.apply(this,arguments);})(sgReplay);
function fmuAll(o,m){const was=fmuPack(NUMP);if(fmuSet(fmuFit(o)))sgOffer([{k:'fmu',v:was}],m);}
sgReset=(f=>function(k){if(k!=='numbers')return f.apply(this,arguments);fmuAll(numpClean(null),'Numbers and units is back as it started.');})(sgReset);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="fmu-"]');if(!el)return;const a=el.dataset.act;
  if(a==='fmu-pre'){const p=FMU_PRE.find(x=>x[0]===el.dataset.v);if(p)fmuAll(p[2],`${p[1]} numbers and units.`);}
  else if(a==='fmu-use'){const b=fmuBrowser();if(b)fmuAll(b.o,'Written the way of your browser.');}
  else if(a==='fmu-sync'){const n=S.nation;if(!n)return;sgLS('statehood.fmtsync',el.dataset.v);
    if(el.dataset.v==='1')dmSet(x=>{x.nu=fmuPack(NUMP);},false);render();}
});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.fmu==='tp')fmuSet({tp:t.checked?'1':'0'});});

/* ── a rounded number in full: under the pointer after a moment, or where it is tapped ── */
const FMUT={el:null,t:0,hide:0,node:null,k:-1};
const FMU_SEEN=new RegExp('(\\d[\\d.,’\\u202f]*)(?:[ \\u00a0](lakh crore|lakh|crore|L Cr|Cr|L|Md|Bn|Bd|'+FMU_UNITS+'|[MB])(?![A-Za-zÀ-ÿ])|([MBTk])(?![\\wÀ-ÿ])| × 10['+FMU_SUP+']+)','g');
const FMU_WAS=new RegExp('('+FMU_NUM+')(?:[ \\u00a0]('+FMU_UNITS+')(?![A-Za-zÀ-ÿ])|(M|B|T|k)(?![\\wÀ-ÿ])|( × 10(['+FMU_SUP+']+)))','g');
/* the amount a token of the game's own text stands for: exact when numAs wrote it, else as far as it says */
function fmuFull(m,tr){
  const [,s,w,l,p,x]=m,e=w?fmuExp(w,tr):l?({M:6,B:9,T:12,k:3})[l]:+[...x].map(c=>FMU_SUP.indexOf(c)).join('');
  const key=w?s+' '+Object.keys(FMU_EXP).find(k=>FMU_EXP[k]===e):s+(l||p),o=FMU_EX.get(key);
  return o&&!o.many?{v:o.v,x:true}:{v:fmuVal(s)*Math.pow(10,e),x:false};
}
function fmuTipText(node,at){
  const s=FMUS.get(node),v=node.nodeValue,mine=s&&s.out===v,raw=mine?s.raw:v,tr=FMUX.lang!=='en'&&(mine?s.tr:FR_SET.get(node)===v),L=[...v.matchAll(FMU_SEEN)],i=L.findIndex(m=>at>=m.index&&at<=m.index+m[0].length);if(i<0)return null;
  const W=[...(tr&&!FMUX.on?fmuFrIn(raw):raw).matchAll(FMU_WAS)];if(W.length!==L.length)return null;
  const f=fmuFull(W[i],tr),full=fmuNum(numFull(f.v));return Math.abs(f.v)<1e4?null:{i,t:f.x?full:({fr:'environ ',es:'unos '}[FMUX.lang]||'about ')+full};
}
function fmuCaret(x,y){try{if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);return p&&p.offsetNode?[p.offsetNode,p.offset]:null;}
  if(document.caretRangeFromPoint){const r=document.caretRangeFromPoint(x,y);return r?[r.startContainer,r.startOffset]:null;}}catch(e){}return null;}
function fmuTipOff(){clearTimeout(FMUT.t);clearTimeout(FMUT.hide);FMUT.node=null;FMUT.k=-1;if(FMUT.el)FMUT.el.hidden=true;}
function fmuTipAt(x,y,stay){
  const c=fmuCaret(x,y);if(!c||c[0].nodeType!==3||!/\d/.test(c[0].nodeValue))return fmuTipOff();
  const p=c[0].parentElement;if(!p||p.closest('[title],textarea,input,[contenteditable],.fmu-tip'))return fmuTipOff();
  const r=document.createRange();r.selectNodeContents(c[0]);const near=[...r.getClientRects()].some(b=>x>=b.left-2&&x<=b.right+2&&y>=b.top-2&&y<=b.bottom+2);const o=near?fmuTipText(c[0],c[1]):null;if(!o)return fmuTipOff();
  if(FMUT.node===c[0]&&FMUT.k===o.i&&FMUT.el&&!FMUT.el.hidden)return;
  if(!FMUT.el){const d=document.createElement('div');d.className='fmu-tip';d.setAttribute('role','tooltip');d.setAttribute('data-no-tr','');document.body.appendChild(d);FMUT.el=d;}
  FMUT.node=c[0];FMUT.k=o.i;const el=FMUT.el;el.textContent=o.t;el.hidden=false;const w=el.offsetWidth,h=el.offsetHeight;
  el.style.left=Math.max(8,Math.min(window.innerWidth-w-8,x-w/2))+'px';el.style.top=(y-h-14<8?y+20:y-h-14)+'px';
  clearTimeout(FMUT.hide);if(stay)FMUT.hide=setTimeout(fmuTipOff,4000);
}
document.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||NUMP.tp!=='1')return;clearTimeout(FMUT.t);if(e.buttons)return fmuTipOff();
  const t=e.target,x=e.clientX,y=e.clientY;if(!t||!t.firstChild||t.closest&&t.closest('canvas'))return FMUT.node&&fmuTipOff();
  FMUT.t=setTimeout(()=>fmuTipAt(x,y,false),FMUT.node?60:350);},{passive:true});
document.addEventListener('pointerup',e=>{if(e.pointerType!=='touch'||NUMP.tp!=='1')return;const t=e.target;
  if(!t||!t.closest||t.closest('a,button,input,select,textarea,label,summary,[data-act],[role="button"],[role="tab"]'))return fmuTipOff();fmuTipAt(e.clientX,e.clientY,true);},{passive:true});
document.addEventListener('scroll',()=>{if(FMUT.node)fmuTipOff();},{passive:true,capture:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&FMUT.node)fmuTipOff();});

HELP_EXT.push({k:'numbers',t:'Numbers and units',body:()=>fmuHelp()});
function fmuHelp(){
  return `<p>Settings › <button type="button" class="linkish" data-act="sg-jump" data-to="#set-fmt">Numbers and units</button> chooses how the game writes amounts, dates, times and measures. Quick sets put them all the American, British, European or Indian way at once.</p>
  <ul class="help-list">
    <li><b>Numbers</b>: the names of big numbers, words or short forms, how many decimals, the separators, and money by its currency’s name or symbol.</li>
    <li><b>Dates and times</b>: the order of a date, 12 or 24 hours, and whether a wait shows the time left, the time it ends, or both.</li>
    <li><b>Measures</b>: kilometres or miles, Celsius or Fahrenheit, and rain in millimetres or inches.</li>
  </ul><p>A rounded number shows in full when you rest the pointer on it, or tap it. The choices change what you see, never what others see.</p>`;
}
HELP_SUM.numbers='Number names, separators, currency, dates, the clock, miles or kilometres, Celsius or Fahrenheit.';
/* for the browser tests */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.fmu=()=>({P:NUMP,X:FMUX,set:fmuSet,pack:fmuPack,text:fmuText,tip:fmuTipText,tipAt:fmuTipAt,browser:fmuBrowser});}catch(e){}

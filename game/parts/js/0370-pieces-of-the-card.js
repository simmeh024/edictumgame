Object.assign(FR_UI,FR_MORE.u);for(const [k,v] of Object.entries(FR_MORE.d||{}))if(!(k in FR_UI))FR_UI[k]=v;
/* the swap reads the page's language: French (FR_UI, FR_MORE.p) or Spanish (ES_MORE, from es.js). The French the parts
   add keeps going to FR_UI, so a Spanish page never shows it. Spanish keeps its numbers as written (1,234.5, as in
   Mexico), its marks without the French spaces, and is singular for exactly 1 only */
const UI_ES=uiLang()==='es',UI_D=UI_ES?ES_MORE.d||{}:FR_UI,UI_P=(UI_ES?ES_MORE:FR_MORE).p||[];
/* French spacing: a no-break space before ? ! : ; » and after «, so the mark never starts a line */
const frSp=s=>UI_ES?s:s.replace(/ ([?!:;\u00bb])/g,'\u00a0$1').replace(/\u00ab /g,'\u00ab\u00a0');
/* FR_RAW: the numbers stay as written here, because Settings › Numbers and units rewrites them after this (fmuText) */
let FR_RAW=typeof fmuRefresh==='function'&&fmuRefresh();
const frNum=s=>UI_ES||FR_RAW?s:s.replace(/,/g,'\u202f').replace(/\.(?=\d)/,',');
const frNumVal=s=>parseFloat(String(s).replace(/,/g,'').replace('\u2212','-'));
/* {c}: only the player's own currency word, singular or plural, so "3 billion people" never reads as money */
function frCurOk(v){try{const c=S.nation&&S.nation.currency||'crown';return v===c||v===plural(c);}catch(e){return false;}}
const frCurFr=v=>v==='crown'||v==='crowns'?(UI_ES?'corona':'couronne')+(v==='crowns'?'s':''):v;
let FR_PATS=null;const FR_CACHE=new Map();
function frPats(){
  if(FR_PATS)return FR_PATS;FR_PATS=[];
  for(const [en,fr] of UI_P){
    const names=[];let re='^',lit='';
    for(const part of en.split(/(\{[ntxc]\d?\})/)){
      const m=/^\{([ntxc])(\d?)\}$/.exec(part);
      if(m){names.push(m[1]+m[2]);re+=m[1]==='n'?'([+\\u2212-]?\\d[\\d,]*(?:\\.\\d+)?)':m[1]==='c'?'([^\\s,.;:]+)':'(.+?)';}
      else{re+=part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');if(part.length>lit.length)lit=part;}
    }
    if(lit.trim().length<2&&!names.includes('c'))continue; // a pattern of slots alone would match anything
    try{FR_PATS.push({re:new RegExp(re+'$'),names,fr,lit});}catch(e){}
  }
  return FR_PATS;
}
/* the French for one text (spaces already folded), or '' when there is none */
function frTr(k,dep){
  dep=dep||0;const t=UI_D[k];
  if(t)return t===k?'':frSp(t);
  if(dep>2||!/[A-Za-z]/.test(k))return '';
  const c=FR_CACHE.get(k);if(c!==undefined)return c;
  let r='';
  for(const P of frPats()){
    if(!k.includes(P.lit))continue;const m=P.re.exec(k);if(!m)continue;
    const g={};P.names.forEach((nm,i)=>{g[nm]=m[i+1]});
    if(P.names.some(nm=>nm[0]==='c'&&!frCurOk(g[nm])))continue;
    r=frSp(P.fr.replace(/\{([ntxc]\d?)(?:\?([^|}]*)(?:\|([^}]*))?)?\}/g,(all,nm,one,many)=>{
      const v=g[nm];if(v===undefined)return all;
      if(one!==undefined){const a=Math.abs(frNumVal(v)),few=UI_ES?a===1:a<2;return many===undefined?(few?'':one):(few?one:many);}
      return nm[0]==='n'?frNum(v):nm[0]==='t'?(frTr(v.trim(),dep+1)||v):nm[0]==='c'?frCurFr(v):v;
    }));
    if(r===k)r='';
    break;
  }
  if(FR_CACHE.size>5000)FR_CACHE.clear();
  FR_CACHE.set(k,r);return r;
}
/* what the swap last wrote into each text and attribute: the observer sees that write too, and must leave it be */
const FR_SET=new WeakMap();
/* where nothing is swapped: the player's own words, code and styles */
const FR_NO='[data-no-tr],textarea,script,style,[contenteditable]';
const FR_ATTRS=['placeholder','title','aria-label'];
/* a new or changed part of the page: the browser's own walker finds its texts and a selector its labelled elements,
   which on a phone costs a fraction of visiting every element in script; the costlier ancestor check runs only for a
   text that has French */
function frWalk(root){
  if(!root)return;
  if(root.nodeType===3){frText(root);return}
  if(root.nodeType!==1||root.closest(FR_NO))return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let n=w.nextNode();n;n=w.nextNode())frText(n);
  frAttrs(root);for(const el of root.querySelectorAll('[placeholder],[title],[aria-label]'))frAttrs(el);
}
function frAttrs(el){
  for(const a of FR_ATTRS){const v=el.getAttribute(a);if(!v)continue;
    const w=FR_SET.get(el);if(w&&w[a]===v)continue;
    const t=frTr(v.replace(/\s+/g,' ').trim());if(!t||t===v||el.closest('[data-no-tr]'))continue;
    (w||FR_SET.set(el,{}).get(el))[a]=t;el.setAttribute(a,t);}
}
function frText(node){
  const v=node.nodeValue;if(!v||FR_SET.get(node)===v)return;
  const k=v.replace(/\s+/g,' ').trim();if(!k||k.length>2000)return;
  let t=frTr(k);if(!t)return;
  const p=node.parentNode;if(p&&p.closest&&p.closest(FR_NO))return;
  // an option without a value is worth its text: keep the English as its value, so the choice saved is never the French
  if(p&&p.tagName==='OPTION'&&!p.hasAttribute('value'))p.setAttribute('value',k);
  // data-fr, data-es: this element's own French or Spanish, where the usual word does not fit (the passport's round Tilt button)
  const own=p&&p.dataset&&p.dataset[UI_ES?'es':'fr'];if(own)t=own;
  const nv=v.match(/^\s*/)[0]+t+v.match(/\s*$/)[0];
  if(nv!==v){FR_SET.set(node,nv);node.nodeValue=nv;}
}
function frStart(){
  if(uiLang()==='en'||typeof MutationObserver==='undefined')return;
  document.documentElement.lang=uiLang();
  const go=()=>{frWalk(document.body);new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')frText(m.target);else if(m.type==='attributes')frAttrs(m.target);else for(const n of m.addedNodes)frWalk(n)}}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','title','aria-label']})};
  if(document.body)go();else document.addEventListener('DOMContentLoaded',go);
}
frStart();
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-act="ui-lang"]');if(!b)return;const l=b.dataset.v;if(l===uiLang())return;setUiLang(l);location.reload()});
const TUT_HON='statehood.tuthon.v1';
const tutHonHid=n=>{try{return !!n&&localStorage.getItem(TUT_HON)===String(n.seed);}catch(e){return false;}};
function tutHonHide(on){const n=S.nation;if(!n)return;try{localStorage.setItem(TUT_HON,on?String(n.seed):'');}catch(e){}}
const tutAside=n=>!!(n&&n.tut&&n.tut.p===1);
/* a group's state: its tasks (st), those that count (core: all but the charter's signing), how many are done and
   needed, whether it is full (done >= need) and whether its bonus is paid */
function tutGroup(n,L,cheap){
  const st=tutState(n,L,cheap),core=st.filter(x=>!x.s.ack),done=core.filter(x=>x.ok).length,need=Math.min(L.need||core.length,core.length);
  return {L,st,core,done,need,full:done>=need,paid:!!L.c&&tutChOf(n).includes(L.c)};
}
const tutEst=(n,cheap)=>tutGroup(n,tutL('establish'),cheap);
const tutEstDone=n=>{try{return !!n&&tutEstCoreOk(n);}catch(e){return false;}};
const tutDone=(n,L)=>tutState(n,L).every(x=>x.ok);
/* why a task the nation could do is not one to do right now ('' when it is) */
function tutWait(n,s){if(!s.ready)return '';try{return s.ready(n)||'';}catch(e){return '';}}
function tutCityReady(n){
  try{const T=territory(),mi=T.byId[myId()];if(mi===undefined)return '';
    if(Math.min(maxCities(T,mi),MAX_CITIES)<=cityList(n).filter(c=>!c.cq).length)return 'Every city your nation may found stands already.';
    if(!nvxCitySite(T,mi))return 'Needs a hex of your own where a city may stand: claim more land first.';
    const st=stockNow(n,Date.now()),short=Object.entries(CITY_COST).filter(([r,v])=>num0(st[r])<v);
    if(short.length)return `Founding costs ${costText(CITY_COST)}: ${list(short.map(([r,v])=>`${Math.ceil(v-num0(st[r]))} ${r}`))} more to go.`;
  }catch(e){}return '';
}
function tutPhase(n){
  if(cellOf(n.loc)<0&&!OBS)return 'fold';
  const E=tutEst(n,true);if(!E.full)return 'est';
  const c=E.st.find(x=>x.s.ack);
  if(Date.now()-TUT.sealAt<TUT_SEAL_MS||c&&!c.ok&&!tutAside(n)&&!tutLater(n))return 'sign';
  const F=tutGroup(n,tutL('future'),true);
  return !F.full&&!F.paid?'fut':'next';
}
/* the group the card shows, for the links that lead to it (null: the next steps, or no card) */
function tutCur(n){if(!n||n.npc||tutHid(n))return null;try{const ph=tutPhase(n);return ph==='fut'?tutL('future'):ph==='next'?null:tutL('establish');}catch(e){return null;}}
/* up to three next steps, in order: the main path, the charter (when it is not shown on its own), Build your future,
   naming the capital, the region while its part is open, the rest of Make it your own, a bonus task (once the main
   path is done), the region, the ledger */
function tutPicks(n,ph){
  const out=[],seen=new Set(),est=tutEstDone(n);
  const push=(G,x)=>{if(out.length>=3||seen.has(x.k)||x.ok||x.lock||x.s.after&&!est||tutWait(n,x.s))return;seen.add(x.k);out.push({...x,L:G.L});};
  const G=k=>tutGroup(n,tutL(k),true),E=G('establish'),F=G('future'),R=G('region'),O=G('own'),B=G('bonus'),A=G('ambitions');
  for(const x of E.core)push(E,x);
  if(E.full&&ph!=='sign')for(const x of E.st)if(x.s.ack)push(E,x);
  if(ph!=='fut'&&!F.full&&!F.paid)for(const x of F.core)push(F,x);
  for(const x of O.core)if(x.k==='city')push(O,x);
  if(!R.full&&!R.paid)for(const x of R.core)push(R,x);
  for(const x of O.core)push(O,x);
  /* To the Moon joins the next steps from the Space Port's milestone */
  if(tutSpAt(n)){const SP=G('space'),BY=G('beyond');for(const x of SP.core)push(SP,x);for(const x of BY.core)push(BY,x);}
  if(E.full)for(const x of B.core)push(B,x);
  if(ph!=='fut')for(const x of F.core)push(F,x);
  for(const x of R.core)push(R,x);
  for(const x of A.core)push(A,x);
  return out;
}

/* ── pieces of the card ── */
const TUT_SVG=(d,w)=>`<svg viewBox="0 0 24 24" width="${w||22}" height="${w||22}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const TUT_PATH={rocket:'<path d="M12 3c3 2 4.5 5 4.5 9l-1.5 4h-6L7.5 12c0-4 1.5-7 4.5-9z"/><circle cx="12" cy="10" r="1.6"/><path d="M9 15.5L6.5 19H9.5M15 15.5l2.5 3.5h-3M11 19.5l1 2 1-2"/>',castle:'<path d="M4 21V9l3 2V7l2-2 2 2V5h2v2l2-2 2 2v4l3-2v12z"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>',hex:'<path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z"/>',
  hammer:'<path d="M15 4l5 5-2.5 2.5-5-5z"/><path d="M12.5 6.5L4 15v4h4l8.5-8.5"/>',scroll:'<path d="M7 4h11a2 2 0 0 1 2 2v1h-4"/><path d="M16 7v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1h10"/><path d="M7 4a2 2 0 0 0-2 2v11"/><path d="M9 9h4M9 13h4"/>',
  city:'<path d="M3 21h18"/><path d="M5 21V10l5-3v14"/><path d="M10 21V4l9 4v13"/><path d="M13 9h3M13 13h3M13 17h3"/>',scales:'<path d="M12 4v16M8 20h8"/><path d="M5 7h14"/><path d="M5 7l-2.5 6a2.5 2.5 0 0 0 5 0z"/><path d="M19 7l-2.5 6a2.5 2.5 0 0 0 5 0z"/>',
  compass:'<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',passport:'<rect x="5" y="3.5" width="14" height="17" rx="1.5"/><circle cx="12" cy="10" r="3"/><path d="M9 16h6"/>',
  flag:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',paper:'<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M7 8h7M7 11h7M7 14h4"/>',
  chat:'<path d="M4 5h16v11H9l-5 4z"/>',mail:'<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="M4 7l8 6 8-6"/>',medal:'<circle cx="12" cy="14" r="5"/><path d="M9 3l3 6 3-6"/>',
  columns:'<path d="M3 9l9-5 9 5z"/><path d="M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 20h18"/>',person:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',quill:'<path d="M20 4c-7 1-11 6-12 13l-2 3"/><path d="M8 17c4 0 8-3 10-8"/>',
  star:'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',close:'<path d="M6 6l12 12M18 6L6 18"/>',
  gift:'<rect x="3.5" y="9" width="17" height="11.5" rx="1"/><path d="M12 9v11.5M3.5 13h17"/><path d="M12 9C10.5 5.5 6.5 5 6.5 7.5S9 9 12 9zM12 9c1.5-3.5 5.5-4 5.5-1.5S15 9 12 9z"/>'};
const TUT_TICO={settle:'castle',land:'hex',build:'hammer',issue:'scroll',charter:'scroll',city2:'city',trade:'scales',exp:'compass',stamp:'passport',dsp:'paper',rch:'chat',dm:'mail',games:'medal',asm:'columns',
  city:'flag',ruler:'person',portrait:'person',culture:'quill',flag:'flag',cust:'flag',shop:'star'};
const TUT_GICO={establish:'castle',future:'compass',region:'columns',own:'flag',bonus:'gift',space:'rocket',beyond:'rocket',ambitions:'star'};
const tutIco=(s,L,w)=>TUT_SVG(TUT_PATH[TUT_TICO[s.k]||TUT_GICO[L.k]||'star'],w);
const TUT_HEX='<svg class="tut-hx" viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" focusable="false"><path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z" fill="currentColor"/></svg>';
/* a task's reward: a land token and each resource with its icon (or "n of each resource") */
const tutTokChip=lc=>`<span class="tut-tok" title="${lc} land ${lc===1?'credit':'credits'}">${TUT_HEX}+${lc} land</span>`;
const tutResChips=g=>{const e=Object.entries(g||{}).filter(([r,v])=>v>0),same=e.length>=5&&e.every(([r,v])=>v===e[0][1]);
  return same?`<span class="tut-res">${e[0][1]} of each resource</span>`:e.map(([r,v])=>{const nm=tutCall(()=>resName(r),r);return `<span class="tut-res" title="${v} ${esc(nm)}">${resIco(r,'s')}${v}<span class="tut-rn"> ${esc(nm)}</span></span>`;}).join('');};
function tutRw(s){
  if(s.own)return `<span class="tut-rw">${GL_TAG}</span>`;
  const w=tutWins(s);
  return `<span class="tut-rw" title="Earns ${esc(tutRwText(s.lc||1,s.gift).slice(1))}${s.mapc?`, ${w.length?'':'and '}the ${esc(s.mapcN)} map colour`:''}${w.length?`, ${esc(list(w))}`:''}">${tutTokChip(s.lc||1)}${tutResChips(s.gift)}${s.mapc?`<span class="tut-res"><i class="tut-mc" style="--hx:${s.mapc}" aria-hidden="true"></i>${esc(s.mapcN)}</span>`:''}${tutWinChips(s)}</span>`;
}
/* what a task gives besides land and materials (tutWins), as chips beside the materials: TUT_PT_ART draws a piece for
   the portrait, and a person stands in for any piece without a drawing */
const TUT_PT_ART={};
const tutWinChips=s=>(s.u||[]).map(id=>{const U=UNLOCKS[id];return U?`<span class="tut-res tut-rw-u" title="${esc(tutUName(id))}">${tutArt(id)}${esc(U.n)}</span>`:'';}).join('')
  +(s.pt?tutCall(()=>`<span class="tut-res tut-rw-u" title="${esc(tutPtName(s))}">${TUT_PT_ART[s.pt]||TUT_SVG(TUT_PATH.person,16)}${esc(ptPieceName(s.pt))}</span>`,''):'');
/* why a task cannot be done yet, beside it, with the way to a sign-in where that is what it waits for */
const tutReq=t=>t?`<span class="tut-req">${TUT_SVG(TUT_PATH.lock,14)}<span>${esc(t)}</span></span>${/sign-in/.test(t)?' <button type="button" class="linkish small tut-req-go" data-act="acct-open">Link a sign-in</button>':''}`:'';
function tutBtn(n,s,cls,pri){
  const b=esc(tutTxt(s.b,n)),c=`btn${pri?'':' ghost small-btn'}${cls?' '+cls:''}`;if(s.act)return `<button type="button" class="${c}" data-act="${s.act}">${b}</button>`;
  return `<button type="button" class="${c}" data-act="${s.to?'tut-go':'go'}" data-v="${esc(tutTxt(s.v,n))}"${s.to?` data-to="${s.to}"`:''}${s.cu?' data-cu-jump="1"':''}>${b}</button>`;
}
/* a row of a group's list (How to play, Other things to try) */
function tutRow(n,x,me){
  const s=x.s,why=x.ok?'':x.lock||(me?tutWait(n,s):'');
  return `<li class="${x.ok?'done':x.lock?'later':''}" data-k="${s.k}"><span class="stp-i" aria-hidden="true">${x.ok?'✓':''}</span><span class="stp-x"><b>${esc(tutTxt(s.t,n))}</b>${x.ok?'<span class="hint">Done</span>':`<span class="hint">${esc(tutTxt(s.h,n)||'')}</span>${tutReq(why)}${tutRw(s)}`}</span>${x.ok||!me||x.lock?'':tutBtn(n,s)}</li>`;
}
const tutGroupWord=L=>L.k==='establish'?'Main path':L.k==='future'?'Build your future':L.k==='region'?'Your region':L.k==='own'?'Make it your own':L.k==='bonus'?'Bonus task':L.k==='space'?'To the Moon':L.k==='beyond'?'Beyond the Moon':'Ambitions';
const tutBonusLine=(n,L)=>{
  if(L.unl)return tutUnlLine(n,L);
  if(!L.bonus)return '';const paid=tutChOf(n).includes(L.c),lead=paid?'Done, and paid':{establish:'Sign the charter to finish the main path',future:'Any two done',region:'Any three done',ambitions:'Fill the whole ledger'}[L.k]||'Finish it';
  return `<div class="tut-bn${paid?' is-paid':''}"><span class="tut-bn-l">${esc(lead)}</span><span class="tut-rw">${tutTokChip(L.bonus.lc||0)}${tutResChips(L.bonus.gift)}</span>${tutGrpU(L).map(id=>tutDesignPill(n,id)).join('')}</div>`;};
/* a design drawn small, for the ribbons, the ledger and Coming up: each kind as Customise shows it */
const TUT_ACC={lamplight:['#ad420f','#f0915a'],porphyry:['#7d2a52','#e08bb5'],inkwell:['#2c4a8c','#90a8e8']};
function tutArt(id){
  const U=UNLOCKS[id]||{},k=id.slice(id.indexOf('-')+1);
  return tutCall(()=>{switch(U.k){
    case 'charge':case 'emblem':return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${czCharge(k,'var(--ink-2)','var(--sheet)',1)}</svg>`;
    case 'accent':{const a=TUT_ACC[k];return a?`<i class="tut-unl-sw" style="--sw:${a[0]};--swd:${a[1]}" aria-hidden="true"></i>`:'';}
    case 'pptint':{const t=PP_TINT[id];return t?`<i class="tut-unl-sw tut-unl-sq" style="--sw:${t[0]};--swd:${t[0]};border-color:${t[1]}" aria-hidden="true"></i>`:'';}
    case 'ppink':{const c=PP_INK[id];return c?`<i class="tut-unl-sw tut-unl-ink" style="--sw:${c};--swd:${c}" aria-hidden="true"></i>`:'';}
    case 'seal':return `<span class="dm-wax ${id} tut-unl-wax" aria-hidden="true"></span>`;
    case 'paper':return `<span class="lp-sw ${id} tut-unl-lp" aria-hidden="true"><i></i><i></i></span>`;
    case 'frame':{const fl=tutCall(()=>S.nation&&S.nation.flag?flagSVG(S.nation.flag,''):'','');return `<span class="tut-unl-fr" aria-hidden="true">${czFramed(id,fl||'<span class="tut-unl-fl"></span>')}</span>`;}
    case 'pattern':return `<span class="tut-unl-pt" aria-hidden="true">${czPatSVG(id,1,1).replace('viewBox="0 0 1000 320"','viewBox="860 110 112 86"')}</span>`;
    case 'ppshape':return `<svg class="tut-unl-ps" viewBox="0 0 122 66" aria-hidden="true" focusable="false">${ppStampBody({sh:id,bd:'pb-single',ink:'pi-violet',ic:'',t1:'',t2:'',nm:U.n},0,'tutps',false)}</svg>`;
    case 'title':return '';
  }return TUT_SVG(TUT_PATH.gift,18);},'');
}
/* a design as a pill: drawn, named and said what it is; an epithet as it reads after the nation's name */
function tutDesignPill(n,id){
  const U=UNLOCKS[id];if(!U)return '';
  if(U.k==='title')return `<span class="tut-ep" title="An epithet: it follows your nation’s name"><span class="tut-ep-n">${esc((n&&n.name)||'Your nation')}</span> <i>${esc(U.n)}</i></span>`;
  return `<span class="tut-unl-i">${tutArt(id)}${esc(U.n)} <span class="hint">${esc(TUT_KW[U.k]||'design')}</span></span>`;
}
/* what finishing every task of a group with designs to unlock (L.unl) earns */
function tutUnlLine(n,L){
  const done=!!(n&&n.tut)&&(tutUnlAll(n,L)||tutCall(()=>tutDone(n,L),false));
  return `<div class="tut-unl"><span>${done?'Done: yours in Customise.':'Finish every one to unlock:'}</span>${L.unl.map(id=>tutDesignPill(n,id)).join('')}</div>`;
}
/* a section of the ledger and the design it unlocks once full */
const tutSecLine=(n,k)=>{const x=tutSecU().find(x=>x[0]===k);if(!x)return '';const full=!!(n&&n.tut)&&tutSecAll(n,k);
  return `<div class="tut-unl tut-sec-u"><span>${full?'Section filled: yours in Customise.':'Fill this section to unlock:'}</span>${tutDesignPill(n,x[2])}</div>`;};
const tutEarned=(n,L)=>tutLcOf(n).filter(k=>tutTasks(L,n).some(s=>s.k===k)).reduce((a,k)=>a+tutTaskLc(k),0);
const tutAn=w=>/^[aeiou]/i.test(String(w))?'an':'a';
const tutBld1=n=>{for(const c of n.cities||[])for(const b of c.b||[])if(BUILDINGS[b.k])return {c,b,B:BUILDINGS[b.k]};return null;};
const tutHeld=n=>{try{const T=territory(),i=T.byId[myId()];if(i===undefined)return 0;let k=0;for(let c=0;c<MAP.N;c++)if(T.owner[c]===i)k++;return k;}catch(e){return 0;}};
/* the four seals of the main path, each with what it stands for. A wax seal (scalloped) once done, pressed in with a
   short animation the first time this device shows it done (TUT_SEALS keeps which it has shown) */
const TUT_SEALS='statehood.tutseals.v1';
const TUT_WAX=(()=>{const N=18,c=30,r=25.5,R=32,p=(a,q)=>`${(c+q*Math.cos(a)).toFixed(2)} ${(c+q*Math.sin(a)).toFixed(2)}`;let d='';
  for(let i=0;i<N;i++){const a0=i/N*2*Math.PI,a1=(i+1)/N*2*Math.PI;d+=(i?'':`M${p(a0,r)}`)+`Q${p((a0+a1)/2,R)} ${p(a1,r)}`;}return d+'Z';})();
function tutSealsNew(n,done){
  const seed=String(n.seed);let o=null;try{o=JSON.parse(localStorage.getItem(TUT_SEALS)||'null');}catch(e){}
  const had=o&&o.s===seed&&typeof o.k==='string'?o.k.split(','):null,fresh=had?done.filter(k=>!had.includes(k)):[];
  if(!had||fresh.length)try{localStorage.setItem(TUT_SEALS,JSON.stringify({s:seed,k:done.join(',')}));}catch(e){}
  return fresh; /* the first time a device sees the card, nothing is new: a returning player is not greeted by four stamps */
}
function tutSeals(n,E){
  const now=Date.now(),held=tutHeld(n),b1=tutBld1(n),dec=Math.min(3,decisions(n)),last=E.core.reduce((a,x,i)=>x.ok?i:a,-1),fresh=tutSealsNew(n,E.core.filter(x=>x.ok).map(x=>x.k));
  const det={settle:x=>x.ok?esc(n.capital||''):'not yet placed',land:x=>x.ok?`${held} ${held===1?'hex':'hexes'} held`:'none claimed yet',
    build:x=>x.ok&&b1?`${tutAn(b1.B.n)} ${esc(b1.B.n)}, ${b1.b.d>now?'going up':'working'}`:'not started',issue:()=>`${dec} of 3 answered`};
  const C=2*Math.PI*27;
  return `<ol class="tut-seals" aria-label="The main path: ${E.done} of ${E.core.length} done"><span class="tut-sl" aria-hidden="true"><i style="width:${(Math.max(0,last)/3*100).toFixed(1)}%"></i></span>${E.core.map((x,i)=>{
    const ring=!x.ok&&x.k==='issue'&&dec?`<circle class="tut-arc" cx="30" cy="30" r="27" stroke-dasharray="${(C*dec/3).toFixed(1)} 200" transform="rotate(-90 30 30)"/>`:'';
    return `<li class="tut-seal${x.ok?' is-on':''}${fresh.includes(x.k)?' is-new':''}" data-k="${x.k}" style="--i:${i}"><span class="tut-sc"><svg class="tut-wax" viewBox="0 0 60 60" aria-hidden="true" focusable="false"><path d="${TUT_WAX}"/><circle class="tut-wr" cx="30" cy="30" r="20"/>${ring}</svg><span class="tut-rim">${TUT_SVG(TUT_PATH[TUT_TICO[x.k]],22)}</span></span><b>${esc(x.s.seal||tutTxt(x.s.t,n))}</b><span class="hint">${(det[x.k]||(()=>''))(x)}</span><span class="tut-sr">${x.ok?' done':' to do'}</span></li>`;}).join('')}</ol>`;
}
/* what is going up or under way: the nearest building, else an expedition, with its clock */
function tutUnderway(n){
  const now=Date.now();let hit=null;
  for(const c of n.cities||[])for(const b of c.b||[])if(Number.isFinite(b.d)&&b.d>now&&BUILDINGS[b.k]&&(!hit||b.d<hit.b.d))hit={c,b};
  if(hit){const B=BUILDINGS[hit.b.k],F=n.ffb,first=!!F&&F.k===hit.b.k&&F.c===hit.c.id,are=/s$/.test(B.n)&&!/ss$/.test(B.n)?'are':'is';
    const what=first?`Its first cart brings ${FFB_GIFT} ${resName(FFB_OUT[F.k])}.`:firstSentence(B.d||'');
    return tutUnderwayHtml(`The ${esc(B.n)} in ${esc(cityLabel(n,hit.c))} ${are} going up`,`${esc(what)} Builders work while you are away.`,hit.b.s,hit.b.d,now);}
  const e=n.exp;if(e&&Number.isFinite(e.t1)&&e.t1>now)return tutUnderwayHtml('Your expedition is on its way','The first nation to discover a site names it. Its report waits for you when the party is back.',e.t0,e.t1,now);
  return '';
}
const tutUnderwayHtml=(t,h,s,d,now)=>`<div class="tut-strip"><span class="tut-strip-i">${TUT_SVG(TUT_PATH.clock,22)}</span><span class="tut-strip-x"><b>${t}</b><span class="hint">${h}</span></span><b class="tut-strip-t" data-live="ffb" data-d="${d}">${esc(fmtDur(d-now))}</b><span class="tut-strip-b" aria-hidden="true"><i data-live="ffbbar" data-s="${s}" data-d="${d}" style="width:${clamp((now-s)/Math.max(1,d-s)*100,0,100).toFixed(1)}%"></i></span></div>`;
/* what is coming: the next letter from Willow Street, another city, the next land credit (real thresholds only) */
function tutComing(n,o){
  const it=[];o=o||{};
  try{const r=tierReady(n);if(r)it.push({ic:'hammer',t:`Retool the ${r.to>=3?bEff(r.b.k,r.to-1,cxBldExtras(r.b).ln).n:BUILDINGS[r.b.k].n} in ${cityLabel(n,r.c)}`,d:r.to>=3?`All five of its tier II upgrades are done: at tier ${TIER_ROMAN[r.to]} they start again, with gold bars on the price`:'All five of its upgrades are done: at tier II they start again',btn:`<button type="button" class="linkish small" data-act="tier-city" data-id="${esc(r.c.id)}" data-k="${esc(r.b.k)}">Choose its line</button>`});}catch(e){}
  try{const w=wsOf(n);if(w&&!w.d&&w.c.length<WS_AT.length&&!(n.inbox||[]).some(x=>wsK(x.id)>=0)){const need=WS_AT[w.c.length],have=Math.min(w.e,need);
    if(have<need)it.push({ic:'mail',t:`${w.c.length?'Next':'First'} letter from Willow Street`,d:`after ${need} edicts · ${have} of ${need}`,p:have/need});}}catch(e){}
  try{const m=mnComing(n);if(m)it.push(m);}catch(e){}
  try{const T=territory(),mi=T.byId[myId()];if(mi!==undefined){const free=Math.min(maxCities(T,mi),MAX_CITIES)-cityList(n).filter(c=>!c.cq).length;
    if(free>0&&nvxCitySite(T,mi)){if(!o.noCity)it.push({ic:'city',t:free===1?'A new city':`${free} new cities`,d:'ready to found now',go:1});}
    else if(mileOf(n).cities<MILE_CITIES){const pop=popNow(n),p=nextCityAt(n);if(p!=null){const [a,b]=fmtPopTwo(p,pop);it.push({ic:'city',t:'Another city',d:`at ${a} people · ${b} now`,p:pop/p});}}}}catch(e){}
  try{const pop=popNow(n),np=nextCreditPop(n);if(np>pop*1.0001){const [a,b]=fmtPopTwo(np,pop);it.push({ic:'hex',t:'Next land credit',d:`at ${a} people · ${b} now`,p:pop/np});}}catch(e){}
  try{const c=tutPaidN(n),m=TUT_MILES.find(([k])=>c<k);if(m){const U=UNLOCKS[m[1]];it.push({art:tutArt(m[1]),t:`A design: ${U.n}`,d:`${TUT_KW[U.k]} · at ${m[0]} tasks done · ${c} of ${m[0]}`,p:c/m[0]});}}catch(e){}
  if(!it.length)return '';
  return `<div class="tut-up"><p class="eyebrow">Coming up</p><ul class="tut-up-l">${it.slice(0,4).map(x=>`<li><span class="tut-up-i${x.art?' tut-up-art':''}">${x.art||TUT_SVG(TUT_PATH[x.ic],20)}</span><span class="tut-up-x"><b>${esc(x.t)}</b><span class="hint">${esc(x.d)}</span>${x.btn?x.btn:x.go?'<button type="button" class="linkish small" data-act="tut-go" data-v="cities" data-to="cx-new">Found it</button>':`<span class="tut-up-b" aria-hidden="true"><i style="width:${(clamp(x.p,0,1)*100).toFixed(0)}%"></i></span>`}</span></li>`).join('')}</ul></div>`;
}
/* "Other things to try": a button for each group with tasks left, the Shop once the main path is done, the ledger */
const tutRing=(d,t)=>{const C=2*Math.PI*7,f=t?Math.min(1,d/t):0;return `<svg class="tut-ring" viewBox="0 0 18 18" aria-hidden="true" focusable="false"><circle cx="9" cy="9" r="7"/>${f>0?`<circle class="on" cx="9" cy="9" r="7" stroke-dasharray="${(C*f).toFixed(1)} 99" transform="rotate(-90 9 9)"/>`:''}</svg>`;};
function tutOthers(n,ph){
  const b=[],G=k=>tutGroup(n,tutL(k),true),left=g=>g.st.some(x=>!x.ok);
  if(ph!=='fut'){const F=G('future');if(left(F)){const open=!(F.full||F.paid);b.push(['future','Build your future',open?Math.min(F.done,F.need):F.done,open?F.need:F.core.length,`Build your future · ${open?`choose ${F.need} of ${F.core.length}`:`${F.done} of ${F.core.length}`}`]);}}
  for(const [k,w] of [['region','Your region'],['own','Make it your own'],['bonus','Bonus tasks']].concat(tutSpAt(n)?[['space','To the Moon'],['beyond','Beyond the Moon']]:[])){const g=G(k);if(left(g))b.push([k,w,g.done,g.core.length,`${w} · ${g.done} of ${g.core.length}`]);}
  const A=G('ambitions'),sh=A.st.find(x=>x.k==='shop'),shop=tutEstDone(n)&&sh&&!sh.ok;
  if(!b.length&&!shop&&!left(A))return '';
  return `<div class="tut-oth"><p class="eyebrow">Other things to try</p>${b.map(([k,t,d,all,lbl])=>`<button type="button" class="btn ghost small-btn tut-ob tut-ob-${k}" data-act="tut-sheet" data-l="${k}" aria-label="${esc(lbl)}" title="${esc(lbl)}">${tutRing(d,all)}<span class="tut-ob-t">${esc(t)}</span><span class="tut-ob-n">${d}/${all}</span></button>`).join('')}${shop?'<button type="button" class="btn ghost small-btn" data-act="go" data-v="shop">Look round the Shop</button>':''}${left(A)?`<button type="button" class="linkish small tut-oth-all" data-act="tut-sheet" data-l="ambitions">Ambitions and every task</button>`:''}</div>`;
}
/* one next step: the first is the recommended one, with the only filled button on the card */
function tutPick(n,x,first,busy){
  const s=x.s,L=x.L,word=tutGroupWord(L),lbl=first?`Recommended · ${word.toLowerCase()}`:busy&&L.k!=='establish'?`While you wait · ${word.toLowerCase()}`:word;
  return `<li class="tut-pk-r${first?' is-rec':''}" data-k="${s.k}"><span class="tut-ic tut-ic-${L.k}" aria-hidden="true">${tutIco(s,L)}</span><span class="tut-pk-x"><span class="tut-grp${first?' is-rec':''}">${esc(lbl)}</span><b>${esc(tutTxt(s.t,n))}</b><span class="hint">${esc(tutTxt(s.h,n)||'')}</span>${tutRw(s)}</span>${tutBtn(n,s,'',first)}</li>`;
}
const tutPickList=(n,picks,busy,rows)=>picks.length?`<div class="tut-next"><p class="eyebrow">Next for ${esc(n.name)}</p><ol class="tut-pk">${rows||''}${picks.map((x,i)=>tutPick(n,x,i===0,busy)).join('')}</ol></div>`:'';
const tutFoot=done=>`<div class="stp-f"><button type="button" class="linkish small" data-act="tut-go" data-v="help" data-to="help-tut">Every task, in How to play</button><button type="button" class="linkish small" data-act="tut-hide">${done?'Hide this card':'Hide these tasks'}</button></div>`;
/* with every task done the card stays, as What's next: the edicts on the desk (or when the next one comes) and today's
   desk, above Coming up, so the Nation page always says what to do now. Each part is skipped if it cannot be worked out. */
function tutNow(n){
  const it=[],now=Date.now();
  try{const v=syncInbox(n,now),k=deskN(v.inbox);
    if(k)it.push({ic:'scroll',t:k===1?'An edict waits on your desk':`${k} edicts wait on your desk`,d:'Every answer moves your census.',go:['issues','','Open edicts']});
    else if(awayOn(n,now))it.push({ic:'clock',t:'On holiday',d:`No new edicts until ${awayWhen(n.away.b)}.`});
    else it.push({ic:'clock',t:'The next edict',d:`arrives in <b data-live="next">${esc(fmtDur(awayAdd(v,v.issueClock,regMs((v.freq||FREQ_DEF)*60000))-now))}</b>`,raw:1});}catch(e){}
  try{if(ddOn()){const day=ddDay(now),D=n.dd&&!ddLater(day,n.dd.d)?n.dd:ddFresh(n,day),done=D.q.filter((q,i)=>D.p[i]).length,cr=ddWeek(n,now)?2:1,at=ddNextAt(now,D);
    it.push(D.w?{ic:'check',t:'Today’s desk is clear',d:`new tasks in <b data-live="ddnext" data-t="${at}">${esc(fmtWait(at-now))}</b>`,raw:1}
      :{ic:'check',t:'Today’s desk',d:`${done} of ${D.q.length} done · clear ${D.q.length===3?'all three':'them'} for ${cr} land ${cr===1?'credit':'credits'}`,go:['issues','dd-h','Open the desk']});}}catch(e){}
  if(!it.length)return '';
  return `<div class="tut-up tut-now"><p class="eyebrow">Now</p><ul class="tut-up-l">${it.map(x=>`<li><span class="tut-up-i">${TUT_SVG(TUT_PATH[x.ic],20)}</span><span class="tut-up-x"><b>${esc(x.t)}</b><span class="hint">${x.raw?x.d:esc(x.d)}</span>${x.go?`<button type="button" class="linkish small" data-act="tut-go" data-v="${x.go[0]}" data-to="${x.go[1]}">${esc(x.go[2])}</button>`:''}</span></li>`).join('')}</ul></div>`;
}
const TUT_FIN='statehood.tutfin.v1',TUT_DONE_MS=2400;
function tutFinNow(n){
  const out=[];for(const L of tutBon())if(L.k!=='establish'&&tutChOf(n).includes(L.c))out.push(L.k);
  for(const L of TUT_LISTS)if(L.unl&&tutUnlAll(n,L))out.push(L.k);
  for(const [k] of tutSecU())if(tutSecAll(n,k))out.push('sec:'+k);
  const c=tutPaidN(n);for(const [m] of TUT_MILES)if(c>=m)out.push('mile:'+m);
  return out;
}
const tutFinGet=()=>{try{const o=JSON.parse(localStorage.getItem(TUT_FIN)||'null');return o&&Array.isArray(o.k)?o:null;}catch(e){return null;}};
/* the first time a device draws the card, everything already finished counts as seen: a returning player is not
   greeted by a ribbon for every group */
function tutFinNew(n){
  const seed=String(n.seed),now=tutFinNow(n),o=tutFinGet();
  if(!o||o.s!==seed){try{localStorage.setItem(TUT_FIN,JSON.stringify({s:seed,k:now}));}catch(e){}return [];}
  return now.filter(k=>!o.k.includes(k));
}
function tutFinSeen(n,k){const o=tutFinGet(),seed=String(n.seed),had=o&&o.s===seed?o.k:[];try{localStorage.setItem(TUT_FIN,JSON.stringify({s:seed,k:[...new Set(had.concat([k]))]}));}catch(e){}}
function tutFinRibbon(n){
  const k=tutFinNew(n)[0];if(!k)return '';let t='',u=[],pay='';
  if(k.startsWith('sec:')){const x=tutSecU().find(x=>x[0]===k.slice(4));if(!x)return '';t=`The ${x[1]} section of the ledger is full`;u=[x[2]];}
  else if(k.startsWith('mile:')){const m=TUT_MILES.find(x=>String(x[0])===k.slice(5));if(!m)return '';t=`${m[0]} tasks done`;u=[m[1]];}
  else{const L=tutL(k);if(!L)return '';t=`${L.k==='ambitions'?'The Ledger of ambitions':L.t()}: complete`;u=L.unl||tutGrpU(L);if(L.bonus)pay=`<span class="tut-rw">${tutTokChip(L.bonus.lc||0)}${tutResChips(L.bonus.gift)}</span>`;}
  const des=u.filter(id=>UNLOCKS[id]&&UNLOCKS[id].k!=='title');
  return `<div class="tut-fin" role="status"><span class="tut-fin-i" aria-hidden="true">${TUT_SVG(TUT_PATH.star,26)}</span><div class="tut-fin-x"><p class="eyebrow">Finished</p><b>${esc(t)}</b><div class="tut-fin-r">${pay}${u.map(id=>tutDesignPill(n,id)).join('')}</div></div>
    <div class="tut-fin-b">${des.length?`<button type="button" class="btn ghost small-btn" data-act="tut-fin-see" data-k="${esc(k)}" data-id="${esc(des[0])}">${des.length>1?'See them':'See it'}</button>`:''}<button type="button" class="btn small-btn" data-act="tut-fin-x" data-k="${esc(k)}">Continue</button></div></div>`;
}
/* the keys paid since this device last drew the card, in this session; nothing on the first drawing */
function tutDoneNow(n){
  const seed=String(n.seed),lc=tutLcOf(n),now=Date.now(),D=TUT.dn;
  if(!D||D.s!==seed){TUT.dn={s:seed,lc:lc.slice(),k:[],at:0,fl:true};return [];}
  const fresh=lc.filter(k=>!D.lc.includes(k));if(fresh.length){D.k=fresh;D.at=now;D.fl=false;}D.lc=lc.slice();
  return now-D.at<TUT_DONE_MS?D.k:[];
}
function tutDoneRows(n,keys,skip){
  const el=Math.max(0,Date.now()-((TUT.dn&&TUT.dn.at)||0));
  return keys.filter(k=>!(skip||[]).includes(k)).map(k=>{const s=TUT_BY[k];if(!s)return '';
    return `<li class="tut-dn-r tut-done-now" data-done="${esc(k)}" style="animation-delay:-${el}ms"><span class="tut-ic is-done" aria-hidden="true">${TUT_SVG(TUT_PATH.check,22)}</span><span class="tut-pk-x"><span class="tut-grp">Just done</span><b>${esc(tutTxt(s.t,n))}</b>${tutRw(s)}</span><span class="tut-dn-st" style="animation-delay:-${el}ms" aria-hidden="true">Done</span></li>`;}).join('');
}
function tutProg(n){
  let d=0,t=0;const lc=tutLcOf(n);for(const L of TUT_LISTS)for(const s of tutTasks(L,n)){t++;if(tutPaidOk(n,s,lc))d++;}
  const tc=tutCredits(n);
  return `<div class="tut-prog"><span class="tut-prog-b" aria-hidden="true"><i style="width:${(t?d/t*100:0).toFixed(1)}%"></i></span><span class="tut-prog-t">${d} of ${t} tasks · ${tc} of ${TUT_MAXC} land credits from the tutorial</span></div>`;
}
const TUT_LAUREL=(()=>{const lf=(x,y,a)=>`<ellipse cx="${x}" cy="${y}" rx="4.6" ry="2" transform="rotate(${a} ${x} ${y})"/>`,L=[[11,12,-62],[12.5,19,-48],[16,25.5,-34],[21.5,30.5,-20],[7,16,-100],[8.5,23,-80],[12.5,29.5,-62]];
  const side=`<path d="M30,37C17,35 9,26 9,9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><g fill="currentColor">${L.map(p=>lf(...p)).join('')}</g>`;
  return `<svg class="tut-laurel" viewBox="0 0 64 42" width="64" height="42" aria-hidden="true" focusable="false">${side}<g transform="matrix(-1 0 0 1 64 0)">${side}</g><path d="M32,30L33.6,33.4L37.3,33.8L34.5,36.3L35.3,40L32,38.1L28.7,40L29.5,36.3L26.7,33.8L30.4,33.4Z" fill="currentColor"/></svg>`;})();
function tutHonours(n){
  let u=null;try{u=unlocksOf(n);}catch(e){}if(!u)return '';const has=id=>u.has?u.has(id):u.includes(id);
  const mine=Object.keys(UNLOCKS).filter(id=>UNLOCKS[id].src==='tut'&&has(id)),ep=mine.filter(id=>UNLOCKS[id].k==='title'),des=mine.filter(id=>UNLOCKS[id].k!=='title');
  if(!mine.length||tutHonHid(n))return '';
  return `<div class="tut-hon"><div class="tut-hon-h"><p class="eyebrow" id="tut-hon-t">Earned in the tutorial</p><button type="button" class="linkish small" data-act="tut-hon-x" aria-describedby="tut-hon-t" title="Hide this list on this device. Settings › Display brings it back.">Hide</button></div>${ep.length?`<div class="tut-hon-r">${ep.map(id=>tutDesignPill(n,id)).join('')}</div>`:''}${des.length?`<div class="tut-hon-r">${des.map(id=>tutDesignPill(n,id)).join('')}</div><p class="hint">Every one of them is in Customise. <button type="button" class="linkish small" data-act="go" data-v="customise">Open Customise</button></p>`:''}</div>`;
}
/* ── 10. after a task's button: the thing to press on the page it opened pulses for a moment ── */
const TUT_COACH={land:'#lc-coach [data-act="lc-block"]',build:'#main [data-act="ct-open"]',issue:'#main button[data-act="open"]',city2:'#cx-new',stamp:'#rgn-tab-nations',dsp:'#dsp-title',dm:'#dm-to',
  games:'#main [data-act="g-focus"]',desk:'#dd-h',trade:()=>[...document.querySelectorAll('#main [data-act="ux-section-jump"]')].find(b=>/Propose/i.test(b.textContent))||null};
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('.tut-c [data-act],#tut-dlg [data-act],#help-tut [data-act]');if(!el)return;const a=el.dataset.act;if(a!=='go'&&a!=='tut-go')return;
  const row=el.closest('[data-k]'),k=row&&row.dataset.k,s=k&&TUT_BY[k];if(!s)return;const c=TUT_COACH[k]||(s.to?'#'+s.to:null);if(c)TUT.coach={c,t:Date.now()};},true);
/* looked for again every 300 ms while the page draws (the map's land office comes a moment after the page), and put
   back for a redraw while it shows */
function tutCoach(){
  const C=TUT.coach;if(!C)return;const now=Date.now();
  if(C.on?now>=C.on:now-C.t>8000){TUT.coach=null;return;}
  let el=null;try{el=typeof C.c==='function'?C.c():document.querySelector(C.c);}catch(e){}
  if(!el||!el.getClientRects().length){if(!C.poll)C.poll=setTimeout(()=>{C.poll=0;tutCoach();},300);return;}
  if(!C.on)C.on=now+4600;el.classList.add('tut-coach');
  clearTimeout(C.off);C.off=setTimeout(()=>{el.classList.remove('tut-coach');if(TUT.coach===C)TUT.coach=null;},C.on-now);
}
/* the tokens of what was just paid fly from its row to the count of credits, which glows as they land */
function tutFly(){
  const D=TUT.dn;if(!D||D.fl)return;D.fl=true;
  if(document.documentElement.dataset.motion==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const to=document.querySelector('.tut-c .tut-prog-b')||document.querySelector('.tut-c .stp-n');if(!to)return;const b=to.getBoundingClientRect();if(!b.width)return;
  let any=false;
  for(const k of D.k){const src=document.querySelector(`.tut-c [data-done="${CSS.escape(k)}"] .tut-tok,.tut-c .tut-tile[data-k="${CSS.escape(k)}"],.tut-c .tut-seal[data-k="${CSS.escape(k)}"]`);if(!src)continue;
    const a=src.getBoundingClientRect();if(!a.width||a.bottom<0||a.top>innerHeight)continue;any=true;
    const x0=a.left+a.width/2,y0=a.top+a.height/2,x1=b.left+Math.min(b.width,40),y1=b.top+b.height/2;
    for(let i=0;i<3;i++){const t=document.createElement('span');t.className='tut-fly';t.innerHTML=TUT_HEX;document.body.appendChild(t);
      try{const an=t.animate([{transform:`translate(${x0}px,${y0}px) scale(.6)`,opacity:0},{transform:`translate(${x0+(i-1)*14}px,${y0-26}px) scale(1.3)`,opacity:1,offset:.25},{transform:`translate(${x1}px,${y1}px) scale(.7)`,opacity:.85}],{duration:900+i*110,delay:420+i*120,easing:'cubic-bezier(.5,0,.3,1)',fill:'both'});an.onfinish=()=>t.remove();}catch(e){t.remove();}
      setTimeout(()=>t.remove(),2600);}}
  if(any)setTimeout(()=>{to.classList.remove('tut-got');void to.offsetWidth;to.classList.add('tut-got');setTimeout(()=>to.classList.remove('tut-got'),1400);},1300);
}
/* the capital not placed yet: one line, under the card that places it */
function tutFoldCard(n){
  const E=tutEst(n,true);
  return `<section class="stp tut-c tut-fold" data-ph="fold" aria-labelledby="tut-h"><span class="tut-fdots" aria-hidden="true">${E.core.map(x=>`<i class="${x.ok?'on':''}"></i>`).join('')}</span><div class="tut-fold-x"><h2 class="tut-fold-t" id="tut-h" tabindex="-1">Establish your nation <span class="tut-fold-n">· ${E.done} of ${E.core.length}</span></h2><p class="hint">Placing your capital is the first of four steps. The rest follow here once it stands.</p></div><button type="button" class="linkish small" data-act="tut-go" data-v="help" data-to="help-tut">All tasks</button></section>`;
}
/* the founding charter: what was founded, a line for the signature and the seal (stamped for a moment once signed) */
function tutCharterCard(n){
  const now=Date.now(),sealed=now-TUT.sealAt<TUT_SEAL_MS,held=tutHeld(n),cr=landCredits(n),b1=tutBld1(n),L=tutL('establish'),c=L.tasks.find(s=>s.ack),u=UNLOCKS[L.bonus.u];
  const tick=`<span class="tut-ok" aria-hidden="true">${TUT_SVG(TUT_PATH.check,14)}</span>`;
  const rows=[['Capital',`${n.capital||''}, in ${REGION}`],['Territory',`${held} ${held===1?'hex':'hexes'}${cr?`, with ${cr} land ${cr===1?'credit':'credits'} in hand`:''}`],
    ['First building',b1?`${tutAn(b1.B.n)} ${b1.B.n} in ${cityLabel(n,b1.c)}, ${b1.b.d>now?'going up':'working'}`:'begun'],['Edicts decided',`${decisions(n)}, and the census has moved with each`]];
  const who=String(n.leader||'Leader').toLowerCase();
  return `<section class="stp tut-c tut-ch${sealed?' is-sealed':''}" data-ph="sign" aria-labelledby="tut-h"><div class="tut-ch-p"><div class="tut-ch-hd"><p class="eyebrow">Establish your nation · complete</p><h2 class="tut-ch-t" id="tut-h" tabindex="-1">The founding charter of ${esc(n.name)}</h2><p class="tut-ch-s">Recorded at ${esc(n.capital||'')}, in the region of ${esc(REGION)}</p></div>
    <dl class="tut-ch-l">${rows.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd>${tick}</div>`).join('')}</dl>
    <div class="tut-ch-f"><div class="tut-ch-sig"><span class="tut-ch-nm">${sealed?esc(n.ruler||n.name):'&#160;'}</span><span class="tut-ch-by">Signed for the nation, by its ${esc(who)}</span></div>${sealed?tutWaxSeal(n):'<div class="tut-ch-seal" aria-hidden="true"><span>The seal<br>waits</span></div>'}</div></div>
    <div class="tut-ch-a">${sealed?`<p class="hint">Signed and sealed. Next: Build your future, and the Shop among Other things to try.</p>`:`<div class="tut-ch-r"><div class="tut-ch-rl"><b>Signing pays</b> ${tutRw(c)}</div><div class="tut-ch-rl"><b>The main path pays</b> <span class="tut-rw">${tutTokChip(L.bonus.lc)}${tutResChips(L.bonus.gift)}</span>${tutGrpU(L).map(id=>tutDesignPill(n,id)).join('')}</div></div><div class="tut-ch-b"><button type="button" class="linkish small" data-act="tut-later">Later</button><button type="button" class="btn" data-act="pg-charter">Sign the charter</button></div>`}</div></section>`;
}
/* the nation's own seal: wax in its accent colour, pressed with the charge of its arms (or its initial) */
function tutWaxSeal(n){
  let mark='';try{const a=cz(n).a;if(a&&a.on&&a.c&&czU(a.c))mark=`<g transform="translate(31,31) scale(.58)">${czCharge(a.c.slice(2),'rgba(255,255,255,.5)','rgba(0,0,0,.28)',1)}</g>`;}catch(e){}
  if(!mark)mark=`<text x="60" y="74" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="40" fill="rgba(255,255,255,.55)">${esc(String(n.name||'E').trim().charAt(0).toUpperCase()||'E')}</text>`;
  return `<div class="tut-ch-seal is-wax" aria-hidden="true"><svg viewBox="0 0 120 120" focusable="false"><defs><radialGradient id="tut-wxg" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></radialGradient></defs><path class="tut-wx" d="${TUT_WAX}" transform="scale(2)"/><path d="${TUT_WAX}" transform="scale(2)" fill="url(#tut-wxg)"/><circle class="tut-wx-r" cx="60" cy="60" r="39"/>${mark}</svg></div>`;
}
/* Build your future: four tiles, any two */
function tutTiles(n,F){
  const now=Date.now(),rec=F.core.find(x=>!x.ok&&!x.lock&&!tutWait(n,x.s));
  return `<ul class="tut-tiles">${F.core.map(x=>{const s=x.s,t=esc(tutTxt(s.t,n));
    if(x.ok){const e=n.exp,line=s.k==='exp'&&e&&e.t1>now?`Your party is on its way: back in ${fmtDur(e.t1-now)}. If no nation has found the site first, yours names it.`:`Paid: ${tutRwText(s.lc||1,s.gift).slice(1)}.`;
      return `<li class="tut-tile is-done" data-k="${s.k}"><span class="tut-tile-h"><span class="tut-ic is-done" aria-hidden="true">${TUT_SVG(TUT_PATH.check,22)}</span><span><span class="tut-grp">Chosen</span><b>${t}</b></span></span><span class="hint">${esc(line)}</span></li>`;}
    const why=x.lock||tutWait(n,s);
    return `<li class="tut-tile${x===rec?' is-rec':''}" data-k="${s.k}"><span class="tut-tile-h"><span class="tut-ic tut-ic-future" aria-hidden="true">${tutIco(s,F.L)}</span><span>${x===rec?'<span class="tut-grp is-rec">Recommended</span>':''}<b>${t}</b></span></span><span class="hint">${esc(tutTxt(s.h,n)||'')}</span>${tutReq(why)}<span class="tut-tile-f">${tutRw(s)}${tutBtn(n,s,'',x===rec)}</span></li>`;}).join('')}</ul>`;
}
function tutCard(n){
  if(!n||n.npc||tutHid(n))return '';
  const ph=tutPhase(n);
  if(ph==='fold')return tutFoldCard(n);
  if(ph==='sign')return tutCharterCard(n);
  const strip=tutUnderway(n),busy=!!strip,fin=tutFinRibbon(n),dn=tutDoneNow(n),prog=tutProg(n);
  if(ph==='est'){const E=tutEst(n),earned=tutEarned(n,E.L),picks=tutPicks(n,ph),rows=tutDoneRows(n,dn);
    return `<section class="stp tut-c tut-c-est" data-ph="est" aria-labelledby="tut-h"><div class="stp-h"><div><p class="eyebrow">Establish your nation · the main path</p><h2 class="stp-t" id="tut-h" tabindex="-1">${esc(n.name)} takes shape</h2></div><span class="stp-n">${E.done} of ${E.core.length} done<span class="tut-lch"> · ${earned?`${earned} land ${earned===1?'credit':'credits'} earned`:'a reward for every step'}</span></span></div>
      ${prog}${fin}${tutSeals(n,E)}${strip}${rows&&!picks.length?`<ol class="tut-pk">${rows}</ol>`:''}${tutPickList(n,picks,busy,rows)}${tutBonusLine(n,E.L)}${tutComing(n,{noCity:picks.some(x=>x.k==='city2')})}${tutOthers(n,ph)}${tutFoot()}</section>`;}
  if(ph==='fut'){const F=tutGroup(n,tutL('future')),E=tutEst(n,true),ch=E.st.find(x=>x.s.ack&&!x.ok),rows=tutDoneRows(n,dn,F.core.map(x=>x.k));
    return `<section class="stp tut-c tut-c-fut" data-ph="fut" aria-labelledby="tut-h"><div class="stp-h"><div><p class="eyebrow">Build your future</p><h2 class="stp-t" id="tut-h" tabindex="-1">Choose any two</h2></div><span class="tut-pips" role="img" aria-label="${Math.min(F.done,F.need)} of ${F.need} chosen">${[...Array(F.need)].map((_,i)=>`<i class="${i<F.done?'on':''}"></i>`).join('')}<span class="stp-n">${Math.min(F.done,F.need)} of ${F.need} chosen</span></span></div>
      ${prog}${fin}<p class="tut-lede">${esc(F.L.lede)}</p>${strip}${ch||rows?`<ol class="tut-pk">${rows}${ch?tutPick(n,{...ch,L:E.L},false,busy):''}</ol>`:''}${tutTiles(n,F)}${tutBonusLine(n,F.L)}${tutComing(n,{noCity:F.core.some(x=>x.k==='city2'&&!x.ok)})}${tutOthers(n,ph)}${tutFoot()}</section>`;}
  const picks=tutPicks(n,ph),oth=tutOthers(n,ph),done=!picks.length&&!oth,rows=tutDoneRows(n,dn);
  const tc=tutCredits(n);
  return `<section class="stp tut-c tut-c-next${done?' tut-c-done':''}" data-ph="next" aria-labelledby="tut-h"><div class="stp-h"><div><p class="eyebrow">What’s next</p><h2 class="stp-t" id="tut-h" tabindex="-1">Next for ${esc(n.name)}</h2></div>${done?`<span class="stp-n tut-done-n">${TUT_LAUREL}<span>Every task done${tc?` · ${tc} land credits earned`:''}</span></span>`:tc?`<span class="stp-n">${tc} land credits earned from tasks</span>`:''}</div>
    ${prog}${fin}${done?`<p class="tut-lede">Every task is done. Here is what waits for you now, and what comes next.</p>${tutHonours(n)}`:''}${strip}${picks.length||rows?`<ol class="tut-pk">${rows}${picks.map((x,i)=>tutPick(n,x,i===0,busy)).join('')}</ol>`:''}${done?tutNow(n):''}${tutComing(n,{noCity:picks.some(x=>x.k==='city2')})}${oth}${tutFoot(done)}</section>`;
}

/* ── Other things to try: a dialog on the page's body, so redraws of the page leave it be (a sheet on a phone) ── */
function tutGroupPanel(n,L){
  const g=tutGroup(n,L),any=L.need&&L.need<g.core.length?` · any ${L.need===2?'two':'three'} finish it`:'';
  return `<section class="tut-gp tut-gp-${L.k}" aria-labelledby="tut-gp-${L.k}"><div class="tut-gp-h"><h3 id="tut-gp-${L.k}">${esc(L.t())}</h3><span class="stp-n">${g.done} of ${g.core.length}${any}</span></div><p class="hint">${L.opt?'Optional. ':''}${esc(L.lede)}</p>${L.unl?tutBonusLine(n,L):''}<ol class="stp-l tut-gl">${g.core.map(x=>tutRow(n,x,true)).join('')}</ol>${L.unl?'':tutBonusLine(n,L)}</section>`;
}
/* the ledger: five sections as tabs (tabbed) or one after another (How to play); a paid entry carries a stamp */
function tutLedger(n,me,tabbed){
  const L=tutL('ambitions'),st=me?tutState(n,L):tutTasks(L,n).map(s=>({s,k:s.k,ok:false,lock:''})),no=new Map(st.map((x,i)=>[x.k,i+1]));
  const sec=L.secs.some(([k])=>k===TUT.sec)?TUT.sec:L.secs[0][0],done=st.filter(x=>x.ok).length;
  const entry=x=>{const s=x.s,why=x.ok?'':x.lock||(me?tutWait(n,s):'')||(s.after&&me&&!tutEstDone(n)?'Opens once your main path is done.':'');
    return `<li class="tut-en${x.ok?' done':''}" data-k="${s.k}"><span class="tut-en-no">No. ${no.get(s.k)}</span><b class="tut-en-t">${esc(tutTxt(s.t,n))}</b><span class="hint">${esc(tutTxt(s.h,n)||'')}</span>${x.ok?`<span class="hint tut-en-pd">Paid: ${s.own?'10 land credits, and 5 of four resources':esc(tutRwText(s.lc||1,s.gift).slice(1))}</span><span class="tut-stamp" role="img" aria-label="Entered"><span>Entered</span></span>`:`${tutReq(why)}<span class="tut-en-f">${tutRw(s)}${me&&!x.lock?tutBtn(n,s):''}</span>`}</li>`;};
  const head=`<div class="tut-lg-h"><div><p class="eyebrow">Further ambitions</p><h3 class="tut-lg-t">Ledger of ambitions</h3><p class="hint">${st.length} entries for the long game, each paid once.${me?` ${done} entered so far.`:''}</p></div></div>`;
  if(!tabbed)return head+L.secs.map(([k,t])=>{const xs=st.filter(x=>x.s.sec===k);return `<h4 class="tut-lg-s">${esc(t)}${me?` <span class="hint">· ${xs.filter(x=>x.ok).length} of ${xs.length}</span>`:''}</h4>${tutSecLine(me?n:null,k)}<ol class="tut-en-l">${xs.map(entry).join('')}</ol>`;}).join('')+tutBonusLine(n||{},L);
  return head+`<div class="tut-tabs" role="tablist" aria-label="Sections of the ledger">${L.secs.map(([k,t])=>{const xs=st.filter(x=>x.s.sec===k);return `<button type="button" role="tab" class="tut-tab" id="tut-tab-${k}" aria-selected="${k===sec}" aria-controls="tut-tp" data-act="tut-sec" data-s="${k}">${esc(t)}<span>${xs.filter(x=>x.ok).length} of ${xs.length}</span></button>`;}).join('')}</div>
    <div class="tut-tp" id="tut-tp" role="tabpanel" aria-labelledby="tut-tab-${sec}">${tutSecLine(n,sec)}<ol class="tut-en-l">${st.filter(x=>x.s.sec===sec).map(entry).join('')}</ol></div>${tutBonusLine(n,L)}`;
}
function tutSheetHtml(k){
  const n=S.nation;if(!n)return '';const L=tutL(k)||tutL('region'),G=x=>tutGroup(n,tutL(x),true);
  const others=['future','region','own','bonus','space','beyond','ambitions'].filter(x=>x!==L.k).map(x=>{const g=G(x);return `<button type="button" class="tut-sh-g" data-act="tut-sheet" data-l="${x}">${esc(x==='ambitions'?'Ledger of ambitions':tutL(x).t())}<span>${g.done} of ${g.core.length} ›</span></button>`;}).join('');
  return `<div class="tut-sh-h"><h2 id="tut-sh-h" tabindex="-1">${L.k==='ambitions'?'Ambitions and every task':'Other things to try'}</h2><button type="button" class="tut-sh-x" data-act="tut-sheet-x" aria-label="Close">${TUT_SVG(TUT_PATH.close,20)}</button></div>
    <div class="tut-sh-b">${L.k==='ambitions'?tutLedger(n,true,true):tutGroupPanel(n,L)}<div class="tut-sh-o">${others}</div></div>`;
}
function tutSheetOpen(k,from){
  let d=document.getElementById('tut-dlg');if(d)d.remove();
  d=document.createElement('dialog');if(typeof d.showModal!=='function'){tutGo('help','','help-tut');return;}
  d.id='tut-dlg';d.className='tut-dlg';d.dataset.l=k;d.setAttribute('aria-labelledby','tut-sh-h');TUT.shH=tutSheetHtml(k);d.innerHTML=TUT.shH;
  document.body.appendChild(d);
  d.addEventListener('close',()=>{d.remove();if(from&&from.isConnected)try{from.focus({preventScroll:true});}catch(e){}},{once:true});
  d.addEventListener('click',ev=>{if(ev.target===d)d.close();});
  d.showModal();try{d.querySelector('#tut-sh-h').focus({preventScroll:true});}catch(e){}
}
/* after a redraw (a task done meanwhile, a tab chosen): the dialog's content again, focus kept where it can be */
function tutSheetSync(force){
  const d=document.getElementById('tut-dlg');if(!d||!d.open)return;const h=tutSheetHtml(d.dataset.l);if(!force&&h===TUT.shH)return;TUT.shH=h;
  const a=document.activeElement,inside=a&&d.contains(a),key=inside?[a.dataset.act||'',a.dataset.s||a.dataset.l||'',(a.closest('[data-k]')||{dataset:{}}).dataset.k||''].join('|'):'';
  const top=d.scrollTop;d.innerHTML=h;d.scrollTop=top;if(!inside)return;
  const t=[...d.querySelectorAll('button')].find(b=>[b.dataset.act||'',b.dataset.s||b.dataset.l||'',(b.closest('[data-k]')||{dataset:{}}).dataset.k||''].join('|')===key)||d.querySelector('#tut-sh-h');
  try{t.focus({preventScroll:true});}catch(e){}
}
/* a button in the dialog that leads elsewhere closes it first */
document.addEventListener('click',e=>{const d=document.getElementById('tut-dlg');if(!d||!d.open)return;const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!d.contains(el))return;
  if(!['tut-sec','tut-sheet','tut-sheet-x'].includes(el.dataset.act))d.close();},true);
render=(f=>function(){const r=f.apply(this,arguments);try{tutSheetSync();}catch(e){}return r;})(render);
/* Settings: the tasks hidden on this device, brought back */
function tutBlocks(){
  if(typeof blkOf!=='function')return false;const T=territory(),i=T.list.findIndex(x=>x.me);if(i<0)return false;
  return cityState(T).all.some(ct=>{if(!ct.active||ct.hi!==i)return false;const b=blkOf(ct,T);return ct.done.length>=b.n||b.n>(ct.cap?BLK_CAP0:BLK_CITY0);});
}

/* ── What’s new: once, for a nation that played an earlier version ── */
function tutNewCard(n){
  if(!n||n.npc||TUT.newGone===String(n.seed)||((n.tut&&n.tut.w)||0)>=TUT_V||tutFresh(n))return '';
  const L=tutCur(n),it=[['nation','','','The tutorial, regrouped',`A short main path, a few ways to grow, and a ledger of ambitions: ${TUT_ALL.length} tasks with land credits, resources and four epithets. What you have done already is ticked, and pays.`],
    ['help','','help-tut','A task for every part of the game','Name your first city and your leader, appoint a minister, pick your event at the Games, put a resolution to the Assembly, found an alliance, and more.'],
    ['customise','','','Banknotes with a face','Your leader’s portrait engraved on every note, signatures, a series of ten values and the back of each note.']];
  return `<section class="tut-new" aria-labelledby="tut-new-h"><div class="tut-new-h"><div><p class="eyebrow">What’s new in Version ${TUT_V}</p><h2 class="stp-t" id="tut-new-h" tabindex="-1">Since you last played</h2></div><button class="linkish small" data-act="tut-new-x" aria-label="Dismiss what’s new">Dismiss</button></div>
    <ul class="tut-new-l">${it.map(([v,b,to,t,d])=>`<li><button class="linkish" data-act="tut-go" data-v="${esc(v)}"${b?` data-b="${b}"`:''}${to||L&&v==='nation'?` data-to="${to||'tut-h'}"`:''}>${esc(t)}</button><span class="hint">${esc(d)}</span></li>`).join('')}</ul>
    <p class="hint tut-new-f">From Version 24, in case you missed it: the asteroid belt, fleeting finds, cities with people of their own, and more than 250 new edicts. <button class="linkish small" data-act="tut-go" data-v="help" data-to="help-tut">How to play</button></p></section>`;
}
function tutNewDismiss(){
  const n0=S.nation;if(!n0)return;TUT.newGone=String(n0.seed);const n=clone(n0);n.tut=tutNorm(Object.assign({},n.tut||{},{w:TUT_V}));commit(n);render();
  const h=document.getElementById('tut-h')||document.querySelector('.main h1,.hero h1');
  if(h){try{if(!h.hasAttribute('tabindex'))h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}catch(e){}}
}
function firstStepsCard(n){if(!n||n.npc)return '';let a='',b='';try{a=tutNewCard(n);}catch(e){}try{b=tutCard(n);}catch(e){}return a+b;}

/* ── tutorial: rewards ── */
/* Each task pays once, the first time it is done, and a list done in full pays its bonus once. The Google step pays
   its own five credits (n.glk, below) and is deliberately absent from tutLcIds(): it must not be claimed here. */
function tutLcNow(n){const out=[],ids=tutLcIds();for(const L of TUT_LISTS)try{for(const x of tutState(n,L))if(x.ok&&!x.s.own)out.push(x.k);}catch(e){}return out.filter(k=>ids.includes(k));}
const TUT_FIRST_RAISE=new Set(['issue','land','build','insp','lens','cab','trade','exp','dm','rmb']);
function tutPend(n){const had=tutLcOf(n),add=tutLcNow(n).filter(k=>!had.includes(k)),lc=had.concat(add),ch=tutChOf(n);return {add,lc,chAdd:tutBon().filter(L=>!ch.includes(L.c)&&tutAllOk(n,L,lc))};}
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc)return;const t=Object.assign({},n.tut||{});
  if(!n.tut&&tutFresh(n))t.w=TUT_V;
  if(!t.v){t.v=TUT_V;if(TUT_OLD_FIRST.every(k=>tutLcOf(n).includes(k)))t.p=1;}
  /* back pay, once (t.b): Welcome to Edictum's tasks now pay 5 iron and 5 oil more, and the Google step 5 oil more,
     so a nation paid before the raise is given the difference. Land credits need none: tutCredits() counts them afresh. */
  let bp=null,bp2=null;const had0=tutLcOf(n),give=g=>{const st=stockNow(n,now);for(const [r,x] of Object.entries(g))st[r]=stockLimit(n,r,num0(st[r])+x,st[r]);n.stock=roundStock(st);n.stockAt=now;};
  if(t.b!==1){t.b=1;const g={};for(const k of had0)if(TUT_FIRST_RAISE.has(k)){g.iron=(g.iron||0)+5;g.oil=(g.oil||0)+5;}if(n.glk)g.oil=(g.oil||0)+5;
    if(Object.keys(g).length){give(g);bp=g;}}
  /* second back pay, once (t.b2): Start a building now gives 40 timber too, and Found a second city, moved up from the
     advanced list, pays 100 goods and 5 land credits where it paid 10 food and 3. A nation paid before is given the
     timber and the goods; the two credits follow by themselves */
  if(t.b2!==1){t.b2=1;const g={};if(had0.includes('build'))g.timber=TUT_B2_TIMBER;if(had0.includes('city2'))g.goods=TUT_B2_GOODS;
    if(Object.keys(g).length){give(g);bp2=g;}}
  /* third back pay, once (t.v up to TUT_V2): Version 26 doubled the gift of every task and every bonus. A nation paid
     before is given the other half of what each of its tasks, and each bonus already paid, would pay now; the land
     credits double by themselves (tutCredits counts them afresh). The mark is t.v, which a tab still running an
     older version keeps as it is (it drops fields it does not know), so a stale tab cannot clear it and have this
     paid twice. */
  let bp3=null;
  if((t.v||0)<TUT_V2){t.v=TUT_V2;const g={},half=o=>{for(const [r,x] of Object.entries(o||{}))if(x>0)g[r]=(g[r]||0)+Math.floor(x/2);};
    for(const k of had0){const s=TUT_BY[k];if(s&&!s.own)half(s.gift);}for(const L of tutBon())if(tutChOf(n).includes(L.c))half(L.bonus.gift);
    if(Object.keys(g).length){give(g);bp3=g;}}
  /* fourth, once (t.v up to TUT_V3): Version 27 gives designs for what was done; a nation that had got that far is told
     which are already its own (they need no paying: unlocksOf reads them from the record) */
  let bp4=null;if((t.v||0)<TUT_V3){t.v=TUT_V3;if(had0.length){const ids=tutV3Designs(n);if(ids.length)bp4=ids;}}
  /* fifth, once (t.v up to TUT_V4): Version 28 added tasks to the ledger's Building and Diplomacy sections. Every
     group and section a nation had filled before them is written to t.u, from the tasks as they were, so the designs
     it had earned stay its own; from there t.u is kept up to date as each is filled, and the new tasks count like any
     other. Nothing is paid back: the new tasks pay when they are done. */
  if((t.v||0)<TUT_V4){t.v=TUT_V4;const u=tutUsNow(n,had0,true,t.u);if(u)t.u=u;}
  /* sixth, once (t.v up to TUT_V5): Invite a friend to found a nation paid 20 goods, and now pays REC_GIFT of every
     material, even above the storage limit. A nation that had done it is given the rest; its designs need no paying
     (they are read from the record). */
  let bp5=null;if((t.v||0)<TUT_V5){t.v=TUT_V5;if(had0.includes('rec')){const g={};for(const [r,x] of Object.entries(TUT_BY.rec.gift))if(x-(r==='goods'?20:0)>0)g[r]=x-(r==='goods'?20:0);
    const st=stockNow(n,now);for(const [r,x] of Object.entries(g))st[r]=num0(st[r])+x;if(typeof xsMark==='function')xsMark(n,st,now);n.stock=roundStock(st);n.stockAt=now;bp5=g;}}
  const {add,lc,chAdd}=tutPend(n);if(add.length)t.lc=lc;if(chAdd.length)t.ch=tutChOf(n)+chAdd.map(L=>L.c).join('');
  {const u=tutUsNow(n,lc,false,t.u);if(u)t.u=u;}
  const v=tutNorm(t);if(v)n.tut=v;else delete n.tut;
  /* n.tut stays private; its credits are shared as one number (n.tlc), so other players’ games, and the admin’s list of
     suspicious nations, can count the land a nation has earned */
  const tc=tutCredits(n);if(tc)n.tlc=tc;else delete n.tlc;
  const bpMsg=bp?[`Tutorial rewards have gone up: every task now pays an extra land credit, and you have been given ${tutGiftText(bp)} for the steps you had already done.`]:[];
  if(bp2)bpMsg.push(`Building and founding pay more in the tutorial now: Start a building gives ${TUT_B2_TIMBER} timber, and Found a second city ${TUT_B2_GOODS} goods and 5 land credits. You have been given ${tutGiftText(bp2)} for the steps you had already done.`);
  if(bp4)bpMsg.push(`The tutorial now gives designs for Customise too, and ${bp4.length===1?'one is':bp4.length+' are'} already yours for what you have done: ${list(bp4.map(id=>tutDesignName(id)))}.`);
  if(bp3)bpMsg.push(`Tutorial rewards have doubled: the land credits your tasks earned now count twice, and you have been given ${tutGiftText(bp3)} for the tasks you had already done.`);
  if(bp5){const s=TUT_BY.rec;bpMsg.push(`${tutTxt(s.t,n)} pays more now: ${REC_GIFT} of every material, ${list([`the ${s.mapcN} map colour`,...tutWins(s)])}. You had done it already, so you have been given ${tutGiftText(bp5)}, and the rest is yours in Settings and Customise.`);}
  if(!add.length&&!chAdd.length)return bpMsg;
  const gift={},more=g=>{for(const [r,x] of Object.entries(g||{}))gift[r]=(gift[r]||0)+x;},one=add.length===1?TUT_BY[add[0]]:null;
  for(const k of add)more(TUT_BY[k].gift);const stepGift=Object.assign({},gift);for(const L of chAdd)more(L.bonus.gift);
  /* a task's gift marked xs stands even above the storage limit (xsMax allows it, as for the milestone gifts); the rest
     stops at the limit */
  if(Object.keys(gift).length){const st=stockNow(n,now),over={};for(const k of add){const s=TUT_BY[k];if(s.xs)for(const [r,x] of Object.entries(s.gift||{}))over[r]=(over[r]||0)+x;}
    for(const [r,x] of Object.entries(gift)){const o=Math.min(x,over[r]||0);st[r]=stockLimit(n,r,num0(st[r])+x-o,st[r])+o;}
    if(Object.keys(over).length&&typeof xsMark==='function')xsMark(n,st,now);n.stock=roundStock(st);n.stockAt=now;}
  const out=[],lcs=add.reduce((a,k)=>a+tutTaskLc(k),0),spend=c=>c?` Spend ${c===1?'it':'them'} on the map.`:'';
  const col=add.map(k=>TUT_BY[k]).filter(s=>s&&s.mapc).map(s=>` The ${s.mapcN} map colour is yours too: choose it under Map colour in Settings.`).join('')
    +add.map(k=>TUT_BY[k]).filter(s=>s&&s.u&&s.u.length).map(s=>{const d=s.u.map(tutUName).filter(Boolean);return d.length?` ${d.length===1?'So is':'So are'} ${list(d)}, in Customise.`:'';}).join('');
  if(one)out.push(`Step done: ${tutTxt(one.t,n)}. ${tutRwText(lcs,stepGift)}.${spend(lcs)}${col}`);
  else if(add.length)out.push(`Your tutorial steps earned ${lcs} land credits${tutGiftText(stepGift)?', and '+tutGiftText(stepGift):''}.${spend(lcs)}${col}`);
  for(const L of chAdd){const u=UNLOCKS[L.bonus.u];out.push(`${L.k==='establish'?'Main path complete':'Done'}: ${L.t()}. ${tutRwText(L.bonus.lc||0,L.bonus.gift)}${u?`, and the epithet “${u.n}”, under Epithet in Customise`:''}.`);}
  return bpMsg.concat(out);
});
/* the credits: the tutorial’s on top of growth, milestones and bonuses (landCredits, the badge, the inspector and the
   Land office notice all follow landEarned; nextCreditPop follows earnedAt) */
landEarned=(f=>function(n){return f.apply(this,arguments)+tutCredits(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+tutCredits(n);})(earnedAt);
/* the epithets a finished group earns */
Object.assign(UNLOCKS,{'t-founder':{k:'title',n:'the Founder',src:'tut'},'t-steward':{k:'title',n:'the Steward',src:'tut'},
  't-renowned':{k:'title',n:'the Renowned',src:'tut'},'t-sovereign':{k:'title',n:'the Sovereign',src:'tut'}});
/* what a design is, in words (the notes, the card's pills) */
const TUT_KW={charge:'charge for the arms',emblem:'flag emblem',title:'epithet',accent:'accent colour',frame:'frame for the flag',ppshape:'passport stamp shape',pattern:'pattern',
  paper:'letter paper',pptint:'passport page tint',seal:'wax seal for letters',ppink:'passport stamp ink',ppuv:'passport UV mark'};
const tutDesignName=id=>{const U=UNLOCKS[id]||{};return U.k==='title'?`the epithet “${U.n}”`:`the ${U.n} ${TUT_KW[U.k]||'design'}`;};
/* what a task gives besides land and materials, in words: designs for Customise (s.u) and a piece for the leader's
   portrait (s.pt, named by the portraits' section, later in the script) */
const tutUName=id=>{const U=UNLOCKS[id];return U?`the ${U.n} ${U.k==='pattern'?'card pattern':TUT_KW[U.k]||'design'}`:'';};
const tutPtName=s=>{if(!s.pt)return '';try{return `the ${ptPieceName(s.pt)} for your leader’s portrait`;}catch(e){return '';}};
const tutWins=s=>(s.u||[]).map(tutUName).concat(tutPtName(s)).filter(Boolean);
const tutGrpU=L=>L.bonus?[L.bonus.u].concat(L.bonus.x||[]):[];
UNLOCK_SOURCES.push({earned:n=>tutBon().filter(L=>tutChOf(n).includes(L.c)).flatMap(tutGrpU),
  how:id=>{const L=tutBon().find(L=>tutGrpU(L).includes(id));return !L?null:L.k==='establish'?'Sign the founding charter in the tutorial on your Nation page.':`Finish “${L.t()}” in the tutorial on your Nation page.`;}});
/* the bonus tasks' four designs (TUT_BONUS_U): earned once every bonus task is paid (kept in n.tut.lc, so on any
   device). The Lantern is a charge for the arms with a twin flag emblem, as some achievements give. */
Object.assign(UNLOCKS,{'c-lantern':{k:'charge',n:'Lantern',src:'tut',tw:'e-lantern'},'e-lantern':{k:'emblem',n:'Lantern',src:'tut'},
  't-thorough':{k:'title',n:'the Thorough',src:'tut'},'a-lamplight':{k:'accent',n:'Lamplight',src:'tut'}});
/* Version 27's designs (how each kind draws them: "the tutorial's designs", near the end of the script) */
Object.assign(UNLOCKS,{'f-charter':{k:'frame',n:'Charter',src:'tut'},'c-signpost':{k:'charge',n:'Signpost',src:'tut',tw:'e-signpost'},'e-signpost':{k:'emblem',n:'Signpost',src:'tut'},
  'ps-temple':{k:'ppshape',n:'Temple',src:'tut'},'a-porphyry':{k:'accent',n:'Porphyry',src:'tut'},'p-ermine':{k:'pattern',n:'Ermine',src:'tut'},
  'lp-blueprint':{k:'paper',n:'Blueprint',src:'tut'},'pt-chart':{k:'pptint',n:'Sea chart',src:'tut'},'ls-violet':{k:'seal',n:'Violet wax',src:'tut'},'pi-envoy':{k:'ppink',n:'Envoy blue',src:'tut'},'t-illustrious':{k:'title',n:'the Illustrious',src:'tut'},
  'pi-irongall':{k:'ppink',n:'Iron gall',src:'tut'},'ls-copper':{k:'seal',n:'Copper wax',src:'tut'},'pt-primrose':{k:'pptint',n:'Primrose',src:'tut'},'lp-ledger':{k:'paper',n:'Ledger ruled',src:'tut'},'a-inkwell':{k:'accent',n:'Inkwell',src:'tut'}});
/* every task of a group (or a section of the ledger) paid: read from the record, so a design never comes and goes */
const tutKeysPaid=(n,tasks,lc)=>{const l=lc||tutLcOf(n);return tasks.length>0&&tasks.every(s=>tutPaidOk(n,s,l));};
/* A group or a section of the ledger whose designs are earned is written to the record (n.tut.u), the moment it is
   filled, so a task added to it in a later version never takes a design back. Until a nation's record has crossed
   TUT_V4, which is where the codes are first written, the tasks later versions added (nu) are left out of the
   reckoning: a nation that filled a group before them keeps its designs on the first render, before its next save. */
const tutUsOf=n=>n&&n.tut&&typeof n.tut.u==='string'?n.tut.u:'';
const tutUnlCode=L=>L&&L.k==='own'?'o':L&&L.k==='bonus'?'n':'';
const tutUnlT=(n,t)=>(((n&&n.tut&&n.tut.v)|0)>=TUT_V4)?t:t.filter(s=>!s.nu);
const tutUnlAll=(n,L,lc)=>!!L&&(tutKeysPaid(n,tutUnlT(n,tutTasks(L,n)),lc)||(!!tutUnlCode(L)&&tutUsOf(n).includes(tutUnlCode(L))));
const tutSecAll=(n,k,lc)=>{const L=tutL('ambitions');return tutKeysPaid(n,tutUnlT(n,tutTasks(L,n).filter(s=>s.sec===k)),lc)||tutUsOf(n).includes(k);};
/* the codes of every group and section whose designs the tasks paid (lc) have earned, with what the record holds
   already (have): old leaves out the tasks later versions added, for the one writing that crosses TUT_V4 */
function tutUsNow(n,lc,old,have){
  const u=new Set([...(have||'')]),keep=t=>old?t.filter(s=>!s.nu):t;
  for(const L of TUT_LISTS){const c=tutUnlCode(L);if(L.unl&&c&&tutKeysPaid(n,keep(tutTasks(L,n)),lc))u.add(c);}
  const A=tutL('ambitions');
  for(const [k] of tutSecU())if(tutKeysPaid(n,keep(tutTasks(A,n).filter(s=>s.sec===k)),lc))u.add(k);
  return [...u].join('');
}
const tutSecU=()=>tutL('ambitions').secs.filter(x=>x[2]);
/* tasks paid: the keys on the record (the Google step pays on its own and is not one of them) */
const tutPaidN=n=>{const ids=tutLcIds();return tutLcOf(n).filter(k=>ids.includes(k)).length;};
UNLOCK_SOURCES.push({earned:n=>n&&!n.npc?TUT_LISTS.filter(L=>L.unl&&tutUnlAll(n,L)).flatMap(L=>L.unl):[],
  how:id=>{const L=TUT_LISTS.find(L=>L.unl&&L.unl.includes(id));return !L?null:L.k==='bonus'?'Finish every one of the Bonus tasks in the tutorial on your Nation page.':`Finish every task of “${L.t()}” in the tutorial on your Nation page.`;}});
UNLOCK_SOURCES.push({earned:n=>n&&!n.npc?tutSecU().filter(([k])=>tutSecAll(n,k)).map(x=>x[2]):[],
  how:id=>{const x=tutSecU().find(x=>x[2]===id);return x?`Fill the ${x[1]} section of the Ledger of ambitions, in the tutorial on your Nation page.`:null;}});
UNLOCK_SOURCES.push({earned:n=>{if(!n||n.npc)return [];const c=tutPaidN(n);return TUT_MILES.filter(([m])=>c>=m).map(x=>x[1]);},
  how:id=>{const m=TUT_MILES.find(x=>x[1]===id);return m?`Complete ${m[0]} tasks of the tutorial on your Nation page.`:null;}});
/* the designs a task unlocks itself once it is paid (s.u): read from the record (n.tut.lc), so on any device */
UNLOCK_SOURCES.push({earned:n=>{if(!n||n.npc)return [];const lc=tutLcOf(n);return TUT_ALL.filter(s=>s.u&&lc.includes(s.k)).flatMap(s=>s.u);},
  how:id=>{const s=TUT_ALL.find(s=>s.u&&s.u.includes(id));if(!s)return null;const L=TUT_LISTS.find(L=>L.tasks.includes(s));
    return `Earned by the tutorial task “${tutTxt(s.t,S.nation)}”${L?` in “${L.t()}”`:''}, on your Nation page.`;}});
/* the Version 27 designs a nation has from the tutorial (for the note to a nation that had them before) */
const tutV3Designs=n=>{if(!n||n.npc)return [];return [...tutBon().filter(L=>tutChOf(n).includes(L.c)).flatMap(L=>L.bonus.x||[]),...TUT_LISTS.filter(L=>L.unl&&L.k!=='bonus'&&tutUnlAll(n,L)).flatMap(L=>L.unl),
  ...tutSecU().filter(([k])=>tutSecAll(n,k)).map(x=>x[2]),...TUT_MILES.filter(([m])=>tutPaidN(n)>=m).map(x=>x[1])];};
/* ── tutorial: end of rewards ── */
/* ── the Google step: linking the account pays 5 land credits and 5 iron, 5 timber and 5 goods, once (n.glk).
   The shim says whether the account is linked (user.google()), and tells the page when it links. ── */
const GL_CREDITS=10,GL_GIFT={iron:5,timber:5,goods:5,oil:5};
const GL_TAG='<span class="tut-lc" title="Earns ten land credits, and 5 iron, 5 timber, 5 goods and 5 oil">+10 land</span>';
landEarned=(f=>function(n){return f.apply(this,arguments)+(n&&n.glk?GL_CREDITS:0);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+(n&&n.glk?GL_CREDITS:0);})(earnedAt);
NORM_HOOKS.push((n,d)=>{if(d&&d.glk===1)n.glk=1;});
COMMIT_HOOKS.push((n,old,now)=>{
  if(!S.google||n.glk||!n.name||n.npc)return [];
  n.glk=1;const st=stockNow(n,now);for(const [r,v] of Object.entries(GL_GIFT))st[r]=stockLimit(n,r,num0(st[r])+v,st[r]);n.stock=roundStock(st);n.stockAt=now;
  return [`Step done: ${n.name} is kept with your linked sign-in. +${GL_CREDITS} land credits to spend on the map, and ${GL_GIFT.iron} iron, ${GL_GIFT.timber} timber, ${GL_GIFT.goods} goods and ${GL_GIFT.oil} oil.`];
});
function glCheck(){const n=S.nation;if(S.google&&n&&!n.glk&&!n.npc&&n.name&&!dormHeld()){commit(clone(n));render();}}
window.addEventListener('edictum:linked',async()=>{try{const u=await window.claude.use('user');S.google=!!(u&&typeof u.google==='function'&&await u.google());glCheck();render();}catch(e){}});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="acct-open"]');if(!el)return;
  const b=document.querySelector('.ed-acct-b');if(b)b.click();else toast('Sign-in is not available right now. Reload the page when you are back online.');});
/* a task ticked without a save (a lens tried, a tile inspected, the World or social page seen, a city grown, the
   Assembly’s answer arriving), or a list finished by a reward paid after the tutorial’s hook (the Google step): one
   ordinary save writes it into n.tut. Each is tried once a session, so nothing saves on every render. */
function tutLcSoon(){if(!TUT.lcT)TUT.lcT=setTimeout(tutLcCheck,150);}
function tutLcCheck(){
  TUT.lcT=0;const n=S.nation;if(!n||n.npc||!n.name)return;const seed=String(n.seed);let p;TUT.noPend=true;try{p=tutPend(n);}finally{TUT.noPend=false;}
  const pend=p.add.concat(p.chAdd.map(L=>'ch:'+L.c)).filter(k=>!TUT.lcTry.has(seed+':'+k));if(!pend.length)return;
  pend.forEach(k=>TUT.lcTry.add(seed+':'+k));commit(clone(n));
  const a=document.activeElement,typing=a&&(a.tagName==='TEXTAREA'||a.isContentEditable||(a.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|range)$/i.test(a.type||'')));
  if(!typing&&!TUT.g)render();
}

/* ── the space guides ── */
const tutMyCol=id=>{const n=S.nation;return n&&n.sp&&n.sp[id]&&typeof spColony==='function'?spColony(SPB[id],n.sp[id],n.sp.tf):null;};
const tutCols=id=>{try{return spWorld(SPB[id]).cols.filter(C=>C.ok).length;}catch(e){return null;}};
/* a panel of a side panel: the heading that matches and what follows it, up to the next heading */
const tutPart=(root,re)=>()=>{const r=document.querySelector(root);if(!r)return null;const h=[...r.querySelectorAll('.lbl-h')].find(x=>re.test(x.textContent.trim()));if(!h)return null;const out=[h];let e=h.nextElementSibling;while(e&&!e.classList.contains('lbl-h')){out.push(e);e=e.nextElementSibling;}return out;};
const tutLg=sel=>()=>{const i=document.querySelector(sel);return i&&i.parentElement?[i.parentElement]:null;};
const tutItem=k=>`.tut-bd-l li:nth-child(${k})`;
const tutLow=s=>String(s).replace(/\.$/,'').replace(/^./,c=>c.toLowerCase());
const TUT_GUIDES={
  m:{nm:'the Moon',bt:'The Moon',sh:'Guide',p:[
    {h:'One Moon, shared by everyone',tg:{b:'moon',r:'map',sel:['.sp-layout .ml-map .sp-wrap']},
      p:()=>`<p>Every player nation in all ${REGIONS.length} regions lands on this same Moon: ${fmt0(SPB.moon.COLS)} by ${fmt0(SPB.moon.ROWS)} tiles of grey plains, highlands, craters and ice. Nobody owns any of it yet, which in practice means whoever gets there first.</p><p>There is no war in space. The Outer Space Treaty forbids it, and the insurers would never allow it.</p>`,
      f:()=>{const c=tutCols('moon');return [['Tiles',fmt0(SPB.moon.N)],['Colonies so far',c==null?'':fmt0(c)],['Regions',String(REGIONS.length)]];}},
    {h:'Landing',tg:{b:'moon',r:'panel',sel:['#sp-panel']},
      p:()=>`<p>Choose one tile for the lander. Not a crater rim, not a mountain, and more than ${SP_GAP} tiles from any other colony, so nobody lands on your doorstep. The maria hold helium-3, the rilles hide sheltered lava tubes, and the polar craters keep water ice in permanent shadow.</p>`,
      f:()=>[['Landing costs',costText(SP_LANDC.moon)],['You start with',`${fmt0(SP_POP0*1e6)} people and ${SP_E0} points`],['Keep apart',`more than ${SP_GAP} tiles`]]},
    {h:'Expansion points, and the race for ground',tg:{b:'moon',r:'panel',sel:['#sp-panel .sp-stats',tutItem(2),'#sp-panel']},
      p:()=>`<p>Your colony earns expansion points: ${SP_EP0} a day, ${SP_EPP} more for every doubling of its people above ten thousand, ${SP_BLDS.moon.sa.ep} for each Solar Array, and 0.1 for each foreign colony on its border. One point claims one free tile touching your colony, up to ${SP_TILES} tiles.</p><p>The first claim wins. A tile someone else claimed a minute earlier is theirs, and your point comes back.</p>`,
      f:()=>[['A tile costs','one point'],['Most tiles',String(SP_TILES)],['A tie','goes to the earlier claim']]},
    {h:'People and buildings',tg:{b:'moon',r:'panel',sel:['#sp-panel .sp-tile','#sp-panel .sp-pick',tutItem(3),'#sp-panel']},
      p:()=>{const D=SP_BLDS.moon.hd;return `<p>People multiply towards the room your tiles and buildings give, quickly at first and slowly as it fills. Select one of your tiles to build on it: one building a tile, two under way at once, ${SP_BLD} in all, paid from your stockpile at home with ${SP_SHIP.moon.oil} oil and ${SP_SHIP.moon.h} hours of shipping on top.</p><p>A ${esc(D.n)} adds room for ${fmt1(D.cap)} million people, or ${fmt1(D.capT[5])} million in a rille’s lava tube, where the walls do the work.</p>`;},
      f:()=>[['Buildings',`${SP_BLD}, two at a time`],['Shipping',`+${SP_SHIP.moon.oil} oil, +${SP_SHIP.moon.h} hours`],['Growth',`${Math.round(SP_R0.moon*100)}% a day while there is room`]]},
    {h:'Sent home, and the road to Mars',tg:{b:'moon',r:'panel',sel:[tutPart('#sp-panel',/^Starport/),tutItem(5),'#sp-panel']},
      p:()=>{const B=SP_BLDS.moon,D=B.sp;return `<p>A colony earns its keep. Smelters send ${B.rs.inc.iron} iron a day home, Helium-3 Extractors ${B.he.inc.oil} oil, a Mass Driver ${B.md.inc.goods} goods, and every 25 million colonists a crate of goods besides.</p><p>At ${D.req} million people you may build a <b>Starport</b> on flat ground (${esc(costText(D.cost))}, ${D.h} hours). When it is finished, Mars opens.</p>`;},
      f:()=>{const c=tutMyCol('moon');return [['Starport at',`${SP_BLDS.moon.sp.req} million people`],['Your colony',c?spPeople(spPop(c,Date.now())):'not landed yet']];}}
  ]},
  r:{nm:'Mars',bt:'Mars',sh:'Guide',p:[
    {h:'Mars is not the Moon',tg:{b:'mars',r:'map',sel:['.sp-layout .ml-map .sp-wrap']},
      p:()=>`<p>Mars is bigger (${fmt0(SPB.mars.COLS)} by ${fmt0(SPB.mars.ROWS)} tiles), further and dearer. Landing costs more, every building ships with ${SP_SHIP.mars.oil} oil and ${SP_SHIP.mars.h} hours on top, and colonies grow a little slower.</p><p>Canyon walls, volcanoes, calderas and crater rims are no place to land. Canyon floors shelter the most people, out of the wind, and their walls are full of iron. The polar caps hold the water.</p>`,
      f:()=>[['Landing costs',costText(SP_LANDC.mars)],['Shipping',`+${SP_SHIP.mars.oil} oil, +${SP_SHIP.mars.h} hours`],['Growth',`${Math.round(SP_R0.mars*100)}% a day while there is room`]]},
    {h:'Terraforming is everyone’s project',tg:{b:'mars',r:'panel',sel:[tutPart('#sp-panel',/^Terraforming/),tutItem(3),'#sp-panel']},
      p:()=>{const d=k=>Math.round(0.95*SP_TF_DAYS/Math.sqrt(k));return `<p>Every Terraforming Engine on Mars, whoever built it, warms and wets the whole planet for every nation. The level rises with the square root of the engines running: one engine alone would take about ${d(1)} days to bring the northern ocean, one nation’s ${SP_TF_MAX} about ${d(SP_TF_MAX)}, and sixteen about ${d(16)}.</p><p>The stages come in order: ${list(SP_TF_ST.map(([x,t])=>`${t} at ${Math.round(x*100)}%`))}. As the level rises, every Martian tile holds more people, up to two and a half times as many.</p>`;},
      f:()=>{const now=Date.now(),L=tutCall(()=>spTf(now),null),e=tutCall(()=>spEngines().filter(d=>d<=now).length,null);return [['Mars now',L==null?'':Math.round(L*100)+'% terraformed'],['Engines running',e==null?'':fmt0(e)],['Per colony',`up to ${SP_TF_MAX} engines`]];}},
    {h:'Dust storms',tg:{b:'mars',r:'legend',sel:[tutLg('.sp-legend .sp-storm'),'.sp-layout .ml-map .sp-wrap']},
      p:()=>{const D=SP_BLDS.mars.dt,h=Math.round(SP_STORM_LIFE/3600e3);return `<p>Dust storms drift across Mars all the time, up to six at once, each blowing itself out in about ${h} hours. They do no harm. Point at a tile to see whether one is overhead.</p><p>${esc(D.n)} turn them into expansion points, ${D.ep} a day each. The storms have to be good for something.</p>`;},
      f:()=>{const k=tutCall(()=>spStorms(SPB.mars,Date.now()).length,null);return [['Storms now',k==null?'':fmt0(k)],['Each lasts',`about ${Math.round(SP_STORM_LIFE/3600e3)} hours`]];}},
    {h:'The Olympus Spaceport, and beyond',tg:{b:'mars',r:'tabs',sel:['.sp-tabs [data-b="belt"]','.sp-road li:last-child']},
      p:()=>{const D=SP_BLDS.mars.os;return `<p>On a volcano’s slope you may build the <b>${esc(D.n)}</b> (${esc(costText(D.cost))}, ${D.h} hours). It halves the shipping on everything you build on Mars and sends ${D.inc.goods} goods a day home.</p><p>It also does something larger: it can launch the Belt Expedition, five months out to ${typeof BT_N==='number'?fmt0(BT_N)+' ':''}asteroids. The Belt gets a tab of its own once the spaceport is begun, and the road at the top of the page shows the way.</p>`;},
      f:()=>{const c=tutMyCol('mars'),os=c&&c.blds.find(b=>b.k==='os');return [['Your spaceport',!c?'land on Mars first':os?(os.d<=Date.now()?'finished':'under construction'):'not built yet']];}}
  ]},
  b:{nm:'the Belt Expedition',bt:'The Belt Expedition',sh:'Voyage',p:[
    {h:'One great ship',tg:{b:'belt',tab:'map',r:'panel',sel:['#bt-panel']},
      p:()=>`<p>Your Olympus Spaceport can launch the Belt Expedition, once. Half of your Mars colony’s exports go to feeding the crew until it arrives, so Mars will feel a little poorer for five months.</p><p>Choose where to go: ${list(BT_DEST.map(d=>`${d.n} at ${d.a} AU (${esc(tutLow(d.d))})`))}.</p>`,
      f:()=>[['Launch costs',costText(BT_LAUNCH)],['Voyage',`${BT_VOY_D} days`],['Ships','one, once']]},
    {h:'Five months out',tg:{b:'belt',tab:'map',r:'map',sel:['.bt-voy','.bt-layout .ml-map .bt-wrap']},
      p:()=>{const g=tutCall(()=>btVoyGeo(Date.now(),1),null);return `<p>The voyage takes ${BT_VOY_D} days, a slow spiral outwards round the Sun${g&&g.len?`, some ${(g.len*BT_KM/1e9).toFixed(1)} billion km`:''}. Every nation, in every region, can watch you go.</p><p>Every two to three weeks the crew sends news and a small choice: name the ship, deal with a stowaway, ration the tea. Answer it, or they take the quiet option themselves. Keep them cheerful: crew morale of 3 or more adds 1 to every roll in the belt.</p>`;},
      f:()=>[['News from the ship','every 14 to 21 days'],['Morale','3 or more: +1 on every roll']]},
    {h:'Research on the way',tg:{b:'belt',tab:'lab',r:'lab',sel:['.bt-labh']},
      p:()=>{const r=tutCall(()=>btRateParts(S.nation,Date.now()).reduce((s,p)=>s+p[1],0),null);return `<p>Mining research has ${BT_RS.length} nodes in six branches: ${list(BT_BR.map(b=>b[1]))}. They cost ${list(BT_TIER.map(t=>String(t.rp)))} research points by tier, plus some resources, and you research one at a time.</p><p>Points come from your science at home (a tenth of it a day), your people (one a day for every ${BT_POP.per} million, ${BT_POP.max} at most), your universities, the Great Library, the Space Port and the lunar Observatory, and the crew’s own scientists add 2.${r!=null?` That comes to about ${fmt1(r)} a day for you now.`:''} Everything finished on the way is on board when the ship arrives.</p>`;},
      f:()=>[['Nodes',`${BT_RS.length} in six branches`],['First tier',`${BT_TIER[0].rp} points, ${BT_TIER[0].h} hours`]]},
    {h:'What to research first',tg:{b:'belt',tab:'lab',r:'lab',sel:[()=>{const a=['p1','p2'].map(k=>document.querySelector(`.bt-node[data-i="${BT_RI[k]}"]`)).filter(Boolean);return a.length?a:null;},'.bt-tree']},
      p:()=>{const N=k=>`<b>${esc(BT_RS[BT_RI[k]].n)}</b>`;return `<p>Start cheap and useful. ${N('p1')} shows every rock’s type before you send a ship, and ${N('p2')} shows its richness and adds 1 to every roll. Then ${N('a1')} lets two ships fly at once and ${N('e1')} makes every haul 20% bigger.</p><p>${N('l1')} keeps your claims for 10 days instead of 7. Platinum can wait until you know where to look: ${N('p4')} needs ${N('f1')} first.</p>`;},
      f:()=>[]}
  ]},
  a:{nm:'mining the belt',bt:'Mining the belt',sh:'Mining',p:[
    {h:'Your station, and your ships',tg:{b:'belt',tab:'map',r:'panel',need:'arr',sel:['#bt-panel']},
      p:()=>{const F=btFx(0);return `<p>The ship has parked among the rocks. Found your station on one of the dozen rocks near it; the station travels with that rock as the belt turns, so the neighbours change over the weeks.</p><p>From there, send ships to rocks within reach (${F.reach} AU at first). A ship flies at ${BT_SPEED} AU an hour, plus an hour and a half of manoeuvring each way, and spends an hour at the rock. Each trip costs fuel (8 oil plus 25 an AU) and supplies (6 goods and 6 food). One ship at a time, until Automation research adds crews.</p>`;},
      f:()=>{const F=btFx(0);return [['Reach',`${F.reach} AU at first`],['Ships',`${F.crews} at a time, up to 4`]];}},
    {h:'The d20',tg:{b:'belt',tab:'map',r:'panel',need:'arr',sel:[()=>{const a=['#bt-panel .bt-roll','#bt-panel .bt-odds'].map(s=>document.querySelector(s)).filter(Boolean);return a.length?a:null;},'#bt-panel']},
      p:()=>`<p>Every mission rolls a twenty-sided die when it reaches the rock, then adds your research and crew morale, the rock’s type (carbonaceous and icy +1, metallic −1), its size (tiny −1, large +1, huge +2), and a richness you cannot see until you prospect it.</p><p>A natural 1, or 6 or less, is rubble. Then comes ore or ice. 17 or more is a rich vein, twice the haul. A metallic rock with platinum-group veins strikes platinum on 21 or more, or on a natural 20.</p>`,
      f:()=>[['Rubble','6 or less'],['Rich vein','17 or more'],['Platinum','21 or more, or a natural 20']]},
    {h:'Claims lapse',tg:{b:'belt',tab:'map',r:'panel',need:'arr',sel:[tutPart('#bt-panel',/^Claims/),'#bt-panel']},
      p:()=>{const F=btFx(0);return `<p>A rock you work is yours for ${F.days} days. Then the claim lapses unless your ships work it again, and anyone may take it. Logistics research stretches a claim to 10, 14 or 21 days, and a robot miner left on the rock makes it last three times as long.</p><p>You may hold ${F.cap} claims at first. The first ship to arrive wins: one that finds the rock already taken comes home with samples only.</p>`;},
      f:()=>{const F=btFx(0);return [['A claim lasts',`${F.days} days`],['Claims held',`up to ${F.cap}`]];}},
    {h:'Platinum strikes and rushes',tg:{b:'belt',tab:'map',r:'legend',sel:[tutLg('.bt-legend .bt-lg-rush'),'.bt-layout .ml-map .bt-wrap']},
      p:()=>`<p>A platinum strike brings 80 goods and 30 iron home, with Culture and Tourism besides, and the rock is yours to rename. It also starts a <b>rush</b>: for ${BT_RUSH_H} hours, every rock within ${BT_RUSH_R} AU rolls +3 for everyone, or +5 with Rush Detection.</p><p>Rushes glow on the map and make the Daily Dispatch, so expect company.</p>`,
      f:()=>[['A rush lasts',`${BT_RUSH_H} hours`],['Within',`${BT_RUSH_R} AU of the strike`],['Bonus','+3 on every roll']]}
  ]}
};
/* when each guide is due: the Space page open and on screen with its agency (spTourDue), the Lunar Colony done, a
   Starport done, the Olympus Spaceport done, the ship arrived */
const TUT_WHEN={s:(n,t)=>spTourDue(n,t),m:(n,t)=>spAccess(n,'moon',t),r:(n,t)=>spAccess(n,'mars',t),b:(n,t)=>btReady(n,t),a:(n,t)=>!!n.belt&&t>=btArr(n.belt)};
function tutDue(n,now){
  if(!n||n.npc)return [];now=now||Date.now();const seed=String(n.seed),out=[];
  for(const g of TUT_GS){if(tutSeen(n,g)||TUT.shown.has(seed+':'+g))continue;let ok=false;try{ok=!!TUT_WHEN[g](n,now);}catch(e){}if(ok)out.push(g);}
  return out;
}
/* never in the middle of something: typing, an issue or its result, an animation, another dialog */
function tutBusy(){
  if(document.hidden||!S.nation||TUT.g)return true;
  /* an answer's animation counts while its paper is on screen: one left behind by a page change ends at the next frame */
  try{if(FX.busy||(FX.seq&&FX.seq.paper&&FX.seq.paper.isConnected)||document.documentElement.classList.contains('fx-vt'))return true;}catch(e){}
  const a=document.activeElement;
  if(a&&a!==document.body){const t=a.tagName;if(t==='TEXTAREA'||t==='SELECT'||a.isContentEditable)return true;if(t==='INPUT'&&!/^(checkbox|radio|button|submit|reset|range|color|file|image)$/i.test(a.type||''))return true;}
  if(S.openIssue||S.result||S.notifOpen)return true;
  /* any other dialog open (the passport card, a comparison, a museum case, the More sheet, Go to page…) */
  return !!(document.getElementById('fp-cmp')||document.getElementById('id-pp')||document.querySelector('.col-modal,.more-modal,.qj-modal')||[...document.querySelectorAll('[aria-modal="true"]')].some(e=>!e.closest('#tut-g')&&e.getClientRects().length));
}
/* if several are due at once (a player arriving with all of space open), only the furthest shows; the others
   count as shown and wait under “?” */
function tutCheck(){
  TUT.chk=0;const n=S.nation;if(!n||n.npc)return;
  /* busy for the moment (an animation ending, a dialog, a field being typed in): with a guide due, look again shortly rather
     than wait for the next render, which may not come (Space page tour on a slow phone, 20 Nov 2026) */
  if(tutBusy()){if(!TUT.g&&tutDue(n).length)TUT.chk=setTimeout(tutCheck,400);return;}
  const due=tutDue(n);if(!due.length)return;const g=due[due.length-1],seed=String(n.seed);
  due.forEach(x=>TUT.shown.add(seed+':'+x));tutGuideOpen(g,true);
  setTimeout(()=>{const m=S.nation;if(!m||String(m.seed)!==seed)return;const c=clone(m),t=Object.assign({},c.tut||{});t.g=[...TUT_GS].filter(x=>(t.g||'').includes(x)||due.includes(x)).join('');const v=tutNorm(t);if(v)c.tut=v;commit(c);},0);
}
render=(f=>function(){const r=f.apply(this,arguments);try{tutAfter();}catch(e){}return r;})(render);
function tutAfter(){
  if(!S.nation)return;if(S.view==='world')tutMark('w');tutLcSoon();
  try{tutCoach();}catch(e){}
  const D=TUT.dn;if(D&&D.k.length&&D.at){if(!D.fl)requestAnimationFrame(()=>{try{tutFly();}catch(e){}});const left=TUT_DONE_MS-(Date.now()-D.at);
    if(left>0&&!TUT.dnT)TUT.dnT=setTimeout(()=>{TUT.dnT=0;if(S.view==='nation')render();},left+60);}
  if(TUT.g){cancelAnimationFrame(TUT.raf);TUT.raf=requestAnimationFrame(()=>{const g=TUT.g;if(!g)return;const s=g.go;g.go=false;tutPlace(s);});}
  if(!TUT.chk)TUT.chk=setTimeout(tutCheck,80);
}

/* ── the guide: a modal dialog that points at the Space page ── */
function tutTarget(P){
  const t=P&&P.tg,n=S.nation;if(!t||!n||S.view!=='space')return null;
  const body=S.spBody==='belt'?'belt':S.spBody==='mars'?'mars':'moon';if(body!==t.b)return null;
  try{if(!spTutOn(t))return null;}catch(e){}
  if(t.b==='belt'&&t.tab&&(S.btTab==='lab'?'lab':'map')!==t.tab)return null;
  if(t.need==='arr'&&!(n.belt&&Date.now()>=btArr(n.belt)))return null;
  for(const s of t.sel){let els=null;try{els=typeof s==='function'?s():[document.querySelector(s)];}catch(e){}els=(els||[]).filter(e=>e&&e.isConnected&&e.getClientRects().length);if(els.length)return els;}
  return null;
}
function tutOpen(b){const n=S.nation,now=Date.now();try{return b==='moon'?spAccess(n,'moon',now):b==='mars'?spAccess(n,'mars',now):btReady(n,now);}catch(e){return false;}}
const TUT_WHERE={map:'the map',panel:'the panel beside the map',legend:'the key under the map',tabs:'the tabs above the map',lab:'the Mining research tab'};
const TUT_TAB={moon:'Moon tab',mars:'Mars tab',belt:'Belt tab'};
function tutFig(P){
  if(P.tg&&P.tg.pg)return spTourFig(P);
  const t=P.tg,R=t.r,n=S.nation,on=k=>k===R||(R==='lab'&&(k==='map'||k==='panel'))?' class="on"':'';
  const svg=`<svg viewBox="0 0 220 120" aria-hidden="true" focusable="false"><rect${on('tabs')} x="8" y="4" width="36" height="9" rx="4"/><rect${on('tabs')} x="48" y="4" width="26" height="9" rx="4"/><rect${on('tabs')} x="78" y="4" width="32" height="9" rx="4"/>
    <rect x="8" y="18" width="204" height="7" rx="2"/><rect${on('map')} x="8" y="30" width="134" height="64" rx="3"/><rect${on('panel')} x="148" y="30" width="64" height="64" rx="3"/><rect${on('legend')} x="8" y="99" width="134" height="7" rx="2"/><rect x="8" y="111" width="204" height="6" rx="2"/></svg>`;
  const arr=t.need==='arr'&&!(n&&n.belt&&Date.now()>=btArr(n.belt)),can=tutOpen(t.b)&&!arr;
  const why=arr?'It appears when your ship reaches the belt.':t.b==='moon'?'It opens when your Lunar Colony is complete.':t.b==='mars'?'It opens when your Starport on the Moon is finished.':'It opens when your Olympus Spaceport on Mars is finished.';
  return `<figure class="tut-fig">${svg}<figcaption>On the Space page, ${TUT_TAB[t.b]}: ${TUT_WHERE[R]||'the page'}. ${can?`<button type="button" class="linkish" data-act="tut-g-there">Show me</button>`:esc(why)}</figcaption></figure>`;
}
/* the menu bar that sticks to the top on narrow screens: targets are kept below it */
function tutInset(){const s=document.querySelector('.side');if(!s)return 0;try{const r=s.getBoundingClientRect(),cs=getComputedStyle(s);return (cs.position==='sticky'||cs.position==='fixed')&&r.width>innerWidth*0.6&&r.top<=2?Math.max(0,r.bottom):0;}catch(e){return 0;}}
function tutRect(els){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const e of els){const r=e.getBoundingClientRect();x0=Math.min(x0,r.left);y0=Math.min(y0,r.top);x1=Math.max(x1,r.right);y1=Math.max(y1,r.bottom);}return {left:x0,top:y0,right:x1,bottom:y1};}
function tutBody(dir){
  const g=TUT.g;if(!g)return;const G=g.G,P=G.p[g.i],b=g.el.querySelector('.tut-body'),last=g.i===G.p.length-1;
  const facts=tutCall(P.f,[]).filter(x=>x&&x[1]!=null&&x[1]!=='');
  b.innerHTML=`<p class="tut-n">${g.i+1} of ${G.p.length}</p><h2 class="tut-h" id="tut-g-h" tabindex="-1">${esc(P.h)}</h2>${tutCall(P.p,'')}${facts.length?`<dl class="tut-facts">${facts.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:''}${!g.has&&P.tg?tutFig(P):''}${g.auto&&g.i===0?'<p class="hint tut-once">This guide appears once. The “?” on the Space page, and How to play, bring it back.</p>':''}`;
  b.scrollTop=0;
  if(dir){b.classList.remove('tut-sw','tut-swb');void b.offsetWidth;b.classList.add(dir>0?'tut-sw':'tut-swb');}
  const f=g.el.querySelector('.tut-foot'),bk=f.querySelector('[data-act="tut-g-back"]'),nx=f.querySelector('[data-act="tut-g-next"]');
  bk.disabled=g.i===0;nx.textContent=last?'Done':'Next';
  f.querySelector('.tut-dots').innerHTML=G.p.map((_,k)=>`<i class="${k===g.i?'on':''}"></i>`).join('');
}
function tutSpot(){
  const g=TUT.g;if(!g)return;const spot=g.el.querySelector('.tut-spot'),scrim=g.el.querySelector('.tut-scrim'),els=g.has?tutTarget(g.G.p[g.i]):null;
  let show=false;
  if(els){const r=tutRect(els),W=innerWidth,H=innerHeight,p=6,x0=Math.max(3,r.left-p),y0=Math.max(3+tutInset(),r.top-p),x1=Math.min(W-3,r.right+p),y1=Math.min(H-3,r.bottom+p);
    if(x1-x0>=10&&y1-y0>=10){show=true;Object.assign(spot.style,{left:x0+'px',top:y0+'px',width:(x1-x0)+'px',height:(y1-y0)+'px'});}}
  spot.hidden=!show;scrim.classList.toggle('dim',!show);
}
/* place the sheet beside what it points at (or in the middle), scrolling the page so both fit */
function tutPlace(scroll){
  const g=TUT.g;if(!g||!g.el.isConnected)return;
  const P=g.G.p[g.i],els=tutTarget(P),has=!!els;if(has!==g.has){g.has=has;tutBody(0);}
  const sheet=g.el.querySelector('.tut-sheet'),W=innerWidth,H=innerHeight,r=has?tutRect(els):null;
  /* beside the target on a wide screen; the Space page's tour, whose targets span the page, docks above or below
     them instead when there is no room beside */
  let wide=W>=900,right=has&&wide&&(r.left+r.right)/2<W/2;if(has&&wide&&P.tg&&P.tg.pg&&(right?W-r.right:r.left)<376){wide=false;right=false;}
  sheet.classList.toggle('tut-dock',has&&!wide);
  sheet.style.width=has&&wide?clamp(right?W-r.right-36:r.left-36,340,440)+'px':'';
  const sw=sheet.offsetWidth,sh=sheet.offsetHeight;let left=(W-sw)/2,top=(H-sh)/2;
  if(has){
    const y=window.scrollY,maxY=Math.max(0,document.documentElement.scrollHeight-H),T0=r.top+y,h=r.bottom-r.top;let want=y;
    if(wide){const I=tutInset();if(scroll)want=h<H-80-I?T0+h/2-(H+I)/2:T0-40-I;want=clamp(want,0,maxY);const c=T0-want+h/2;
      left=right?W-sw-20:20;top=clamp(c-sh/2,16,Math.max(16,H-sh-16));}
    else{const I=tutInset(),avail=H-sh-40-I;if(scroll)want=clamp(h<=avail?T0-I-20-(avail-h)/2:T0-I-12,0,maxY);let pt=T0-want;
      if(pt+Math.min(h,avail)>H-sh-24&&(scroll?T0-sh-28>=0:pt>sh+28)){if(scroll){want=clamp(T0-sh-28,0,maxY);pt=T0-want;}top=16;}else top=H-sh-16;}
    if(scroll&&Math.abs(want-y)>2)window.scrollTo({top:want,behavior:mfxRM()?'auto':'smooth'});
  }
  sheet.style.left=Math.max(8,left)+'px';sheet.style.top=Math.max(8,top)+'px';
  tutSpot();
}
let tutScrollRaf=0;
function tutOnScroll(){if(tutScrollRaf)return;tutScrollRaf=requestAnimationFrame(()=>{tutScrollRaf=0;tutSpot();});}
function tutOnResize(){cancelAnimationFrame(TUT.raf);TUT.raf=requestAnimationFrame(()=>tutPlace(false));}
function tutFocusables(){const g=TUT.g;if(!g)return [];return [...g.el.querySelectorAll('.tut-sheet button,.tut-sheet [href],.tut-sheet input,.tut-sheet [tabindex]:not([tabindex="-1"])')].filter(e=>!e.disabled&&e.getClientRects().length);}
function tutGuideOpen(id,auto,opener){
  const G=TUT_GUIDES[id];if(!G||!S.nation)return false;
  const ret=opener||document.activeElement;tutGuideClose(true);
  const el=document.createElement('div');el.id='tut-g';el.className='tut-modal';
  el.innerHTML=`<button type="button" class="tut-scrim dim" data-act="tut-g-close" tabindex="-1" aria-label="Close the guide"></button><div class="tut-spot" aria-hidden="true" hidden></div>
    <div class="tut-sheet tut-in" role="dialog" aria-modal="true" aria-labelledby="tut-g-k" aria-describedby="tut-g-b">
      <div class="tut-top"><p class="eyebrow" id="tut-g-k">Guide to ${esc(G.nm)}</p><button type="button" class="linkish small tut-x" data-act="tut-g-close">Close</button></div>
      <div class="tut-body" id="tut-g-b" aria-live="polite"></div>
      <div class="tut-foot"><span class="tut-dots" aria-hidden="true"></span><button type="button" class="btn ghost small-btn" data-act="tut-g-back">Back</button><button type="button" class="btn small-btn" data-act="tut-g-next">Next</button></div></div>`;
  document.body.appendChild(el);
  TUT.g={id,G,i:0,el,ret,auto:!!auto,has:null,go:false};
  const app=document.getElementById('app');if(app)try{app.inert=true;}catch(e){}
  window.addEventListener('scroll',tutOnScroll,{passive:true});window.addEventListener('resize',tutOnResize);
  try{spTutGo(G.p[0]);}catch(e){}
  TUT.g.has=!!tutTarget(G.p[0]);tutBody(0);tutPlace(true);
  /* a page a navigation has just drawn is put back at its place on the next frame (uxAfter). A guide that opened before
     that frame (its check runs 80 ms after the drawing; on a busy machine or a slow phone the frame comes later) had its
     scroll undone, and the docked sheet covered what it points at (CI, 12 Dec 2026). Placed again after that frame; one
     that is later still leaves an open guide where it is (uxAfter) */
  requestAnimationFrame(()=>requestAnimationFrame(()=>{const g=TUT.g;if(g&&g.el===el)tutPlace(true);}));
  const h=el.querySelector('#tut-g-h');if(h)try{h.focus({preventScroll:true});}catch(e){}
  return true;
}
function tutGuideClose(quiet){
  const g=TUT.g;if(!g)return;TUT.g=null;cancelAnimationFrame(TUT.raf);g.el.remove();
  window.removeEventListener('scroll',tutOnScroll);window.removeEventListener('resize',tutOnResize);
  const app=document.getElementById('app');if(app)try{app.inert=false;app.removeAttribute('inert');}catch(e){}
  if(quiet)return;
  const r=g.ret,t=r&&r.isConnected&&r!==document.body&&r.focus?r:document.querySelector(`[data-act="tut-guide"][data-g="${g.id}"]`)||document.querySelector('.nav-btn.on');
  if(t)try{t.focus({preventScroll:true});}catch(e){}
}
function tutStep(d,btn){
  const g=TUT.g;if(!g)return;const k=g.i+d;if(k<0)return;if(k>=g.G.p.length){if(btn)tutGuideClose();return;}
  g.i=k;try{spTutGo(g.G.p[k]);}catch(e){}g.has=!!tutTarget(g.G.p[k]);tutBody(d);
  const spot=g.el.querySelector('.tut-spot');spot.classList.add('mv');clearTimeout(TUT.mv);TUT.mv=setTimeout(()=>spot.classList.remove('mv'),420);
  tutPlace(true);
  const a=document.activeElement;if(!g.el.contains(a)||a.disabled){const nx=g.el.querySelector('[data-act="tut-g-next"]');if(nx)nx.focus({preventScroll:true});}
}
function tutThere(){
  const g=TUT.g;if(!g)return;const t=g.G.p[g.i].tg;if(!t)return;S.spBody=t.b;if(t.b==='belt')S.btTab=t.tab||'map';try{spTutThere(t);}catch(e){}g.go=true;
  const nx=g.el.querySelector('[data-act="tut-g-next"]');if(nx)try{nx.focus({preventScroll:true});}catch(e){}
  if(S.view==='space')render();else go('space');
}
document.addEventListener('keydown',e=>{
  const g=TUT.g;if(!g)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();tutGuideClose();return;}
  if(e.key==='Tab'){const f=tutFocusables();if(!f.length){e.preventDefault();return;}const i=f.indexOf(document.activeElement);
    if(e.shiftKey){if(i<=0){e.preventDefault();f[f.length-1].focus();}}else if(i<0||i===f.length-1){e.preventDefault();f[0].focus();}return;}
  if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();tutStep(e.key==='ArrowRight'?1:-1,false);}
},true);
document.addEventListener('focusin',e=>{const g=TUT.g;if(!g)return;const sh=g.el.querySelector('.tut-sheet');if(sh&&!sh.contains(e.target)){const f=tutFocusables();try{(f[0]||sh).focus({preventScroll:true});}catch(_){}}});

/* ── the Space page: a short checklist on each body’s tab, with the “?” that reopens its guide ── */
function tutBodyList(id,n,now){
  now=now||Date.now();const col=b=>n.sp&&n.sp[b]?spColony(SPB[b],n.sp[b],n.sp.tf):null,has=(c,k)=>!!c&&c.blds.some(x=>x.k===k&&x.d<=now);
  if(id==='moon'){const c=col('moon');return [['Land your colony',!!c],['Claim 5 tiles',!!c&&c.cells.length>5],['Build a Habitat Dome',has(c,'hd')],['Reach 1 million people',!!c&&(spMileT(c,0)>0||spPop(c,now)>=1)],['Build the Starport',has(c,'sp')]];}
  if(id==='mars'){const c=col('mars');return [['Land on Mars',!!c],['Build a Pressurised Township',has(c,'pt')],['Switch on a Terraforming Engine',has(c,'te')],['Reach 10 million people',!!c&&(spMileT(c,1)>0||spPop(c,now)>=10)],['Build the Olympus Spaceport',has(c,'os')]];}
  const b=n.belt;let home=false;
  if(b&&b.st>=0)try{const me=btMe(btWorld(now));home=!!me&&me.ms.some(q=>q.th<=now&&q.res&&!q.res.j);}catch(e){}
  return [['Launch the Belt Expedition',!!b],['Answer news from the ship',!!b&&/[0-2]/.test(b.ev||'')],['Finish a research node',!!b&&btCount(b.rd)>0],['Found your station',!!b&&b.st>=0],['Bring home a haul',home]];
}
const TUT_BODY={moon:{g:'m',nm:'The Moon'},mars:{g:'r',nm:'Mars'},belt:{g:'ba',nm:'The belt'}};
function tutStrip(id,now){
  const n=S.nation;if(!n||n.npc)return '';const L=tutBodyList(id,n,now),d=L.filter(x=>x[1]).length,all=d===L.length,B=TUT_BODY[id];
  const q=[...B.g].map(g=>`<button type="button" class="tut-q" data-act="tut-guide" data-g="${g}" aria-label="Open the guide: ${esc(TUT_GUIDES[g].bt)}"><span class="tut-qi" aria-hidden="true">?</span><span class="tut-ql" aria-hidden="true">${esc(TUT_GUIDES[g].sh)}</span></button>`).join('');
  return `<section class="tut-bd${all?' all':''}" aria-label="${esc(B.nm)}: first five tasks"><div class="tut-bd-h"><p class="eyebrow">${esc(B.nm)}: ${all?'all five done':'first five'}</p><span class="stp-n">${d} of ${L.length}</span><span class="tut-bd-q">${q}</span></div>${all?'':`<ol class="tut-bd-l">${L.map(([t,ok])=>`<li class="${ok?'done':''}"><span class="stp-i" aria-hidden="true">${ok?'✓':''}</span><span>${esc(t)}${ok?'<span class="tut-sr"> (done)</span>':''}</span></li>`).join('')}</ol>`}</section>`;
}
function tutSpaceHtml(h,now){
  const n=S.nation;if(!n||n.npc)return h;now=now||Date.now();
  const after=(h,a,x)=>{const i=h.indexOf(a);if(i<0)return h;const j=h.indexOf('</div>',i);return j<0?h:h.slice(0,j+6)+x+h.slice(j+6);};
  if(S.spBody==='belt')return typeof btReady==='function'&&btReady(n,now)?after(h,'<div class="bt-sub"',tutStrip('belt',now)):h;
  const id=S.spBody==='mars'?'mars':'moon';if(!spAccess(n,id,now))return h;
  return after(h,'<div class="stabs sp-tabs"',tutStrip(id,now));
}
/* wrapped when the game starts, after every module has loaded, so the Belt tab (H's wrapper) is inside it whatever the order */
let tutWrapped=false;
start=(f=>function(){if(!tutWrapped&&VIEWS_EXT.space){tutWrapped=true;VIEWS_EXT['space']=(g=>now=>{let h=g(now);try{h=tutSpaceHtml(h,now);}catch(e){}return h;})(VIEWS_EXT.space);}return f.apply(this,arguments);})(start);

/* ── How to play: a Tutorial section at the top, with every group as far as this nation has gone ── */
function tutHelp(n){
  const me=!!n&&!n.npc,m=n||{};
  const groups=TUT_LISTS.map(L=>{
    if(L.k==='ambitions')return `<h3 class="help-h3" id="tut-hl-${L.k}">${esc(L.eb)}</h3><p>${esc(L.lede)}</p>${tutLedger(me?n:m,me,false)}`;
    const st=me?tutState(n,L):tutTasks(L,n).map(s=>({s,k:s.k,ok:false,lock:''})),core=st.filter(x=>!x.s.ack),done=core.filter(x=>x.ok).length;
    const need=L.need?` Any ${L.need===2?'two':'three'} of the ${core.length} finish it, and the others still pay when you do them.`:'';
    return `<h3 class="help-h3" id="tut-hl-${L.k}">${esc(L.t())}${L.opt?' <span class="hint">· optional</span>':''}</h3><p>${esc(L.lede)}${need}${me?` <span class="hint">${done} of ${core.length} done.</span>`:''}</p>
      <ol class="stp-l tut-hl-l">${st.map(x=>tutRow(m,x,me)).join('')}</ol>${tutBonusLine(m,L)}`;}).join('');
  return `<p>Your Nation page shows a short main path first: settle your capital, claim land, start a building and answer three edicts, then sign the founding charter. After it, Build your future asks for any two of four ways to grow. Your region, Make the nation your own, the Bonus tasks and To the Moon are optional and open from the start (To the Moon joins your next steps once the Space Port opens), and the ledger of ambitions keeps everything else for the long game. Every bonus task done unlocks four designs for Customise. The page suggests at most three things at a time, and only things your nation can do now.</p>
    <p>Every task ticks itself off from what your nation has actually done, wherever you did it, and pays the first time: land credits to spend on the map and, for most, a gift of resources. A task keeps its reward even if it later comes undone. A finished part pays a bonus once, and an epithet for your nation under Epithet in Customise.</p>
    <p>Some tasks wait on your nation: a second city opens with your first building, alliances at ${fmtPopShort(featureAt('alli'))}, bids for the Games at ${fmtPopShort(featureAt('host'))}, and the Assembly to nations a day old (a Guest Nation once it has answered the Assembly’s summons, after its sixth edict). Until then the task says what it waits for.</p>
    ${me&&tutHid(n)?`<div class="row"><button type="button" class="btn ghost small-btn" data-act="tut-restore">Show What’s next again</button><span class="hint">It is hidden on this device. Settings › Display has the same switch.</span></div>`:''}${groups}
    <h3 class="help-h3">Space guides</h3>
    <p>Space has guides of its own. The first time you open the Space page, a tour shows you round it: the space agency, its missions, the survey chart and what to do first. The first time the Moon opens to you, then Mars, then the asteroid belt, and again when your ship reaches the belt, a short guide walks through what is new, pointing at the Space page as it goes. Each appears once for your nation, on whichever device you play, and never while you are in the middle of something. Each body’s tab also keeps a checklist of its first five tasks, with a “?” that reopens its guide.</p>
    ${me?`<div class="tut-hb">${[...TUT_GS].map(g=>`<button type="button" class="btn ghost small-btn" data-act="tut-guide" data-g="${g}"><span class="tut-qi" aria-hidden="true">?</span>${esc(TUT_GUIDES[g].bt)}</button>`).join('')}</div>`:''}`;
}
HELP_EXT.push({k:'tut',t:'Tutorial',top:true,body:n=>tutHelp(n)});
uxUnlockInfo=(f=>function(id){return UNLOCKS[id]&&UNLOCKS[id].src==='tut'?{label:'View the tutorial',view:'help',target:'#help-tut'}:f.apply(this,arguments);})(uxUnlockInfo);

/* ── actions ── */
/* to a part of a page (to: its id); a section of How to play waits for the guide's file (helpLater) */
function tutGo(v,b,to){
  if(b){S.spBody=b;if(b==='belt')S.btTab='map';}go(v);if(!to)return;let k=0;
  const f=()=>{const t=document.getElementById(to);if(!t){if(v==='help'&&!LZ.mods.help)helpLater('#'+to);else if(++k<12)setTimeout(f,50);return;}t.scrollIntoView({block:'start',behavior:mfxRM()?'auto':'smooth'});
    const h=t.matches('h1,h2,h3,input,select,textarea')?t:t.querySelector('h2[tabindex]')||t;try{if(!h.hasAttribute('tabindex')&&!h.matches('input,select,textarea'))h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}catch(e){}};
  setTimeout(f,30);
}
/* a ledger task that wants one tab of the Diplomacy page: the page draws the tab AL.tab names */
function tutDpGo(tab){try{AL.tab=tab;}catch(e){}if(S.view!=='diplomacy')go('diplomacy');else render();}
/* and one that wants a tab of the Government page, with the card on it brought into view */
function tutGvGo(tab,to){try{GV.tab=tab;}catch(e){}tutGo('government','',to);}
/* Name your first city: the Cities page, with the capital open and its rename form ready */
function tutCityGo(){
  const n=S.nation,c=n&&tutCapCity(n);if(!c){go('issues');return;}
  go('cities');S.cxSel=c.id;S.cityOpen=null;S.cxBp=null;S.cxv='city';S.cxTab='more';S.c3Ren=c.id;S.c3RenVal='';S.c3RenErr='';render();
  let k=0;const f=()=>{const i=document.getElementById('c3-ren');if(!i){if(++k<12)setTimeout(f,50);return;}i.scrollIntoView({block:'center',behavior:mfxRM()?'auto':'smooth'});try{i.focus({preventScroll:true});i.select();}catch(e){}};
  setTimeout(f,30);
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(a.slice(0,4)!=='tut-')return;
  if(a==='tut-guide'){e.preventDefault();tutGuideOpen(el.dataset.g,false,el);return;}
  if(a==='tut-g-close'){tutGuideClose();return;}
  if(a==='tut-g-next'){tutStep(1,true);return;}
  if(a==='tut-g-back'){tutStep(-1,true);return;}
  if(a==='tut-g-there'){tutThere();return;}
  if(a==='tut-hide'){tutHide(true);render();toast('What’s next is hidden on this device. Settings › Display, or How to play, brings it back.');
    const h=document.querySelector('#main h1,.hero h1');if(h)try{if(!h.hasAttribute('tabindex'))h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}catch(e){}return;}
  if(a==='tut-show'||a==='tut-restore'){tutHide(false);tutGo('nation','','tut-h');toast('What’s next is back on your Nation page.');return;}
  if(a==='tut-hon-x'){tutHonHide(true);render();toast('Earned in the tutorial is hidden on this device. Settings › Display brings it back.');
    const h=document.getElementById('tut-h');if(h)try{h.focus({preventScroll:true});}catch(e){}return;}
  if(a==='tut-fin-x'||a==='tut-fin-see'){const n=S.nation;if(!n)return;tutFinSeen(n,el.dataset.k||'');
    if(a==='tut-fin-see'&&el.dataset.id&&typeof unlockShow==='function'&&unlockShow(el.dataset.id))return;render();const h=document.getElementById('tut-h');if(h)try{h.focus({preventScroll:true});}catch(e){}return;}
  if(a==='tut-later'){try{if(S.nation)localStorage.setItem(TUT_LATER,String(S.nation.seed));}catch(e){}render();const h=document.getElementById('tut-h');if(h)try{h.focus({preventScroll:true});}catch(e){}return;}
  if(a==='tut-sheet'){e.preventDefault();const d=document.getElementById('tut-dlg');if(d&&d.open){d.dataset.l=el.dataset.l||'region';tutSheetSync(true);d.scrollTop=0;try{d.querySelector('#tut-sh-h').focus({preventScroll:true});}catch(x){}return;}tutSheetOpen(el.dataset.l||'region',el);return;}
  if(a==='tut-sheet-x'){const d=document.getElementById('tut-dlg');if(d)d.close();return;}
  if(a==='tut-sec'){TUT.sec=el.dataset.s;tutSheetSync(true);const b=document.getElementById('tut-tab-'+el.dataset.s);if(b)try{b.focus({preventScroll:true});}catch(x){}return;}
  if(a==='tut-city'){tutCityGo();return;}
  if(a==='tut-dig'){S.museumFor=null;S.muHall='digs';S.colDetail=null;S.muRen=false;go('museum');return;}
  if(a==='tut-mus'){S.museumFor=null;S.muHall='entrance';S.colDetail=null;S.muRen=false;go('museum');return;}
  if(a==='tut-spy'){S.ibTab='ops';go('intel');return;}
  if(a==='tut-dp-emb'){tutDpGo('embassies');return;}
  if(a==='tut-dp-ty'){tutDpGo('treaties');return;}
  if(a==='tut-dp-jv'){tutDpGo('ventures');return;}
  if(a==='tut-dp-gf'){tutDpGo('gifts');return;}
  if(a==='tut-sp-mars'){tutGo('space','mars');return;}
  if(a==='tut-sp-belt'){tutGo('space','belt');return;}
  if(a==='tut-gv-brief'){tutGvGo('cabinet','gv-brief');return;}
  if(a==='tut-gv-tax'){tutGvGo('budget','gv-txc');return;}
  if(a==='tut-new-x'){tutNewDismiss();return;}
  if(a==='tut-go'){tutGo(el.dataset.v,el.dataset.b||'',el.dataset.to||'');return;}
});
/* the ledger's tabs: arrow keys move between them */
document.addEventListener('keydown',e=>{const t=e.target;if(!t||!t.classList||!t.classList.contains('tut-tab')||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const tabs=[...t.parentElement.querySelectorAll('.tut-tab')],i=tabs.indexOf(t),j=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  e.preventDefault();tabs[j].click();});


/* ───────── the Script Studio's place in the game, and what a script does beyond it (31 December 2026; docs/script-studio.md) ─────────
   The owner picked all eighteen ideas for the Script Studio. The drawing of a script is in 0430; the Studio itself is
   game/lazy/scriptstudio.js and the Codebreaker game/lazy/codebreaker.js, neither fetched before somebody opens it. Here:
   the way in, the places outside the Studio that show a script, the alphabets a nation keeps and those it wrote in before
   (n.scrV, n.scrH), and the ciphers it has broken (n.cb). */
const SCS={on:false,d:null,hist:[],fut:[],tab:'style',see:'key',try:'',opener:null,ed:null};
function scsOpen(see){
  if(!S.nation||SCS.on)return Promise.resolve();SCS.on=true;SCS.d=null;SCS.opener=document.activeElement;
  let el=document.getElementById('sc-st');if(!el){el=document.createElement('div');el.id='sc-st';el.className='cst scst';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Script Studio');document.body.appendChild(el);}
  el.hidden=false;document.documentElement.classList.add('cst-on');if(!LZ.mods.scriptstudio)el.innerHTML=`<div class="cst-bar"><h2 class="cst-h">Script Studio</h2></div>${lzWait('scriptstudio','the Script Studio')}`;
  return lzLoad('scriptstudio').then(M=>{if(SCS.on)M.open(see);},()=>{if(!SCS.on)return;scsClose();toast('The Script Studio could not be loaded. Check the connection and try again.');});
}
function scsClose(){
  const M=LZ.mods.scriptstudio,lost=!!(M&&SCS.d&&M.dirty());SCS.on=false;const el=document.getElementById('sc-st');if(el){el.hidden=true;el.innerHTML='';}document.documentElement.classList.remove('cst-on');render();
  if(lost)toast('Closed. Your unsaved script is kept on this device: open the Script Studio to go on.');const o=SCS.opener;if(o&&o.isConnected)o.focus({preventScroll:true});
}
/* before the Studio has arrived, Escape closes it too */
document.addEventListener('keydown',e=>{if(SCS.on&&!SCS.d&&e.key==='Escape'){e.preventDefault();scsClose();}});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-scs="open"],[data-scr-play],[data-cbk="open"]');if(!el||!S.nation)return;
  if(el.dataset.cbk){e.preventDefault();cbkOpen(el.dataset.id);return;}
  if(el.dataset.scs){e.preventDefault();e.stopPropagation();scsOpen(el.dataset.v);return;}
  /* the lines of the script card write themselves, by the Studio's file; the page may have been drawn again meanwhile */
  const id=el.dataset.scrPlay,go1=()=>{const x=id?findNation(id):{n:S.nation},M=LZ.mods.scriptstudio;if(x&&x.n&&M)M.write([...document.querySelectorAll('#scr-card [data-scw]')],scrFor(x.n,'page'));};
  if(LZ.mods.scriptstudio)go1();else{el.disabled=true;lzLoad('scriptstudio').then(()=>setTimeout(go1,80),()=>{el.disabled=false;toast('That could not be loaded. Check the connection and try again.');});}
});
LZ_API.scriptstudio=()=>({S,SCS,esc,hash,clone,commit,toast,render,cz,cuOf,cuNoteSVG,cuCoinSVG,cuNest,flagSVG,czDefaultArms,czArmsSVG,lpClass,lpGlyph,dmSignN,dmWaxN,annoOf,fmtDate,cstDown,idCard,myId,stuBar,sdrKeep,sdrDrop,sdrValid,sdrBase,CZ_TICK,still:mfxRM,shut:scsClose,airlineOf,scrPlate,
  SCR_FAM,SCR_TM,SCR_INK,SCR_ON,SCR_RD,SCR_CT,SCR_NM,SCR_CP,SCR_JN,SCR_FX,SCR_GP,SCR_HT,SCR_W,SCR_H,SCR_SL,SCR_ABC,SCR_DIR,SCR_MAX,SCR_BRUSH,SCR_BRF,SCR_NRD,SCR_VER,scrVerFit,
  scrClean,scrDef,scrOf,scrFamOf,scrSet,scrAlike,scrLay,scrPaths,scrInkP,scrSk,scrSVG,scrLine,scrRow,scrInk,scrFamLine,scrWith,scrSmooth,scrSample,scrSampleZ,scrEdParse,scrEdCode});

/* ── the alphabets a nation keeps to come back to (n.scrV) and those it wrote in before (n.scrH) ──
   Up to five kept, up to six earlier ones; both together at most SCR_ROOM characters of the record, the oldest earlier
   ones leaving first (docs/nation-size.md). n.scrT is when the script in use was first saved. */
const SCR_VER=5,SCR_PAST=6,SCR_ROOM=24000;
const scrSz=v=>JSON.stringify(v||[]).length;
const scrVerFit=(V,H)=>scrSz(V)<=SCR_ROOM-(H&&H.length?Math.min(6000,scrSz(H)):0);
function scrPastFit(H,V){let h=H.slice(-SCR_PAST);while(h.length&&scrSz(h)+scrSz(V)>SCR_ROOM)h=h.slice(1);return h;}
NORM_HOOKS.push((n,d)=>{
  const V=(Array.isArray(d&&d.scrV)?d.scrV:[]).filter(x=>x&&typeof x==='object').slice(-SCR_VER).map(x=>({nm:String(x.nm||'').replace(/[<>]/g,'').slice(0,30)||'Alphabet',t:Math.max(0,+x.t||0),c:scrClean(x.c)})).filter(x=>x.c);while(V.length&&scrSz(V)>SCR_ROOM)V.shift();if(V.length)n.scrV=V;else delete n.scrV;
  const H=scrPastFit((Array.isArray(d&&d.scrH)?d.scrH:[]).filter(x=>x&&typeof x==='object'&&+x.b>0).map(x=>({a:Math.max(0,+x.a||0),b:+x.b,c:scrClean(x.c)||{}})),V);if(H.length)n.scrH=H;else delete n.scrH;
  const t=+(d&&d.scrT);if(t>0&&Number.isFinite(t))n.scrT=t;else delete n.scrT;
  const c=d&&d.cb,l=c&&typeof c==='object'&&Array.isArray(c.l)?c.l.filter(k=>typeof k==='string'&&/^[0-9a-z]{1,8}$/.test(k)).slice(-CBK_KEEP):[],k=c&&Number.isInteger(c.n)&&c.n>0?Math.min(c.n,99999):0;if(k||l.length)n.cb={n:Math.max(k,l.length),l};else delete n.cb;
});
/* a script that is replaced goes to the museum, unless it was in use for less than a day: letters still being tried out */
COMMIT_HOOKS.push((n,old)=>{
  if(!n||n.npc||!old||JSON.stringify(old.scr||null)===JSON.stringify(n.scr||null))return;
  const now=Date.now(),H=Array.isArray(n.scrH)?n.scrH:[],from=+old.scrT||(old.scr?0:n.founded||0);n.scrT=now;
  if(from&&now-from<DAY)return;n.scrH=scrPastFit(H.concat({a:from,b:now,c:clone(scrClean(old.scr)||{})}),n.scrV);if(!n.scrH.length)delete n.scrH;
});
/* the museum's Gallery of Leaders: the scripts of the nation, as it has its flags and its banknotes */
function scrHistHTML(x){
  const n=x&&x.n,H=n&&Array.isArray(n.scrH)?n.scrH:[];if(!n||n.npc||!H.length)return '';
  const fig=(c,cap)=>`<figure class="scr-hf">${scrLine(n,n.name,{sp:{...Object.assign(scrDef(n),scrClean(c)||{}),dr:'ltr'},notitle:1})}<figcaption>${cap}</figcaption></figure>`;
  return `<section class="section"><h2 class="h2">Scripts of ${esc(n.name)}</h2><p class="hint">The nation’s name in every alphabet it has written in, newest first.</p><div class="scr-hist">${fig(n.scr,`<b>In use now</b>, since ${esc(fmtDate(n.scrT||H[H.length-1].b))}`)}${H.slice().reverse().map(h=>fig(h.c,`${h.a?esc(fmtDate(h.a))+' –':'Until'} ${esc(fmtDate(h.b))}`)).join('')}</div></section>`;
}

/* ── the script in other places ── */
/* a name in the script under or over the plain one, where the nation turned that place on (k): cities, airline, edicts */
function scrPlate(n,t,k,o){try{const sp=o&&o.sp||scrFor(n,k);return sp&&t?`<span class="scr-plate${o&&o.cls?' '+o.cls:''}">${scrLine(n,t,{sp:{...sp,dr:sp.dr==='rtl'?'rtl':'ltr'},label:'',notitle:1}).replace('role="img" aria-label=""','aria-hidden="true"')}</span>`:'';}catch(e){return '';}}
/* a line of the script on a canvas: its middle (or, o.left, its start) on x, its foot on y, h tall, at most mw wide; o.halo
   an outline in that colour, o.lw wide. Returns its width. The paths are kept per nation while the script and the words
   stay the same: the map draws its labels again with every move */
const SCR_CV=new WeakMap();
function scrCanvas(g,n,sp,t,x,y,h,mw,ink,o){
  o=o||{};const k=JSON.stringify([n.scr||0,t]);let v=SCR_CV.get(n);if(!v||v.k!==k){const L=scrLay({...sp,dr:sp.dr==='rtl'?'rtl':'ltr'},t);let st='',fl='';for(const it of L.items){const p=scrPaths(it.g,it.x,sp);st+=p.st+(it.j||'');fl+=p.fl;}v={k,w:L.w,st:st?new Path2D(st):null,fl:fl?new Path2D(fl):null};SCR_CV.set(n,v);}
  if(!v.w||!v.st&&!v.fl)return 0;const s=Math.min(h/SCR_H,mw/v.w),sk=scrSk(sp);if(o.measure)return v.w*s;
  g.save();g.translate(o.left?x:x-v.w*s/2,y-SCR_H*s);g.scale(s,s);if(sk)g.transform(1,0,-Math.tan(sp.sl*Math.PI/180),1,sk,0);g.lineCap=sp.tm==='flat'?'butt':'round';g.lineJoin='round';const w=SCR_W[sp.w||2];
  if(o.halo){g.strokeStyle=o.halo;g.lineWidth=w+(o.lw||3)/s;if(v.st)g.stroke(v.st);if(v.fl){g.lineWidth=(o.lw||3)/s;g.stroke(v.fl);}}
  g.strokeStyle=g.fillStyle=ink;g.lineWidth=w;if(v.st)g.stroke(v.st);if(v.fl)g.fill(v.fl);g.restore();return v.w*s;
}
/* a capital's name in its nation's script over its label on the map, close up, where there is room */
function scrMapCap(g,ct,px,y,fs,boxes,col){
  const n=ct&&(ct.fn||null),sp=n&&ct.nm?scrFor(n,'map'):null;if(!sp)return;const h=fs*.95,w=scrCanvas(g,n,sp,ct.nm,px,y,h,150,'',{measure:1}),b={x:px-w/2-3,y:y+2,w:w+6,h:h+4};
  if(!w||dcHit(b,boxes))return;boxes.push(b);{const r=g.canvas&&g.canvas._cp;if(r)r.scr=(r.scr||0)+1;}g.save();g.globalAlpha=.9;scrCanvas(g,n,sp,ct.nm,px,y+h+3,h,150,col.ink,{halo:col.sheet,lw:2.6});g.restore();
}
/* the script of the words on a flag (f.tf 'scr'): what those letters need, kept with the flag (f.ts), so that it is drawn
   wherever the flag is, without the nation. Signs drawn by hand that would make it too long are left out */
const SCR_FTS=1500;
function scrForFlag(sp,t){
  const q=scrClean(sp);if(!q)return null;for(const k of ['on','ink','fx','dr'])delete q[k];const L=new Set(scrChars(t));
  for(const k of ['cg','lf','rr','pn'])if(q[k]){for(const c of Object.keys(q[k]))if(!L.has(c))delete q[k][c];if(!Object.keys(q[k]).length)delete q[k];}
  if(JSON.stringify(q).length>SCR_FTS)delete q.cg;return JSON.stringify(q).length<=SCR_FTS?q:null;
}
function fgScr(ts,t,y,h,mw,col){const sp=Object.assign(scrDef({}),scrClean(ts)||{},{ink:'',fx:'',on:[]});return scrRow(sp,t,150,y,h,mw,col);}
COMMIT_HOOKS.push(n=>{if(!n||n.npc||!n.flag||n.flag.tf!=='scr'||!n.flag.tx)return;const q=scrForFlag(scrOf(n),n.flag.tx);if(q&&JSON.stringify(q)!==JSON.stringify(n.flag.ts))n.flag.ts=q;});

/* ── the Codebreaker: another nation's cipher ──
   Each nation's clerks put their signs in another order every week (cbkKey), so the key on its page does not help; but the
   first line of what is intercepted is always their motto. A cipher counts once (its nation and week, n.cb.l). */
const CBK={on:false,id:'',q:null,opener:null},CBK_KEEP=150;
const cbkWeek=(now=Date.now())=>Math.floor((now-4*DAY)/(7*DAY));
const cbkMark=(id,w=cbkWeek())=>hash('cb:'+id+':'+w).toString(36);
const cbkCan=x=>!!(x&&x.n&&!x.me&&x.id&&x.id!==myId());
const cbkDone=(id,w)=>((S.nation&&S.nation.cb&&S.nation.cb.l)||[]).includes(cbkMark(id,w));
function cbkOpen(id){
  const x=findNation(id);if(!cbkCan(x)||CBK.on||OBS||PV)return;Object.assign(CBK,{on:true,id,opener:document.activeElement});
  let el=document.getElementById('cb-st');if(!el){el=document.createElement('div');el.id='cb-st';el.className='cst cbst';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Codebreaker');document.body.appendChild(el);}
  el.hidden=false;document.documentElement.classList.add('cst-on');if(!LZ.mods.codebreaker)el.innerHTML=lzWait('codebreaker','the Codebreaker');
  lzLoad('codebreaker').then(M=>{if(CBK.on)M.open(el);},()=>{if(!CBK.on)return;cbkClose();toast('The Codebreaker could not be loaded. Check the connection and try again.');});
}
function cbkClose(){CBK.on=false;CBK.q=null;const el=document.getElementById('cb-st');if(el){el.hidden=true;el.innerHTML='';}document.documentElement.classList.remove('cst-on');render();const o=CBK.opener;if(o&&o.isConnected)o.focus({preventScroll:true});}
/* a cipher broken: counted once, on the player's own nation */
function cbkWon(id,w){
  const n=S.nation;if(!n||cbkDone(id,w))return false;const m=clone(n),l=(m.cb&&m.cb.l||[]).concat(cbkMark(id,w)).slice(-CBK_KEEP);m.cb={n:(m.cb&&m.cb.n||0)+1,l};commit(m);return true;
}
LZ_API.codebreaker=()=>({S,CBK,esc,hash,rng,toast,findNation,allNations,myId,scrOf,scrFor,scrSVG,scrChars,scrInk,scrLine,SCR_ABC,cbkWeek,cbkDone,cbkWon,cbkCan,shut:cbkClose,nameOf:n=>n.name});
achDef('spy','cbk-1','b','Codebreaker','Break the cipher of another nation.',1,x=>x.npc?0:(x.n.cb||{}).n||0);
achDef('spy','cbk-10','s','The Black Chamber','Break 10 ciphers of other nations.',10,x=>x.npc?0:(x.n.cb||{}).n||0);
achDef('spy','cbk-30','g','Every Sign Known','Break 30 ciphers of other nations.',30,x=>x.npc?0:(x.n.cb||{}).n||0);
HELP_EXT.push({k:'codebreaker',t:'The Codebreaker',body:()=>`<p>The page of every other nation has <b>Break their cipher</b>, beside the nation’s script. Its clerks write in the nation’s own signs, but put them in another order every week, so the key on the page does not help you.</p>
<p>What you intercepted has two lines. The first is always the nation’s motto, which you can read on its page: every letter you place there is placed in the second line too. Work out the rest from what is left. Three times a cipher you may ask the clerks for a letter.</p>
<p>A cipher broken counts towards the <b>Codebreaker</b> achievements, once for each nation and week. It earns nothing else, and the other nation is not told.</p>`});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.script2=()=>({SCS,CBK,scsOpen,scsClose,scrPlate,scrCanvas,scrForFlag,scrHistHTML,scrVerFit,cbkOpen,cbkClose,cbkWon,cbkDone,cbkWeek,cbkMark,studio:()=>LZ.mods.scriptstudio,code:()=>LZ.mods.codebreaker});}catch(e){}

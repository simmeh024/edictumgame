/* ───────── the computer nations' laws, kept between visits (12 December 2026) ───────── */
/* Every page replayed each computer nation's laws from NPC_EPOCH, one npcStep a day (npcLive): some 390 steps in
   December 2026, and the issue pool they choose from made afresh, before the first page could show (allNations: the
   Great Dam's check, the founding draft). About a quarter of a second on a phone, and more every day. Now a page keeps
   what its first replay worked out in this browser's IndexedDB (edictum-cache, beside the rivers: rvStore); src/stub.js
   reads it while the game downloads (window.__edictum.npc), and the next page takes it up and steps on only from the
   last day it holds: on most pages no step at all.
   The kept days are taken up only where a replay from day 0 could not come out differently:
   - the key (npcKeyOf): the build (NPC_SIG, which build.py makes from the whole game script, so any change to the code
     or the edicts gives a new key), the region, NPC_EPOCH and MAP_VER. The pool is kept under it too: the issue ids, in
     order, with their places in ISSUES_RANDOM.
   - each nation's record as this page made it, before its first step (npcSeedOf: a hash of the record), so a nation
     that starts differently (the Free Haalesh exile, from the server) starts again from its own first day.
   - the world (npcWorldSig). A few edicts computer nations choose from ask about the world, not the nation: the Great
     Statue's phase (wndPhase), the region's hemisphere for the seasons (seaHemi) and whether this player hosts the Games
     in a given week (gamesHosting). A replay asks them as the world stands when it runs, so kept days are taken up only
     if each answers now as it did when they were worked out; otherwise the page replays every day, as before.
     test/npc-replay-page.mjs fails if those edicts come to ask anything else that is not the nation's own.
   - only days that have come (the last one kept no later than now), and only what a page's first call worked out (the
     world is the same all through one call): later calls in the same page are not kept.
   test/npc-replay-page.mjs replays with and without kept days, for many dates, and requires the same nations;
   test/npc-kept.test.mjs checks the keeping and taking up. var, not const: npcLive may run before this file has. */
var NPC_SIG=/*NPC_SIG*/'';
var NPC_KEPT_TAIL=['_ld','extra','laws','_hist'];
/* a nation's record as the page made it: a hash of all of it, taken before its first step here */
function npcSeedOf(x){
  let s=NPCK.seen.get(x);
  if(s==null){let j='';try{j=JSON.stringify(x)||'';}catch(e){}
    s=j?hash(j).toString(36)+'.'+hash('~'+j).toString(36)+'.'+j.length:'';NPCK.seen.set(x,s);if(NPCK.json&&j)NPCK.json.set(x.id,j);}
  return s;
}
function npcKeyOf(){return ['npc1',NPC_SIG||'',REG.id,NPC_EPOCH,MAP_VER].join('|');}
/* the time of the latest law the nations have passed */
function npcUpTo(){let t=0;for(const x of NPC_NATIONS)if(x._ld>=0)t=Math.max(t,npcLawAt(x.id,x._ld));return t;}
/* what the computer nations' edicts ask of the world, for the days up to upTo: null if it cannot be read */
function npcWorldSig(upTo){
  try{
    const g=[],k=B1_AT;
    try{for(let e=edOf(NPC_EPOCH),e1=edOf(upTo);e<=e1;e++){B1_AT=Math.max(edStart(e),NPC_EPOCH);let v=false;try{v=!!gamesHosting(null);}catch(err){}if(v)g.push(e);}}
    finally{B1_AT=k;}
    return 'w'+wndPhase()+'|h'+seaHemi()+'|g'+g.join(',');
  }catch(e){return null;}
}
/* a nation's days as they are kept: everything npcStep writes, and the order the record holds its own fields in */
function npcEntry(x){
  return {id:x.id,seed:NPCK.seen.get(x)||'',ld:x._ld,ko:Object.keys(x).filter(k=>NPC_KEPT_TAIL.includes(k)),
    s:x.s,policies:x.policies,extra:x.extra,laws:x.laws,budget:x.budget,answered:x.answered,hist:x._hist};
}
function npcObj(v){return !!v&&typeof v==='object'&&!Array.isArray(v);}
/* kept days k may be taken up by x, as this page made it, at now */
function npcKeptOk(x,k,now){
  if(!npcObj(k)||k.id!==x.id||typeof k.seed!=='string'||!k.seed||k.seed!==npcSeedOf(x))return false;
  if(!Number.isInteger(k.ld)||k.ld<=(x._ld==null?-1:x._ld)||npcLawAt(x.id,k.ld)>now)return false;
  if(!Array.isArray(k.ko)||!k.ko.includes('_ld')||k.ko.some(p=>!NPC_KEPT_TAIL.includes(p))||(k.ko.includes('laws')!==Array.isArray(k.laws)))return false;
  if(!npcObj(k.s)||!npcObj(x.s)||Object.keys(k.s).length!==Object.keys(x.s).length||Object.keys(x.s).some(p=>typeof k.s[p]!=='number'))return false;
  return npcObj(k.policies)&&npcObj(k.extra)&&npcObj(k.budget)&&Array.isArray(k.answered)&&Array.isArray(k.hist)&&k.hist.length>0;
}
/* x as a replay to day k.ld leaves it: the same values, and the same fields in the same order (an object npcStep
   changes in place keeps its identity: s, policies, extra, _hist) */
function npcPut(x,k){
  const refill=(o,v)=>{for(const p of Object.keys(o))delete o[p];return Object.assign(o,v);};
  for(const p of Object.keys(x.s))x.s[p]=k.s[p];
  refill(x.policies,k.policies);
  if(!k.ko.includes('laws'))delete x.laws;
  for(const p of k.ko){
    if(p==='_ld')x._ld=k.ld;
    else if(p==='extra'){if(npcObj(x.extra))refill(x.extra,k.extra);else x.extra=k.extra;}
    else if(p==='laws')x.laws=k.laws;
    else if(Array.isArray(x._hist)){x._hist.length=0;for(const h of k.hist)x._hist.push(h);}
    else x._hist=k.hist;
  }
  x.budget=k.budget;x.answered=k.answered;
}
/* the first call of a page: take up the kept days, for each nation they are good for. True if any nation took them */
function npcKeptTake(now){
  const E=window.__edictum,c=E&&E.npc;if(E){E.npc=null;E.npcDone=true;}
  let took=0;
  try{
    if(!NPC_SIG||!npcObj(c)||c.k!==npcKeyOf())return false;
    const P=c.pool;if(npcObj(P)&&Array.isArray(P.id)&&Array.isArray(P.i)&&P.id.length===P.i.length)NPCK.pool=P;
    if(!Array.isArray(c.n)||!(c.up>0)||c.up>now||typeof c.w!=='string'||c.w!==npcWorldSig(c.up))return false;
    /* kept laws can hold a placeholder for an edict's text (0005-late-texts.js; the same build, so the same text):
       swapped for the text at once if it is in already, else when it arrives */
    for(const x of NPC_NATIONS){const k=c.n.find(e=>npcObj(e)&&e.id===x.id);if(!k||!npcKeptOk(x,k,now))continue;npcPut(x,k);try{ltePatchObj(x);}catch(e){}took++;}
  }catch(e){}
  NPCK.took=took;return took>0;
}
/* the kept pool, if its places in ISSUES_RANDOM still hold the same edicts (a pool is kept under the build's own key) */
function npcPoolKept(){
  const P=NPCK.pool;NPCK.pool=null;if(!P||!P.i.length)return null;
  const out=[];for(let j=0;j<P.i.length;j++){const is=ISSUES_RANDOM[P.i[j]];if(!is||is.id!==P.id[j])return null;out.push(is);}
  return out;
}
/* after the first call stepped: keep what it worked out, once the page is quiet, unless another call has stepped since
   (npcRev moves with every step, and with the exile) */
function npcKeepSoon(){
  try{
    if(!NPC_SIG||typeof structuredClone!=='function'||!window.indexedDB||typeof rlfDB!=='function')return;
    const up=npcUpTo(),w=npcWorldSig(up),rev=npcRev;if(w==null||!(up>0))return;
    const go=()=>{if(npcRev===rev)npcKeep(up,w);};
    if(window.requestIdleCallback)window.requestIdleCallback(go,{timeout:5000});else setTimeout(go,2000);
  }catch(e){}
}
function npcKeep(up,w){
  let v;
  try{
    const at=new Map(ISSUES_RANDOM.map((is,j)=>[is,j])),pool=npcPool?{id:npcPool.map(is=>is.id),i:npcPool.map(is=>at.has(is)?at.get(is):-1)}:null;
    if(pool&&pool.i.includes(-1))return;
    v=structuredClone({k:npcKeyOf(),up,w,at:Date.now(),pool,n:NPC_NATIONS.filter(x=>x._ld>=0&&NPCK.seen.get(x)).map(npcEntry)});
  }catch(e){return;}
  rlfDB().then(db=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,'npc:'+REG.id);t.oncomplete=()=>{try{localStorage.setItem('edictum.npc',REG.id);}catch(e){}};}).catch(()=>{});
}

/* the browser tests' window (EDICTUM_PROBE.npcKept): the nations as they stand, written out exactly (npcSer: every
   field in order, -0 apart from 0), and the replay on fresh copies of the nations as this page made them (NPCK.json),
   run to `now` in one go, or to `mid`, kept and taken up as the next page would, and on to `now` */
function npcSer(v){
  if(v===null)return 'null';const t=typeof v;
  if(t==='number')return Object.is(v,-0)?'-0':String(v);
  if(t==='string')return JSON.stringify(v);
  if(Array.isArray(v))return '['+v.map(npcSer).join(',')+']';
  if(t==='object')return '{'+Object.keys(v).map(k=>JSON.stringify(k)+':'+npcSer(v[k])).join(',')+'}';
  return t+':'+String(v);
}
function npcDiff(a,b,at){
  if(npcSer(a)===npcSer(b))return null;
  if(a&&b&&typeof a==='object'&&typeof b==='object'){
    const ka=Object.keys(a),kb=Object.keys(b);if(ka.join()!==kb.join())return at+' fields '+ka.join()+' / '+kb.join();
    for(const k of ka){const d=npcDiff(a[k],b[k],at+'.'+k);if(d)return d;}
  }
  return at+': '+npcSer(a).slice(0,200)+' / '+npcSer(b).slice(0,200);
}
if(typeof window.EDICTUM_PROBE==='function')try{NPCK.json=new Map();window.EDICTUM_PROBE.npcKept={
  sig:()=>NPC_SIG,key:npcKeyOf,ran:()=>!NPCK.first,took:()=>NPCK.took,rev:()=>[npcRev,npcNext],upTo:npcUpTo,world:()=>npcWorldSig(npcUpTo()),
  lawAt:npcLawAt,epoch:NPC_EPOCH,region:()=>REG.id,regions:()=>REGIONS.map(r=>r.id),ids:()=>NPC_NATIONS.map(x=>x.id),state:()=>npcSer(NPC_NATIONS),
  /* the edicts the nations choose from that ask a question of their own: what it says, and whether that is as written
     (an edict's own condition keeps its text, reqSrc; one given in code is renamed by the minifier) */
  reqs:()=>{const plain=String(npcRun).includes('npcLawAt');return npcPoolGet().filter(is=>is.req).map(is=>[is.id,reqText(is),plain||!!is.reqSrc]);},
  /* the pool as kept and taken up is the pool as made, edict for edict */
  pool:()=>{const made=npcPoolMake(),at=new Map(ISSUES_RANDOM.map((is,j)=>[is,j]));NPCK.pool={id:made.map(is=>is.id),i:made.map(is=>at.get(is))};const kept=npcPoolKept();
    return {n:made.length,same:!!kept&&kept.length===made.length&&kept.every((is,j)=>is===made[j]),live:!npcPool||(npcPool.length===made.length&&npcPool.every((is,j)=>is===made[j]))};},
  /* the live nations against a replay of fresh copies from day 0, at the same moment */
  live:()=>{const t=Date.now();npcLive(t);const A=[...NPCK.json.keys()].map(id=>JSON.parse(NPCK.json.get(id)));for(const x of A)npcRun(x,t);
    const L=NPC_NATIONS.filter(x=>NPCK.json.has(x.id));return {n:L.length,same:npcSer(L)===npcSer(A),diff:npcDiff(L,A,'')};},
  replay:(now,mid)=>{
    const fresh=()=>[...NPCK.json.keys()].map(id=>JSON.parse(NPCK.json.get(id)));
    const run=(xs,t)=>{let next=Infinity,steps=0;for(const x of xs){npcSeedOf(x);const [a,n]=npcRun(x,t);next=Math.min(next,a);steps+=n;}return {next,steps};};
    const A=fresh(),ra=run(A,now);
    const B=fresh(),rb=run(B,mid),kept=structuredClone(B.filter(x=>x._ld>=0).map(npcEntry));
    const C=fresh();let took=0;for(const x of C){npcSeedOf(x);const k=kept.find(e=>e.id===x.id);if(k&&npcKeptOk(x,k,now)){npcPut(x,k);took++;}}
    const rc=run(C,now);
    return {n:A.length,same:npcSer(A)===npcSer(C),diff:npcDiff(A,C,''),took,steps:[ra.steps,rb.steps,rc.steps],next:[ra.next,rc.next],moved:[ra.steps>0,took>0||rc.steps>0]};
  }
};}catch(e){}

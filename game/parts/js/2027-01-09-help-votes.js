/* ───────── How to play: "Was this useful?" and the searches that found nothing (1 January 2027) ─────────
   Each topic of the guide asks its reader Yes or No, and a guide search that finds nothing is remembered, so the team sees
   what the guide lacks. One small record a player, helpUse/<uid> {t, v, q} (firestore.rules): t the server's time of the last
   write, v {topic: 1 yes | -1 no}, q the last HVO_QMAX searches that found nothing, the newest last. The page is drawn from
   the copy on this device (HVO_KEY), so a vote shows at once and without a connection; what changed goes to the record
   HVO_WAIT after the last change and at most once a minute, and a write that fails waits for the next change or visit.
     hvoOn()      whether the questions are asked in this tab at all
     hvoOf(k)     this player's vote on topic k: 1, -1 or 0
     hvoSet(k,v)  votes 1 or -1, or takes the vote back when v is the present one; gives the vote as it is then
     hvoMiss(q)   the search box holds q and nothing matches; '' when it is empty or something matches. What stays
                  HVO_STILL ms is kept
     hvoFlush()   writes what waits, where the minute allows (on leaving the page)
   No search is kept with an @, a web address or six digits in a row: the record should hold no personal details.
   Nothing in here may break the guide, so every way in catches its own errors. */
/*@lazy help*/
const HVO_KEY='edictum.help.use',HVO_K=/^[a-z0-9-]{1,40}$/,HVO_VMAX=200,HVO_QMAX=12,HVO_QLEN=60,HVO_GAP=60e3,HVO_WAIT=5e3,HVO_STILL=2500;
const HVO_BAD=/@|:\/\/|www\.|[\p{L}\d-]\.\p{L}{2,}(?:[/\s:?#]|$)|\d(?:[ ().+/-]*\d){5,}/u;
/* L: this device's copy {u whose, v, q, c the votes changed since the last write (0: taken back), m the searches since, w
   when it was last written}; kept: it could be stored; t: the write to come; busy: one under way, since; mq, mt: a search
   still being typed, and its timer; met: this visit has looked for what an earlier one left unwritten */
const HVO={L:null,kept:true,t:0,busy:0,mq:'',mt:0,met:false};
/* not while observing a region, in an admin's view of a player or in the test region */
function hvoOn(){return !OBS&&!PV&&!FR_IN;}
function hvoCan(){return hvoOn()&&S.mode==='world'&&!!S.db&&!!S.uid&&!S.banned;}
/* a search as it is kept, or '' for one that is not */
function hvoClean(q){
  const x=String(q==null?'':q).toLowerCase().replace(/[\s|\p{Cc}]+/gu,' ').trim();
  return x.length<2||HVO_BAD.test(x)?'':[...x].slice(0,HVO_QLEN).join('').trim();
}
/* one more search: no doubles, no beginnings of it typed on the way, the newest twelve */
function hvoAdd(list,q){return list.filter(x=>!q.startsWith(x)).concat(q).slice(-HVO_QMAX);}
function hvoVotes(v,back){const o={};if(v&&typeof v==='object')for(const k of Object.keys(v))if(HVO_K.test(k)&&(v[k]===1||v[k]===-1||back&&v[k]===0))o[k]=v[k];return o;}
function hvoTexts(q){return Array.isArray(q)?q.filter(x=>typeof x==='string'&&x&&hvoClean(x)===x).slice(-HVO_QMAX):[];}
/* this device's copy; fresh: as another tab may have left it. One of another account is not used */
function hvoGet(fresh){
  const u=S.uid||'',ok=L=>!!L&&(!L.u||!u||L.u===u);let L=ok(HVO.L)?HVO.L:null;
  if(!L||fresh&&HVO.kept)try{
    const k=JSON.parse(localStorage.getItem(HVO_KEY)||'null');
    if(k&&typeof k==='object'&&ok(k))L={u:typeof k.u==='string'?k.u:'',v:hvoVotes(k.v),q:hvoTexts(k.q),c:hvoVotes(k.c,true),m:hvoTexts(k.m),w:+k.w||0};
  }catch(e){}
  if(!L)L={u,v:{},q:[],c:{},m:[],w:0};
  if(!L.u)L.u=u;return HVO.L=L;
}
function hvoKeep(){try{localStorage.setItem(HVO_KEY,JSON.stringify(HVO.L));HVO.kept=true;}catch(e){HVO.kept=false;}}
const hvoDue=L=>Object.keys(L.c).length>0||L.m.length>0;
function hvoOf(k){
  try{
    if(!hvoOn())return 0;const x=hvoGet().v[k];
    if(!HVO.met){HVO.met=true;hvoLater();}
    return x===1||x===-1?x:0;
  }catch(e){return 0;}
}
function hvoSet(k,v){
  try{
    v=+v;if(v!==1&&v!==-1||!HVO_K.test(k)||!hvoOn())return hvoOf(k);
    const L=hvoGet(true),x=L.v[k]===v?0:v;
    if(x)L.v[k]=x;else delete L.v[k];
    L.c[k]=x;hvoKeep();hvoLater();return x;
  }catch(e){return 0;}
}
function hvoMiss(q){
  try{
    q=hvoOn()?hvoClean(q):'';if(q===HVO.mq)return;
    clearTimeout(HVO.mt);HVO.mt=0;HVO.mq=q;
    if(q)HVO.mt=setTimeout(()=>{HVO.mt=0;hvoMissed(q);},HVO_STILL);
  }catch(e){}
}
function hvoMissed(q){
  try{
    const L=hvoGet(true);if(L.q[L.q.length-1]===q)return;
    L.q=hvoAdd(L.q,q);L.m=hvoAdd(L.m,q);hvoKeep();hvoLater();
  }catch(e){}
}
/* the write, once the changes have stopped and the minute since the last one is over */
function hvoLater(){
  const L=hvoGet();if(!hvoDue(L))return;
  const now=Date.now();clearTimeout(HVO.t);HVO.t=setTimeout(()=>{HVO.t=0;hvoWrite();},Math.max(HVO_WAIT,Math.min(HVO_GAP,L.w+HVO_GAP-now)));
}
/* the changes put on what the record holds now (another device may have written it), and the whole sent */
function hvoMix(v,q,c,m){
  const o=hvoVotes(v);let l=hvoTexts(q);
  for(const k of Object.keys(c))if(c[k])o[k]=c[k];else delete o[k];
  /* too many: the ones not voted on just now go first */
  const K=Object.keys(o);if(K.length>HVO_VMAX)for(const k of K.sort((a,b)=>(a in c)-(b in c)).slice(0,K.length-HVO_VMAX))delete o[k];
  for(const x of m)l=hvoAdd(l,x);
  return {v:o,q:l};
}
async function hvoWrite(){
  try{
    const now=Date.now(),L=hvoGet(true);
    if(!hvoDue(L)||!hvoCan()||navigator.onLine===false||HVO.busy&&now-HVO.busy<HVO_GAP)return;
    if(now>=L.w&&now-L.w<HVO_GAP){hvoLater();return;}
    const uid=S.uid,c={...L.c},m=[...L.m],ref=S.db.doc('helpUse/'+uid);
    HVO.busy=now;L.w=now;hvoKeep();
    try{
      const s=await ref.get(),d=s.exists?s.data()||{}:L,N=hvoMix(d.v,d.q,c,m);
      await ref.set({v:N.v,q:N.q});
      if(S.uid===uid){
        const M=hvoGet(true);for(const k of Object.keys(c))if(M.c[k]===c[k])delete M.c[k];
        M.m=M.m.filter(x=>!m.includes(x));Object.assign(M,hvoMix(N.v,N.q,M.c,M.m));hvoKeep();hvoLater();
      }
    }finally{HVO.busy=0;}
  }catch(e){}
}
function hvoFlush(){try{const L=hvoGet(true),now=Date.now();if(hvoDue(L)&&now-L.w>=HVO_GAP){clearTimeout(HVO.t);HVO.t=0;hvoWrite();}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hvoFlush();});
window.addEventListener('pagehide',()=>hvoFlush());
/*@lazy-end*/

/*@lazy staff*/
/* ── what they say, for the admins: Support › Help queries, the tab "The guide" ──
   The HVA_MAX records written last, read once as the tab opens and again with Refresh: the topics most often called not
   useful, those most often called useful, and the searches that found nothing. Counts only: no player is named. */
const HVA={tab:'',d:null,busy:false,err:''},HVA_MAX=400,HVA_TOPICS=20,HVA_TEXTS=60;
/* the records {t, v, q} as what the tab shows: n players who answered, m whose search found nothing, from and to the times
   of the oldest and newest record, no and yes [{k, no, yes}] with the most of each first, q [{x, n, t}] the searches by how
   many players typed them, then the newest */
function hvaSum(docs){
  const T=new Map(),Q=new Map();let n=0,m=0,from=0,to=0;
  for(const d of Array.isArray(docs)?docs:[]){
    if(!d||typeof d!=='object')continue;
    const t=d.t&&typeof d.t.toMillis==='function'?d.t.toMillis():+d.t||0;let any=false;
    if(t){from=from?Math.min(from,t):t;to=Math.max(to,t);}
    if(d.v&&typeof d.v==='object')for(const k of Object.keys(d.v)){
      const v=d.v[k];if(v!==1&&v!==-1)continue;
      any=true;let r=T.get(k);if(!r)T.set(k,r={k,no:0,yes:0});r[v<0?'no':'yes']++;
    }
    if(any)n++;
    const own=new Map();(Array.isArray(d.q)?d.q:[]).slice(-12).forEach((x,i)=>{x=typeof x==='string'?x.toLowerCase().replace(/\s+/g,' ').trim().slice(0,80):'';if(x)own.set(x,i);});
    if(own.size)m++;
    for(const [x,i] of own){let r=Q.get(x);if(!r)Q.set(x,r={x,n:0,t:0,i:0});r.n++;if(t>r.t||t===r.t&&i>r.i){r.t=t;r.i=i;}}
  }
  const all=[...T.values()],share=r=>r.no/(r.no+r.yes),az=(a,b)=>a.k<b.k?-1:1;
  return {n,m,from,to,no:all.filter(r=>r.no).sort((a,b)=>b.no-a.no||share(b)-share(a)||az(a,b)),yes:all.filter(r=>r.yes).sort((a,b)=>b.yes-a.yes||share(a)-share(b)||az(a,b)),
    q:[...Q.values()].sort((a,b)=>b.n-a.n||b.t-a.t||b.i-a.i).map(({x,n,t})=>({x,n,t}))};
}
function hvaDraw(){if(S.view==='admin-help'&&HVA.tab==='guide')render();}
async function hvaLoad(){
  if(HVA.busy||!S.isOwner||!S.db)return;HVA.busy=true;HVA.err='';hvaDraw();
  try{const r=await S.db.collection('helpUse').orderBy('t','desc').limit(HVA_MAX).get();HVA.d={...hvaSum(r.docs.map(x=>x.data())),of:r.docs.length,at:Date.now()};}
  catch(e){HVA.err='The answers could not be loaded. Try again in a moment.';}
  HVA.busy=false;hvaDraw();
}
function hvaTabs(){return `<div class="stabs" role="tablist" aria-label="Help queries">${[['','Tickets'],['guide','The guide']].map(([k,l])=>`<button type="button" role="tab" class="stab${HVA.tab===k?' on':''}" aria-selected="${HVA.tab===k}" data-act="hva-tab" data-v="${k}">${l}</button>`).join('')}</div>`;}
function hvaTable(rows){
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Topic</th><th class="num">No</th><th class="num">Yes</th><th class="num">Share of No</th></tr></thead><tbody>${rows.slice(0,HVA_TOPICS).map(r=>`<tr><td>${esc(helpTxt(helpTitle(r.k))||r.k)}</td><td class="num">${fmt0(r.no)}</td><td class="num">${fmt0(r.yes)}</td><td class="num">${Math.round(r.no/(r.no+r.yes)*100)}%</td></tr>`).join('')}</tbody></table></div>${rows.length>HVA_TOPICS?`<p class="hint">The first ${HVA_TOPICS} of ${fmt0(rows.length)} topics.</p>`:''}`;
}
function hvaView(){
  /* the topics' titles are in the guide's own file: the page is drawn again when it is in */
  helpReady();const d=HVA.d;
  const h=admShell('admin-help',`
    <p class="eyebrow">Admin portal</p><h1 class="display">Help queries</h1>${hvaTabs()}
    <p class="lede">What readers of How to play say under each topic (“Was this useful?”), and what they searched the guide for without finding anything.</p>
    ${HVA.err?`<p class="err" role="alert">${esc(HVA.err)}</p>`:''}
    ${!d?`<p class="hint">${HVA.busy?'Loading the answers…':''}</p>`:!d.of?'<p class="hint" data-none="tray">Nobody has answered yet, and no search has come up empty.</p>':`
    <div class="adm-kpis">${[[d.n,d.n===1?'player answered':'players answered'],[d.m,d.m===1?'player searched without finding anything':'players searched without finding anything']].map(([v,l])=>`<div class="adm-kpi"><b class="num">${fmt0(v)}</b><span>${l}</span></div>`).join('')}</div>
    <p class="hint">${d.of>=HVA_MAX?`From the ${fmt0(HVA_MAX)} players who answered or searched most recently`:'From every player who answered or searched'}, last heard from between ${esc(adminTime(d.from))} and ${esc(adminTime(d.to))}. Each player counts once for a topic, with their latest answer, and keeps the last twelve searches.</p>
    <h2 class="h2">Most often not useful</h2>${d.no.length?hvaTable(d.no):'<p class="hint">No topic has a No.</p>'}
    <h2 class="h2">Most often useful</h2>${d.yes.length?hvaTable(d.yes):'<p class="hint">No topic has a Yes.</p>'}
    <h2 class="h2">Searches that found nothing</h2>${d.q.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Searched for</th><th class="num">Players</th><th>Latest</th></tr></thead><tbody>${d.q.slice(0,HVA_TEXTS).map(r=>`<tr><td>${esc(r.x)}</td><td class="num">${fmt0(r.n)}</td><td>${r.t?esc(rel(r.t)):''}</td></tr>`).join('')}</tbody></table></div>${d.q.length>HVA_TEXTS?`<p class="hint">The first ${HVA_TEXTS} of ${fmt0(d.q.length)} searches.</p>`:''}`:'<p class="hint">None.</p>'}`}`);
  /* the one refresh line of every page is the tickets' (ADM_LOADS, which the game keeps): here it is this tab's */
  return h.replace(/<p class="adm-fresh[\s\S]*?<\/p>/,()=>admFreshHTML({a:'hva-load',b:HVA.busy,t:(d||{}).at}));
}
/* the admins' alone: a moderator and an ambassador see the tickets as before. Opening the page (ADMH.seen is 0 then) starts
   at the tickets, where every link to it leads */
adminHelpView=(f=>function(){
  if(!ADMH.seen)HVA.tab='';
  if(portalRole()!=='admin')return f.apply(this,arguments);
  return HVA.tab==='guide'?hvaView():f.apply(this,arguments).replace('<h1 class="display">Help queries</h1>',h=>h+hvaTabs());
})(adminHelpView);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="hva-"]');if(!el||!S.isOwner)return;
  if(el.dataset.act==='hva-load')hvaLoad();
  else if(el.dataset.act==='hva-tab'){HVA.tab=el.dataset.v==='guide'?'guide':'';render();if(HVA.tab&&!HVA.d)hvaLoad();}
});
/*@lazy-end*/

/* ───────── hooks of the desk (27 December 2026; docs/server-pages.md, Hooks) ─────────
   pick and back: the choice of the same name is {k: 'ed', id: the edict, t: when}; both: its id is 'the edict|one|the other'
   What a nation keeps of it is n.edk, for its own player only (the private half, src/shim.js):
     q   [[id, neighbour?, the neighbour's name?], ...]: kept until one of them has come, so that opening the page again draws
         no others
     p   the moment of the last choice that was followed
     u   what the last answer did (edkNote), or n: why it cannot be used; b the moment it was
     w   the moment of the last pair given */
const EDK={t:0,not:null};
const edkOf=n=>n&&n.edk&&typeof n.edk==='object'?n.edk:{};
function edkSet(n,o){const e=Object.assign({},edkOf(n),o);for(const k of Object.keys(e))if(e[k]===null||e[k]===undefined)delete e[k];if(Object.keys(e).length)n.edk=e;else delete n.edk;}
NORM_HOOKS.push((n,d)=>{
  delete n.edk;const e=d&&d.edk;if(!e||typeof e!=='object'||Array.isArray(e))return;const o={};
  if(Array.isArray(e.q)){const q=e.q.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&Object.hasOwn(ISSUE_BY_ID,x[0])).slice(0,6).map(x=>typeof x[1]==='string'?[x[0],x[1].slice(0,60),String(x[2]||'').slice(0,40)]:[x[0]]);if(q.length)o.q=q;}
  if(Number.isFinite(e.p)&&e.p>0)o.p=e.p;
  if(Object.keys(o).length)n.edk=o;
});

/* an edict that stands by itself: no crisis, no letter, no chapter of a story and none that goes to another nation */
const edkPlain=is=>!!is&&!is.fo&&!is.crs&&!is.mx&&!is.rsl&&(is.o||[]).every(o=>!o.nx&&!o.nr);
function edkMay(n,id){const is=ISSUE_BY_ID[id];return edkPlain(is)&&!(n.inbox||[]).some(x=>x.id===id)&&!(n.chain||[]).some(x=>x.id===id)&&regionIssueOk(is)&&safeReq(is,n);}
/* drawn as any edict is (pickIssue), which is told that the others are on the desk already */
function edkDraw(n,q){
  const k=Math.min(6,Math.floor(sxN(n,'pick'))),out=q.slice(0,k),not=EDK.not||(EDK.not=ISSUES_RANDOM.filter(i=>!edkPlain(i)).map(i=>({id:i.id})));
  for(let i=0;i<k*4&&out.length<k;i++){
    const id=pickIssue(Object.assign({},n,{issueSeq:n.issueSeq+':q'+i,inbox:[...(n.inbox||[]),...not,...out.map(x=>({id:x[0]}))]}));
    if(!edkMay(n,id)||out.some(x=>x[0]===id))continue;
    if(ISSUE_BY_ID[id].nbx){const nb=pickNb(n);if(nb)out.push([id,nb.id,nb.name]);continue;}
    out.push([id]);
  }
  return out;
}
/* the choice the server has noted and no edict has followed yet */
function edkNext(n){const c=sxN(n,'pick')>0?sxC(n,'pick'):null;return c&&c.k==='ed'&&c.t>(edkOf(n).p||0)&&edkPlain(ISSUE_BY_ID[c.id])?c:null;}
/* it comes when the next edict would have been drawn; what was already on its way (a chapter that is due) goes first */
nextEntry=(f=>function(m){
  const c=edkNext(m);if(!c||(m.chain||[]).some(x=>x.at<=m.issueClock)||!edkMay(m,c.id))return f.apply(this,arguments);
  const x=(edkOf(m).q||[]).find(x=>x[0]===c.id)||[c.id],e={id:c.id,at:m.issueClock},nb=ISSUE_BY_ID[c.id].nbx?x[1]?{id:x[1],name:x[2]}:pickNb(m):null;
  if(nb){e.nb=nb.id;e.nbn=nb.name;}
  edkSet(m,{p:c.t,q:null});return e;
})(nextEntry);
/* what the page shows: {c: the edict chosen or '', l: [{id, t: its title, s: its subject}]}; null without the hook. Those
   that can no longer come are drawn again, a moment later: nothing is saved while a page is being drawn */
function edkPicks(){
  const n=S.nation;if(!n||!(sxN(n,'pick')>0)||typeof lteReady==='function'&&!lteReady('main'))return null;
  const c=edkNext(n),q=edkOf(n).q||[];
  if(!c&&(q.length<Math.floor(sxN(n,'pick'))||q.some(x=>!edkMay(n,x[0])))&&!EDK.t&&!(EDK.at>Date.now()-60e3))EDK.t=setTimeout(edkFill,0);
  return {c:c?c.id:'',l:q.map(([id,nb,nbn])=>({id,t:fill(ISSUE_BY_ID[id].t,n,nb?{nb,nbn}:null),s:edictTopic(ISSUE_BY_ID[id])[1]}))};
}
function edkFill(){
  EDK.t=0;EDK.at=Date.now();const n=S.nation&&!OBS&&!PV?clone(S.nation):null;if(!n||edkNext(n))return;
  const was=edkOf(n).q||[],q=edkDraw(n,was.filter(x=>edkMay(n,x[0])));if(JSON.stringify(q)===JSON.stringify(was))return;
  edkSet(n,{q:q.length?q:null});commit(n);render();
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.edictHooks={EDK,edkOf,edkSet,edkPlain,edkMay,edkDraw,edkNext,edkPicks,edkFill,nextEntry:m=>nextEntry(m)};}catch(e){}

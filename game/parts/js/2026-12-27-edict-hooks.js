/* ───────── hooks of the desk (27 December 2026; docs/server-pages.md, Hooks) ─────────
   pick and back: the choice of the same name is {k: 'ed', id: the edict, t: when}; both: its id is 'the edict|one|the other'
   What a nation keeps of it is n.edk, for its own player only (the private half, src/shim.js):
     q   [[id, neighbour?, the neighbour's name?], ...]: kept until one of them has come, so that opening the page again draws
         no others
     p   the moment of the last choice that was followed
     u   what the last answer did (edkNote), or n: why it cannot be used; b the moment it was
     w   the moment of the last pair given */
const EDK={t:0,not:null,ans:null,two:null};
const edkOf=n=>n&&n.edk&&typeof n.edk==='object'?n.edk:{};
function edkSet(n,o){const e=Object.assign({},edkOf(n),o);for(const k of Object.keys(e))if(e[k]===null||e[k]===undefined)delete e[k];if(Object.keys(e).length)n.edk=e;else delete n.edk;}
NORM_HOOKS.push((n,d)=>{
  delete n.edk;const e=d&&d.edk;if(!e||typeof e!=='object'||Array.isArray(e))return;const o={};
  if(Array.isArray(e.q)){const q=e.q.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&Object.hasOwn(ISSUE_BY_ID,x[0])).slice(0,6).map(x=>typeof x[1]==='string'?[x[0],x[1].slice(0,60),String(x[2]||'').slice(0,40)]:[x[0]]);if(q.length)o.q=q;}
  for(const k of ['p','b','w'])if(Number.isFinite(e[k])&&e[k]>0)o[k]=e[k];
  const u=edkUndoIn(e.u);if(u)o.u=u;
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

/* ───────── back: the last answer taken back ─────────
   While an edict is being decided (answer, dismiss), commit is handed the nation as the answer left it, before anything else
   is done to it. Held against the same nation at the same moment without the answer, that is what the answer did (edkNote).
   It can be taken back when it touched nothing but the nation's figures, its budget, its laws, its cabinet and leader, and
   a chapter still on its way, and the keepsake it brought, which goes back too; anything else (land, stores, money, another nation, a game of chance) and it cannot. */
const EDK_PASS=new Set(['answered','inbox','issueClock','issueSeq','iqv','iseen','isd','isv','dec','log','pop','popAt','drAt','gcAt','dn','updatedAt','txl','edk','sto','pso','rpl','_dirty']),
  EDK_LEAD=['leader','ruler','pretitle','ptb','la','lt'],EDK_NUM=v=>typeof v==='number'&&isFinite(v)?v:0,EDK_R=v=>Math.round(v*1e6)/1e6;
function edkUndoIn(u){
  if(!u||typeof u!=='object'||typeof u.i!=='string'||!Object.hasOwn(ISSUE_BY_ID,u.i)||!(u.t>0)||!Number.isInteger(u.o))return null;
  if(typeof u.n==='string')return {i:u.i,o:u.o,t:u.t,n:u.n.slice(0,12)};
  const o={i:u.i,o:u.o,t:u.t},x=u.x;if(!x||typeof x!=='object'||x.id!==u.i)return null;o.x=x;
  for(const [k,ok] of [['s',k=>!!STATS[k]],['b',k=>BUDGET.some(b=>b[0]===k)],['p',k=>!!POLICIES[k]]])if(u[k]&&typeof u[k]==='object'){const e=Object.entries(u[k]).filter(([a,v])=>ok(a)&&Number.isFinite(v));if(e.length)o[k]=Object.fromEntries(e);}
  for(const k of ['w','q'])if(Number.isFinite(u[k])&&u[k])o[k]=u[k];
  if(Array.isArray(u.l))o.l=u.l.filter(x=>Array.isArray(x)&&EDK_LEAD.includes(x[0])).slice(0,6);
  if(Array.isArray(u.c))o.c=u.c.filter(x=>Array.isArray(x)&&PF_KEYS.includes(x[0])).slice(0,20);
  if(typeof u.h==='string')o.h=u.h.slice(0,60);if(u.y)o.y=1;if(ksAll(u.d))o.d=u.d.slice(0,3);
  return o;
}
/* a is the nation before the decision, n after it; both at the moment t. ent is the edict as it lay on the desk */
function edkUndoOf(a,n,ent,o,t){
  const u={i:ent.id,o,t},is=ISSUE_BY_ID[ent.id],no=w=>({i:u.i,o,t,n:w});
  if(!is||ent.cr||is.crs)return no('crisis');if(ent.sh)return no('nation');if(is.rsl||edStoryOf(ent.id))return no('letter');if(edPlaceOf(is)||is.csg)return no('more');
  if(o>=0&&is.o[o]&&is.o[o].g)return no('chance');if(n.sent!==a.sent&&JSON.stringify(n.sent)!==JSON.stringify(a.sent))return no('nation');
  for(const k of new Set([...Object.keys(a),...Object.keys(n)])){
    if(EDK_PASS.has(k)||EDK_LEAD.includes(k)||['s','wb','pd','budget','policies','cab','cabSeq','chain'].includes(k))continue;
    if(JSON.stringify(a[k])===JSON.stringify(n[k]))continue;
    /* a line in the nation's history (0790), written at this moment */
    if(k==='hx'&&Array.isArray(n.hx)&&JSON.stringify(n.hx.filter(x=>x[2]!==t))===JSON.stringify(a.hx||[])){u.y=1;continue;}
    /* the keepsake it brought (2027-01-10-edict-keepsakes.js): it goes back with the answer */
    if(k==='ppx'){const was=a.ppx||[],got=(n.ppx||[]).slice(was.length);if(ksAll(got)&&JSON.stringify((n.ppx||[]).slice(0,was.length))===JSON.stringify(was)){u.d=got;continue;}}
    return no(EDK_WHY[k]||'more');
  }
  const diff=(x,y)=>{const d={};for(const k of new Set([...Object.keys(x||{}),...Object.keys(y||{})])){const v=EDK_R(EDK_NUM((y||{})[k])-EDK_NUM((x||{})[k]));if(v)d[k]=v;}return Object.keys(d).length?d:null;};
  const s=diff(a.s,n.s),b=diff(a.budget,n.budget);if(s)u.s=s;if(b)u.b=b;
  const w=EDK_R(EDK_NUM(n.wb)-EDK_NUM(a.wb)),q=EDK_R(EDK_NUM(n.pd)-EDK_NUM(a.pd));if(w)u.w=w;if(q)u.q=q;
  const p={};for(const k of new Set([...Object.keys(a.policies||{}),...Object.keys(n.policies||{})])){const x=!!(a.policies||{})[k],y=!!(n.policies||{})[k];if(x!==y)p[k]=y?1:0;}if(Object.keys(p).length)u.p=p;
  const l=EDK_LEAD.filter(k=>a[k]!==n[k]).map(k=>[k,a[k]===undefined?null:a[k],n[k]===undefined?null:n[k]]);if(l.length)u.l=l;
  const ca=cabOf(a),cb=cabOf(n),c=[];for(const pf of PF_KEYS){const x=ca[pf],y=cb[pf];if(!x&&!y)continue;if(!x||!y)return no('more');if(x.nm!==y.nm)c.push([pf,clone(x),y.nm]);else if(x.lo!==y.lo)c.push([pf,y.lo-x.lo]);}if(c.length)u.c=c;
  const had=new Set((a.chain||[]).map(x=>x.id)),nx=(n.chain||[]).filter(x=>!had.has(x.id));if((a.chain||[]).some(x=>!(n.chain||[]).some(y=>y.id===x.id))||nx.length>1)return no('more');if(nx.length)u.h=nx[0].id;
  u.x=clone(ent);return u;
}
/* the answer's own part: the nation as it would have been at that moment without it (edicts that had come, its people, the
   slow drift of its figures) */
function edkNote(n){
  const A=EDK.ans,t=EDK_NUM(n.popAt),a=clone(A.v||A.n0);if(!A.v){a.pop=popNow(a,t);a.popAt=t;if(a.name)driftTick(a,t);gcAdvance(a,t);A.v=a;}
  const last=(n.answered||[])[(n.answered||[]).length-1];if(!last||last.id!==A.id)return;
  const u=edkUndoOf(a,n,A.ent,last.o,last.t);edkSet(n,{u});
}
const EDK_WHY={stock:'stores',stockAt:'stores',claims:'land',loc:'land',bx:'land',rec:'land',lcb:'land',cities:'land',gmb:'chance',gw:'nation',crd:'crisis',skp:'gone',skc:'gone',skd:'gone',skh:'gone'};
commit=(f=>function(n){
  if(EDK.ans&&n&&S.nation&&n!==S.nation&&!OBS&&!PV)try{edkNote(n);}catch(e){console.warn('edicts',e);edkSet(n,{u:null});}
  return f.apply(this,arguments);
})(commit);
const edkHeld=(f,id)=>function(){
  const n0=S.nation,i=arguments[0];
  if(!n0||!(sxN(n0,'back')>0)||EDK.ans)return f.apply(this,arguments);
  const v=syncInbox(n0,Date.now()),ent=(v.inbox||[]).find(x=>x.id===i),o=id==='v'?-1:+arguments[1];
  if(ent&&ent.no===o){toast(edkNoWord(n0));return;}
  if(!ent)return f.apply(this,arguments);
  EDK.ans={id:i,n0:v,ent:clone(ent)};try{return f.apply(this,arguments);}finally{EDK.ans=null;}
};
answer=edkHeld(answer);dismiss=edkHeld(dismiss,'v');
const edkNoWord=n=>sxW(n,'back').x||'This has been taken back: decide differently.';
/* the edict it may be taken back of: {id, o, t: when, h: its title, q: what was decided, x: the time it can still be done,
   n: why not, a word}; null when none was decided since the hook came */
function edkLast(){
  const n=S.nation,h=sxN(n,'back');if(!n||!(h>0))return null;
  const l=(n.answered||[])[(n.answered||[]).length-1],u=edkOf(n).u,is=l&&ISSUE_BY_ID[l.id];if(!is)return null;
  const end=l.t+h*36e5,mine=!!u&&u.i===l.id&&u.t===l.t,o=l.o>=0?is.o[l.o]:null;
  return {id:l.id,o:l.o,t:l.t,h:fill(is.t,n,mine&&u.x||null),q:o?fill(o.t,n,mine&&u.x||null):'',x:end,n:Date.now()>=end?'late':!mine?'before':u.n||''};
}
/* what the answer did is taken off; what the nation did since stays */
function edkUndo(n,u,now){
  const l=(n.answered||[])[(n.answered||[]).length-1];if(!u||u.n||!l||l.id!==u.i||l.t!==u.t)return false;
  gcAdvance(n,now);
  for(const [k,d] of Object.entries(u.s||{}))if(Number.isFinite(n.s[k]))n.s[k]=clamp(EDK_R(n.s[k]-d),0,100);
  if(u.w){const w=Math.max(0,EDK_R(EDK_NUM(n.wb)-u.w));if(w)n.wb=w;else delete n.wb;}
  if(u.q)n.pd=Math.max(0,EDK_R(EDK_NUM(n.pd)-u.q));
  if(u.b){for(const [k,d] of Object.entries(u.b))n.budget[k]=clamp(EDK_R(EDK_NUM(n.budget[k])-d),0,60);normBudget(n.budget);}
  for(const [k,on] of Object.entries(u.p||{}))if(on&&k!==lwKept(n))delete n.policies[k];
  for(const [k,on] of Object.entries(u.p||{}))if(!on&&!conflictsOf(k).some(c=>n.policies[c]))n.policies[k]=true;
  for(const [k,was,is] of u.l||[])if((n[k]===undefined?null:n[k])===is){if(was===null)delete n[k];else n[k]=was;}
  if(u.c){if(!n.cab)n.cab=clone(cabOf(n));for(const [pf,x,nm] of u.c){const m=n.cab[pf];if(!m)continue;if(typeof x==='number')setLoyalty(m,m.lo-x);else if(m.nm===nm)n.cab[pf]=clone(x);}}
  if(u.h){n.chain=(n.chain||[]).filter(x=>x.id!==u.h);n.inbox=n.inbox.filter(x=>x.id!==u.h);}
  if(u.y){n.hx=(n.hx||[]).filter(x=>x[2]!==u.t);if(!n.hx.length)delete n.hx;}
  if(u.d){n.ppx=(n.ppx||[]).filter(x=>!u.d.includes(x));if(!n.ppx.length)delete n.ppx;}
  if(Array.isArray(n.txl))n.txl=n.txl.filter(r=>!(r[0]===u.t&&r[3]===u.i));
  n.log=(n.log||[]).filter(x=>!(['cat','sack','leader'].includes(x.k)&&x.t>=u.t&&x.t<u.t+2000));
  n.answered=n.answered.slice(0,-1);if(u.o>=0)n.dec=Math.max(0,decisions(n)-1);
  n.inbox=[Object.assign({},u.x,{no:u.o}),...n.inbox.filter(x=>x.id!==u.i)];
  return true;
}
/* the one the server has noted (n.sx.c.back) is taken back on whatever page of the player's sees it first */
function edkBackDue(){
  const n0=S.nation,c=n0&&!OBS&&!PV&&sxN(n0,'back')>0?sxC(n0,'back'):null;if(!c||c.k!=='ed'||!(c.t>(edkOf(n0).b||0)))return false;
  const n=clone(n0),u=edkOf(n).u,ok=!!u&&u.i===c.id&&c.t<=u.t+sxN(n0,'back')*36e5+60e3&&edkUndo(n,u,Date.now());
  edkSet(n,{b:c.t,u:ok?null:edkOf(n).u});if(S.result&&S.result.id===c.id)S.result=null;commit(n);saveSoon();render();return ok;
}
/* on the desk: the answer it had is not open to it now ({id, at, no}, which the first load of a page keeps: normalizeGeo, 0100) */
issueView=(f=>function(v){
  const h=f.apply(this,arguments),x=S.openIssue&&(v.inbox||[]).find(e=>e.id===S.openIssue);if(!x||!Number.isInteger(x.no)||S.result)return h;
  const w=`<p class="hint edk-no">${esc(edkNoWord(S.nation))}</p>`;
  return x.no<0?h.replace(/<button class="btn ghost" data-act="dismiss"[^>]*>[^<]*<\/button>/,''):h.replace(new RegExp(`<button class="btn" data-act="answer" data-id="[^"]*" data-o="${x.no}">[^<]*</button>`),w);
})(issueView);
/* looked at again now and then: the server's word can come with another device's save, and one that was lost in a clash of
   two saves is done again */
setInterval(()=>{try{edkBackDue();}catch(e){console.warn('edicts',e);}},15e3);

/* ───────── two devices ─────────
   n.edk is this nation's own note, so it never stands in the way of an answer that is put on top of another device's save
   (0410-state-storage.js): each part of it is taken over whole, and of the moments the later one counts */
actDiff=(f=>function(a,b,path,out,depth){
  if(!(path&&path.length===1&&path[0]==='edk'&&actPlain(a)&&actPlain(b)))return f.apply(this,arguments);
  for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(actKey(a[k])!==actKey(b[k]))out.push(k in b?{p:['edk',k],v:actClone(b[k]),o:actClone(a[k])}:{p:['edk',k],d:1,o:actClone(a[k])});
})(actDiff);
actApply=(f=>function(n,op){
  if(op.p[0]!=='edk'||op.p.length>2)return f.apply(this,arguments);
  const v=op.p.length===1?op.d?{}:op.v||{}:{[op.p[1]]:op.d?null:op.v};
  edkSet(n,Object.fromEntries(Object.entries(actClone(v)).map(([k,x])=>[k,typeof x==='number'?Math.max(x,edkOf(n)[k]||0):x])));return true;
})(actApply);
/* ───────── both ─────────
   What can be shared out is figures and the budget; a law one of them
   makes or ends is left as it is, and the keepsakes of both are brought. The choice of the same name is {k: 'ed', id: 'the edict|one answer|the other', t: when} */
const EDK_FIG=e=>!e||typeof e==='object'&&Object.entries(e).every(([k,v])=>k==='p'||k==='b'||k==='ul'&&ksAll(v)||!!STATS[k]&&Number.isFinite(v));
/* the answers of an edict on the desk that can be halved, by number: none when fewer than two can */
function edkHalves(ent){
  const is=ent&&ISSUE_BY_ID[ent.id];if(!edkPlain(is)||ent.cr||ent.sh||is.ofc||is.csg||is.skx||edStoryOf(is.id)||edPlaceOf(is))return [];
  const l=is.o.map((o,i)=>i!==ent.no&&Object.keys(o).every(k=>k==='t'||k==='fx'||k==='e')&&EDK_FIG(o.e)?i:-1).filter(i=>i>=0);return l.length>1?l:[];
}
const edkSum=(x,y)=>{const o={};for(const k of new Set([...Object.keys(x||{}),...Object.keys(y||{})])){const v=EDK_R((EDK_NUM((x||{})[k])+EDK_NUM((y||{})[k]))/2);if(v)o[k]=v;}return o;};
/* added up and done once, with both lines */
function edkOne(x,y,and){
  const {p:p1,b:b1,ul:k1,...e1}=x.e||{},{p:p2,b:b2,ul:k2,...e2}=y.e||{},e=edkSum(e1,e2),b=edkSum(b1,b2),k=[...(k1||[]),...(k2||[])];if(Object.keys(b).length)e.b=b;if(k.length)e.ul=k;
  return {t:x.t,e,fx:`${x.fx} ${and} ${y.fx}`};
}
function edkBoth(id,a,b,t){
  const n=S.nation,ent=n&&(syncInbox(n,Date.now()).inbox||[]).find(x=>x.id===id),l=edkHalves(ent);if(a===b||!l.includes(a)||!l.includes(b))return false;
  const is=ISSUE_BY_ID[id],keep=is.o,and=sxW(n,'both').x||'and';is.o=keep.map((o,i)=>i===a?edkOne(keep[a],keep[b],and):o);EDK.two={id,a,b,t};
  try{answer(id,a);}finally{is.o=keep;EDK.two=null;}
  return !(S.nation.inbox||[]).some(x=>x.id===id);
}
/* the choice the server has noted is given on whatever page of the player's sees it first */
function edkBothDue(){
  const n0=S.nation,c=n0&&!OBS&&!PV&&sxN(n0,'both')>0?sxC(n0,'both'):null;if(!c||c.k!=='ed'||!(c.t>(edkOf(n0).w||0)))return false;
  const [id,a,b]=String(c.id).split('|');if(edkBoth(id,+a,+b,c.t)){saveSoon();return true;}
  const n=clone(S.nation);edkSet(n,{w:c.t});commit(n);saveSoon();return false;
}
/* which two it was: the first is the answer's own number, the second stands beside it (o2, kept by 0410 as well) */
commit=(f=>function(n){
  const T=EDK.two,l=T&&n&&(n.answered||[])[(n.answered||[]).length-1];if(l&&l.id===T.id&&l.o===T.a&&n!==S.nation){l.o2=T.b;edkSet(n,{w:T.t});}
  return f.apply(this,arguments);
})(commit);
/* what the pages kept on the server put under an open edict */
issueView=(f=>function(v){
  const h=f.apply(this,arguments),n=S.nation;if(S.result||!(sxN(n,'both')>0))return h;
  const x=(v.inbox||[]).find(e=>e.id===S.openIssue),m=x&&rsmMod(),l=m&&m.ask?edkHalves(x):[];if(!l.length)return h;
  const w=rsmTry(()=>m.ask(n,x.id,l.map(i=>({i,t:fill(ISSUE_BY_ID[x.id].o[i].t,n,x)}))));return w?h.replace('</ol>',()=>'</ol>'+w):h;
})(issueView);
setInterval(()=>{try{edkBothDue();}catch(e){console.warn('edicts',e);}},15e3);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.edictHooks={EDK,edkOf,edkSet,edkPlain,edkMay,edkDraw,edkNext,edkPicks,edkFill,edkLast,edkUndo,edkUndoOf,edkBackDue,edkHalves,edkOne,edkBoth,edkBothDue,nextEntry:m=>nextEntry(m)};}catch(e){}

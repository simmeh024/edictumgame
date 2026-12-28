/* ───────── the Provinces page, redrawn (23 December 2026) ─────────
   The owner picked ideas 1 to 19 for easier management, layout and visuals (docs/province-page.md). The record and what
   changes it stay in 0380 and 0390; this part draws the page and adds:
   - Needs you (prvpNeedHTML): disloyal and acting leaders, dormant divisions, empty council seats and room for more, each
     with its fix. A disloyal leader's notice opens the same fix (dlPlan 'prv:<id>', 0390).
   - One list (prvpListHTML), a table or cards: sorted, filtered, searched from PRVP_FIND divisions on, with boxes to tick
     and one bar that changes every ticked one (prvpBulk).
   - A panel in tabs (prvpPanel: Overview, People, Land, Look) with the division before and after; on a phone a sheet that
     slides up over the map (PRV.ui.sheet: 0 away, 1 a peek, 2 open).
   - What a change costs, before it is made (prvpAsk): a merger, less autonomy, a dismissal, and
     removing old seats, with who gains and who loses land (prvpOldAsk).
   - Undo (PRV_EDIT_HOOKS, prvpUndo): each change made through prvEdit, for as long as nothing else has touched the
     record since (prvpKey). Kept in this tab only; the land credits a division earned stay earned (n.prpk).
   - Aims (q.am, PRV_AIMS): a division's candidates sorted by how well they fit (prvpScore), and Fill the empty seats
     (prvpFill), which appoints the best fit for every empty seat after a preview.
   - Rules for new divisions (n.prov.nr), kept by the hook for every new one, however it was made.
   - The map in colours (PRVP_MODES), the same division lit in the list, the bar and on the map under the pointer
     (prvpHov), flags at the names (prvpImg) and the bar of shares.
   The view, order, map colours and tab are kept in this browser (edictum.prv). */
const PRVP_KEY='edictum.prv',PRVP_FIND=10,PRVP_UNDO=20,PRVP_SAY=9000,PRVP_OLDN=6;
const PRVP_TABS=[['o','Overview'],['p','People'],['l','Land'],['k','Look']];
const PRVP_MODES=[['prv','Their own colours'],['loy','Loyalty'],['ppl','People'],['aut','Autonomy'],['food','Food'],['res','Timber, iron and oil'],['seat','Empty seats']];
/* a mode's palette (the World map's lenses), and for those with fixed steps each step's shade and word */
const PRVP_MP={loy:['rel',[0,1,3,4],['Disloyal','Restless','Steady','Devoted']],ppl:['ppl'],aut:['endo',[0,1,3,4],PRV_AUT.map(a=>a[0])],food:['wealth'],res:['happy'],seat:['mil',[0,1,2,3,4],['All filled','1 empty','2 empty','3 empty','4 empty']]};
/* the list's columns: key, heading, which way a first press sorts (1 up, -1 down) */
const PRVP_COLS=[['nm','',1],['pop','People',-1],['gov','',1],['lo','Loyalty',1],['aut','Autonomy',-1],['cou','Council',1],['aim','Aim',1],['area','Hexes',-1]];
const PRVP_FLT=[['all','All'],['need','Needs attention'],['seat','Empty seats'],['dis','Disloyal']];

/* ── what the player chose, kept in this browser ── */
function prvpPf(){
  if(PRV.ui.pf)return PRV.ui.pf;let o={};try{o=JSON.parse(localStorage.getItem(PRVP_KEY)||'{}')||{};}catch(e){}
  const has=(L,v,d)=>L.some(x=>x[0]===v)?v:d;
  return PRV.ui.pf={v:o.v==='cards'?'cards':'table',s:has(PRVP_COLS,o.s,'pop'),d:o.d===1?1:-1,m:has(PRVP_MODES,o.m,'prv'),t:has(PRVP_TABS,o.t,'o')};
}
function prvpSet(o){Object.assign(prvpPf(),o);try{localStorage.setItem(PRVP_KEY,JSON.stringify(PRV.ui.pf));}catch(e){}}
const prvpMode=()=>prvpPf().m;
const prvpTab=()=>PRV.ui.tab||prvpPf().t;

/* ── the state of the nation's divisions, in one pass ── */
function prvpScan(n,N,now){
  const R={live:[],dorm:[],dis:[],act:[],open:[],seats:0,lo:new Map(),free:new Map()};
  for(const p of N.prov){
    if(p.dorm){R.dorm.push(p);continue;}R.live.push(p);const g=p.q.g,free=[0,1,2].filter(k=>!(p.q.c&&p.q.c[k])).length;
    if(!g||g.ac)R.act.push(p);else{const lo=prvLoy(n,p,N,now);R.lo.set(p.id,lo);if(lo<25)R.dis.push(p);}
    R.free.set(p.id,free);if(free){R.open.push(p);R.seats+=free;}
  }
  R.dis.sort((a,b)=>R.lo.get(a.id)-R.lo.get(b.id));return R;
}

/* ── aims: how well a candidate fits (their effects at full strength, in steps of PRVP_U) ── */
const PRVP_U={pr:0.01,ar:0.01,bu:0.03,cost:0.02,fd:0.04};
/* what is good for any division counts a little for every aim, and is all there is without one */
const PRVP_GOOD={pr:1,ar:0.5,bu:-1,cost:-1,fd:1,happy:1,civil:0.5,crime:-1,safety:0.5,corrupt:-1,edu:0.5,sci:0.5,env:0.5,tour:0.5,culture:0.5};
function prvpTraitFx(m){const o={};for(const t of m.tr||[]){const e=PRV_GT[t]&&PRV_GT[t][2];for(const k in e)o[k]=(o[k]||0)+e[k];}return o;}
function prvpScore(fx,tr,aim){
  const w=(PRV_AIMS[aim]||{w:{}}).w;let s=0;for(const k in fx)s+=fx[k]/(PRVP_U[k]||1)*((w[k]||0)+0.25*(PRVP_GOOD[k]||0));
  const l=(tr||[]).includes('loyal')?1:(tr||[]).includes('firebrand')?-1:0;return s+l*((w.loy||0)+0.5);
}
/* the three candidates for a seat with their scores; best first when the division has an aim (j: their place in prvCands) */
function prvpRank(n,q,role,aim){
  const L=prvCands(n,q,role).map((m,j)=>({m,j,s:prvpScore(role==='g'?prvpTraitFx(m):prvSeatFx(n,+role,m),role==='g'?m.tr:null,aim)}));
  return aim?L.sort((a,b)=>b.s-a.s||a.j-b.j):L;
}

/* ── filling the empty seats ── */
/* appoint the best fit to every empty seat, on the record in hand. o: {am: 'own' (each division's aim) or an aim, act: an
   acting leader's seat too, ids: only these (a Set)}. A seat stays empty when each candidate would do more harm than good */
function prvpFill(n,T,i,o){
  const P=n.prov,now=Date.now(),R={rows:[],k:0,skip:0};
  for(const p of prvNatWith(T,i,P).prov){
    const q=P.l.find(v=>v.id===p.id);if(p.dorm||!q||(o.ids&&!o.ids.has(p.id)))continue;const aim=o.am==='own'?q.am||'':o.am,got=[];
    const take=r=>{
      const L=prvpRank(n,q,r,aim),b=L.reduce((x,y)=>y.s>x.s+1e-9?y:x);if(r!=='g'&&b.s<=0){R.skip++;return;}
      const m=b.m;m.t=now;if(r==='g')q.g=m;else{m.tr=[];q.c=(q.c||[0,0,0]).slice();q.c[+r]=m;}q.gq=(q.gq||0)+3;got.push({r,m});R.k++;};
    if(o.act&&(!q.g||q.g.ac))take('g');for(const r of ['0','1','2'])if(!(q.c&&q.c[+r]))take(r);
    if(got.length)R.rows.push({id:p.id,q,got});
  }
  return R;
}
/* the preview for the panel, worked out once for each record and choice. The map's divisions are read from the record in
   hand (prvBind), so they are given back to the nation's own afterwards */
function prvpFillCur(n,N,T,o){
  const k=prvpKey(n.prov)+JSON.stringify(o),M=PRV.fillMemo;if(M&&M.k===k&&M.n===n)return M.v;
  let v=null;const now=Date.now(),a=prvTarget(n,N,now);
  try{const m=clone(n);v=prvpFill(m,T,N.i,{am:o.am,act:o.act,ids:o.ids?new Set(o.ids):null});v.a=a;v.b=prvTarget(m,prvPops(T,prvNatWith(T,N.i,m.prov)),now);}
  finally{prvPops(T,prvNatWith(T,N.i,n.prov));}
  PRV.fillMemo={k,n,v};return v;
}
function prvpFillGo(o){
  let R=null;const ids=o.ids?new Set(o.ids):null;
  return prvEdit((n,P,T,i)=>{
    R=prvpFill(n,T,i,{am:o.am,act:o.act,ids});if(!R.k)return R.skip?'Every candidate for the empty seats would do more harm than good. Try again after another appointment, or choose by hand.':'Every seat is filled already.';
    const G=R.rows.filter(r=>r.got.some(x=>x.r==='g')),now=Date.now();if(G.length<=3)for(const r of G)n.log.unshift({t:now,k:'govnew',a:r.q.nm,b:r.q.g.nm});n.log=n.log.slice(0,60);
    PRV.ui.fill=null;return '';},
  ()=>{const n=S.nation;return R.rows.length===1?`${R.rows[0].q.nm}: ${list(R.rows[0].got.map(x=>x.m.nm+' ('+prvpRole(n,R.rows[0].q,x.r)+')'))}.`:`${R.k} seats filled in ${R.rows.length} ${prvLow(prvT2(n))}.${R.skip?` ${R.skip===1?'One stays':R.skip+' stay'} empty: every candidate would do more harm than good.`:''}`;});
}
const prvpRole=(n,q,r)=>r==='g'?prvLtOf(n,q,q.g):prvCouncil(n)[+r][0];

/* ── the rules for new divisions, and Undo: before and after every change (prvEdit) ── */
function prvpRuleWords(n){
  const r=n&&n.prov&&n.prov.nr;if(!r)return [];
  return [r.a?prvLow(PRV_AUT[r.a][0]):'',r.c?'their councils filled':'',r.am&&PRV_AIMS[r.am]?'aim '+prvLow(PRV_AIMS[r.am].n):'',r.nm&&PRV_NAMING[r.nm]?'named '+(PRV_NAMING[r.nm].charAt(0).toLowerCase()+PRV_NAMING[r.nm].slice(1)):''].filter(Boolean);
}
function prvpRules(n,P,T,i,n0){
  const r=P.nr;if(!r)return;const old=new Set(n0.prov.l.map(q=>q.id)),fresh=P.l.filter(q=>!old.has(q.id)),now=Date.now();if(!fresh.length)return;
  for(const q of fresh){if(r.a){q.a=r.a;q.at=now;}if(r.am)q.am=r.am;}
  if(r.c)prvpFill(n,T,i,{am:'own',act:false,ids:new Set(fresh.map(q=>q.id))});
}
/* a record's divisions as text, the same whatever order its keys are in; the effects (fa) are the economy's own books */
function prvpKey(P){
  const f=v=>Array.isArray(v)?'['+v.map(f).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>k+':'+f(v[k])).join(',')+'}':JSON.stringify(v);
  const o=Object.assign({},P);delete o.fa;return f(o);
}
/* what differs between two records, in words, for the button: “the autonomy of Ashwold” */
const PRVP_WORDS=[['nm','name','names'],['s','seat','seats'],['m','old seats','old seats'],['g','leader','leaders'],['c','council','councils'],['a','autonomy','autonomy'],['am','aim','aims'],['f','flag','flags'],['lt','title','titles']];
function prvpDiff(A,B){
  const t1=prvLow(prvT1({prov:B})),t2=prvLow(prvT2({prov:B})),a=new Map(A.l.map(q=>[q.id,q])),b=new Map(B.l.map(q=>[q.id,q])),add=B.l.filter(q=>!a.has(q.id)),end=A.l.filter(q=>!b.has(q.id));
  if(add.length&&end.length)return 'the new borders';
  if(add.length)return add.length===1?`the founding of ${add[0].nm}`:`${add.length} new ${t2}`;
  if(end.length)return end.length===1?`the merger of ${end[0].nm}`:`the merger of ${end.length} ${t2}`;
  /* a leader is another one when the name, form or term differs: loyalty moves with almost every change */
  const who=g=>g?[g.nm,g.x||'',g.ac||0,g.lf||0].join('|'):'',val=(q,k)=>k==='g'?who(q.g):k==='c'?(q.c||[0,0,0]).map(who).join(';'):k==='a'?q.a||0:JSON.stringify(q[k]);
  const kinds=[],ids=new Set();let one='';
  for(const [k,w1,w2] of PRVP_WORDS){const L=B.l.filter(q=>val(q,k)!==val(a.get(q.id),k)&&!(k==='m'&&q.s!==a.get(q.id).s));if(!L.length)continue;kinds.push([w1,w2,L]);for(const q of L){ids.add(q.id);one=q.nm;}}
  if(kinds.length===1){const [w1,w2,L]=kinds[0];return L.length===1?`the ${w1} of ${L[0].nm}`:`the ${w2} of ${L.length} ${t2}`;}
  if(kinds.length)return ids.size===1?`the changes to ${one}`:`the changes to ${ids.size} ${t2}`;
  if(prvSigOf(A)!==prvSigOf(B))return 'the last border change';
  if(JSON.stringify(A.nr||null)!==JSON.stringify(B.nr||null))return `the rules for new ${t2}`;
  return prvpKey(A)!==prvpKey(B)?`the last change to a ${t1}`:'';
}
PRV_EDIT_HOOKS.push({
  pre:(n,P,T,i,n0)=>{
    prvpRules(n,P,T,i,n0);
    /* what else the change did: the lines it added to the history (at its head), and the happiness it cost */
    const same=(x,y)=>x.t===y.t&&x.k===y.k&&x.a===y.a&&x.b===y.b,head=(n0.log||[])[0],k=head?(n.log||[]).findIndex(l=>same(l,head)):(n.log||[]).length;
    PRV.ui.was={prov:n0.prov,log:Math.max(0,k),hap:n.s&&n0.s?(n.s.happy||0)-(n0.s.happy||0):0};},
  post:(n0,n)=>{
    const w=PRV.ui.was,U=PRV.ui.undo;PRV.ui.was=null;if(!w||!n||!n.prov)return;
    const what=prvpDiff(w.prov,n.prov);if(!what)return;
    /* older steps only while this change followed straight on from them */
    if(U.length&&U[U.length-1].after!==prvpKey(w.prov))U.length=0;
    U.push({prov:w.prov,after:prvpKey(n.prov),what,log:(n.log||[]).slice(0,w.log).map(l=>[l.t,l.k,l.a,l.b].join('|')),hap:w.hap});if(U.length>PRVP_UNDO)U.shift();PRV.ui.sayUndo=1;}
});
/* the step Undo would take back, or null once the record has changed in any other way */
function prvpUndoTop(n){const U=PRV.ui.undo,u=U[U.length-1];return u&&n&&n.prov&&prvpKey(n.prov)===u.after?u:null;}
function prvpUndo(){
  const n0=S.nation,u=prvpUndoTop(n0);if(!u){prvMsg('There is nothing to undo any more: something else has changed since.');return false;}
  const n=clone(n0),fa=n.prov.fa;n.prov=clone(u.prov);if(fa)n.prov.fa=fa;else delete n.prov.fa;
  if(u.log.length){const L=u.log.slice();n.log=n.log.filter(l=>{const j=L.indexOf([l.t,l.k,l.a,l.b].join('|'));if(j<0)return true;L.splice(j,1);return false;});}
  if(u.hap&&n.s&&typeof n.s.happy==='number')n.s.happy=clamp(n.s.happy-u.hap,0,100);
  PRV.ui.undo.pop();commit(n);
  Object.assign(PRV.ui,{msg:`Undone: ${u.what}.`,hush:0,sayOff:0,sayUndo:0,ask:null,pick:'',ren:''});render();return true;
}

/* ── what a change costs, before it is made ── */
/* the other leaders in office, and those who would turn disloyal by losing d loyalty */
function prvpOthers(n,N,id,now,d){
  const L=N.prov.filter(p=>p.id!==id&&p.cells.length&&p.q.g&&!p.q.g.ac),v=p=>prvLoy(n,p,N,now);
  return {k:L.length,turn:L.filter(p=>v(p)>=25&&Math.round(v(p)-d)<25)};
}
function prvpOthersLine(n,N,id,now,d){
  const O=prvpOthers(n,N,id,now,d),t2=prvLow(prvLtAll(n));if(!O.k)return '';
  return `${O.k===1?`The other ${prvLow(prvLtAny(n))} loses`:`The other ${O.k} ${t2} lose`} ${d} loyalty${O.k===1?'':' each'}${O.turn.length?`, and ${prvSgFew(O.turn.map(p=>p.q.g.nm+' of '+p.nm))} would turn disloyal`:''}.`;
}
const prvpAutFx=(d,w)=>({happy:0.8*d*w,civil:0.7*d*w,pr:-0.01*d*w,bu:0.03*d*w});
/* where loyalty would settle with another autonomy */
const prvpAimAt=(n,p,N,a)=>Math.round(prvLoyAim(n,Object.assign({},p,{q:Object.assign({},p.q,{a})}),N));
/* the question for PRV.ui.ask: {h, L (what goes and what comes), yes} */
function prvpAskOf(n,N,now){
  const A=PRV.ui.ask;if(!A)return null;const p=N.byId.get(A.id),g=p&&p.q.g,on=g&&!g.ac;
  if(A.k==='aut'&&p){const was=p.q.a||0,lo=on?Math.round(prvLoy(n,p,N,now)):0,to=clamp(lo+PRV_AUT_DN*(was-A.v),0,100),fx=prvFxWords(prvpAutFx(A.v-was,p.share));
    return {h:`Bring ${p.nm} down to ${PRV_AUT[A.v][0]}?`,L:[`${g.nm}’s loyalty falls from ${lo} to ${to} at once (8 a step)${to<25?', which is disloyal':''}, and settles at about ${prvpAimAt(n,p,N,A.v)} instead of ${prvpAimAt(n,p,N,was)}.`,fx.length?`The nation: ${fx.join(', ')}.`:'The nation’s figures hardly move.'],yes:'Bring it down'};}
  if(A.k==='dg'&&p&&on)return {h:`Dismiss ${g.nm}?`,L:[`An acting ${prvLow(prvLtOf(n,p.q,g))} with no effect keeps the seat until you choose a successor.`,prvpOthersLine(n,N,p.id,now,4),g.tr.includes('populist')?'A Populist is missed: national happiness −1.':''],yes:'Dismiss'};
  if(A.k==='mrg'&&p){const b=N.byId.get(A.v);if(!b||b===p)return null;const q=b.q,c=(q.c||[]).filter(Boolean).length,go=[q.g&&!q.g.ac?`${prvLtOf(n,q,q.g)} ${q.g.nm}`:'',c?(c===1?'its councillor':'its '+c+' councillors'):'',q.f?'its own flag or arms':'','its name'].filter(Boolean);
    return {h:`Merge ${b.nm} into ${p.nm}?`,L:[`Gone: ${list(go)}.`,b.dorm?`${b.nm} lies dormant, so no land or people move.`:`${p.nm} gains ${prvHexes(b.cells.length)} and ${cpFmt(b.pop)} people. No border moves: it keeps the seat of ${b.nm} as an old seat.`,(q.a||0)!==(p.q.a||0)&&!b.dorm?`Autonomy there becomes ${PRV_AUT[p.q.a||0][0]} (now ${PRV_AUT[q.a||0][0]}).`:'',b.cap?`${p.nm} becomes the capital ${prvLow(prvT1(n))}.`:''],yes:`Merge into ${p.nm}`};}
  if(A.k==='old'&&p&&prvOld(p))return prvpOldAsk(n,N,p,A);
  if(A.k==='bulk'){const L=A.ids.map(id=>N.byId.get(id)).filter(Boolean),dn=L.filter(x=>(x.q.a||0)>A.v&&x.q.g&&!x.q.g.ac),turn=dn.filter(x=>{const v=prvLoy(n,x,N,now);return v>=25&&Math.round(v+PRV_AUT_DN*((x.q.a||0)-A.v))<25;});
    return {h:`Set ${L.length} ${prvLow(L.length===1?prvT1(n):prvT2(n))} to ${PRV_AUT[A.v][0]}?`,L:[`That is less autonomy for ${prvSgFew(dn.map(x=>x.nm))}: ${dn.length===1?'its leader loses':'their leaders lose'} 8 loyalty a step.`,turn.length?`${prvSgFew(turn.map(x=>x.q.g.nm+' of '+x.nm))} would turn disloyal.`:'']  ,yes:'Set them'};}
  return null;
}
/* removing old seats: which divisions gain and lose land by it, and why (prvDropPlan, kept with the question while the
   borders stay as they are) */
function prvpOldAsk(n,N,p,A){
  const T=territory(),sig=prvSigOf(n.prov);if(!A.D||A.T!==T||A.sig!==sig)Object.assign(A,{T,sig,D:prvDropPlan(T,N.i,n.prov,p.id)});
  const D=A.D,t1=prvLow(prvT1(n)),t2=prvLow(prvT2(n)),old=prvOld(p),by=new Map(),row=id=>{if(!by.has(id))by.set(id,{id,g:new Map(),l:new Map(),k:0});return by.get(id);};
  const add=(id,w,o)=>{const r=row(id);r[w].set(o,(r[w].get(o)||0)+1);r.k++;};let all=0;
  for(const x of D.N.prov)for(const c of x.cells){const y=prvOfCell(D.M,c);if(y&&y.id!==x.id){add(x.id,'l',y.id);add(y.id,'g',x.id);all++;}}
  const nm=id=>D.N.byId.get(id).nm,side=(m,w)=>{const L=[...m].sort((a,b)=>b[1]-a[1]);return L.length===1?`${prvHexes(L[0][1])} ${w} ${nm(L[0][0])}`:`${prvHexes(L.reduce((s,x)=>s+x[1],0))} (${prvSgFew(L.map(x=>`${x[1]} ${w} ${nm(x[0])}`))})`;};
  const R=[...by.values()].sort((a,b)=>(b.id===p.id)-(a.id===p.id)||b.k-a.k||a.id-b.id),top=R.slice(0,PRVP_OLDN),rest=R.slice(PRVP_OLDN);
  return {h:`Remove ${old===1?'the old seat':`the ${old} old seats`} of ${p.nm}?`,L:[
    all?`The borders of ${p.nm} are then drawn from its seat alone (${prvSeatText(n,p)}), and each hex goes to the ${t1} whose seat is nearest. ${prvHexes(all).replace(/^o/,'O')} ${all===1?'changes':'change'} hands:`:'No border moves.',
    ...top.map(r=>`${nm(r.id)} ${[r.g.size?'gains '+side(r.g,'from'):'',r.l.size?'loses '+side(r.l,'to'):''].filter(Boolean).join(' and ')}: ${D.N.byId.get(r.id).cells.length} now, ${D.M.byId.get(r.id).cells.length} after.`),
    rest.length?`${rest.length===1?`One more ${t1} changes`:`${rest.length} more ${t2} change`}, by ${prvHexes(rest[0].k)} at most.`:'',
    D.cut?`Of these, ${prvHexes(D.cut)} would be cut off from the rest of ${D.cut===1?'its':'their'} ${t1}, so ${D.cut===1?'it joins':'they join'} the neighbour ${D.cut===1?'it touches':'they touch'} most.`:''],yes:old===1?'Remove it':'Remove them'};
}
function prvpAskHTML(n,N,now,k,id){
  const A=PRV.ui.ask;if(!A||A.k!==k||(id!=null&&A.id!==id))return '';const q=prvpAskOf(n,N,now);if(!q)return '';
  return `<div class="prv-ask" id="prv-ask" role="group" aria-labelledby="prv-ask-h"><p class="prv-ask-h" id="prv-ask-h">${esc(q.h)}</p><ul>${q.L.filter(Boolean).map(l=>`<li>${esc(l)}</li>`).join('')}</ul>
    <div class="row prv-ask-b"><button type="button" class="btn small-btn" id="prv-ask-go" data-act="prv-ask-go">${esc(q.yes)}</button><button type="button" class="btn ghost small-btn" id="prv-ask-no" data-act="prv-ask-no">Leave it as it is</button></div></div>`;
}
function prvpAsk(a){PRV.ui.ask=a;render();prvpFocus('#prv-ask-go');}
function prvpAskGo(){
  const A=PRV.ui.ask;if(!A)return;PRV.ui.ask=null;
  if(A.k==='aut')prvSetAut(A.id,A.v);else if(A.k==='dg')prvDismissG(A.id);else if(A.k==='mrg')prvMerge(A.id,A.v);else if(A.k==='old')prvDropOld(A.id);else if(A.k==='bulk')prvpBulk('a',A.v,A.ids);
  prvpFocus(A.k==='bulk'?'#prv-bk-a':'#prv-side-h');
}
/* less autonomy costs a leader's loyalty, so it is asked first; more is given at once */
function prvpAut(id,a){
  const q=S.nation.prov.l.find(v=>v.id===id);if(!q||a===(q.a||0))return;
  if(a<(q.a||0)&&q.g&&!q.g.ac){prvpAsk({k:'aut',id,v:a});return;}prvSetAut(id,a);
}
const prvpFocus=sel=>requestAnimationFrame(()=>{const b=document.querySelector(sel);if(b)try{b.focus({preventScroll:true});}catch(e){}});

/* ── several at once ── */
function prvpBulk(k,v,ids){
  const T2=prvLow(prvT2(S.nation)),S2=new Set(ids);let c=0,less=0;
  return prvEdit((n,P,T,i)=>{const now=Date.now();
    for(const q of P.l){if(!S2.has(q.id))continue;
      if(k==='a'){const R=prvAutTo(n,P,T,i,q.id,v,now);if(R&&R.was!==v){c++;if(v<R.was&&R.lo0!=null)less++;}}
      else if(k==='am'){if((q.am||'')!==v){c++;if(v)q.am=v;else delete q.am;}}
      else if(k==='lt'){const to=v&&v!==prvLtKey(n)&&prvLtOk(P,v)?v:'';if((q.lt||'')!==to){c++;if(to)q.lt=to;else delete q.lt;}}}
    return c?'':`Nothing to change: the ${T2} you ticked are set that way already.`;},
  ()=>{const n=S.nation,w=c===1?'One '+prvLow(prvT1(n)):c+' '+T2;
    return k==='a'?`${w} now ${c===1?'has':'have'} this autonomy: ${PRV_AUT[v][0]}.${less?` ${less===1?'One leader is':less+' leaders are'} less loyal.`:''}`:k==='am'?(v?`${w} now ${c===1?'aims':'aim'} for ${prvLow(PRV_AIMS[v].n)}: candidates are sorted by it.`:`${w} no longer ${c===1?'has':'have'} an aim.`):`${w} changed what ${c===1?'its leader is':'their leaders are'} called.`;});
}

/* ── the map: colours, flags, and the division under the pointer ── */
function prvpMapVals(T,mode){
  const i=T.byId[myId()],N0=i===undefined?null:prvState(T).nats.get(i),out=new Map();if(!N0)return out;const N=prvPops(T,N0),n=S.nation,now=Date.now();
  for(const p of N.prov){if(!p.cells.length)continue;const v=prvpVal(n,N,p,mode,now);if(v!=null)out.set(p.id,mode==='ppl'?cpFmt(v):mode==='aut'?PRV_AUT[v][0]:String(mode==='food'||mode==='res'?fmtAmt(v):Math.round(v)));}
  return out;
}
/* one division's figure in a mode: loyalty 0-100 (null with nobody in office), people, autonomy 0-3, what its land
   yields a day, or its empty seats (the council's, and the leader's while one is only acting) */
function prvpVal(n,N,p,mode,now){
  const q=p.q;if(mode==='loy')return q.g&&!q.g.ac?prvLoy(n,p,N,now):null;if(mode==='ppl')return p.pop||0;if(mode==='aut')return q.a||0;if(mode==='food')return p.food||0;
  if(mode==='res'){let s=0;for(const c of p.cells)s+=CELL_RES.timber[c]+CELL_RES.iron[c]+CELL_RES.oil[c];return s;}
  if(mode==='seat')return [0,1,2].filter(k=>!(q.c&&q.c[k])).length+(!q.g||q.g.ac?1:0);return null;
}
/* the step (0-4) of a figure: fixed for loyalty, autonomy and seats, by fifths between the least and the most otherwise */
const prvpStep=(mode,v,lo,hi)=>mode==='loy'?[0,1,3,4][v<25?0:v<45?1:v<70?2:3]:mode==='aut'?PRVP_MP.aut[1][v]:mode==='seat'?Math.min(4,v):hi-lo<1e-9?2:Math.min(4,Math.floor((v-lo)/(hi-lo)*5));
function prvpMapCols(T,N0,mode,col){
  const N=prvPops(T,N0),n=S.nation,now=Date.now(),L=lensColors(col),pal=L[PRVP_MP[mode][0]]||[],V=N.prov.map(p=>p.cells.length?prvpVal(n,N,p,mode,now):null),ok=V.filter(v=>v!=null),lo=ok.length?Math.min(...ok):0,hi=ok.length?Math.max(...ok):0;
  return new Map(N.prov.map((p,j)=>[p.id,V[j]==null?L.na:pal[prvpStep(mode,V[j],lo,hi)]||L.na]));
}
function prvpKeyHTML(mode){
  const M=PRVP_MP[mode];if(!M)return '';const sw=(i,w)=>`<span class="prv-k"><i style="background:var(--lens-${M[0]}-${i+1})" aria-hidden="true"></i>${esc(w)}</span>`,s=mode==='loy'?`<span class="prv-k"><i style="background:var(--lens-na)" aria-hidden="true"></i>Acting</span>`:'';
  return `<p class="prv-key" id="prv-key">${M[1]?M[1].map((i,k)=>sw(i,M[2][k])).join('')+s:`<span class="prv-k">Least</span>${[0,1,2,3,4].map(i=>sw(i,'')).join('')}<span class="prv-k">Most</span>`}</p>`;
}
/* a division's flag or arms as a picture for the map: drawn once for each look, the map again when it is ready */
const PRVP_IMG=new Map();
function prvpImg(n,q){
  const f=prvFlagOf(n,q),k=JSON.stringify(f);let e=PRVP_IMG.get(k);if(e)return e;
  if(PRVP_IMG.size>240)PRVP_IMG.clear();e={im:null,a:f.k==='a'};PRVP_IMG.set(k,e);
  try{const g=Object.assign({},f);delete g.k;idImg(e.a?czArmsSVG(f,{}):flagSVG(g,''),e.a?53:72,e.a?63:48).then(im=>{e.im=im;const cv=document.getElementById('prv-cv');if(im&&cv)schedule(cv);}).catch(()=>{});}catch(err){}
  return e;
}
/* the division under the pointer, on the map, in the list or in the bar: lit in all three. The map's overlay draws it, so
   the map itself is not drawn again */
function prvpHov(id){
  if(PRV.ui.hov===id)return;PRV.ui.hov=id;
  for(const el of document.querySelectorAll('.prv-pg [data-hp]'))el.classList.toggle('hov',id!=null&&+el.dataset.hp===id);
  const cv=document.getElementById('prv-cv'),f=cv&&cv._mfx;if(f&&!f.held&&f.ov.isConnected)try{mfxFrame(f,performance.now());}catch(e){}
}
MFX_LAYERS.push({draw:(f,g)=>{
  if(f.kind!=='prov'||PRV.ui.hov==null||PRV.ui.sg)return;const T=territory(),N=prvState(T).nats.get(T.byId[myId()]),p=N&&N.byId.get(PRV.ui.hov);if(!p||!p.cells.length)return;
  g.setTransform(f.dpr*f.s,0,0,f.dpr*f.s,f.dpr*f.ox,f.dpr*f.oy);g.lineJoin='round';
  if(p.id!==PRV.ui.sel){g.globalAlpha=0.3;fillHeld(g,p.cells,f.col.sheet,HEX_R+0.5);g.globalAlpha=1;}
  const pv=prvState(T).pv;g.beginPath();edgeList(g,p.cells,(a,b)=>b<0||pv[b]!==p.gi);g.strokeStyle=f.col.stamp||f.col.ink;g.lineWidth=2.4/f.s;g.stroke();
}});

/* ── the pieces of the page ── */
const prvpInk=h=>{const m=/^#([0-9a-f]{6})$/i.exec(String(h||''));if(!m)return '#fff';const v=parseInt(m[1],16);return 0.299*(v>>16)+0.587*((v>>8)&255)+0.114*(v&255)>150?'#14211f':'#fff';};
const prvpBtn=(act,at,label,cls,id)=>`<button type="button" class="${cls||'linkish small'}"${id?` id="${id}"`:''} data-act="${act}"${Object.entries(at||{}).map(([k,v])=>` data-${k}="${esc(String(v))}"`).join('')}>${label}</button>`;
const prvpLoBar=lo=>`<span class="prv-lo${lo<25?' l0':lo<45?' l1':''}"><i style="width:${Math.round(lo)}%"></i></span>`;
const prvpPips=(n,q)=>{const c=q.c||[],k=c.filter(Boolean).length;return `<span class="prv-pips" role="img" aria-label="${k} of 3 council seats filled" title="${esc(prvCouncil(n).map(([r],j)=>r+': '+(c[j]?c[j].nm:'empty')).join(', '))}">${[0,1,2].map(j=>`<i${c[j]?' class="on"':''}></i>`).join('')}</span>`;};
const prvpAims=(cur,none)=>`<option value="">${none}</option>${Object.keys(PRV_AIMS).map(k=>`<option value="${k}"${cur===k?' selected':''}>${PRV_AIMS[k].n}</option>`).join('')}`;

/* what they do together: the four that count most (by how near each is to its limit), the rest behind a press */
function prvpTogether(fa,fx){
  if(fx.length<6)return `<p class="prv-tog"><b>Together:</b> ${esc(fx.join(', ')||'no measurable effect yet')}</p>`;
  const top=Object.keys(fa).filter(k=>fa[k]&&PRV_FA[k]).sort((a,b)=>Math.abs(fa[b])/PRV_FA[b]-Math.abs(fa[a])/PRV_FA[a]).slice(0,4),w=prvFxWords(Object.fromEntries(top.map(k=>[k,fa[k]])));
  return `<details class="prv-tog" id="prv-tog"><summary><b>Together:</b> ${esc(w.join(', '))} <span class="muted">and ${fx.length-w.length} more</span></summary><p>${esc(fx.join(', '))}</p></details>`;
}
/* needs you, and what you could do */
function prvpNeedHTML(n,N,R,now,T){
  const t1=prvLow(prvT1(n)),t2=prvLow(prvT2(n)),need=[],could=[],B=(act,at,l,id)=>prvpBtn(act,at,l,'btn ghost small-btn',id),nm=p=>`<b>${esc(p.nm)}</b>`;
  for(const p of R.dis.slice(0,3)){const q=p.q,g=q.g,a=q.a||0,fx=prvFxWords({pr:-0.01*p.share});
    need.push(`<span>${nm(p)}: ${esc(prvLtOf(n,q,g))} ${esc(g.nm)} is disloyal (${Math.round(R.lo.get(p.id))} of 100).</span><span class="prv-nd-b">${a<3?B('prv-fix-aut',{id:p.id},`More autonomy <small>+5 loyalty${fx.length?', '+esc(fx[0]):''}</small>`,'prv-fa-'+p.id):''}${prvLife(g)?'':B('prv-fix-lead',{id:p.id},'Choose a successor…','prv-fl-'+p.id)}</span>`);}
  if(R.dis.length>3)need.push(`<span>${R.dis.length-3} more disloyal ${esc(prvLow(R.dis.length===4?prvLtAny(n):prvLtAll(n)))}.</span><span class="prv-nd-b">${B('prv-flt',{v:'dis'},'Show them')}</span>`);
  if(R.act.length===1){const p=R.act[0];need.push(`<span>${nm(p)} has only an acting ${esc(prvLow(prvLtAny(n,p.q)))}, with no effect.</span><span class="prv-nd-b">${B('prv-fix-lead',{id:p.id},`Choose ${esc(prvA(prvLow(prvLtAny(n,p.q))))}…`,'prv-fl-'+p.id)}</span>`);}
  else if(R.act.length)need.push(`<span>${prvSgFew(R.act.map(nm))} have only acting ${esc(prvLow(prvLtAll(n)))}, with no effect.</span><span class="prv-nd-b">${B('prv-fillo',{},'Fill their seats…')}</span>`);
  for(const p of R.dorm.slice(0,3)){const s=p.q.s,to=s>=0?R.live.slice().sort((a,b)=>hexDist(a.seat,s)-hexDist(b.seat,s)||a.id-b.id)[0]:R.live[0];
    need.push(`<span>${nm(p)} lies dormant: its seat was lost, with no land of yours near it.</span><span class="prv-nd-b">${to?B('prv-fix-dorm',{id:p.id,to:to.id},`Merge into ${esc(to.nm)}…`):''}</span>`);}
  if(R.seats)could.push(`<span>${R.seats===1?'One council seat is':R.seats+' council seats are'} empty${R.open.length===1?` in ${nm(R.open[0])}`:` in ${R.open.length} ${esc(t2)}`}.</span><span class="prv-nd-b">${B('prv-fillo',{},R.seats===1?'Fill it…':'Fill them…','prv-fillo')}</span>`);
  const room=N.max-R.live.length;
  if(room>0&&n.prov.l.length<PRV_MAXL){let gain=0;try{const pk=Math.max(n.prpk||0,n.prov.l.length);gain=prvCredits({prpk:Math.max(pk,n.prov.l.length+1),prov:{on:1,l:[]}})-prvCredits({prpk:pk,prov:{on:1,l:[]}});}catch(e){}
    could.push(`<span>Your land has room for ${room===1?'one more '+esc(t1):room+' more '+esc(t2)}${gain>0?` (+${gain} land credits for the next)`:''}.</span><span class="prv-nd-b">${B('prv-sg',{},'Suggest borders…')}</span>`);}
  const ul=(L,c,h)=>L.length?`<div class="prv-nds ${c}"><h2 class="lbl-h">${h}</h2><ul>${L.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:'';
  if(!need.length&&!could.length)return `<section class="prv-need ok" id="prv-need" aria-label="Needs you"><p>Everything is in order: every seat is filled, and every ${esc(prvLow(prvLtAny(n)))} is loyal.</p></section>`;
  return `<section class="prv-need" id="prv-need" aria-label="What needs you">${ul(need,'need','Needs you')}${ul(could,'could','You could')}</section>`;
}

/* Fill the empty seats: the aim, who, and what it would do */
function prvpFillHTML(n,N,T,R){
  const o=PRV.ui.fill;if(!o)return '';const t2=prvLow(prvT2(n)),act=R.act.filter(p=>!o.ids||o.ids.includes(p.id)).length,v=prvpFillCur(n,N,T,o),w=x=>esc(prvFxWords(x).join(', ')||'no measurable effect');
  const row=r=>`<li style="--pc:${esc(prvTintOf(T,N.byId.get(r.id)))}"><b>${esc(r.q.nm)}</b> <span class="muted">${r.got.map(x=>`${esc(prvpRole(n,r.q,x.r))} ${esc(x.m.nm)}${x.r==='g'?` (${esc(x.m.tr.map(t=>PRV_GT[t][0]).join(', '))})`:` (skill ${x.m.sk}, ${esc((prvProfile(+x.r,x.m.profile)||{}).name||'')})`}`).join(' · ')}</span></li>`,go=v?v.rows.reduce((s,r)=>s+(r.got.some(x=>x.r==='g')?1:0),0):0,k=v?v.k:0;
  return `<section class="prv-plan prv-fill" id="prv-fill" aria-labelledby="prv-fill-h"><h2 class="prv-h3" id="prv-fill-h" tabindex="-1">Fill the empty seats</h2>
    <div class="prv-pr"><label class="prv-pl" for="prv-fl-am">Choose for</label><select class="input prv-si" id="prv-fl-am"><option value="own"${o.am==='own'?' selected':''}>Each ${esc(prvLow(prvT1(n)))}’s own aim</option>${Object.keys(PRV_AIMS).map(a=>`<option value="${a}"${o.am===a?' selected':''}>${PRV_AIMS[a].n}</option>`).join('')}</select><span class="hint">${o.am==='own'?`the best all round where ${R.live.some(p=>p.q.am)?'one has none':'none is set'}`:esc(PRV_AIMS[o.am].h)}</span></div>
    ${act?`<label class="prv-ckl"><input type="checkbox" id="prv-fl-act"${o.act?' checked':''}> Replace ${act===1?'the acting '+esc(prvLow(prvLtAny(n))):'the '+act+' acting '+esc(prvLow(prvLtAll(n)))} too</label>`:''}
    <div class="prv-fv2" id="prv-fl-v" role="status">${k?`<p><b>${[k-go?(k-go===1?'One councillor':(k-go)+' councillors'):'',go?(go===1?'one '+esc(prvLow(prvLtAny(n))):go+' '+esc(prvLow(prvLtAll(n)))):''].filter(Boolean).join(' and ')}</b> for ${v.rows.length===1?esc(v.rows[0].q.nm):(o.ids?'the '+v.rows.length+' '+esc(t2)+' you ticked':v.rows.length+' '+esc(t2))}.${v.skip?` ${v.skip===1?'One seat stays':v.skip+' seats stay'} empty: every candidate there would do more harm than good.`:''}</p>
      <dl class="prv-ab"><div><dt>Together now</dt><dd>${w(v.a)}</dd></div><div><dt>After</dt><dd>${w(v.b)}</dd></div></dl>`:`<p>${v&&v.skip?'Every candidate for these seats would do more harm than good, so they stay empty.':'Every seat is filled already.'}</p>`}</div>
    ${k?`<details class="prv-who"><summary>Who they are</summary><ul class="prv-sgl2">${v.rows.map(row).join('')}</ul></details>`:''}
    <div class="row prv-crb"><button type="button" class="btn small-btn" id="prv-fill-go" data-act="prv-fill-go"${k?'':' disabled'}>${k===1?'Appoint them':'Appoint all '+k}</button><button type="button" class="linkish small" data-act="prv-fill-x">Cancel</button><span class="hint">Filling empty seats costs no loyalty.</span></div></section>`;
}

/* the bar of shares: each division as wide as its share of the people */
function prvpShareHTML(n,R,T){
  const L=R.live.slice().sort((a,b)=>b.pop-a.pop||a.id-b.id);if(L.length<2)return '';const k=Math.max(Math.min(L.length,6),L.filter(p=>p.share>=0.03).length),big=L.slice(0,k),rest=L.slice(k),sum=rest.reduce((s,p)=>s+p.share,0);
  return `<div class="prv-share" role="group" aria-label="Share of the people">${big.map(p=>{const c=prvTintOf(T,p),on=p.id===PRV.ui.sel;return `<button type="button" class="prv-sb${on?' on':''}" id="prv-sb-${p.id}" data-act="prv-sel" data-id="${p.id}" data-hp="${p.id}" aria-pressed="${on}" style="flex-grow:${Math.max(1,Math.round(p.share*1000))};--pc:${esc(c)};--pi:${prvpInk(c)}" title="${esc(`${p.nm}: ${cpFmt(p.pop)} people, ${prvPct(p.share)}`)}" aria-label="${esc(`${p.nm}, ${prvPct(p.share)} of the people`)}"><span aria-hidden="true">${esc(p.nm)}</span><small aria-hidden="true">${prvPct(p.share)}</small></button>`;}).join('')}${rest.length?`<span class="prv-sb rest" style="flex-grow:${Math.max(1,Math.round(sum*1000))}" title="${esc(rest.map(p=>p.nm).join(', '))}"><span>${rest.length} smaller</span></span>`:''}</div>`;
}

/* ── the list: one table or one set of cards ── */
const prvpColV={nm:(p,R)=>p.nm.toLowerCase(),pop:p=>p.pop||0,gov:p=>p.q.g?p.q.g.nm.toLowerCase():'~',lo:(p,R)=>R.lo.has(p.id)?R.lo.get(p.id):101,aut:p=>p.q.a||0,cou:p=>(p.q.c||[]).filter(Boolean).length,aim:p=>p.q.am?PRV_AIMS[p.q.am].n:'~',area:p=>p.cells.length};
function prvpOrder(N,R){
  const {s,d}=prvpPf(),f=prvpColV[s];
  return N.prov.slice().sort((a,b)=>{if(a.dorm!==b.dorm)return a.dorm?1:-1;const x=f(a,R),y=f(b,R);return (x<y?-1:x>y?1:0)*d||b.pop-a.pop||a.id-b.id;});
}
const prvpIn={all:()=>true,need:(p,R)=>p.dorm||!p.q.g||!!p.q.g.ac||R.dis.includes(p),seat:(p,R)=>(R.free.get(p.id)||0)>0,dis:(p,R)=>R.dis.includes(p)};
/* a search looks at its name, its leader and its cities */
function prvpFound(p){const w=String(PRV.ui.q||'').trim().toLowerCase();return !w||[p.nm,p.q.g&&p.q.g.nm,...(p.cities||[]).map(c=>c.ct.nm)].some(s=>s&&s.toLowerCase().includes(w));}
function prvpListHTML(n,N,R,T,now){
  const T1=prvT1(n),T2=prvT2(n),t2=prvLow(T2),pf=prvpPf(),find=N.prov.length>=PRVP_FIND;if(!find)PRV.ui.q='';if(!prvpIn[PRV.ui.flt])PRV.ui.flt='all';
  const all=prvpOrder(N,R),L=all.filter(p=>prvpIn[PRV.ui.flt](p,R)&&prvpFound(p)),tick=PRV.ui.tick||{},on=N.prov.filter(p=>tick[p.id]);
  const chips=PRVP_FLT.map(([k,l])=>[k,l,N.prov.filter(p=>prvpIn[k](p,R)).length]).filter(([k,,c])=>c||k==='all'||k===PRV.ui.flt);
  const body=!L.length?`<p class="hint prv-none">No ${esc(prvLow(T1))} matches. ${prvpBtn('prv-flt',{v:'all'},'Show all')}</p>`:pf.v==='cards'?`<div class="prv-cards">${L.map(p=>prvpCard(n,N,p,R,T)).join('')}</div>`:prvpTable(n,N,L,R,T,L.every(p=>tick[p.id]));
  return `<section class="prv-list" id="prv-list" aria-labelledby="prv-list-h"><div class="prv-lh"><h2 class="h2" id="prv-list-h">${esc(T2)} <span class="prv-of">${L.length===N.prov.length?L.length:L.length+' of '+N.prov.length}</span></h2>
      ${find?`<label class="prv-fq"><span class="u-sr">Find ${esc(prvA(prvLow(T1)))}, a leader or a city</span><input class="input" type="search" id="prv-q" placeholder="Find a name, leader or city" value="${esc(PRV.ui.q||'')}" autocomplete="off"></label>`:''}
      <div class="seg" role="group" aria-label="Show as">${[['table','Table'],['cards','Cards']].map(([k,l])=>`<button type="button" class="seg-b${pf.v===k?' on':''}" id="prv-lv-${k}" data-act="prv-lv" data-v="${k}" aria-pressed="${pf.v===k}">${l}</button>`).join('')}</div></div>
    <div class="prv-chips">${chips.length>1?chips.map(([k,l,c])=>`<button type="button" class="chip-btn${PRV.ui.flt===k?' on':''}" id="prv-flt-${k}" data-act="prv-flt" data-v="${k}" aria-pressed="${PRV.ui.flt===k}">${l} <b>${c}</b></button>`).join(''):''}
      ${pf.v==='cards'?`<label class="prv-srt"><span class="hint">Sort by</span> <select class="input" id="prv-srt">${PRVP_COLS.map(([k,l])=>`<option value="${k}"${pf.s===k?' selected':''}>${esc(prvpColN(n,k,l))}</option>`).join('')}</select></label>`:''}</div>
    ${on.length?prvpBulkHTML(n,N,on,now):''}${body}</section>`;
}
const prvpColN=(n,k,l)=>k==='nm'?prvT1(n):k==='gov'?prvLtHead(n):l;
function prvpTable(n,N,L,R,T,all){
  const pf=prvpPf(),tick=PRV.ui.tick||{},flags=L.length<=40,low=prvLow(prvT1(n));
  const th=([k,l])=>`<th scope="col" class="c-${k}" aria-sort="${pf.s===k?(pf.d>0?'ascending':'descending'):'none'}"><button type="button" class="cu-th" id="prv-th-${k}" data-act="prv-sort" data-k="${k}">${esc(prvpColN(n,k,l))}<span aria-hidden="true">${pf.s===k?(pf.d>0?' ▲':' ▼'):''}</span></button></th>`;
  const tr=p=>{const q=p.q,lo=R.lo.get(p.id),on=p.id===PRV.ui.sel,dis=lo!=null&&lo<25;
    return `<tr class="${on?'me':''}${dis?' prv-dis':''}${p.dorm?' dorm':''}" data-hp="${p.id}" style="--pc:${esc(prvTintOf(T,p))}"><td class="c-ck"><input type="checkbox" id="prv-ck-${p.id}" data-prv-ck="${p.id}"${tick[p.id]?' checked':''} aria-label="Tick ${esc(p.nm)}"></td>
      <td class="c-nm"><span class="nm"><span class="prv-dot" aria-hidden="true"></span>${flags?`<span class="prv-rf" aria-hidden="true">${prvArt(n,q,'')}</span>`:''}<button type="button" class="linkish" id="prv-r-${p.id}" data-act="prv-sel" data-id="${p.id}"${on?' aria-current="true"':''}>${esc(p.nm)}</button>${p.cap?'<span class="prv-star" role="img" aria-label="Capital" title="Capital">★</span>':''}${p.dorm?'<span class="chip">Dormant</span>':''}</span></td>
      <td class="c-pop">${p.dorm?'':`${esc(cpFmt(p.pop))} <span class="muted">${prvPct(p.share)}</span>`}</td><td class="c-gov"><span class="prv-gn">${esc(prvLtName(n,q,q.g))}</span></td>
      <td class="c-lo">${lo==null?'<span class="muted">–</span>':`<span class="prv-lov" title="${prvLoyWord(lo)}">${prvpLoBar(lo)}<b>${Math.round(lo)}</b><span class="u-sr"> ${prvLoyWord(lo)}</span></span>`}</td><td class="c-aut">${PRV_AUT[q.a||0][0]}</td><td class="c-cou">${prvpPips(n,q)}</td><td class="c-aim">${q.am?esc(PRV_AIMS[q.am].n):'<span class="muted">–</span>'}</td><td class="c-area">${p.cells.length}</td></tr>`;};
  return `<div class="tbl-wrap prv-lw${L.length>9?' long':''}" tabindex="-1"><table class="tbl prv-tbl"><thead><tr><th scope="col" class="c-ck"><input type="checkbox" id="prv-ck-all" data-prv-ck="all"${all?' checked':''} aria-label="Tick every ${esc(low)} shown"></th>${PRVP_COLS.map(th).join('')}</tr></thead><tbody>${L.map(tr).join('')}</tbody></table></div>`;
}
function prvpCard(n,N,p,R,T){
  const id=p.id,q=p.q,on=PRV.ui.sel===id,cs=p.cities||[],lo=R.lo.get(id),old=prvOld(p),tick=PRV.ui.tick||{};
  return `<article class="prv-card${on?' on':''}${p.dorm?' dorm':''}${lo!=null&&lo<25?' prv-dis':''}" id="prv-c-${id}" data-hp="${id}" style="--pc:${esc(prvTintOf(T,p))}">
    <div class="prv-ch">${prvArt(n,q,(q.f&&q.f.k==='a'?'Arms of ':'Flag of ')+p.nm)}<div class="prv-ct"><p class="eyebrow">${p.cap?'Capital '+esc(prvLow(prvT1(n))):esc(prvT1(n))}${p.dorm?' · dormant':''}</p><h3 class="prv-n">${esc(p.nm)}</h3></div><input type="checkbox" class="prv-cck" id="prv-ck-${id}" data-prv-ck="${id}"${tick[id]?' checked':''} aria-label="Tick ${esc(p.nm)}"></div>
    ${p.dorm?`<p class="hint">Its seat was lost, with no land of yours within ${PRV_LOSTR} hexes. It wakes when you hold land there again.</p>`:`
    <p class="prv-gn">${q.g?`<span class="prv-gt">${esc(prvLtOf(n,q,q.g))}</span> ${esc(q.g.nm)}${q.g.ac?' <span class="chip">Acting</span>':''}`:`No ${esc(prvLow(prvLtAny(n,q)))}`}</p>${lo==null?'':`<p class="prv-lov">${prvpLoBar(lo)}<b>${Math.round(lo)}</b> ${prvLoyWord(lo)}</p>`}
    <p class="prv-cf">${esc(cpFmt(p.pop))} people <span class="muted">(${prvPct(p.share)})</span> · ${prvHexes(p.cells.length)}${old?` <span class="muted">(and ${old===1?'one old seat':old+' old seats'})</span>`:''}</p>
    <p class="prv-cf">${cs.length?list(cs.map(c=>prvCityLink(c.ct))):'No cities'}</p>
    <p class="prv-cf">${PRV_AUT[q.a||0][0]} · ${prvpPips(n,q)}${q.am?' · '+esc(PRV_AIMS[q.am].n):''}</p>`}
    <button type="button" class="btn ghost small-btn prv-manage" id="prv-m-${id}" data-act="prv-sel" data-id="${id}" aria-pressed="${on}">${on?'Selected':'Manage'}</button></article>`;
}
function prvpBulkHTML(n,N,on,now){
  const x=prvLtX(n.prov),pick=(id,l,opts)=>`<label class="u-sr" for="${id}">${l}</label><select class="input" id="${id}"><option value="-">${l}…</option>${opts}</select>`,seats=on.reduce((s,p)=>s+(p.dorm?0:3-(p.q.c||[]).filter(Boolean).length+(!p.q.g||p.q.g.ac?1:0)),0);
  return `<div class="prv-bulk" id="prv-bulk" role="group" aria-label="Change every ticked one"><b>${on.length} ticked</b>${pick('prv-bk-a','Autonomy',PRV_AUT.map(([l],k)=>`<option value="${k}">${l}</option>`).join(''))}${pick('prv-bk-am','Aim',`${Object.keys(PRV_AIMS).map(k=>`<option value="${k}">${PRV_AIMS[k].n}</option>`).join('')}<option value="">No aim</option>`)}${pick('prv-bk-lt','Title',`<option value="">Same as the others (${esc(prvLtAny(n))})</option>${Object.keys(PRV_LT).filter(k=>k!==prvLtKey(n)).map(k=>`<option value="${k}">${esc(PRV_LT[k].f.join(' or '))}</option>`).join('')}${x&&prvLtKey(n)!=='x'?`<option value="x">${esc(x.f.join(' or '))}</option>`:''}`)}
    ${seats?prvpBtn('prv-fillo',{tick:1},`Fill ${seats===1?'the empty seat':seats+' empty seats'}…`,'btn ghost small-btn','prv-bk-fill'):''}${prvpBtn('prv-tclr',{},'Clear','linkish small','prv-tclr')}${prvpAskHTML(n,N,now,'bulk')}</div>`;
}

/* ── the panel of the chosen division ── */
function prvpPick(n,N,p){
  return `<label class="prv-selw"><span class="u-sr">Chosen ${esc(prvLow(prvT1(n)))}</span><select class="input" id="prv-selp">${N.prov.map(x=>`<option value="${x.id}"${x.id===p.id?' selected':''}>${esc(x.nm)}${x.dorm?' (dormant)':''}</option>`).join('')}</select></label>`;
}
function prvpPanel(n,N,p,R,now,T){
  const q=p.q,t1=prvT1(n),low=prvLow(t1),tab=prvpTab(),O=prvpOrder(N,R),k=O.indexOf(p),many=O.length>1,nb=d=>O[(k+d+O.length)%O.length],lo=R.lo.get(p.id),sh=PRV.ui.sheet;
  const need={p:(lo!=null&&lo<25)||!q.g||!!q.g.ac,l:p.dorm}[tab==='p'?'':'p']||false;
  const body=tab==='p'?prvpPeople(n,N,p,now,T):tab==='l'?prvpLand(n,N,p,now,T):tab==='k'?prvpLook(n,p):prvpOver(n,N,p,R,now,T);
  return `<section class="prv-side sh${sh}" id="prv-side" aria-labelledby="prv-side-h" style="--pc:${esc(prvTintOf(T,p))}">
    <div class="prv-top"><button type="button" class="prv-grip" data-act="prv-sheet" data-v="${sh===2?1:2}" aria-label="${sh===2?'Make the panel smaller':'Open the panel'}"><i></i></button>
      <div class="prv-nav">${many?`<button type="button" class="prv-ar" id="prv-prev" data-act="prv-step" data-d="-1" title="${esc(nb(-1).nm)} ([)" aria-label="The ${esc(low)} before: ${esc(nb(-1).nm)}">‹</button>`:''}${PRV.ui.edit?'':prvpPick(n,N,p)}${many?`<span class="prv-nk">${k+1} of ${O.length}</span><button type="button" class="prv-ar" id="prv-next" data-act="prv-step" data-d="1" title="${esc(nb(1).nm)} (])" aria-label="The ${esc(low)} after: ${esc(nb(1).nm)}">›</button>`:''}<button type="button" class="prv-ar prv-sx" data-act="prv-sheet" data-v="0" aria-label="Close the panel">×</button></div>
      <div class="prv-sh">${prvArt(n,q,'',' prv-big')}<div><p class="eyebrow">${p.cap?'Capital '+esc(low):esc(t1)}${p.dorm?' · dormant':''}${q.am?' · '+esc(PRV_AIMS[q.am].n):''}</p><h2 class="prv-sn" id="prv-side-h" tabindex="-1">${esc(p.nm)}</h2></div></div>
      <div class="prv-peek"><span>${p.dorm?'Dormant':`${esc(cpFmt(p.pop))} people · ${prvHexes(p.cells.length)}${lo==null?'':` · loyalty ${Math.round(lo)}`}`}</span><button type="button" class="btn small-btn" data-act="prv-sheet" data-v="2">Open</button></div>
      <div class="prv-tabs" role="tablist" aria-label="${esc(p.nm)}">${PRVP_TABS.map(([x,l])=>`<button type="button" role="tab" class="prv-tab${tab===x?' on':''}" id="prv-t-${x}" data-act="prv-tab" data-v="${x}" aria-selected="${tab===x}" aria-controls="prv-tp" tabindex="${tab===x?0:-1}">${l}${need&&x==='p'?'<span class="prv-bang" aria-label="needs you">!</span>':''}</button>`).join('')}</div></div>
    <div class="prv-tp" id="prv-tp" role="tabpanel" aria-labelledby="prv-t-${tab}">${body}</div></section>`;
}
/* Overview: the figures, the aim, and a line for each of the other tabs' matters */
function prvpOver(n,N,p,R,now,T){
  const q=p.q,id=p.id,T1=prvT1(n),low=prvLow(T1),cs=p.cities||[],old=prvOld(p),free=R.free.get(id)||0,does=p.dorm?[]:prvFxWords(prvFxOf(n,p,N,now)),row=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`,g=q.g;
  if(p.dorm)return `<p class="hint">Its seat was lost, with no land of yours within ${PRV_LOSTR} hexes. It wakes when you hold land there again, or you can merge it into another: choose that one, then Land.</p>${prvpFixes(n,p,R)}`;
  return `${prvpFixes(n,p,R)}<dl class="prv-dl">${row('People',`${esc(cpFmt(p.pop))} <span class="muted">(${prvPct(p.share)}${p.pop>0?`, ${ppPct(p.cpop/p.pop)} in towns`:''})</span>`)}${row('Area',`${fmtArea(p.cells.length)} <span class="muted">(${prvHexes(p.cells.length)})</span>`)}
      ${row('Cities',cs.length?list(cs.map(c=>prvCityLink(c.ct))):'None')}${row('Seat',`${esc(prvSeatText(n,p))}${old?` <span class="muted">(and ${old===1?'one old seat':old+' old seats'})</span>`:''}`)}${row('Does',esc(does.join(', ')||'Nothing measurable yet'))}</dl>
    <h3 class="prv-h3"><label for="prv-am">Aim</label></h3><select class="input" id="prv-am" data-id="${id}">${prvpAims(q.am||'','No aim')}</select><p class="hint">${q.am?`Candidates here are sorted by how well they fit: ${esc(PRV_AIMS[q.am].h)}.`:`Give ${esc(p.nm)} an aim, and its candidates are sorted by how well they fit it.`}</p>
    <h3 class="prv-h3">Led by</h3>${prvGovHTML(n,N,p,now,true)}
    <div class="row prv-crb">${prvLife(g)?'':prvpBtn('prv-fix-lead',{id},g&&!g.ac?'Replace…':'Choose one…')}${prvpBtn('prv-tab',{v:'p'},'Council and autonomy')}</div>
    <p class="prv-ol">${prvpPips(n,q)} ${free?`${free===3?'No council':free===1?'One council seat is empty':'Two council seats are empty'}. ${prvpBtn('prv-fill1',{id},free===1?'Fill it':'Fill them')}`:'The council is full.'}</p>`;
}
/* the fix for what is wrong here, at the top of the panel */
function prvpFixes(n,p,R){
  const q=p.q,g=q.g,lo=R.lo.get(p.id),a=q.a||0,B=(act,at,l)=>prvpBtn(act,at,l,'btn ghost small-btn');
  if(lo!=null&&lo<25)return `<div class="prv-fixb"><p><b>Disloyal.</b> ${esc(g.nm)} drags their feet, so their traits count half.</p><div class="row">${a<3?B('prv-fix-aut',{id:p.id},`Raise to ${PRV_AUT[a+1][0]} <small>+5 loyalty</small>`):''}${prvLife(g)?'':B('prv-fix-lead',{id:p.id},'Choose a successor…')}</div></div>`;
  return '';
}
/* People: the leader, the council, the autonomy */
function prvpPeople(n,N,p,now,T){
  const id=p.id,q=p.q,g=q.g,on=g&&!g.ac,pick=PRV.ui.pick,aut=q.a||0,LA=prvLow(prvLtAny(n,q)),LP=prvLow(prvLtAll(n)),life=prvLife(g),CO=prvCouncil(n),am=q.am||'',free=[0,1,2].filter(k=>!(q.c&&q.c[k])).length;
  const cands=role=>`<div class="cands" id="prv-cands-${role}"><p class="hint">${role==='g'?(on?`Candidates to replace ${esc(g.nm)}. ${esc(prvpOthersLine(n,N,id,now,4))}`:`Candidates for ${esc(LA)}.`):`Candidates for ${CO[+role][0]}.${(q.c||[])[+role]&&on?` Replacing ${esc(q.c[+role].nm)} costs ${esc(g.nm)} 3 loyalty.`:''} Skill affects their usual work; each profile adds a benefit and a drawback, scaled to ${esc(p.nm)}’s ${prvPct(p.share)} of the people.`}${am?` Best fit for ${esc(prvLow(PRV_AIMS[am].n))} first.`:''}</p>
    ${prvpRank(n,q,role,am).map(({m,j},x)=>`<div class="cand"><div><b>${esc(role==='g'?prvLtOf(n,q,m)+' '+m.nm:m.nm)}</b> ${role==='g'?(m.h?`<span class="chip prv-heir-c">Heir of ${esc(m.h)}</span>`:''):`${cvSkillMeter(m.sk)}`}${am&&!x?' <span class="chip prv-best">Best fit</span>':''}</div>${role==='g'?`<div class="traits">${m.tr.map(t=>`<span class="chip trait" title="${esc(PRV_GT[t][1])}">${esc(PRV_GT[t][0])}</span>`).join('')}</div><p class="hint">${esc(m.tr.map(t=>PRV_GT[t][0]+': '+prvTraitWords(t)).join('. '))}, in proportion to ${esc(p.nm)}’s ${prvPct(p.share)} of the people.</p>`:prvProfileHTML(role,m,p.share)}<button type="button" class="btn small-btn" id="prv-ap-${role}-${j}" data-act="prv-appoint" data-id="${id}" data-r="${role}" data-j="${j}">Appoint</button></div>`).join('')}</div>`;
  const renameForm=(role,person,label)=>PRV.ui.ren===role?`<form class="name-row prv-ren" data-prv-person="${role}" data-id="${id}"><label class="u-sr" for="prv-person-${role}">Name of the ${esc(label)}</label><input class="input" id="prv-person-${role}" maxlength="40" value="${esc(person.nm)}" autocomplete="off" required><button class="btn ghost" type="submit">Save</button><button class="linkish small" type="button" data-act="prv-person-cancel">Cancel</button></form>`:'';
  const council=CO.map(([r,d],k)=>{const m=(q.c||[])[k],open=pick===String(k);
    return `<li><div class="prv-cr"><span><b>${r}</b> <span class="hint">${d}</span></span><span>${m?`${esc(m.nm)} ${cvSkillMeter(m.sk)}`:'<span class="muted">Empty</span>'}</span></div>
      <div class="row prv-crb"><button type="button" class="linkish small" id="prv-pk-${k}" data-act="prv-pick" data-r="${k}" aria-expanded="${open}">${open?'Close':m?'Replace…':'Appoint…'}</button>${m?`<button type="button" class="linkish small" data-act="prv-person-rename" data-r="${k}">Rename</button><button type="button" class="linkish small" id="prv-dc-${k}" data-act="prv-dismiss-c" data-id="${id}" data-r="${k}">Dismiss${on?' <small>−3 loyalty</small>':''}</button>`:''}</div>${m?prvProfileHTML(k,m,p.share)+renameForm(String(k),m,r):''}${open?cands(String(k)):''}</li>`;}).join('');
  const lo=on?prvLoy(n,p,N,now):null;
  return `<h3 class="prv-h3">${esc(on?prvLtOf(n,q,g):prvLtAny(n,q))}</h3>${prvGovHTML(n,N,p,now,true)}
    ${lo!=null&&lo<25&&aut<3?`<div class="prv-fixb"><p>More autonomy pleases ${esc(g.nm)}: loyalty ${Math.round(lo)} → ${Math.min(100,Math.round(lo+PRV_AUT_UP))} at once, settling at about ${prvpAimAt(n,p,N,aut+1)}.</p><div class="row">${prvpBtn('prv-fix-aut',{id},`Raise to ${PRV_AUT[aut+1][0]}`,'btn small-btn','prv-fx-aut')}</div></div>`:''}${prvLtSideHTML(n,q)}
    <div class="row prv-crb">${life?'':`<button type="button" class="linkish small prv-rep" id="prv-pk-g" data-act="prv-pick" data-r="g" aria-expanded="${pick==='g'}">${pick==='g'?(on?'Keep '+esc(g.nm.split(' ')[0]):'Close'):on?'Replace…':`Choose ${esc(prvA(LA))}…`}</button>`}${g?`<button type="button" class="linkish small" data-act="prv-person-rename" data-r="g">Rename</button>`:''}${on&&!life?`<button type="button" class="linkish small" id="prv-dg" data-act="prv-dismiss-g" data-id="${id}">Dismiss…</button>`:''}</div>${prvpAskHTML(n,N,now,'dg',id)}${g?renameForm('g',g,prvLow(prvLtOf(n,q,g))):''}${pick==='g'&&!life?cands('g'):''}
    <h3 class="prv-h3">Council <span class="hint">optional</span>${free?prvpBtn('prv-fill1',{id},free===1?'Fill the empty seat':`Fill the ${free} empty seats`,'linkish small prv-hb','prv-f1'):''}</h3><ul class="prv-council">${council}</ul>
    <h3 class="prv-h3" id="prv-aut-l">Autonomy</h3>
    <div class="seg prv-aut" role="group" aria-labelledby="prv-aut-l">${PRV_AUT.map(([l],k)=>`<button type="button" class="seg-b${aut===k?' on':''}" id="prv-a-${k}" data-act="prv-aut" data-id="${id}" data-v="${k}" aria-pressed="${aut===k}">${l}${on&&k!==aut?` <small>${k>aut?'+'+PRV_AUT_UP*(k-aut):'−'+8*(aut-k)}</small>`:''}</button>`).join('')}</div>${prvpAskHTML(n,N,now,'aut',id)}
    <p class="hint prv-auth">${on?`The small figures are what it does to ${esc(g.nm)}’s loyalty at once. `:''}${esc(PRV_AUT[aut][1])} ${aut?`Here: ${esc(prvFxWords(prvpAutFx(aut,p.share)).join(', ')||'too small to measure')}, and ${esc(LP)} are ${7*aut} points more loyal.`:'No local say, no extra cost. Each step up adds local happiness and civil rights but costs economy and building speed, in proportion to its share of the people.'}</p>`;
}
/* Land: the cities and the seat, a merger, old seats, and what other parts add */
function prvpLand(n,N,p,now,T){
  const id=p.id,q=p.q,t1=prvT1(n),low1=prvLow(t1),t2=prvLow(prvT2(n)),old=prvOld(p),mrg=p.src.filter(c=>prvKept(p,c)).length,nbs=N.prov.filter(x=>x!==p&&!x.dorm&&!p.dorm&&prvCanJoin(T,N.i,p,x)).concat(p.dorm?[]:N.prov.filter(x=>x.dorm&&x!==p)),A=PRV.ui.ask,at=A&&A.k==='mrg'&&A.id===id?A.v:null;
  let more='';for(const f of PRV_LAND_X)try{more+=f(n,p,T)||'';}catch(e){}
  if(p.dorm)return `<p class="hint">${esc(p.nm)} holds no land now. To merge it into another ${esc(low1)}, choose that one and merge from its Land tab.</p>`;
  return `${prvCitiesHTML(n,p)}<div class="row prv-crb">${prvpBtn('prv-seatm',{},'Move the seat on the map…')}${prvpBtn('prv-edit',{},PRV.ui.edit?'Done editing borders':'Edit its borders…')}</div>
    ${nbs.length?`<h3 class="prv-h3"><label for="prv-mrg">Merge</label></h3><div class="prv-mrg"><select class="input" id="prv-mrg">${nbs.map(x=>`<option value="${x.id}"${x.id===at?' selected':''}>${esc(x.nm)}${x.dorm?' (dormant)':''}</option>`).join('')}</select><button type="button" class="btn ghost" id="prv-mrg-b" data-act="prv-merge" data-id="${id}">Merge into ${esc(p.nm)}…</button></div>${prvpAskHTML(n,N,now,'mrg',id)||`<p class="hint">You see what goes and what stays before anything changes.</p>`}`:''}${more}
    ${old?`<h3 class="prv-h3">Old seats</h3><p class="hint">${!mrg?`When the seat of ${esc(p.nm)} moved, ${esc(p.nm)} kept the place it left`:mrg<old?`${esc(p.nm)} kept the seats of ${esc(t2)} merged into it, and the place its own seat left`:old===1?`When another ${esc(low1)} merged into ${esc(p.nm)}, ${esc(p.nm)} kept its seat`:`When other ${esc(t2)} merged into ${esc(p.nm)}, ${esc(p.nm)} kept their seats`}, so no border moved. ${old===1?'It shows as a small dot':'They show as small dots'} while you edit borders. Remove ${old===1?'it':'them'} to draw the borders of ${esc(p.nm)} from its seat alone: you see who gains and who loses land before anything changes.</p>
    <div class="row prv-crb"><button type="button" class="btn ghost small-btn" id="prv-old" data-act="prv-old" data-id="${id}">Remove ${old===1?'the old seat':'the '+old+' old seats'}…</button></div>${prvpAskHTML(n,N,now,'old',id)}`:''}`;
}
/* Look: the name, and the flag or arms */
function prvpLook(n,p){
  const q=p.q,low=prvLow(prvT1(n));
  return `<h3 class="prv-h3"><label for="prv-ren">Name</label></h3><form id="prv-ren-form" class="name-row prv-ren" data-id="${p.id}" novalidate><input class="input" id="prv-ren" maxlength="32" value="${esc(q.nm)}" autocomplete="off" aria-label="Name of the ${esc(low)}"><button class="btn ghost" type="submit">Rename</button></form>${prvpFlagHTML(n,q)}`;
}
/* the division's flag (designed in the Flag Studio, 2026-12-19-province-flags.js) or arms: every shield, division and
   charge in the registries, unlocks respected */
function prvpFlagHTML(n,q){
  const f=prvFlagOf(n,q),id=q.id,mine=czMine(),has=k=>{const u=czU(k);return !u||u.src==='free'||mine.has(k);};
  const B=(fl,v,inner,label,on)=>`<button type="button" class="prv-t${on?' on':''}" id="prv-f-${fl}-${esc(String(v||'none').replace(/[^\w-]/g,'_'))}" data-act="prv-flag" data-id="${id}" data-f="${fl}" data-v="${esc(v)}" aria-pressed="${on}" title="${esc(label)}"><span class="prv-tv" aria-hidden="true">${inner}</span><span class="u-sr">${esc(label)}</span></button>`;
  const TI=(fl,cur,lab)=>`<div class="prv-sw" role="group" aria-label="${esc(lab)}">${Object.keys(CZ_TINCT).filter(t=>t===cur||czTnOk(t)).map(t=>`<button type="button" class="sw${cur===t?' on':''}${t==='gilt'?' gilt':t==='pgreen'?' pgreen':t==='nacre'?' nacre':''}" style="--sw:${czTnBg(t)}" id="prv-f-${fl}-${t}" data-act="prv-flag" data-id="${id}" data-f="${fl}" data-v="${t}" aria-pressed="${cur===t}" aria-label="${esc(lab)}: ${CZ_TINCT[t][0]}" title="${CZ_TINCT[t][0]}"></button>`).join('')}</div>`;
  let body='';
  if(f.k==='f'){const g=Object.assign({},f);delete g.k;
    body=`<div class="prv-fs"><span class="prv-fl prv-fs-pv">${flagSVG(g,'Flag of '+q.nm)}</span><div class="prv-fs-w"><button type="button" class="btn" id="prv-fs-${id}" data-act="prv-fs" data-id="${id}">Design in the Flag Studio</button>
      <p class="hint">Every part of the Studio: layers, a canton, a border, stripes and words, with your own patterns and emblems.</p></div></div>`;}
  else{const ch=Object.keys(UNLOCKS).filter(k=>UNLOCKS[k].k==='charge'&&(has(k)||f.c===k));
    body=`<p class="sw-l">Shield</p><div class="prv-tiles prv-ta">${Object.keys(CZ_SHIELDS).filter(s=>czShOk(S.nation,s)||f.s===s).map(s=>B('s',s,czArmsSVG(Object.assign({},f,{s,c:''})),CZ_SHIELDS[s],f.s===s)).join('')}</div>
      <p class="sw-l">Division</p><div class="prv-tiles prv-ta">${Object.keys(CZ_DIVS).map(d=>B('d',d,czArmsSVG(Object.assign({},f,{d,c:''})),CZ_DIVS[d],f.d===d)).join('')}</div>
      <p class="sw-l">Field</p>${TI('t0',f.t[0],'Field')}${f.d==='plain'?'':`<p class="sw-l">Second tincture</p>${TI('t1',f.t[1],'Second tincture')}`}
      <p class="sw-l">Charge</p><div class="prv-tiles prv-ta">${B('c','','<span class="cz-none">None</span>','No charge',!f.c)}${ch.map(c=>B('c',c,czArmsSVG(Object.assign({},f,{d:'plain',c})),UNLOCKS[c].n,f.c===c)).join('')}</div>
      ${f.c?`<p class="sw-l">Tincture of the charge</p>${TI('ct',f.ct,'Tincture of the charge')}`:''}`;}
  return `<div class="prv-flag" id="prv-fd-${id}"><h3 class="prv-h3">Flag or arms${q.f?'':' <span class="hint">derived from your own</span>'}</h3>
    <div class="seg" role="group" aria-label="Flag or coat of arms">${[['f','Flag'],['a','Arms']].map(([k,l])=>`<button type="button" class="seg-b${f.k===k?' on':''}" id="prv-fk-${k}" data-act="prv-flag" data-id="${id}" data-f="k" data-v="${k}" aria-pressed="${f.k===k}">${l}</button>`).join('')}</div>
    ${body}<div class="row prv-fr">${q.f?`<button type="button" class="btn ghost small-btn" id="prv-f-reset" data-act="prv-flag" data-id="${id}" data-f="reset" data-v="1">Back to the default</button>`:''}${f.k==='a'?'<span class="hint">Locked charges and tinctures are earned in Customise.</span>':''}</div></div>`;
}

/* ── the rules for new divisions, and how it all works ── */
function prvpRulesHTML(n){
  const r=n.prov.nr||{},t2=prvLow(prvT2(n)),w=prvpRuleWords(n),row=(id,l,o)=>`<div class="field"><label for="${id}">${l}</label><select class="input" id="${id}">${o}</select></div>`;
  return `<details class="prv-fold" id="prv-rules"><summary><b>Rules for new ${esc(t2)}</b> <span class="hint">${w.length?esc(w.join(', ')):'none set: centralised, with no council and no aim'}</span></summary>
    <p class="hint">Every new one starts this way, whether you found it on the map or use Suggest borders. The ones you have do not change.</p>
    <div class="prv-rr">${row('prv-nr-a','Autonomy',PRV_AUT.map(([l],k)=>`<option value="${k}"${(r.a||0)===k?' selected':''}>${l}</option>`).join(''))}${row('prv-nr-c','Council',`<option value="0"${r.c?'':' selected'}>Empty</option><option value="1"${r.c?' selected':''}>Filled with the best fit</option>`)}${row('prv-nr-am','Aim',prvpAims(r.am||'','No aim'))}${row('prv-nr-nm','Names',`<option value="">In your language’s flavour</option>${Object.keys(PRV_NAMING).map(k=>`<option value="${k}"${r.nm===k?' selected':''}>${PRV_NAMING[k]}</option>`).join('')}`)}</div></details>`;
}
function prvpSetRule(k,v){
  prvEdit((n,P)=>{const r=Object.assign({},P.nr);if(k==='a'||k==='c')v=+v;if(v)r[k]=v;else delete r[k];if(Object.keys(r).length)P.nr=r;else delete P.nr;return '';},
  ()=>{const w=prvpRuleWords(S.nation),t2=prvLow(prvT2(S.nation));return w.length?`Rules for new ${t2}: ${w.join(', ')}.`:`New ${t2} start as before: centralised, with no council and no aim.`;});
}
function prvpHowHTML(n){
  const T2=prvT2(n),t1=prvLow(prvT1(n)),t2=prvLow(T2),CO=prvCouncil(n);
  return `<details class="prv-fold prv-how" id="prv-how"><summary><b>How ${esc(t2)} work</b></summary>
    <p><b>Borders.</b> A ${esc(t1)} holds the hexes nearest its seat through your own land. Move single hexes across a border, found a new ${esc(t1)} on any hex, move a seat, or merge two that touch. A new ${esc(t1)} divides the one it is founded in between the two seats, and no other border moves. Neither does a merger or a seat move move a border: the ${esc(t1)} keeps the other’s seat, or the place its own seat left, as an old seat (a small dot while editing). Remove it on its Land tab to draw the borders from its seat again, after seeing who gains and who loses land. You may have one ${esc(t1)} for every ${PRV_PER} hexes, up to ${PRV_MAXL}, and each keeps at least ${PRV_MIN} hexes (an island of one hex may be a ${esc(t1)} on its own). Moving a hex that would cut a ${esc(t1)} in two is refused: they stay in one piece. Land you gain joins the nearest one; land you lose leaves. If a seat falls in war, it moves to the nearest hex you still hold.</p>
    <p><b>Suggest borders</b> draws a plan for as many ${esc(t2)} as you choose, and changes nothing until you press Use these. <b>Add to my map</b> keeps every seat and border you have and places only new seats, each in your largest ${esc(t1)}. <b>Redraw everything</b> places every seat again: each ${esc(t1)} you have keeps its name, leader, council, flag and autonomy on the new one it overlaps most, and hexes moved by hand and old seats are cleared. Balance by land or by people evens them out; by cities puts seats on your cities, largest first. A plan’s borders follow hills, mountains, rivers and coasts, and islands of ${PRV_SG_ISLE} hexes or more get a ${esc(t1)} of their own. When your land grows enough for one more, the bell says so.</p>
    <p><b>Across the sea.</b> A strait of up to ${SEA_LINK} sea hexes does not cut a ${esc(t1)}, and neither does a finished shipping connection between two of your cities or a sea tunnel of yours: hexes on either side count as touching, so you can move them across and merge the ${esc(t2)} on both shores. Whole islands are free to belong to any ${esc(t1)}, however far away: use <b>Move islands</b> while editing to move one in a single step.</p>
    <p><b>${esc(prvLtAll(n))}.</b> Each has two traits. A trait works in proportion to its ${esc(t1)}’s share of your people, so ${esc(prvA(prvLow(prvLtAny(n))))} of a third of the nation has a third of the full effect (a Farmer’s food comes from the ${esc(t1)}’s own land). Replacing one in office costs the others 4 loyalty. Loyalty drifts towards a level set by autonomy, their traits, national happiness and whether the ${esc(t1)} is richer than average. Below 25 they are disloyal: their traits count half, and the bell will tell you. What they are called is yours to choose in Customise.</p>
    <p><b>Councils</b> are optional: a ${CO[0][0]} adds revenue, a ${CO[1][0]} fights crime, a ${CO[2][0]} speeds building, each by their skill (skill 2 does nothing, skill 1 does harm). Dismissing or replacing one costs the ${esc(prvLow(prvLtAny(n)))} 3 loyalty; filling an empty seat costs nothing.</p>
    <p><b>Aims.</b> Give a ${esc(t1)} an aim, and its candidates are sorted by how well they fit it. <b>Fill them</b> appoints the best fit for every empty seat at once, after showing what it would do.</p>
    <p><b>Autonomy</b> runs from Centralised to Home Rule. Each step adds local happiness and civil rights and makes the ${esc(prvLow(prvLtAny(n)))} more loyal, but costs economy and building speed. Raising it gives 5 loyalty a step at once; lowering it costs 8.</p>
    <p><b>Undo</b> takes back your changes on this page, one by one, for as long as the page stays open and nothing else has changed your ${esc(t2)}.</p>
    <p><b>Limits.</b> All ${esc(t2)} together never move a census figure by more than 2 points, the economy by more than 4%, the army by more than 5% or building times by more than 12%.</p>
    <p class="hint"><b>Keys:</b> <kbd>[</kbd> <kbd>]</kbd> the ${esc(t1)} before and after · <kbd>1</kbd>–<kbd>4</kbd> the panel’s tabs · <kbd>F</kbd> find · <kbd>Ctrl</kbd> <kbd>Z</kbd> undo · on the map, arrow keys move a cursor and Enter acts on its hex.</p></details>`;
}

/* ── the page ── */
/*@lazy-view*/
function prvView(now){
  const n=S.nation,T1=prvT1(n),T2=prvT2(n),t1=prvLow(T1),t2=prvLow(T2);
  const head=sub=>`<header class="vh"><p class="eyebrow">Home Office</p><h1>${esc(T2)}</h1><p>${sub}</p></header>`;
  if(!prvOnRec(n))return head(`Divide ${esc(theName(n))} into ${esc(t2)}, each with ${esc(prvA(prvLow(prvLtAny(n))))}, its own flag or arms, and borders on the map.`)+`<div class="empty"><p class="empty-h">${esc(T2)} are switched off</p><p>Switch them on in Customise, where you also choose what to call them: provinces, states, counties, cantons and more.${n&&n.prov?' Your divisions are kept, and come back as they were.':''}</p><div class="empty-act"><button class="btn" data-act="prv-cz">Open Customise</button></div></div>`;
  const M=prvMine();if(!M||!M.N)return head(`Divide your nation into ${esc(t2)}.`)+`<div class="empty"><p class="empty-h">Not yet settled</p><p>Choose where your capital stands on the map first: ${esc(t2)} are drawn on your land.</p><div class="empty-act"><button class="btn" data-act="go" data-v="map">Open the map</button></div></div>`;
  const {T}=M,N=prvPops(T,M.N);N.col=T.list[N.i].col;
  if(PRV.ui.sel==null||!N.byId.get(PRV.ui.sel))PRV.ui.sel=(N.capP||N.prov[0]).id;
  const R=prvpScan(n,N,now),p=N.byId.get(PRV.ui.sel),ed=PRV.ui.edit,tool=PRV.ui.tool,fx=prvFxWords(n.prov.fa||{}),mode=prvpMode(),U=prvpUndoTop(n);
  const toolHint={move:`Click a hex across the border of ${esc(p.nm)}, or across a strait of up to ${SEA_LINK} sea hexes, to move it in. Each ${esc(t1)} must stay in one piece and keep at least ${PRV_MIN} hexes.`,isle:`Click any hex of an island to move the whole island into ${esc(p.nm)}, however far across the sea it lies.`,add:`Click a hex of your land to make it the seat of a new ${esc(t1)}. It divides the ${esc(t1)} there between the two seats, and no other border moves.`,seat:`Click a hex of ${esc(p.nm)} to move its seat there. No border moves.`}[tool];
  const olds=R.live.some(x=>prvOld(x)>0),los=[...R.lo.values()],avg=los.length?los.reduce((a,b)=>a+b,0)/los.length:null;
  /* a refusal caused by old seats offers to remove them, for as long as its message shows */
  const fx0=PRV.ui.fix,fixP=fx0&&PRV.ui.msg&&fx0.msg===PRV.ui.msg?N.byId.get(fx0.id):null,fixK=prvOld(fixP),say=!!PRV.ui.msg&&!PRV.ui.hush&&!PRV.ui.sayOff;if(say)prvpSayT(!!fixK);
  const kpi=(b,s,t)=>`<li${t?` title="${esc(t)}"`:''}><b>${b}</b> ${s}</li>`;
  return `<div class="prv-pg"><header class="vh prv-vh"><p class="eyebrow">Home Office</p><h1>${esc(T2)}</h1><ul class="prv-kpi">${kpi(`${R.live.length} of ${N.max}`,esc(t2),`One for every ${PRV_PER} hexes you hold (${N.held})`)}${kpi(esc(cpFmt(N.pop)),'people')}${avg==null?'':kpi(Math.round(avg),`loyalty on average, ${prvLow(prvLoyWord(avg))}`)}</ul>${prvpTogether(n.prov.fa||{},fx)}</header>
  ${prvpNeedHTML(n,N,R,now,T)}${prvpFillHTML(n,N,T,R)}${prvpShareHTML(n,R,T)}
  <div class="prv-lay"><div class="prv-main"><div class="prv-mapc${PRV.ui.sg?' sg':''}">
    <div class="prv-bar"><button type="button" class="btn${ed?'':' ghost'} small-btn" id="prv-edit" data-act="prv-edit" aria-pressed="${ed}">${ed?'Done editing':'Edit borders'}</button><button type="button" class="btn${PRV.ui.sg?'':' ghost'} small-btn" id="prv-sg" data-act="prv-sg" aria-pressed="${!!PRV.ui.sg}">Suggest borders</button>
      ${ed?`<div class="seg" role="group" aria-label="Editing tool">${[['move','Move hexes'],...(prvHasIsles(T)?[['isle','Move islands']]:[]),['add','New '+t1],['seat','Move seat']].map(([k,l])=>`<button type="button" class="seg-b${tool===k?' on':''}" id="prv-tool-${k}" data-act="prv-tool" data-v="${k}" aria-pressed="${tool===k}">${esc(l)}</button>`).join('')}</div>${prvpPick(n,N,p)}`:PRV.ui.sg?'':`<label class="prv-mo"><span>Colour by</span> <select class="input" id="prv-mode">${PRVP_MODES.map(([k,l])=>`<option value="${k}"${mode===k?' selected':''}>${l}</option>`).join('')}</select></label>`}
      <button type="button" class="btn ghost small-btn prv-un" id="prv-undo" data-act="prv-undo"${U?` title="Undo ${esc(U.what)} (Ctrl+Z)"`:' disabled title="Nothing to undo yet"'}>↶ Undo${U?`<span class="u-sr"> ${esc(U.what)}</span>`:''}</button></div>
    ${mapBox('prov',ed?' pick':'').replace('<canvas class="map-cv" data-map="prov"',`<canvas class="map-cv" id="prv-cv" tabindex="0" data-map="prov" aria-describedby="prv-kbd"`).replace(/aria-label="Map of [^"]*"/,`aria-label="Map of ${esc(n.name)} by ${esc(t1)}"`)}
    ${ed||PRV.ui.sg?'':prvpKeyHTML(mode)}
    <p class="hint prv-kh${ed||PRV.ui.sg?'':' u-sr'}" id="prv-kbd">${ed?toolHint+(olds?` Small dots are old seats, kept from merged ${esc(t2)} and moved seats.`:''):PRV.ui.sg?`The map shows the suggested borders, with each seat as a dot (new ones filled). Click a hex to select its ${esc(t1)} as it is now.`:`Click a hex to select its ${esc(t1)}.`} With the map focused, arrow keys move a cursor and Enter acts on its hex.</p>
    <p class="u-sr" id="prv-kbd-live" aria-live="polite"></p>${PRV.ui.sg?prvSgHTML(n,N):''}</div>
    ${prvpListHTML(n,N,R,T,now)}
    <div class="prv-sayw"><div class="prv-say${say?'':' off'}" id="prv-say"><p class="prv-msg" id="prv-msg" role="status" aria-live="polite">${esc(PRV.ui.msg)}${fixK?` <button type="button" class="linkish" id="prv-old-fix" data-act="prv-old" data-id="${fixP.id}">Remove ${esc(fixP.nm)}’s old seat${fixK===1?'':'s'}</button>`:''}</p>${say&&U&&PRV.ui.sayUndo?prvpBtn('prv-undo',{},'Undo','prv-say-u','prv-say-u'):''}<button type="button" class="prv-say-x" data-act="prv-say-x" aria-label="Close this message">×</button></div></div></div>
    ${prvpPanel(n,N,p,R,now,T)}</div>
  ${prvpRulesHTML(n)}${prvpHowHTML(n)}</div>`;
}
/* the message at the foot of the list goes by itself after a while, unless it asks something (hold) or the pointer or the
   focus is on it */
function prvpSayT(hold){
  clearTimeout(PRV.sayTm);if(hold)return;
  PRV.sayTm=setTimeout(()=>{const el=document.getElementById('prv-say');if(!el)return;if(el.matches(':hover')||el.contains(document.activeElement)){prvpSayT(false);return;}PRV.ui.sayOff=1;el.classList.add('off');},PRVP_SAY);
}

/* ── controls ── */
function prvpSel(id,sheet){prvPick(id);const p=S.nation.prov.l.find(q=>q.id===id);PRV.ui.msg=p?`${p.nm} selected.`:'';PRV.ui.hush=1;PRV.ui.sayUndo=0;if(sheet)PRV.ui.sheet=navNarrow()?sheet:0;const tp=document.getElementById('prv-side');render();if(tp)tp.scrollTop=0;}
function prvpGoTab(t){PRV.ui.tab='';prvpSet({t});Object.assign(PRV.ui,{pick:'',ren:'',ask:null});render();const s=document.getElementById('prv-side');if(s)s.scrollTop=0;}
function prvpGoStep(d){
  const n=S.nation,M=prvMine();if(!M||!M.N)return;const N=prvPops(M.T,M.N),O=prvpOrder(N,prvpScan(n,N,Date.now())),k=O.findIndex(p=>p.id===PRV.ui.sel);if(O.length<2)return;
  prvpSel(O[(k+d+O.length)%O.length].id);
  /* the row it went to comes into view in a long list */
  const r=document.getElementById('prv-r-'+PRV.ui.sel),w=r&&r.closest('.prv-lw.long');if(w){const a=r.closest('tr').getBoundingClientRect(),b=w.getBoundingClientRect();if(a.top<b.top+40||a.bottom>b.bottom)w.scrollTop+=a.top-b.top-w.clientHeight/2;}
}
document.addEventListener('click',e=>{
  if(S.view!=='provinces'||!e.target||!e.target.closest)return;const el=e.target.closest('[data-act]');
  /* anywhere on a row chooses it */
  if(!el){const tr=e.target.closest('.prv-tbl tbody tr[data-hp]');if(tr&&!e.target.closest('input,label,button,a')&&!String(window.getSelection&&window.getSelection()||''))prvpSel(+tr.dataset.hp,2);return;}
  const a=el.dataset.act,id=+el.dataset.id,v=el.dataset.v,u=PRV.ui;if(a.slice(0,4)!=='prv-'||!S.nation||!prvOnRec(S.nation))return;
  if(a==='prv-sel'){prvpSel(id,2);if(navNarrow())prvpFocus('#prv-side-h');return;}
  if(a==='prv-step'){prvpGoStep(+el.dataset.d);return;}
  if(a==='prv-tab'){prvpGoTab(v);prvpFocus('#prv-t-'+v);return;}
  if(a==='prv-sheet'){const s=+v;u.sheet=s;render();if(s===2)prvpFocus('#prv-side-h');else if(s===0)prvpFocus('#prv-cv');return;}
  if(a==='prv-aut'){prvpAut(id,+v);return;}
  if(a==='prv-merge'){const s=document.getElementById('prv-mrg');if(s)prvpAsk({k:'mrg',id,v:+s.value});return;}
  if(a==='prv-old'){prvPick(id);Object.assign(u,{tab:'l',sheet:2});prvpAsk({k:'old',id});
    /* at the foot of the panel: all of the question into view */
    requestAnimationFrame(()=>{const b=document.getElementById('prv-ask');if(b)b.scrollIntoView({block:'nearest',behavior:mfxRM()?'auto':'smooth'});});return;}
  if(a==='prv-dismiss-g'){u.pick='';prvpAsk({k:'dg',id});return;}
  if(a==='prv-ask-go'){prvpAskGo();return;}
  if(a==='prv-ask-no'){const k=u.ask&&u.ask.k;u.ask=null;render();prvpFocus(k==='mrg'?'#prv-mrg-b':k==='dg'?'#prv-dg':k==='old'?'#prv-old':k==='bulk'?'#prv-bk-a':'#prv-side-h');return;}
  if(a==='prv-fix-aut'){const q=S.nation.prov.l.find(x=>x.id===id);if(q)prvSetAut(id,(q.a||0)+1);return;}
  if(a==='prv-fix-lead'){prvPick(id);Object.assign(u,{tab:'p',pick:'g',sheet:2});render();prvpFocus('#prv-ap-g-0');prvpToPanel();return;}
  if(a==='prv-fix-dorm'){prvPick(+el.dataset.to);Object.assign(u,{tab:'l',sheet:2});prvpAsk({k:'mrg',id:+el.dataset.to,v:id});prvpToPanel();return;}
  if(a==='prv-fillo'){const t=u.tick||{},ids=el.dataset.tick?Object.keys(t).filter(k=>t[k]).map(Number):null;u.fill={am:'own',act:prvpActing(),ids};u.sheet=0;u.msg='';render();requestAnimationFrame(()=>{const h=document.getElementById('prv-fill-h');if(h){h.scrollIntoView({block:'center',behavior:mfxRM()?'auto':'smooth'});try{h.focus({preventScroll:true});}catch(x){}}});return;}
  if(a==='prv-fill-go'){if(u.fill&&prvpFillGo(u.fill))prvpFocus('#prv-msg');return;}
  if(a==='prv-fill-x'){u.fill=null;render();prvpFocus('#prv-fillo');return;}
  if(a==='prv-fill1'){prvpFillGo({am:'own',act:false,ids:[id]});return;}
  if(a==='prv-undo'){prvpUndo();return;}
  if(a==='prv-say-x'){u.sayOff=1;render();return;}
  if(a==='prv-flt'){u.flt=v;u.q=v==='all'?'':u.q;render();if(!el.closest('.prv-chips')){const s=document.getElementById('prv-list');if(s)s.scrollIntoView({block:'start',behavior:mfxRM()?'auto':'smooth'});}return;}
  if(a==='prv-lv'){prvpSet({v:v==='cards'?'cards':'table'});render();return;}
  if(a==='prv-sort'){const k=el.dataset.k,c=PRVP_COLS.find(x=>x[0]===k),p=prvpPf();if(c)prvpSet({s:k,d:p.s===k?-p.d:c[2]});render();return;}
  if(a==='prv-tclr'){u.tick=null;if(u.ask&&u.ask.k==='bulk')u.ask=null;render();return;}
  if(a==='prv-seatm'){Object.assign(u,{edit:true,tool:'seat',sg:null,sheet:0,fill:null,ask:null,msg:''});render();const m=document.querySelector('.prv-mapc');if(m&&m.getBoundingClientRect().top<0)m.scrollIntoView({block:'start',behavior:mfxRM()?'auto':'smooth'});prvpFocus('#prv-cv');return;}
});
/* is any leader only acting? Then Fill the empty seats offers to replace them, ticked */
function prvpActing(){const n=S.nation;return !!(n&&n.prov&&n.prov.l.some(q=>!q.g||q.g.ac));}
/* the panel into view on a wide page, where it stands beside the list */
function prvpToPanel(){if(navNarrow())return;requestAnimationFrame(()=>{const s=document.getElementById('prv-side');if(!s)return;const r=s.getBoundingClientRect();if(r.top<0||r.top>innerHeight*0.6)s.scrollIntoView({block:'start',behavior:mfxRM()?'auto':'smooth'});});}
document.addEventListener('change',e=>{
  const t=e.target;if(!t||S.view!=='provinces'||!S.nation||!prvOnRec(S.nation))return;const u=PRV.ui,v=t.value;
  if(t.dataset&&t.dataset.prvCk){const k=t.dataset.prvCk;u.tick=Object.assign({},u.tick);
    if(k==='all'){for(const c of document.querySelectorAll('.prv-tbl [data-prv-ck]'))if(c.dataset.prvCk!=='all'){if(t.checked)u.tick[c.dataset.prvCk]=1;else delete u.tick[c.dataset.prvCk];}}
    else if(t.checked)u.tick[k]=1;else delete u.tick[k];
    if(u.ask&&u.ask.k==='bulk')u.ask=null;render();return;}
  if(t.id==='prv-mode'){prvpSet({m:PRVP_MODES.some(m=>m[0]===v)?v:'prv'});render();const cv=document.getElementById('prv-cv');if(cv)schedule(cv);return;}
  if(t.id==='prv-srt'){const c=PRVP_COLS.find(x=>x[0]===v);if(c)prvpSet({s:v,d:c[2]});render();return;}
  if(t.id==='prv-mrg'){if(u.ask&&u.ask.k==='mrg'){u.ask=Object.assign({},u.ask,{v:+v});render();}return;}
  if(t.id==='prv-am'){prvpBulk('am',Object.hasOwn(PRV_AIMS,v)?v:'',[+t.dataset.id]);return;}
  if(t.id==='prv-fl-am'&&u.fill){u.fill=Object.assign({},u.fill,{am:Object.hasOwn(PRV_AIMS,v)?v:'own'});render();return;}
  if(t.id==='prv-fl-act'&&u.fill){u.fill=Object.assign({},u.fill,{act:t.checked});render();return;}
  const r=/^prv-nr-(a|c|am|nm)$/.exec(t.id);if(r){prvpSetRule(r[1],v);return;}
  const b=/^prv-bk-(a|am|lt)$/.exec(t.id);
  if(b&&v!=='-'){const ids=Object.keys(u.tick||{}).map(Number).filter(id=>S.nation.prov.l.some(q=>q.id===id));t.value='-';if(!ids.length)return;
    if(b[1]==='a'&&S.nation.prov.l.some(q=>ids.includes(q.id)&&(q.a||0)>+v&&q.g&&!q.g.ac)){prvpAsk({k:'bulk',v:+v,ids});return;}
    prvpBulk(b[1],b[1]==='a'?+v:v,ids);}
});
document.addEventListener('input',e=>{const t=e.target;if(!t||t.id!=='prv-q')return;PRV.ui.q=t.value;clearTimeout(PRV.qTm);PRV.qTm=setTimeout(()=>{if(S.view==='provinces')render();},120);});
document.addEventListener('pointerover',e=>{if(S.view!=='provinces'||e.pointerType==='touch'||!e.target.closest)return;if(e.target.id==='prv-cv')return;const el=e.target.closest('.prv-pg [data-hp]');prvpHov(el?+el.dataset.hp:null);});
document.addEventListener('pointerout',e=>{if(e.target&&e.target.id==='prv-cv')prvpHov(null);});
/* the sheet follows a swipe on its head: up opens it, down makes it smaller and then puts it away */
document.addEventListener('touchstart',e=>{const t=e.target&&e.target.closest&&e.target.closest('#prv-side .prv-top');PRV.swp=t&&e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
document.addEventListener('touchend',e=>{
  const s=PRV.swp,c=e.changedTouches&&e.changedTouches[0];PRV.swp=null;if(!s||!c||!navNarrow())return;const dy=c.clientY-s.y,dx=c.clientX-s.x;if(Math.abs(dy)<40||Math.abs(dx)>Math.abs(dy))return;
  const to=clamp((PRV.ui.sheet||0)+(dy<0?1:-1),0,2);if(to!==PRV.ui.sheet){PRV.ui.sheet=to;render();}},{passive:true});
/* the keys: [ ] the one before and after, 1-4 the tabs, F find, Ctrl+Z undo, Esc puts away a question or the sheet;
   arrows move between the panel's tabs */
document.addEventListener('keydown',e=>{
  if(S.view!=='provinces'||!S.nation||!prvOnRec(S.nation))return;const u=PRV.ui,t=e.target;
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='z'){if((t&&t.matches&&t.matches('textarea,[contenteditable],input:not([type=checkbox])'))||document.querySelector('[aria-modal="true"]')||!prvpUndoTop(S.nation))return;e.preventDefault();prvpUndo();return;}
  if(t&&t.getAttribute&&t.getAttribute('role')==='tab'&&t.closest('.prv-tabs')&&/^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)){const K=PRVP_TABS.map(x=>x[0]),k=K.indexOf(prvpTab()),j=e.key==='Home'?0:e.key==='End'?K.length-1:(k+(e.key==='ArrowRight'?1:-1)+K.length)%K.length;e.preventDefault();prvpGoTab(K[j]);prvpFocus('#prv-t-'+K[j]);return;}
  if(e.key==='Escape'&&!e.defaultPrevented&&!document.querySelector('[aria-modal="true"]')){if(u.ask){e.preventDefault();u.ask=null;render();prvpFocus('#prv-side-h');}else if(u.sheet&&navNarrow()){e.preventDefault();u.sheet=0;render();}return;}
  if(!edKeysFree(e)||e.shiftKey)return;const k=e.key.toLowerCase();
  if(k==='['||k===']'){e.preventDefault();prvpGoStep(k===']'?1:-1);return;}
  if(k==='f'){const i=document.getElementById('prv-q');if(i){e.preventDefault();i.focus();i.select();}return;}
  if(/^[1-4]$/.test(k)){e.preventDefault();prvpGoTab(PRVP_TABS[+k-1][0]);}
});
keysHTML=(f=>function(){
  const h=f.apply(this,arguments);if(!prvOnRec(S.nation))return h;const K=s=>`<kbd>${s}</kbd>`,row=(k,t)=>`<tr><th scope="row">${k}</th><td>${t}</td></tr>`,t1=esc(prvLow(prvT1(S.nation)));
  return h.replace('<table class="keys-t"><caption>A map',`<table class="keys-t"><caption>The ${esc(prvT2(S.nation))} page</caption><tbody>${row(K('[')+' '+K(']'),`The ${t1} before or after`)}${row(K('1')+'–'+K('4'),'Overview, People, Land, Look')}${row(K('F'),`Find a name, a leader or a city, from ${PRVP_FIND} on`)}${row(K('Ctrl')+' '+K('Z'),'Undo your last change there')}</tbody></table><table class="keys-t"><caption>A map`);})(keysHTML);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.PRVP={prvpUndo,prvpUndoTop,prvpKey,prvpFill,prvpFillGo,prvpRank,prvpScore,prvpBulk,prvpMapVals,prvpDiff,prvNatWith,prvPops,prvLoy,prvFxOf,prvSeatFx,PRV,PRV_AIMS};}catch(e){}

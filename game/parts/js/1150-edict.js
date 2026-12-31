/* ── the edict: The Sound of a Nation ── */
/* every answer founds the Academy and opens the Studio: the answer chooses the style the anthem starts in (AN_PICK) */
const AN_ISSUES=[{id:AN_ID,c:'culture',t:'The Sound of a Nation',
  q:'Every nation has its own flag, its own history and its own ambitions. Yet Culture Minister {CUL} believes something is missing: a melody that can unite the citizens of {N}, commemorate its victories and represent it abroad. The ministry proposes establishing a National Academy of Music, responsible for composing and preserving the official national anthem. The whole cabinet agrees that {N} needs an anthem. What nobody can agree on is how it should sound.',
  o:[{t:'“Give the composers a concert hall with good acoustics, a full orchestra and a strict caretaker,” says Culture Minister {CUL}. “Found the National Academy of Music in {CAP}, and let it write {N} a grand anthem worth standing up for.”',e:{culture:3,tax:1,an:1},fx:'the National Academy of Music has opened in {CAP}, and its first commission is a grand orchestral anthem'},
     {t:'“An anthem should come from the people, not from a building,” says the bandmaster of the {CAP} Silver Band, Odile Marchetti-Brook. “Open the Academy to every fiddler, church choir and kitchen whistler in {N}, and give us a tune anyone can sing.”',e:{culture:2,happy:2,equal:1,an:2},fx:'the National Academy of Music has opened its doors to every fiddler and choir in {N}, and its first commission is a folk tune anyone can sing'},
     {t:'“An anthem is something a regiment marches to,” says Defence Minister {DEF}. “House the Academy in the old drill hall, lend it every drum in the army and a bandmaster who counts to four. {N} needs a march.”',e:{mil:2,safety:1,culture:1,an:3},fx:'the National Academy of Music has opened in the old drill hall of {CAP}, and its first commission is a military march'}]}];
function anDue(n,now){
  if(OBS||!n||n.npc||anOpen(n)||!Array.isArray(n.inbox)||decisions(n)<AN_MIN)return null;
  if(n.inbox.some(x=>x&&x.id===AN_ID))return null;
  /* every answer opens the Studio; vetoed, the edict comes back in three days */
  const A=Array.isArray(n.answered)?n.answered:[];
  if(A.some(a=>a&&a.id===AN_ID&&now-(+a.t||0)<3*DAY))return null;
  let last=0;for(const a of A)if(a&&+a.t>last)last=+a.t;
  return {id:AN_ID,at:last&&last<now?last:now};
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=null;
  try{if(m&&Array.isArray(m.inbox)&&deskN(m.inbox)<EDICT_KEEP&&!(typeof awayOn==='function'&&awayOn(m,now)))due=anDue(m,now);}catch(e){console.warn('anthem',e);}
  if(!due)return m;const out=m===n?clone(m):m;out.inbox.push(due);return out;
})(syncInbox);
applyEffects=(f=>function(n,e){
  if(!(e&&typeof e==='object'&&'an' in e))return f.apply(this,arguments);
  const rest=Object.assign({},e);delete rest.an;const r=f.call(this,n,rest);
  try{if(n&&!n.npc){if(!n.anthU)n.anthU=Date.now();const k=(e.an|0)-1;if(AN_PICK[k])n.anthP=k;}}catch(err){}
  return r;
})(applyEffects);
/* the answer given, the Studio opens over the result page, its new anthem in the style chosen */
answer=(f=>function(id,o){
  const r=f.apply(this,arguments);
  if(id===AN_ID&&o>=0&&!OBS)try{const n=S.nation;if(n&&anOpen(n)&&!AN.on&&S.result&&S.result.id===AN_ID)anStOpen();}catch(e){console.warn('anthem',e);}
  return r;
})(answer);
resultView=(f=>function(){const h=f.apply(this,arguments);return S.result&&S.result.id===AN_ID&&S.nation&&anOpen(S.nation)?h.replace('<div class="row">','<div class="row"><button class="btn" data-an="open">Open the Anthem Studio</button>'):h;})(resultView);
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.an?'<span class="edict-an">The Anthem Studio</span>':'');})(edictTopicBadge);
if(typeof ADME_EXTRA==='object')ADME_EXTRA.an='Anthem Studio (opens it: 1 orchestral, 2 folk, 3 march, the style it starts in)';

/* ── the bell: A Nation Finds Its Voice, for a fortnight from the release ── */
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||now<AN_FROM||now-AN_FROM>14*DAY)return [];
  return [{t:AN_FROM,k:'anth',kl:'National Academy of Music',go:'customise',txt:'A Nation Finds Its Voice. Flags are flown, borders are drawn and history is written. Now, nations may finally be heard. The National Academy of Music opens its doors: compose your own national anthem, choose your instruments and create a melody worthy of your nation’s history. Let the world hear your nation.'}];
});

/* ── achievements ── */
ACH_CATS.splice(ACH_CATS.length-1,0,['anth','The National Anthem']);ACH_CAT.anth='The National Anthem';
achDef('anth','an-primus','b','Hymnus Primus','Adopt your first national anthem in the Anthem Studio.',1,x=>achYes(!x.npc&&!!anOf(x.n)),{fm:'bool'});
achDef('anth','an-harmony','b','National Harmony','Adopt an orchestral anthem.',1,x=>{const a=anOf(x.n);return achYes(!x.npc&&!!a&&a.st==='orchestral');},{fm:'bool'});
achDef('anth','an-voice','s','Voice of the Nation','Adopt an anthem with lyrics of your own.',1,x=>{const a=anOf(x.n);return achYes(!x.npc&&!!a&&(!!a.ly||!!(typeof x.n.anthL==='string'&&x.n.anthL.trim())));},{fm:'bool'});
achDef('anth','an-maestro','s','Maestro','Compose an anthem for five instruments or more, and adopt it or save it as a draft.',1,x=>{const a=anOf(x.n),L=anDrafts(x.n);return achYes(!x.npc&&((a&&Array.isArray(a.ins)&&a.ins.length>=5)||L.some(d=>d.ins.length>=5)));},{fm:'bool'});

if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.AN=()=>({AN,ANP,AN_AR,anClean,anClubBits,anOpen,anDue,anStOpen,anStClose,anPlay,anStop,anLoad,anArr,anCfgOf,anFresh,anMusic,anMv,anSecOf,anTuneKey,anBandOf,
  anNeed,anTidy,anArrKey,anFmList,anHallOpen,anHallList,AN_H,
  ach:id=>{const a=ACH_BY_ID[id];return a?a.f(achCtx(S.nation,myId(),Date.now(),true)):null;}});}catch(e){}

/* ───────── The Assembly's summons: a seat for every nation, guests too (5 December 2026) ─────────
   The Assembly was for Registered Nations only. Now, after its sixth decision, every nation finds a summons on top of its
   desk (ASJ_ID, pinned, with no veto): a herald of the region's Assembly asks it to take its seat. The three answers read
   like a choice (accept with trumpets, accept after the small print, send the herald home) but each ends with the nation
   in the Assembly, and saves n.asj {t: when, k: 1-3, c: when the ceremony was seen, u: when the tour was taken}, shared
   with the nation. For a Guest Nation that is its seat: the server counts it a member from the later of its answer and
   its first day (functions/civic.js civicRecord, asjAt), votes, proposals, support and endorsements as anyone else's. The
   Delegate's chair is not: a guest's record carries gu, so no computer nation backs it, it is never Delegate, it holds no
   post in the cabinet and nobody can endorse it (asmDelegateAt, asmCabinetAt). Registered Nations founded before the
   summons began (ASJ_FROM) sit already and are not summoned; later ones are, and keep their seat from their first day as
   before, so for them the summons is the ceremony alone.
   Answered, the summons opens the ceremony (asjCerOpen): the chamber's doors open, the seats light up one by one and the
   nation's own last, in gold, the Clerk reads its name and a letter of admission is sealed. "Take your seat" goes into
   the Assembly and starts a short tour of its tabs (asjTourStart), which also starts by itself on the first visit after
   the summons. The Assembly page tells a guest where it stands (asjBox): summoned in so many edicts, the summons on the
   desk, the seat opening on its first day, or seated with the chair waiting on a linked sign-in. */
const ASJ_ID='asj-summons',ASJ_MIN=6,ASJ_FROM=Date.UTC(2026,11,6);
const ASJ_ISSUES=[{id:ASJ_ID,c:'gov',t:'{AJT}',q:'{AJQ}',o:[
  {t:'{AJ1}',e:{asj:1,happy:2,tour:1},fx:'{AJX1}'},
  {t:'{AJ2}',e:{asj:2,edu:1,corrupt:-1},fx:'{AJX2}'},
  {t:'{AJ3}',e:{asj:3,mil:1,cons:1},fx:'{AJX3}'}]}];
/* its number comes after every other edict's (pushed at the very end of the script), so no number moves */
const ASJ_SAY=[
  ['“Accept at once, and with trumpets,” says Foreign Minister {FOR}. “A seat among the nations is a seat at the table. Send the band, the flag and our best speech, and let {R} hear that {N} has arrived.”',
   '{N} takes its seat in the {R} Assembly to a fanfare, and the band is asked, politely, to stop'],
  ['“Accept, but read the small print first,” says Interior Minister {INT}, reaching for a magnifying glass. “A rulebook that binds every member binds us too. Let us know exactly what we are signing.”',
   'the small print turns out to say “Welcome” in eleven languages, and {N} takes its seat in the {R} Assembly'],
  ['“Send the herald home,” growls Defence Minister {DEF}. “{N} answers to nobody, and it will not be summoned like a schoolchild. Tear the scroll up.”',
   'the herald waits politely while the scroll is torn up, produces a second copy, and {N} takes its seat in the {R} Assembly all the same: membership, it turns out, was never optional']];
function asjText(k,n){
  const R=REG.name;
  if(k==='T')return 'A Summons from the '+R+' Assembly';
  if(k==='Q')return 'A herald in the colours of the '+R+' Assembly has ridden into {CAP} with a scroll under a great wax seal. '+(n&&decisions(n)>ASJ_MIN+2?'The region has taken notice':'Six decisions into the reign, the region has taken notice')+': {N} is summoned to take its seat in the Assembly, beside every nation of '+R+'. Its members vote on the resolutions that bind them all, table their own, and choose the Delegate who holds the chair. The herald waits in the hall for an answer, and the cabinet has gathered to give one.';
  const x=k[0]==='X',i=+(x?k.slice(1):k)-1,s=ASJ_SAY[i];
  return s?s[x?1:0].replace(/\{R\}/g,R):'';
}
fill=(f=>function(s,n,x){
  if(typeof s==='string'&&s.indexOf('{AJ')>=0)try{const m=n||S.nation;s=s.replace(/\{AJ(T|Q|X?[123])\}/g,(a,k)=>asjText(k,m));}catch(e){}
  return f.apply(this,[s,...[].slice.call(arguments,1)]);
})(fill);
/* every answer is a yes: the seat, kept with the nation (n.asj) */
applyEffects=(f=>function(n,e){
  if(!(e&&typeof e==='object'&&'asj' in e))return f.apply(this,arguments);
  const rest=Object.assign({},e);delete rest.asj;const r=f.call(this,n,rest);
  try{if(n&&!n.npc&&!n.asj){const k=e.asj|0;n.asj={t:Date.now(),k:k>=1&&k<=3?k:1};}}catch(err){}
  return r;
})(applyEffects);
NORM_HOOKS.push((n,d)=>{
  delete n.asj;const j=d&&d.asj;
  if(j&&typeof j==='object'&&!Array.isArray(j)&&Number.isFinite(+j.t)&&+j.t>0){
    const v={t:+j.t,k:[1,2,3].includes(j.k)?j.k:1};for(const f of ['c','u'])if(Number.isFinite(+j[f])&&+j[f]>0)v[f]=+j[f];n.asj=v;}
});
if(typeof ADME_EXTRA==='object')ADME_EXTRA.asj='Assembly summons (1 to 3: how the nation accepts; every answer takes the seat)';
/* the account as the Assembly answered for this region (functions/civic.js accountOf): kind, joined, eligible, readyAt */
function asjAcct(){try{const a=accountInfo();return a&&typeof a==='object'?a:null;}catch(e){return null;}}
/* summoned: a nation of the world (not a computer's, not watched), six decisions in, not yet seated by summons, and not a
   Registered Nation that sat before the summons began. Asked only once the Assembly has said what the account is */
function asjWants(n){
  if(OBS||PV||!n||n.npc||n.asj||S.mode!=='world'||!Array.isArray(n.inbox))return false;
  const a=asjAcct();if(!a||a.kind==='observer')return false;
  if(decisions(n)<ASJ_MIN)return false;
  if(a.kind==='registered'&&(+n.founded||0)<ASJ_FROM)return false;
  return true;
}
function asjDue(n,now){
  if(!asjWants(n)||n.inbox.some(x=>x&&x.id===ASJ_ID))return null;
  return {id:ASJ_ID,at:now,pin:1};
}
/* on top of the desk, whether or not there is room: the first of the list, so a full desk read back keeps it */
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=null;try{if(m&&Array.isArray(m.inbox))due=asjDue(m,now);}catch(e){console.warn('summons',e);}
  if(!due)return m;const out=m===n?clone(m):m;out.inbox=[due].concat(out.inbox);return out;
})(syncInbox);
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.asj?'<span class="edict-asj">Summons</span>':'');})(edictTopicBadge);
/* no veto: the foot says why instead */
issueView=(f=>function(v){
  const h=f.apply(this,arguments);if(S.openIssue!==ASJ_ID||S.result)return h;
  return h.replace(/<div class="issue-foot">[\s\S]*?<\/div>/,`<div class="issue-foot asj-foot"><span class="hint">A summons from the ${esc(REG.name)} Assembly cannot be vetoed. The herald will wait for your answer.</span></div>`);
})(issueView);
dismiss=(f=>function(id){if(id===ASJ_ID){toast('A summons from the Assembly cannot be vetoed.');return;}return f.apply(this,arguments);})(dismiss);
/* answered: the ceremony, and the Assembly asked again once the save that carries the seat has landed */
const ASJ={cer:false,opener:null,tour:0,fresh:0,auto:false,spot:''};
answer=(f=>function(id){
  const had=!!(S.nation&&S.nation.asj),r=f.apply(this,arguments);
  if(id===ASJ_ID&&!had&&S.nation&&S.nation.asj){ASJ.fresh=4;try{saveSoon();}catch(e){}
    setTimeout(()=>{if(S.result&&S.result.id===ASJ_ID&&!ASJ.cer)asjCerOpen();},450);}
  return r;
})(answer);
/* a save already on its way when the summons was answered lands first, without the seat: ask again at each of the next
   few saves until the Assembly has seen it (a guest's account joined; a Registered Nation sat already) */
window.addEventListener('edictum:saved',()=>{
  if(!ASJ.fresh)return;const a=asjAcct();if(a&&(a.kind!=='guest'||a.joined)){ASJ.fresh=0;return;}
  ASJ.fresh--;try{civicAt=0;civicRefresh();}catch(e){}
});
resultView=(f=>function(){
  const h=f.apply(this,arguments);if(!(S.result&&S.result.id===ASJ_ID&&S.nation&&S.nation.asj))return h;
  return h.replace('<div class="row">','<div class="row"><button type="button" class="btn asj-go" data-asj="cer">Enter the chamber</button>').replace('<button class="btn" data-act="open"','<button class="btn ghost" data-act="open"');
})(resultView);
/* a mark on the nation's seat (c: the ceremony seen, u: the tour taken), saved with it */
function asjMark(k){
  const n=S.nation;if(!n||!n.asj||n.asj[k]||OBS||PV)return;
  try{const m=clone(n);m.asj=Object.assign({},m.asj,{[k]:Date.now()});commit(m);saveSoon();}catch(e){}
}

/* ── the ceremony ── */
function asjCerSeats(n,now){
  let recs=[];try{recs=asmRecs();}catch(e){recs=[];}
  const me=myId(),np=npcsUp(null).length,seated=recs.filter(r=>r.id!==me&&r.n&&r.n.civicAt).length,total=Math.max(np+seated+1,np+recs.length,2);
  return {seat:np+seated+1,total};
}
function asjCerHTML(n){
  const now=Date.now(),R=esc(REG.name),a=asjAcct(),guest=!a||a.kind==='guest',{seat,total}=asjCerSeats(n,now);
  const ready=a&&a.readyAt?a.readyAt:(+n.founded||now)+DAY,wait=ready-now,when=n.asj&&n.asj.t?n.asj.t:now;
  let D=null,mo='';try{const st=asmState(now);D=st.D&&st.D.r?st.D:null;}catch(e){D=null;}
  try{const id=asmIdent(now);if(id&&id.mo&&id.mo.x)mo=String(id.mo.x);}catch(e){mo='';}
  /* the chamber: every seat, lit one by one, the nation's own last and in gold */
  const pos=asmHemiPos(total),r=pos.dr,mine=Math.floor(total/2),step=Math.min(28,1300/total);
  const dots=Array.from({length:total},(x,i)=>{const p=pos[i];if(!p)return '';const me=i===mine;
    return `<circle cx="${p[0]}" cy="${p[1]}" r="${(me?r*1.25:r).toFixed(2)}" class="asjc-st${me?' me':''}" style="animation-delay:${me?1700:Math.round(400+i*step)}ms"></circle>`;}).join('');
  let flag='';try{flag=flagSVG(n.flag,'Flag of '+n.name);}catch(e){flag='';}
  const chair=guest?`<p class="asjc-chair">The Delegate’s chair and its cabinet need a linked sign-in. Until then ${esc(n.name)} votes, proposes and endorses like every member. <button type="button" class="linkish small" data-act="acct-open">Link a sign-in</button></p>`:'';
  return `<div class="cst-bar"><h2 class="cst-h" id="asjc-h">The ${R} Assembly</h2><span class="asjc-sess">In session</span><span class="cst-sp"></span><div class="cst-g"><button type="button" class="cst-b" data-asj="close" aria-label="Close the ceremony">✕</button></div></div>
  <div class="asjc-main">
    <div class="asjc-doors" aria-hidden="true"><i class="l"></i><i class="r"></i></div>
    <section class="asjc-stage">
      <p class="asjc-ey">Order, order. The Clerk reads the roll.</p>
      <figure class="asjc-ch"><svg viewBox="-104 -104 208 108" role="img" aria-label="The chamber of the ${R} Assembly: ${total} seats, the seat of ${esc(n.name)} lit in gold">${dots}</svg></figure>
      <p class="asjc-call">The ${R} Assembly recognises<b>${esc(theName(n))}</b></p>
      ${flag?`<div class="asjc-flag">${flag}</div>`:''}
    </section>
    <section class="asjc-letter" aria-labelledby="asjc-lt">
      <div class="asjc-seal" aria-hidden="true"><span>${esc(String(REG.name||'A').charAt(0))}</span></div>
      <p class="eyebrow" id="asjc-lt">Letter of admission</p>
      <p>Be it known that ${esc(theName(n))} has answered the summons of the ${R} Assembly, and on ${esc(fmtDate(when))} takes Seat No. ${seat} among the ${total} nations of ${R}.</p>
      ${mo?`<p class="asjc-motto">“${esc(mo)}”</p>`:''}
      <p class="asjc-sig"><span>Clerk of the Assembly</span>${D?`<span>${esc(D.r.n.name)}, Delegate</span>`:''}</p>
    </section>
    <section class="asjc-gives">
      <h3 class="asjc-gh">Your seat gives you</h3>
      <ul class="asjc-l"><li><b>A vote</b> on every resolution, one every three days. What passes binds every member, ${esc(n.name)} too.</li><li><b>A voice</b>: table a proposal of your own, and support other members’.</li><li><b>Endorsements</b>: back the member you would see in the chair.</li></ul>
      ${chair}${wait>0?`<p class="asjc-when">Your first vote: from ${esc(fmtDate(ready))}, ${esc(fmtTime(ready))}, when ${esc(n.name)} is a day old.</p>`:''}
      <div class="row"><button type="button" class="btn" id="asjc-go" data-asj="seat">Take your seat</button><button type="button" class="btn ghost" data-asj="close">Later</button></div>
    </section>
  </div>`;
}
function asjCerOpen(){
  const n=S.nation;if(!n||!n.asj)return;
  if(!ASJ.cer)ASJ.opener=document.activeElement;ASJ.cer=true;
  let el=document.getElementById('asj-cer');
  if(!el){el=document.createElement('div');el.id='asj-cer';el.className='cst asjc';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','asjc-h');document.body.appendChild(el);}
  el.innerHTML=asjCerHTML(n);el.hidden=false;document.documentElement.classList.add('cst-on');
  requestAnimationFrame(()=>{const b=document.getElementById('asjc-go');if(b)b.focus({preventScroll:true});});
  asjMark('c');
}
function asjCerClose(keepFocus){
  if(!ASJ.cer)return;ASJ.cer=false;const el=document.getElementById('asj-cer');if(el){el.hidden=true;el.innerHTML='';}
  document.documentElement.classList.remove('cst-on');const o=ASJ.opener;ASJ.opener=null;
  if(!keepFocus&&o&&o.isConnected)o.focus({preventScroll:true});
}

/* ── the tour: a card at the foot of the screen, one tab at a time, the tab it speaks of marked ── */
const ASJ_TOUR=[
  {tab:'vote',mk:'class="asmx-tabs"',sel:'#asmx .asmx-tabs',h:'Welcome to the chamber',x:n=>`This is where the ${REG.name} Assembly meets. Every nation of the region has one seat here, the computer’s too, and now ${n.name} has its own. Its business is on these tabs.`},
  {tab:'vote',mk:'id="asmx-tab-vote"',sel:'#asmx-tab-vote',h:'The vote',x:()=>'Every three days one resolution comes to the vote. Vote for, against or abstain, and give a reason if you like. What passes enters the rulebook and changes every member nation, yours included.'},
  {tab:'prop',mk:'id="asmx-tab-prop"',sel:'#asmx-tab-prop',h:'Proposals',x:()=>'Table a proposal of your own, one at a time, and support other members’. The Delegate chooses the next vote; when it does not, the proposal with the most support goes first.'},
  {tab:'mem',mk:'id="asmx-tab-mem"',sel:'#asmx-tab-mem',h:'Members and endorsements',x:()=>{const a=asjAcct();return 'Endorse the members you trust. The member with the most endorsements is Delegate: its vote counts for more, it picks the agenda and it holds the region’s seat at the World Assembly Council.'+(a&&a.kind==='guest'?' A Guest Nation endorses like anyone, but the chair needs a linked sign-in.':'');}},
  {tab:'book',mk:'id="asmx-tab-book"',sel:'#asmx-tab-book',h:'The rulebook',x:()=>`The resolutions in force, at most ${ASM_BOOK}. Each binds every member while it stands, and any member may propose its repeal.`},
  {tab:'rec',mk:'id="asmx-tab-rec"',sel:'#asmx-tab-rec',h:'The records',x:()=>'Every vote the Assembly has held, and how each member voted and why. Votes here are public: the region will read yours.'}];
function asjTourStart(){if(!S.nation)return;ASJ.tour=1;if(S.view!=='assembly')go('assembly');asjTourPaint();}
function asjTourEnd(){
  ASJ.tour=0;ASJ.spot='';const el=document.getElementById('asj-tour');if(el){el.hidden=true;el.innerHTML='';}
  for(const x of document.querySelectorAll('[data-asj-spot]'))x.removeAttribute('data-asj-spot');
  asjMark('u');
}
function asjTourPaint(){
  const i=ASJ.tour-1,s=ASJ_TOUR[i],n=S.nation;if(!s||!n){asjTourEnd();return;}
  ASJ.spot=s.mk;try{asmxShow(s.tab);}catch(e){}
  for(const x of document.querySelectorAll('[data-asj-spot]'))x.removeAttribute('data-asj-spot');
  const t=document.querySelector(s.sel);
  if(t){t.setAttribute('data-asj-spot','');try{t.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}catch(e){}}
  let el=document.getElementById('asj-tour');
  if(!el){el=document.createElement('aside');el.id='asj-tour';el.className='asj-tour';el.setAttribute('aria-labelledby','asj-tour-h');el.setAttribute('aria-live','polite');document.body.appendChild(el);}
  const last=i===ASJ_TOUR.length-1;
  el.innerHTML=`<p class="eyebrow">A tour of the Assembly · ${i+1} of ${ASJ_TOUR.length}</p><h2 class="asj-tour-h" id="asj-tour-h">${esc(s.h)}</h2><p>${esc(s.x(n))}</p>
    <div class="row">${i?'<button type="button" class="btn ghost small-btn" data-asj="tour" data-v="-1">Back</button>':''}<button type="button" class="btn small-btn" id="asj-tour-next" data-asj="tour" data-v="${last?0:1}">${last?'Done':'Next'}</button>${last?'':'<button type="button" class="linkish small" data-asj="tour" data-v="0">Close the tour</button>'}</div>`;
  el.hidden=false;requestAnimationFrame(()=>{const b=document.getElementById('asj-tour-next');if(b)b.focus({preventScroll:true});});
}
/* leaving the Assembly ends the tour */
go=(f=>function(v){if(ASJ.tour&&v!=='assembly')asjTourEnd();return f.apply(this,arguments);})(go);
window.addEventListener('hashchange',()=>{setTimeout(()=>{if(ASJ.tour&&S.view!=='assembly')asjTourEnd();},0);});

/* ── where a guest stands, at the top of the Assembly ── */
function asjCerLink(n){return n&&n.asj?`<div class="row asj-again"><button type="button" class="linkish small" data-asj="cer">${n.asj.c?'Watch the ceremony again':'Enter the chamber: your letter of admission is waiting'}</button><button type="button" class="linkish small" data-asj="tour-go">A tour of the Assembly</button></div>`:'';}
function asjOnDesk(n,now){try{return syncInbox(n,now).inbox.some(x=>x&&x.id===ASJ_ID);}catch(e){return false;}}
function asjBox(now){
  const n=S.nation,a=asjAcct();if(!n||OBS||!a||a.reason)return '';
  const R=esc(REG.name),link='<button type="button" class="linkish small" data-act="acct-open">Link a sign-in</button>';
  if(a.kind!=='guest')return n.asj&&!n.asj.c?`<section class="asj-box"><p>${esc(n.name)} has answered the summons of the ${R} Assembly.</p>${asjCerLink(n)}</section>`:'';
  if(!n.asj){
    if(asjOnDesk(n,now))return `<section class="asj-box on"><p class="eyebrow">A summons</p><p><b>The ${R} Assembly has summoned ${esc(n.name)}.</b> The summons is on top of your desk: answer it to take your seat.</p><div class="row"><button type="button" class="btn" data-act="open" data-id="${ASJ_ID}">Open the summons</button></div></section>`;
    const left=Math.max(1,ASJ_MIN-decisions(n));
    return `<section class="asj-box"><p class="eyebrow">Guest Nation</p><p>Guest Nations read every debate here. After its sixth edict a nation is summoned to take its seat: <b>${left} ${left===1?'edict':'edicts'} to go</b>.</p><p class="hint">A linked sign-in gives a seat as well, and with it the right to stand for Delegate. ${link}</p></section>`;
  }
  if(!a.eligible){const t=+a.readyAt||0;
    return `<section class="asj-box"><p class="eyebrow">Your seat</p><p><b>${esc(n.name)} has answered the summons.</b> ${t>now?`Its seat opens on ${esc(fmtDate(t))}, ${esc(fmtTime(t))}, when the nation is a day old: <span data-live="asmclose" data-t="${t}">${esc(fmtWait(t-now))}</span> to go.`:'Its seat is being made ready, and opens in a moment.'}</p>${asjCerLink(n)}</section>`;}
  return `<section class="asj-box"><p class="eyebrow">Guest Nation</p><p>${esc(n.name)} votes, proposes and endorses like every member. The Delegate’s chair and its cabinet need a linked sign-in. ${link}</p>${asjCerLink(n)}</section>`;
}
function asjGuestReason(){return '';}
/* the requirement under a locked Assembly control, for a guest (accountActionHint) */
function asjActionHint(key,a){
  const n=S.nation,W={vote:'Voting',proposal:'Proposals',leadership:'Endorsing members'},w=W[key]||'Taking part';
  const box=t=>`<div class="hint account-access" id="account-${key}-requirement" data-account-action="${key}"><p>${esc(t)}</p><div class="row"><button type="button" class="linkish small" data-act="acct-open">Link a sign-in</button>${accountCompareButton()}</div></div>`;
  if(a.eligible)return key==='leadership'?box('A Guest Nation endorses like any member, but cannot stand for Delegate or hold a post in its cabinet. Link a sign-in to stand.'):'';
  if(!a.joined){
    if(n&&asjOnDesk(n,Date.now()))return box(w+' opens once you answer the Assembly’s summons: it is on top of your desk.');
    const left=n?Math.max(1,ASJ_MIN-decisions(n)):ASJ_MIN;
    return box(`${w} opens for a Guest Nation once it answers the Assembly’s summons, which comes after its sixth edict (${left} to go). A linked sign-in opens it as well.`);
  }
  const t=+a.readyAt||0;return box(w+(t>Date.now()?` opens on ${fmtDate(t)}, ${fmtTime(t)}, when your nation is a day old.`:' opens in a moment.'));
}
/* the What's next tasks in the Assembly, for a guest (tutAsmLock) */
function asjTutLock(n,w){
  if(!n||!n.asj){const left=Math.max(0,ASJ_MIN-decisions(n||{}));
    return left>0?`Guest Nations take their seat when the Assembly summons them, after the sixth edict: ${left} to go${w>0?`, and your nation must be a day old (${fmtDur(w)} to go)`:''}.`:'The Assembly’s summons is on your desk: answer it to take your seat.';}
  return w>0?`Opens when your nation is a day old: ${fmtDur(w)} to go.`:'';
}
const asjAssemblyView=VIEWS_EXT.assembly;
VIEWS_EXT.assembly=now=>{
  let h=asjAssemblyView(now);
  try{const b=asjBox(now||Date.now());if(b)h=h.includes('</header>')?h.replace('</header>','</header>'+b):b+h;}catch(e){}
  /* the tab the tour speaks of keeps its mark when the page is drawn again */
  if(ASJ.tour&&ASJ.spot&&h.includes(ASJ.spot))h=h.replace(ASJ.spot,ASJ.spot+' data-asj-spot');
  /* the first visit after the summons: the tour, once */
  try{const n=S.nation,a=asjAcct();if(n&&n.asj&&!n.asj.u&&!ASJ.tour&&!ASJ.auto&&!ASJ.cer&&!OBS&&a&&!a.reason){ASJ.auto=true;setTimeout(()=>{if(S.view==='assembly'&&!ASJ.tour&&!ASJ.cer&&S.nation&&S.nation.asj&&!S.nation.asj.u)asjTourStart();},700);}}catch(e){}
  return h;
};
document.addEventListener('click',e=>{
  const t=e.target&&e.target.closest?e.target:null;if(!t)return;
  /* linking from the ceremony: the account panel opens over the page, so the ceremony steps aside */
  if(ASJ.cer&&t.closest('#asj-cer [data-act="acct-open"]')){asjCerClose(true);return;}
  const b=t.closest('[data-asj]');if(!b)return;const a=b.dataset.asj;
  if(a==='cer'){e.preventDefault();asjCerOpen();}
  else if(a==='close'){e.preventDefault();asjCerClose();}
  else if(a==='seat'){e.preventDefault();asjCerClose(true);S.result=null;S.openIssue=null;asjTourStart();}
  else if(a==='tour-go'){e.preventDefault();asjTourStart();}
  else if(a==='tour'){e.preventDefault();const v=+b.dataset.v;if(!v){asjTourEnd();const tb=document.getElementById('asmx-tab-'+ASMX.tab);if(tb)tb.focus({preventScroll:true});}else{ASJ.tour=Math.max(1,Math.min(ASJ_TOUR.length,ASJ.tour+v));asjTourPaint();}}
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(ASJ.cer){e.preventDefault();asjCerClose();}
  else if(ASJ.tour){e.preventDefault();asjTourEnd();}
});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ASJ=()=>({ASJ,ASJ_ID,ASJ_MIN,ASJ_FROM,ASJ_ISSUES,ASJ_TOUR,asjText,asjWants,asjDue,asjBox,asjActionHint,asjTutLock,asjCerOpen,asjCerClose,asjCerHTML,asjTourStart,asjTourEnd});}catch(e){}

/* ───────── Bartholomew the snail: a story in three edicts for a new nation, three hours apart (6 December 2026) ─────────
   The owner asked (6 December 2026) for a fun story of three edicts in a new nation's first steps: the first once its
   first building is finished, each next one three hours after the one before. Each edict brings a small piece for the
   nation's looks and 3 land credits (9 in all), and the whole story a bronze achievement. A garden snail walks in
   through the door of the nation's first building, sets off for the parliament, takes a lift on the Finance Minister's
   car and falls asleep in the leader's own chair.
   Who gets it: a nation founded from SN_FROM on gets the story (snNew). A nation founded before then, or with no
   founding date on record, never sees it and has everything it brings already (snOld): the 9 land credits, the three
   pieces and the achievement, told once by a toast at its next save (n.snl.g).
   Delivery (snDue, a syncInbox wrapper inside the desk's memo, which sits after this section): the first edict once a
   building of the nation's own stands finished, dated when it finished (snFirst); each next one SN_GAP after the one
   before was answered, with the earlier ruling recalled (ch, prior). A veto puts the story off for SN_VETO, then the
   same edict comes back. Like a crisis, a story edict lands whatever the desk holds and takes none of its room (deskN),
   so a new nation's first edicts keep their pace. While the game is open, a toast tells of each one as it lands.
   n.snl, shared (every player counts the land, and visitors see the pieces): {s: the last edict answered, 1 to 3;
   t: when; o: the answers, a digit each ('-' for one not on record); b: the first building's key, as the story named
   it; g: 1, an older nation told of its gifts}. A commit hook keeps s up with the answers on record.
     1  e-snail, the Snail, an emblem for the flag, and 3 land credits
     2  c-snail, the Snail, a charge for the arms, and 3 land credits
     3  t-steady, the epithet "the Steady", and 3 land credits; the achievement Slow and Steady (bronze)
   The edicts (SN_ISSUES) are pushed after every other edict, at the very end of the script, so no number moves. */
const SN_N=3,SN_GAP=3*3600e3,SN_VETO=3*3600e3,SN_LC=3,SN_FROM=Date.UTC(2026,11,6,12),SN_ID=k=>'sn-snail-'+k;
const SN_UL={1:'e-snail',2:'c-snail',3:'t-steady'};
const SN_GIFT={1:'the Snail for your flag, an emblem, and 3 land credits',2:'the Snail for your coat of arms, a charge, and 3 land credits',
  3:'the epithet “the Steady”, and 3 land credits'};
const SN_NOTE={1:['Flag makers','New for your flag: the Snail, an emblem. Choose it in the Flag Studio.'],
  2:['College of Arms','New for your coat of arms: the Snail, a charge. Choose it in the Arms Studio.'],
  3:['Heralds','New for your name: the epithet “the Steady”. Choose it in Customise, under Epithet.']};
const SN_ISSUES=[
{id:'sn-snail-1',c:'nature',t:'The First Visitor',q:'Your new {BLD} in {CAP} had been open for four minutes when the first visitor came through the door: a garden snail, about the size of a plum, who crossed the floor, left by the back and set off down the high road. He is heading, with great purpose, for the parliament, three kilometres away. The children of {CAP} have named him Bartholomew. At fifty metres a day he will get there in about two months, and the morning news has already sent a camera crew to walk beside him.',o:[
 {t:'“Clear his path,” says Works Minister {WRK}. “Close one lane of the high road, sweep it and put up a sign: SNAIL CROSSING. A nation keeps its promises to its first visitor.”',e:{happy:2,weird:2,econ:-1,tax:1},fx:'one lane of the high road in {CAP} is closed for Bartholomew the snail, under a sign that says SNAIL CROSSING'},
 {t:'“Give him an escort,” says Interior Minister {INT}. “Two officers on foot, walking very slowly, one in front and one behind. If anything happens to that snail on our watch, we will never hear the end of it.”',e:{safety:2,weird:2,happy:1,tax:1},fx:'two police officers walk very slowly in front of and behind Bartholomew the snail, and are the best-rested officers in the force'},
 {t:'“Leave him be,” says the naturalist Dr. Philippa Thrimble-Coates. “A snail knows where he is going. The surest way to stop him getting there is to help.”',e:{env:2,civil:1,weird:1},fx:'Bartholomew the snail is left to make his own way, watched by the whole nation and, through binoculars, by Dr. Philippa Thrimble-Coates'}]},
{id:'sn-snail-2',c:'culture',t:'Bartholomew Takes a Lift',q:'Bartholomew has covered forty-one metres since he left the {BLD}, and {CAP} has stopped to watch. He is live in a corner of every television screen, every café has a chalkboard with his distance on it, and sixty thousand people have bet on the day he arrives. This morning he climbed onto the back bumper of Finance Minister {FIN}’s car at a red light and was driven 1.4 kilometres before anyone noticed. Half the nation calls it cheating. The other half calls it initiative.',o:[
 {t:'“Put him back where he got on,” says the bookmaker Ignatius Pellingham-Vose, who stands to lose a great deal of money. “Rules are rules, and the first rule of a snail race is: no cars.”',e:{equal:2,civil:1,wealth:-1,weird:1},fx:'Bartholomew the snail was carried back 1.4 kilometres to the red light where he got on, and set off again without complaint'},
 {t:'“He saw a chance and he took it,” says Finance Minister {FIN}, who is rather proud. “That is the spirit of this nation. My car stops at that light every morning, if he needs it.”',e:{econ:2,weird:2,happy:1,corrupt:1},fx:'the Finance Minister’s car waits at the red light on the high road every morning, in case Bartholomew the snail would like a lift'},
 {t:'“Sell it,” says Culture Minister {CUL}. “Snail scarves, snail biscuits, snail postcards. Our first national hero travels at fifty metres a day: the merchandise can keep up.”',e:{tour:2,wealth:2,culture:1,weird:2},fx:'Bartholomew scarves, Bartholomew biscuits and Bartholomew postcards are sold all over {CAP}, and the biscuits are very slow to go stale'}]},
{id:'sn-snail-3',c:'gov',t:'A Snail in the Chair',q:'Six days after he left the {BLD}, helped at the end by a pigeon, a tram and a very kind child, Bartholomew reached the parliament of {N}. He went up the steps, under the door of the cabinet room, across the table and onto the seat of the {L}’s own chair, where he has now been asleep for nineteen hours. The cabinet has met standing up. The constitution says nothing about a snail in the chair, and the opposition says that, on balance, he has done less harm than most.',o:[
 {t:'“Let him stay,” says the Speaker of the House, Hyacinth Ormerod-Bayne. “Make him Honorary Speaker. Debates will be slower, and that is no bad thing.”',e:{civil:2,happy:2,weird:3,pol:1},fx:'Bartholomew the snail is Honorary Speaker of the parliament, and debates take twice as long and are half as rude'},
 {t:'“A national hero needs a home,” says Works Minister {WRK}. “A garden of his own in front of the parliament: lettuces, a little fountain and a sign asking visitors to walk slowly.”',e:{env:2,tour:2,happy:1,culture:1},fx:'Bartholomew the snail has a garden of his own in front of the parliament, with lettuces, a fountain and a sign that asks visitors to walk slowly'},
 {t:'“Take him home,” says Tansy Oakridge-Bellamy, aged eight, who carried him the last hundred metres. “He came all this way to see the {L}, and he has. Now he wants his lettuce.”',e:{equal:2,happy:2,weird:1},fx:'Bartholomew the snail went home to the {BLD} on a velvet cushion, carried by Tansy Oakridge-Bellamy, aged eight'}]}];

/* ── the state of the story: n.snl, and the answers on record ── */
const snStep=id=>{const m=/^sn-snail-(\d)$/.exec(String(id||''));return m&&+m[1]>=1&&+m[1]<=SN_N?+m[1]:0;};
function snOf(n){const g=n&&n.snl;return g&&typeof g==='object'&&!Array.isArray(g)?g:null;}
function snS(n){const g=snOf(n);return g&&Number.isInteger(g.s)?clamp(g.s,0,SN_N):0;}
/* a nation founded since the story began gets it; one from before (or with no founding date on record) has its gifts */
/* the browser suites switch him off (EDICTUM_NO_SNAIL, test/lib.mjs, as the desk and crises are): an edict, a redraw and a
   toast landing as a test nation's first building finishes took a typed price and a dialog's focus from tests (CI 6 Dec) */
function snOff(){return typeof window!=='undefined'&&!!window.EDICTUM_NO_SNAIL;}
function snNew(n){return !snOff()&&!!n&&!n.npc&&+n.founded>=SN_FROM;}
function snOld(n){return !snOff()&&!!n&&!n.npc&&!(+n.founded>=SN_FROM);}
/* how much of the story counts for the gifts: all of it for an older nation */
function snGot(n){return !n||n.npc?0:snOld(n)?SN_N:snS(n);}
/* the furthest edict of the story answered: n.snl, or an answer on record past it */
function snProg(n){
  const g=snOf(n);let s=snS(n),t=g&&Number.isFinite(+g.t)?+g.t:0;
  for(const a of (n&&Array.isArray(n.answered)?n.answered:[])){const k=a&&a.o>=0?snStep(a.id):0;if(k>s||(k===s&&k&&+a.t>t)){s=k;t=+a.t||0;}}
  return {s,t};
}
function snLand(n){return SN_LC*snGot(n);}
/* the nation's first building finished by `now`: the earliest in a city of its own (not one taken in a war) */
function snFirst(n,now){
  let best=null;
  for(const c of (n&&Array.isArray(n.cities)?n.cities:[]))if(c&&!c.cq)for(const b of Array.isArray(c.b)?c.b:[]){
    if(!b||!Object.hasOwn(BUILDINGS,b.k)||!(+b.d>0)||+b.d>now)continue;if(!best||+b.d<best.d)best={k:b.k,d:+b.d};}
  return best;
}
/* the building the story names: the one it named, else the first finished, else the first begun */
function snBld(n){
  const g=snOf(n);if(g&&typeof g.b==='string'&&Object.hasOwn(BUILDINGS,g.b))return g.b;
  const f=snFirst(n,Infinity);return f?f.k:'farm';
}
NORM_HOOKS.push((n,d)=>{
  delete n.snl;const g=d&&d.snl;if(!g||typeof g!=='object'||Array.isArray(g))return;
  const v={},s=Number.isInteger(g.s)?clamp(g.s,0,SN_N):0;
  if(s){v.s=s;v.t=Number.isFinite(+g.t)&&+g.t>0?+g.t:0;if(typeof g.o==='string'&&/^[0-9-]{1,3}$/.test(g.o))v.o=g.o.slice(0,s);}
  if(typeof g.b==='string'&&Object.hasOwn(BUILDINGS,g.b))v.b=g.b;
  if(g.g===1)v.g=1;
  if(Object.keys(v).length)n.snl=v;
});
/* the answers on record never run ahead of n.snl (an answer that reached them by another road than answer()) */
COMMIT_HOOKS.push(n=>{
  if(!n||n.npc||!n.name)return [];const p=snProg(n);if(p.s<=snS(n))return [];
  n.snl=Object.assign({},snOf(n)||{},{s:p.s,t:p.t});return [];
});
/* a nation from before the story: told once, at its next save, of what Bartholomew left it */
COMMIT_HOOKS.push(n=>{
  if(!n||n.npc||!n.name||!snOld(n))return [];const g=snOf(n);if(g&&g.g===1)return [];
  n.snl=Object.assign({},g||{},{g:1});
  return [{k:'sn',m:`Bartholomew the snail has come through ${n.name} on his way to a parliament, and left a gift for every nation that was here before him: ${SN_N*SN_LC} land credits, the Snail for your flag and your coat of arms, the epithet “the Steady” and the achievement Slow and Steady.`,go:{v:'customise',l:'Open Customise'}}];
});

/* ── delivery: straight onto the desk, taking none of its room ── */
function snDue(n,now){
  if(OBS||!snNew(n)||!n.name||!Array.isArray(n.inbox))return null;
  const p=snProg(n);if(p.s>=SN_N)return null;
  const k=p.s+1,id=SN_ID(k);if(!ISSUE_BY_ID[id]||n.inbox.some(x=>x&&x.id===id))return null;
  let at;
  if(k===1){const f=snFirst(n,now);if(!f)return null;at=f.d;}else at=p.t+SN_GAP;
  for(const a of Array.isArray(n.answered)?n.answered:[])if(a&&a.id===id&&a.o<0)at=Math.max(at,(+a.t||0)+SN_VETO);
  if(at>now)return null;
  const e={id,at};
  if(k>1){
    let a0=null;for(const a of Array.isArray(n.answered)?n.answered:[])if(a&&a.id===SN_ID(p.s)&&a.o>=0&&(!a0||+a.t>+a0.t))a0=a;
    e.ch=1;if(a0){let title='';try{title=fill(ISSUE_BY_ID[a0.id].t,n);}catch(err){}const pr=edictPriorNorm({id:a0.id,t:+a0.t,title,fx:String(a0.fx||'')});if(pr)e.prior=pr;}
  }
  return e;
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=null;
  try{if(m&&Array.isArray(m.inbox)&&!(typeof awayOn==='function'&&awayOn(m,now)))due=snDue(m,now);}catch(e){console.warn('snail',e);}
  if(!due)return m;const out=clone(m);out.inbox.push(due);
  /* the first edict names the building it came from, and the story keeps that name */
  if(due.id===SN_ID(1)){const g=snOf(out),b=snFirst(out,now);if(b&&!(g&&g.b))out.snl=Object.assign({},g||{},{b:b.k});}
  return out;
})(syncInbox);
/* like a crisis, a story edict takes none of the desk's room */
deskN=(f=>function(list){let k=f.apply(this,arguments);for(const x of list||[])if(x&&!x.cr&&snStep(x.id))k--;return Math.max(0,k);})(deskN);
/* the desk's count line names him: the plain view counts every entry beyond the desk as a crisis, so "2 of 5 on your
   desk, and a crisis" while Bartholomew waits becomes "2 of 5 on your desk, and Bartholomew the snail" */
issuesView=(f=>function(v){
  const h=f.apply(this,arguments);
  try{const ib=v&&Array.isArray(v.inbox)?v.inbox:[],sn=ib.filter(x=>x&&!x.cr&&snStep(x.id)).length;if(!sn)return h;
    const ex=ib.length-deskN(ib),cr=ex-sn,was=ex===1?', and a crisis':', and '+ex+' crises';
    return h.replace(was+'</span>',(cr>0?', '+(cr===1?'a crisis':cr+' crises')+' and':', and')+' Bartholomew the snail</span>');
  }catch(e){return h;}
})(issuesView);
/* {BLD}: the nation's first building, by name */
fill=(f=>function(t,n,x){
  if(typeof t==='string'&&n&&t.indexOf('{BLD}')>=0){const B=BUILDINGS[snBld(n)];t=t.split('{BLD}').join(B&&B.n?B.n:'workshop');}
  return f.call(this,t,n,x);
})(fill);

/* ── an answer: the story moves on, and says what came with it ── */
geoAfter=(f=>function(n,opt,ent,now){
  const notes=f.apply(this,arguments)||[];const k=snStep(ent&&ent.id);
  if(!k||!n||n.npc||k<=snS(n))return notes;
  const is=ISSUE_BY_ID[ent.id],o=is?is.o.indexOf(opt):-1,g=snOf(n)||{},was=typeof g.o==='string'?g.o:'';
  n.snl=Object.assign({},g,{s:k,t:now,o:(was.slice(0,k-1)+'-'.repeat(Math.max(0,k-1-was.length))+(o>=0&&o<10?String(o):'-')).slice(0,SN_N)});
  if(!n.snl.b)n.snl.b=snBld(n);
  notes.push(SN_NOTE[k].slice());
  notes.push(['Land office',k<SN_N?`${SN_LC} land credits to spend on the map.`:`${SN_LC} land credits to spend on the map: ${SN_N*SN_LC} from Bartholomew in all.`]);
  notes.push(k<SN_N?['To be continued','Bartholomew is not there yet. His next edict reaches your desk in about 3 hours.']:['The end','That was the story of Bartholomew the snail, who got there in the end.']);
  return notes;
})(geoAfter);

/* ── on the desk: a badge, the gift before the answer, and what a veto does ── */
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.snl?`<span class="edict-sn">Bartholomew · ${is.snl} of ${SN_N}</span>`:'');})(edictTopicBadge);
/* what each edict brings, as it looks: the player's own flag with the Snail, the charge, the name with its epithet */
function snGiftPic(n,k){
  try{
    if(k===1)return flagSVG(Object.assign({},(n&&n.flag)||{},{e:'e-snail'}),'Your flag, with the Snail');
    if(k===2)return `<svg viewBox="0 0 100 100" role="img" aria-label="The Snail, a charge for the arms">${czCharge('snail','#c9a227','#3b2f12',0)}</svg>`;
    if(k===3)return `<span class="cz-tt">${esc((n&&n.name)||'')} <i>the Steady</i></span>`;
  }catch(e){console.warn('snail',e);}
  return '';
}
edictRecap=(f=>function(n,x,full){
  const h=f.apply(this,arguments),k=snStep(x&&x.id);if(!k||!full)return h;
  return h+`<div class="sn-gift" role="note"><div class="sn-gift-pic${k===3?' is-tt':k===2?' is-ch':''}">${snGiftPic(n,k)}</div><p><span class="sn-gift-k">A gift from Bartholomew</span>${esc(`Whatever you decide, this edict brings ${SN_GIFT[k]}.${k<SN_N?' His next edict comes about 3 hours after you answer.':''}`)}</p></div>`;
})(edictRecap);
cvDismissHint=(f=>function(id){return snStep(id)?'A veto sends Bartholomew off for three hours. Then he is back, with the same matter.':f.apply(this,arguments);})(cvDismissHint);
/* the result page: the gift, a way to see it where it is chosen, and when the story goes on */
resultView=(f=>function(){
  const h=f.apply(this,arguments),r=S.result,k=snStep(r&&r.id),n=S.nation;
  if(!k||!n||typeof h!=='string'||!r||r.o<0)return h;
  const at=(+r.t||Date.now())+SN_GAP,see={1:'See it in the Flag Studio',2:'See it in the Arms Studio',3:'See it in Customise'}[k];
  const when=k<SN_N?`His next edict reaches your desk at ${fmtTime(at)}${dayTail(at,Date.now())}.`:'That was the last of his story, and the achievement Slow and Steady is yours.';
  const card=`<div class="sn-gift sn-got"><div class="sn-gift-pic${k===3?' is-tt':k===2?' is-ch':''}">${snGiftPic(n,k)}</div><div class="sn-gift-b"><p><span class="sn-gift-k">${k<SN_N?`A gift from Bartholomew, ${k} of ${SN_N}`:'The last gift from Bartholomew'}</span>${esc(cap1(SN_GIFT[k])+'. '+when)}</p><div class="row"><button type="button" class="btn ghost small" data-sn="see" data-id="${SN_UL[k]}">${see}</button></div></div></div>`;
  const i=h.indexOf('<p class="result-fx">'),j=i>=0?h.indexOf('</p>',i):-1;
  return j>=0?h.slice(0,j+4)+card+h.slice(j+4):h;
})(resultView);
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest?e.target.closest('[data-sn="see"]'):null;if(!b||!S.nation||OBS)return;
  const id=b.dataset.id;if(!Object.values(SN_UL).includes(id))return;e.preventDefault();
  try{if(typeof unlockShow==='function'&&unlockShow(id))return;}catch(err){console.warn('snail',err);}
  if(id==='e-snail'&&typeof fsOpen==='function')fsOpen();else if(id==='c-snail'&&typeof asOpen==='function')asOpen();else go('customise');
});

/* ── land ── */
landEarned=(f=>function(n){return f.apply(this,arguments)+snLand(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+snLand(n);})(earnedAt);

/* ── what the story gives for the flag, the arms and the name (src 'edict'; the story's own progress holds them, or
   the nation's age) ── */
Object.assign(UNLOCKS,{'e-snail':{k:'emblem',n:'Snail',src:'edict',ed:SN_ID(1),snl:1},'c-snail':{k:'charge',n:'Snail',src:'edict',ed:SN_ID(2),snl:2},
  't-steady':{k:'title',n:'the Steady',src:'edict',ed:SN_ID(3),snl:3}});
UNLOCK_SOURCES.push({earned:n=>{const s=snGot(n),o=[];for(let k=1;k<=s;k++)o.push(SN_UL[k]);return o;},how:()=>''});
unlockHow=(f=>function(id){const u=UNLOCKS[id];if(u&&u.snl){const is=ISSUE_BY_ID[SN_ID(u.snl)];
  return `Comes with “${is?is.t:'Bartholomew'}”, edict ${u.snl} of ${SN_N} in the story of Bartholomew the snail, whatever you decide. Nations founded before 6 December 2026 have it already.`;}
  return f.apply(this,arguments);})(unlockHow);
achDef('found','sn-steady','b','Slow and Steady','See Bartholomew the snail all the way to the parliament: answer all three of his edicts.',1,x=>snGot(x&&x.n)>=SN_N?1:0,{fm:'bool'});

/* ── the Snail: a garden snail facing left, his shell a spiral; a charge for the arms and, through czEmblemSVG, an
   emblem for the flag ── */
const SN_SPIRAL='M60,46A3,3 0 0 1 66,46A6,6 0 0 1 54,46A9,9 0 0 1 72,46A12,12 0 0 1 48,46A15,15 0 0 1 78,46A18,18 0 0 1 42,46';
czCharge=(f=>function(k,c,d,flat){
  if(k!=='snail')return f.apply(this,arguments);
  return czSil([['M12,80Q11,62 24,58Q34,56 37,66H84Q95,70 94,80Z',0],[czCirc(60,45,25),0],['M22,60L16,40',3.2],['M29,59L30,37',3.2],[czCirc(16,39,3.4),0],[czCirc(30,36,3.4),0]],c,d,flat)
    +`<path d="${SN_SPIRAL}" fill="none" stroke="${d}" stroke-width="1.6" stroke-linecap="round"/><circle cx="24" cy="66" r="1.6" fill="${d}"/>`
    +`<path d="M38,74H84" fill="none" stroke="${d}" stroke-width="1.1" stroke-linecap="round" opacity=".6"/>`;
})(czCharge);
CZ_CHB.snail='a snail';
EMBLEMS['e-snail']='Snail';if(!CZ_EMBS.includes('e-snail'))CZ_EMBS.push('e-snail');FG_EU.add('e-snail');
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-snail')return f.apply(this,arguments);
  const s=r/40;return `<g transform="translate(${(x-53*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge('snail',col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.SN=()=>({SN_ISSUES,SN_N,SN_GAP,SN_VETO,SN_LC,SN_FROM,SN_UL,snDue,snS,snProg,snGot,snLand,snFirst,snBld,snNew,snOld});}catch(e){}

/* ───────── The Bigger Hammer: a story in five edicts, once a nation has decided 30, three hours apart (6 December 2026) ─────────
   The owner asked (6 December 2026) for another story, five edicts long, on the old rule that when a hammer does not
   break something the first time, you get a bigger hammer: the first edict once a nation has decided 30 edicts, each next
   one three hours after the one before. A stone the size of a garden shed sits where the new road out of the capital is
   meant to go. Foreman Gideon Thackeray-Plumb hits it with his hammer, then a sledgehammer, the blacksmiths' Great Hammer,
   the shipyard's steam hammer and at last the biggest hammer in the world, which splits it like a walnut: inside is a
   fossil snail. Each edict brings a small piece for the nation's looks and 3 land credits (15 in all), and the whole story
   a bronze achievement, as Bartholomew's does (his section is just above).
   Who gets it: every player's nation, whenever it was founded, once it has decided BH_AT edicts (bhCount: the decisions
   on record, a veto not counted); a nation already past that hears from the foreman at its next visit. The browser suites
   switch it off with Bartholomew (bhOff, EDICTUM_NO_SNAIL, test/lib.mjs).
   Delivery (bhDue, a syncInbox wrapper inside the desk's memo, which sits after this section): the first edict as the count
   reaches BH_AT; each next one BH_GAP after the one before was answered, with the earlier ruling recalled (ch, prior). A
   veto puts the story off for BH_VETO, then the same edict comes back. Like a crisis, a story edict lands whatever the desk
   holds and takes none of its room (deskN). While the game is open, a toast tells of each one as it lands (further up,
   above Bartholomew's).
   n.bhr, shared (every player counts the land, and visitors see the pieces): {s: the last edict answered, 1 to 5; t: when;
   o: the answers, a digit each ('-' for one not on record)}. A commit hook keeps s up with the answers on record.
     1  e-sledge, Crossed Sledgehammers, an emblem for the flag, and 3 land credits
     2  c-maul, the Great Hammer, a charge for the arms, and 3 land credits
     3  s-harder, the stamp Again, Harder, for enacted edicts, and 3 land credits
     4  t-hammer, the epithet "the Hammer", and 3 land credits
     5  pn-maul, the Biggest Hammer, beside the capital on the map, and 3 land credits; the achievement A Bigger Hammer (bronze)
   The edicts (BH_ISSUES) are pushed after every other edict, at the very end of the script, so no number moves. */
const BH_N=5,BH_AT=30,BH_GAP=3*3600e3,BH_VETO=3*3600e3,BH_LC=3,BH_ID=k=>'bh-hammer-'+k;
const BH_UL={1:'e-sledge',2:'c-maul',3:'s-harder',4:'t-hammer',5:'pn-maul'};
const BH_GIFT={1:'Crossed Sledgehammers for your flag, an emblem, and 3 land credits',2:'the Great Hammer for your coat of arms, a charge, and 3 land credits',
  3:'the stamp “Again, Harder” for your enacted edicts, and 3 land credits',4:'the epithet “the Hammer”, and 3 land credits',
  5:'the Biggest Hammer beside your capital on the map, and 3 land credits'};
const BH_NOTE={1:['Flag makers','New for your flag: Crossed Sledgehammers, an emblem. Choose it in the Flag Studio.'],
  2:['College of Arms','New for your coat of arms: the Great Hammer, a charge. Choose it in the Arms Studio.'],
  3:['Stamp office','New for your edicts: the stamp “Again, Harder”. Choose it in Customise, under Decrees.'],
  4:['Heralds','New for your name: the epithet “the Hammer”. Choose it in Customise, under Epithet.'],
  5:['Mapmakers','New for the map: the Biggest Hammer, beside your capital. Choose it in Customise, under Map.']};
const BH_ISSUES=[
{id:'bh-hammer-1',c:'econ',t:'A Stone in the Road',q:'The gangs laying the new road out of {CAP} have met a stone. It is grey, round, about the size of a garden shed, and it sits exactly where the road is meant to go. Foreman Gideon Thackeray-Plumb gave it one good swing with his hammer. The hammer bounced, the foreman sat down, and the stone did not notice. This morning his plan reached the Works Ministry on a postcard. It reads, in full: GET A BIGGER HAMMER.',o:[
 {t:'“Get him a bigger hammer,” says Works Minister {WRK}. “The biggest sledgehammer in the ironmonger’s window. A road goes in a straight line, or it is not a road.”',e:{econ:1,weird:2,tax:1},fx:'Foreman Gideon Thackeray-Plumb has been sent the biggest sledgehammer in the ironmonger’s window, and has been seen practising on a melon'},
 {t:'“Bend the road round it,” says the town planner Marguerite Ashby-Fothergill. “Forty metres of gentle curve and nobody has to hit anything. Drivers like a bend. It keeps them awake.”',e:{env:2,civil:1,econ:-1},fx:'the new road out of {CAP} is drawn with a gentle bend round the stone, though Foreman Gideon Thackeray-Plumb has bought a sledgehammer anyway, with his own money'},
 {t:'“Leave the stone alone,” says the geologist Dr. Rosalind Quarrington-Hale. “It has sat there for ten thousand years. It is older than the road, older than {CAP} and, if you will forgive me, older than the government.”',e:{env:2,edu:1,culture:1,weird:1},fx:'a little fence stands round the stone in the road under a sign that says PLEASE DO NOT HIT THE STONE, which Foreman Gideon Thackeray-Plumb reads every morning, very slowly'}]},
{id:'bh-hammer-2',c:'weird',t:'A Bigger Hammer',q:'At dawn on Tuesday, before anyone could stop him, Foreman Gideon Thackeray-Plumb took a nine-kilogram sledgehammer to the stone in the road outside {CAP}. It rang like a church bell. The head of the sledgehammer flew eleven metres into a cabbage field, and the stone now has a small white scratch, which its admirers (it has admirers now) say was there before. The foreman’s second postcard has the same plan, only bigger: the blacksmiths of {CAP} will forge a Great Hammer two metres long, with a head the size of a beer barrel, for four strong people to swing.',o:[
 {t:'“Forge it,” says Finance Minister {FIN}, signing the cheque with a heavy hand. “If we are going to hit a stone with public money, we may as well hit it properly.”',e:{econ:-1,weird:2,culture:1,tax:1},fx:'the blacksmiths of {CAP} have forged a Great Hammer two metres long, and it took six of them to carry it out of the forge'},
 {t:'“Make a fair of it,” says Culture Minister {CUL}. “A coin a swing, anyone in {N} may try, and the takings go to the hospitals. Somebody might get lucky. Nobody will, but somebody might.”',e:{happy:2,health:1,culture:1,weird:1},fx:'anyone in {N} may swing the Great Hammer at the stone in the road for a coin, and the hospitals have never had so much money or so many sprained wrists'},
 {t:'“Four people is three too many,” says the champion weightlifter Bronwen Tregarthen-Moss, who once lifted a carthorse to see if she could. “Give me the hammer. I will swing it on my own.”',e:{happy:1,equal:1,weird:2,safety:-1},fx:'champion weightlifter Bronwen Tregarthen-Moss swings the Great Hammer at the stone in the road on her own, twice a day, to loud applause and no effect'}]},
{id:'bh-hammer-3',c:'tech',t:'An Even Bigger Hammer',q:'The Great Hammer has struck the stone in the road four hundred and twelve times. The stone has a second scratch, slightly longer than the first, and a name: the children of {CAP} call it Old Stubborn. The Great Hammer has a crack down its handle and has retired to a museum. The foreman, who no longer sleeps, has sent a third postcard, stamped AGAIN, HARDER in red ink. The shipyard has a steam hammer as tall as a house, which forges anchor chains and has never once been told no. It can reach Old Stubborn on a railway wagon, if the government will pay for the coal.',o:[
 {t:'“Bring the steam hammer,” says Works Minister {WRK}. “Coal is cheap, this has gone on long enough and I would like my road.”',e:{econ:-1,weird:2,env:-1,sci:1},fx:'the shipyard’s steam hammer stands over Old Stubborn on a railway wagon, hissing'},
 {t:'“Sell tickets,” says the impresario Lucius Partridge-Whelan. “Grandstands on both sides of the road, a brass band, hot chestnuts. The whole nation wants to see this, and the whole nation can pay.”',e:{tour:2,wealth:2,happy:1,weird:1},fx:'grandstands, a brass band and a chestnut stall surround Old Stubborn, and every seat for the steam hammer is sold'},
 {t:'“Clear the street first,” says Health Minister {HEA}. “Something is going to break today. I would rather it were not a citizen.”',e:{safety:2,health:1,civil:1,weird:1},fx:'every house within half a kilometre of Old Stubborn was emptied for the day of the steam hammer, and its people given a picnic in the park'}]},
{id:'bh-hammer-4',c:'gov',t:'The Biggest Hammer in the World',q:'The steam hammer came down on Old Stubborn at two minutes past eleven on Thursday with the force of forty locomotives. Windows rattled in {CAP}. A seismograph in the next region drew a short, worried line. When the steam cleared, the steam hammer had cracked in three places, the railway wagon had sunk to its axles, and Old Stubborn had rolled two metres downhill and stopped in the exact middle of the road. Foreman Thackeray-Plumb’s fourth postcard proposes the biggest hammer ever made: forty tonnes of iron on a handle of three pine trees, hung from a frame as tall as the parliament, with a cord for the {L} to pull.',o:[
 {t:'“Build it,” says Defence Minister {DEF}. “The army has the cranes, the iron and the patience. Let it never be said that {N} lost a fight to a rock.”',e:{econ:-2,weird:3,pol:1,safety:1},fx:'army engineers are building the biggest hammer in the world beside Old Stubborn, and its frame can be seen from the next valley'},
 {t:'“Pay for it by subscription,” says Finance Minister {FIN}. “Every citizen who gives a coin has their name stamped on the head of the hammer. Small letters. It is a large head.”',e:{equal:2,happy:2,wealth:-1,weird:2},fx:'nine hundred thousand names are stamped in small letters on the head of the biggest hammer in the world, every one of them a citizen who gave a coin'},
 {t:'“Borrow the neighbours’ hammers,” says Foreign Minister {FOR}. “Every nation has a big hammer in a shed somewhere. Weld them together and we will have a very big hammer and a great many friends.”',e:{econ:1,civil:1,happy:1,weird:2},fx:'hammers lent by every neighbouring nation have been welded into the biggest hammer in the world, which has six handles and a great many friends'}]},
{id:'bh-hammer-5',c:'culture',t:'The Last Swing',q:'Thirty thousand people stood in the fields outside {CAP} at noon on Sunday. Foreman Gideon Thackeray-Plumb, in his best coat, handed the {L} the cord. The biggest hammer in the world swung down from its frame, and Old Stubborn split clean in two, like a walnut. Curled in the very middle of the stone was a fossil snail as big as a cartwheel, a hundred million years old. The crowd went quiet. The foreman took off his cap. Then a child at the front asked what everyone was thinking: what now?',o:[
 {t:'“Leave the hammer where it stands,” says Culture Minister {CUL}. “Put a plaque on it: IF IT DOES NOT BREAK THE FIRST TIME, GET A BIGGER HAMMER. Every child in {N} should read it once.”',e:{culture:2,tour:2,edu:1,weird:2},fx:'the biggest hammer in the world stands by the road out of {CAP} under a plaque that reads IF IT DOES NOT BREAK THE FIRST TIME, GET A BIGGER HAMMER'},
 {t:'“Give the snail a museum,” says the geologist Dr. Rosalind Quarrington-Hale, who has not stopped smiling since noon. “The stone was never in the way. It was keeping something safe.”',e:{sci:2,edu:2,culture:1,tour:1},fx:'the fossil snail from Old Stubborn has a museum of its own in {CAP}, where the queue moves, fittingly, very slowly'},
 {t:'“Finish the road,” says Foreman Gideon Thackeray-Plumb, putting his cap back on. “Straight through the middle, where it was always going to go. And then I should like a holiday somewhere with no rocks.”',e:{econ:2,happy:1,weird:1},fx:'the new road out of {CAP} runs dead straight between the two halves of Old Stubborn, and Foreman Gideon Thackeray-Plumb is on a long holiday somewhere with no rocks'}]}];

/* ── the state of the story: n.bhr, and the answers on record ── */
const bhStep=id=>{const m=/^bh-hammer-(\d)$/.exec(String(id||''));return m&&+m[1]>=1&&+m[1]<=BH_N?+m[1]:0;};
function bhOf(n){const g=n&&n.bhr;return g&&typeof g==='object'&&!Array.isArray(g)?g:null;}
function bhS(n){const g=bhOf(n);return g&&Number.isInteger(g.s)?clamp(g.s,0,BH_N):0;}
/* the browser suites switch it off with Bartholomew (EDICTUM_NO_SNAIL, test/lib.mjs): an edict and a toast landing as a
   test nation reaches its thirtieth decision would take a dialog's focus from the test, as his did (CI 6 Dec) */
function bhOff(){return typeof window!=='undefined'&&!!window.EDICTUM_NO_SNAIL;}
function bhOn(n){return !bhOff()&&!!n&&!n.npc&&!!n.name;}
/* the edicts a nation has decided: the decisions tally, or the decisions on record (a veto is not a decision) */
function bhCount(n){return n?Math.max(tallyOf(n,'iss'),decisions(n)):0;}
/* the furthest edict of the story answered: n.bhr, or an answer on record past it */
function bhProg(n){
  const g=bhOf(n);let s=bhS(n),t=g&&Number.isFinite(+g.t)?+g.t:0;
  for(const a of (n&&Array.isArray(n.answered)?n.answered:[])){const k=a&&a.o>=0?bhStep(a.id):0;if(k>s||(k===s&&k&&+a.t>t)){s=k;t=+a.t||0;}}
  return {s,t};
}
/* the land the story has given: 3 an edict answered */
function bhLand(n){return !n||n.npc?0:BH_LC*bhS(n);}
NORM_HOOKS.push((n,d)=>{
  delete n.bhr;const g=d&&d.bhr;if(!g||typeof g!=='object'||Array.isArray(g))return;
  const s=Number.isInteger(g.s)?clamp(g.s,0,BH_N):0;if(!s)return;
  const v={s,t:Number.isFinite(+g.t)&&+g.t>0?+g.t:0};if(typeof g.o==='string'&&/^[0-9-]{1,5}$/.test(g.o))v.o=g.o.slice(0,s);
  n.bhr=v;
});
/* the answers on record never run ahead of n.bhr (an answer that reached them by another road than answer()) */
COMMIT_HOOKS.push(n=>{
  if(!n||n.npc||!n.name)return [];const p=bhProg(n);if(p.s<=bhS(n))return [];
  n.bhr=Object.assign({},bhOf(n)||{},{s:p.s,t:p.t});return [];
});

/* ── delivery: straight onto the desk, taking none of its room ── */
function bhDue(n,now){
  if(OBS||!bhOn(n)||!Array.isArray(n.inbox))return null;
  const p=bhProg(n);if(p.s>=BH_N)return null;
  const k=p.s+1,id=BH_ID(k);if(!ISSUE_BY_ID[id]||n.inbox.some(x=>x&&x.id===id))return null;
  let at;
  if(k===1){if(bhCount(n)<BH_AT)return null;at=now;}else at=p.t+BH_GAP;
  for(const a of Array.isArray(n.answered)?n.answered:[])if(a&&a.id===id&&a.o<0)at=Math.max(at,(+a.t||0)+BH_VETO);
  if(at>now)return null;
  const e={id,at};
  if(k>1){
    let a0=null;for(const a of Array.isArray(n.answered)?n.answered:[])if(a&&a.id===BH_ID(p.s)&&a.o>=0&&(!a0||+a.t>+a0.t))a0=a;
    e.ch=1;if(a0){let title='';try{title=fill(ISSUE_BY_ID[a0.id].t,n);}catch(err){}const pr=edictPriorNorm({id:a0.id,t:+a0.t,title,fx:String(a0.fx||'')});if(pr)e.prior=pr;}
  }
  return e;
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=null;
  try{if(m&&Array.isArray(m.inbox)&&!(typeof awayOn==='function'&&awayOn(m,now)))due=bhDue(m,now);}catch(e){console.warn('hammer',e);}
  if(!due)return m;const out=clone(m);out.inbox.push(due);return out;
})(syncInbox);
/* like a crisis, a story edict takes none of the desk's room */
deskN=(f=>function(list){let k=f.apply(this,arguments);for(const x of list||[])if(x&&!x.cr&&bhStep(x.id))k--;return Math.max(0,k);})(deskN);
/* the desk's count line names it: the plain view counts every entry beyond the desk as a crisis, and Bartholomew's
   wrapper (inside this one) names him; this one writes the whole tail again, with the crises, him and the hammer */
issuesView=(f=>function(v){
  const h=f.apply(this,arguments);
  try{const ib=v&&Array.isArray(v.inbox)?v.inbox:[],bh=ib.filter(x=>x&&!x.cr&&bhStep(x.id)).length;if(!bh)return h;
    const sn=typeof snStep==='function'?ib.filter(x=>x&&!x.cr&&snStep(x.id)).length:0,ex=ib.length-deskN(ib),cr=ex-sn-bh;
    const crW=c=>c===1?'a crisis':c+' crises';
    const was=sn?(ex-sn>0?', '+crW(ex-sn)+' and':', and')+' Bartholomew the snail</span>':', and '+crW(ex)+'</span>';
    const parts=[];if(cr>0)parts.push(crW(cr));if(sn)parts.push('Bartholomew the snail');parts.push('the Bigger Hammer');
    const tail=parts.length===1?', and '+parts[0]:', '+parts.slice(0,-1).join(', ')+' and '+parts[parts.length-1];
    return h.replace(was,tail+'</span>');
  }catch(e){return h;}
})(issuesView);

/* ── an answer: the story moves on, and says what came with it ── */
geoAfter=(f=>function(n,opt,ent,now){
  const notes=f.apply(this,arguments)||[];const k=bhStep(ent&&ent.id);
  if(!k||!n||n.npc||k<=bhS(n))return notes;
  const is=ISSUE_BY_ID[ent.id],o=is?is.o.indexOf(opt):-1,g=bhOf(n)||{},was=typeof g.o==='string'?g.o:'';
  n.bhr=Object.assign({},g,{s:k,t:now,o:(was.slice(0,k-1)+'-'.repeat(Math.max(0,k-1-was.length))+(o>=0&&o<10?String(o):'-')).slice(0,BH_N)});
  notes.push(BH_NOTE[k].slice());
  notes.push(['Land office',k<BH_N?`${BH_LC} land credits to spend on the map.`:`${BH_LC} land credits to spend on the map: ${BH_N*BH_LC} from the Bigger Hammer in all.`]);
  notes.push(k<BH_N?['To be continued','Old Stubborn is still in the road. The foreman’s next edict reaches your desk in about 3 hours.']:['The end','That was the story of the Bigger Hammer: if it does not break the first time, get a bigger hammer.']);
  return notes;
})(geoAfter);

/* ── on the desk: a badge, the gift before the answer, and what a veto does ── */
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.bhk?`<span class="edict-bh">Bigger Hammer · ${is.bhk} of ${BH_N}</span>`:'');})(edictTopicBadge);
/* what each edict brings, as it looks: the player's own flag with the hammers, the charge, the stamp, the name with its
   epithet, the hammer beside the capital */
function bhGiftPic(n,k){
  try{
    if(k===1)return flagSVG(Object.assign({},(n&&n.flag)||{},{e:'e-sledge'}),'Your flag, with Crossed Sledgehammers');
    if(k===2)return `<svg viewBox="0 0 100 100" role="img" aria-label="The Great Hammer, a charge for the arms">${czCharge('maul','#c9a227','#3b2f12',0)}</svg>`;
    if(k===3)return czStampArt('s-harder',n);
    if(k===4)return `<span class="cz-tt">${esc((n&&n.name)||'')} <i>the Hammer</i></span>`;
    if(k===5)return pnSVG('pn-maul',n);
  }catch(e){console.warn('hammer',e);}
  return '';
}
const bhPicCls=k=>({2:' is-ch',3:' is-st',4:' is-tt',5:' is-pn'})[k]||'';
edictRecap=(f=>function(n,x,full){
  const h=f.apply(this,arguments),k=bhStep(x&&x.id);if(!k||!full)return h;
  return h+`<div class="bh-gift" role="note"><div class="bh-gift-pic${bhPicCls(k)}">${bhGiftPic(n,k)}</div><p><span class="bh-gift-k">A gift from the foreman</span>${esc(`Whatever you decide, this edict brings ${BH_GIFT[k]}.${k<BH_N?' The foreman’s next edict comes about 3 hours after you answer.':''}`)}</p></div>`;
})(edictRecap);
cvDismissHint=(f=>function(id){return bhStep(id)?'A veto sends the foreman away for three hours. Then he is back, with the same stone.':f.apply(this,arguments);})(cvDismissHint);
/* the result page: the gift, a way to see it where it is chosen, and when the story goes on */
resultView=(f=>function(){
  const h=f.apply(this,arguments),r=S.result,k=bhStep(r&&r.id),n=S.nation;
  if(!k||!n||typeof h!=='string'||!r||r.o<0)return h;
  const at=(+r.t||Date.now())+BH_GAP,see={1:'See it in the Flag Studio',2:'See it in the Arms Studio'}[k]||'See it in Customise';
  const when=k<BH_N?`The foreman’s next edict reaches your desk at ${fmtTime(at)}${dayTail(at,Date.now())}.`:'That was the last of the story, and the achievement A Bigger Hammer is yours.';
  const card=`<div class="bh-gift bh-got"><div class="bh-gift-pic${bhPicCls(k)}">${bhGiftPic(n,k)}</div><div class="bh-gift-b"><p><span class="bh-gift-k">${k<BH_N?`A gift from the foreman, ${k} of ${BH_N}`:'The last gift from the foreman'}</span>${esc(cap1(BH_GIFT[k])+'. '+when)}</p><div class="row"><button type="button" class="btn ghost small" data-bh="see" data-id="${BH_UL[k]}">${see}</button></div></div></div>`;
  const i=h.indexOf('<p class="result-fx">'),j=i>=0?h.indexOf('</p>',i):-1;
  return j>=0?h.slice(0,j+4)+card+h.slice(j+4):h;
})(resultView);
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest?e.target.closest('[data-bh="see"]'):null;if(!b||!S.nation||OBS)return;
  const id=b.dataset.id;if(!Object.values(BH_UL).includes(id))return;e.preventDefault();
  try{if(typeof unlockShow==='function'&&unlockShow(id))return;}catch(err){console.warn('hammer',err);}
  if(id==='e-sledge'&&typeof fsOpen==='function')fsOpen();else if(id==='c-maul'&&typeof asOpen==='function')asOpen();else go('customise');
});

/* ── land ── */
landEarned=(f=>function(n){return f.apply(this,arguments)+bhLand(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+bhLand(n);})(earnedAt);

/* ── what the story gives for the flag, the arms, the decrees, the name and the map (src 'edict'; the story's own
   progress holds them) ── */
Object.assign(UNLOCKS,{'e-sledge':{k:'emblem',n:'Crossed Sledgehammers',src:'edict',ed:BH_ID(1),bhk:1},'c-maul':{k:'charge',n:'Great Hammer',src:'edict',ed:BH_ID(2),bhk:2},
  's-harder':{k:'stamp',n:'Again, Harder',src:'edict',ed:BH_ID(3),bhk:3},'t-hammer':{k:'title',n:'the Hammer',src:'edict',ed:BH_ID(4),bhk:4},
  'pn-maul':{k:'pin',n:'Biggest Hammer',src:'edict',ed:BH_ID(5),bhk:5}});
UNLOCK_SOURCES.push({earned:n=>{const s=!n||n.npc?0:bhS(n),o=[];for(let k=1;k<=s;k++)o.push(BH_UL[k]);return o;},how:()=>''});
unlockHow=(f=>function(id){const u=UNLOCKS[id];if(u&&u.bhk){const is=ISSUE_BY_ID[BH_ID(u.bhk)];
  return `Comes with “${is?is.t:'the Bigger Hammer'}”, edict ${u.bhk} of ${BH_N} in the story of the Bigger Hammer, whatever you decide. The story begins once your nation has decided ${BH_AT} edicts.`;}
  return f.apply(this,arguments);})(unlockHow);
achDef('law','bh-bigger','b','A Bigger Hammer','Break the stone in the road: answer all five edicts of the Bigger Hammer.',1,x=>bhS(x&&x.n)>=BH_N?1:0,{fm:'bool'});

/* ── the Great Hammer: a sledgehammer with a long handle, its head bound with two iron bands; a charge for the arms; and
   two sledgehammers crossed (through czEmblemSVG), an emblem for the flag ── */
czCharge=(f=>function(k,c,d,flat){
  if(k!=='maul')return f.apply(this,arguments);
  return `<g transform="rotate(32 50 52)">${czSil([['M20,17L24,13H76L80,17V37L76,41H24L20,37Z',0],['M46,40H54V90Q54,94 50,94Q46,94 46,90Z',0],['M42,40H58V48H42Z',0]],c,d,flat)}`
    +`<path d="M33,13V41M67,13V41M44,48H56" fill="none" stroke="${d}" stroke-width="1.4" stroke-linecap="round"/><path d="M46,78H54M46,83H54" fill="none" stroke="${d}" stroke-width="1" stroke-linecap="round"/></g>`;
})(czCharge);
CZ_CHB.maul='a great hammer';
EMBLEMS['e-sledge']='Crossed Sledgehammers';if(!CZ_EMBS.includes('e-sledge'))CZ_EMBS.push('e-sledge');FG_EU.add('e-sledge');
/* the emblem's two are slimmer, so their heads stand clear of each other where the handles cross */
function bhSledge(c,d){return czSil([['M33,14L36,11H64L67,14V30L64,33H36L33,30Z',0],['M46.5,32H53.5V88Q53.5,91 50,91Q46.5,91 46.5,88Z',0],['M44,32H56V38H44Z',0]],c,d,1)
  +`<path d="M42,11V33M58,11V33" fill="none" stroke="${d}" stroke-width="1.4" stroke-linecap="round"/>`;}
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-sledge')return f.apply(this,arguments);
  const s=r/40,one=bhSledge(col,'rgba(0,0,0,.28)');
  return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-47*s).toFixed(2)}) scale(${s.toFixed(4)})"><g transform="rotate(-38 50 58)">${one}</g><g transform="rotate(38 50 58)">${one}</g></g>`;})(czEmblemSVG);
/* ── the stamp Again, Harder: the foreman's own, in red ── */
czStampArt=(f=>function(s){return s==='s-harder'?'<span class="cz-enx cz-enx-hrd">Again,<span>harder</span></span>':f.apply(this,arguments);})(czStampArt);
/* ── the Biggest Hammer beside the capital: the hammer standing between the two halves of the stone, the fossil showing
   in one of them; drawn in the Customise tile from this drawing and on the map from a picture made once of it (BH_PIN_IMG),
   lower right of the capital and moved clear of its name, as the other markers are ── */
const BH_PIN='<path d="M47,46Q45.5,39 50.5,35.5Q55.5,33 59.5,36L57.6,40.6L60.4,46Z" fill="#a9a59a" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>'
  +'<path d="M64,46L66.6,40.8L64.4,36Q69,33 74,35.6Q79,39.5 77.6,46Z" fill="#a9a59a" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>'
  +'<path d="M70.6,41.4a1.2,1.2 0 1 1 -2.4,0a2.4,2.4 0 1 1 4.8,0a3.6,3.6 0 1 1 -7.2,0" fill="none" stroke="#6d675c" stroke-width=".8" stroke-linecap="round"/>'
  +'<path d="M60.8,46V18H63.2V46Z" fill="#9b6a3c" stroke="currentColor" stroke-width=".9" stroke-linejoin="round"/>'
  +'<path d="M51.5,9.5L53,8H71L72.5,9.5V18L71,19.5H53L51.5,18Z" fill="#4d535b" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/>'
  +'<path d="M55.5,8V19.5M68.5,8V19.5" stroke="#9aa3ad" stroke-width="1"/>';
pnSVG=(f=>function(id){const h=f.apply(this,arguments);return id==='pn-maul'?h.replace('</svg>',()=>BH_PIN+'</svg>'):h;})(pnSVG);
let BH_PIN_IMG=null;
function bhPinImg(){if(BH_PIN_IMG)return BH_PIN_IMG.ok?BH_PIN_IMG.img:null;const img=new Image();BH_PIN_IMG={img,ok:false};img.onload=()=>{BH_PIN_IMG.ok=true;try{redrawMaps();}catch(e){}};
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="44 4 38 44" width="152" height="176" color="#1d2a2a">${BH_PIN}</svg>`);return null;}
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-maul')return;const img=bhPinImg();if(!img)return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-18*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+16*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    const k=0.56*u;g.drawImage(img,bx+(44-48)*k,by+(4-46)*k,38*k,44*k);});
}});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.BH=()=>({BH_ISSUES,BH_N,BH_AT,BH_GAP,BH_VETO,BH_LC,BH_UL,bhDue,bhS,bhProg,bhCount,bhLand});}catch(e){}


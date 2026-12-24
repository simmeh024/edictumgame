/* ───────── Citadel Ares: a war without a casus belli (#843; docs/ca-undeclared.md; ideas 328, 329 and 487) ─────────
   A nation may begin a war with a player without sending a casus belli first (2026-12-23-ca-casus.js), at a price. The war
   box has a second button, which warns it (cundAsk; a lazy page, caundecl): this declares war without a cause. Going on
   declares it as any war is, with a mark in this nation's record: n.wars[id].nd 1 (cundMark). The save that carries the mark
   is what declares it to the server (functions/ca-undeclared.js), which judges it as it would a casus belli, and may refuse it
   (cpwRefused, 2026-12-22-ca-power.js, takes the war back out of the record).
   Then:
     - the war stands as a caCasus document with nd true, followed with the others (CCB): the other side gets a pop-up, a
       notice, a push message and a letter, the region its news, and the two capitals a countdown on the map;
     - this nation's first attack waits undecl.wait hours of the region's time (cundHold): the server holds its marches, and
       the referee today's attacks; this page says so before they are tried (wrAttackWhy). The other side may attack at once;
     - the war wears this nation down undecl.weary times as fast (cundTimes: wrWarWeight, wwState);
     - it counts against its reputation (cundBlame: the label Aggressor, 0910-founding-draws-one-page.js).
   cundAsk(id) is the one way in: the button uses it, and the map will when a march is sent from there (#826).
   Dark: only where Citadel Ares 1 is on and its lever Casus belli is open (casHere). */
/* go: the nation this one is declaring war on without a casus belli, until that has been done or stopped */
const CUND={go:''};
LZ_API.caundecl=()=>({S,CCB,esc,list,fmtDate,peaceWhen,findNation,alliesOf,caCfg,regMs,lzMod,cpwVs,casName,casLeft,casGone,wrGoalPicker,cundDeclare});
const cundGoing=id=>CUND.go===id;
/* is this nation's war with nation id one it began so, and still on */
function cundMine(id){const w=S.nation&&S.nation.wars&&S.nation.wars[id];if(!w||w.nd!==1||!casHere())return false;const p=pairWar(myId(),id);return !!p.war&&p.since===w.t;}
/* how much faster that war wears this nation down: 1 for any other */
function cundTimes(id){const k=cundMine(id)?caCfg('undecl.weary'):1;return typeof k==='number'&&k>1?k:1;}
/* until when a war nation id began so counts against its reputation (repNation) */
function cundBlame(id){const s=caHere('ca1')&&CAB.sum.get(id);return s&&typeof s.ag==='number'&&Number.isFinite(s.ag)?s.ag:0;}
/* until when this nation may attack nothing of nation id: the server's word, or until that is here its own reckoning. 0 when
   nothing holds it */
function cundHold(id,now){
  if(!casHere()||!S.nation)return 0;
  for(const c of CCB.out.values())if(c.nd===true&&c.d===id)return c.w>now?c.w:0;
  const h=caCfg('undecl.wait');if(!cundMine(id)||typeof h!=='number')return 0;
  const t=S.nation.wars[id].t+regMs(h*3600000);return t>now?t:0;
}
/* why an attack on nation id has to wait */
function cundWaitSay(id){const now=Date.now(),t=cundHold(id,now);return `You began this war without a casus belli, so your first attack has to wait${t?`. It can set out ${peaceWhen(t,now)}`:''}.`;}
/* the wars begun so, of the whole region, whose first attack cannot set out yet */
const cundMap=now=>casHere()?[...CCB.live.values()].filter(c=>c.nd===true&&c.st==='war'&&c.w>now&&pairWar(c.u,c.d).war):[];
/* the one between this nation and nation id whose first attack cannot set out yet; or null */
function cundWait(id,now){for(const M of [CCB.out,CCB.in])for(const c of M.values())if(c.nd===true&&c.st==='war'&&c.w>now&&(c.u===id||c.d===id)&&pairWar(c.u,c.d).war)return c;return null;}

/* ── declaring one ── */
/* the way in, beside the button that sends a casus belli (box, game/lazy/cacasus.js) */
const cundBtn=x=>casHere()&&!x.npc&&!OBS&&!PV?`<button type="button" class="btn ghost" data-cund="ask" data-id="${esc(x.id)}">Attack without one…</button>`:'';
const cundUI=()=>{const u=lzMod('cacasus')&&lzMod('cacasuscore')&&lzMod('caundecl');return u||null;};
/* the warning, for nation id: nothing is declared until its own button is pressed */
function cundAsk(id){
  if(!casHere()||OBS||PV||!S.nation||S.mode!=='world')return Promise.resolve(false);
  return Promise.all([lzLoad('caundecl'),lzLoad('cacasuscore'),lzLoad('cacasus')]).then(([u])=>u.ask(id),()=>{toast('The warning could not be loaded. Check the connection and try again.');return false;});
}
/* and going on: the war is declared as any is, the generals' word on protection first, and saved at once, so that the other
   side is told */
function cundDeclare(id){
  CUND.go=id;const done=()=>{if(CUND.go===id)CUND.go='';};
  return Promise.resolve(declareWar(id)).then(done,done).then(()=>{if(!cundMine(id))return false;try{Promise.resolve(flushNow()).catch(()=>{});}catch(e){}return true;});
}
/* the war just declared gets its mark (declareWar, 2026-12-22-ca-power.js). before: the record as it was */
function cundMark(id,before){
  if(CUND.go!==id)return;CUND.go='';const n0=S.nation;if(!n0||n0===before||!n0.wars||!n0.wars[id])return;
  const n=clone(n0),now=Date.now(),who=nameOf(id);n.wars={...n.wars,[id]:{...n.wars[id],nd:1}};commit(n);
  const t=cundHold(id,now);S.warMsg=`${n.name} is at war with ${who}, without a casus belli.${t?` Your first attack can set out ${peaceWhen(t,now)}.`:''} ${who} may attack you before then.`;
  S.relMsg={id,txt:S.warMsg};if(S.view==='map')updateMapPanel();else render();
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-cund]');if(!el||!casHere())return;e.preventDefault();
  if(el.dataset.cund==='ask'){CCB.opener=el;cundAsk(el.dataset.id);return;}const u=cundUI();if(u)u.on(el);});
/* the war's aim, chosen in the warning: its row is marked, as on the page */
document.addEventListener('change',e=>{const t=e.target;if(t&&t.name==='wr-goal'&&t.closest&&t.closest('#cas-dlg'))for(const l of document.querySelectorAll('#cas-dlg .wr-goal'))l.classList.toggle('on',l.contains(t));});

/* ── what holds while the first attack waits ── */
/* no attack of today's game on that nation, or on an ally of its that joined the war */
wrAttackWhy=(f=>function(en){
  const why=f.apply(this,arguments);if(why||!en||!casHere())return why;
  const w=warWith(en.id),id=w.war&&!w.direct&&w.attacker===myId()?w.defending:en.id;
  return cundHold(id,Date.now())?cundWaitSay(id):'';
})(wrAttackWhy);
/* the war box, on both sides, and the war office: the countdown */
warControls=(f=>function(x){
  const h=f.apply(this,arguments);if(!x||x.me||!S.nation||!casHere())return h;
  const c=cundWait(x.id,Date.now()),u=c&&cundUI();return u?u.status(c)+h:h;
})(warControls);
warOfficeView=(f=>function(){
  const h=f.apply(this,arguments);if(!casHere()||!S.nation)return h;const now=Date.now(),L=[...CCB.out.values(),...CCB.in.values()].filter(c=>c.nd===true&&c===cundWait(c.u===S.uid?c.d:c.u,now));
  const u=L.length?cundUI():null;if(!u)return h;const s=u.office(L),i=h.indexOf('<div class="wo-grid">');return i<0?h+s:h.slice(0,i)+s+h.slice(i);
})(warOfficeView);

/* ── notices, news and the Dispatch ── */
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n!==S.nation||!casHere())return [];const out=[],say=(t,txt)=>out.push({t,k:'war',kl:'War office',txt,go:'war'}),on=c=>c.st==='war'&&pairWar(c.u,c.d).war;
  for(const c of CCB.in.values())if(c.nd===true&&on(c)){const who=casName(c.u,c.un);say(c.at,`${who} has declared war on you without a casus belli. ${now<c.w?`Its first attack can set out ${peaceWhen(c.w,now)}. You can attack it now.`:''}`.trim());
    if(now>=c.w)say(c.w,`The first attack of ${who} can set out now.`);}
  for(const c of CCB.out.values())if(c.nd===true){const who=casName(c.d,c.dn);
    if(on(c))say(now>=c.w?c.w:c.at,now>=c.w?`Your army can attack ${who} now.`:`You have declared war on ${who} without a casus belli. Your first attack can set out ${peaceWhen(c.w,now)}.`);
    else if(c.st==='idle')say(c.a,`Your war with ${who}, begun without a casus belli, saw no battle. The region has taken note: it counts against your reputation${casBluff(S.uid)>now?` until ${fmtDate(casBluff(S.uid))}`:''}.`);}
  return out;
});
HAP_REGION_SOURCES.push(()=>casHere()?[...CCB.live.values()].filter(c=>c.nd===true).map(c=>({t:c.at,txt:`${esc(casName(c.u,c.un))} has declared war on ${esc(casName(c.d,c.dn))} without a casus belli.`})):[]);
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id)||!casHere())return [];const out=[];
  for(const c of casAll().values()){if(c.nd!==true||c.st==='void'||!(c.at>=ctx.from&&c.at<ctx.to))continue;const a=casName(c.u,c.un),b=casName(c.d,c.dn);
    out.push({t:c.at,sec:'world',kick:'War without a cause',h:`${a} declares war on ${b} without a casus belli`,b:`${a} gave no reason, made no demand and left no time to answer. Its first attack can set out ${peaceWhen(c.w,ctx.to)}. ${b} is free to strike before then.`,who:[c.u,c.d],w:10,k:'casusn:'+c.id});}
  return out;
});
MAP_LEGEND.push(()=>cundMap(Date.now()).length?`<span class="lg" data-ca="ca1"><svg class="lg-ico cas-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6h4"/></svg>War without a casus belli: time to the first attack</span>`:'');
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caUndecl={CUND,CCB,cundMine,cundTimes,cundBlame,cundHold,cundWaitSay,cundAsk,cundDeclare,cundWait,cundMap,wrAttackWhy:en=>wrAttackWhy(en),warControls:x=>warControls(x),weary:now=>wwState(S.nation,now)};}catch(e){}

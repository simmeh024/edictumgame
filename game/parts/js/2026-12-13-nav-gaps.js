/* ───────── what still waits on the player, on the menu (13 Dec 2026) ─────────
   The owner's check of the menu's badges (13 Dec 2026) found pages where something waits on the player while the menu
   shows nothing, or only a dot that one visit clears. Numbered as in that check:
   1  notices of digs, expeditions and land were dropped on every page (0820's NVX_STATE): now only the one notice a
      page's own count already tells of is left out (nvxDup: the diggers back, a land deal offered or outbid, an agent
      in your cells, a ransom asked).
   2  the bell's pinned notices, which wait until dealt with, count on their page for as long as they are pinned: the
      Council's votes, the Bureau of Mines (gold struck, a gold town to move on or on lost land, a Gold Mine run dry)
      and the Ministry of Works (empty blocks and idle builders, a city without a mayor). A city to found counts already.
   3  decisions are counted from what still waits, not from the notice, so a visit no longer clears them: agents in
      your cells and ransom asked for your own agents (Intelligence), border proposals (Diplomacy, below).
   4  a wonder's "phase complete" is dated when it is asked for, so the Wonder page's dot came back after every visit
      (0820's NVX_NOW).
   6-8 Games: last week's medal ceremony not watched, no training focus this week (free, +FOCUS_BONUS points), next
      week's novelty event not voted for.
   11 Museum: today's takings not collected (a day missed is lost).
   15 Research: a stage of the works waiting for materials (the laboratory, the next institution once research allows
      it, a Grand Challenge under way). 16: a technology to be had now: affordable, and its track free.
   29 Diplomacy counts what its own tabs count, but for wars under way and the embassies' reports: the vote on an
      alliance's type, a clash of types, supply requests and a merger to answer, border proposals and land deals.
   31 Assembly: the emergency session's vote. 40 Wonder: the vote on the region's next wonder.
   Each is worked out with the rest of the menu's figures (nvxCompute, at most every 4 s) and marks the tab or heading
   where it waits (nvxMark). */

/* the bell's pinned notices that count, kind: notice → [how many, words] or null (not counted) */
const NVX_PIN={
  wac:x=>{const t=String(x.txt||''),m=/^(\d+) motions/.exec(t);return m?[+m[1],m[1]+' Council motions to vote on']:/^A motion/.test(t)?[1,'a Council motion to vote on']:[1,'the vote for the Chair of the Council'];},
  gold:x=>{const t=String(x.txt||'');if(/no other is free/.test(t))return null;
    return [1,/^Gold struck/.test(t)?'gold struck on your land':/another nation holds/.test(t)?'a gold town on land you lost':/Gold Mine|deposit by/.test(t)?'a Gold Mine whose deposit ran out':'a gold town to send on'];},
  cxtodo:x=>x.cx==='new'?null:[1,x.at==='mayor'?'a city without a mayor':'empty blocks and idle builders']
};
const NVX_PIN_AT={map:'.map-tabs [data-v="map"]'};
/* ransom asked for the player's own agents, still unpaid: the decisions themselves */
function nvxRansoms(n,now){
  const out=[],me=myId();
  for(const a of agRoster(n)){const c=agCaught(n,a,now,me);if(!c||c.mil)continue;const d=ibDecision(c.op.tg,cvKey(me,c.op));if(d&&d.d==='r'&&!c.op.rs)out.push(d);}
  return out;
}
/* a stage of the works with materials still to send: the laboratory's (or the next institution's, once research
   allows it) and each Grand Challenge under way. None while the builders are at work or the laboratory is lost */
function nvxRsWaiting(n){
  const p=rsOf(n);if(!p||!rsPlaced(n)||!rsLabHeld(n))return 0;let k=0;
  const B=rsBuildState(n);if(B&&!B.u&&(B.kind==='lab'||B.ok)&&!rsNeedNone(rsNeed(B.m,B.g)))k++;
  for(const [id,c] of Object.entries(p.ch||{}))if(c&&!c.d&&!c.u&&RS_CH[id]&&!rsNeedNone(rsNeed(rsChStage(id,c.s|0).m,c.g||{})))k++;
  return k;
}
/* a technology the player can research now: credits and materials enough, and, for one studied for hours, its track
   free of a study */
function nvxRsOpen(n,now){
  const p=rsOf(n);if(!p||!p.i||!rsActive(n))return false;
  const b=rsBitsOf(p),bal=rsBal(n,now),busy=new Set((p.q||[]).map(e=>RS[e[0]]&&RS[e[0]].k));
  /* the dearest a technology can be after the biggest discount is checked first: it spares most of the discounts' sums */
  for(let i=0;i<RS_N;i++){const r=RS[i];if(!r||rsHas(b,i)||(r.h&&busy.has(r.k))||r.cost*(1-RS_RULES.discMax)>bal+1e-6||rsPrice(n,i,now)>bal+1e-6)continue;if(rsState(n,i,now,bal)==='open')return true;}
  return false;
}
/* the bell's notices one of these counts already: told once, by the count */
nvxDup=(f=>function(n,now){const o=f.apply(this,arguments),me=myId();
  try{if(S.mode==='world')for(const D of LD.docs.values()){const s=ldSt(D,now);if(s==='offered'&&D.b===me)o.add('land|'+D.t);
    if(s==='open'&&D.bids.some(b=>b.by===me)){const top=D.bids[D.bids.length-1];if(top.by!==me)o.add('land|'+top.t);}}}catch(e){}
  /* an agent in your cells: the notice of the operation that exposed it is the same happening */
  try{for(const c of ibCaptives(n,now))if(c.open)o.add('cov|'+c.e.op.t);}catch(e){}
  try{for(const d of nvxRansoms(n,now))o.add('cov|'+d.t);}catch(e){}
  return o;})(nvxDup);
nvxCompute=(f=>function(n,now){const out=f.apply(this,arguments),me=myId(),each=g=>{try{g();}catch(e){}};
  const add=(v,k,w,sel)=>{if(!(k>0))return;const x=out[v]||(out[v]={k:0,w:[],at:[],e:0,d:0});x.k+=k;x.w.push(w);if(sel)x.at.push({sel,k,w,all:false});};
  /* 2: pinned notices */
  each(()=>{const {pin}=notifItems(now);for(const x of pin){const g=x&&x.go&&NVX_PIN[x.k];if(!g)continue;const r=g(x),v=NAV_PARENT[x.go]||x.go;if(r)add(v,r[0],r[1],NVX_PIN_AT[v]);}});
  /* 3: Intelligence */
  each(()=>{const k=ibCaptives(n,now).filter(c=>c.open).length;add('intel',k,k===1?'an agent in your cells to decide on':k+' agents in your cells to decide on','#ib-tab-def');});
  each(()=>{const k=nvxRansoms(n,now).length;add('intel',k,k===1?'a ransom asked for your agent':k+' ransoms asked for your agents','#ib-roster-h');});
  /* 6-8: Games */
  each(()=>{if(!pgAvailable(n,'games',now))return;const e=edOf(now);if(!(e>=0))return;const en=entryOf(n,e),away=!!(en&&en.bo&&!gmIsHost(gamesHost(e),me));
    const le=e>=1?entryOf(n,e-1):null;if(le&&!(le.bo&&!gmIsHost(gamesHost(e-1),me))&&!gcerSeen(e-1)&&!gwkWait(e-1,'r',now))add('games',1,'last week’s medal ceremony to watch','#g-cer-call .h2');
    if(!away&&!(en&&en.f))add('games',1,'no training focus chosen this week','.games-now .gn-t');
    if(g4On(e+1)&&!(g4VtClean(n.games&&n.games.vt)||[]).some(v=>v.e===e+1))add('games',1,'next week’s novelty event to vote for','#g4-vote .h2');});
  /* 11: Museum */
  each(()=>{if(pgAvailable(n,'museum',now)&&mwCanCollect(n,now)&&mwTakings(n,me,now).goods>0)add('museum',1,'today’s takings to collect','.mu-tabs [data-h="entrance"]');});
  /* 15-16: Research */
  each(()=>{const k=nvxRsWaiting(n);add('research',k,k===1?'a stage of works waiting for materials':k+' stages of works waiting for materials','#rs-tab-lab');});
  each(()=>{if(nvxRsOpen(n,now))add('research',1,'a technology you can research now','#rs-tab-overview');});
  /* 29: Diplomacy, as its tabs count */
  each(()=>{const w=alWaitCount();add('diplomacy',w.vote,w.vote===1?'a vote on your alliance’s type':w.vote+' votes on your alliances’ types',dpAt('alliance'));
    add('diplomacy',w.clash,w.clash===1?'two alliances of one type: choose which to keep':w.clash+' clashes of alliance types to settle',dpAt('alliance'));});
  each(()=>{let k=0;for(const A of alMineAll())if(A.srv)k+=alRolesBadge(A);add('diplomacy',k,k===1?'a supply request or merger for your alliance':k+' supply requests and mergers for your alliance',dpAt('alliance'));});
  each(()=>{const k=bdWaiting(me,now).length;add('diplomacy',k,k===1?'a border proposal to answer':k+' border proposals to answer',dpAt('treaties'));});
  each(()=>{const k=ldBadge(now);add('diplomacy',k,k===1?'a land deal waiting on you':k+' land deals waiting on you',dpAt('land'));});
  /* 31: the emergency session's vote, as the Assembly's Vote tab tells it */
  each(()=>{if((n.reg||REG.id)!==REG.id||!asmMemberAt(n,now))return;const st=asmState(now);
    if(st.E&&now<st.E.et1&&!(st.EV&&st.EV.rows.some(r=>r.me&&r.t)))add('assembly',1,'an emergency session vote to cast','.asm-em .asm-res-t');});
  /* 40: the vote on the region's next wonder */
  each(()=>{if((n.reg||REG.id)!==REG.id||!pgAvailable(n,'wonder',now))return;const P=gwsPlan(now);if(P.mode!=='vote')return;const V=P.votes[P.votes.length-1];
    if(V&&!(gwsMine(n)&&n.gws.v&&n.gws.v[V.st]))add('wonder',1,'a vote on the region’s next wonder','.gv-clock b');});
  return out;})(nvxCompute);
/* the bell's items are worked out once for each count (the notices above, and the news since each page was left):
   asked twice with the same time while a count runs, the second gets a copy of the first */
const NVX_NI={on:0,v:null};
notifItems=(f=>function(now){if(!NVX_NI.on||now!==NVX_NI.on)return f.apply(this,arguments);
  if(!NVX_NI.v)NVX_NI.v=f.apply(this,arguments);return {pin:NVX_NI.v.pin.slice(),ev:NVX_NI.v.ev.slice()};})(notifItems);
nvxCompute=(f=>function(n,now){NVX_NI.on=now;NVX_NI.v=null;try{return f.apply(this,arguments);}finally{NVX_NI.on=0;NVX_NI.v=null;}})(nvxCompute);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.NVG=()=>({NVX_PIN,NVX_NOW,NVX_STATE,nvxDup,nvxRansoms,nvxRsWaiting,nvxRsOpen,nvxCompute:(n,t)=>nvxCompute(n,t)});}catch(e){}

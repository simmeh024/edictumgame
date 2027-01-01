/* ───────── economic sanctions (1 December 2026) ─────────
   The owner picked eight ideas for financial warfare (1, 3, 5, 6, 8, 12, 14, 24 of the list):
   · an EMBARGO one nation lays on another (n.emb {id:{t}}, on the embargoing nation's own shared record): every deal
     between the two stops (economy() suspends it, as war does), the embargoing side's own copies are ended at once, no
     new deal can be signed either way, and it stands at least SX_MIN before it may be lifted;
   · an EXPORT BAN on one resource to one nation (n.exb {id:{res:t}}): a deal that would send that resource to them
     stops, and no new one may; at least SX_BAN_MIN;
   · Assembly SANCTIONS: a resolution that names one nation (kind s, beside commend and condemn; the engine's rules
     are shared with the server). Passed, for ASM_SANC every deal between that nation and a member of the Assembly
     delivers SX_LEVY less, both ways;
   · SANCTIONS BREAKERS: a member still trading with the sanctioned nation once SX_GRACE has passed is named on the
     Sanctions tab, in the Assembly and in the region's happenings, and its own record keeps it (n.sxb), which the
     reputation rules read: "Sanctions Breaker" for a month;
   · a CUSTOMS UNION: a trade bloc's common tariff now has a level (10, 20 or 30%), and deals between a member and an
     outsider flow half that much less (in the alliance section and economy());
   · a RATINGS DOWNGRADE covert operation (kind r) and a CURRENCY UNION (cuu/cuo/cuw/cul): in the covert and currency
     parts, and the daily currency job;
   · sanctions in PEACE TERMS and TREATIES: a peace offer can carry the pledge to lift one's sanctions (n.ptsx), kept
     the moment peace is made, and a trade agreement between two nations lifts both sides' sanctions on each other.
   Everything is worked out from shared records, so both sides and every visitor agree; the server checks nothing of
   trade (it never has), as with war. New nations (SX_NEW) cannot be sanctioned. docs/sanctions.md has the whole design. */
const SX_MIN=7*DAY,SX_BAN_MIN=DAY,SX_MAX=5,SX_NEW=3*DAY,SX_LEVY=0.25,SX_GRACE=DAY,SX_GW=8,SX_B_KEEP=8;
/* the saved fields, cleaned: unknown keys, bad times and resources go */
const sxIdOk=k=>typeof k==='string'&&k.length>0&&k.length<=128&&k!=='*';
function sxCleanEmb(v){if(!v||typeof v!=='object'||Array.isArray(v))return null;const o={};for(const k of Object.keys(v).slice(0,20)){const e=v[k];if(sxIdOk(k)&&e&&Number.isFinite(e.t))o[k]={t:e.t};}return Object.keys(o).length?o:null;}
function sxCleanExb(v){if(!v||typeof v!=='object'||Array.isArray(v))return null;const o={};for(const k of Object.keys(v).slice(0,20)){const e=v[k];if(!sxIdOk(k)||!e||typeof e!=='object')continue;const r={};for(const q of RES)if(Number.isFinite(e[q]))r[q]=e[q];if(Object.keys(r).length)o[k]=r;}return Object.keys(o).length?o:null;}
function sxCleanB(v){return Array.isArray(v)?v.filter(b=>b&&sxIdOk(b.tg)&&Number.isFinite(b.t)&&Number.isInteger(b.c)).slice(-SX_B_KEEP).map(b=>({tg:b.tg,c:b.c,t:b.t,...(typeof b.tn==='string'?{tn:b.tn.slice(0,60)}:{})})):[];}
function sxCleanPt(v){if(!v||typeof v!=='object'||Array.isArray(v))return null;const o={};for(const k of Object.keys(v).slice(0,20))if(sxIdOk(k)&&Number.isFinite(v[k]))o[k]=v[k];return Object.keys(o).length?o:null;}
NORM_HOOKS.push((n,d)=>{if(!d)return;const e=sxCleanEmb(d.emb);if(e)n.emb=e;const x=sxCleanExb(d.exb);if(x)n.exb=x;const b=sxCleanB(d.sxb);if(b.length)n.sxb=b;const p=sxCleanPt(d.ptsx);if(p)n.ptsx=p;});
/* a nation's record by id: yours, a player's, or none (a computer nation lays no sanctions) */
function sxRec(id){if(!id)return null;if(id===myId())return S.nation;return S.world&&S.world[id]||null;}
const sxEmb=(a,b)=>{const A=sxRec(a);return !!(A&&A.emb&&A.emb[b]);};
const sxBan=(a,b,r)=>{const A=sxRec(a);return !!(A&&A.exb&&A.exb[b]&&A.exb[b][r]);};
const sxBans=(a,b)=>{const A=sxRec(a);return A&&A.exb&&A.exb[b]?RES.filter(r=>A.exb[b][r]):[];};
const sxHas=(a,b)=>sxEmb(a,b)||sxBans(a,b).length>0;
/* why a deal stops: an embargo either way, or a ban on what one side would send (economy() reads this) */
function sxPause(d){if(sxEmb(d.a,d.b)||sxEmb(d.b,d.a))return 'emb';if(sxBan(d.a,d.b,d.ag[0])||sxBan(d.b,d.a,d.bg[0]))return 'exb';return '';}
/* why a new deal cannot be signed: give is what I would send, get what I would receive */
function sxDealWhy(me,id,give,get){
  const nm=nameOf(id);
  if(sxEmb(me,id))return `You have an embargo on ${nm}: no deal can be signed while it stands.`;
  if(sxEmb(id,me))return `${nm} has an embargo on you: it will sign no deal while it stands.`;
  if(give&&sxBan(me,id,give[0]))return `You have banned sending ${resName(give[0])} to ${nm}.`;
  if(get&&sxBan(id,me,get[0]))return `${nm} has banned sending ${resName(get[0])} to you.`;
  return '';
}
/* the Assembly's sanctions in force (marks of kind s), and the members they bind */
function sxAsmOn(now){try{return asmMarksNow(now||Date.now()).filter(m=>m.m==='s');}catch(e){return [];}}
function sxMember(id,now){
  const c=S.civic;if(!c||c.reg!==REG.id||!Array.isArray(c.recs))return false;const r=c.recs.find(x=>x.id===id);
  try{return !!(r&&r.n&&r.n.civicAt&&now>=r.n.civicAt&&asmLegacyMemberAt(r.n,now));}catch(e){return false;}
}
/* what the Assembly's sanctions take from the deals of the nation they name: SX_LEVY, less the share its research spares */
function sxLevyK(m){let n=null;try{const x=m&&findNation(m.tg);n=x&&x.n;}catch(e){}return SX_LEVY*(1-(rsFxN(n).sl||0));}
/* the levy on a deal: the sanction it falls under, or null */
function sxLevyOf(d,now){
  now=now||Date.now();for(const m of sxAsmOn(now)){if(d.a===m.tg&&sxMember(d.b,now))return m;if(d.b===m.tg&&sxMember(d.a,now))return m;}return null;
}
/* members trading with a sanctioned nation once the grace is over: [{id, m, d}] (live), and those their records name */
function sxBreakersLive(now){
  now=now||Date.now();const out=[],M=sxAsmOn(now);if(!M.length)return out;let A=[];try{A=economy().active;}catch(e){A=[];}
  for(const m of M){if(now<m.a+SX_GRACE)continue;for(const d of A){if(d.sus)continue;const o=d.a===m.tg?d.b:d.b===m.tg?d.a:null;if(!o||out.some(x=>x.id===o&&x.m===m))continue;if(sxMember(o,now))out.push({id:o,m,d});}}
  return out;
}
function sxBreakersNamed(now){
  now=now||Date.now();const out=[];
  for(const [id,n] of tradeDocs())for(const b of sxCleanB(n.sxb))if(now-b.t<REP_WIN)out.push({id,b});
  return out.sort((x,y)=>y.b.t-x.b.t);
}
/* ── the actions ── */
function sxTarget(id){const x=findNation(id);if(!x||x.me)return {why:'Choose a nation.'};
  if(!x.npc&&Date.now()-(x.n.founded||0)<SX_NEW)return {x,why:`${x.n.name} was founded less than ${Math.round(SX_NEW/DAY)} days ago, so it cannot be sanctioned yet.`};
  if(typeof tyOf==='function'&&tyOf(myId(),id,'trade'))return {x,why:`You have a trade agreement with ${x.n.name}. End it on the Treaties tab before you sanction them.`};
  return {x,why:''};
}
function sxCount(n){return new Set(Object.keys(n.emb||{}).concat(Object.keys(n.exb||{}))).size;}
/* your own copies of every deal with them end, as cancelDeal ends one (removal ends the deal for everyone) */
function sxEndDeals(n,id,only){
  const E=economy(),now=Date.now();let k=0;
  n.deals=(n.deals||[]).filter(x=>{if(x.w!==id)return true;if(only&&x.g[0]!==only)return true;k++;if(x.a)n.dealNo=(n.dealNo||[]).concat(x.id).slice(-20);
    const act=E.active.find(d=>d.id===x.id);if(act){n.log.unshift({t:now,k:'tradeend',a:x.w,b:nameOf(x.w),d:[x.g,x.r],s:act.t});}return false;});
  n.log=n.log.slice(0,60);return k;
}
function sxEmbargo(id){
  const T=sxTarget(id);if(T.why){S.sxMsg=T.why;render();return;}const x=T.x;
  if(sxEmb(myId(),id)){S.sxMsg=`You already have an embargo on ${x.n.name}.`;render();return;}
  if(!sxBans(myId(),id).length&&sxCount(S.nation)>=SX_MAX){S.sxMsg=`You may sanction ${SX_MAX} nations at once. Lift one first.`;render();return;}
  const n=clone(S.nation),now=Date.now();n.emb={...(n.emb||{}),[id]:{t:now}};
  const ended=sxEndDeals(n,id);
  n.gw={...(n.gw||{}),[id]:clamp(((n.gw||{})[id]||0)-SX_GW,-GW_MAX,GW_MAX)};
  n.log.unshift({t:now,k:'embargo',a:id,b:x.n.name});n.log=n.log.slice(0,60);
  S.sxAsk=null;commit(n);saveSoon();S.sxMsg='';render();
  toast(`An embargo on ${x.n.name}: no trade either way${ended?`, and your ${ended===1?'deal':ended+' deals'} with them ended`:''}. It stands at least ${Math.round(SX_MIN/DAY)} days.`);
}
function sxBan1(id,r){
  const T=sxTarget(id);if(T.why){S.sxMsg=T.why;render();return;}const x=T.x;if(!RES.includes(r))return;
  if(sxBan(myId(),id,r)){S.sxMsg=`You already ban sending ${resName(r)} to ${x.n.name}.`;render();return;}
  if(!sxHas(myId(),id)&&sxCount(S.nation)>=SX_MAX){S.sxMsg=`You may sanction ${SX_MAX} nations at once. Lift one first.`;render();return;}
  const n=clone(S.nation),now=Date.now();n.exb={...(n.exb||{}),[id]:{...((n.exb||{})[id]||{}),[r]:now}};
  const ended=sxEndDeals(n,id,r);
  n.gw={...(n.gw||{}),[id]:clamp(((n.gw||{})[id]||0)-Math.ceil(SX_GW/2),-GW_MAX,GW_MAX)};
  n.log.unshift({t:now,k:'exban',a:id,b:x.n.name,fx:r});n.log=n.log.slice(0,60);
  S.sxAsk=null;commit(n);saveSoon();S.sxMsg='';render();
  toast(`No more ${resName(r)} for ${x.n.name}${ended?`: your ${ended===1?'deal':ended+' deals'} sending it ended`:''}.`);
}
/* lifted: after its least time, or at once as a peace term or by a trade agreement (why) */
function sxLiftWhy(n,id,r){const now=Date.now();if(r){const t=n.exb&&n.exb[id]&&n.exb[id][r];return t&&now-t<SX_BAN_MIN?`It can be lifted ${fmtDur(t+SX_BAN_MIN-now)} from now.`:'';}
  const e=n.emb&&n.emb[id];return e&&now-e.t<SX_MIN?`It can be lifted ${fmtDur(e.t+SX_MIN-now)} from now: an embargo stands at least ${Math.round(SX_MIN/DAY)} days.`:'';}
function sxLiftIn(n,id,r,why){
  if(r){if(!(n.exb&&n.exb[id]&&n.exb[id][r]))return false;const e={...n.exb[id]};delete e[r];const o={...n.exb};if(Object.keys(e).length)o[id]=e;else delete o[id];if(Object.keys(o).length)n.exb=o;else delete n.exb;}
  else{if(!(n.emb&&n.emb[id]))return false;const o={...n.emb};delete o[id];if(Object.keys(o).length)n.emb=o;else delete n.emb;}
  n.log.unshift({t:Date.now(),k:why||(r?'exbanend':'embargoend'),a:id,b:nameOf(id),...(r?{fx:r}:{})});n.log=n.log.slice(0,60);return true;
}
function sxLift(id,r){
  const w=sxLiftWhy(S.nation,id,r);if(w){S.sxMsg=w;render();return;}
  const n=clone(S.nation);if(!sxLiftIn(n,id,r))return;commit(n);saveSoon();S.sxMsg='';render();
  toast(r?`${nameOf(id)} may have your ${resName(r)} again.`:`The embargo on ${nameOf(id)} is lifted: trade may begin again.`);
}
/* peace terms and treaties: a pledge to lift kept once the war is over; a trade agreement lifts both sides' (each its own) */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||OBS||!S.nation)return [];const me=myId(),out=[];
  if(S.sxPeaceArm&&n.peace&&n.peace[S.sxPeaceArm]>=now-10000&&sxHas(me,S.sxPeaceArm))n.ptsx={...(n.ptsx||{}),[S.sxPeaceArm]:now};
  for(const id of Object.keys(n.ptsx||{})){
    let war=true;try{war=!!atWar(me,id);}catch(e){}
    if(!war){let k=0;if(sxLiftIn(n,id,null,'sxpeace'))k++;for(const r of RES)if(sxLiftIn(n,id,r,'sxpeace'))k++;const p={...n.ptsx};delete p[id];if(Object.keys(p).length)n.ptsx=p;else delete n.ptsx;
      if(k)out.push(`Peace is made with ${nameOf(id)}, and as you pledged, your sanctions on them are lifted.`);}
    else if(!(n.peace&&n.peace[id]||typeof pceMine==='function'&&pceMine(id))||now-n.ptsx[id]>14*DAY){const p={...n.ptsx};delete p[id];if(Object.keys(p).length)n.ptsx=p;else delete n.ptsx;}
  }
  if(typeof tyOf==='function')for(const id of new Set(Object.keys(n.emb||{}).concat(Object.keys(n.exb||{})))){
    if(!tyOf(me,id,'trade'))continue;let k=0;if(sxLiftIn(n,id,null,'sxtreaty'))k++;for(const r of RES)if(sxLiftIn(n,id,r,'sxtreaty'))k++;
    if(k)out.push(`Your trade agreement with ${nameOf(id)} is in force, so your sanctions on them are lifted.`);
  }
  return out;
});
/* breakers: a member's own record keeps each sanction it went on trading through (read by the reputation rules) */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||OBS||S.mode!=='world')return [];const me=myId();if(!sxMember(me,now))return [];
  const M=sxAsmOn(now);if(!M.length)return [];let A=[];try{A=economy().active;}catch(e){return [];}
  const have=sxCleanB(n.sxb),out=[];
  for(const m of M){if(now<m.a+SX_GRACE||have.some(b=>b.tg===m.tg&&b.c===m.c))continue;
    const d=A.find(d=>!d.sus&&((d.a===me&&d.b===m.tg)||(d.b===me&&d.a===m.tg)));if(!d)continue;
    have.push({tg:m.tg,c:m.c,t:now,tn:nameOf(m.tg).slice(0,60)});n.log.unshift({t:now,k:'sxbreak',a:m.tg,b:nameOf(m.tg)});n.log=n.log.slice(0,60);
    out.push(`You went on trading with ${nameOf(m.tg)} while the Assembly’s sanctions stand: ${n.name} is named a sanctions breaker, and every nation of the region can see it for a month.`);}
  if(out.length)n.sxb=have.slice(-SX_B_KEEP);return out;
});
/* the log in words: the nation's page, and the region's happenings */
logLine=(f=>function(l,n,id){
  if(l&&typeof l.k==='string'&&l.k.startsWith('sx')||l&&['embargo','embargoend','exban','exbanend'].includes(l.k)){const tg=()=>{const t=findNation(l.a);return t?t.n.name:(l.b||'a former nation');};
    switch(l.k){case 'embargo':return `An embargo was laid on ${tg()}.`;case 'embargoend':return `The embargo on ${tg()} was lifted.`;case 'exban':return `Exports of ${resName(l.fx)} to ${tg()} were banned.`;case 'exbanend':return `The ban on ${resName(l.fx)} for ${tg()} was lifted.`;
      case 'sxpeace':return `Sanctions on ${tg()} were lifted as a term of the peace.`;case 'sxtreaty':return `Sanctions on ${tg()} were lifted by a trade agreement.`;case 'sxbreak':return `${n.name} kept trading with ${tg()} under the Assembly’s sanctions.`;}}
  return f.apply(this,arguments);
})(logLine);
HAP_SOURCES.push((x,now)=>{
  const out=[],nm=nationLink(x.id,x.n.name,x.me);
  for(const l of x.n.log||[]){if(now-l.t>14*DAY)break;const t=findNation(l.a),tg=t?nationLink(t.id,t.n.name,t.me):esc(l.b||'a former nation');
    if(l.k==='embargo')out.push({t:l.t,txt:`${nm} laid an embargo on ${tg}.`});
    else if(l.k==='embargoend')out.push({t:l.t,txt:`${nm} lifted its embargo on ${tg}.`});
    else if(l.k==='exban')out.push({t:l.t,txt:`${nm} banned exports of ${esc(resName(l.fx))} to ${tg}.`});
    else if(l.k==='sxpeace')out.push({t:l.t,txt:`${nm} lifted its sanctions on ${tg} as a term of the peace.`});
    else if(l.k==='sxbreak')out.push({t:l.t,txt:`${nm} was named a sanctions breaker: it went on trading with ${tg} under the Assembly’s sanctions.`});}
  return out;
});
/* the bell: sanctions laid on you */
NOTIF_SOURCES.push((n,now)=>{
  if(!n||S.mode!=='world')return [];const me=myId(),out=[];
  for(const [id,r] of tradeDocs()){if(id===me)continue;
    const e=r.emb&&r.emb[me];if(e&&now-e.t<14*DAY)out.push({t:e.t,k:'sx',kl:'Sanctions',go:'diplomacy',txt:`${r.name||'A nation'} has laid an embargo on ${n.name}: no trade either way while it stands.`});
    for(const q of RES){const t=r.exb&&r.exb[me]&&r.exb[me][q];if(t&&now-t<14*DAY)out.push({t,k:'sx',kl:'Sanctions',go:'diplomacy',txt:`${r.name||'A nation'} has banned sending ${resName(q)} to ${n.name}.`});}}
  for(const m of sxAsmOn(now))if(m.tg===me)out.push({t:m.a,k:'sx',kl:'Sanctions',go:'diplomacy',txt:`The ${REG.name} Assembly has put ${n.name} under sanctions until ${fmtDate(m.b)}: deals with its members deliver ${Math.round(sxLevyK(m)*100)}% less.`});
  return out.slice(0,8);
});

/* ── the Sanctions tab (Diplomacy) ── */
function sxDealsWith(id){let A=[];try{A=economy().active;}catch(e){}const me=myId();return A.filter(d=>(d.a===me&&d.b===id)||(d.b===me&&d.a===id));}
function sxResChips(rs){return rs.map(r=>`<span class="chip sxc-res">${resIco(r,'s')}${esc(resName(r))}</span>`).join('');}
function sxTab(now){
  const n=S.nation,me=myId();if(!n)return '';now=now||Date.now();
  const others=allNations().filter(x=>!x.me),pick=S.sxPick&&others.some(x=>x.id===S.sxPick)?S.sxPick:'';
  const intro=`<p class="sx-lede">Sanctions are economic weapons short of war. An <b>embargo</b> stops all trade between you and a nation, and stands at least ${Math.round(SX_MIN/DAY)} days. An <b>export ban</b> stops one resource going to them. Both cost you the trade too. The Assembly can put a nation under <b>sanctions</b> for the whole region, and a trade bloc can set a <b>common tariff</b>. Sanctions are lifted by you, as a term of peace, or by a trade agreement.</p>${S.sxMsg?`<p class="err" role="alert">${esc(S.sxMsg)}</p>`:''}`;
  /* yours */
  const mineIds=[...new Set(Object.keys(n.emb||{}).concat(Object.keys(n.exb||{})))];
  const mineRows=mineIds.map(id=>{const x=findNation(id),nm=x?x.n.name:nameOf(id),e=n.emb&&n.emb[id],bans=sxBans(me,id),lw=e?sxLiftWhy(n,id,null):'',pt=n.ptsx&&n.ptsx[id];
    return `<li class="sx-row"><div class="sx-row-h">${x?alFlag(x):''}<b>${x?nationLink(x.id,nm,false):esc(nm)}</b>${e?`<span class="pill down">Embargo</span>`:''}${sxResChips(bans)}</div>
      <p class="hint">${e?`Since ${esc(fmtDate(e.t))}. No trade either way.`:'Exports banned: '+esc(list(bans.map(resName)))+'.'}${pt?' You pledged to lift it once peace is made.':''}</p>
      <div class="row sx-acts">${e?`<button type="button" class="btn ghost sm" data-act="sx-lift" data-id="${esc(id)}"${lw?` disabled title="${esc(lw)}"`:''}>Lift the embargo</button>`:''}${bans.map(r=>`<button type="button" class="btn ghost sm" data-act="sx-lift" data-id="${esc(id)}" data-r="${r}"${sxLiftWhy(n,id,r)?' disabled':''}>Lift the ${esc(resName(r))} ban</button>`).join('')}${lw?`<span class="hint">${esc(lw)}</span>`:''}</div></li>`;}).join('');
  /* a new one */
  const px=pick?findNation(pick):null,tw=pick?sxTarget(pick):null,ds=pick?sxDealsWith(pick):[];
  const ask=S.sxAsk&&S.sxAsk.id===pick?S.sxAsk:null;
  const lose=d=>{const mine=d.a===me,give=mine?d.ag:d.bg,get=mine?d.bg:d.ag;return `${fmtAmt(get[1])} ${resName(get[0])} for ${fmtAmt(give[1])} ${resName(give[0])}`;};
  const form=`<div class="sx-new paper"><h3 class="h3">Sanction a nation</h3><div class="field"><label for="sx-pick">The nation</label><select class="input" id="sx-pick" data-act="sx-pick"><option value="">Choose…</option>${others.map(x=>`<option value="${esc(x.id)}"${x.id===pick?' selected':''}>${esc(x.n.name)}${x.npc?' (computer)':''}</option>`).join('')}</select></div>
    ${px?`${tw.why?`<p class="hint">${esc(tw.why)}</p>`:`<p class="hint">${ds.length?`You have ${ds.length===1?'one deal':ds.length+' deals'} with ${esc(px.n.name)}: ${esc(list(ds.map(lose)))} a day. ${ds.length===1?'It':'They'} would stop.`:`You have no deal with ${esc(px.n.name)} now.`}${!px.npc?` They will see it at once, and think less of you.`:''}</p>
      ${ask&&ask.k==='emb'?`<div class="sx-ask" role="group" aria-label="Lay the embargo?"><p>An embargo on ${esc(px.n.name)} stops all trade between you for at least ${Math.round(SX_MIN/DAY)} days, and your deals with them end now.</p><div class="row"><button type="button" class="btn danger sm" data-act="sx-emb-yes" data-id="${esc(pick)}">Lay the embargo</button><button type="button" class="linkish small" data-act="sx-no">Not now</button></div></div>`
        :sxEmb(me,pick)?`<p class="hint">You already have an embargo on ${esc(px.n.name)}.</p>`:`<div class="row"><button type="button" class="btn sm" data-act="sx-emb" data-id="${esc(pick)}">Lay an embargo…</button></div>`}
      <p class="lbl sx-bl">Or ban one export</p><div class="row sx-bans">${RES.map(r=>sxBan(me,pick,r)?`<span class="chip sxc-res on">${resIco(r,'s')}${esc(resName(r))} banned</span>`:`<button type="button" class="chip-btn" data-act="sx-ban" data-id="${esc(pick)}" data-r="${r}"${sxEmb(me,pick)?' disabled':''}>${resIco(r,'s')}Ban ${esc(resName(r))}</button>`).join('')}</div>`}`:''}</div>`;
  /* on you */
  const onMe=[];for(const [id,r] of tradeDocs()){if(id===me)continue;const e=r.emb&&r.emb[me],b=r.exb&&r.exb[me]?RES.filter(q=>r.exb[me][q]):[];if(e||b.length)onMe.push({id,r,e,b});}
  const onRows=onMe.map(o=>{const x=findNation(o.id),pt=o.r.ptsx&&o.r.ptsx[me];return `<li class="sx-row"><div class="sx-row-h">${x?alFlag(x):''}<b>${x?nationLink(x.id,x.n.name,false):esc(o.r.name||'A nation')}</b>${o.e?'<span class="pill down">Embargo on you</span>':''}${sxResChips(o.b)}</div><p class="hint">${o.e?`Since ${esc(fmtDate(o.e.t))}: they will sign no deal with you.`:`They send you no ${esc(list(o.b.map(resName)))}.`}${pt?' They have pledged to lift it once peace is made.':''} A trade agreement between you would lift it.</p><div class="row sx-acts">${x?`<button type="button" class="btn ghost sm" data-act="dp-ty-go" data-id="${esc(o.id)}">Propose a trade agreement</button>`:''}</div></li>`;}).join('');
  /* the Assembly's */
  const M=sxAsmOn(now),asm=M.map(m=>{const x=findNation(m.tg);return `<li class="sx-row"><div class="sx-row-h">${x?alFlag(x):''}<b>${x?nationLink(x.id,x.n.name,x.me):esc(m.tn)}</b><span class="pill down">Under sanctions</span></div><p class="hint">Until ${esc(fmtDate(m.b))}, by “${esc(m.ti)}”, Resolution No. ${asmNo(m.c)}. Deals between ${esc(x?x.n.name:m.tn)} and the Assembly’s members deliver ${Math.round(SX_LEVY*100)}% less; a member still trading with them after ${Math.round(SX_GRACE/3600e3)} hours is named a sanctions breaker.</p></li>`;}).join('');
  const live=sxBreakersLive(now),named=sxBreakersNamed(now),seen=new Set(),br=[];
  for(const b of live){const k=b.id+'|'+b.m.tg;if(seen.has(k))continue;seen.add(k);br.push(`<li>${nationLink(b.id,nameOf(b.id),b.id===me)} <span class="hint">trades with ${esc(nameOf(b.m.tg))} now</span></li>`);}
  for(const b of named){const k=b.id+'|'+b.b.tg;if(seen.has(k))continue;seen.add(k);br.push(`<li>${nationLink(b.id,nameOf(b.id),b.id===me)} <span class="hint">traded with ${esc(b.b.tn||nameOf(b.b.tg))} on ${esc(fmtDate(b.b.t))}</span></li>`);}
  return `<div class="sx">${intro}
    <section class="sx-sec"><h2 class="h2">Your sanctions</h2>${mineRows?`<ul class="sx-list">${mineRows}</ul>`:'<p class="hint">You have laid no sanctions.</p>'}${form}</section>
    <section class="sx-sec"><h2 class="h2">Sanctions on ${esc(n.name)}</h2>${onRows?`<ul class="sx-list">${onRows}</ul>`:'<p class="hint">No nation has sanctioned you.</p>'}</section>
    <section class="sx-sec"><h2 class="h2">The Assembly’s sanctions</h2>${asm?`<ul class="sx-list">${asm}</ul>`:'<p class="hint">The Assembly has put no nation under sanctions.</p>'}<p class="hint">Any member may propose sanctions on one nation in the Assembly; they need two votes for every one against, and last ${Math.round(ASM_SANC/DAY)} days. <button type="button" class="linkish small" data-act="go" data-v="assembly">Open the Assembly</button></p>
      ${br.length?`<h3 class="h3">Sanctions breakers</h3><ul class="sx-br">${br.join('')}</ul>`:''}</section>
    ${typeof cuUnionMini==='function'?cuUnionMini(n,now):''}</div>`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="sx-"]');if(!el||!S.nation)return;const a=el.dataset.act,id=el.dataset.id||'';
  if(a==='sx-emb'){S.sxAsk={id,k:'emb'};S.sxMsg='';render();requestAnimationFrame(()=>{const b=document.querySelector('[data-act="sx-emb-yes"]');if(b)try{b.focus();}catch(x){}});return;}
  if(a==='sx-emb-yes'){sxEmbargo(id);return;}
  if(a==='sx-no'){S.sxAsk=null;render();return;}
  if(a==='sx-ban'){sxBan1(id,el.dataset.r);return;}
  if(a==='sx-lift'){sxLift(id,el.dataset.r||'');return;}
  if(a==='sx-go'){S.sxPick=id;S.sxAsk=null;S.sxMsg='';AL.tab='sanctions';go('diplomacy');return;}
  if(a==='sx-peace'){S.sxPeace={...(S.sxPeace||{}),[id]:!!el.checked};return;}
});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.act==='sx-pick'){S.sxPick=t.value;S.sxAsk=null;S.sxMsg='';render();}});
/* a peace offer can carry the pledge to lift your sanctions on them (kept by the commit hook above) */
peaceButtons=(f=>function(x,ws,small){const h=f.apply(this,arguments);try{if(!x||ws.iOffered||!sxHas(myId(),x.id))return h;const on=!(S.sxPeace&&S.sxPeace[x.id]===false);
  return h+`<label class="sx-peace"><input type="checkbox" data-act="sx-peace" data-id="${esc(x.id)}"${on?' checked':''}> Lift my sanctions on them with the peace</label>`;}catch(e){return h;}})(peaceButtons);
offerPeace=(f=>function(id){S.sxPeaceArm=sxHas(myId(),id)&&!(S.sxPeace&&S.sxPeace[id]===false)?id:null;try{return f.apply(this,arguments);}finally{S.sxPeaceArm=null;}})(offerPeace);

/* ── edicts the sanctions bring (follow-ups only: the desk gets them when something happens) ── */
const SX_ISSUES=[
{id:'sx-hit',c:'world',t:'The Embargo Bites',q:'{NB} has laid an embargo on {N}. Ships turn back at the border, contracts lapse, and the {D} chamber of commerce has sent a delegation of very unhappy importers to the {L}.',o:[
 {t:'“We ration what we have and wait them out,” says supply minister Hedda Strand. “An embargo hurts them too. Whoever blinks first loses.”',e:{safety:1,happy:-2,econ:-1},fx:'{D} shops ration imported goods, and a black-market trade in coffee flourishes'},
 {t:'“Every door they close, we knock on two others,” says trade envoy Marcus Oyelaran. “Send delegations to every capital that will have us.”',e:{econ:1,wealth:-1,b:{commerce:2}},dmst:{goods:-20},fx:'{D} trade delegations criss-cross the region, smiling hard'},
 {t:'“Take it to the Assembly,” says foreign secretary Ines Barrow. “An embargo on a peaceful nation is an outrage. Let the region say so.”',e:{pol:1,civil:1},fx:'{N} complains loudly to every member of the Assembly about {NB}’s embargo'},
 {t:'“Then we embargo them back,” growls defence minister Ruslan Kade. “Nobody sanctions {N} for free.”',e:{mil:1,safety:1,econ:-2,wealth:-1},fx:'{D} newspapers print maps of {NB} with “CLOSED” stamped across them'}]},
{id:'sx-smuggle',c:'econ',t:'Goods by Moonlight',q:'With sanctions on {N}, smugglers have appeared in every harbour, offering what the embargo keeps out at three times the price. Customs officers report that some of them are wearing customs uniforms.',o:[
 {t:'“Arrest the lot,” says customs chief Pieter Vos. “Sanctions or not, the law is the law.”',e:{safety:2,corrupt:-2,happy:-1},fx:'{D} customs seize a warehouse of contraband and auction it for charity'},
 {t:'“Look the other way,” says trade minister Celia Marr. “Our factories need parts, and the smugglers pay their parking fines.”',e:{econ:2,corrupt:3,safety:-1},dmst:{goods:25,iron:10},fx:'smuggled goods keep {D} factories running, and nobody asks where they came from'},
 {t:'“Tax them,” says treasury official Arjun Mehta. “If they will trade, let the state take its share.”',e:{tax:2,corrupt:1,wealth:1},fx:'{N} licenses its smugglers, who now carry receipts'}]},
{id:'sx-lobby',c:'econ',t:'The Exporters’ Lament',q:'Since {N} sanctioned {NB}, the {D} exporters who sold to them have lost their best customer. They have parked their empty lorries outside the {L}, engines running, in protest.',o:[
 {t:'“The sanctions stand,” says the foreign secretary. “Patriotism has a price, and it is paid in lorries.”',e:{pol:1,econ:-1,wealth:-1},fx:'empty {D} lorries circle the {L} in protest, honking in unison'},
 {t:'“Compensate them from the treasury,” says the trade minister. “They should not carry the nation’s policy alone.”',e:{happy:1,tax:1,b:{commerce:2}},dmst:{goods:-30},fx:'{D} exporters receive compensation cheques, and go home quietly'},
 {t:'“Help them find new markets,” says the commerce secretary. “Every customer we lose is a customer someone else can become.”',e:{econ:1,b:{commerce:1}},fx:'{D} exporters set off on a trade fair tour with free samples'}]},
{id:'sx-asm',c:'world',t:'By Order of the Assembly',q:'The Assembly has put {N} under sanctions. Every member’s trade with us now pays a heavy levy, and some have stopped trading with us altogether. The {L} is asked how {N} should answer.',o:[
 {t:'“We bow to the region, and mend our ways,” says foreign secretary Lena Haugland. “Sanctions end. Grudges need not.”',e:{pol:2,civil:1,mil:-1},fx:'{N} promises the Assembly to behave, in writing, in triplicate'},
 {t:'“We defy them,” says the {L}. “Let them see how long they last without us.”',e:{mil:1,safety:1,econ:-2,happy:-1},fx:'{D} flags fly from every crane in every harbour, out of defiance'},
 {t:'“Court the members one by one,” says envoy Tomas Reyes. “A sanction is only as strong as its weakest member.”',e:{econ:1,corrupt:1},dmst:{goods:-25},fx:'{D} envoys tour the region with hampers and a list of members who might be tempted'}]},
{id:'sx-named',c:'world',t:'Named and Shamed',q:'The Assembly has named {N} a sanctions breaker for trading with the very nation it sanctioned. The region’s press is having a field day, and three ambassadors have cancelled their dinner plans with us.',o:[
 {t:'“End the deals, apologise, and move on,” says foreign secretary Ada Lindqvist. “A reputation takes years to build.”',e:{pol:1,econ:-1},fx:'{N} apologises to the Assembly, and quietly ends a few contracts'},
 {t:'“A nation must trade to live,” says trade minister Oskar Brandt. “Let them shame us. Our granaries are full.”',e:{econ:2,wealth:1,pol:-2},fx:'{D} merchants keep trading, and wear the label with a certain swagger'}]}
];
for(const is of SX_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;}
function sxDue(n,now){
  if(OBS||!n||n.npc||!Array.isArray(n.inbox)||S.mode!=='world')return [];const me=myId(),out=[];
  const onDesk=id=>n.inbox.some(x=>x.id===id),recent=(id,d)=>(n.answered||[]).some(a=>a.id===id&&now-(+a.t||0)<d);
  /* laid on you */
  if(!onDesk('sx-hit')&&!recent('sx-hit',10*DAY))for(const [id,r] of tradeDocs()){if(id===me)continue;const e=r.emb&&r.emb[me];if(e&&now-e.t<5*DAY&&e.t>(n.founded||0)){out.push({id:'sx-hit',at:e.t,nb:id});break;}}
  const hit=tradeDocs().some(([id,r])=>id!==me&&((r.emb&&r.emb[me]&&now-r.emb[me].t>2*DAY)||(r.exb&&r.exb[me]&&Object.values(r.exb[me]).some(t=>now-t>2*DAY))));
  if(hit&&!onDesk('sx-smuggle')&&!recent('sx-smuggle',12*DAY))out.push({id:'sx-smuggle',at:now-60000});
  /* laid by you */
  for(const id of Object.keys(n.emb||{})){const e=n.emb[id];if(now-e.t>DAY&&now-e.t<6*DAY&&!onDesk('sx-lobby')&&!recent('sx-lobby',14*DAY)){out.push({id:'sx-lobby',at:e.t+DAY,nb:id});break;}}
  for(const m of sxAsmOn(now))if(m.tg===me&&!onDesk('sx-asm')&&!recent('sx-asm',10*DAY)){out.push({id:'sx-asm',at:m.a});break;}
  const b=sxCleanB(n.sxb).pop();if(b&&now-b.t<5*DAY&&!onDesk('sx-named')&&!recent('sx-named',10*DAY))out.push({id:'sx-named',at:b.t});
  return out.slice(0,2);
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=[];try{if(m&&Array.isArray(m.inbox)&&deskN(m.inbox)<EDICT_KEEP)due=sxDue(m,now);}catch(e){console.warn('sanctions',e);}if(!due.length)return m;
  const out=m===n?clone(m):m;for(const x of due)if(deskN(out.inbox)<EDICT_KEEP)out.inbox.push(x);return out;
})(syncInbox);
/* ── honours ── */
achDef('dip','dip-sx-curtain','s','Iron Curtain','Hold embargoes on three nations at once.',3,x=>Object.keys((x.n&&x.n.emb)||{}).length,{mp:1});
achDef('dip','dip-sx-hold','s','Hold the Line','Keep an embargo in place for thirty days.',30,x=>Math.max(0,...Object.values((x.n&&x.n.emb)||{}).map(e=>Math.floor((x.now-e.t)/DAY))),{mp:1});
achDef('dip','dip-sx-peace','b','Peace Dividend','Lift your sanctions on a nation as a term of peace.',1,x=>aT(x,'log:sxpeace'),{mp:1});
achDef('dip','dip-sx-break','b','Sanctions Breaker','Go on trading with a nation the Assembly has put under sanctions.',1,x=>((x.n&&x.n.sxb)||[]).length,{mp:1,sec:'Some laws are made to be tested.'});
achDef('dip','dip-cu-reserve','g','Reserve Currency','Have three nations use your currency at once.',3,x=>typeof cuMembers==='function'&&x.me?cuMembers(x.id||myId()).length:0,{mp:1});
for(const [k,v] of Object.entries({'Sanctions':'Sanctions','Your sanctions':'Vos sanctions','Sanction a nation':'Sanctionner une nation','Lay an embargo…':'Imposer un embargo…','Lay the embargo':'Imposer l’embargo','Lift the embargo':'Lever l’embargo','Embargo':'Embargo','Embargo on you':'Embargo contre vous','Under sanctions':'Sous sanctions','Sanctions breakers':'Briseurs de sanctions','The Assembly’s sanctions':'Les sanctions de l’Assemblée','Or ban one export':'Ou interdire une exportation','Propose a trade agreement':'Proposer un accord commercial','Lift my sanctions on them with the peace':'Lever mes sanctions avec la paix'}))if(typeof FR_UI==='object'&&!(k in FR_UI))FR_UI[k]=v;
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.SX=()=>({SX_MIN,SX_BAN_MIN,SX_MAX,SX_NEW,SX_LEVY,SX_GRACE,sxPause,sxDealWhy,sxEmb,sxBan,sxBans,sxHas,sxAsmOn,sxMember,sxLevyOf,sxBreakersLive,sxBreakersNamed,sxEmbargo,sxBan1,sxLift,sxLiftWhy,sxTarget,sxTab,sxDue,sxCleanEmb,sxCleanExb,sxCleanB,SX_ISSUES});}catch(e){}

/* ───────── currency unions (1 December 2026, financial warfare idea 14) ─────────
   A nation may let others use its currency, and a weaker one may adopt it. The issuer offers (n.cuo {id: t}, at most
   CU_UN_MAX members); the adopter accepts (n.cuu {a: issuer, t}); the union stands while both records say so. Its
   member then shows the issuer's currency (cuOf, cuE: name, notes, value and prestige) everywhere but its own
   Customise page, trades with the issuer at par and 5% more freely, and the issuer gains influence: the daily
   currency job adds CU_UN_BONUS prestige for each member (at most CU_UN_TOP). The issuer may withdraw its currency at
   any moment (n.cuw {id: t}, kept a fortnight): its former member's own currency then takes a shock for a week
   (CU_UN_SHOCK prestige in the job). A member that leaves by itself (n.cul {a, t}) takes a smaller one for three days.
   That is the leverage: a union is a favour, and a favour can be taken back. */
const CU_UN_MAX=4,CU_UN_BONUS=2,CU_UN_TOP=6,CU_UN_SHOCK=15,CU_UN_LEAVE=8,CU_UN_FLOW=0.05,CU_UN_OFFER=7*DAY;
function cuUnClean(v,max){if(!v||typeof v!=='object'||Array.isArray(v))return null;const o={};for(const k of Object.keys(v).slice(0,max||12))if(sxIdOk(k)&&Number.isFinite(v[k]))o[k]=v[k];return Object.keys(o).length?o:null;}
NORM_HOOKS.push((n,d)=>{if(!d)return;const o=cuUnClean(d.cuo,CU_UN_MAX+4);if(o)n.cuo=o;const w=cuUnClean(d.cuw);if(w)n.cuw=w;
  if(d.cuu&&sxIdOk(d.cuu.a)&&Number.isFinite(d.cuu.t))n.cuu={a:d.cuu.a,t:d.cuu.t};if(d.cul&&sxIdOk(d.cul.a)&&Number.isFinite(d.cul.t))n.cul={a:d.cul.a,t:d.cul.t};});
/* the issuer whose currency a nation uses, or '' (both records must agree) */
function cuIssuerOf(id){const B=sxRec(id);if(!B||!B.cuu)return '';const A=sxRec(B.cuu.a);return A&&A.cuo&&Number.isFinite(A.cuo[id])&&B.cuu.t>=A.cuo[id]?B.cuu.a:'';}
function cuMembers(id){const A=sxRec(id);if(!A||!A.cuo)return [];return Object.keys(A.cuo).filter(m=>cuIssuerOf(m)===id);}
const cuSame=(a,b)=>!!a&&!!b&&(cuIssuerOf(a)===b||cuIssuerOf(b)===a||(cuIssuerOf(a)&&cuIssuerOf(a)===cuIssuerOf(b)));
/* a member shows the issuer's currency everywhere but its own Customise page (where its own design waits) */
cuOf=(f=>function(n){try{if(n&&S.view!=='customise'){const id=n===S.nation?myId():Object.keys(S.world||{}).find(k=>S.world[k]===n);const u=id&&cuIssuerOf(id),I=u&&sxRec(u);if(I)return Object.assign({},f(I),{un:u});}}catch(e){}return f.apply(this,arguments);})(cuOf);
/* why an offer, an adoption, a withdrawal or a departure cannot go ahead */
function cuUnWhy(kind,id){
  const me=myId(),x=findNation(id),n=S.nation;if(!x||x.me)return 'Choose a nation.';if(x.npc)return 'Computer nations keep their own currencies.';
  if(typeof warWith==='function'&&warWith(id).war)return `You are at war with ${x.n.name}.`;
  if(sxEmb(me,id)||sxEmb(id,me))return `An embargo stands between you and ${x.n.name}.`;
  const pm=(cuE(me)||{}).p,pt=(CU.pub&&CU.pub.n[id]||{}).p;
  if(kind==='offer'){
    if(cuIssuerOf(me))return 'You use another nation’s currency: you cannot lend yours while you do.';
    if(cuIssuerOf(id))return `${x.n.name} already uses another nation’s currency.`;
    if(cuMembers(id).length)return `${x.n.name} lends its own currency to others.`;
    if(Object.keys(n.cuo||{}).length>=CU_UN_MAX)return `Your currency may be used by at most ${CU_UN_MAX} nations.`;
    if(!(pm>0))return 'Your currency needs a published rating first.';
    if(Number.isFinite(pt)&&pt>=pm)return `${x.n.name}’s currency commands as much confidence as yours: only a weaker currency is given up for a stronger one.`;
    if(n.cuo&&n.cuo[id])return `You have already offered ${x.n.name} your currency.`;
  }
  if(kind==='adopt'){const X=sxRec(id);
    if(!(X&&X.cuo&&X.cuo[me]))return `${x.n.name} has not offered you its currency.`;
    if(Date.now()-X.cuo[me]>CU_UN_OFFER&&!(n.cuu&&n.cuu.a===id))return 'That offer has lapsed.';
    if(cuIssuerOf(me))return 'You already use another nation’s currency. Leave that union first.';
    if(cuMembers(me).length)return 'Other nations use your currency: you cannot give it up while they do.';
  }
  return '';
}
function cuUnOffer(id){const w=cuUnWhy('offer',id);if(w){S.cuMsg=w;render();return;}const n=clone(S.nation),now=Date.now();n.cuo={...(n.cuo||{}),[id]:now};n.log.unshift({t:now,k:'cuoffer',a:id,b:nameOf(id)});n.log=n.log.slice(0,60);commit(n);saveSoon();S.cuMsg='';render();toast(`${nameOf(id)} may now adopt your currency. The offer stands ${Math.round(CU_UN_OFFER/DAY)} days.`);}
function cuUnAdopt(id){const w=cuUnWhy('adopt',id);if(w){S.cuMsg=w;render();return;}const n=clone(S.nation),now=Date.now();n.cuu={a:id,t:now};delete n.cul;n.log.unshift({t:now,k:'cuadopt',a:id,b:nameOf(id)});n.log=n.log.slice(0,60);commit(n);saveSoon();S.cuMsg='';render();toast(`${n.name} now uses the currency of ${nameOf(id)}.`);}
function cuUnWithdraw(id){if(!(S.nation.cuo&&S.nation.cuo[id]))return;const was=cuIssuerOf(id)===myId(),n=clone(S.nation),now=Date.now(),o={...n.cuo};delete o[id];if(Object.keys(o).length)n.cuo=o;else delete n.cuo;
  if(was){n.cuw={...(n.cuw||{}),[id]:now};n.log.unshift({t:now,k:'cuwithdraw',a:id,b:nameOf(id)});n.log=n.log.slice(0,60);}
  S.cuAsk=null;commit(n);saveSoon();S.cuMsg='';render();toast(was?`Your currency is withdrawn from ${nameOf(id)}. Theirs will take a week to recover.`:`The offer to ${nameOf(id)} is withdrawn.`);}
function cuUnLeave(){const u=cuIssuerOf(myId())||(S.nation.cuu&&S.nation.cuu.a);if(!u)return;const n=clone(S.nation),now=Date.now();delete n.cuu;if(cuIssuerOf(myId()))n.cul={a:u,t:now};n.log.unshift({t:now,k:'culeave',a:u,b:nameOf(u)});n.log=n.log.slice(0,60);S.cuAsk=null;commit(n);saveSoon();S.cuMsg='';render();toast(`${n.name} has its own currency again.`);}
/* a member whose issuer withdrew: its own record lets the union go, and says so once */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||OBS||!n.cuu)return [];const me=myId(),A=sxRec(n.cuu.a);
  if(A&&A.cuo&&Number.isFinite(A.cuo[me]))return [];if(!A&&now-n.cuu.t<DAY)return [];
  const nm=nameOf(n.cuu.a);delete n.cuu;return [`${nm} has withdrawn its currency from ${n.name}. Your own currency is back, and will take a week to regain confidence.`];
});

/* the Bureau's section, and a word on the Sanctions tab */
function cuUnionHTML(n,me0,now){
  const me=myId(),u=cuIssuerOf(me),mem=cuMembers(me),offers=[];
  for(const [id,r] of tradeDocs())if(id!==me&&r.cuo&&Number.isFinite(r.cuo[me])&&now-r.cuo[me]<CU_UN_OFFER&&u!==id)offers.push(id);
  const pend=Object.keys(n.cuo||{}).filter(id=>!mem.includes(id)),ask=S.cuAsk;
  const head=`<section class="section cu-un" id="cu-un"><h2 class="h2">Currency union</h2><p class="hint">A nation may let others use its currency. Its members trade with it at par and ${Math.round(CU_UN_FLOW*100)}% more freely, and its prestige rises ${CU_UN_BONUS} points for each (at most ${CU_UN_TOP}). It may withdraw its currency at any moment, and its former member’s own then takes a week to recover (${CU_UN_SHOCK} points of prestige): a union is a favour that can be taken back.</p>${S.cuMsg?`<p class="err" role="alert">${esc(S.cuMsg)}</p>`:''}`;
  let body='';
  if(u){body+=`<div class="paper cu-un-b"><p><b>${esc(n.name)} uses the currency of ${nationLink(u,nameOf(u),false)}.</b> Since ${esc(fmtDate(n.cuu.t))}. Your own design waits on the Customise page for the day you leave.</p>${ask==='leave'?`<div class="sx-ask"><p>Leave the union? Your own currency returns, with ${CU_UN_LEAVE} points of prestige lost for three days.</p><div class="row"><button type="button" class="btn danger sm" data-act="cu-un-leave-yes">Leave the union</button><button type="button" class="linkish small" data-act="cu-un-no">Stay</button></div></div>`:`<button type="button" class="btn ghost sm" data-act="cu-un-leave">Leave the union…</button>`}</div>`;}
  if(mem.length)body+=`<div class="paper cu-un-b"><p><b>${mem.length===1?'One nation uses':mem.length+' nations use'} your currency:</b> your prestige gains ${Math.min(CU_UN_TOP,mem.length*CU_UN_BONUS)} points.</p><ul class="sx-list">${mem.map(id=>`<li class="sx-row"><div class="sx-row-h"><b>${nationLink(id,nameOf(id),false)}</b></div><div class="row sx-acts">${ask==='w:'+id?`<span class="hint">Withdraw it? Their own currency takes a week to recover.</span><button type="button" class="btn danger sm" data-act="cu-un-w-yes" data-id="${esc(id)}">Withdraw your currency</button><button type="button" class="linkish small" data-act="cu-un-no">Keep it</button>`:`<button type="button" class="btn ghost sm" data-act="cu-un-w" data-id="${esc(id)}">Withdraw…</button>`}</div></li>`).join('')}</ul></div>`;
  if(offers.length&&!u)body+=`<div class="paper cu-un-b"><p><b>Offers to ${esc(n.name)}</b></p><ul class="sx-list">${offers.map(id=>{const w=cuUnWhy('adopt',id);return `<li class="sx-row"><div class="sx-row-h"><b>${nationLink(id,nameOf(id),false)}</b> offers you its currency</div><p class="hint">You would show its notes and its confidence, trade with it at par, and depend on its goodwill: it can withdraw its currency whenever it likes.</p><div class="row sx-acts"><button type="button" class="btn sm" data-act="cu-un-adopt" data-id="${esc(id)}"${w?` disabled title="${esc(w)}"`:''}>Adopt its currency</button>${w?`<span class="hint">${esc(w)}</span>`:''}</div></li>`;}).join('')}</ul></div>`;
  if(!u){const pick=S.cuUnPick||'',cand=allNations().filter(x=>!x.npc),w=pick?cuUnWhy('offer',pick):'';
    body+=`<div class="paper cu-un-b"><p><b>Lend your currency</b></p><div class="row"><label class="sr" for="cu-un-pick">Nation</label><select class="input" id="cu-un-pick" data-act="cu-un-pick"><option value="">Choose a nation…</option>${cand.map(x=>`<option value="${esc(x.id)}"${x.id===pick?' selected':''}>${esc(x.n.name)}</option>`).join('')}</select><button type="button" class="btn sm" data-act="cu-un-offer" data-id="${esc(pick)}"${!pick||w?' disabled':''}>Offer your currency</button></div>${w?`<p class="hint">${esc(w)}</p>`:''}${pend.length?`<p class="hint">Waiting: ${pend.map(id=>`${esc(nameOf(id))} <button type="button" class="linkish small" data-act="cu-un-w-yes" data-id="${esc(id)}">withdraw the offer</button>`).join(' · ')}</p>`:''}</div>`;}
  return head+body+'</section>';
}
function cuUnionMini(n,now){const me=myId(),u=cuIssuerOf(me),mem=cuMembers(me);if(!u&&!mem.length)return '';
  return `<section class="sx-sec"><h2 class="h2">Currency union</h2><p class="hint">${u?`${esc(n.name)} uses the currency of ${esc(nameOf(u))}, who can withdraw it at any moment.`:`${esc(list(mem.map(nameOf)))} ${mem.length===1?'uses':'use'} your currency: withdrawing it is leverage.`} <button type="button" class="linkish small" data-act="go" data-v="exchange" data-t="yours" data-lever="union">The Foreign Exchange Bureau</button></p></section>`;}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="cu-un-"]');if(!el||!S.nation)return;const a=el.dataset.act,id=el.dataset.id||'';
  if(a==='cu-un-offer'){cuUnOffer(id);return;}if(a==='cu-un-adopt'){cuUnAdopt(id);return;}
  if(a==='cu-un-w'){S.cuAsk='w:'+id;render();return;}if(a==='cu-un-w-yes'){cuUnWithdraw(id);return;}
  if(a==='cu-un-leave'){S.cuAsk='leave';render();return;}if(a==='cu-un-leave-yes'){cuUnLeave();return;}
  if(a==='cu-un-no'){S.cuAsk=null;render();return;}
});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.act==='cu-un-pick'){S.cuUnPick=t.value;S.cuMsg='';render();}});
HAP_SOURCES.push((x,now)=>{const out=[],nm=nationLink(x.id,x.n.name,x.me);
  for(const l of x.n.log||[]){if(now-l.t>14*DAY)break;const t=findNation(l.a),tg=t?nationLink(t.id,t.n.name,t.me):esc(l.b||'a former nation');
    if(l.k==='cuadopt')out.push({t:l.t,txt:`${nm} adopted the currency of ${tg}.`});else if(l.k==='cuwithdraw')out.push({t:l.t,txt:`${nm} withdrew its currency from ${tg}.`});else if(l.k==='culeave')out.push({t:l.t,txt:`${nm} left its currency union with ${tg}.`});}
  return out;});
logLine=(f=>function(l,n){if(l){const tg=()=>{const t=findNation(l.a);return t?t.n.name:(l.b||'a former nation');};
  if(l.k==='cuoffer')return `${tg()} was offered the use of ${n.name}’s currency.`;if(l.k==='cuadopt')return `The currency of ${tg()} was adopted.`;if(l.k==='cuwithdraw')return `The currency was withdrawn from ${tg()}.`;if(l.k==='culeave')return `The currency union with ${tg()} was left.`;}
  return f.apply(this,arguments);})(logLine);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.CUN=()=>({CU_UN_MAX,CU_UN_BONUS,CU_UN_TOP,CU_UN_SHOCK,CU_UN_LEAVE,CU_UN_FLOW,cuIssuerOf,cuMembers,cuSame,cuUnWhy,cuUnOffer,cuUnAdopt,cuUnWithdraw,cuUnLeave,cuUnionHTML});}catch(e){}

/* ── The Office (4 Dec 2026): a crimson edict after the tenth decision, and the room it builds ──
   Once a nation has made ten decisions (decisions(n), the vetoes not counted), an edict in royal crimson arrives: the
   head of government still works from a borrowed desk, and needs an office (a throne room, under the monarchy law).
   Its five answers are five rooms, drawn from what the government is (classify: the 27 types, OFC_RANGE), so a
   corporate state may get a boardroom but never a bunker. Laws widen the choice: the monarchy puts the Throne Room
   first, a state religion brings the Sanctum, direct democracy the People's Circle. The answer is kept in n.ofc
   {r: room, t: when, c: the government type then (CATS)}, shared, as visitors see the room.
   The room shows on the Overview, under the script, for its own player and visitors alike (ofcCard): a picture of the
   office (click: what it is), and a button into it, a full-screen view like the Script Studio's (ofcOpen) with the
   day, dusk and night. The pictures are drawn once (/office/<room>.webp, the light in /office/fx_<room>_*.svg); the
   nation's own flags and arms and its leader, drawn from above out of the portrait editor's pieces (/office/leader-*.json),
   are laid over them in a picture made here (ofcOv). Vetoed, the edict comes back three days later. */
const OFC_ID='ofc-seat',OFC_MIN=10,OFC_V='13',OFC_DIR='/office/';
/* [name, what the player goes into, what it is] */
const OFC_ROOMS={
  oval:['Oval Office','office','An oval room with a partners desk, the flags either side of it and the rose garden through the windows: the room every republic is run from.'],
  throne:['Throne Room','throne room','A long hall of black and white marble, a red carpet the length of it and the throne at the end, on a dais under the standard.'],
  glass:['Glass Office','office','Glass, light oak and a view of the water: a round table for working lunches, a rug with the arms on it and nothing to hide.'],
  bunker:['Bunker','bunker','Under the ground, behind a steel door: the situation map, the command console and a cot for the long nights.'],
  squat:['Squat','squat','An old warehouse by the tracks, taken over: a door on crates for a desk, string lights, salvaged couches and the arms on a banner.'],
  board:['Boardroom','boardroom','The top floor of the tallest tower in the capital: a walnut table for twelve, the quarter’s figures glowing in the middle of it and a helipad next door.'],
  committee:['Committee Hall','committee hall','A horseshoe table in green baize with a microphone at every seat, and the presidium at the head in red cloth, under the banners.'],
  gilded:['Gilded Study','study','Marble inlaid with gold, a leopard rug before the desk, the reserves in an open vault, a shark in the wall and a pool in the garden.'],
  atrium:['Sunlit Atrium','atrium','A courtyard under a glass roof: a fountain, lemon and orange trees, a desk under the vine and benches for anyone who comes to be heard.'],
  parlour:['Nanny’s Parlour','parlour','A warm fire, a pot of tea, the knitting by the rocking chair and the house rules on the bureau. The nation is a family, and this is its front room.'],
  patriarch:['Patriarch’s Study','study','Dark panelling, a leather wing chair, a globe, the hound asleep by the fire and a rug with the arms before the desk.'],
  circle:['People’s Circle','circle','A round hall where everyone sits in the circle. The leader’s seat is one cushion among the rest: there is no head of the table, because there is no table.'],
  sanctum:['Sanctum','sanctum','A nave of pews and pillars, coloured light on the stone and the leader’s high chair behind the altar.']};
/* the five rooms each type of government is offered, in order */
const OFC_RANGE={
  'Inoffensive Centrist Democracy':'oval glass committee patriarch atrium','Conservative Democracy':'oval patriarch gilded committee glass',
  'Moralistic Democracy':'oval patriarch sanctum parlour committee','Authoritarian Democracy':'oval bunker patriarch committee gilded',
  'New York Times Democracy':'oval bunker glass committee patriarch','Scandinavian Liberal Paradise':'glass atrium circle committee parlour',
  'Liberal Democratic Socialists':'glass committee circle atrium parlour','Capitalist Paradise':'glass board oval gilded atrium',
  'Corporate Bordello':'board gilded glass oval atrium','Capitalizt':'board glass gilded atrium squat',
  'Corporate Police State':'board gilded oval glass patriarch','Compulsory Consumerist State':'board glass gilded parlour oval',
  'Iron Fist Consumerists':'board gilded oval patriarch glass','Free-Market Paradise':'board glass atrium gilded oval',
  'Iron Fist Socialists':'committee bunker oval patriarch gilded','Democratic Socialists':'committee circle glass atrium oval',
  'Psychotic Dictatorship':'bunker gilded patriarch committee oval','Libertarian Police State':'bunker oval board glass committee',
  'Tyranny by Majority':'bunker circle committee oval patriarch','Corrupt Dictatorship':'gilded bunker board oval patriarch',
  'Benevolent Dictatorship':'atrium oval glass parlour patriarch','Mother Knows Best State':'parlour atrium committee glass oval',
  'Father Knows Best State':'patriarch oval gilded committee parlour','Left-wing Utopia':'circle atrium committee glass squat',
  'Civil Rights Lovefest':'circle glass atrium parlour squat','Left-Leaning College State':'circle squat glass committee atrium',
  'Anarchy':'squat circle atrium glass committee'};
function ofcRange(n){
  const cat=classify(n.s),p=pol(n),want=[];
  let r=(OFC_RANGE[cat]||OFC_RANGE['Inoffensive Centrist Democracy']).split(' ').filter(k=>k!=='throne');
  if(p.monarchy){r.unshift('throne');want.push('throne');}
  for(const [law,k] of [['stateReligion','sanctum'],['directDemocracy','circle']])if(p[law]){want.push(k);if(!r.includes(k))r.splice(4,0,k);}
  while(r.length>5){let i=r.length-1;while(i>0&&want.includes(r[i]))i--;r.splice(i,1);}
  return r;
}
/* the answers: what each adviser says, and what comes of it */
const OFC_SAY={
  oval:['“An oval room, a partners desk and the flag either side of it,” says Interior Minister {INT}. “The {L} should govern from the room every republic is run from.”','the {L} moves into an Oval Office in {CAP}, the flags either side of the desk'],
  throne:['“A throne room,” says the Lord Chamberlain. “Marble, a red carpet the length of the hall, and the throne at the end of it, under the standard.”','the {L} takes the throne in a new Throne Room in {CAP}'],
  glass:['“Glass, light oak and a view of the water,” says Works Minister {WRK}. “An office with nothing to hide.”','the {L} moves into a Glass Office by the water in {CAP}'],
  bunker:['“Under the ground, behind a steel door,” says Defence Minister {DEF}. “Let anyone who wants the {L} try to find the way in.”','the {L} governs from a Bunker under {CAP}, behind a steel door'],
  squat:['“No palace at all,” says a voice from the back of the room. “Take the old warehouse by the tracks. The {L} should work where the people live.”','the {L} sets up in a Squat by the tracks in {CAP}'],
  board:['“The top floor of the tallest tower in {CAP},” says Finance Minister {FIN}. “A table for twelve, the markets on the wall and a helipad next door.”','the {L} chairs {N} from a Boardroom at the top of a tower in {CAP}'],
  committee:['“A hall for the committee,” says the Clerk of the Committees. “A horseshoe table, a microphone at every seat and the presidium at the head. The {L} chairs; the committee decides.”','the {L} chairs the committee from a new Committee Hall in {CAP}'],
  gilded:['“Gold,” says the {L}’s brother-in-law, who owns a building firm. “Marble and gold, a vault for the reserves and a pool for the summer. Leave the bill to me.”','the {L} moves into a Gilded Study in {CAP}, with a vault and a pool'],
  atrium:['“A courtyard under a glass roof,” says Culture Minister {CUL}. “A fountain, lemon trees, and benches for anyone who comes to be heard.”','the {L} governs from a Sunlit Atrium in {CAP}, its benches open to all'],
  parlour:['“A parlour,” says Health Minister {HEA}. “A warm fire, a pot of tea and the house rules on the bureau. {N} is a family, and this is its front room.”','the {L} keeps house in a Parlour in {CAP}, with the kettle always on'],
  patriarch:['“A study,” says the {L}’s oldest adviser. “Oak panelling, a leather chair, the hound by the fire. A nation needs a firm hand and a quiet room to use it in.”','the {L} governs from a Patriarch’s Study in {CAP}, the hound asleep by the fire'],
  circle:['“A round hall, where everyone sits in the circle, the {L} too,” says a delegate of the people. “No head of the table, because there is no table.”','the {L} takes a seat in the People’s Circle in {CAP}, one cushion among the rest'],
  sanctum:['“A sanctum,” says the High Prelate. “Pews, an altar and coloured light on the stone. Let the {L} govern where the faithful pray.”','the {L} governs from a Sanctum in {CAP}, behind the altar']};
const OFC_ISSUES=[{id:OFC_ID,c:'gov',t:'{OFT}',q:'{OFQ}',o:[1,2,3,4,5].map(k=>({t:'{OF'+k+'}',e:{ofc:k},fx:'{OFX'+k+'}'}))}];
/* its number comes after the next wonders' edicts (GWS_ISSUES, further down), where it is put in the archive */
function ofcText(k,n){
  const mon=!!pol(n).monarchy,R=ofcRange(n),cat=classify(n.s);
  if(k==='T')return mon?'The {L} Needs a Throne Room':'The {L} Needs an Office';
  if(k==='Q')return 'Ten decisions into the reign, the Palace Steward has noticed what nobody else had: the {L} still governs from a borrowed desk in a corridor of {CAP}. A {L} needs '+(mon?'a throne room':'a proper office')+'. The Steward has drawn up five plans, each one fit for '+(/^[AEIOU]/.test(cat)?'an ':'a ')+cat+', and whichever the {L} chooses will be built at once. It is where every edict from now on will be signed.';
  const x=k[0]==='X',i=+(x?k.slice(1):k)-1,room=R[i];
  return room&&OFC_SAY[room]?OFC_SAY[room][x?1:0]:'';
}
fill=(f=>function(s,n,x){
  if(typeof s==='string'&&s.indexOf('{OF')>=0)try{const m=n||S.nation;if(m&&m.s)s=s.replace(/\{OF(T|Q|X?[1-5])\}/g,(a,k)=>ofcText(k,m));}catch(e){}
  return f.apply(this,[s,...[].slice.call(arguments,1)]);
})(fill);
applyEffects=(f=>function(n,e){
  if(!(e&&typeof e==='object'&&'ofc' in e))return f.apply(this,arguments);
  let room=null;try{room=ofcRange(n)[(e.ofc|0)-1];}catch(err){}
  const rest=Object.assign({},e);delete rest.ofc;const r=f.call(this,n,rest);
  try{if(n&&!n.npc&&OFC_ROOMS[room])n.ofc={r:room,t:Date.now(),c:CATS.indexOf(classify(n.s))};}catch(err){}
  return r;
})(applyEffects);
function ofcDue(n,now){
  if(OBS||!n||n.npc||n.ofc||!Array.isArray(n.inbox)||decisions(n)<OFC_MIN)return null;
  if(n.inbox.some(x=>x&&x.id===OFC_ID))return null;
  const A=Array.isArray(n.answered)?n.answered:[];
  if(A.some(a=>a&&a.id===OFC_ID&&(a.o>=0||now-(+a.t||0)<3*DAY)))return null;
  let last=0;for(const a of A)if(a&&+a.t>last)last=+a.t;
  return {id:OFC_ID,at:last&&last<now?last:now};
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=null;try{if(m&&Array.isArray(m.inbox)&&deskN(m.inbox)<EDICT_KEEP)due=ofcDue(m,now);}catch(e){console.warn('office',e);}
  if(!due)return m;const out=m===n?clone(m):m;out.inbox.push(due);return out;
})(syncInbox);
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.ofc?'<span class="edict-ofc">Seat of power</span>':'');})(edictTopicBadge);
NORM_HOOKS.push((n,d)=>{
  delete n.ofc;const o=d&&d.ofc;
  if(o&&typeof o==='object'&&!Array.isArray(o)&&OFC_ROOMS[o.r]&&Number.isFinite(+o.t)&&+o.t>0){const v={r:o.r,t:+o.t};if(Number.isInteger(o.c)&&o.c>=0&&o.c<CATS.length)v.c=o.c;const dd=ofcDecClean(o.d,o.r);if(dd)v.d=dd;n.ofc=v;}
  /* the room for Certamen's Sedes Potestatis (n.cto {r, d?}): any of the rooms, decorated for the competition alone */
  delete n.cto;const c=d&&d.cto;
  if(c&&typeof c==='object'&&!Array.isArray(c)&&OFC_ROOMS[c.r]){const v={r:c.r};const dd=ofcDecClean(c.d,c.r);if(dd)v.d=dd;n.cto=v;}
});
if(typeof ADME_EXTRA==='object')ADME_EXTRA.ofc='Office (1 to 5: the room in that place of the nation’s five)';

/* ── the picture: the room, the nation's flags and arms and its leader over it, the light of the hour ── */
/* where the flags stand [x, y, angle, a standard (the arms on the flag's colour), on a bucket], the arms [cx, cy, w, h] and the leader's chair [x, y, angle] */
const OFC_ART={oval:{f:[[505,162,-32,0,0],[775,162,-32,1,0]],a:[[640,438,104,126]],l:[640,150,0]},
 throne:{f:[[1110,300,-150,0,0],[1110,500,150,1,0]],a:[],l:[1058,400,90]},
 glass:{f:[[706,150,100,0,0],[1022,150,100,1,0]],a:[[860,480,100,118]],l:[860,146,0]},
 bunker:{f:[[1062,286,200,0,0],[1062,514,160,1,0]],a:[[290,520,110,130]],l:[996,400,90]},
 squat:{f:[[960,330,30,0,1]],a:[[900,470,104,122]],l:[560,312,0]},
 board:{f:[[1015,280,-150,0,0],[1015,510,150,1,0]],a:[[640,594,62,74]],l:[940,395,90]},
 committee:{f:[[430,146,112,1,0],[850,146,68,0,0]],a:[[640,470,96,112]],l:[640,160,0]},
 gilded:{f:[[578,160,100,0,0],[882,160,80,1,0]],a:[[400,390,104,122]],l:[730,174,0]},
 atrium:{f:[[408,168,100,0,0],[872,168,80,1,0]],a:[[640,620,82,92]],l:[640,140,0]},
 parlour:{f:[[220,170,40,0,0],[950,630,-140,1,0]],a:[[585,234,40,46]],l:[430,214,20]},
 patriarch:{f:[[440,160,110,0,0],[730,160,70,1,0]],a:[[585,440,104,122]],l:[585,178,0]},
 circle:{f:[[560,686,-120,0,1],[680,686,-60,1,1]],a:[[620,400,66,76]],l:[620,272,0]},
 sanctum:{f:[[478,170,120,1,0],[802,170,60,1,0]],a:[[640,294,50,58]],l:[640,102,0]}};
const OFC_DEFS='<filter id="osh" x="-60%" y="-60%" width="220%" height="220%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="9" result="g1"/><feOffset in="g1" dx="7" dy="12" result="o1"/><feFlood flood-color="#1d1209" flood-opacity="0.3" result="f1"/><feComposite in="f1" in2="o1" operator="in" result="s1"/><feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="g2"/><feOffset in="g2" dx="1.5" dy="3" result="o2"/><feFlood flood-color="#1d1209" flood-opacity="0.42" result="f2"/><feComposite in="f2" in2="o2" operator="in" result="s2"/><feMerge><feMergeNode in="s1"/><feMergeNode in="s2"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
  +'<filter id="sh2" x="-60%" y="-60%" width="220%" height="220%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="4" result="g1"/><feOffset in="g1" dx="3" dy="6" result="o1"/><feFlood flood-color="#1d1209" flood-opacity="0.26" result="f1"/><feComposite in="f1" in2="o1" operator="in" result="s1"/><feGaussianBlur in="SourceAlpha" stdDeviation="0.9" result="g2"/><feOffset in="g2" dx="1" dy="1.8" result="o2"/><feFlood flood-color="#1d1209" flood-opacity="0.38" result="f2"/><feComposite in="f2" in2="o2" operator="in" result="s2"/><feMerge><feMergeNode in="s1"/><feMergeNode in="s2"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
  +'<linearGradient id="ofold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000000" stop-opacity="0.16"/><stop offset="0.18" stop-color="#ffffff" stop-opacity="0.14"/><stop offset="0.36" stop-color="#000000" stop-opacity="0.14"/><stop offset="0.55" stop-color="#ffffff" stop-opacity="0.1"/><stop offset="0.75" stop-color="#000000" stop-opacity="0.16"/><stop offset="1" stop-color="#ffffff" stop-opacity="0.08"/></linearGradient>'
  +'<radialGradient id="omk" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffe9a0" stop-opacity="0.55"/><stop offset="0.7" stop-color="#ffe9a0" stop-opacity="0.15"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>'
  +'<radialGradient id="ofp" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#f6dc84"/><stop offset="1" stop-color="#7d5f12"/></radialGradient>';
/* the leader's clothes in the portrait's ink (PT_INKS): one file of pieces for each, beside one for the rest; the ten
   inks of 19 December 2026 last (their files and the pieces of that day: scripts/office-leader-pieces.mjs) */
const OFC_INKS={gold:'#2b4a85',claret:'#8a2d3b',navy:'#24396b',forest:'#2f6b4a',violet:'#5b3f8e',slate:'#46505c',copper:'#9a4e22',jade:'#2e7d6b',tyrian:'#6e2350',holo:'#3c7fa8',
  vermilion:'#b0381f',rose:'#a63862',saffron:'#9f5f08',olive:'#5d681a',turquoise:'#0d708c',cobalt:'#2450b0',indigo:'#3a2f8c',sepia:'#6a4527',irongall:'#2d2834',silver:'#67717c'};
const OFC_LD={core:null,ink:{},wait:{},fail:{}};
const OFC_BLANK='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
function ofcGet(k){
  if(OFC_LD.wait[k]||OFC_LD.fail[k]>=2||typeof fetch!=='function')return;OFC_LD.wait[k]=1;
  fetch(OFC_DIR+'leader-'+k+'.json?v='+OFC_V).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(j=>{
    if(k==='core')OFC_LD.core=j;else OFC_LD.ink[k]=j;OFC_LD.wait[k]=0;ofcRefresh();
  }).catch(()=>{OFC_LD.wait[k]=0;OFC_LD.fail[k]=(OFC_LD.fail[k]|0)+1;});
}
function ofcInk(n){
  const i=n&&n.rpt&&n.rpt.i;if(!i||i==='gold')return 'gold';
  if(i==='flag'){let c=[];try{c=ppFlagCols(n);}catch(e){}const pick=c.find(h=>{const l=cuLum(h);return l>.03&&l<.6;})||c[0];if(!pick)return 'gold';
    const rgb=h=>[1,3,5].map(j=>parseInt(h.slice(j,j+2),16)),a=rgb(pick);let best='gold',bd=1e9;
    for(const [k,h] of Object.entries(OFC_INKS)){const b=rgb(h),d=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;if(d<bd){bd=d;best=k;}}return best;}
  try{if(PT_SHOP['i'+i]&&!ptHas(n,'i'+i))return 'gold';}catch(e){}
  return OFC_INKS[i]?i:'gold';
}
function ofcLook(n){
  let P={};try{P=ptLead(n)||{};}catch(e){}
  const L=P.look||{},B=ptBase(P.seed||'leader'),g=L.g|0,num=(v,d,m)=>Number.isInteger(v)&&v>=0&&v<m?v:d;
  return {s:num(L.s,0,19),h:num(L.h,B.hair,41),e:num(L.e,0,20),w:num(L.w,0,74),d:num(L.d,B.col,55),x:num(L.x,0,57),hc:g===1?'early':g===2?'grey':g===3?'dark':P.old?'grey':'dark',ink:ofcInk(n)};
}
const OFC_RING='<circle r="40" fill="url(#omk)"/><circle r="37" fill="none" stroke="#e2b13c" stroke-width="2.2" stroke-dasharray="14 6"/>';
/* the leader from above, around the middle of the chair: clothes, skin, eyes, hair, what is worn on the head and extras */
function ofcLeadBody(n){
  const C=OFC_LD.core,K=ofcLook(n),I=OFC_LD.ink[K.ink];
  if(!C)ofcGet('core');if(!I)ofcGet(K.ink);if(!C||!I)return {body:'',ok:false};
  const p=(a,i)=>(a&&a[i])||'';
  return {body:p(I.d,K.d)+p(C.s,K.s)+p(C.e&&C.e[K.hc],K.e)+p(C.h&&C.h[K.hc],K.h)+p(C.w,K.w)+p(C.x,K.x),ok:true};
}
function ofcLeader(n,A){
  const [x,y,rot]=A.l,ring=`<g transform="translate(${x} ${y})">${OFC_RING}</g>`,L=ofcLeadBody(n);
  if(!L.ok)return {svg:ring,ok:false};
  return {svg:ring+`<g transform="translate(${x} ${y}) rotate(${rot}) scale(1.12)">${L.body}</g>`,ok:true};
}
const OFC_OV=new Map(),OFC_NAT=new Map();
/* the nation's flag and arms as drawings, and the flag's main colour */
function ofcParts(n){
  const f=n.flag||{};let fl='',ar='';try{fl=flagSVG(f,'');}catch(e){}
  try{const a=cuArmsOf(n);if(a)ar=czArmsSVG(a);}catch(e){}
  return {fl,ar,main:safeColor(f.c&&f.c[0],DEF_FLAG.c[0])};
}
/* a flag's cloth from its pole at 0,0, with its fold and fringe (std: the arms on the flag's main colour) */
function ofcCloth(P,std){
  let inner=std?`<rect x="2" y="-2" width="70" height="47" fill="${P.main}"/>`+(P.ar?cuNest(P.ar,22,2,30,38):''):(P.fl?cuNest(P.fl,2,-2,70,47).replace(/preserveAspectRatio="[^"]*"/,'preserveAspectRatio="none"'):`<rect x="2" y="-2" width="70" height="47" fill="${P.main}"/>`);
  inner+='<rect x="2" y="-2" width="70" height="47" fill="url(#ofold)"/>';
  for(let k=0;k<9;k++)inner+=`<line x1="72" y1="${(-1+k*5.6).toFixed(1)}" x2="76" y2="${(-1+k*5.6).toFixed(1)}" stroke="#c9a227" stroke-width="1.6"/>`;
  return inner;
}
function ofcOvSvg(n,room){
  const A=OFC_ART[room],P=ofcParts(n);
  let s='';
  for(const [x,y,a,std,bk] of A.f){
    const base=bk?'<circle r="13" fill="#8f969a"/><circle r="10" fill="#5f6669"/>':'<circle r="11" fill="url(#ofp)"/><circle r="7" fill="#c9a227"/>';
    s+=`<g filter="url(#osh)" transform="translate(${x} ${y})">${base}<g transform="rotate(${a})">${ofcCloth(P,std)}</g><circle r="3.4" fill="${bk?'#8a6b4a':'#f1d27a'}"/></g>`;
  }
  if(P.ar)for(const [cx,cy,w,h] of A.a)s+=cuNest(P.ar,cx-w/2,cy-h/2,w,h);
  const L=ofcLeader(n,A);
  return {svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" width="1280" height="800"><defs>${OFC_DEFS}</defs>${s}${L.svg}</svg>`,ok:L.ok};
}
/* the nation's own layer, as a picture (blob:), kept while it is the same */
function ofcOv(n,id,room){
  if(typeof Blob!=='function'||typeof URL==='undefined'||!URL.createObjectURL)return OFC_BLANK;
  let sig='';try{sig=room+'|'+JSON.stringify(n.flag||{})+'|'+JSON.stringify(cuArmsOf(n)||{})+'|'+JSON.stringify(ofcLook(n))+'|'+(OFC_LD.core?1:0)+(OFC_LD.ink[ofcLook(n).ink]?1:0);}catch(e){return OFC_BLANK;}
  const k=String(id)+'|'+room,c=OFC_OV.get(k);if(c&&c.sig===sig)return c.url;
  let o;try{o=ofcOvSvg(n,room);}catch(e){console.warn('office',e);return OFC_BLANK;}
  const url=URL.createObjectURL(new Blob([o.svg],{type:'image/svg+xml'}));
  if(c)setTimeout(()=>{try{URL.revokeObjectURL(c.url);}catch(e){}},4000);
  OFC_OV.set(k,{sig,url});if(OFC_OV.size>24){const [k0,v0]=OFC_OV.entries().next().value;OFC_OV.delete(k0);setTimeout(()=>{try{URL.revokeObjectURL(v0.url);}catch(e){}},4000);}
  return url;
}
/* the leader's pieces came in: every office picture on the page gets its leader */
function ofcRefresh(){
  try{for(const im of document.querySelectorAll('img.ofc-ov[data-ofc-id]')){const id=im.dataset.ofcId,n=ofcNat(id);if(n&&n.ofc){const u=ofcOv(n,id,n.ofc.r);if(im.getAttribute('src')!==u)im.setAttribute('src',u);}}}catch(e){}
  try{for(const el of document.querySelectorAll('.ofc-pic[data-ofc-re]')){const id=el.dataset.ofcRe,n=ofcNat(id),t=el.dataset.t||'day';if(!n||!n.ofc||!OFC_ROOMS[n.ofc.r])continue;
    if(ofcPicSig(n,id,t)!==el.dataset.sig)el.outerHTML=ofcPic(n,id,n.ofc.r,t,el.dataset.cls||'');}}catch(e){console.warn('office',e);}
}
function ofcNat(id){if(S.nation&&(id===myId()||id==='me'))return S.nation;const n=OFC_NAT.get(id);if(n)return n;try{const x=findNation(id);return x&&x.n;}catch(e){return null;}}
/* the hour, by the reader's own clock: day from 7 to 17, dusk until 20, then night */
function ofcHour(){const h=new Date().getHours();return h>=7&&h<17?'day':h>=17&&h<20?'dusk':'night';}
function ofcPic(n,id,room,t,cls){
  const fx=k=>`${OFC_DIR}fx_${room}_${k}.svg?v=${OFC_V}`,d=id!=null?ofcDecOf(n):null;
  if(d&&d.r===room){const J=ofcDecGet();if(J&&J.rooms[room])try{return ofcStage(n,id,ofcView(n,J,d),t,cls,false);}catch(e){console.warn('office',e);}}
  let h=`<span class="ofc-pic${cls?' '+cls:''}" data-t="${t}"${d?` data-ofc-re="${esc(String(id))}" data-cls="${esc(cls||'')}" data-sig="flat"`:''}><img class="ofc-base" src="${OFC_DIR}${room}.webp?v=${OFC_V}" alt="" width="1280" height="800" loading="lazy" decoding="async">`;
  if(id!=null)h+=`<img class="ofc-ov" data-ofc-id="${esc(String(id))}" src="${ofcOv(n,id,room)}" alt="" width="1280" height="800" decoding="async">`;
  if(t==='night')h+=`<img class="ofc-fx ofc-mul" src="${fx('night')}" alt="" loading="lazy"><img class="ofc-fx ofc-scr" src="${fx('glow')}" alt="" loading="lazy">`;
  else h+=`<img class="ofc-fx ofc-scr" src="${fx(t==='dusk'?'dusk_beams':'beams')}" alt="" loading="lazy">`+(t==='dusk'?`<img class="ofc-fx ofc-mul" src="${fx('dusk')}" alt="" loading="lazy">`:'');
  return h+'</span>';
}
const ofcGo=r=>OFC_ROOMS[r][1];
function ofcWho(n){return ((n.leader||'Leader')+' '+(n.ruler||'')).trim();}
/* ── on the Overview, under the script ── */
function ofcCard(x){
  if(!x||!x.n||x.npc||x.n.npc)return '';const n=x.n,me=!!x.me,o=n.ofc;
  if(!o||!OFC_ROOMS[o.r])return me&&!x.prev?ofcWait(n):'';
  OFC_NAT.set(x.id,n);const R=OFC_ROOMS[o.r],go=ofcGo(o.r);
  return `<div class="ofc-card" id="ofc-card"><h3 class="scr-h">${esc(me?'Our '+go:'The '+go+' of '+n.name)}</h3>
  <button type="button" class="ofc-pic-b" data-ofc="info" data-id="${esc(x.id)}" aria-label="${esc(R[0]+' of '+n.name+': what it is')}">${ofcPic(n,x.id,o.r,ofcHour())}<span class="ofc-tag">${esc(R[0])}</span></button>
  <p class="hint ofc-cap">${esc(`Where ${me?'your':'the'} ${ofcWho(n)} governs from, since ${fmtDate(o.t)}. Click the picture for more.`)}</p>
  <div class="row scr-acts"><button type="button" class="btn ghost small" data-ofc="open" data-id="${esc(x.id)}">${esc(me?'Go to your '+go:'Visit the '+go)}</button>${me&&!x.prev?`<button type="button" class="btn ghost small" data-ofc="deco">Redecorate</button>`:''}</div></div>`;
}
function ofcWait(n){
  let on=false;try{on=(syncInbox(n,Date.now()).inbox||[]).some(e=>e&&e.id===OFC_ID);}catch(e){}
  const left=Math.max(0,OFC_MIN-decisions(n)),mon=!!pol(n).monarchy,what=mon?'throne room':'office';let r='oval';try{r=ofcRange(n)[0];}catch(e){}
  const line=on?`The edict is on your desk: the ${n.leader||'leader'} needs ${mon?'a throne room':'an office'}, and you choose which.`
    :left?`After your tenth decision the Palace Steward will ask where your ${n.leader||'leader'} governs from: ${left} decision${left===1?'':'s'} to go.`
    :`The Palace Steward’s edict about your ${what} arrives when there is room on your desk.`;
  return `<div class="ofc-card ofc-card-w" id="ofc-card"><h3 class="scr-h">${esc('Our '+what)}</h3>
  <span class="ofc-pic ofc-wait" aria-hidden="true"><img class="ofc-base" src="${OFC_DIR}${r}.webp?v=${OFC_V}" alt="" width="1280" height="800" loading="lazy" decoding="async"><span class="ofc-lock">${on?'On your desk':left?left+' to go':'Soon'}</span></span>
  <p class="hint ofc-cap">${esc(line)}</p>${on?`<div class="row scr-acts"><button type="button" class="btn small" data-ofc="edict">Open the edict</button></div>`:''}</div>`;
}
scrCard=(f=>function(x){let o='';try{o=ofcCard(x);}catch(e){console.warn('office',e);}return f.apply(this,arguments)+o;})(scrCard);
/* ── what it is: the picture's own window ── */
function ofcFits(r){return CATS.filter(c=>(OFC_RANGE[c]||'').split(' ').includes(r));}
function ofcInfo(id){
  const n=ofcNat(id);if(!n||!n.ofc||!OFC_ROOMS[n.ofc.r])return;const o=n.ofc,R=OFC_ROOMS[o.r],me=n===S.nation;
  const law={throne:'the monarchy law',sanctum:'a state religion',circle:'direct democracy'}[o.r],fits=ofcFits(o.r);
  const how=[fits.length?`Offered to ${fits.length} of the ${CATS.length} types of government${law?', and to any nation under '+law:''}.`:`Offered to any nation under ${law}.`];
  let d=document.getElementById('ofc-dlg');if(d){try{d.close();}catch(e){}d.remove();}
  d=document.createElement('dialog');d.id='ofc-dlg';d.className='ofc-dlg';d.setAttribute('aria-labelledby','ofc-dlg-h');
  d.innerHTML=`<h2 class="h2" id="ofc-dlg-h">${esc(R[0])}</h2><p class="ofc-dlg-k">${esc((me?'Your':n.name+'’s')+' '+ofcGo(o.r))}</p>
  <p>${esc(R[2])}</p>
  <dl class="ofc-dl"><dt>Who sits here</dt><dd>${esc(ofcWho(n))}</dd><dt>Since</dt><dd>${esc(fmtDate(o.t))}, by edict</dd>${Number.isInteger(o.c)&&CATS[o.c]?`<dt>Chosen as</dt><dd>${esc(CATS[o.c])}</dd>`:''}</dl>
  <p class="hint">${esc(how.join(' '))} Each government is offered five rooms in keeping with how it rules, after its tenth decision.</p>
  <div class="row ofc-dlg-a"><button type="button" class="btn" data-ofc="open" data-id="${esc(String(id))}">${esc(me?'Go to your '+ofcGo(o.r):'Visit the '+ofcGo(o.r))}</button><button type="button" class="btn ghost" data-ofc="info-close">Close</button></div>`;
  document.body.appendChild(d);d.addEventListener('close',()=>{d.remove();});d.addEventListener('click',e=>{if(e.target===d)d.close();});
  try{d.showModal();}catch(e){d.setAttribute('open','');}
}
/* ── the office itself, full screen, as the Script Studio opens ── */
const OFC={on:false,id:null,t:null,opener:null};
function ofcOpen(id){
  const n=ofcNat(id);if(!n||!n.ofc||!OFC_ROOMS[n.ofc.r])return;
  const dl=document.getElementById('ofc-dlg');if(dl){try{dl.close();}catch(e){}dl.remove();}
  Object.assign(OFC,{on:true,id,t:OFC.t||ofcHour(),opener:OFC.on?OFC.opener:document.activeElement});
  let el=document.getElementById('ofc-st');if(!el){el=document.createElement('div');el.id='ofc-st';el.className='cst ofcst';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.body.appendChild(el);}
  el.setAttribute('aria-label',OFC_ROOMS[n.ofc.r][0]+' of '+n.name);el.hidden=false;document.documentElement.classList.add('cst-on');ofcPaint();
  requestAnimationFrame(()=>{const b=document.getElementById('ofc-close');if(b)b.focus({preventScroll:true});});
}
function ofcClose(){const ct=!!OFE.ct;OFE.ct='';if(ct)setTimeout(()=>{if(S.view==='certamen')render();},0);OFC.on=false;OFE.on=false;OFE.drag=null;const el=document.getElementById('ofc-st');if(el){el.hidden=true;el.innerHTML='';}document.documentElement.classList.remove('cst-on');const o=OFC.opener;OFC.opener=null;if(o&&o.isConnected)o.focus({preventScroll:true});}
function ofcPaint(){
  const el=document.getElementById('ofc-st');if(!el||!OFC.on)return;const n=ofcNat(OFC.id);if(!n||!n.ofc||!OFC_ROOMS[n.ofc.r]){ofcClose();return;}
  if(OFE.on){if((n===S.nation||OFE.ct&&OFC.id===CT_OFC_ID)&&OFE.d&&OFE.d.r===n.ofc.r&&ofePaint(el,n))return;OFE.on=false;}
  if(OFC.id===CT_OFC_ID){ofcClose();return;}
  if(n===S.nation)ofcDecGet();
  const o=n.ofc,R=OFC_ROOMS[o.r],me=n===S.nation,T=[['day','Day'],['dusk','Dusk'],['night','Night']];
  let med='';try{med=cvMed(ptLead(n,{cls:'cv-med-s ofc-med'}));}catch(e){}
  el.innerHTML=`<div class="cst-bar"><h2 class="cst-h">${esc(R[0])}</h2><span class="ofc-of">${esc(n.name)}</span>
  <div class="cst-g" role="group" aria-label="The hour">${T.map(([k,l])=>`<button type="button" class="cst-b${OFC.t===k?' on':''}" data-ofc="t" data-v="${k}" aria-pressed="${OFC.t===k}">${l}</button>`).join('')}</div><span class="cst-sp"></span>
  <div class="cst-g"><button type="button" class="cst-b" id="ofc-close" data-ofc="close" aria-label="Close the ${esc(ofcGo(o.r))}">✕</button></div></div>
  <div class="ofc-main"><section class="ofc-stage">${ofcPic(n,OFC.id,o.r,OFC.t,'ofc-big')}</section>
  <aside class="cst-pane ofc-side"><div class="ofc-who">${med}<div><b>${esc(ofcWho(n))}</b><span class="hint">${esc(me?'Your '+ofcGo(o.r):n.name)}</span></div></div>
  <p>${esc(R[2])}</p>
  <dl class="ofc-dl"><dt>Since</dt><dd>${esc(fmtDate(o.t))}, by edict</dd>${Number.isInteger(o.c)&&CATS[o.c]?`<dt>Chosen as</dt><dd>${esc(CATS[o.c])}</dd>`:''}<dt>The flags</dt><dd>${esc(n.name)}’s own, and its arms</dd></dl>
  <p class="hint">${esc(me?'The leader at the desk is drawn from your portrait: change the portrait, and the office follows.':'The leader at the desk is drawn from the nation’s portrait.')}</p>
  ${me?`<p class="hint">${esc('Change the floor, the walls and the furniture, and move every piece where you want it. Visitors see the room as you leave it.')}</p><div class="row"><button type="button" class="btn small" data-ofc="deco">Redecorate</button></div>`:''}</aside></div>`;
}
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest?e.target.closest('[data-ofc]'):null;if(!b)return;const a=b.dataset.ofc;
  if(a==='info'){e.preventDefault();ofcInfo(b.dataset.id);}
  else if(a==='info-close'){e.preventDefault();const d=document.getElementById('ofc-dlg');if(d)d.close();}
  else if(a==='open'){e.preventDefault();ofcOpen(b.dataset.id);}
  else if(a==='close'){e.preventDefault();ofcClose();}
  else if(a==='deco'){e.preventDefault();ofeOpen(b.dataset.set||'');}
  else if(a==='t'){e.preventDefault();OFC.t=['day','dusk','night'].includes(b.dataset.v)?b.dataset.v:'day';ofcPaint();const x=document.querySelector(`[data-ofc="t"][data-v="${OFC.t}"]`);if(x)x.focus({preventScroll:true});}
  else if(a==='edict'){e.preventDefault();try{const x=(syncInbox(S.nation,Date.now()).inbox||[]).find(v=>v&&v.id===OFC_ID);if(x)edictOpen(x.id,x.at);}catch(err){}}
});
document.addEventListener('keydown',e=>{if(OFC.on&&e.key==='Escape'){e.preventDefault();e.stopPropagation();
  if(OFE.on){if(OFE.drag)return;if(OFE.sel>=0){OFE.sel=-1;ofcPaint();}else ofeExit(false);return;}ofcClose();}},true);
for(const [k,v] of Object.entries({'Seat of power':'Siège du pouvoir','Our office':'Notre bureau','Our throne room':'Notre salle du trône','Open the edict':'Ouvrir l’édit','Close':'Fermer','Day':'Jour','Dusk':'Crépuscule','Night':'Nuit',
  'Who sits here':'Qui siège ici','Since':'Depuis','Chosen as':'Choisi comme','The flags':'Les drapeaux','Go to your office':'Aller à votre bureau','Go to your throne room':'Aller à votre salle du trône','Visit the office':'Visiter le bureau','Visit the throne room':'Visiter la salle du trône'}))if(typeof FR_UI==='object'&&!(k in FR_UI))FR_UI[k]=v;
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.OFC=()=>({OFC,OFC_LD,OFC_ROOMS,OFC_ART,ofcRange,ofcDue,ofcHour,ofcLook,ofcInk});}catch(e){}
/* ── Redecorate: every room taken apart into its ground, floor, walls and furniture (/office/decor.json, the pictures beside it) ──
   A nation's own arrangement is kept in n.ofc.d {r: the room it was made for, f: floor, wc: wall colour, wp: wallpaper,
   p: [[piece, x, y, turn], …]}, shared, so visitors see it. A piece is one of the room's own (its id, at its place when
   x and y are its own) or one from the catalogue (c_ carpets, s_ sofas, d_ desks, l_ lamps, m_ the rest). No d: the
   room as it was built. The six achievement sets (OFC_SETS) can be tried on in the editor; saving leaves out what is
   still locked, and the picture others see never shows it. The picture is drawn in layers: the ground, the floor (the
   room's own, or one from the catalogue cut to the room), the paper along the inside of the wall, what is fixed to the
   floor, the furniture, the walls, the paint over them (a mask that keeps their shading), what hangs above, and over it
   all the nation's flags, arms and leader, which move with the pieces that carry them. */
const OFC_DV='14',OFC_PMAX=48,OFC_SNAP=10;
/* the six achievement sets and the achievements that open them */
const OFC_SETS={tea:'dip-pax',launch:'sp-two',sea:'ds-seas',forum:'asm-senate',curio:'mus-wonder',bank:'eco-hard'};
/* twenty-five pieces that come with one answer to an edict (Dec 2026): the edict, the answer (its place in o), the
   piece's name and what the office says on its arrival ({R}: the room, “office”, “throne room”…). A nation's own are
   listed in n.ofu, shared, so visitors see them; until then each is locked like a set's, and can be tried on. */
const OFC_ED={
  m_parrot:['parrot-witness',2,'Admiral, on his perch','Admiral has been given a perch in your {R} too, for the deterrent effect, and has said “Kevin” twice already.'],
  m_bkclock:['odd-backwards-clock',1,'The backwards clock','Its maker built a second one for your {R}. It also keeps perfect time, the other way round.'],
  m_cheese:['risk-century-cheese',1,'The Hundred-Year Cheese','The abbey has lent it to your {R} for the century. It hums, very quietly, mostly in the afternoons.'],
  m_meteor:['mus-meteorite',2,'State meteorite','Every meteorite in the land belongs to the state now, and the state keeps this one in your {R}, on a cushion.'],
  m_octopus:['odd-octopus-oracle',2,'Ottoline, State Seer','Ottoline gives her readings in your {R} now. Two jars, two mussels, and the cabinet waits.'],
  m_goose:['odd-partisan-goose',1,'Constance, the opposition goose','Constance has a cushion in your {R}, so that the government is never without opposition.'],
  m_pumpkin:['g8-veg-1',2,'The Lower Fennick pumpkin','A pip from the Lower Fennick pumpkin was planted in a pot in your {R}. The pot did not last.'],
  m_tortoise:['tortoise-citizen',2,'Archibald, national treasure','Archibald spends his afternoons in your {R} now, on his own rug. He has not yet voted.'],
  m_cursed:['cursed-painting',0,'The Weeping Fisherman','The National Gallery has lent the painting to your {R}, rope and all. Mind the stairs.'],
  m_crow:['odd-crow-trade',2,'Crow and the tin of shiny things','A crow from the Weavers Market has taken a post in your {R}. She paid for it in bottle caps.'],
  m_gseal:['risk-great-seal',2,'The old Great Seal','The old seal is void, so it came to your {R} as an ornament. Please do not seal anything with it.'],
  m_crown:['pgt-heavy-crown',2,'The four-kilo crown','The centenary crown sits in its glass case in your {R}, where nobody has to wear it.'],
  m_scarecrow:['pgt-scarecrow-of-the-year',0,'Scarecrow councillor','The parish council has lent your {R} its best member. He listens to everything and interrupts nobody.'],
  m_gnomes:['ter-gnome-1',1,'Gnome circle','A circle of liberated gnomes turned up in your {R} overnight, with a typed note. Nobody saw them come in.'],
  m_robodog:['rob-pets',1,'Robot dog','A robot dog has been registered to your {R}. It needs no walks, and it has already had a firmware update.'],
  m_loft:['odd-pigeon-post',0,'Pigeon loft','Your {R} has its own pigeon loft. Important messages still arrive by wing.'],
  m_bicycle:['odd-bicycle-horse',1,'The bicycle (legally a horse)','Your {R} has been issued a bicycle, which in law is a horse. It came with a nosebag and a bale of hay.'],
  m_croctub:['exotic-pets',1,'Mr. Snuggles, in his bath','Mr. Snuggles needed a new bath, and your {R} had the room. He has never bitten anyone important.'],
  m_sloth:['wld-owl-cafe',2,'Bernard the sloth','Bernard has moved into the fig tree in your {R}. Nobody saw him move in, or at all.'],
  m_phone:['hx-d-first-telephone',0,'The first telephone','The telephone company has given your {R} a copy of the first telephone, sandwich included.'],
  m_fossil:['mus-fake-fossil',1,'The Great Lizard','The Great Lizard was taken down quietly and brought to your {R}: partly lizard, partly cow, mostly plaster.'],
  m_sorting:['odd-ghost-post',1,'Edith’s sorting frame','Edith Marrable’s old sorting frame stands in your {R} now. Every morning, your post is already sorted.'],
  d_nevers:['meta-desk',2,'The desk that never empties','Your private secretary has found your {R} a desk for the questions. It is already full, and there is a plant on it.'],
  s_napbench:['odd-drowsy-bench',1,'The sleeping bench','The park keeper had a bench made for your {R} from the same wood. Sit down for twenty minutes and see.'],
  l_gaslamp:['lamplighters',0,'Gas lamp, lit by hand','The Guild of Lamplighters has fitted your {R} with gas lamps, and one of its members comes to light them every dusk.']};
/* five pieces in the 400-nation gift's office pack (the fourth box, n.m400 bit 8): the piece's name and a line on it.
   Locked like a set's until that box is open, and can be tried on. */
const OFC_M4={
  c_cd400:['Carpet of the Four Hundred','Lapis wool, a silver border and four hundred silver knots round the medallion.'],
  m_globe4:['Globe of the Four Hundred','A pin for every nation, and room for more.'],
  m_cake4:['The 400-candle cake','Four hundred candles. The fire brigade has been told.'],
  m_cup4:['The Four Hundred Cup','A silver loving cup, engraved CD. Nobody has drunk from it yet.'],
  m_roll4:['Roll of the Four Hundred','Every nation’s name in the order it was founded, sealed in lapis.']};
const ofcM4Has=n=>!!n&&Number.isInteger(n.m400)&&(n.m400&8)===8;
const ofcEdHas=(n,k)=>!!(n&&Array.isArray(n.ofu)&&n.ofu.includes(k));
const OFC_DEC={j:null,wait:false,fail:0};
function ofcDecGet(){
  if(OFC_DEC.j||OFC_DEC.wait||OFC_DEC.fail>=2||typeof fetch!=='function')return OFC_DEC.j;OFC_DEC.wait=true;
  fetch(OFC_DIR+'decor.json?v='+OFC_DV).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(j=>{
    OFC_DEC.j=ofcDecPrep(j);OFC_DEC.wait=false;ofcRefresh();
    if(OFE.want){const w=OFE.want;OFE.want=null;if(w.ct)ofeOpenCt(w.ct);else ofeOpen(w.set);}else if(OFC.on)ofcPaint();
  }).catch(()=>{OFC_DEC.wait=false;OFC_DEC.fail++;});
  return null;
}
function ofcDecPrep(j){
  const J={rooms:{},cat:j.cat||{},floors:j.floors||[],papers:j.papers||[],paints:j.paints||[],sets:j.sets||[],floor:{},paper:{},paint:{},set:{}};
  for(const [r,R] of Object.entries(j.rooms||{})){R.by={};for(const p of R.pieces)R.by[p.id]=p;let x=0,y=0;for(const q of R.ip){x+=q[0];y+=q[1];}R.c=[x/R.ip.length,y/R.ip.length];J.rooms[r]=R;}
  for(const f of J.floors)J.floor[f.id]=f;for(const p of J.papers)J.paper[p.id]=p;for(const p of J.paints)J.paint[p.id]=p;for(const s of J.sets)J.set[s.id]=s;
  for(const k of Object.keys(OFC_ED))if(J.cat[k])J.cat[k].ed=k;
  for(const k of Object.keys(OFC_M4))if(J.cat[k])J.cat[k].m4=1;
  return J;
}
const ofcPd=(J,r,k)=>(J&&(J.cat[k]||(J.rooms[r]&&J.rooms[r].by[k])))||null;
/* locked: a piece of an achievement set the nation has not earned, or one that comes with an edict it does not hold */
/* the complete offices that come with a gift, not an achievement: the Winter Lodge, the third box of the 500-nation gift
   (n.m500 bit 4, public, so visitors see it): whether a nation has it, and how one gets it */
const OFC_GIFT_SETS={winter:{has:n=>!!n&&Number.isInteger(n.m500)&&(n.m500&4)===4,how:'A gift to the first 500 nations',
  text:'A gift to the nations that were here when Edictum reached 500 nations: the third box of the 500-nation gift.'},
  /* and the New Year's Eve Gala, the first box of the New Year gift (n.ny27 bit 1) */
  newyear:{has:n=>!!n&&!n.npc&&Number.isInteger(n.ny27)&&(n.ny27&1)===1,how:'A New Year gift for 2027',text:'A gift from the Edictum team for the New Year: the first box of the New Year 2027 gift.'},
  /* and Willow Street, the reward of the citizens' story Letters from Willow Street once all three acts are finished
     (wsAct3Done); tier: the word on its card instead of Gift */
  willow:{has:n=>!!n&&!n.npc&&typeof wsAct3Done==='function'&&wsAct3Done(n),how:'Finish Letters from Willow Street',text:'The office of the street that wrote to its government: earned by finishing all three acts of Letters from Willow Street.',tier:'Story'},
  /* and the Mead Hall, the first office sold in the Shop (the Saga Pack, 23 December 2026; p its product): the nation's own
     piece, which the server's finery vouches for on everyone else's page. Not shown at all until the Shop sells it */
  meadhall:{has:n=>!!n&&!n.npc&&typeof czHolds==='function'&&!!czHolds(n,'of-meadhall',n.cz),how:'Part of the Saga Pack in the Shop',text:'Log walls, a long hearth, furs on the benches and a high seat. Five more pieces of the hall are among the Extras.',tier:'Shop',p:'sagapack',pc:'of-meadhall'},
  /* the second one: the Retro Pack's (24 December 2026) */
  lounge:{has:n=>!!n&&!n.npc&&typeof czHolds==='function'&&!!czHolds(n,'of-lounge',n.cz),how:'Part of the Retro Pack in the Shop',text:'A sunken ring of orange seats round a hanging fire hood, teak underfoot and lava lamps for light. Five more pieces of the lounge are among the Extras.',tier:'Shop',p:'retropack',pc:'of-lounge'},
  /* the third: the Nation Identity Card Pack's (25 December 2026) */
  visahall:{has:n=>!!n&&!n.npc&&typeof czHolds==='function'&&!!czHolds(n,'of-visahall',n.cz),how:'Part of the Nation Identity Card Pack in the Shop',text:'Terrazzo in strips of brass, sage panelling, a runner with a rope line up to your desk, and benches for whoever is waiting. The counter, the ticket machine, the photo booth and three more pieces of the hall are among the Extras.',tier:'Shop',p:'idpack',pc:'of-visahall'},
  /* and the Medieval Pack's (25 December 2026) */
  scripthall:{has:n=>!!n&&!n.npc&&typeof czHolds==='function'&&!!czHolds(n,'of-scriptorium',n.cz),how:'Part of the Medieval Pack in the Shop',text:'Red tiles, a labyrinth in the middle of the floor, a high chair behind a blue cloth, iron wheels of candles, and a cat asleep on its rug. The writing desk, the chained library, the stone hearth and three more pieces are among the Extras.',tier:'Shop',p:'medpack',pc:'of-scriptorium'},
  /* and the Floating World Pack's (28 December 2026) */
  teahouse:{has:n=>!!n&&!n.npc&&typeof czHolds==='function'&&!!czHolds(n,'of-teahouse',n.cz),how:'Part of the Floating World Pack in the Shop',text:'Straw mats laid so that no four corners meet, a pond with two carp, a low red table with your papers on it, a paper lamp, and an official asleep on the good cushion. The hearth and its kettle, the painted screen, the alcove, the small pine and two more pieces are among the Extras.',tier:'Shop',p:'floatpack',pc:'of-teahouse'},
  /* and the State Banquet Pack's (29 December 2026) */
  statekitchen:{has:n=>!!n&&!n.npc&&typeof czHolds==='function'&&!!czHolds(n,'of-kitchen',n.cz),how:'Part of the State Banquet Pack in the Shop',text:'Green and cream tiles, a blue runner, a marble worktop with your papers next to the pastry, a copper lamp, and the head cook with something under a lid. The range with everything on at once, the sink, the State cake, the larder with its two pardoned lobsters and two more pieces are among the Extras.',tier:'Shop',p:'banqpack',pc:'of-kitchen'},
  /* and the Stained Glass Pack's (30 December 2026) */
  glasschapel:{has:n=>!!n&&!n.npc&&typeof czHolds==='function'&&!!czHolds(n,'of-chapel',n.cz),how:'Part of the Stained Glass Pack in the Shop',text:'Flagstones with the colours of three windows on them, a blue runner with six roses, a glazier’s bench with a window nearly finished on it, a choir stall, a brass candlestick, and the tortoise on his rounds with the post. The pew that is a filing cabinet, the font and who uses it, the candles for lost documents, the grave of Form 27B and two more pieces are among the Extras.',tier:'Shop',p:'glasspack',pc:'of-chapel'},
  /* and the Once Upon a Nation Pack's (9 January 2027) */
  gingercabinet:{has:n=>!!n&&!n.npc&&typeof czHolds==='function'&&!!czHolds(n,'of-gingerbread',n.cz),how:'Part of the Once Upon a Nation Pack in the Shop',text:'Biscuit tiles, a wall of gingerbread with icing and sweets, a peppermint for a carpet, a desk of chocolate with one corner gone, and a chair on seven mattresses and a pea. The bed is occupied. The oven nobody leans into, the table for three bears, the spinning wheel, the trail of crumbs and three more pieces are among the Extras.',tier:'Shop',p:'talepack',pc:'of-gingerbread'}};
/* a complete office the Shop does not sell yet, and which is not the nation's: left out of the lists */
const ofcSeen=(n,o)=>{const k=o&&(o.lock||o.id),G=OFC_GIFT_SETS[k];return !(G&&G.p)||ofcHasSet(n,k)||(typeof shopSells==='function'&&shopSells(G.p));};
const ofcHasSet=(n,s)=>OFC_GIFT_SETS[s]?OFC_GIFT_SETS[s].has(n):!!(n&&n.ach&&OFC_SETS[s]&&n.ach[OFC_SETS[s]]);
const ofcLk=(n,o)=>!!(o&&((o.lock&&!ofcHasSet(n,o.lock))||(o.ed&&!ofcEdHas(n,o.ed))||(o.m4&&!ofcM4Has(n))));
/* what NORM keeps of a nation's arrangement */
function ofcDecClean(o,r){
  if(!o||typeof o!=='object'||Array.isArray(o)||o.r!==r||!OFC_ROOMS[r])return null;
  const id=v=>typeof v==='string'&&/^[a-z][a-z0-9_]{0,23}$/.test(v)?v:'',v={r};
  for(const k of ['f','wc','wp']){const x=id(o[k]);if(x)v[k]=x;}
  v.p=[];if(Array.isArray(o.p))for(const q of o.p){if(v.p.length>=OFC_PMAX)break;if(!Array.isArray(q))continue;
    const k=id(q[0]),x=+q[1],y=+q[2],a=+q[3]||0;if(!k||!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(a))continue;
    v.p.push([k,Math.round(Math.min(1280,Math.max(0,x))*10)/10,Math.round(Math.min(800,Math.max(0,y))*10)/10,((Math.round(a)%360)+360)%360]);}
  return v;
}
function ofcDecOf(n){const o=n&&n.ofc;return o&&o.d&&o.d.r===o.r?o.d:null;}
function ofcDefault(J,r){return {r,p:J.rooms[r].pieces.map(p=>[p.id,p.x,p.y,0])};}
/* what everyone sees: anything unknown or still locked left out */
function ofcView(n,J,d){
  const ok=(T,k)=>k&&T[k]&&!ofcLk(n,T[k])?k:'';
  return {r:d.r,f:ok(J.floor,d.f),wc:ok(J.paint,d.wc),wp:ok(J.paper,d.wp),p:(d.p||[]).filter(q=>{const P=ofcPd(J,d.r,q[0]);return P&&!ofcLk(n,P);})};
}

/* ── the nation's own pieces for the picture: its flag, its standard (the arms on the main colour), its arms, its leader ── */
const OFC_BL=new Map();
function ofcBlob(svg){return URL.createObjectURL(new Blob([fuIn(svg)],{type:'image/svg+xml'}));}
function ofcBl(n,id){
  const none={flag:OFC_BLANK,std:OFC_BLANK,arms:'',lead:OFC_BLANK,sig:''};
  if(typeof Blob!=='function'||typeof URL==='undefined'||!URL.createObjectURL)return none;
  let sig='';try{sig=JSON.stringify(n.flag||{})+'|'+JSON.stringify(cuArmsOf(n)||{})+'|'+JSON.stringify(ofcLook(n))+'|'+(OFC_LD.core?1:0)+(OFC_LD.ink[ofcLook(n).ink]?1:0);}catch(e){return none;}
  const k=String(id),c=OFC_BL.get(k);if(c&&c.sig===sig)return c.u;
  let u;try{
    const P=ofcParts(n),L=ofcLeadBody(n),W='http://www.w3.org/2000/svg',sv=(vb,b)=>`<svg xmlns="${W}" viewBox="${vb}" width="160" height="108"><defs>${OFC_DEFS}</defs>${b}</svg>`;
    u={flag:ofcBlob(sv('0 -4 80 54',ofcCloth(P,0))),std:ofcBlob(sv('0 -4 80 54',ofcCloth(P,1))),arms:P.ar?ofcBlob(`<svg xmlns="${W}" viewBox="0 0 100 118" width="200" height="236">${cuNest(P.ar,0,0,100,118)}</svg>`):'',
      lead:ofcBlob(`<svg xmlns="${W}" viewBox="-80 -80 160 160" width="320" height="320"><defs>${OFC_DEFS}</defs>${OFC_RING}${L.ok?`<g transform="scale(1.12)">${L.body}</g>`:''}</svg>`),sig};
  }catch(e){console.warn('office',e);return none;}
  if(c)setTimeout(()=>{for(const v of Object.values(c.u))if(typeof v==='string'&&v.startsWith('blob:'))try{URL.revokeObjectURL(v);}catch(e){}},4000);
  OFC_BL.set(k,{sig,u});
  if(OFC_BL.size>24){const [k0,v0]=OFC_BL.entries().next().value;OFC_BL.delete(k0);setTimeout(()=>{for(const v of Object.values(v0.u))if(typeof v==='string'&&v.startsWith('blob:'))try{URL.revokeObjectURL(v);}catch(e){}},4000);}
  return u;
}

/* ── the picture ── */
let OFC_UID=0;
const ofcR1=v=>Math.round(v*10)/10;
const ofcTr=(x,y,a)=>`translate(${ofcR1(x)} ${ofcR1(y)})${a?` rotate(${a})`:''}`;
const ofcImg=(f,x,y,w,h,ex)=>`<image href="${OFC_DIR}${f}?v=${OFC_DV}" x="${x}" y="${y}" width="${w}" height="${h}"${ex||''}/>`;
/* the leader sits at the first desk; with no desk in the room, where the room's chair stood */
function ofcLeadAt(J,d){for(let i=0;i<d.p.length;i++){const P=ofcPd(J,d.r,d.p[i][0]);if(P&&P.role==='desk'&&P.lead)return i;}return -1;}
function ofcPcOv(P,B,lead,u){
  let a='',f='';
  for(const [x,y,an,std,bk,sc] of P.fl||[]){
    const base=bk?'<circle r="13" fill="#8f969a"/><circle r="10" fill="#5f6669"/>':`<circle r="11" fill="url(#${u}f)"/><circle r="7" fill="#c9a227"/>`;
    f+=`<g transform="translate(${x} ${y})${sc&&sc!==1?` scale(${sc})`:''}">${base}<g transform="rotate(${an})"><image href="${std?B.std:B.flag}" x="0" y="-4" width="80" height="54"/></g><circle r="3.4" fill="${bk?'#8a6b4a':'#f1d27a'}"/></g>`;
  }
  if(B.arms)for(const [cx,cy,w,h,r] of P.ar||[])a+=`<g transform="translate(${cx} ${cy})${r?` rotate(${r})`:''}"><image href="${B.arms}" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}"/></g>`;
  if(lead&&P.lead)a+=`<g transform="translate(${P.lead[0]} ${P.lead[1]})${P.lead[2]?` rotate(${P.lead[2]})`:''}">${OFC_LDIMG(B)}</g>`;
  return {a,f};
}
/* the paper along the inside of the wall: one strip for each step of the wall, the pattern running on from strip to strip */
function ofcBand(ip){
  let s='',acc=0;
  for(let i=0;i<ip.length;i++){
    const a=ip[i],b=ip[(i+1)%ip.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)continue;
    s+=`<rect x="${ofcR1(acc)}" width="${ofcR1(L+.8)}" height="20" transform="translate(${a[0]} ${a[1]}) rotate(${(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI).toFixed(2)}) translate(${ofcR1(-acc)} 0)"/>`;acc+=L;
  }
  return s;
}
function ofcPaperPat(id,P){const t=P.tiles&&P.tiles.length?P.tiles:[''];return `<pattern id="${id}" width="${20*t.length}" height="20" patternUnits="userSpaceOnUse"><rect width="${20*t.length}" height="20" fill="${P.bg}"/>${t.map((x,i)=>`<g transform="translate(${20*i} 0)">${x}</g>`).join('')}</pattern>`;}
/* the stage: an inline picture (it can load the pieces; a picture inside a picture cannot) */
const OFC_SH=(OFC_DEFS.match(/<filter id="osh"[\s\S]*?<\/filter>/)||[''])[0],OFC_FP=(OFC_DEFS.match(/<radialGradient id="ofp"[\s\S]*?<\/radialGradient>/)||[''])[0];
const OFC_LDIMG=B=>`<image href="${B.lead}" x="-80" y="-80" width="160" height="160"/>`;
function ofcStageSvg(n,id,d,ed,u){
  const J=OFC_DEC.j,R=J.rooms[d.r],B=ofcBl(n,id),li=ofcLeadAt(J,d);
  let defs=`<clipPath id="${u}c">${R.clip}</clipPath>`+OFC_SH.replace('id="osh"',`id="${u}s"`)+OFC_FP.replace('id="ofp"',`id="${u}f"`);
  let s=ofcImg(d.r+'_under.webp',0,0,1280,800);
  s+=d.f&&J.floor[d.f]?ofcImg('floor_'+d.f+'.webp',0,0,1280,800,` clip-path="url(#${u}c)"`):ofcImg(d.r+'_floor.webp',0,0,1280,800);
  if(d.wp&&J.paper[d.wp]){
    defs+=ofcPaperPat(u+'w',J.paper[d.wp]);const pd='M'+R.ip.map(q=>q.join(' ')).join('L')+'Z';
    s+=`<g clip-path="url(#${u}c)"><path d="${pd}" fill="none" stroke="#1d1209" stroke-opacity=".3" stroke-width="42"/><g fill="url(#${u}w)">${ofcBand(R.ip)}</g></g>`;
  }
  s+=ofcImg(d.r+'_low.webp',0,0,1280,800);
  let pcs='',ova='',ovf='';
  d.p.forEach((q,i)=>{
    const P=ofcPd(J,d.r,q[0]);if(!P)return;const tr=ofcTr(q[1],q[2],q[3]);
    pcs+=`<g class="ofc-pc" data-i="${i}" transform="${tr}">${P.w?`<image href="${OFC_DIR}p_${q[0]}.webp?v=${OFC_DV}" x="${P.ox}" y="${P.oy}" width="${P.w}" height="${P.h}"/>`:''}${ed?`<polygon class="ofc-hit" points="${(P.hull||[]).map(h=>h.join(',')).join(' ')}"/>`:''}</g>`;
    const o=ofcPcOv(P,B,i===li,u);
    if(o.a)ova+=`<g class="ofc-po" data-i="${i}" transform="${tr}">${o.a}</g>`;
    if(o.f)ovf+=`<g class="ofc-po" data-i="${i}" transform="${tr}">${o.f}</g>`;
  });
  s+=`<g class="ofc-pcs">${pcs}</g>`+ofcImg(d.r+'_high.webp',0,0,1280,800);
  if(d.wc&&J.paint[d.wc]){
    const [x,y,w,h]=R.wall;defs+=`<filter id="${u}p" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feFlood flood-color="${safeColor(J.paint[d.wc].c,'#efe6cf')}"/><feComposite in2="SourceAlpha" operator="in"/></filter>`;
    s+=ofcImg(d.r+'_wall.webp',x,y,w,h,` filter="url(#${u}p)"`)+ofcImg(d.r+'_wall.webp',x,y,w,h,' style="mix-blend-mode:multiply"');
  }
  if(R.top)s+=ofcImg(d.r+'_top.webp',0,0,1280,800);
  if(li<0){const [x,y,a]=R.leader;ova+=`<g transform="${ofcTr(x,y,a)}">${OFC_LDIMG(B)}</g>`;}
  s+=ova+`<g filter="url(#${u}s)">${ovf}</g>`;
  if(ed)s+=`<g class="ofe-ui"><path class="ofe-wall" d="M${R.ip.map(q=>q.join(' ')).join('L')}Z"/><polygon class="ofe-hl" points=""/></g>`;
  return {svg:`<svg class="ofc-sv${ed?' ofe-sv':''}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" preserveAspectRatio="none" aria-hidden="true"><defs>${defs}</defs>${s}</svg>`,sig:B.sig};
}
/* the lamps' light at night, moving with them */
function ofcGlowSvg(J,d,u){
  const gr={},g=[];let s='';
  d.p.forEach((q,i)=>{const P=ofcPd(J,d.r,q[0]);if(!P||!P.glow)return;let c='';
    for(const [x,y,r,col,op,core] of P.glow){const k=col+'|'+op;if(!(k in gr)){gr[k]=g.length;g.push([col,op]);}c+=`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${u}g${gr[k]})"/>`+(core?`<circle cx="${x}" cy="${y}" r="${core}" fill="url(#${u}k)"/>`:'');}
    s+=`<g class="ofc-pg" data-i="${i}" transform="${ofcTr(q[1],q[2],q[3])}">${c}</g>`;});
  if(!s)return '';
  const defs=g.map(([c,o],i)=>{const cc=safeColor(c,'#ffd38a');return `<radialGradient id="${u}g${i}"><stop offset="0" stop-color="${cc}" stop-opacity="${o}"/><stop offset=".45" stop-color="${cc}" stop-opacity="${ofcR1(o*.35*100)/100}"/><stop offset="1" stop-color="${cc}" stop-opacity="0"/></radialGradient>`;}).join('')
    +`<radialGradient id="${u}k"><stop offset="0" stop-color="#fffbe8" stop-opacity=".95"/><stop offset="1" stop-color="#fffbe8" stop-opacity="0"/></radialGradient>`;
  return `<svg class="ofc-fx ofc-scr ofc-gl" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" preserveAspectRatio="none" aria-hidden="true"><defs>${defs}</defs>${s}</svg>`;
}
/* what a decorated picture shows, in a word: a picture on the page is drawn again only when it changes (ofcRefresh) */
function ofcPicSig(n,id,t){
  const d=ofcDecOf(n),J=OFC_DEC.j;if(!d)return '';if(!J||!J.rooms[d.r])return 'flat';
  return ofcHash(JSON.stringify(ofcView(n,J,d))+'|'+t+'|'+ofcBl(n,id).sig);
}
function ofcStage(n,id,d,t,cls,ed){
  const J=OFC_DEC.j,u='os'+(++OFC_UID),st=ofcStageSvg(n,id,d,ed,u),fx=k=>`${OFC_DIR}fx_${d.r}_${k}.svg?v=${OFC_V}`;
  let h=`<span class="ofc-pic ofc-dec${cls?' '+cls:''}" data-t="${t}"${ed?' id="ofe-pic"':` data-ofc-re="${esc(String(id))}" data-cls="${esc(cls||'')}" data-sig="${esc(ofcPicSig(n,id,t))}"`}>${st.svg}`;
  if(t==='night')h+=`<img class="ofc-fx ofc-mul" src="${fx('night')}" alt="" loading="lazy"><img class="ofc-fx ofc-scr" src="${OFC_DIR}fx_${d.r}_glow0.svg?v=${OFC_DV}" alt="" loading="lazy">`+ofcGlowSvg(J,d,u);
  else h+=`<img class="ofc-fx ofc-scr" src="${fx(t==='dusk'?'dusk_beams':'beams')}" alt="" loading="lazy">`+(t==='dusk'?`<img class="ofc-fx ofc-mul" src="${fx('dusk')}" alt="" loading="lazy">`:'');
  return h+'</span>';
}
function ofcHash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}

/* ── the editor: Redecorate, in the office's own full-screen view ── */
const OFE={on:false,ct:'',d:null,saved:'',tab:'sets',sel:-1,hist:[],fut:[],snap:false,drag:null,leave:0,want:null};
const OFE_TABS=[['sets','Sets'],['floor','Floor'],['walls','Walls'],['carpet','Carpets'],['sofa','Sofas'],['desk','Desks'],['lamp','Lamps'],['more','More']];
const OFE_ROLE={carpet:'carpet',sofa:'sofa',desk:'desk',lamp:'lamp',flag:'flag',table:'table',chair:'chair',plant:'plant',item:'piece'};
const ofeJ=()=>OFC_DEC.j;
const ofeP=k=>ofcPd(ofeJ(),OFE.d.r,k);
const ofeRole=k=>{const P=ofeP(k);return P?P.role:'';};
const ofeLabel=k=>{const P=ofeP(k);return P?(P.label||(P.role==='flag'?(P.fl&&P.fl[0]&&P.fl[0][3]?'Standard':'Flag'):OFE_ROLE[P.role]||'Piece')):'Piece';};
/* the working copy: pieces as {k, x, y, a} and, for what was swapped, the piece it replaced (w, wa) for Take off */
function ofeFrom(d){return {r:d.r,f:d.f||'',wc:d.wc||'',wp:d.wp||'',p:(d.p||[]).map(q=>({k:q[0],x:q[1],y:q[2],a:q[3]||0}))};}
/* set: an achievement set to put on at once (from the achievement's own card) */
function ofeOpen(set){
  const n=S.nation;if(!n||!n.ofc||!OFC_ROOMS[n.ofc.r])return;const J=ofcDecGet();
  if(!J){if(OFC_DEC.fail>=2)toast('The furniture could not be brought in. Try again later.');else{OFE.want={set:set||''};toast('Bringing in the furniture…');}return;}
  if(!J.rooms[n.ofc.r])return;
  const d=ofcDecOf(n)||ofcDefault(J,n.ofc.r);
  Object.assign(OFE,{on:true,ct:'',d:ofeFrom(d),tab:set?'sets':OFE.tab||'sets',sel:-1,hist:[],fut:[],drag:null,leave:0,want:null});OFE.saved=JSON.stringify(ofeOut(n).d||null);
  if(set&&J.set[set])ofeSet(set);
  if(!OFC.on||OFC.id!==myId())ofcOpen(myId());else ofcPaint();
}
/* the room for Certamen (n.cto, Sedes Potestatis): any room, opened in Redecorate as if it were the nation's office (a
   copy of the nation under CT_OFC_ID with that room), saved to n.cto, never to the office; leaving it goes back to the
   page it came from */
const CT_OFC_ID='ct-office';
function ofeOpenCt(room){
  const n=S.nation;if(!n||OBS||!OFC_ROOMS[room])return;const J=ofcDecGet();
  if(!J){if(OFC_DEC.fail>=2)toast('The furniture could not be brought in. Try again later.');else{OFE.want={ct:room};toast('Bringing in the furniture…');}return;}
  if(!J.rooms[room])return;
  if(OFC.on)ofcClose();
  const c=typeof ctRoomOf==='function'?ctRoomOf(n.cto):null,same=!!(c&&c.r===room),d=same&&c.d?c.d:ofcDefault(J,room);
  OFC_NAT.set(CT_OFC_ID,Object.assign({},n,{ofc:Object.assign({r:room,t:Date.now()},same&&c.d?{d:c.d}:{})}));
  Object.assign(OFE,{on:true,ct:room,d:ofeFrom(d),tab:OFE.tab||'sets',sel:-1,hist:[],fut:[],drag:null,leave:0,want:null});
  OFE.saved=same?JSON.stringify(ofeOut(n).d||null):'"new"';   // a room not yet saved for Certamen is unsaved as it stands
  ofcOpen(CT_OFC_ID);
}
function ofeSaveCt(){
  const n=S.nation,room=OFE.ct;if(!n||!OFE.on||!room)return;const o=ofeOut(n),v=o.d?{r:room,d:o.d}:{r:room},nm=OFC_ROOMS[room][0];
  if(JSON.stringify(ctRoomOf(n.cto))===JSON.stringify(v)&&!o.dropped){toast('Your '+nm+' for Certamen is already saved as it is here.');return;}
  const m=clone(n);m.cto=v;commit(m);
  if(JSON.stringify(ctRoomOf(S.nation&&S.nation.cto))!==JSON.stringify(v)){toast('Your room for Certamen could not be saved here.');return;}
  OFE.saved=JSON.stringify(o.d||null);OFE.d=ofeFrom(o.d||ofcDefault(ofeJ(),room));OFE.hist=[];OFE.fut=[];OFE.sel=-1;
  try{CT.opt.sedes='ct';CT.room=room;}catch(e){}
  toast(o.dropped?`Saved for Certamen, without the ${o.dropped} locked piece${o.dropped===1?'':'s'}.`:`Your ${nm} for Certamen is saved. Enter it on the Certamen page.`);ofcPaint();
}
function ofeDirty(){const n=S.nation;return !!(OFE.on&&n&&JSON.stringify(ofeOut(n).d||null)!==OFE.saved);}
/* quiet: part of a step already on the undo list */
function ofeDo(f,quiet){if(!quiet){OFE.hist.push(JSON.stringify(OFE.d));if(OFE.hist.length>40)OFE.hist.shift();OFE.fut=[];}f(OFE.d);OFE.leave=0;}
function ofeTryOn(n){const J=ofeJ(),d=OFE.d,out=[];const lk=o=>ofcLk(n,o);
  if(d.f&&lk(J.floor[d.f]))out.push(J.floor[d.f]);if(d.wp&&lk(J.paper[d.wp]))out.push(J.paper[d.wp]);if(d.wc&&lk(J.paint[d.wc]))out.push(J.paint[d.wc]);
  for(const q of d.p){const P=ofeP(q.k);if(lk(P))out.push(P);}return out;}
/* what saving keeps: locked pieces go back to what they replaced, or out; a room left as it was built keeps no arrangement */
/* the pieces of the room for the nation n, as they stood before what it may only try on: a piece the walls or a set's seats
   made step aside (o: its place before and after) is back in its place, and so are the sofas that made way for a signature
   with seats of its own (tk: each with its number in the list; ofeSet) */
function ofeSeatsBack(n,p){
  const lk=q=>ofcLk(n,ofeP(q.k)),s=p.find(q=>q.tk&&lk(q)),r=p.slice();
  if(s)for(const [i,q] of s.tk)r.splice(Math.min(i,r.length),0,q);
  return r.map(q=>q.o&&(s||lk(q))&&q.x===q.o[2]&&q.y===q.o[3]?{...q,x:q.o[0],y:q.o[1]}:q);
}
/* a piece moved to x, y by the editor itself, remembering where it stood */
function ofeNudge(q,x,y){if(q.x===x&&q.y===y)return;const c=q.o&&q.o[2]===q.x&&q.o[3]===q.y;q.o=[c?q.o[0]:q.x,c?q.o[1]:q.y,x,y];q.x=x;q.y=y;}
function ofeOut(n){
  const J=ofeJ(),d=OFE.d,lk=o=>ofcLk(n,o);let saved=null;try{saved=JSON.parse(OFE.saved||'null');}catch(e){}
  let dropped=0;const v={r:d.r};
  for(const [k,T] of [['f',J.floor],['wc',J.paint],['wp',J.paper]]){let x=d[k];if(x&&lk(T[x])){dropped++;x=saved&&saved[k]&&!lk(T[saved[k]])?saved[k]:'';}if(x)v[k]=x;}
  v.p=[];for(const q of ofeSeatsBack(n,d.p)){let k=q.k,a=q.a;const P=ofeP(k);if(!P)continue;if(lk(P)){dropped++;const W=q.w&&ofeP(q.w);if(W&&!lk(W)){k=q.w;a=q.wa||0;}else continue;}
    if(v.p.length<OFC_PMAX)v.p.push([k,ofcR1(q.x),ofcR1(q.y),((Math.round(a)%360)+360)%360]);}
  const def=ofcDefault(J,d.r);
  if(!v.f&&!v.wc&&!v.wp&&JSON.stringify(v.p)===JSON.stringify(def.p))return {d:null,dropped};
  return {d:v,dropped};
}
function ofeSave(){
  if(OFE.ct)return ofeSaveCt();
  const n=S.nation;if(!n||!OFE.on)return;const o=ofeOut(n);
  if(JSON.stringify(o.d||null)===OFE.saved&&!o.dropped){toast('Your '+ofcGo(n.ofc.r)+' is already saved as it is here.');return;}
  const m=clone(n);m.ofc=Object.assign({},m.ofc);if(o.d)m.ofc.d=o.d;else delete m.ofc.d;commit(m);
  const now=S.nation&&S.nation.ofc;if(JSON.stringify((now&&now.d)||null)!==JSON.stringify(o.d||null)){toast('Your '+ofcGo(n.ofc.r)+' could not be saved here.');return;}
  OFE.saved=JSON.stringify(o.d||null);OFE.d=ofeFrom(o.d||ofcDefault(ofeJ(),n.ofc.r));OFE.hist=[];OFE.fut=[];OFE.sel=-1;
  toast(o.dropped?`Saved, without the ${o.dropped} locked piece${o.dropped===1?'':'s'}.`:'Your '+ofcGo(n.ofc.r)+' is saved.');ofcPaint();
}
function ofeExit(force){
  if(!force&&ofeDirty()){const t=Date.now();if(t-OFE.leave>4000){OFE.leave=t;toast('Unsaved changes. Press again to leave without saving.');return;}}
  if(OFE.ct){ofcClose();return;}
  OFE.on=false;OFE.drag=null;OFE.sel=-1;ofcPaint();
}
/* ── keeping pieces inside the walls: every point of a piece's outline inside the room, or within 4 px of its wall ── */
function ofeIn(ip,x,y){
  let c=false;for(let i=0,j=ip.length-1;i<ip.length;j=i++){const xi=ip[i][0],yi=ip[i][1],xj=ip[j][0],yj=ip[j][1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}
  if(c)return true;
  for(let i=0,j=ip.length-1;i<ip.length;j=i++){const ax=ip[j][0],ay=ip[j][1],bx=ip[i][0],by=ip[i][1],dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy||1;const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/L));if(Math.hypot(ax+t*dx-x,ay+t*dy-y)<=4)return true;}
  return false;
}
function ofeFits(R,P,x,y,a){const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);return (P.hull||[]).every(([hx,hy])=>ofeIn(R.ip,x+hx*c-hy*s,y+hx*s+hy*c));}
/* pulled back toward the middle of the room until it fits */
function ofeClamp(k,x,y,a){
  const J=ofeJ(),R=J.rooms[OFE.d.r],P=ofeP(k);if(!P||ofeFits(R,P,x,y,a))return {x,y,hit:false};
  for(let t=.04;t<=1.0001;t+=.04){const nx=x+(R.c[0]-x)*t,ny=y+(R.c[1]-y)*t;if(ofeFits(R,P,nx,ny,a))return {x:nx,y:ny,hit:true};}
  return {x:R.c[0],y:R.c[1],hit:true};
}
function ofeSort(d){const r=q=>ofeRole(q.k)==='carpet'?0:1;const p=d.p.map((q,i)=>[q,i]);p.sort((A,B)=>r(A[0])-r(B[0])||A[1]-B[1]);d.p=p.map(x=>x[0]);}
/* a slot: every piece with this role becomes k (or, with no k, the room's own come back) */
function ofeSwap(role,k,quiet){
  const J=ofeJ(),R=J.rooms[OFE.d.r];
  ofeDo(d=>{
    const cur=d.p.filter(q=>ofeRole(q.k)===role);
    if(!k){
      d.p=d.p.filter(q=>!(ofeRole(q.k)===role&&J.cat[q.k]));
      for(const P of R.pieces)if(P.role===role&&!d.p.some(q=>q.k===P.id))ofeOwnIn(d,R,P);
    }else{
      if(!cur.length){
        const di=d.p.findIndex(q=>ofeRole(q.k)==='desk'),dq=di>=0?d.p[di]:null,[cx,cy]=dq?[dq.x,dq.y]:R.c,da=dq?dq.a:0;
        const at=role==='lamp'?[[-170,40],[170,40]]:role==='desk'?[[0,0]]:role==='carpet'?[[0,dq?190:0]]:[[0,dq?150:60]];
        for(const [ox,oy] of at){const c=Math.cos(da*Math.PI/180),s=Math.sin(da*Math.PI/180),q={k,x:cx+ox*c-oy*s,y:cy+ox*s+oy*c,a:0};const f=ofeClamp(k,q.x,q.y,0);q.x=f.x;q.y=f.y;d.p.push(q);}
      }
      for(const q of cur){
        const P=ofeP(q.k);if(!ofcLk(S.nation,P)){q.w=q.k;q.wa=q.a;q.o=0;}
        if(!J.cat[q.k])q.a=((q.a+(P.a||0))%360+360)%360;
        q.k=k;const f=ofeClamp(k,q.x,q.y,q.a);ofeNudge(q,f.x,f.y);
      }
    }
    ofeSort(d);
  },quiet);
  OFE.sel=-1;
}
function ofeAdd(k){
  const J=ofeJ(),R=J.rooms[OFE.d.r];if(OFE.d.p.length>=OFC_PMAX){toast(`A room holds ${OFC_PMAX} pieces at most.`);return;}
  ofeDo(d=>{
    /* the first free spot on a ring around the middle */
    let best=null;for(let r=0;r<=320&&!best;r+=40)for(let t=0;t<360;t+=30){const x=R.c[0]+r*Math.cos(t*Math.PI/180),y=R.c[1]+r*.7*Math.sin(t*Math.PI/180);if(ofeFits(R,ofeP(k),x,y,0)&&!d.p.some(q=>Math.hypot(q.x-x,q.y-y)<70)){best=[x,y];break;}}
    const [x,y]=best||R.c;d.p.push({k,x,y,a:0});ofeSort(d);OFE.sel=d.p.findIndex(q=>q.k===k&&q.x===x&&q.y===y);
  });
}
/* how much of a piece lies on others, a carpet not counted: points of it 12 px apart */
function ofeOver(q,d){
  const box=(k,x,y,a)=>{const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);return ((ofeP(k)||{}).hull||[]).map(([hx,hy])=>[x+hx*c-hy*s,y+hx*s+hy*c]);};
  const H=box(q.k,q.x,q.y,q.a),xs=H.map(p=>p[0]),ys=H.map(p=>p[1]),O=d.p.filter(o=>ofeRole(o.k)!=='carpet').map(o=>box(o.k,o.x,o.y,o.a||0)).filter(h=>h.length>2);let m=0;
  for(let x=Math.min(...xs)+6;x<Math.max(...xs);x+=12)for(let y=Math.min(...ys)+6;y<Math.max(...ys);y+=12)if(O.some(h=>ofeIn(h,x,y)))m++;
  return m;
}
function ofeSet(sid){
  const J=ofeJ(),S_=J.set[sid];if(!S_)return;
  /* one step on the undo list for the whole set */
  ofeDo(d=>{d.f=S_.floor;d.wp=S_.paper;d.wc=S_.paint;});
  for(const role of ['carpet','sofa','desk','lamp'])ofeSwap(role,S_[role],true);
  const k=S_.sig[0];
  if(!OFE.d.p.some(q=>q.k===k)){const R=J.rooms[OFE.d.r],b=R.ip.reduce((m,q)=>[Math.min(m[0],q[0]),Math.min(m[1],q[1]),Math.max(m[2],q[0]),Math.max(m[3],q[1])],[1e9,1e9,-1e9,-1e9]);
    /* where the set puts it in the Oval Office, carried over to this room's own floor */
    const at=([sx,sy,sa],here)=>{const a=((+sa||0)%360+360)%360,x=here?sx:b[0]+(sx-210)/860*(b[2]-b[0]),y=here?sy:b[1]+(sy-110)/600*(b[3]-b[1]),f=ofeClamp(k,x,y,a);return {k,x:f.x,y:f.y,a};};
    /* or where it lies best in this very room (in: the room's own measures) */
    const own=(S_.in||{})[OFE.d.r];
    /* a long piece has other places too (alt): the first where it lies on nothing but a carpet, else where it covers least */
    let q=own?at(own,1):at(S_.sig.slice(1));const D_=S_.seats?{p:OFE.d.p.filter(o=>ofeRole(o.k)!=='sofa')}:OFE.d;
    if(S_.alt){let m=ofeOver(q,D_);for(const s of S_.alt){if(!m)break;const o=at(s),w=ofeOver(o,D_);if(w<m){m=w;q=o;}}}
    /* a signature with seats of its own (seats) takes the place of the sofas it would lie on, and the lamps that stood by
       them step aside, straight away from it, as far as they need to (ofeSeatsBack puts them back) */
    if(S_.seats){q.tk=[];OFE.d.p=OFE.d.p.filter((o,i)=>ofeRole(o.k)!=='sofa'||!ofeOver(q,{p:[o]})||!q.tk.push([i,o]));}
    if(S_.seats)for(const o of OFE.d.p)if(ofeRole(o.k)==='lamp'&&ofeOver(q,{p:[o]})){const l=Math.hypot(o.x-q.x,o.y-q.y)||1;
      for(let i=1;i<=12;i++){const p={...o,x:Math.round(o.x+(o.x-q.x)/l*6*i),y:Math.round(o.y+(o.y-q.y)/l*6*i)};if(!ofeFits(R,ofeP(o.k),p.x,p.y,p.a||0))break;if(!ofeOver(q,{p:[p]})&&!ofeOver(p,{p:OFE.d.p.filter(z=>z!==o)})){ofeNudge(o,p.x,p.y);break;}}}
    OFE.d.p.push(q);}
  OFE.sel=-1;
}
function ofeTakeOff(){
  const n=S.nation,J=ofeJ();
  ofeDo(d=>{
    let saved=null;try{saved=JSON.parse(OFE.saved||'null');}catch(e){}
    for(const [k,T] of [['f',J.floor],['wc',J.paint],['wp',J.paper]])if(d[k]&&ofcLk(n,T[d[k]]))d[k]=saved&&saved[k]&&!ofcLk(n,T[saved[k]])?saved[k]:'';
    d.p=ofeSeatsBack(n,d.p).filter(q=>{if(!ofcLk(n,ofeP(q.k)))return true;const W=q.w&&ofeP(q.w);if(W&&!ofcLk(n,W)){q.k=q.w;q.a=q.wa||0;delete q.w;delete q.wa;return true;}return false;});
  });
  OFE.sel=-1;
}
function ofeShuffle(){
  const n=S.nation,J=ofeJ(),pick=a=>a[Math.floor(Math.random()*a.length)],free=a=>a.filter(o=>!ofcLk(n,o));
  const role=r=>free(Object.entries(J.cat).filter(([k,c])=>c.role===r).map(([k,c])=>Object.assign({k},c)));
  ofeDo(d=>{d.f=Math.random()<.2?'':pick(free(J.floors)).id;d.wc=Math.random()<.25?'':pick(free(J.paints)).id;d.wp=Math.random()<.35?'':pick(free(J.papers)).id;});
  for(const r of ['carpet','sofa','desk','lamp']){const L=role(r);if(L.length&&OFE.d.p.some(q=>ofeRole(q.k)===r))ofeSwap(r,pick(L).k,true);}
  OFE.sel=-1;
}
function ofeTurn(i,by){const q=OFE.d.p[i];if(!q)return;ofeDo(d=>{const p=d.p[i];p.a=((p.a+by)%360+360)%360;const f=ofeClamp(p.k,p.x,p.y,p.a);p.x=f.x;p.y=f.y;});}
function ofeBack(i){
  const q=OFE.d.p[i];if(!q)return;const J=ofeJ(),R=J.rooms[OFE.d.r],P=R.by[q.k];
  ofeDo(d=>{const p=d.p[i];if(P){p.x=P.x;p.y=P.y;p.a=0;}else{p.a=0;const f=ofeClamp(p.k,p.x,p.y,0);p.x=f.x;p.y=f.y;}});
}
function ofeRemove(i){if(!OFE.d.p[i])return;ofeDo(d=>{d.p.splice(i,1);});OFE.sel=-1;}
function ofeRestore(id){const J=ofeJ(),R=J.rooms[OFE.d.r],P=R.by[id];if(!P||OFE.d.p.some(q=>q.k===id))return;ofeDo(d=>{ofeOwnIn(d,R,P);ofeSort(d);});}
/* one of the room's own pieces back at its place, and in its place among the others (what lies under what) */
function ofeOwnIn(d,R,P){const ix=R.pieces.indexOf(P);let at=0;d.p.forEach((q,i)=>{const j=R.pieces.findIndex(o=>o.id===q.k);if(j>=0&&j<ix)at=i+1;});d.p.splice(at,0,{k:P.id,x:P.x,y:P.y,a:0});}

/* ── the editor's page ── */
function ofeSwatch(o,on,lk,act,v,inner,title){
  return `<button type="button" class="ofe-it${on?' on':''}${lk?' lk':''}" data-ofe="${act}" data-v="${esc(v)}" aria-pressed="${on}" title="${esc(title)}">${inner}${on?'<span class="ofe-use">In use</span>':''}${lk?'<span class="ofe-lock" aria-hidden="true">🔒</span>':''}</button>`;
}
/* the title of the edict a piece comes with ('' for any other piece) */
function ofcEdT(k){const e=OFC_ED[k],is=e&&typeof ISSUE_BY_ID==='object'&&ISSUE_BY_ID[e[0]];return is&&is.t?String(is.t):'';}
function ofeEarn(o){const J=ofeJ(),s=o&&o.lock&&J.set[o.lock];if(o&&o.m4)return 'A gift to the first 400 nations';if(s&&OFC_GIFT_SETS[s.id])return OFC_GIFT_SETS[s.id].how;if(o&&o.ed){const t=ofcEdT(o.ed);return t?`An answer to “${t}”`:'An answer to an edict';}return s?`Earn ${s.ach.name}`:'';}
function ofeCap(o,lk){const t=o.ed&&ofcEdT(o.ed);return `<span class="ofe-cap">${esc(o.label)}</span>${lk?`<span class="ofe-earn">${esc(ofeEarn(o))}</span>`:t?`<span class="ofe-set">From “${esc(t)}”</span>`:o.set?`<span class="ofe-set">${esc(o.set)}</span>`:''}`;}
function ofeTabBody(n){
  const J=ofeJ(),d=OFE.d,R=J.rooms[d.r],lk=o=>ofcLk(n,o),th=(f,a)=>`<img src="${OFC_DIR}${f}?v=${OFC_DV}" alt="" loading="lazy" decoding="async"${a||''}>`;
  const own=(act,on,lbl)=>`<button type="button" class="ofe-it ofe-own${on?' on':''}" data-ofe="${act}" data-v="" aria-pressed="${on}"><span class="ofe-ownp" aria-hidden="true">${esc(OFC_ROOMS[d.r][0])}</span><span class="ofe-cap">${esc(lbl)}</span>${on?'<span class="ofe-use">In use</span>':''}</button>`;
  const t=OFE.tab;
  if(t==='sets'){
    const all=J.sets.filter(s=>ofcSeen(n,s)),of=(s,t)=>!!OFC_GIFT_SETS[s.id]&&OFC_GIFT_SETS[s.id].tier===t,st=s=>of(s,'Story'),sh=s=>of(s,'Shop'),gs=all.filter(s=>OFC_GIFT_SETS[s.id]&&!st(s)&&!sh(s)).length,ss=all.filter(st).length,hs=all.filter(sh).length,num=k=>['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve'][k]||String(k);
    const lead=gs||ss||hs?[num(all.length-gs-ss-hs).toLowerCase()+' the reward of an achievement',gs?(gs===1?'one a gift':num(gs).toLowerCase()+' gifts'):'',ss?(ss===1?'one the reward of a story':num(ss).toLowerCase()+' the rewards of stories'):'',hs?num(hs).toLowerCase()+' from the Shop':''].filter(Boolean).join(', '):'each the reward of an achievement';
    /* a set that is a gift comes first once it is the nation’s, else after those of the achievements */
    const order=all.filter(s=>OFC_GIFT_SETS[s.id]&&ofcHasSet(n,s.id)).concat(all.filter(s=>!OFC_GIFT_SETS[s.id]),all.filter(s=>OFC_GIFT_SETS[s.id]&&!ofcHasSet(n,s.id)));
    return `<p class="hint ofe-hint">${num(all.length)} complete offices: ${lead}. Try one on before it is yours: only you see it, and saving leaves it out.</p>`+order.map(s=>{
    const has=ofcHasSet(n,s.id),G=OFC_GIFT_SETS[s.id],tier=G?G.tier||'Gift':s.tier==='x'?'Prismatic':'Platinum',tc=G?'g':s.tier==='x'?'x':'p',gw=G&&(!G.tier||!!G.p),got=has?(gw?'Yours':'Earned'):(gw?'Not yours':'Not yet earned');
    return `<div class="ofe-setc" style="--sd:${safeColor(s.dot,'#555')};--sc0:${safeColor(s.chip[0],'#eee')};--sc1:${safeColor(s.chip[1],'#333')}"><div class="ofe-seth"><b>${esc(s.name)}</b><span class="ofe-tier ofe-t${tc}">${tier}</span></div>
    <p class="ofe-setw">${esc(s.cat)} · ${esc(G?G.how:s.ach.name)}</p><p class="hint">${esc(G?G.text:s.ach.text)}</p>
    <div class="row ofe-seta"><span class="ofe-got${has?' on':''}">${got}</span><button type="button" class="btn small${has?'':' ghost'}" data-ofe="set" data-v="${esc(s.id)}">${has?'Furnish with it':'Try it on'}</button>${G&&G.p&&!has?`<button type="button" class="btn small" data-ofe="shop" data-v="${esc(s.id)}">See the pack</button>`:''}</div></div>`;}).join('');
  }
  if(t==='floor')return `<div class="ofe-grid">${own('floor',!d.f,'The room’s own')}${J.floors.filter(f=>ofcSeen(n,f)).map(f=>ofeSwatch(f,d.f===f.id,lk(f),'floor',f.id,th('th_floor_'+f.id+'.webp')+ofeCap(f,lk(f)),f.label)).join('')}</div>`;
  if(t==='walls'){
    const pp=p=>`<svg viewBox="0 0 60 40" aria-hidden="true"><defs>${ofcPaperPat('ofeP'+p.id,p)}</defs><rect width="60" height="40" fill="url(#ofeP${p.id})"/></svg>`;
    return `<h4 class="ofe-h">Wall colour</h4><div class="ofe-grid ofe-sw">${own('paint',!d.wc,'The room’s own')}${J.paints.filter(p=>ofcSeen(n,p)).map(p=>ofeSwatch(p,d.wc===p.id,lk(p),'paint',p.id,`<span class="ofe-chip" style="background:${safeColor(p.c,'#ccc')}"></span>`+ofeCap(p,lk(p)),p.label)).join('')}</div>
    <h4 class="ofe-h">Wallpaper</h4><p class="hint ofe-hint">A band of paper along the inside of the walls.</p><div class="ofe-grid ofe-sw">${own('paper',!d.wp,'No paper')}${J.papers.filter(p=>ofcSeen(n,p)).map(p=>ofeSwatch(p,d.wp===p.id,lk(p),'paper',p.id,pp(p)+ofeCap(p,lk(p)),p.label)).join('')}</div>`;
  }
  if(['carpet','sofa','desk','lamp'].includes(t)){
    const inUse=new Set(d.p.map(q=>q.k)),ownOn=!d.p.some(q=>ofeRole(q.k)===t&&J.cat[q.k]),has=R.pieces.some(p=>p.role===t);
    const lbl={carpet:'The room’s own carpets',sofa:'The room’s own seats',desk:'The room’s own desk',lamp:'The room’s own lamps'}[t];
    const note={lamp:has?'':'This room has no lamps of its own: choosing one sets two beside the desk.',desk:'The leader sits at the desk, wherever it goes.'}[t]||'';
    return (note?`<p class="hint ofe-hint">${esc(note)}</p>`:'')+`<div class="ofe-grid">${has?own('pick-'+t,ownOn,lbl):''}${Object.entries(J.cat).filter(([k,c])=>c.role===t&&ofcSeen(n,c)).map(([k,c])=>ofeSwatch(c,inUse.has(k),lk(c),'pick-'+t,k,th('th_p_'+k+'.webp')+ofeCap(c,lk(c)),c.label)).join('')}</div>`;
  }
  if(t==='more'){
    const gone=R.pieces.filter(p=>!d.p.some(q=>q.k===p.id));
    /* the pieces that come with edicts: the nation's own first; a desk, sofa or lamp among them takes the place of the room's own */
    const ed=Object.keys(OFC_ED).filter(k=>J.cat[k]),got=ed.filter(k=>!lk(J.cat[k])),inUse=new Set(d.p.map(q=>q.k));
    const edAct=k=>['desk','sofa','lamp'].includes(J.cat[k].role)?'pick-'+J.cat[k].role:'add';
    const m4=Object.keys(OFC_M4).filter(k=>J.cat[k]),m4Act=k=>['carpet','desk','sofa','lamp'].includes(J.cat[k].role)?'pick-'+J.cat[k].role:'add';
    return `<p class="hint ofe-hint">Each one is added to the room; drag it where you want it.</p><div class="ofe-grid">${Object.entries(J.cat).filter(([k,c])=>k.startsWith('m_')&&!c.ed&&!c.m4&&ofcSeen(n,c)).map(([k,c])=>ofeSwatch(c,false,lk(c),'add',k,th('th_p_'+k+'.webp')+ofeCap(c,lk(c)),c.label+(lk(c)?' (try on)':''))).join('')}</div>`
      +(ed.length?`<h4 class="ofe-h">From edicts <span class="ofe-edn">${got.length} of ${ed.length}</span></h4><p class="hint ofe-hint">Each comes with one answer to an edict. Try one on before it is yours: only you see it, and saving leaves it out.</p><div class="ofe-grid">${got.concat(ed.filter(k=>!got.includes(k))).map(k=>{const c=J.cat[k],l=lk(c),a=edAct(k);return ofeSwatch(c,a!=='add'&&inUse.has(k),l,a,k,th('th_p_'+k+'.webp')+ofeCap(c,l),c.label+(l?' (try on)':''));}).join('')}</div>`:'')
      +(m4.length?`<h4 class="ofe-h">From the 400-nation gift <span class="ofe-edn">${ofcM4Has(n)?m4.length:0} of ${m4.length}</span></h4><p class="hint ofe-hint">${ofcM4Has(n)?'The office pack from the gift to the first 400 nations.':'The office pack in the gift to the first 400 nations. Try one on: only you see it, and saving leaves it out.'}</p><div class="ofe-grid">${m4.map(k=>{const c=J.cat[k],l=lk(c),a=m4Act(k);return ofeSwatch(c,a!=='add'&&inUse.has(k),l,a,k,th('th_p_'+k+'.webp')+ofeCap(c,l),c.label+(l?' (try on)':''));}).join('')}</div>`:'')
      +(gone.length?`<h4 class="ofe-h">Taken out of the room</h4><div class="ofe-gone">${gone.map(p=>`<button type="button" class="cst-b" data-ofe="restore" data-v="${esc(p.id)}">↩ ${esc(p.label||OFE_ROLE[p.role]||'Piece')}</button>`).join('')}</div>`:'');
  }
  return '';
}
function ofeSelBox(){
  const q=OFE.d.p[OFE.sel];if(!q)return `<div class="ofe-selb ofe-none"><p class="hint">Drag any piece to move it. Double-click turns it by 45°. Pick one to turn, put back or remove it; the arrow keys nudge it.</p></div>`;
  const P=ofeP(q.k),room=!!ofeJ().rooms[OFE.d.r].by[q.k];
  const lb=ofeLabel(q.k),rl=OFE_ROLE[P&&P.role]||'';
  return `<div class="ofe-selb"><div><b>${esc(lb)}</b>${rl&&!lb.toLowerCase().includes(rl)?` <span class="hint">${esc(rl)}</span>`:''}</div>
  <div class="row ofe-sela"><button type="button" class="cst-b" data-ofe="turn" data-v="-45" title="Turn left (Shift+R)">↺</button><button type="button" class="cst-b" data-ofe="turn" data-v="45" title="Turn right (R)">↻ 45°</button>
  <button type="button" class="cst-b" data-ofe="back" title="${room?'Back to its own place':'Square it up again'}">Put back</button><button type="button" class="cst-b" data-ofe="remove" title="Delete">Remove</button><button type="button" class="cst-b" data-ofe="unsel" aria-label="Done with this piece">✓</button></div></div>`;
}
function ofePaint(el,n){
  const J=ofeJ();if(!J||!J.rooms[OFE.d.r]){OFE.on=false;return false;}
  const body=el.querySelector('.ofe-body'),top=body?body.scrollTop:0,R=OFC_ROOMS[OFE.d.r],tr=ofeTryOn(n);
  const sets=[...new Set(tr.map(o=>o.lock))].map(s=>J.set[s]&&J.set[s].name).filter(Boolean).concat(tr.some(o=>o.ed)?['edicts']:[]).concat(tr.some(o=>o.m4)?['the 400-nation gift']:[]);
  const T=[['day','Day'],['dusk','Dusk'],['night','Night']],b=(k,l,t,dis,cls)=>`<button type="button" class="cst-b${cls?' '+cls:''}" data-ofe="${k}"${t?` title="${esc(t)}"`:''}${dis?' disabled':''}>${l}</button>`;
  el.innerHTML=`<div class="cst-bar"><h2 class="cst-h">${OFE.ct?'Redecorate for Certamen':'Redecorate'}</h2><span class="ofc-of">${esc(R[0]+(OFE.ct?' · for your entry only':''))}</span>
  <div class="cst-g">${b('undo','↶ Undo','Undo (Ctrl+Z)',!OFE.hist.length)}${b('redo','↷ Redo','Redo (Ctrl+Y)',!OFE.fut.length)}</div>
  <div class="cst-g" role="group" aria-label="The hour">${T.map(([k,l])=>`<button type="button" class="cst-b${OFC.t===k?' on':''}" data-ofc="t" data-v="${k}" aria-pressed="${OFC.t===k}">${l}</button>`).join('')}</div>
  <div class="cst-g"><button type="button" class="cst-b${OFE.snap?' on':''}" data-ofe="snap" aria-pressed="${OFE.snap}" title="Move in steps of ${OFC_SNAP}">Snap</button>${b('shuffle','🎲 Shuffle','Pick a floor, walls and furniture at random from what you have')}${b('start','Start again','The room as it was built')}</div><span class="cst-sp"></span>
  <div class="cst-g">${b('discard','Discard','',!ofeDirty())}<button type="button" class="cst-b cst-pri" id="ofe-save" data-ofe="save">Save</button><button type="button" class="cst-b" id="ofc-close" data-ofe="exit" aria-label="Leave Redecorate">✕</button></div></div>
  <div class="ofc-main ofe-main"><section class="ofc-stage ofe-stage">${tr.length?`<div class="ofe-try" role="status"><span>Trying on ${tr.length} piece${tr.length===1?'':'s'} from ${esc(sets.join(' and '))}. Only you see them, and saving leaves them out.</span><button type="button" class="btn small" data-ofe="takeoff">Take off</button></div>`:''}
  ${ofcStage(n,OFE.ct?CT_OFC_ID:myId(),{r:OFE.d.r,f:OFE.d.f,wc:OFE.d.wc,wp:OFE.d.wp,p:OFE.d.p.map(q=>[q.k,q.x,q.y,q.a])},OFC.t,'ofc-big',true)}</section>
  <aside class="cst-pane ofe-side">${ofeSelBox()}<div class="cst-tabs ofe-tabs" role="tablist">${OFE_TABS.map(([k,l])=>`<button type="button" role="tab" class="cst-tab${OFE.tab===k?' on':''}" data-ofe="tab" data-v="${k}" aria-selected="${OFE.tab===k}">${l}</button>`).join('')}</div>
  <div class="ofe-body" role="tabpanel">${ofeTabBody(n)}</div></aside></div>`;
  const nb=el.querySelector('.ofe-body');if(nb)nb.scrollTop=top;ofeHl();
  return true;
}
/* the outline of the chosen piece */
function ofeHl(){
  const sv=document.querySelector('.ofe-sv');if(!sv)return;const hl=sv.querySelector('.ofe-hl'),q=OFE.d.p[OFE.sel],P=q&&ofeP(q.k);
  if(!hl)return;if(!P){hl.setAttribute('points','');return;}
  hl.setAttribute('points',(P.hull||[]).map(h=>h.join(',')).join(' '));hl.setAttribute('transform',ofcTr(q.x,q.y,q.a));
}
function ofeMoveDom(i){
  const sv=document.querySelector('.ofe-sv'),q=OFE.d.p[i];if(!sv||!q)return;const tr=ofcTr(q.x,q.y,q.a);
  for(const g of document.querySelectorAll(`#ofe-pic [data-i="${i}"]`))g.setAttribute('transform',tr);
  if(i===OFE.sel)ofeHl();
}
function ofeSvgPt(sv,e){const m=sv.getScreenCTM();if(!m)return null;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());return {x:p.x,y:p.y};}
document.addEventListener('pointerdown',e=>{
  if(!OFE.on||e.button>0)return;const g=e.target&&e.target.closest?e.target.closest('.ofe-sv .ofc-pc'):null;if(!g)return;
  e.preventDefault();const i=+g.dataset.i,q=OFE.d.p[i],sv=g.ownerSVGElement;if(!q||!sv)return;const pt=ofeSvgPt(sv,e);if(!pt)return;
  const was=OFE.sel;OFE.sel=i;OFE.drag={i,dx:q.x-pt.x,dy:q.y-pt.y,moved:false,h:JSON.stringify(OFE.d),sv,x0:q.x,y0:q.y};
  try{sv.setPointerCapture(e.pointerId);}catch(err){}
  if(was!==i){const sb=document.querySelector('.ofe-selb');if(sb)sb.outerHTML=ofeSelBox();ofeHl();}
});
document.addEventListener('pointermove',e=>{
  const D=OFE.drag;if(!OFE.on||!D)return;const pt=ofeSvgPt(D.sv,e);if(!pt)return;const q=OFE.d.p[D.i];if(!q)return;
  let x=pt.x+D.dx,y=pt.y+D.dy;if(OFE.snap){x=Math.round(x/OFC_SNAP)*OFC_SNAP;y=Math.round(y/OFC_SNAP)*OFC_SNAP;}
  if(!D.moved&&Math.hypot(x-D.x0,y-D.y0)<3)return;D.moved=true;
  const f=ofeClamp(q.k,x,y,q.a);q.x=f.x;q.y=f.y;ofeMoveDom(D.i);
  const w=D.sv.querySelector('.ofe-wall');if(w)w.classList.toggle('hit',f.hit);
});
function ofeDrop(){
  const D=OFE.drag;if(!D)return;OFE.drag=null;
  const w=D.sv.querySelector('.ofe-wall');if(w)w.classList.remove('hit');
  if(D.moved){OFE.hist.push(D.h);if(OFE.hist.length>40)OFE.hist.shift();OFE.fut=[];OFE.leave=0;ofcPaint();}
}
document.addEventListener('pointerup',ofeDrop);document.addEventListener('pointercancel',ofeDrop);
document.addEventListener('dblclick',e=>{
  if(!OFE.on)return;const g=e.target&&e.target.closest?e.target.closest('.ofe-sv .ofc-pc'):null;if(!g)return;
  e.preventDefault();OFE.sel=+g.dataset.i;ofeTurn(OFE.sel,45);ofcPaint();
});
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest?e.target.closest('[data-ofe]'):null;if(!b||!OFE.on)return;e.preventDefault();
  const a=b.dataset.ofe,v=b.dataset.v||'',n=S.nation;if(!n)return;
  if(a==='tab'){OFE.tab=OFE_TABS.some(t=>t[0]===v)?v:'sets';ofcPaint();const x=document.querySelector(`[data-ofe="tab"][data-v="${OFE.tab}"]`);if(x)x.focus({preventScroll:true});return;}
  if(a==='save'){ofeSave();return;}
  if(a==='exit'){ofeExit(false);return;}
  /* a complete office sold in the Shop: out of Redecorate first (its own question about unsaved work stands), then its pack, open on it */
  if(a==='shop'){const G=OFC_GIFT_SETS[v];if(!G||!G.p)return;ofeExit(false);if(OFE.on)return;ofcClose();SHOP.drNew=true;SHOP.dr=G.p;SHOP.pc=G.pc||'';if(S.view==='shop')render();else go('shop');
    requestAnimationFrame(()=>{const d=document.querySelector('.shop-dr');if(d)d.focus({preventScroll:true});});return;}
  if(a==='discard'){OFE.d=ofeFrom(JSON.parse(OFE.saved||'null')||ofcDefault(ofeJ(),OFE.d.r));OFE.hist=[];OFE.fut=[];OFE.sel=-1;toast('Changes discarded.');}
  else if(a==='undo'){const h=OFE.hist.pop();if(h){OFE.fut.push(JSON.stringify(OFE.d));OFE.d=JSON.parse(h);OFE.sel=-1;}}
  else if(a==='redo'){const h=OFE.fut.pop();if(h){OFE.hist.push(JSON.stringify(OFE.d));OFE.d=JSON.parse(h);OFE.sel=-1;}}
  else if(a==='snap')OFE.snap=!OFE.snap;
  else if(a==='shuffle')ofeShuffle();
  else if(a==='start'){ofeDo(d=>{Object.assign(d,ofeFrom(ofcDefault(ofeJ(),d.r)));});OFE.sel=-1;}
  else if(a==='floor')ofeDo(d=>{d.f=v;});
  else if(a==='paint')ofeDo(d=>{d.wc=v;});
  else if(a==='paper')ofeDo(d=>{d.wp=v;});
  else if(a.startsWith('pick-'))ofeSwap(a.slice(5),v);
  else if(a==='add')ofeAdd(v);
  else if(a==='restore')ofeRestore(v);
  else if(a==='set')ofeSet(v);
  else if(a==='takeoff')ofeTakeOff();
  else if(a==='turn'){ofeTurn(OFE.sel,+v||45);}
  else if(a==='back')ofeBack(OFE.sel);
  else if(a==='remove')ofeRemove(OFE.sel);
  else if(a==='unsel')OFE.sel=-1;
  else return;
  ofcPaint();
});
document.addEventListener('keydown',e=>{
  if(!OFE.on||!OFC.on||e.defaultPrevented)return;const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable))return;
  const z=(e.ctrlKey||e.metaKey)&&!e.altKey;
  if(z&&(e.key==='z'||e.key==='Z')&&!e.shiftKey){e.preventDefault();document.querySelector('[data-ofe="undo"]')?.click();return;}
  if(z&&(e.key==='y'||((e.key==='z'||e.key==='Z')&&e.shiftKey))){e.preventDefault();document.querySelector('[data-ofe="redo"]')?.click();return;}
  const q=OFE.d.p[OFE.sel];if(!q)return;
  const mv={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(mv){e.preventDefault();const s=e.shiftKey?20:4;ofeDo(d=>{const p=d.p[OFE.sel],f=ofeClamp(p.k,p.x+mv[0]*s,p.y+mv[1]*s,p.a);p.x=f.x;p.y=f.y;});ofcPaint();return;}
  if(e.key==='r'||e.key==='R'){e.preventDefault();ofeTurn(OFE.sel,e.shiftKey?-45:45);ofcPaint();return;}
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();ofeRemove(OFE.sel);ofcPaint();}
});
/* ── the pieces that come with edicts (OFC_ED): given with the answer, kept in n.ofu ──
   A nation that gave the answer before the piece existed gets it from its record of answers (n.answered) on load; a
   gamble that failed took its g effects instead, and gives no piece. */
const OFC_EDK=Object.keys(OFC_ED);
function ofcEdFor(id,o){return OFC_EDK.filter(k=>OFC_ED[k][0]===id&&OFC_ED[k][1]===o);}
NORM_HOOKS.push((n,d)=>{
  delete n.ofu;const a=d&&d.ofu,v=new Set(Array.isArray(a)?a.filter(k=>typeof k==='string'&&OFC_ED[k]):[]);
  if(!n.npc&&Array.isArray(n.answered))for(const r of n.answered){if(!r||!(r.o>=0)||r.g===0)continue;for(const k of ofcEdFor(r.id,r.o))v.add(k);}
  if(v.size)n.ofu=OFC_EDK.filter(k=>v.has(k));
});
geoAfter=(f=>function(n,opt,ent,now){const notes=f.apply(this,arguments)||[];
  if(!n||n.npc||!ent)return notes;const is=ISSUE_BY_ID[ent.id],o=is?is.o.indexOf(opt):-1;if(o<0)return notes;
  const ks=ofcEdFor(ent.id,o).filter(k=>!ofcEdHas(n,k));if(!ks.length)return notes;
  n.ofu=OFC_EDK.filter(k=>ofcEdHas(n,k)||ks.includes(k));
  const r=n.ofc&&OFC_ROOMS[n.ofc.r]?ofcGo(n.ofc.r):'';
  for(const k of ks){const e=OFC_ED[k],tab={d:'Desks',s:'Sofas',l:'Lamps'}[k[0]]||'More';
    notes.push(['The Office',`New for your ${r||'office'}: ${e[2]}. ${e[3].replace(/\{R\}/g,r||'office')} ${r?`Place it with Redecorate, under ${tab}.`:'It will be waiting in Redecorate once you have an office.'}`]);}
  return notes;})(geoAfter);
/* ── the six offices earned: an achievement for each set, and its reward line ──
   Each asks for a run of play in one part of the game. The set is tried on in Redecorate before it is earned, and only
   furnishes the room for keeps once the achievement is on the nation's record (n.ach), which is what everyone else sees. */
const OFC_SET_NAME={tea:'the Tea Pavilion',launch:'Launch Control',sea:'the Admiralty',forum:'the Forum',curio:'the Wunderkammer',bank:'the Banking Hall'};
/* the last war this nation was in: Infinity while one goes on, else when the latest ended (0: never) */
function ofcLastWar(x){return achM(x,'ofcwar',()=>{
  let t=0;try{for(const y of allNations()){if(y.id===x.id)continue;const p=pairWar(x.id,y.id);if(p.war)return Infinity;if(+p.peaceAt>t)t=+p.peaceAt;}}catch(e){}
  for(const r of Array.isArray(x.n.wrp)?x.n.wrp:[])if(r&&+r.t1>t)t=+r.t1;
  for(const w of Array.isArray(x.n.wh)?x.n.wh:[])if(w&&+w.b>t)t=+w.b;
  return t;});}
/* three treaties in force together: since the third of them came into force (days) */
function ofcTy3(x){const at=aTyLive(x).map(T=>+T.at||+T.t||0).filter(v=>v>0).sort((a,b)=>a-b);return at.length>=3?Math.max(0,Math.floor((x.now-at[2])/DAY)):0;}
achParts('dip','dip-pax','p','The Unhurried Peace','Keep three treaties in force at once for 60 days, without a war in all that time.',x=>{
  const d=ofcTy3(x),w=ofcLastWar(x);
  return [achP(`Three treaties in force at once for 60 days (now ${d} day${d===1?'':'s'})`,d>=60),achP('No war in those 60 days',w!==Infinity&&x.now-w>=60*DAY)];},{ofs:'tea'});
achParts('exp','sp-two','x','Two Worlds','Grow colonies on the Moon and on Mars to ten million people each, and chart 80 of the Moon’s sectors at Mission Control.',x=>{
  let c=0;try{if(achMc(x))for(const v of mcReveal(x.n,x.now))if(v>=2)c++;}catch(e){}
  return [achP('Ten million people on the Moon',!x.npc&&spMileHit(x.n,'moon',1)),achP('Ten million people on Mars',!x.npc&&spMileHit(x.n,'mars',1)),achP(`80 of the Moon’s sectors charted (now ${c})`,c>=80)];},{ofs:'launch'});
achParts('bld','ds-seas','p','Master of the Seas','Have a Harbour standing in 8 cities, finish a sea tunnel and bring home a haul from a Grand Port.',x=>{
  const h=(x.n.cities||[]).filter(c=>(c.b||[]).some(b=>b&&b.k==='harbour'&&b.d<=x.now)).length;
  let tun=false;try{tun=aInfra(x,'tunnel')>0||jvList(x.id).some(V=>V.k==='tunnel'&&jvLive(V,x.now)&&x.now>=V.d);}catch(e){}
  return [achP(`A Harbour standing in 8 cities (now ${h})`,h>=8),achP('A sea tunnel finished',tun),achP('A haul brought home from a Grand Port',aT(x,'ds:h6')+aT(x,'ds:h7')>0)];},{ofs:'sea'});
achParts('dip','asm-senate','p','Voice of the Senate','Serve as Delegate of your Regional Assembly and see ten resolutions you proposed pass.',x=>{
  const m=aT(x,'asm:mine');return [achP('Served as Delegate',aT(x,'asm:del')>0),achP(`Ten resolutions you proposed passed (now ${m})`,m>=10)];},{ofs:'forum'});
achParts('mus','mus-wonder','p','Every Case a Wonder','Fill all twelve display cases, complete ten collection sets and lead your region’s museums on 30 days.',x=>{
  let c=0,s=0,y=0;try{if(!x.npc){c=mwOnShow(x.n).length;s=collSetsDone(x.n);y=+(aMw(x)||{}).yr||0;}}catch(e){}
  return [achP(`All twelve display cases filled (now ${c})`,c>=12),achP(`Ten collection sets complete (now ${s})`,s>=10),achP(`First among the region’s museums on 30 days (now ${y})`,y>=30)];},{ofs:'curio'});
achParts('eco','eco-hard','p','Hard Currency','Have three nations use your currency, keep eight trade deals running at once and collect fifteen nations’ banknotes.',x=>{
  let u=0;try{u=x.me?cuMembers(x.id||myId()).length:0;}catch(e){}
  const dl=aDeals(x),b=Object.keys(cuAlbOf(x.n)).length;
  return [achP(`Three nations use your currency (now ${u})`,u>=3),achP(`Eight trade deals running at once (now ${dl})`,dl>=8),achP(`Fifteen nations’ banknotes in your album (now ${b})`,b>=15)];},{ofs:'bank',mp:1});
/* the reward line: the office it furnishes, with a way to try it on or furnish with it */
achCard=(f=>function(q,ctx){
  let h=f.apply(this,arguments);
  try{const a=q&&q.a,s=a&&a.ofs&&OFC_SET_NAME[a.ofs];if(s&&!(a.sec&&!q.on)){
    const me=ctx&&ctx.me&&S.nation&&S.nation.ofc&&OFC_ROOMS[S.nation.ofc.r];
    const b=me?` <button class="linkish small" data-ofc="deco" data-set="${esc(a.ofs)}">${q.on?'Furnish your '+esc(ofcGo(S.nation.ofc.r))+' with it':'Try it on in Redecorate'}</button>`:'';
    h=h.replace(/<\/div><\/article>$/,`<p class="ach-rw">${q.on?'Reward':'Unlocks'}: ${esc(s.charAt(0).toUpperCase()+s.slice(1))}, a complete office to furnish in Redecorate.${b}</p></div></article>`);}}catch(e){}
  return h;
})(achCard);
for(const [k,v] of Object.entries({'Redecorate':'Redécorer','Sets':'Ensembles','Floor':'Sol','Walls':'Murs','Carpets':'Tapis','Sofas':'Canapés','Desks':'Bureaux','Lamps':'Lampes','More':'Plus','Snap':'Grille','Start again':'Recommencer','Discard':'Annuler les changements','Save':'Enregistrer','Take off':'Retirer','Put back':'Remettre','Remove':'Enlever','In use':'Utilisé','Earned':'Obtenu','Not yet earned':'Pas encore obtenu','Try it on':'Essayer','Furnish with it':'Meubler avec','Wall colour':'Couleur des murs','Wallpaper':'Papier peint','No paper':'Sans papier','Taken out of the room':'Sortis de la pièce'}))if(typeof FR_UI==='object'&&!(k in FR_UI))FR_UI[k]=v;
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.OFE=()=>({OFE,OFC_DEC,OFC_SETS,OFC_PMAX,ofcDecGet,ofcDecClean,ofcDecOf,ofcDefault,ofcView,ofcLk,ofcHasSet,ofeOpen,ofeOut,ofeSave,ofeExit,ofeSwap,ofeSet,ofeAdd,ofeTakeOff,ofeClamp,ofeFits,ofeTurn,ofeRemove,ofeRestore,ofeShuffle,ofcPicSig,ofcTy3,ofcLastWar});}catch(e){}

/* the region's next wonders (gws, further down): their edicts land on the desk here, before the inbox memo (SI_KEEP)
   below, which has to wrap every other wrapper; gwsDue is read when the desk is caught up, long after it is defined. One by
   which the region decides something before a phase is finished (mv, the Mountain of Faces) lands on a full desk too: it
   would come too late behind ten others */
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=[];try{due=gwsDue(m);}catch(e){due=[];}if(!due.length)return m;
  const out=m===n?clone(m):m;for(const x of due)if(x.mv||deskN(out.inbox)<EDICT_KEEP)out.inbox.push({id:x.id,at:x.at});return out;
})(syncInbox);
/* the Bigger Hammer (its section is further down, after Bartholomew's): while the game is open, a toast as each of its
   edicts lands, once a device and only for an edict not long arrived. Here, as every tick wrapper must sit inside the
   scroll hold below; only once the nation has decided enough edicts for the story to begin, so the tick asks nothing before */
const BHT_KEY='edictum.bht';
tick=(f=>function(){
  try{const n=S.nation;
    if(n&&!OBS&&S.mode!=='readonly'&&bhOn(n)&&bhS(n)<BH_N&&bhCount(n)>=BH_AT){
      const now=Date.now(),v=syncInbox(n,now),x=v&&Array.isArray(v.inbox)?v.inbox.find(e=>e&&bhStep(e.id)):null;
      if(x){const k=bhStep(x.id),sd=String(n.seed);let o={};try{o=JSON.parse(localStorage.getItem(BHT_KEY)||'{}')||{};}catch(e){}
        if(!(o[sd]>=k)){o[sd]=k;try{const ks=Object.keys(o);for(const q of ks.slice(0,Math.max(0,ks.length-8)))if(q!==sd)delete o[q];localStorage.setItem(BHT_KEY,JSON.stringify(o));}catch(e){}
          if(now-x.at<6*3600e3)setTimeout(()=>toast({k:'bh',m:k===1?'A road foreman has written to the government about a stone in the road. His postcard is on your desk.':`Foreman Thackeray-Plumb is back on your desk with a bigger hammer: edict ${k} of ${BH_N}.`,go:{v:'issues',l:'Open edicts'}}),0);}}}
  }catch(e){console.warn('hammer',e);}
  return f.apply(this,arguments);
})(tick);
/* Bartholomew the snail (his section is further down): while the game is open, a toast as each of his edicts lands, once
   a device and only for an edict not long arrived. Here, as every tick wrapper must sit inside the scroll hold below */
const SNT_KEY='edictum.snt';
tick=(f=>function(){
  try{const n=S.nation;
    if(n&&!OBS&&S.mode!=='readonly'&&snNew(n)&&snS(n)<SN_N){
      const now=Date.now(),v=syncInbox(n,now),x=v&&Array.isArray(v.inbox)?v.inbox.find(e=>e&&snStep(e.id)):null;
      if(x){const k=snStep(x.id),sd=String(n.seed);let o={};try{o=JSON.parse(localStorage.getItem(SNT_KEY)||'{}')||{};}catch(e){}
        if(!(o[sd]>=k)){o[sd]=k;try{const ks=Object.keys(o);for(const q of ks.slice(0,Math.max(0,ks.length-8)))if(q!==sd)delete o[q];localStorage.setItem(SNT_KEY,JSON.stringify(o));}catch(e){}
          if(now-x.at<6*3600e3){const B=BUILDINGS[snBld(v)];
            setTimeout(()=>toast({k:'sn',m:k===1?`A snail has walked in through the door of your new ${B?B.n:'building'}. His story is on your desk.`:`Bartholomew the snail is back on your desk: edict ${k} of ${SN_N}.`,go:{v:'issues',l:'Open edicts'}}),0);}}}}
  }catch(e){console.warn('snail',e);}
  return f.apply(this,arguments);
})(tick);
/* the tick waits while the reader scrolls (scrollBusy, scroll speed 4 Dec 2026): it took 45-165 ms on a phone, a stop in
   the scroll each time; it runs once at the pause. Inside the tick's one pass (passRun, below), outside every other wrapper.
   And while the map moves (mapTickWait, 2026-12-22-map-saves.js) */
tick=(f=>function(){return mapTickWait()?undefined:f.apply(this,arguments);})(tick);
tick=(f=>function(){
  if(scrollBusy()){if(!SCQ.tick){SCQ.tick=true;scrollQuiet(()=>{SCQ.tick=false;tick();});}return;}
  return f.apply(this,arguments);
})(tick);

/* ───────── canals: watering the land, and the edict when one stops at a border (7 December 2026) ─────────
   The digging rules sit with the other routes (MP_CNL, cnlRoomWhy, cnlOriginWhy, beside mpTunnelPath). Here:
   - the land along a canal is watered (cnlIrrigate, on the city aggregate as a.cnlIrr): food +MP_CNL.irr from each hex a
     finished canal runs through, and each hex of the nation's land beside one, that one of its cities works, each once;
   - a finished canal waters an Aqueduct as a river or a lake does (cb3Water, within CB3_WATER hexes);
   - a canal that stops at a border: a finished canal of another player's nation, whole, whose far end (r.b, where it
     stops) touches this nation's land, with no canal of this nation ending beside it, brings this nation the edict "A
     Canal at the Border" (CNL_ID), once for each canal end (n.cnl.s keeps those answered or vetoed). It comes like any
     edict, when the desk has room. Its first answer, Dig on, lets the nation dig a canal from its own hexes beside that
     end (n.cnl.ok) while the canal is there, once it meets the rules every canal meets: its people (MP_CNL.tiers), a
     canal free, MP_CNL.len hexes at most. Its own canal may stop at another border in turn;
   - the nation whose canal is dug on hears of it (a Ministry of Works notice);
   - Transport, with Canal chosen, says all of this: what a nation may dig, its canals and where they stop, and where it
     may dig on from a neighbour's.
   n.cnl, the nation's own: {s: up to CNL_S canal ends answered ('region|nation|canal|hex'), ok: up to CNL_OK {nb, id, e,
   reg}}. The edict's desk entry carries its canal (cnl: {id, e, reg}) beside nb and nbn. Nothing on the server: like
   every route, a canal is worked out from the records of the region's nations. */
const CNL_ID='cnl-border',CNL_S=40,CNL_OK=12;
const CNL_ISSUES=[
{id:CNL_ID,c:'econ',t:'A Canal at the Border',q:'The {NBD} canal has been dug right up to our border, and there it stops, at a muddy bank with a lock gate and a sign that reads SORRY, THIS IS AS FAR AS WE GO. Engineers from {NB} say the water would be glad to go further. They have sent their plans across, rolled up in a bottle and floated over the last few metres, and Works Minister {WRK} has spread them out on the cabinet table.',o:[
 {t:'“Dig on from our side,” says Works Minister {WRK}. “Their water, our spades, one canal from end to end. Barges could sail from {NB} to {CAP}, and nobody would have to carry anything up a hill ever again.”',e:{nb:6,econ:1,b:{transport:2}},fx:'surveyors from {N} and {NB} have shaken hands at the end of the {NBD} canal, and {D} spades stand ready to dig on'},
 {t:'“Build a quay at the border and leave it there,” says trade envoy Odile Varenne-Marsh. “Their barges unload, our carts load, and a little customs house takes a coin from each. No digging, and everybody gets paid.”',e:{nb:3,wealth:1,tax:1},fx:'a quay and a little customs house stand where the {NBD} canal meets the border, and {D} carters meet every barge'},
 {t:'“A canal at the border is a moat with good manners,” says Defence Minister {DEF}. “A fence along our bank and a sentry in a hut. Water that wishes to enter {N} may apply for a visa.”',e:{nb:-5,mil:1,safety:1},fx:'a fence runs along the {D} bank of the {NBD} canal, and a sentry in a hut asks every passing duck for its papers'}]}];
function cnlState(n){const g=n&&n.cnl;return {s:g&&Array.isArray(g.s)?g.s:[],ok:g&&Array.isArray(g.ok)?g.ok:[]};}
const cnlKey=(nb,id,e)=>REG.id+'|'+nb+'|'+id+'|'+e;
function cnlMark(n,nb,id,e){const st=cnlState(n),k=cnlKey(nb,id,e);n.cnl={s:st.s.filter(x=>x!==k).concat(k).slice(-CNL_S),ok:st.ok.slice()};return n.cnl;}
NORM_HOOKS.push((n,d)=>{
  delete n.cnl;const g=d&&d.cnl;
  if(g&&typeof g==='object'&&!Array.isArray(g)){
    const s=(Array.isArray(g.s)?g.s:[]).filter(k=>typeof k==='string'&&k.length<=160).slice(-CNL_S);
    const ok=(Array.isArray(g.ok)?g.ok:[]).filter(q=>q&&typeof q.nb==='string'&&q.nb.length>0&&q.nb.length<=60&&typeof q.id==='string'&&q.id.length>0&&q.id.length<=60&&mpCell(q.e)).slice(-CNL_OK)
      .map(q=>({nb:q.nb,id:q.id,e:q.e,reg:typeof q.reg==='string'?q.reg.slice(0,40):''}));
    if(s.length||ok.length)n.cnl={s,ok};
  }
  /* the canal an edict on the desk is about, kept with it */
  const src=Array.isArray(d&&d.inbox)?d.inbox:[];
  for(const x of Array.isArray(n.inbox)?n.inbox:[]){if(!x||x.id!==CNL_ID)continue;const y=src.find(z=>z&&z.id===CNL_ID&&z.at===x.at),c=y&&y.cnl;
    if(c&&typeof c.id==='string'&&c.id.length>0&&c.id.length<=60&&mpCell(c.e))x.cnl={id:c.id,e:c.e,reg:typeof c.reg==='string'?c.reg.slice(0,40):''};}
});
/* the hexes a canal waters: those it runs through and those beside them, of the nation's own land */
function cnlWatered(T,hi,cells){
  const W=new Set();
  for(const c of cells){if(T.owner[c]===hi&&MAP.T[c]>=2)W.add(c);for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v>=0&&T.owner[v]===hi&&MAP.T[v]>=2)W.add(v);}}
  return W;
}
function cnlWorked(all,hi){const s=new Set();for(const ct of all||[])if(ct&&ct.active&&ct.hi===hi)for(const c of ct.dist||[])s.add(c);return s;}
/* how much more food the land along a canal yields (MP_CNL.irr; a Lock-keepers’ Lodge's more: 2026-12-21-infra-reach.js) */
function cnlIrrK(a,x){return MP_CNL.irr;}
function cnlIrrigate(T,all,agg,now){
  T.list.forEach((x,hi)=>{
    const a=agg[hi];if(!a||!x||x.npc)return;delete a.cnlIrr;delete a.cnlHx;const cs=cnlOf(x.n);if(!cs.length)return;
    const live=[];for(const raw of cs){const r=mpRouteShape(raw);if(!r||r.reg!==REG.id||!(r.d<=now))continue;live.push(...mpLiveCells(r,T,hi));}
    const Y=CELL_RES.food;if(!live.length||!Y)return;
    const W=cnlWatered(T,hi,live),worked=cnlWorked(all,hi);let v=0;for(const c of W)if(worked.has(c))v+=Y[c]||0;
    for(const k in RES_POL)if(x.n.policies&&x.n.policies[k]&&RES_POL[k].food)v*=lawRes(x.n,k,'food');
    v*=cnlIrrK(a,x);a.cnlHx=W.size;if(v>0){a.add.food=(a.add.food||0)+v;a.cnlIrr=v;}
  });
}
mpNetworkBonuses=(f=>function(T,all,agg,now){const r=f.apply(this,arguments);try{cnlIrrigate(T,all,agg,now);}catch(e){console.warn('canals',e);}return r;})(mpNetworkBonuses);
bldEffectsX=(f=>function(a){const b=f.apply(this,arguments);if(a&&a.cnlIrr>0&&Array.isArray(b))b.push('canals water '+fmtAmt(a.cnlIrr)+' more food a day');return b;})(bldEffectsX);
/* an Aqueduct may draw on a finished canal of the nation's within CB3_WATER hexes */
cb3Water=(f=>function(cell){
  if(f.apply(this,arguments))return true;
  try{const n=S.nation,now=Date.now();if(!n||!mpCell(cell))return false;
    for(const raw of cnlOf(n)){const r=mpRouteShape(raw);if(r&&r.reg===REG.id&&r.d<=now&&r.path.some(c=>hexDist(c,cell)<=CB3_WATER))return true;}}catch(e){}
  return false;
})(cb3Water);
NEED_TXT.water=`Needs a river, a lake or a finished canal within ${CB3_WATER} hexes of the city.`;

/* ── a canal that stops at a border ── */
/* the nations whose land touches a canal's far end, and what has come of it: dug on, or asked */
function cnlAtBorder(T,hi,r,now=Date.now()){
  const e=r.b,by=new Set();for(let d=0;d<6;d++){const v=MAP.nbr[e*6+d];if(v<0||MAP.T[v]<2)continue;const j=T.owner[v];if(j>=0&&j!==hi)by.add(j);}
  const out=[];
  for(const j of by){const x=T.list[j];if(!x)continue;const name=(x.n&&x.n.name)||'another nation';
    const on=!x.npc&&cnlOf(x.n).some(q=>{const s=mpRouteShape(q);return s&&s.reg===REG.id&&(mpAdjacent(s.a,e)||mpAdjacent(s.b,e));});
    out.push(on?`dug on by ${name}`:x.npc?`stops at the border with ${name}`:r.d>now?`will stop at the border with ${name}, who will be asked whether to dig on`:`stops at the border with ${name}, who is asked whether to dig on`);}
  return out.join('; ');
}
/* the finished canals of other players' nations that stop at this nation's border (their far end beside its land), whole,
   not answered here and not joined by a canal of its own: [{nb, nbn, r, e, at}], oldest first */
function cnlBorder(T,hi,n,now=Date.now()){
  const out=[],me=T.list[hi];if(!me||me.npc)return out;
  const st=cnlState(n),done=new Set(st.s.concat(st.ok.map(q=>cnlKey(q.nb,q.id,q.e)))),mine=cnlEnds(T,hi,n);
  T.list.forEach((x,j)=>{
    if(j===hi||!x||x.npc||!x.n)return;
    for(const raw of cnlOf(x.n)){
      const r=mpRouteShape(raw);if(!r||r.reg!==REG.id||!(r.d<=now)||mpLiveCells(r,T,j).length!==r.path.length)continue;
      const e=r.b,by=[];for(let d=0;d<6;d++){const v=MAP.nbr[e*6+d];if(v>=0&&T.owner[v]===hi&&MAP.T[v]>=2)by.push(v);}
      if(!by.length||by.some(v=>mine.has(v))||done.has(cnlKey(x.id,r.id,e)))continue;
      out.push({nb:x.id,nbn:String(x.n.name||''),r,e,by,at:r.d});
    }
  });
  return out.sort((a,b)=>a.at-b.at);
}
/* the edict due now, if any: one at a time, and only when the desk has room for it, as for any edict */
function cnlDue(n,now){
  if(OBS||!n||n.npc||!n.name||!S.nation||n.seed!==S.nation.seed||!Array.isArray(n.inbox))return null;
  if(n.inbox.some(x=>x&&x.id===CNL_ID)||deskN(n.inbox)>=edictCapAt(now))return null;
  const T=territory(),hi=T.byId[myId()];if(hi===undefined)return null;
  const b=cnlBorder(T,hi,n,now)[0];if(!b)return null;
  return {id:CNL_ID,at:Math.min(now,Math.max(b.at,+n.founded||0)),nb:b.nb,nbn:b.nbn.slice(0,40),cnl:{id:b.r.id,e:b.e,reg:REG.id}};
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=null;
  try{if(m&&Array.isArray(m.inbox)&&!(typeof awayOn==='function'&&awayOn(m,now)))due=cnlDue(m,now);}catch(e){console.warn('canals',e);}
  if(!due)return m;const out=m===n?clone(m):m;out.inbox.push(due);return out;
})(syncInbox);
/* what the nation may do with a canal it agreed to dig on from */
function cnlDigOnText(n){
  const w=cnlRoomWhy(n);
  return w?`You may dig on from your border beside the end of their canal once you meet the rules every canal meets. ${w} The right stays while their canal does.`
    :`You may dig on from your border beside the end of their canal, up to ${mpReach(S.nation,'canal')} hexes through your land: on the Map, under Transport, choose Canal.`;
}
geoAfter=(f=>function(n,opt,ent,now){
  const notes=f.apply(this,arguments)||[];
  if(!ent||ent.id!==CNL_ID||!n||n.npc||!ent.cnl||!ent.nb)return notes;
  try{
    const is=ISSUE_BY_ID[CNL_ID],o=is?is.o.indexOf(opt):-1,c=ent.cnl,g=cnlMark(n,ent.nb,c.id,c.e);
    if(o===0){g.ok=g.ok.filter(q=>!(q.nb===ent.nb&&q.id===c.id)).concat({nb:ent.nb,id:c.id,e:c.e,reg:REG.id}).slice(-CNL_OK);notes.push(['Canal',cnlDigOnText(n)]);}
  }catch(e){console.warn('canals',e);}
  return notes;
})(geoAfter);
/* a veto: the canal stays where it stops, and this one is not asked about again */
dismiss=(f=>function(id){
  if(id===CNL_ID&&S.nation&&!OBS)try{const v=syncInbox(S.nation,Date.now()),ent=v.inbox.find(x=>x&&x.id===CNL_ID);
    if(ent&&ent.cnl&&ent.nb){const n=clone(v);cnlMark(n,ent.nb,ent.cnl.id,ent.cnl.e);commit(n);}}catch(e){console.warn('canals',e);}
  return f.apply(this,arguments);
})(dismiss);
cvDismissHint=(f=>function(id){return id===CNL_ID?'A veto leaves the canal where it stops, and you will not be asked about it again.':f.apply(this,arguments);})(cvDismissHint);
/* under the edict: the canal, and what digging on from this side needs */
function cnlEdictBox(n,x){
  const T=territory(),j=x.nb?T.byId[x.nb]:undefined,o=j!==undefined?T.list[j]:null,c=x.cnl;
  const raw=o&&c?cnlOf(o.n).find(r=>r.id===c.id):null,r=raw&&mpRouteShape(raw);
  const pop=cnlPop(n),cap=cnlCap(pop),have=cnlOf(n).length,M=v=>Math.round(v)+' million',p0=MP_CNL.tiers[0][0];
  const need=[[`${M(p0)} people`,pop>=p0,`${n.name} has ${fmtPop(pop)}`],['a canal free',cap>have,cap?`${have} of ${cap} dug`:'one opens at '+M(p0)]];
  return `<div class="cnl-box" role="note"><span class="cnl-box-k">The canal</span><p>${esc(r?`${o.n.name}’s canal runs ${r.path.length} hexes and stops at your border, on ${terrName(r.b)}.`:'The canal has changed since this edict arrived.')}</p><p>To dig on from your side you need:</p><ul>${need.map(([t,ok,s])=>`<li class="${ok?'ok':'no'}"><b aria-hidden="true">${ok?'✓':'✗'}</b> ${esc(t)} <span class="hint">(${ok?'':'not yet: '}${esc(s)})</span></li>`).join('')}</ul><p class="hint">${esc(`Agree, and the right to dig on stays while their canal does, so you may dig later. Your canal may run ${mpReach(S.nation,'canal')} hexes through your land, and stop at another border in turn.`)}</p></div>`;
}
edictRecap=(f=>function(n,x,full){
  const h=f.apply(this,arguments);if(!full||!x||x.id!==CNL_ID||!n)return h;
  try{return h+cnlEdictBox(n,x);}catch(e){console.warn('canals',e);return h;}
})(edictRecap);
/* the result of Dig on: where, and a button to plan it when the nation may */
function cnlResultCard(n){
  const T=territory(),hi=T.byId[myId()];if(hi===undefined)return '';
  const q=cnlState(n).ok.at(-1),c=q?[...cnlJoins(T,hi,n)].find(([,v])=>v.nb===q.nb&&v.id===q.id):null;if(!c)return '';
  const w=cnlRoomWhy(n),where=`from ${terrName(c[0])}, at your border beside the end of ${c[1].nbn||'their'}’s canal`;
  return `<div class="cnl-box"><span class="cnl-box-k">Dig on</span><p>${esc(w?`You may dig on ${where}, once you meet the rules. ${w}`:`You may dig on ${where}, up to ${mpReach(S.nation,'canal')} hexes through your land.`)}</p>${w?'':`<div class="row"><button type="button" class="btn small" data-cnl="from" data-c="${c[0]}">Plan the canal</button></div>`}</div>`;
}
resultView=(f=>function(){
  const h=f.apply(this,arguments),r=S.result,n=S.nation;
  if(!r||r.id!==CNL_ID||r.o!==0||!n||typeof h!=='string')return h;
  let card='';try{card=cnlResultCard(n);}catch(e){console.warn('canals',e);}if(!card)return h;
  const i=h.indexOf('<p class="result-fx">'),j=i>=0?h.indexOf('</p>',i):-1;
  return j>=0?h.slice(0,j+4)+card+h.slice(j+4):h+card;
})(resultView);
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest?e.target.closest('[data-cnl="from"]'):null;if(!b||!S.nation||OBS)return;
  const c=+b.dataset.c;if(!mpCell(c))return;e.preventDefault();
  if(S.view!=='map')go('map');S.mpMode='transport';S.mpKind='canal';S.mpFrom=c;S.mpTo=null;S.mpMsg='';S.mapClaim=null;S.mapTarget=null;render();try{redrawMaps();}catch(err){}
});
/* the nation whose canal is dug on hears of it */
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||n!==S.nation||!cnlOf(n).length)return [];
  let T;try{T=territory();}catch(e){return [];}const hi=T.byId[myId()];if(hi===undefined)return [];
  const ends=[...cnlEnds(T,hi,n)],out=[];if(!ends.length)return out;
  T.list.forEach((x,j)=>{if(j===hi||!x||x.npc)return;for(const raw of cnlOf(x.n)){const r=mpRouteShape(raw);if(!r||r.reg!==REG.id||!(r.t<=now)||now-r.t>=WD_AGE)continue;
    const e=ends.find(c=>mpAdjacent(c,r.a));if(e===undefined)continue;
    out.push({t:r.t,k:'route',kl:'Ministry of Works',txt:`${x.n.name||'A neighbour'} is digging on from your canal at ${terrName(e)}: ${r.path.length} hexes through its own land.`,go:'map',dl:'hex:'+r.a});}});
  return out;
});

/* ── on the Map: Transport with Canal chosen, the preview, and the canal drawn as water between two banks ── */
function cnlPanelHTML(T){
  const n=S.nation,hi=T.byId[myId()];if(hi===undefined||!n)return '';
  const now=Date.now(),pop=cnlPop(n),cap=cnlCap(pop),mine=cnlOf(n).filter(r=>r.reg===REG.id),nx=cnlNext(pop),M=v=>Math.round(v)+' million';
  const tiers=MP_CNL.tiers.map(([p,c])=>`${c===1?'one':c===2?'a second':'a third'} from ${M(p)}`).join(', ');
  const J=cnlJoins(T,hi,n,now),B=cnlBorder(T,hi,n,now),CS=cityState(T),nm=c=>{const q=CS.byCell.get(c);return q?q.nm:terrName(c);};
  const rows=mine.map(r=>{const at=cnlAtBorder(T,hi,r,now);return `<li><span><b>${esc(nm(r.a))} → ${esc(nm(r.b))}</b> <span class="hint">${r.path.length} hexes${r.d>now?' · being dug':''}${at?' · '+esc(at):''}</span></span></li>`;}).join('');
  const joins=[...J].map(([c,v])=>`<li><span>${esc(terrName(c))}, beside the end of ${esc(v.nbn||'a neighbour')}’s canal</span><button type="button" class="btn small-btn ghost" data-cnl="from" data-c="${c}">Start here</button></li>`).join('');
  const irr=(()=>{try{const a=bldAggOf(n);return a&&a.cnlIrr>0?a.cnlIrr:0;}catch(e){return 0;}})();
  return `<div class="cnl-panel"><p><b>Canals.</b> ${esc(`A canal is dug through your own land, ${mpReach(S.nation,'canal')} hexes at most from end to end. It starts from water (a hex beside the sea or a lake, or on a river), from an end of one of your canals, or from your border beside a neighbour’s canal you have agreed to dig on. A city on it gains +${Math.round(MP_TYPES.canal.bonus*100)}% on its land, and the land along it is watered: food +${Math.round(cnlIrrK(bldAggOf(S.nation),S.nation)*100)}% from each hex it runs through, and each hex beside it, that one of your cities works. It also waters an Aqueduct as a river does. A canal that stops at another nation’s border brings that nation an edict, and it may dig on.`)}</p>`
    +`<p>${esc(`A nation may keep ${tiers} people. ${n.name} has ${fmtPop(pop)}: ${cap?`${cap===1?'one canal':cap+' canals'} allowed, ${mine.length} dug`:'no canal yet'}.${nx?` ${nx[1]===1?'The first':nx[1]===2?'A second':'A third'} opens at ${M(nx[0])}.`:''}${irr?` Your canals water ${fmtAmt(irr)} more food a day.`:''}`)}</p>`
    +(rows?`<ul class="cx-parts">${rows}</ul>`:'')
    +(joins?`<p class="lbl-h">Dig on from a neighbour’s canal</p><ul class="cx-parts">${joins}</ul>`:'')
    +(B.length?`<p class="hint">${esc(B.map(b=>`${b.nbn||'A neighbour'}’s canal stops at your border on ${terrName(b.e)}`).join('; '))}: an edict about it comes to your desk when there is room.</p>`:'')
    +'</div>';
}
mpTransportHTML=(f=>function(T){
  const h=f.apply(this,arguments);if((S.mpKind||'road')!=='canal'||typeof h!=='string')return h;
  let box='';try{box=cnlPanelHTML(T);}catch(e){console.warn('canals',e);}
  const k='<label class="lbl" for="mp-net-from">',i=h.indexOf(k);return i>=0?h.slice(0,i)+box+h.slice(i):h;
})(mpTransportHTML);
function cnlPreviewHTML(T,hi,CS,p){
  const W=cnlWatered(T,hi,p.path),worked=cnlWorked(CS.all,hi),Y=CELL_RES.food;let k=0,food=0;for(const c of W)if(worked.has(c)){k++;food+=Y?Y[c]||0:0;}
  const at=cnlAtBorder(T,hi,{a:p.path[0],b:p.path[p.path.length-1],path:p.path,d:Infinity},Date.now());
  return `<p class="hint cnl-pre">${esc(`Watered land: ${W.size} ${W.size===1?'hex':'hexes'} along it, ${k} worked by your cities, about +${fmtAmt(food*cnlIrrK(bldAggOf(S.nation),S.nation))} food a day.`+(at?` It ${at}.`:''))}</p>`;
}
mpPlanGainsHTML=(f=>function(T,hi,CS,k,p){
  const h=f.apply(this,arguments);if(k!=='canal'||!p||p.why||!Array.isArray(p.path))return h;
  let x='';try{x=cnlPreviewHTML(T,hi,CS,p);}catch(e){console.warn('canals',e);}return h+x;
})(mpPlanGainsHTML);
/* a finished canal: river blue between two darker banks; a partly cut one keeps the stretches still joined to an end */
function cnlDraw(M,r,status,T,hi,stroke){
  let C;try{C=rvCols(M.col);}catch(e){C=null;}if(!C||!C.w)C={w:'#8dbccd',b:'#6f98a6'};
  const runs=[];
  if(status==='Partly cut'){stroke(r.path,M.col.down,[4,4],1.8);const live=new Set(mpLiveCells(r,T,hi));let run=[];for(const c of r.path.concat(-1)){if(live.has(c)){run.push(c);continue;}if(run.length>1)runs.push(run);run=[];}}
  else runs.push(r.path);
  const g=M.g;g.save();g.lineCap='round';g.lineJoin='round';for(const p of runs){stroke(p,C.b,[],4.6);stroke(p,C.w,[],2.6);}g.restore();
}
{const h=HELP_EXT.find(h=>h.k==='map-development');if(h&&typeof h.body==='function'){const b=h.body;h.body=function(){return b.apply(this,arguments)+`<p><b>Canals.</b> A nation of ${MP_CNL.tiers[0][0]} million people may dig a canal, a second from ${MP_CNL.tiers[1][0]} million and a third from ${MP_CNL.tiers[2][0]} million. A canal runs through your own land, ${MP_CNL.len} hexes at most, and starts from water (a hex beside the sea or a lake, or on a river), from an end of one of your canals, or from your border beside a neighbour’s canal. It costs ${esc(costText(MP_TYPES.canal.cost))} a hex and takes ${MP_TYPES.canal.mins/60} hours a hex to dig. A city on it gains +${Math.round(MP_TYPES.canal.bonus*100)}% on its land; the land along it is watered, food +${Math.round(MP_CNL.irr*100)}% from each hex it runs through and each beside it that your cities work; and it waters an Aqueduct as a river does. When a finished canal stops at another player’s border, that nation gets the edict “A Canal at the Border”. If it agrees to dig on, it may start its own canal from its hexes beside the end of yours, once it meets the same rules.</p>`;};}}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.CNL=()=>({MP_CNL,CNL_ID,cnlCap,cnlRoomWhy,cnlOriginWhy,cnlOrigins,cnlJoins,cnlBorder,cnlDue,cnlAtBorder,cnlState});}catch(e){}

/* ───────── Gerald, the cloud: a story in ten edicts, twelve hours apart (5 December 2026) ─────────
   The owner asked (5 December 2026) for a story of ten edicts that starts small, ends huge and grows weirder and
   funnier on the way, each edict twelve hours after the one before, with a special reward with the third, sixth, ninth
   and tenth (an office piece, flag pieces, a passport stamp and a title) and land credits with the fifth and the tenth
   (5, then 10). A small cloud stops over a retired postman's allotment in Little Mizzlecombe, is named Gerald, follows
   him to the capital (and leaves a piece of itself over the leader's desk), ends a drought, greens the south, starts a
   quarrel with a neighbour, writes in the sky, falls in love, gets a passport and comes home with 412 children.
   Every nation gets the story once, as it gets the Office's edict: grDue (a syncInbox wrapper, inside the desk's memo,
   which sits after this section) puts the first edict on the desk after GR_MIN decisions and each next one GR_GAP after
   the one before was answered, straight onto the desk when there is room rather than in an arrival slot, with the
   earlier ruling recalled (ch, prior). A veto puts the story off: the same edict comes back GR_VETO later. The rewards
   come with every answer.
   n.gr, shared (visitors see the cloudlet in the office and the stamp in the passport, and every player counts the land):
   {s: the last edict answered, 1 to 10; t: when; o: the answers so far, a digit each ('-' for one not on record);
   p: when the ninth was answered (the stamp's date); h: 1 while the cloudlet is hidden}. A commit hook keeps it up with
   the answers on record, should an answer ever reach them by another road.
     3  the Cloudlet over the leader's desk in the office (grOfcHTML, in ofcPic: the room as built or redecorated), which
        the office's own pane hides and shows
     5  5 land credits (grLand, in landEarned and earnedAt, as Willow Street's letters count theirs)
     6  c-gerald, the Cloudlet (a charge for the arms; its twin e-gerald an emblem for the flag), and fp-rain (a flag
        pattern), through the edict's ul
     9  ps-cloud, an entry stamp shaped like a cloud (ul), and Gerald's own stamp on the passport's Observations page
    10  t-cloudkeeper, the epithet "the Cloudkeeper" (ul), and 10 land credits
   The edicts themselves (GR_ISSUES) are pushed after every other edict, at the very end of the script, so no number
   moves. */
const GR_MIN=12,GR_N=10,GR_GAP=12*3600e3,GR_VETO=3*DAY,GR_LAND={5:5,10:10},GR_ID=k=>'gr-cloud-'+k;
const GR_GIFT={3:'a cloudlet for your office: a small piece of Gerald that hangs over your desk',
  5:'5 land credits for the map, from the new green land in the south',
  6:'Gerald for your flag and your arms: the Cloudlet, as a charge and as a flag emblem, and the Rain flag pattern',
  9:'a stamp for your passport: Gerald’s own on its Observations page, and a cloud-shaped entry stamp for your nation',
  10:'the epithet “the Cloudkeeper”, and 10 land credits for the map'};
const GR_ISSUES=[
{id:'gr-cloud-1',c:'nature',t:'The Cloud Over Little Mizzlecombe',q:'A small grey cloud, about the size of a bus, has stopped over the village of Little Mizzlecombe and has not moved for eleven days. It rains on one vegetable plot only: the allotment of Ewart Pellow-Tansley, 78, a retired postman whose leeks are now taller than he is. The rest of the village is sunny. Ewart has written to complain, in green ink, on both sides of the paper.',o:[
 {t:'“Clouds do not stop,” says Dr. Imelda Fothergill-Rook, chief forecaster of the National Weather Office. “If this one has, I want to know why. Send me, a van of instruments and a very long ladder.”',e:{sci:2,weird:1,tax:1,b:{edu:1}},fx:'the National Weather Office has parked a van of instruments beside Ewart Pellow-Tansley’s allotment, and the cloud has not moved for that either'},
 {t:'“It is a cloud. It will move,” says Interior Minister {INT}. “Clouds always move. Send Mr Pellow-Tansley an umbrella and a polite letter.”',e:{tax:-1,happy:-1,weird:1},fx:'Ewart Pellow-Tansley has an umbrella from the Interior Ministry and a polite letter, and the cloud has not moved'},
 {t:'“Give the man a greenhouse,” says parish councillor Bernadette Hallowes-Pye. “If the sky will not stop watering him, at least let him choose when.”',e:{happy:2,equal:1,tax:1,b:{welfare:1}},fx:'Ewart Pellow-Tansley has a new greenhouse, and the cloud rains politely on its roof'}]},
{id:'gr-cloud-2',c:'culture',t:'Gerald',q:'The cloud over Little Mizzlecombe has been named Gerald by the village school, after a vote that Gerald won by one over “Mr Drippy”. It has started to follow Ewart Pellow-Tansley: to the post office, to the pub and, twice, to the dentist. Coach parties now arrive every afternoon to watch a retired postman walk to the shops under his own weather, and the pub has renamed itself The Damp Postman.',o:[
 {t:'“Every village dreams of a celebrity,” says Culture Minister {CUL}. “Sell tickets. Gerald tours, a gift shop, umbrellas with his face on. He has a face, if you squint.”',e:{tour:3,econ:1,weird:2,culture:1},fx:'Gerald tours leave Little Mizzlecombe every hour, and the gift shop has sold out of umbrellas with his face on'},
 {t:'“Mr Pellow-Tansley deserves some peace,” says the village schoolteacher, Ondine Crabtree-Lusk. “Close the lane to coaches. A man and his cloud should be able to go to the shops in private.”',e:{happy:2,civil:1,tour:-2},fx:'the lane into Little Mizzlecombe is closed to coaches, and Ewart Pellow-Tansley walks to the shops in peace, under Gerald'},
 {t:'“Tie a tracker to him,” says Dr. Imelda Fothergill-Rook of the Weather Office. “A small balloon, a radio and a live map. Science has never followed a cloud this closely, mostly because clouds will not let it.”',e:{sci:3,weird:2,tax:1},fx:'Gerald trails a small orange balloon wherever he goes, and his live map is the most visited page the Weather Office has ever had'}]},
{id:'gr-cloud-3',c:'gov',t:'Gerald Comes to {CAP}',q:'Ewart Pellow-Tansley was invited to {CAP} to receive the Order of the Patient Citizen, and Gerald came too. During the ceremony Gerald drifted over the parliament and rained on the cabinet through an open skylight. Then, as Ewart left, Gerald did something no cloud has ever done: a small piece of him broke off, drifted in through the window of the {L}’s office and stopped over the desk. It is the size of a cushion. It drizzles whenever the Finance Minister speaks.',o:[
 {t:'“Every leader has a desk ornament,” says the {L}’s private secretary, Cosimo Wetherell-Haig. “Ours has weather. Keep it, and buy a blotter.”',e:{weird:2,happy:1},fx:'a small cloud hangs over the {L}’s desk, and the state papers come back very slightly damp'},
 {t:'“The first cloud ever kept indoors belongs in the National Museum,” says Culture Minister {CUL}. “A glass case, a brass plaque and a queue round the block.”',e:{culture:2,tour:2,tax:1},fx:'the National Museum built a glass case for the little cloud, and the little cloud drifted out of it overnight and back over the {L}’s desk'},
 {t:'“Send it back to its father,” says Ewart Pellow-Tansley, holding the window open. “A cloud belongs with its cloud.”',e:{happy:1,civil:1,weird:1},fx:'the window of the {L}’s office was held open all afternoon, and the little cloud stayed exactly where it was, over the desk'}]},
{id:'gr-cloud-4',c:'nature',t:'Dear Gerald',q:'It has not rained on the farms of the south for four months. The wheat is brown, the reservoirs are mud and the cows have started looking up. Gerald, who has doubled in size since his visit to {CAP}, now covers the whole of Little Mizzlecombe, which has started growing rice. The southern farmers have seen him on the news, and their union has sent a tractor full of Ewart’s favourite biscuits and a letter that begins “Dear Gerald”.',o:[
 {t:'“Gerald follows Ewart,” says Hester Quarrendon-Bligh of the farmers’ union. “So Ewart walks south. Four hundred kilometres, and the farmers carry his bags.”',e:{happy:2,equal:1,weird:2,health:-1},fx:'Ewart Pellow-Tansley walked four hundred kilometres south with forty farmers carrying his bags, and Gerald followed'},
 {t:'“In an emergency the state may move any weather it likes,” says Interior Minister {INT}. “Requisition the cloud. Six crop-dusters and a very long rope.”',e:{econ:2,safety:1,civil:-2,weird:2,tax:1},fx:'six crop-dusters towed Gerald south on a very long rope, with Ewart Pellow-Tansley following in a hired car'},
 {t:'“Rain is scarce, so rain has a price,” says Finance Minister {FIN}. “Auction Gerald’s rain. The district that bids highest gets him for a month.”',e:{wealth:2,tax:-1,equal:-2,corrupt:1},fx:'Gerald’s rain went to the highest bidder, and the farms of the south paid for a month of weather'}]},
{id:'gr-cloud-5',c:'nature',t:'The Greening',q:'Gerald went south, and the drought is over. More than over: Gerald grew to the size of a county, rained for nine days and turned the dusty badlands green for the first time in living memory. A lake last seen in 1612 has filled up again, and around it lies a stretch of good, wet, empty land that nobody ever bothered to claim. Settlers are already packing their wagons. {CAP} complains that Gerald’s shadow now reaches it at teatime.',o:[
 {t:'“Open it to settlers,” says Works Minister {WRK}. “Roads, wells and a post office, and Ewart can cut the ribbon.”',e:{econ:2,wealth:1,env:-1,b:{transport:1}},fx:'settlers are moving onto the new green land in the south, and Ewart Pellow-Tansley cut the ribbon on its post office'},
 {t:'“The only rainforest ever made by one cloud and one postman,” says the ecologist Dr. Rosalind Marwood-Teague. “Make it a national park, and let nobody build on it.”',e:{env:3,tour:2,culture:1},fx:'the new green land in the south is a national park, and the lake of 1612 has a ferry'},
 {t:'“The farmers who waited through the dust come first,” says Hester Quarrendon-Bligh of the farmers’ union. “Give them the new land, field by field, by lottery.”',e:{equal:2,happy:2,econ:1},fx:'the new land in the south has gone to the farmers who waited through the drought, field by field, by lottery'}]},
{id:'gr-cloud-6',c:'world',t:'Whose Cloud Is It?',q:'Gerald drifted over the border for an afternoon and rained on the parliament of {NB}. Its foreign ministry has since declared Gerald “a natural resource of shared airspace” and asked for half of his rain, backdated. Two other nations say they had clouds first. In {CAP} a sticker saying “Gerald is {D}” is on every lamppost, and children are drawing him onto the national flag in crayon. Asked for his view, Gerald formed what the satellites describe as a shrug.',o:[
 {t:'“Put him on the flag,” says Culture Minister {CUL}. “Nobody argues with a flag. A grey cloud on our colours, and the matter is closed.”',e:{culture:2,happy:2,cons:1,weird:2,nb:-2,ul:['c-gerald','e-gerald','fp-rain']},fx:'Gerald is on the flag of {N}, and the children’s crayon drawings were right all along'},
 {t:'“A citizen cannot be a shared resource,” says the constitutional lawyer Aurelia Strachan-Ferrow. “Give Gerald citizenship: a birth certificate, a vote and an identity number.”',e:{civil:2,weird:3,pol:1,ul:['c-gerald','e-gerald','fp-rain']},fx:'Gerald is a citizen of {N}, with a birth certificate, a vote and an identity number that ends in 7'},
 {t:'“Share him by treaty,” says Foreign Minister {FOR}. “On Mondays and Thursdays he rains on them. The rest of the week he is ours, and nobody backdates anything.”',e:{nb:4,econ:1,happy:-1,ul:['c-gerald','e-gerald','fp-rain']},fx:'a treaty shares Gerald with {NB}: on Mondays and Thursdays he rains on them'}]},
{id:'gr-cloud-7',c:'weird',t:'BORED',q:'Gerald has started making shapes. On Monday he formed a perfect arrow pointing at the Finance Ministry. On Tuesday he formed an unflattering likeness of the Finance Minister. On Wednesday, over the whole of {CAP}, in letters a kilometre high, he wrote BORED. Dr. Imelda Fothergill-Rook says clouds cannot think. Ewart Pellow-Tansley says he always knew. In the last by-election, twelve per cent of the voters wrote Gerald in.',o:[
 {t:'“He is always right about himself,” says Dr. Imelda Fothergill-Rook, who has given up. “Make him the national weather forecaster. He writes the forecast; we read it out.”',e:{sci:2,weird:3,happy:1},fx:'Gerald writes the national weather forecast in the sky every morning, and it has been right every day'},
 {t:'“A cloud with time on his hands is a cloud who needs a job,” says Finance Minister {FIN}, who has not forgiven Tuesday. “Public notices in the sky: tax deadlines, road closures and birthday greetings at five {Cs} a letter.”',e:{wealth:2,econ:1,weird:2,civil:-1},fx:'Gerald writes the public notices over {CAP} at five {Cs} a letter, and no tax deadline has ever been so widely seen'},
 {t:'“If a cloud can be bored, a cloud can be negotiated with,” says Foreign Minister {FOR}. “Open talks. Somebody teach him semaphore.”',e:{weird:3,culture:1,pol:1},fx:'the Foreign Ministry is in talks with Gerald by semaphore, and the first round ended with a small rainbow'}]},
{id:'gr-cloud-8',c:'weird',t:'Gerald in Love',q:'A large and startlingly white cloud has drifted in from the ocean, and Gerald has followed her everywhere for six days. The foreign press calls her Dolores. When the two meet there are thunderstorms of a kind meteorologists describe as “frankly private”. A double rainbow has stood over {CAP} since Sunday, and lightning has struck the cathedral spire twice, both times in the shape of a heart. Ewart Pellow-Tansley says he has not seen Gerald this happy since the leeks.',o:[
 {t:'“Hold the wedding,” says the wedding planner Ptolemy Gascoigne-Wren. “A sky wedding over {CAP}, Ewart gives him away, and the whole nation looks up at once.”',e:{happy:3,tour:2,culture:1,tax:2},fx:'Gerald and Dolores were married over {CAP}, Ewart Pellow-Tansley gave Gerald away, and the confetti came down as hail'},
 {t:'“Love is lovely. Lightning is not,” says Interior Minister {INT}. “A lightning rod on every roof, and the cathedral stays closed until they calm down.”',e:{safety:3,tax:1,happy:-1,b:{law:1}},fx:'every roof in {CAP} has a lightning rod, and the cathedral spire has two heart-shaped scorch marks and a fence'},
 {t:'“Sell the rainbow,” says the hotelier Mirabel Pennyfeather-Holm. “Rooms with a view of it at double the price. Love pays for itself.”',e:{wealth:2,tour:2,corrupt:1,equal:-1},fx:'hotel rooms with a view of the double rainbow cost twice as much, and are booked until spring'}]},
{id:'gr-cloud-9',c:'world',t:'A Passport for a Cloud',q:'Gerald and Dolores would like a honeymoon: a slow drift around the world. Eleven nations have refused to let an undocumented cloud into their airspace, and one has threatened to “disperse” him. The Passport Office has been asked to issue the first passport ever made for a cloud. Its photo booth was not built for this. Ewart Pellow-Tansley has packed Gerald a thermos.',o:[
 {t:'“Our most famous citizen travels as an ambassador,” says Foreign Minister {FOR}. “A diplomatic passport. Let him rain on whoever he likes.”',e:{culture:2,weird:2,pol:1,ul:['ps-cloud']},fx:'Gerald travels on a diplomatic passport, and has so far rained on four presidents and a queen'},
 {t:'“The rules are the rules,” says the passport officer Agatha Marwood-Kell. “An ordinary passport, and he queues like everyone else. Window Four. Number 40,113.”',e:{equal:2,civil:1,weird:2,ul:['ps-cloud']},fx:'Gerald queued at Window Four for an ordinary passport like everyone else, and the queue got very wet'},
 {t:'“Clouds have crossed borders for four billion years,” says Ewart Pellow-Tansley. “Let him go without papers, and let them try to stop him.”',e:{civil:2,weird:2,mil:-1,pol:-1,ul:['ps-cloud']},fx:'Gerald left on his honeymoon without papers, and not one border on earth managed to stop him'}]},
{id:'gr-cloud-10',c:'weird',t:'Gerald Comes Home',q:'Gerald is back from his honeymoon, with Dolores and 412 small clouds, one for every town in {N} (the Weather Office counted twice). Each has parked over one person’s garden. {N} is now the cloudiest nation on earth: sunscreen sales are down ninety per cent, the umbrella makers have opened a stock exchange and the national leek harvest is the size of a small forest. Gerald himself has settled back over one allotment in Little Mizzlecombe, above an old postman who says it is about time.',o:[
 {t:'“Embrace it,” says Culture Minister {CUL}. “The cloudiest nation on earth: umbrellas on the coins, a day off school whenever it rains and Gerald on the stamps.”',e:{happy:3,tour:2,culture:2,weird:3,ul:['t-cloudkeeper']},fx:'{N} calls itself the cloudiest nation on earth, with umbrellas on its coins and Gerald on its stamps'},
 {t:'“Even weather can be organised,” says Interior Minister {INT}. “One small cloud for each town, rain by rota and sunshine on Sundays.”',e:{env:2,safety:1,happy:1,b:{admin:1},ul:['t-cloudkeeper']},fx:'every town in {N} has one small cloud, it rains by rota, and on Sundays the sun comes out by law'},
 {t:'“Leave them be,” says Ewart Pellow-Tansley, 79, from under Gerald. “All Gerald ever wanted was a garden to look after. Let every little one find a farm.”',e:{env:3,econ:2,happy:2,ul:['t-cloudkeeper']},fx:'every small cloud waters a farm, the last dry land in {N} has turned green, and Gerald still rains on one allotment in Little Mizzlecombe'}]}];

/* ── the state of the story: n.gr, and the answers on record ── */
const grStep=id=>{const m=/^gr-cloud-(\d+)$/.exec(String(id||''));return m?+m[1]:0;};
function grOf(n){const g=n&&n.gr;return g&&typeof g==='object'&&!Array.isArray(g)?g:null;}
function grS(n){const g=grOf(n);return g&&Number.isInteger(g.s)?clamp(g.s,0,GR_N):0;}
/* the furthest edict of the story answered: n.gr, or an answer on record past it */
function grProg(n){
  const g=grOf(n);let s=grS(n),t=g&&Number.isFinite(+g.t)?+g.t:0;
  for(const a of (n&&Array.isArray(n.answered)?n.answered:[])){const k=a&&a.o>=0?grStep(a.id):0;if(k>s||(k===s&&k&&+a.t>t)){s=k;t=+a.t||0;}}
  return {s,t};
}
function grLand(n){const s=grS(n);let k=0;for(const at of Object.keys(GR_LAND))if(s>=+at)k+=GR_LAND[at];return k;}
NORM_HOOKS.push((n,d)=>{
  delete n.gr;const g=d&&d.gr;if(!g||typeof g!=='object'||Array.isArray(g))return;
  const s=Number.isInteger(g.s)?clamp(g.s,0,GR_N):0;if(!s)return;
  const v={s,t:Number.isFinite(+g.t)&&+g.t>0?+g.t:0};
  if(typeof g.o==='string'&&/^[0-9-]{1,10}$/.test(g.o))v.o=g.o.slice(0,s);
  if(s>=9&&Number.isFinite(+g.p)&&+g.p>0)v.p=+g.p;if(g.h===1)v.h=1;n.gr=v;
});
/* the answers on record never run ahead of n.gr (an answer that reached them by another road than answer()) */
COMMIT_HOOKS.push(n=>{
  if(!n||n.npc||!n.name)return;const p=grProg(n);if(p.s<=grS(n))return;
  const g=grOf(n)||{};n.gr=Object.assign({},g,{s:p.s,t:p.t});if(p.s>=9&&!g.p)n.gr.p=p.t;
});

/* ── delivery: straight onto the desk, as the Office's edict comes ── */
function grDue(n,now){
  if(OBS||!n||n.npc||!n.name||!Array.isArray(n.inbox))return null;
  const p=grProg(n);if(p.s>=GR_N)return null;
  const k=p.s+1,id=GR_ID(k),is=ISSUE_BY_ID[id];if(!is||n.inbox.some(x=>x&&x.id===id))return null;
  if(k===1&&decisions(n)<GR_MIN)return null;
  const A=Array.isArray(n.answered)?n.answered:[];
  let at=k===1?0:p.t+GR_GAP;
  for(const a of A)if(a&&a.id===id&&a.o<0)at=Math.max(at,(+a.t||0)+GR_VETO);
  if(at>now)return null;
  if(k===1){let last=0;for(const a of A)if(a&&+a.t>last)last=+a.t;at=Math.max(at,last&&last<now?last:now);}
  const e={id,at};
  if(k>1){
    let a0=null;for(const a of A)if(a&&a.id===GR_ID(p.s)&&a.o>=0&&(!a0||+a.t>+a0.t))a0=a;
    e.ch=1;if(a0){let title='';try{title=fill(ISSUE_BY_ID[a0.id].t,n);}catch(err){}const pr=edictPriorNorm({id:a0.id,t:+a0.t,title,fx:String(a0.fx||'')});if(pr)e.prior=pr;}
  }
  /* the sixth names a real neighbour where there is one */
  if(k===6){let nb=null;try{nb=pickNb(n);}catch(err){}if(nb){e.nb=nb.id;e.nbn=nb.name;}}
  return e;
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=null;
  try{if(m&&Array.isArray(m.inbox)&&deskN(m.inbox)<EDICT_KEEP&&!(typeof awayOn==='function'&&awayOn(m,now)))due=grDue(m,now);}catch(e){console.warn('gerald',e);}
  if(!due)return m;const out=clone(m);out.inbox.push(due);return out;
})(syncInbox);
/* the older one-off about a family's own small cloud (Under Its Own Cloud) is no longer dealt to a nation already in
   Gerald's story: the two would read as one matter twice */
{const is=ISSUE_BY_ID['odd-personal-raincloud'];if(is){const r0=is.req;
  is.req=n=>(!r0||r0(n))&&!grProg(n).s&&!(n&&Array.isArray(n.inbox)&&n.inbox.some(x=>x&&grStep(x.id)));}}

/* ── an answer: the story moves on, and says what came with it ── */
geoAfter=(f=>function(n,opt,ent,now){
  const notes=f.apply(this,arguments)||[];const k=grStep(ent&&ent.id);
  if(!k||!n||n.npc)return notes;
  const is=ISSUE_BY_ID[ent.id],o=is?is.o.indexOf(opt):-1,g=grOf(n)||{};
  if(k<=grS(n))return notes;
  const was=typeof g.o==='string'?g.o:'';
  n.gr={s:k,t:now,o:(was.slice(0,k-1)+'-'.repeat(Math.max(0,k-1-was.length))+(o>=0&&o<10?String(o):'-')).slice(0,GR_N)};
  if(g.h===1)n.gr.h=1;if(k>=9)n.gr.p=k===9?now:(+g.p||now);
  if(k===3){const r=n.ofc&&OFC_ROOMS[n.ofc.r]?ofcGo(n.ofc.r):'';
    notes.push(['The Office',r?`A small piece of Gerald now hangs over the desk in your ${r}, and visitors see it too. You can hide it, or show it again, from the ${r} itself.`:'A small piece of Gerald will hang over your desk as soon as you have an office.']);}
  if(GR_LAND[k])notes.push(['Land office',`${GR_LAND[k]} land credits to spend on the map, ${k===5?'from the new green land in the south':'from the dry land the little clouds turned green'}.`]);
  if(k===9)notes.push(['Passport office','Gerald’s own stamp is on the Observations page of your passport.']);
  notes.push(k<GR_N?['To be continued','Gerald is not finished. Expect him back on your desk in about 12 hours.']:['The end','That was the story of Gerald. He is still there, over one allotment in Little Mizzlecombe.']);
  return notes;
})(geoAfter);

/* ── on the desk: a badge, what the edict brings, and what a veto does ── */
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.gr?`<span class="edict-gr">Gerald · ${is.gr} of ${GR_N}</span>`:'');})(edictTopicBadge);
edictRecap=(f=>function(n,x,full){
  const h=f.apply(this,arguments),k=grStep(x&&x.id);if(!k||!full)return h;
  const w=GR_GIFT[k]?'Whatever you decide, this edict brings '+GR_GIFT[k]+'.':k<GR_N?'Whatever you decide, Gerald will be back about twelve hours later.':'';
  return h+(w?`<p class="gr-gift" role="note">${GR_GIFT[k]?'<span class="gr-gift-k">A gift from Gerald</span>':''}${esc(w)}</p>`:'');
})(edictRecap);
cvDismissHint=(f=>function(id){return grStep(id)?'A veto sends Gerald away for three days. Then he is back, with the same matter.':f.apply(this,arguments);})(cvDismissHint);

/* ── land ── */
landEarned=(f=>function(n){return f.apply(this,arguments)+grLand(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+grLand(n);})(earnedAt);

/* ── what the story gives for the flag, the arms, the passport and the name (src 'edict', so the edict's ul grants
   them; the story's own progress holds them too) ── */
Object.assign(UNLOCKS,{'c-gerald':{k:'charge',n:'Cloudlet',src:'edict',ed:'gr-cloud-6',tw:'e-gerald',gr:6},'e-gerald':{k:'emblem',n:'Cloudlet',src:'edict',ed:'gr-cloud-6',gr:6},
  'fp-rain':{k:'fpat',n:'Rain',src:'edict',ed:'gr-cloud-6',gr:6},'ps-cloud':{k:'ppshape',n:'Cloud',src:'edict',ed:'gr-cloud-9',gr:9},
  't-cloudkeeper':{k:'title',n:'the Cloudkeeper',src:'edict',ed:'gr-cloud-10',gr:10}});
UNLOCK_SOURCES.push({earned:n=>{const s=grS(n),o=[];if(s>=6)o.push('c-gerald','e-gerald','fp-rain');if(s>=9)o.push('ps-cloud');if(s>=10)o.push('t-cloudkeeper');return o;},how:()=>''});
unlockHow=(f=>function(id){const u=UNLOCKS[id];if(u&&u.gr){const is=ISSUE_BY_ID[GR_ID(u.gr)];return `Comes with “${is?is.t:'Gerald'}”, edict ${u.gr} of ${GR_N} in the story of Gerald the cloud, whatever you decide.`;}return f.apply(this,arguments);})(unlockHow);
if(typeof UL_NOTE==='object'){UL_NOTE.title=UL_NOTE.title||['Heralds','Customise › Epithet'];UL_NOTE.ppshape=UL_NOTE.ppshape||['Passport office','Passport › Design'];}

/* a cloud's outline in a box (x, y, w, h): a flat base and three lobes along the top, the middle one the biggest */
function grCloudD(x,y,w,h){const X=v=>PP_Q(x+v*w),Y=v=>PP_Q(y+v*h);
  return `M${X(.12)},${Y(1)}C${X(-.02)},${Y(1)} ${X(-.03)},${Y(.62)} ${X(.1)},${Y(.6)}C${X(.08)},${Y(.3)} ${X(.28)},${Y(.16)} ${X(.38)},${Y(.32)}C${X(.42)},${Y(-.02)} ${X(.7)},${Y(-.04)} ${X(.72)},${Y(.28)}C${X(.86)},${Y(.2)} ${X(1.02)},${Y(.4)} ${X(.92)},${Y(.62)}C${X(1.04)},${Y(.7)} ${X(1)},${Y(1)} ${X(.88)},${Y(1)}Z`;}
/* a puffy edge round a box (x0, y0)–(x1, y1): five bumps along the top and the bottom and two up each side, each bump
   b deep, all of them bulging outwards (the path runs clockwise, every arc with the sweep flag set) */
function grBumpy(x0,y0,x1,y1,b){
  const q=PP_Q,W=(x1-x0)/5,H=(y1-y0)/2;let d=`M${q(x0)},${q(y0)}`;
  for(let i=1;i<=5;i++)d+=`A${q(W/2)},${q(b)} 0 0 1 ${q(x0+W*i)},${q(y0)}`;
  for(let i=1;i<=2;i++)d+=`A${q(b)},${q(H/2)} 0 0 1 ${q(x1)},${q(y0+H*i)}`;
  for(let i=1;i<=5;i++)d+=`A${q(W/2)},${q(b)} 0 0 1 ${q(x1-W*i)},${q(y1)}`;
  for(let i=1;i<=2;i++)d+=`A${q(b)},${q(H/2)} 0 0 1 ${q(x0)},${q(y1-H*i)}`;
  return d+'Z';}

/* ── the Cloudlet (not the Rain cloud of the round-five charges): Gerald, his face if you squint, and three drops of rain; a charge for the arms and, through
   czEmblemSVG, an emblem for the flag ── */
const GR_CL_D=grCloudD(10,22,80,44);
function grDrop(x,y){return `M${x},${y}C${x-4},${y+8} ${x-6},${y+12} ${x-6},${y+15}A6,6 0 0 0 ${x+6},${y+15}C${x+6},${y+12} ${x+4},${y+8} ${x},${y}Z`;}
czCharge=(f=>function(k,c,d,flat){
  if(k!=='gerald')return f.apply(this,arguments);
  return czSil([[GR_CL_D,0],[grDrop(31,72),0],[grDrop(50,78),0],[grDrop(69,72),0]],c,d,flat)
    +`<path d="M41,38C43,42 44,45 44,48M68,35C67,39 66,42 65,45" fill="none" stroke="${d}" stroke-width="1.4" stroke-linecap="round"/>`
    +`<circle cx="43" cy="53" r="2.2" fill="${d}"/><circle cx="57" cy="53" r="2.2" fill="${d}"/><path d="M45,58.5Q50,62.5 55,58.5" fill="none" stroke="${d}" stroke-width="1.5" stroke-linecap="round"/>`;
})(czCharge);
CZ_CHB.gerald='a cloudlet';
EMBLEMS['e-gerald']='Cloudlet';if(!CZ_EMBS.includes('e-gerald'))CZ_EMBS.push('e-gerald');FG_EU.add('e-gerald');
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-gerald')return f.apply(this,arguments);
  const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-57*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge('gerald',col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);

/* ── Rain, a flag pattern: a bank of cloud along the top in the second colour, and rain falling across the field in
   the third ── */
const GR_BANK=(()=>{let d='M0,0H300V40',x=300;for(const w of [46,54,42,62,48,48]){const nx=x-w;d+=`A${w/2},${PP_Q(w*.42)} 0 0 1 ${nx},40`;x=nx;}return d+'Z';})();
const GR_RAIN=(()=>{let d='';for(let row=0;row<4;row++)for(let i=0;i<8;i++){const x=14+i*40+(row%2?20:0),y=72+row*32;if(x<296)d+=`M${x},${y}l-7,16`;}return d;})();
FG_PAT.rain=(a,b,c,d,R)=>{const c2=c||b;return [R(0,0,300,200,a)+`<path d="${GR_RAIN}" fill="none" stroke="${c2}" stroke-width="4.2" stroke-linecap="round"/><path d="${GR_BANK}" fill="${b}"/>`,150,124,.72];};
PATTERNS.rain=['Rain',3];FG_PU.rain='fp-rain';FG_PFB.rain='plain';FG_UNDER.rain=0;

/* ── the passport: Gerald's own stamp on the Observations page (the Cloud shape is drawn in ppStampBody) ── */
ppObsSVG=(f=>function(n,d){
  const h=f.apply(this,arguments);if(!(grS(n)>=9)||typeof h!=='string')return h;
  const g=grOf(n),t=+g.p||+g.t||Date.now(),dark=/class="pp-page dark"/.test(h),txt=dark?'#d6dbea':'#4d4a40';
  let st='';try{st=ppStampBody({sh:'ps-cloud',bd:'pb-double',ink:'pi-blue',ic:'c-gerald',t1:'GERALD',t2:'NATIONAL CLOUD',fn:''},t,'grps'+(++ppSeq),dark);}catch(e){return h;}
  return h.replace(/<\/svg>$/,`<text x="26" y="128" font-family="'Public Sans',sans-serif" font-size="8.4" fill="${txt}">${esc('Seen and stamped for Gerald, a cloud of '+String((n&&n.name)||'').slice(0,24)+'.')}</text><g transform="translate(44 140) rotate(-7 61 33)">${st}</g></svg>`);
})(ppObsSVG);

/* ── the Cloudlet: a small piece of Gerald over the leader's desk in the office ── */
/* where the leader sits in the picture (1280 × 800): at the first desk with a seat for the leader in a redecorated room,
   or the room's own seat */
function grLeadAt(n,room,dec){
  const J=OFC_DEC.j,d=dec?ofcDecOf(n):null;
  if(d&&J&&J.rooms[room]){const v=ofcView(n,J,d),li=ofcLeadAt(J,v);
    if(li>=0){const q=v.p[li],P=ofcPd(J,room,q[0]);if(P&&P.lead){const a=(q[3]||0)*Math.PI/180,x=P.lead[0],y=P.lead[1];return [q[1]+x*Math.cos(a)-y*Math.sin(a),q[2]+x*Math.sin(a)+y*Math.cos(a)];}}
    const L=J.rooms[room].leader;if(Array.isArray(L))return [L[0],L[1]];}
  const A=OFC_ART[room];return A&&A.l?[A.l[0],A.l[1]]:[640,400];
}
/* the cloud itself (200 × 150): its shadow on what lies below, the drizzle, and the puffs, lit from the upper left */
function grOfcSvg(u){
  const P=[[64,74,24],[90,58,30],[120,54,29],[144,70,22],[104,80,28],[76,86,18],[130,86,19]];
  return `<svg viewBox="0 0 200 150" aria-hidden="true"><defs><radialGradient id="${u}g" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e6eaf0"/><stop offset="1" stop-color="#a9b3bf"/></radialGradient>`
   +`<radialGradient id="${u}s"><stop offset="0" stop-color="#16202b" stop-opacity=".34"/><stop offset="1" stop-color="#16202b" stop-opacity="0"/></radialGradient></defs>`
   +`<ellipse cx="122" cy="132" rx="66" ry="15" fill="url(#${u}s)"/>`
   +`<g class="grc-rain" fill="none" stroke="#7fa6cf" stroke-width="2.4" stroke-linecap="round" opacity=".85"><path d="M70,98l-5,22M88,104l-5,22M106,100l-5,22M124,104l-5,22M142,96l-5,22"/></g>`
   +`<g class="grc-body"><ellipse cx="104" cy="90" rx="58" ry="15" fill="#98a3b0"/>${P.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${u}g)"/>`).join('')}</g></svg>`;
}
let GR_SEQ=0;
function grOfcHTML(n,room,dec){
  const [x,y]=grLeadAt(n,room,dec),L=clamp((x-100)/1280*100,0,85),T=clamp((y-128)/800*100,0,82);
  return `<span class="ofc-grc" style="left:${L.toFixed(2)}%;top:${T.toFixed(2)}%" role="img" aria-label="Gerald’s cloudlet, over the desk">${grOfcSvg('grc'+(++GR_SEQ))}</span>`;
}
ofcPic=(f=>function(n,id,room,t,cls){
  const h=f.apply(this,arguments);
  if(!n||id==null||grS(n)<3||(grOf(n)||{}).h===1||typeof h!=='string')return h;
  let c='';try{c=grOfcHTML(n,room,h.indexOf('ofc-dec')>=0);}catch(e){console.warn('gerald',e);return h;}
  const i=h.indexOf('<img class="ofc-fx');return i>=0?h.slice(0,i)+c+h.slice(i):h.replace(/<\/span>$/,c+'</span>');
})(ofcPic);
/* in the office's own pane: what the little cloud is, and (to its owner) a way to hide it or show it again */
ofcPaint=(f=>function(){
  const r=f.apply(this,arguments);
  try{if(!OFC.on||OFE.on)return r;const n=ofcNat(OFC.id);if(!n||grS(n)<3)return r;const side=document.querySelector('#ofc-st .ofc-side');if(!side)return r;
    const me=n===S.nation,hid=(grOf(n)||{}).h===1;if(hid&&!me)return r;
    side.insertAdjacentHTML('beforeend',`<div class="gr-ofc"><p class="hint">${esc(hid?'Gerald’s cloudlet is put away for now.':me?'The small cloud over the desk is a piece of Gerald, who came to '+(n.capital||'the capital')+' and left a little of himself behind.':'The small cloud over the desk is a piece of Gerald, the cloud of '+n.name+'.')}</p>`
      +(me?`<div class="row"><button type="button" class="btn ghost small" data-gr="ofc">${hid?'Show the cloudlet':'Hide the cloudlet'}</button></div>`:'')+'</div>');
  }catch(e){console.warn('gerald',e);}
  return r;
})(ofcPaint);
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest?e.target.closest('[data-gr="ofc"]'):null;if(!b||!S.nation||grS(S.nation)<3||OBS||S.mode==='readonly')return;e.preventDefault();
  const m=clone(S.nation),g=Object.assign({},grOf(m)||{});if(g.h===1)delete g.h;else g.h=1;m.gr=g;commit(m);ofcPaint();render();
  const x=document.querySelector('[data-gr="ofc"]');if(x)x.focus({preventScroll:true});
});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.GR=()=>({GR_ISSUES,GR_MIN,GR_GAP,GR_VETO,GR_LAND,grDue,grS,grProg,grLand,grLeadAt,grCloudD,grBumpy});}catch(e){}

/* ───────── the Anthem Studio: Hymnus Nationalis (5 Dec 2026) ─────────
   A nation composes its national anthem in Customise › Studios, once the Ministry of Culture's edict The Sound of a
   Nation (AN_ID) has founded a National Academy of Music. The music is written and played in the reader's own browser
   by src/anthem.js (window.EdictumAnthem), fetched only when the Studio opens or an anthem is played (anLoad): nothing is
   rendered on a server, no audio file is stored, nothing is paid for. A saved anthem is its recipe: a seed, the
   composer's version, the style, atmosphere, key, scale, tempo, length and instruments. The same recipe gives the same
   notes in every browser, and the engine keeps every version's composer, so an adopted anthem never changes.
   Where it is kept (src/shim.js splits the record):
   - n.anth, the adopted anthem {nm, s, v, st, mo, k, sc, bpm, du, ins, at, ly?}: shared, so its nation page and the
     Games can play it to anyone. at, the adoption, is stamped by the server (functions/anthem-rules.js), which also
     refuses a Chancery Club composition adopted from outside the Club and keeps one adopted before as it was.
   - n.anthL, its lyrics (AN_LY characters at most): the private half, read when the nation's page is opened (nxWant).
   - n.anthD, the saved drafts (1, or 5 in the Club): the own half, which nobody else reads.
   - n.anthU: when the edict opened the Studio; n.anthP, the answer given (0 to 2), whose style a new anthem starts in
     (AN_PICK): the own half.
   Work not yet saved is kept on the device (sdrKeep 'anthem'), as in the other Studios. Composing, randomising and
   listening write nothing: only Save draft and Adopt commit. */
const AN_ID='an-academy',AN_MIN=15,AN_TL=60,AN_LY=2000,AN_DRAFTS=[1,5],AN_VER=2,AN_FROM=Date.UTC(2026,11,6);
const AN_STY=['orchestral','march','royal','medieval','folk','revolutionary','classical','modern','chorale','fanfare','waltz','rock','kpop','cyberpunk','baroque','shanty','lullaby','opera','bigband','tango',
  'mariachi','samba','reggae','reel','gospel','chiptune','epic','space','musichall','skald','rink','macabre','matsuri','tablemusic','galop'],AN_STY_C=['chorale','fanfare','waltz'];
const AN_MOOD=['triumphant','peaceful','solemn','patriotic','imperial','melancholic','heroic','mysterious','energetic','dark','playful','hopeful','nostalgic','defiant','romantic'];
const AN_INS=['brass','strings','drums','piano','organ','flute','harp','choir','timpani','horns','bells','glock','guitar','bassgtr','kit','synth','synpad','epiano','pipes','accord',
  'trumpet','sax','harpsi','marimba','steeldr','banjo','mandolin','sitar','koto','panflute','taiko','claps','chip'],
  AN_INS_C=['timpani','horns','bells','glock','synpad','epiano','pipes','accord'],AN_PERC=['drums','timpani','kit','taiko','claps'];
/* the third edition (7 December 2026, the composer's version 2), open to every nation from the edict on: eight styles, five
   atmospheres, thirteen instruments, a time signature over any style (ts), the player's own order of the parts (fm), the
   parts each instrument sits out (sx), a mixer (mx: each instrument's level, 0 to AN_MX_LV per cent, and its place, -100
   left to 100 right), Show me four, lengths of 75 and 90 seconds (the Club's, with 60; 45 is free now) and the Hall of
   Anthems. A recipe holding any of it is version 2 (anNeed): an older page keeps it as it is, to be played once it is
   reloaded. Without any of it a recipe stays version 1, so an old page plays it as before. Music hall (14 December 2026,
   the last style, so no index moves) is of version 2 too: it opens with the citizens' story Letters from Willow Street
   (anCvWhy) and is New with the rest of AN_STY.slice(20); so does Skald's Hall (23 December 2026), the Saga Pack's */
const AN_TS=['6/8','5/4','7/8'],AN_FM=['A','C','B','R'],AN_FM_MAX=24,AN_SX=['intro','A','C','B','R','coda'],AN_MX_LV=150;
const AN_V2={st:AN_STY.slice(20),mo:AN_MOOD.slice(10),ins:AN_INS.slice(20),du:[75,90]};
/* the Studio's second edition (December 2026): rock, K-pop and cyberpunk, two atmospheres and eight instruments, marked
   New until AN_NEW_TO */
const AN_NEW=['rock','kpop','cyberpunk','baroque','shanty','lullaby','opera','bigband','tango','energetic','dark','guitar','bassgtr','kit','synth','synpad','epiano','pipes','accord',
  ...AN_STY.slice(20),...AN_MOOD.slice(10),...AN_INS.slice(20),75,90,'ts','mix','form','sits','four','hall'],AN_NEW_TO=Date.UTC(2027,0,6);
const anIsNew=k=>AN_NEW.includes(k)&&Date.now()<AN_NEW_TO;
/* the styles and the instruments as the Studio groups them */
const AN_STY_G=[['Ceremonial',['orchestral','march','royal','medieval','folk','revolutionary','classical','modern','chorale','fanfare','waltz']],['Popular',['rock','kpop','cyberpunk','reggae','gospel','chiptune']],
  ['World',['mariachi','samba','reel']],['Screen',['epic','space']],['Conservatory',['baroque','shanty','lullaby','opera','bigband','tango']],['Willow Street',['musichall']],['Saga Pack',['skald']],['Retro Pack',['rink']],['Medieval Pack',['macabre']],['Floating World Pack',['matsuri']],['State Banquet Pack',['tablemusic']],['Once Upon a Nation Pack',['galop']]];
const AN_FAM=[['Orchestra',['strings','brass','trumpet','horns','flute','harp','choir','organ','piano','harpsi']],['Percussion',['drums','timpani','taiko','claps','bells','glock','marimba']],
  ['Band',['guitar','bassgtr','kit','epiano','sax']],['Folk',['accord','pipes','banjo','mandolin','panflute']],['World',['steeldr','sitar','koto']],['Electronic',['synth','synpad','chip']]];
const AN_DUR=[15,30,45,60,75,90],AN_DUR_C=[60,75,90];
/* the melody's moved notes (the Studio's note editor): at most AN_MV_MAX, each 1 to AN_MV_STEP scale steps, at ticks to AN_MV_T */
const AN_MV_MAX=400,AN_MV_STEP=7,AN_MV_T=6000;
const AN_NM={orchestral:'Orchestral',march:'Military march',royal:'Royal ceremonial',medieval:'Medieval',folk:'Traditional folk',
  revolutionary:'Revolutionary',classical:'Classical',modern:'Modern ceremonial',chorale:'Cathedral chorale',fanfare:'Grand fanfare',waltz:'Court waltz',
  rock:'Rock anthem',kpop:'K-pop',cyberpunk:'Cyberpunk',
  baroque:'Baroque',shanty:'Sea shanty',lullaby:'Lullaby',opera:'Opera',bigband:'Big band',tango:'Tango',
  triumphant:'Triumphant',peaceful:'Peaceful',solemn:'Solemn',patriotic:'Patriotic',imperial:'Imperial',melancholic:'Melancholic',heroic:'Heroic',mysterious:'Mysterious',
  energetic:'Energetic',dark:'Dark',playful:'Playful',hopeful:'Hopeful',nostalgic:'Nostalgic',defiant:'Defiant',romantic:'Romantic',
  mariachi:'Mariachi',samba:'Samba',reggae:'Reggae',reel:'Celtic reel',gospel:'Gospel',chiptune:'Chiptune',epic:'Film epic',space:'Space ambient',musichall:'Music hall',skald:'Skald’s Hall',rink:'Roller Rink',macabre:'Danse Macabre',matsuri:'Summer Festival',tablemusic:'Table Music',galop:'Midnight Galop',
  trumpet:'Trumpet',sax:'Saxophone',harpsi:'Harpsichord',marimba:'Marimba',steeldr:'Steel drum',banjo:'Banjo',mandolin:'Mandolin',sitar:'Sitar',koto:'Koto',
  panflute:'Pan flute',taiko:'Taiko drums',claps:'Handclaps',chip:'8-bit chip',
  brass:'Brass',strings:'Strings',drums:'Military drums',piano:'Piano',organ:'Organ',flute:'Flute',harp:'Harp',choir:'Wordless choir',timpani:'Timpani',horns:'French horns',bells:'Carillon bells',glock:'Glockenspiel',
  guitar:'Electric guitar',bassgtr:'Bass guitar',kit:'Drum kit',synth:'Synth lead',synpad:'Synth pad',epiano:'Electric piano',pipes:'Bagpipes',accord:'Accordion'};
const AN_STY_SUB={orchestral:'The full orchestra, broad and stirring',march:'Brass, drums and a firm step',royal:'Grand chords at a stately pace',medieval:'Old modes over a drone and a tabor',
  folk:'A plain tune anyone can sing',revolutionary:'Driving rhythm and dramatic turns',classical:'Balanced phrases, light accompaniment',modern:'Clean lines and bright harmony',
  chorale:'Voices and organ, like a hymn in a cathedral',fanfare:'Trumpet calls over timpani',waltz:'Three beats to the bar, ballroom grace',
  rock:'Power chords, a driving beat and a chorus to shout',kpop:'Bright synths, a dance beat and a key change',cyberpunk:'Neon arpeggios over a pulsing bass',
  baroque:'A running bass and ornamented lines, like a court concerto',shanty:'A rolling sea song for the whole crew to bellow',lullaby:'Soft and slow, in a gentle three',
  opera:'A soaring aria over the full pit orchestra',bigband:'Swinging brass, a walking bass and a ride cymbal',tango:'Sharp accents, a dragging step and the accordion’s sigh',
  mariachi:'Trumpets and strings in a lively three, ¡ajúa!',samba:'A carnival beat that never sits still',reggae:'Off-beat chords over a deep, unhurried bass',
  reel:'A whirling fiddle tune for the dance floor',gospel:'Swaying choir, organ and clapping hands',chiptune:'Square waves from an old games console',
  epic:'Pounding drums and a soaring theme, as at the cinema',space:'Slow, shimmering chords drifting in the dark',
  musichall:'A bouncing singalong at the upright piano, with brass and the whole street joining in',skald:'A lyre by the fire, a skin drum, and low voices without words',rink:'Four to the floor, a bass in octaves and high strings, for skating in circles',macabre:'A fiddle in a quick three, dry bones, a hand drum and one church bell',matsuri:'A big drum on its tower, a plucked lute, a bamboo flute and a hand bell, for dancing in a ring',tablemusic:'A waltz on whatever is on the table: tuned glasses, a kettle for a drum, lobster claws for castanets and the dinner gong',galop:'A musical box, plucked strings and hooves in a fast two, home before the clock has struck twelve'};
const AN_INS_SUB={brass:'Trumpets and trombones',strings:'Violins to double bass',drums:'Snare, bass drum, cymbals',piano:'Grand piano',organ:'Pipe organ',flute:'Flutes and piccolo',
  harp:'Concert harp',choir:'Voices without words',timpani:'Kettle drums',horns:'Warm, heroic horns',bells:'Tower bells',glock:'Bright steel bars',
  guitar:'Overdriven, power chords',bassgtr:'Four strings, low and round',kit:'Kick, snare and hi-hats',synth:'A bright analogue lead',synpad:'Wide, glowing chords',
  epiano:'Bell-like keys',pipes:'A chanter over drones',accord:'Reeds and bellows',
  trumpet:'A bright solo trumpet',sax:'A smoky, singing reed',harpsi:'Plucked keys of the court',marimba:'Warm wooden bars',steeldr:'A ringing island pan',
  banjo:'A bright twang over a drumhead',mandolin:'Paired strings, a shimmering tremolo',sitar:'A buzzing, sliding string',koto:'A long zither, plucked',
  panflute:'Breathy pipes of the mountains',taiko:'Great drums, felt in the chest',claps:'A few hands on the off-beat',chip:'A square wave and a triangle bass'};
/* the tempo each style starts from when it is picked (the slider still goes anywhere from 60 to 160) */
const AN_BPM={orchestral:92,march:112,royal:72,medieval:88,folk:96,revolutionary:126,classical:100,modern:104,chorale:66,fanfare:108,waltz:138,rock:120,kpop:124,cyberpunk:108,baroque:104,shanty:100,lullaby:66,opera:80,bigband:132,tango:118,
  mariachi:126,samba:100,reggae:76,reel:112,gospel:72,chiptune:140,epic:84,space:66,musichall:120,skald:72,rink:118,macabre:132,matsuri:104,tablemusic:156,galop:152};
/* each style's own band, offered under the style (the Club's instruments only to its members) */
const AN_BAND={orchestral:['strings','brass','drums','harp','horns','timpani'],march:['brass','drums','flute','horns','timpani'],royal:['brass','organ','strings','timpani','bells'],
  medieval:['flute','strings','harp','drums','pipes'],folk:['flute','strings','harp','accord','pipes'],revolutionary:['brass','strings','drums','piano','choir'],
  classical:['strings','piano','flute','horns'],modern:['strings','piano','brass','drums','synpad'],chorale:['organ','choir','brass','bells'],fanfare:['brass','horns','timpani','drums'],
  waltz:['strings','piano','flute','harp','glock'],rock:['guitar','bassgtr','kit','brass'],kpop:['synth','bassgtr','kit','piano','epiano','synpad'],cyberpunk:['synth','bassgtr','kit','guitar','synpad'],
  baroque:['strings','organ','flute','harp'],shanty:['accord','choir','strings','drums','flute'],lullaby:['harp','flute','glock','strings'],
  opera:['choir','strings','brass','harp','timpani'],bigband:['brass','horns','piano','bassgtr','kit'],tango:['accord','strings','piano','bassgtr'],
  mariachi:['trumpet','strings','mandolin','harp','bassgtr'],samba:['trumpet','mandolin','kit','claps','bassgtr'],reggae:['organ','epiano','bassgtr','kit','trumpet'],
  reel:['strings','flute','banjo','mandolin','pipes','drums'],gospel:['choir','organ','piano','bassgtr','kit','claps'],chiptune:['chip','synth','kit'],
  epic:['strings','brass','choir','horns','taiko','timpani'],space:['synpad','choir','glock','piano','synth'],
  musichall:['piano','trumpet','flute','choir','bassgtr','kit'],skald:['harp','choir','taiko'],rink:['strings','kit','bassgtr','guitar','claps'],macabre:['strings','kit','bassgtr','mandolin','harp'],matsuri:['flute','banjo','koto','bassgtr','taiko','kit'],tablemusic:['harp','strings','marimba','bassgtr','flute','kit'],galop:['harp','strings','harpsi','bassgtr','flute','kit']};
const anBandOf=(st,mem)=>AN_INS.filter(i=>(AN_BAND[st]||[]).includes(i)&&(mem||!AN_INS_C.includes(i)));
/* where a new anthem starts after each of the edict's three answers (AN_ISSUES): its style, atmosphere and instruments,
   none of them the Club's. Everything can be changed in the Studio. by: who asked for it, as the edict has it */
const AN_PICK=[{st:'orchestral',mo:'triumphant',ins:['brass','strings','drums','piano'],by:'Culture Minister {CUL}'},
  {st:'folk',mo:'peaceful',ins:['strings','piano','flute','harp'],by:'bandmaster Odile Marchetti-Brook'},
  {st:'march',mo:'patriotic',ins:['brass','strings','drums','flute'],by:'Defence Minister {DEF}'}];
const AN_KEYN=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'],AN_KEYM=['C','C♯','D','E♭','E','F','F♯','G','G♯','A','B♭','B'];
const anKeyName=(k,sc)=>(sc==='minor'?AN_KEYM:AN_KEYN)[k]+' '+(sc==='minor'?'minor':'major');
const AN_SEC={A:'Theme',C:'Refrain',B:'Bridge',R:'Reprise',intro:'Intro',coda:'Coda'};
const AN_ROLE={lead:'Melody',harmony:'Harmony',bass:'Bass',rhythm:'Rhythm',pad:'Chords',stab:'Chords',block:'Chords',pulse:'Pulse',arp:'Arpeggios',alberti:'Arpeggios',oompah:'Oom-pah',drone:'Drone',counter:'Countermelody',dbl:'Doubles the tune',peal:'Peals',power:'Power chords',comp:'Off-beats'};
const AN_TS_SUB={'':'Each style’s own beat','6/8':'Two beats of three: a lilting jig','5/4':'Five beats: an uneven, striding bar','7/8':'Seven quick beats: a limping dance'};
const anTempoWord=b=>b<66?'Largo':b<76?'Adagio':b<92?'Andante':b<112?'Moderato':b<132?'Allegro':b<150?'Vivace':'Presto';
const anClock=s=>{s=Math.max(0,Math.round(+s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
/* one line of text a player wrote: no control characters; the lyrics keep their line breaks */
const anLine=(t,max)=>typeof t==='string'?t.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g,' ').replace(/\s+/g,' ').trim().slice(0,max):'';
const anLyr=t=>typeof t==='string'?t.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').replace(/\n{4,}/g,'\n\n\n').slice(0,AN_LY):'';

/* moved notes, [tick, scale steps]: in time order, each tick once, none that is not a move (as src/anthem.js moves) */
function anMv(v){if(!Array.isArray(v))return [];const m=new Map();
  for(const x of v){if(!Array.isArray(x)||x.length!==2)continue;const t=x[0],d=x[1];
    if(!Number.isInteger(t)||t<0||t>AN_MV_T||!Number.isInteger(d)||d===0||Math.abs(d)>AN_MV_STEP)continue;m.set(t,d);}
  return [...m.entries()].sort((a,b)=>a[0]-b[0]).slice(0,AN_MV_MAX);}
/* a saved anthem's recipe, cleaned: null when it is not one. A version above this page's composer (a newer build's) is
   kept as it is, to be played once the page is reloaded */
/* the third edition's parts of a recipe, cleaned against its instruments (ins): the order of the parts, the parts sat out
   and the mix, each null when there is none (as src/anthem.js form, sits and mixOf) */
const anFmOf=v=>{const L=Array.isArray(v)?v.filter(x=>AN_FM.includes(x)).slice(0,AN_FM_MAX):[];return L.length?L:null;};
function anSxOf(v,ins){if(!v||typeof v!=='object'||Array.isArray(v))return null;const o={};
  for(const k of AN_SX){const L=Array.isArray(v[k])?ins.filter(i=>v[k].includes(i)):[];if(L.length)o[k]=L;}return Object.keys(o).length?o:null;}
function anMxOf(v,ins){if(!v||typeof v!=='object'||Array.isArray(v))return null;const o={};
  for(const i of ins){const x=v[i];if(Array.isArray(x)&&x.length===2&&Number.isInteger(x[0])&&x[0]>=0&&x[0]<=AN_MX_LV&&Number.isInteger(x[1])&&x[1]>=-100&&x[1]<=100)o[i]=[x[0],x[1]];}
  return Object.keys(o).length?o:null;}
/* the composer version a recipe needs: 2 once it holds anything of the third edition (src/anthem.js need, the server's anNeed) */
function anNeed(c){
  if(!c)return 1;
  return AN_V2.st.includes(c.st)||AN_V2.mo.includes(c.mo)||AN_V2.du.includes(+c.du)||(Array.isArray(c.ins)&&c.ins.some(i=>AN_V2.ins.includes(i)))||AN_TS.includes(c.ts)||
    !!(Array.isArray(c.fm)&&c.fm.length)||!!(c.sx&&typeof c.sx==='object'&&Object.keys(c.sx).length)||!!(c.mx&&typeof c.mx==='object'&&Object.keys(c.mx).length)?2:1;
}
function anClean(a){
  if(!a||typeof a!=='object'||Array.isArray(a))return null;
  const s=Math.floor(+a.s),k=Math.floor(+a.k),bpm=Math.round(+a.bpm),du=+a.du,v=Math.floor(+a.v);
  if(!(s>0&&s<2147483648)||!(k>=0&&k<12)||!(bpm>=60&&bpm<=160)||!AN_DUR.includes(du)||!AN_STY.includes(a.st)||!AN_MOOD.includes(a.mo)||(a.sc!=='major'&&a.sc!=='minor'))return null;
  if(!(v>=1&&v<=99))return null;
  const ins=AN_INS.filter(i=>Array.isArray(a.ins)&&a.ins.includes(i));if(!ins.some(i=>!AN_PERC.includes(i)))return null;
  const o={nm:anLine(a.nm,AN_TL),s,v,st:a.st,mo:a.mo,k,sc:a.sc,bpm,du,ins},mv=anMv(a.mv);if(mv.length)o.mv=mv;
  if(AN_TS.includes(a.ts))o.ts=a.ts;
  const fm=anFmOf(a.fm),sx=anSxOf(a.sx,ins),mx=anMxOf(a.mx,ins);if(fm)o.fm=fm;if(sx)o.sx=sx;if(mx)o.mx=mx;
  /* never below what it holds: a version 2 recipe saved as version 1 is still version 2 */
  o.v=Math.max(v,anNeed(o));
  return o;
}
/* the Studio's composition, kept as a recipe is (what a change left behind goes: the mix of an instrument taken out),
   at the version it needs: 1 again once nothing of the third edition is left in it */
function anTidy(d){
  if(!d)return d;const ins=Array.isArray(d.ins)?d.ins:[];
  if(!AN_TS.includes(d.ts))delete d.ts;
  const fm=anFmOf(d.fm),sx=anSxOf(d.sx,ins),mx=anMxOf(d.mx,ins);
  if(fm)d.fm=fm;else delete d.fm;if(sx)d.sx=sx;else delete d.sx;if(mx)d.mx=mx;else delete d.mx;
  d.v=anNeed(d);return d;
}
/* the music (what is heard), as the server compares it (functions/anthem-rules.js): the third edition's parts follow as one
   object, and only when there are any, so an anthem without them is the string it always was */
const anExtra=a=>{const o={};for(const k of ['ts','fm','sx','mx'])if(a[k])o[k]=a[k];return Object.keys(o).length?[o]:[];};
const anMusic=a=>a?JSON.stringify([a.s,a.v,a.st,a.mo,a.k,a.sc,a.bpm,a.du,a.ins].concat(a.mv&&a.mv.length?[a.mv]:[],anExtra(a))):'';
/* an arrangement's key: the music without the mix, which is applied as it plays (a slider moved composes nothing) */
const anArrKey=a=>a?anMusic(Object.assign({},a,{mx:null})):'';
/* what writes the tune itself: a change to any of these composes another melody, and moved notes belong to the old one */
const anTuneKey=x=>x?[x.s,x.st,x.mo,x.sc,x.bpm,x.du,x.ts||'',(x.fm||[]).join('')].join('|'):'';
/* what in a recipe is the Chancery Club's: its style, instruments and length */
function anClubBits(a){
  if(!a)return [];const o=[];if(AN_STY_C.includes(a.st))o.push(AN_NM[a.st]);/* the lengths of a minute and more */
  for(const i of a.ins||[])if(AN_INS_C.includes(i))o.push(AN_NM[i]);if(AN_DUR_C.includes(a.du))o.push(a.du+' seconds');return o;
}
/* the Conservatory's six styles (city buildings, 6 December 2026): Baroque opens with a working Conservatory, each of the
   others with one more of its upgrades (AN_CV_UG, CX_UG's colours; nbUg keeps the nation's best). Anyone may listen;
   a nation saves or adopts one only once it is open, unless it is the anthem already adopted. anCvWhy: why a style is
   closed to nation n, '' when it is open. Music hall (14 December 2026) is held the same way: it opens once the nation
   has finished the citizens' story Letters from Willow Street (wsAct3Done) */
const AN_CV=['baroque','shanty','lullaby','opera','bigband','tango'],AN_CV_UG=['grey','green','blue','purple','gold'];
/* a style the Shop does not sell yet is not shown, unless the nation holds it or the anthem on the desk is in it */
const AN_SHOP={skald:['an-skald','sagapack','Saga Pack'],rink:['an-rink','retropack','Retro Pack'],macabre:['an-macabre','medpack','Medieval Pack'],matsuri:['an-matsuri','floatpack','Floating World Pack'],tablemusic:['an-tablemusic','banqpack','State Banquet Pack'],galop:['an-galop','talepack','Once Upon a Nation Pack']};
function anStyShown(st,on){const p=AN_SHOP[st];return !p||on===st||!anCvWhy(st)||(typeof shopSells==='function'&&shopSells(p[1]));}
function anCvWhy(st,n){
  if(st==='musichall'){n=n||S.nation;let done=false;try{done=typeof wsAct3Done==='function'&&!!n&&!!wsAct3Done(n);}catch(e){}
    return done?'':`${AN_NM[st]} opens when you finish Letters from Willow Street`;}
  /* a style sold in the Shop: the nation's own piece (czHolds, and the server's finery when it is adopted) */
  if(AN_SHOP[st]){n=n||S.nation;let has=false;try{has=!!n&&typeof czHolds==='function'&&czHolds(n,AN_SHOP[st][0],n.cz);}catch(e){}return has?'':`${AN_NM[st]} comes with the ${AN_SHOP[st][2]} in the Shop`;}
  const i=AN_CV.indexOf(st);if(i<0)return '';n=n||S.nation;let has=false,ug=0;
  try{has=typeof nbWorks==='function'&&!!n&&nbWorks(n,'conserv');ug=has&&typeof nbUg==='function'?nbUg(n,'conserv'):0;}catch(e){}
  if(has&&ug>=i)return '';const nm=AN_NM[st];
  return !has?`${nm} opens with a Conservatory${i?` and its ${AN_CV_UG[i-1]} upgrade`:''}`:`${nm} opens with your Conservatory’s ${AN_CV_UG[i-1]} upgrade`;
}
const anClub=()=>{try{return shopMember();}catch(e){return false;}};
/* the Studio is open to a nation once the edict has been answered (any of its three answers: a veto is not one) */
function anOpen(n){
  if(!n||n.npc)return false;if(n.anthU)return true;
  const A=Array.isArray(n.answered)?n.answered:[];return A.some(a=>a&&a.id===AN_ID&&a.o>=0&&a.o<=2);
}
/* the edict's answer whose style a new anthem starts in, or -1 */
function anPickOf(n){
  if(!n)return -1;if(n.anthP>=0&&n.anthP<=2)return n.anthP;
  const A=Array.isArray(n.answered)?n.answered:[];for(let i=A.length-1;i>=0;i--){const a=A[i];if(a&&a.id===AN_ID&&a.o>=0&&a.o<=2)return a.o;}
  return -1;
}
const anOf=n=>{const a=n&&n.anth;return a&&typeof a==='object'&&AN_STY.includes(a.st)?a:null;};
const anDrafts=n=>Array.isArray(n&&n.anthD)?n.anthD:[];
const anDraftCap=()=>anClub()?AN_DRAFTS[1]:AN_DRAFTS[0];

NORM_HOOKS.push((n,d)=>{
  delete n.anth;delete n.anthL;delete n.anthD;delete n.anthU;delete n.anthP;
  const a=d&&d.anth;
  if(a&&typeof a==='object'&&!Array.isArray(a)){const c=anClean(a);
    if(c){c.at=Number.isFinite(+a.at)&&+a.at>0?+a.at:0;if(a.ly)c.ly=1;n.anth=c;}
    else if(+a.v>AN_VER){try{const j=JSON.stringify(a);if(j.length<4000)n.anth=JSON.parse(j);}catch(e){}}}
  const l=anLyr(d&&d.anthL);if(l.trim())n.anthL=l;
  if(Array.isArray(d&&d.anthD)){const L=[];for(const x of d.anthD.slice(0,20)){if(L.length>=AN_DRAFTS[1])break;const c=anClean(x);if(!c)continue;const ly=anLyr(x.ly);if(ly.trim())c.ly=ly;c.t=Number.isFinite(+x.t)&&+x.t>0?+x.t:0;L.push(c);}if(L.length)n.anthD=L;}
  if(Number.isFinite(+(d&&d.anthU))&&+d.anthU>0)n.anthU=+d.anthU;
  if(d&&Number.isInteger(d.anthP)&&d.anthP>=0&&d.anthP<=2)n.anthP=d.anthP;
});

/* ── the composer: fetched once, when it is first needed ── */
const AN_URL=/*ANTHEM_URL*/'';
let AN_LD=null;
function anLoad(){
  if(window.EdictumAnthem)return Promise.resolve(window.EdictumAnthem);if(AN_LD)return AN_LD;
  AN_LD=new Promise((ok,no)=>{
    const s=document.createElement('script');s.src=AN_URL||'/src/anthem.js';s.async=true;
    const t=setTimeout(()=>{s.onload=s.onerror=null;s.remove();no(new Error('slow'));},25000);
    s.onload=()=>{clearTimeout(t);window.EdictumAnthem?ok(window.EdictumAnthem):no(new Error('missing'));};
    s.onerror=()=>{clearTimeout(t);s.remove();no(new Error('failed'));};document.head.appendChild(s);
  });
  AN_LD.catch(()=>{AN_LD=null;});
  return AN_LD;
}
const anE=()=>window.EdictumAnthem||null;
/* arrangements composed, by recipe (a few: the Studio, the adopted anthem, a page or two) */
const AN_AR=new Map();
function anArr(c){
  const E=anE();if(!E||!c||c.v>AN_VER)return null;const k=anArrKey(c);let a=AN_AR.get(k);
  if(!a){try{a=E.compose(Object.assign({},c,{mx:null}));}catch(e){console.warn('anthem',e);a=null;}if(!a)return null;AN_AR.set(k,a);if(AN_AR.size>16)AN_AR.delete(AN_AR.keys().next().value);}
  return a;
}

/* ── the player: one anthem at a time, everywhere ──
   A button [data-anp=id] plays and pauses the recipe its id names (anCfgOf); [data-anp-t=id] shows the time and
   [data-anp-w=id] the progress (--anp, 0 to 1). The music stops when its player leaves the screen. */
const ANP={ctx:null,id:'',busy:'',arr:null,sess:null,raf:0,paused:null,bar:-1,snd:''};
function anCtx(){
  try{
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
    try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(e){}
    if(!ANP.ctx||ANP.ctx.state==='closed'){try{ANP.ctx=new A({latencyHint:'playback'});}catch(e){ANP.ctx=new A();}}
    if(ANP.ctx.state!=='running')ANP.ctx.resume().catch(()=>{});return ANP.ctx;
  }catch(e){return null;}
}
function anCfgOf(id){
  const n=S.nation;
  if(id==='st')return AN.on?AN.d:null;
  if(id==='of')return anOf(n);
  if(/^d\d$/.test(id))return anDrafts(n)[+id.slice(1)]||null;
  /* Show me four: the Studio's composition with another seed, its moved notes left behind */
  if(/^f\d$/.test(id)){const s=AN.on&&AN.four&&AN.four[+id.slice(1)];if(!s||!AN.d)return null;const c=Object.assign({},AN.d,{s});delete c.mv;return c;}
  const m=/^[ngh]:([\w-]{1,128})$/.exec(id);if(m){const x=m[1]===myId()||m[1]==='me'?{n}:findNation(m[1]);return x&&x.n?anOf(x.n):null;}
  return null;
}
function anVol(){const E=anE();if(E)try{E.volume(SND.v/100*.9);}catch(e){}}
/* play id from a second (from; else where it was paused, else the start); pressed again while it plays, it pauses */
function anPlay(id,from,again){
  const c=anClean(anCfgOf(id));if(!c)return;
  if(c.v>AN_VER){toast('This anthem was written by a newer composer than this page has: reload the page to hear it.');return;}
  if(!again&&ANP.id===id&&(ANP.sess||ANP.busy===id)){anPause();return;}
  const ctx=anCtx();if(!ctx){toast('This browser cannot play music.');return;}
  const pos=from!=null?from:ANP.paused&&ANP.paused.id===id?ANP.paused.pos:0;
  anHalt();ANP.id=id;ANP.busy=id;ANP.paused=null;anMark();
  anLoad().then(()=>{
    if(ANP.busy!==id)return;ANP.busy='';const a=anArr(c),E=anE();if(!a||!E){anStop();return;}
    anVol();let s=null;
    s=E.play(a,ctx,{from:pos>=a.sec-.4?0:pos,mx:c.mx||null,solo:id==='st'&&AN.on&&AN.solo||null,onEnd:()=>{if(ANP.sess===s){ANP.sess=null;ANP.id='';ANP.paused=null;ANP.bar=-1;anMark();}}});
    ANP.arr=a;ANP.sess=s;ANP.bar=-1;ANP.snd='';anMark();anLoop();
  },()=>{if(ANP.busy===id){ANP.busy='';ANP.id='';anMark();toast('The orchestra could not be fetched. Check your connection and press play again.');}});
}
/* stop the sound only (what is shown is put right by the caller) */
function anHalt(){const E=anE();if(E)try{E.stop();}catch(e){}ANP.sess=null;ANP.busy='';cancelAnimationFrame(ANP.raf);ANP.raf=0;}
function anPause(){
  const s=ANP.sess,id=ANP.id;let pos=0;try{pos=s?s.pos():0;}catch(e){}
  anHalt();ANP.id='';ANP.paused=id&&s?{id,pos}:null;anMark();
}
function anStop(){anHalt();ANP.id='';ANP.paused=null;ANP.bar=-1;anMark();}
/* a click on the progress or the waveform: from that point */
function anSeek(id,f){
  const c=anClean(anCfgOf(id)),a=c&&anArr(c);if(!a)return;const pos=Math.max(0,Math.min(a.sec-.4,f*a.sec));
  if(ANP.id===id&&ANP.sess){anPlay(id,pos,true);return;}
  ANP.paused={id,pos};anMark();
}
/* every player on the screen as it is now */
function anMark(){
  for(const el of document.querySelectorAll('[data-anp]')){
    const id=el.dataset.anp,on=ANP.id===id&&!!ANP.sess,ld=ANP.busy===id;
    el.classList.toggle('on',on);el.classList.toggle('ld',ld);el.setAttribute('aria-pressed',on||ld?'true':'false');
    const lb=el.dataset.anpL||'the anthem';el.setAttribute('aria-label',(on||ld?'Pause ':'Play ')+lb);el.title=on||ld?'Pause':'Play';
  }
  for(const el of document.querySelectorAll('[data-anp-t],[data-anp-w]')){
    const id=el.dataset.anpT||el.dataset.anpW;if(ANP.id===id&&ANP.sess)continue;
    const p=ANP.paused&&ANP.paused.id===id?ANP.paused.pos:0,c=anClean(anCfgOf(id)),a=c&&anArr(c),tot=a?a.sec:c?c.du:0;
    if(el.dataset.anpT)el.textContent=anClock(p)+' / '+anClock(tot);else el.style.setProperty('--anp',tot?(p/tot).toFixed(4):'0');
  }
  if(AN.on){const b=document.getElementById('an-play');if(b)b.innerHTML=ANP.id==='st'&&(ANP.sess||ANP.busy)?AN_I.stop+'<span>Stop</span>':AN_I.play+'<span>Preview</span>';
    if(!(ANP.id==='st'&&ANP.sess)){const p=ANP.paused&&ANP.paused.id==='st'?ANP.paused.pos:0;anSeqAt(p,true);}}
}
function anLoop(){
  cancelAnimationFrame(ANP.raf);
  const step=()=>{ANP.raf=0;if(!ANP.sess)return;
    const id=ANP.id;if(!(id==='st'&&AN.on)&&!document.querySelector(`[data-anp="${id}"]`)){anStop();return;}
    let pos=0;try{pos=ANP.sess.pos();}catch(e){}const a=ANP.arr;
    for(const el of document.querySelectorAll(`[data-anp-t="${id}"]`))el.textContent=anClock(pos)+' / '+anClock(a.sec);
    for(const el of document.querySelectorAll(`[data-anp-w="${id}"]`))el.style.setProperty('--anp',(pos/a.sec).toFixed(4));
    if(id==='st'&&AN.on)anSeqAt(pos);
    ANP.raf=requestAnimationFrame(step);};
  ANP.raf=requestAnimationFrame(step);
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-anp]');
  if(b&&!b.disabled){e.preventDefault();e.stopPropagation();anPlay(b.dataset.anp);return;}
  const w=e.target.closest&&e.target.closest('[data-anp-w]');
  if(w&&w.dataset.anpSeek){const r=w.getBoundingClientRect();if(r.width>0){e.preventDefault();anSeek(w.dataset.anpW,Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)));}}
},true);
document.addEventListener('keydown',e=>{
  const w=e.target&&e.target.dataset&&e.target.dataset.anpSeek&&e.target;if(!w||!/^(ArrowLeft|ArrowRight|Home)$/.test(e.key))return;
  const id=w.dataset.anpW,c=anClean(anCfgOf(id)),a=c&&anArr(c);if(!a)return;e.preventDefault();
  const cur=ANP.id===id&&ANP.sess?ANP.sess.pos():ANP.paused&&ANP.paused.id===id?ANP.paused.pos:0;
  anSeek(id,e.key==='Home'?0:Math.max(0,Math.min(1,(cur+(e.key==='ArrowLeft'?-5:5))/a.sec)));
});
/* leaving the page or hiding it for long stops nothing by itself; leaving the screen a player is on does (anLoop) */
window.addEventListener('pagehide',()=>{try{anStop();}catch(e){}});

/* ── pictures ── */
const AN_I={
  play:'<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2.5v11l9.5-5.5z" fill="currentColor"/></svg>',
  pause:'<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" fill="currentColor"/></svg>',
  stop:'<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3.5" y="3.5" width="9" height="9" rx="1" fill="currentColor"/></svg>',
  dice:'<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="2.5"/><circle cx="5.5" cy="5.5" r=".9" fill="currentColor"/><circle cx="10.5" cy="10.5" r=".9" fill="currentColor"/><circle cx="8" cy="8" r=".9" fill="currentColor"/></svg>',
  all:'<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M2 4h3l6 8h3M2 12h3l6-8h3"/><path d="M12.5 2.5 14 4l-1.5 1.5M12.5 10.5 14 12l-1.5 1.5"/></svg>',
  reset:'<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.6-3.7"/><path d="M3 2.5v3h3"/></svg>',
  more:'<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="3.5" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="12.5" cy="8" r="1.4" fill="currentColor"/></svg>',
  note:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><ellipse cx="6.5" cy="18" rx="2.6" ry="2" fill="currentColor"/><ellipse cx="17.5" cy="16" rx="2.6" ry="2" fill="currentColor"/><path d="M9 9l11-2"/></svg>',
  four:'<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg>',
  stand:'<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="2.8" r="1.6"/><path d="M8 5.4v5.2M8 10.6l-2.4 4M8 10.6l2.4 4M3.5 4.5 8 6.6l4.5-2.1"/></svg>'
};
/* each instrument's picture, line drawn in the page's ink */
const AN_IC={
  brass:'<path d="M2 10.5h9l3-2.5h1.5l5.5-4v16l-5.5-4H14l-3-2.5H2z"/><path d="M5 10.5V8M7.5 10.5V8M10 10.5V8"/>',
  strings:'<path d="M10 21c-3 0-4.5-1.8-4.5-4 0-1.6 1.5-2.4 1.5-3.6S5.5 11.6 5.5 10c0-2.2 1.5-4 4.5-4s4.5 1.8 4.5 4c0 1.6-1.5 2.4-1.5 3.6s1.5 2 1.5 3.6c0 2.2-1.5 3.8-4.5 3.8z"/><path d="M10 6V2M8.5 15.5h3"/><path d="M16 3l5 18"/>',
  drums:'<ellipse cx="12" cy="10" rx="8" ry="3"/><path d="M4 10v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/><path d="M6 3l4.5 5M18 3l-4.5 5M8 13v4M12 13.5v4.5M16 13v4"/>',
  piano:'<rect x="2.5" y="6" width="19" height="12" rx="1.5"/><path d="M7.5 6v12M12 6v12M16.5 6v12"/><path d="M6 6v6.5M9 6v6.5M14.5 6v6.5M18 6v6.5" stroke-width="2.6"/>',
  organ:'<path d="M3 20h18M5 20V11l1-2 1 2v9M10 20V6l1-2 1 2v14M15 20V8l1-2 1 2v12M19.5 20v-7"/>',
  flute:'<path d="M2.5 17.5 20 6.5l1.5 2.2L4 19.7z"/><circle cx="9" cy="14" r=".9" fill="currentColor"/><circle cx="12" cy="12" r=".9" fill="currentColor"/><circle cx="15" cy="10.1" r=".9" fill="currentColor"/>',
  harp:'<path d="M6 21V3c6 .5 10.5 5 12.5 12L21 21z"/><path d="M9 6v15M12 8v13M15 11v10"/>',
  choir:'<circle cx="7" cy="8.5" r="2.4"/><circle cx="17" cy="8.5" r="2.4"/><circle cx="12" cy="6.5" r="2.6"/><path d="M2.5 20c0-3.5 2-6 4.5-6M21.5 20c0-3.5-2-6-4.5-6M7 20c0-4 2.2-7.5 5-7.5s5 3.5 5 7.5"/>',
  timpani:'<path d="M3 10h18c0 5.5-4 9-9 9s-9-3.5-9-9z"/><ellipse cx="12" cy="10" rx="9" ry="1.6"/><path d="M7 21l1.5-2.5M17 21l-1.5-2.5M16 2.5l-3 6"/><circle cx="16.4" cy="2.4" r="1.2" fill="currentColor"/>',
  horns:'<circle cx="10" cy="12.5" r="6.5"/><circle cx="10" cy="12.5" r="3"/><path d="M16 9.5l3.5-3.5L22 8.5 18.5 12"/>',
  bells:'<path d="M12 3c-3.8 0-6 3-6 7v4.5L4 17.5h16l-2-3V10c0-4-2.2-7-6-7z"/><path d="M10 19.5a2 2 0 0 0 4 0M12 1.5V3"/>',
  glock:'<path d="M4 5v13M8 6v11M12 7v9M16 8v7M20 9v5" stroke-width="2.4"/><path d="M14 21l6-5"/><circle cx="20.5" cy="15.5" r="1.3" fill="currentColor"/>',
  guitar:'<path d="M13.5 10.5 20 4"/><path d="M18.5 2.5l3 3"/><path d="M12.5 11.5c-1.4-1.4-3.6-1-4.6.4-.5.8-1.6.9-2.5 1.4C3.3 14.5 2.8 17.2 4.8 19.2s4.6 1.4 5.8-.6c.5-.9.6-2 1.4-2.5 1.4-1 1.8-3.2.5-4.6z"/><path d="M7 15.5l1.5 1.5M9 13.5l1.5 1.5"/>',
  bassgtr:'<path d="M12.5 11.5 21.5 2.5"/><path d="M19.5 2l1 1M21 3.5l1 1M18.5 3.5l1 1"/><path d="M11.5 12.5c-1.3-1.3-3.4-.9-4.3.4-.5.8-1.5.8-2.3 1.3-1.8 1-2.3 3.5-.4 5.4s4.4 1.4 5.4-.4c.5-.8.5-1.8 1.3-2.3 1.3-.9 1.7-3.1.3-4.4z"/><circle cx="7.6" cy="16.4" r="1.1"/>',
  kit:'<circle cx="12" cy="15.5" r="5"/><circle cx="12" cy="15.5" r="1.5"/><path d="M2.5 6.5l6 1.5M5.5 7.3V20M21.5 6.5l-6 1.5M18.5 7.3V11"/><path d="M16.2 12.5H21v2.2c0 .8-1.1 1.4-2.4 1.4s-2.4-.6-2.4-1.4z"/>',
  synth:'<rect x="2" y="6" width="20" height="12" rx="1.5"/><path d="M2 12h20M6 12v6M10 12v6M14 12v6M18 12v6"/><circle cx="5.5" cy="9" r="1"/><circle cx="9" cy="9" r="1"/><path d="M13 9h6"/>',
  synpad:'<path d="M2 12c1.7-5 3.3-5 5 0s3.3 5 5 0 3.3-5 5 0 3.3 5 5 0"/><path d="M5 19h14M8 5h8"/>',
  epiano:'<path d="M3 8h18l-1 4H4z"/><rect x="3" y="12" width="18" height="4" rx=".8"/><path d="M7 12v4M11 12v4M15 12v4M5 16v5M19 16v5"/>',
  pipes:'<ellipse cx="10" cy="14" rx="5" ry="4"/><path d="M12 10.5 17 2.5M13.5 11.5 20 5M14.5 13 22 9.5"/><path d="M8 17.5 6.5 22M6 10.5 3 7.5"/>',
  accord:'<rect x="2.5" y="5" width="4" height="14" rx="1"/><rect x="17.5" y="5" width="4" height="14" rx="1"/><path d="M6.5 6l2.75 12L12 6l2.75 12L17.5 6M6.5 6h11M6.5 18h11"/>',
  trumpet:'<path d="M2 12h11l2-2h1l6-4v12l-6-4h-1l-2-2"/><path d="M6 12V8.5M8.5 12V8.5M11 12V8.5"/><path d="M4 12v3h8v-3"/>',
  sax:'<path d="M9 2.5v11.5a4 4 0 0 0 8 0v-2"/><path d="M15 10.5l3.5-1.5 1 2.5-3.5 1.5"/><path d="M9 2.5 6.5 1.5"/><circle cx="9" cy="7" r=".8" fill="currentColor"/><circle cx="9" cy="10" r=".8" fill="currentColor"/><circle cx="11.5" cy="15.5" r=".8" fill="currentColor"/>',
  harpsi:'<path d="M3 8h8l9 9v2H3z"/><path d="M3 12h9M5 12v7M7.5 12v7M10 12v7"/><path d="M5 19v2M18 19v2"/>',
  marimba:'<path d="M3 6h18M4 10h16M5 14h14M6 18h12" stroke-width="2.2"/><path d="M8 2.5l2.5 3M16 2.5l-2.5 3"/>',
  steeldr:'<ellipse cx="12" cy="10" rx="9" ry="4.5"/><path d="M3 10v4c0 2.5 4 4.5 9 4.5s9-2 9-4.5v-4"/><ellipse cx="9" cy="9.5" rx="2" ry="1"/><ellipse cx="14.5" cy="9" rx="2.2" ry="1.1"/><ellipse cx="12" cy="11.6" rx="1.6" ry=".8"/>',
  banjo:'<circle cx="8.5" cy="15.5" r="5.5"/><circle cx="8.5" cy="15.5" r="3"/><path d="M12.5 11.5 20 4"/><path d="M19 2.5l2.5 2.5"/>',
  mandolin:'<path d="M10 11c-3.5-1-7 1.5-7 5.5 0 3 2 4.5 4.5 4.5 4 0 6.5-3.5 5.5-7z"/><circle cx="8" cy="16" r="1.4"/><path d="M12 12l8-8M18.5 2.5l3 3"/>',
  sitar:'<circle cx="7" cy="17" r="4.5"/><path d="M9.5 13.5 19 3"/><path d="M12 12.5l1.5 1.5M14 10.3l1.5 1.5M16 8.1l1.5 1.5"/><circle cx="18" cy="12" r="1.8"/>',
  koto:'<path d="M2 15 20 5l2 3.5L4 18.5z"/><path d="M7 14l1 2M11 11.8l1 2M15 9.6l1 2"/>',
  panflute:'<path d="M4 4v14M7.5 4v12M11 4v10M14.5 4v8M18 4v6" stroke-width="2.4"/><path d="M3 8.5h16.5"/>',
  taiko:'<ellipse cx="12" cy="8" rx="7" ry="2.5"/><path d="M5 8c-.8 3-.8 6 0 9M19 8c.8 3 .8 6 0 9"/><ellipse cx="12" cy="17" rx="7" ry="2.5"/><path d="M4 2.5l4 4M20 2.5l-4 4"/>',
  claps:'<path d="M8 20c-3-2-5-5-5-8l2-7 2 1-1 5 4-6 2 1-3 6 5-4 1.5 1.5-5 5"/><path d="M15 3l1-2M18 5l2-1M19.5 9h2"/>',
  chip:'<rect x="2.5" y="7" width="19" height="10" rx="3"/><path d="M6.5 10.5v3M5 12h3"/><circle cx="16" cy="11" r="1" fill="currentColor"/><circle cx="18.5" cy="13" r="1" fill="currentColor"/>'
};
const anIco=(i,cls)=>`<svg class="${cls||'an-ic'}" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AN_IC[i]||''}</svg>`;
/* the waveform: how loud the anthem is through its length, from its notes (the engine's energy); two layers, the
   second clipped to the part already heard */
function anWave(a,id,n0){
  const n=n0||72;let v=null;try{v=a?anE().energy(a,n):null;}catch(e){v=null;}if(!v)return '';
  const bars=[...v].map((x,i)=>{const h=Math.max(1.2,x*20);return `<rect x="${(i+.18).toFixed(2)}" y="${((22-h)/2).toFixed(2)}" width=".64" height="${h.toFixed(2)}" rx=".3"/>`;}).join('');
  const svg=c=>`<svg class="${c}" viewBox="0 0 ${n} 22" preserveAspectRatio="none" aria-hidden="true">${bars}</svg>`;
  return `<div class="an-wave" data-anp-w="${id}" data-anp-seek="1" style="--anp:0" role="slider" tabindex="0" aria-label="Position in the anthem" aria-valuemin="0" aria-valuemax="${Math.round(a.sec)}">${svg('an-w0')}${svg('an-w1')}</div>`;
}

/* ── the Studio: one screen over the page ── */
const AN={on:false,d:null,src:'',slot:-1,hist:[],fut:[],opener:null,menu:false,ask:'',err:'',ld:false,four:null,solo:'',mxPrev:{}};
const AN_BW=56;
const anRand=()=>1+Math.floor(Math.random()*2147483646);
/* a title in the nation's own words */
function anTitleIdea(n,seed){
  const N=String(n&&n.name||'the Nation'),C=String(n&&n.capital||N),D=String(n&&n.demonym||N);
  const T=[`Glory of ${N}`,`Hymn of ${N}`,`${N}, Arise`,`Ode to ${N}`,`The ${D} Hymn`,`Song of ${C}`,`Land of ${N}`,`For ${N}, Forever`,`Hail, ${N}`,`The Banner of ${N}`,`${N} Eternal`,`Our ${N}`];
  return anLine(T[(seed>>>0)%T.length],AN_TL);
}
/* a first anthem: the nation's character in its style and atmosphere */
function anFresh(n){
  const s=anRand(),P=AN_PICK[anPickOf(n)];
  /* the style the edict's answer chose; before it (or for a nation whose answer is lost), the government's */
  if(P)return {nm:anTitleIdea(n,s),s,v:1,st:P.st,mo:P.mo,k:2,sc:'major',bpm:AN_BPM[P.st],du:30,ins:P.ins.slice(),ly:''};
  const p=(()=>{try{return pol(n)||{};}catch(e){return {};}})();
  const st=p.monarchy?'royal':p.stateReligion?'classical':(n&&n.s&&n.s.mil>60)?'march':'orchestral';
  return {nm:anTitleIdea(n,s),s,v:1,st,mo:st==='march'?'patriotic':'triumphant',k:2,sc:'major',bpm:AN_BPM[st],du:30,ins:['brass','strings','drums','piano'],ly:''};
}
const anWork=d=>{const c=anClean(d);if(!c)return null;const ly=anLyr(d.ly);if(ly.trim())c.ly=ly;else c.ly='';return c;};
const anSig=d=>{const c=anWork(d);return c?JSON.stringify(c):'';};
function anFrom(n,slot){
  if(slot>=0){const x=anDrafts(n)[slot];if(x)return Object.assign({ly:''},clone(x));}
  const a=anOf(n),c=a&&anClean(a);if(c){c.ly=n.anthL||'';return c;}
  return anFresh(n);
}
function anDirty(){return !!(AN.d&&anSig(AN.d)!==AN.src);}
const AN_SDR=()=>{const n=S.nation;return n?JSON.stringify([anMusic(anOf(n)),anDrafts(n).map(anMusic)]):'';};
function anDevice(){const s=sdrLoad('anthem'),n=S.nation;if(!s||!n)return null;if(s.b!==AN_SDR()||!s.d||typeof s.d!=='object'||!anWork(s.d.d)){sdrDrop('anthem');return null;}return s;}
function anKeep(){try{if(!AN.on||!S.nation)return;if(anDirty())sdrKeep('anthem',{d:AN.d,slot:AN.slot,src:AN.src},AN_SDR());else sdrDrop('anthem');}catch(e){}}
sdrWaiting=(f=>function(k){if(k==='anthem'){try{return !!anDevice();}catch(e){return false;}}return f.apply(this,arguments);})(sdrWaiting);

function anStOpen(slot){
  const n=S.nation;if(!n||OBS)return;
  if(!anOpen(n)){anLockedSay(n);return;}
  const dev=slot==null?anDevice():null;
  if(dev){AN.d=dev.d.d;AN.slot=Number.isInteger(dev.d.slot)?dev.d.slot:-1;AN.src=typeof dev.d.src==='string'?dev.d.src:'';}
  else{AN.slot=Number.isInteger(slot)&&slot>=0&&slot<anDrafts(n).length?slot:-1;AN.d=anFrom(n,AN.slot);AN.src=anSig(AN.d);}
  Object.assign(AN,{on:true,hist:[],fut:[],opener:document.activeElement,menu:false,ask:'',err:'',sel:null,four:null,solo:'',mxPrev:{}});
  let el=document.getElementById('an-st');
  if(!el){el=document.createElement('div');el.id='an-st';el.className='cst anst';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Anthem Studio');document.body.appendChild(el);}
  el.hidden=false;document.documentElement.classList.add('cst-on');anPaint();
  if(dev)toast('Your unsaved anthem is back where you left it.');
  if(!anE()){AN.ld=true;anLoad().then(()=>{AN.ld=false;AN.err='';if(AN.on)anPaint();},()=>{AN.ld=false;AN.err='load';if(AN.on)anPaint();});}
  requestAnimationFrame(()=>{const b=document.getElementById('an-close');if(b)b.focus({preventScroll:true});});
}
function anStClose(){
  const lost=anDirty();anKeep();if(ANP.id==='st'||ANP.id==='of'||/^[df]\d$/.test(ANP.id))anStop();AN.four=null;AN.solo='';
  AN.on=false;const el=document.getElementById('an-st');if(el){el.hidden=true;el.innerHTML='';}
  document.documentElement.classList.remove('cst-on');czVer++;render();
  if(lost)toast('Closed. Your unsaved anthem is kept on this device: open the Anthem Studio to go on.');
  const o=AN.opener;if(o&&o.isConnected)o.focus({preventScroll:true});
}
function anLockedSay(n){
  let on=false;try{on=(syncInbox(n,Date.now()).inbox||[]).some(e=>e&&e.id===AN_ID);}catch(e){}
  const left=Math.max(0,AN_MIN-decisions(n));
  if(on){try{const x=(syncInbox(S.nation,Date.now()).inbox||[]).find(v=>v&&v.id===AN_ID);if(x){edictOpen(x.id,x.at);return;}}catch(e){}}
  toast(left?`The Anthem Studio opens with an edict from your Minister of Culture, after ${left} more decision${left===1?'':'s'}.`:'The Anthem Studio opens with an edict from your Minister of Culture: it arrives when there is room on your desk.');
}
/* every change is one step of Undo; a slider's or a box's run of changes is one step */
function anDo(label,f,join){
  const h=AN.hist[AN.hist.length-1];
  if(!(join&&h&&h.l===label)){AN.hist.push({l:label,d:JSON.stringify(AN.d)});if(AN.hist.length>40)AN.hist.shift();}
  AN.fut=[];const k0=anTuneKey(AN.d);f(AN.d);anTidy(AN.d);
  /* another tune: the notes moved in the old one go (Undo brings them back) */
  if(anTuneKey(AN.d)!==k0){AN.sel=null;const L=anMv(AN.d.mv);delete AN.d.mv;
    if(L.length)toast(`A new tune: the ${L.length===1?'note':L.length+' notes'} you moved went with the old one. Undo brings ${L.length===1?'it':'them'} back.`);}
}
function anUndo(){const h=AN.hist.pop();if(!h)return;AN.fut.push({l:h.l,d:JSON.stringify(AN.d)});AN.d=JSON.parse(h.d);anChanged();}
function anRedo(){const h=AN.fut.pop();if(!h)return;AN.hist.push({l:h.l,d:JSON.stringify(AN.d)});AN.d=JSON.parse(h.d);anChanged();}
/* after a change to the music: drawn again, and a preview playing goes on with the new notes from where it was */
function anChanged(only){
  const was=ANP.id==='st'&&ANP.sess?ANP.sess.pos():null;
  if(only==='live')anPaintLive();else anPaint();
  if(was!=null){clearTimeout(AN.rt);AN.rt=setTimeout(()=>{if(AN.on&&ANP.id==='st'&&ANP.sess)anPlay('st',was,true);},180);}
  else if(ANP.paused&&ANP.paused.id==='st')ANP.paused=null;
  anKeep();
}

/* ── the Studio's parts ── */
function anBarH(){
  const b=(k,l,t,dis,id)=>`<button type="button" class="cst-b"${id?` id="${id}"`:''} data-an="${k}"${t?` title="${esc(t)}"`:''}${dis?' disabled':''}>${l}</button>`;
  return `<div class="cst-bar"><h2 class="cst-h">Anthem Studio</h2>${stuSwitch('anthem')}
  <div class="cst-g">${b('undo','↶ Undo','Undo (Ctrl+Z)',!AN.hist.length)}${b('redo','↷ Redo','Redo (Ctrl+Y)',!AN.fut.length)}</div><div class="cst-g">${b('hall','Hall of Anthems','Every anthem of '+REG.name+', to hear and to stand for')}</div><span class="cst-sp"></span>
  <div class="cst-g">${b('discard','Discard','Back to where this composition started',!anDirty())}<button type="button" class="cst-b" id="an-close" data-an="close" aria-label="Close the Anthem Studio">✕</button></div></div>`;
}
/* what the Academy started with, as the edict's answer asked, while the nation has no anthem and no draft */
function anPickSay(n){
  const P=AN_PICK[anPickOf(n)];if(!P||anDrafts(n).length)return '';
  return `The Academy has started on a ${esc(AN_NM[P.st].toLowerCase())} anthem, as ${esc(fill(P.by,n))} asked. Change the style or anything else as you like. `;
}
/* the official anthem: the flag, its title, the stamp, and a player */
function anOffH(n){
  const a=anOf(n),c=a&&anClean(a),fl=`<span class="an-of-f">${flagSVG(n.flag,'')}</span>`;
  if(!c)return `<section class="an-of an-of-none" aria-label="Official anthem">${fl}<div class="an-of-t"><p class="an-ey">Official anthem</p><h3 class="an-of-h">${esc(n.name)} has no anthem yet</h3>
    <p class="hint">${anPickSay(n)}Compose one below: choose a style, an atmosphere and the instruments, listen as often as you like, and adopt it when it sounds like ${esc(n.name)}. Nothing is saved until you press Save draft or Adopt anthem.</p></div></section>`;
  const ar=anArr(c),tot=ar?ar.sec:c.du,p=ANP.paused&&ANP.paused.id==='of'?ANP.paused.pos:0,old=c.v>AN_VER;
  return `<section class="an-of" aria-label="Official anthem">${fl}<div class="an-of-t"><p class="an-ey">Official anthem${a.at?` · <span class="an-mono">adopted ${esc(fmtDate(a.at))}</span>`:''}</p>
    <h3 class="an-of-h">${esc(c.nm||'Untitled anthem')}</h3><p class="an-meta">${esc([AN_NM[c.st],AN_NM[c.mo],anKeyName(c.k,c.sc),c.ts,c.bpm+' BPM'].filter(Boolean).join(' · '))}</p></div>
    <span class="an-stamp" aria-label="Adopted">Adopted</span>
    <div class="an-of-p"><button type="button" class="an-pb" data-anp="of" data-anp-l="${esc(c.nm||'the anthem')}" aria-pressed="false"${old?' disabled':''}>${AN_I.play}${AN_I.pause}</button>
      ${ar?anWave(ar,'of',64):`<div class="an-prog" data-anp-w="of" style="--anp:0"><i></i></div>`}<span class="an-time an-mono" data-anp-t="of">${anClock(p)} / ${anClock(tot)}</span>
      <div class="an-menu-w"><button type="button" class="cst-b an-more" data-an="menu" aria-haspopup="true" aria-expanded="${AN.menu}" aria-label="More for the official anthem">${AN_I.more}</button>
      ${AN.menu?`<div class="an-menu" role="menu"><button type="button" role="menuitem" data-an="edit-of">Open it here to change it</button><button type="button" role="menuitem" data-an="page">See it on the nation page</button><button type="button" role="menuitem" class="an-warn" data-an="retire">Retire the anthem…</button></div>`:''}</div></div>
    ${AN.ask==='retire'?`<div class="an-ask" role="alert"><p>Retire “${esc(c.nm||'the anthem')}”? ${esc(n.name)} will have no official anthem until you adopt another. Its recipe is not kept unless it is also a draft.</p><div class="row"><button type="button" class="btn small" data-an="retire-yes">Retire it</button><button type="button" class="btn ghost small" data-an="ask-no">Keep it</button></div></div>`:''}</section>`;
}
function anSeg(f,opts,cur,club,label,groups){
  /* with groups, the options in the groups' order, each group's name before its first */
  const mem=anClub(),G=groups?new Map(groups.map(([l,v])=>[v[0],l])):null,L=groups?groups.flatMap(g=>g[1]).filter(v=>opts.includes(v)):opts;
  return `<div class="cst-row an-f"><span class="cst-lab">${label}</span><div class="an-seg" role="radiogroup" aria-label="${esc(label)}">${L.map(v=>{const c=club&&club.includes(v),on=cur===v,cv=f==='st'?anCvWhy(v):'';
    return `${G&&G.has(v)?`<span class="an-seg-g" aria-hidden="true">${esc(G.get(v))}</span>`:''}<button type="button" class="an-opt${on?' on':''}${c&&!mem||cv?' lk':''}" role="radio" aria-checked="${on}" data-an="set" data-f="${f}" data-v="${v}"${f==='st'?` title="${esc(AN_STY_SUB[v]+(cv?'. '+cv+'.':''))}"`:''}>${esc(f==='du'?v+' s':AN_NM[v])}${anIsNew(v)?'<span class="an-new">New</span>':''}${c?`<span class="an-cl" title="Chancery Club">${mem?'Club':CZ_LOCK}</span>`:''}${cv?`<span class="an-cl an-cv" title="${esc(cv)}">${CZ_LOCK}</span>`:''}</button>`;}).join('')}</div></div>`;
}
/* the band the style suggests, while the instruments are not it already */
function anBandH(d){
  const b=anBandOf(d.st,anClub());if(!b.length||(b.length===d.ins.length&&b.every(i=>d.ins.includes(i))))return '';
  return `<p class="an-band" id="an-band"><span>Suggested for ${esc(AN_NM[d.st])}: ${esc(list(b.map(i=>AN_NM[i])))}</span><button type="button" class="btn ghost small" data-an="band">Use these</button></p>`;
}
function anSetH(d){
  const keys=AN_KEYN.map((k,i)=>`<option value="${i}"${d.k===i?' selected':''}>${esc((d.sc==='minor'?AN_KEYM:AN_KEYN)[i])}</option>`).join('');
  return `<section class="an-card an-set" aria-labelledby="an-set-h"><h3 class="an-h" id="an-set-h">Composition settings</h3>
    <label class="cst-row an-f"><span class="cst-lab">Anthem title<span class="an-mono" id="an-nm-c">${(d.nm||'').length}/${AN_TL}</span></span><input type="text" class="an-in" data-an-in="nm" maxlength="${AN_TL}" value="${esc(d.nm||'')}" placeholder="${esc(anTitleIdea(S.nation,d.s))}" autocomplete="off"></label>
    ${anSeg('st',AN_STY.filter(s=>anStyShown(s,d.st)),d.st,AN_STY_C,'Musical style',AN_STY_G)}<p class="hint an-sub" id="an-st-sub">${esc(AN_STY_SUB[d.st])}</p>${anBandH(d)}
    ${anSeg('mo',AN_MOOD,d.mo,null,'Atmosphere')}
    <div class="an-two"><label class="cst-row an-f"><span class="cst-lab">Key</span><select class="an-in" data-an-in="k" aria-label="Key">${keys}</select></label>
      <div class="cst-row an-f"><span class="cst-lab">Scale</span><div class="an-seg" role="radiogroup" aria-label="Scale">${['major','minor'].map(v=>`<button type="button" class="an-opt${d.sc===v?' on':''}" role="radio" aria-checked="${d.sc===v}" data-an="set" data-f="sc" data-v="${v}">${v==='major'?'Major':'Minor'}</button>`).join('')}</div></div></div>
    <div class="cst-row an-f"><span class="cst-lab"><span>Time signature${anIsNew('ts')?'<span class="an-new">New</span>':''}</span></span><div class="an-seg" role="radiogroup" aria-label="Time signature">${['',...AN_TS].map(v=>{const on=(d.ts||'')===v,own=v?'':anOwnMetre(d.st);
      return `<button type="button" class="an-opt${on?' on':''}" role="radio" aria-checked="${on}" data-an="set" data-f="ts" data-v="${v}" title="${esc(AN_TS_SUB[v])}">${v?esc(v):'The style’s own'+(own?' · '+own:'')}</button>`;}).join('')}</div></div>
    <label class="cst-row an-f"><span class="cst-lab">Tempo<b id="an-bpm-o" class="an-mono">${d.bpm} BPM · ${anTempoWord(d.bpm)}</b></span><input type="range" class="an-rng" data-an-in="bpm" min="60" max="160" step="1" value="${d.bpm}" aria-valuetext="${d.bpm} beats a minute"></label>
    ${anSeg('du',AN_DUR,d.du,AN_DUR_C,'Duration')}
  </section>`;
}
function anInsH(d){
  const mem=anClub(),mel=d.ins.filter(i=>!AN_PERC.includes(i));
  const it=i=>{const on=d.ins.includes(i),c=AN_INS_C.includes(i),last=on&&!AN_PERC.includes(i)&&mel.length===1;
    return `<label class="an-it${on?' on':''}${c&&!mem?' lk':''}"><input type="checkbox" data-an-ins="${i}"${on?' checked':''}${last?' aria-describedby="an-ins-one"':''}>${anIco(i)}<span class="an-it-t"><b>${esc(AN_NM[i])}${anIsNew(i)?'<span class="an-new">New</span>':''}</b><span>${esc(AN_INS_SUB[i])}</span></span>${c?`<span class="an-cl" title="Chancery Club">${mem?'Club':CZ_LOCK}</span>`:''}</label>`;};
  return `<section class="an-card an-ins" aria-labelledby="an-ins-h"><h3 class="an-h" id="an-ins-h">Instruments <span class="an-mono an-cnt">${d.ins.length} of ${AN_INS.length}</span></h3>
    ${AN_FAM.map(([l,L])=>{const k=L.filter(i=>d.ins.includes(i)).length;return `<div class="an-fam" role="group" aria-label="${esc(l)}"><h4 class="an-fam-h">${esc(l)}${k?` <span class="an-mono">${k}</span>`:''}</h4><div class="an-ig">${L.map(it).join('')}</div></div>`;}).join('')}
    <p class="hint" id="an-ins-one">At least one instrument that plays a tune stays on: drums, timpani and the drum kit alone cannot carry an anthem.</p></section>`;
}
/* the sequencer: a lane for each instrument, every note where it falls */
function anLane(a,i){
  const tr=a.tracks[i]||[],W=Math.max(a.bars,Math.ceil(a.endT/a.barT))*AN_BW,H=30,px=a.barT/AN_BW,dr=i==='drums'||i==='kit'||i==='taiko'||i==='claps';
  let lo=127,hi=0;if(!dr)for(const x of tr){if(x[2]<lo)lo=x[2];if(x[2]>hi)hi=x[2];}const span=Math.max(6,hi-lo);
  const DY={49:4,46:5.5,42:7,50:8,45:9,76:10.5,41:12,47:13,39:14,38:16,37:19,36:22,35:24};
  const r=tr.map(x=>{const xx=x[0]/px,w=Math.max(dr?2:2.2,x[1]/px-1.2),y=dr?(DY[x[2]]||14):(H-5)-(x[2]-lo)/span*(H-10)-1.5,o=(.42+.58*Math.max(0,Math.min(1,x[3]))).toFixed(2);
    return `<rect x="${xx.toFixed(1)}" y="${y.toFixed(1)}" width="${(dr?Math.min(w,3):w).toFixed(1)}" height="${dr?3:3.2}" rx="1" opacity="${o}"/>`;}).join('');
  return `<svg class="an-lane" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${r}</svg>`;
}
/* ── the melody, note by note: a player moves its notes up and down, each section's on their own ── */
const AN_PC=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const anPitch=m=>AN_PC[((m%12)+12)%12]+(Math.floor(m/12)-1);
/* the section a tick is in: its name, its measures */
function anSecOf(a,t){
  const b=Math.floor(t/a.barT),S=a.secs||[],first=S.length?S[0].b0:0,last=S.length?S[S.length-1].b1:a.bars;
  if(b<first)return {k:'intro',l:'Intro',b0:0,b1:first};
  for(const s of S)if(b<s.b1)return {k:s.k,l:AN_SEC[s.k]||s.k,b0:s.b0,b1:s.b1};
  return {k:'coda',l:'Coda',b0:last,b1:Math.max(a.bars,Math.ceil(a.endT/a.barT))};
}
const anMelIdx=(a,t)=>(a.mel||[]).findIndex(x=>x[0]===t);
const AN_MH=60;
function anMelLane(a){
  const M=a.mel||[],W=Math.max(a.bars,Math.ceil(a.endT/a.barT))*AN_BW,px=a.barT/AN_BW;
  let lo=127,hi=0;for(const x of M){if(x[2]<lo)lo=x[2];if(x[2]>hi)hi=x[2];}lo-=2;hi+=2;const span=Math.max(10,hi-lo);
  const yOf=m=>(AN_MH-6)-(m-lo)/span*(AN_MH-12)-2;
  const r=M.map((x,i)=>{const xx=x[0]/px,w=Math.max(3,x[1]/px-1.4),on=AN.sel===x[0];
    return `<rect class="${x[3]?'mv':''}${on?' on':''}" data-mi="${i}" x="${xx.toFixed(1)}" y="${yOf(x[2]).toFixed(1)}" width="${w.toFixed(1)}" height="4.4" rx="1.6"/>`;}).join('');
  return `<svg class="an-lane an-mlane" width="${W}" height="${AN_MH}" viewBox="0 0 ${W} ${AN_MH}" aria-hidden="true">${r}</svg>`;
}
/* the note chosen, and what can be done to it */
function anNedH(a){
  const d=AN.d,L=anMv(d&&d.mv),i=AN.sel!=null&&a?anMelIdx(a,AN.sel):-1;
  const all=L.length?`<span class="an-ned-n an-mono">${L.length} ${L.length===1?'note':'notes'} moved</span><button type="button" class="btn ghost small" data-an="nall">Put back every note</button>`:'';
  if(i<0)return `<div class="an-ned" id="an-ned"><p class="hint an-ned-h">Click a note of the melody to choose it, then move it higher or lower (or drag it, or use the arrow keys). The notes of each section move on their own.</p>${all}</div>`;
  const x=a.mel[i],sec=anSecOf(a,x[0]),bar=Math.floor(x[0]/a.barT)+1,mv=x[3]||0,inSec=L.filter(([t])=>t>=sec.b0*a.barT&&t<sec.b1*a.barT).length;
  return `<div class="an-ned on" id="an-ned"><p class="an-ned-t" aria-live="polite"><b>${esc(sec.l)}</b> · measure ${bar} · note ${i+1} of ${a.mel.length}: <span class="an-mono">${anPitch(x[2])}</span>${mv?` <span class="an-ned-m an-mono">${mv>0?'+':'−'}${Math.abs(mv)} ${Math.abs(mv)===1?'step':'steps'}</span>`:''}</p>
    <div class="an-ned-b"><button type="button" class="btn small" data-an="nup"${mv>=AN_MV_STEP?' disabled':''} aria-label="Move the note a step higher">▲ Higher</button><button type="button" class="btn small" data-an="ndn"${mv<=-AN_MV_STEP?' disabled':''} aria-label="Move the note a step lower">▼ Lower</button>
    <button type="button" class="btn ghost small" data-an="nput"${mv?'':' disabled'}>Put it back</button>
    <button type="button" class="btn ghost small" data-an="nsec"${inSec?'':' disabled'}>Put back the ${esc(sec.l)}’s notes${inSec?' ('+inSec+')':''}</button></div>${all}</div>`;
}
/* a note's move set to dv steps (0: put back) */
function anMvSet(t,dv,join){
  const m=new Map(anMv(AN.d.mv));if(!m.has(t)&&dv&&m.size>=AN_MV_MAX){toast(`At most ${AN_MV_MAX} notes can be moved.`);return false;}
  dv=Math.max(-AN_MV_STEP,Math.min(AN_MV_STEP,dv|0));if((m.get(t)||0)===dv)return false;
  anDo('Move a note',x=>{const q=new Map(anMv(x.mv));if(dv)q.set(t,dv);else q.delete(t);const L=[...q.entries()].sort((p,r)=>p[0]-r[0]);if(L.length)x.mv=L;else delete x.mv;},join);
  return true;
}
/* the note heard alone, when nothing is playing */
function anHear(t){
  try{if(ANP.sess||ANP.busy)return;const E=anE(),c=anClean(AN.d),a=c&&anArr(c);if(!E||!a||!E.note)return;const i=anMelIdx(a,t);if(i<0)return;
    const ctx=anCtx();if(!ctx)return;anVol();E.note(a,a.mel[i][2],ctx,{});}catch(e){}
}
/* the melody lane and the note's bar drawn again, the rest after the change (anChanged) */
function anMelLive(){
  const c=anClean(AN.d),a=c&&anArr(c);if(!a)return;
  const ln=document.querySelector('#an-mel .an-ln');if(ln)ln.innerHTML=anMelLane(a);
  const ed=document.getElementById('an-ned');if(ed){const t=document.createElement('div');t.innerHTML=anNedH(a);ed.replaceWith(t.firstElementChild);}
}
/* choose a note: by its place in the melody */
function anPick(i,hear){
  const c=anClean(AN.d),a=c&&anArr(c);if(!a||!a.mel||!a.mel.length)return;i=Math.max(0,Math.min(a.mel.length-1,i));
  AN.sel=a.mel[i][0];anMelLive();if(hear)anHear(AN.sel);
  const sc=document.getElementById('an-sc'),r=document.querySelector(`#an-mel rect[data-mi="${i}"]`);
  if(sc&&r){const lab=sc.querySelector('.an-lab'),lw=lab?lab.offsetWidth:110,x=+r.getAttribute('x');if(x<sc.scrollLeft||x>sc.scrollLeft+sc.clientWidth-lw-30)sc.scrollLeft=Math.max(0,x-(sc.clientWidth-lw)*.3);}
}
/* move the chosen note by k steps */
function anNudge(k){
  const c=anClean(AN.d),a=c&&anArr(c);if(!a||AN.sel==null)return;const i=anMelIdx(a,AN.sel);if(i<0)return;
  if(anMvSet(AN.sel,(a.mel[i][3]||0)+k)){anChanged();anHear(AN.sel);}
}
/* the melody lane by pointer: a tap chooses the note under it, a drag up or down moves it, one step every AN_DRAG px */
const AN_DRAG=7;let AN_PD=null;
document.addEventListener('pointerdown',e=>{
  if(!AN.on||e.button>0)return;const ln=e.target.closest&&e.target.closest('#an-mel .an-ln');if(!ln)return;
  const c=anClean(AN.d),a=c&&anArr(c);if(!a||!a.mel||!a.mel.length)return;
  const r=ln.getBoundingClientRect(),tk=(e.clientX-r.left)/AN_BW*a.barT;
  let i=a.mel.findIndex(x=>tk>=x[0]&&tk<x[0]+x[1]);if(i<0){let bd=1e9;a.mel.forEach((x,j)=>{const dd=Math.abs(x[0]+x[1]/2-tk);if(dd<bd){bd=dd;i=j;}});}
  AN.sel=a.mel[i][0];AN_PD={id:e.pointerId,y:e.clientY,t:AN.sel,m0:a.mel[i][3]||0,k:0,moved:false};
  try{ln.setPointerCapture(e.pointerId);}catch(err){}
  anMelLive();anHear(AN.sel);const m=document.getElementById('an-mel');if(m)m.focus({preventScroll:true});
});
document.addEventListener('pointermove',e=>{
  const P=AN_PD;if(!P||P.id!==e.pointerId||!AN.on)return;const k=Math.round((P.y-e.clientY)/AN_DRAG);if(k===P.k)return;
  e.preventDefault();P.k=k;if(anMvSet(P.t,P.m0+k,P.moved)){P.moved=true;anMelLive();anHear(P.t);}
});
const anPdEnd=e=>{const P=AN_PD;if(!P||P.id!==e.pointerId)return;AN_PD=null;if(P.moved&&AN.on)anChanged();};
document.addEventListener('pointerup',anPdEnd);document.addEventListener('pointercancel',anPdEnd);
function anSeqH(d){
  const E=anE(),c=anClean(d),a=c&&anArr(c);
  const tools=`<div class="an-tools"><button type="button" class="btn an-play" id="an-play" data-an="play"${a?'':' disabled'}>${ANP.id==='st'&&(ANP.sess||ANP.busy)?AN_I.stop+'<span>Stop</span>':AN_I.play+'<span>Preview</span>'}</button>
    <span class="an-time an-mono" data-anp-t="st">${anClock(ANP.paused&&ANP.paused.id==='st'?ANP.paused.pos:0)} / ${anClock(a?a.sec:d.du)}</span><span class="cst-sp"></span>
    <button type="button" class="btn ghost small" data-an="seed" title="A new tune with the same settings">${AN_I.dice}<span>Randomise</span></button>
    <button type="button" class="btn ghost small${AN.four?' on':''}" data-an="four" aria-pressed="${!!AN.four}" title="Four new tunes with these settings, side by side"${a?'':' disabled'}>${AN_I.four}<span>Show me four</span></button>
    <button type="button" class="btn ghost small" data-an="rall" title="New settings and a new tune">${AN_I.all}<span>Randomise all</span></button>
    <button type="button" class="btn ghost small" data-an="reset" title="The settings back to where a new anthem starts">${AN_I.reset}<span>Reset settings</span></button></div>`;
  if(!E||!a)return `<section class="an-card an-seq" aria-labelledby="an-seq-h"><h3 class="an-h" id="an-seq-h">Composition and arrangement</h3>${tools}
    <div class="an-wait">${AN.err==='load'?`<p>The orchestra could not be fetched. <button type="button" class="btn small" data-an="reload">Try again</button></p>`:`<p>${AN.ld||!E?'Tuning the orchestra…':'This composition cannot be played.'}</p>`}</div></section>`;
  const B=Math.max(a.bars,Math.ceil(a.endT/a.barT)),first=a.secs.length?a.secs[0].b0:0,lastE=a.secs.length?a.secs[a.secs.length-1].b1:a.bars;
  const parts=[];if(first>0)parts.push(['Intro',0,first]);for(const s of a.secs)parts.push([AN_SEC[s.k]||s.k,s.b0,s.b1]);if(B>lastE){/* the held last chord: the coda's, or a coda of its own */const L=parts[parts.length-1];if(L&&L[0]===AN_SEC.coda)L[2]=B;else parts.push([AN_SEC.coda,lastE,B]);}
  const MVs=anMv(d.mv),mvIn=(b0,b1)=>MVs.filter(([t])=>t>=b0*a.barT&&t<b1*a.barT).length;
  const rul=`<div class="an-ruler"><div class="an-parts">${parts.map(([l,b0,b1])=>{const k=mvIn(b0,b1);return `<span style="left:${b0*AN_BW}px;width:${(b1-b0)*AN_BW-2}px">${esc(l)}${k?`<i class="an-pmv" title="${k} ${k===1?'note':'notes'} moved">${k}</i>`:''}</span>`;}).join('')}</div><div class="an-nums">${Array.from({length:B},(_,i)=>`<span style="left:${i*AN_BW}px">${i+1}</span>`).join('')}</div></div>`;
  const melRow=a.mel&&a.mel.length?`<div class="an-tr an-mel" id="an-mel" data-i="mel" tabindex="0" role="group" aria-label="The melody, ${a.mel.length} notes: left and right choose a note, up and down move it" aria-describedby="an-ned"><span class="an-lab">${AN_I.note}<span><b>Melody</b><small>${esc(AN_NM[a.lead]||'')} · move the notes</small></span></span><div class="an-ln">${anMelLane(a)}</div></div>`:'';
  const rows=melRow+AN_INS.filter(i=>a.tracks[i]).map(i=>`<div class="an-tr" data-i="${i}"><span class="an-lab">${anIco(i,'an-ic an-ic-s')}<span><b>${esc(AN_NM[i])}</b><small>${esc(AN_ROLE[a.roles[i]]||'')}</small></span></span><div class="an-ln">${anLane(a,i)}</div></div>`).join('');
  return `<section class="an-card an-seq" aria-labelledby="an-seq-h"><h3 class="an-h" id="an-seq-h">Composition and arrangement <span class="an-mono an-cnt" id="an-meas">${B} measures · ${anMetreOf(a)}</span></h3>${tools}${anFourH(d)}
    ${anWave(a,'st',96)}
    <div class="an-sc" id="an-sc" tabindex="0" aria-label="The arrangement, measure by measure: click a measure to play from there"><div class="an-grid" style="--bars:${B};--bw:${AN_BW}px">
      <div class="an-hd"><span class="an-lab an-lab-h">Measure</span>${rul}</div>${rows}
      <div class="an-ov" aria-hidden="true"><div class="an-bh" id="an-bh" hidden></div><div class="an-ph" id="an-ph"></div></div></div></div>
    ${anNedH(a)}
    <p class="hint an-legend">The Melody lane is the tune: choose a note to move it. Each other lane is one instrument; each mark is a note it plays, higher marks higher notes. While it plays, the lit names are the instruments sounding.</p></section>`;
}
/* the playhead, the measure and the instruments sounding at a second */
function anSeqAt(pos,still){
  const E=anE(),c=AN.d&&anClean(AN.d),a=c&&anArr(c);if(!E||!a)return;
  const t=E.tickAt(a,pos),x=t/a.barT*AN_BW,bar=Math.floor(t/a.barT);
  const ph=document.getElementById('an-ph');if(ph)ph.style.transform=`translateX(${x.toFixed(1)}px)`;
  const bh=document.getElementById('an-bh');
  if(bh){const show=!still||pos>0;if(bar!==ANP.bar||bh.hidden===show){ANP.bar=bar;bh.hidden=!show;bh.style.transform=`translateX(${bar*AN_BW}px)`;}}
  const snd=still?'':E.soundingAt(a,t).join(',');
  if(snd!==ANP.snd){ANP.snd=snd;const on=new Set(snd.split(','));for(const r of document.querySelectorAll('#an-sc .an-tr'))r.classList.toggle('snd',on.has(r.dataset.i));}
  if(!still){const sc=document.getElementById('an-sc'),lw=sc&&sc.querySelector('.an-lab')?sc.querySelector('.an-lab').offsetWidth:110;
    if(sc){const w=sc.clientWidth-lw;if(x<sc.scrollLeft||x>sc.scrollLeft+w-30)sc.scrollLeft=Math.max(0,x-w*.2);}}
}
function anLyH(d){
  const l=d.ly||'';
  return `<section class="an-card an-ly" aria-labelledby="an-ly-h"><h3 class="an-h" id="an-ly-h">Lyrics <span class="hint">optional</span></h3>
    <textarea class="an-in an-lyt" data-an-in="ly" rows="7" maxlength="${AN_LY}" placeholder="Words for your anthem, verse by verse. Visitors read them on your nation page." aria-describedby="an-ly-c">${esc(l)}</textarea>
    <p class="an-ly-f"><span class="hint">The choir sings without words; the lyrics are shown beside the music.</span><span class="an-mono" id="an-ly-c">${l.length.toLocaleString('en-GB')} / ${AN_LY.toLocaleString('en-GB')}</span></p></section>`;
}
function anDraftsH(n){
  const L=anDrafts(n),cap=anDraftCap();
  const li=L.map((x,i)=>`<li class="an-dr${AN.slot===i?' on':''}"><button type="button" class="an-pb an-pb-s" data-anp="d${i}" data-anp-l="${esc(x.nm||'draft '+(i+1))}" aria-pressed="false">${AN_I.play}${AN_I.pause}</button>
    <span class="an-dr-t"><b>${esc(x.nm||'Untitled draft')}</b><span class="hint">${esc([AN_NM[x.st],AN_NM[x.mo],anKeyName(x.k,x.sc),x.ts,x.du+' s'].filter(Boolean).join(' · '))}${x.t?' · saved '+esc(fmtDate(x.t)):''}</span></span>
    <span class="an-dr-a">${AN.slot===i?'<span class="pill">Open here</span>':`<button type="button" class="btn ghost small" data-an="load" data-i="${i}">Open</button>`}
    ${AN.ask==='over'&&AN.slot!==i?`<button type="button" class="btn small" data-an="over" data-i="${i}">Save over this one</button>`:''}
    ${AN.ask==='del'+i?`<button type="button" class="btn small an-warn" data-an="del-yes" data-i="${i}">Delete it</button><button type="button" class="btn ghost small" data-an="ask-no">Keep</button>`:`<button type="button" class="cst-b" data-an="del" data-i="${i}" aria-label="Delete the draft ${esc(x.nm||String(i+1))}">✕</button>`}</span></li>`).join('');
  return `<section class="an-card an-drs" aria-labelledby="an-dr-h"><h3 class="an-h" id="an-dr-h">Saved drafts <span class="an-mono an-cnt">${L.length} / ${cap}</span></h3>
    ${L.length?`<ul class="an-drl">${li}</ul>`:`<p class="hint">None yet. Save draft keeps the composition on this screen in your nation’s record, to come back to on any device.</p>`}
    ${AN.ask==='over'?`<p class="hint an-ask-l" role="alert">Your ${cap===1?'draft':cap+' drafts'} ${cap===1?'is':'are'} all in use: save over one, or delete one first.${anClub()?'':' Members of the Chancery Club keep five.'}</p>`:''}
    ${L.length>cap?`<p class="hint">${L.length-cap} of these ${L.length-cap===1?'was':'were'} saved in the Chancery Club: kept and playable, but no new draft until fewer than ${cap} remain.</p>`:''}</section>`;
}
function anClubH(){
  const mem=anClub();
  return `<aside class="an-club${mem?' mem':''}" aria-label="Chancery Club"><p class="an-club-h">${mem?'Chancery Club: all of it is yours':'Chancery Club'}</p>
    <p>${mem?'The cathedral chorale, the grand fanfare and the court waltz; timpani, French horns, carillon bells, a glockenspiel, a synth pad, an electric piano, bagpipes and an accordion; anthems of 60, 75 and 90 seconds; and five drafts.':'Members also compose in three more styles (cathedral chorale, grand fanfare, court waltz), with eight more instruments (timpani, French horns, carillon bells, glockenspiel, synth pad, electric piano, bagpipes, accordion), at 60, 75 and 90 seconds, and keep five drafts. You can listen to all of it here first.'}</p>
    <p class="hint">An anthem adopted in the Club stays yours, and keeps playing to everyone, whether or not you stay a member.</p>
    ${mem?'':'<button type="button" class="btn ghost small an-club-b" data-an="club">See the Chancery Club</button>'}</aside>`;
}
function anFootH(n,d){
  const c=anWork(d),a=anOf(n),same=!!(c&&a&&anMusic(c)===anMusic(anClean(a))&&c.nm===(a.nm||'')&&(c.ly||'')===(n.anthL||'')),bits=anClubBits(c),blk=bits.length&&!anClub();
  const keepOld=blk&&a&&anMusic(c)===anMusic(anClean(a)),cvw=c?anCvWhy(c.st,n):'',cvb=!!cvw&&!(a&&anMusic(c)===anMusic(anClean(a)));
  const say=!c?'This composition cannot be saved.':same?'This is your adopted anthem, exactly as it is saved.':cvb?`${cvw}: listen as often as you like; to keep it, choose another style.`:blk&&!keepOld?`Uses the Chancery Club’s ${list(bits)}: listen as often as you like; to keep it, join the Club or change ${bits.length===1?'it':'them'}.`
    :anDirty()?'Not saved: listening and changing settings save nothing.':AN.slot>=0?'Saved as a draft.':'Nothing here is saved until you press a button.';
  return `<div class="an-foot"><button type="button" class="an-pb an-pb-s an-foot-pb" data-anp="st" data-anp-l="the composition"${c?'':' disabled'}>${AN_I.play}${AN_I.pause}</button><p class="an-say${blk&&!keepOld||cvb?' an-say-c':''}" role="status">${esc(say)}</p>
    <button type="button" class="btn ghost" data-an="draft"${!c||blk&&!keepOld||cvb?' disabled':''}>${AN.slot>=0?'Save draft':'Save as draft'}</button>
    <button type="button" class="btn an-adopt" data-an="adopt"${!c||same||blk&&!keepOld||cvb?' disabled':''}>Adopt anthem</button></div>`;
}
/* ── the third edition's cards: the mixer, the order of the parts, who plays when, Show me four ── */
/* the style's own time signature, and the one an arrangement is in */
function anOwnMetre(st){try{const E=anE(),S0=E&&E._ST&&E._ST[st];return S0?(S0.bpb===3?'3/4':S0.sub===3?'12/8':'4/4'):'';}catch(e){return '';}}
const anMetreOf=a=>a.ts||(a.bpb===3?'3/4':a.sub===3?'12/8':'4/4');
const anNewH=k=>anIsNew(k)?'<span class="an-new">New</span>':'';
/* the mixer: each instrument's level (per cent) and place (-100 left to 100 right); the orchestra's own when it is not set.
   Solo (AN.solo) is the Studio's alone: heard while listening, never saved */
const anMixDef=i=>{const E=anE(),m=E&&E.MIX&&E.MIX[i];return [100,m?Math.round(m[1]*100):0];};
const anMixAt=(d,i)=>(d.mx&&d.mx[i])||anMixDef(i);
const anPanWord=p=>p===0?'Centre':p<0?`Left ${-p}`:`Right ${p}`;
function anMxSet(x,i,v){const def=anMixDef(i);if(v[0]===def[0]&&v[1]===def[1]){if(x.mx)delete x.mx[i];}else{x.mx=Object.assign({},x.mx||{});x.mx[i]=[v[0],v[1]];}}
function anMixH(d){
  const E=anE(),head=`<h3 class="an-h" id="an-mx-h">Mixer${anNewH('mix')}${d.mx||AN.solo?'<button type="button" class="btn ghost small an-h-b" data-an="mx-reset">Reset the mix</button>':''}</h3>`;
  if(!E)return `<section class="an-card an-mx" aria-labelledby="an-mx-h">${head}<p class="hint">Tuning the orchestra…</p></section>`;
  const rows=d.ins.map(i=>{const [lv,pn]=anMixAt(d,i),mute=lv===0,solo=AN.solo===i,nm=esc(AN_NM[i]);
    return `<div class="an-mx-r${mute?' mute':''}${AN.solo&&!solo?' dim':''}"><span class="an-mx-n">${anIco(i,'an-ic an-ic-s')}<b>${nm}</b></span>
      <span class="an-mx-ms"><button type="button" class="an-mx-b${mute?' on':''}" data-an="mute" data-v="${i}" aria-pressed="${mute}" aria-label="Mute the ${nm}" title="Mute">M</button><button type="button" class="an-mx-b an-mx-so${solo?' on':''}" data-an="solo" data-v="${i}" aria-pressed="${solo}" aria-label="Hear the ${nm} alone" title="Solo: hear it alone while you listen (not saved)">S</button></span>
      <span class="an-mx-s"><input type="range" class="an-rng" data-an-mx="lv" data-v="${i}" min="0" max="${AN_MX_LV}" step="5" value="${lv}" aria-label="Level of the ${nm}" aria-valuetext="${lv} per cent"><span class="an-mono" id="an-mxl-${i}">${lv}%</span></span>
      <span class="an-mx-s an-mx-p"><input type="range" class="an-rng" data-an-mx="pn" data-v="${i}" min="-100" max="100" step="5" value="${pn}" aria-label="Place of the ${nm}, left to right" aria-valuetext="${anPanWord(pn)}"><span class="an-mono" id="an-mxp-${i}">${anPanWord(pn)}</span></span></div>`;}).join('');
  return `<section class="an-card an-mx" aria-labelledby="an-mx-h">${head}<p class="hint an-sub">How loud each instrument is and where it stands, left to right. M mutes one; S lets you hear one alone while you listen, and is not saved.</p><div class="an-mx-hd" aria-hidden="true"><span>Level</span><span>Place, left to right</span></div><div class="an-mx-l">${rows}</div></section>`;
}
/* the mix changed: heard at once if it plays (nothing is composed again), the foot and the bar told */
function anMixLive(){
  const E=anE();if(E&&ANP.id==='st'&&ANP.sess)try{E.mix(AN.d.mx||null,AN.solo||null);}catch(e){}
  const el=document.getElementById('an-st');if(!el)return;
  const f=el.querySelector('.an-foot');if(f){const t=document.createElement('div');t.innerHTML=anFootH(S.nation,AN.d);f.replaceWith(t.firstElementChild);}
  const bar=document.getElementById('an-bar');if(bar)bar.innerHTML=anBarH();anMark();anKeep();
}
/* the order of the parts after the intro (fm): the player's own, else the composer's for this length (a.form). The length
   holds a.q parts: more are left out (shown, dashed), fewer make a shorter anthem */
const anFmList=d=>{if(d.fm&&d.fm.length)return d.fm.slice();const c=anClean(d),ar=c&&anArr(c);return ar&&ar.form?ar.form.slice():[];};
function anFormH(d){
  const c=anClean(d),ar=c&&anArr(c),head=`<h3 class="an-h" id="an-fm-h">Order of the parts${anNewH('form')}${d.fm?'<button type="button" class="btn ghost small an-h-b" data-an="fm-reset">The composer’s order</button>':''}</h3>`;
  if(!ar)return `<section class="an-card an-fm" aria-labelledby="an-fm-h">${head}<p class="hint">Tuning the orchestra…</p></section>`;
  const L=d.fm||ar.form||[],q=ar.q||L.length,over=Math.max(0,L.length-q),fix=l=>`<li class="an-fm-c an-fm-fix"><span class="an-fm-k">${esc(l)}</span></li>`;
  const chips=L.map((k,j)=>{const nm=esc(AN_SEC[k]);return `<li class="an-fm-c${j>=q?' over':''}" data-fj="${j}" draggable="true"><span class="an-fm-k">${nm}</span><span class="an-fm-a">
    <button type="button" class="cst-b" data-an="fm-l" data-i="${j}"${j?'':' disabled'} aria-label="Move the ${nm} (part ${j+1}) earlier">‹</button><button type="button" class="cst-b" data-an="fm-r" data-i="${j}"${j<L.length-1?'':' disabled'} aria-label="Move the ${nm} (part ${j+1}) later">›</button><button type="button" class="cst-b" data-an="fm-x" data-i="${j}"${L.length>1?'':' disabled'} aria-label="Leave out the ${nm} (part ${j+1})">✕</button></span></li>`;}).join('');
  const full=L.length>=AN_FM_MAX,add=AN_FM.map(k=>`<button type="button" class="btn ghost small" data-an="fm-add" data-v="${k}"${full?' disabled':''}>+ ${esc(AN_SEC[k])}</button>`).join('');
  const quick=(L.includes('B')&&L.some(k=>k!=='B')?'<button type="button" class="btn ghost small" data-an="fm-nob">Leave out the bridge</button>':'')+`<button type="button" class="btn ghost small" data-an="fm-c2"${full?' disabled':''}>The refrain once more</button>`;
  const say=`${d.du} seconds hold ${q} ${q===1?'part':'parts'} after the intro.`+(over?` The last ${over===1?'part is':over+' parts are'} left out: choose a longer anthem to hear ${over===1?'it':'them'}.`:L.length<q?` This order has ${L.length}, so the anthem is shorter.`:'');
  return `<section class="an-card an-fm" aria-labelledby="an-fm-h">${head}<p class="hint an-sub">${d.fm?'Your own order: drag a part, or move it with the arrows.':'The composer’s order for this length. Drag a part, or move it with the arrows, to make the order your own.'}</p>
    <ol class="an-fm-l" aria-label="The parts in the order they are played">${ar.intro?fix('Intro'):''}${chips}${ar.coda?fix('Coda'):''}</ol>
    <div class="an-fm-add">${add}</div><div class="an-fm-add">${quick}</div><p class="hint an-fm-say" role="status">${esc(say)}</p></section>`;
}
/* who plays when (sx): for each part, the instruments that sit it out */
function anSitsH(d){
  const c=anClean(d),ar=c&&anArr(c),head=`<h3 class="an-h" id="an-sx-h">Who plays when${anNewH('sits')}${d.sx?'<button type="button" class="btn ghost small an-h-b" data-an="sx-reset">Everyone everywhere</button>':''}</h3>`;
  if(!ar)return `<section class="an-card an-sx" aria-labelledby="an-sx-h">${head}<p class="hint">Tuning the orchestra…</p></section>`;
  const ks=AN_SX.filter(k=>(ar.secs||[]).some(x=>x.k===k)),off=(i,k)=>!!(d.sx&&d.sx[k]&&d.sx[k].includes(i));
  const rows=d.ins.map(i=>`<tr><th scope="row">${anIco(i,'an-ic an-ic-s')}<span>${esc(AN_NM[i])}</span></th>${ks.map(k=>{const o=off(i,k);
    return `<td><button type="button" class="an-sx-c${o?' off':''}" data-an="sx" data-f="${k}" data-v="${i}" aria-pressed="${!o}" aria-label="The ${esc(AN_NM[i])} in the ${esc(AN_SEC[k])}: ${o?'sits out':'plays'}">${o?'':'●'}</button></td>`;}).join('')}</tr>`).join('');
  const foot=ks.map(k=>{const on=d.ins.filter(i=>!off(i,k));return `<td>${!on.length?'<span class="an-sx-w">Silent</span>':on.every(i=>AN_PERC.includes(i))?'<span class="an-sx-w">Drums only</span>':''}</td>`;}).join('');
  return `<section class="an-card an-sx" aria-labelledby="an-sx-h">${head}<p class="hint an-sub">Every instrument plays in every part unless you let it sit one out: tap its dot. A part with fewer instruments is quieter, and the next one lands harder.</p>
    <div class="an-sx-sc"><table class="an-sx-t"><thead><tr><td></td>${ks.map(k=>`<th scope="col">${esc(AN_SEC[k])}</th>`).join('')}</tr></thead><tbody>${rows}</tbody><tfoot><tr><td></td>${foot}</tr></tfoot></table></div></section>`;
}
/* Show me four: four new tunes with these settings (AN.four, their seeds), side by side; one is kept, the rest forgotten */
function anFourH(d){
  if(!AN.four)return '';const L='ABCD';
  const li=AN.four.map((s0,k)=>{const c=anClean(anCfgOf('f'+k)),ar=c&&anArr(c);
    return `<li class="an-4c"><div class="an-4t"><button type="button" class="an-pb an-pb-s" data-anp="f${k}" data-anp-l="tune ${L[k]}" aria-pressed="false">${AN_I.play}${AN_I.pause}</button><b>Tune ${L[k]}</b><span class="an-time an-mono" data-anp-t="f${k}">0:00 / ${anClock(ar?ar.sec:d.du)}</span></div>
      ${ar?anWave(ar,'f'+k,40):''}<button type="button" class="btn small" data-an="four-use" data-i="${k}">Use tune ${L[k]}</button></li>`;}).join('');
  return `<div class="an-four" id="an-four" role="group" aria-label="Four tunes to choose from"><div class="an-four-h"><b>Four tunes with these settings</b><span class="hint">Listen to each and keep the one you like. Your own tune stays until you do.</span>
    <button type="button" class="btn ghost small" data-an="four-more">${AN_I.dice}<span>Four more</span></button><button type="button" class="cst-b" data-an="four-x" aria-label="Close the four tunes">✕</button></div><ul class="an-4l">${li}</ul></div>`;
}
const anFourStop=()=>{if(/^f\d$/.test(ANP.id)||ANP.paused&&/^f\d$/.test(ANP.paused.id))anStop();};
/* what a control is, to give the focus back to it once the Studio is drawn again */
const anFk=y=>y.id?'#'+y.id:y.dataset.anMx?'x:'+y.dataset.anMx+':'+(y.dataset.v||''):y.dataset.an?'a:'+y.dataset.an+':'+(y.dataset.f||'')+':'+(y.dataset.v||y.dataset.i||''):y.dataset.anIn?'i:'+y.dataset.anIn:y.dataset.anIns?'c:'+y.dataset.anIns:y.dataset.anp?'p:'+y.dataset.anp:y.dataset.anpW?'w:'+y.dataset.anpW:'';
function anPaint(){
  const el=document.getElementById('an-st');if(!el||!AN.on)return;const n=S.nation;if(!n){anStClose();return;}const d=AN.d;if(AN.solo&&!(d.ins||[]).includes(AN.solo))AN.solo='';
  const sc=document.getElementById('an-sc'),left=sc?sc.scrollLeft:0,main=el.querySelector('.an-main'),top=main?main.scrollTop:0;
  const foc=document.activeElement&&el.contains(document.activeElement)?document.activeElement:null,fk=foc?anFk(foc):'';
  el.innerHTML=`<div id="an-bar">${anBarH()}</div><div class="an-main">${anOffH(n)}<div class="an-cols"><div class="an-col">${anSetH(d)}${anInsH(d)}${anClubH()}</div><div class="an-col">${anSeqH(d)}${anFormH(d)}${anSitsH(d)}${anLyH(d)}${anMixH(d)}${anDraftsH(n)}</div></div></div>${anFootH(n,d)}`;
  const sc2=document.getElementById('an-sc');if(sc2)sc2.scrollLeft=left;const m2=el.querySelector('.an-main');if(m2)m2.scrollTop=top;
  if(fk){const x=[...el.querySelectorAll('[id],[data-an],[data-an-in],[data-an-ins],[data-an-mx],[data-anp],[data-anp-seek]')].find(y=>anFk(y)===fk);if(x)x.focus({preventScroll:true});}
  ANP.snd='-';anMark();
}
/* a change made while typing or sliding: the parts that follow it, never the box being typed in */
function anPaintLive(){
  const el=document.getElementById('an-st');if(!el||!AN.on)return;const n=S.nation,d=AN.d;
  const seq=el.querySelector('.an-seq'),sc=document.getElementById('an-sc'),left=sc?sc.scrollLeft:0;
  if(seq){const t=document.createElement('div');t.innerHTML=anSeqH(d);seq.replaceWith(t.firstElementChild);const s2=document.getElementById('an-sc');if(s2)s2.scrollLeft=left;}
  /* the parts the length holds follow the tempo */
  for(const [sel,h] of [['.an-fm',anFormH],['.an-sx',anSitsH]]){const x=el.querySelector(sel);if(x){const t=document.createElement('div');t.innerHTML=h(d);x.replaceWith(t.firstElementChild);}}
  const f=el.querySelector('.an-foot');if(f){const t=document.createElement('div');t.innerHTML=anFootH(n,d);f.replaceWith(t.firstElementChild);}
  const bar=document.getElementById('an-bar');if(bar)bar.innerHTML=anBarH();
  ANP.snd='-';anMark();
}

/* ── what the buttons do ── */
function anRandAll(d,n){
  const mem=anClub(),R=Math.random,pick=a=>a[Math.floor(R()*a.length)];
  const sts=AN_STY.filter(s=>(mem||!AN_STY_C.includes(s))&&!anCvWhy(s,n)),st=pick(sts),s=anRand();
  const pool=AN_INS.filter(i=>mem||!AN_INS_C.includes(i)),mel=pool.filter(i=>!AN_PERC.includes(i));
  const band=!AN_STY_G[0][1].includes(st)?anBandOf(st,mem):[],k=3+Math.floor(R()*3),ins=new Set(band.length?band:[pick(mel)]);while(ins.size<k)ins.add(pick(pool));
  Object.assign(d,{s,st,mo:pick(AN_MOOD),k:Math.floor(R()*12),sc:R()<.62?'major':'minor',bpm:Math.max(60,Math.min(160,AN_BPM[st]+Math.round((R()-.5)*24))),
    du:pick(AN_DUR.filter(x=>mem||!AN_DUR_C.includes(x))),ins:AN_INS.filter(i=>ins.has(i)),nm:anTitleIdea(n,s)});
  /* now and then another time signature; the order and who plays when start again from the composer's */
  if(R()<.15)d.ts=pick(AN_TS);else delete d.ts;delete d.fm;delete d.sx;
}
function anSaveDraft(over){
  const n=S.nation,c=anWork(AN.d);if(!n||!c)return;
  const bits=anClubBits(c),a=anOf(n);if(bits.length&&!anClub()&&!(a&&anMusic(c)===anMusic(anClean(a)))){toast(`This composition uses the Chancery Club’s ${list(bits)}.`);return;}
  {const w=anCvWhy(c.st,n);if(w&&!(a&&anMusic(c)===anMusic(anClean(a)))){toast(w+'.');return;}}
  const L=anDrafts(n).map(x=>clone(x)),cap=anDraftCap();let i=over!=null?over:AN.slot;
  if(!(i>=0&&i<L.length)){if(L.length>=cap){AN.ask='over';anPaint();return;}i=L.length;}
  const x=Object.assign(clone(c),{t:Date.now()});if(!x.ly)delete x.ly;if(!x.nm)x.nm=anTitleIdea(n,x.s);
  L[i]=x;const m=clone(n);m.anthD=L;commit(m);
  if(JSON.stringify(anDrafts(S.nation)[i]||null)!==JSON.stringify(x)){toast('The draft could not be saved here.');return;}
  AN.slot=i;AN.d.nm=x.nm;AN.src=anSig(AN.d);AN.ask='';AN.hist=[];AN.fut=[];sdrDrop('anthem');toast(`Saved as draft ${i+1}: “${x.nm}”.`);anPaint();
}
function anAdopt(){
  const n=S.nation,c=anWork(AN.d);if(!n||!c||OBS)return;
  const a0=anOf(n),bits=anClubBits(c),keep=a0&&anMusic(c)===anMusic(anClean(a0));
  if(bits.length&&!anClub()&&!keep){toast(`This composition uses the Chancery Club’s ${list(bits)}.`);return;}
  {const w=anCvWhy(c.st,n);if(w&&!keep){toast(w+'.');return;}}
  const nm=c.nm||anTitleIdea(n,c.s),ly=c.ly||'';
  const m=clone(n),an={nm,s:c.s,v:c.v,st:c.st,mo:c.mo,k:c.k,sc:c.sc,bpm:c.bpm,du:c.du,ins:c.ins.slice(),at:keep&&a0.at&&nm===a0.nm?a0.at:Date.now()};if(c.mv&&c.mv.length)an.mv=clone(c.mv);for(const k of ['ts','fm','sx','mx'])if(c[k])an[k]=clone(c[k]);
  if(ly.trim())an.ly=1;m.anth=an;if(ly.trim())m.anthL=ly;else delete m.anthL;m.anthem=nm;
  commit(m);if(!S.nation||anMusic(anOf(S.nation))!==anMusic(c)){toast('The anthem could not be adopted here.');return;}
  try{saveSoon();}catch(e){}
  AN.d.nm=nm;AN.src=anSig(AN.d);AN.hist=[];AN.fut=[];sdrDrop('anthem');AN.ask='';
  try{sfx('stamp',0);}catch(e){}toast(`“${nm}” is now the national anthem of ${n.name}.`);anPaint();
}
function anRetire(){
  const n=S.nation;if(!n||!anOf(n))return;const nm=n.anth.nm,m=clone(n);delete m.anth;delete m.anthL;if(m.anthem===nm)delete m.anthem;
  if(ANP.id==='of')anStop();commit(m);AN.ask='';AN.menu=false;toast(`“${nm}” is no longer the national anthem.`);anPaint();
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-an]');
  if(!el){if(AN.menu&&AN.on&&!(e.target.closest&&e.target.closest('.an-menu-w'))){AN.menu=false;anPaint();}return;}
  const a=el.dataset.an,n=S.nation;
  if(a==='hall'){e.preventDefault();e.stopPropagation();anHallOpen();return;}
  if(!n)return;
  if(a==='open'){e.preventDefault();e.stopPropagation();anStOpen(el.dataset.i!=null?+el.dataset.i:undefined);return;}
  if(a==='edict'){e.preventDefault();anLockedSay(n);return;}
  if(!AN.on||el.disabled)return;e.preventDefault();
  const d=AN.d,i=+el.dataset.i;
  switch(a){
    case 'close':anStClose();break;case 'undo':anUndo();break;case 'redo':anRedo();break;
    case 'discard':AN.sel=null;AN.d=anFrom(n,AN.slot);AN.src=anSig(AN.d);AN.hist=[];AN.fut=[];sdrDrop('anthem');anChanged();toast('Back to where this composition started.');break;
    case 'reload':AN.err='';AN.ld=true;anPaint();anLoad().then(()=>{AN.ld=false;if(AN.on)anPaint();},()=>{AN.ld=false;AN.err='load';if(AN.on)anPaint();});break;
    case 'play':if(ANP.id==='st'&&(ANP.sess||ANP.busy))anStop();else anPlay('st');break;
    case 'set':{const f=el.dataset.f,v=el.dataset.v;
      if(f==='st'&&AN_STY.includes(v)&&d.st!==v){anDo('Style: '+AN_NM[v],x=>{x.st=v;x.bpm=AN_BPM[v];});anChanged();}
      else if(f==='mo'&&AN_MOOD.includes(v)&&d.mo!==v){anDo('Atmosphere: '+AN_NM[v],x=>{x.mo=v;});anChanged();}
      else if(f==='sc'&&(v==='major'||v==='minor')&&d.sc!==v){anDo('Scale: '+v,x=>{x.sc=v;});anChanged();}
      else if(f==='du'&&AN_DUR.includes(+v)&&d.du!==+v){anDo('Duration: '+v+' s',x=>{x.du=+v;});anChanged();}
      else if(f==='ts'&&(v===''||AN_TS.includes(v))&&(d.ts||'')!==v){anDo('Time signature: '+(v||'the style’s own'),x=>{if(v)x.ts=v;else delete x.ts;});anChanged();}
      break;}
    case 'four':anFourStop();AN.four=AN.four?null:[anRand(),anRand(),anRand(),anRand()];anPaint();break;
    case 'four-more':anFourStop();AN.four=[anRand(),anRand(),anRand(),anRand()];anPaint();break;
    case 'four-x':anFourStop();AN.four=null;anPaint();break;
    case 'four-use':{const s0=AN.four&&AN.four[i];if(!s0)break;anFourStop();AN.four=null;const L='ABCD'[i];anDo('Tune '+L,x=>{x.s=s0;});anChanged();toast(`Tune ${L} it is: it is on the score now.`);break;}
    case 'mute':{const iv=el.dataset.v;if(!d.ins.includes(iv))break;const cur=anMixAt(d,iv),lv=cur[0]>0?0:(AN.mxPrev[iv]||100);if(cur[0]>0)AN.mxPrev[iv]=cur[0];
      anDo((lv?'Unmute: ':'Mute: ')+AN_NM[iv],x=>anMxSet(x,iv,[lv,cur[1]]));anPaint();anMixLive();break;}
    case 'solo':{const iv=el.dataset.v;if(!d.ins.includes(iv))break;AN.solo=AN.solo===iv?'':iv;anPaint();anMixLive();break;}
    case 'mx-reset':anDo('Reset the mix',x=>{delete x.mx;});AN.solo='';AN.mxPrev={};anPaint();anMixLive();toast('Every instrument is back at its own level and place.');break;
    case 'fm-l':case 'fm-r':case 'fm-x':case 'fm-add':case 'fm-reset':case 'fm-nob':case 'fm-c2':{
      const L=anFmList(d);let lab='Order of the parts',to=-1;
      if(a==='fm-l'||a==='fm-r'){to=a==='fm-l'?i-1:i+1;if(!(i>=0&&i<L.length&&to>=0&&to<L.length))break;[L[i],L[to]]=[L[to],L[i]];}
      else if(a==='fm-x'){if(!(i>=0&&i<L.length)||L.length<2)break;lab='Leave out the '+AN_SEC[L[i]];L.splice(i,1);}
      else if(a==='fm-add'){const v=el.dataset.v;if(!AN_FM.includes(v)||L.length>=AN_FM_MAX)break;lab='Add a '+AN_SEC[v];L.push(v);}
      else if(a==='fm-nob'){const M=L.filter(k=>k!=='B');if(!M.length||M.length===L.length)break;lab='Leave out the bridge';L.length=0;L.push(...M);}
      else if(a==='fm-c2'){if(L.length>=AN_FM_MAX)break;lab='The refrain once more';L.push('C');}
      if(a==='fm-reset')anDo('The composer’s order',x=>{delete x.fm;});else anDo(lab,x=>{x.fm=L;});
      anChanged();if(to>=0)requestAnimationFrame(()=>{const b=document.querySelector(`#an-st [data-an="${a}"][data-i="${to}"]:not([disabled])`)||document.querySelector(`#an-st .an-fm-c[data-fj="${to}"] button:not([disabled])`);if(b)b.focus({preventScroll:true});});
      break;}
    case 'sx':{const k=el.dataset.f,iv=el.dataset.v;if(!AN_SX.includes(k)||!d.ins.includes(iv))break;const was=!!(d.sx&&d.sx[k]&&d.sx[k].includes(iv));
      anDo(`${AN_NM[iv]} ${was?'plays':'sits out'}: ${AN_SEC[k]}`,x=>{const o=Object.assign({},x.sx||{}),L=(o[k]||[]).filter(y=>y!==iv);if(!was)L.push(iv);o[k]=L;x.sx=o;});anChanged();break;}
    case 'sx-reset':anDo('Everyone plays everywhere',x=>{delete x.sx;});anChanged();break;
    case 'band':{const b=anBandOf(d.st,anClub());if(!b.length)break;anDo('Instruments: the '+AN_NM[d.st]+' band',x=>{x.ins=b.slice();});anChanged();toast(`${list(b.map(i=>AN_NM[i]))} now play.`);break;}
    case 'seed':anDo('Randomise',x=>{x.s=anRand();});anChanged();break;
    case 'rall':anDo('Randomise all',x=>anRandAll(x,n));anChanged();break;
    case 'reset':{const f=anFresh(n);anDo('Reset settings',x=>{Object.assign(x,{st:f.st,mo:f.mo,k:f.k,sc:f.sc,bpm:f.bpm,du:f.du,ins:f.ins.slice()});delete x.ts;delete x.fm;delete x.sx;delete x.mx;});AN.solo='';anChanged();toast('Settings back to where a new anthem starts: the tune, title and lyrics are kept.');break;}
    case 'nup':anNudge(1);break;case 'ndn':anNudge(-1);break;
    case 'nput':if(AN.sel!=null&&anMvSet(AN.sel,0)){anChanged();anHear(AN.sel);}break;
    case 'nsec':{const c=anClean(d),a=c&&anArr(c);if(!a||AN.sel==null)break;const sc=anSecOf(a,AN.sel),L=anMv(d.mv),k=L.filter(([t])=>t>=sc.b0*a.barT&&t<sc.b1*a.barT).length;if(!k)break;
      anDo('Put back the '+sc.l+'’s notes',x=>{const q=anMv(x.mv).filter(([t])=>!(t>=sc.b0*a.barT&&t<sc.b1*a.barT));if(q.length)x.mv=q;else delete x.mv;});anChanged();toast(`The ${sc.l}’s ${k===1?'note is':k+' notes are'} back where the composer put ${k===1?'it':'them'}.`);break;}
    case 'nall':{const k=anMv(d.mv).length;if(!k)break;anDo('Put back every note',x=>{delete x.mv;});anChanged();toast(`Every note is back where the composer put it (${k} moved).`);break;}
    case 'draft':anSaveDraft();break;
    case 'over':if(i>=0)anSaveDraft(i);break;
    case 'adopt':anAdopt();break;
    case 'load':if(i>=0&&anDrafts(n)[i]){if(anDirty())anKeep();AN.slot=i;AN.sel=null;AN.d=anFrom(n,i);AN.src=anSig(AN.d);AN.hist=[];AN.fut=[];AN.ask='';if(ANP.id==='st')anStop();anPaint();toast(`Draft ${i+1} is open.`);}break;
    case 'del':AN.ask='del'+i;anPaint();break;
    case 'del-yes':{const L=anDrafts(n).map(x=>clone(x));if(!(i>=0&&i<L.length))break;const gone=L.splice(i,1)[0],m=clone(n);if(L.length)m.anthD=L;else delete m.anthD;
      if(ANP.id==='d'+i||/^d\d$/.test(ANP.id))anStop();commit(m);if(AN.slot===i){AN.slot=-1;AN.src='';}else if(AN.slot>i)AN.slot--;AN.ask='';toast(`Draft “${gone.nm||i+1}” deleted.`);anPaint();break;}
    case 'ask-no':AN.ask='';anPaint();break;
    case 'menu':AN.menu=!AN.menu;anPaint();break;
    case 'edit-of':{AN.menu=false;if(anDirty())anKeep();AN.slot=-1;AN.d=anFrom(n,-1);AN.src=anSig(AN.d);AN.hist=[];AN.fut=[];anPaint();toast('Your adopted anthem is open here: change it and adopt it again.');break;}
    case 'page':AN.menu=false;anStClose();go('nation');setTimeout(()=>{const c=document.getElementById('an-card');if(c)c.scrollIntoView({block:'center',behavior:'smooth'});},120);break;
    case 'retire':AN.menu=false;AN.ask='retire';anPaint();break;
    case 'retire-yes':anRetire();break;
    case 'club':anStClose();go('shop');break;
  }
});
document.addEventListener('change',e=>{
  if(!AN.on)return;const t=e.target;
  if(t.dataset&&t.dataset.anIns){const i=t.dataset.anIns;if(!AN_INS.includes(i))return;const d=AN.d,on=t.checked;
    const next=on?AN_INS.filter(x=>x===i||d.ins.includes(x)):d.ins.filter(x=>x!==i);
    if(!next.some(x=>!AN_PERC.includes(x))){t.checked=true;toast('Keep at least one instrument that plays a tune.');return;}
    anDo(`${on?'Added':'Took out'}: ${AN_NM[i]}`,x=>{x.ins=next;});anChanged();return;}
  if(t.dataset&&t.dataset.anIn==='k'){const k=+t.value;if(k>=0&&k<12&&k!==AN.d.k){anDo('Key: '+anKeyName(k,AN.d.sc),x=>{x.k=k;});anChanged();}}
  /* a mixer slider let go: drawn again (its Reset button) */
  if(t.dataset&&t.dataset.anMx)anPaint();
});
document.addEventListener('input',e=>{
  if(!AN.on)return;const t=e.target;
  /* the mixer: heard as it moves, one step of Undo for a run of it */
  const mk=t.dataset&&t.dataset.anMx;
  if(mk){const iv=t.dataset.v;if(!AN.d.ins.includes(iv))return;const cur=anMixAt(AN.d,iv).slice(),v=Math.round(+t.value)||0;
    if(mk==='lv')cur[0]=Math.max(0,Math.min(AN_MX_LV,v));else cur[1]=Math.max(-100,Math.min(100,v));
    anDo('Mix: '+AN_NM[iv],x=>anMxSet(x,iv,cur),true);
    const o=document.getElementById((mk==='lv'?'an-mxl-':'an-mxp-')+iv);if(o)o.textContent=mk==='lv'?cur[0]+'%':anPanWord(cur[1]);
    t.setAttribute('aria-valuetext',mk==='lv'?cur[0]+' per cent':anPanWord(cur[1]));
    const r=t.closest('.an-mx-r');if(r){r.classList.toggle('mute',cur[0]===0);const b=r.querySelector('[data-an="mute"]');if(b){b.classList.toggle('on',cur[0]===0);b.setAttribute('aria-pressed',String(cur[0]===0));}}
    anMixLive();return;}
  const k=t.dataset&&t.dataset.anIn;if(!k)return;
  if(k==='nm'){const v=String(t.value).slice(0,AN_TL);anDo('Title',x=>{x.nm=v;},true);const c=document.getElementById('an-nm-c');if(c)c.textContent=v.length+'/'+AN_TL;anPaintLive();anKeep();return;}
  if(k==='ly'){const v=String(t.value).slice(0,AN_LY);anDo('Lyrics',x=>{x.ly=v;},true);const c=document.getElementById('an-ly-c');if(c)c.textContent=v.length.toLocaleString('en-GB')+' / '+AN_LY.toLocaleString('en-GB');
    const f=document.querySelector('#an-st .an-foot');if(f){const tt=document.createElement('div');tt.innerHTML=anFootH(S.nation,AN.d);f.replaceWith(tt.firstElementChild);}const bar=document.getElementById('an-bar');if(bar)bar.innerHTML=anBarH();anKeep();return;}
  if(k==='bpm'){const v=Math.max(60,Math.min(160,Math.round(+t.value)||96));if(v===AN.d.bpm)return;anDo('Tempo',x=>{x.bpm=v;},true);
    const o=document.getElementById('an-bpm-o');if(o)o.textContent=v+' BPM · '+anTempoWord(v);t.setAttribute('aria-valuetext',v+' beats a minute');anChanged('live');}
});
/* the sequencer: a click on a measure plays from there */
document.addEventListener('click',e=>{
  if(!AN.on)return;const g=e.target.closest&&e.target.closest('#an-sc .an-grid');if(!g||e.target.closest('.an-lab')||e.target.closest('#an-mel'))return;
  const c=anClean(AN.d),a=c&&anArr(c),E=anE();if(!a||!E)return;const lab=g.querySelector('.an-lab'),r=g.getBoundingClientRect(),x=e.clientX-r.left-(lab?lab.offsetWidth:0);if(x<0)return;
  const bar=Math.floor(x/AN_BW),sec=E.secAt(a,bar*a.barT);if(!(sec>=0&&sec<a.sec))return;
  if(ANP.id==='st'&&ANP.sess)anPlay('st',sec,true);else{ANP.paused={id:'st',pos:sec};anMark();}
});
document.addEventListener('keydown',e=>{
  if(!AN.on)return;if(e.target&&e.target.closest&&e.target.closest('#an-hall'))return;const tg=e.target,typing=tg&&/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)&&tg.type!=='range'&&tg.type!=='checkbox';
  if(e.key==='Escape'){e.preventDefault();if(AN.menu){AN.menu=false;anPaint();return;}if(AN.ask){AN.ask='';anPaint();return;}anStClose();return;}
  if(tg&&tg.id==='an-mel'&&/^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End|Delete|Backspace)$/.test(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    e.preventDefault();const c=anClean(AN.d),a=c&&anArr(c);if(!a||!a.mel||!a.mel.length)return;const i=AN.sel!=null?anMelIdx(a,AN.sel):-1;
    if(e.key==='ArrowLeft')anPick(i<0?0:i-1,true);else if(e.key==='ArrowRight')anPick(i<0?0:i+1,true);else if(e.key==='Home')anPick(0,true);else if(e.key==='End')anPick(a.mel.length-1,true);
    else if(i<0)anPick(0,true);else if(e.key==='ArrowUp')anNudge(e.shiftKey?AN_MV_STEP:1);else if(e.key==='ArrowDown')anNudge(e.shiftKey?-AN_MV_STEP:-1);
    else if(AN.sel!=null&&anMvSet(AN.sel,0)){anChanged();anHear(AN.sel);}
    const m=document.getElementById('an-mel');if(m&&document.activeElement!==m)m.focus({preventScroll:true});return;}
  if((e.ctrlKey||e.metaKey)&&!typing){const k=e.key.toLowerCase();if(k==='z'&&!e.shiftKey){e.preventDefault();anUndo();}else if(k==='y'||k==='z'&&e.shiftKey){e.preventDefault();anRedo();}}
  if(e.key===' '&&!(tg&&(/^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A|LABEL)$/.test(tg.tagName)||tg.getAttribute&&tg.getAttribute('role')))){e.preventDefault();if(ANP.id==='st'&&ANP.sess)anStop();else anPlay('st');}
  if(e.key==='Tab'){const el=document.getElementById('an-st');const f=el?[...el.querySelectorAll('button:not([disabled]),input,select,textarea,[tabindex="0"],summary')].filter(x=>x.offsetParent!==null):[];if(!f.length)return;const i=f.indexOf(document.activeElement);
    if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus();}}
});

/* the order of the parts by dragging (the arrows do it too, and on a phone) */
let AN_FD=-1;
document.addEventListener('dragstart',e=>{const c=AN.on&&e.target.closest&&e.target.closest('#an-st .an-fm-c[data-fj]');if(!c)return;AN_FD=+c.dataset.fj;
  try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(AN_FD));}catch(err){}c.classList.add('drag');});
document.addEventListener('dragover',e=>{if(AN_FD<0)return;const c=e.target.closest&&e.target.closest('#an-st .an-fm-c[data-fj]');if(!c)return;e.preventDefault();
  for(const x of document.querySelectorAll('#an-st .an-fm-c.dt'))if(x!==c)x.classList.remove('dt');c.classList.add('dt');});
document.addEventListener('drop',e=>{if(AN_FD<0)return;const c=e.target.closest&&e.target.closest('#an-st .an-fm-c[data-fj]'),from=AN_FD;AN_FD=-1;if(!c||!AN.on)return;e.preventDefault();
  const to=+c.dataset.fj,L=anFmList(AN.d);if(to===from||!(from>=0&&from<L.length&&to>=0&&to<L.length))return;const [x]=L.splice(from,1);L.splice(to,0,x);
  anDo('Order of the parts',y=>{y.fm=L;});anChanged();});
document.addEventListener('dragend',()=>{AN_FD=-1;for(const x of document.querySelectorAll('#an-st .an-fm-c.drag,#an-st .an-fm-c.dt'))x.classList.remove('drag','dt');});

/* ── the Hall of Anthems: every anthem adopted in the region, to hear and to stand for ──
   The nations and their anthems are the records the game already reads (allNations). How many stand for each is
   anHall/<region> (public, written only by civic's anStand: functions/civic.js), the anthems this player stood for
   anHallMe/<uid>; both are read when the Hall opens. A count is for one adoption (the anthem's at): an anthem adopted
   anew starts again from nothing. A nation stands for the anthems of its own region, never its own. */
const AN_H={reg:'',s:{},me:new Set(),ld:false,ok:false,busy:'',sort:'stand',q:''};
const anHallCan=()=>!OBS&&!PV&&!!S.nation&&!!S.uid&&S.mode!=='local';
function anHallList(){
  const out=[];
  for(const x of allNations()){if(!x||x.npc||!x.n||x.n.npc)continue;const a=anOf(x.n),c=a&&anClean(a);if(!c)continue;
    const id=x.me?myId():x.id,at=+a.at||0,h=AN_H.s[id],cnt=Array.isArray(h)&&h[0]===at?Math.max(0,h[1]|0):0;
    out.push({id,me:!!x.me,n:x.n,c,at,cnt,on:AN_H.me.has(id+'@'+at)});}
  const q=AN_H.q.trim().toLowerCase(),L=q?out.filter(o=>(o.n.name+' '+(o.c.nm||'')+' '+AN_NM[o.c.st]).toLowerCase().includes(q)):out.slice();
  const by={stand:(p,r)=>r.cnt-p.cnt||r.at-p.at,new:(p,r)=>r.at-p.at,az:(p,r)=>String(p.n.name).localeCompare(String(r.n.name))}[AN_H.sort]||((p,r)=>r.at-p.at);
  return {all:out,L:L.sort(by)};
}
function anHallListH(){
  const {all,L}=anHallList(),can=anHallCan()&&AN_H.ok;
  if(!all.length)return `<p class="an-hall-none">No nation of ${esc(REG.name)} has adopted an anthem yet.</p>`;
  if(!L.length)return '<p class="an-hall-none">No anthem matches.</p>';
  return `<ul class="an-hll">${L.map(o=>{const c=o.c,pid='h:'+o.id,newer=c.v>AN_VER,ar=newer?null:anArr(c),tot=ar?ar.sec:c.du,nm=c.nm||'Untitled anthem';
    const meta=[AN_NM[c.st],AN_NM[c.mo],anKeyName(c.k,c.sc),c.ts,anClock(tot)].filter(Boolean).join(' · ');
    const st=o.me?`<span class="an-hl-n an-mono">${o.cnt} standing</span>`:`<button type="button" class="btn small an-hl-st${o.on?' on':''}" data-ah="stand" data-v="${esc(o.id)}" aria-pressed="${o.on}"${can&&AN_H.busy!==o.id?'':' disabled'} aria-label="${o.on?'Sit down again for':'Stand for'} ${esc(nm)}, the anthem of ${esc(o.n.name)}: ${o.cnt} standing">${AN_I.stand}<span>${o.on?'Standing':'Stand for it'}</span><b class="an-mono">${o.cnt}</b></button>`;
    return `<li class="an-hl${o.me?' me':''}"><span class="an-hl-f">${flagSVG(o.n.flag,'')}</span>
      <div class="an-hl-t"><b class="an-hl-nm">${esc(nm)}</b><span class="an-hl-who">${esc(o.n.name)}${o.me?' <span class="pill">Yours</span>':''}</span><span class="an-meta">${esc(meta)}</span></div>${st}
      <div class="an-hl-p"><button type="button" class="an-pb an-pb-s" data-anp="${esc(pid)}" data-anp-l="${esc(nm+', the anthem of '+o.n.name)}" aria-pressed="false"${newer?' disabled':''}>${AN_I.play}${AN_I.pause}</button>
        <div class="an-prog" data-anp-w="${esc(pid)}" data-anp-seek="1" tabindex="0" role="slider" aria-label="Position in ${esc(nm)}" style="--anp:0"><i></i></div><span class="an-time an-mono" data-anp-t="${esc(pid)}">0:00 / ${anClock(tot)}</span></div>
      ${newer?'<p class="hint an-hl-old">Written by a newer composer than this page has: reload the page to hear it.</p>':''}</li>`;}).join('')}</ul>`;
}
function anHallSay(){
  const k=anHallList().all.length,can=anHallCan();
  return `${k} ${k===1?'nation has':'nations have'} an anthem here. Listen to any of them, and stand for the ones that stir you: everyone sees how many stand for each.`+
    (!can?' Only the nations of this region stand, each for the others’ anthems.':AN_H.ld?' Counting who stands…':!AN_H.ok?' Who stands could not be read just now.':'');
}
function anHallH(){
  const sorts=[['stand','Most stood for'],['new','Newest'],['az','A to Z']];
  return `<div class="dwb-in an-hall-in"><p class="eyebrow">Hall of Anthems · ${esc(REG.name)}</p><h2 id="an-hall-h" tabindex="-1">The anthems of ${esc(REG.name)}</h2>
    <p class="hint" id="an-hall-s">${anHallSay()}</p>
    <div class="an-hall-c"><div class="an-seg" role="radiogroup" aria-label="Order">${sorts.map(([k,l])=>`<button type="button" class="an-opt${AN_H.sort===k?' on':''}" role="radio" aria-checked="${AN_H.sort===k}" data-ah="sort" data-v="${k}">${l}</button>`).join('')}</div>
      <input type="search" class="an-in an-hall-q" data-ah-q="1" value="${esc(AN_H.q)}" placeholder="Find a nation or a title" aria-label="Find a nation or a title" autocomplete="off"></div>
    <div id="an-hll-w">${anHallListH()}</div>
    <div class="an-hall-f"><button type="button" class="btn" data-ah="close">Close</button></div></div>`;
}
const anHallFk=y=>y.dataset.ah?'a:'+y.dataset.ah+':'+(y.dataset.v||''):y.dataset.anp?'p:'+y.dataset.anp:y.dataset.anpW?'w:'+y.dataset.anpW:'';
function anHallPaint(){
  const d=document.getElementById('an-hall');if(!d)return;
  const f=document.activeElement&&d.contains(document.activeElement)?document.activeElement:null,fk=f?anHallFk(f):'';
  const w=d.querySelector('#an-hll-w');if(w)w.innerHTML=anHallListH();
  const s0=d.querySelector('#an-hall-s');if(s0)s0.textContent=anHallSay();
  for(const b of d.querySelectorAll('[data-ah="sort"]')){const on=b.dataset.v===AN_H.sort;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on));}
  if(fk&&!(f&&f.isConnected)){const x=[...d.querySelectorAll('[data-ah],[data-anp],[data-anp-w]')].find(y=>anHallFk(y)===fk);if(x)x.focus({preventScroll:true});}
  anMark();
}
async function anHallRead(){
  const reg=REG.id;AN_H.reg=reg;AN_H.ld=true;anHallPaint();
  try{if(!S.db)throw new Error('offline');
    const [h,m]=await Promise.all([S.db.doc('anHall/'+reg).get(),anHallCan()?S.db.doc('anHallMe/'+S.uid).get():Promise.resolve(null)]);
    if(AN_H.reg!==reg)return;const hd=h&&h.exists?h.data():null,md=m&&m.exists?m.data():null;
    AN_H.s=hd&&hd.s&&typeof hd.s==='object'?hd.s:{};AN_H.me=new Set(md&&Array.isArray(md.k)?md.k.filter(x=>typeof x==='string'):[]);AN_H.ok=true;
  }catch(e){AN_H.ok=false;}
  AN_H.ld=false;anHallPaint();
}
async function anHallStand(id){
  if(!anHallCan()||!AN_H.ok||AN_H.busy)return;AN_H.busy=id;anHallPaint();
  try{const r=await cbCall({op:'anStand',to:id})||{},at=+r.at||0,k=Math.max(0,r.n|0);AN_H.s=Object.assign({},AN_H.s,{[id]:[at,k]});
    for(const x of [...AN_H.me])if(x.startsWith(id+'@'))AN_H.me.delete(x);if(r.on)AN_H.me.add(id+'@'+at);
    toast(r.on?'You stand for it.':'You sit down again.');}
  catch(e){const say=!!e&&!!e.message&&(cbSays(e)||!!e.details&&typeof e.details.code==='string'&&/^an_/.test(e.details.code));toast(say?e.message:'Your standing could not be counted. Try again in a moment.');}
  AN_H.busy='';anHallPaint();
}
function anHallOpen(){
  let d=document.getElementById('an-hall');if(d)d.remove();
  d=document.createElement('dialog');if(typeof d.showModal!=='function')return;
  d.id='an-hall';d.className='dwb an-hall';d.setAttribute('aria-labelledby','an-hall-h');AN_H.q='';AN_H.busy='';
  d.innerHTML=anHallH();document.body.appendChild(d);
  d.addEventListener('close',()=>{if(/^h:/.test(ANP.id)||ANP.paused&&/^h:/.test(ANP.paused.id))anStop();d.remove();},{once:true});
  d.addEventListener('click',ev=>{if(ev.target===d){d.close();return;}const b=ev.target.closest&&ev.target.closest('[data-ah]');if(!b||b.disabled)return;ev.preventDefault();
    const k=b.dataset.ah;if(k==='close')d.close();else if(k==='sort'&&['stand','new','az'].includes(b.dataset.v)){AN_H.sort=b.dataset.v;anHallPaint();}else if(k==='stand')anHallStand(b.dataset.v);});
  d.addEventListener('input',ev=>{const t=ev.target;if(t&&t.dataset&&t.dataset.ahQ){AN_H.q=String(t.value).slice(0,60);anHallPaint();}});
  d.showModal();try{d.querySelector('#an-hall-h').focus({preventScroll:true});}catch(e){}
  anHallRead();if(!anE())anLoad().then(()=>anHallPaint(),()=>{});
}

/* ── the Studios: its card, and its place among the others ── */
{const at=STU_ALL.findIndex(x=>x[0]==='script');STU_ALL.splice(at>=0?at:STU_ALL.length,0,['anthem','Anthem Studio']);}STU_NAME.anthem='Anthem Studio';
/* saved there: a draft that is new or changed, or an anthem adopted or changed (its lyrics too). A draft thrown away and an
   anthem retired are not, nor are the times (t, and at, which the server stamps) */
function anSaved(n,old){
  const key=x=>JSON.stringify(Object.assign({},x,{at:0,t:0})),had=new Set(anDrafts(old).map(key)),of=m=>key(anOf(m))+(m.anthL||'');
  return anDrafts(n).some(x=>!had.has(key(x)))||!!anOf(n)&&of(n)!==of(old);
}
stuSaved=(f=>function(k,n,old){return k==='anthem'?anSaved(n,old):f.apply(this,arguments);})(stuSaved);
/* the other Studios' bars offer it once the edict has opened it */
stuHas=(f=>function(k){if(k==='anthem'){try{return anOpen(S.nation);}catch(e){return false;}}return f.apply(this,arguments);})(stuHas);
stuClose=(f=>function(k){if(k==='anthem'){try{anStClose();}catch(e){}return;}return f.apply(this,arguments);})(stuClose);
stuOpen=(f=>function(k){if(k==='anthem'){try{anStOpen();}catch(e){}return;}return f.apply(this,arguments);})(stuOpen);
/* the card's picture: five lines of stave and the opening notes of the nation's own anthem (its seed and key) */
function anCardPic(n){
  const a=anOf(n),s=a?(a.s>>>0):hash(String(n&&n.name||'')),k=a?a.k:0;let x=s;const nx=()=>{x=(Math.imul(x^(x>>>15),2246822507)+1013904223)>>>0;return x;};
  const ys=[];let y=4+(k%3);for(let i=0;i<6;i++){y=Math.max(1,Math.min(9,y+((nx()%5)-2)));ys.push(y);}
  const notes=ys.map((v,i)=>{const cx=12+i*12,cy=34-v*2.5;return `<ellipse cx="${cx}" cy="${cy.toFixed(1)}" rx="3.4" ry="2.5" transform="rotate(-20 ${cx} ${cy.toFixed(1)})" fill="currentColor"/><path d="M${cx+3.1} ${cy.toFixed(1)}v-13" stroke="currentColor" stroke-width="1.2"/>`;}).join('');
  return `<svg class="an-stc" viewBox="0 0 84 44" aria-hidden="true"><g stroke="currentColor" stroke-width=".7" opacity=".45">${[14,19,24,29,34].map(v=>`<path d="M2 ${v}H82"/>`).join('')}</g>${notes}</svg>`;
}
czStudios=(f=>function(n,club){
  let h=f.apply(this,arguments);if(typeof h!=='string'||!n)return h;
  const open=anOpen(n),a=anOf(n),w=open&&sdrWaiting('anthem');
  let sub;if(!open){let on=false;try{on=(syncInbox(n,Date.now()).inbox||[]).some(e=>e&&e.id===AN_ID);}catch(e){}const left=Math.max(0,AN_MIN-decisions(n));sub=on?'<b>The edict is on your desk</b>':left?`Opens with an edict, ${left} decision${left===1?'':'s'} away`:'Opens with an edict from your Minister of Culture';}
  else sub=w?'<b>Draft waiting</b>':a?esc('“'+(a.nm||'Untitled')+'”'):'Compose your national anthem';
  const card=`<button type="button" class="cz-stc cz-stc-anthem${w?' draft':''}${open?'':' lk'}" ${open?'data-an="open"':'data-an="edict"'}><span class="cz-stc-v" aria-hidden="true">${anCardPic(n)}</span><span class="cz-stc-t"><span class="cz-stc-n">Anthem Studio${open?'':' '+CZ_LOCK}</span><span class="cz-stc-s">${sub}</span></span></button>`;
  const i=h.indexOf('<button type="button" class="cz-stc cz-stc-script');return i>0?h.slice(0,i)+card+h.slice(i):h;
})(czStudios);

/* ── the nation page: the anthem above the script (every nation that has one; your own with the way into the Studio) ── */
function anCard(x){
  if(!x||!x.n||x.npc||x.n.npc)return '';const n=x.n,me=!!x.me,a=anOf(n),c=a&&anClean(a);
  if(!c){if(!me||x.prev||OBS)return '';const open=anOpen(n);
    return `<div class="an-card-n an-card-w" id="an-card"><h3 class="scr-h">Our anthem</h3><p class="hint">${open?`${esc(n.name)} has no anthem yet. The National Academy of Music is ready when you are.${anDrafts(n).length?` ${anDrafts(n).length===1?'One draft is':anDrafts(n).length+' drafts are'} saved there.`:''}`:`No anthem yet: your Minister of Culture will propose a National Academy of Music${decisions(n)<AN_MIN?` after ${AN_MIN-decisions(n)} more decision${AN_MIN-decisions(n)===1?'':'s'}`:' soon'}.`}</p>
      ${open?`<div class="row scr-acts"><button type="button" class="btn ghost small" data-an="open">Compose it in the Anthem Studio</button></div>`:''}</div>`;}
  const id=(me?'n:'+(myId()||'me'):'n:'+x.id),ar=anArr(c),tot=ar?ar.sec:c.du,p=ANP.paused&&ANP.paused.id===id?ANP.paused.pos:0,newer=c.v>AN_VER;
  const ly=typeof n.anthL==='string'&&n.anthL.trim()?n.anthL:'',lyWait=!ly&&a.ly&&!me;
  return `<div class="an-card-n" id="an-card"><h3 class="scr-h">${me?'Our anthem':'The anthem of '+esc(n.name)}</h3>
    <div class="an-cp"><span class="an-cp-f">${flagSVG(n.flag,'')}</span><div class="an-cp-t"><b class="an-cp-nm">${esc(c.nm||'Untitled anthem')}</b>
      <span class="an-meta">${esc([AN_NM[c.st],AN_NM[c.mo],anKeyName(c.k,c.sc),c.ts].filter(Boolean).join(' · '))}</span>${a.at?`<span class="an-meta an-mono">Adopted ${esc(fmtDate(a.at))}</span>`:''}</div>
      <span class="an-stamp an-stamp-s" aria-hidden="true">Adopted</span></div>
    <div class="an-cpp"><button type="button" class="an-pb" data-anp="${esc(id)}" data-anp-l="${esc((c.nm||'the anthem')+', the anthem of '+n.name)}" aria-pressed="false"${newer?' disabled':''}>${AN_I.play}${AN_I.pause}</button>
      <div class="an-prog" data-anp-w="${esc(id)}" data-anp-seek="1" tabindex="0" role="slider" aria-label="Position in the anthem" style="--anp:0"><i></i></div><span class="an-time an-mono" data-anp-t="${esc(id)}">${anClock(p)} / ${anClock(tot)}</span></div>
    ${newer?'<p class="hint">Written by a newer composer than this page has: reload the page to hear it.</p>':''}
    ${ly?`<details class="an-lyd"><summary>Lyrics</summary><div class="an-lyx">${esc(ly)}</div></details>`:lyWait?'<p class="hint">Its lyrics are on their way.</p>':''}
    <div class="row scr-acts">${me&&!x.prev&&!OBS?'<button type="button" class="btn ghost small" data-an="open">Open the Anthem Studio</button>':''}<button type="button" class="btn ghost small" data-an="hall">Hall of Anthems</button></div></div>`;
}
/* the anthem comes before the script on the nation page */
scrCard=(f=>function(x){let o='';try{o=anCard(x);}catch(e){console.warn('anthem',e);}return o+f.apply(this,arguments);})(scrCard);
/* the player on a page drawn again keeps showing what plays */
render=(f=>function(){const r=f.apply(this,arguments);if(ANP.id||ANP.paused)try{anMark();}catch(e){}return r;})(render);
/* the card at the top of the player's own Nation page: from the edict on, a line into the Studio that is always there, with
   an anthem or without one, so the Studio is found again after the edict (owner, 6 Dec 2026). The Overview's card is far
   down the page, under the script and the Office. Visitors and "As others see it" get nothing of it: other players see
   the anthem only once it is adopted (anCard) */
function anHero(n){
  if(!n||n.npc||OBS||n!==S.nation||S.view!=='nation'||!anOpen(n))return '';
  const a=anOf(n),dn=anDrafts(n).length,w=sdrWaiting('anthem'),sub=w?'Draft waiting':dn?`${dn} draft${dn===1?'':'s'} saved`:'';
  return `<p class="hero-an">${AN_I.note}${a?`<span class="lbl">Anthem</span><span class="hero-an-nm">“${esc(a.nm||'Untitled anthem')}”</span>`:''}<button type="button" class="linkish small" data-an="open">${a?'Anthem Studio':'Compose our anthem in the Anthem Studio'}</button>${sub?`<span class="hero-an-s">${sub}</span>`:''}</p>`;
}
hero=(f=>function(n){const h=f.apply(this,arguments);let o='';try{o=anHero(n);}catch(e){o='';}return o&&typeof h==='string'?h.replace('<p class="hero-blurb">',()=>o+'<p class="hero-blurb">'):h;})(hero);

/* ── the Games: the gold medallist's anthem, on the podium and at the ceremony ── */
function anGoldBtn(p){
  if(!p||!p.id||p.npc)return '';const x=p.id===myId()?{n:S.nation}:findNation(p.id),a=x&&x.n&&anOf(x.n),c=a&&anClean(a);if(!c||c.v>AN_VER)return '';
  return `<button type="button" class="an-pb an-pb-s an-gold" data-anp="g:${esc(p.id)}" data-anp-l="${esc((c.nm||'the anthem')+', the anthem of '+x.n.name)}" aria-pressed="false">${AN_I.play}${AN_I.pause}</button>`;
}
podium=(f=>function(R,ev){
  let h=f.apply(this,arguments);try{const w=R&&R.res&&R.res[ev]&&R.res[ev][0];const b=w&&anGoldBtn(w.p);if(b)h=h.replace(/(<li class="pod-0">[\s\S]*?)(<\/li>)/,`$1${b}$2`);}catch(e){}return h;
})(podium);
gamesCeremony=(f=>function(e){
  const r=f.apply(this,arguments);
  try{const d=document.getElementById('g-cer');if(d){const R=gamesResults(e),secs=d.querySelectorAll('.gc-ev');
    R.evs.forEach((ev,k)=>{const w=(R.res[ev]||[])[0],b=w&&anGoldBtn(w.p),s=secs[k];if(!b||!s)return;
      s.insertAdjacentHTML('beforeend',`<p class="an-gc">${b}<span>The anthem of ${esc(w.p.n.name)}</span></p>`);});
    d.addEventListener('close',()=>{if(/^g:/.test(ANP.id))anStop();},{once:true});anMark();}}catch(err){console.warn('anthem',err);}
  return r;
})(gamesCeremony);

/* ── recorded anthems (7 December 2026) ──
   The owner asked for a song of their own as their nation's anthem ("make this song my national anthem, because I am the
   admin … other players can play it of course"). A recorded anthem is an audio file that ships with the site: src/anthems/,
   built as a long-cached /assets/anthems/<name>.<hash>.mp3 (build.py, AN_REC_URLS), listed here in AN_REC. Only an admin
   adopts one, for their own nation: n.anthR = {id, at}, in the shared half (functions/anthem-rules.js, anRecSettle, keeps
   it out of anyone else's save). Every player can hear it. The nation page's card, the Games' gold button and the premiere
   line play the recording in place of the composed anthem, through the same player (ANP: one anthem at a time, stopped
   when its page goes). Nobody downloads the file until they press play. The composed anthem (n.anth) is left as it was:
   adopting an anthem in the Studio, or "Back to our composed anthem", takes the recording off.
   A recording may also be made for one nation (14 December 2026, "Legions at Dawn" for the Roman Empire): its "for" is
   that nation's player's uid. Only that player may adopt it (the server's AN.RECFOR), and it is put in place for them
   by itself (anRecGive), unless they took it off. */
const AN_REC={
  boomboom:{nm:'Diplomatic Boom Boom',by:'funksymphonies133',f:'diplomatic-boom-boom.mp3',sec:270,ly:` [Male – Very deep voice]
I am government.
[Silence]
[Female]
What?
[Male]
Government.
[Heavy bass drop]
[Chorus]
Edi-edi-edi-dum!
Diplomatic boom boom!
Edi-edi-edi-dum!
Everybody in my room!
Bada-bada constitution!
Bada-bada revolution!
Edi-edi-edi-dum!
Diplomatic boom boom!
[Instrumental – Aggressive folk flute]
[Verse 1 – Deadpan male]
Big country.
Small chair.
Big army.
No healthcare.
Big flag.
Small brain.
Build a railway.
Where is train?
[Female]
Where is train?
[Male]
No train.
[Female]
WHERE IS TRAIN?!
[Beat drop]
[Chorus]
Edi-edi-edi-dum!
Diplomatic boom boom!
Edi-edi-edi-dum!
Everybody in my room!
Bada-bada constitution!
Bada-bada revolution!
Edi-edi-edi-dum!
Diplomatic boom boom!
[Choir screaming]
AAAAAA!
[Final bass hit]
EDICTUM.
[Whisper]
Boom boom.
[Male]
Tax the cow.
[Choir]
MOO!
[Male]
Tax the chicken.
[Choir]
CLUCK!
[Male]
Tax the tax.
[Silence]
[Female]
What the...
[Bass drop]
[Verse 2]
I have passport.
I have border.
I have very strange world order.
I have money.
I have debt.
I have seventeen ministers
I have never met.
[Female – Sweetly]
Do you want democracy?
[Male]
Nyet.
[Female]
Do you want bureaucracy?
[Male]
YES!
[Choir]
PAPER! PAPER! PAPER!
STAMP! STAMP! STAMP!
[Electronic dance break]
Stamp it left!
Stamp it right!
Stamp your documents all night!
Shake your country!
Shake your state!
Everybody legislate!
[Chorus]
Edi-edi-edi-dum!
Diplomatic boom boom!
Edi-edi-edi-dum!
Everybody in my room!
Bada-bada constitution!
Bada-bada revolution!
Edi-edi-edi-dum!
Diplomatic boom boom!
[Breakdown – Beautiful traditional folk vocals]
Ой, у полі, ой, у полі,
Ми танцюємо на волі.
Гей, країно, гей, країно,
Хай лунає пісня дивна!
[Male – Whispering]
New couch.
[Female]
New couch?
[Male]
New couch.
[Choir – Increasing intensity]
NEW COUCH!
NEW COUCH!
NEW COUCH!
[Enormous hardbass drop]
[Verse 3 – Robotic]
Red couch.
Blue couch.
Very governmental couch.
Gold couch.
Green couch.
Internationally recognized couch.
[Female]
Your economy is collapsing.
[Male]
But look at my couch.
[Accordion solo]
[Bridge – Call and response]
Who is president?
ME!
Who is parliament?
ME!
Who is opposition?
ALSO ME!
Who is responsible?
[Long silence]
NEXT QUESTION!
[Final chorus – Maximum energy]
Edi-edi-edi-dum!
Diplomatic boom boom!
Edi-edi-edi-dum!
Everybody in my room!
Bada-bada constitution!
Bada-bada revolution!
Edi-edi-edi-dum!
Diplomatic boom boom!
[Female]
Make a flag!
[Male]
Boom boom!
[Female]
Build a state!
[Male]
Boom boom!
[Female]
Write a law!
[Male]
Boom boom!
[Female]
Go to bed!
[Male – Deadpan]
I am a peaceful nation.
[Explosion]
[Female]
Pascal, another update?!
[Male]
Small bug fix. `},
  /* the owner's ask of 14 December 2026: "add this song as anthem to the player: Roman Empire in the sunken kingdoms".
     for: the one nation (its player's uid, as AN.RECFOR in functions/anthem-rules.js) that may adopt it. It is put in
     place for that nation once (anRecGive, below) */
  legions:{nm:'Legions at Dawn',by:'funksymphonies133',f:'legions-at-dawn.mp3',sec:185,for:'6ZJ6htyGsKaHuNqQtGCaOcdZgNe2',ly:`[Verse 1]
Dust on the road, iron in hand
Boots in a line across the land
Wolf on the banner, red in the wind
Every old wall starts shaking again
[Pre-Chorus]
Hear that sound
From the gate
Stone and fire
Answer fate
[Chorus]
Legions at dawn, march on
Legions at dawn, march on
Raise it high, hold the line
All of Rome in one cry
[Verse 2]
Shield to shield, we do not bend
River to river, end to end
Names on the stone, blood in the song
What we have built will stand for long
[Pre-Chorus]
Hear that sound
From the gate
Stone and fire
Answer fate
[Chorus]
Legions at dawn, march on
Legions at dawn, march on
Raise it high, hold the line
All of Rome in one cry
[Bridge]
When the dark comes down
We do not bow
When the towers break
We remake the crown
[Final Chorus]
Legions at dawn, march on
Legions at dawn, march on
Raise it high, hold the line
All of Rome in one cry
Legions at dawn, march on
Legions at dawn, march on
Raise it high, hold the line
All of Rome in one cry`},
};
const AN_REC_URL=/*AN_REC_URLS*/{};
const anRecUrl=r=>AN_REC_URL[r.f]||'/src/anthems/'+r.f;
const anRecHas=id=>typeof id==='string'&&Object.prototype.hasOwnProperty.call(AN_REC,id);
/* the recording nation n has adopted, or null */
function anRecOf(n){const r=n&&!n.npc&&n.anthR;return r&&typeof r==='object'&&anRecHas(r.id)?AN_REC[r.id]:null;}
/* whether this page may adopt one: an admin, on their own nation, not observing or previewing a player */
const anRecMine=()=>!!(S.isOwner&&!PV&&!OBS);
/* whether this page may adopt recording id: one made for a nation (r.for) by that nation's player alone, any other by an
   admin (anRecMine) */
function anRecMay(id){
  if(!anRecHas(id)||PV||OBS)return false;const r=AN_REC[id];
  return r.for?r.for===myId():anRecMine();
}
/* the recordings this page may adopt, as [id, recording] */
const anRecList=()=>Object.entries(AN_REC).filter(([id])=>anRecMay(id));
NORM_HOOKS.push((n,d)=>{
  delete n.anthR;const r=d&&d.anthR;
  if(r&&typeof r==='object'&&!Array.isArray(r)&&anRecHas(r.id))n.anthR={id:r.id,at:Number.isFinite(+r.at)&&+r.at>0?+r.at:0};
  /* anthRX: the recordings made for this nation that its player took off (anRecGive puts them back no more) */
  delete n.anthRX;const x=d&&Array.isArray(d.anthRX)?[...new Set(d.anthRX.filter(k=>typeof k==='string'&&/^\w{1,40}$/.test(k)))].slice(-20):[];
  if(x.length)n.anthRX=x;
});
/* anthRX kept as the player left it: id taken off (off true) or adopted again (off false) */
function anRecX(m,id,off){
  const x=(m.anthRX||[]).filter(k=>k!==id);if(off)x.push(id);
  if(x.length)m.anthRX=x.slice(-20);else delete m.anthRX;
}
/* a recording made for a nation is its anthem from its player's first save with this build: put in place at every save
   while the nation has no recording and its player never took this one off (anthRX). So a tab of an older build, which
   does not know the recording and drops it, cannot take it away for good. The player is told once a page. */
const AN_REC_TOLD=new Set();
function anRecGive(n,now){
  if(!n||n.npc||!n.name||PV||OBS||anRecOf(n))return [];
  for(const [id,r] of Object.entries(AN_REC)){
    if(!r.for||r.for!==myId()||(n.anthRX||[]).includes(id))continue;
    n.anthR={id,at:now};n.anthem=r.nm;
    if(AN_REC_TOLD.has(id))return [];AN_REC_TOLD.add(id);
    return [`“${r.nm}” is now the national anthem of ${n.name}: a recording made for your nation, which every player can play on your nation page. The Overview has the way back to your composed anthem.`];
  }
  return [];
}
COMMIT_HOOKS.push((n,old,now)=>anRecGive(n,now));

/* the player: [data-anp] ids as for a composed anthem (n:<nation>, g:<nation>), and r:<recording> for the admin's
   preview; one <audio> for the whole page, made at the first tap */
let AN_RA=null;
function anRecFor(id){
  let m=/^r:(\w{1,40})$/.exec(id||'');if(m)return anRecHas(m[1])?AN_REC[m[1]]:null;
  m=/^[ng]:([\w-]{1,128})$/.exec(id||'');if(!m)return null;
  const x=m[1]===myId()||m[1]==='me'?{n:S.nation}:findNation(m[1]);return x&&x.n?anRecOf(x.n):null;
}
const anRecSec=r=>AN_RA&&AN_RA.dataset.f===r.f&&Number.isFinite(AN_RA.duration)&&AN_RA.duration>0?AN_RA.duration:r.sec;
anHalt=(f=>function(){if(AN_RA)try{AN_RA.pause();}catch(e){}return f.apply(this,arguments);})(anHalt);
anPlay=(f=>function(id,from,again){
  const r=anRecFor(id);if(!r)return f.apply(this,arguments);
  if(!again&&ANP.id===id&&(ANP.sess||ANP.busy===id)){anPause();return;}
  const pos=from!=null?from:ANP.paused&&ANP.paused.id===id?ANP.paused.pos:0;
  anHalt();ANP.id=id;ANP.busy=id;ANP.paused=null;anMark();
  let au=AN_RA;
  try{
    if(!au){au=AN_RA=new Audio();au.preload='none';}
    if(au.dataset.f!==r.f){au.dataset.f=r.f;au.src=anRecUrl(r);}
    au.volume=Math.max(0,Math.min(1,(+SND.v||0)/100*.9));
    const tot=anRecSec(r);au.currentTime=pos>=tot-.4?0:pos;
  }catch(e){if(!au){ANP.busy='';ANP.id='';anMark();toast('This browser cannot play music.');return;}}
  const s={pos:()=>{try{return au.currentTime||0;}catch(e){return 0;}},rec:r.f};
  au.onended=()=>{if(ANP.sess===s){ANP.sess=null;ANP.id='';ANP.paused=null;ANP.bar=-1;anMark();}};
  let p;try{p=au.play();}catch(e){p=Promise.reject(e);}
  Promise.resolve(p).then(()=>{
    if(ANP.busy!==id){try{if(!ANP.sess||ANP.sess.rec!==r.f)au.pause();}catch(e){}return;}
    ANP.busy='';ANP.arr={sec:anRecSec(r)};ANP.sess=s;ANP.bar=-1;ANP.snd='';anMark();anLoop();
  },()=>{if(ANP.busy===id){ANP.busy='';ANP.id='';anMark();toast('The recording could not be played. Check your connection and press play again.');}});
})(anPlay);
anSeek=(f=>function(id,fr){
  const r=anRecFor(id);if(!r)return f.apply(this,arguments);
  const tot=anRecSec(r),pos=Math.max(0,Math.min(tot-.4,fr*tot));
  if(ANP.id===id&&ANP.sess&&AN_RA){try{AN_RA.currentTime=pos;}catch(e){}return;}
  ANP.paused={id,pos};anMark();
})(anSeek);
/* a recording's time and progress, where the composed anthem's would be shown */
anMark=(f=>function(){
  const out=f.apply(this,arguments);
  try{for(const el of document.querySelectorAll('[data-anp-t],[data-anp-w]')){
    const id=el.dataset.anpT||el.dataset.anpW;if(ANP.id===id&&ANP.sess)continue;const r=anRecFor(id);if(!r)continue;
    const p=ANP.paused&&ANP.paused.id===id?ANP.paused.pos:0,tot=anRecSec(r);
    if(el.dataset.anpT)el.textContent=anClock(p)+' / '+anClock(tot);else el.style.setProperty('--anp',tot?(p/tot).toFixed(4):'0');}}catch(e){}
  return out;
})(anMark);
/* the arrow keys on a recording's progress line, before the composed anthem's handler sees them */
document.addEventListener('keydown',e=>{
  const w=e.target&&e.target.dataset&&e.target.dataset.anpSeek&&e.target;if(!w||!/^(ArrowLeft|ArrowRight|Home)$/.test(e.key))return;
  const id=w.dataset.anpW,r=anRecFor(id);if(!r)return;e.preventDefault();e.stopPropagation();
  const tot=anRecSec(r),cur=ANP.id===id&&ANP.sess?ANP.sess.pos():ANP.paused&&ANP.paused.id===id?ANP.paused.pos:0;
  anSeek(id,e.key==='Home'?0:Math.max(0,Math.min(1,(cur+(e.key==='ArrowLeft'?-5:5))/tot)));
},true);

/* the nation page: the recording's card, for every player; the admin's own card offers the recordings */
const anRecMeta=r=>`Recording · ${esc(r.by)} · ${anClock(r.sec)}`;
function anRecAdmH(){
  const L=anRecList();if(!L.length)return '';const mine=L.some(([,r])=>r.for),adm=L.some(([,r])=>!r.for);
  return `<div class="an-rec-adm"><p class="an-ey">${adm?'Admin · recorded anthems':'Recorded for your nation'}</p>${L.map(([id,r])=>`<div class="an-rec-row"><button type="button" class="an-pb an-pb-s" data-anp="r:${id}" data-anp-l="${esc(r.nm)}" aria-pressed="false">${AN_I.play}${AN_I.pause}</button><span class="an-rec-t"><b>${esc(r.nm)}</b><span class="an-meta">${anRecMeta(r)}</span></span><button type="button" class="btn small" data-an-rec="${id}">Make it our anthem</button></div>`).join('')}
    ${adm?'<p class="hint">Only an admin can adopt a recording, for their own nation. Every player can play it on your nation page.</p>':''}${mine?'<p class="hint">Made for your nation: no other nation can adopt it. Every player can play it on your nation page.</p>':''}</div>`;
}
anCard=(f=>function(x){
  const n=x&&x.n,r=n&&!x.npc&&!n.npc?anRecOf(n):null,own=!!(x&&x.me&&!x.prev&&!OBS);
  if(!r){
    const h=f.apply(this,arguments),adm=own?anRecAdmH():'';if(!adm)return h;
    if(!h)return `<div class="an-card-n" id="an-card"><h3 class="scr-h">Our anthem</h3>${adm}</div>`;
    const i=h.lastIndexOf('</div>');return i>0?h.slice(0,i)+adm+h.slice(i):h+adm;
  }
  const me=!!x.me,id=me?'n:'+(myId()||'me'):'n:'+x.id,p=ANP.paused&&ANP.paused.id===id?ANP.paused.pos:0,at=n.anthR.at;
  return `<div class="an-card-n an-card-rec" id="an-card"><h3 class="scr-h">${me?'Our anthem':'The anthem of '+esc(n.name)}</h3>
    <div class="an-cp"><span class="an-cp-f">${flagSVG(n.flag,'')}</span><div class="an-cp-t"><b class="an-cp-nm">${esc(r.nm)}</b>
      <span class="an-meta">${anRecMeta(r)}</span>${at?`<span class="an-meta an-mono">Adopted ${esc(fmtDate(at))}</span>`:''}</div>
      <span class="an-stamp an-stamp-s" aria-hidden="true">Adopted</span></div>
    <div class="an-cpp"><button type="button" class="an-pb" data-anp="${esc(id)}" data-anp-l="${esc(r.nm+', the anthem of '+n.name)}" aria-pressed="false">${AN_I.play}${AN_I.pause}</button>
      <div class="an-prog" data-anp-w="${esc(id)}" data-anp-seek="1" tabindex="0" role="slider" aria-label="Position in the anthem" style="--anp:0"><i></i></div><span class="an-time an-mono" data-anp-t="${esc(id)}">${anClock(p)} / ${anClock(anRecSec(r))}</span></div>
    ${r.ly?`<details class="an-lyd"><summary>Lyrics</summary><div class="an-lyx">${esc(r.ly)}</div></details>`:''}
    <div class="row scr-acts">${own?`<button type="button" class="btn ghost small" data-an-rec="off">${anOf(n)?'Back to our composed anthem':'Stop using the recording'}</button>${anOpen(n)?'<button type="button" class="btn ghost small" data-an="open">Open the Anthem Studio</button>':''}`:''}<button type="button" class="btn ghost small" data-an="hall">Hall of Anthems</button></div></div>`;
})(anCard);
/* the line at the top of the own Nation page: the recording's name and a play button */
anHero=(f=>function(n){
  const r=anRecOf(n);if(!r||n.npc||OBS||n!==S.nation||S.view!=='nation')return f.apply(this,arguments);const id='n:'+(myId()||'me');
  return `<p class="hero-an">${AN_I.note}<span class="lbl">Anthem</span><span class="hero-an-nm">“${esc(r.nm)}”</span><button type="button" class="an-pb an-pb-s an-gold" data-anp="${esc(id)}" data-anp-l="${esc(r.nm)}" aria-pressed="false">${AN_I.play}${AN_I.pause}</button>${anOpen(n)?'<button type="button" class="linkish small" data-an="open">Anthem Studio</button>':''}</p>`;
})(anHero);
/* the Games: a gold medallist with a recording gets its button */
anGoldBtn=(f=>function(p){
  if(!p||!p.id||p.npc)return f.apply(this,arguments);
  const x=p.id===myId()?{n:S.nation}:findNation(p.id),r=x&&x.n&&anRecOf(x.n);if(!r)return f.apply(this,arguments);
  return `<button type="button" class="an-pb an-pb-s an-gold" data-anp="g:${esc(p.id)}" data-anp-l="${esc(r.nm+', the anthem of '+x.n.name)}" aria-pressed="false">${AN_I.play}${AN_I.pause}</button>`;
})(anGoldBtn);
/* the Studio says when a recording is the anthem; adopting a composition there takes the recording off */
anOffH=(f=>function(n){
  const h=f.apply(this,arguments),r=anRecOf(n);if(!r)return h;
  return `<p class="an-rec-note">${AN_I.note}<span>${esc(n.name)}’s anthem is the recording “${esc(r.nm)}”. Adopting an anthem here makes it the anthem instead.</span></p>`+h;
})(anOffH);
anAdopt=(f=>function(){
  const n0=S.nation,out=f.apply(this,arguments);
  try{const n=S.nation;if(n0&&n0.anthR&&n&&n!==n0&&n.anthR&&anOf(n)){const m=clone(n);if(anRecHas(m.anthR.id)&&AN_REC[m.anthR.id].for)anRecX(m,m.anthR.id,true);delete m.anthR;commit(m);try{saveSoon();}catch(e){}anPaint();}}catch(e){console.warn('anthem',e);}
  return out;
})(anAdopt);
/* adopt a recording (an admin, or the nation it was made for) or take it off (the nation's player) */
function anRecSet(id){
  const n=S.nation;if(!n||OBS||PV)return;const r=id&&anRecHas(id)?AN_REC[id]:null,was=anRecOf(n);
  if(id&&!anRecMay(id)){toast(r&&r.for?'This recording was made for another nation.':'Only an admin can adopt a recorded anthem.');return;}
  if(!r&&!was)return;
  const m=clone(n);
  if(r){m.anthR={id,at:Date.now()};m.anthem=r.nm;if(r.for)anRecX(m,id,false);}
  else{if(was.for)anRecX(m,n.anthR.id,true);delete m.anthR;const a=anOf(n);if(m.anthem===was.nm){if(a&&a.nm)m.anthem=a.nm;else delete m.anthem;}}
  if(/^[ngr]:/.test(ANP.id))anStop();
  commit(m);
  const now=S.nation&&anRecOf(S.nation);if(r?now!==r:!!now){toast('The anthem could not be changed here.');return;}
  try{saveSoon();}catch(e){}
  if(r){try{sfx('stamp',0);}catch(e){}toast(`“${r.nm}” is now the national anthem of ${n.name}. Every player can play it on your nation page.`);}
  else{const a=anOf(S.nation);toast(a?`“${a.nm||'Untitled anthem'}” is the national anthem of ${n.name} again.`:`${n.name} has no anthem until you adopt one.`);}
  try{render();}catch(e){}
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-an-rec]');if(!b||b.disabled)return;
  e.preventDefault();e.stopPropagation();anRecSet(b.dataset.anRec==='off'?'':b.dataset.anRec);
});
/* the browser tests' window (EDICTUM_PROBE, ANR: test/anthem-recorded-page.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ANR=()=>({AN_REC,ANP,audio:()=>AN_RA,anRecOf,anRecFor,anRecSet,anRecMay,anRecGive,anCard,myId});}catch(e){}


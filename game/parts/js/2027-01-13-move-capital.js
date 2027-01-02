/* ───────── moving the capital to another city (2 January 2027; docs/move-capital.md) ─────────
   The owner: "allow nations to move the capital, so make another city the capital and note this in the dispatch".
   A nation makes another of its cities its capital: on the Cities page, under More, "Make it the capital…", with a panel
   that says what it does first. The record: n.loc on the city's hex, the city first in n.cities, its name as n.capital,
   the old capital's name on the old city, and one entry more in n.cpm: {c: the hex it left, s: since when the capital
   stood there, t: when it left}. Every page lays out the land by it (capMoves, capSeats, territory): no hex changes hands.
   The log line capmove is what the Daily Dispatch, the region's happenings, the history and the Flock report. */
const CMV={days:30,ask:null,m:null};
function cmvWait(n,now){const M=capMoves(n);return M.length?Math.max(0,M[M.length-1].t+CMV.days*DAY-now):0;}
/* why city ct (as cityState has it) cannot become this nation's capital now, in words for a page (escaped), or '' */
function cmvWhy(ct,now){
  const n=S.nation,nm=esc(ct&&ct.nm||'');now=now||Date.now();
  if(!n||OBS||PV||!ct||ct.cap)return 'That is your capital already.';
  if(S.moving||tabPassive||!wrHeard()||wrRewrite(n,myId())!==n)return 'The map is still being brought up to date. Try again in a moment.';
  if(iAmHidden())return 'Your nation is hidden while the moderators look into a report. Its capital can move once it is shown again.';
  if(enemies().length)return 'The capital cannot move in wartime. Make peace first.';
  const held=cquHeld(1);if(held.length)return esc(held[0]);
  if(!c3Held(ct.id))return `${nm} is occupied. Win it back first.`;
  const w=cmvWait(n,now);if(w>0)return `Your government moved less than ${CMV.days} days ago. The capital can move again on ${fmtDate(now+w)}.`;
  const T=territory(),mi=T.byId[myId()],rec=cityList(n).find(c=>c.id===ct.id);
  if(!rec||!rec.nm)return 'Give the city a name first.';
  {const G=lndGeo(T,mi),k=G?G.byCell.get(ct.c):undefined,K=k===undefined?null:G.cols[k];if(K&&!K.joined)return `${nm} lies in your colony of ${esc(K.col.nm||'that coast')}. The capital has to stand in your homeland.`;}
  let own=0,not=0;for(let d=0;d<6;d++){const c=MAP.nbr[ct.c*6+d];if(c<0||MAP.T[c]<2)continue;if(T.owner[c]===mi)own++;else not++;}
  if(not)return `Every hex of land next to ${nm} has to be yours first. ${not===1?'One is not':cap1(numWord(not))+' are not'}.`;
  if(!own)return `${nm} stands on a hex of its own, with water all round. A capital needs land of yours beside it.`;
  const x=T.list.find((x,i)=>i!==mi&&hexDist(x.cap,ct.c)<MIN_CAP_DIST);
  if(x)return `${nm} is too close to ${esc(x.n.capital||'the capital')}, the capital of ${esc(x.n.name)}. Two capitals stand at least ${MIN_CAP_DIST} hexes apart.`;
  return '';
}
/* the nation n0 with city cid as its capital, a copy to be saved; null when it has no such other city */
function cmvInto(n0,cid,now){
  const n=ensureCities(clone(n0)),at=cellOf(n0.loc),was=n.cities.find(c=>c.c===at),to=n.cities.find(c=>c.id===cid);
  if(!was||!to||was===to||!to.nm)return null;
  const old=n0.capital,F=wrMovesOf(myId(),n0),M=capMoves(n0),s=Math.max(capSince(n0),F.length?F[F.length-1].ft:0);
  was.nm=old;n.capital=to.nm;to.nm='';
  n.loc=locOf(to.c);n.cities=[to,...n.cities.filter(c=>c!==to)];n.capAt=now;
  n.cpm=cpmKeep(M.concat({c:at,s:Math.min(s,now),t:now}));
  if(!Array.isArray(n.log))n.log=[];
  n.log.unshift({t:now,k:'capmove',a:old,b:n.capital,fx:landName(to.c)});n.log=n.log.slice(0,60);
  return n;
}
/* what it would change: the blocks and the people of the two cities and what land cut off from the capital takes a day, as
   they are and as they would be. Kept while the nation and the land are the same: the page asks at every draw */
function cmvPlan(ct){
  const n0=S.nation,T=territory(),m=CMV.m;if(m&&m.n===n0&&m.T===T&&m.id===ct.id)return m.v;
  const me=myId(),id0=(cityList(n0)[0]||{}).id,see=T=>{
    const C=cityState(T),i=T.byId[me],a=C.agg[i]||{},of=id=>{const c=C.all.find(c=>c.fid===me&&c.id===id),b=c&&blkOf(c,T);return b?{n:b.n,pop:b.pop,u:blkUsed(c)}:null;};
    return {to:of(ct.id),old:of(id0),cut:a.cutUp||null,hx:T.count[i]};};
  let v=null;try{
    const now=see(T),sim=cmvInto(n0,ct.id,Date.now());let then=null;
    if(sim)try{S.nation=sim;then=see(territory());}finally{S.nation=n0;}
    v=then?{now,then}:null;}catch(e){console.warn('moving the capital',e);}
  CMV.m={n:n0,T,id:ct.id,v};return v;
}
function cmvPanel(ct){
  const why=cmvWhy(ct),nm=esc(ct.nm),old=esc(S.nation.capital),no=w=>`<button type="button" class="btn ghost" data-act="cmv-no">${w}</button>`;
  if(why)return `<div class="war-box calm"><p>${why}</p><div class="row">${no('Close')}</div></div>`;
  const P=cmvPlan(ct),pts=['Your land stays as it is: no hex changes hands.'],room=k=>k===1?'one building':k+' buildings';
  if(P&&P.now.to&&P.now.old&&P.then.to&&P.then.old){
    const a=P.now,b=P.then,over=b.old.u>b.old.n;
    pts.push(`${nm} will have room for ${room(b.to.n)}, now ${a.to.n}. ${old} will have room for ${room(b.old.n)}, now ${a.old.n}.${over?` It keeps the ${b.old.u} it has, but builds nothing new until there is room again.`:''}`);
    pts.push(`People follow the government: ${nm} will have ${cpFmt(b.to.pop)} people, now ${cpFmt(a.to.pop)}, and ${old} ${cpFmt(b.old.pop)}, now ${cpFmt(a.old.pop)}.`);
    const bill=u=>u?esc(costText(Object.fromEntries(Object.entries(u).map(([r,v])=>[r,Math.round(v*10)/10]).filter(q=>q[1]>0)))):'',x=bill(a.cut),y=bill(b.cut);
    if(x!==y)pts.push(`Land cut off from the capital will take ${y||'nothing'} a day, now ${x||'nothing'}.`);
  }
  pts.push(`New claims have to lie within ${CAP_REACH} hexes of ${nm}, or near one of your cities. Nobody else can claim land within 2 hexes of ${nm}, but round ${old} they can again.`);
  pts.push(`It costs nothing, but your government then stays in ${nm} for at least ${CMV.days} days.`);
  pts.push(`Every player in ${REGION} sees it, and the Daily Dispatch reports it.`);
  return `<div class="war-box calm"><p class="war-k">Make ${nm} the capital of ${esc(S.nation.name)}?</p><ul class="c3-ab">${pts.map(t=>`<li>${t}</li>`).join('')}</ul><div class="row"><button type="button" class="btn" data-act="cmv-yes" data-id="${esc(ct.id)}">Make ${nm} the capital</button>${no('Keep '+old)}</div></div>`;
}
function cmvDo(cid){
  const ct=myCityStates().mine.find(c=>c.id===cid);if(!ct||cmvWhy(ct)){render();return;}
  const old=S.nation.capital,n=cmvInto(S.nation,cid,Date.now());CMV.ask=null;CMV.m=null;if(!n){render();return;}
  S.cityMsg='';commit(n);render();
  toast(`${S.nation.capital} is the capital of ${S.nation.name} now. The ministries of ${old} are packing.`);
}
c3Tools=(f=>function(ct,ok){
  const h=f.apply(this,arguments);if(!ok||ct.cap)return h;
  return h+`<button type="button" class="linkish small" data-act="cmv-ask" data-id="${esc(ct.id)}" aria-expanded="${CMV.ask===ct.id}">Make it the capital…</button>`;
})(c3Tools);
c3Panel=(f=>function(ct,ok){
  const h=f.apply(this,arguments);if(!ok||h)return h;
  if(ct.cap)return cityList(S.nation).length>1?'<p class="hint">Your capital can move: open another of your cities, and under More choose <b>Make it the capital…</b></p>':'';
  return CMV.ask===ct.id?cmvPanel(ct):'';
})(c3Panel);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='cmv-ask'){const id=el.dataset.id;CMV.ask=CMV.ask===id?null:id;S.c3Ren=null;S.c3Ab=null;S.cityMsg='';render();return;}
  if(a==='cmv-no'){CMV.ask=null;render();return;}
  if(a==='cmv-yes'){cmvDo(el.dataset.id);return;}
  if(CMV.ask&&['c3-ren','c3-ab','go','cx-sel','ct-open'].includes(a))CMV.ask=null;
},true);
/* How to play */
function cmvHelp(n){
  return `<p>You may make any of your cities the capital: a city you founded, or a captured one you kept. Open the city on the Cities page, and under <b>More</b> choose <b>Make it the capital…</b> You see what it would change before you decide. It costs nothing.</p>
      <h3 class="help-h3">What changes</h3>
      <ul><li>No land changes hands. What you hold, near the old capital or far from it, stays yours.</li>
      <li>The capital has more room for buildings than another city, so the new one gets more room and the old one less. Everything that stands stays: a city above its room only builds nothing new until there is room again.</li>
      <li>More people live where the government is, so people move from the old capital to the new one.</li>
      <li>New claims are measured from the new capital: ${CAP_REACH} hexes round it, besides the land near your cities.</li>
      <li>Nobody can claim land within 2 hexes of a capital. That holds for the new one from now on, and for the old one no longer.</li>
      <li>Land you cannot walk to from the new capital counts as cut off, and land you now can no longer does.</li></ul>
      <h3 class="help-h3">When it can move</h3>
      <ul><li>Once every ${CMV.days} days.</li>
      <li>In peacetime, and not while a casus belli against you, or one of yours, is still open.</li>
      <li>To a city in your homeland, not in a colony across the sea that is not joined to it.</li>
      <li>When every hex of land next to the city is yours, and no other capital stands within ${MIN_CAP_DIST-1} hexes.</li></ul>
      <p>Everybody in ${esc(REGION)} sees the move, and the Daily Dispatch reports it. After it the old capital is a city like any other: it can be renamed, abandoned or, in a war, taken.</p>
      <p>When your capital falls in a war while you have another city, your government moves to your biggest city by itself.</p>`;
}
HELP_EXT.push({k:'capital',t:'Moving your capital',body:n=>cmvHelp(n)});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.cmv={CMV,why:id=>cmvWhy(myCityStates().mine.find(c=>c.id===id)),plan:id=>cmvPlan(myCityStates().mine.find(c=>c.id===id)),into:(id,t)=>cmvInto(S.nation,id,t||Date.now()),go:id=>cmvDo(id)};}catch(e){}

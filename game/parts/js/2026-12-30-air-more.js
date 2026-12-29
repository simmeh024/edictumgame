/* ───────── air routes, part 4: the notices and what the page asks (30 December 2026; docs/air-routes.md) ─────────
   The rules are in 2026-12-30-air-skies.js, the page in game/lazy/airroutes.js. Here: the oil warning (idea 26), the
   destination of the week on Monday (30), an airspace closed to you and a landing fee changed (33, 34), the airlines'
   ranking (35), the words the Trade page needs, and How to play. */
/* half the price of a route, as open skies has it: what an offer never answered gives back */
const airHalf=()=>Object.fromEntries(Object.entries(AIR_RULES.fee).map(([r,v])=>[r,v*TY_RULES.fx.skies]));

/* ── the oil warning ── */
/* {days the stockpile lasts at today's rate, air the oil a day the flights burn, use what is used beyond what is made},
   or null when nothing is short or no flight burns any */
function airOilDays(n=S.nation,now=Date.now()){
  try{const E=economy(),i=E.byDoc.get(n),v=i===undefined?null:cityState(E.T).agg[i].air;if(!v||!(v.oil>=0.05))return null;
    const use=E.dem.oil[i]-E.sup.oil[i];return use>=0.05?{days:Math.max(0,num0(stockNow(n,now).oil))/use,air:v.oil,use}:null;}catch(e){return null;}
}
/* n.airlo, since when the oil runs short: set under AIR_RULES.low days, and taken away again at twice that, so that a
   stock that hovers about the line warns once. airTick (2026-12-28-air-words.js) keeps it: 1 set, -1 taken away, 0 as it is */
function airLowTurn(n,now=Date.now()){const o=airOilDays(n,now);return !n.airlo?(o&&o.days<AIR_RULES.low?1:0):(!o||o.days>=AIR_RULES.low*2?-1:0);}
function airLowSay(o){
  const h=o.days*24;return `${h<1?'Your oil has run out':`Your oil lasts about ${o.days<2?`${fmt0(h)} ${Math.round(h)===1?'hour':'hours'}`:`${fmt0(o.days)} days`} more`} at this rate: you use ${fmtAmt(o.use)} a day more than comes in, and your flights burn ${fmtAmt(o.air)}.`;
}

/* ── the notices ── */
const airNote=(t,txt)=>({t,k:'air',kl:'Air Traffic Control',txt,go:'airroutes'});
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||n!==S.nation)return [];const out=[],me=myId();
  if(n.airlo>0&&now-n.airlo<WD_AGE){const o=airOilDays(n,now);if(o)out.push(airNote(n.airlo,`${airLowSay(o)} Buy oil, make more of it, or close a flight.`));}
  if(!airMine(n))return out;let T,hi;try{T=territory();hi=T.byId[me];}catch(e){return out;}if(hi===undefined)return out;
  const P=airPorts(T,now),mine=P.of.get(hi)||[];
  if(mine.length){const w=airWeekNo(now),t=airWeekAt(w),p=airDest(T,w,now),x=p&&T.list[p.hi];
    if(p&&t>=num0(mine.reduce((a,A)=>Math.min(a,A.d),Infinity)))out.push(airNote(t,p.hi===hi?`${p.nm} is the destination of the week: passenger routes to your Airport there carry ${AIR_RULES.week.x===2?'twice':AIR_RULES.week.x+' times'} the visitors until Monday.`
      :`The destination of the week is ${p.nm}, ${x.n.name}. A passenger route there carries ${AIR_RULES.week.x===2?'twice':AIR_RULES.week.x+' times'} the visitors until Monday${mine.some(A=>hexDist(A.c,p.c)<=airReach(A,p))?', and it is within your reach':''}.`));}
  const L=n.air||[];
  for(const id of S.mode==='local'?[]:Object.keys(S.world||{})){const x=id!==me&&S.world[id];if(!x||x.npc)continue;
    const s=x.airsh&&x.airsh[me];if(s&&s.t<=now&&now-s.t<WD_AGE&&airShutTo(id,me))out.push(airNote(s.t,`${x.name} has closed its airspace to you. No flight goes between you, and your other flights go round its land, which costs them more oil.`));
    const f=x.airtl;if(f&&f.t<=now&&now-f.t<WD_AGE&&!airSkies(id,me)&&L.some(r=>r.k==='pax'&&r.to===id&&r.t<f.t))out.push(airNote(f.t,f.p?`${x.name} asks a landing fee of ${f.p}% now of what your passenger route there earns.`:`${x.name} asks no landing fee any more.`));}
  return out;
});

/* ── the airlines' ranking ── */
/* every airline of the region that flies: {i its place in T.list, d destinations, c units a day on its orders, p visitors a
   day (AIR_RULES.head for every good they spend)}; worked out once a minute, as the Airports are */
function airRank(T,now=Date.now()){
  const P=airPorts(T,now);if(P.rank)return P.rank;const out=[],load=new Map();
  try{for(const d of economy().active)if(d.air&&d.air.u>0)load.set(d.air.by,(load.get(d.air.by)||0)+d.air.u);}catch(e){}
  T.list.forEach((x,i)=>{if(x.npc||!x.n)return;const to=new Set();let p=0;
    if(Array.isArray(x.n.air))for(const q of airList(T,i,now)){if(q.st)continue;if(q.r.k==='far'){to.add('r:'+q.r.rg);p+=airFar(T,q,i,now);}else{to.add(q.B.c);if(q.r.k==='own')to.add(q.A.c);else if(q.r.k==='pax')p+=airPaxOf(T,q,i,now).all;}}
    if(P.of.has(i))for(const o of airJoint(T,x.id,now))to.add(o.A.hi===i?o.B.c:o.A.c);
    if(to.size)out.push({i,d:to.size,c:Math.round(load.get(x.id)||0),p:Math.round(p*AIR_RULES.head)});});
  return P.rank=out;
}

/* ── How to play ── */
HELP_EXT.push({k:'airskies',t:'Airspace, landing fees and the destination of the week',body:()=>{const R=AIR_RULES,x=R.week.x===2?'twice':R.week.x+' times',most=R.toll.p[R.toll.p.length-1];
  return `<p><b>The destination of the week.</b> Every Monday, at midnight UTC, one city of the region becomes the destination of the week: a computer nation’s capital one week, a player’s city the next. A passenger route there carries ${x} the visitors until the next Monday, so both nations earn ${x} the goods, and the nation that flies it gains Tourism +${R.week.tour}. The Air routes page names next week’s city too. An Airport takes part once it has stood for a week, and a nation with many Airports is drawn no more often than one with a single Airport.</p>
  <p><b>Open skies.</b> An <b>open skies treaty</b>, offered on the Diplomacy page like the other treaties, makes opening an air route between the two nations cost ${TY_RULES.fx.skies===0.5?'half':Math.round(TY_RULES.fx.skies*100)+'%'}. Neither asks the other a landing fee, and neither may close its airspace to the other. A nation holds at most ${TY_RULES.max.skies}.</p>
  <p><b>Closed airspace.</b> You may close your airspace to at most ${R.shut.max} nations, for ${R.shut.gw} goodwill each. No flight goes between the two of you while it is closed, passengers and trade alike, and their flights to others go round your land: every hex of it under the way costs them a hex more of oil. It stays closed for a day at least. A nation you run a joint air route with, or have an open skies treaty with, cannot be shut out, and joint and long-haul flights are never turned away.</p>
  <p><b>Landing fees.</b> You may ask a fee of ${R.toll.p.filter(Boolean).slice(0,-1).join('%, ')}% or ${most}% of what the passenger routes of others to your Airports earn. It is paid to you in goods. A high fee scares visitors away: at ${R.toll.p[1]}% you lose ${Math.round((1-airCrowd(R.toll.p[1]/100))*100)}% of them, at ${most}% ${Math.round((1-airCrowd(most/100))*100)}%. It can be changed once a day, and an airline may take its route elsewhere.</p>
  <p><b>Oil.</b> When your oil would last under ${R.low} days and your flights burn some of it, Air Traffic Control warns you.</p>`;}});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.airmore=()=>({airOilDays,airLowTurn,airRank,airHalf,airDest,airWeekNo,airWeekAt,airToll,airCrowd,airPaxOf,airShutTo,airShutPair,airShutters,airCross,airRound,airPrice,airSkies,airStreak,airToDest,TY});}catch(e){}

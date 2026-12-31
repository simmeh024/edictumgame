/*@eager: the achievements must be in the register and checked at every commit from the start*/
/* ───────── the airlines' achievements (30 December 2026; docs/air-routes.md) ─────────
   Idea 36 of the owner's second list: a first flight, a hundred days without a cancelled flight, every open region
   reached, and what lies between. A category of their own, before Odd and secret. What a record does not show by itself is
   counted as the nation is saved, from what stands in it then, so nothing depends on the moment a route was opened:
   air:open for a first route, airreg:<region> for a long-haul flight to it, air:big for a full order by air, air:dest for the destination of the week.
   n.airs0: since when the nation has cancelled no flight. A record from before this part starts at its oldest route; closing
   a flight that flies starts it again (game/lazy/airroutes.js), and with no route left there is nothing to count. */
const airStreak=(n,now)=>n&&airUp(n).length&&n.airs0>0?Math.max(0,Math.floor((now-n.airs0)/DAY)):0;
/* the routes that are open: an order by air whose offer still waits for its answer (w) is none yet */
const airUp=n=>(Array.isArray(n.air)?n.air:[]).filter(r=>r&&!r.w);
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc)return [];const L=airUp(n);
  if(!L.length){delete n.airs0;return [];}
  if(!(n.airs0>0))n.airs0=Math.min(now,...L.map(r=>num0(r.t)||now));
  const T=n.tly||{};if(!T['air:open'])gbBump(n,'air:open',1,now);
  for(const r of L)if(r.k==='far'&&r.rg&&!T['airreg:'+r.rg])gbBump(n,'airreg:'+r.rg,1,now);
  /* both need the region's other records: looked up until it has happened once, and only for a nation that could */
  try{
    if(!T['air:dest']&&L.some(r=>r.k==='pax')){const M=territory(),i=M.byId[myId()];if(i!==undefined&&airList(M,i,now,false).some(q=>q.r.k==='pax'&&!q.st&&airToDest(M,q,now)))gbBump(n,'air:dest',1,now);}
    if(!T['air:big']&&L.some(r=>r.k==='deal')&&economy().active.some(d=>d.air&&d.air.by===myId()&&Math.max(d.ag[1],d.bg[1])>=AIR_RULES.order))gbBump(n,'air:big',1,now);
  }catch(e){}
  return [];
});
ACH_CATS.splice(ACH_CATS.length-1,0,['air','Aviation']);ACH_CAT.air='Aviation';
/* the regions a long-haul flight may go to from here */
const AIR_REGS=()=>REGIONS.filter(R=>R.id!==REG.id&&airFarOpen(R.id)).length;
achDef('air','air-first','b','Wheels Up','Open your first air route.',1,x=>achYes(airUp(x.n).length||aT(x,'air:open')),{fm:'bool'});
achDef('air','air-brand','b','In Our Own Colours','Design your national airline in the Airline Studio.',1,x=>achYes(x.n.aln),{fm:'bool'});
achDef('air','air-dest','b','Postcard of the Week','Fly a passenger route to the destination of the week.',1,x=>achYes(aT(x,'air:dest')),{fm:'bool'});
achDef('air','air-skies','s','Open Skies','Have an open skies treaty in force.',1,x=>Math.min(1,aTyK(x,'skies')));
achDef('air','air-order','s','A Full Hold',`Fly an order of ${fmt0(AIR_RULES.order)} a day by air.`,1,x=>achYes(aT(x,'air:big')),{fm:'bool'});
achDef('air','air-far','s','Beyond the Map’s Edge','Open a long-haul flight to another region.',1,x=>Math.min(1,aKeys(x,'airreg:')));
achDef('air','air-days30','s','On Time, Every Time','Fly for 30 days without cancelling a flight.',30,x=>airStreak(x.n,x.now));
/* twelve was the most a nation might keep until 31 December 2026: the goal stayed when the limit went up */
achDef('air','air-all','g','Every Gate Lit','Keep 12 air routes at once.',12,x=>airUp(x.n).length);
achDef('air','air-days100','p','The Hundred Days','Fly for 100 days without cancelling a flight.',100,x=>airStreak(x.n,x.now));
achDef('air','air-regions','p','Round the Known World','Open a long-haul flight to every other open region, not all at once.',Math.max(1,AIR_REGS()),x=>aKeys(x,'airreg:'));

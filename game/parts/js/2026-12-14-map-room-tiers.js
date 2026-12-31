/* ───────── the Map Room's tiers II and III (14 December 2026) ─────────
   The owner's picks (map-room-tiers-ideas.md): two retools, two lines each, every line a boost to expeditions; gold at
   tier III, one or two bars a step. A gold Map Room retools to tier II, the Royal Chart House (500 food, 72 timber, 120
   goods and 20 iron, 16 hours): the Cartographers' Office (every expedition rolls +1, +2 at blue II, +3 at gold II) or the Survey
   Bureau (surveyors who scout a site: +2 on the next expedition there, +3 at gold II). A gold II Chart House retools to
   tier III, the Imperial Atlas Office (2,500 food, 600 goods, 300 timber, 150 iron and 150 oil as they stand, and 2 gold bars,
   32 hours; its blocks 1, 1, 1, 2 and 2 bars, 9 in all): the Expedition Office (standing orders: the next trip planned sets
   out when a team's report is heard, dated from the moment it got home) or Terra Incognita (twelve far places of six
   kinds that only its maps show, with gold bars and a Museum set). A tier III Map Room keeps its tier II line in full
   (l2: cxBldExtras, tierSettle). There is one Map Room a nation, so the lines are the nation's.
   Records, in the private half (src/shim.js NX_KEYS): n.xsv [{s, d}] the surveys (site, ready at); n.xso [{s, at}] the
   trips planned (site, when planned); n.xtg [site] the places of Terra Incognita the nation has had its gold chance at.
   All go when the nation moves region (sites are a region's own). Terra Incognita's kinds and sites are seeded with the
   others, in 0110-expeditions-and-discoveries.js (TI_KINDS). */
Object.assign(BTIER,{maproom:{
  2:{n:'Royal Chart House',cost:{food:416,timber:60,iron:20,goods:120},h:16,ug:2,uh:1.5,lines:{
    carto:{n:'Cartographers’ Office',s:'goods +2 a day, and every expedition rolls +1, rising to +3 at gold II',
      d:'Goods +2 a day and science +1 on opening. Charted routes: every expedition rolls +1 from grey II, +2 from blue II and +3 at gold II, wherever it goes. An Atlas Office at tier III keeps the +3.',
      res:{goods:[0,2]},once:{sci:1},ow:'science +1'},
    survey:{n:'Survey Bureau',s:'goods +2 a day, and surveyors who scout a site first: +2 on your next expedition there',
      d:'Goods +2 a day and science +1 on opening. Send a surveyor to any site your maps show, for 10 goods and no team: 15 minutes later your next expedition there rolls +2, +3 at gold II. One survey can stand at a time, one more for each block from green II, five at gold II. An Atlas Office at tier III keeps all of it.',
      res:{goods:[0,2]},once:{sci:1},ow:'science +1'}}},
  3:{n:'Imperial Atlas Office',cost:{food:2500,timber:300,iron:150,oil:150,goods:600},fix:1,gold:2,h:32,ug:3,uh:2,ugg:[1,1,1,2,2],lines:{
    orders:{n:'Expedition Office',s:'goods +4 a day, and standing orders: a team sets out on its next trip the moment it is home',
      d:'Goods +4 a day and science +2 on opening. Standing orders: while every team is out, plan the next trips. When you hear a team’s report, the first trip planned sets out at once, counted from the moment the team got home, so a night away loses no time. One trip a team can wait, one more for each block from green III, five a team at gold III.',
      res:{goods:[0,4]},once:{sci:2},ow:'science +2'},
    terra:{n:'Bureau of Terra Incognita',s:'goods +4 a day, and twelve far places only your maps show, where gold bars are found',
      d:'Goods +4 a day and science +2 on opening. Your maps show Terra Incognita: twelve places of six kinds that no other nation sees until one is found, harder than any lost place. The retool shows the first kind and each block one more, all six at gold III. The first find at each brings its curio for the Museum, as at any lost place, and your own first find there a chance of a gold bar, 20% and 8% more for each block (60% at gold III); a remarkable find brings two bars.',
      res:{goods:[0,4]},once:{sci:2},ow:'science +2'}}}}});

/* ── the nation's Map Room and its lines ── */
/* {b, c, t, ln, l2, ug}: the nation's Map Room (one a nation), its tier, line, the tier II line it came from (at tier III),
   and its blocks at that tier, by the clock (a retool or block whose time is up counts before the save that writes it) */
function mrRoom(n,now){
  now=now||Date.now();if(!n)return null;
  for(const c of cityList(n))for(const b of c.b||[]){if(!b||b.k!=='maproom'||!(b.d<=now))continue;
    const T=cxTier(b,now),e=cxBldExtras(b,now);let l2='';
    if(T.t>=3)l2=e.l2||(e.tr===2&&e.ln?e.ln:'');else if(T.t===2)l2=T.ln||'';
    return {b,c,t:T.t,ln:T.ln||'',l2,ug:cxUps(b,now)};}
  return null;
}
/* the blocks of tier II line ln (-1 without it): its own at tier II, all five kept at tier III */
function mrT2(n,ln,now){const R=mrRoom(n,now);if(!R)return -1;if(R.t===2&&bTierLineKey('maproom',2,R.ln)===ln)return R.ug;if(R.t>=3&&R.l2===ln)return 5;return -1;}
/* the blocks of tier III line ln (-1 without it): at tier IV the line goes on, its new blocks on top of tier III's five */
function mrT3(n,ln,now){const R=mrRoom(n,now);return R&&R.t>=3&&bTierLineKey('maproom',3,R.ln)===ln?R.ug+(R.t>=4?5:0):-1;}

/* ── the Cartographers' Office: charted routes, +1 from grey II, +2 from blue II, +3 at gold II ── */
function mrRollBonus(n,now){const b=mrT2(n,'carto',now);return b>=5?3:b>=3?2:b>=1?1:0;}
EXP_MODS.push(n=>{const v=n?mrRollBonus(n):0;return v?[['charted routes (Cartographers’ Office)',v]]:[];});

/* ── the Survey Bureau: a surveyor scouts a site (MR_SV_COST goods, MR_SV_MS), and the next expedition there rolls +2 ── */
const MR_SV_COST=10,MR_SV_MS=15*60000,MR_SV_MAX=5,MR_SO_MAX=15,MR_TG_MAX=48;
/* how many surveys can stand at a time: one, one more for each block from green II, five at gold II (0 without the line) */
function mrSvMax(n,now){const b=mrT2(n,'survey',now);return b<0?0:Math.max(1,b);}
const mrSvBonus=(n,now)=>mrT2(n,'survey',now)>=5?3:2;
const mrSvList=n=>Array.isArray(n&&n.xsv)?n.xsv:[];
/* the survey of site si, ready or under way, or null */
const mrSvOf=(n,si)=>mrSvList(n).find(x=>x&&x.s===si)||null;
/* why a surveyor cannot go to site si now ('' when one can) */
function mrSurveyOk(n,si,now){
  now=now||Date.now();if(mrSvMax(n,now)<1)return 'Only a Map Room with the Survey Bureau sends surveyors.';
  if(!SITES[si]||!xpSeen(si,n))return 'None of your maps shows the way there.';
  const R=discoveries().get(si);if(R&&R.id===myId())return 'You discovered this yourself.';
  if(mrSvOf(n,si))return 'A surveyor has been there already.';
  if(mrSvList(n).length>=mrSvMax(n,now))return `Your surveys are all standing (${mrSvMax(n,now)}). Send an expedition to use one.`;
  if(stockNow(n,now).goods<MR_SV_COST)return `A surveyor needs ${MR_SV_COST} goods.`;
  return '';
}
function mrSurvey(si){
  const n0=S.nation,now=Date.now();if(!n0)return;const why=mrSurveyOk(n0,si,now);if(why){toast(why);return;}
  const n=clone(n0),st=stockNow(n,now);st.goods-=MR_SV_COST;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.xsv=mrSvList(n).concat({s:si,d:now+MR_SV_MS});commit(n);render();
  toast(`A surveyor has set out for ${xpThe(si)}. In ${fmtDur(MR_SV_MS)} your next expedition there rolls +${mrSvBonus(n,now)}.`);
}
/* a team sets out for si: its survey, if ready, is used up (expDepart) */
function mrSurveyUse(n,si,now){const L=mrSvList(n);if(!L.length)return;const k=L.filter(x=>!(x.s===si&&x.d<=now));if(k.length!==L.length){if(k.length)n.xsv=k;else delete n.xsv;}}
EXP_MODS.push((n,si)=>{if(!n||!(si>=0))return [];const x=mrSvOf(n,si),now=Date.now();return x&&x.d<=now&&mrSvMax(n,now)>0?[['a survey (Survey Bureau)',mrSvBonus(n,now)]]:[];});

/* ── the Expedition Office: standing orders ── */
const mrTeams=n=>1+(xpTeamOpen(n)?1:0)+(xpTeam3Open(n)?1:0);
/* how many trips can wait: one a team, one more a team for each block from green III, five a team at gold III */
function mrOrderMax(n,now){const b=mrT3(n,'orders',now);return b<0?0:Math.min(MR_SO_MAX,Math.max(1,b)*mrTeams(n));}
const mrOrders=n=>Array.isArray(n&&n.xso)?n.xso:[];
/* a plan's reason a trip cannot go now that passes once a team is home, the stores fill or the team bound there is back
   (when it has found the place, the trip is struck out then): it may wait */
const mrWaitWhy=w=>!w||/^(Your expedition is still out|Both your teams are out|All three of your teams are out|You need |One of your teams is already bound there)/.test(w);
/* why site si cannot be planned ('' when it can) */
function mrOrderOk(n,si,now,P){
  now=now||Date.now();const max=mrOrderMax(n,now);if(!max)return 'Only a Map Room with the Expedition Office keeps standing orders.';
  if(expFree(n))return 'A team is at base camp: send it now.';
  if(mrOrders(n).some(o=>o.s===si))return 'That trip is planned already.';
  if(mrOrders(n).length>=max)return `Your standing orders are full (${max}).`;
  P=P||expPlan(n,si);return mrWaitWhy(P.why)?'':P.why;
}
function mrOrder(si){
  const n0=S.nation,now=Date.now();if(!n0)return;const why=mrOrderOk(n0,si,now);if(why){toast(why);return;}
  const n=clone(n0);n.xso=mrOrders(n).concat({s:si,at:now});commit(n);render();
  toast(`Planned: ${xpThe(si)}. The next team home sets out for it as soon as you hear its report (${n.xso.length} of ${mrOrderMax(n,now)}).`);
}
function mrOrderDrop(i){const n0=S.nation;if(!n0||!mrOrders(n0)[i])return;const n=clone(n0),L=mrOrders(n).filter((o,j)=>j!==i);if(L.length)n.xso=L;else delete n.xso;commit(n);render();}
/* a report heard (hearReport): the first trip planned that can go sets out with the free team, counted from the moment the
   returning team (back) got home, or from when it was planned, whichever is later; a trip that can no longer go at all is
   struck out, one that has to wait for the stores stays. Each says so in the report's notes */
function mrOrdersGo(n,back,now,rep){
  if(mrT3(n,'orders',now)<0||!mrOrders(n).length||!back)return;
  const keep=[],gone=[];let went=null;
  for(const o of mrOrders(n)){
    if(went||!SITES[o.s]){if(SITES[o.s])keep.push(o);continue;}
    const P=expPlan(n,o.s);
    if(!P.why){const team=expFree(n);if(!team){keep.push(o);continue;}const t0=Math.min(now,Math.max(back.t1,o.at||0));expDepart(n,n,team,o.s,P,t0,now);went={o,team,t1:t0+P.mins*60000,t0};continue;}
    if(mrWaitWhy(P.why)){keep.push(o);continue;}
    gone.push([o,P.why]);
  }
  if(keep.length)n.xso=keep;else delete n.xso;
  const nm=t=>t===3?'third team':t===2?'second team':'expedition';
  if(went)rep.notes.push(`Standing orders: the ${nm(went.team)} set out again at once for ${xpThe(went.o.s)}, counted from ${fmtTime(went.t0)}. ${went.t1<=now?'It is home already.':`It is back in ${fmtDur(went.t1-now)}.`}`);
  else if(keep.length)rep.notes.push(`Standing orders: no planned trip could set out. ${expPlan(n,keep[0].s).why}`);
  for(const [o,w] of gone.slice(0,3))rep.notes.push(`Standing orders: the trip to ${xpThe(o.s)} was struck out. ${w}`);
}

/* ── the Expeditions page: a rumour's survey and plan, and the standing orders on the expedition's card ── */
function mrRumourBits(n,si,P,now){
  let h='';const R=discoveries().get(si),mine=R&&R.id===myId();
  if(mrSvMax(n,now)>0&&!mine){const x=mrSvOf(n,si);
    if(x&&x.d<=now)h+=xpPill(`Surveyed: +${mrSvBonus(n,now)}`,'rew');
    else if(x)h+=xpPill(`Surveyor out: <b data-live="exp" data-t="${x.d}">${fmtDur(x.d-now)}</b>`);
    else if(!mrSurveyOk(n,si,now))h+=`<button class="linkish small" type="button" data-act="mr-survey" data-s="${si}">Survey · ${MR_SV_COST} goods</button>`;}
  if(mrOrderMax(n,now)>0&&!expFree(n)){const k=mrOrders(n).findIndex(o=>o.s===si);
    if(k>=0)h+=xpPill(`Planned · ${k+1} of ${mrOrders(n).length}`,'seal');
    else if(!mrOrderOk(n,si,now,P))h+=`<button class="linkish small" type="button" data-act="mr-order" data-s="${si}">Plan next</button>`;}
  return h;
}
function mrOrdersHTML(n,now){
  const max=mrOrderMax(n,now);if(!max)return '';const L=mrOrders(n);
  const rows=L.map((o,i)=>`<li><span>${esc(cap1(xpThe(o.s)))}</span> <button type="button" class="linkish small" data-act="mr-odrop" data-i="${i}">Remove</button></li>`).join('');
  return `<div class="xp-team mr-orders"><p class="xp-t2-x"><b>Standing orders</b> · ${L.length} of ${max}. ${L.length?'When you hear a team’s report, the first that can go sets out at once, counted from the moment the team got home.':'With every team out, choose <b>Plan next</b> on a rumour below, and the next team home sets out for it as soon as you hear its report.'}</p>${rows?`<ol class="mr-o-list">${rows}</ol>`:''}</div>`;
}
xpExpCard=(f=>function(n,now){const h=f.apply(this,arguments);try{const o=mrOrdersHTML(n,now);return o&&/<\/section>$/.test(h)?h.slice(0,-10)+o+'</section>':h;}catch(e){return h;}})(xpExpCard);
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='mr-survey'){mrSurvey(+el.dataset.s);return;}
  if(a==='mr-order'){mrOrder(+el.dataset.s);return;}
  if(a==='mr-odrop'){mrOrderDrop(+el.dataset.i);return;}
});

/* ── Terra Incognita: six kinds of far place, two of each, harder than any lost place, that only an Atlas Office with
   the line shows (xpSeen) until somebody finds one; then, like any find, it is on every map. Seeded after every other
   site, so no site's index moves. tl: the block that shows the kind (0, the retool itself) ── */
Object.assign(XP_IC,{
  sky:'M3 20l6-9 3 4 3-6 6 11zM9 6h2M14 4h3M6 9h1M10 9V6h4v3M12 6V4',
  causeway:'M2 14h20M5 14v6M9 14v6M15 14v6M19 14v6M2 18c2-1 4 1 6 0s4 1 6 0 4 1 6 0M12 14V5l3 2',
  camp:'M3 20l9-15 9 15zM12 5v15M8 20l4-6 4 6M17 4l2-1',
  gold:'M4 20V10l4-4 4 4v10M12 20V7l4-4 4 4v13M2 20h20M7 14h2M15 11h2M15 15h2',
  edge:'M3 20h9l3-6V4M15 9c2 0 3-1 4-2M17 12c1.5 0 2.5-.5 3-1.5M6 16h3',
  maze:'M3 3h18v18H3zM7 7h10v10H7zM11 11h2v2h-2zM3 12h4M17 12h4M12 3v4'
});
/* whether the nation's maps show kind K of Terra Incognita */
function mrTiSeen(n,K){const b=mrT3(n,'terra');return b>=0&&(K.tl|0)<=b;}
/* the chance of a gold bar at a first find there: 20%, 8% more for each block (0 without the line) */
function mrTiChance(n,now){const b=mrT3(n,'terra',now);return b<0?0:Math.min(1,Math.round((0.2+0.08*b)*100)/100);}
/* a find at a place of Terra Incognita, the nation's first there (n.xtg: the places it has had its chance at, kept as
   long as the nation stays in the region): a gold bar on the line's chance (from the expedition's own seed, so a reload
   cannot roll it again), two from a remarkable find */
function mrTiGold(n,e,o,rep){
  const st=SITES[e.s],K=st&&SITE_KINDS[st.k];if(!K||!K.ti||!(o==='found'||o==='great'))return;
  const ch=mrTiChance(n);if(!ch)return;const had=Array.isArray(n.xtg)?n.xtg:[];
  if(had.includes(e.s)||(n.disc||[]).some(x=>x.s===e.s&&(x.o==='found'||x.o==='great')))return;n.xtg=had.concat(e.s);
  const g=o==='great'?2:hash(`${e.t0}|${e.s}|terra`)%1000<ch*1000?1:0;if(!g)return;
  rareAdd(n,'gold',g);rep.notes.push(g===2?'Terra Incognita: your explorers came home with two gold bars from the place no map but yours shows.':'Terra Incognita: your explorers came home with a gold bar from the place no map but yours shows.');
}
/* the Museum: Treasures of Terra Incognita, a curio from each kind (always brought home, as from any lost place) */
UNLOCKS['t-terra']={k:'title',n:'the Cartographer Royal',src:'set'};
{const xc=k=>colF(n=>Array.isArray(n&&n.xcu)&&n.xcu.includes(k)),H=k=>`A curio from a place of Terra Incognita you found: ${TI_KINDS[k].n.toLowerCase()}.`;
  const s={id:'terra',n:'Treasures of Terra Incognita',d:'Curios from the places no map but your Atlas Office’s shows.',u:['t-terra'],fx:{culture:1,sci:1},items:[
    ['xc-sky','The Citadel’s Gate Key','key','#8A8F96','r','It locks the gate from the inside, which raises questions nobody at the Museum wants to answer.',H('sky'),xc('sky')],
    ['xc-causeway','A Paving Stone from the Causeway','tablet','#5E8CA8','u','Wet, still, after a year in a glass case. The cleaners have given up.',H('causeway'),xc('causeway')],
    ['xc-camp','The Last Journal','scroll','#9C6B3F','r','The final entry reads “Tomorrow we turn back.” The page after it is blank, and slightly warm.',H('camp'),xc('camp')],
    ['xc-gold','A Gilded Roof Tile','coin','#E4B83C','l','One tile from a city of gold. The Treasury asked to borrow it and has asked twice since.',H('gold'),xc('gold')],
    ['xc-edge','The Cartographer’s Dragon','statuette','#3E9B5C','l','Carved by whoever wrote “no, there aren’t”. It is a very small dragon, which may be the point.',H('edge'),xc('edge')],
    ['xc-maze','The Small Door’s Handle','ring','#B8862B','r','It opens the small door at the heart of the labyrinth. Nobody has yet gone through.',H('maze'),xc('maze')]]};
  COL_SETS.push(s);COL_SET_BY_ID[s.id]=s;s.items=s.items.map(([id,nm,g,c,r,l,h,q])=>{const a={id,set:s.id,n:nm,g,c,r,l,h,q};COL_ITEMS.push(a);COL_BY_ID[id]=a;return a;});}

/* ── the records: surveys and standing orders kept on save and load ── */
NORM_HOOKS.push((n,d)=>{
  const siOk=v=>Number.isInteger(v)&&v>=0&&v<SITES.length,seen=new Set();
  const sv=Array.isArray(d&&d.xsv)?d.xsv.filter(x=>x&&siOk(x.s)&&Number.isFinite(x.d)&&!seen.has(x.s)&&seen.add(x.s)).slice(0,MR_SV_MAX).map(x=>({s:x.s,d:x.d})):[];
  if(sv.length)n.xsv=sv;else delete n.xsv;
  const so=new Set(),o=Array.isArray(d&&d.xso)?d.xso.filter(x=>x&&siOk(x.s)&&Number.isFinite(x.at)&&!so.has(x.s)&&so.add(x.s)).slice(0,MR_SO_MAX).map(x=>({s:x.s,at:x.at})):[];
  if(o.length)n.xso=o;else delete n.xso;
  const tg=Array.isArray(d&&d.xtg)?[...new Set(d.xtg.filter(siOk))].slice(0,MR_TG_MAX):[];
  if(tg.length)n.xtg=tg;else delete n.xtg;
});

/* ── How to play ── */
tierHelp=(f=>function(){const h=f.apply(this,arguments);try{const T2=bTier('maproom',2),T3=bTier('maproom',3);if(!h||!T2||!T3)return h;
  const L=T=>Object.values(T.lines).map(x=>`${tierA(x.n)} (${x.s})`).join(' or ');
  return h+` A gold Map Room can be retooled to the ${T2.n} for ${costText(bTierList('maproom',2))} and ${T2.h} hours’ work, as ${L(T2)}; and a gold II one to the ${T3.n}, for ${costText(T3.cost)}, ${T3.gold} gold bars and ${T3.h} hours’ work, as ${L(T3)}. Its tier III blocks take ${T3.ugg.join(', ')} gold bars, and it keeps its tier II line in full.`;}catch(e){return h;}})(tierHelp);
HELP_EXT.push({k:'maproom',t:'The Map Room’s tiers',body:()=>`<p><b>The Map Room</b> opens Old maps at the outfitters. Fully upgraded (gold), it can be retooled to tier II, the <b>Royal Chart House</b>, as one of two lines, chosen for good. There is one Map Room a nation, so the choice is the nation’s.</p>
<p><b>The Cartographers’ Office</b> charts the routes: every expedition rolls +1 from grey II, +2 from blue II and +3 at gold II. <b>The Survey Bureau</b> sends surveyors ahead: for ${MR_SV_COST} goods, and without a team, a surveyor scouts any site your maps show, and ${fmtDur(MR_SV_MS)} later your next expedition there rolls +2 (+3 at gold II). One survey can stand at a time, one more for each block from green II.</p>
<p>A gold II Chart House can be retooled once more, to tier III, the <b>Imperial Atlas Office</b>, with gold bars on the price (2 for the retool, then 1, 1, 1, 2 and 2 for its blocks). It keeps its tier II line in full. <b>The Expedition Office</b> keeps standing orders: while every team is out, choose <b>Plan next</b> on a rumour, and when you hear a team’s report the first trip planned sets out at once, counted from the moment the team got home. <b>The Bureau of Terra Incognita</b> shows twelve far places of six kinds that no other nation sees until one is found, difficulty ${Math.min(...TI_ORDER.map(k=>TI_KINDS[k].dc))} to ${Math.max(...TI_ORDER.map(k=>TI_KINDS[k].dc))}: the retool shows the first kind and each block one more. The first find at each brings its curio for the Museum (Treasures of Terra Incognita), as at any lost place, and your own first find there a chance of a gold bar, 20% and 8% more for each block; a remarkable find brings two.</p>`});

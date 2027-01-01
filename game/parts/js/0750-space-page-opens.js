/* ───────── The Space page opens: the prelude on the desk, the closed page, and the tour ─────────
   Until the prelude (SPX_ID, “Class 4B Would Like to Know”) is answered, Space is out of the menu, the More sheet,
   Settings › Navigation and Go to page, and #space says what opens it and how far the nation has come. The prelude
   wears Mission Control's gold on the desk, and its result page leads to Space. The first visit to the open page, with
   the agency on screen, starts the tour: the space guide 's' (TUT_GUIDES), eight steps that point at the page and end
   with what to do next. The Tour button at the top of the page, and How to play, bring it back. */
const spxObs=()=>{try{return !!OBS;}catch(e){return false;}};
const spxTag=()=>`<span class="edict-story mc-tag">Mission Control · Prelude</span>`;
const spxTeamN=k=>MC_TEAMS[k]?MC_TEAMS[k].n:'';
/* the menu, the More sheet, the Navigation tab and Go to page all read navGroups */
{const base=navGroups;
  navGroups=function(){const g=base.apply(this,arguments),n=S.nation;if(!n||spxObs()||spOpen(n))return g;
    return g.map(x=>({...x,items:x.items.filter(([v])=>v!=='space')})).filter(x=>x.items.length);};}
/* #space before the page is open: what opens it, and what waits there */
function spxClosed(n,now){
  const e=mcEdicts(n),at=spPreAt(n),p=spPre(n),P=MC_STORY.pre,x=syncInbox(n,now).inbox.find(y=>y.id===SPX_ID),prog=clamp(e/Math.max(1,at),0,1);
  const st=x?`<p>It is on your Edicts desk now: <b>“${esc(P.t)}”</b>.</p><div class="row"><button class="btn" data-act="open" data-id="${SPX_ID}" data-at="${x.at}">Read it</button></div>`
    :e>=at?`<p>${esc(n.name)} has enacted ${fmt0(e)} edicts, so it arrives with your next edict.</p><div class="row"><button class="btn ghost" data-act="go" data-v="issues">Open edicts</button></div>`
    :`<p>${p&&p.o===-1?`You vetoed it, so it comes back once you have enacted ${fmt0(at)} edicts.`:`It arrives once you have enacted ${fmt0(at)} edicts.`} ${esc(n.name)} has enacted ${fmt0(e)} so far.</p>
      <span class="bar spx-bar" role="img" aria-label="${fmt0(e)} of ${fmt0(at)} edicts"><i style="width:${(prog*100).toFixed(1)}%"></i></span><div class="row"><button class="btn ghost" data-act="go" data-v="issues">Open edicts</button></div>`;
  return `<header class="vh"><p class="eyebrow">Ministry of Space Affairs</p><h1>Space</h1></header>
    <section class="section spx-lock" aria-labelledby="spx-h"><p class="eyebrow">Not open yet</p><h2 class="h2" id="spx-h">Nobody in ${esc(n.name)} has the Moon as their job</h2>
    <p>The Space page opens with an edict, and whatever you decide in it opens the page.</p>${st}
    <h3 class="lbl-h">Waiting here</h3><ul class="spx-list"><li>A space agency, run by Dr. Lyra Okafor from a borrowed classroom</li><li>Missions that light up a black chart of the Moon, a sector at a time</li><li>Fourteen letters from Mission Control, from your ${fmt0(MC_GATE[0])}th enacted edict</li><li>Much later, a colony on the Moon itself, then Mars and the asteroid belt</li></ul></section>`;
}
spView=(f=>function(now){
  const n=S.nation;now=now||Date.now();if(n&&!n.npc&&!spxObs()&&!spOpen(n,now))return spxClosed(n,now);
  const h=f.apply(this,arguments);if(!n||n.npc||spxObs()||cellOf(n.loc)<0||S.spBody==='mars'||S.spBody==='belt'||typeof h!=='string')return h;
  return h.replace('</header>',()=>`<p class="spx-tour"><button type="button" class="tut-q" data-act="tut-guide" data-g="s" aria-label="Take the tour of the Space page"><span class="tut-qi" aria-hidden="true">?</span>Tour of this page</button></p></header>`);
})(spView);
/* the founding form offers the team the prelude backed */
mcAgencyHTML=(f=>function(n,now){
  const w=mcOf(n),p=spPre(n),tm=!w||w.a||!p||p.o<0?'':SPX_TEAM[p.o];if(tm&&!S.mcTeam)S.mcTeam=tm;
  const h=f.apply(this,arguments);if(!tm)return h;
  return h.replace('<fieldset class="mc-teams">',m=>`<p class="hint spx-backed">Class 4B’s letter is pinned above her desk. Your edict backed <b>${esc(spxTeamN(tm))}</b>, so it is chosen below; any of the three will do.</p>`+m);
})(mcAgencyHTML);

/* ── the prelude on the Edicts desk: Mission Control's gold, and a way on to the Space page ── */
issuesView=(f=>function(v,now){
  const h=f.apply(this,arguments),x=v&&v.inbox&&v.inbox.find(e=>e.id===SPX_ID);if(!x||typeof h!=='string')return h;
  return h.replace(new RegExp(`<li class="issue-item([^"]*)"><button class="issue-card" (data-act="open" data-id="${SPX_ID}" data-at="${x.at}")><span class="edict-tags">`),
    (m,cls,a)=>`<li class="issue-item mc-item${cls}"><button class="issue-card mc-card" ${a}><span class="edict-tags">${spxTag()}`);
})(issuesView);
issueView=(f=>function(v){
  if(S.openIssue!==SPX_ID||!S.nation)return f.apply(this,arguments);
  return f.apply(this,arguments).replace('<article class="paper edict">','<article class="paper edict mc-paper">')
    .replace('<p class="form-code">',()=>`<p class="form-code">${spxTag()} `)
    .replace(/<div class="issue-foot">[\s\S]*?<\/div>/,()=>`<div class="issue-foot"><button class="btn ghost" data-act="dismiss" data-id="${SPX_ID}" aria-label="Veto: put the question off">Veto</button><span class="hint">Any answer opens the Space page. A veto puts the question off until you have enacted ${SPX_AGAIN} more edicts.</span></div>`);
})(issueView);
resultView=(f=>function(){
  const r=S.result,n=S.nation,o=r&&r.id===SPX_ID&&MC_STORY.pre.o[r.o];if(!o||!n)return f.apply(this,arguments);
  const tm=spxTeamN(o.tm);
  return f.apply(this,arguments).replace('<article class="paper result edict">','<article class="paper result edict mc-paper">')
    .replace('<p class="form-code">',()=>`<p class="form-code">${spxTag()} `)
    .replace(/(<p class="result-fx">[\s\S]*?<\/p>)/,m=>`${m}<div class="ws-out mc-out spx-out"><h2 class="lbl-h">From the Ministry of Space Affairs</h2><p>${esc(fill(o.r,n,r.ctx))}</p>
      <p><b>The Space page is open.</b> Found the space agency there; ${esc(tm)}, the team your answer backed, is chosen already. A short tour shows you round the page.</p>
      <div class="row"><button type="button" class="btn" data-act="go" data-v="space">Open the Space page</button></div></div>`);
})(resultView);
/* the bell, for a fortnight: the page opened */
NOTIF_SOURCES.push((n,now)=>{const p=spPre(n),w=mcOf(n);if(!p||p.o<0||n.npc||p.t<now-14*DAY||p.t>now)return [];
  return [{t:p.t,k:'space',kl:'Space',txt:w&&w.a?'The Space page is open.':'The Space page is open: found your space agency there.',go:'space'}];});

/* ── the tour: guide 's' of the space guides ── */
/* due on the open Space page with the agency on screen (its first visit, or the first after this tour arrived) */
function spTourDue(n,t){
  return !spxObs()&&S.view==='space'&&S.spBody!=='mars'&&S.spBody!=='belt'&&cellOf(n.loc)>=0&&spOpen(n,t)&&!!document.getElementById('mc-agency');
}
/* the missions under way: the heading and its list */
const spxJobs=()=>{const h=document.getElementById('mc-under');return h&&h.closest('#mc-agency')?[h,h.nextElementSibling].filter(Boolean):null;};
const spxNext=n=>{try{const w=mcOf(n);if(!w||!w.a)return null;return mcNextStep(n,Date.now());}catch(e){return null;}};
const spxPlain=s=>String(s||'').replace(/^Next:\s*/,'').replace(/\.$/,'');
/* the tour follows the page's parts: the road, the tiles, the tabs, then Mission Control and the map (each step opens
   the tab its target is on: tg.sub, tg.layer) */
TUT_GUIDES.s={nm:'the Space page',bt:'The Space page',sh:'Tour',p:[
  {h:'Your space programme',tg:{b:'moon',pg:1,r:'road',sel:['.sp-road','#mc-agency']},
    p:()=>{const n=S.nation;return `<p>This page is ${esc(n.name)}’s space programme. It starts small: Dr. Lyra Okafor, one desk and one mission at a time. Much later the Lunar Colony wonder lands your people on the Moon that every nation shares, then Mars, then the asteroid belt.</p><p>The road at the top shows every step of the way. The lit step is the one you are on, with what it needs written under it.</p>`;},
    f:()=>{const L=tutCall(()=>spRoadSteps(S.nation,Date.now()),[]),i=L.findIndex(x=>!x.ok);return [['Director','Dr. Lyra Okafor'],['Now',i>=0?`step ${i+1} of ${L.length}, ${L[i].t.toLowerCase()}`:'']];}},
  {h:'At a glance',tg:{b:'moon',pg:1,r:'stat',sel:['.sp-stat','.sp-sub']},
    p:()=>document.querySelector('.sp-stat')?`<p>These tiles count what needs a look: mission slots in use, the survey queue, finds to bring home, the next letter from Dr. Okafor, how much of the Moon is charted. Select one to go straight to it.</p><p>Once you have a colony, its people and the expansion points waiting to be spent join them.</p>`
      :`<p>Once the agency is working, a row of tiles appears here: mission slots in use, the survey queue, finds to bring home, the next letter from Dr. Okafor. Select one to go straight to it.</p>`,
    f:()=>[]},
  {h:'Three tabs',tg:{b:'moon',pg:1,r:'tabs',sel:['.sp-sub']},
    p:()=>`<p><b>Mission Control</b> is the agency: its missions, the next step and everything still under way. <b>Map</b> is the Moon, with a switch between your agency’s own survey and the colonies of every nation. <b>Others</b> lists the colonies already up there, the Lunar Gazette and the space race in your region.</p><p>Mars and the Belt get tabs of their own, above these, once they are near. The page remembers the tab you were on.</p>`,
    f:()=>[['Tabs','Mission Control, Map, Others']]},
  {get h(){const w=mcOf(S.nation);return w&&w.a?'Your teams':'Found the agency';},tg:{b:'moon',pg:1,sub:'mc',r:'teams',sel:['#mc-agency .mc-teams','#mc-agency .mc-tm']},
    p:()=>{const n=S.nation,w=mcOf(n),p=spPre(n);
      if(!w||!w.a)return `<p>Choose the team to fund first, name the agency or keep the name offered, and press <b>Found the agency</b> below the teams. It costs nothing.</p><p>Any team brings back the first picture of the Moon within the hour; the others join later.${p&&p.o>=0?` Your edict backed ${esc(spxTeamN(SPX_TEAM[p.o]))}, so it is chosen already.`:''}</p>`;
      const has=MC_TEAM_KEYS.filter(k=>w.a.tm[k]),miss=MC_TEAM_KEYS.filter(k=>!w.a.tm[k]);
      return `<p>${esc(cap1(mcAgName(w.a.nm)))} has ${esc(list(has.map(spxTeamN)))}.${miss.length?` ${esc(list(miss.map(spxTeamN)))} ${miss.length===1?'joins':'join'} when a mission needs ${miss.length===1?'it':'them'}: the next step, or the mission itself, has the button that funds ${miss.length===1?'it':'them'}.`:' All three teams are working.'}</p><p>Science & Survey looks and plans, Flight Operations flies, and Engineering & Logistics builds. Each team flies one mission at a time.</p>`;},
    f:()=>{const w=mcOf(S.nation);return w&&w.a?MC_TEAM_KEYS.filter(k=>!w.a.tm[k]).map(k=>[MC_TEAMS[k].n,costText(MC_TEAMS[k].cost)]):[];}},
  {h:'Under way',tg:{b:'moon',pg:1,sub:'mc',r:'jobs',sel:[spxJobs,'#mc-agency .mc-teams']},
    p:()=>`<p>A mission is paid from your stockpile when it starts and takes real time, like a building, so it finishes while you are away. <b>Under way</b> lists everything with a clock in one place, the soonest first: missions, the survey queue, the agency’s buildings in your cities, the Lunar Colony wonder, and later your colony’s buildings.</p><p>The agency has one mission slot. Mission Control, a building for one of your cities, adds a second.</p>`,
    f:()=>[['First assignment','under an hour'],['Mission slots','1, or 2 with Mission Control'],['While you are away','missions still finish']]},
  {h:'What to do now',tg:{b:'moon',pg:1,sub:'mc',r:'next',sel:['#mc-agency .mc-next','#mc-agency .mc-found .row','#mc-agency']},
    p:()=>{const n=S.nation,w=mcOf(n),nx=spxNext(n);
      if(!w||!w.a)return `<p><b>Found the agency.</b> Choose a team above and press <b>Found the agency</b>. A box then appears here with the team’s first assignment and a button to start it.</p><p>From then on that box always names the next thing the programme needs, with the button that does it.</p>`;
      const now=Date.now(),more=MC_CHAIN.filter(k=>!mcDone(n,k,now)&&!w.ms[k]&&!mcStartProblem(n,k,now)).length>1;
      const bl=`<p>When it needs a building (Mission Control, the Deep Space Tracking Station from ${fmtPopShort(bldUnlockAt('dsts'))} people, the Robotics and Landing Lab, the Crew and Habitat Centre), the box has a button that starts it in a city with room. A few steps can be hurried with mandate: look for <b>Faster with mandate</b>.</p>`;
      return (nx?`<p>This box always names the next thing the programme needs, with the button that does it. Now: <b>${esc(spxPlain(nx.t))}</b>.${nx.rv?` It will show ${esc(nx.rv)} on the chart.`:''}${more?' Other missions you could start are folded under it.':''}</p>`
        :`<p>Nothing is waiting on you: the programme is flying. When a mission comes home, the next step appears here, with the button that does it.</p>`)+bl;},
    f:()=>{const n=S.nation,w=mcOf(n),nx=spxNext(n);return [['Next',!w||!w.a?'found the agency':nx?spxPlain(nx.t):'wait for the missions under way']];}},
  {h:'The map',tg:{b:'moon',pg:1,sub:'map',layer:'survey',r:'chart',sel:['.mc-chart .sp-wrap','.mc-chart','.sp-layout .ml-map .sp-wrap']},
    p:()=>{const n=S.nation,acc=tutCall(()=>spAccess(n,'moon',Date.now()),false);
      return `<p>Under <b>My survey</b>, your agency’s own chart of the Moon starts black. Each mission lights part of it: a thin crescent first, then the near side from orbit, a belt round the far side, the poles and three candidate landing sites, and at last the ground around the site you choose. With a Deep Space Tracking Station, select any sector to chart it.</p><p><b>Colonies</b>, beside it, is the Moon every nation shares. ${acc?'Your Lunar Colony is complete: it is where you land and grow your colony.':'It is where you land, once the Lunar Colony wonder is complete.'}</p>`;},
    f:()=>{const n=S.nation,L=tutCall(()=>mcReveal(n,Date.now()),[]);return [['Sectors',fmt0(MC_SEC)],['Seen so far',`${fmt0(L.filter(v=>v>0).length)} of ${fmt0(MC_SEC)}`]];}},
  {h:'Letters, and folded sections',tg:{b:'moon',pg:1,sub:'mc',r:'story',sel:['#mc-agency .mc-story','#mc-agency']},
    p:()=>{const e=mcEdicts(S.nation);return `<p>Dr. Okafor writes fourteen letters as the programme reaches each step. The first can arrive once you have enacted ${fmt0(MC_GATE[0])} edicts (you have enacted ${fmt0(e)}); each later one waits for its mission and for more edicts. They come to your Edicts desk with a gold border, and a veto never stops the missions.</p><p>Further down, Charting the Moon, the outpost and the landing sites open and close with a click and stay as you leave them; <b>Done so far</b> keeps what is finished. That is the tour. <b>Tour of this page</b>, at the top, brings it back.</p>`;},
    f:()=>[['Letters','14, each with a gold border'],['The first',`from ${fmt0(MC_GATE[0])} enacted edicts`]]}
]};
/* the picture a step shows when the page is not on screen: the Space page, top to bottom, with its part lit */
const SPX_WHERE={road:'the road, at the top',stat:'the row of tiles under the road',tabs:'the tabs Mission Control, Map and Others',teams:'Mission Control, the agency’s teams',jobs:'Mission Control, Under way',next:'Mission Control, the next step under the missions',chart:'Map, My survey',story:'Mission Control, the row of letter dots'};
function spTourFig(P){
  const R=P.tg.r,n=S.nation,on=k=>k===R?' class="on"':'';
  const svg=`<svg viewBox="0 0 220 120" aria-hidden="true" focusable="false"><rect x="8" y="3" width="70" height="7" rx="2"/>
    <rect${on('road')} x="8" y="14" width="204" height="12" rx="3"/><rect${on('stat')} x="8" y="30" width="48" height="10" rx="2"/><rect${on('stat')} x="60" y="30" width="48" height="10" rx="2"/><rect${on('stat')} x="112" y="30" width="48" height="10" rx="2"/>
    <rect${on('tabs')} x="8" y="45" width="42" height="7" rx="3.5"/><rect${on('tabs')} x="54" y="45" width="22" height="7" rx="3.5"/><rect${on('tabs')} x="80" y="45" width="28" height="7" rx="3.5"/>
    <rect${on('chart')} x="8" y="56" width="204" height="60" rx="3"/>${R==='chart'?'':`<rect${on('teams')} x="14" y="61" width="120" height="5" rx="2"/><rect${on('story')} x="14" y="70" width="96" height="5" rx="2"/><rect${on('jobs')} x="14" y="79" width="192" height="12" rx="2"/><rect${on('next')} x="14" y="96" width="192" height="12" rx="2"/>`}</svg>`;
  const open=!!n&&spOpen(n),can=open&&cellOf(n.loc)>=0;
  const why=!n?'':!open?`It opens with an edict once you have enacted ${fmt0(spPreAt(n))} edicts.`:'Settle your capital first: your first edict asks where.';
  return `<figure class="tut-fig">${svg}<figcaption>On the Space page: ${esc(SPX_WHERE[R]||'the page')}. ${can?`<button type="button" class="linkish" data-act="tut-g-there">Show me</button>`:esc(why)}</figcaption></figure>`;
}

/* ── How to play: the Space page in a few steps ── */
HELP_EXT.push({k:'space-page',t:'The Space page, step by step',body:n=>{const m=spLunarAt();return `<p>The Space page is your nation’s space programme. It opens with an edict, “${esc(MC_STORY.pre.t)}”, which arrives once you have enacted ${fmt0(SPX_AT)} edicts: whatever you answer opens the page, and a veto puts the question off for ${SPX_AGAIN} more edicts. Until then Space is not in the menu.</p>
  <ol class="spx-help-l">
    <li><b>Found the agency.</b> Name it, choose a first team and press Found the agency. It costs nothing, and the team your edict backed is chosen already.</li>
    <li><b>Start the first assignment.</b> Every team’s first assignment brings back the first picture of the Moon within the hour.</li>
    <li><b>Follow the road and the next step.</b> The road at the top of the page shows every step to the Moon, Mars and the Belt. On the Mission Control tab, the box under Under way names what the programme needs next, with the button that does it, and the tiles under the road count what needs a look.</li>
    <li><b>Build Mission Control</b> in one of your cities, for a second mission slot. The tracking station, the robotics lab and the crew centre follow as your population grows.</li>
    <li><b>Watch the chart.</b> Each mission lights more of the black survey chart of the Moon, on the Map tab under My survey.</li>
    <li><b>Answer Dr. Okafor’s letters</b> on the Edicts page, from your ${fmt0(MC_GATE[0])}th enacted edict. They have a gold border.</li>
    <li><b>Set up an outpost</b> at the cargo lander’s beacon: one tile of the shared Moon held for you, with room for a smelter or an extractor.</li>
    <li><b>Build the Lunar Colony</b> once the habitat test has flown${m?` and you have ${fmtPopShort(m.p)} people`:''}, and land on the Moon that every nation shares.</li>
  </ol>
  <p>The first time you open the page, a short tour points at each of these.</p>
  ${n&&!n.npc?`<div class="tut-hb"><button type="button" class="btn ghost small-btn" data-act="tut-guide" data-g="s"><span class="tut-qi" aria-hidden="true">?</span>Take the tour</button></div>`:''}`;}});

/* ───────── the Moon in midgame ─────────
   The Lunar Colony opens with Mission Control's first habitat test (LUNAR_MS) and the people of its milestone (100
   million), not at five billion. Before it, the beacon of the cargo landing can become an outpost: n.sp.op = {t, c, b},
   one tile of the shared Moon that holds the site (it replays as a colony of one tile without people, so every other
   landing keeps SP_GAP from it) and may run one Regolith Smelter or Helium-3 Extractor at SP_INC_MIN of its output.
   When the wonder is complete the colony opens there: spLand keeps the outpost's time, tile and building and notes the
   crew's landing (ld) and the people at home (lp). The first colony on the Moon, and the first of each region, reach the
   bell, the Dispatch and the region's Happenings; the Space page lists the region's space race. */
const LUNAR_MS='hab';
function lunarOpen(n,t){
  t=t||Date.now();if(!n)return false;
  if(cityList(n).some(c=>(c.b||[]).some(b=>b.k==='lunar')))return true;
  if(popNow(n,t)<bldUnlockAt('lunar')-1e-9)return false;
  try{return mcDone(n,LUNAR_MS,t);}catch(e){return false;}
}
bldUnlocked=(f=>function(n,key){if(key==='lunar'&&n&&!n.npc)return lunarOpen(n);return f.apply(this,arguments);})(bldUnlocked);
buildProblem=(f=>function(n,ct,key){const r=f.apply(this,arguments);
  if(key==='lunar'&&r&&r.k==='lock'&&n&&!n.npc){const p=bldUnlockAt('lunar');r.t=popNow(n)<p-1e-9?`Unlocks at ${fmtPopShort(p)} people, once Mission Control has flown its first habitat test.`:'Unlocks once Mission Control has flown its first habitat test, on the Space page.';}
  return r;})(buildProblem);
/* the teaser's checklist: the habitat test, and the outpost (optional) */
function spTzSteps(n,now,step){
  let hab=false,cargo=false;try{hab=mcDone(n,LUNAR_MS,now);cargo=mcDone(n,'cargo',now);}catch(e){}
  const op=n.sp&&n.sp.op,go='<button class="linkish" data-act="tut-go" data-v="space" data-to="mc-agency">Mission Control</button>';
  return step(hab,'Fly Mission Control’s first habitat test',hab?'Done.':`It follows the cargo landing and needs the Crew and Habitat Centre (from ${fmtPopShort(bldUnlockAt('crewc'))} people). ${go}`)
    +step(!!op,'Optional: set up an outpost at the cargo beacon',op?`Done: ${esc(spWhere(SPB.moon,op.c))}.`:cargo?`Your beacon is waiting. ${go}`:'After the cargo landing: one tile of the Moon held for you, with room for a smelter or an extractor.');
}

/* ── the outpost ── */
function spOpProblem(n,c,now){
  now=now||Date.now();const B=SPB.moon;
  if(!n||n.npc)return 'Found a nation first.';
  if(n.sp&&n.sp.moon)return 'You already have a colony on the Moon.';
  if(n.sp&&n.sp.op)return 'You already have an outpost on the Moon.';
  let cargo=false;try{cargo=mcDone(n,'cargo',now);}catch(e){}if(!cargo)return 'The outpost starts from the beacon of Mission Control’s cargo landing.';
  if(!(c>=0&&c<B.N))return 'Mission Control has no landing site yet.';
  const t=spT(B,c);if(spNoLand(B,t))return t===3?'A crater rim is no place for an outpost.':'The mountains are too steep for an outpost.';
  /* the outpost's one building needs ground a smelter or an extractor can work (not the ice, which is for an Ice Mine) */
  if(!SP_OP_K.some(k=>{const D=SP_BLDS.moon[k];return !(D.on&&!D.on.includes(t))&&!(D.no&&D.no.includes(t));}))return 'The ice in eternal shadow is for an Ice Mine: an outpost needs ground a smelter or an extractor can work.';
  const W=spWorld(B),o=W.own[c];if(o>=0)return `That tile belongs to the ${W.cols[o].op?'outpost':'colony'} of ${W.cols[o].name}.`;
  for(const x of spRing(B,c,SP_GAP)){const i=W.own[x];if(i>=0)return `That is too close to the ${W.cols[i].op?'outpost':'colony'} of ${W.cols[i].name}.`;}
  return '';
}
/* where the outpost goes: the preferred landing site, or the nearest free tile to it that its building can work (-1:
   none within 12 tiles); the colony can claim the ice beside it later */
function spOpSpot(n,now){
  const B=SPB.moon,pf=mcPrefTile(n);if(!(pf>=0))return -1;if(!spOpProblem(n,pf,now))return pf;
  for(let R=1;R<=12;R++)for(const c of spRing(B,pf,R))if(!spOpProblem(n,c,now))return c;
  return -1;
}
function spOpWhy(n,now){const pf=mcPrefTile(n),p=spOpProblem(n,pf,now);return /^That /.test(p)||!p?'Every tile near the preferred site is taken. Make another candidate site the preferred one.':p;}
function spOpPlace(){
  const n0=S.nation,now=Date.now(),c=spOpSpot(n0,now);if(c<0){S.mcMsg=spOpWhy(n0,now);render();return false;}
  const n=clone(n0);n.sp=n.sp||{};n.sp.op={t:now,c,b:''};S.mcMsg='';commit(n);render();
  toast(`The cargo beacon is now an outpost of ${n.name}, ${spWhere(SPB.moon,c)}. Other colonies must land more than ${SP_GAP} tiles away.`);return true;
}
function spOpBld(n){const op=n&&n.sp&&n.sp.op;if(!op)return null;const bl=spDecB(SPB.moon,op.t,op.b||'');return bl&&bl[0]||null;}
function spOpBuildProblem(n,k,now){
  now=now||Date.now();const B=SPB.moon,op=n&&n.sp&&n.sp.op,D=SP_BLDS.moon[k];
  if(!op)return 'Set up the outpost first.';if(!D||!SP_OP_K.includes(k))return 'An outpost runs a smelter or an extractor.';
  if(op.mv&&op.mv.a>now)return 'Your outpost is on the move. Build when it arrives.';
  if(spOpBld(n))return 'The outpost has room for one building.';
  const t=spT(B,op.c);if(D.on&&!D.on.includes(t))return 'Needs '+list(D.on.map(x=>SP_MOON_T[x].toLowerCase()))+'.';if(D.no&&D.no.includes(t))return 'Not on '+SP_MOON_T[t].toLowerCase()+'.';
  const miss=lacking(spCost(B,k,null),stockNow(n,now));if(miss.length)return 'You need '+list(miss)+' more at home.';
  return '';
}
function spOpBuild(k){
  const n0=S.nation,now=Date.now(),p=spOpBuildProblem(n0,k,now);if(p){S.mcMsg=p;render();return false;}
  const B=SPB.moon,n=clone(n0),st=stockNow(n0,now),cost=spCost(B,k,null);for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const op=n.sp.op;op.b=spEncB([{k,c:op.c,sm:Math.max(0,Math.floor((now-op.t)/SP_MIN)),dm:Math.max(1,Math.ceil(spHours(B,k,null)*60))}]);
  S.mcMsg='';commit(n);render();toast(`${SP_BLDS.moon[k].n} ordered for your outpost. Ready in ${fmtDur(regMs(spHours(B,k,null)*3600e3))}.`);return true;
}
const spOpInc=k=>Object.entries(SP_BLDS.moon[k].inc).map(([r,v])=>`${fmt1(v*SP_INC_MIN)} ${resName(r)}`).join(', ');
function spOpBody(n,now){
  const B=SPB.moon,op=n.sp.op,b=spOpBld(n),st=stockNow(n,now);
  let h=`<p><b>${esc(cap1(spWhere(B,op.c)))}</b> <span class="hint">· ${esc(spTName(B,op.c))} · since ${fmtDate(op.t)}</span></p>`;
  /* on the move (20 Dec 2026): where to, how long, Turn back */
  const m=op.mv;if(m&&m.a>now)h+=`<p class="hint">${m.r?'Turning back':'On the move'}: ${spDist(B,m.f,op.c)} tiles, arriving in ${fmtDur(m.a-now)}.${m.r?'':' <button type="button" class="linkish small" data-act="sp-mv-back">Turn back</button>'}</p>`;
  else if(m&&spMvWait(m,now)>0)h+=`<p class="hint">It can move again in ${fmtDur(spMvWait(m,now))}.</p>`;
  if(b){const D=SP_BLDS.moon[b.k];
    h+=b.d<=now?`<p>${esc(D.n)} <span class="hint">· sends ${esc(spOpInc(b.k))} a day home: ${Math.round(SP_INC_MIN*100)}% of its output, all of it once a colony of ${SP_INC_FULL} million people stands behind it.</span></p>`
      :`<p>${esc(D.n)} <span class="hint">· ready in <span data-live="mc-left" data-d="${b.d}">${fmtDur(b.d-now)}</span></span></p>${mcLive(b.s,b.d)}`;
    h+=spDmBox(B,b,spColony(B,spOpCol(op)),now);}
  else{const opts=SP_OP_K.map(k=>{const D=SP_BLDS.moon[k],p=spOpBuildProblem(n,k,now);
      if(p&&!/^You need/.test(p))return `<li><b>${esc(D.n)}</b> <span class="hint">${esc(p)}</span></li>`;
      return `<li><b>${esc(D.n)}</b><span class="hint">${esc(spOpInc(k))} a day at home · ${spHours(B,k,null)} h, shipping included</span><span class="opt-c">${mcCostHTML(spCost(B,k,null),st)}</span><button type="button" class="btn ghost small-btn" data-act="sp-op-build" data-k="${k}"${p?' disabled':''}>Build</button></li>`;}).join('');
    h+=`<p class="hint">One building fits. It sends ${Math.round(SP_INC_MIN*100)}% of what it would send from a grown colony.</p><ul class="mc-avail mc-opb">${opts}</ul>`;}
  h+=spLunarDone(n,now)?`<div class="row"><button type="button" class="btn small-btn" data-act="sp-land-op"${lacking(SP_LANDC.moon,st).length?' disabled':''}>Open the colony here</button>${mcNextCost(SP_LANDC.moon,st)}</div>`
    :`<p class="hint">When the Lunar Colony wonder is complete, your colony opens here and keeps the building.</p>`;
  return `<div class="mc-op">${h}</div>`;
}
function mcOutpostHTML(n,now){
  if(!n||n.npc||(n.sp&&n.sp.moon))return '';const op=n.sp&&n.sp.op;let cargo=false;try{cargo=mcDone(n,'cargo',now);}catch(e){}
  if(!op&&!cargo)return '';if(op)return spOpBody(n,now);
  const c=spOpSpot(n,now),pf=mcPrefTile(n),B=SPB.moon;
  return `<div class="mc-op"><p>The cargo lander’s beacon is still sending. Make it an outpost of ${esc(n.name)}: one tile of the Moon that every nation shares, held for you until the Lunar Colony is ready, with room for a Regolith Smelter or a Helium-3 Extractor. Other colonies must land more than ${SP_GAP} tiles away.</p>
    ${c>=0?`<p class="hint">Site: ${esc(spWhere(B,c))}, ${esc(spTName(B,c).toLowerCase())}${c!==pf?' (the nearest free tile to the preferred site that a smelter or an extractor can work)':''}.</p><div class="row"><button type="button" class="btn small-btn" data-act="sp-op-place">Set up the outpost</button></div>`:`<p class="hint">${esc(spOpWhy(n,now))}</p>`}</div>`;
}
function spOpPanel(B,now){const n=S.nation,sel=S.spSel&&S.spSel.b==='moon'?S.spSel.c:-1,op=n.sp.op;let mv='';
  if(sel>=0&&sel!==op.c&&!(op.mv&&op.mv.a>now)){let o=0;try{o=spWorld(B).own[sel];}catch(e){}if(o<0)mv=spTileInfo(B,sel,spWorld(B),null,now)+spOpMvBox(sel,now);}
  return `<p class="eyebrow">Your outpost on the Moon</p><h3 class="sp-ph">The outpost of ${esc(n.name)}</h3>${spOpBody(n,now)}${mv?`<div class="sp-tile" id="sp-tile">${mv}</div>`:'<p class="hint">Select a free tile on the map to move the outpost there.</p>'}`;}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='sp-op-place'){spOpPlace();return;}
  if(a==='sp-op-build'){spOpBuild(el.dataset.k);return;}
  if(a==='sp-land-op'){const n=S.nation,op=n&&n.sp&&n.sp.op;if(!op)return;const p=spLandProblem(SPB.moon,op.c);if(p){S.mcMsg=p;S.spMsg=p;render();return;}spLand(SPB.moon,op.c);return;}
});

/* ── firsts on the Moon: the first colony of all (the rule of sp-moon-first: landing minute, then the lower id) and
   the first of each region (by the region the nation is in now) ── */
const SPF={k:-1,v:null,sig:''};
function spFirsts(){
  const W=spWorld(SPB.moon);if(SPF.v&&SPF.k===W.ver&&SPF.w===W)return SPF.v;
  const m=C=>Math.floor((C.land-SP_EP)/SP_MIN),before=(a,b)=>m(a)<m(b)||(m(a)===m(b)&&a.id<b.id);
  let world=null;const reg={};
  for(const C of W.cols){if(!C.ok||C.op)continue;if(!world||before(C,world))world=C;if(C.reg&&(!reg[C.reg]||before(C,reg[C.reg])))reg[C.reg]=C;}
  const v={world,reg},sig=(world?world.id:'')+'|'+Object.keys(reg).sort().map(r=>r+':'+reg[r].id).join(',');
  /* the Dispatch keeps its editions until something it reads changes */
  if(sig!==SPF.sig){SPF.sig=sig;try{dspXRev++;}catch(e){}}
  SPF.k=W.ver;SPF.w=W;SPF.v=v;return v;
}
const spRegName=r=>{const R=REG_BY_ID[r];return R?R.name:'the region';};
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc)return [];const F=spFirsts(),out=[],since=Math.max(now-14*DAY,n.founded||0),fresh=C=>C&&C.land>=since&&C.land<=now;
  const w=F.world,r=F.reg[REG.id];
  if(fresh(w))out.push({t:w.land,k:'space',kl:'Space',go:'space',txt:w.me?'Your settlers are the first on the Moon, before every nation of every region.':`${w.name}${w.reg!==REG.id?' ('+spRegName(w.reg)+')':''} has landed the first colony on the Moon.`});
  if(fresh(r)&&r!==w)out.push({t:r.land,k:'space',kl:'Space',go:'space',txt:r.me?`Your colony is the first of ${spRegName(REG.id)} on the Moon.`:`${r.name} has landed the first colony of ${spRegName(REG.id)} on the Moon.`});
  return out;
});
try{if(!DSP_GO.space)DSP_GO.space='Space';}catch(e){}
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id))return [];const from=+ctx.from||0,to=+ctx.to||0,F=spFirsts(),out=[],inW=C=>C&&C.land>=from&&C.land<=to;
  const w=F.world,r=F.reg[REG.id],rn=spRegName(REG.id);
  if(inW(w))out.push({t:w.land,sec:'front',w:10,k:'moonfirst:w:'+w.id,who:[w.id],go:'space',h:`${w.name} lands the first colony on the Moon`,
    b:`Settlers of ${w.name}${w.reg!==REG.id?', in '+spRegName(w.reg)+',':''} have set down ${spWhere(SPB.moon,w.c)}, the first of any nation of any region. Every later landing must keep its distance, and the best maria are being looked at very hard.`});
  if(inW(r)&&r!==w)out.push({t:r.land,sec:'world',w:8,k:'moonfirst:r:'+REG.id+':'+r.id,who:[r.id],go:'space',h:`${r.name} puts ${rn} on the Moon`,
    b:`The first colony of ${rn} has landed ${spWhere(SPB.moon,r.c)}. The census office has opened a new page and is not sure which column to use.`});
  return out;
});
HAP_SOURCES.push((x,now)=>{
  if(!x||!x.id||!x.n)return [];const F=spFirsts(),w=F.world,r=F.reg[REG.id],me=x.me?myId():x.id,nm=nationLink(x.id,x.n.name,x.me);
  if(w&&w.id===me&&w.land<=now)return [{t:w.land,txt:`${nm} landed the first colony on the Moon, before every nation of every region.`}];
  if(r&&r.id===me&&r.land<=now)return [{t:r.land,txt:`${nm} landed the first colony of ${esc(spRegName(REG.id))} on the Moon.`}];
  return [];
});

/* ── the space race in the region: Space Ports, the Lunar Colony, outposts and colonies ── */
function spRaceRows(now){
  const n=S.nation,W=spWorld(SPB.moon),M=spWorld(SPB.mars),rows=[];
  for(const x of allNations()){if(x.npc)continue;const m=x.me?n:x.n;if(!m)continue;const sp=m.sp||{},id=x.me?myId():x.id;
    const bs=k=>{let st=0;for(const c of cityList(m))for(const b of c.b||[])if(b.k===k)st=Math.max(st,b.d<=now?2:1);return st;};
    let rank=0,what='';
    if(sp.mars){const C=M.byId[id];rank=6;what='On Mars'+(C&&C.ok?` · ${C.held.length} ${C.held.length===1?'tile':'tiles'}`:'');}
    else if(sp.moon){const C=W.byId[id];rank=5;what='On the Moon'+(C&&C.ok?` · ${C.held.length} ${C.held.length===1?'tile':'tiles'} · ${spPeople(spPop(C.colony,now))}`:'');}
    else if(sp.op){const L=bs('lunar');rank=4+L*0.1;what=L===2?'Outpost on the Moon · Lunar Colony complete':L===1?'Outpost on the Moon · building the Lunar Colony':'Outpost on the Moon';}
    else{const L=bs('lunar');if(L){rank=3+L*0.1;what=L===2?'Lunar Colony complete':'Building the Lunar Colony';}else if(bs('spaceport')===2){rank=2;what='Space Port';}else continue;}
    let pop=0;try{pop=popNow(m,now);}catch(e){}
    rows.push({x,m,rank,what,pop});}
  return rows.sort((a,b)=>b.rank-a.rank||b.pop-a.pop);
}
function spRaceHTML(now){
  const all=spRaceRows(now);if(!all.length)return '';let rows=all.slice(0,12);const mine=all.find(r=>r.x.me);if(mine&&!rows.includes(mine))rows.push(mine);
  return `<section class="section sp-race"><h2 class="h2">The space race in ${esc(spRegName(REG.id))}</h2><p class="hint">How close the nations of your region are to the Moon: a Space Port, the Lunar Colony, an outpost, a colony.</p>
    <ol class="sp-race-l">${rows.map(r=>`<li class="${r.x.me?'me':''}"><span class="sp-race-n">${r.x.me?`<b>${esc(r.m.name)}</b>`:nationLink(r.x.id,r.m.name,false)}</span><span class="hint">${esc(r.what)}</span></li>`).join('')}</ol>${all.length>rows.length?`<p class="hint">And ${all.length-rows.length} more.</p>`:''}</section>`;
}
spView=(f=>function(now){const h=f.apply(this,arguments);try{const n=S.nation,t=now||Date.now();if(n&&!n.npc&&spOpen(n,t))return h+spRaceHTML(t);}catch(e){}return h;})(spView);

/* ───────── the Space page, simpler (21 Nov 2026) ─────────
   The player's Space page in parts, rather than one long column: the road from the agency to the Belt at the top
   (spRoadHTML), a row of tiles for what needs a look (spStatHTML), the Mars and Belt tabs only once they are near
   (spBodyTabs), then tabs for the body's parts: Mission Control · Map · Others on the Moon, Map · Others on Mars. The Moon
   has one map, with a switch between the colonies every nation shares and the agency's own survey. Which tab, which map
   and which sections were left open are remembered per player (localStorage edictum.spui.<uid>), and the page's long
   introduction shows on the first visit only. Observers, computer nations and nations without a capital keep the page
   as it was drawn before (the wrappers above). */
const SPUI={k:'',v:null,intro:false};
function spUi(){
  let id='local';try{id=String(myId()||'local');}catch(e){}const k='edictum.spui.'+id;
  if(SPUI.k!==k){let v=null;try{v=JSON.parse(localStorage.getItem(k)||'null');}catch(e){v=null;}
    SPUI.k=k;SPUI.intro=false;SPUI.v=v&&typeof v==='object'&&!Array.isArray(v)?v:{};for(const f of ['s','o'])if(!SPUI.v[f]||typeof SPUI.v[f]!=='object')SPUI.v[f]={};}
  return SPUI.v;
}
function spUiSave(){try{localStorage.setItem(SPUI.k,JSON.stringify(SPUI.v));}catch(e){}}
const SP_SUBS={moon:[['mc','Mission Control'],['map','Map'],['col','Colony'],['oth','Others']],mars:[['map','Map'],['col','Colony'],['oth','Others']]};
/* the tabs a nation sees on a body: Colony only once it has a colony there (or, on the Moon, an outpost) */
const spSubsOf=(b,n)=>(SP_SUBS[b]||SP_SUBS.moon).filter(x=>x[0]!=='col'||!!(n&&n.sp&&(n.sp[b]||(b==='moon'&&n.sp.op))));
const spBodyKey=()=>S.spBody==='mars'?'mars':'moon';
/* the tab is remembered apart before and after the landing, so a new colony opens on its map */
const spSubKey=(b,n)=>b+(n&&n.sp&&n.sp[b]?'1':'0');
function spSub(b,n){n=n||S.nation;const L=spSubsOf(b,n),v=spUi().s[spSubKey(b,n)];if(L.some(x=>x[0]===v))return v;return b==='moon'&&!(n&&n.sp&&n.sp.moon)?'mc':'map';}
function spSubSet(b,v,n){n=n||S.nation;if(!(SP_SUBS[b]||[]).some(x=>x[0]===v))return;spUi().s[spSubKey(b,n)]=v;spUiSave();}
/* the Moon's one map: the colonies, or the agency's survey (remembered apart before and after the Lunar Colony) */
const spHasSurvey=(n,now)=>!spAccess(n,'moon',now)||!!(mcOf(n)&&mcOf(n).a);
function spLayer(n,now){n=n||S.nation;now=now||Date.now();if(!spHasSurvey(n,now))return 'cols';const acc=spAccess(n,'moon',now),v=spUi()['l'+(acc?1:0)];return v==='cols'||v==='survey'?v:acc?'cols':'survey';}
function spLayerSet(v,n){
  n=n||S.nation;if(v!=='cols'&&v!=='survey')return;const acc=spAccess(n,'moon',Date.now()),u=spUi();
  /* both show the same Moon: the view stays where it was when the map switches */
  try{const V=S.spV||(S.spV={}),from=v==='survey'?V.moon:V.moonchart;if(from)V[v==='survey'?'moonchart':'moon']={z:from.z,cx:from.cx,cy:from.cy};}catch(e){}
  u['l'+(acc?1:0)]=v;spUiSave();
}
/* the sections of Mission Control: open or closed as the player left them (the charting and the outpost open at first) */
const SP_SEC_OPEN={chart:1,op:1};
function spSecOpen(k){const o=spUi().o;return typeof o[k]==='boolean'?o[k]:!!SP_SEC_OPEN[k];}
function spSecSet(k,v){spUi().o[k]=!!v;spUiSave();}
function spSec(k,title,sum,body,id){return `<details class="sp-sec" id="${id}" data-sps="${k}"${spSecOpen(k)?' open':''}><summary><span class="sp-sec-t">${esc(title)}</span>${sum?`<span class="sp-sec-s">${esc(sum)}</span>`:''}</summary><div class="sp-sec-b">${body}</div></details>`;}
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.matches&&d.matches('details[data-sps]')&&spSecOpen(d.dataset.sps)!==d.open)spSecSet(d.dataset.sps,d.open);},true);

/* ── the head: the long introduction on the first visit only, and the tour on the Moon ── */
const SP_INTRO='<p>One Moon and one Mars for the whole known world: nations from every region land on the same maps and race for the same ground. There is no war in space. The Outer Space Treaty forbids it, and the insurers would never allow it.</p>';
function spHeadHTML(b){
  const u=spUi();if(!u.i){u.i=1;spUiSave();SPUI.intro=true;}
  return `<header class="vh"><p class="eyebrow">Ministry of Space Affairs</p><h1>Space</h1>${SPUI.intro?SP_INTRO:''}${b==='moon'?'<p class="spx-tour"><button type="button" class="tut-q" data-act="tut-guide" data-g="s" aria-label="Take the tour of the Space page"><span class="tut-qi" aria-hidden="true">?</span>Tour of this page</button></p>':''}</header>`;
}

/* ── the road: every step from the agency to the Belt, the current one lit, with what it needs ── */
const SP_ROAD=[['agency','Agency','Found the space agency'],['img','First picture','The first picture of the Moon'],['orb','In orbit','Into orbit round the Moon'],['cargo','Cargo landing','The first cargo landing'],
  ['hab','Habitat test','The first habitat test'],['lunar','Lunar Colony','The Lunar Colony wonder'],['land','On the Moon','Land on the Moon'],['sp','Starport','A Starport on the Moon'],
  ['mars','On Mars','Land on Mars'],['os','Olympus Spaceport','The Olympus Spaceport'],['belt','The Belt','The Belt Expedition']];
function spRoadSteps(n,now){
  const w=mcOf(n),T=f=>{try{return !!f();}catch(e){return false;}};
  const d={agency:!!(w&&w.a),img:T(()=>mcImg(n,now)),orb:T(()=>mcDone(n,'orb',now)),cargo:T(()=>mcDone(n,'cargo',now)),hab:T(()=>mcDone(n,LUNAR_MS,now)),
    lunar:T(()=>spAccess(n,'moon',now)),land:!!(n.sp&&n.sp.moon),sp:T(()=>spAccess(n,'mars',now)),mars:!!(n.sp&&n.sp.mars),os:T(()=>btReady(n,now)),belt:!!n.belt};
  /* a later step done counts every step before it (a colony landed before Mission Control existed, say) */
  const out=SP_ROAD.map(([k,l,t])=>({k,l,t,ok:!!d[k]}));for(let i=out.length-2;i>=0;i--)if(out[i+1].ok)out[i].ok=true;
  return out;
}
const spBar=f=>`<span class="bar sp-bar"><i style="width:${(clamp(f,0,1)*100).toFixed(1)}%"></i></span>`;
const spJumpBtn=(t,a)=>`<button type="button" class="linkish small" data-act="sp-jump" ${a}>${t}</button>`;
function spRoadNow(n,now,k){
  const mcL=spJumpBtn('Mission Control','data-sub="mc" data-b="moon"');
  if(k==='agency')return `Name it and choose a first team in ${mcL}. It costs nothing.`;
  if(k==='img'||k==='orb'||k==='cargo'||k==='hab'){let t='';try{const x=mcNextStep(n,now);t=x?x.t:'';}catch(e){}return `${esc(t||'The missions under way bring it closer.')} ${mcL}`;}
  if(k==='lunar'){const m=spLunarAt(),pop=popNow(n,now),b=mcLunarBld(n);
    if(b&&b.d>now)return `Under construction: ready in ${fmtDur(b.d-now)}.${mcLive(b.s,b.d)}`;
    if(lunarOpen(n,now))return `Build it in one of your cities: ${esc(costText(bCost(n,'lunar')))}, ${bHours(n,'lunar')} hours. <button type="button" class="linkish small" data-act="go" data-v="cities">Open Cities</button>`;
    if(m&&pop<m.p)return `It unlocks at ${fmtPopShort(m.p)} people. ${esc(n.name)} has ${fmtPop(pop)}: ${(pop/m.p*100).toFixed(pop/m.p<0.1?2:1)}% of the way.${spBar(pop/m.p)}`;
    return 'It unlocks once Mission Control has flown its first habitat test.';}
  if(k==='land')return `${n.sp&&n.sp.op?'Your colony opens at your outpost.':'Choose a landing site on the shared map.'} The landing costs ${esc(costText(SP_LANDC.moon))}. ${spJumpBtn('Open the map','data-b="moon" data-sub="map" data-layer="cols"')}`;
  if(k==='sp'){const col=spMyCol(SPB.moon),P=col?spPop(col,now):0,req=SP_BLDS.moon.sp.req,st=col&&col.blds.find(b=>b.k==='sp'),go=spJumpBtn('Open the map','data-b="moon" data-sub="map" data-layer="cols"');
    if(st&&st.d>now)return `Your Starport is under construction: ready in ${fmtDur(st.d-now)}.${mcLive(st.s,st.d)}`;
    if(P>=req)return `Your colony has ${req} million people: build a Starport on one of its flat tiles to open Mars. ${go}`;
    return `Grow your lunar colony to ${req} million people, then build a Starport. It has ${spPeople(P)}.${spBar(P/req)}`;}
  if(k==='mars')return `Choose a landing site on Mars. The landing costs ${esc(costText(SP_LANDC.mars))}. ${spJumpBtn('Open Mars','data-b="mars" data-sub="map"')}`;
  if(k==='os')return `Build the Olympus Spaceport on a volcano’s slope on Mars: it launches the Belt Expedition. ${spJumpBtn('Open Mars','data-b="mars" data-sub="map"')}`;
  if(k==='belt')return `Launch the Belt Expedition from the Olympus Spaceport. <button type="button" class="linkish small" data-act="sp-tab" data-b="belt">Open the Belt</button>`;
  return '';
}
function spRoadHTML(n,now){
  const L=spRoadSteps(n,now),i=L.findIndex(x=>!x.ok);if(i<0)return '';const cur=L[i];
  return `<section class="sp-road" aria-labelledby="sp-road-h"><p class="eyebrow" id="sp-road-h">The road to the Moon, Mars and the Belt</p>
    <ol class="sp-road-l">${L.map((x,j)=>`<li class="${x.ok?'done':j===i?'cur':''}"${j===i?' aria-current="step"':''}><span class="sp-road-d" aria-hidden="true">${x.ok?'✓':j+1}</span><span class="sp-road-t">${esc(x.l)}</span>${x.ok?'<span class="sp-sr"> (done)</span>':''}</li>`).join('')}</ol>
    <p class="sp-road-now"><b>Step ${i+1} of ${L.length}: ${esc(cur.t)}.</b> ${spRoadNow(n,now,cur.k)}</p></section>`;
}

/* ── at a glance: tiles for what needs a look, each going to its part of the page ── */
function mcLetterTile(n,now){
  const w=mcOf(n);if(!w||!w.a||w.d)return null;const k=w.c.length;if(k>=MC_TITLES.length)return null;
  let desk=null;try{desk=syncInbox(n,now).inbox.find(x=>mcK(x.id)>=0);}catch(e){}
  if(desk)return [roman(k+1),'letter on your Edicts desk',`data-id="${esc(desk.id)}" data-at="${esc(String(desk.at))}"`,'open'];
  const gate=mcGate(k),e=mcEdicts(n);
  if(e<gate)return [fmt0(gate-e),gate-e===1?'edict to go to the next letter':'edicts to go to the next letter','data-sub="mc" data-to="mc-letters"'];
  let ready=false;try{ready=mcReady(n,k,now);}catch(e){}
  return [roman(k+1),ready?'next letter: with a coming edict':'next letter: after a mission','data-sub="mc" data-to="mc-letters"'];
}
function spStatHTML(n,now,b){
  const T=[],t=(v,l,a,act)=>T.push(`<button type="button" class="sp-st" data-act="${act||'sp-jump'}" ${a}><b class="sp-st-v">${v}</b><span class="sp-st-k">${l}</span></button>`);
  const B=SPB[b],col=spMyCol(B);
  if(col){const W=spWorld(B),C=W.byId[myId()];
    if(C&&C.ok){t(esc(spPeople(spPop(col,now))),'on '+esc(B.nm),'data-sub="map" data-layer="cols"');
      let pts=0;try{pts=spPoints(col,now,spNbBonus(B,C));}catch(e){}
      if(pts>0&&C.held.length<SP_TILES)t(fmt0(pts),pts===1?'expansion point to spend':'expansion points to spend','data-sub="map" data-layer="cols"');}}
  if(b==='mars'){let L=null;try{L=spTf(now);}catch(e){}if(L!=null)t(Math.round(L*100)+'%','of Mars terraformed','data-sub="map"');
    const k=col?col.blds.filter(x=>x.d>now).length:0;if(k)t(fmt0(k),k===1?'building under way':'buildings under way','data-sub="map"');}
  if(b==='moon'){const w=mcOf(n);
    if(w&&w.a){
      if(!col)t(`${mcDesk(n,now).length} of ${mcSlots(n,now)}`,'mission slots in use','data-sub="mc" data-to="mc-under"');
      else{const u=mcUnderItems(n,now).length;if(u)t(fmt0(u),'under way','data-sub="mc" data-to="mc-under"');}
      if(mcDish(n,now))t(`${mcLane(n,now).length} of ${MC_QUEUE}`,'in the survey queue','data-sub="mc" data-to="mc-under"');
      const fd=mcFinds(n,now).filter(f=>!f.got).length;if(fd)t(fmt0(fd),fd===1?'find to bring home':'finds to bring home','data-sub="mc" data-to="mc-finds"');
      const lt=mcLetterTile(n,now);if(lt)t(lt[0],lt[1],lt[2],lt[3]);
      if(!col)t(`${fmt0(mcCharted(n,now))} of ${MC_SEC}`,'sectors charted','data-sub="map" data-layer="survey"');}}
  return T.length?`<div class="sp-stat" role="group" aria-label="At a glance">${T.slice(0,5).join('')}</div>`:'';
}

/* ── the tabs: Mars and the Belt once they are near (a Starport begun, or half its people; the Olympus Spaceport begun),
   or while one is open; then the body's own parts ── */
function spNear(n,now){
  const mc=spMyCol(SPB.moon),rc=spMyCol(SPB.mars);let mars=false,belt=false;
  try{mars=spAccess(n,'mars',now)||!!mc&&(mc.blds.some(b=>b.k==='sp')||spPop(mc,now)>=SP_BLDS.moon.sp.req/2);}catch(e){}
  try{belt=btReady(n,now)||!!rc&&rc.blds.some(b=>b.k==='os');}catch(e){}
  return {mars:mars||belt||S.spBody==='mars'||S.spBody==='belt',belt:belt||S.spBody==='belt'};
}
function spBodyTabs(cur,n,now){
  const N=spNear(n,now);if(!N.mars&&!N.belt)return '';let bt=false;try{bt=btReady(n,now);}catch(e){}
  const L=[['moon','The Moon',''],N.mars&&['mars','Mars',spAccess(n,'mars',now)?'':' <span class="chip">Locked</span>'],N.belt&&['belt','The Belt',bt?'':' <span class="chip">Locked</span>']].filter(Boolean);
  return `<div class="stabs sp-tabs sp-bodies" role="tablist" aria-label="Bodies">${L.map(([k,l,x])=>`<button role="tab" class="stab${cur===k?' on':''}" aria-selected="${cur===k}" data-act="sp-tab" data-b="${k}">${l}${x}</button>`).join('')}</div>`;
}
function spSubTabs(b,cur){
  return `<div class="sp-sub" id="sp-sub" role="tablist" aria-label="${b==='mars'?'Mars':'The Moon'}">${spSubsOf(b,S.nation).map(([k,l])=>`<button type="button" role="tab" class="sp-sub-t${k===cur?' on':''}" id="sp-sub-${k}" aria-selected="${k===cur}" aria-controls="sp-pane" data-act="sp-sub" data-s="${k}">${l}</button>`).join('')}</div>`;
}

/* ── the parts ── */
function spMapLayout(B,now){return `<div class="map-layout sp-layout${mapFsOn('space',B.id)?' ml-full':''}">
    <div class="ml-map">${spBox(B,'')}${spFind(B)}</div>
    <aside class="map-panel sp-panel" id="sp-panel" aria-live="polite">${spPanel(B,now)}</aside>
    <div class="ml-legend">${spLegend(B,now)}</div></div>`;}
function spMoonMap(n,now){
  const acc=spAccess(n,'moon',now),L=spLayer(n,now),B=SPB.moon;
  const sw=spHasSurvey(n,now)?`<div class="sp-layers"><span class="sp-seg" role="group" aria-label="Which map of the Moon">${[['cols','Colonies'],['survey','My survey']].map(([k,l])=>`<button type="button" class="sp-ly${L===k?' on':''}" id="sp-ly-${k}" aria-pressed="${L===k}" data-act="sp-layer" data-l="${k}">${l}</button>`).join('')}</span><span class="hint">${L==='survey'?'Your agency’s own chart of the Moon, black until seen.':acc?'The Moon every nation shares: land and grow your colony here.':'The Moon every nation shares. You can land once the Lunar Colony wonder is complete.'}</span></div>`:'';
  if(L==='survey')return sw+mcChartBox(n,now);
  if(!acc){const W=spWorld(B),cols=W.cols.filter(C=>C.ok&&!C.op),regs=new Set(cols.map(C=>C.reg)).size;
    return sw+`<div class="sp-teaser sp-tz-map">${spBox(B,'teaser')}</div><p class="hint sp-tz-n">${cols.length?`Already up there: ${cols.length===1?'one colony':cols.length+' colonies'} from ${regs===1?'one region':regs+' regions'}. <button type="button" class="linkish small" data-act="sp-sub" data-s="oth">See them</button>`:'No nation has landed yet. The first gets the best maria.'}</p>`;}
  return sw+tutStrip('moon',now)+spMapLayout(B,now);
}
function spMarsMap(n,now){return spAccess(n,'mars',now)?tutStrip('mars',now)+spMapLayout(SPB.mars,now):spMarsLocked(n,now,true);}
function spOthers(B,now){let race='';try{race=spRaceHTML(now);}catch(e){}const h=spColonyList(B,now)+spNews(B,now)+race;return h||`<p class="hint">No nation has landed on ${esc(B.nm)} yet.</p>`;}

/* ── a tile or a sector selected on a phone, or on the survey in full screen: a bar at the foot of the screen with what it is
   and what to do there ── */
function spSelBar(n,now,b){
  const bar=(nm,hint,act,to)=>`<div class="sp-selbar${to==='mc-sec'?' sp-sb-all':''}" role="region" aria-label="Selected: ${esc(nm)}"><div class="sp-sb-t"><b>${esc(nm)}</b><span class="hint">${esc(hint)}</span></div><div class="sp-sb-a">${act}${/data-act="sp-sb-go"/.test(act)?'':`<button type="button" class="btn ghost small-btn" data-act="sp-sb-go" data-to="${to}">Details</button>`}<button type="button" class="sp-sb-x" data-act="sp-sb-x" aria-label="Clear the selection">×</button></div></div>`;
  if(b==='moon'&&spLayer(n,now)==='survey'){
    const s=S.mcSec;if(!Number.isInteger(s)||s<0||s>=MC_SEC)return '';const L=mcReveal(n,now),lv=L[s],w=mcOf(n),k='sc'+s;
    let act='';if(w&&w.a&&lv<2&&!mcStartProblem(n,k,now))act=`<button type="button" class="btn small-btn" data-act="mc-start" data-k="${k}">${mcDish(n,now)?'Add to the queue':'Survey it'}</button>`;
    return bar(mcSecName(s),lv===2?'Charted':lv===1?'Seen from orbit':'Uncharted',act,'mc-sec');}
  const B=SPB[b];if(!spAccess(n,b,now))return '';const sel=S.spSel&&S.spSel.b===b?S.spSel.c:-1;if(!(sel>=0))return '';
  const W=spWorld(B),C=W.byId[myId()],col=spMyCol(B),o=W.own[sel],O=o>=0?W.cols[o]:null;let hint=cap1(spWhere(B,sel)),act='';
  if(!col||!C||!C.ok){if(!(b==='moon'&&n.sp&&n.sp.op&&!n.sp.moon)){const p=spLandProblem(B,sel);act=p?`<span class="sp-sb-w">${esc(p)}</span>`:'<button type="button" class="btn small-btn" data-act="sp-land">Land here</button>';}}
  else if(o<0){let adj=false;for(let d=0;d<6;d++){const nb=spNb(B,sel,d);if(nb>=0&&W.own[nb]===C.i)adj=true;}
    if(adj){let pts=0;try{pts=spPoints(col,now,spNbBonus(B,C));}catch(e){}act=pts>0?'<button type="button" class="btn small-btn" data-act="sp-claim">Claim it · 1 point</button>':'<span class="sp-sb-w">No expansion point to spend yet.</span>';}}
  else if(o===C.i){const bl=col.blds.find(x=>x.c===sel);act=bl?`<span class="sp-sb-w">${esc(SP_BLDS[b][bl.k].n)}${bl.d>now?' · ready in '+fmtDur(bl.d-now):''}</span>`:'<button type="button" class="btn small-btn" data-act="sp-sb-go" data-to="sp-panel" data-pt="build">Build here</button>';}
  else if(O)hint=(O.op?'The outpost of ':'The colony of ')+O.name;
  return bar(spTName(B,sel),hint,act,'sp-tile');
}
function spSbRefresh(){
  const x=document.getElementById('sp-sb'),n=S.nation;if(!x||!n)return;const b=spBodyKey(),sb=spSub(b,n)==='map'?spSelBar(n,Date.now(),b):'';
  if(x.innerHTML!==sb)x.innerHTML=sb;const p=document.getElementById('sp-pane');if(p)p.classList.toggle('sp-has-sb',!!sb);
}
spRefreshPanel=(f=>function(){const r=f.apply(this,arguments);try{spSbRefresh();}catch(e){}return r;})(spRefreshPanel);

/* ── the page ── */
function spPage(n,now){
  const b=spBodyKey(),sub=spSub(b,n);
  const pane=sub==='col'?spColTab(SPB[b],now):b==='moon'?(sub==='mc'?mcAgencyHTML(n,now):sub==='map'?spMoonMap(n,now):spOthers(SPB.moon,now)):(sub==='map'?spMarsMap(n,now):spOthers(SPB.mars,now));
  const sb=sub==='map'?spSelBar(n,now,b):'';
  return spHeadHTML(b)+spRoadHTML(n,now)+spStatHTML(n,now,b)+spBodyTabs(b,n,now)+spSubTabs(b,sub)
    +`<div class="sp-pane${sb?' sp-has-sb':''}" id="sp-pane" role="tabpanel" aria-labelledby="sp-sub-${sub}">${pane}</div><div id="sp-sb">${sb}</div>`;
}
spView=(f=>function(now){
  const n=S.nation;now=now||Date.now();
  if(!n||n.npc||spxObs()||cellOf(n.loc)<0||!spOpen(n,now))return f.apply(this,arguments);
  try{return spPage(n,now);}catch(e){try{console.error('Space page',e);}catch(_){}return f.apply(this,arguments);}
})(spView);

/* the guides point at parts of the page: the tab (and the map) a step's target is on, opened as the guide reaches it */
function spTutNeed(t){const pm=['map','panel','legend'].includes(t.r)&&!t.pg;return {sub:t.sub||(pm?'map':null),layer:t.layer||(pm&&t.b==='moon'?'cols':null)};}
function spTutOn(t){const n=S.nation;if(!n||n.npc||spxObs()||t.b==='belt'||cellOf(n.loc)<0)return true;const need=spTutNeed(t);
  if(need.sub&&spSub(t.b,n)!==need.sub)return false;if(need.layer&&t.b==='moon'&&spHasSurvey(n,Date.now())&&spLayer(n)!==need.layer)return false;return true;}
function spTutGo(P){
  const t=P&&P.tg,n=S.nation;if(!t||!n||n.npc||spxObs()||S.view!=='space'||t.b==='belt'||S.spBody==='belt'||spBodyKey()!==t.b||cellOf(n.loc)<0)return false;
  const need=spTutNeed(t);let ch=false;if(need.sub&&spSub(t.b,n)!==need.sub){spSubSet(t.b,need.sub);ch=true;}
  if(need.layer&&t.b==='moon'&&spHasSurvey(n,Date.now())&&spLayer(n)!==need.layer){spLayerSet(need.layer);ch=true;}
  if(ch)render();return ch;
}
function spTutThere(t){if(!t||t.b==='belt')return;const need=spTutNeed(t);if(need.sub)spSubSet(t.b,need.sub);if(need.layer&&t.b==='moon')spLayerSet(need.layer);}

/* ── going to a part: tabs, the map switch, the tiles, links that jump to something on the page ── */
function spJump(el){
  const d=el.dataset;if(d.v){go(d.v);return;}
  if(d.b)S.spBody=d.b;const b=spBodyKey();if(d.sub)spSubSet(b,d.sub);if(d.layer)spLayerSet(d.layer);
  if(S.view!=='space')go('space');else render();
  if(d.to)requestAnimationFrame(()=>{const t=document.getElementById(d.to);if(t)try{uxJump(t);}catch(e){t.scrollIntoView();}});
}
/* where a target sits: the tab (and map) that shows it */
function spSubFor(sel){
  if(typeof sel!=='string')return;
  if(/#mc-chart|\.mc-chart|#mc-sec/.test(sel)){S.spBody='moon';spSubSet('moon','map');spLayerSet('survey');return;}
  if(/#mc-|\.mc-|mc-agency/.test(sel)){S.spBody='moon';spSubSet('moon','mc');return;}
  if(/sp-race|sp-tbl|sp-news/.test(sel)){spSubSet(spBodyKey(),'oth');return;}
  if(/sp-panel|sp-layout|ml-map|sp-legend|tut-bd/.test(sel)){const b=spBodyKey();spSubSet(b,'map');if(b==='moon')spLayerSet('cols');}
}
uxPrepare=(f=>function(){const p=f.apply(this,arguments);try{if(p&&p.explicit&&p.explicit.target&&S.view==='space'&&S.spBody!=='belt')spSubFor(p.explicit.target);}catch(e){}return p;})(uxPrepare);
tutGo=(f=>function(v,b,to){if(v==='space'&&to)try{if(b)S.spBody=b;spSubFor('#'+to);}catch(e){}return f.apply(this,arguments);})(tutGo);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='sp-sub'){spSubSet(spBodyKey(),el.dataset.s);render();return;}
  if(a==='sp-layer'){spLayerSet(el.dataset.l);render();return;}
  if(a==='sp-jump'){spJump(el);return;}
  if(a==='sp-sb-x'){S.spSel=null;S.mcSec=null;S.spMsg='';render();return;}
  if(a==='sp-sb-go'){if(S.mapFs)mapFsClose();const t=document.getElementById(el.dataset.to||'sp-pane')||document.getElementById('sp-panel');if(t)t.scrollIntoView({block:'start',behavior:mfxRM()?'auto':'smooth'});return;}
});

/* ── what the colonies and the outpost send home, on top of everything else: added after the economy's floor (GB.SHARE
   of the nation's surplus), which would otherwise swallow it whenever the floor is the larger figure ── */
stockRates=(f=>function(n){const o=f.apply(this,arguments);try{const a=spIncome(n);for(const r in a)if(r in o)o[r]+=a[r];}catch(e){}return o;})(stockRates);

/* ── honours for the new road ── */
achDef('exp','sp-op','s','Beacon Keeper','Turn the cargo lander’s beacon into an outpost on the Moon.',1,x=>{if(x.npc)return 0;const sp=x.n.sp;return achYes(sp&&(sp.op||(sp.moon&&sp.moon.ld)));},{fm:'bool'});
achDef('exp','sp-op-run','b','Moonlighting','Run a Regolith Smelter or a Helium-3 Extractor at your outpost on the Moon.',1,x=>{if(x.npc)return 0;const sp=x.n.sp;if(!sp)return 0;
  if(sp.op&&!sp.moon){const b=(spDecB(SPB.moon,sp.op.t,sp.op.b||'')||[])[0];return achYes(b&&b.d<=x.now);}
  if(sp.moon&&sp.moon.ld){const bl=spDecB(SPB.moon,sp.moon.t,sp.moon.b||'')||[];return achYes(bl.some(b=>SP_OP_K.includes(b.k)&&b.c===sp.moon.c&&b.s<sp.moon.ld&&b.d<=x.now));}
  return 0;},{fm:'bool'});
achDef('exp','sp-moon-early','g','Before a Billion','Land a colony on the Moon while your nation has fewer than a billion people.',1,x=>{if(x.npc)return 0;const o=x.n.sp&&x.n.sp.moon;return achYes(o&&o.lp>0&&o.lp<1000);},{fm:'bool'});
achDef('exp','sp-moon-reg','g','First of the Region','Land the first colony of your region on the Moon.',1,x=>{if(x.npc||!(x.n.sp&&x.n.sp.moon))return 0;const C=spWorld(SPB.moon).byId[x.me?myId():x.id];return achYes(C&&C.ok&&!C.op&&C.reg&&spFirsts().reg[C.reg]===C);},{fm:'bool'});

/* ───────── thirty edicts that find iron, oil or timber for a city ─────────
   Thirty edicts in which something turns up near one of the nation's cities: a seam of iron, a pocket of oil, a stand
   of timber nobody had counted. One answer in each keeps the find, and that option carries the effect dep ('iron',
   'oil' or 'timber'). After the answer geoAfter gives the deposit to the city that has fewest of that kind (the capital
   first on a tie), saved as n.dep {cityId:{iron,oil,timber}} with at most DEP_MAX of a kind in one city, and names the
   city among its notes. A deposit yields like a hex of its own round the city: DEP_YIELD a day, multiplied by the
   city's own Mine, Lumber Mill or Oil Wells as land is, and an oil deposit lets a city build Oil Wells. Every edict
   needs a city (nr: computer-run nations have no deposits). */
const DEP_KIND=['iron','oil','timber'],DEP_MAX=2,DEP_YIELD={iron:3,oil:5,timber:3};
function depMap(n){const d=n&&n.dep;return d&&typeof d==='object'&&!Array.isArray(d)?d:{};}
function depOf(n,ct){const id=ct&&(ct.rec&&ct.rec.id||ct.id),e=id&&depMap(n)[id];const o={iron:0,oil:0,timber:0};if(e)for(const r of DEP_KIND)o[r]=e[r]|0;return o;}
function depCities(n){return Array.isArray(n&&n.cities)?n.cities.filter(c=>c&&typeof c.id==='string'):[];}
function depPick(n,r){
  const cs=depCities(n);if(!cs.length)return null;const cap=cs.find(c=>c.cap)||cs[0];
  let best=null,bv=Infinity;for(const c of [cap,...cs.filter(c=>c!==cap)]){const v=depOf(n,c)[r];if(v<DEP_MAX&&v<bv){best=c;bv=v;}}
  return best;
}
NORM_HOOKS.push((n,d)=>{
  const src=d&&d.dep;if(!src||typeof src!=='object'||Array.isArray(src)){delete n.dep;return;}
  const ids=new Set(depCities(n).map(c=>c.id)),out={};
  for(const id of Object.keys(src)){const e=src[id];if(!ids.has(id)||!e||typeof e!=='object')continue;const o={};
    for(const r of DEP_KIND){const v=e[r];if(Number.isInteger(v)&&v>0)o[r]=Math.min(v,DEP_MAX);}if(Object.keys(o).length)out[id]=o;}
  if(Object.keys(out).length)n.dep=out;else delete n.dep;
});
nbCity=(f=>function(a,ct,x,yieldOf){
  f(a,ct,x,yieldOf);const n=x&&!x.npc&&x.n;if(!n||!n.dep)return;const d=depOf(n,ct);
  for(const r of DEP_KIND){if(!d[r])continue;const base=d[r]*DEP_YIELD[r];let v=base;
    for(const key of ct.done){const B=BUILDINGS[key];if(!B||!B.res||!B.res[r])continue;const lm=ct.ug&&ct.ug[key]?CX_LV[ct.ug[key]]:1;v+=B.res[r][0]*base*lm*(ct.mk||1);}
    a.add[r]+=v;}
})(nbCity);
geoAfter=(f=>function(n,opt,ent,now,prior){
  const notes=f(n,opt,ent,now,prior),r=opt&&opt.e&&opt.e.dep;
  if(DEP_KIND.includes(r)&&n&&!n.npc){
    const c=depPick(n,r),what=r==='oil'?'An oil deposit':r==='iron'?'An iron deposit':'A stand of timber';
    if(!c)notes.push(['Deposit',depCities(n).length?`Every city already has ${DEP_MAX} ${r} deposits, so this one adds nothing.`:'You have no city to give it to yet.']);
    else{const m=n.dep={...depMap(n)};const e=m[c.id]={...(m[c.id]||{})};e[r]=(e[r]|0)+1;
      notes.push(['Deposit',`${what} near ${cityLabel(n,c)}: +${DEP_YIELD[r]} ${resName(r)} a day, more with ${r==='oil'?'Oil Wells':r==='iron'?'a Mine':'a Lumber Mill'}.`]);}
  }
  return notes;
})(geoAfter);

/* the edicts: after every edict before them, so no number shifts */
const DEP_ISSUES=[
/* iron */
{id:'dep-red-stream',c:'econ',t:'The River Runs Rust',q:'Since the spring floods, a stream outside {CAP} has run the colour of strong tea. Anglers are furious, a geologist with a magnet is delighted, and a painter has moved into a tent on the bank to capture what she calls “the national mood”.',o:[
 {t:'“That is iron ore washing out of the hillside,” says geologist Dr Ottoline Prust. “Open a mine at the source, and the stream runs clear within a year.”',e:{econ:3,env:-2,dep:'iron'},fx:'a mine works the hillside above the rusty stream, and the anglers have been given a new pond and a free hat'},
 {t:'“Line the stream with limestone and let it settle,” says river warden Joss Pellow-Quaint. “The fish come back, the water comes clean, and the hill keeps its secrets.”',e:{env:3,econ:-1,b:{env:1}},fx:'limestone baffles clean the stream, and trout have returned to it in suspicious numbers'},
 {t:'“Keep it red,” says the painter. “Nowhere else has a river like this. Sell postcards.”',e:{tour:2,culture:2,weird:2},fx:'the Rust River is a protected curiosity, and its postcards outsell the capital’s'}]},
{id:'dep-compass-fail',c:'econ',t:'True North, Roughly',q:'Hikers on the moors near {CAP} report that their compasses point firmly at a sheep pen. The sheep appear unaffected. The farmer charges two {Cs} a look.',o:[
 {t:'“The pen sits on a lode of magnetite,” says surveyor Bartholomew Quillanack. “Buy the farmer out and dig. Iron like that does not turn up twice.”',e:{econ:3,wealth:1,happy:-1,dep:'iron'},fx:'the sheep pen is now the head of a mine, and the sheep have retired to a pen that points nowhere in particular'},
 {t:'“Put up a sign and a proper map,” says the hikers’ club. “Lost hikers are bad for everyone.”',e:{tour:1,b:{transport:1}},fx:'the moors carry signposts reading “Ignore your compass”, and fewer hikers turn up in the wrong county'},
 {t:'“Leave the farmer to his business,” says Agriculture adviser Morwenna Treloggan. “Two {Cs} a look is honest work.”',e:{weird:2,econ:1},fx:'the magnetic sheep pen has a queue on Sundays, and the farmer has bought a second hat'}]},
{id:'dep-cathedral-nails',c:'culture',t:'Holy Iron',q:'Restorers repairing the roof of an old church near {CAP} found its nails were forged from iron dug from the churchyard itself. A parish record of 1612 says there is “a great plenty more beneath the yew”.',o:[
 {t:'“Then dig beneath the yew,” says Industry adviser Hadrian Vennorgrue. “Carefully, and around the graves. The parish gets a share.”',e:{econ:3,culture:-2,wealth:1,dep:'iron'},fx:'a small, respectful mine works the land beyond the churchyard wall, and the parish has a new organ'},
 {t:'“Not a spade near the churchyard,” says the vicar. “Let the dead keep their iron.”',e:{culture:2,happy:1},fx:'the churchyard is protected, and the yew keeps its secret'},
 {t:'“Forge souvenir nails from the old ones,” says a gift shop. “Pilgrims will pay.”',e:{tour:2,weird:1,corrupt:1},fx:'the church sells holy nails, and the parish council insists every one is the original'}]},
{id:'dep-meteor-field',c:'tech',t:'Something Fell Here Once',q:'A farmer ploughing near {CAP} keeps breaking ploughshares on lumps of black metal. A university says the field is the remains of an iron meteorite, broken up long before anyone thought to write it down.',o:[
 {t:'“Mine it,” says metallurgist Professor Ingeborg Sallowfield. “Meteoric iron is nearly pure. We would be smelting the sky.”',e:{econ:2,sci:2,dep:'iron'},fx:'iron from a fallen star is mined outside {CAP}, and blacksmiths queue for it'},
 {t:'“Make it a protected site,” says the university. “A field like this is a laboratory.”',e:{sci:3,b:{edu:1}},fx:'the meteorite field is a research station, and the farmer is paid not to plough it'},
 {t:'“Sell the lumps at auction,” says the farmer. “Collectors pay a fortune for space rocks.”',e:{wealth:2,corrupt:1,weird:1},fx:'collectors abroad pay fortunes for fist-sized lumps of {N}'}]},
{id:'dep-old-workings',c:'econ',t:'Under the Old Market',q:'Builders laying pipes beneath a market in {CAP} broke through into tunnels nobody knew were there: an iron mine abandoned three centuries ago, with the picks still leaning on the walls and a great deal of ore left in them.',o:[
 {t:'“Reopen it,” says mining engineer Cuthbert Ambleside-Rook. “Our ancestors gave up when the pumps failed. Ours do not.”',e:{econ:3,happy:-1,dep:'iron'},fx:'the old mine beneath the market is working again, and stallholders swear their apples tremble at noon'},
 {t:'“Open it as a museum,” says heritage officer Philippa Gorrance. “Those picks have waited three hundred years for visitors.”',e:{culture:2,tour:2,b:{edu:1}},fx:'tours of the forgotten mine start beneath the cheese stall'},
 {t:'“Fill it with concrete before the market falls in,” says Public Works.',e:{econ:-1,happy:1},fx:'the tunnels are filled, and the market is the most solid place in {CAP}'}]},
{id:'dep-blacksmith-claim',c:'econ',t:'A Blacksmith’s Secret',q:'For forty years one blacksmith near {CAP} has made the best tools in {N}, from iron he never buys. On his retirement he has revealed why: a seam in his back garden, which he is willing to sell to the state for the price of a good pension.',o:[
 {t:'“Pay the man,” says Finance Minister {FIN}. “A seam of good iron for one pension is the bargain of the decade.”',e:{econ:3,wealth:-1,dep:'iron'},fx:'the blacksmith’s garden is a state mine, and he visits it every morning to tell the miners they are doing it wrong'},
 {t:'“That iron belongs to the state already,” says Treasury lawyer Ambrose Fenstrathe. “Mineral rights. He owes us forty years of it.”',e:{wealth:1,civil:-2,happy:-2,corrupt:1},fx:'the blacksmith has been billed for forty years of iron, and the case has made him a folk hero'},
 {t:'“Let him keep his garden,” says neighbour Edwina Larrowbeck. “Some secrets should retire with their owners.”',e:{happy:1,culture:1},fx:'the seam stays in the blacksmith’s garden, and his last apprentice has the only key'}]},
{id:'dep-island-iron',c:'econ',t:'The Red Cliffs',q:'Survey drones mapping the coast near {CAP} have found that a stretch of cliffs is mostly iron ore, held together by habit. Seabirds nest in every ledge.',o:[
 {t:'“Quarry the back of the cliff and leave the face,” says engineer Leopold Havengreave. “The birds keep their ledges and we keep the ore.”',e:{econ:3,env:-2,dep:'iron'},fx:'the red cliffs are quarried from behind, and the seabirds pretend not to notice'},
 {t:'“Make the cliffs a bird reserve,” says ornithologist Tamsin Wheelwright. “Ore can be bought. A colony like this cannot.”',e:{env:3,tour:1},fx:'the red cliffs are a reserve, and their birds have never been more photographed'},
 {t:'“Paint a giant flag on them,” says a minister. “Seen from every ship.”',e:{weird:2,culture:1,env:-1},fx:'the red cliffs carry a flag the size of a village, visible from the sea'}]},
{id:'dep-bog-iron',c:'nature',t:'The Bog Gives Back',q:'Peat cutters near {CAP} have found the bog’s bottom lined with lumps of bog iron, the ore their ancestors smelted before mines were invented. Historians are excited. The peat cutters would like to be paid more.',o:[
 {t:'“Smelt it the old way, at scale,” says Industry adviser Hadrian Vennorgrue. “Bog iron grows back, slowly. It is the only renewable iron in {N}.”',e:{econ:2,culture:1,env:-1,dep:'iron'},fx:'bog iron is dug and smelted outside {CAP}, and the forge smells pleasantly of peat'},
 {t:'“Rewet the bog and let it be,” says ecologist Saskia Brindleshaw-Kelt. “Peat holds more carbon than a forest.”',e:{env:4,econ:-1,b:{env:1}},fx:'the bog has been rewetted, and the frogs are deafening'},
 {t:'“Hold an Iron Age festival,” says a reenactment society. “Smelting demonstrations, helmets, mead.”',e:{tour:2,culture:2,weird:1},fx:'the Bog Iron Festival draws thousands in helmets, and nobody has yet fallen in'}]},
{id:'dep-scrap-hill',c:'econ',t:'A Mountain of Old Cars',q:'A scrapyard outside {CAP} has grown, over fifty years, into a hill the height of a cathedral. Its owner has died, and left it to the nation “for whatever it is worth”.',o:[
 {t:'“It is worth a great deal of iron,” says recycling engineer Wilhelmina Cardenwick. “Melt it down. It is a mine that needs no digging.”',e:{econ:2,env:2,dep:'iron'},fx:'the scrap hill feeds a furnace that will run for decades, and a 1962 limousine has been saved for the museum'},
 {t:'“Landscape it as a park,” says an architect. “Grass over the cars, and a café at the top.”',e:{happy:2,weird:1,b:{env:1}},fx:'Scrap Hill is a park, and dogs occasionally dig up a hubcap'},
 {t:'“Sell it abroad,” says Treasury official Cornelius Brackelsby. “Somebody else can melt it.”',e:{wealth:2,env:-1},fx:'the scrap hill has gone abroad on forty ships'}]},
{id:'dep-dowser',c:'weird',t:'The Dowser’s Rod',q:'A retired postman in {CAP} claims his hazel rod can find metal underground. To general surprise, he has just found it three times running in front of a government geologist, who has asked to sit down.',o:[
 {t:'“Hire him, and dig where he points,” says the geologist. “I cannot explain it. I can only measure it.”',e:{econ:2,weird:3,sci:-1,dep:'iron'},fx:'a mine opens where the postman pointed, and the Ministry of Industry has added a hazel rod to its equipment list'},
 {t:'“Test him properly,” says science adviser Dr Jocasta Pellistrode. “Blindfold, controls, twenty trials.”',e:{sci:2,weird:-1},fx:'the postman found nothing in twenty trials, and three things on his way home'},
 {t:'“Give him a medal and a pension,” says Interior Minister {INT}. “The nation needs its characters.”',e:{happy:1,weird:2},fx:'the dowsing postman has a medal, and wears it on every walk'}]},
/* oil */
{id:'dep-gas-pond',c:'nature',t:'The Pond That Burns',q:'Children near {CAP} have discovered that a pond, if you throw a match at it, briefly catches fire. Parents are alarmed. The children are thrilled. An oil company has sent a man in a clean car.',o:[
 {t:'“Drill,” says petroleum engineer Rasmus Halvergate. “Gas bubbling up means oil below. The pond is waving at us.”',e:{econ:3,env:-3,wealth:1,dep:'oil'},fx:'a derrick stands beside the burning pond, and the children have been given matches of a safer kind'},
 {t:'“Fence it and cap the vents,” says safety officer Philomena Gorst. “A pond on fire is not a resource. It is an accident with a view.”',e:{env:1,happy:1,b:{health:1}},fx:'the pond is fenced and capped, and no longer catches fire on purpose'},
 {t:'“Charge for it,” says a café owner. “The only flaming pond in the region.”',e:{tour:2,weird:2},fx:'the Flaming Pond has a viewing deck and a café that sells toasted marshmallows'}]},
{id:'dep-black-well',c:'econ',t:'Something Wrong With the Well',q:'A village well outside {CAP} has started drawing up water with a rainbow sheen and a smell of petrol. The villagers want clean water. The geologists want the village.',o:[
 {t:'“There is oil under that village,” says geologist Dr Barnaby Thrushgarren. “Pipe the water in from the hills, and drill the well properly.”',e:{econ:3,env:-2,b:{health:1},dep:'oil'},fx:'the village has piped water and an oil well where its well used to be, and nobody has tasted petrol since'},
 {t:'“Seal the seep and clean the aquifer,” says water engineer Lucinda Okonedo-Vane. “Water first.”',e:{env:2,econ:-2,b:{health:1}},fx:'the seep is sealed, and the village water tastes of nothing again'},
 {t:'“Bottle it as a health tonic,” says a man with a cart.',e:{weird:3,corrupt:2,health:-1},fx:'“Rainbow Water” is sold in {CAP} as a tonic, and doctors have issued a firm statement'}]},
{id:'dep-tar-pit',c:'tech',t:'The Tar Pit',q:'A field near {CAP} has developed a soft black patch that swallows boots. Children dared to cross it have lost several. Palaeontologists who came to look have found the bones of a giant deer inside.',o:[
 {t:'“A tar seep that size sits on oil,” says oilman Ezekiel Banfather. “Drill a hundred metres away and leave the deer in peace.”',e:{econ:3,env:-2,dep:'oil'},fx:'oil is drawn from beneath the tar pit, and the giant deer stands, reassembled, in the museum'},
 {t:'“It is a fossil trap,” says palaeontologist Professor Hesper Lindqvist-Moor. “Who knows what else is in there.”',e:{sci:3,culture:1,econ:-1},fx:'the tar pit is a dig site, and has so far yielded a deer, two wolves and eleven boots'},
 {t:'“Fence it,” says Public Works. “And return the boots.”',e:{happy:1},fx:'the tar pit is fenced, and its boots have been returned to their owners, mostly'}]},
{id:'dep-seismic-survey',c:'econ',t:'A Rumble Under the Suburbs',q:'A foreign company asks permission to run seismic trucks through the suburbs of {CAP} at night. The vibrations will rattle windows for a week. It is fairly sure there is oil under the bypass.',o:[
 {t:'“Let them look, and keep the rights,” says Industry adviser Hadrian Vennorgrue. “They pay for the survey, we own what they find.”',e:{econ:3,happy:-2,dep:'oil'},fx:'oil has been found under the bypass, and {CAP}’s windows have been reglazed at the company’s expense'},
 {t:'“Not through our streets,” says residents’ leader Morag Fenmarrow. “Let them shake somebody else’s windows.”',e:{happy:2,econ:-1},fx:'the seismic trucks have gone elsewhere, and the suburbs sleep'},
 {t:'“Sell them the rights outright,” says Treasury official Cornelius Brackelsby. “Money now.”',e:{wealth:3,corrupt:1,econ:-1},fx:'a foreign company owns whatever lies under the bypass, and is not saying'}]},
{id:'dep-whale-oil',c:'weird',t:'Not That Kind of Oil',q:'Archivists in {CAP} have found a 19th-century deed granting a whaling company “all oil within one league of the harbour, of whatever kind, for ever”. The company is long gone. Its last shareholder, aged 97, has hired a lawyer.',o:[
 {t:'“Buy out the shareholder, and drill,” says Finance Minister {FIN}. “If the deed says there is oil, somebody once knew.”',e:{econ:2,wealth:-1,weird:1,dep:'oil'},fx:'the 97-year-old shareholder has been bought out, and a well near the harbour is producing'},
 {t:'“The deed means whale oil,” says Treasury lawyer Ambrose Fenstrathe. “Whale oil there is none.”',e:{civil:1},fx:'the court has ruled that the deed covers whales only, and there are none to claim'},
 {t:'“Frame it,” says the archive. “It is a beautiful piece of greed.”',e:{culture:2},fx:'the whaling deed hangs in the national archive, beside a portrait of a very satisfied whale'}]},
{id:'dep-gas-flicker',c:'nature',t:'Lights on the Marsh',q:'Pale flames flicker over a marsh near {CAP} on still nights. Folklore says they lead travellers astray. The national gas board says they are methane, and probably the top of something bigger.',o:[
 {t:'“Drill the marsh edge,” says energy adviser Gideon Ravenquill. “Where marsh gas leaks, oil lies.”',e:{econ:3,env:-2,culture:-1,dep:'oil'},fx:'an oil well works the marsh edge, and the lights have gone out, to the sorrow of the folklore society'},
 {t:'“Protect the marsh lights,” says the folklore society. “Every child should see one.”',e:{culture:2,tour:1,env:1},fx:'the marsh lights are protected, and lead tourists astray along a marked path'},
 {t:'“Burn it for electricity,” says a councillor. “Small, local, clean-ish.”',e:{env:1,econ:1,b:{env:1}},fx:'a small generator burns the marsh gas, and the village above it has free street lighting'}]},
{id:'dep-offshore-bubble',c:'econ',t:'Bubbles Off the Point',q:'Fishermen near {CAP} report a patch of sea that fizzes like soda water and a slick that rainbows in the sun. The fish have left. The fishermen would like compensation, or an explanation.',o:[
 {t:'“Sink a shallow well,” says marine engineer Sigrid Tollerquay. “The leak is the oil telling us where it is. Better we draw it than the sea does.”',e:{econ:3,env:-1,dep:'oil'},fx:'a shallow platform off the point draws the oil the sea was leaking, and the fish are cautiously coming back'},
 {t:'“Compensate the fishermen and cap the leak,” says Fisheries officer Branwen Tuckerby.',e:{env:2,econ:-1,happy:1},fx:'the leak is capped, the fishermen compensated, and the sea has stopped fizzing'},
 {t:'“Sell boat trips,” says a skipper. “The Fizzing Sea.”',e:{tour:2,env:-1},fx:'boat trips to the Fizzing Sea leave every hour, and seasickness is up'}]},
{id:'dep-garage-drill',c:'weird',t:'A Hole in the Garage',q:'A retired dentist in {CAP} has been drilling in his garage for eleven years, “out of curiosity”. Last night he struck oil. It is now in his kitchen, and rising.',o:[
 {t:'“Take over the well and pay him a royalty,” says Industry adviser Hadrian Vennorgrue. “Curiosity should be rewarded.”',e:{econ:2,weird:2,dep:'oil'},fx:'the dentist’s garage is a state oil well, and he has bought a new kitchen'},
 {t:'“Fine him for drilling without a permit,” says Public Works.',e:{civil:-1,happy:-1},fx:'the dentist has been fined, the hole capped, and his kitchen cleaned by a specialist team'},
 {t:'“Make him Minister of Energy,” says a tabloid.',e:{weird:3,pol:-1},fx:'the dentist was offered a ministry, and declined it in favour of a new drill'}]},
{id:'dep-shale-quarry',c:'econ',t:'The Stone That Burns',q:'A slate quarry near {CAP} has hit a layer of black stone that smoulders when the quarrymen light their lunchtime fire on it. Oil shale, says a visiting expert, and a good deal of it.',o:[
 {t:'“Cook the oil out of the shale,” says chemical engineer Dr Lysander Coldenvaux. “It is messy, but it is ours.”',e:{econ:3,env:-3,dep:'oil'},fx:'a retort beside the quarry cooks oil out of the burning stone, and the quarrymen eat lunch elsewhere'},
 {t:'“Sell the shale as fuel to cement works,” says the quarry owner.',e:{econ:1,env:-1,wealth:1},fx:'the burning stone heats cement kilns across {N}'},
 {t:'“Close that part of the quarry,” says safety officer Philomena Gorst. “Stone that catches fire does not belong under a lunch.”',e:{happy:1,env:1},fx:'the black layer is sealed, and lunch in the quarry is unremarkable again'}]},
{id:'dep-hot-spring',c:'nature',t:'The Spa Smells Odd',q:'The famous hot spring near {CAP} has started to smell of diesel. Bathers complain. A geologist says the earthquake last winter has opened a path from an oil pocket below.',o:[
 {t:'“Drill the pocket and drain it away from the spring,” says petroleum engineer Rasmus Halvergate. “The spa is saved and the oil is ours.”',e:{econ:2,tour:1,env:-1,dep:'oil'},fx:'the oil pocket is drained by a well on the hill, and the spa smells of sulphur again, as nature intended'},
 {t:'“Close the spa and let the spring settle,” says the health inspector.',e:{tour:-2,b:{health:1}},fx:'the spa is closed for a year, and its regulars bathe at home in protest'},
 {t:'“Market it as a petroleum spa,” says a wellness entrepreneur. “Detox through hydrocarbons.”',e:{weird:3,health:-1,corrupt:1},fx:'the Petroleum Spa has a waiting list, and doctors a new pamphlet'}]},
/* timber */
{id:'dep-lost-forest',c:'nature',t:'The Forest on No Map',q:'Satellite photographs have found a forest of old oaks in a fold of the hills near {CAP}, on no map since the 1700s. The one family who live there say they assumed everyone knew.',o:[
 {t:'“Manage it for timber,” says forester Hamish Lockwood-Tay. “Fell one oak in fifty, plant two. In a century it will be bigger than it is now.”',e:{econ:2,env:-1,dep:'timber'},fx:'the forgotten forest is managed for timber, and the family who live there have been made its wardens'},
 {t:'“Protect every tree,” says ecologist Saskia Brindleshaw-Kelt. “Old oaks like these are a world of their own.”',e:{env:4,econ:-1},fx:'the lost forest is a national reserve, and its family are its rangers'},
 {t:'“Leave it off the map,” says the family. “It managed for three centuries.”',e:{weird:2,env:1},fx:'the forest has been politely removed from the maps again'}]},
{id:'dep-storm-blowdown',c:'nature',t:'After the Storm',q:'A winter storm has flattened a wide belt of pine in the hills above {CAP}. Thousands of trunks lie like spilled matches. Left, they will rot or burn. Cleared, they are a fortune.',o:[
 {t:'“Clear it and replant,” says forester Hamish Lockwood-Tay. “Salvage the fallen wood, and set up a mill to cut it.”',e:{econ:3,env:1,dep:'timber'},fx:'a sawmill cuts the storm’s pines, and a new forest is planted in neat rows behind it'},
 {t:'“Leave it,” says ecologist Saskia Brindleshaw-Kelt. “Dead wood is a home for a thousand things.”',e:{env:3,econ:-1},fx:'the fallen pines are left to rot, and the beetles have never been happier'},
 {t:'“Let the people take what they can carry,” says Interior Minister {INT}.',e:{happy:2,equal:1,env:-1},fx:'families from {CAP} have firewood for three winters'}]},
{id:'dep-poplar-gift',c:'econ',t:'A Very Generous Will',q:'A reclusive landowner near {CAP} has died and left the state thirty thousand poplars he planted himself, one a day, for eighty years. His will asks only that they be “put to good use”.',o:[
 {t:'“Then use them,” says timber merchant Cordelia Ashwerne. “Poplar makes plywood, matches, crates. Cut in rotation, they last for ever.”',e:{econ:3,dep:'timber'},fx:'the poplars are cut and replanted in rotation, and every crate from {CAP} carries a little badge in the old man’s honour'},
 {t:'“Make it a park in his name,” says a councillor.',e:{happy:2,env:2,b:{env:1}},fx:'Poplar Park has thirty thousand trees and a statue of a man with a spade'},
 {t:'“Sell the land,” says Treasury official Cornelius Brackelsby. “Poplars do not pay pensions.”',e:{wealth:2,env:-2,happy:-1},fx:'the poplars are gone, and a car park stands where the old man planted them'}]},
{id:'dep-bamboo-escape',c:'nature',t:'The Bamboo Has Escaped',q:'Bamboo planted in one garden in {CAP} twenty years ago has spread underground across four streets, a school and a cemetery. It grows a metre a day in summer. It cannot be stopped.',o:[
 {t:'“Harvest it,” says builder Jonah Merriweather-Pike. “Bamboo is stronger than steel for its weight. We have a timber forest that replants itself.”',e:{econ:2,weird:1,dep:'timber'},fx:'bamboo from the four streets is cut weekly for scaffolding, and the school has a bamboo bike shed'},
 {t:'“Dig it out,” says Public Works. “Every rhizome.”',e:{econ:-2,happy:1},fx:'the bamboo has been dug out at enormous expense, and a shoot has already appeared in the cemetery'},
 {t:'“Bring in pandas,” says the zoo.',e:{tour:3,weird:3,wealth:-2},fx:'two pandas have moved to {CAP}, and the bamboo is finally losing'}]},
{id:'dep-sunken-logs',c:'econ',t:'Logs in the Lake',q:'Divers in a lake near {CAP} have found thousands of logs on its bed, lost from rafts floated down a century ago. Preserved in cold water, the timber is said to be the finest in the world.',o:[
 {t:'“Raise them,” says timber merchant Cordelia Ashwerne. “Sinker wood sells for ten times new timber.”',e:{econ:3,wealth:1,dep:'timber'},fx:'sinker logs are raised from the lake and sold to violin makers across the world'},
 {t:'“They are a fish nursery now,” says ecologist Saskia Brindleshaw-Kelt. “Leave them.”',e:{env:2},fx:'the logs stay on the lake bed, and the trout thank you'},
 {t:'“Raise one, for a museum,” says the heritage officer.',e:{culture:2},fx:'one sunken log is raised and displayed, still wearing its century-old timber mark'}]},
{id:'dep-hedge-trees',c:'nature',t:'The Hedgerow Oaks',q:'A survey has counted over a million oaks growing wild in the hedgerows around {CAP}, planted by jays burying acorns and forgetting them. Farmers want them gone. Carpenters want them felled. Jays have not been consulted.',o:[
 {t:'“Harvest one in ten,” says forester Hamish Lockwood-Tay. “A million oaks is a timber forest stretched into a line.”',e:{econ:2,env:-1,dep:'timber'},fx:'one hedgerow oak in ten is felled for timber, and the jays have been seen burying more'},
 {t:'“Protect the hedgerows,” says a wildlife group. “They are the countryside’s corridors.”',e:{env:3},fx:'the hedgerow oaks are protected, and the jays are thanked'},
 {t:'“Award the jays a medal,” says a minister.',e:{weird:3,happy:1},fx:'the jay is now {N}’s Honorary Forester, and appears on a stamp'}]},
{id:'dep-fire-regrowth',c:'nature',t:'Twenty Years After the Fire',q:'The great forest fire near {CAP} left a black wasteland twenty years ago. Nobody replanted it. Nature did, all by itself, and the birches are now tall enough to cut.',o:[
 {t:'“Work it as a timber forest,” says timber merchant Cordelia Ashwerne. “Nature has done the planting. We only have to do the cutting.”',e:{econ:2,env:-1,dep:'timber'},fx:'the self-planted forest is worked for timber, and every felled birch is replaced by two'},
 {t:'“Declare it a symbol of renewal,” says Culture Minister {CUL}. “Plant a memorial grove at the centre.”',e:{culture:2,env:2},fx:'the Renewal Forest has a memorial grove, and it is the most visited wood in {N}'},
 {t:'“Build houses there,” says a developer.',e:{econ:2,env:-3,happy:1},fx:'a new suburb stands in the regrown forest, and its streets are named after trees'}]},
{id:'dep-orchard-retire',c:'econ',t:'Old Orchards',q:'Orchards around {CAP} planted after the war have stopped bearing fruit. Thousands of old apple and cherry trees stand idle. Furniture makers say fruitwood is the most beautiful wood there is.',o:[
 {t:'“Fell and replant,” says furniture maker Augustin Pemberley-Shaw. “New trees for fruit, old wood for tables.”',e:{econ:3,culture:1,dep:'timber'},fx:'old orchards are felled for fine furniture and replanted, and apple wood tables sell abroad'},
 {t:'“Leave them for the bees,” says beekeeper Evadne Throstle.',e:{env:3},fx:'the old orchards stand, and are humming'},
 {t:'“Burn them as firewood,” says a farmer. “Apple wood smokes beautifully.”',e:{happy:1,env:-1},fx:'{CAP} smells of apple wood every winter'}]},
{id:'dep-cork-forest',c:'econ',t:'Bark Worth Having',q:'A grove of cork oaks near {CAP}, planted by a homesick ambassador in 1860, has grown into a forest. Nobody has harvested it in a hundred years. The bark is thirty centimetres thick.',o:[
 {t:'“Harvest the bark, and coppice the old trees for timber,” says forester Hamish Lockwood-Tay. “Two crops from one wood.”',e:{econ:3,dep:'timber'},fx:'the ambassador’s forest yields cork and timber, and every wine bottle in {N} is sealed with it'},
 {t:'“Protect the grove as a living memorial,” says the Foreign Ministry.',e:{culture:2,env:2},fx:'the Ambassador’s Grove is protected, and diplomats are taken there to feel homesick'},
 {t:'“Sell the cork rights to a wine country,” says Treasury official Cornelius Brackelsby.',e:{wealth:2,corrupt:1},fx:'a foreign winery owns the cork grove, and pays rent in bottles'}]},
{id:'dep-ship-timbers',c:'culture',t:'The Navy’s Forgotten Oaks',q:'Admiralty papers from 1790 reveal a royal forest near {CAP}, planted to build warships that were never ordered. Its oaks are now two hundred and thirty years old, each marked with a broad arrow, and the navy would like to know what it intends to do with them.',o:[
 {t:'“Fell them for timber at last,” says shipwright Tobias Grennaway-Hulme. “Every tree was grown straight for a mast. They have waited long enough.”',e:{econ:3,env:-1,culture:-1,dep:'timber'},fx:'the navy’s oaks are felled in turn and replanted, and a replica frigate is being built from the first of them'},
 {t:'“Keep them as a monument,” says naval historian Araminta Skellbrook. “The navy’s oldest fleet, still at anchor.”',e:{culture:2,env:2,tour:1},fx:'the Admiralty Oaks are a monument, and sailors salute them on the way past'},
 {t:'“Hand the forest to the navy,” says Defence. “They planted it.”',e:{mil:1,econ:-1},fx:'the navy runs a forest, and its officers have learnt to march in step through it'}]}
];
for(const is of DEP_ISSUES){ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;is.req=n=>depCities(n).length>0;ISSUES_RANDOM.push(is);}


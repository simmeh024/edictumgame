/* ───────── survey caches: a little of what the stores lack, dug up on your own land ─────────
   Every day (UTC) SVC_N caches turn up on a settled nation's own land. Each holds the resource its stores are shortest of
   (svcShort: stock plus two days' gain, against SVC_NEED, a useful amount of each), the first cache the shortest and the
   next the one after, on a hex whose land yields it where the nation has one (goods: a hex in a city's district). A cache
   is worth SVC_V in the Bureau's values (GB_VAL): 15 to 25 iron, oil or goods, 45 to 75 food, 38 to 63 timber. Tap the hex
   on the map and dig it up: the amount goes into the stockpile, up to its cap. Caches left at the day's end are gone.
   n.svc {d: UTC day, c: [[cell, resource, amount, dug 0|1], ...]} is in the private half (src/shim.js NX_KEYS). It is
   fixed at the day's first save (a COMMIT hook), so the caches stay put while stocks change; until then the page shows
   the same roll unsaved. */
const SVC_N=2,SVC_V=[45,75],SVC_NEED={food:40,timber:40,iron:25,oil:15,goods:30};
/* ── survey caches: pure ── */
/* resources from the shortest to the best stocked: what is in the stores plus two days' gain, against a useful amount */
function svcShort(st,rt,need){return Object.keys(need).map(r=>[r,(Math.max(0,+st[r]||0)+2*Math.max(0,+rt[r]||0))/need[r]]).sort((a,b)=>a[1]-b[1]||(a[0]<b[0]?-1:a[0]>b[0]?1:0)).map(x=>x[0]);}
/* a cache's amount: a value between V[0] and V[1] (u in 0..1), in units of the resource */
function svcAmt(r,u,val,V){return Math.max(1,Math.round((V[0]+(V[1]-V[0])*u)/val[r]));}
/* the day's caches: o {seed, day, cells (the nation's land without its cities, in map order), yields(r, c), near(c) (in a
   city's district), order (svcShort), val, V, n}; the same arguments always give the same caches */
function svcRoll(o){
  const out=[],used=new Set();
  for(let k=0;k<o.n&&k<o.order.length;k++){
    const r=o.order[k],R=rng(hash(String(o.seed)+':svc:'+o.day+':'+k)),free=o.cells.filter(c=>!used.has(c));if(!free.length)break;
    const fit=free.filter(c=>r==='goods'?o.near(c):o.yields(r,c)>0),pool=fit.length?fit:free,c=pool[Math.floor(R()*pool.length)];
    used.add(c);out.push([c,r,svcAmt(r,R(),o.val,o.V),0]);
  }
  return out;
}
/* ── survey caches: game ── */
const SVC={memo:null};
const svcDayOf=t=>Math.floor((t||Date.now())/DAY);
NORM_HOOKS.push((n,d)=>{const v=d&&d.svc;if(v&&Number.isInteger(v.d)&&Array.isArray(v.c))n.svc={d:v.d,c:v.c.filter(x=>Array.isArray(x)&&Number.isInteger(x[0])&&x[0]>=0&&x[0]<MAP.N&&RES.includes(x[1])&&Number.isFinite(+x[2])&&x[2]>0).slice(0,SVC_N).map(x=>[x[0],x[1],Math.min(200,Math.round(+x[2])),x[3]?1:0])};});
/* today's caches for the player's own nation: the saved ones, or the roll the next save will keep */
function svcPlan(n,now){
  try{
    if(!n||n.npc||OBS||cellOf(n.loc)<0)return null;
    const d=svcDayOf(now);if(n.svc&&n.svc.d===d)return n.svc;
    const T=territory(),mi=T.byId[myId()];if(mi===undefined)return null;
    if(SVC.memo&&SVC.memo.d===d&&SVC.memo.T===T&&SVC.memo.n===n)return SVC.memo.v;
    const CS=cityState(T),near=new Set(),cells=[];
    for(const ct of CS.all)if(T.owner[ct.c]===mi)for(const c of ct.dist||[])near.add(c);
    for(let c=0;c<MAP.N;c++)if(T.owner[c]===mi&&MAP.T[c]>=2&&!CS.byCell.has(c))cells.push(c);
    let rt={};try{rt=stockRates(S.nation);}catch(e){}
    const v={d,c:svcRoll({seed:n.seed,day:d,cells,yields:(r,c)=>CELL_RES[r][c],near:c=>near.has(c),order:svcShort(stockNow(n,now),rt,SVC_NEED),val:GB_VAL,V:SVC_V,n:SVC_N})};
    SVC.memo={d,T,n,v};return v;
  }catch(e){return null;}
}
const svcOpen=(n,now)=>{const P=svcPlan(n,now);return P?P.c.filter(x=>!x[3]):[];};
const svcNext=now=>(svcDayOf(now)+1)*DAY;
COMMIT_HOOKS.push((n,old,now)=>{try{if(n&&!n.npc&&n.name&&!(n.svc&&n.svc.d===svcDayOf(now))){const v=svcPlan(S.nation,now);if(v&&v.c.length&&v.d===svcDayOf(now))n.svc={d:v.d,c:v.c.map(x=>x.slice())};}}catch(e){}return [];});
/* how much of a cache fits in the stores now */
function svcRoom(n,r,now){try{return Math.max(0,stockCap(n)-num0(stockNow(n,now)[r]));}catch(e){return 0;}}
function svcDig(cell){
  const n0=S.nation;if(!n0||OBS)return;const now=Date.now(),P=svcPlan(n0,now);if(!P)return;
  const i=P.c.findIndex(x=>x[0]===cell&&!x[3]);if(i<0)return;
  const [c,r,amt]=P.c[i];if(svcRoom(n0,r,now)<1){render();return;}
  const n=clone(n0),st=stockNow(n,now),before=num0(st[r]);
  st[r]=stockLimit(n,r,before+amt,st[r]);const got=Math.round((num0(st[r])-before)*10)/10;
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.svc={d:P.d,c:P.c.map((x,j)=>j===i?[x[0],x[1],x[2],1]:x.slice())};
  gbBump(n,'svc',1,now);if(got>0)gbBump(n,'svcq',got,now);gbBump(n,'svcg:'+r,1,now);if(n.svc.c.every(x=>x[3]))gbBump(n,'svcall',1,now);
  commit(n);try{saveSoon();}catch(e){}
  try{NVX.ver++;}catch(e){}
  toast({m:`Your surveyors dug up ${fmtAmt(got)} ${resName(r)} ${placePhrase(c)}.`,k:'rw'});
  render();
  try{window.edictumStat&&window.edictumStat('survey_cache',{r,q:got});}catch(e){}
}
/* the hex panel, when the chosen hex holds a cache */
function svcHexHTML(cell){
  try{
    const n=S.nation,now=Date.now(),x=svcOpen(n,now).find(q=>q[0]===cell);if(!x)return '';
    const [,r,amt]=x,room=svcRoom(n,r,now),full=room<1;
    return `<div class="svc-card" id="svc-card"><p class="svc-k">Survey cache</p><p class="svc-t">${resIco(r)}<span><b>${amt} ${esc(resName(r))}</b> buried here</span></p>
      <p class="hint">${full?`Your ${esc(resName(r))} stores are full. Spend some first: the cache waits until ${esc(fmtTime(svcNext(now)))}.`:room<amt?`Your stores hold ${fmtStock(room)} more ${esc(resName(r))}, so you would take ${fmtStock(room)}.`:`Your surveyors found it while mapping your land. Gone at ${esc(fmtTime(svcNext(now)))}.`}</p>
      <button type="button" class="btn" data-act="svc-dig" data-c="${cell}"${full||OBS?' disabled':''}>Dig it up</button></div>`;
  }catch(e){return '';}
}
/* the territory panel on the map: today's caches, each a button to its hex */
function svcBoxHTML(n){
  try{
    const now=Date.now(),P=svcPlan(n,now);if(!P||!P.c.length)return '';
    const open=P.c.filter(x=>!x[3]),at=esc(fmtTime(svcNext(now)));
    return `<div class="svc-box" id="svc-box"><p class="svc-k">Survey caches today</p>${open.length?`<ul class="svc-list">${open.map(([c,r,amt])=>`<li>${resIco(r)}<span class="svc-tx"><b>${amt} ${esc(resName(r))}</b> ${esc(placePhrase(c))}</span><button type="button" class="linkish small" data-act="svc-go" data-c="${c}">Show</button></li>`).join('')}</ul><p class="hint">Tap a cache on the map and dig it up. New caches at ${at}.</p>`
      :`<p class="hint">You dug up today’s caches. New ones at ${at}.</p>`}</div>`;
  }catch(e){return '';}
}
/* on the main map: an X with a diamond in the resource's colour, over each cache not yet dug */
const SVC_RC={food:'#d39b2a',timber:'#a7743f',iron:'#7d8a99',oil:'#5a6bd6',goods:'#c0567a'};
function svcDraw(g,scr,off,col,s){
  try{
    const open=svcOpen(S.nation,Date.now());if(!open.length)return;
    for(const [c,r] of open){
      const [px,py]=scr(c);if(off(px,py))continue;const k=s*HEX_W<9?0.8:1;
      g.beginPath();g.moveTo(px-8*k,py-8*k);g.lineTo(px+8*k,py+8*k);g.moveTo(px+8*k,py-8*k);g.lineTo(px-8*k,py+8*k);g.lineCap='round';g.lineWidth=3.2*k;g.strokeStyle=col.sheet;g.stroke();g.lineWidth=1.6*k;g.strokeStyle=col.ink;g.stroke();
      g.beginPath();g.moveTo(px,py-5.5*k);g.lineTo(px+5.5*k,py);g.lineTo(px,py+5.5*k);g.lineTo(px-5.5*k,py);g.closePath();g.fillStyle=SVC_RC[r]||col.ink;g.fill();g.lineWidth=1.4*k;g.strokeStyle=col.sheet;g.stroke();
    }
    g.lineCap='butt';
  }catch(e){}
}
nvxCompute=(f=>function(n,now){const out=f.apply(this,arguments);try{const k=svcOpen(n,now).filter(x=>svcRoom(n,x[1],now)>=1).length;
  if(k>0){const x=out.map||(out.map={k:0,w:[],at:[],e:0,d:0}),w=k===1?'a survey cache to dig up':k+' survey caches to dig up';x.k+=k;x.w.push(w);x.at.push({sel:'.map-tabs [data-v="map"]',k,w});}}catch(e){}return out;})(nvxCompute);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="svc-"]');if(!el||!S.nation)return;const a=el.dataset.act,c=+el.dataset.c;
  if(!Number.isSafeInteger(c)||c<0||c>=MAP.N)return;
  if(a==='svc-dig')svcDig(c);
  /* on the map already, the panel changes in place; from another page, go there first (the land office's first-claims
     coach picks a block on arriving, lcPick), then choose the cache's hex */
  else if(a==='svc-go'){const pick=()=>{S.mapSel=null;S.mapCell=c;S.mapTarget=null;S.mapClaim=null;S.mapSite=null;S.mapInspect=null;};
    centerMain(c,NEAR_Z+1);pick();if(S.view!=='map'){go('map');pick();}updateMapPanel();redrawMaps();
    const d=document.querySelector('#svc-card .btn');if(d)try{d.focus({preventScroll:true});}catch(e){}}});
HELP_EXT.push({k:'svc',t:'Survey caches',body:()=>`<p>Every day your surveyors find <b>${SVC_N} caches</b> on your own land. Each holds whatever your stores are shortest of, the first cache the shortest and the second the next, and it lies on land that yields it where you have some: iron in the hills, oil on an oil field, food on farmland, goods beside a city.</p>
  <p>Open the Map, tap a cache (an X with a coloured diamond) and choose <b>Dig it up</b>. A cache holds 15 to 25 iron, oil or goods, 45 to 75 food or 38 to 63 timber, and goes straight into your stockpile, up to what your stores hold. The Map’s menu number counts the caches waiting. Caches you leave are gone when the day ends (midnight UTC), and new ones turn up.</p>
  <p>Digging earns achievements under Economy &amp; trade: for the caches you dig up, for every cache of a day, for each of the five resources and for what you find in all.</p>`});
/* the back pay for Platinum, Prismatic and Obsidian achievements earned before they paid land credits (ACH_TIER_LC): the
   credits count at once; this tells the nation, once, at its first save under the rule (n.atl) */
NORM_HOOKS.push((n,d)=>{if(d&&d.atl===1)n.atl=1;});
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name||n.atl===1)return [];n.atl=1;
  const was=old&&old.ach?old:null,k=achTierCredits(was);if(!k)return [];
  const by=[['p','Platinum'],['x','Prismatic'],['o','Obsidian']].map(([t,w])=>[achEarnedIds(was).filter(id=>ACH_BY_ID[id].t===t).length,w]).filter(([c])=>c).map(([c,w])=>c+' '+w);
  return [{k:'land',m:`Back pay from the honours office: Platinum, Prismatic and Obsidian achievements now pay ${ACH_TIER_LC.p}, ${ACH_TIER_LC.x} and ${ACH_TIER_LC.o} land credits each. Yours (${list(by)}) bring ${k} land credits.`}];
});

/* the caches' achievements, under Economy & trade: caches dug up (tally svc), units found (svcq), each resource found
   (svcg:<resource>), days with every cache dug up (svcall) */
achDef('eco','eco-svc1','b','X Marks the Spot','Dig up your first survey cache on the Map.',1,x=>aT(x,'svc'),{u:'c-spade'});
achDef('eco','eco-svc10','s','Spade in Hand','Dig up ten survey caches.',10,x=>aT(x,'svc'));
achDef('eco','eco-svc50','g','Treasure Hunter','Dig up fifty survey caches.',50,x=>aT(x,'svc'));
achDef('eco','eco-svc200','p','The Long Survey','Dig up two hundred survey caches.',200,x=>aT(x,'svc'));
achDef('eco','eco-svcall','b','Clean Sweep','Dig up every survey cache of a day before the day ends.',1,x=>aT(x,'svcall'));
achDef('eco','eco-svcall7','s','A Week in the Field','Dig up every survey cache of the day on seven days.',7,x=>aT(x,'svcall'),{u:'fp-peaks'});
achDef('eco','eco-svcres','s','Five Kinds of Treasure','Dig up a survey cache of each of the five resources.',5,x=>aKeys(x,'svcg:'));
achDef('eco','eco-svcq','g','Buried Riches','Dig up 1,000 units in all from survey caches.',1000,x=>aT(x,'svcq'));

/* ───────── the fifth tier: Prismatic achievements (200 prestige), and more Platinum ─────────
   Very hard goals on the same measures the other achievements use: a lifetime of play, not a lucky week. */
const aDesks=x=>x.npc?0:(Number.isInteger(x.n.ddc)?x.n.ddc:0);
const aBldN=x=>Object.values(aStanding(x)).reduce((a,b)=>a+b,0);
[['pop-1e7','x','Ten Trillion Voices',1e7,'Reach ten trillion people. The census is now a branch of astronomy.']]
  .forEach(([id,t,n,g,d])=>achDef('found',id,t,n,d,g,aPeak,{fm:'pop'}));
[['age-150','p','Sesquicentennial',150,'Reach 150 years of age: three hundred real days in office.'],['age-250','x','Quarter Millennium',250,'Reach 250 years of age: five hundred real days in office.']]
  .forEach(([id,t,n,g,d])=>achDef('found',id,t,n,d,g,x=>x.npc||!x.n.founded?0:Math.floor(Math.max(0,x.now-x.n.founded)/YEAR_MS),{fm:'yr'}));
[['law-2250','p','Statutes Without End',2250,'Make 2,250 decisions.'],['law-3000','x','The Great Codex',3000,'Make 3,000 decisions. Scholars will study them for centuries, slowly.']]
  .forEach(([id,t,n,g,d])=>achDef('law',id,t,n,d,g,aDec));
achDef('eco','eco-gdp100','x','Gilded Cosmos',`Reach an economic output of ${achMoney(1e14)} a year.`,1e14,aGdp,{fm:'money'});
[['land-hex1100','p','Most of the Map',1100],['land-hex1500','x','The Known World',1500]]
  .forEach(([id,t,n,g])=>achDef('land',id,t,n,`Hold ${g} hexes of land at once (${fmtArea(g)}).`,g,aHexes));
[['land-city26','p','A Skyline for Every Letter',26],['land-city30','x','Constellation of Cities',30]]
  .forEach(([id,t,n,g])=>achDef('land',id,t,n,`Have ${g} cities, counting the capital.`,g,x=>(x.n.cities||[]).length));
[['war-conq130','p','Borders in Pencil',130,'Take 130 hexes in war.'],['war-conq200','x','Atlas Rewritten',200,'Take 200 hexes in war. The mapmakers have unionised.']]
  .forEach(([id,t,n,g,d])=>achDef('war',id,t,n,d,g,x=>aT(x,'conq')));
[['games-m100','p','Podium Regular',100,'Win 100 medals.'],['games-m150','x','Hall of Champions',150,'Win 150 medals. The anthem is now the region’s best-known song.']]
  .forEach(([id,t,n,g,d])=>achDef('games',id,t,n,d,g,aMedals));
[['odd-ach300','p','Running Out of Jacket',300,'Earn 300 achievements.'],['odd-ach350','x','Every Ribbon',350,'Earn 350 achievements. The uniform now needs a second chest.']]
  .forEach(([id,t,n,g,d])=>achDef('odd',id,t,n,d,g,aAchN));
[['bld-ug-gold40','p','Golden Quarter',40,'Have 40 buildings with the gold block.'],['bld-ug-gold60','x','El Dorado',60,'Have 60 buildings with the gold block.']]
  .forEach(([id,t,n,g,d])=>achDef('bld',id,t,n,d,g,x=>aCxLv(x,5)));
achDef('bld','bld-sky120','x','Skyline of the Age','Have 120 buildings standing at once.',120,aBldN);
[['dip-rc40','p','Talent Agency',40,'Recruit 40 players through your link.'],['dip-rc60','x','Nation Builder',60,'Recruit 60 players. Whole regions owe you a drink.']]
  .forEach(([id,t,n,g,d])=>achDef('dip',id,t,n,d,g,x=>x.npc?0:Array.isArray(x.n.rcp)?x.n.rcp.length:0));
achDef('mus','mus-all','x','The Complete Collection','Collect every artefact in the Reach.',()=>aCollTotal(),x=>x.npc?0:aCollN('count',x.n),{need:achMuseum});
[['press-hold20','p','Front Page Regular',20,'Be the lead story of the newspaper 20 times.'],['press-hold30','x','Front Page Forever',30,'Be the lead story of the newspaper 30 times.']]
  .forEach(([id,t,n,g,d])=>achDef('press',id,t,n,d,g,x=>aT(x,'dsp:lead')));
[['land-ore20','p','Iron Crown',20,'Hold 20 large iron deposits at once.'],['land-ore30','x','Lord of the Lodes',30,'Hold 30 large iron deposits at once.']]
  .forEach(([id,t,n,g,d])=>achDef('land',id,t,n,d,g,aDeps));
[['eco-mkt1000','p','Pillar of the Bureau',1000,'Hand over 1,000 units at the Bureau’s market.'],['eco-mkt2000','x','Bureau Legend',2000,'Hand over 2,000 units at the Bureau’s market.']]
  .forEach(([id,t,n,g,d])=>achDef('eco',id,t,n,d,g,x=>aT(x,'mktq')));
[['eco-goods50','p','Workshop of the Reach',50,'Have your stockpile gain 50 goods a day.'],['eco-goods100','x','Engine of the Reach',100,'Have your stockpile gain 100 goods a day.']]
  .forEach(([id,t,n,g,d])=>achDef('eco',id,t,n,d,g,x=>aRate(x,'goods')));
achDef('eco','eco-iron50','x','Iron Age','Have your stockpile gain 50 iron a day.',50,x=>aRate(x,'iron'));
[['odd-desk180','p','Half a Year of Desks',180,'Clear your daily desk on 180 days.'],['odd-desk365','x','Every Day a Desk',365,'Clear your daily desk on 365 days.']]
  .forEach(([id,t,n,g,d])=>achDef('odd',id,t,n,d,g,aDesks));
achDef('odd','odd-stk365','x','Unbroken','Keep up a presence streak of 365 days.',365,x=>x.npc?0:stkDays(x.n));

/* ───────── first steps: easy Bronze achievements that walk a new player through the game ─────────
   Pages count the first time the player opens them (tally view:<page>, one save each, then never again). */
const FS_SKIP=new Set(['visit','admin','admin-help','admin-inbox','admin-stats','admin-shop','admin-online','admin-alliances']);
/* the first visit to a page is remembered here and written with the nation's next ordinary save (a save of its own would
   redraw the page just as it opens, and wipe what the player starts typing) */
const FS_PEND=new Set();
go=(f=>function(v){const r=f.apply(this,arguments);try{const n=S.nation;
  if(n&&!n.npc&&n.name&&!OBS&&S.mode!=='readonly'&&typeof v==='string'&&/^[a-z-]{2,24}$/.test(v)&&!FS_SKIP.has(v)&&!v.startsWith('admin')&&!tallyOf(n,'view:'+v))FS_PEND.add(v);}catch(e){}return r;})(go);
COMMIT_HOOKS.unshift((n,old,now)=>{if(!FS_PEND.size||!n||n.npc||!n.name)return [];for(const v of FS_PEND)if(!tallyOf(n,'view:'+v))gbBump(n,'view:'+v,1,now);FS_PEND.clear();return [];});
const fsSeen=x=>{const s=new Set(Object.keys(x.n.tly||{}).filter(k=>k.startsWith('view:')).map(k=>k.slice(5)));if(x.me)for(const v of FS_PEND)s.add(v);return s;};
const aPages=x=>x.npc?0:fsSeen(x).size;
const aViewed=(x,v)=>achYes(!x.npc&&fsSeen(x).has(v));
achDef('found','fs-pages10','b','Finding Your Way','Open ten different pages of the game.',10,aPages);
achDef('found','fs-pages20','b','Seen It All','Open twenty different pages of the game.',20,aPages);
achDef('found','fs-stats','b','Census Taker','Open the Statistics page and see your nation in figures.',1,x=>aViewed(x,'stats'),{fm:'bool'});
achDef('land','fs-map','b','Map Reader','Open the world map.',1,x=>aViewed(x,'map'),{fm:'bool',u:'c-spyglass'});
achDef('odd','fs-ach','b','Hall of Fame','Open the Achievements page.',1,x=>aViewed(x,'achievements'),{fm:'bool'});
/* the first steps' tour, all five stops (game/edictum.html, "the first steps"; the tally ntour) */
achDef('found','ntour','b','Shown Around','Take the tour of your new nation, all five stops.',1,x=>aTP(x,'ntour'),{fm:'bool',u:'t-initiate'});
achDef('gov','fs-brief','b','First Briefing','Answer a daily briefing on the Government page.',1,x=>aT(x,'brf'),{u:'c-mace'});
achDef('gov','fs-mandate','b','Spending Capital','Spend your mandate for the first time.',1,x=>aT(x,'mdt'));
achDef('odd','fs-desk','b','On the Desk','Finish your first daily desk task on the Edicts page.',1,x=>aT(x,'ddt'),{u:'c-candle'});
achDef('odd','fs-style','b','A Touch of Style','Change anything about your nation’s look in Customise.',1,x=>aT(x,'cz'));
achDef('soc','fs-move','b','Making a Difference','Move any census score by 5 points from where it started.',5,x=>{if(x.npc||!x.n.tlx)return 0;let b=0;for(const k of STAT_KEYS){const r=x.n.tlx[k];if(Array.isArray(r))b=Math.max(b,r[1]-r[0]);}return Math.min(5,Math.floor(b));});
achDef('found','fs-welcome','b','Welcome Aboard','Finish the first tutorial list, Welcome.',1,x=>{try{return achYes(x.me&&tutChOf(x.n).length>=1);}catch(e){return 0;}},{fm:'bool'});

/* ───────── achievements, round four (2026-11-12): the chat and the Community Board, the museum's floors, exhibitions and
   loans, arms and city crests, lakes, the Granary and the Market Hall, more deal slots ─────────
   What a player writes in the chat or on the board is kept by the server, not in the nation's record, so each line, post,
   reaction, follow or poster saved is counted here (ACH_PEND) and written to the tally with the nation's next ordinary
   save, as the first visit to a page is (a save of its own would redraw the page under the player's typing). Until then
   the player's own achievements count it too. */
const ACH_PEND=new Map();
function achPend(k,by){try{const n=S.nation;if(!n||n.npc||!n.name||OBS||S.mode==='readonly')return;ACH_PEND.set(k,(ACH_PEND.get(k)||0)+(by||1));}catch(e){}}
COMMIT_HOOKS.unshift((n,old,now)=>{if(!ACH_PEND.size||!n||n.npc||!n.name)return [];for(const [k,v] of ACH_PEND)gbBump(n,k,v,now);ACH_PEND.clear();return [];});
const aTP=(x,k)=>x.npc?0:aT(x,k)+(x.me?ACH_PEND.get(k)||0:0);
/* the board's own count of a nation's posts (cbUser, kept by the server since before this count), when the page has read it */
const aCbUser=x=>{try{return x.npc?null:cbUser(x.id);}catch(e){return null;}};
const aCbPosts=x=>Math.max(aTP(x,'cbp'),Math.floor(num0((aCbUser(x)||{}).n)));
/* the chat and the Community Board */
[['dip-ch1','b','Hello, Neighbours',1,'Send your first line in the chat, to your region or your alliance.'],['dip-ch100','s','Chatterbox',100,'Send 100 lines in the chat.'],['dip-ch1000','g','Talk of the Region',1000,'Send 1,000 lines in the chat. The whole region knows your voice.']]
  .forEach(([id,t,n,g,d])=>achDef('dip',id,t,n,d,g,x=>aTP(x,'rch')));
achDef('dip','dip-chre','b','Quick Reply','Reply to another nation’s line in the region chat.',1,x=>aTP(x,'rchr'),{fm:'bool'});
achDef('dip','dip-mn1','b','Name-Dropper','Mention another nation with an @ in the chat or on the Community Board.',1,x=>aTP(x,'mnt'),{fm:'bool'});
achDef('dip','dip-rx25','s','Show of Hands','React to 25 lines in the chat or posts on the Community Board.',25,x=>aTP(x,'rx'));
[['dip-cbt1','b','Open Letter',1,'Start a topic on the Community Board.'],['dip-cbt10','s','Agenda Setter',10,'Start 10 topics on the Community Board.']]
  .forEach(([id,t,n,g,d])=>achDef('dip',id,t,n,d,g,x=>aTP(x,'cbt')));
[['dip-cbp25','s','Regular Correspondent',25,'Write 25 posts on the Community Board, topics and replies together.'],['dip-cbp100','g','Pillar of the Board',100,'Write 100 posts on the Community Board.']]
  .forEach(([id,t,n,g,d])=>achDef('dip',id,t,n,d,g,aCbPosts));
achDef('dip','dip-cbf','b','Following the Story','Follow a topic on the Community Board, to hear when someone replies.',1,x=>aTP(x,'cbf'),{fm:'bool'});
achDef('dip','dip-cbs','b','Yours Faithfully','Sign your posts: write a signature for the Community Board in Customise.',1,x=>achYes(aTP(x,'cbs')||(aCbUser(x)||{}).sg),{fm:'bool'});

/* the museum, expanded: floors, a curator, takings, restoration, loans, exhibitions, the region's ranking */
const aMw=x=>x.npc?null:mwOf(x.n);
achDef('mus','mus-fl2','s','Mind the Stairs','Open the first floor of your museum.',1,x=>achYes(aMw(x)&&aMw(x).fl>=2),{fm:'bool'});
achDef('mus','mus-fl3','g','Under the Dome','Open the second floor and the dome of your museum.',1,x=>achYes(aMw(x)&&aMw(x).fl>=3),{fm:'bool'});
achDef('mus','mus-cur','b','Curator Appointed','Hire a curator for your museum.',1,x=>achYes(aMw(x)&&aMw(x).cu),{fm:'bool'});
[['mus-tk10','s','Gift Shop',10,'Collect the museum’s takings on 10 days.'],['mus-tk100','g','Box Office',100,'Collect the museum’s takings on 100 days.']]
  .forEach(([id,t,n,g,d])=>achDef('mus',id,t,n,d,g,x=>aTP(x,'mw:takings')));
[['mus-rs1','b','Steady Hands',1,'Send a worn artefact to the conservators.'],['mus-rs10','s','Conservation Studio',10,'Send 10 worn artefacts to the conservators.']]
  .forEach(([id,t,n,g,d])=>achDef('mus',id,t,n,d,g,x=>aTP(x,'mw:restore')));
[['mus-lo1','b','On Loan',1,'Lend an artefact to another nation’s museum.'],['mus-lo10','s','Travelling Collection',10,'Lend 10 artefacts to other nations’ museums.']]
  .forEach(([id,t,n,g,d])=>achDef('mus',id,t,n,d,g,x=>aTP(x,'mw:lend')));
achDef('mus','mus-ex1','s','Opening Night','Open a travelling exhibition in your museum.',1,x=>aMw(x)?Math.max(aTP(x,'mw:exhibit'),aMw(x).ex.length):0,{fm:'bool'});
achDef('mus','mus-ex6','g','The Full Season','Open all six travelling exhibitions, one a month as they come round.',6,x=>aMw(x)?new Set(aMw(x).ex.map(k=>Math.floor(+k)%MW_EXHIBITS.length).filter(v=>v>=0)).size:0);
[['mus-yr1','s','Pride of the Region',1,'Lead your region’s museums for a day.'],['mus-yr30','g','Museum of the Year',30,'Lead your region’s museums on 30 days.']]
  .forEach(([id,t,n,g,d])=>achDef('mus',id,t,n,d,g,x=>aMw(x)?aMw(x).yr:0));
achDef('mus','mus-cases','g','Not an Empty Case','Fill all twelve display cases, on every floor of your museum.',12,x=>{try{return x.npc?0:mwOnShow(x.n).length;}catch(e){return 0;}});
/* arms, city crests, the poster, the Nation page */
achDef('odd','odd-arms','b','Armigerous','Design a coat of arms in Customise and show it beside your flag.',1,x=>{try{return achYes(!x.npc&&czArmsOn(x.n));}catch(e){return 0;}},{fm:'bool'});
const aCrests=x=>{try{return x.npc?0:(x.n.cities||[]).filter(c=>ccHas(c)).length;}catch(e){return 0;}};
[['odd-crest1','b','Civic Pride',1,'Give one of your cities a crest of its own.'],['odd-crest5','s','Town Hall Heraldry',5,'Give five of your cities crests of their own.']]
  .forEach(([id,t,n,g,d])=>achDef('odd',id,t,n,d,g,aCrests));
achDef('odd','odd-crestall','g','A Crest on Every Gate','Give every one of your cities a crest of its own, with at least eight cities.',1,x=>{const C=x.n.cities||[];return achYes(!x.npc&&C.length>=8&&aCrests(x)===C.length);},{fm:'bool'});
achDef('odd','odd-poster','b','Wall Chart','Save or share a poster of your nation from the World map.',1,x=>aTP(x,'pst'),{fm:'bool'});
achDef('odd','odd-classified','b','For Your Eyes Only','Mark a section of your Nation page as classified, in Customise.',1,x=>{try{return achYes(clsOf(x.n).length);}catch(e){return 0;}},{fm:'bool'});
/* lakes: a hex of still water held, and a whole lake of five hexes or more */
function aLakes(x){return achM(x,'lakes',()=>{const o={held:0,whole:0};if(x.npc)return o;try{
  const T=territory(),i=T.byId[x.id];if(i===undefined)return o;const seen=new Uint8Array(MAP.N);
  for(let c=0;c<MAP.N;c++){if(seen[c]||!isLake(c))continue;const q=[c];seen[c]=1;let mine=0;
    for(let h=0;h<q.length;h++){const a=q[h];if(T.owner[a]===i)mine++;for(let d=0;d<6;d++){const j=MAP.nbr[a*6+d];if(j>=0&&!seen[j]&&isLake(j)){seen[j]=1;q.push(j);}}}
    o.held+=mine;if(mine===q.length&&q.length>=5)o.whole++;}
  }catch(e){}return o;});}
achDef('land','land-lake1','b','Still Waters','Hold a hex of a lake, still water enclosed by land.',1,x=>aLakes(x).held,{fm:'bool'});
achDef('land','land-lakeall','s','Lake District','Hold every hex of a lake of five hexes or more.',1,x=>aLakes(x).whole,{fm:'bool'});
/* the Granary and the Market Hall */
achDef('bld','bld-granary','b','Dry Storage','Complete a Granary, so less food spoils on its way to the stockpile.',1,x=>aBuilt(x,'granary'),{fm:'bool'});
achDef('bld','bld-granary5','s','Nothing Goes Off','Give a Granary all five upgrades, so no food spoils at all.',1,x=>{for(const c of x.n.cities||[])for(const b of c.b||[]){try{if(b.k==='granary'&&b.d<=x.now&&cxUps(b,x.now)>=CX_UG_MAX)return 1;}catch(e){}}return 0;},{fm:'bool'});
achDef('bld','bld-market','b','Market Day','Complete a Market Hall: one more trade deal slot.',1,x=>aBuilt(x,'market'),{fm:'bool'});
/* trade: every slot the Board of Trade gives, and one rented besides */
achDef('eco','eco-active12','g','Every Berth Taken','Have 12 trade deals running at once.',12,aDeals);
achDef('eco','eco-berth','b','Extra Berth','Rent an extra deal slot on the Trade page.',1,x=>achYes(!x.npc&&Array.isArray(x.n.trX)&&x.n.trX.length),{fm:'bool'});

/* ───────── achievements for Flock, provinces, warehouses, roads, mayors and city mood, the Assembly and parliament ───────── */
/* the Community Board, round two (2026-11-18): flag, arms, offers, pictures, search, other boards */
[['dip-cbfl','b','Colours Shown','Show your flag in a post on the Community Board: [my flag].','cbfl'],
 ['dip-cbar','b','Arms Displayed','Show your coat of arms in a post on the Community Board: [my arms].','cbar'],
 ['dip-cbof','b','Stall Holder','Post a trade offer on the Community Board.','cbof'],
 ['dip-cbpic','b','Picture This','Post a picture on the Community Board.','cbpic'],
 ['dip-cbsr','b','Back Issues','Search the Community Board.','cbsr']]
  .forEach(([id,t,nm,d,k])=>achDef('dip',id,t,nm,d,1,x=>aTP(x,k),{fm:'bool'}));
achDef('dip','dip-cbof10','s','Market Crier','Post 10 trade offers on the Community Board.',10,x=>aTP(x,'cbof'));
achDef('dip','dip-cbpic10','s','Photo Album','Post 10 pictures on the Community Board.',10,x=>aTP(x,'cbpic'));
achDef('dip','dip-cbfar','s','Foreign Correspondent','Write 10 posts on the boards of other regions.',10,x=>aTP(x,'cbfar'));
const aProvN=x=>achM(x,'prv',()=>{try{if(x.npc||!prvOnRec(x.n))return 0;const T=territory(),i=prvIdx(T,x.n);if(i===undefined)return 0;const N=prvNatWith(T,i,x.n.prov);return N&&N.prov?N.prov.filter(p=>p.cells&&p.cells.length).length:0;}catch(e){return 0;}});
const aWh=x=>achM(x,'wh',()=>{try{return x.npc?[]:whOwnEntries(x.n).filter(e=>e.b&&e.b.d<=x.now);}catch(e){return [];}});
const aInfra=(x,k)=>(Array.isArray(x.n.infra)?x.n.infra:[]).filter(r=>r&&Number.isFinite(r.d)&&r.d<=x.now&&(!k||r.k===k)).length;
const aMyCities=x=>achM(x,'mycities',()=>{try{const T=territory(),i=T.byId[x.id];if(i===undefined)return [];return cityState(T).all.filter(ct=>ct.hi===i&&ct.active);}catch(e){return [];}});
const aMood=(x,min)=>aMyCities(x).filter(ct=>{try{return cxMood(ct,x.now).v>=min;}catch(e){return false;}}).length;
const aMayors=x=>(x.n.cities||[]).filter(c=>{try{return !!cxCityExtras(c).my;}catch(e){return false;}}).length;
const aParl=x=>achM(x,'parl',()=>{try{return x.npc?null:gvParl(x.n,x.now);}catch(e){return null;}});
/* Flock */
[['flk-1','b','First Peep',1,'Post your first peep on Flock.'],['flk-25','s','Regular Peeper',25,'Post 25 peeps on Flock.'],['flk-100','g','Influencer',100,'Post 100 peeps on Flock. The nation hangs on every word.']]
  .forEach(([id,t,n,g,d])=>achDef('soc',id,t,n,d,g,x=>aT(x,'flk')));
[['flk-x1','b','Across the Timeline',1,'Reply to or quote another nation’s leader on Flock.'],['flk-x25','s','Timeline Diplomat',25,'Reply to or quote other nations’ leaders 25 times on Flock.']]
  .forEach(([id,t,n,g,d])=>achDef('soc',id,t,n,d,g,x=>aT(x,'flkx')));
/* provinces */
[['prv-2','b','A Second Seat',2,'Govern your land as two provinces.'],['prv-5','s','Federal Republic',5,'Govern your land as five provinces.'],['prv-10','g','United Provinces',10,'Govern your land as ten provinces.']]
  .forEach(([id,t,n,g,d])=>achDef('land',id,t,n,d,g,aProvN));
/* provinces added: the most ever held, each beyond the first worth PRV_CREDITS land credits */
[['prv-add1','b','Lines on the Map',1,'Add a province to your nation. Three land credits come with it.'],['prv-add4','s','Provincial Planner',4,'Add four provinces to your nation over time.'],['prv-add8','g','Patchwork Realm',8,'Add eight provinces to your nation over time.'],['prv-add15','p','Federation of Many',15,'Add fifteen provinces to your nation over time.'],['prv-add23','p','Every Seat Filled',23,'Add twenty-three provinces to your nation over time.']]
  .forEach(([id,t,n,g,d])=>achDef('land',id,t,n,d,g,x=>Math.max(0,prvPeak(x.n)-1)));
achDef('land','prv-gov5','s','Governor’s Ball','Appoint five governors.',5,x=>aT(x,'log:govnew'));
achDef('land','prv-merge','b','Two Become One','Merge two provinces into one.',1,x=>aT(x,'log:provmrg'));
/* provinces, round two (16 November 2026): devoted governors, Home Rule kept a week, full councils, an island province, a populous one */
const aPrvLive=x=>achM(x,'prvL',()=>{try{if(x.npc||!prvOnRec(x.n))return null;const T=territory(),i=prvIdx(T,x.n);if(i===undefined)return null;const N=prvPops(T,prvNatWith(T,i,x.n.prov));return N&&N.prov?{T,i,N,live:N.prov.filter(p=>!p.dorm&&p.cells.length)}:null;}catch(e){return null;}});
const aPrvDevoted=x=>{const R=aPrvLive(x);return achYes(!!R&&R.live.length>=5&&R.live.every(p=>{const g=p.q.g;return !!g&&!g.ac&&prvLoy(x.n,p,R.N,x.now)>=70;}));};
/* whole days the longest-serving Home Rule has lasted; one set before its date was kept counts as a week */
const aPrvHome=x=>{const R=aPrvLive(x);if(!R)return 0;let d=0;for(const p of R.live){const q=p.q;if((q.a||0)<3)continue;d=Math.max(d,q.at>0?Math.floor(Math.max(0,x.now-q.at)/DAY):7);}return Math.min(d,7);};
const aPrvCouncils=x=>{const R=aPrvLive(x);return R?R.live.filter(p=>{const c=p.q.c;return Array.isArray(c)&&!!c[0]&&!!c[1]&&!!c[2];}).length:0;};
const aPrvIsle=x=>{const R=aPrvLive(x);if(!R||R.live.length<2)return 0;const I=seaIsles(R.T,R.i);return achYes(I.main>=0&&R.live.some(p=>p.cells.every(c=>I.id.get(c)!==I.main)));};
const aPrvBig=x=>{const R=aPrvLive(x);return R?R.live.reduce((m,p)=>Math.max(m,p.pop||0),0):0;};
achDef('land','prv-devoted','g','Devoted Federation','Govern five or more provinces, every one with a Devoted governor: loyalty 70 or more.',1,aPrvDevoted,{fm:'bool'});
achDef('land','prv-home','s','Home Rule','Keep a province under Home Rule for seven days.',7,aPrvHome);
[['prv-council1','b','A Full Bench',1,'Fill all three seats of a provincial council: Treasurer, Constable and Planner.'],['prv-council5','s','Councils Everywhere',5,'Have full councils in five provinces at once.']]
  .forEach(([id,t,n,g,d])=>achDef('land',id,t,n,d,g,aPrvCouncils));
achDef('land','prv-isle','s','Island Province','Make a province of land that lies wholly off your capital’s island.',1,aPrvIsle,{fm:'bool'});
[['prv-pop1','b','A Million Subjects',1,'Have a province of a million people.'],['prv-pop10','s','A Nation Within',10,'Have a province of ten million people.']]
  .forEach(([id,t,n,g,d])=>achDef('land',id,t,n,d,g,aPrvBig,{fm:'pop'}));
/* provinces, round two: end */
/* warehouses */
achDef('bld','wh-1','b','Somewhere to Put It','Complete a Warehouse.',1,x=>aWh(x).length);
achDef('bld','wh-3','s','Three Depots','Have a Warehouse in three cities.',3,x=>aWh(x).length);
achDef('bld','wh-t3','s','Stacked to the Rafters','Raise a Warehouse to its third tier.',1,x=>achYes(aWh(x).some(e=>whLevel(e.b,x.now)>=2)),{fm:'bool'});
achDef('bld','wh-max','g','The Great Depot','Raise a Warehouse to its final tier.',1,x=>achYes(aWh(x).some(e=>whLevel(e.b,x.now)>=WH_BONUS.length-1)),{fm:'bool'});
/* roads and transport */
achDef('land','tr-1','b','All Roads','Build your first road.',1,x=>aInfra(x,'road'));
achDef('land','tr-10','s','Road Network','Have 10 roads, rail lines, bridges or sea tunnels finished.',10,x=>aInfra(x)-aInfra(x,'sea'));
achDef('land','tr-rail','g','Iron Horse','Finish a rail line.',1,x=>aInfra(x,'rail'));
achDef('land','tr-bridge','s','Mind the Gap','Finish a bridge.',1,x=>aInfra(x,'bridge'));
achDef('land','tr-tunnel','g','Light at the End','Finish a sea tunnel.',1,x=>aInfra(x,'tunnel'));
achDef('land','tr-all','g','Every Road Leads Home','Have at least four cities, every one of them on a road.',1,x=>{const C=aMyCities(x);return achYes(C.length>=4&&C.every(ct=>cxRoadAt(ct.fn,ct.c,x.now,ct.tT)));},{fm:'bool'});
/* mayors and city mood */
achDef('land','my-1','b','Chain of Office','Appoint a mayor.',1,aMayors);
achDef('land','my-all','s','A Mayor for Every Town','Have a mayor in every city, with at least four cities.',1,x=>{const c=(x.n.cities||[]).length;return achYes(c>=4&&aMayors(x)>=c);},{fm:'bool',u:'fp-embattled'});
achDef('land','md-thrive','s','City of Plenty','Have a city whose mood is Thriving.',1,x=>aMood(x,75));
achDef('land','md-all','g','Content Nation','Have at least five cities, every one Content or better.',1,x=>{const C=aMyCities(x);return achYes(C.length>=5&&aMood(x,50)===C.length);},{fm:'bool'});
achDef('land','md-10','p','Golden Age of Cities','Have ten Thriving cities at once.',10,x=>aMood(x,75));
/* the Regional Assembly */
[['asm-1','b','Order, Order',1,'Sit through your first Assembly session.'],['asm-25','s','Seasoned Member',25,'Sit through 25 Assembly sessions.']]
  .forEach(([id,t,n,g,d])=>achDef('dip',id,t,n,d,g,x=>aT(x,'asm:res')));
[['asm-mine','s','Author of the Motion',1,'See a resolution you proposed pass the Assembly.'],['asm-mine5','g','Legislator of the Reach',5,'See five resolutions you proposed pass the Assembly.']]
  .forEach(([id,t,n,g,d])=>achDef('dip',id,t,n,d,g,x=>aT(x,'asm:mine')));
[['asm-del','s','Delegate of the Reach',1,'Serve a term as Delegate of the Regional Assembly.'],['asm-del5','p','Perennial Delegate',5,'Serve five terms as Delegate.']]
  .forEach(([id,t,n,g,d])=>achDef('dip',id,t,n,d,g,x=>aT(x,'asm:del')));
/* votes cast at the close of a count, the longest unbroken run of them (n.asm.vs.b), reasons, opposition, repeals */
[['asm-vote1','b','Ayes to the Right',1,'Cast your first vote in an Assembly count.'],['asm-vote50','g','Division Bell',50,'Vote in 50 Assembly counts.']]
  .forEach(([id,t,n,g,d])=>achDef('dip',id,t,n,d,g,x=>aT(x,'asm:vote')));
[['asm-run10','s','Never Missed a Count',10,'Vote in 10 Assembly counts in a row.'],['asm-run30','p','Fixture of the Chamber',30,'Vote in 30 Assembly counts in a row: three months without missing one.']]
  .forEach(([id,t,n,g,d])=>achDef('dip',id,t,n,d,g,x=>{const v=x.n.asm&&x.n.asm.vs;return v&&Number.isInteger(v.b)?v.b:0;}));
achDef('dip','asm-why5','b','For the Record','Give a reason with your vote in 5 Assembly counts.',5,x=>aT(x,'asm:why'));
achDef('dip','asm-opp5','s','Loyal Opposition','Vote against 5 resolutions that pass anyway.',5,x=>aT(x,'asm:opp'));
achDef('dip','asm-repeal','s','Second Thoughts','See a repeal you proposed pass the Assembly.',1,x=>aT(x,'asm:rep'));
/* commendations and condemnations: wearing the laurel or the censure, and proposing one that passes */
[['asm-laurel','s','Laurel Wreath',1,'Be commended by your region’s Assembly.'],['asm-laurel3','g','Garlanded',3,'Be commended by the Assembly three times.']]
  .forEach(([id,t,n,g,d])=>achDef('dip',id,t,n,d,g,x=>aT(x,'asm:lau')));
achDef('dip','asm-censured','b','Strongly Worded','Be condemned by your region’s Assembly. It happens to the best of nations.',1,x=>aT(x,'asm:cen'));
achDef('dip','asm-praise','b','Kind Words','See a commendation you proposed pass the Assembly.',1,x=>aT(x,'asm:prs'));
achDef('dip','asm-rebuke','s','Public Rebuke','See a condemnation you proposed pass the Assembly.',1,x=>aT(x,'asm:reb'));
/* elections and parliament */
achDef('gov','gv-alone','s','Governing Alone','Have one party govern with a majority of its own.',1,x=>{const P=aParl(x);return achYes(!!P&&P.sys!=='none'&&P.gov.length===1&&P.govSeats>=P.maj);},{fm:'bool'});
achDef('gov','gv-coal','b','Coalition of the Willing','Have three or more parties govern together.',1,x=>{const P=aParl(x);return achYes(!!P&&P.gov.length>=3);},{fm:'bool'});
achDef('gov','gv-seats','g','A Full House','Have a parliament of 600 seats or more.',600,x=>{const P=aParl(x);return P?P.seats:0;});
achDef('gov','gv-senate','b','Upper Chamber','Have an upper house sitting.',1,x=>{const P=aParl(x);return achYes(!!(P&&P.senate));},{fm:'bool'});
[['md-spend10','s','Mandate Spender',10,'Spend your mandate 10 times.'],['md-spend50','g','Political Capital',50,'Spend your mandate 50 times.']]
  .forEach(([id,t,n,g,d])=>achDef('gov',id,t,n,d,g,x=>aT(x,'mdt')));
[['brf-10','b','Read the Briefing',10,'Answer 10 daily briefings.'],['brf-60','s','Well Briefed',60,'Answer 60 daily briefings.']]
  .forEach(([id,t,n,g,d])=>achDef('gov',id,t,n,d,g,x=>aT(x,'brf')));

/* ───────── Obsidian: secret, extreme versions of the hardest goals (500 prestige each) ─────────
   Shown only as "Obsidian (?)" with a hint until earned. */
const OBS_HINT='An extreme feat the honours office will not describe until it is done.';
achDef('found','obs-pop','o','The Uncountable','Reach a hundred trillion people.',1e8,aPeak,{fm:'pop',sec:OBS_HINT});
achDef('found','obs-age','o','Half a Millennium','Reach 500 years of age: a thousand real days in office.',500,x=>x.npc||!x.n.founded?0:Math.floor(Math.max(0,x.now-x.n.founded)/YEAR_MS),{fm:'yr',sec:OBS_HINT});
achDef('law','obs-law','o','Infinite Statute','Make 5,000 decisions.',5000,aDec,{sec:OBS_HINT});
achDef('land','obs-land','o','From Sea to Sea to Sea','Hold 2,500 hexes of land at once.',2500,aHexes,{sec:OBS_HINT});
/* the daily desk: its rare and legendary tasks, and the kinds of task done */
achDef('found','desk-compass','b','Desk and Compass','Finish a desk task at the outfitters, for a building that helps your explorers, or to a lost place.',1,x=>achYes((x.n.ddk||[]).some(k=>['xu','xpb','lost'].includes(k))),{fm:'bool'});
achDef('found','desk-kinds12','s','Jack of All Trades','Finish desk tasks of 12 different kinds.',12,x=>(x.n.ddk||[]).length);
achDef('found','desk-rare10','s','Rarer Still','Finish 10 rare desk tasks.',10,x=>ddrOf(x.n));
achDef('found','desk-rare50','g','A Taste for the Rare','Finish 50 rare desk tasks.',50,x=>ddrOf(x.n));
achDef('found','desk-leg1','g','The Stuff of Legend','Finish a legendary desk task within its seven days.',1,x=>ddlcOf(x.n));
achDef('found','desk-leg5','p','Legend of the Desk','Finish 5 legendary desk tasks.',5,x=>ddlcOf(x.n));
achDef('found','desk-leg25','o','Myth and Minutes','Finish 25 legendary desk tasks.',25,x=>ddlcOf(x.n),{sec:OBS_HINT});
/* desk round two (2026-11-23): more desks cleared, presence milestones, swaps, the week's goals and a desk of every kind */
[['found-desk10','b','Tidy Desk, Tidy Mind',10,'Clear your daily desk 10 times.'],['found-desk50','s','Paper Pusher',50,'Clear your daily desk 50 times.'],
 ['found-desk250','p','Master of the Rolls',250,'Clear your daily desk 250 times.'],['found-desk365','x','A Year of Clear Desks',365,'Clear your daily desk 365 times.']]
  .forEach(([id,t,nm,g,d])=>achDef('found',id,t,nm,d,g,x=>aNum(x.n.ddc)));
[['found-stk14','b','Fortnightly',14,'Keep up a presence streak of 14 days.'],['found-stk60','s','Season Ticket',60,'Keep up a presence streak of 60 days.']]
  .forEach(([id,t,nm,g,d])=>achDef('found',id,t,nm,d,g,x=>x.npc?0:stkDays(x.n)));
achDef('found','desk-swap1','b','Swap Shop','Swap a task on your daily desk for another.',1,x=>aNum(x.n.ddsw));
achDef('found','desk-swap25','s','Change of Plan','Swap 25 tasks on your daily desk.',25,x=>aNum(x.n.ddsw));
achDef('found','desk-ally1','s','All Hands','Help an alliance of yours reach its goal for the week.',1,x=>wgaOf(x.n));
achDef('found','desk-ally10','g','Many Hands','Help your alliances reach 10 weekly goals.',10,x=>wgaOf(x.n));
achDef('found','desk-region1','s','Common Cause','Help your region reach its goal for the week.',1,x=>wgrOf(x.n));
achDef('found','desk-region10','g','The Whole Region Over','Help your region reach 10 weekly goals.',10,x=>wgrOf(x.n));
achDef('found','desk-kinds20','g','Every Drawer in the Desk','Finish desk tasks of 20 different kinds.',20,x=>(x.n.ddk||[]).length);
achDef('found','desk-new1','b','Something New','Finish the week’s new-to-you task on your daily desk.',1,x=>ddncOf(x.n));
achDef('found','desk-new10','s','Never a Dull Week','Finish 10 of the weeks’ new-to-you tasks.',10,x=>ddncOf(x.n));
achDef('war','obs-war','o','Empire Without End','Take 400 hexes in war.',400,x=>aT(x,'conq'),{sec:OBS_HINT});
achDef('games','obs-games','o','The Eternal Games','Win 300 medals.',300,aMedals,{sec:OBS_HINT});
achDef('odd','obs-desk','o','Two Years at the Desk','Clear your daily desk on 730 days.',730,aDesks,{sec:OBS_HINT});
achDef('odd','obs-ach','o','The Last Ribbon','Earn 400 achievements.',400,aAchN,{sec:OBS_HINT});

/* ───────── more statistics: two free tabs, and the Chancery Club's Bureau ─────────
   Free for everyone: Region trends (the region's average census scores over the last 90 days, from every nation's
   own history) and Budget & flows (the money and each resource, in and out, and the cities ranked by what they make).
   For members of the Chancery Club, the Bureau: a dashboard of pinned figures, long-range charts (the National
   Chronicle's daily snapshots and the nation's own history, up to a year), records and streaks, a weekly report card
   to print or save, where the nation stands in the region, projections at the present pace, and an export of all of
   it. Using the Bureau earns three honours (no prestige: the Club adds none) and the epithet "the Well-Informed".
   Nothing here tells a member anything about another nation that its own pages do not already show. */
const SB_KEYS=['pop',...STAT_KEYS];
const sbName=k=>k==='pop'?'Population':(STATS[k]&&STATS[k].n)||k;
const sbFmt=(k,v)=>v==null||!isFinite(v)?'—':k==='pop'?fmtPop(v):fmt1(v);
const sbLow=k=>typeof LOWER_BETTER!=='undefined'&&LOWER_BETTER.has(k);
const sbVal=(q,k)=>k==='pop'?q.p:(q.s&&typeof q.s[k]==='number'?q.s[k]:null);
const sbDays=ms=>{const d=ms/DAY;return d<1?'under a day':d<1.5?'about a day':d<60?Math.round(d)+' days':Math.round(d/30)+' months';};
/* a nation's history as one point a day: the Chronicle's snapshots (members), its own recent record, and now */
function sbSeries(x){
  const n=x.n,by=new Map(),put=(t,p,s)=>{if(!(t>0))return;const d=new Date(t).toISOString().slice(0,10),o=by.get(d);if(!o||o.t<=t)by.set(d,{t,p,s});};
  if(x.me&&CHR.docs)for(const q of chrAll().s)put(Date.parse(q.day+'T12:00:00Z'),q.p,q.s||{});
  for(const h of (n.npc?n._hist:n.hist)||[]){if(!h)continue;const s=sOfH(h);put(h.t,typeof h.p==='number'?h.p:n.npc?npcPop(n,h.t):null,s);}
  put(Date.now(),popNow(n),{...(n.s||{})});
  return [...by.values()].sort((a,b)=>a.t-b.t);
}
function sbAt(ser,t){let b=null;for(const q of ser){if(q.t<=t)b=q;else break;}return b;}
/* a small chart: one or two lines over time, the second on its own scale at the right */
function sbChart(ser,k1,k2,o){
  o=o||{};const W=o.w||640,H=o.h||220,P={l:46,r:k2?46:12,t:10,b:22},pts=ser.filter(q=>sbVal(q,k1)!=null);
  if(pts.length<2)return `<p class="hint sb-empty">Not enough history yet: a line appears once there are two days of figures.</p>`;
  const x0=pts[0].t,x1=pts[pts.length-1].t,X=t=>P.l+(t-x0)/(x1-x0||1)*(W-P.l-P.r);
  const scale=k=>{const v=pts.map(q=>sbVal(q,k)).filter(v=>v!=null);let lo=Math.min(...v),hi=Math.max(...v);if(k!=='pop'&&o.fixed!==false){lo=Math.max(0,Math.floor(lo/10)*10-0);hi=Math.min(100,Math.ceil(hi/10)*10);}if(hi-lo<1e-6){hi+=1;lo-=1;}return {lo,hi,Y:v=>P.t+(1-(v-lo)/(hi-lo))*(H-P.t-P.b)};};
  const line=(k,S,cls)=>`<path class="${cls}" d="${pts.filter(q=>sbVal(q,k)!=null).map((q,i)=>(i?'L':'M')+X(q.t).toFixed(1)+','+S.Y(sbVal(q,k)).toFixed(1)).join('')}"/>`;
  const A=scale(k1),B=k2?scale(k2):null,ax=(S,k,x,anchor)=>[S.lo,(S.lo+S.hi)/2,S.hi].map(v=>`<text class="sb-at" x="${x}" y="${(S.Y(v)+3).toFixed(1)}" text-anchor="${anchor}">${esc(k==='pop'?(v>=1000?fmt1(v/1000)+'bn':(v>=100?Math.round(v):fmt1(v))+'m'):Math.round(v))}</text>`).join('');
  const grid=[A.lo,(A.lo+A.hi)/2,A.hi].map(v=>`<line class="sb-g" x1="${P.l}" x2="${W-P.r}" y1="${A.Y(v).toFixed(1)}" y2="${A.Y(v).toFixed(1)}"/>`).join('');
  const d0=new Date(x0),d1=new Date(x1),lab=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  return `<svg class="sb-chart${o.mini?' mini':''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(sbName(k1))}${k2?' and '+esc(sbName(k2)):''}, ${esc(lab(d0))} to ${esc(lab(d1))}: ${esc(sbFmt(k1,sbVal(pts[0],k1)))} to ${esc(sbFmt(k1,sbVal(pts[pts.length-1],k1)))}">
    ${o.mini?'':grid+ax(A,k1,P.l-6,'end')+(B?ax(B,k2,W-P.r+6,'start'):'')+`<text class="sb-at" x="${P.l}" y="${H-5}">${esc(lab(d0))}</text><text class="sb-at" x="${W-P.r}" y="${H-5}" text-anchor="end">${esc(lab(d1))}</text>`}
    ${line(k1,A,'sb-l1')}${B?line(k2,B,'sb-l2'):''}</svg>`;
}

/* ── free: Region trends ── */
function sbRegionSeries(days){
  /* every nation's own history, walked once in step with the days (a pointer each), so 300 nations stay quick */
  const now=Date.now(),L=allNations().filter(x=>x.n&&!x.n.dormant),sers=L.map(x=>sbSeries(x)),ptr=sers.map(()=>-1),out=[];
  for(let d=days;d>=0;d--){const t=now-d*DAY,sum={},cnt={};let k=0;
    sers.forEach((ser,i)=>{while(ptr[i]+1<ser.length&&ser[ptr[i]+1].t<=t)ptr[i]++;const q=ptr[i]>=0?ser[ptr[i]]:null;if(!q||!q.s)return;k++;for(const key of STAT_KEYS){const v=q.s[key];if(typeof v==='number'){sum[key]=(sum[key]||0)+v;cnt[key]=(cnt[key]||0)+1;}}});
    const row={t,s:{},k};for(const key of STAT_KEYS)row.s[key]=cnt[key]?sum[key]/cnt[key]:null;out.push(row);}
  return {rows:out.filter(r=>r.k>0),nations:L.length};
}
function sbTrends(){
  const {rows,nations}=sbRegionSeries(90);if(rows.length<2)return `<div class="empty"><p class="empty-h">No trends yet</p><p>The region needs a few days of history first.</p></div>`;
  const a=rows[0],b=rows[rows.length-1],ch=STAT_KEYS.map(k=>[k,(b.s[k]??0)-(a.s[k]??0)]).sort((p,q)=>Math.abs(q[1])-Math.abs(p[1]));
  const movers=ch.filter(([,v])=>Math.abs(v)>=0.5).slice(0,3),since=new Date(a.t).toLocaleDateString('en-GB',{day:'numeric',month:'long'});
  const head=movers.length?`Since ${since}, across ${nations} nations, ${list(movers.map(([k,v])=>`the average ${sbName(k).toLowerCase()} ${v>0?'rose':'fell'} by ${fmt1(Math.abs(v))}`))}.`:`Since ${since}, the ${nations} nations of ${REG.the} have hardly moved on average.`;
  return `<p class="sb-lede">${esc(cap1(head))}</p><p class="hint">The average of every nation in ${esc(REG.the)}, player and computer, from each one’s own history. Your nation is part of the average.</p>
    <div class="sb-grid">${ch.map(([k,v])=>`<figure class="sb-tile"><figcaption><span>${esc(sbName(k))}</span><b>${fmt1(b.s[k]??0)}</b><span class="sb-d ${v>0.05?'up':v<-0.05?'dn':''}">${v>0?'+':v<0?'−':''}${fmt1(Math.abs(v))}</span></figcaption>${sbChart(rows.map(r=>({t:r.t,s:r.s})),k,null,{w:220,h:60,mini:1})}</figure>`).join('')}</div>`;
}

/* ── free: Budget & flows ── */
/* each resource as two bars on its own scale: where its day comes from, and where it goes */
const SB_IN=[['land','From land'],['bld','From buildings'],['buy','Bought'],['short','Short']],SB_OUT=[['use','Used'],['sold','Sold'],['left','Left over']];
function sbFlowBars(flow){
  if(!flow.length)return '';
  const tot=(f,K)=>K.reduce((s,[k])=>s+(f[k]||0),0);
  const bar=(f,K,lab,max=Math.max(1e-6,tot(f,SB_IN),tot(f,SB_OUT)))=>`<div class="sbf-bar" role="img" aria-label="${esc(lab)}: ${esc(K.filter(([k])=>f[k]>0.05).map(([k,l])=>l.toLowerCase()+' '+fmtAmt(f[k])).join(', ')||'nothing')}">${K.map(([k,l])=>f[k]>0.05?`<i class="sbf-${k}" style="width:${(f[k]/max*100).toFixed(2)}%" title="${esc(l)}: ${fmtAmt(f[k])} a day"></i>`:'').join('')}</div>`;
  return `<p class="sb-sub">In and out, side by side</p><div class="sbf">${flow.map(f=>`<div class="sbf-row"><span class="sbf-r">${esc(RES_INFO[f.r][0])}</span><div class="sbf-pair">${bar(f,SB_IN,RES_INFO[f.r][0]+' in')}${bar(f,SB_OUT,RES_INFO[f.r][0]+' out')}</div></div>`).join('')}</div>
    <ul class="sbf-key">${[...SB_IN,...SB_OUT].map(([k,l])=>`<li><i class="sbf-${k}"></i>${esc(l)}</li>`).join('')}</ul><p class="hint">Top bar: where each day’s supply comes from. Bottom bar: where it goes. Each resource is shown on its own scale.</p>`;
}
function sbBudget(x,A){
  const n=x.n,now=Date.now(),cur=plural(n.currency||'crown');let g=0;try{g=gdp(n,now,x.id)||0;}catch(e){g=0;}
  const spend=g*((n.s&&n.s.tax)||0)/100,b=budgetSorted(n),max=(b[0]&&b[0].pct)||1;
  const T=territory(),i=T.byId[x.id],E=economy();let res='',cities='';
  if(i!==undefined&&E&&E.prod){const CS=cityState(T),ag=CS.agg[i]||{add:{}};
    /* the Canneries (2026-11-27): the food they take in is used, and the goods they put out are made by a building, not
       the land; economy() takes the food off the supply and adds the goods to what is made, so put each in its column */
    const cf=(E.can&&E.can[i])||0,cg=cf*CAN_RATE,canIn=r=>r==='food'?cf:0,canOut=r=>r==='goods'?cg:0;
    const flow=[];res=`<div class="sb-flow-w"><table class="st-table st-cols sb-flow"><thead><tr><th scope="col">A day</th><th scope="col" title="Made by your land">Land</th><th scope="col" title="Made by buildings in your cities">Buildings</th><th scope="col" title="Used by your people, building upkeep and Canneries">Used</th><th scope="col" title="Sent abroad in trade deals">Sold</th><th scope="col" title="Received in trade deals">Bought</th><th scope="col" title="Left over each day">Net</th></tr></thead><tbody>${RES.map(r=>{const bld=(ag.add&&ag.add[r]||0)+canOut(r),tot=E.prod[r][i]||0,bal=(E.sup[r][i]||0)-(E.dem[r][i]||0),use=(E.dem[r][i]||0)+canIn(r);
      flow.push({r,land:Math.max(0,tot-bld),bld,buy:Math.max(0,(E.sup[r][i]||0)+canIn(r)-tot+(E.exp[r][i]||0)),use,sold:E.exp[r][i]||0,left:Math.max(0,bal),short:Math.max(0,-bal)});
      return `<tr><th scope="row">${resIco(r,'s')}${esc(RES_INFO[r][0])}</th><td>${fmtAmt(Math.max(0,tot-bld))}</td><td>${fmtAmt(bld)}</td><td>${fmtAmt(use)}</td><td>${fmtAmt(E.exp[r][i]||0)}</td><td>${fmtAmt(E.imp[r][i]||0)}</td><td class="${bal<-0.05?'sb-neg':bal>0.05?'sb-pos':''}">${bal>0?'+':bal<0?'−':''}${fmtAmt(Math.abs(bal))}</td></tr>`;}).join('')}</tbody></table></div>`
      +(cf>=0.05?`<p class="hint sb-can">Used food includes the ${fmtAmt(cf)} a day your Canneries take in; the ${fmtAmt(cg)} goods they put out are under Buildings.</p>`:'')+sbFlowBars(flow);
    /* each city's share of the canned goods: its Cannery's reach (as cxCityAgg reckons it) against all of the nation's */
    const reach=c=>Array.isArray(c.done)&&c.done.includes('cannery')?CAN_FOOD*(c.ug&&c.ug.cannery?CX_LV[c.ug.cannery]:1)*(c.mk||1):0,rAll=ag.can||0;
    const mine=CS.all.filter(c=>c.hi===i&&c.active).map(c=>{const nc=(n.cities||[]).find(q=>q.c===c.c),o={...(c.buildOutput||{})},k=cg>0&&rAll>0?reach(c)/rAll:0;if(k>0)o.goods=(o.goods||0)+cg*k;const sum=RES.reduce((s,r)=>s+(o[r]||0),0);return {nm:nc?cityLabel(n,nc):landName(c.c),sum,o,b:(c.done||[]).length};}).sort((p,q)=>q.sum-p.sum);
    cities=mine.length?`<ol class="sb-cities">${mine.map(c=>`<li><b>${esc(c.nm)}</b><span class="hint">${c.b} ${c.b===1?'building':'buildings'}</span><span>${c.sum>0?esc(RES.filter(r=>c.o[r]>0.05).map(r=>fmtAmt(c.o[r])+' '+resName(r)).join(', '))+' a day':'Nothing from buildings yet'}</span></li>`).join('')}</ol>`:'<p class="hint">No cities yet.</p>';}
  return `<div class="st-grid">${stCard('The money',`<div class="st-tiles sb-money"><div class="fig"><span class="lbl">Output a year</span><span class="fig-v st-v">${esc(fmtBig(g))}</span><span class="fig-s">${esc(cur)}</span></div><div class="fig"><span class="lbl">Taken in tax</span><span class="fig-v st-v">${Math.round((n.s&&n.s.tax)||0)}%</span><span class="fig-s">${esc(fmtBig(spend))} ${esc(cur)}</span></div></div>${x.id===myId()&&!OBS?`<p class="hint">${txGo('What your income tax does, and how to bring it down')}</p>`:''}
      <p class="sb-sub">Where it goes</p>${hbars(b.map(q=>[q.name,q.pct/max*100,fmtBig(spend*q.pct/100)+' · '+pctS(q.pct)]))}`,true)}
    ${stCard('Resources, in and out',res||'<p class="hint">This nation is not on the map yet.</p>',true)}
    ${stCard('Cities by what their buildings make',cities||'<p class="hint">This nation is not on the map yet.</p>')}
    ${stCard('Where the money comes from',stack([['Private sector',A.priv],['Government',A.gov],['State-owned industry',A.stateInd],['Black market',A.black]]))}</div>`;
}

/* ── the Bureau (members) ── */
const SB_SUBS=[['dash','My dashboard'],['charts','Charts'],['impact','Edict impact'],['timeline','Timeline'],['cities','City league'],['records','Records'],['week','Weekly report'],['rank','In the region'],['proj','Projections'],['export','Export']];
const SB={sub:'dash',k1:'pop',k2:'',days:90,ik:'happy',ck:'out',tk:'pop'};
NORM_HOOKS.push((n,d)=>{
  if(Array.isArray(d.sdash)){const a=[...new Set(d.sdash.filter(k=>SB_KEYS.includes(k)))].slice(0,6);if(a.length)n.sdash=a;}
  const x=d.sbx;if(x&&typeof x==='object'){const day=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v),wk=v=>Number.isInteger(v)&&v>0;n.sbx={d:Array.isArray(x.d)?[...new Set(x.d.filter(day))].slice(-10):[],w:Array.isArray(x.w)?[...new Set(x.w.filter(wk))].slice(-10):[],x:x.x===1?1:0};}
});
const sbDash=n=>Array.isArray(n.sdash)&&n.sdash.length?n.sdash:['pop','happy','econ','wealth'];
/* honours: no prestige, and an epithet for all three */
const SB_HON=[['stat','Statistician','Open the Bureau on three different days',n=>((n.sbx&&n.sbx.d)||[]).length>=3],['week','Weekly Reader','Read the weekly report in four different weeks',n=>((n.sbx&&n.sbx.w)||[]).length>=4],['arch','Archivist','Export your figures',n=>!!(n.sbx&&n.sbx.x)]];
UNLOCKS['t-informed']={k:'title',n:'the Well-Informed',src:'bureau'};
UNLOCK_SOURCES.push({earned:n=>n&&!n.npc&&SB_HON.every(h=>h[3](n))?['t-informed']:[],how:id=>id==='t-informed'?'Earn the three honours of the Bureau of Statistics, with the Chancery Club.':null});
function sbNote(kind){
  const n0=S.nation;if(!n0||OBS)return;const x=n0.sbx||{d:[],w:[],x:0},day=new Date().toISOString().slice(0,10),wk=Math.floor(Date.now()/(7*DAY));
  const need=kind==='d'?!x.d.includes(day):kind==='w'?!x.w.includes(wk):!x.x;if(!need)return;
  setTimeout(()=>{const n=clone(S.nation),y=n.sbx?clone(n.sbx):{d:[],w:[],x:0};if(kind==='d')y.d=y.d.concat(day).slice(-10);else if(kind==='w')y.w=y.w.concat(wk).slice(-10);else y.x=1;
    const before=SB_HON.filter(h=>h[3](S.nation)).length;n.sbx=y;commit(n);const after=SB_HON.filter(h=>h[3](S.nation));if(after.length>before)toast(`Bureau honour: ${after[after.length-1][1]}.${after.length===SB_HON.length?' Your nation may now style itself “the Well-Informed”, in Customise.':''}`);},0);
}
function sbBureau(x,A){
  const n=x.n;
  if(!x.me)return `<div class="empty"><p class="empty-h">The Bureau keeps its files for its own nation</p><p>Switch the nation above back to ${esc(S.nation.name)} to open it.</p></div>`;
  if(!shopMember())return sbPreview(n);
  if(S.mode==='world')chrLoad();sbNote('d');
  const ser=sbSeries(x),sub=SB_SUBS.some(s=>s[0]===SB.sub)?SB.sub:'dash';if(sub==='week')sbNote('w');
  const tabs=`<div class="seg sb-subs" role="group" aria-label="The Bureau">${SB_SUBS.map(([k,l])=>`<button type="button" class="seg-b${k===sub?' on':''}" data-act="sb-sub" data-v="${k}" aria-pressed="${k===sub}">${l}</button>`).join('')}</div>`;
  const span=ser.length>1?sbDays(ser[ser.length-1].t-ser[0].t):'a day';
  let body='';
  if(sub==='dash')body=sbDashHTML(n,ser);else if(sub==='charts')body=sbChartsHTML(n,ser);else if(sub==='impact')body=sbImpact(x,ser);else if(sub==='timeline')body=sbTimeline(x,ser);else if(sub==='cities')body=sbLeague(x);else if(sub==='records')body=sbRecords(ser);else if(sub==='week')body=sbWeek(x,ser);
  else if(sub==='rank')body=sbRank(x);else if(sub==='proj')body=sbProj(x,ser);else body=sbExportHTML(n,ser);
  return `<div class="sb-head"><p class="eyebrow">The Bureau · Chancery Club</p><p class="hint">${esc(span)} of history${CHR.loading?' (loading the Chronicle…)':''}. ${SB_HON.map(h=>`<span class="sb-hon${h[3](n)?' on':''}" title="${esc(h[2])}">${h[3](n)?'✓ ':''}${esc(h[1])}</span>`).join(' ')}</p></div>${tabs}<div class="sb-body">${body}</div>`;
}
function sbPreview(n){
  return `<div class="sb-preview"><div class="sb-blur" aria-hidden="true">${sbChart(sbSeries({n,me:true}),'pop','happy',{w:640,h:200})}<div class="sb-fake">${['Records','Weekly report','In the region','Projections'].map(t=>`<span>${t}</span>`).join('')}</div></div>
    <div class="sb-cta"><p class="eyebrow">The Bureau · Chancery Club</p><h3 class="h2">Your nation, in depth</h3><ul class="shop-list"><li>Charts of any figure over a year, and two at once</li><li>What each edict you signed actually did, a week and a month on</li><li>A timeline of your decisions, wars and treaties against any figure</li><li>Your cities ranked by size, mood and output</li><li>Records and streaks, and a weekly report card to print or save</li><li>Where you stand in the region, score by score</li><li>Projections: your next milestone, land credit and rank</li><li>A dashboard of your own, and every figure to export</li></ul>
    <div class="row"><button type="button" class="btn" data-act="go" data-v="shop">About the Chancery Club</button></div><p class="hint">Region trends and Budget &amp; flows are free for everyone, in the tabs above.</p></div></div>`;
}
function sbDelta(ser,k,days){const last=ser[ser.length-1],q=sbAt(ser,last.t-days*DAY)||ser[0];const a=sbVal(q,k),b=sbVal(last,k);return a==null||b==null?null:b-a;}
function sbDashHTML(n,ser){
  const keys=sbDash(n);
  return `<p class="hint">Your pinned figures, with the last 30 days. Pin up to six from Charts.</p><div class="sb-grid sb-dash">${keys.map(k=>{const last=ser[ser.length-1],d=sbDelta(ser,k,7),good=d==null?'':(d>0)!==sbLow(k)?'up':'dn';
    return `<figure class="sb-tile big"><figcaption><span>${esc(sbName(k))}</span><b>${esc(sbFmt(k,sbVal(last,k)))}</b>${d==null||Math.abs(d)<0.005?'':`<span class="sb-d ${good}">${d>0?'+':'−'}${esc(k==='pop'?fmtPop(Math.abs(d)):fmt1(Math.abs(d)))} this week</span>`}</figcaption>${sbChart(ser.filter(q=>q.t>=last.t-30*DAY),k,null,{w:300,h:80,mini:1})}
      <button type="button" class="linkish small" data-act="sb-unpin" data-k="${k}">Unpin</button></figure>`;}).join('')}</div>`;
}
function sbChartsHTML(n,ser){
  const opt=(cur,blank)=>`${blank?'<option value="">Nothing else</option>':''}${SB_KEYS.map(k=>`<option value="${k}"${k===cur?' selected':''}>${esc(sbName(k))}</option>`).join('')}`,last=ser[ser.length-1];
  const sel=ser.filter(q=>q.t>=last.t-SB.days*DAY),pinned=sbDash(n).includes(SB.k1),full=sbDash(n).length>=6;
  return `<div class="sb-ctl"><label class="field"><span class="cz-flab">Figure</span><select class="input" data-sb="k1">${opt(SB.k1)}</select></label><label class="field"><span class="cz-flab">Compare with</span><select class="input" data-sb="k2">${opt(SB.k2,1)}</select></label>
    <div class="seg" role="group" aria-label="Range">${[[30,'30 days'],[90,'90 days'],[180,'6 months'],[365,'A year']].map(([d,l])=>`<button type="button" class="seg-b${SB.days===d?' on':''}" data-act="sb-days" data-v="${d}" aria-pressed="${SB.days===d}">${l}</button>`).join('')}</div></div>
    <div class="sb-legend"><span class="sb-k1">${esc(sbName(SB.k1))}</span>${SB.k2?`<span class="sb-k2">${esc(sbName(SB.k2))} (right-hand scale)</span>`:''}</div>
    ${sbChart(sel,SB.k1,SB.k2||null)}
    <div class="row">${pinned?'<span class="hint">On your dashboard.</span>':`<button type="button" class="btn ghost sm" data-act="sb-pin" data-k="${SB.k1}"${full?' disabled title="Six are pinned: unpin one first"':''}>Pin ${esc(sbName(SB.k1))} to my dashboard</button>`}</div>`;
}
function sbRecords(ser){
  if(ser.length<2)return '<p class="hint">Records need at least two days of figures.</p>';
  const d=t=>fmtDate(t),rows=SB_KEYS.map(k=>{let hi=null,lo=null;for(const q of ser){const v=sbVal(q,k);if(v==null)continue;if(!hi||v>=hi.v)hi={v,t:q.t};if(!lo||v<=lo.v)lo={v,t:q.t};}return {k,hi,lo};});
  let run=0,best=0,bestEnd=0;for(let i=1;i<ser.length;i++){if(ser[i].p>ser[i-1].p){run++;if(run>best){best=run;bestEnd=ser[i].t;}}else run=0;}
  let wk=null;for(let i=0;i<ser.length;i++)for(let j=i+1;j<ser.length&&ser[j].t-ser[i].t<=7*DAY;j++){const g=ser[j].p-ser[i].p;if(!wk||g>wk.g)wk={g,t:ser[j].t};}
  const climbs=STAT_KEYS.map(k=>{let m=null;for(let i=0;i<ser.length;i++)for(let j=i+1;j<ser.length&&ser[j].t-ser[i].t<=7*DAY;j++){const a=sbVal(ser[i],k),b=sbVal(ser[j],k);if(a==null||b==null)continue;const g=(b-a)*(sbLow(k)?-1:1);if(!m||g>m.g)m={k,g,t:ser[j].t};}return m;}).filter(m=>m&&m.g>0).sort((a,b)=>b.g-a.g).slice(0,3);
  return `<div class="st-tiles"><div class="fig"><span class="lbl">Longest growth streak</span><span class="fig-v st-v">${best} ${best===1?'day':'days'}</span><span class="fig-s">${best?'to '+esc(d(bestEnd)):'Not yet'}</span></div>
    <div class="fig"><span class="lbl">Best week of growth</span><span class="fig-v st-v">${wk&&wk.g>0?'+'+esc(fmtPop(wk.g)):'—'}</span><span class="fig-s">${wk&&wk.g>0?'to '+esc(d(wk.t)):''}</span></div>
    ${climbs.map(c=>`<div class="fig"><span class="lbl">Fastest week: ${esc(sbName(c.k))}</span><span class="fig-v st-v">${sbLow(c.k)?'−':'+'}${fmt1(c.g)}</span><span class="fig-s">to ${esc(d(c.t))}</span></div>`).join('')}</div>
    <table class="st-table st-cols sb-rec"><thead><tr><th scope="col">Figure</th><th scope="col">Best</th><th scope="col">When</th><th scope="col">Lowest</th><th scope="col">When</th></tr></thead><tbody>${rows.filter(r=>r.hi).map(r=>{const [b,w]=sbLow(r.k)?[r.lo,r.hi]:[r.hi,r.lo];return `<tr><th scope="row">${esc(sbName(r.k))}${sbLow(r.k)?' <span class="hint">(lower is better)</span>':''}</th><td>${esc(sbFmt(r.k,b.v))}</td><td>${esc(d(b.t))}</td><td>${esc(sbFmt(r.k,w.v))}</td><td>${esc(d(w.t))}</td></tr>`;}).join('')}</tbody></table>`;
}
/* the nation's place by population among the region's nations at a time (each nation's own history) */
function sbPopRank(x,t){const L=allNations().filter(y=>y.n&&!y.n.dormant),v=L.map(y=>{const q=sbAt(sbSeries(y),t);return {id:y.id,p:q?q.p:null};}).filter(o=>o.p!=null).sort((a,b)=>b.p-a.p);const i=v.findIndex(o=>o.id===x.id);return i<0?null:{r:i+1,of:v.length};}
function sbWeek(x,ser){
  const n=x.n,now=Date.now(),last=ser[ser.length-1],prev=sbAt(ser,now-7*DAY)||ser[0],ch=STAT_KEYS.map(k=>{const a=sbVal(prev,k),b=sbVal(last,k);return [k,a==null||b==null?0:(b-a)*(sbLow(k)?-1:1),b-(a||0)];});
  const up=ch.filter(c=>c[1]>0.05).sort((a,b)=>b[1]-a[1]).slice(0,3),dn=ch.filter(c=>c[1]<-0.05).sort((a,b)=>a[1]-b[1]).slice(0,3);
  const dec=(n.answered||[]).filter(a=>a&&a.t>now-7*DAY&&a.o>=0),r0=sbPopRank(x,now-7*DAY),r1=sbPopRank(x,now),dp=(last.p||0)-(prev.p||0);
  const row=c=>`<li><span>${esc(sbName(c[0]))}</span><b class="${c[1]>0?'up':'dn'}">${c[2]>0?'+':'−'}${fmt1(Math.abs(c[2]))}</b></li>`;
  const card=`<article class="sb-report" id="sb-report"><header><p class="eyebrow">Weekly report card · ${esc(fmtDate(now-7*DAY))} to ${esc(fmtDate(now))}</p><h3 class="h2">${esc(fullName(n))}</h3></header>
    <div class="st-tiles"><div class="fig"><span class="lbl">Population</span><span class="fig-v st-v">${esc(fmtPop(last.p))}</span><span class="fig-s">${dp>=0?'+':'−'}${esc(fmtPop(Math.abs(dp)))} this week</span></div>
      <div class="fig"><span class="lbl">Rank by population</span><span class="fig-v st-v">${r1?'#'+r1.r:'—'}</span><span class="fig-s">${r0&&r1?(r0.r===r1.r?'unchanged':r1.r<r0.r?'up '+(r0.r-r1.r):'down '+(r1.r-r0.r))+' of '+r1.of:''}</span></div>
      <div class="fig"><span class="lbl">Decisions</span><span class="fig-v st-v">${dec.length}</span><span class="fig-s">enacted this week</span></div></div>
    <div class="sb-wk"><div><p class="sb-sub">Best moves</p>${up.length?`<ul class="sb-ch">${up.map(row).join('')}</ul>`:'<p class="hint">Nothing improved by much.</p>'}</div><div><p class="sb-sub">Watch out</p>${dn.length?`<ul class="sb-ch">${dn.map(row).join('')}</ul>`:'<p class="hint">Nothing slipped by much.</p>'}</div></div>
    ${dec.length?`<p class="sb-sub">This week’s decisions</p><ul class="sb-dec">${dec.slice(-3).reverse().map(a=>{const is=ISSUE_BY_ID[a.id];let t=a.id;try{t=is?fill(is.t,n,{}):a.id;}catch(e){}return `<li><b>${esc(t)}</b><span class="hint">${esc(cap1(String(a.fx||'')))}</span></li>`;}).join('')}</ul>`:''}</article>`;
  return card+`<div class="row"><button type="button" class="btn ghost sm" data-act="sb-print">Print</button><button type="button" class="btn ghost sm" data-act="sb-png">Save as an image</button></div>`;
}
function sbRank(x){
  const all=allNations().filter(y=>y.n&&y.n.s&&!y.n.dormant),pl=all.filter(y=>!y.npc),pool=pl.length>=4?pl:all,me=x.n.s;
  return `<p class="hint">Among the ${pool.length} ${pool===pl?'player nations':'nations'} of ${esc(REG.the)}: the bar runs from the lowest to the highest, with the region’s average (│), the top quarter (▲) and you (●).</p>
    <table class="st-table sb-rank"><tbody>${STAT_KEYS.map(k=>{const v=pool.map(y=>y.n.s[k]).filter(a=>typeof a==='number').sort((a,b)=>a-b);if(!v.length)return '';const lo=v[0],hi=v[v.length-1],avg=v.reduce((a,b)=>a+b,0)/v.length,low=sbLow(k),q=v[Math.floor((low?0.25:0.75)*(v.length-1))],mine=me[k]||0;
      const beat=v.filter(a=>low?a>mine:a<mine).length,pct=Math.round(beat/Math.max(1,v.length-1)*100),P=a=>((a-lo)/((hi-lo)||1)*100).toFixed(1);
      return `<tr><th scope="row">${esc(sbName(k))}${low?' <span class="hint">(lower is better)</span>':''}</th><td class="sb-rk-v">${fmt1(mine)}</td><td class="sb-rk-b"><span class="sb-bar"><i class="sb-avg" style="left:${P(avg)}%" title="Average ${fmt1(avg)}"></i><i class="sb-top" style="left:${P(q)}%" title="Top quarter from ${fmt1(q)}"></i><i class="sb-me" style="left:${P(mine)}%" title="You: ${fmt1(mine)}"></i></span></td><td class="sb-rk-p">better than ${clamp(pct,0,100)}%</td></tr>`;}).join('')}</tbody></table>`;
}
function sbRate(ser,k,days){const last=ser[ser.length-1],q=sbAt(ser,last.t-days*DAY)||ser[0];if(!q||q===last||last.t-q.t<DAY/4)return null;const a=sbVal(q,k),b=sbVal(last,k);return a==null||b==null?null:(b-a)/((last.t-q.t)/DAY);}
function sbProj(x,ser){
  const n=x.n,now=Date.now(),pop=popNow(n),rate=sbRate(ser,'pop',7),out=[];
  const eta=(need,r)=>r&&r>0?sbDays(need/r*DAY):null;
  const m=(typeof MILESTONES!=='undefined'?MILESTONES:[]).find(q=>q.p>pop+1e-9);if(m){const e=eta(m.p-pop,rate);out.push(['Next population milestone',fmtPopShort(m.p)+' people',e?'in about '+e:'when your population grows again']);}
  try{const c=nextCreditAt(n);if(c&&c>pop){const e=eta(c-pop,rate);out.push(['Next land credit','at '+fmtPop(c),lcPaused(n)?'stored, as gains are paused':e?'in about '+e:'when your population grows again']);}}catch(e){}
  const L=allNations().filter(y=>y.n&&!y.n.dormant&&y.id!==x.id).map(y=>{const s=sbSeries(y);return {y,p:popNow(y.n),r:sbRate(s,'pop',7)||0};}).filter(o=>o.p>pop).sort((a,b)=>a.p-b.p);
  if(L.length){const o=L[0],close=(rate||0)-o.r;out.push([`Overtaking ${o.y.n.name}`,`${fmtPop(o.p-pop)} behind`,close>0?`in about ${sbDays((o.p-pop)/close*DAY)} at both nations’ present pace`:'not at the present pace']);}else out.push(['Largest nation in the region','You are already',`ahead of every nation in ${REG.the}`]);
  try{const pts=achPoints(n),nx=ACH_RANKS.find(q=>q[0]>pts);if(nx){const got=Object.entries(n.ach||{}).filter(([id,t])=>ACH_BY_ID[id]&&t>now-14*DAY).reduce((s,[id])=>s+ACH_TIER[ACH_BY_ID[id].t].p,0)/14;out.push([`Next rank: ${nx[1]}`,`${fmt0(nx[0]-pts)} prestige to go`,got>0?`in about ${sbDays((nx[0]-pts)/got*DAY)} at your last fortnight’s pace`:'no achievements in the last fortnight']);}}catch(e){}
  return `<p class="hint">At the present pace: population over the last week${rate!=null?` (${rate>=0?'+':'−'}${esc(fmtPop(Math.abs(rate)))} a day)`:''}, prestige over the last fortnight. Decisions change all of it.</p>
    <ul class="sb-proj">${out.map(([a,b,c])=>`<li><span class="lbl">${esc(a)}</span><b>${esc(b)}</b><span class="hint">${esc(c)}</span></li>`).join('')}</ul>`;
}
function sbExportHTML(n,ser){return `<p>Every figure the Bureau holds for ${esc(n.name)}: ${ser.length} daily points of population and all twenty census scores, today’s figures, and where you stand in the region.</p>
  <div class="row"><button type="button" class="btn" data-act="sb-x" data-v="csv">Download CSV</button><button type="button" class="btn ghost" data-act="sb-x" data-v="json">Download JSON</button></div><p class="hint">Your decisions and the Chronicle’s snapshots also export from the National Chronicle.</p>`;}
function sbExport(kind){
  const x=findNation(myId()),n=x&&x.n;if(!n)return;const ser=sbSeries(x),slug=shopSlug(n.name);sbNote('x');
  if(kind==='json'){const all=allNations().filter(y=>y.n&&y.n.s),region=Object.fromEntries(STAT_KEYS.map(k=>{const v=all.map(y=>y.n.s[k]).filter(a=>typeof a==='number');return [k,{you:n.s[k],average:v.reduce((a,b)=>a+b,0)/(v.length||1),nations:v.length}];}));
    return shopSave(JSON.stringify({nation:n.name,exported:new Date().toISOString(),region:REG.name,today:{population:popNow(n),scores:n.s},history:ser.map(q=>({date:new Date(q.t).toISOString().slice(0,10),population:q.p,scores:q.s})),region_comparison:region},null,1),'application/json','statistics-'+slug+'.json');}
  return shopSave(chrCsv([['date','population (millions)',...STAT_KEYS.map(sbName)],...ser.map(q=>[new Date(q.t).toISOString().slice(0,10),q.p,...STAT_KEYS.map(k=>q.s&&q.s[k]!=null?Math.round(q.s[k]*10)/10:'')])]),'text/csv','statistics-'+slug+'.csv');
}
function sbPrint(){const el=document.getElementById('sb-report');if(!el)return;const w=window.open('','_blank');if(!w){toast('Allow pop-ups for this page to print the report.');return;}
  const css=[...document.querySelectorAll('link[rel="stylesheet"],style')].map(l=>l.outerHTML).join('');w.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Weekly report</title>${css}</head><body style="background:#fff;padding:12mm">${el.outerHTML}</body></html>`);w.document.close();setTimeout(()=>{try{w.focus();w.print();}catch(e){}},400);}
/* the report card as a picture: drawn on a canvas from its own figures, not a screenshot */
function sbPng(){
  const x=findNation(myId()),n=x&&x.n;if(!n)return;const el=document.getElementById('sb-report');if(!el)return;
  const cv=document.createElement('canvas'),W=900,lines=[...el.querySelectorAll('h3,.fig,.sb-ch li,.sb-dec li b')].map(e=>e.innerText.replace(/\s+/g,' ').trim()).filter(Boolean),H=150+lines.length*30;
  cv.width=W;cv.height=H;const g=cv.getContext('2d'),cs=getComputedStyle(document.documentElement);g.fillStyle='#fbf8f0';g.fillRect(0,0,W,H);g.fillStyle='#1e2a28';
  g.font='600 13px sans-serif';g.fillText('EDICTUM · WEEKLY REPORT CARD',40,50);g.font='600 30px Georgia,serif';g.fillText(lines[0]||n.name,40,92);g.font='17px sans-serif';
  lines.slice(1).forEach((t,i)=>g.fillText(t.slice(0,90),40,140+i*30));
  cv.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='weekly-report-'+shopSlug(n.name)+'.png';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);},'image/png');
}
function sbPin(k,on){const n0=S.nation;if(!n0||!SB_KEYS.includes(k))return;const n=clone(n0),cur=sbDash(n0).slice();n.sdash=on?[...new Set(cur.concat(k))].slice(0,6):cur.filter(q=>q!==k);commit(n);render();}


/* ── the Bureau: what each edict did (members) ──
   For every edict on record (n.answered, the last 80): the census changes its option made at once (the option's own e),
   and how the nation's figures moved over the week and the month after, from the Bureau's daily history. Other things
   happen in a month too, so the after-figures are what followed, not what the edict alone caused, and the page says so. */
const SB_IMP_KEYS=['pop','happy','econ','wealth','civil','health','crime','pol'];
function sbOptE(id,o,g){const is=ISSUE_BY_ID[id],op=is&&Array.isArray(is.o)?optOf(is,o,g):null;const e=op&&op.e&&typeof op.e==='object'?op.e:{};return Object.entries(e).filter(([k,v])=>STATS[k]&&typeof v==='number'&&v);}
function sbEdictTitle(id,n){const is=ISSUE_BY_ID[id];if(!is)return 'An edict no longer in the archive';try{return dspClean(fill(is.t,n,null),90)||is.t;}catch(e){return String(is.t||'').replace(/\{[^}]*\}/g,'');}}
function sbAfter(ser,k,t,days){const a=sbAt(ser,t),last=ser[ser.length-1];if(!a||last.t<t+days*DAY*0.9)return null;const b=sbAt(ser,t+days*DAY);const va=sbVal(a,k),vb=b?sbVal(b,k):null;return va==null||vb==null?null:vb-va;}
function sbDeltaTxt(k,d){if(d==null)return '<span class="hint">too soon</span>';if(Math.abs(d)<(k==='pop'?0.0005:0.05))return '<span class="sb-d">±0</span>';const good=(d>0)!==sbLow(k);
  return `<span class="sb-d ${good?'up':'dn'}">${d>0?'+':'−'}${esc(k==='pop'?fmtPop(Math.abs(d)):fmt1(Math.abs(d)))}</span>`;}
function sbImpact(x,ser){
  const n=x.n,k=SB_IMP_KEYS.includes(SB.ik)?SB.ik:'happy',rows=(n.answered||[]).filter(a=>a&&a.t>0).slice().reverse().slice(0,40);
  if(!rows.length)return `<div class="empty"><p class="empty-h">No edicts on record yet</p><p>Sign an edict and the Bureau starts tracking what followed.</p></div>`;
  const scored=rows.map(a=>({a,w:sbAfter(ser,k,a.t,7),m:sbAfter(ser,k,a.t,30),e:sbOptE(a.id,a.o,a.g)}));
  const judged=scored.filter(r=>r.m!=null).sort((p,q)=>(sbLow(k)?p.m-q.m:q.m-p.m));
  const best=judged[0],worst=judged.length>1?judged[judged.length-1]:null;
  const lede=best?`Over the month after each edict, ${esc(sbName(k).toLowerCase())} rose most after “${esc(sbEdictTitle(best.a.id,n))}” (${sbDeltaTxt(k,best.m)})${worst&&worst!==best?` and did worst after “${esc(sbEdictTitle(worst.a.id,n))}” (${sbDeltaTxt(k,worst.m)})`:''}.`:'Edicts need a month on record before the Bureau can compare them. The week after shows sooner.';
  const sel=`<label class="field sb-ik"><span class="cz-flab">Follow</span><select class="input" data-sb="ik">${SB_IMP_KEYS.map(q=>`<option value="${q}"${q===k?' selected':''}>${esc(sbName(q))}</option>`).join('')}</select></label>`;
  const body=scored.map(r=>{const top=r.e.sort((p,q)=>Math.abs(q[1])-Math.abs(p[1])).slice(0,3);
    return `<tr><th scope="row"><span class="sb-imp-t">${esc(sbEdictTitle(r.a.id,n))}</span><span class="hint">${esc(new Date(r.a.t).toLocaleDateString('en-GB',{day:'numeric',month:'short'}))}${r.a.fx?' · '+esc(dspClean(r.a.fx,80)):''}</span></th>
      <td>${top.length?top.map(([q,v])=>`<span class="sb-chip ${(v>0)!==sbLow(q)?'up':'dn'}">${esc(sbName(q))} ${v>0?'+':'−'}${fmt1(Math.abs(v))}</span>`).join(' '):'<span class="hint">No census change</span>'}</td>
      <td>${sbDeltaTxt(k,r.w)}</td><td>${sbDeltaTxt(k,r.m)}</td></tr>`;}).join('');
  return `<div class="sb-ctl">${sel}</div><p class="sb-lede">${lede}</p>
    <p class="hint">“At once” is what the option you chose changed in the census. The week and the month after show how ${esc(sbName(k).toLowerCase())} moved over that time: other edicts, wars and trade move it too.</p>
    <div class="st-scroll"><table class="st-table st-cols sb-imp"><thead><tr><th scope="col">Edict</th><th scope="col">At once</th><th scope="col">A week after</th><th scope="col">A month after</th></tr></thead><tbody>${body}</tbody></table></div>`;
}

/* ── the Bureau: a timeline of what the nation did, against any figure (members) ── */
const SB_TL_KIND={issue:['✎','Edict'],war:['⚔','War'],peace:['☮','Peace'],conq:['⚑','Land taken'],lost:['⚑','Land lost'],cat:['◆','Reclassified'],trade:['⇄','Trade'],flag:['⚐','New flag'],settle:['⌂','Settled']};
function sbTlEvents(n,t0){
  const ev=[];for(const a of n.answered||[])if(a&&a.t>=t0)ev.push({t:a.t,k:'issue',txt:'Signed “'+sbEdictTitle(a.id,n)+'”.'});
  for(const l of n.log||[]){if(!l||!(l.t>=t0)||l.k==='issue')continue;let txt='';try{txt=logLine(l,n,myId())||'';}catch(e){txt='';}if(txt)ev.push({t:l.t,k:SB_TL_KIND[l.k]?l.k:'other',txt});}
  return ev.sort((a,b)=>b.t-a.t);
}
function sbTimeline(x,ser){
  const n=x.n,k=SB_KEYS.includes(SB.tk)?SB.tk:'pop',last=ser[ser.length-1],t0=last.t-SB.days*DAY,pts=ser.filter(q=>q.t>=t0&&sbVal(q,k)!=null),ev=sbTlEvents(n,t0);
  const W=680,Hh=230,P={l:46,r:14,t:14,b:40};let svg='<p class="hint sb-empty">Not enough history yet: a line appears once there are two days of figures.</p>';
  if(pts.length>=2){const x0=Math.max(t0,pts[0].t),x1=last.t,X=t=>P.l+(t-x0)/(x1-x0||1)*(W-P.l-P.r);
    const v=pts.map(q=>sbVal(q,k));let lo=Math.min(...v),hi=Math.max(...v);if(hi-lo<1e-6){hi+=1;lo-=1;}const Y=q=>P.t+(1-(q-lo)/(hi-lo))*(Hh-P.t-P.b);
    const line=pts.map((q,i)=>(i?'L':'M')+X(q.t).toFixed(1)+','+Y(sbVal(q,k)).toFixed(1)).join('');
    const marks=ev.filter(e=>e.t>=x0).map(e=>{const xx=X(e.t).toFixed(1),q=sbAt(pts,e.t)||pts[0],yy=Y(sbVal(q,k)).toFixed(1),G=SB_TL_KIND[e.k]||['•',''];
      return `<g class="sb-tl-m k-${e.k}"><line x1="${xx}" x2="${xx}" y1="${P.t}" y2="${Hh-P.b+4}"/><circle cx="${xx}" cy="${yy}" r="4"/><text x="${xx}" y="${Hh-P.b+16}" text-anchor="middle">${G[0]}</text><title>${esc(new Date(e.t).toLocaleDateString('en-GB',{day:'numeric',month:'short'})+': '+e.txt)}</title></g>`;}).join('');
    const lab=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'}),fv=q=>k==='pop'?(q>=1000?fmt1(q/1000)+'bn':(q>=100?Math.round(q):fmt1(q))+'m'):Math.round(q);
    svg=`<svg class="sb-chart sb-tl" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${esc(sbName(k))} from ${esc(lab(x0))} to ${esc(lab(x1))}, with ${ev.length} events marked">
      ${[lo,hi].map(q=>`<line class="sb-g" x1="${P.l}" x2="${W-P.r}" y1="${Y(q).toFixed(1)}" y2="${Y(q).toFixed(1)}"/><text class="sb-at" x="${P.l-6}" y="${(Y(q)+3).toFixed(1)}" text-anchor="end">${esc(String(fv(q)))}</text>`).join('')}
      <path class="sb-l1" d="${line}"/>${marks}<text class="sb-at" x="${P.l}" y="${Hh-4}">${esc(lab(x0))}</text><text class="sb-at" x="${W-P.r}" y="${Hh-4}" text-anchor="end">${esc(lab(x1))}</text></svg>`;}
  const ctl=`<div class="sb-ctl"><label class="field"><span class="cz-flab">Against</span><select class="input" data-sb="tk">${SB_KEYS.map(q=>`<option value="${q}"${q===k?' selected':''}>${esc(sbName(q))}</option>`).join('')}</select></label>
    <div class="seg" role="group" aria-label="Range">${[[30,'30 days'],[90,'90 days'],[180,'6 months'],[365,'A year']].map(([d,l])=>`<button type="button" class="seg-b${SB.days===d?' on':''}" data-act="sb-days" data-v="${d}" aria-pressed="${SB.days===d}">${l}</button>`).join('')}</div></div>`;
  const key=`<p class="sb-tl-key">${Object.entries(SB_TL_KIND).filter(([kk])=>ev.some(e=>e.k===kk)).map(([kk,[g,l]])=>`<span class="k-${kk}"><b aria-hidden="true">${g}</b> ${l}</span>`).join('')}</p>`;
  const list=ev.length?`<ol class="sb-tl-l">${ev.slice(0,60).map(e=>`<li class="k-${e.k}"><span class="sb-tl-g" aria-hidden="true">${(SB_TL_KIND[e.k]||['•'])[0]}</span><time datetime="${new Date(e.t).toISOString()}">${esc(new Date(e.t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}))}</time><span>${esc(e.txt)}</span><span class="hint">${esc(sbName(k))} ${esc(sbFmt(k,sbVal(sbAt(ser,e.t)||ser[0],k)))}</span></li>`).join('')}</ol>`:'<p class="hint">Nothing on record in this range.</p>';
  return `${ctl}${svg}${key}<h3 class="sub-h">What happened</h3>${list}`;
}

/* ── the Bureau: the nation's cities, ranked (members) ── */
const SB_CK=[['out','Output'],['pop','People'],['mood','Mood'],['bld','Buildings']];
function sbLeague(x){
  const n=x.n,T=territory(),i=T.byId[x.id],now=Date.now();if(i===undefined)return '<p class="hint">This nation is not on the map yet.</p>';
  let CS;try{CS=cityState(T);}catch(e){return '<p class="hint">The cities could not be read just now.</p>';}
  const rows=CS.all.filter(c=>c.hi===i&&c.active).map(c=>{const nc=(n.cities||[]).find(q=>q.c===c.c),o=c.buildOutput||{},out=RES.reduce((s,r)=>s+(o[r]||0),0);
    let mood=null;try{mood=cxMood(c,now).v;}catch(e){}let pop=0;try{pop=cpPop(c,T);}catch(e){}let tier=0;try{tier=capTier(pop);}catch(e){}
    const my=c.rec&&typeof cxCityExtras==='function'?cxCityExtras(c.rec).my:null;
    return {nm:nc?cityLabel(n,nc):landName(c.c),cap:!!c.cap,out,o,pop,tier,mood,bld:(c.done||[]).length,mayor:my&&my.nm||''};});
  if(!rows.length)return '<p class="hint">No cities yet.</p>';
  const key=SB_CK.some(q=>q[0]===SB.ck)?SB.ck:'out',val=r=>key==='pop'?r.pop:key==='mood'?(r.mood??-1):key==='bld'?r.bld:r.out;rows.sort((a,b)=>val(b)-val(a));
  const max=Math.max(...rows.map(val),1e-9),tot=rows.reduce((s,r)=>s+r.out,0);
  const best=rows[0],lowMood=rows.filter(r=>r.mood!=null).sort((a,b)=>a.mood-b.mood)[0];
  const lede=`${rows.length} ${rows.length===1?'city':'cities'}, making ${fmtAmt(tot)} goods a day between them. ${esc(best.nm)} leads on ${esc(SB_CK.find(q=>q[0]===key)[1].toLowerCase())}${lowMood&&lowMood!==best&&lowMood.mood<45?`; ${esc(lowMood.nm)} is the least content (mood ${lowMood.mood})`:''}.`;
  const seg=`<div class="seg" role="group" aria-label="Rank by">${SB_CK.map(([k,l])=>`<button type="button" class="seg-b${k===key?' on':''}" data-act="sb-ck" data-v="${k}" aria-pressed="${k===key}">${l}</button>`).join('')}</div>`;
  const tr=(r,j)=>`<tr><td class="sb-rk">${j+1}</td><th scope="row">${esc(r.nm)}${r.cap?' <span class="hint">capital</span>':''}<span class="sb-bar" style="--w:${(val(r)/max*100).toFixed(1)}%" aria-hidden="true"></span></th>
    <td>${esc(cpFmt?cpFmt(r.pop):fmtPop(r.pop))}<span class="hint"> ${esc(CAP_TIERS[r.tier]?CAP_TIERS[r.tier].n:'')}</span></td><td>${r.mood==null?'—':`<span class="sb-mood ${r.mood>=65?'up':r.mood<45?'dn':''}">${r.mood}</span>`}</td><td>${r.bld}</td>
    <td>${r.out>0?esc(fmtAmt(r.out))+' a day':'<span class="hint">none yet</span>'}</td><td>${r.mayor?esc(r.mayor):'<span class="hint">none</span>'}</td></tr>`;
  return `<div class="sb-ctl">${seg}<button type="button" class="linkish small" data-act="go" data-v="cities">Open Cities</button></div><p class="sb-lede">${lede}</p>
    <div class="st-scroll"><table class="st-table st-cols sb-league"><thead><tr><th scope="col">#</th><th scope="col">City</th><th scope="col">People</th><th scope="col">Mood</th><th scope="col">Buildings</th><th scope="col">Output</th><th scope="col">Mayor</th></tr></thead><tbody>${rows.map(tr).join('')}</tbody></table></div>`;
}

/* ── free: Population. Growth split into natural change and migration, births and deaths, an age pyramid, room left,
   and the line over time. The census keeps age shares, health and growth, not births and deaths as such: those, and
   the pyramid's five-year bands, are the Bureau's estimates from them, and are labelled so. ── */
function popEst(n,A,x){
  const P=popNow(n),nat=growth(n),old=(A&&A.old)||15,kids=(A&&A.kids)||25,h=(n.s&&n.s.health)||50;
  /* a year passes every YEAR_MS: deaths a real day are the yearly rate times the game years in a day; births follow the
     echo of war (ecVital), and deaths are what is left of the natural change */
  const deathRate=(0.0045+0.00045*old+0.00006*(100-h))*DAY/YEAR_MS,EV=ecVital(x||(A&&A.x)||{id:'',n},P,P*deathRate,nat,Date.now()),deaths=EV.deaths,births=EV.births;
  return {P,nat,mig:migNet(n)||0,births,deaths,kids,old,work:Math.max(0,100-kids-old)};
}
function popPyramid(E){
  /* sixteen five-year bands, 0–4 to 75+: children, working age and retired spread over their bands so each group keeps its share */
  const groups=[[0,3,E.kids],[3,13,E.work],[13,16,E.old]],bands=[];
  for(const [a,b,share] of groups){const w=[];for(let j=a;j<b;j++)w.push(Math.exp(-((j-a)/(b-a))*(b-a>4?0.9:0.6)));const s=w.reduce((p,q)=>p+q,0);w.forEach((q,j)=>bands[a+j]=share*q/s);}
  const max=Math.max(...bands),W=300,H=16*14+20;
  const rows=bands.map((v,j)=>{const y=6+(15-j)*14,w=v/max*(W/2-34),m=w*0.49,f=w*0.51,lab=j===15?'75+':`${j*5}–${j*5+4}`;
    return `<rect class="pp-m" x="${(W/2-m).toFixed(1)}" y="${y}" width="${m.toFixed(1)}" height="11"/><rect class="pp-f" x="${W/2}" y="${y}" width="${f.toFixed(1)}" height="11"/><text class="sb-at" x="4" y="${y+9}">${lab}</text>`;}).join('');
  return `<svg class="pp-pyr" viewBox="0 0 ${W} ${H}" role="img" aria-label="Estimated age pyramid: ${Math.round(E.kids)}% children, ${Math.round(E.work)}% of working age, ${Math.round(E.old)}% retired">${rows}<text class="sb-at" x="${W/2-6}" y="${H-2}" text-anchor="end">Men</text><text class="sb-at" x="${W/2+6}" y="${H-2}">Women</text></svg>`;
}
function popTab(x,A){
  const n=x.n,E=popEst(n,A,x),day=v=>(v>=0?'+':'−')+fmtPeople(Math.abs(v)),cap=n.npc?null:n.pk||null,ser=sbSeries({...x,me:x.me&&shopMember()}),last=ser[ser.length-1],sel=ser.filter(q=>q.t>=last.t-90*DAY);
  const tot=E.nat+E.mig,left=cap?Math.max(0,cap-E.P):null,mc=n.mgc||{i:0,o:0};
  const tiles=[['People',fmtPop(E.P)],['Change a day',day(tot)],['Natural change a day',day(E.nat)],['Net migration a day',day(E.mig)],['Births a day (est.)',fmtPeople(E.births)],['Deaths a day (est.)',fmtPeople(E.deaths)]];
  const share=Math.abs(E.nat)+Math.abs(E.mig)>0?Math.abs(E.mig)/(Math.abs(E.nat)+Math.abs(E.mig))*100:0;
  const lede=`${esc(n.name)} ${tot>=0?'grows':'shrinks'} by about ${esc(fmtPeople(Math.abs(tot)))} a day: ${E.nat>=0?'more births than deaths':'more deaths than births'}${Math.abs(E.mig)>0.00001?`, and ${E.mig>=0?'more people arriving than leaving':'more people leaving than arriving'} (${Math.round(share)}% of the change)`:''}.`;
  const room=cap?stCard('Room to grow',`<p>${esc(n.name)} has room for about ${esc(fmtPop(cap))} on its land, with its cities, buildings, food and science. It is ${Math.round(Math.min(100,E.P/cap*100))}% full.${left>0&&tot>0?` At today’s pace it fills up in ${esc(sbDays(left/tot*DAY))}.`:''}</p><div class="bar" role="img" aria-label="${Math.round(E.P/cap*100)}% full"><i style="width:${Math.min(100,E.P/cap*100).toFixed(1)}%"></i></div><p class="hint">More land, cities and buildings, food and science raise it.</p>`):'';
  return `<p class="sb-lede">${lede}</p><div class="st-tiles">${tiles.map(([l,v])=>`<div class="fig"><span class="lbl">${l}</span><span class="fig-v st-v">${esc(v)}</span></div>`).join('')}</div>
    <div class="st-grid">${stCard('Population over time',sbChart(sel,'pop',null,{w:640,h:200}),true)}
    ${stCard('Age pyramid (estimated)',ecPyramid(x,E,Date.now())+`<p class="hint">From the census’s age shares: ${Math.round(E.kids)}% children, ${Math.round(E.work)}% of working age, ${Math.round(E.old)}% retired.</p>`)}
    ${stCard('Births each year',ecBirthsChart(x,Date.now()),true)}
    ${stCard('Where the change comes from',hbars([['Births (est.)',E.births,fmtPeople(E.births)+' a day'],['Deaths (est.)',E.deaths,fmtPeople(E.deaths)+' a day'],['Arriving',Math.max(0,E.mig),E.mig>0?fmtPeople(E.mig)+' net a day':'—'],['Leaving',Math.max(0,-E.mig),E.mig<0?fmtPeople(-E.mig)+' net a day':'—']].map(([l,v,t],_,arr)=>[l,v/Math.max(...arr.map(r=>r[1]),1e-9)*100,t]))+'<p class="hint">Births and deaths are estimated from the age shares, health and natural growth. The Migration tab shows who comes and goes.</p>')}
    ${room}${n.npc?'':stCard('Since founding',stTable([['Born abroad, arrived',fmtPeople(mc.i||0)],['Emigrated',fmtPeople(mc.o||0)],['Highest population',fmtPop(Math.max(n.peak||0,E.P))]]))}</div>`;
}

/* the tabs: three free, one for members; drawn through the Statistics page's own hook */
{const i=STAT_TABS.findIndex(t=>t[0]==='migration');STAT_TABS.splice(i<0?STAT_TABS.length:i,0,['population','Population']);}
STAT_TABS.push(['trends','Region trends'],['budget','Budget & flows'],['bureau','The Bureau ★']);
fpStats=(f=>function(tab,body,x,A){
  if(tab==='population')return popTab(x,A);
  if(tab==='trends')return sbTrends();
  if(tab==='budget')return sbBudget(x,A);
  if(tab==='bureau')return sbBureau(x,A);
  return f.apply(this,arguments);
})(fpStats);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="sb-"]');if(!el||!S.nation)return;const a=el.dataset.act,v=el.dataset.v;
  if(a==='sb-sub'){if(SB_SUBS.some(s=>s[0]===v)){SB.sub=v;render();}}
  else if(a==='sb-days'){SB.days=[30,90,180,365].includes(+v)?+v:90;render();}
  else if(a==='sb-ck'){if(SB_CK.some(q=>q[0]===v)){SB.ck=v;render();}}
  else if(a==='sb-pin')sbPin(el.dataset.k,true);else if(a==='sb-unpin')sbPin(el.dataset.k,false);
  else if(a==='sb-x')sbExport(v);else if(a==='sb-print')sbPrint();else if(a==='sb-png')sbPng();
});
document.addEventListener('change',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.sb;if(!k)return;const v=e.target.value;if(k==='k1'&&SB_KEYS.includes(v))SB.k1=v;else if(k==='k2')SB.k2=SB_KEYS.includes(v)?v:'';else if(k==='ik'&&SB_IMP_KEYS.includes(v))SB.ik=v;else if(k==='tk'&&SB_KEYS.includes(v))SB.tk=v;render();});


/* ───────── the General Staff (28 November 2026) ─────────
   The owner asked for a military building that raises the hexes an army may take in any 24 hours from 16 to 21, and to
   26 retooled to tier II; it costs materials and needs 25 million people. All eighteen ideas were picked:
   - General Staff (staffhq: one per nation, needs a Barracks and an Arsenal, opens with the 25-million milestone):
     21 hexes a day, army strength +2.5% (+5% with all five upgrades), 2 iron and 1 oil a day, the city's mood −3.
   - High Command (tier II, 25 million people too), in one of three lines, each 26 hexes a day, army +5% rising to +10%,
     4 iron and 2 oil a day: Blitz Command (readiness back GS_BLITZ sooner), Occupation Command (the hexes its nation
     took in the last day GS_OCC harder to win back) and Combined Operations (land taken in a landing counts once).
   - It counts while the nation holds its city (gsOwn). The map replays every conquest with the cap of its day
     (territory(): gsCapAt), so the record keeps the periods it worked, n.gsp [{a from, b until, l tier 1–2}], written by
     a save: the first from when it was finished, a tier from when its retool was done, an end when it is lost. Nothing is
     backdated before it was finished, and a past day's cap never changes.
   - The referee refuses a battle once its own log has the attacker's conquests of the last 24 hours at what the record's
     General Staff allows, plus a margin (functions/war-rules.js conqCapOf, CONQ_SLACK): never stricter than the game.
     Blitz Command's readiness is the referee's too (milReady bcut).
   - 7 December 2026 (owner): the base rose from 16 to 28 hexes and the window shrank from 24 hours to 21, so 33 with a
     General Staff and 38 with High Command (gsBaseAt, gsWin; the referee's CONQ_BASE, CONQ_WIN). A conquest from before
     GS_V2 keeps the old rule, so the map's replay of the past never changes.
   - Each hex past the base within the window adds 1 to war weariness. Rivals see it: the attack panel, the visit page,
     the Dispatch, and a notice to every nation at war with it. A meter of the day's hexes, achievements, two edicts
     (pushed at the very end of the script, so no edict number moves). ── */
const GS_K='staffhq',GS_POP=25,GS_BLITZ=0.1,GS_OCC=0.15,GS_WEARY=1;
/* the cap for a tier at time t (now when left out): literals, as territory() may ask before this section has run.
   From GS_V2 (7 December 2026, 14:00 UTC) the base is 28 in any 21 hours; before, 16 in any 24. */
function gsV2(t){return !(t<1796652000000);}
function gsBaseAt(t){return gsV2(t===undefined?Date.now():t)?28:16;}
function gsWin(t){return gsV2(t===undefined?Date.now():t)?21*3600000:86400000;}
function gsWinH(t){return Math.round(gsWin(t)/3600000);}
function gsCapOf(l,t){l=l|0;return gsBaseAt(t)+5*(l<0?0:l>2?2:l);}
/* the periods on the record, cleaned: [{a, b?, l}], up to twelve */
function gsPeriods(n){const P=n&&n.gsp;return Array.isArray(P)?P.filter(p=>p&&typeof p==='object'&&Number.isFinite(p.a)&&(p.l===1||p.l===2)&&(p.b===undefined||Number.isFinite(p.b)&&p.b>p.a)).slice(-12):[];}
/* the tier a nation's General Staff had at time t, and so its cap then */
function gsLvAt(n,t){let l=0;for(const p of gsPeriods(n))if(p.a<=t&&(p.b===undefined||t<p.b)&&p.l>l)l=p.l;return l;}
function gsCapAt(n,t){return gsCapOf(gsLvAt(n,t),t);}
/* the best finished General Staff in a nation's cities, {l tier, ln line, b, c}; with a territory and an index, only in
   cities that nation holds there */
function gsBest(n,now,T,i){
  const out={l:0,ln:'',b:null,c:null};if(!n||n.npc)return out;now=now||Date.now();
  for(const c of cityList(n))for(const b of c.b||[]){
    if(!b||b.k!==GS_K||!(b.d<=now))continue;if(T&&(i===undefined||T.owner[c.c]!==i))continue;
    const t=cxTier(b,now),l=t.t>=2?2:1;if(l>out.l){out.l=l;out.ln=l>=2?t.ln||'':'';out.b=b;out.c=c;}}
  return out;
}
/* the player's own, only while it holds the city (as milOwn); another nation's as its record has it */
function gsOwn(n,now){
  let T=null,i;if(S.nation&&n&&(n===S.nation||n.founded===S.nation.founded&&n.seed===S.nation.seed))try{T=territory();i=T.byId[myId()];if(i===undefined)return {l:0,ln:'',b:null,c:null};}catch(e){T=null;}
  return gsBest(n,now,T,i);
}
function gsCap(n,now){try{return gsCapOf(gsOwn(n,now).l,now);}catch(e){return gsBaseAt(now);}}
function gsCombined(n,now){try{const g=gsOwn(n,now);return g.l>=2&&g.ln==='combined';}catch(e){return false;}}
/* the hexes the attack gate counts in the window (a hostile landing's twice, unless Combined Operations), newest first */
function gsDay(n,now){
  now=now||Date.now();const cap=gsCap(n,now),w=gsWin(now);let L=[];
  if(!gsCombined(n,now))try{L=lndList(n).filter(v=>v.k==='h');}catch(e){L=[];}
  const t=[];for(const e of (n&&n.conq)||[]){if(!e||e.n||!(e.t>=FIX_EPOCH)||e.t<now-w)continue;t.push(e.t);if(L.some(v=>v.cl.includes(e.c)&&e.t>=v.a&&e.t<=v.a+LND_RULES.hWin))t.push(e.t);}
  t.sort((a,b)=>b-a);return {k:t.length,t,cap,w};
}
/* the most conquests a nation made within any window (24 hours, 21 from GS_V2; its record's own) */
function gsBestDay(n){const t=((n&&n.conq)||[]).filter(e=>e&&!e.n&&Number.isFinite(e.t)).map(e=>e.t).sort((a,b)=>a-b);let j=0,most=0;for(let i=0;i<t.length;i++){const w=gsWin(t[i]);while(t[i]-t[j]>w)j++;most=Math.max(most,i-j+1);}return most;}
const gsName=l=>l>=2?'High Command':'General Staff';

Object.assign(BUILDINGS,{
  staffhq:{n:'General Staff',c:'def',one:1,ugx:1,icon:'staffhq',needB:['barracks','armoury'],mood:-3,army:0.025,
    d:'Your army may take 33 hexes in any 21 hours instead of 28. Army strength +2.5%, +5% with all five upgrades. With all five it can be retooled to High Command: 38 hexes in 21 hours. Uses 2 iron and 1 oil a day. The city’s mood −3. Needs a Barracks and an Arsenal. One per nation.',
    q:'Maps on every wall, pins in every map, and a general who has not seen daylight since the Tuesday before last.',cost:{timber:60,iron:120,oil:100,goods:40},h:12,up:{iron:2,oil:1}}
});
/* tier II, High Command: each line 38 hexes in 21 hours (26 a day before 7 December 2026) and army +5% (what gold tier I gives), doubling by gold II */
BTIER.staffhq={2:{n:'High Command',cost:{food:833,timber:450,iron:150,oil:80,goods:100},h:24,ug:2,uh:1.5,lines:{
  blitz:{n:'Blitz Command',s:'38 hexes in 21 hours, army +5% rising to +10% at gold II, and readiness back 10% sooner',d:'38 hexes in 21 hours, and readiness back 10% sooner. Army +5%. Uses 4 iron and 2 oil a day.',army:0.05,up:{iron:4,oil:2},mood:-3},
  occupy:{n:'Occupation Command',s:'38 hexes in 21 hours, army +5% rising to +10% at gold II, and the land you took in the last day 15% harder to win back',d:'38 hexes in 21 hours, and land taken in the last day 15% harder to win back. Army +5%. Uses 4 iron and 2 oil a day.',army:0.05,up:{iron:4,oil:2},mood:-3},
  combined:{n:'Combined Operations',s:'38 hexes in 21 hours, army +5% rising to +10% at gold II, and land taken in a landing counts once, not twice',d:'38 hexes in 21 hours, and a landing’s hexes count once, not twice. Army +5%. Uses 4 iron and 2 oil a day.',army:0.05,up:{iron:4,oil:2},mood:-3}}}};
{const m=MILESTONES.find(m=>m.p===GS_POP);if(m)m.b=(m.b||[]).concat(GS_K);}
/* High Command needs 25 million people too */
tierProblem=(f=>function(n,ct,k,st,now){if(k===GS_K&&popNow(n)<GS_POP-1e-9)return `High Command needs ${GS_POP} million people.`;return f.apply(this,arguments);})(tierProblem);
Object.assign(DC_GLYPH,{
  staffhq:{w:5.6,h:4.2,f:(q,x)=>{q.box('face',x,4.2,1.9,{flat:1});q.poly('roof',[[x-0.2,-1.9],[x+2.1,-2.9],[x+4.4,-1.9]],{ol:1});
    for(const cx of [0.45,1.35,2.55,3.45])q.rect('cut',x+cx,-1.5,0.3,1.5);q.ln('ink',0.16,[[x+2.1,-2.9],[x+2.1,-4.1]]);dcFlag(q,x+4.9,0,0);}}
});
/* its icon on the Cities page: a pillared headquarters under a pediment */
BLD_ICO.staffhq='<path d="M3.5 20.5h17"/><path d="M4.5 9.5 12 4.5l7.5 5Z"/><path d="M5 12h14"/><path d="M6.5 20.5V12M10.5 20.5V12M13.5 20.5V12M17.5 20.5V12"/>';
/* what it does, in words, on the Cities page */
function gsLine(b,now){const t=b?cxTier(b,now):{t:1,ln:''},L=t.t>=2?bTierLine(GS_K,2,t.ln):null;
  return `your army may take ${gsCapOf(t.t>=2?2:1,now)} hexes in any ${gsWinH(now)} hours instead of ${gsBaseAt(now)}${L&&t.ln==='blitz'?', and readiness comes back 10% sooner':L&&t.ln==='occupy'?', and the land it took in the last day is 15% harder to win back':L&&t.ln==='combined'?', and land taken in a landing counts once':''}`;}
bldGain=(f=>function(ct,k,T){const g=f.apply(this,arguments);if(!g||g.dorm||k!==GS_K)return g;
  try{const b=ct.rec&&(ct.rec.b||[]).find(x=>x&&x.k===GS_K);g.x.push({t:gsLine(b,Date.now())});}catch(e){}return g;})(bldGain);

/* the record's periods: kept on load, written at each save */
NORM_HOOKS.push((n,d)=>{const P=gsPeriods(d);if(P.length)n.gsp=P.map(p=>p.b===undefined?{a:p.a,l:p.l}:{a:p.a,b:p.b,l:p.l});});
COMMIT_HOOKS.push((n,old,now)=>{
  const out=[];if(!n||n.npc||OBS||cellOf(n.loc)<0)return out;
  let g;try{g=gsOwn(n,now);}catch(e){return out;}
  const P=gsPeriods(n).map(p=>Object.assign({},p)),open=P.find(p=>p.b===undefined),last=P[P.length-1],L=g.l,ever=Math.max(0,...P.map(p=>p.l));
  if(open?open.l===L:!L)return out;
  /* when the new tier began: the first General Staff from when it was finished, a retool from when it was done (its
     time is still on the record before this save, which settles it); else this save */
  let at=now;
  if(L){
    if(!P.length&&L===1&&g.b)at=Math.min(now,g.b.d);
    else if(L===2){const ob=old&&cityList(old).find(c=>g.c&&c.id===g.c.id),b0=ob&&(ob.b||[]).find(x=>x&&x.k===GS_K),tu=b0&&cxBldExtras(b0).tu;if(tu&&tu.l>=2&&tu.d<=now)at=tu.d;}
    at=Math.max(at,open?open.a+1:0,last&&last.b?last.b:0);
  }
  if(open)open.b=Math.max(open.a+1,L?at:now);
  if(L)P.push({a:at,l:L});
  n.gsp=P.slice(-12);
  if(L>ever){
    const nm=String(cityLabel(n,g.c)).slice(0,60),ln=L>=2?bTierLine(GS_K,2,g.ln):null;
    n.log=[{t:at,k:L>=2?'gs2':'gsopen',a:nm,b:ln?String(ln.n).slice(0,60):''}].concat(n.log||[]).slice(0,60);
    out.push(L>=2?`The General Staff in ${nm} is now High Command${ln?', '+ln.n:''}: your army may take ${gsCapOf(2,now)} hexes in any ${gsWinH(now)} hours.`:`The General Staff in ${nm} is at work: your army may take ${gsCapOf(1,now)} hexes in any ${gsWinH(now)} hours instead of ${gsBaseAt(now)}.`);
  }
  return out;
});

/* Blitz Command: readiness back sooner, after every other cut (the referee's milReady bcut, in the same order) */
readyMs=(f=>function(n){const ms=f.apply(this,arguments);let g=null;try{g=gsOwn(n);}catch(e){g=null;}return g&&g.l>=2&&g.ln==='blitz'?Math.round(ms*(1-GS_BLITZ)):ms;})(readyMs);
/* Occupation Command: land its nation took in war in the last day is harder to win back */
BATTLE_MODS.push((T,cell,ai,bi)=>{
  const B=T.list[bi];if(!B||B.npc||!T.occ||!T.occ[cell]||!T.tk)return null;const now=Date.now();if(!(now-(T.tk[cell]||0)<DAY))return null;
  let g;try{g=gsBest(B.n,now,T,bi);}catch(e){return null;}if(!(g.l>=2&&g.ln==='occupy'))return null;
  return {def:1+GS_OCC,note:`${B.me?'Your':B.n.name+'’s'} Occupation Command holds the land it took in the last day ${Math.round(GS_OCC*100)}% the stronger.`};
});
/* each hex past the base within the window wears the nation down */
function gsWeary(n,now){const w=gsWin(now);let k=0;for(const e of (n&&n.conq)||[])if(e&&!e.n&&e.t>=FIX_EPOCH&&e.t>=now-w)k++;if(k>gsBaseAt(now))n.wwy=clamp((+n.wwy||0)+GS_WEARY,0,100);}

/* the day's meter: hexes taken against the cap, and when the oldest stops counting */
function gsMeter(n,now){
  if(!n)return '';now=now||Date.now();let D;try{D=gsDay(n,now);}catch(e){return '';}
  const pc=Math.min(100,Math.round(D.k/D.cap*100)),old=D.k?D.t[Math.min(D.k,D.cap)-1]:0;
  const b0=gsBaseAt(now);
  return `<div class="gs-meter"><p class="hint">Hexes taken in the last ${Math.round(D.w/3600000)} hours: <b>${Math.min(D.k,D.cap)} of ${D.cap}</b>${D.cap>b0?` (your ${gsName(D.cap>b0+5?2:1)})`:''}${D.k?`. The oldest counts until ${esc(c3Until(old+D.w))}.`:'.'}</p><span class="bar gs-bar${D.k>=D.cap?' full':''}" aria-hidden="true"><i style="width:${pc}%"></i></span></div>`;
}
/* rivals see it: the visit page, and a notice to every nation at war with its owner */
vsAdd('ter',(x,now)=>{
  if(!x||x.npc||!x.n)return '';now=now||Date.now();const l=gsLvAt(x.n,now);if(!l)return '';
  return `<section class="section gs-vs"><h2 class="h2">${gsName(l)}</h2><p>${esc(x.n.name)}’s army may take up to <b>${gsCapOf(l,now)} hexes</b> in any ${gsWinH(now)} hours, where most may take ${gsBaseAt(now)}.</p></section>`;
});
NOTIF_SOURCES.push((n,now)=>{
  const out=[];if(!n||n.npc)return out;let foes=[];try{foes=wrWarsOf(myId());}catch(e){foes=[];}
  for(const w of foes){const x=findNation(w.id);if(!x||x.npc||!x.n)continue;
    for(const l of x.n.log||[])if(l&&(l.k==='gsopen'||l.k==='gs2')&&now-l.t<5*DAY)out.push({t:l.t,k:'war',kl:'War',txt:`${x.n.name}, at war with you, has ${l.k==='gs2'?'raised its General Staff to High Command':'opened a General Staff'}: its army may now take up to ${gsCapOf(l.k==='gs2'?2:1,now)} hexes in any ${gsWinH(now)} hours.`,go:'map'});}
  return out;
});
/* honours */
achDef('war','war-gs21','g','Twenty-One Guns','Take 33 hexes within 21 hours.',33,x=>Math.min(33,gsBestDay(x.n)));
achDef('war','war-gs2','g','Supreme Command','Retool a General Staff to High Command, tier II.',1,x=>gsPeriods(x.n).some(p=>p.l>=2)||gsBest(x.n,Date.now()).l>=2?1:0);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.gs={gsCapOf,gsBaseAt,gsWin,gsPeriods,gsLvAt,gsCapAt,gsBest,gsOwn,gsCap,gsDay,gsBestDay,gsMeter,gsWeary,GS_K};}catch(e){}

/* ───────── the General Staff's edicts (28 November 2026): after every edict before them, so no number moves ───────── */
const GS_ISSUES=[
{id:'gs-parade',c:'gov',req:n=>gsPeriods(n).length>0,t:'The General Staff Would Like a Parade',q:'The new General Staff has finished its maps, sharpened its pencils and polished every medal it owns. Its generals would now like a parade through {CAP}, “to show the people what their taxes bought”. The people, asked informally at a bus stop, would mostly like to know what a General Staff does.',o:[
 {t:'“Give them their parade,” says Defence Minister {DEF}. “Bands, flags, the whole army down the main avenue. Let every neighbour count the boots.”',e:{mil:3,happy:1,tour:1,econ:-2},fx:'{N} held a military parade through {CAP} for its new General Staff'},
 {t:'“A medal for every officer, and a quiet line in the budget,” says Finance Minister {FIN}. “Nobody needs a parade to know we have generals.”',e:{mil:1,corrupt:1,econ:-1},fx:'every officer of {N}’s General Staff was given a medal, quietly'},
 {t:'“Open the map room to schoolchildren,” says Interior Minister {INT}. “Nothing reassures a nation like a very large map with pins in it.”',e:{edu:1,civil:1,mil:1,safety:-1},fx:'schoolchildren in {N} tour the General Staff’s map room, and some of the pins have moved'}]},
{id:'gs-command',c:'gov',req:n=>gsPeriods(n).some(p=>p.l>=2),t:'High Command Wants the Old Palace',q:'Now that {N}’s General Staff has become High Command, its generals say their offices are too small for the maps. They have their eye on the old summer palace outside {CAP}, which is currently a museum of antique teapots.',o:[
 {t:'“Give them the palace,” says Defence Minister {DEF}. “A High Command should look like one. The teapots can go to the cellar.”',e:{mil:3,culture:-2,tour:-1},fx:'{N}’s High Command moved into the old summer palace, and the teapots went to the cellar'},
 {t:'“Build them a bunker instead,” says Interior Minister {INT}. “Underground, out of sight, and no teapots to break.”',e:{safety:2,mil:1,econ:-2},fx:'{N}’s High Command works from a bunker under {CAP}'},
 {t:'“Share it,” says Culture Minister {CUL}. “Generals on the first floor, teapots on the ground floor, and a café for both.”',e:{culture:1,tour:1,weird:2},fx:'{N}’s High Command shares the old summer palace with a museum of teapots, and the café is very popular'}]}
];
for(const is of GS_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;}

/* ───────── people of the place (28 November 2026) ─────────
   The owner asked for "a population tied to a territory or city, rather than to a state", and picked all 24 ideas.
   A nation's people now live somewhere. Its population is still one figure that grows towards its ceiling (popNow), but
   every city holds its own share of it and keeps it when the city changes hands, and the countryside holds the rest.

   The place (ideas 1, 3, 4, 24). A city's people follow its natural share of its holder (cpState: its land, yields,
   buildings, coast, river and age, which is also its room under the nation's ceiling), except where something has
   moved them: a city taken in war, a siege, an edict. Such a city carries an anchor in its holder's record
   (ppa[cell] = [people, at, holder's people then]) and drifts back towards its natural share as people move between the
   holder's places, PP_HALF days to close half the gap (internal migration, idea 16). The countryside takes up the
   difference. The share living in towns and cities moves the same way (ppu = [share, at]): when it rises, people leave
   the countryside for the cities over days instead of at once (idea 4). With no anchor and no ppu, which is every
   record before this, every figure is what it was (idea 24).

   People that change nations (idea 2). A hex taken in battle takes its people: the attacker's game counts them
   (ppWantAt), the referee holds the figure to the defender's record and seals it (functions/people-rules.js, s3 on the
   conquest), and the conquest carries it (conq[].pp). The defender loses them at once; every game subtracts the same
   sealed figure from its record as read (ppView), and its own page folds it into the record at its next save (ppf, the
   keys folded). Land handed over (bx: deals, border swaps, cessions, a city given back, a hand-over in war) carries its
   people too (bx[].pp, worked out by the giver's save), and so do people sent without land (ppx: refugees from a razed or
   sacked city, settlers turned out, the foreign-born expelled). The server lets a population grow only so fast between
   saves, so people coming in are counted into the census over hours (ppr: {p, t, u}, like the Military Hospital's
   mhr); a city's figure shows them all at once. No nation loses more than PP_DAYCAP of its people a day this way, nor
   falls below PP_FLOOR million (idea 23).

   Roots and loyalty (ideas 5-8, 12). A city's holder keeps what it knows of where its people came from (prt[cell]:
   f the nation that founded it, n0 its first name, h the nations that held it, fb the share born elsewhere as of ft,
   and the marks of what was done to it: sk sacked, rn renamed, ch a charter, cd a crackdown, gr a garrison, hm home
   again). The foreign-born share fades over PP_TAU days. Loyalty follows from it, and counts in the city's mood (its
   output, its defence); a city below PP_BREAK_AT for PP_BREAK_MS breaks away as a free city. Every city a nation founded
   and lost is a lost land: its people abroad count on its census, and its armies fight 10% harder to take one back.

   War (9-11). While a capital is besieged its people flee to the rest of the nation, PP_FLEE at most, and the attack
   panel says how many people live on the hex. The captured-city edicts move people: a city razed sends most of its
   people home as refugees, one sacked a quarter, one resettled half.

   Free cities and settlements (13-15; functions/free-cities.js): a city that broke away, or one its holder let go,
   is a free city, a small state of its own on the map that nobody holds; a dissolved nation leaves its cities behind as
   settlements, and whoever claims one inherits its people; one left a week rises as a free city. Nations court free
   cities with envoys, trade with them, buy them or win them in a referendum.

   Seen (19-22): a People lens with every hex's people, a census on every city, the region's great cities on the
   Statistics page, and edicts about places. */
const PP_AT=Date.UTC(2026,10,28,12),PP_HALF=12,PP_K=Math.LN2/PP_HALF,PP_TAU=14,PP_RAMP=0.12,PP_RAMP_ABS=1.2,PP_RAMP_MIN=3600000,
  PP_DAYCAP=0.2,PP_FLOOR=0.5,PP_FLEE=0.3,PP_CAPMIN=0.4,PP_RURAL_MIN=0.15,PP_HOME_MS=14*DAY,PP_SACK_MS=30*DAY,PP_REN_MS=30*DAY,PP_CRACK_MS=10*DAY,
  PP_GAR_MS=14*DAY,PP_BREAK_AT=15,PP_BREAK_MS=3*DAY,PP_UNREST_AT=25,PP_LOST_ATT=1.1,PP_NEAR=4,PP_ANCHOR_MAX=40;
const ppN=v=>Math.round(Math.max(0,+v||0)*1e4)/1e4;
/* a city taken with its people: they live there, whatever its natural share of its new nation (ppa) */
function ppAnchorTaken(n,T,c,p,now){try{if(!(p>0)||!cityState(T).byCell.get(c))return;n.ppa={...(n.ppa||{}),[c]:[ppN(p),now,ppN(popNow(n,now)+ppRampLeft(n,now))]};}catch(e){}}
let PP_RAW=0;
/* the population before this section: popNow with every wrapper before it (the Military Hospital's people coming home) */
const ppPopRaw=popNow;

/* ── the census: people coming in, counted a little at a time ── */
function ppRampIn(n,now){const L=n&&Array.isArray(n.ppr)?n.ppr:null;if(!L)return 0;const a=+n.popAt||now;let s=0;for(const e of L){if(!e||!(e.u>e.t))continue;const lo=Math.max(a,e.t),hi=Math.min(now,e.u);if(hi>lo)s+=e.p*(hi-lo)/(e.u-e.t);}return s;}
/* people already the nation's who are not in its census yet */
function ppRampLeft(n,now){const L=n&&Array.isArray(n.ppr)?n.ppr:null;if(!L)return 0;const a=+n.popAt||now;let s=0;for(const e of L){if(!e||!(e.u>e.t)||e.u<=now)continue;const lo=Math.max(now,a,e.t);s+=e.p*(e.u-lo)/(e.u-e.t);}return s;}
function ppRampEnd(n,now){let u=0;for(const e of Array.isArray(n&&n.ppr)?n.ppr:[])if(e&&e.u>now)u=Math.max(u,e.u);return u;}
const ppRampDur=(P,p)=>Math.max(PP_RAMP_MIN,p/(PP_RAMP*Math.max(1,P)+PP_RAMP_ABS)*DAY);
/* p more people for n, counted in from now (after any still being counted); k what brought them, c the hex, f from whom */
function ppRampAdd(n,p,now,k,c,f){
  p=ppN(p);if(!(p>0)||!n)return null;const at=+n.popAt||now;const L=(Array.isArray(n.ppr)?n.ppr:[]).filter(e=>e&&e.u>at);
  const start=Math.max(now,...L.map(e=>e.u)),e={p,t:start,u:Math.round(start+ppRampDur(Math.max(0.1,+n.pop||0.1),p)),k:String(k||'').slice(0,4)};
  if(Number.isInteger(c))e.c=c;if(typeof f==='string'&&f)e.f=f.slice(0,128);
  L.push(e);while(L.length>16){const a=L.shift(),b=L.shift();L.unshift({p:ppN(a.p+b.p),t:a.t,u:b.u,k:b.k});}
  n.ppr=L;n.ppg=ppN(num0(n.ppg)+p);return e;
}
/* n.ppx holds two things: the designs that came with an edict answer (ids, strings) and the people sent away
   (records, objects). A new record keeps every design and the last 60 records. */
function ppxAdd(n,e){const a=Array.isArray(n.ppx)?n.ppx:[];n.ppx=a.filter(x=>typeof x==='string').concat(a.filter(x=>x&&typeof x==='object').concat(e).slice(-60));}
/* people leaving n at once, held to a fifth of its people in any day and never below PP_FLOOR million: what left */
function ppLose(n,p,now){
  p=ppN(p);if(!(p>0)||!n)return 0;const L=(Array.isArray(n.ppl)?n.ppl:[]).filter(x=>Array.isArray(x)&&now-x[0]<DAY);
  const P=Math.max(0.1,+n.pop||0.1),recent=L.reduce((s,x)=>s+num0(x[1]),0),cap=Math.max(0,PP_DAYCAP*(P+recent)-recent),cut=ppN(Math.min(p,cap,Math.max(0,P-PP_FLOOR)));
  if(cut>0){n.pop=Math.max(0.1,P-cut);L.push([now,cut]);}n.ppl=L.slice(-40);return cut;
}
/* what a record may hold above the age bound of fair play: the people it took in (auditNation) */
function ppAllow(n){return Math.max(0,num0(n&&n.ppg));}
popNow=(f=>function(n,now){
  if(!n)return f.apply(this,arguments);
  if(n.npc){const v=f.apply(this,arguments);if(PP_RAW||S.mode!=='world')return v;let d=0;try{d=ppNpcDelta(n.id);}catch(e){}return d?Math.max(0.25*v,v+d):v;}
  let X=null;try{X=ppView(n);}catch(e){X=null;}
  const r=X||n,t=now||Date.now();const v=f.call(this,r,t);if(!r.ppr)return v;try{return v+ppRampIn(r,t);}catch(e){return v;}
})(popNow);
growth=(f=>function(n){const g=f.apply(this,arguments);if(!n||n.npc||!Array.isArray(n.ppr))return g;const now=Date.now();let s=0;for(const e of n.ppr)if(e&&now>=e.t&&now<e.u)s+=e.p/((e.u-e.t)/DAY);return g+s;})(growth);

/* ── the referee's seal on the people of a conquest ── */
const PPSV={ok:new Map(),want:new Map(),busy:false,rev:0};
const ppSealText=(src,e)=>['edictum-people-1',src,e.c,e.t,e.d,(Math.round(num0(e.pp)*1e4)/1e4).toFixed(4)].join('|');
const ppSealK=(src,e)=>src+'|'+e.c+'|'+e.t+'|'+e.pp;
/* a conquest's people as sealed: true while not yet checked (as sealed() does), false once the check failed or with no seal */
function ppSealed(src,e){
  if(!S.db||e.ok===1)return true;if(typeof e.s3!=='string')return false;
  const k=ppSealK(src,e),v=PPSV.ok.get(k);if(v===undefined&&!PPSV.want.has(k)){PPSV.want.set(k,{src,e});if(!PPSV.busy){PPSV.busy=true;setTimeout(ppCheck,40);}}
  return v!==false;
}
async function ppCheck(){
  const items=[...PPSV.want].slice(0,200);for(const [k] of items)PPSV.want.delete(k);let bad=false,later=false;
  try{
    if(!(window.crypto&&crypto.subtle))for(const [k] of items)PPSV.ok.set(k,true);
    else{const key=await refKey();if(!key){later=true;for(const [k,v] of items)PPSV.want.set(k,v);}
      else await Promise.all(items.map(async([k,{src,e}])=>{let ok=false;try{ok=!!(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,unb64(e.s3),new TextEncoder().encode(ppSealText(src,e))));}catch(err){ok=false;}PPSV.ok.set(k,ok);if(!ok)bad=true;}));}
  }catch(e){}
  PPSV.busy=false;if(bad){PPSV.rev++;try{passForget();redrawMaps();}catch(e){}}
  if(later)setTimeout(()=>{if(!PPSV.busy&&PPSV.want.size){PPSV.busy=true;ppCheck();}},REF.key===null?60000:15000);
  else if(PPSV.want.size){PPSV.busy=true;setTimeout(ppCheck,40);}
}

/* ── who owes whom: every transfer in the region's records ──
   v: for each player, what other records say it lost or gained ({key, t, p (− lost, + gained), k, c, by}), in time order;
   npc: for each computer nation, the people it gained (+) or lost (−) in all. The records that carry them: a conquest
   (conq[]: pp, sealed for a player's loss), land handed over (bx[]: pp, written by the giver), people sent (ppx[]). */
let ppIdx=null;
function ppIncoming(){
  const st=[S.nation,S.world,HIDN.w,recRev,PPSV.rev,S.mode,S.uid];if(ppIdx&&sameStamp(ppIdx.st,st))return ppIdx;
  const v=new Map(),npc=new Map(),add=(id,x)=>{let L=v.get(id);if(!L)v.set(id,L=[]);L.push(x);},nd=(id,d)=>npc.set(id,(npc.get(id)||0)+d),recs=[];
  if(S.nation&&S.uid&&!OBS)recs.push([myId(),S.nation]);
  if(S.mode!=='local'){for(const id of Object.keys(S.world||{}))if(id!==S.uid||OBS)recs.push([id,S.world[id]]);for(const id of Object.keys(HIDN.w||{}))if(!(S.world||{})[id]&&id!==S.uid)recs.push([id,HIDN.w[id]]);}
  for(const [src,n] of recs){
    if(!n||n.npc)continue;
    for(const e of Array.isArray(n.conq)?n.conq:[]){
      if(!e||!(e.pp>0)||!(e.t>=PP_AT))continue;
      if(e.n){if(NPC_SET.has(e.n))nd(e.n,e.pp);continue;}
      if(typeof e.d!=='string'||e.d===src)continue;
      if(NPC_SET.has(e.d)){nd(e.d,-e.pp);continue;}
      if(!ppSealed(src,e))continue;
      add(e.d,{key:'q|'+src+'|'+e.c+'|'+e.t,t:e.t,p:-e.pp,k:'q',c:e.c,by:src});
    }
    for(const e of Array.isArray(n.bx)?n.bx:[]){
      if(!e||!(e.pp>0)||!(e.t>=PP_AT)||typeof e.to!=='string')continue;
      if(e.fr===src&&e.to!==src){if(NPC_SET.has(e.to))nd(e.to,e.pp);else add(e.to,{key:'b|'+src+'|'+e.c+'|'+e.t,t:e.t,p:e.pp,k:'b',c:e.c,by:src});}
      else if(e.to===src&&NPC_SET.has(e.fr))nd(e.fr,-e.pp);
    }
    for(const e of Array.isArray(n.ppx)?n.ppx:[]){
      if(!e||!(e.p>0)||!(e.t>=PP_AT)||typeof e.to!=='string'||e.to===src)continue;
      if(NPC_SET.has(e.to))nd(e.to,e.p);else add(e.to,{key:'x|'+src+'|'+(Number.isInteger(e.c)?e.c:-1)+'|'+e.t,t:e.t,p:e.p,k:String(e.k||'x'),c:e.c,by:src});
    }
  }
  for(const L of v.values())L.sort((a,b)=>a.t-b.t||(a.key<b.key?-1:a.key>b.key?1:0));
  ppIdx={st,v,npc,views:new WeakMap()};
  /* every other player's record as it stands with what it has not folded in yet */
  for(const [id,n] of recs){if(id===myId()&&!OBS)continue;const P=ppPendOf(id,n,ppIdx);if(P.length)try{ppIdx.views.set(n,ppFold({...n},P,0).n);}catch(e){}}
  return ppIdx;
}
function ppPendOf(id,n,I){const L=(I||ppIncoming()).v.get(id);if(!L||!n)return [];const f=new Set(Array.isArray(n.ppf)?n.ppf:[]),w=+n.ppw||PP_AT;return L.filter(e=>e.t>w&&!f.has(e.key));}
function ppView(n){if(!n||n.npc||S.mode!=='world'||n===S.nation)return null;const I=ppIncoming();return I.views.get(n)||null;}
function ppNpcDelta(id){if(S.mode!=='world')return 0;return ppIncoming().npc.get(id)||0;}
/* fold transfers into record n (changed in place): each at its own time, or now (own save: now > 0); {n, lost, got} */
function ppFold(n,P,now){
  let lost=0,got=0;const keys=[],items=[];
  for(const e of P){
    const tr=now||Math.max(+n.popAt||0,e.t);
    if(!now){n.pop=Math.max(0.1,ppPopRaw(n,tr)+ppRampIn(n,tr));n.popAt=tr;if(Array.isArray(n.ppr))n.ppr=n.ppr.filter(x=>x&&x.u>tr);}
    if(e.p<0){const cut=ppLose(n,-e.p,tr);lost+=cut;items.push({e,cut});}else{const r=ppRampAdd(n,e.p,tr,e.k,e.c,e.by);if(r)got+=r.p;items.push({e,got:r?r.p:0});}
    keys.push(e.key);
  }
  if(keys.length){const L=(Array.isArray(n.ppf)?n.ppf:[]).concat(keys);let w=+n.ppw||PP_AT;
    if(L.length>300){const drop=L.splice(0,L.length-300);for(const k of drop){const t=+k.slice(k.lastIndexOf('|')+1);if(t>w)w=t;}}
    n.ppf=L;n.ppw=w;}
  return {n,lost,got,items};
}

/* ── the places: every city's people, and the countryside's ── */
/* the share of a holder's people in towns and cities, as it drifts towards its natural share (ppu: [share, at]) */
function ppUrbanAt(n,target,now){const u=n&&Array.isArray(n.ppu)?n.ppu:null;if(!u||!(u[0]>0)||!(u[1]>0))return target;return target+(u[0]-target)*Math.exp(-PP_K*Math.max(0,now-u[1])/DAY);}
/* the share of capital x's people that has fled a siege of it: PP_FLEE at most, a day after the siege began */
function ppFleeOf(id,now){
  let f=0;try{for(const s of WR.docs.values())if(s.st==='on'&&s.d===id&&now<=wrSiegeEnd(s)&&now>=s.t)f=Math.max(f,PP_FLEE*Math.min(1,(now-s.t)/regMs(SIEGE_MS)));}catch(e){}
  return f;
}
let ppSM={M:null,b:-1,k:null,v:null};
function ppPlaces(T){
  const M=cpState(T),b=Math.floor(Date.now()/60000),I=ppIncoming(),k=[I,WR.rev,FC.rev];
  if(ppSM.v&&ppSM.M===M&&ppSM.b===b&&ppSM.k.every((x,i)=>x===k[i]))return ppSM.v;
  const now=b*60000,city=new Map(),hold=new Map(),groups=new Map();
  for(const ct of M.v.all){const e=M.by.get(cpKey(ct));if(!e)continue;let g=groups.get(e.hi);if(!g)groups.set(e.hi,g=[]);g.push([ct,e]);}
  for(const [hi,list] of groups){
    const x=M.T.list[hi];if(!x)continue;
    const base=Math.max(0,(x.npc?x.pop+(PP_RAW?0:ppNpcDelta(x.id)):x.pop)||0),left=x.npc?0:ppRampLeft(x.n,now),P=base+left;
    const nat=M.nat.get(hi),ut=nat?nat.urban/100:0,uf=x.npc||!ut?1:clamp(ppUrbanAt(x.n,ut,now)/ut,0.8,1.25);
    const A=x.npc?null:(x.n.ppa||null),flee=x.npc?0:ppFleeOf(x.id,now),rows=[];let sumT=0,sumP=0;
    for(const [ct,e] of list){
      const tg=e.sh*P*uf;let p=tg;const a=A&&A[ct.c];
      if(Array.isArray(a)&&a[0]>=0&&a[1]>0){const Pa=Math.max(0.1,+a[2]||P),d=Math.max(0,now-a[1])/DAY;p=tg+(a[0]*P/Pa-tg)*Math.exp(-PP_K*d);}
      if(e.cap){if(flee>0)p*=1-flee;p=Math.max(p,PP_CAPMIN*tg);}
      rows.push([ct,tg,Math.max(0,p),e.cap]);sumT+=tg;sumP+=Math.max(0,p);
    }
    const rT=Math.max(0,P-sumT),rMin=PP_RURAL_MIN*rT;
    if(P-sumP<rMin&&sumP>sumT){const k2=Math.max(0,(P-rMin-sumT)/(sumP-sumT));sumP=0;for(const r of rows){r[2]=r[1]+(r[2]-r[1])*k2;sumP+=r[2];}}
    for(const [ct,tg,p,cap] of rows)city.set(cpKey(ct),{p,tg,hi,cap,room:x.npc?tg:tg/Math.max(1e-6,base+left)*Math.max(base+left,num0(x.n.pk))});
    hold.set(hi,{P,base,left,rural:Math.max(0,P-sumP),rT,ut,ua:ut*uf,flee});
  }
  ppSM={M,b,k,v:{city,hold}};return ppSM.v;
}
/* a city's people, and its holder's, every place reads them here */
function ppCity(ct,T){try{const v=ppPlaces(T).city.get(cpKey(ct));return v||null;}catch(e){return null;}}
cpPop=(f=>function(ct,T){if(S.mode==='world'||S.mode==='local'){const v=ct?ppCity(ct,T):null;if(v)return v.p;}return f.apply(this,arguments);})(cpPop);
cpCapPop=(f=>function(x){try{const M=cpState(),v=ppPlaces(M.T).city.get(x.id+':'+x.cap);if(v)return v.p;}catch(e){}return f.apply(this,arguments);})(cpCapPop);
cpAlmanac=(f=>function(A){
  try{const T=territory(),i=T.byId[A.x.id];if(i===undefined)return f.apply(this,arguments);const M=cpState(T),Z=ppPlaces(T),out=[];
    for(const ct of M.v.all){const v=Z.city.get(cpKey(ct));if(!v||v.hi!==i)continue;out.push([v.cap?(A.n.capital||ct.nm)+' (capital)':ct.nm,v.p]);}
    return out.length?out.sort((a,b)=>b[1]-a[1]):null;}catch(e){return f.apply(this,arguments);}
})(cpAlmanac);
cpSummary=(f=>function(T,n){
  try{const i=T.byId[myId()],Z=ppPlaces(T),h=Z.hold.get(i);if(!h)return f.apply(this,arguments);let c=0;for(const v of Z.city.values())if(v.hi===i)c+=v.p;
    const P=h.P,sh=P>0?c/P:0;
    return `<p class="hint cp-sum">Your cities are home to <b>${cpFmt(c)}</b> of your ${cpFmt(P)} people (${Math.round(sh*100)}%); the other ${cpFmt(Math.max(0,P-c))} live in the countryside. Each city’s building blocks grow with its own population, and its people stay with it when it changes hands.</p>`;
  }catch(e){return f.apply(this,arguments);}
})(cpSummary);
/* the weight of each hex of a holder's countryside, memoised per territory */
let ppWM={T:null,W:null};
function ppHexW(T){if(ppWM.T===T)return ppWM.W;const W=new Float64Array(T.list.length);for(let c=0;c<MAP.N;c++){const o=T.owner[c];if(o>=0)W[o]+=prvCellW(c);}ppWM={T,W};return W;}
/* the people living on hex c now (millions): a city's own, or its share of the countryside */
function ppHex(T,c){
  const o=T.owner[c];if(!(o>=0))return 0;const Z=ppPlaces(T),CS=cityState(T),ct=CS.byCell.get(c);
  if(ct&&ct.hi===o){const v=Z.city.get(cpKey(ct));if(v)return v.p;}
  const h=Z.hold.get(o),W=ppHexW(T)[o];let rural;
  if(h)rural=h.rural;else{const x=T.list[o];rural=Math.max(0,(x&&x.pop)||0)*(1-cpUrban(x&&x.n,1,x&&x.id)/100);}
  return W>0?rural*prvCellW(c)/W:0;
}
/* what an attack on hex c of the nation at index bi would ask the referee for: the people there, within what that
   nation may still lose today */
function ppWantAt(T,c,bi){
  const x=T.list[bi];if(!x)return 0;let p=ppHex(T,c);if(!(p>0))return 0;
  if(!x.npc){const now=Date.now(),L=(Array.isArray(x.n.ppl)?x.n.ppl:[]).filter(q=>Array.isArray(q)&&now-q[0]<DAY);let recent=L.reduce((s,q)=>s+num0(q[1]),0);
    for(const e of ppPendOf(x.id,x.n))if(e.p<0&&now-e.t<DAY)recent+=-e.p;
    const P=Math.max(0.1,x.pop||0.1);p=Math.min(p,Math.max(0,PP_DAYCAP*(P+recent)-recent),Math.max(0,P-PP_FLOOR));}
  return ppN(p);
}

/* ── roots and loyalty ── */
/* what the holder knows of a city's people: {E (its prt entry), f (the nation that founded it), home, foreign (the share
   born elsewhere, now), t0, x (the holder)}; null for a city nobody holds */
function ppRootsOf(ct,T,now){
  T=T||ct.tT;if(!T)return null;const o=T.owner[ct.c],x=o>=0?T.list[o]:null;if(!x)return null;now=now||Date.now();
  const E=!x.npc&&x.n&&x.n.prt&&typeof x.n.prt==='object'?x.n.prt[ct.c]||null:null;
  const f=(E&&typeof E.f==='string'&&E.f)||(ct.rec&&typeof ct.rec.cf==='string'&&ct.rec.cf)||ct.fid,home=f===x.id;
  const t0=(E&&+E.ft)||(T.tk&&T.tk[ct.c])||(ct.rec&&ct.rec.cf&&+ct.rec.t)||0;
  const fb=home?0:E&&typeof E.fb==='number'?clamp(E.fb,0,1):1,foreign=home?0:fb*Math.exp(-Math.max(0,now-t0)/DAY/PP_TAU);
  return {E,f,home,foreign,t0,x,o};
}
/* a conquered city's loyalty to its holder, 0-100, with what makes it up; null for a city that never changed hands */
function ppLoyalty(ct,T,now){
  now=now||Date.now();const R=ppRootsOf(ct,T,now);if(!R)return null;const E=R.E||{};
  if(R.home&&!(E.hm>0))return null;
  let v=100;const parts=[],add=(d,t)=>{d=Math.round(d);if(d){v+=d;parts.push([d,t]);}};
  if(!R.home){
    const pc=Math.round(R.foreign*100);if(pc)add(-55*R.foreign,`${pc}% of its people were born under ${nameOf(R.f)}`);
    T=T||ct.tT;if(T&&T.occ&&T.occ[ct.c]&&ct.fid!==R.x.id&&!(E.sk>0))add(-10,'Under occupation, its fate undecided');
  }
  if(E.sk>0&&now-E.sk<PP_SACK_MS)add(-25*(1-(now-E.sk)/PP_SACK_MS),'Sacked by its conquerors');
  if(E.rn>0&&now-E.rn<PP_REN_MS)add(-15,'Renamed by its conquerors');
  if(E.ch>0)add(20,'A charter of its own');
  if(E.cd>0&&now-E.cd<PP_CRACK_MS)add(15,'Soldiers on every corner');else if(E.cd>0&&now-E.cd<3*PP_CRACK_MS)add(-5,'Resentment after the crackdown');
  if(E.gr>0&&now-E.gr<PP_GAR_MS)add(10,'A garrison keeps order');
  const home=R.home&&E.hm>0&&now-E.hm<PP_HOME_MS;
  return {v:clamp(Math.round(v),0,100),parts,R,home};
}
/* loyalty counts in a city's mood: below 100 it costs up to 40 points; a city home again is glad of it */
cxMood=(f=>function(ct,now){
  const m=f.apply(this,arguments);if(!ct||ct.npc||!ct.tT)return m;
  try{const L=ppLoyalty(ct,ct.tT,now);if(!L)return m;let d=0;const parts=m.parts.slice();
    if(L.v<100){d=-Math.round((100-L.v)*0.4);parts.push([d,`Loyalty ${L.v} of 100`]);}
    if(L.home){d+=10;parts.push([10,'Home again under its own flag']);}
    if(!d)return m;return {...m,v:clamp(Math.round(m.v+d),0,100),parts};}catch(e){return m;}
})(cxMood);
/* a charter: the city keeps a tenth of what it makes for itself */
cxMoodOn=(f=>function(ct,now){f.apply(this,arguments);try{const R=ct&&!ct.npc&&ct.tT?ppRootsOf(ct,ct.tT,now):null;if(R&&R.E&&R.E.ch>0)ct.mk=(ct.mk||1)*0.9;}catch(e){}})(cxMoodOn);
/* the nation that founded city ct, and its name as founded */
function ppOrigin(ct,T){const R=ppRootsOf(ct,T);const f=R?R.f:ct.fid,E=R&&R.E;return {f,fn:(E&&E.fn)||nameOf(f),n0:(E&&E.n0)||ct.nm};}
/* a lost land: a city nation id founded that another holds now; its armies fight harder to take one back */
BATTLE_MODS.push((T,cell,ai,bi)=>{
  try{const A=T.list[ai];if(!A||A.npc||bi<0)return null;const ct=cityState(T).byCell.get(cell);if(!ct||ct.hi!==bi)return null;
    const R=ppRootsOf(ct,T);if(!R||R.f!==A.id)return null;
    return {att:PP_LOST_ATT,note:`${ct.nm} was ${A.me?'your':'their'} own city: its people rise to meet ${A.me?'your':'their'} army, +${Math.round((PP_LOST_ATT-1)*100)}%.`};}catch(e){return null;}
});
/* the region's cities nation id founded and lost, and its people living in them under another flag */
function ppLostOf(id,T){
  T=T||territory();const out=[];let abroad=0;const now=Date.now();
  for(const ct of cityState(T).all){if(!ct.active||ct.hi<0)continue;const R=ppRootsOf(ct,T,now);if(!R||R.f!==id||R.home)continue;const p=cpPop(ct,T);abroad+=p*R.foreign;out.push({ct,R,p,their:p*R.foreign,by:R.x});}
  return {list:out.sort((a,b)=>b.p-a.p),abroad};
}

/* ── what the record keeps ── */
const ppIdOk=v=>typeof v==='string'&&/^[\w-]{1,128}$/.test(v);
NORM_HOOKS.push((n,d)=>{
  const T=v=>Number.isFinite(+v)&&+v>0?+v:0,P=v=>Number.isFinite(+v)&&+v>0?ppN(Math.min(+v,1e9)):0;
  if(Array.isArray(d.ppr)){const L=d.ppr.filter(e=>e&&P(e.p)>0&&T(e.t)&&T(e.u)>T(e.t)).slice(-16).map(e=>({p:P(e.p),t:T(e.t),u:T(e.u),k:String(e.k||'').slice(0,4),...(Number.isInteger(e.c)&&e.c>=0?{c:e.c}:{}),...(ppIdOk(e.f)?{f:e.f}:{})}));if(L.length)n.ppr=L;}
  if(P(d.ppg))n.ppg=P(d.ppg);
  if(Array.isArray(d.ppl)){const L=d.ppl.filter(x=>Array.isArray(x)&&T(x[0])&&P(x[1])>0).slice(-40).map(x=>[T(x[0]),P(x[1])]);if(L.length)n.ppl=L;}
  if(Array.isArray(d.ppf)){const L=d.ppf.filter(k=>typeof k==='string'&&k.length<=200).slice(-300);if(L.length)n.ppf=L;}
  if(T(d.ppw))n.ppw=T(d.ppw);
  if(Array.isArray(d.ppx)){const L=d.ppx.filter(e=>e&&ppIdOk(e.to)&&P(e.p)>0&&T(e.t)).slice(-60).map(e=>({to:e.to,p:P(e.p),t:T(e.t),k:String(e.k||'x').slice(0,8),...(Number.isInteger(e.c)&&e.c>=0?{c:e.c}:{})}));if(L.length)n.ppx=(Array.isArray(n.ppx)?n.ppx.filter(x=>typeof x==='string'):[]).concat(L);}
  if(Array.isArray(d.ppu)&&+d.ppu[0]>0&&+d.ppu[0]<=1&&T(d.ppu[1]))n.ppu=[+(+d.ppu[0]).toFixed(5),T(d.ppu[1])];
  if(d.ppa&&typeof d.ppa==='object'&&!Array.isArray(d.ppa)){const o={};let k=0;for(const [c,a] of Object.entries(d.ppa)){if(k>=PP_ANCHOR_MAX)break;if(!/^\d{1,7}$/.test(c)||!Array.isArray(a)||!(+a[0]>=0)||!T(a[1]))continue;o[c]=[ppN(a[0]),T(a[1]),P(a[2])||0.1];k++;}if(k)n.ppa=o;}
  if(d.prt&&typeof d.prt==='object'&&!Array.isArray(d.prt)){const o={};let k=0;
    for(const [c,e] of Object.entries(d.prt)){if(k>=60)break;if(!/^\d{1,7}$/.test(c)||!e||typeof e!=='object')continue;const x={};
      if(ppIdOk(e.f))x.f=e.f;if(typeof e.fn==='string')x.fn=e.fn.slice(0,40);if(typeof e.n0==='string')x.n0=e.n0.slice(0,30);
      if(Array.isArray(e.h))x.h=e.h.filter(h=>Array.isArray(h)&&ppIdOk(h[0])).slice(-6).map(h=>[h[0],String(h[1]||'').slice(0,40),T(h[2])]);
      if(typeof e.fb==='number'&&e.fb>=0&&e.fb<=1)x.fb=+e.fb.toFixed(3);
      for(const q of ['ft','sk','rn','ch','cd','gr','hm','bk'])if(T(e[q]))x[q]=T(e[q]);
      if(Object.keys(x).length){o[c]=x;k++;}}
    if(k)n.prt=o;}
  if(d.pbr&&typeof d.pbr==='object'&&!Array.isArray(d.pbr)){const o={};for(const [c,t] of Object.entries(d.pbr).slice(0,40))if(/^\d{1,7}$/.test(c)&&T(t))o[c]=T(t);if(Object.keys(o).length)n.pbr=o;}
  if(Array.isArray(d.fcj)){const L=d.fcj.filter(k=>typeof k==='string'&&/^\d{1,7}\|\d{1,15}$/.test(k)).slice(-FCJ_KEEP);if(L.length)n.fcj=L;}
  if(Array.isArray(d.ppd)){const L=d.ppd.filter(k=>typeof k==='string'&&k.length<=80).slice(-60);if(L.length)n.ppd=L;}
  if(d.fct&&typeof d.fct==='object'&&!Array.isArray(d.fct)){const o={};for(const [k,t] of Object.entries(d.fct).slice(0,40))if(typeof k==='string'&&k.length<=160&&T(t))o[k]=T(t);if(Object.keys(o).length)n.fct=o;}
});

/* ── this nation's own saves ── */
const PP_BRK_TRY=new Map();
const ppKeyOf=e=>e.c+'|'+e.t+'|'+(e.to||e.n||e.d||'');
/* one-off repair (4 Dec 2026): The Wandering Isles' anchor for Aquila (hex 39999), taken in Vesad's fall on 2 Dec with
   15.8 million people, went in a save made while the page loaded (wrHeard). It goes back exactly as the record held it
   until 4 Dec 05:00 UTC, so the city stands as if it had never gone; n.ppx1 marks it done */
const PP_FIX1={u:'teYzIl94l0gHEdzPhl0kfs87uIR2',c:39999,a:[15.7606,1796178377327,85.8071]};
NORM_HOOKS.push((n,d)=>{if(d&&d.ppx1===1)n.ppx1=1;});
/* a city's roots as this nation writes them when it takes one: where its people came from, and who held it */
function ppTakeRoots(n,T,c,from,now){
  const ct=cityState(T).byCell.get(c);if(!ct)return null;const me=myId(),R=ppRootsOf(ct,T,now),E=R&&R.E||{};
  const f=R?R.f:ct.fid,prev=from||(R&&R.x?R.x.id:'');const h=(Array.isArray(E.h)?E.h:[]).concat(prev&&prev!==me?[[prev,nameOf(prev),(T.tk&&T.tk[c])||+E.ft||0]]:[]).slice(-6);
  const o={f,fn:E.fn||nameOf(f),n0:E.n0||ct.nm,h};
  if(f===me){o.hm=now;}else{o.fb=1;o.ft=now;}
  n.prt={...(n.prt||{}),[c]:o};return {ct,home:f===me,o};
}
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||S.mode!=='world'||OBS||PV)return [];
  const out=[];let T=null;try{T=territory();}catch(e){return [];}const me=myId(),mi=T.byId[me];
  now=now||Date.now();
  /* what others' records say this nation lost or gained, folded in */
  try{const P=ppPendOf(me,n);if(P.length){const r=ppFold(n,P,now);
    try{ppcLogMoves(n,r.items,now);for(const it of r.items)if(it.cut>0&&it.e.k==='q')ppcWarAdd(n,it.e.by,'pl',it.cut);}catch(err){}
    for(const e of P){if(e.p>0&&e.k==='b'&&Number.isInteger(e.c)){const ct=cityState(T).byCell.get(e.c);if(ct){ppAnchorTaken(n,T,e.c,e.p,now);const R=ppRootsOf(ct,T,now);if(R&&R.f===me){n.prt={...(n.prt||{}),[e.c]:{...(n.prt&&n.prt[e.c]||{}),f:me,hm:now,n0:(R.E&&R.E.n0)||ct.nm}};n.log.unshift({t:now,k:'pphome',a:ct.nm,c:e.c});out.push(`${ct.nm} is home: it is a city of ${n.name} again.`);}}}}
    if(r.got>0.0005)out.push(`${cpFmt(r.got)} people are coming under your flag; they are counted into your census over the next ${fmtDur(Math.max(0,ppRampEnd(n,now)-now))}.`);}}catch(e){console.warn('people folded',e);}
  /* land handed over carries its people: each new hand-over from this nation, and each hex taken from a computer nation */
  try{const was=new Set((Array.isArray(old&&old.bx)?old.bx:[]).map(ppKeyOf)),went=[];let gone=0;
    for(const e of Array.isArray(n.bx)?n.bx:[]){if(!e||was.has(ppKeyOf(e))||e.pp>0||!(e.t>=PP_AT))continue;
      if(e.fr===me&&e.to!==me){const p=ppN(ppHex(T,e.c));if(p>0){e.pp=p;gone+=p;went.push(e);}}
      else if(e.to===me&&NPC_SET.has(e.fr)){const p=ppN(ppHex(T,e.c));if(p>0){e.pp=p;ppRampAdd(n,p,now,'b',e.c,e.fr);}}}
    /* a nation loses only so many a day (PP_DAYCAP): what stayed at home is not sent, so nobody is counted twice */
    if(gone>0){const cut=ppLose(n,gone,now);if(cut<gone)for(const e of went){const p=ppN(e.pp*cut/gone);if(p>0)e.pp=p;else delete e.pp;}}
    /* a hex a computer nation struck back and took: its people go with it */
    const wq=new Set((Array.isArray(old&&old.conq)?old.conq:[]).map(ppKeyOf));let lost=0;
    for(const e of Array.isArray(n.conq)?n.conq:[]){if(!e||wq.has(ppKeyOf(e))||!(e.t>=PP_AT))continue;
      if(e.n&&!(e.pp>0)&&T.owner[e.c]===mi){const p=ppN(ppHex(T,e.c));const cut=p>0?ppLose(n,p,now):0;if(cut>0){e.pp=cut;lost+=cut;}}
      else if(!e.n&&Number.isInteger(e.c)){const r=ppTakeRoots(n,T,e.c,e.d,now);if(r&&r.home){n.log.unshift({t:now,k:'pphome',a:r.ct.nm,c:e.c});}if(r&&r.home)out.push(`${r.ct.nm} is home: its people greet ${n.name}'s army in the streets.`);}}
  }catch(e){console.warn('people moved',e);}
  /* the share in towns and cities drifts: what it is now, kept when its natural share has moved */
  try{const nat=cpState(T).nat.get(mi);if(nat){const ut=nat.urban/100,u=Array.isArray(n.ppu)?n.ppu:null,ua=ppUrbanAt(n,ut,now);
    if(!u)n.ppu=[+ut.toFixed(5),now];else if(Math.abs(ua-ut)<0.002)n.ppu=[+ut.toFixed(5),now];else if(now-u[1]>3600000)n.ppu=[+ua.toFixed(5),now];}}catch(e){}
  /* a one-off repair (PP_FIX1): the anchor such an early save dropped goes back as it stood, once, while the city is held */
  try{if(me===PP_FIX1.u&&!n.ppx1&&wrHeard()&&!(n.ppa&&n.ppa[PP_FIX1.c])){const ct=cityState(T).byCell.get(PP_FIX1.c);if(ct&&ct.hi===mi){n.ppa={...(n.ppa||{}),[PP_FIX1.c]:PP_FIX1.a.slice()};n.ppx1=1;out.push(`${ct.nm}’s people are back: a save made while the game was still loading had sent them away. Its blocks follow its people.`);}}}catch(e){}
  /* anchors that have closed their gap, or point at a city no longer held, go; judged only once the map knows the falls
     (wrHeard): before, a city taken in a nation's fall read as not held and its anchor went (Aquila, 4 Dec 2026) */
  try{if(n.ppa&&wrHeard()){const Z=ppPlaces(T),o={};for(const [c,a] of Object.entries(n.ppa)){if(now-a[1]<600000){o[c]=a;continue;}const ct=cityState(T).byCell.get(+c);const v=ct&&ct.hi===mi?Z.city.get(cpKey(ct)):null;if(!v)continue;if(Math.abs(v.p-v.tg)<0.02*Math.max(v.tg,0.01))continue;o[c]=a;}
    if(Object.keys(o).length)n.ppa=o;else delete n.ppa;}}catch(e){}
  /* renamed a city taken from another nation: its people take it badly */
  try{const oc=new Map(cityList(old||{}).map(c=>[c.id,cityLabel(old,c)]));for(const c of cityList(n)){const was=oc.get(c.id);if(was===undefined||was===cityLabel(n,c))continue;
    const ct=cityState(T).byCell.get(c.c);if(!ct||ct.hi!==mi)continue;const R=ppRootsOf(ct,T,now);if(!R||R.home)continue;n.prt={...(n.prt||{}),[c.c]:{...(R.E||{f:R.f,n0:was}),rn:now}};}}catch(e){}
  /* a city that will not be held: below PP_BREAK_AT, it counts the days */
  try{const br={...(n.pbr||{})};for(const ct of cityState(T).all){if(!ct.active||ct.hi!==mi)continue;const L=ppLoyalty(ct,T,now);const k=String(ct.c);
      if(L&&L.v<PP_BREAK_AT&&!(L.R.E&&L.R.E.ch>0)){if(!br[k])br[k]=now;else if(now-br[k]>=PP_BREAK_MS&&!(now-(PP_BRK_TRY.get(ct.c)||0)<600000)){PP_BRK_TRY.set(ct.c,now);setTimeout(()=>ppBreakAway(ct.c,'break'),300);}}else delete br[k];}
    if(Object.keys(br).length)n.pbr=br;else delete n.pbr;}catch(e){}
  return out;
});
/* the people's figure folded in as soon as the world says so, not at the next save */
function ppSync(){
  if(!S.nation||OBS||PV||S.mode!=='world'||!WR.ready||S.moving)return;
  let P=[];try{P=ppPendOf(myId(),S.nation);}catch(e){return;}if(!P.length)return;
  commit(clone(S.nation));
}
dormSift=(f=>function(){const k=f.apply(this,arguments);try{if(S.mode==='world')setTimeout(ppSync,50);}catch(e){}return k;})(dormSift);

/* ── captured cities: what each fate does to their people ── */
applyEffects=(f=>function(n,e){
  if(!(e&&n&&!n.npc&&CC_NOW&&CC_NOW.C&&('ccc' in e||'ccr' in e||'ccs' in e)))return f.apply(this,arguments);
  const C=CC_NOW.C,how=e.ccr?'raze':e.ccs?'sack':e.ccc==='new'?'new':e.ccc?'keep':'';let p=0,T=null;
  try{T=territory();p=ppHex(T,C.c);}catch(err){}
  const r=f.apply(this,arguments);
  try{const now=Date.now(),send=(q,k)=>{q=ppN(q);if(!(q>0))return;const cut=ppLose(n,q,now);if(cut>0)ppxAdd(n,{to:C.fid,p:ppN(cut),t:now,k,c:C.c});};
    const P=Math.max(0.1,+n.pop||0.1),E0=n.prt&&n.prt[C.c]||{f:C.fid,fn:C.fn,n0:C.nm,fb:1,ft:now};
    if(how==='raze'&&p>0){const cut=ppLose(n,p,now);const q=ppN(cut*0.6);if(q>0)ppxAdd(n,{to:C.fid,p:q,t:now,k:'raze',c:C.c});if(n.prt){const o={...n.prt};delete o[C.c];n.prt=o;}if(n.ppa){const o={...n.ppa};delete o[C.c];n.ppa=o;}}
    else if(how==='sack'&&p>0){send(p*0.25,'sack');if(!C.fl){n.ppa={...(n.ppa||{}),[C.c]:[ppN(p*0.75),now,ppN(P)]};n.prt={...(n.prt||{}),[C.c]:{...E0,sk:now}};}}
    else if(how==='new'&&p>0){send(p*0.5,'road');n.ppa={...(n.ppa||{}),[C.c]:[ppN(p*0.5),now,ppN(P)]};n.prt={...(n.prt||{}),[C.c]:{...E0,fb:0.4,ft:now,rn:now}};}
    else if(how==='keep')n.prt={...(n.prt||{}),[C.c]:E0};
  }catch(err){console.warn('captured city people',err);}
  return r;
})(applyEffects);

/* ── a city goes its own way: a free city ── */
async function ppBreakAway(c,why){
  if(!S.nation||!S.db||OBS||PV||S.mode!=='world'||FC.busy)return false;
  let T,ct;try{T=territory();ct=cityState(T).byCell.get(c);}catch(e){return false;}const mi=T.byId[myId()];if(!ct||ct.hi!==mi||ct.cap)return false;
  const p=ppHex(T,c),O=ppOrigin(ct,T);FC.busy='free';
  let r=null;try{const api=await window.claude.use('referee');r=api&&api.fc?await api.fc({k:'free',c,nm:ct.nm,n0:O.n0,f:O.f,fn:O.fn,pp:ppN(p)}):null;}catch(e){r=null;}
  FC.busy='';if(!r||!r.ok||!S.nation)return false;
  if(r.doc&&r.id)fcPut(r.id,r.doc);
  const n=clone(S.nation),now=Date.now();ppLose(n,p,now);
  if(Array.isArray(n.cities))n.cities=n.cities.filter(x=>x.c!==c);
  for(const k of ['prt','ppa','pbr'])if(n[k]&&n[k][c]!==undefined){const o={...n[k]};delete o[c];n[k]=o;}
  n.log=(Array.isArray(n.log)?n.log:[]);n.log.unshift({t:now,k:why==='let'?'pplet':'ppbreak',a:ct.nm,c});n.log=n.log.slice(0,60);
  commit(n);toast(why==='let'?`${ct.nm} is a free city now, with your blessing.`:`${ct.nm} has broken away: it is a free city now, and its ${cpFmt(p)} people with it.`);
  return true;
}
logLine=(f=>function(l,n){
  if(l&&l.k==='ppbreak')return `${l.a||'A city'} broke away from ${n&&n.name||'the nation'} and is a free city.`;
  if(l&&l.k==='pplet')return `${n&&n.name||'The nation'} let ${l.a||'a city'} go: it is a free city.`;
  if(l&&l.k==='ppjoin')return `${l.a||'A free city'} joined ${n&&n.name||'the nation'}${l.fx?' '+l.fx:''}.`;
  if(l&&l.k==='ppheld')return `The people of ${l.a||'a settlement'}, on land ${n&&n.name||'the nation'} had won, were counted among its own.`;
  if(l&&l.k==='ppsettle')return `${n&&n.name||'The nation'} settled ${l.a||'a settlement'} and took in its people.`;
  return f.apply(this,arguments);
})(logLine);
Object.assign(ST_LOG,{ppbreak:['war','{a} broke away as a free city'],pplet:['war','Let {a} go as a free city'],ppjoin:['land','{a} joined the nation'],ppsettle:['land','Settled {a}'],ppheld:['land','{a} counted in']});

/* ── free cities and settlements (functions/free-cities.js) ── */
const FC={docs:new Map(),rev:0,reg:'',unsub:null,ready:false,busy:'',msg:'',free:new Set(),sig:''};
const FC_COURT=10,FC_COURT_MS=20*3600000,FC_BUY=40,FC_VOTE=60,FC_VOTE_MS=3*DAY,FC_RISE_MS=7*DAY,FC_TRADE_MS=20*3600000,FC_HARSH_MS=30*DAY;
function fcNorm(id,d){
  if(!d||!Number.isInteger(d.c)||d.c<0||typeof d.reg!=='string')return null;
  const st=['free','settle','settled','annexed'].includes(d.st)?d.st:'free',o={};for(const k of ['gw','gt','rf'])if(d[k]&&typeof d[k]==='object')for(const [u,v] of Object.entries(d[k]))if(ppIdOk(u)&&Number.isFinite(+v))(o[k]=o[k]||{})[u]=+v;
  return {id,reg:d.reg,c:d.c,nm:String(d.nm||'A free city').slice(0,30),n0:String(d.n0||d.nm||'').slice(0,30),f:ppIdOk(d.f)?d.f:'',fn:String(d.fn||'').slice(0,40),
    pop:Math.max(0,+d.pop||0),at:+d.at||0,t:+d.t||0,k:d.k==='left'?'left':'break',st,by:ppIdOk(d.by)?d.by:'',bt:+d.bt||0,hw:['buy','vote','storm'].includes(d.hw)?d.hw:'',...(Number.isFinite(d.tp)&&d.tp>=0?{tp:d.tp}:{}),...(d.rz===1?{rz:1}:{}),gw:o.gw||{},gt:o.gt||{},rf:o.rf||{},from:ppIdOk(d.from)?d.from:''};
}
function fcIndex(){const free=new Set();let h=FC.docs.size;for(const x of FC.docs.values()){if(x.st==='free')free.add(x.c);h=Math.imul(h^hash(x.c+':'+x.st+':'+x.by+':'+x.t),16777619);}FC.free=free;FC.sig='fc'+(h>>>0);}
function fcPut(id,d){const x=fcNorm(id,d);if(!x)return;FC.docs=new Map(FC.docs);FC.docs.set(id,x);fcIndex();FC.rev++;try{passForget();}catch(e){}}
function fcConnect(){
  if(typeof hmQuiet==='function'&&hmQuiet())return;
  if(!S.db||S.mode!=='world'&&!(OBS&&S.obsOn))return;
  const reg=REG.id;if(FC.reg===reg&&FC.unsub)return;
  if(FC.unsub)try{FC.unsub();}catch(e){}
  FC.reg=reg;FC.ready=false;
  try{FC.unsub=S.db.collection('freeCities').where('reg','==',reg).as('region.freecities').onSnapshot(qs=>{
    const m=new Map();for(const d of qs.docs){try{const x=fcNorm(d.id,d.data()||{});if(x)m.set(d.id,x);}catch(e){}}
    FC.docs=m;fcIndex();FC.rev++;FC.ready=true;
    try{passForget();if(S.view==='map')mapNews();else if(!alTyping())quietRender();}catch(e){}
    setTimeout(fcTick,2000);
  },e=>{FC.ready=true;});}catch(e){FC.ready=true;}
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{fcConnect();}catch(e){}return r;})(connect);
/* territory(): the hex of a free city is nobody's; an annexed city's is its new holder's until that nation's own record
   names the city (or someone took the hex since) */
function fcSig(){try{return FC.sig||'';}catch(e){return '';}}
function fcFreeAt(c){try{return FC.free.has(c);}catch(e){return false;}}
function fcApplyT(res){
  let docs;try{docs=FC.docs;}catch(e){return;}if(!docs||!docs.size)return;
  for(const x of docs.values()){
    const c=x.c;if(!(c>=0&&c<MAP.N)||res.isCap[c])continue;
    if(TERR_AT!=null&&x.t>TERR_AT)continue;
    if(x.st==='free'||(x.st==='annexed'&&TERR_AT!=null&&x.bt>TERR_AT)){const o=res.owner[c];if(o>=0){res.owner[c]=-1;res.count[o]--;}continue;}
    if(x.st==='annexed'){const i=res.byId[x.by];if(i===undefined)continue;const o=res.owner[c];if(o===i)continue;
      if(res.tk&&res.tk[c]>x.bt)continue;
      if(o>=0)res.count[o]--;res.owner[c]=i;res.count[i]++;}
  }
}
/* a free city's people now: 1% more a day, half again at most (functions/free-cities.js fcPop) */
function fcPop(x,now){return ppN(x.pop*Math.min(1.5,1+0.01*Math.max(0,(now||Date.now())-x.at)/DAY));}
function fcAt(c){for(const x of FC.docs.values())if(x.c===c&&(x.st==='free'||x.st==='settle'))return x;return null;}
/* how near this nation's land comes to hex c */
function fcNear(T,c){const mi=T.byId[myId()];if(mi===undefined)return Infinity;let best=Infinity;for(let i=0;i<MAP.N;i++)if(T.owner[i]===mi){const d=hexDist(i,c);if(d<best)best=d;}return best;}
const fcHarshMe=n=>(Array.isArray(n&&n.log)?n.log:[]).some(l=>l&&(l.k==='czraze'||l.k==='cloot'||l.k==='tbstorm')&&Date.now()-(+l.t||0)<FC_HARSH_MS);
function fcPrice(x,now){const p=fcPop(x,now);return {goods:Math.min(1500,Math.round(60+40*p)),iron:Math.min(600,Math.round(20+10*p))};}
/* the free city's own product, from its hex: what it sells for goods */
function fcGood(c){let best='food',v=-1;for(const r of ['food','timber','iron','oil']){const y=(CELL_RES[r]&&CELL_RES[r][c])||0;if(y>v){v=y;best=r;}}return best;}
function fcPay(n,cost,now){const st=stockNow(n,now);for(const [r,v] of Object.entries(cost))if(num0(st[r])<v)return `You need ${v} ${r} (you have ${Math.floor(num0(st[r]))}).`;for(const [r,v] of Object.entries(cost))st[r]=num0(st[r])-v;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;return '';}
/* what a nation is told when a settlement's people are its own */
const fcSaid=(n,x,p)=>x.tp===undefined?`You settled ${x.nm}: its ${cpFmt(p)} people are yours, though they remember ${x.fn||'the nation that left them'}.`
  :p>0?`${x.fn||'Its old nation'} is gone, and ${x.nm} stands on land you won: ${cpFmt(p)} people there are yours now.`:'';
/* a city joins this nation: kept as a captured city would be, its people counted in. A settlement on land it had won (x.tp:
   the people who came with that conquest): the city it has there keeps its name and its past and grows by those who join */
const FCJ_KEEP=60,fcjKey=x=>x.c+'|'+x.bt;
function fcJoin(n,x,how,now){
  const p=fcPop(x,now),won=x.tp!==undefined;n.cities=(Array.isArray(n.cities)?n.cities:cityList(n)).slice();
  let was=won?x.tp:0,own=n.cities.some(c=>c.c===x.c);
  if(won)try{const T=territory(),ct=cityState(T).byCell.get(x.c);if(ct&&ct.hi===T.byId[myId()]){own=true;was=cpPop(ct,T);}}catch(e){}
  if(!own&&!cqFull(n))n.cities.push({id:'f'+now.toString(36),c:x.c,nm:x.nm,t:now,b:[],cq:(how==='settle'?'a settlement':x.k==='tribe'?'a lost tribe':'a free city'),cf:x.f||'free',cfi:''});
  ppRampAdd(n,p,now,how==='settle'?'s':'f',x.c,x.f||'');if(was+p>0)n.ppa={...(n.ppa||{}),[x.c]:[ppN(was+p),now,ppN(popNow(n,now)+ppRampLeft(n,now))]};
  if(won){if(x.bt)n.fcj=(Array.isArray(n.fcj)?n.fcj:[]).concat(fcjKey(x)).slice(-FCJ_KEEP);}
  if(!won||!own&&!(n.prt&&n.prt[x.c]))n.prt={...(n.prt||{}),[x.c]:{f:x.f||'free',fn:x.k==='tribe'?tribeTitle(x):x.fn||'a former nation',n0:x.n0||x.nm,h:x.from&&x.from!==myId()?[[x.from,nameOf(x.from),x.t]]:[],fb:how==='settle'||how==='storm'?1:x.f===myId()?0:0.6,ft:now,...(x.f===myId()?{hm:now}:{})}};
  n.log=Array.isArray(n.log)?n.log:[];n.log.unshift({t:now,k:won?'ppheld':how==='settle'?'ppsettle':how==='storm'?'tbstorm':'ppjoin',a:x.nm,c:x.c,fx:how==='vote'?(x.k==='tribe'?'by its elders’ word':'by a referendum'):how==='buy'?(x.k==='tribe'?'for gifts to its elders':'for a price'):''});n.log=n.log.slice(0,60);
  return p;
}
async function fcAsk(k,data){
  if(!S.db||FC.busy)return null;FC.busy=k;FC.msg='';try{updateMapPanel();}catch(e){}
  let r=null;try{const api=await window.claude.use('referee');r=api&&api.fc?await api.fc({k,...data}):null;}catch(e){r={ok:false,why:(e&&e.code)||'unavailable'};}
  FC.busy='';if(r&&r.doc&&(r.id||data.id))fcPut(r.id||data.id,r.doc);return r;
}
const FC_WHY={soon:'Not yet: try again later.',goodwill:'Not enough goodwill there yet.',harsh:'A nation that razed or sacked a city in the last month is not welcome.',held:'The referee does not see that land in your record yet. Save, and try again.',gone:'That city is no longer there.',free:'It is a free city already.',annexed:'It has joined another nation.',settled:'Someone has settled it already.',nation:'Found a nation first.',unavailable:'The referee could not be reached.'};
const fcWhy=r=>(r&&FC_WHY[r.why])||'The referee said no.';
async function fcAct(k,id){
  const x=FC.docs.get(id);if(!x||!S.nation)return;const now=Date.now();let T;try{T=territory();}catch(e){return;}
  if(k!=='claim'&&fcNear(T,x.c)>PP_NEAR){FC.msg=`Your land must come within ${PP_NEAR} hexes of ${x.nm}.`;updateMapPanel();return;}
  /* a city that joins counts as a captured one: say there is no room before anything is paid or put to the vote */
  if(k==='buy'||k==='vote'){const full=cqFull(S.nation);if(full){FC.msg=full;updateMapPanel();return;}}
  if(k==='trade'){const n=clone(S.nation),last=(n.fct||{})[id]||0;if(now-last<FC_TRADE_MS){FC.msg=`${x.nm} trades with you again in ${fmtDur(last+FC_TRADE_MS-now)}.`;updateMapPanel();return;}
    if(num0((x.gw||{})[myId()])<FC_COURT){FC.msg=`${x.nm} trades only with nations it knows: send envoys first.`;updateMapPanel();return;}
    const g=fcGood(x.c),why=fcPay(n,{goods:30},now);if(why){FC.msg=why;updateMapPanel();return;}
    const st=stockNow(n,now);st[g]=stockLimit(n,g,num0(st[g])+40);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;n.fct={...(n.fct||{}),[id]:now};
    commit(n);FC.msg=`${x.nm} sold you 40 ${g} for 30 goods.`;updateMapPanel();return;}
  if(k==='court'){const n=clone(S.nation),why=fcPay(n,{goods:30,food:20},now);if(why){FC.msg=why;updateMapPanel();return;}
    const r=await fcAsk('court',{id});if(!r||!r.ok){FC.msg=fcWhy(r);updateMapPanel();return;}
    const m=clone(S.nation);fcPay(m,{goods:30,food:20},Date.now());commit(m);FC.msg=`Your envoys were received in ${x.nm}. Goodwill: ${Math.round(num0((r.doc.gw||{})[myId()]))} of 100.`;updateMapPanel();return;}
  if(k==='buy'){const pr=fcPrice(x,now),n=clone(S.nation),why=fcPay(n,pr,now);if(why){FC.msg=why;updateMapPanel();return;}
    const r=await fcAsk('buy',{id});if(!r||!r.ok){FC.msg=fcWhy(r);updateMapPanel();return;}
    const m=clone(S.nation),t=Date.now();fcPay(m,pr,t);const p=fcJoin(m,{...x,...fcNorm(id,r.doc)},'buy',t);commit(m);toast(`${x.nm} has joined ${m.name}, and its ${cpFmt(p)} people with it.`);FC.msg='';updateMapPanel();redrawMaps();return;}
  if(k==='vote'){const r=await fcAsk('vote',{id});if(!r||!r.ok){FC.msg=fcWhy(r);updateMapPanel();return;}
    if(!r.win){FC.msg=`The people of ${x.nm} voted to stay free (${Math.round((1-(r.roll||0))*100)}% against). Your goodwill there fell, and a new vote may be held in three days.`;updateMapPanel();return;}
    const m=clone(S.nation),t=Date.now();const p=fcJoin(m,{...x,...fcNorm(id,r.doc)},'vote',t);commit(m);toast(`${x.nm} voted to join ${m.name}: its ${cpFmt(p)} people are yours.`);FC.msg='';updateMapPanel();redrawMaps();return;}
  if(k==='claim')return fcClaimNow(id);
}
async function fcClaimNow(id){
  const x=FC.docs.get(id);if(!x||x.st!=='settle'||!S.nation)return;
  const r=await fcAsk('claim',{id});if(!r||!r.ok){if(r&&r.why!=='held')FC.msg=fcWhy(r);return;}
  const m=clone(S.nation),t=Date.now();const y={...x,...fcNorm(id,r.doc)};
  if(y.rz){updateMapPanel();redrawMaps();return;}
  const p=fcJoin(m,y,'settle',t);commit(m);const s=fcSaid(m,y,p);if(s)toast(s);
}
/* A claim on a settlement's hex inherits it, once the referee sees the claim in this nation's record. So it is asked for
   when the save has landed, and again every minute while it is not given. Until 28 December 2026 it was asked once, a
   second and a half after the claim: when another save had just gone, the referee did not see the land yet, and the
   people never came (three of the ten settlements waiting that day stood on land a nation had claimed).
   What the referee gave while its answer was lost on the way (a settlement, or a free city bought, won in a vote or
   taken) is taken up from its record as well: this nation's, for a week, and not in the nation yet (its roots, n.prt).
   A settlement on land this nation holds by conquest is its own to ask for too (31 December 2026): a sleeper leaves every
   city its record still names, and those won from it since stood on their captor's land, which nobody can claim. Its city
   there may have had roots before, so what it took in is remembered by name (n.fcj). */
const FC_AGAIN=60e3,FC_LOST_MS=7*DAY,FC_LOST_WAIT=2*60e3,FC_ASKED=new Map();
function fcOwed(n,now){
  let T=null,mi;const me=myId(),mine=new Set((Array.isArray(n.claims)?n.claims:[]).map(e=>e&&e.c)),won=new Set((Array.isArray(n.conq)?n.conq:[]).map(e=>e&&!e.n?e.c:-1)),since=Math.max(+n.founded||0,+n.mvAt||0);
  const held=c=>{try{T=T||territory();mi=T.byId[me];return mi!==undefined&&T.owner[c]===mi;}catch(e){return false;}};
  for(const x of FC.docs.values()){
    if(x.st==='settle'){if((mine.has(x.c)||won.has(x.c))&&now-(FC_ASKED.get(x.id)||0)>=FC_AGAIN&&held(x.c))return x;}
    else if((x.st==='annexed'||x.st==='settled'&&!x.rz&&(mine.has(x.c)||x.tp!==undefined&&won.has(x.c)))&&x.by===me&&x.bt>since&&now-x.bt>FC_LOST_WAIT&&now-x.bt<FC_LOST_MS&&!(x.tp!==undefined?Array.isArray(n.fcj)&&n.fcj.includes(fcjKey(x)):n.prt&&n.prt[x.c])&&held(x.c))return x;}
  return null;
}
function fcOwedTick(){
  const n=S.nation,now=Date.now();
  if(!n||n.npc||OBS||PV||S.mode!=='world'||!S.db||tabPassive||S.moving||FC.busy||!FC.docs.size||!saveChecked||n._dirty||remoteDirty||remoteBusy||conflictPending)return;
  const x=fcOwed(n,now);if(!x)return;
  if(x.st==='settle'){FC_ASKED.set(x.id,now);fcClaimNow(x.id);return;}
  const m=clone(n),how=x.st==='settled'?'settle':x.hw||'vote';
  if(how==='buy'){const pr=fcPrice(x,x.bt),st=stockNow(m,now);for(const r in pr)pr[r]=Math.max(0,Math.min(pr[r],Math.floor(num0(st[r]))));fcPay(m,pr,now);}
  if(how==='storm')spendReady(m,x.bt);
  const p=fcJoin(m,x,how,now);commit(m);const s=x.tp===undefined?`${x.nm} is yours, and its ${cpFmt(p)} people with it.`:fcSaid(m,x,p);if(s)toast(s);updateMapPanel();redrawMaps();
}
setInterval(fcOwedTick,3000);
/* a settlement left a week rises as a free city: the first game to notice asks */
let fcTickAt=0;
async function fcTick(){
  const now=Date.now();if(!S.db||OBS||PV||S.mode!=='world'||now-fcTickAt<10*60000||FC.busy)return;fcTickAt=now;let T;try{T=territory();}catch(e){return;}
  for(const x of FC.docs.values())if(x.st==='settle'&&now-x.t>=FC_RISE_MS&&T.owner[x.c]<0){await fcAsk('rise',{id:x.id});break;}
}
/* a nation dissolved leaves its cities behind as settlements */
dissolve=(f=>async function(){
  try{if(S.mode==='world'&&S.db&&S.nation&&!OBS&&!PV&&!myFall()){const T=territory(),mi=T.byId[myId()];if(mi!==undefined){
    const cs=[];for(const ct of cityState(T).all)if(ct.active&&ct.hi===mi&&ct.fid===myId())cs.push({c:ct.c,nm:String(ct.nm||'').slice(0,30),p:ppN(cpPop(ct,T))});
    const share=cs.reduce((s,q)=>s+q.p,0),P=T.list[mi].pop||0;
    /* the countryside's people go with the cities they lived around */
    if(cs.length&&share>0&&P>share)for(const q of cs)q.p=ppN(q.p*P/share*0.6);
    if(cs.length){const api=await window.claude.use('referee');if(api&&api.fc)await Promise.race([api.fc({k:'leave',cs:cs.slice(0,12)}),new Promise(r=>setTimeout(r,4000))]);}}}}catch(e){}
  return f.apply(this,arguments);
})(dissolve);

/* on the map: free cities and settlements */
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  if(!FC.docs.size)return;const g=M.g,hw=M.s*HEX_W,col=M.col;
  for(const x of FC.docs.values()){
    if(x.st!=='free'&&x.st!=='settle'||x.k==='tribe')continue;const [px,py]=M.scr(x.c);if(M.off(px,py))continue;
    const r=clamp(3+hw*0.16,4,9);g.beginPath();g.arc(px,py,r,0,Math.PI*2);
    if(x.st==='free'){g.fillStyle=col.sheet;g.fill();g.lineWidth=2;g.strokeStyle=col.ink;g.stroke();g.beginPath();g.arc(px,py,r*0.45,0,Math.PI*2);g.fillStyle=col.stamp;g.fill();}
    else{g.setLineDash([2.5,2]);g.lineWidth=1.6;g.strokeStyle=col.ink;g.stroke();g.setLineDash([]);}
    if(hw>=9){g.font=`600 ${clamp(8.5+hw*0.05,9,11.5).toFixed(1)}px ${MAP_FONT}`;g.textAlign='center';g.textBaseline='alphabetic';mfxLabel(g,(x.st==='free'?(x.ti?x.ti+' ':'Free city of '):'')+x.nm,px,py+r+12,col,2.4);}
  }
}});
/* whose a settlement on a nation's land is, in words; '' on free land */
function fcHeir(T,x){
  const o=T?T.list[T.owner[x.c]]:null;if(!o)return '';const has=k=>(Array.isArray(o.n&&o.n[k])?o.n[k]:[]).some(e=>e&&!e.n&&e.c===x.c);
  if(!has('claims')&&!has('conq'))return `It stands on ${o.me?'your':`${esc(o.n.name)}’s`} land.`;
  return o.me?'You hold this land: they join you within a few minutes.':`${esc(o.n.name)} holds this land: they join it when it next plays.`;
}
MAP_PANEL.push(ctx=>{
  const c=ctx.cell;if(c==null||S.mode!=='world')return '';const x=fcAt(c);if(!x)return '';if(x.k==='tribe')return tribePanel(x,c);const now=Date.now(),me=myId(),p=fcPop(x,now);
  let T=null;try{T=territory();}catch(e){}const near=T?fcNear(T,c):Infinity,gw=Math.round(num0(x.gw[me]));
  const head=x.st==='settle'?`<p class="eyebrow">Settlement</p><h3 class="mp-h">${esc(x.nm)}</h3><p class="muted">${cpFmt(p)} people, left behind when ${esc(x.fn||'its nation')} ${x.sl?'fell silent for good':'was dissolved'}. ${fcHeir(T,x)||`Claim this hex and they are yours, with all they remember. Left unclaimed for a week, it rises as a free city${x.t+FC_RISE_MS>now?` (${fmtDate(x.t+FC_RISE_MS)})`:''}.`}</p>`
    :`<p class="eyebrow">Free city</p>${x.fl?`<div class="flag-frame fade-fcf">${flagSVG(x.fl,'Flag of the '+(x.ti?x.ti+' ':'')+x.nm)}</div>`:''}<h3 class="mp-h">${esc(x.ti?x.ti+' '+x.nm:x.nm)}</h3><p class="muted">${cpFmt(p)} people, a city of no nation${(x.k==='break'||x.k==='revolt')&&x.from?` since it ${x.k==='revolt'?'broke away from':'left'} ${esc(nameOf(x.from))}`:''}. Founded by ${esc(x.fn||'a former nation')}${x.n0&&x.n0!==x.nm?` as ${esc(x.n0)}`:''}.</p>`;
  if(x.st==='settle'||OBS||!S.nation)return `<div class="pp-fc">${head}</div>`;
  const pr=fcPrice(x,now),dis=k=>FC.busy||near>PP_NEAR?' disabled':'',tr=(S.nation.fct||{})[x.id]||0;
  const rows=[`<div><dt>Your goodwill</dt><dd>${gw} of 100</dd></div>`,`<div><dt>Nearest land of yours</dt><dd>${near===Infinity?'none':near+' hexes'}</dd></div>`];
  return `<div class="pp-fc">${head}<dl class="mp-dl">${rows.join('')}</dl>
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:8px">
      <button class="btn ghost sm" data-act="fc-court" data-id="${esc(x.id)}"${dis()}>Send envoys (30 goods, 20 food)</button>
      <button class="btn ghost sm" data-act="fc-trade" data-id="${esc(x.id)}"${dis()||gw<FC_COURT||now-tr<FC_TRADE_MS?' disabled':''}>Buy 40 ${fcGood(c)} for 30 goods</button>
      <button class="btn ghost sm" data-act="fc-buy" data-id="${esc(x.id)}"${dis()||gw<FC_BUY?' disabled':''}>Buy its allegiance (${pr.goods} goods, ${pr.iron} iron)</button>
      <button class="btn ghost sm" data-act="fc-vote" data-id="${esc(x.id)}"${dis()||gw<FC_VOTE?' disabled':''}>Hold a referendum</button></div>
    <p class="hint">${near>PP_NEAR?`Your land must come within ${PP_NEAR} hexes to deal with it. `:''}Envoys raise your goodwill by ${FC_COURT}, once a day. With ${FC_COURT} it trades with you, with ${FC_BUY} it can be bought, with ${FC_VOTE} its people may vote to join you. Nobody may take a free city by force${fcHarshMe(S.nation)?', and none will join a nation that razed or sacked a city this month':''}.</p>
    ${FC.msg?`<p class="hint" role="status">${esc(FC.msg)}</p>`:''}</div>`;
});
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='fc-court'||a==='fc-trade'||a==='fc-buy'||a==='fc-vote'){e.preventDefault();fcAct(a.slice(3),el.dataset.id);}
  if(a==='fc-storm'){e.preventDefault();tribeStorm(el.dataset.id);}
});

/* ── the lost tribes (the Southern Reaches, 4 Dec 2026; TRIBE_KINDS and tribeDraw with the sites): met, courted, joined
   or taken. A tribe the referee knows is a free city of its own kind (freeCities k 'tribe', functions/free-cities.js
   'meet' and 'storm'): the first expedition to find its village makes first contact, and from then on it receives envoys,
   trades, takes gifts and may ask its people to join, as a free city does. It can also be attacked: the odds are the
   army's against the tribe's warriors (tribeOdds), the referee rolls, and a village taken loses TRIBE_LOSS of its people;
   for a month after, no free city or tribe joins the nation that took it ('tbstorm' counts as harsh, fcHarsh). Until it
   joins a nation its village and the six hexes around it are nobody's to claim or grow onto, and no nation is founded
   within TRIBE_KEEP hexes of it. ── */
const TRIBE_STORM_MS=20*3600000,TRIBE_LOSS=0.35,TRIBE_WAR=3.5,TRIBE_KEEP=4;
let TRIBE_SI=null,TRB={k:null,a:null};
/* the sites that are tribes, by index */
function tribeSites(){if(!TRIBE_SI){const L=[];SITES.forEach((st,si)=>{if(st.tribe)L.push(si);});TRIBE_SI=L;}return TRIBE_SI;}
function tribeSiAt(c){for(const si of tribeSites())if(SITES[si].c===c)return si;return -1;}
/* the referee's record of the tribe at hex c (or of what stands there now), or null before first contact */
function tribeDoc(c){try{return FC.docs.get(REG.id+'_'+c)||null;}catch(e){return null;}}
/* a tribe nobody rules yet: not met, or met and still free */
function tribeOpen(c){const x=tribeDoc(c);return !x||(x.k==='tribe'&&x.st==='free');}
function tribeTitle(x){const si=tribeSiAt(x.c);return si>=0?siteDefault(si):'the '+x.nm;}
/* the hexes nobody may claim or grow onto: each open tribe's village and the six around it */
function tribeBlk(){
  let L;try{L=tribeSites();}catch(e){return null;}if(!L.length)return null;
  const k=fcSig();if(TRB.k===k)return TRB.a;
  const a=new Uint8Array(MAP.N);let any=false;
  for(const si of L){const c=SITES[si].c;if(!tribeOpen(c))continue;any=true;a[c]=1;for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j>=0)a[j]=1;}}
  TRB={k,a:any?a:null};return TRB.a;
}
function tribeHeld(c){const a=tribeBlk();return !!(a&&a[c]);}
/* why no nation may be founded at hex c: too near an open tribe's village, or '' */
function tribeKeepWhy(c){const si=tribeNear(c,TRIBE_KEEP);return si>=0?`That is too close to the village of ${siteDefault(si)}, a people no nation rules. Settle at least ${TRIBE_KEEP} hexes away.`:'';}
/* the first open tribe whose village lies within r−1 hexes of c, or −1 */
function tribeNear(c,r){let L;try{L=tribeSites();}catch(e){return -1;}for(const si of L){const t=SITES[si].c;if(hexDist(c,t)<r&&tribeOpen(t))return si;}return -1;}
/* an attack on the village: this nation's army, as far from its capital as the village is, against the tribe's warriors
   (TRIBE_WAR times the root of its people, its kind's def, the ground) */
function tribeOdds(n,T,x){
  const mi=T.byId[myId()];if(mi===undefined)return null;const me=T.list[mi],si=tribeSiAt(x.c),K=TRIBE_KINDS[si>=0?SITES[si].k:'']||{def:1};
  const att=armyPower(n)*attackMult(n)/(1+hexDist(me.cap,x.c)/30),def=TRIBE_WAR*Math.sqrt(Math.max(0.01,fcPop(x,Date.now())))*K.def*(TERR_DEF[MAP.T[x.c]]||1);
  return {att,def,p:clamp(att/(att+def),0.05,0.95)};
}
/* the village on the map, once found: a ring in the stamp's colour round its kind's glyph */
function tribeMark(g,x,y,z,col,k){
  const big=z>=11,r=big?9.5:6.8;g.save();g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col.sheet;g.fill();g.lineWidth=2.2;g.strokeStyle=col.stamp;g.stroke();
  if(big){g.translate(x,y);g.scale(0.52,0.52);g.translate(-12,-12);g.lineWidth=2.8;g.lineCap='round';g.lineJoin='round';g.strokeStyle=col.stamp;g.stroke(xpPath(k));}
  else{g.beginPath();g.arc(x,y,2.4,0,Math.PI*2);g.fillStyle=col.stamp;g.fill();}
  g.restore();
}
/* the referee's records keep a tribe's kind and who met it, and when each nation last attacked it */
fcNorm=(f=>function(id,d){
  const x=f.apply(this,arguments);if(!x||!d||d.k!=='tribe')return x;
  x.k='tribe';x.mt=ppIdOk(d.mt)?d.mt:'';const sk={};if(d.sk&&typeof d.sk==='object')for(const [u,v] of Object.entries(d.sk))if(ppIdOk(u)&&Number.isFinite(+v))sk[u]=+v;x.sk=sk;
  return x;
})(fcNorm);
function tribePanel(x,c){
  const now=Date.now(),me=myId(),p=fcPop(x,now),si=tribeSiAt(c),K=si>=0?TRIBE_KINDS[SITES[si].k]:null,nm=tribeTitle(x);
  const head=`<p class="eyebrow">Lost tribe${K?' · '+esc(K.n):''}</p><h3 class="mp-h">${esc(cap1(nm))}</h3><p class="muted">${K?esc(cap1(K.d))+'. ':''}${cpFmt(p)} people, ruled by no nation.${x.mt?` First met by ${esc(nameOf(x.mt))} on ${fmtDate(x.t)}.`:''}</p>`;
  if(OBS||!S.nation)return `<div class="pp-fc">${head}</div>`;
  let T=null;try{T=territory();}catch(e){}
  const near=T?fcNear(T,c):Infinity,gw=Math.round(num0(x.gw[me])),pr=fcPrice(x,now),tr=(S.nation.fct||{})[x.id]||0,sk=num0((x.sk||{})[me]),od=T?tribeOdds(S.nation,T,x):null,rd=readiness(S.nation,now).r;
  const far=!!FC.busy||near>PP_NEAR,dis=b=>far||b?' disabled':'',wait=sk+TRIBE_STORM_MS-now;
  const rows=[`<div><dt>Your goodwill</dt><dd>${gw} of 100</dd></div>`,`<div><dt>Nearest land of yours</dt><dd>${near===Infinity?'none':near+' hexes'}</dd></div>`];
  if(od)rows.push(`<div><dt>An attack</dt><dd>${Math.round(od.p*100)}% to take it</dd></div>`);
  return `<div class="pp-fc">${head}<dl class="mp-dl">${rows.join('')}</dl>
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:8px">
      <button class="btn ghost sm" data-act="fc-court" data-id="${esc(x.id)}"${dis()}>Send envoys (30 goods, 20 food)</button>
      <button class="btn ghost sm" data-act="fc-trade" data-id="${esc(x.id)}"${dis(gw<FC_COURT||now-tr<FC_TRADE_MS)}>Buy 40 ${fcGood(c)} for 30 goods</button>
      <button class="btn ghost sm" data-act="fc-buy" data-id="${esc(x.id)}"${dis(gw<FC_BUY)}>Gifts for its elders (${pr.goods} goods, ${pr.iron} iron)</button>
      <button class="btn ghost sm" data-act="fc-vote" data-id="${esc(x.id)}"${dis(gw<FC_VOTE)}>Ask its people to join you</button>
      <button class="btn ghost sm" data-act="fc-storm" data-id="${esc(x.id)}"${dis(rd<1||wait>0||!od)}>Attack the village</button></div>
    <p class="hint">${near>PP_NEAR?`Your land must come within ${PP_NEAR} hexes to deal with it. `:''}Envoys raise your goodwill by ${FC_COURT}, once a day. With ${FC_COURT} it trades with you, with ${FC_BUY} its elders take gifts and join you, with ${FC_VOTE} its people may vote to join. An attack takes one readiness: lost, it costs all your goodwill there; won, a third of its people flee, and for a month no free city or tribe will join you${wait>0?`. Your army may attack again in ${fmtDur(wait)}`:rd<1?'. Your army is not ready':''}${fcHarshMe(S.nation)?'. None will join a nation that razed, sacked or took by force this month':''}.</p>
    ${FC.msg?`<p class="hint" role="status">${esc(FC.msg)}</p>`:''}</div>`;
}
async function tribeStorm(id){
  const x=FC.docs.get(id);if(!x||x.k!=='tribe'||x.st!=='free'||!S.nation||FC.busy)return;const now=Date.now(),nm=tribeTitle(x),say=m=>{FC.msg=m;updateMapPanel();};let T;try{T=territory();}catch(e){return;}
  if(iAmHidden())return say(HID_WAR);
  if(fcNear(T,x.c)>PP_NEAR)return say(`Your land must come within ${PP_NEAR} hexes of ${nm}.`);
  {const full=cqFull(S.nation);if(full)return say(full);}
  if(readiness(S.nation,now).r<1)return say('Your army is not ready. It returns as usual.');
  const w=num0((x.sk||{})[myId()])+TRIBE_STORM_MS-now;if(w>0)return say(`Your army may attack ${nm} again in ${fmtDur(w)}.`);
  const od=tribeOdds(S.nation,T,x);if(!od)return;
  const r=await fcAsk('storm',{id,p:od.p});if(!r||!r.ok)return say(fcWhy(r));
  const m=clone(S.nation),t=Date.now();spendReady(m,t);
  if(!r.win){m.log=Array.isArray(m.log)?m.log:[];m.log.unshift({t,k:'tbfail',a:x.nm,c:x.c});m.log=m.log.slice(0,60);commit(m);
    return say(`The warriors of ${nm} drove your army off. They will not forget it: your goodwill there is gone, and your army may try again in ${fmtDur(TRIBE_STORM_MS)}.`);}
  const p=fcJoin(m,{...x,...fcNorm(id,r.doc)},'storm',t);commit(m);toast(`Your army has taken the village of ${nm}: ${cpFmt(p)} people are yours, and the rest have fled.`);FC.msg='';updateMapPanel();redrawMaps();
}
logLine=(f=>function(l,n){
  if(l&&l.k==='tbstorm')return `${n&&n.name||'The nation'} took the village of ${l.a||'a lost tribe'} by force.`;
  if(l&&l.k==='tbfail')return `${n&&n.name||'The nation'} attacked the village of ${l.a||'a lost tribe'} and was driven off.`;
  if(l&&l.k==='tbmeet')return `Explorers from ${n&&n.name||'the nation'} made first contact with ${l.a||'a lost tribe'}.`;
  return f.apply(this,arguments);
})(logLine);
Object.assign(ST_LOG,{tbstorm:['war','Took {a} by force'],tbfail:['war','Driven off by {a}'],tbmeet:['land','First contact with {a}']});
/* first contact: the expedition that finds a tribe tells the referee, which keeps the tribe from then on */
resolveExp=(f=>function(n,e,now){
  const rep=f.apply(this,arguments);const st=SITES[e&&e.s];
  if(st&&st.tribe&&(rep.o==='found'||rep.o==='great')&&tribeOpen(st.c)){
    const x=tribeDoc(st.c);
    if(!x&&rep.first){rep.notes.push(`First contact: ${siteDefault(e.s)} have never met another people. They will receive envoys from any nation whose land comes within ${PP_NEAR} hexes of their village.`);
      n.log=Array.isArray(n.log)?n.log:[];n.log.unshift({t:now,k:'tbmeet',a:siteDefault(e.s),c:st.c});n.log=n.log.slice(0,60);rep.tb=st.c;}
    else rep.notes.push(`${cap1(siteDefault(e.s))} were glad to see your explorers again.`);
  }
  return rep;
})(resolveExp);
hearReport=(f=>function(){const r=f.apply(this,arguments);try{const rep=S.expShow;if(rep&&rep.tb>=0&&!tribeDoc(rep.tb)&&S.mode==='world')setTimeout(()=>tribeMeet(rep.tb),1200);}catch(e){}return r;})(hearReport);
async function tribeMeet(c){if(!S.db||OBS||PV||tribeDoc(c))return;await fcAsk('meet',{c});try{redrawMaps();updateMapPanel();}catch(e){}}
/* a tribe found whose meeting the referee never heard of (the first game closed too soon): the next game to notice asks */
fcTick=(f=>async function(){
  const r=await f.apply(this,arguments);
  try{if(S.db&&!OBS&&!PV&&S.mode==='world'&&FC.ready&&!FC.busy){const R=discoveries();for(const si of tribeSites())if(R.has(si)&&!tribeDoc(SITES[si].c)){await tribeMeet(SITES[si].c);break;}}}catch(e){}
  return r;
})(fcTick);
/* the first edict of each kind of tribe (first contact, as a first find of a site brings its own) */
const TB_ISSUES=[
{id:'tb-reed',c:'culture',site:'reed',t:'The Floating Villages',q:'Our explorers found {SITE} by following a village. It was floating: they live on islands of woven reed and move them with the floods. Their elders were not surprised to see strangers, only that it had taken us so long.',o:[
 {t:'“Our dykes fail every spring and their islands simply rise with the water,” says hydrologist Dr. Imke Baptiste. “Send engineers to learn the weave before the next flood teaches us the hard way.”',e:{sci:3,env:2,edu:1},fx:'engineers from {N} spend every flood season with {SITE}, learning to build a house that floats'},
 {t:'“A floating village is a postcard nobody has printed yet,” says tour operator Lorcan Mbeki. “Boat trips, weaving lessons, a festival on the water. They will be famous by the summer.”',e:{tour:4,wealth:2,culture:-1},fx:'pleasure boats from {N} drift past the reed islands of {SITE} every afternoon, and the islanders charge for photographs'},
 {t:'“They have managed perfectly well without us for centuries,” says anthropologist Professor Ines Kowalczyk. “One envoy, by canoe, and only when invited.”',e:{culture:3,happy:1,wealth:-1},fx:'{N} sends a single envoy to {SITE} each year, by canoe, and only when invited'}]},
{id:'tb-horse',c:'world',site:'horse',t:'Counted in Horses',q:'The clans of {SITE} received our expedition with a feast, a horse race and a long argument about whose horses were faster. They count their wealth in horses, and by that count {N} is a very poor nation indeed.',o:[
 {t:'“Then let us be richer,” says Agriculture Minister Bertrand Oyelaran. “Buy their mares, breed them in our own valleys, and the next time they count, they will count us.”',e:{wealth:-2,happy:2,mil:2},fx:'the stud farms of {N} breed the horses of {SITE}, and the cavalry has never looked better'},
 {t:'“Race them,” says sports promoter Delphine Achterberg. “Once a year, across the steppe, their best riders against ours. We will lose for a decade and love every minute.”',e:{tour:3,happy:3,weird:1},fx:'every summer the riders of {N} race {SITE} across the steppe, and lose with good grace'},
 {t:'“Their herds graze land we may want to farm one day,” says land surveyor Matthias Oduro. “Draw the line now, politely, before anyone has a reason to argue about it.”',e:{wealth:2,culture:-2,equal:-1},fx:'surveyors from {N} have drawn a line across the grassland of {SITE}, which the horses ignore'}]},
{id:'tb-cliff',c:'culture',site:'cliff',t:'The Ladders Come Up',q:'Our explorers reached the cliff of {SITE} at dusk, just in time to watch every ladder in the village being pulled up for the night. They slept at the bottom, and in the morning a basket came down on a rope with breakfast and a note asking what we wanted.',o:[
 {t:'“Ask to come up, and wait to be asked,” says diplomat Henrike Szabo. “A people who pull up their ladders every night have had visitors before. Let us be the first ones they are glad of.”',e:{culture:2,safety:1,happy:1},fx:'{N} keeps an envoy at the foot of the cliff of {SITE}, who goes up whenever the ladder comes down'},
 {t:'“Houses cut into living rock that have stood for a thousand years,” says architect Professor Oluwaseun Lindqvist. “Our schools should be studying them, from the bottom if need be.”',e:{sci:2,edu:2,culture:1},fx:'architecture students from {N} sketch the rock houses of {SITE} from the bottom of the cliff'},
 {t:'“Build them a lift,” says engineer Gustavo Halvorsen. “Steel, glass, a little bell. Nobody should have to climb a ladder to go home.”',e:{wealth:1,weird:3,culture:-2},fx:'a lift built by {N} now runs up the cliff of {SITE}; the villagers use it for goats and keep the ladders for themselves'}]},
{id:'tb-forest',c:'nature',site:'forest',t:'The Trees We Felled',q:'{N} has met {SITE}, who have lived in the deep forest longer than anyone remembers and have never felled a tree they did not need. Our expedition felled four to make camp. Their elders have asked, politely, what all four were for.',o:[
 {t:'“Apologise, and plant a thousand for every one,” says forester Aino Mbatha. “It is the only answer they will understand, and the right one.”',e:{env:4,happy:1,wealth:-2},fx:'{N} planted four thousand saplings at the edge of the forest of {SITE}, one for every question the elders asked'},
 {t:'“Every plant they use is a medicine we have not named,” says pharmacologist Dr. Tomasz Okafor. “Let our botanists learn from them, and share whatever we make of it.”',e:{health:3,sci:2,culture:-1},fx:'botanists from {N} are cataloguing the forest medicines of {SITE}, with the elders checking their spelling'},
 {t:'“The forest is big enough for all of us,” says timber merchant Clement Varga. “A few clearings at the edge. They will hardly notice.”',e:{wealth:4,env:-4,culture:-1},fx:'timber from the edge of the forest of {SITE} is on sale in {N}, and the elders have stopped asking questions'}]},
{id:'tb-salt',c:'econ',site:'salt',t:'Every Well by Name',q:'The caravans of {SITE} carry salt across the dry country and know every well in it by name. Our expedition found them by finding a well, which turned out to be theirs. They let us drink, and then they sent us the bill.',o:[
 {t:'“Pay the bill, and open a market,” says Trade Minister Ottilie Nakamura. “People who cross a desert on time with salt to sell are people we want to do business with.”',e:{wealth:3,culture:1},fx:'salt from the caravans of {SITE} is sold in the markets of {N}, and the water bill was paid in full'},
 {t:'“Map the wells,” says geologist Dr. Rasmus Achebe. “All of them. Whoever knows where the water is knows who can cross the country.”',e:{sci:2,edu:1,culture:-2},fx:'every well of {SITE} is on the maps of {N} now, and the caravans have quietly started using new ones'},
 {t:'“Go with them,” says travel writer Beatrix Osei. “One crossing, one caravan, one writer. The book will sell itself.”',e:{tour:3,culture:2,happy:1},fx:'a writer from {N} crossed the dry country with the caravans of {SITE} and came back with a bestseller and a camel'}]},
{id:'tb-fisher',c:'world',site:'fisher',t:'A Thousand Years Without Strangers',q:'For a thousand years {SITE} fished the same reefs without once meeting a stranger. Then our expedition ran aground on one of them. The fishers towed the boat off, mended the hull and asked, very kindly, whether there were many more of us.',o:[
 {t:'“A thousand years without strangers is a thousand years without our coughs and colds,” says epidemiologist Dr. Sabine Mwangi. “Nobody lands without a week in quarantine and a vaccine.”',e:{health:2,safety:2,happy:-1},fx:'every visitor from {N} to {SITE} spends a week in quarantine on a sandbank first, and the fishers bring them dinner'},
 {t:'“Their reefs are the richest we have ever seen,” says fleet owner Cornelius Abara. “Room for a few of our trawlers, surely, and a cannery on the beach.”',e:{wealth:4,env:-3,culture:-1},fx:'trawlers from {N} work the reefs of {SITE}, and the cannery on the beach runs day and night'},
 {t:'“Leave them their reefs,” says marine biologist Dr. Fenna Okonkwo. “Close the waters to our boats, and let them decide when they want visitors.”',e:{env:3,culture:2,wealth:-1},fx:'the reefs of {SITE} are closed to every boat from {N}, by law and by sandbank'}]}
];
/* the lost tribes' labels in French */
for(const [k,v] of Object.entries({'Lost tribe':'Tribu perdue','A lost tribe':'Une tribu perdue','Reed folk':'Peuple des roseaux','Horse clans':'Clans cavaliers',
  'Cliff dwellers':'Peuple des falaises','Forest people':'Peuple de la forêt','Salt nomads':'Nomades du sel','Island fishers':'Pêcheurs des îles',
  'Your goodwill':'Votre bienveillance','Nearest land of yours':'Votre terre la plus proche','An attack':'Une attaque','Attack the village':'Attaquer le village',
  'Ask its people to join you':'Demander à son peuple de vous rejoindre','Send envoys (30 goods, 20 food)':'Envoyer des émissaires (30 biens, 20 nourriture)',
  'Your army is not ready. It returns as usual.':'Votre armée n’est pas prête. Elle se reconstitue comme d’habitude.'}))if(!(k in FR_UI))FR_UI[k]=v;
/* ── edicts about places (idea 22): after every edict before them, so no number moves ── */
/* the city an edict about places is about: {c, nm, from (the nation its people came from)} or null */
function ppPick(id,n){
  if(!n||S.mode!=='world')return null;let T;try{T=territory();}catch(e){return null;}const mi=T.byId[myId()];if(mi===undefined)return null;const now=Date.now(),CS=cityState(T);
  const mine=CS.all.filter(ct=>ct.active&&ct.hi===mi),pick=(L,k)=>{let b=null,bv=-Infinity;for(const q of L){const v=k(q);if(v!=null&&v>bv){bv=v;b=q;}}return b;},C=ct=>ct?{c:ct.c,nm:ct.nm,from:ppOrigin(ct,T).fn}:null;
  if(id==='pp-unrest'){return C(pick(mine,ct=>{const L=ppLoyalty(ct,T,now);return L&&!L.R.home?100-L.v:null;}));}
  if(id==='pp-expel'){return C(pick(mine,ct=>{const R=ppRootsOf(ct,T,now);return R&&!R.home&&R.foreign>=0.3?R.foreign:null;}));}
  if(id==='pp-home'){return C(pick(mine,ct=>{const R=ppRootsOf(ct,T,now);return R&&R.home&&R.E&&R.E.hm>0?R.E.hm:null;}));}
  if(id==='pp-frontier'){const Z=ppPlaces(T);return C(pick(mine.filter(ct=>!ct.cap),ct=>{const v=Z.city.get(cpKey(ct));return v&&v.room>0?1-v.p/v.room:null;}));}
  if(id==='pp-census'){return C(pick(mine,ct=>cpPop(ct,T)));}
  if(id==='pp-diaspora'){const L=ppLostOf(myId(),T).list;return L.length?{c:L[0].ct.c,nm:L[0].ct.nm,from:L[0].by.n.name}:null;}
  return null;
}
let PP_NOW=null;
const PP_ISSUES=[
{id:'pp-unrest',c:'world',t:'Unrest in {PCITY}',q:'The people of {PCITY} have not forgotten that they were a city of {PFROM}. There are slogans on the town hall, a strike at the docks and a petition with more signatures than the city has adults. The prefect writes that if nothing is done the city will simply stop obeying us.',o:[
 {t:'“Give them a charter,” says Interior Minister {INT}. “Their own council, their own taxes. A tenth of what they make stays in the city, and the city stays with us.”',e:{civil:1,pol:1,ppCharter:1},fx:'{PCITY} was given a charter of its own, and its council met for the first time'},
 {t:'“Soldiers on every corner,” says Defence Minister {DEF}. “Order first. Hearts later, if at all.”',e:{mil:1,civil:-2,safety:1,ppCrack:1},fx:'troops patrol the streets of {PCITY}, and the slogans have been painted over'},
 {t:'“A garrison, and grain for the market,” says Welfare Minister {HEA}. “Fed and guarded people do not riot.”',e:{happy:-1,dmst:{food:-25,iron:-15},ppGarrison:1},fx:'a garrison and a grain convoy arrived in {PCITY}, and the market reopened'},
 {t:'“Let them go,” says Foreign Minister {FOR}. “A city that will not be ours can be its own. Better a friendly neighbour than a sullen province.”',e:{happy:1,pol:1,ppFree:1},fx:'{PCITY} was let go, and is a free city now'}]},
{id:'pp-home',c:'world',t:'{PCITY} Comes Home',q:'{PCITY} is a city of {N} again. The old flag is back over the town hall, though someone has to find out who kept it hidden in an attic all this time, and why it smells of onions.',o:[
 {t:'“A parade from the station to the square,” says the {L}. “Every street, every band, every veteran who can still walk.”',e:{happy:2,culture:1,econ:-1,ppHome:'parade'},fx:'{PCITY} welcomed {N} home with a parade, and the flag that smelled of onions led it'},
 {t:'“Rebuild what the war broke,” says Finance Minister {FIN}. “Houses first. People will come back to a city with roofs.”',e:{econ:-1,dmst:{goods:-30,timber:-30},ppHome:'rebuild'},fx:'{PCITY} is rebuilding, and families who fled the war are coming back'},
 {t:'“Quietly,” says Interior Minister {INT}. “Some of its people were happy under the other flag. No need to rub it in.”',e:{pol:1,civil:1,ppHome:'quiet'},fx:'{PCITY} came home quietly, and nobody was made to feel unwelcome'}]},
{id:'pp-expel',c:'world',t:'The Foreign-Born of {PCITY}',q:'Half the people of {PCITY} were born under {PFROM}, and the other half have started to mind. The prefect asks for a policy before the arguments at the bakery turn into something worse.',o:[
 {t:'“Put them on trains to {PFROM},” says the {L}. “It is their country. Let them go and live in it.”',e:{civil:-3,happy:-1,mil:1,ppExpel:1},fx:'trains left {PCITY} for {PFROM}, full of people who had lived there all their lives'},
 {t:'“Schools, language classes and a citizenship oath,” says Health and Education Minister {HEA}. “In a generation nobody will remember where their grandparents were born.”',e:{edu:1,civil:1,econ:-1,ppIntegrate:1},fx:'evening classes in {PCITY} are full, and the first citizens of {N} born under {PFROM} have taken the oath'},
 {t:'“Leave them be,” says Culture Minister {CUL}. “A city of two peoples has two cuisines. That is not a problem, that is a restaurant guide.”',e:{culture:1,civil:1},fx:'{PCITY} has become famous for its two cuisines'}]},
{id:'pp-frontier',c:'gov',t:'Settlers for {PCITY}',q:'{PCITY} has room for more people than live there. The Ministry of the Interior suggests encouraging families from {CAP}, where the waiting list for a flat is now longer than the list of flats.',o:[
 {t:'“Offer them land and a year without taxes,” says Finance Minister {FIN}. “People will go anywhere for a year without taxes.”',e:{econ:-1,happy:1,dmst:{goods:-40},ppResettle:0.08},fx:'families from {CAP} took up the offer of land in {PCITY}'},
 {t:'“Move the civil service there,” says Interior Minister {INT}. “Where the offices go, the people follow.”',e:{pol:-1,civil:-1,ppResettle:0.05},fx:'two ministries moved from {CAP} to {PCITY}, and their staff went with them, grumbling'},
 {t:'“People live where they like,” says the {L}. “We are not a removals company.”',e:{civil:1},fx:'nobody was asked to move to {PCITY}'}]},
{id:'pp-diaspora',c:'world',t:'Our People in {PCITY}',q:'{PCITY} was a city of {N}, and many of its people still think of themselves as ours, whatever flag {PFROM} flies over the town hall. Their associations have written to ask what their old country means to do for them.',o:[
 {t:'“Tell them we are coming back for them,” says Defence Minister {DEF}. “And tell {PFROM} the same.”',e:{mil:2,pol:-1,happy:1},fx:'{N} has promised the people of {PCITY} that it will come back for them'},
 {t:'“Fund a cultural centre in the old square,” says Culture Minister {CUL}. “Songs, books and a library card. Patience is cheaper than war.”',e:{culture:2,econ:-1,dmst:{goods:-25}},fx:'a cultural centre of {N} opened in {PCITY}, and its library is always full'},
 {t:'“They live in {PFROM} now,” says Foreign Minister {FOR}. “Let them get on with it.”',e:{pol:1,happy:-1},fx:'{N} told the people of {PCITY} that their future lies with {PFROM}'}]},
{id:'pp-census',c:'gov',t:'The Great Census',q:'The statistics office wants to count every person in {N}, street by street, village by village. It believes {PCITY} is the largest city, but admits it has never actually checked.',o:[
 {t:'“Count everyone,” says Interior Minister {INT}. “You cannot govern what you have not counted.”',e:{sci:1,edu:1,econ:-1},fx:'the great census of {N} counted every person, and {PCITY} was indeed the largest city'},
 {t:'“Count the cities, estimate the countryside,” says Finance Minister {FIN}. “Nobody in the hills fills in forms anyway.”',e:{econ:1,civil:-1},fx:'the census of {N} counted its cities and guessed the rest'},
 {t:'“Ask everyone to count themselves and post the result,” says the {L}.',e:{weird:2,happy:1},fx:'{N}’s census arrived by post, and claims eleven people named after the {L}'}]}];
const PP_SET=new Set(PP_ISSUES.map(i=>i.id));
for(const is of PP_ISSUES){ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;
  if(is.id==='pp-unrest'||is.id==='pp-home')is.fo=1;
  else{is.nr=true;is.req=n=>{try{return !!ppPick(is.id,n)&&(is.id!=='pp-census'||cityList(n).length>=3)&&(is.id!=='pp-frontier'||cityList(n).length>=2)&&(is.id!=='pp-diaspora'||ppLostOf(myId()).abroad>=0.01*Math.max(0.1,popNow(n)));}catch(e){return false;}};ISSUES_RANDOM.push(is);}}
/* the two that come when they are due: unrest in a city below PP_UNREST_AT, and a city come home */
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);if(OBS||!m||m.npc||!Array.isArray(m.inbox)||S.mode!=='world'||deskN(m.inbox)>=EDICT_KEEP)return m;
  const due=[];try{const has=id=>m.inbox.some(x=>x&&x.id===id),recent=id=>(m.answered||[]).some(a=>a&&a.id===id&&now-(+a.t||0)<5*DAY),done=new Set(Array.isArray(m.ppd)?m.ppd:[]);
    if(!has('pp-unrest')&&!recent('pp-unrest')){const C=ppPick('pp-unrest',m);if(C){let T=territory();const ct=cityState(T).byCell.get(C.c),L=ct?ppLoyalty(ct,T,now):null;if(L&&L.v<PP_UNREST_AT)due.push({id:'pp-unrest',at:now});}}
    if(!has('pp-home')){const C=ppPick('pp-home',m);if(C){const R=m.prt&&m.prt[C.c];if(R&&R.hm>0&&now-R.hm<3*DAY&&!done.has('home:'+C.c+':'+R.hm))due.push({id:'pp-home',at:now,ppk:'home:'+C.c+':'+R.hm});}}
  }catch(e){console.warn('edicts about places',e);}
  if(!due.length)return m;const out=m===n?clone(m):m;
  for(const x of due){if(deskN(out.inbox)>=EDICT_KEEP)break;const k=x.ppk;delete x.ppk;out.inbox.push(x);if(k)out.ppd=(Array.isArray(out.ppd)?out.ppd:[]).concat(k).slice(-60);}
  return out;
})(syncInbox);
fill=(f=>function(s,n,x){
  if(typeof s==='string'&&(s.includes('{PCITY}')||s.includes('{PFROM}'))){const N=n||S.nation;let C=PP_NOW&&PP_NOW.C;if(!C)try{C=x&&PP_SET.has(x.id)?ppPick(x.id,N):null;}catch(e){C=null;}
    s=s.split('{PCITY}').join((C&&C.nm)||'the city').split('{PFROM}').join((C&&C.from)||'its old country');}
  return f.apply(this,[s,...[].slice.call(arguments,1)]);
})(fill);
function ppAct(id){if(!PP_SET.has(id)||!S.nation)return null;try{return {id,C:ppPick(id,S.nation)};}catch(e){return null;}}
answer=(f=>function(id){const a=ppAct(id);if(!a)return f.apply(this,arguments);const was=PP_NOW;PP_NOW=a;try{return f.apply(this,arguments);}finally{PP_NOW=was;}})(answer);
dismiss=(f=>function(id){const a=ppAct(id);if(!a)return f.apply(this,arguments);const was=PP_NOW;PP_NOW=a;try{return f.apply(this,arguments);}finally{PP_NOW=was;}})(dismiss);
applyEffects=(f=>function(n,e){
  const K=['ppCharter','ppCrack','ppGarrison','ppFree','ppExpel','ppIntegrate','ppResettle','ppHome'];
  if(!(e&&n&&!n.npc&&K.some(k=>k in e)))return f.apply(this,arguments);
  e=Object.assign({},e);const C=PP_NOW&&PP_NOW.C,now=Date.now();
  try{if(C){let T=territory();const ct=cityState(T).byCell.get(C.c),R=ct?ppRootsOf(ct,T,now):null,E={...(R&&R.E||{f:R?R.f:'',n0:C.nm,fb:1,ft:(T.tk&&T.tk[C.c])||now})},p=ct?cpPop(ct,T):0,P=Math.max(0.1,+n.pop||0.1);
    const put=o=>{n.prt={...(n.prt||{}),[C.c]:o};};
    if(e.ppCharter)put({...E,ch:now});
    if(e.ppCrack)put({...E,cd:now});
    if(e.ppGarrison)put({...E,gr:now});
    if(e.ppIntegrate){const f0=R?R.foreign:1;put({...E,fb:+(f0*0.5).toFixed(3),ft:now});}
    if(e.ppExpel&&R&&!R.home&&p>0){const q=p*R.foreign,cut=ppLose(n,q,now);if(cut>0&&R.f&&ppIdOk(R.f)&&R.f!=='free')ppxAdd(n,{to:R.f,p:ppN(cut*0.8),t:now,k:'expel',c:C.c});
      n.ppa={...(n.ppa||{}),[C.c]:[ppN(Math.max(0,p-cut)),now,ppN(P-cut)]};put({...E,fb:0,ft:now,cd:now});}
    if(e.ppResettle&&ct){const mi=T.byId[myId()],cap=cityState(T).all.find(q=>q.active&&q.hi===mi&&q.cap);if(cap&&cap.c!==C.c){const cp=cpPop(cap,T),q=ppN(cp*clamp(+e.ppResettle||0,0,0.1));
      n.ppa={...(n.ppa||{}),[cap.c]:[ppN(cp-q),now,ppN(P)],[C.c]:[ppN(p+q),now,ppN(P)]};}}
    if(e.ppHome==='rebuild'&&ct&&p>0)n.ppa={...(n.ppa||{}),[C.c]:[ppN(p*1.1),now,ppN(P)]};
    if(e.ppFree)setTimeout(()=>ppBreakAway(C.c,'let'),400);
  }}catch(err){console.warn('edict about a place',err);}
  for(const k of K)delete e[k];
  return f.call(this,n,e);
})(applyEffects);

/* ── seen: a city's census, the inspector, the attack panel, the People lens, the great cities, the census page ── */
const ppPct=v=>Math.round(clamp(v,0,1)*100)+'%';
/* how many times a city's hex changed hands that its holder knows of */
const ppHands=R=>R&&R.E&&Array.isArray(R.E.h)?R.E.h.length:0;
function ppCensusHTML(ct,T,now){
  const v=ppCity(ct,T);if(!v)return '';const R=ppRootsOf(ct,T,now),L=ppLoyalty(ct,T,now),O=ppOrigin(ct,T),x=T.list[v.hi],rows=[];
  const flow=v.p-v.tg,day=Math.abs(flow)*(1-Math.exp(-PP_K));
  rows.push(['People',cpFmt(v.p)]);
  rows.push(['Room under the nation’s ceiling',`about ${cpFmt(v.room)}`]);
  if(day>=0.0005)rows.push([flow>0?'Moving out a day':'Moving in a day',`about ${cpFmt(day)}${flow>0?', to the rest of the nation':', from the rest of the nation'}`]);
  if(v.cap){const f=ppFleeOf(x.id,now);if(f>0.005)rows.push(['Fled the siege',ppPct(f)+' of its people, to the rest of the nation']);}
  if(R&&!R.home){rows.push(['Founded by',esc(O.fn)+(O.n0&&O.n0!==ct.nm?`, as ${esc(O.n0)}`:'')]);rows.push(['Born elsewhere',ppPct(R.foreign)+' of its people']);}
  else if(O.n0&&O.n0!==ct.nm)rows.push(['Formerly',esc(O.n0)]);
  if(ppHands(R))rows.push(['Changed hands',`${ppHands(R)} ${ppHands(R)===1?'time':'times'} (${R.E.h.map(h=>esc(h[1]||nameOf(h[0]))).join(', ')})`]);
  if(L)rows.push(['Loyalty',`<b>${L.v}</b> of 100`]);
  const parts=L&&L.parts.length?`<ul class="cx-parts">${L.parts.map(([d,t])=>`<li><span class="cx-mp-t">${esc(t)}</span><b>${d>0?'+':'−'}${Math.abs(d)}</b></li>`).join('')}</ul>`:'';
  const br=S.nation&&S.nation.pbr&&S.nation.pbr[ct.c],warn=br&&x.me?`<p class="hint" role="alert">${esc(ct.nm)} has been close to breaking away since ${fmtDate(br)}. Unless something is done, it goes its own way on ${fmtDate(br+PP_BREAK_MS)}.</p>`:'';
  return `<section class="cx-sec pp-census"><h4 class="lbl-h">Census</h4><dl class="mp-dl">${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${parts}${warn}
    <p class="hint">A city’s people stay with it when it changes hands. They drift towards its natural share of the nation, its room, by half the gap every ${PP_HALF} days.</p></section>`;
}
cxPeople=(f=>function(ct,T){const h=f.apply(this,arguments);try{const c=ppCensusHTML(ct,T,Date.now());return c?c+h:h;}catch(e){return h;}})(cxPeople);
cpRows=(f=>function(ct,T,row){
  let h=f.apply(this,arguments);try{if(!ct.active)return h;const R=ppRootsOf(ct,T),L=ppLoyalty(ct,T);
    if(R&&!R.home){const O=ppOrigin(ct,T);h+=row('Founded by',esc(O.fn)+(O.n0&&O.n0!==ct.nm?` (as ${esc(O.n0)})`:''))+row('Born elsewhere',ppPct(R.foreign));}
    if(L)h+=row('Loyalty',`${L.v} of 100`);}catch(e){}return h;
})(cpRows);
targetPanel=(f=>function(T,cell,reach){
  const h=f.apply(this,arguments);try{const bi=T.owner[cell],p=ppWantAt(T,cell,bi),here=ppHex(T,cell);if(!(here>0))return h;
    const x=T.list[bi],ct=cityState(T).byCell.get(cell),flee=ct&&ct.cap?ppFleeOf(x.id,Date.now()):0;
    const row=`<div><dt>People living here</dt><dd>${cpFmt(here)}</dd></div>`;
    const note=`<p class="hint pp-target">${p>0?`Taking it brings ${cpFmt(p)} people under your flag${p<here-0.0005?` (all ${esc(x.n.name)} may lose today)`:''}; they are counted into your census over the next hours.`:`${esc(x.n.name)} has lost all the people it may lose today: the land would come empty.`}${flee>0.005?` A ${ppPct(flee)} share of the capital has fled the siege.`:''}</p>`;
    return h.replace('<dl class="mp-dl"><div><dt>Your attacking force</dt>',`${note}<dl class="mp-dl">${row}<div><dt>Your attacking force</dt>`);}catch(e){return h;}
})(targetPanel);
/* the People lens: every hex shaded by how many people live on it */
LENSES.push(['ppl','People']);
LENS_INFO.ppl={n:'People',lo:'fewest',hi:'most',f:v=>cpFmt(v)};
lensFill=(f=>function(T,o,kind){if(lensKey()==='ppl'&&lensOn(kind)&&lensPal)return lensPal.na;return f.apply(this,arguments);})(lensFill);
lensLine=(f=>function(T,id){if(lensKey()!=='ppl')return f.apply(this,arguments);const i=T.byId[id],x=T.list[i];if(!x)return '';return `People: ${fmtPop(x.pop||0)}`;})(lensLine);
MAP_LAYERS.push({stage:'land',kinds:['main','visit'],draw:M=>{
  if(lensKey()!=='ppl'||!lensPal||!lensPal.ppl)return;const T=M.T,by=[[],[],[],[],[]];
  for(const [o,cells] of M.byO)for(const c of cells){const p=ppHex(T,c);if(!(p>0))continue;const k=p<0.05?0:p<0.2?1:p<0.8?2:p<3?3:4;by[k].push(c);}
  M.g.globalAlpha=0.88;by.forEach((cells,k)=>{if(cells.length)fillHeld(M.g,cells,lensPal.ppl[k],HEX_R+0.5);});M.g.globalAlpha=1;
}});
MAP_LEGEND.push(()=>lensKey()==='ppl'?'<span class="lg">People on a hex: under 50,000 · 200,000 · 800,000 · 3 million · more</span>':'');
/* Statistics › Great cities: the region's biggest cities, whoever holds them */
{const i=STAT_TABS.findIndex(t=>t[0]==='migration');STAT_TABS.splice(i<0?STAT_TABS.length:i+1,0,['cities','Great cities']);
  try{const g=ST_GROUPS.find(g=>g[0]==='ppl');if(g&&!g[2].includes('cities'))g[2].splice(Math.max(0,g[2].indexOf('migration')+1),0,'cities');}catch(e){}}
function ppGreat(){
  let T;try{T=territory();}catch(e){return '<p class="hint">The map is not ready yet.</p>';}const now=Date.now(),rows=[];
  for(const ct of cityState(T).all){if(!ct.active||ct.hi<0)continue;const v=ppCity(ct,T);if(!v)continue;const R=ppRootsOf(ct,T,now),O=ppOrigin(ct,T);rows.push({ct,p:v.p,by:T.list[ct.hi],O,R});}
  for(const x of FC.docs.values())if(x.st==='free')rows.push({free:x,p:fcPop(x,now)});
  rows.sort((a,b)=>b.p-a.p);
  const body=rows.slice(0,40).map((r,k)=>r.free?`<tr><td>${k+1}</td><td><b>${esc(r.free.k==='tribe'?cap1(tribeTitle(r.free)):r.free.nm)}</b></td><td>${cpFmt(r.p)}</td><td>${r.free.k==='tribe'?'A lost tribe':'A free city'}</td><td>${esc(r.free.fn||'')}</td><td></td></tr>`
    :`<tr${r.by.me?' class="me"':''}><td>${k+1}</td><td><b>${esc(r.ct.nm)}</b>${r.ct.cap?' <span class="pill">capital</span>':''}${r.O.n0&&r.O.n0!==r.ct.nm?`<br><span class="hint">formerly ${esc(r.O.n0)}</span>`:''}</td><td>${cpFmt(r.p)}</td><td>${esc(r.by.n.name)}</td><td>${r.R&&!r.R.home?esc(r.O.fn):''}</td><td>${ppHands(r.R)||''}</td></tr>`).join('');
  return `<section class="card"><h3>Great cities</h3><p class="hint">The largest cities of the region by their own people, whoever holds them now. A city keeps its people when it changes hands.</p>
    <div class="tbl-wrap"><table class="tbl pp-great"><thead><tr><th>#</th><th>City</th><th>People</th><th>Held by</th><th>Founded by</th><th>Changed hands</th></tr></thead><tbody>${body||'<tr><td colspan="6">No cities yet.</td></tr>'}</tbody></table></div></section>`;
}
/* Statistics › Population: cities and countryside, people on the move, people abroad, lost lands */
function ppPopSec(x){
  if(S.mode!=='world')return '';let T;try{T=territory();}catch(e){return '';}const i=T.byId[x.id];if(i===undefined)return '';const now=Date.now(),Z=ppPlaces(T),h=Z.hold.get(i);if(!h)return '';
  const tiles=[['Living in towns and cities',ppPct(h.P>0?(h.P-h.rural)/h.P:0)],['Its natural share now',ppPct(h.ut)]];
  if(h.left>0.0005)tiles.push(['Still being counted in',cpFmt(h.left)]);
  const drift=(h.ua-h.ut)*h.P*(1-Math.exp(-PP_K));if(Math.abs(drift)>=0.0005)tiles.push([drift<0?'Moving to the cities a day':'Moving to the countryside a day',cpFmt(Math.abs(drift))]);
  let moving=0;for(const v of Z.city.values())if(v.hi===i)moving+=Math.abs(v.p-v.tg)*(1-Math.exp(-PP_K))/2;if(moving>=0.0005)tiles.push(['Moving between its places a day',cpFmt(moving)]);
  const lost=ppLostOf(x.id,T);if(lost.abroad>=0.0005)tiles.push(['Its people abroad',cpFmt(lost.abroad)]);
  const lands=lost.list.length?`<h4 class="lbl-h">Lost lands</h4><ul class="pp-lost">${lost.list.map(q=>`<li><b>${esc(q.ct.nm)}</b>, held by ${esc(q.by.n.name)}: ${cpFmt(q.p)} people, ${ppPct(q.R.foreign)} still of ${esc(x.n.name)}</li>`).join('')}</ul><p class="hint">${x.me?'Your':'Its'} armies fight ${Math.round((PP_LOST_ATT-1)*100)}% harder to take one back, and a city that comes home is glad of it.</p>`:'';
  return `<section class="card pp-pop"><h3>Where the people live</h3><div class="sb-tiles">${tiles.map(([k,v])=>`<div class="sb-tile"><span class="sb-tl">${k}</span><b>${v}</b></div>`).join('')}</div>${lands}</section>`;
}
fpStats=(f=>function(tab,body,x,A){
  if(tab==='cities')return ppGreat();
  const h=f.apply(this,arguments);if(tab==='population'&&typeof h==='string')try{return h+ppPopSec(x);}catch(e){}return h;
})(fpStats);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.PP=()=>({PP_AT,PP_K,PP_TAU,PP_DAYCAP,PP_FLOOR,ppRampIn,ppRampLeft,ppRampAdd,ppLose,ppFold,ppIncoming,ppPendOf,ppView,ppPlaces,ppCity,ppHex,ppWantAt,ppRootsOf,ppLoyalty,ppLostOf,ppPick,ppBreakAway,FC,fcNorm,fcApplyT,fcPop,fcJoin,fcPrice,PP_ISSUES,ppSealText});}catch(e){}
function ppNpcBase(n,now){return ppPopRaw(n,now);}


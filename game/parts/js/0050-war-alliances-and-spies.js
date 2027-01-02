/* ───────── war, alliances and spies ───────── */
/* Each nation writes only its own document. A conquest is an event in the attacker's own list
   ({c: hex, t: time}); a computer nation's counterattack is recorded by the player it hit
   ({c, t, n: npcId}). Every viewer replays all events in time order over the natural borders.
   An alliance lives in its founder's document (name and invitations); a member's document names
   the founder it has joined, and membership counts only when both agree. */
const NPC_SET=new Set(NPC_NATIONS.map(n=>n.id));
const NPC_BY_ID=Object.fromEntries(NPC_NATIONS.map(n=>[n.id,n]));
/* TRUCE_MS: after peace, neither side may declare war again for 72 hours; PEACE_AUTO_MS: a peace offer the other
   side leaves unanswered for 24 hours takes effect on its own (jobs/fx/engine.mjs PEACE_AUTO_MS matches) */
/* 7 December 2026 (owner): readiness 6 -> 14 points (the referee's READY_BASE too), an Army Reserve +4 (was +2), and
   mountains 20% harder to take (1.6 -> 1.92; Mountain Troops still halve the advantage) */
const READY_BASE=14,RESERVE_READY=4,MAX_READY=21,TRUCE_MS=72*3600000,PEACE_AUTO_MS=24*3600000,TERR_DEF=[1,1,1,1.25,1.92],AGENT_MS=30*60000,ALLY_MIN=65;
/* Peace with a nation that has stopped playing (1 December 2026): the side that owes the answer is given less time the
   further it has faded, in hours by its stage (the dormant section's fadeStage), because there is nobody there to
   answer. PEACE_AUTO_MS is the wait for a nation still being played; functions/war-rules.js PEACE_WAIT_H matches. */
const PEACE_WAIT_H={active:24,quiet:16,neglect:8,unrest:1,dormant:0};
function peaceWaitMs(stage){const h=PEACE_WAIT_H[stage];return (typeof h==='number'?h:PEACE_WAIT_H.active)*3600000;}
/* War, round two (21 Nov 2026; "war, round two" near the end of the script holds the rest):
   SIEGE_MS a siege stands this long before the final assault on a capital, which may come until SIEGE_MAX; CAP_DEF the
   capital's last defenders; SURR_TRUCE the truce after a surrender, TRIB_MS/TRIB_SHARE the tribute it pays (a share of
   the spare materials); SHIELD_MS a nation risen again after its fall is left alone that long; GRACE_* a player whose
   land was taken while away gets GRACE_MS without new attacks, at most once in GRACE_GAP; FORT_* fortified hexes;
   RALLY winning back a hex lost in the last RALLY_MS (or during a grace); LIBERATE a nation's own city; OLD_LAND a
   risen nation's former land; BORDER_CAP the hexes a border war may take; WW_* war weariness a day (WW_PEACE, the fall
   at peace, 6 until 15 Dec 2026, owner; WW_BACK, the most an absence brings it to); STRIKE_AT the mood under which a city at war stops work; RAID_IDLE a raided
   hex yields nothing that long */
const SIEGE_MS=24*3600000,SIEGE_MAX=72*3600000,CAP_DEF=1.5,SURR_TRUCE=14*864e5,TRIB_MS=14*864e5,TRIB_SHARE=0.15,SHIELD_MS=7*864e5,
  GRACE_MS=3*864e5,GRACE_AWAY=12*3600000,GRACE_GAP=14*864e5,FORT_MS=12*3600000,FORT_MAX=4,FORT_DEF=1.4,RALLY=1.2,RALLY_MS=24*3600000,
  LIBERATE=1.2,OLD_LAND=1.15,BORDER_CAP=12,WW_DAY=4,WW_PEACE=10,WW_BACK=75,STRIKE_AT=15,RAID_IDLE=24*3600000;
/* the region's sieges and falls as the referee keeps them (sieges/, functions/index.js), kept up to date by wrConnect */
var WR={docs:new Map(),rev:0,reg:'',unsub:null,ready:false,err:'',busy:''};
/* war, round three ("war, round three" near the end): the reports kept, munitions, veterans, memorials, retooling */
const WR3_KEEP=20,WR3_BATTLES=10,MUN_ARMY=0.04,MUN_MAX=0.2,MUN_GOODS=3,VET_MS=30*DAY,VET_UP={food:0.04,goods:0.05},MEM_MOOD=2,MEM_MAX=6,PEN_MOOD=4,WIND_MS=6*3600000;
/* what a war is for, chosen when it is declared (n.wars[id].g): w weighs the war weariness it brings */
const WAR_GOALS={
  b:{n:'Border war',w:1,d:`Take up to ${BORDER_CAP} hexes of their land. Their capital is safe.`},
  c:{n:'Conquest',w:1.5,d:'Take as much as your army can, and lay siege to their capital once it stands alone. Costs happiness at home and goodwill across the region.'},
  r:{n:'Raid',w:0.5,d:'Take no land: each victory carries off materials and leaves the hex idle for a day.'}};
const NPC_BLOCS=[{id:'bloc-iron',name:'The Iron Compact',ty:'def',members:['npc-vellmark','npc-karvesk']},{id:'bloc-league',name:'The Meridian League',ty:'def',members:['npc-lucanto','npc-ilsund','npc-marrowmere']}];
const WAR_POLICIES=['conscription','militaryAcademy','militaryCorruption','obsoleteEquipment','drones','mercenaries','lowMorale','fortifications','borderWall','nuclearArsenal','coastalBatteries','pacifistConstitution','navalFleet','mountainTroops','reservists','rapidMobilisation','spyAgency','counterIntel'];
function myId(){return S.uid||'me';}
function pol(n){return (n&&n.policies)||{};}
/* ───────── fair play: every game checks the others ─────────
   A nation's record is written by its own player's browser, so every game checks the other nations'
   records the same way and sets aside what the game could not have produced; a cheat then shows only on
   the cheat's own screen. What it set aside, and why, goes to AUDIT for the admin portal's list.
   - The rules bound the headline numbers saved beside the record (population, army strength, land
     claimed; see firestore.rules), and the record is held to them: no more people, army or claims.
   - Nothing may be dated after the save that carries it (the server's time, ten minutes for clocks).
   - Growth rate and stock stay within what the game allows; flagged too: a population beyond its age,
     more conquests in a day than the territory replay counts, a save without the headline numbers.
   - A conquest since the referee began (REF_EPOCH) needs its seal; see the referee below.
   Records saved before AC_EPOCH carry no headline numbers, and are not flagged for it. */
const AC_EPOCH=Date.UTC(2026,9,28),RATE_MAX=0.3,AUDIT=new Map(),POP_SKEW=Math.pow(1.35,1/24);
function auditNation(n,raw,id,now,keep){
  if(!n||n.npc||!raw||id===S.uid)return [];
  const why=[],ts=Number(raw._ts)||0;if(ts)n._ts=ts;
  if(typeof raw._pop==='number'){
    /* an honest save's headline can be held below its record by what an hour of clock difference explains (functions/
       civic.js, heldPop; pages from before it, src/shim.js): held to it all the same, but not listed for it */
    if(n.pop>raw._pop*POP_SKEW+3/24+0.001)why.push(`Its record claims ${fmtPop(n.pop)} people; its save declared ${fmtPop(raw._pop)}.`);
    n.pop=Math.min(n.pop,raw._pop);
    if(typeof raw._army==='number')n._armyK=raw._army/Math.sqrt(Math.max(0.1,raw._pop));
    if(typeof raw._cl==='number'&&Array.isArray(n.claims)&&n.claims.length>raw._cl){why.push(`It holds ${n.claims.length} land claims; its save declared ${raw._cl}.`);n.claims=n.claims.slice().sort((a,b)=>a.t-b.t).slice(0,raw._cl);}
  }else if(ts>=AC_EPOCH)why.push('It was saved without the figures the rules check.');
  if(n.pr&&n.pr>RATE_MAX){why.push('Its growth rate is beyond what the game allows.');n.pr=RATE_MAX;}
  /* above the storage limit by what rewards gave (n.xs) is allowed: the legendary task's, the fiftieth player's gift */
  if(n.stock){const lim=whLoadCap(n)+xsOf(n);let over=false;for(const r of RES)if(num0(n.stock[r])>lim){n.stock[r]=lim;over=true;}if(over)why.push(`Its stock is above its supported capacity of ${lim}.`);}
  /* a computer nation asks at least 0.9 of the price ratio, and prices stay between 0.4 and 3 (npcVerdict()) */
  if(Array.isArray(n.deals)){const bad=n.deals.filter(x=>x&&!x.a&&NPC_SET.has(x.w)&&Array.isArray(x.g)&&Array.isArray(x.r)&&!(num0(x.g[1])>=0.12*num0(x.r[1])-1e-9));
    if(bad.length){why.push(`${bad.length===1?'It has a deal':`It has ${bad.length} deals`} with a computer nation on terms it would never accept.`);n.deals=n.deals.filter(x=>!bad.includes(x));}}
  if(ts){const lim=ts+10*60e3,late=a=>Array.isArray(a)&&a.some(e=>e&&e.t>lim);
    if(late(n.claims)||late(n.conq)||late(n.disc)){why.push('It has land, conquests or discoveries dated after the save that carries them.');for(const k of ['claims','conq','disc'])if(Array.isArray(n[k]))n[k]=n[k].filter(e=>!(e&&e.t>lim));}}
  const age=Math.max(0,((ts||now)-(n.founded||now))/DAY);
  /* people taken in by conquest or deals (ppg, people of the place) come on top of what a nation can have grown */
  if(n.pop>5*Math.pow(1.35,age)+3*age+1+(typeof ppAllow==='function'?ppAllow(n):0))why.push(`${fmtPop(n.pop)} people is more than a nation ${Math.floor(age)} days old can have grown.`);
  if(Array.isArray(n.conq)&&S.db){
    const un=n.conq.filter(e=>e&&!e.n&&e.ok!==1&&e.t>=REF_EPOCH&&typeof refSig(e)!=='string'),fk=n.conq.filter(e=>e&&!e.n&&typeof refSig(e)==='string'&&REF.ok.get(refK(id,e))===false);
    if(un.length){why.push(refWhy(un.length,false));n.conq=n.conq.filter(e=>!un.includes(e));}
    if(fk.length)why.push(refWhy(fk.length,true));
  }
  if(Array.isArray(n.conq)){const t=n.conq.filter(e=>!e.n).map(e=>e.t).sort((a,b)=>a-b);let j=0,most=0,cap=28,hw=21;for(let i=0;i<t.length;i++){const w=typeof gsWin==='function'?gsWin(t[i]):21*3600000;while(t[i]-t[j]>w)j++;const k=i-j+1,c=typeof gsCapAt==='function'?gsCapAt(n,t[i]):28;if(k-c>most-cap){most=k;cap=c;hw=Math.round(w/3600000);}}if(most>cap)why.push(`It has ${most} conquests within ${hw} hours; the game allows ${cap}.`);}
  if(keep!==false){if(why.length)AUDIT.set(id,{why,name:n.name});else AUDIT.delete(id);}
  return why;
}
/* no army stronger than its save declared, for its population now */
armyPower=(f=>function(n){const v=f.apply(this,arguments);return n&&n._armyK?Math.min(v,n._armyK*Math.sqrt(Math.max(0.1,popNow(n)))*1.02):v;})(armyPower);

/* ── races: the server's time ──
   When two nations claim the same free hex, or find the same site, they are put in order by the server's
   time of the save that first carried each (stamps/<reg>/<key>/<uid>, written in that save's batch by
   src/shim.js; the rules accept only the server's time). Stamps are read only for contested entries. An
   entry made since stamps began that has none counts from its record's last save. */
const RACE={t:new Map(),want:new Map(),busy:false,rev:0,f:new Map(),c:new Map()};
/* The times read are kept on this device, per region (edictum-cache, race:<region>: RACE.c, entry → [the entry's own
   time, the server's, kept until]), so a page load asks only for what it has not seen: in Meridian it asked some 4,000
   times at every load, 40 a second (24 Dec 2026). A stamp is written again only when the hex is claimed anew, and that
   claim has a time of its own: what is kept counts only for the claim it was read for. Kept once a day old, so never a
   save still on its way, for 7 to 14 days: a stamp changed in a way nobody thought of is seen by then. */
/* A time more than a day before the claim itself is not this claim's: it was left by an earlier one of the same player on
   the hex, a nation they had here before included, and a save stamps 200 entries at most, so a claim past that kept it. On 1
   January 2027 five hexes claimed that day counted from November and were taken off the nations that held them. Such a claim
   counts as one without a stamp. No true stamp is that old: the server refuses a save from a clock more than a day ahead. */
function raceV(k,t){let v=RACE.t.get(k);if(v===undefined){const c=RACE.c.get(k);if(c&&c[0]===t)RACE.t.set(k,v=c[1]);}return typeof v==='number'&&v<t-DAY?null:v;}
function raceKept(){
  return RACE.k||(RACE.k=Promise.race([new Promise(r=>setTimeout(r,2000)),(async()=>{
    const db=await rlfDB(),m=await new Promise((ok,no)=>{const q=db.transaction('kv').objectStore('kv').get('race:'+REG.id);q.onsuccess=()=>ok(q.result);q.onerror=no;}),now=Date.now();
    if(m instanceof Map)for(const [k,c] of m)if(Array.isArray(c)&&c[2]>now&&c[2]<now+15*DAY&&(c[1]===null||c[1]<now))RACE.c.set(k,c);
    if(RACE.c.size)RACE.rev++;
  })().catch(()=>{})]));
}
async function raceKeep(){try{(await rlfDB()).transaction('kv','readwrite').objectStore('kv').put(RACE.c,'race:'+REG.id);}catch(e){}}
function raceT(src,key,t,n){
  if(!(t>=AC_EPOCH)||S.mode!=='world')return t;
  const k=key+':'+src,v=raceV(k,t);
  if(typeof v==='number')return v;
  if(v===null)return Math.max(t,(n&&n._ts)||t);
  if(v===undefined){RACE.want.set(k,t);raceSoon();}
  return t;
}
/* raceT's server time for an entry, or null while it is still being read (or could not be read): for a rule that
   should act only on a time it is sure of */
function raceKnown(src,key,t,n){
  if(!(t>=AC_EPOCH)||S.mode!=='world')return t;
  const k=key+':'+src,v=raceV(k,t);
  if(typeof v==='number')return v;
  if(v===null)return Math.max(t,(n&&n._ts)||t);
  if(v===undefined){RACE.want.set(k,t);raceSoon();}
  return null;
}
/* an entry whose server time is still being read, or whose read failed and is tried again (raceFailed). A claim under
   a capital that stands only until then (capWrong) still costs its credit meanwhile, so no credit shows that the
   server's time takes back a moment later: Eternia saw one after each load (16 Nov 2026), its claim under Neverfall's
   capital, whose stamp came in the last of seven batches of 40. Two claims on one hex are not held back that way:
   their records' order is the server's nearly always, and holding back the loser's credit until the stamps were in
   kept 19 to 32 credits from three Meridian nations for the first seconds of every visit. */
const RACE_TRIES=4;
function raceOpen(src,key,t){
  if(!(t>=AC_EPOCH)||S.mode!=='world')return false;
  const k=key+':'+src,v=raceV(k,t);
  return v===undefined||v===false&&(RACE.f.get(k)||0)<RACE_TRIES;
}
/* ── a capital on land already claimed ──
   A game that cannot reach the server plays on its own, with no other nation on its map. On 12 Nov 2026 a new
   nation founded that way put its capital on a hex Eternia had claimed two weeks before, and its first save, once
   the game got through, brought it all into the region. Such a capital does not stand: the nation is left off the
   map, as if it had not settled, until it settles again somewhere free (its own game asks it to: capLift). The claim
   counts from the server's time of it, the capital from the time it took its place (capSince); while the claim's
   time is still being read, the capital stands. */
const capClaimsMemo=new WeakMap();
function capClaimsAt(ev){let m=capClaimsMemo.get(ev);if(m)return m;m=new Map();for(const e of ev.list)if(e.claim){const a=m.get(e.c);if(a)a.push(e);else m.set(e.c,[e]);}capClaimsMemo.set(ev,m);return m;}
/* id → the entry (list item) of the nation whose earlier claim the capital stands on */
function capWrong(list,ev){
  const out=new Map();out.pend=new Set();if(!ev||!ev.list.length)return out;
  const at=capClaimsAt(ev);let by=null;
  for(const x of list){
    /* a capital its government fled to (the capital moves) was its city already: one it had taken in war stands on an
       older claim of the nation it was taken from, which took the whole nation off the map (24 December 2026) */
    /* one its own government moved is judged by the first, where its land began, as it was before the move */
    if(x.npc||x.id==='draft'||x.falls)continue;const es=at.get(x.seats?x.seats[0][0]:x.cap);if(!es)continue;const since=x.since0||capSince(x.n);
    if(!by)by=new Map(list.map(z=>[z.id,z]));
    const pend=[];
    for(const e of es){
      const y=by.get(e.src);if(!y||y===x||y.npc||!Array.isArray(y.n.claims)||!(e.t<since)||!inReach(y,e.c))continue;
      /* a claim that lapsed before this capital stood (dormant decay) holds nothing */
      {const L=typeof TERR_LAP!=='undefined'&&TERR_LAP?lapOf(TERR_LAP.get(e.c),e.src):null;if(L&&L.t<=since)continue;}
      const t=raceKnown(e.src,raceCK(e),e.t,y.n);
      if(t!=null&&t<since){out.set(x.id,y);pend.length=0;break;}
      if(t==null&&raceOpen(e.src,raceCK(e),e.t))pend.push(e.src+':'+e.c);
    }
    for(const k of pend)out.pend.add(k);
  }
  return out;
}
/* The stamp of claim e. A stamp is written once, by the save that first carried the claim, under the hex's number then
   (src/shim.js, raceKeys): a claim from before the frontier under the number its hex had on the charted map. Asked
   for under the number it has now, every such stamp was missing, and two nations' claims on one hex were put in the
   order of their records' last saves, which changed hands with every save (19 Nov 2026). Only the claim's own nation's
   stamp is read, so a charted number can only ever find the stamp of the same hex. */
function raceCK(e){const j=e.t<FRONT_AT&&MAP_COLS!==CHART_COLS?chartCell(e.c):-1;return 'c'+(j>=0?j:e.c);}
function raceSoon(){if(!RACE.busy&&RACE.want.size&&S.db){RACE.busy=true;setTimeout(raceFetch,60);}}
/* a stamp that could not be read (the connection dropped, a phone woke offline) used to stay unread for the rest of the
   visit, and with it a capital on land claimed first, and a credit for that claim. It is read again after 15, 30 and
   60 seconds; after RACE_TRIES failures the entry keeps its record's time until the page is loaded again. */
function raceFailed(k,t){
  RACE.t.set(k,false);const f=(RACE.f.get(k)||0)+1;RACE.f.set(k,f);if(f>=RACE_TRIES)return;
  setTimeout(()=>{if(RACE.t.get(k)!==false)return;RACE.t.delete(k);RACE.want.set(k,t);RACE.rev++;raceSoon();},15000*2**(f-1));
}
/* What is asked for is read 40 at a time and put in together, once all of it is in (on a slow line every RACE_HOLD).
   Each batch used to go in on its own, and each moved the times of its 40 claims a little: the region's land, and with it
   every nation's provinces, cities and economy, was worked out again for every batch. In a region with 2,006 contested
   hexes that was over a hundred times after each load, some 2 seconds each, and every click in those minutes waited for
   one (24 Dec 2026). Until they are in, a claim counts as still being read (raceKnown, raceOpen). What the land asks for
   again meanwhile is not read twice. */
const RACE_HOLD=20000;
async function raceFetch(){
  await raceKept();
  const got=new Map(),t0=performance.now();let keep=0;
  while(S.db&&performance.now()-t0<RACE_HOLD){
    const ks=[];for(const [k,t] of RACE.want){RACE.want.delete(k);if(!got.has(k)&&raceV(k,t)===undefined&&ks.push([k,t])>=40)break;}
    if(!ks.length)break;
    await Promise.all(ks.map(([k,own])=>{const [key,src]=k.split(':');
      return S.db.doc('stamps/'+REG.id+'/'+key+'/'+src).get().then(sn=>{const t=sn.exists?(sn.data()||{}).t:null;got.set(k,[t==null?null:typeof t.toMillis==='function'?t.toMillis():Number(t),own]);},()=>{got.set(k,[false,own]);});}));
  }
  const now=Date.now(),me=':'+myId();
  for(const [k,[v,own]] of got)if(v===false)raceFailed(k,own);else{
    RACE.t.set(k,v);
    /* no stamp: kept too, but for the player's own claims, which can wait here for days before they are saved */
    if(v===null?own<now-DAY&&!k.endsWith(me):v<now-DAY){RACE.c.set(k,[own,v,now+(7+7*Math.random())*DAY]);keep=1;}
  }
  if(keep)raceKeep();
  RACE.busy=false;RACE.rev++;
  try{redrawMaps();if(['nation','region','visit','explore','map'].includes(S.view))render();}catch(e){}
  raceSoon();
}
/* ── battles: the referee ──
   In the shared world a battle is rolled by the referee on the server (functions/index.js), which keeps each
   army's readiness and seals every victory: a signature over the attacker, the hex, the server's time and the
   ally whose war it was. A conquest made since REF_EPOCH counts only with a seal that checks out against the
   referee's public key (referee/pub), so a battle cannot be rolled again by reloading the page, nor a
   conquest typed into a record. Seals are checked once each, in the background; a conquest with a seal
   counts until its check fails, one without never does. A computer nation's counterattack (e.n) is
   recorded by the nation it hit and needs none. The server checks a seal as its nation is saved and keeps
   ok: 1 in its place, which nobody else can write (functions/conq-keep.js, docs/nation-size.md). */
const REF_EPOCH=Number(window.EDICTUM_REF_EPOCH)||Date.UTC(2026,9,29),REF={key:undefined,keyAt:0,ok:new Map(),want:new Map(),busy:false};
/* The first seal (s) names no defender, so odds the referee held to one nation's army could be spent on another's hex.
   Since SEAL2_AT a conquest counts only with the second seal (s2), over the defender too (d), and only where the hex
   was d's when it fell (territory()). Earlier conquests keep the first seal. */
const SEAL2_AT=Number(window.EDICTUM_SEAL2_AT)||Date.UTC(2026,10,10);
const refV2=e=>e.t>=SEAL2_AT,refSig=e=>refV2(e)?e.s2:e.s;
const refText=(src,e)=>refV2(e)?['edictum-battle-2',src,e.c,e.t,e.w||'',e.d||''].join('|'):['edictum-battle-1',src,e.c,e.t,e.w||''].join('|');
const refK=(src,e)=>refText(src,e)+'|'+refSig(e);
/* The number the referee sealed for conquest e of a record of region reg on map version cv. The frontier (FRONT_AT)
   widened every row and the records moved their conquests with it (remapFront), but a seal is over the number its hex
   had when it fell: every conquest sealed from 29 Oct to the frontier outside the top row failed its check, its hex
   went back to the defender and the conqueror was listed as carrying forged seals (19 Nov 2026). A conquest from
   before the frontier is checked against the number its hex had on the charted map, and only that one; one from since
   only against the number it has. Never both: the time is sealed too, so no seal ever vouches for two hexes (a seal
   from before the frontier cannot be put on the hex that has its old number now, nor one from since on the hex that
   had it then). A record still on version 4 (another region's, read on this page) holds the charted numbers as they
   were sealed. -1: no number the referee could have sealed (a hex of the frontier before there was one). */
function refCell(e,reg,cv){
  if(cv===4||!(e.t<FRONT_AT))return e.c;
  const g=regGrid(REG_BY_ID[reg]||REG),c=e.c;if(g.cols===g.oc)return c;
  if(!Number.isInteger(c)||c<0)return -1;
  const r=Math.floor(c/g.cols),k=c%g.cols;return k<g.oc&&r<g.or?r*g.oc+k:-1;
}
function sealed(src,e,n){
  if(!S.db||!(e.t>=REF_EPOCH)||e.ok===1)return true;
  if(typeof refSig(e)!=='string')return false;
  const k=refK(src,e),v=REF.ok.get(k);
  if(v===undefined&&!REF.want.has(k)){REF.want.set(k,{src,e,reg:n&&n.reg,cv:n&&n.cv});refSoon();}
  return v!==false;
}
function refSoon(){if(!REF.busy&&REF.want.size&&S.db){REF.busy=true;setTimeout(refCheck,30);}}
const unb64=s=>Uint8Array.from(atob(String(s).replace(/-/g,'+').replace(/_/g,'/')),ch=>ch.charCodeAt(0));
/* the referee's public key; null while it has none (no battle fought yet), asked again a minute later */
async function refKey(){
  if(REF.key||(REF.key===null&&Date.now()-REF.keyAt<60000))return REF.key;
  REF.keyAt=Date.now();
  try{const s=await S.db.doc('referee/pub').get(),k=s.exists?(s.data()||{}).k:null;REF.key=typeof k==='string'?await crypto.subtle.importKey('spki',unb64(k),{name:'ECDSA',namedCurve:'P-256'},false,['verify']):null;}catch(e){REF.key=undefined;}
  return REF.key;
}
async function refVerify(key,src,e,reg,cv){const c=refCell(e,reg,cv);if(c<0)return false;
  try{return !!(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,unb64(refSig(e)),new TextEncoder().encode(refText(src,c===e.c?e:{...e,c}))));}catch(err){return false;}}
async function refCheck(){
  const items=[...REF.want].slice(0,200),bad=new Set();let later=false;
  for(const [k] of items)REF.want.delete(k);
  if(!(window.crypto&&crypto.subtle))for(const [k] of items)REF.ok.set(k,true);
  else{
    const key=await refKey();
    if(!key){later=true;for(const [k,v] of items)REF.want.set(k,v);}
    else await Promise.all(items.map(async([k,{src,e,reg,cv}])=>{const ok=await refVerify(key,src,e,reg,cv);REF.ok.set(k,ok);if(!ok)bad.add(src);}));
  }
  REF.busy=false;
  if(bad.size){for(const id of bad)refFlag(id);try{redrawMaps();if(['nation','region','visit','explore','map','admin-sus'].includes(S.view))render();}catch(e){}}
  if(later)setTimeout(refSoon,REF.key===null?60000:15000);else refSoon();
}
const refWhy=(k,forged)=>`${k===1?'One of its conquests carries':k+' of its conquests carry'} ${forged?'a seal the referee did not make':'no seal from the referee'}.`;
/* a record's forged seals, once checked, go on the admins' list (sealed() already sets them aside) */
function refFlag(id){
  const x=S.world[id];if(id===S.uid||!x||!Array.isArray(x.conq))return;
  const bad=x.conq.filter(e=>e&&typeof refSig(e)==='string'&&REF.ok.get(refK(id,e))===false);if(!bad.length)return;
  const a=AUDIT.get(id)||{why:[],name:x.name};a.why=a.why.filter(w=>!/a seal the referee did not make/.test(w)).concat(refWhy(bad.length,true));AUDIT.set(id,a);
}
/* What the land entries are read from: the records (replaced when they change, never edited; commit() also
   counts its saves in recRev), the server's race times and the referee's verdicts (both only ever grow, and
   RACE.rev counts each batch). While none of these has changed, the last reading of them still holds, so
   territory() no longer gathers, sorts and hashes every claim in the region each time it is asked. */
let recRev=0;
const recStamp=at=>[S.nation,S.world,HIDN.w,dormNow(),recRev,S.mode,S.uid,!!S.db,REF.ok.size,RACE.rev,RACE.t.size,at];
const sameStamp=(a,b)=>!!a&&a.length===b.length&&a.every((v,i)=>v===b[i]);
const ccMemo=[null,null];
function collectConquests(at){
  const slot=at==null?0:1,st=recStamp(at),m=ccMemo[slot];if(m&&sameStamp(m.st,st))return m.v;
  /* the reading takes up race times kept on this device (raceV), so its stamp is taken after it */
  const v=readConquests(at);ccMemo[slot]={st:recStamp(at),v};return v;
}
function readConquests(at){
  const out=[],given=(id,n)=>{if(n&&Array.isArray(n.bx))for(const e of n.bx)out.push({c:e.c,t:e.t,o:e.to,src:id,bx:true,fr:e.fr,wr:e.wr===1,ci:e.ci===1});};
  const add=(id,n)=>{if(!n)return;if(Array.isArray(n.conq))for(const e of n.conq)if(e.n||sealed(id,e,n))out.push({c:e.c,t:e.t,o:e.n||id,src:id,npc:!!e.n,w:e.w,d:e.d});if(Array.isArray(n.claims))for(const e of n.claims)out.push({c:e.c,t:e.t,o:id,src:id,claim:true});given(id,n);};
  if(S.nation)add(myId(),S.nation);
  if(S.mode!=='local')for(const id of Object.keys(S.world))if(id!==S.uid)add(id,S.world[id]);
  if(S.mode!=='local')for(const id of Object.keys(HIDN.w))if(id!==S.uid&&!S.world[id])add(id,HIDN.w[id]);
  /* land a nation asleep now had sold or handed over is on its own record alone (sleptWins) */
  if(S.mode!=='local'){const w=dormNow();for(const id in w)if(id!==S.uid)given(id,w[id]);}
  if(at!=null){const keep=out.filter(e=>e.t<=at);out.length=0;out.push(...keep);}
  /* a hex claimed by two nations: the server's times decide (raceT) */
  const by=new Map(),two=new Set();for(const e of out)if(e.claim){const z=by.get(e.c);if(z===undefined)by.set(e.c,e.src);else if(z!==e.src)two.add(e.c);}
  if(two.size)for(const e of out)if(e.claim&&two.has(e.c))e.t=raceT(e.src,raceCK(e),e.t,e.src===myId()?S.nation:S.world[e.src]||hidDoc(e.src));
  out.sort((a,b)=>a.t-b.t||(a.src<b.src?-1:a.src>b.src?1:0)||a.c-b.c);
  /* rd: the reading itself, which a copy made for a region's story (collectConquests, later on) still names */
  const v={list:out,sig:out.length+'/'+landSig(out)};v.rd=v;return v;
}
/* a number for the land entries in their order: whose, which hex, when, a claim or not. Every step can be undone, so one
   time, hex or holder changed always gives another number. A text was built and hashed for each entry before, at every
   save in the region (42,000 entries in Meridian, 25 December 2026) */
function landSig(out){
  const P=16777619,ids=new Map();let h=out.length;
  for(const e of out){
    let o=ids.get(e.o);if(o===undefined)ids.set(e.o,o=hash(String(e.o)));
    h=Math.imul(h^o,P);h^=h>>>15;h=Math.imul(h^e.c*2+(e.claim?1:0),P);h^=h>>>15;h=Math.imul(h^e.t,P);h^=h>>>15;h=Math.imul(h^e.t/4294967296,P);h^=h>>>15;
  }
  return h>>>0;
}
/* Grow every nation from its capital up to its population budget. Hexes in `over` are already
   held (conquests): they block other nations, their holder may pass through them, and they
   do not count against the holder's budget. Water stays open to all, a claimed lake too, so a
   lake claim moves no one's core. An entry marked seat grows from its hex whoever holds it (the capital moves). */
/* shut: hexes no core grows onto, though nobody holds them here (land won from a nation asleep, in territory()) */
/* gone: when a computer nation's capital fell (npcLaid). It is laid out as if it still stood, so nobody else's core moves,
   and past the hexes others took up since (late: hex → when; since: when a nation settled); a nation settled since then
   grows onto its land as onto open land. Such nations come last in the list, and settle ties by their id as they did (rk) */
function grow(list,over,shut){
  const N=MAP.N,L=list.length,owner=new Int16Array(N).fill(-1),grown=new Int32Array(L),held=new Int32Array(L),seen=new Uint8Array(Math.max(1,L*N)),heap=[];
  const pre=new Uint8Array(N);if(over)for(const [c,i] of over){owner[c]=i;held[i]++;pre[c]=1;}
  /* a lost tribe's village and the hexes around it: no core grows onto them (tribeBlk) */
  const tb=typeof tribeBlk==='function'?tribeBlk():null;
  let past=null,rk=null,un=null;
  if(list.some(x=>x.gone)){
    past=(i,c,o)=>{const g=list[i].gone;if(g)return pre[c]?(list[i].late.get(c)||0)>g:(list[o].since||0)>g;const h=list[o].gone;return !!h&&!pre[c]&&(list[i].since||0)>h;};
    un=list.map((x,i)=>i).sort((a,b)=>list[a].id<list[b].id?-1:1);rk=[];un.forEach((i,k)=>{rk[i]=k;});
  }
  const expand=(i,cell,cost)=>{for(let d=0;d<6;d++){const nb=MAP.nbrFlat[cell*6+d];if(nb<0)continue;const t=MAP.T[nb];if(!t||seen[i*N+nb]||(tb&&tb[nb]))continue;const o=owner[nb];if(o!==-1&&o!==i&&t>=2&&!(past&&past(i,nb,o)))continue;hpush(heap,[cost+STEP[t]/list[i].w,rk?rk[i]:i,nb]);}};
  list.forEach((x,i)=>{if(owner[x.cap]===-1){owner[x.cap]=i;held[i]++;}else if(!x.seat)return;grown[i]=1;seen[i*N+x.cap]=1;});
  list.forEach((x,i)=>{if((owner[x.cap]===i||x.seat)&&grown[i])expand(i,x.cap,0);});
  while(heap.length){
    const e=hpop(heap),i=un?un[e[1]]:e[1],cell=e[2];
    if(grown[i]>=list[i].budget||seen[i*N+cell])continue;
    seen[i*N+cell]=1;
    if(MAP.T[cell]>=2){const o=owner[cell];if(o===-1){if(shut&&shut.has(cell))continue;owner[cell]=i;grown[i]++;held[i]++;}
      else if(o!==i&&past&&past(i,cell,o)){grown[i]++;if(!list[i].gone){held[o]--;owner[cell]=i;held[i]++;}}
      else if(o!==i||(pre[cell]&&list[i].cm))continue;}
    expand(i,cell,e[0]);
  }
  return {owner,grown,held};
}
/* The land after war and hand-overs: each hex they moved goes to its new holder, and every other hex stays where the
   layout before them (base) has it. Until 20 Nov 2026 every nation was grown again from its capital instead, its budget
   cut by the hexes it had lost. A hex taken that cut a nation's land in two left the land behind it out of reach of its
   capital: those hexes fell back to unclaimed (claims further out stayed, being held), and the core grew the same number
   somewhere else instead. A hex given back did the same, a claimed core having no way through land it holds by an event.
   So a nation lost every hex a conquest cut off, and land an army could have marched on went blank (bug report, The
   Wandering Isles against Tocantins). The checks of each event already read the hex's holder from base, so they agree. */
function landMoved(base,over,L){
  const owner=base.owner.slice(),held=new Int32Array(L);
  for(const [c,i] of over)owner[c]=i;
  for(let c=0;c<owner.length;c++){const o=owner[c];if(o>=0)held[o]++;}
  return {owner,grown:base.grown,held};
}
/* The land when the capital moves (24 December 2026, bug report VIT-71C8R: "when I captured the capital, while other
   cities still remained, the territory simply ceased to exist"). A core grows from the capital, so a government that
   fled to its next city (wrRewrite) took its core along: the land round the old capital went back to nobody, and with
   it every hex the attacker had taken there, as a conquest counts only against the nation that held the hex. A
   capital's fall moves the capital's hex and no other now: the core stays where it grew, and the new capital grows one
   of its own on free land, so there is a ring round it to take when it is besieged in its turn.
   A capital that fell before SEAT_AT had its land laid out the old way since, and others may have settled there: that
   layout stands, and the old core comes back only on what is still free.
   A capital its own government moves (2 January 2027, 2027-01-13-move-capital.js) takes no land along and gains none: the
   core stays where it grew, and the city that becomes the capital is held as the city it was. */
const SEAT_AT=Date.UTC(2026,11,25);
/* since when nation n's land is what it is: its last move to another region, or the last time it woke from a sleep */
const landFrom=n=>Math.max(n.mvAt||0,Array.isArray(n.dorm)&&n.dorm.length?n.dorm[n.dorm.length-1].b||0:0);
/* the capitals nation n's own government left for another of its cities (n.cpm), oldest first, since its land last began:
   {c: the hex it left, s: since when the capital stood there, t: when it left} */
const CAP_MV0=[];
function capMoves(n){
  const L=n&&!n.npc&&Array.isArray(n.cpm)?n.cpm:CAP_MV0;if(!L.length)return CAP_MV0;
  const from=Math.max(landFrom(n),n.founded||0);return L.filter(m=>m.t>from);
}
/* the hex nation n's own core grows from: its first capital, or the one it has */
function capHome(n){const M=capMoves(n);return M.length?M[0].c:cellOf(n&&n.loc);}
/* the falls that moved nation x's capital, oldest first, since its land last began (founded, moved region, or woke) */
function capFalls(x,FL){
  const n=x.n,f=n.founded||0,from=landFrom(n);
  return FL.filter(F=>F.ni&&F.d===x.id&&(F.df?F.df===f:f<=F.ft)&&F.ft>from);
}
/* the hexes x's cores grow from, [hex, when], in the order they grow: the first with every other nation's core, the
   others after them, on free land. The first is the capital it had at SEAT_AT, or its first one since. L: every time the
   capital went, oldest first, by a fall or (v) by its own government: where that took it no core grows, and only the one
   it has now is among them, marked 1, held since it became a city */
function capSeats(x,L){
  let k=L.findIndex(F=>F.ft>=SEAT_AT);if(k<0)k=L.length;
  const at=[...L.map(F=>F.c),x.cap],seen=new Set(),out=[];
  for(const j of [k,...at.keys()]){
    const c=at[j],v=j>k&&L[j-1].v;if(seen.has(c)||v&&c!==x.cap)continue;seen.add(c);
    if(v){const q=(Array.isArray(x.n.cities)?x.n.cities:[]).find(q=>q&&q.c===c);out.push([c,q&&q.t||0,1]);}
    else out.push([c,j<k?L[j].ft:j?L[j-1].ft:0]);
  }
  return out;
}
/* the capitals of nation x until now, as the map of this moment (TERR_AT; null: now) needs them: falls, those it lost; mvs,
   those its government left; seats, where its cores grow; since0, since when the first of them stood, while the record
   knows only the last (capSince). At a moment before a move the capital is the one it had then (stood: since when). FM: the
   falls that moved a capital, up to that moment */
function capPast(x,FM){
  if(x.npc||x.id==='draft')return;
  let M=capMoves(x.n);const F=FM.length?capFalls(x,FM):CAP_MV0;
  if(M.length){x.since0=M[0].s;
    if(TERR_AT!=null&&M[M.length-1].t>TERR_AT){
      const E=[...capFalls(x,wrFallsAt(null)).map(f=>({c:f.c,t:f.ft})),...M].filter(m=>m.t>TERR_AT).sort((a,b)=>a.t-b.t)[0];
      x.cap=E.c;if(E.s)x.stood=E.s;M=M.filter(m=>m.t<=TERR_AT);}
  }
  if(F.length)x.falls=F;if(M.length)x.mvs=M;
  if(F.length||M.length)x.seats=capSeats(x,M.length?[...F,...M.map(m=>({c:m.c,ft:m.t,v:1}))].sort((a,b)=>a.ft-b.ft):F);
}
/* one more core for nation i, round hex cap: laid out as if its other cores were not there (they may overlap), held what
   it holds beside them, and taken up where base is free (open: hexes of a computer nation that had fallen by then are) */
function growSeat(base,i,x,cap,held,shut,open){
  const free=o=>o===-1||!!open&&open(o),over=new Map();base.owner.forEach((o,c)=>{if(!free(o)&&(o!==i||c===x.cap||held.get(c)===i))over.set(c,o===i?0:1);});
  const g=grow([{cap,budget:CORE_HEXES,w:x.w,cm:true,seat:1},{cap:-1,budget:0,w:1}],over,shut).owner;
  g.forEach((o,c)=>{if(o===0&&free(base.owner[c])){base.owner[c]=i;base.grown[i]++;base.held[i]++;}});
}
/* Computer nations fall too (31 December 2026, npc-falls.js): the capital of one is besieged and stormed like a player's
   (wrSiegeWhy), and with it the nation is gone from the region for good. allNations() leaves it out from that moment, and
   its land opens. territory() still lays it out where it stood, last in its list (npcLaid), until the borders are drawn:
   the cores round it stay where they were, so land taken in other wars stays taken, and what was won from it before the
   fall can still be told from what was not. After that its own hexes are nobody's, those it had taken go back to the
   nations it took them from, and those taken from it are the takers' own (npcSettle). */
function npcLaid(FL){
  const out=[],seen=new Set();
  for(const F of FL){
    const n=NPC_SET.has(F.d)&&!seen.has(F.d)?NPC_BY_ID[F.d]:null,cap=n?cellOf(n.loc):-1;if(cap<0)continue;seen.add(F.d);
    const pop=typeof ppNpcBase==='function'?ppNpcBase(n,F.ft):popNow(n,F.ft);
    out.push({id:F.d,n,cap,pop,npc:true,budget:npcLandOf(n,pop),w:npcWeight(pop),gone:F.ft,by:F.a,seat:1});
  }
  return out;
}
function npcSettle(g,id,base,over,how,nat,spoil){
  for(const [c,o] of over){
    const b=nat.has(c)?nat.get(c):base.owner[c];
    if(o===g){if(b>=0&&b!==g){over.set(c,b);how.set(c,1);nat.set(c,b);}}
    else if(b===g&&how.get(c)===2){how.set(c,1);nat.set(c,o);spoil.set(c,id);}
  }
}
/* hex c, held since t, lies within reach of a capital x had then and has lost, or left, since */
const capReached=(x,c,t)=>!!x.falls&&x.falls.some(F=>F.ft>=SEAT_AT&&t<=F.ft&&hexDist(c,F.c)<=CAP_REACH)||!!x.mvs&&x.mvs.some(m=>t<=m.t&&hexDist(c,m.c)<=CAP_REACH);
/* when a nation's capital took its place: its founding, or its settling since (n.capAt), which since the founding
   edict can come hours later. A claim made before then stays, even within 2 hexes of the capital; the later of the
   two counts, so a record cannot date its capital back before its founding. */
const capSince=n=>Math.max(n.founded||0,n.capAt||0);
/* Hidden nations (mod/<uid> hidden, by a moderator): their records stay out of S.world, so they leave every page,
   list, ranking, war and trade, but not the map. HIDN.w keeps them for the land alone: territory() draws each as a
   grey "Hidden nation" (hidMask: no name, flag, colour, badge, city or province names), so nobody can claim, settle
   or found a city on its land while it is hidden, and nothing has to move back when it is shown again. One that falls
   dormant lets its land go like any other (sharedNow). Nobody can attack it, and it attacks nobody, until then. */
var HIDN={w:{}};
const HID_NAME='Hidden nation',HID_FLAG={p:'tri-h',c:['#8C9196','#B4B8BC','#8C9196'],e:'none',ec:'#B4B8BC'},hidMemo=new WeakMap();
function hidMask(n){
  let m=hidMemo.get(n);if(m)return m;
  m={...n,name:HID_NAME,pretitle:'Nation',capital:'Capital',demonym:'',motto:'',flag:HID_FLAG,_hid:1};
  delete m.mapc;delete m.cz;delete m.prov;
  m.cities=(Array.isArray(n.cities)?n.cities:[]).map(c=>({...c,nm:'A city'}));
  hidMemo.set(n,m);return m;
}
function hidDoc(id){return (typeof id==='string'&&HIDN.w[id])||null;}
/* this player's own nation is hidden: it plays on, but goes to war with nobody until it is shown again */
function iAmHidden(){return !OBS&&!!S.uid&&!!(S.mod&&S.mod[S.uid]&&S.mod[S.uid].hidden);}
const HID_WAR='Your nation is hidden while the moderators look into a report, so its army stays at home until it is shown again.';
/* ── facts worked out once per pass (2026-11-20) ──
   Drawing a page (render), a map (drawMap) or the map's panel asks the same questions many times over: who is at war
   with whom (once for each nation, from several layers), who is protected, which land can be claimed, who holds which
   city, how the land is shared out. Each answer had a memo already, but checking it meant building its key from every
   nation's record again, hundreds of times for one picture: with 60 nations in a region that was 4-7 ms of every map
   drawn on a laptop, 40-55 ms on a phone, and much of the World map page's first draw. Inside a pass (passRun, round
   the outermost of those calls) each answer is kept the first time it is asked (passGet), and dropped when the pass
   ends. A save (commit) during a pass forgets what was kept, and so does a new record: S.nation, S.world or the hidden
   nations swapped for other objects. Outside a pass everything is worked out as before. */
const PASS={d:0,m:null,n:null,w:null,h:null};
function passHid(){try{return HIDN.w;}catch(e){return null;}}
function passRun(f,self,args){
  if(!PASS.d){PASS.m=new Map();PASS.n=S.nation;PASS.w=S.world;PASS.h=passHid();}
  PASS.d++;try{return f.apply(self,args);}finally{if(!--PASS.d)PASS.m=null;}
}
/* the answer to question q about k (a string, or an object such as a territory) in this pass; make works it out */
function passGet(q,k,make){
  const m=PASS.m;if(!m)return make();
  if(PASS.n!==S.nation||PASS.w!==S.world||PASS.h!==passHid()){m.clear();PASS.n=S.nation;PASS.w=S.world;PASS.h=passHid();}
  let a=m.get(q);if(!a)m.set(q,a=new Map());if(a.has(k))return a.get(k);const v=make();a.set(k,v);return v;
}
function passForget(){if(PASS.m)PASS.m.clear();PASS_K.m=null;}
/* f in a pass whose answers are kept for the next call as well, for as long as the region's records are the same and for
   PASS_KEEP ms at most: the tooltip under a moving mouse asks who holds what, whose cities are where and who may be
   attacked for every hex it crosses, and worked all of it out again some ten times a frame (30 December 2026) */
const PASS_KEEP=1000,PASS_K={m:null,n:null,w:null,h:null,at:0};
function passKept(f,self,args){
  if(PASS.d)return f.apply(self,args);
  const K=PASS_K,now=performance.now(),h=passHid();
  if(!K.m||K.n!==S.nation||K.w!==S.world||K.h!==h||now-K.at>PASS_KEEP){K.m=new Map();K.n=S.nation;K.w=S.world;K.h=h;K.at=now;}
  PASS.d=1;PASS.m=K.m;PASS.n=K.n;PASS.w=K.w;PASS.h=h;
  try{return f.apply(self,args);}finally{if(!--PASS.d)PASS.m=null;}
}
const terrCache=new Map();
var TERR_LAP=null,FADE_LAPM={sig:null,v:null};
/* the hexes whose turn to lapse has come on a fading nation's record (dormant decay: fadePlan), hex → [{id, t: when}, …],
   one for each nation that has it on record; worked out again only when a lapse moves on. A record keeps a hex its
   nation has lost (to an earlier claim, in war, in a land deal), so territory() lets go only of those it still held. */
function fadeLapFor(list,now){
  let sig='';const hits=[];
  for(const x of list){if(x.npc||x.hid||x.id==='draft')continue;const p=fadePlan(x.n,x.cap,now);if(p&&p.k>0){hits.push([x,p]);sig+=x.id+':'+p.k+':'+p.z+':'+p.M+'.';}}
  if(!hits.length)return null;if(sig===FADE_LAPM.sig&&FADE_LAPM.v)return FADE_LAPM.v;
  const FP=new Map(),lap=new Map();for(const [x,p] of hits){FP.set(x.id,p);for(let j=0;j<p.k;j++){const c=p.cells[j],L=lap.get(c),l={id:x.id,t:p.at(j)};if(L)L.push(l);else lap.set(c,[l]);}}
  FADE_LAPM={sig,v:{FP,lap}};return FADE_LAPM.v;
}
/* the entry of nation id among those of one hex (fadeLapFor), or null */
function lapOf(L,id){if(L)for(const l of L)if(l.id===id)return l;return null;}
/* the capitals within 2 hexes of each hex that has one, as places in list: every claim in the region was measured
   against every capital for it, 4 million distances and most of the time a new land map took (25 December 2026) */
function capsNear(list){
  const C=MAP.COLS,N=MAP.N,m=new Map();
  list.forEach((x,j)=>{const r=Math.floor(x.cap/C),q=x.cap%C;
    for(let a=-2;a<=2;a++)for(let b=-3;b<=3;b++){const c=(r+a)*C+((q+b)%C+C)%C;if(c<0||c>=N||hexDist(c,x.cap)>2)continue;const l=m.get(c);if(!l)m.set(c,[j]);else if(!l.includes(j))l.push(j);}});
  return m;
}
/* Land a nation asleep now had lost or given away before it slept (30 December 2026, the day the first nations slept). A
   sleeper leaves the map with all it held (dormSift), so a conquest from it found nobody to take the hex from and was
   passed over: the land went blank under the nation that had won it (bug report, The Wandering Isles: 366 hexes; some
   1,980 of 29 nations in all). The same went for land it had sold or handed over (31 December), which is on its own
   record alone (n.bx: readConquests). Both are judged by the sleeper's own record now, and stay with whoever has them.
   sleptRec: the record of nation id (n) if it has slept since moment t: asleep now (z null), or woken since, its land begun
   anew: z is then what its record keeps of that sleep and of the land before it (dormWake) */
function dormNow(){try{return DORM.w;}catch(e){return null;}}/* the records of the nations asleep now */
function sleptRec(id,t){
  const w=(dormNow()||{})[id],n=w||(id===myId()?S.nation:S.world&&S.world[id]);if(!n||(n.founded||0)>t)return null;
  let z=null;if(Array.isArray(n.dorm))for(const e of n.dorm)if(e&&e.b>t&&(!z||e.b<z.b))z=e;
  return z||w?{n,z}:null;
}
/* the conquests of ev made from such nations, in a war on record or without one where none was needed, and the hexes they
   gave to others. at: by hex; of: by event, {e, d: the sleeper, on: all that happened to the hex, ct: the first time the
   sleeper is known to have held it (Infinity: never, as with its core), cq: the last time it got it from another nation
   before then (0: never), cap: its capital, or the first it had, where its core is (capHome), a and b: when that life of its land began and ended, z: when it fell asleep}.
   One the sleeper had back before it slept, won or handed over, is left out: the hex went with it. Kept for as long as the
   records are the same (ev.rd), a copy of the entries made for a region's story included */
const SLEPT0={at:new Map(),of:new Map(),sig:''},sleptMemo=new WeakMap(),SLEPT_CORE=6;
function sleptWins(ev){
  const w=dormNow();if(!w)return SLEPT0;
  const key=ev.rd||ev,m=sleptMemo.get(key);if(m&&m.w===w&&m.sig===ev.sig)return m.v;
  const at=new Map(),of=new Map(),recs=new Map();let h=0;
  /* what the sleeper's record says of its land: when it first claimed each hex, and when it took it in war */
  const land=(D,id)=>{let r=recs.get(D.z||D.n);if(!r){r={cl:new Map(),cq:new Map()};recs.set(D.z||D.n,r);
    if(D.z){for(const q of Array.isArray(D.z.w)?D.z.w:[]){if(q[1])r.cl.set(q[0],q[1]);if(q.length>2)r.cq.set(q[0],q.slice(2));}return r;}
    for(const q of Array.isArray(D.n.claims)?D.n.claims:[])if(q&&!(r.cl.get(q.c)<=q.t))r.cl.set(q.c,q.t);
    for(const q of Array.isArray(D.n.conq)?D.n.conq:[])if(q&&!q.n){const l=r.cq.get(q.c);if(l)l.push(q);else r.cq.set(q.c,[q]);}}return r;};
  for(const e of ev.list){
    if(e.claim||e.npc||e.saaveriReturn||e.haaleshGrant)continue;
    const d=e.bx?(e.fr===e.src&&e.o!==e.src?e.fr:null):e.d;if(typeof d!=='string'||!e.bx&&!(e.t>=FIX_EPOCH))continue;
    const D=sleptRec(d,e.t);if(!D)continue;const n=D.n,z=D.z;
    if(!e.bx){if(wrShielded(n,e.t))continue;
      if(e.w!=='~abandoned'&&e.w!=='~fade'&&!warCovers(e.src,d,e.t)&&!(e.w&&(warCovers(e.src,e.w,e.t)||warCovers(e.w,d,e.t))))continue;}
    const r=land(D,d),ct=r.cl.get(e.c),b=z?z.b:Infinity;let a=0;if(Array.isArray(n.dorm))for(const q of n.dorm)if(q&&q.b<=e.t&&q.b>a)a=q.b;
    const got=z?r.cq.get(e.c)||[]:(r.cq.get(e.c)||[]).filter(q=>sealed(d,q,n)).map(q=>q.t);
    const x={e,d,on:[],ct:ct<=e.t?ct:Infinity,cq:0,cap:z?(Number.isInteger(z.h)?z.h:Number.isInteger(z.c)?z.c:-1):capHome(n),a,b,z:z?z.z||Math.min(z.b,z.a+FADE.dormant*DAY):dozeAt(n),got:got.filter(t=>t>a&&t<b)};
    const l=at.get(e.c);if(l)l.push(x);else at.set(e.c,[x]);
  }
  if(at.size)for(const e of ev.list){const l=at.get(e.c);if(l)for(const x of l){x.on.push(e);if(e.bx&&e.o===x.d&&e.t>x.a&&e.t<x.b)x.got.push(e.t);}}
  for(const [c,l] of at){
    const k=l.filter(x=>!x.got.some(t=>t>x.e.t));if(k.length)at.set(c,k);else at.delete(c);
    for(const x of k){for(const t of x.got){if(t<x.ct)x.ct=t;if(t>x.cq)x.cq=t;}of.set(x.e,x);h=(Math.imul(h,31)+c*7+x.e.t%1e9)|0;}
  }
  const v=of.size?{at,of,sig:of.size+'.'+h}:SLEPT0;sleptMemo.set(key,{w,sig:ev.sig,v});return v;
}
/* what a nation that wakes keeps of the land it had (dormWake), so that what others won or got from it stays theirs: the
   hexes it had given away (bx), and for each hex it lost [hex, when it first claimed it (0: never), when it took it in war…] */
const SLEPT_KEEP=4000;
function sleptKeep(n,id){
  const bx=(Array.isArray(n.bx)?n.bx:[]).filter(e=>e&&e.fr===id&&e.to!==id),hex=new Set(bx.map(e=>e.c)),cl=new Map(),cq=new Map(),w=[];
  for(const o of [S.world,dormNow()])for(const k in o||{})if(k!==id&&o[k]&&Array.isArray(o[k].conq))for(const e of o[k].conq)if(e&&e.d===id)hex.add(e.c);
  if(!hex.size)return {bx,w};
  for(const e of Array.isArray(n.claims)?n.claims:[])if(e&&hex.has(e.c)&&!(cl.get(e.c)<=e.t))cl.set(e.c,e.t);
  for(const e of Array.isArray(n.conq)?n.conq:[])if(e&&!e.n&&hex.has(e.c)&&sealed(id,e,n)){const l=cq.get(e.c);if(l)l.push(e.t);else cq.set(e.c,[e.t]);}
  for(const c of hex)if(cl.has(c)||cq.has(c))w.push([c,cl.get(c)||0,...(cq.get(c)||[]).slice(-6)]);
  return {bx,w:w.slice(-SLEPT_KEEP)};
}
/* a claim (q) made on the hex of event x while a nation held it, the sleeper or whoever had it from the sleeper, up to the
   sleep: it never counted, and does not start to. Nor does one by the nation that took it, which had to win or be given the
   hex all the same (beside the sleeper's capital), unless the sleeper had got the hex from another nation. op: when a hex
   given away lapsed from the nation it went to, and lay open (0: never; territory) */
const sleptDead=(x,q)=>q.t>x.e.t?q.t<x.z&&!(x.op&&q.t>=x.op-6e4):x.ct<q.t||q.o===x.e.o&&!x.cq;
/* a claim made once the hex had gone blank, by a nation that had won it or been handed it before: its own already */
const sleptMine=(x,q)=>x.on.some(f=>!f.claim&&f.o===q.o&&f.t>=x.e.t&&f.t<q.t);
/* the sleeper's record says it could hold the hex of conquest x: by a claim, by an event, or as its core. The referee knows no
   land map, so a conquest alone does not say so */
const sleptHad=x=>x.ct<Infinity||x.cq>0||x.cap>=0&&hexDist(x.e.c,x.cap)<=SLEPT_CORE;
/* whether a sleeper held the hex of event x when it was taken or given, though nation X holds it here, by the records: 1, the
   sleeper had got it from X before; 2, X's core has grown over it since the sleeper left the map; 0, it did not, or X has
   claimed it since it lay open */
function sleptHeld(x,X){
  let s=-1;for(const f of x.on)if(f.o===X.id&&f.t>s&&(f.claim?!sleptDead(x,f):f.t<x.e.t))s=f.t;
  for(const c of !X.npc&&Array.isArray(X.n.cities)?X.n.cities:[])if(c.c===x.e.c)s=Math.max(s,c.t||0);
  if(x.cq&&x.cq>s)return 1;return s<0&&sleptHad(x)?2:0;
}
function territory(extra){
  syncReclaims();
  const now=Date.now(),list=[];
  for(const x of allNations()){if(extra&&x.me)continue;if(TERR_AT!=null&&!x.npc&&(x.n.founded||0)>TERR_AT)continue;const cap=cellOf(x.n.loc);if(cap<0)continue;list.push({id:x.id,n:x.n,cap,pop:x.npc&&typeof ppNpcBase==='function'?ppNpcBase(x.n,now):popNow(x.n,now),me:!!x.me,npc:!!x.npc});}
  if(S.mode!=='local')for(const id of Object.keys(HIDN.w)){if(id===S.uid)continue;const n=hidMask(HIDN.w[id]);if(TERR_AT!=null&&(n.founded||0)>TERR_AT)continue;const cap=cellOf(n.loc);if(cap<0)continue;list.push({id,n,cap,pop:popNow(n,now),me:false,hid:true});}
  if(extra){const cap=cellOf(extra.loc);if(cap>=0)list.push({id:extra.id,n:extra.n,cap,pop:extra.pop,me:true});}
  list.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  /* a nation whose capital fell (war, round two) is off the map from that moment: what its enemies took from it stays
     theirs (the spoils, below), the rest of its land is free. A capital lost while the nation had another city only moved
     its government (the capital moves: the records as read have it at its new city), so it does not count here */
  const FL=wrEndsAt(TERR_AT),FM=wrFallsAt(TERR_AT).filter(F=>F.ni),MV=new Map(FM.map(F=>[F.c,F]));
  if(FL.length)for(let i=list.length-1;i>=0;i--){const x=list[i];if(!x.hid&&wrFellOf(x.id,x.n,FL))list.splice(i,1);}
  for(const x of list)capPast(x,FM);
  for(const x of list){x.cm=!x.npc&&(x.id==='draft'||Array.isArray(x.n.claims));x.budget=x.cm?CORE_HEXES:x.npc?npcLandOf(x.n,x.pop):budgetOf(x.pop);x.w=x.npc?npcWeight(x.pop):weightOf(x.pop);x.col=nationColor(x.n);}
  const ev=collectConquests(TERR_AT),slept=sleptWins(ev);
  /* dormant decay: the hexes whose turn to lapse has come (fadeLapFor) */
  let FL0=null;if(TERR_AT==null)try{FL0=fadeLapFor(list,now);}catch(e){FL0=null;}
  const FP=FL0?FL0.FP:new Map(),lap=FL0?FL0.lap:new Map();
  TERR_LAP=lap;
  /* a capital on another nation's earlier claim does not stand: that nation is off the map until it settles again */
  const wrong=capWrong(list,ev);
  if(wrong.size)for(let i=list.length-1;i>=0;i--)if(wrong.has(list[i].id))list.splice(i,1);
  const csig=list.map(x=>x.npc||!Array.isArray(x.n.cities)?'':x.n.cities.map(c=>c.c).join('.')).join(',');
  const key=list.map(x=>x.id+'@'+x.cap+'#'+x.budget+'~'+x.w.toFixed(2)+x.col+(x.me?'*':'')+(x.cm?'c':'')+(x.n.grc&&x.n.grc.t?'g'+x.n.grc.t:'')+(x.n.shd?'s'+x.n.shd:'')+(x.seats?'^'+x.seats.join('.'):'')+(x.mvs?'%'+x.mvs.map(m=>m.c+':'+m.s+':'+m.t).join('.'):'')).join('|')+'|'+ev.sig+'|'+csig+(FL.length?'|F'+FL.map(f=>f.id).join('.'):'')+(TERR_AT==null?'':'@'+TERR_AT)+(wrong.size?'|w'+[...wrong.keys()].join('.'):'')+(wrong.pend&&wrong.pend.size?'|p'+[...wrong.pend].join('.'):'')+(typeof fcSig==='function'?'|'+fcSig():'')+(FP.size?'|L'+[...FP].map(([id,p])=>id+':'+p.k).join('.'):'')+(slept.sig&&'|z'+slept.sig);
  const TC=TERR_AT==null?terrCache:atlasCache,hit=TC.get(key);
  if(hit){hit.list.forEach((x,i)=>{x.n=list[i].n;x.pop=list[i].pop;});return hit;}
  /* the computer nations that fell, last in the list until the borders are drawn (npcLaid). late: when each hex held
     before any core grows was taken up */
  const real=list.length,late=new Map();
  if(FL.length)for(const x of npcLaid(FL)){x.late=late;list.push(x);}
  if(list.length>real)for(const x of list)if(!x.npc)x.since=x.id==='draft'?Infinity:x.since0||capSince(x.n);
  const N=MAP.N,L=list.length,byId=Object.fromEntries(list.map((x,i)=>[x.id,i]));
  const isCap=new Uint8Array(N);list.forEach(x=>{if(!x.gone)isCap[x.cap]=1;});
  const cityOver=new Map();
  list.forEach((x,i)=>{if(x.npc||!Array.isArray(x.n.cities))return;for(const c of x.n.cities){const cc=c.c;if(TERR_AT!=null&&(c.t||0)>TERR_AT)continue;if(!(cc>=0&&cc<N)||isCap[cc]||MAP.T[cc]<2||cityOver.has(cc)||hexDist(cc,x.cap)>CAP_REACH&&!capReached(x,cc,c.t||0))continue;cityOver.set(cc,i);late.set(cc,c.t||0);}});
  for(const [c,id] of RECL.owner){const i=byId[id];if(i===undefined||isCap[c]||cityOver.has(c))continue;if(TERR_AT!=null&&(RECL.time.get(c)||0)>TERR_AT)continue;cityOver.set(c,i);late.set(c,RECL.time.get(c)||0);}
  /* a core that stays where it grew: the capitals since were cities then, held beside it */
  list.forEach((x,i)=>{if(x.seats&&x.seats[0][0]!==x.cap)for(const [c,t,v] of x.seats)if((v||t>=SEAT_AT)&&!cityOver.has(c)){cityOver.set(c,i);late.set(c,t);}});
  /* claims are held from the moment they are made, before any core grows, so a later core or a
     growing computer nation cannot take them; a claim under the claimer's own later city still counts */
  const used=new Int32Array(L),how=new Map(),nat=new Map(),near=capsNear(list);
  /* hexes taken over from a neglected nation (dormant decay, w '~fade'): the earliest take-over of each, so that a claim
     made on it afterwards does not count, and the taker keeps it when its old holder's claim lapses */
  const fadeTk=new Map();for(const e of ev.list)if(e.w==='~fade'&&!e.claim&&!e.npc&&!e.bx){const v=fadeTk.get(e.c);if(!v||e.t<v.t)fadeTk.set(e.c,{t:e.t,o:e.o});}
  /* a lapse is an event like the others, in its turn: the hex goes from the fading nation that holds it at that moment, and
     from no other (25 December 2026, the first day any land lapsed). Until then every claim, conquest and hand-over from before the
     lapse was set aside, so land another nation had claimed first, taken in war or bought went blank under it.
     fell: what did lapse, hex → {id, t}. A hex that anything but claims touches is settled with the conquests, further down
     (lapWar), and so are the claims made on it since (lapLate). set0: hexes held as cities, which never lapse */
  const fell=new Map(),lapWar=new Set(),lapLate=new Set(),set0=lap.size?new Set(cityOver.keys()):null;
  if(lap.size)for(const e of ev.list)if(!e.claim&&lap.has(e.c))lapWar.add(e.c);
  /* the lapse of hex c due by t, from the nation whose claim holds it; a claim's own time may be up to a minute out */
  const lapDue=(c,t)=>{const i=cityOver.get(c);if(i===undefined||set0.has(c))return null;const l=lapOf(lap.get(c),list[i].id);return l&&t>=l.t-6e4?l:null;};
  /* again: hexes that had gone blank under a nation when the one they were taken from fell asleep, and that it claimed once
     more (sleptMine): those claims cost no land credit */
  const again=new Set();
  const letGo=(c,l)=>{if(!again.has(c))used[cityOver.get(c)]--;cityOver.delete(c);how.delete(c);nat.delete(c);fell.set(c,l);};
  if(slept.sig)for(const [c,l] of slept.at)for(const x of l){const L=x.e.bx&&lap.size?lapOf(lap.get(c),x.e.o):null;x.op=L&&L.t>x.e.t?L.t:0;}
  /* a conquest from a nation this region has no record of any more (it moved to another region, after a sleep or not, or it
     was deleted): the referee's seal names it, so the hex was won, and it stays won while nobody else holds it */
  const leftHere=e=>!!S.db&&S.mode==='world'&&e.t>=SEAL2_AT&&typeof e.d==='string'&&byId[e.d]===undefined&&!e.d.startsWith('npc-')&&!docOf(e.d)&&!hidDoc(e.d)&&!dormRec(e.d);
  /* the capitals their governments have left since: what others claimed beside one while it stood there still does not count */
  const left=list.flatMap((x,j)=>(x.mvs||CAP_MV0).map(m=>({cap:m.c,j,m}))),nearL=left.length?capsNear(left):null;
  const claimFits=(oi,e)=>(inReach(list[oi],e.c)||capReached(list[oi],e.c,e.t))&&!(near.get(e.c)||[]).some(j=>{const y=list[j];return j!==oi&&!(y.gone&&e.t>y.gone)&&e.t>Math.max(y.stood||capSince(y.n),y.falls?y.falls[y.falls.length-1].ft:0);})
    &&!(nearL&&(nearL.get(e.c)||[]).some(k=>{const q=left[k];return q.j!==oi&&e.t>q.m.s&&e.t<=q.m.t;}));
  const paid=new Set();
  for(const e of ev.list){
    if(!e.claim)continue;const oi=byId[e.o];if(oi===undefined||!list[oi].cm)continue;
    if(fadeTk.size){const F=fadeTk.get(e.c);if(F&&F.o!==e.o&&e.t>F.t)continue;}
    const Z=slept.sig?slept.at.get(e.c):null;if(Z&&Z.some(x=>sleptDead(x,e)))continue;
    const mine=!!Z&&Z.some(x=>sleptMine(x,e));
    if(lap.size&&lap.has(e.c)){const l=lapDue(e.c,e.t);if(l){if(l.id===e.o)continue;if(lapWar.has(e.c)){lapLate.add(e);continue;}letGo(e.c,l);}}
    /* a claim under a capital that stands only until the claim's server time is read (capWrong's pend) holds no land
       yet, but keeps its credit until that time says the capital came first */
    if(isCap[e.c]&&wrong.pend&&wrong.pend.has(e.src+':'+e.c)&&claimLand(e.c))used[oi]++;
    /* a city on land its nation had claimed keeps its credit when it becomes the capital, as under any other city */
    if(isCap[e.c]&&list[oi].cap===e.c&&list[oi].mvs&&!paid.has(oi)&&claimLand(e.c)&&list[oi].seats.some(([c,,v])=>v&&c===e.c)){paid.add(oi);if(mine)again.add(e.c);else used[oi]++;}
    if(!(e.c>=0&&e.c<N)||isCap[e.c]||!claimLand(e.c))continue;
    if(cityOver.has(e.c)){if(cityOver.get(e.c)===oi&&!how.has(e.c)){if(mine)again.add(e.c);else used[oi]++;how.set(e.c,1);nat.set(e.c,oi);}continue;}
    if(!claimFits(oi,e))continue;
    cityOver.set(e.c,oi);late.set(e.c,e.t);how.set(e.c,1);nat.set(e.c,oi);if(mine)again.add(e.c);else used[oi]++;
  }
  for(const c of lap.keys())if(!lapWar.has(c)){const l=lapDue(c,Infinity);if(l)letGo(c,l);}
  /* the spoils of a fallen nation: each hex taken from it before its capital fell stays with the nation that took it, as
     its own land, whatever becomes of the fallen nation's record (founded again elsewhere, or gone). A computer nation's
     are settled at its fall, among the conquests (npcSettle) */
  const spoil=new Map(),spoilEv=new Set(),FP0=list.length>real?FL.filter(F=>!NPC_SET.has(F.d)):FL;
  if(FP0.length)for(const e of ev.list){
    if(e.claim||e.bx||e.npc)continue;const F=wrSpoilOf(e,FP0);if(!F)continue;spoilEv.add(e);
    const oi=byId[e.src];if(oi===undefined||!(e.c>=0&&e.c<N)||isCap[e.c]||MAP.T[e.c]<2)continue;
    if(cityOver.has(e.c)&&!spoil.has(e.c))continue;
    cityOver.set(e.c,oi);how.set(e.c,1);nat.set(e.c,oi);spoil.set(e.c,F.d);
  }
  /* land a nation on the map took from one asleep: no core grows onto it, as none did while the sleeper held it, or the
     nation whose core had spread there would lose those hexes to the captor and end smaller than it was */
  const shut=slept.sig?new Set([...slept.at].filter(([,l])=>l.some(x=>byId[x.e.o]!==undefined&&sleptHad(x))).map(([c])=>c)):null;
  const base=grow(list.map(x=>x.seats&&x.seats[0][0]!==x.cap?{...x,cap:x.seats[0][0],seat:1}:x),cityOver.size?cityOver:null,shut);
  for(const [i,c,t] of list.flatMap((x,i)=>x.seats?x.seats.slice(1).filter(q=>!q[2]).map(([c,t])=>[i,c,t]):[]).sort((a,b)=>a[2]-b[2]))growSeat(base,i,list[i],c,cityOver,shut,L>real?o=>!!list[o].gone&&list[o].gone<t:null);
  const over=new Map(cityOver),rate=new Map(),tk=new Float64Array(N);let moved=false;
  /* the lapses of hex c due by t, among the conquests: a hex the fading nation claimed becomes nobody's, one it had taken
     goes back to the nation it was taken from, and what is its core or its city stays */
  const lapse=(c,t)=>{
    for(let k=lap.get(c).length;k>0;k--){
      const i=over.has(c)?over.get(c):base.owner[c],l=i>=0?lapOf(lap.get(c),list[i].id):null;if(!l||t<l.t)return;
      const b=nat.has(c)?nat.get(c):base.owner[c];if(b===i&&(set0.has(c)||!cityOver.has(c)))return;
      if(b===i){over.set(c,-1);how.delete(c);nat.delete(c);if(!spoil.has(c)&&!again.has(c))used[i]--;}else{over.set(c,b);how.set(c,1);nat.set(c,b);}
      tk[c]=0;fell.set(c,l);moved=true;
    }
  };
  /* when each nation last woke from a sleep: its land began anew then, without what it had been handed before */
  const woke=list.map(x=>Array.isArray(x.n.dorm)&&x.n.dorm.length?x.n.dorm[x.n.dorm.length-1].b||0:0);
  const ends=list.slice(real).map((x,j)=>[x.gone,real+j]).sort((a,b)=>a[0]-b[0]);
  const settle=t=>{while(ends.length&&t>ends[0][0]+1000){const g=ends.shift()[1];npcSettle(g,list[g].id,base,over,how,nat,spoil);}};
  for(const e of ev.list){
    if(ends.length)settle(e.t);
    if(e.claim&&!lapLate.has(e)||spoilEv.has(e))continue;
    if(!(e.c>=0&&e.c<N)||isCap[e.c]||MAP.T[e.c]<2&&!e.claim)continue;
    const oi=byId[e.o];if(oi===undefined||e.bx&&woke[oi]>e.t||list[oi].gone&&e.t>=list[oi].gone)continue;
    if(lapWar.has(e.c))lapse(e.c,e.claim?e.t+6e4:e.t);
    let cur=over.has(e.c)?over.get(e.c):base.owner[e.c];
    /* a fallen computer nation holds nothing after its fall, and its capital went in the final assault alone */
    if(cur>=real){const G=list[cur];if(e.t>G.gone+1000)cur=-1;else if(e.c===G.cap&&!(e.src===G.by&&Math.abs(e.t-G.gone)<=1000))continue;}
    if(e.claim){if(cur<0&&claimLand(e.c)&&claimFits(oi,e)){over.set(e.c,oi);how.set(e.c,1);nat.set(e.c,oi);used[oi]++;moved=true;}continue;}
    if(e.saaveriReturn){if(cur!==byId[e.fr])continue;over.set(e.c,oi);how.set(e.c,1);nat.set(e.c,oi);moved=true;continue;}
    if(e.haaleshGrant){if(cur!==-1)continue;over.set(e.c,oi);how.set(e.c,1);nat.set(e.c,oi);moved=true;continue;}
    if(e.bx){
      /* from a nation asleep (z): by its own record, as a conquest from it is; nobody gives what it never had */
      const z=slept.of.get(e);let fi=byId[e.fr];
      if(z){if(cur===oi?e.wr||e.ci:cur<0?!sleptHad(z):!sleptHeld(z,list[cur]))continue;fi=-1;}
      else if(fi===undefined||cur!==fi||!(e.fr===e.src||(e.o===e.src&&NPC_SET.has(e.fr))))continue;
      over.set(e.c,oi);moved=true;
      /* land the sleeper had taken in war and handed on: taken in war still, from the nation that had it before */
      if(z&&e.wr&&z.cq&&how.get(e.c)!==2){how.set(e.c,2);if(!nat.has(e.c))nat.set(e.c,cur>=0?cur:-1);tk[e.c]=e.t;continue;}
      /* a hex taken in war and handed to another nation (wr, warGive) stays land taken in war: still counted as lost by
         the nation it was taken from, and the new holder may hand it on or give it back in its turn */
      if(e.wr&&how.get(e.c)===2)continue;
      /* a city handed over with its hex, as a casus belli that was settled asked (ci): as one taken in war, so it keeps
         working and its new holder decides what becomes of it */
      if(e.ci){if(how.get(e.c)!==2){how.set(e.c,2);nat.set(e.c,fi);}tk[e.c]=e.t;continue;}
      how.set(e.c,1);nat.set(e.c,oi);continue;}
    /* a capital its nation lost while its government moved on (the capital moves): the attacker's, as the referee's fall
       says (F.a took F.c from F.d at F.ft) */
    {const F=!e.npc&&(cur<0||cur===byId[e.d])?MV.get(e.c):null;if(F&&F.a===e.src&&F.d===e.d&&Math.abs(e.t-F.ft)<=1000){over.set(e.c,oi);how.set(e.c,2);tk[e.c]=e.t;const di=byId[F.d];if(di!==undefined)nat.set(e.c,di);moved=true;continue;}}
    if(e.npc){const si=byId[e.src];if(si===undefined||cur!==si)continue;}
    else if(e.t>=FIX_EPOCH&&cur<0&&e.w==='~fade'&&fadeTk.size&&fadeTk.get(e.c)&&fadeTk.get(e.c).t===e.t){/* its old holder let it lapse since: the taker's still */}
    else if(e.t>=FIX_EPOCH){
      const z=slept.of.get(e);
      if(z){if(cur===oi)continue;const k=cur<0?1:sleptHeld(z,list[cur]);if(!k)continue;if(k===2)nat.set(e.c,-1);}
      else if(cur<0){if(!leftHere(e))continue;}
      else{
      if(cur===oi||(list[cur].n.founded||0)>e.t)continue;
      const vid=list[cur].id;if(S.db&&e.t>=SEAL2_AT&&e.d!==vid)continue;/* the seal's defender held the hex */
      /* a landing on a coast its nation had left unplayed (landing parties: the referee sealed it as w '~abandoned'
         only after checking the time of that nation's last save) is taken without a war, from that nation alone */
      if(e.w==='~abandoned'||e.w==='~fade'){if(e.d!==vid)continue;}
      else if(!warCovers(e.src,vid,e.t)&&!(e.w&&(warCovers(e.src,e.w,e.t)||warCovers(e.w,vid,e.t))))continue;
      /* nothing is taken from a nation in its grace after coming back, or in the days after it rose again (wrShielded) */
      if(wrShielded(list[cur].n,e.t))continue;
      }
      const q=rate.get(e.src)||[];{const w=typeof gsWin==='function'?gsWin(e.t):21*3600000;while(q.length&&q[0]<e.t-w)q.shift();}{const sx=list[byId[e.src]];if(q.length>=(typeof gsCapAt==='function'?gsCapAt(sx&&sx.n,e.t):28))continue;}q.push(e.t);rate.set(e.src,q);
    }
    if(cur===oi&&!over.has(e.c))continue;
    over.set(e.c,oi);how.set(e.c,2);tk[e.c]=e.t;moved=true;
  }
  settle(Infinity);
  for(const c of lapWar)if(!isCap[c])lapse(c,Infinity);
  const fin=moved?landMoved(base,over,L):base,owner=fin.owner,count=fin.held;
  if(L>real)for(let c=0;c<N;c++)if(owner[c]>=real)owner[c]=-1;
  const occ=new Uint8Array(N),lost=new Int32Array(L),orig=new Int16Array(N).fill(-1);
  for(const [c,i] of over){if(how.get(c)!==2)continue;const b=nat.has(c)?nat.get(c):base.owner[c];if(owner[c]===i&&b!==i){occ[c]=1;orig[c]=b;if(b>=0)lost[b]++;}}
  const sx=new Float64Array(L),sy=new Float64Array(L);
  for(let c=0;c<N;c++){const o=owner[c];if(o>=0){sx[o]+=MAP.cx[c];sy[o]+=MAP.cy[c];}}
  const label=list.map(x=>x.cap),bd=list.map(()=>Infinity);
  for(let c=0;c<N;c++){const o=owner[c];if(o<0)continue;const d=(MAP.cx[c]-sx[o]/count[o])**2+(MAP.cy[c]-sy[o]/count[o])**2;if(d<bd[o]){bd[o]=d;label[o]=c;}}
  const res={list,owner,count,grown:fin.grown,occ,lost,isCap,label,byId,claimUsed:used,orig,wrong,tk,spoil,again,falls:FL,fade:{plans:FP,lap:fell}};
  if(L>real){for(const x of list.splice(real))delete byId[x.id];for(const k of ['count','grown','lost','label','claimUsed'])res[k]=res[k].slice(0,real);}
  /* free cities belong to no nation; an annexed one to its new holder (people of the place, near the end) */
  if(typeof fcApplyT==='function')try{fcApplyT(res);}catch(e){}
  if(TC.size>(TERR_AT==null?8:400))TC.delete(TC.keys().next().value);
  TC.set(key,res);
  return res;
}

/* armies and military policies */
function armyMult(n){const p=pol(n);let m=1;if(p.conscription)m*=1.15;if(p.militaryAcademy)m*=1.1;if(p.militaryCorruption)m*=0.85;if(p.obsoleteEquipment)m*=0.85;return m;}
function attackMult(n){const p=pol(n);let m=1;if(p.drones)m*=1.1;if(p.mercenaries)m*=1.1;if(p.lowMorale)m*=0.9;const d=drillOf(n);if(d)m*=(1+d/2)/(1+d);return m;}
function isCoastal(c){for(let d=0;d<6;d++){const nb=MAP.nbr[c*6+d];if(nb<0||MAP.T[nb]<2)return true;}return false;}
function defenceMult(n,cell){const p=pol(n);let m=1;if(p.fortifications)m*=1.15;if(p.borderWall)m*=1.1;if(p.nuclearArsenal)m*=1.2;if(p.pacifistConstitution)m*=1.1;if(p.coastalBatteries&&isCoastal(cell))m*=1.25;return m;}
/* an army before joint military training (e: the nation's economy, econOf), and with it: training adds e.drill
   ("treaties between nations", near the end), and only half of it counts in an attack (attackMult) */
function armyRaw(n,e){
  const tot=BUDGET.reduce((a,[k])=>a+(n.budget[k]||0),0)||1,def=(n.budget.defence||0)/tot*100;
  return Math.sqrt(Math.max(0.1,popNow(n)))*(0.4+1.2*n.s.mil/100)*(0.6+def/15)*(0.85+n.s.sci/300)*armyMult(n)*((e||{army:1}).army);
}
function armyPower(n){const e=econOf(n);return armyRaw(n,e)*(1+((e&&e.drill)||0));}
function drillOf(n){const e=econMine(n);return (e&&e.drill)||0;}
/* a nation's economy; for a copy of the player's own record (commit's, an attack's), which the economy does not hold,
   the player's own */
function econMine(n){return econOf(n)||(n&&!n.npc&&S.nation&&n!==S.nation&&n.founded===S.nation.founded&&n.name===S.nation.name?econOf(S.nation):null);}
const brigades=n=>Math.max(1,Math.round(armyPower(n)*10));
const brig=n=>{const b=brigades(n);return b.toLocaleString('en-US')+(b===1?' brigade':' brigades');};
function maxReady(n){return READY_BASE+(pol(n).reservists?RESERVE_READY:0);}
function readyMs(n){const ms=(pol(n).rapidMobilisation?10:15)*60000,e=econMine(n),k=(e&&e.drillN)||0;return k?drReadyMs(ms,k):ms;}
function readiness(n,now){
  const max=maxReady(n),ms=readyMs(n);
  if(!Number.isInteger(n.ready))return {r:max,max,next:0};
  const g=Math.max(0,Math.floor((now-n.readyAt)/ms)),r=Math.min(max,n.ready+g);
  return {r,max,next:r>=max?0:n.readyAt+(g+1)*ms-now};
}
function spendReady(n,now){
  const max=maxReady(n),ms=readyMs(n),{r}=readiness(n,now);
  if(r>=max){n.ready=max-1;n.readyAt=now;return;}
  const g=Math.max(0,Math.floor((now-n.readyAt)/ms));n.ready=r-1;n.readyAt=n.readyAt+g*ms;
}
function addReady(n,now){
  const max=maxReady(n),ms=readyMs(n),{r}=readiness(n,now);
  if(r>=max||!Number.isInteger(n.ready))return;
  const g=Math.max(0,Math.floor((now-n.readyAt)/ms));n.ready=Math.min(max,r+1);n.readyAt=n.readyAt+g*ms;
}

/* alliances */
function docOf(id){if(NPC_SET.has(id))return NPC_BY_ID[id]||null;if(id===myId())return S.nation;return S.world[id]||null;}
function affinity(a,b){const base=100-(Math.abs(a.s.civil-b.s.civil)+Math.abs(a.s.econ-b.s.econ)+Math.abs(a.s.pol-b.s.pol))/3;return Math.round(clamp(base+(b&&!b.npc?cabFx(b).aff+(a.id&&b.gw?clamp(b.gw[a.id]||0,-20,20):0):0),0,100));}
let polMemo={k:'',v:null};
/* the alliances of this region as the server keeps them (alliances/{aid}, functions/alliances.js), kept up to date by
   alConnect (in "alliances rebuilt", near the end of the script). rev counts snapshots, so politics() knows to look again */
const AL={docs:new Map(),rev:0,reg:'',unsub:null,ready:false,err:'',busy:'',msg:'',tab:'overview',sub:'members',ty:'',cty:'',chat:{aid:'',list:[],kept:null,pend:[],ready:false,unsub:null,err:'',fails:0,seen:0},tried:{},view:''};
/* treaties between two nations: the server's rules (functions/treaty-rules.js; test/treaties.test.mjs checks that they
   match), and the region's treaties as the server keeps them (treaties/, functions/treaties.js), kept up to date by
   tyConnect ("treaties between nations", near the end). rev counts snapshots, so politics() and the economy look again */
const TY_RULES={kinds:['nap','trade','research','drill','skies'],max:{nap:8,trade:3,research:3,drill:3,skies:4},notice:3*86400000,record:30*86400000,reoffer:7*86400000,
  npcMin:{nap:35,trade:50,research:60,drill:55,skies:40},breakGw:{other:15,all:5},fx:{flow:0.1,research:0.01,researchMax:3,
  drill:{base:0.02,more:0.04,host:0.01,max:3,up:{food:1,iron:0.5},ready:0.05,edge:0.1},skies:0.5}};
const TY={docs:new Map(),rev:0,reg:'',unsub:null,ready:false,err:'',busy:'',msg:'',to:'',k:'nap',brk:''};
/* joint ventures between two neighbours: the server's rules (functions/venture-rules.js; test/ventures.test.mjs checks that
   they match), and the region's ventures as the server keeps them (ventures/, functions/ventures.js), kept up to date by
   jvConnect ("joint ventures", near the end). rev counts snapshots, so the cities and the economy look again */
const JV_RULES={kinds:['road','rail','bridge','tunnel','air'],cost:{road:{iron:120,goods:20,food:250},rail:{goods:50,iron:80,timber:400},bridge:{timber:120,iron:60},tunnel:{iron:380,goods:250,oil:120,timber:200},air:{goods:200,iron:120,oil:100}},
  hours:{road:6,rail:12,bridge:4,tunnel:48,air:12},max:5,airMax:3,answer:2*86400000,notice:3*86400000,keep:60*86400000,old:86400000,npcMin:45,leaveGw:10,path:16,tunnel:10,bore:2,
  fx:{road:{city:0.04,flow:0.05},rail:{city:0.08,flow:0.05},bridge:{toll:{goods:8,timber:4}},tunnel:{city:0.12,flow:0.08,toll:{goods:20,iron:8}},air:{city:0.06,flow:0.05}},
  /* wider ventures (17 Dec 2026, docs/region-ventures.md part 2): levels, regional lines and right of way */
  lv:{max:3,age:{2:7*86400000,3:14*86400000},cost:{2:1.5,3:2.5},add:{tunnel:{2:{food:700},3:{food:1500}}},hours:{2:2,3:3},fx:{1:1,2:1.5,3:2}},line:{min:3,max:6,kinds:['road','rail','air'],stop:0.01,nm:[3,24]},land:['road','rail'],way:2,wayToll:{road:{goods:5},rail:{goods:8,iron:3}},answerWide:3*86400000,call:{days:7,note:140,kinds:['road','rail','bridge','tunnel','lroad','lrail','air','lair'],dirs:['','n','e','s','w'],answers:40,built:86400000}};
/* air routes (28 December 2026, docs/air-routes.md; the game's own, 2026-12-28-air-routes.js). An Airport's reach is
   range[tier] hexes and step[tier] more for each upgrade block, eng more as an Engineering Base; from tier III on, the
   whole region. gates: the routes that may start from it at each tier, more: the gates the edicts about gates can give one
   Airport beside those (1 January 2027, docs/gate-edicts.md), max: the routes one nation may keep (12 until 31
   December 2026, 224 since, the owner's number), guests: the arrivals a host earns from, its best (12 until the owner made
   it 36 that day, and the oil of every flight half as much again with it: oil was [0.5,60]). fee: opening one. own: a
   share more output in the city at each end of a route of one's own. A flight burns oil[0] a day and one more
   for every oil[1] hexes; half is what an Engineering Base's flights burn of it. pax: a passenger route's goods a day,
   pax[0] and one more for every pax[1] of the other nation's Tourism; host is the share of that the nation flown to
   earns, term what a Passenger Terminal makes of it, gw the goodwill. cargo: what a Freight Terminal adds to a deal sent
   by air. Part 3 (29 December 2026): hub what an Air Freight Hub adds to such a deal and hubs the deal slots it opens,
   grand what a Grand Terminal makes of a passenger route. wx: the weather is looked at every step ms, and a passenger
   route earns less by the share of the past n looks that a storm kept it down. far: long-haul flights to other regions,
   at most max and one a region, for fee; d[0] to d[1] hexes long, earning x times a passenger route by the nation's own
   Tourism. nm: how long an airline's name may be. The owner picked what each does; the numbers are mine: tune them
   freely. */
const AIR_RULES={gates:[0,1,2,3,4],more:4,max:224,guests:36,range:[0,40,90],step:[0,5,10],eng:25,fee:{goods:40},own:0.05,oil:[0.75,40],half:0.5,pax:[1,20],host:0.5,term:1.5,gw:5,cargo:0.05,
  hub:0.1,hubs:2,grand:2,wx:{step:1800e3,n:48,near:10},far:{max:3,fee:{goods:120,oil:60},x:2,d:[400,600]},nm:[3,24],
  /* an order by air (29 December 2026): order at most of each side a day, where land and sea carry land; 1 oil a day for every
     unit units it carries. tour: Tourism while a passenger route flies, for the one who flies it (top from a terminal for
     passengers) and for the one it flies to, max together */
  land:100,order:1000,unit:25,tour:{out:2,top:3,in:1,max:15},
  /* part 4 (30 December 2026, 2026-12-30-air-skies.js). week: a passenger route to the destination of the week earns x times
     the goods, and tour more Tourism for the one who flies it. shut: closed airspace, max nations at most, for min ms at
     least, at gw goodwill. toll: the landing fees a nation may ask, in percent of what a passenger route earns; at fee f
     (0 to 1) crowd × f² of the passengers stay away, and wait ms go by between two changes. low: an oil warning when the
     stock lasts so many days. head: the visitors a day the ranking counts for every good they spend. What an open skies treaty does to the price of a route is TY_RULES.fx.skies */
  week:{x:2,tour:1},shut:{max:5,min:86400000,gw:5},toll:{p:[0,10,20,30,40],crowd:2,wait:86400000},low:3,head:100};
/* what the region's Airports and their routes came to, kept for the minute (airPorts); wx: the past day's weather over the
   Airports, kept for half an hour (airWxDay) */
const AIR={memo:new WeakMap(),wx:{k:'',L:[],at:new Map()}};
const JV={calls:new Map(),call:false,docs:new Map(),rev:0,reg:'',unsub:null,ready:false,err:'',busy:'',msg:'',to:'',k:'road',st:[],end:'',ask:{},tries:{},tick:''};
/* the region's network of ventures (17 December 2026, docs/region-ventures.md), the game's own: a city linked to its
   capital gains abroad mood for each foreign capital its nation reaches through open ventures, up to abroad; deals with a
   nation on the same network and no flow of their own flow flow more; a city where cross[i][0] or more open ventures end
   is a crossroads (goods share, mood, name); all a city gains from ventures together stops at cityMax; marks are the
   Almanac's, and the One Region honour needs one players at the least. JV_NET_MEMO keeps jvNet by territory. */
const JV_NET={abroad:4,flow:0.02,cross:[[5,0.12,3,'Grand Crossroads'],[3,0.06,2,'Crossroads']],cityMax:0.3,marks:[25,50,75,100],one:6},JV_NET_MEMO=new WeakMap();
/* the region's trunk line (17 Dec 2026, docs/region-ventures.md part 3): its two capitals at least min hexes apart; once
   it runs from end to end, each station city works city more and every deal within the region flows flow more. The
   corridor is charted over land, a hex of water counting as water hexes of land */
const JV_TRUNK={min:40,city:0.05,flow:0.02,water:3};
/* the records politics() was last worked out from, as objects and revisions (Nation page speed, 30 Nov 2026): while they
   are all the same, so is its answer, without building its key from every nation's record again. An economy asks it
   thousands of times (the blockade's war checks: every deal against every nation with a navy), and the key alone took
   a fifth of the 10-second clock's pause in a region of 76 nations. polMemo.k='' (or a new polMemo) still forgets it. */
function polFast(){return [S.nation,S.world,S.mode==='local'?null:AL.docs,AL.rev,TY.rev,JV.rev,npcRev,S.mode,S.nation?S.nation.updatedAt:0,npcDown(TERR_AT)];}
function polSame(f){if(!f)return false;const g=polFast();for(let i=0;i<g.length;i++)if(f[i]!==g[i])return false;return true;}
function politics(){
  if(polMemo.v&&polMemo.k&&polSame(polMemo.f))return polMemo.v;
  const docs=[];if(S.nation)docs.push([myId(),S.nation]);
  if(S.mode!=='local')for(const id of Object.keys(S.world))if(id!==S.uid)docs.push([id,S.world[id]]);
  const srv=S.mode==='local'?null:AL.docs;
  const down=npcDown(TERR_AT),k=npcRev+'#'+(srv?AL.rev:'-')+'#'+TY.rev+'#'+JV.rev+'#'+docs.map(([id,d])=>id+':'+(d.updatedAt||0)).join('|')+(down.size?'#'+[...down].join('.'):'');
  if(polMemo.k===k&&polMemo.v){polMemo.f=polFast();return polMemo.v;}
  const al=new Map(),of=new Map(),byDoc=new Map(docs),claims=[];
  /* seat: each nation's alliances, one of each type (AL_TY_KEYS); of: its defence pact (or a computer alliance, or one
     from before), whose members fight beside it; wait: the alliances it belongs to whose type it already holds in
     another (a clash: it leaves one of the two within a week) */
  const seat=new Map(),wait=new Map(),sit=(id,ty,A)=>{const st=seat.get(id)||{};st[ty]=A;seat.set(id,st);};
  /* a bloc loses a member that fell (npcDown), and is no more with one left */
  for(const b of NPC_BLOCS){const ms=b.members.filter(m=>!down.has(m));if(ms.length<2&&ms.length<b.members.length)continue;const A={id:b.id,name:b.name,founder:null,npc:true,ty:b.ty||'def',members:ms,pending:[],invited:[],inv:[]};al.set(b.id,A);for(const m of ms){of.set(m,A);sit(m,A.ty,A);}}
  /* the alliances the server keeps (functions/alliances.js): a member counts while its nation is in the region and was
     not founded again after it joined; a computer member while its values stay close to the leader's. A member
     waiting in a clash counts once the other alliance of that type no longer holds it. */
  if(srv){const ent=[];
    for(const [aid,D] of srv){
      const A={id:aid,srv:true,ty:D.ty,name:D.name,founder:D.ld,leader:D.ld,npc:false,members:[],waiting:[],pending:[],invited:[],refused:[],inv:[],doc:D,joined:{}};
      for(const [uid,m] of Object.entries(D.mem)){const d=byDoc.get(uid);if(!d||(d.founded&&d.founded>m.t+60000))continue;ent.push({A,uid,t:m.t,cl:D.cl[uid]?1:0});}
      for(const [id,t] of Object.entries(D.npc))claims.push({A,id,t});
      al.set(aid,A);
    }
    ent.sort((a,b)=>a.cl-b.cl||a.t-b.t);
    for(const e of ent){const ty=e.A.ty,st=seat.get(e.uid)||{};
      if(st[ty]){e.A.waiting.push(e.uid);if(!wait.has(e.uid))wait.set(e.uid,[]);wait.get(e.uid).push({A:e.A,ty,other:st[ty],until:num0(e.A.doc.cl[e.uid])});continue;}
      sit(e.uid,ty,e.A);e.A.members.push(e.uid);e.A.joined[e.uid]=e.t;if(ty==='def')of.set(e.uid,e.A);}
  }
  if(srv)for(const A of al.values())if(A.srv){
    const D=A.doc,free=id=>byDoc.has(id)&&!(seat.get(id)||{})[A.ty];
    A.pending=Object.keys(D.rq).filter(id=>free(id));A.invited=Object.keys(D.iv).filter(id=>free(id)&&!A.members.includes(id));
  }
  /* alliances from before, kept in their founders' records, until one of them moves it to the server (alMigrate) */
  const moved=id=>al.has(id)&&al.get(id).srv;
  for(const [id,d] of docs)if(d.alli&&d.alli.name&&!moved(id)&&!of.has(id))al.set(id,{id,name:d.alli.name,founder:id,legacy:true,t:d.alli.t||0,members:[id],pending:[],invited:[],refused:[],inv:d.alli.inv||[]});
  for(const [id,d] of docs){
    const f=d.allyOf;if(!f||f===id||(d.alli&&d.alli.name)||of.has(id))continue;
    const A=al.get(f);if(!A||A.npc||A.srv)continue;
    if(A.inv.some(e=>e.id===id&&e.t>(d.alLeft||0)))A.members.push(id);else if(d.alJoin&&d.alJoin>(d.alLeft||0)){(A.removed=A.removed||[]).push(id);}else A.pending.push(id);
  }
  for(const A of al.values()){if(A.npc||A.srv)continue;for(const e of A.inv){if(NPC_SET.has(e.id))claims.push({A,id:e.id,t:e.t});else if(!A.members.includes(e.id)&&!((byDoc.get(e.id)||{}).alLeft>e.t))A.invited.push(e.id);}}
  claims.sort((a,b)=>a.t-b.t);
  for(const c of claims){
    const ty=c.A.srv?c.A.ty:'def';
    if((seat.get(c.id)||{})[ty]||ty==='def'&&of.has(c.id)||!NPC_BY_ID[c.id]||down.has(c.id))continue;
    const fd=byDoc.get(c.A.founder);if(!fd)continue;
    if(affinity(NPC_BY_ID[c.id],fd)<ALLY_MIN-10||pairWar(c.A.founder,c.id).war){c.A.refused.push(c.id);continue;}
    c.A.members.push(c.id);sit(c.id,ty,c.A);if(ty==='def')of.set(c.id,c.A);
  }
  for(const A of al.values())if(!A.npc&&!A.srv)for(const m of A.members)if(!of.has(m)){of.set(m,A);if(!(seat.get(m)||{}).def)sit(m,'def',A);}
  return (polMemo={k,v:{al,of,seat,wait},f:polFast()}).v;
}
/* a nation's defence pact: the alliance that fights beside it (its allies in every war sum) */
function allianceOf(id){return politics().of.get(id)||null;}
function alliesOf(id){const A=allianceOf(id);return A?A.members.filter(m=>m!==id):[];}
function sameAlliance(a,b){const A=allianceOf(a);return !!A&&A===allianceOf(b);}
/* every alliance a nation belongs to, one of each type ({def, trade, culture, research}), and as a list in that order */
const AL_TY_KEYS=['def','trade','culture','research'];
function seatsOf(id){try{return politics().seat.get(id)||{};}catch(e){return {};}}
function alliancesOf(id){const s=seatsOf(id);return AL_TY_KEYS.map(t=>s[t]).filter(Boolean);}
function allianceName(id){const l=alliancesOf(id);return l.length?l.map(A=>A.name).join(', '):'None';}

/* wars: a direct war between two nations, or an alliance war when someone attacks your ally */
/* how long a truce holds between a and b after a peace, or after a surrender (surr); and in words, for a player's nation and a
   computer's. Citadel Ares has its own (2026-12-24-ca-wars.js) */
function truceMs(a,b,surr){return surr?SURR_TRUCE:TRUCE_MS;}
function truceWord(id,surr){const h=truceMs(myId(),id,surr)/3600000;return h>=72*2?h/24+' days':h===1?'an hour':h+' hours';}
function pairWar(a,b){
  const A=docOf(a),B=docOf(b);if(!A||!B||a===b)return {war:false};
  const na=NPC_SET.has(a),nb=NPC_SET.has(b);
  let dA=(!na&&A.wars&&A.wars[b]&&A.wars[b].t)||0,dB=(!nb&&B.wars&&B.wars[a]&&B.wars[a].t)||0;
  if(dA&&dA<(nb?0:wakeFence(B)))dA=0;if(dB&&dB<(na?0:wakeFence(A)))dB=0;
  const decl=Math.max(dA,dB);if(!decl)return {war:false};
  let pA=(!na&&A.peace&&A.peace[b])||0,pB=(!nb&&B.peace&&B.peace[a])||0;
  if(na)pA=pB;if(nb)pB=pA;
  if(pA>decl&&pB>decl){const at=Math.max(pA,pB);return {war:false,peaceAt:at,truceUntil:at+truceMs(a,b)};}
  /* a surrender (war, round two: surrender) ends the war at once, on current lines, with a longer truce */
  {const sA=(!na&&A.surr&&A.surr[b])||0,sB=(!nb&&B.surr&&B.surr[a])||0,sv=Math.max(sA,sB);if(sv>decl)return {war:false,peaceAt:sv,truceUntil:sv+truceMs(a,b,true),surr:sA>decl?a:b};}
  /* a war ends when either side's capital falls (war, round three: before, the conqueror stayed at war with a nation off
     the map, paying its upkeep and growing weary, until that nation's player founded it again) */
  {const F=wrFellOf(a,A)||wrFellOf(b,B);if(F&&F.ft>decl)return {war:false,peaceAt:F.ft,truceUntil:F.ft,fell:F.d};}
  /* an offer the other side leaves unanswered takes effect on its own (only one side has offered here, and a computer
     nation's peace is its opponent's, so this is always a player's offer to a player); auto names the side whose offer
     it was, wait how long the other side has to answer, ends when it takes effect. The wait is the fade stage of the
     side that owes the answer: the other one offered (peaceWaitMs) */
  const now=Date.now(),off=pA>decl?pA:pB>decl?pB:0;
  const wait=off?peaceWaitMs(fadeStage(pA>decl?B:A,now)):0,ends=off?off+wait:0;
  if(off&&now>=ends)return {war:false,peaceAt:ends,truceUntil:ends+truceMs(a,b),auto:pA>decl?a:b,wait};
  const aFirst=dA&&(!dB||dA<=dB),by=aFirst?!!(nb&&A.wars[b].by):!!(na&&B.wars[a].by);
  /* g: the aim the declaring side chose (war, round two: 'b' border, 'c' conquest, 'r' raid; a war from before them, or
     one a computer nation declared, counts as conquest) */
  const gw=aFirst?A.wars[b]:B.wars[a],g=gw&&!gw.by&&WAR_GOALS[gw.g]?gw.g:'c';
  return {war:true,since:decl,agg:aFirst?(by?b:a):(by?a:b),offA:pA>decl||(na&&now-decl>=npcPeaceWait(a)),offB:pB>decl||(nb&&now-decl>=npcPeaceWait(b)),ends,wait,g};
}
function atWar(a,b){
  if(a===b||sameAlliance(a,b))return null;
  const d=pairWar(a,b);if(d.war)return {...d,direct:true};
  /* where the server keeps the wars, only a computer nation is at war because its ally was attacked (2027-01-12-ca-pacts.js) */
  const lone=typeof cptLone==='function'?cptLone:()=>false;
  if(!protectedNow(a)&&!lone(a))for(const x of alliesOf(a)){const w=pairWar(x,b);if(w.war&&w.agg===b)return {war:true,direct:false,since:w.since,defending:x,attacker:b};}
  if(!protectedNow(b)&&!lone(b))for(const y of alliesOf(b)){const w=pairWar(a,y);if(w.war&&w.agg===a)return {war:true,direct:false,since:w.since,defending:y,attacker:a};}
  return null;
}
function warWith(id){
  if(!S.nation)return {war:false};
  const me=myId(),w=atWar(me,id);
  if(w)return w.direct?{war:true,direct:true,since:w.since,byMe:w.agg===me,iOffered:w.offA,theyOffered:w.offB,ends:w.ends,wait:w.wait,g:w.g||'c'}:{war:true,direct:false,since:w.since,defending:w.defending,attacker:w.attacker,g:'c'};
  const d=pairWar(me,id);return {war:false,truceUntil:d.truceUntil,peaceAt:d.peaceAt,auto:d.auto,wait:d.wait,surr:d.surr};
}
function enemies(){const out=[];if(!S.nation)return out;for(const x of allNations()){if(!x.me&&warWith(x.id).war)out.push(x);}return out;}
function nameOf(id){if(isOffice(id))return OFFICES[id].name;const x=findNation(id)||(typeof XN!=='undefined'&&XN.get(id));return x?x.n.name:NPC_SET.has(id)?NPC_BY_ID[id].name:'a former nation';}

/* Enemy hexes this nation can attack: next to its own or its allies' land, or up to three hexes
   beyond across unclaimed land or shallow sea. Allied land is open; other nations' land blocks. */
let frontMemo={T:null,k:'',res:null};
function frontier(T){
  const mi=T.byId[myId()];if(mi===undefined||iAmHidden())return new Map();
  const en=new Set(),al=new Set();
  const now=Date.now();
  T.list.forEach((x,i)=>{if(x.me||x.hid)return;if(sameAlliance(myId(),x.id))al.add(i);else{const w=warWith(x.id);if(w.war&&!w.iOffered&&!wrSafe(x.n,now))en.add(i);}});
  /* an enemy capital under this nation's siege, once the siege has stood its day: open to the final assault */
  const capOpen=wrOpenCaps(T,now);
  const k=[...en].join(',')+'|'+[...al].join(',')+'|'+[...capOpen].join(',');
  if(frontMemo.T===T&&frontMemo.k===k)return frontMemo.res;
  const res=new Map();
  if(en.size){
    const best=new Map(),layers=[[],[],[],[],[]];
    const consider=(nb,d,w)=>{
      const t=MAP.T[nb];if(!t)return;
      const o=T.owner[nb];
      if(t>=2&&o>=0){
        if(o===mi)return;
        if(en.has(o)){if(!T.isCap[nb]||capOpen.has(nb)){const cur=res.get(nb);if(!cur||cur.gap>d)res.set(nb,{gap:d,amph:w,...(T.isCap[nb]?{cap:1}:{})});}return;}
        if(al.has(o)){const b=best.get(nb);if(b&&b.d<=d)return;best.set(nb,{d,w});layers[d].push(nb);}
        return;
      }
      const nd=d+1;if(nd>3)return;
      const b=best.get(nb);if(b&&b.d<=nd)return;best.set(nb,{d:nd,w:w||t===1});layers[nd].push(nb);
    };
    for(let c=0;c<MAP.N;c++){if(T.owner[c]!==mi)continue;for(let d=0;d<6;d++){const nb=MAP.nbr[c*6+d];if(nb>=0)consider(nb,0,false);}}
    for(let d=0;d<=3;d++){const L=layers[d];for(let j=0;j<L.length;j++){const c=L[j],b=best.get(c);if(!b||b.d!==d)continue;for(let e=0;e<6;e++){const nb=MAP.nbr[c*6+e];if(nb>=0)consider(nb,d,b.w);}}}
  }
  frontMemo={T,k,res};
  return res;
}
/* One assault on one hex. Allies at war with the other side add half their strength; not where the server keeps the wars (cptOn). */
function battle(T,cell,ai,bi,reach){
  const A=T.list[ai],B=T.list[bi];
  const idx=ids=>new Set(ids.map(id=>T.byId[id]).filter(i=>i!==undefined));
  const aAl=idx(alliesOf(A.id)),bAl=idx(alliesOf(B.id));
  let kA=0,kB=0;
  for(let d=0;d<6;d++){const nb=MAP.nbr[cell*6+d];if(nb<0)continue;const o=T.owner[nb];if(o<0)continue;if(o===ai||aAl.has(o))kA++;else if(o===bi||bAl.has(o))kB++;}
  const share=x=>0.5*armyPower(x.n)/(1+hexDist(x.cap,cell)/15);
  const helps=(set,enemyId)=>{const out=[];if(typeof cptOn==='function'&&cptOn())return out;for(const j of set){const x=T.list[j],A2=allianceOf(x.id);if((x.npc&&A2&&!A2.npc)||atWar(x.id,enemyId))out.push({id:x.id,name:x.n.name,v:share(x)});}return out;};
  const attHelp=helps(aAl,B.id),defHelp=helps(bAl,A.id),sum=a=>a.reduce((s,h)=>s+h.v,0);
  const gap=reach?reach.gap:0,sea=reach?reach.amph:false,pA=pol(A.n);
  let terr=TERR_DEF[MAP.T[cell]];if(pA.mountainTroops)terr=1+(terr-1)/2;
  let att=(armyPower(A.n)*attackMult(A.n)/(1+hexDist(A.cap,cell)/30)+sum(attHelp))*(0.7+0.15*kA)*(1-0.15*gap)*(sea&&!pA.navalFleet&&!milNavy(T,ai)?Math.min(1,0.75+alFx(A.id).sea):1);
  let def=(armyPower(B.n)/(1+hexDist(B.cap,cell)/30)+sum(defHelp)*(1+alFx(B.id).defHelp))*terr*(0.7+0.15*kB)*defenceMult(B.n,cell)*cityDefMult(T,bi,cell)*(1+cabFx(B.n).def);
  let intel=[];
  if(A.id===myId()){const ie=intelEffects(B.id,cell);att*=ie.att;def*=ie.def;intel=ie.notes;}
  for(const h of BATTLE_MODS){try{const r=h(T,cell,ai,bi);if(r){if(r.att>0)att*=r.att;if(r.def>0)def*=r.def;if(r.note)intel=intel.concat(String(r.note));}}catch(e){}}
  return {att,def,kA,kB,terr,attHelp,defHelp,intel,p:clamp(att/(att+def),0.05,0.95)};
}
function npcCounter(T,ni){
  const mi=T.byId[myId()];let best=null;
  for(let c=0;c<MAP.N;c++){
    if(T.owner[c]!==mi||T.isCap[c])continue;
    let touch=false;for(let d=0;d<6;d++){const nb=MAP.nbr[c*6+d];if(nb>=0&&T.owner[nb]===ni){touch=true;break;}}
    if(!touch)continue;
    const p=battle(T,c,ni,mi,null).p*0.4;
    if(!best||p>best.p)best={cell:c,p};
  }
  return best;
}
/* Conquests are ownership records, not a bounded activity log. Dropping the oldest one makes its land revert. The
   save's document-size check still refuses an oversized record instead of silently deleting territory. */
/* a conquest since SEAL2_AT is checked by its second seal alone (refSig), so its first is not kept: 86 characters that do not
   pack, a third of what a captured hex took in its nation's record (docs/nation-size.md). normalizeBase leaves it out as well */
const conqLean=e=>{if(!e||!refV2(e)||typeof e.s!=='string'||typeof e.s2!=='string')return e;const {s,...r}=e;return r;};
function dedupeConq(arr){const m=new Map();for(const e of arr){m.delete(e.c);m.set(e.c,conqLean(e));}return [...m.values()].sort((a,b)=>a.t-b.t);}
/* In the shared world the referee rolls the dice (see the referee above): the attack waits for its answer,
   and a victory's conquest carries the server's time and the seal. In this browser alone it rolls here. */
/* what a computer nation does that condemns the fall of another: its goodwill toward the conqueror falls by this. The
   chance that it does is the server's (functions/npc-falls.js, COND_P), repeated here for the guide */
const NPC_COND_GW=10,NPC_COND_P=0.3;
async function attack(){
  const cell=S.mapTarget;if(cell==null||!S.nation||S.attacking)return;
  if(iAmHidden()){S.mapTarget=null;S.warMsg=HID_WAR;updateMapPanel();redrawMaps();return;}
  const T=territory(),fr=frontier(T),mi=T.byId[myId()];
  if(mi===undefined||!fr.has(cell)){S.mapTarget=null;S.warMsg='That hex can no longer be attacked.';updateMapPanel();redrawMaps();return;}
  let now=Date.now();
  if(readiness(S.nation,now).r<1)return;
  {const cq=conqCap(S.nation,now);if(cq){S.warMsg=cq;S.mapTarget=null;updateMapPanel();redrawMaps();return;}}
  const bi=T.owner[cell],en=T.list[bi],od=battle(T,cell,mi,bi,fr.get(cell)),aw=atWar(myId(),en.id);
  /* war, round two: a border war's limit; a raid takes no land; a capital under siege is taken in the final assault */
  {const why=wrAttackWhy(en);if(why){S.warMsg=why;S.mapTarget=null;updateMapPanel();redrawMaps();toast(why);return;}}
  const raid=wrRaidOn(en),capHit=!!T.isCap[cell];let fell=false;
  /* people of the place: the people living on the hex, as many as the referee lets go with it */
  let ppAsk=0,ppGot=0,ppS3=null,ppMsg='';try{if(!raid)ppAsk=ppWantAt(T,cell,bi);}catch(e){ppAsk=0;}
  let win,t=now,seal=null,seal2=null,pe=od.p,w=aw&&!aw.direct&&aw.defending?aw.defending:'',roll=null,mvDoc=null;
  if(S.db){
    /* the die tumbles in the panel while the referee answers, so the wait is the roll and not a line of text */
    S.attacking=true;S.warMsg='';updateMapPanel();wr3DieSpin();
    /* k, this attack's own id, sent with every try: an answer lost on the way (the line dropped, or the 20 seconds ran out
       while the referee was still at it) is asked for again with it, and the referee hands back the battle it fought rather
       than fighting another (functions/index.js, battle). It is kept five minutes for this hex, which stays selected after
       "could not be reached", so pressing Attack again settles that battle: one readiness point and one roll of the dice,
       however many tries (bug report, 4 Dec 2026) */
    const P=S.wrPend&&S.wrPend.c===cell&&S.wrPend.d===en.id&&Date.now()-S.wrPend.t<5*60000?S.wrPend:null,k=P?P.k:nwId();
    const ask=async()=>{try{const api=await window.claude.use('referee');return api?await api.battle({d:en.id,c:cell,p:od.p,w,k,h:od.attHelp.map(h=>h.id),...(capHit?{cap:1,occ:wrOccIds(T,en.id)}:{}),...(!capHit&&!raid&&typeof csgCity==='function'&&csgCity(T,cell)?{ct:1}:{}),...(ppAsk>0&&!en.npc?{pp:ppAsk}:{})}):{ok:false,why:'none'};}catch(e){return {ok:false,why:(e&&e.code)||'unavailable'};}};
    let res=await ask();
    /* a master spy's gift the referee has not credited: its report was still waiting to be saved (or landed just after the
       referee read the record). Send the save, and ask once more */
    if(res&&!res.ok&&res.why==='ready'&&S.nation&&spyGiftUnseen(S.nation,res.gt,Date.now())){await flushNow();if(S.nation)res=await ask();}
    /* the nation's record declares no army (a save from before apwSet, 25 Dec 2026): nothing was fought and no readiness
       spent. Save it again, with its army, and ask once more */
    if(res&&!res.ok&&res.why==='army'&&S.nation){saveSoon();await flushNow();if(S.nation)res=await ask();}
    S.attacking=false;
    S.wrPend=res&&!res.ok&&res.why==='unavailable'?P||{k,c:cell,d:en.id,t:Date.now()}:null;
    if(!S.nation)return;
    if(!res||!res.ok){
      const why=res&&res.why;
      if(why==='ready'){const n=clone(S.nation),ms=readyMs(n);n.ready=0;n.readyAt=Date.now()+clamp(Number(res.next)||ms,0,ms)-ms;commit(n);}
      S.warMsg=why==='cap'?`The referee counts ${Number(res.cap)||gsCapOf(0)} hexes taken in the last ${gsWinH()} hours. Your army must hold its gains before it advances again.`:why==='wait'?cundWaitSay(en.id):why==='pause'?caPzSay():why==='cease'?ccfWaitSay(en.id):why==='full'?cpsFullSay(en.n.name,Number(res.next)||0):why==='csiege'?'The referee counts no siege of this city ready for the assault. Lay siege to it first, and storm it once the siege has stood; the referee’s clock may run a moment behind yours.':why==='fade'?`Nobody has given an order in ${en.n.name} for ${FADE.neglect} days or more, so there is nobody to fight: its war is over. Hexes beside your land can be taken over without one.`:why==='coming_soon'?COMING_SOON:why==='maintenance'?MAINTENANCE:why==='ready'?'Your army is not ready: the referee counts no readiness left. It returns as usual.':why==='banned'?'This account is banned, so its army cannot fight.':why==='hidden'?(iAmHidden()?HID_WAR:`The moderators have hidden ${en.n.name} while they look into a report, so the battle was not fought.`):why==='rcpact'?'The referee refused the battle: the recruits’ pact binds the two of you for a month after one recruited the other.':why==='pact'?'The referee refused the battle: a pact binds the two sides. It must be ended or broken first.':why==='nation'?'Your nation has not reached the region yet. Try again in a moment.':why==='army'?'The region has no army on record for your nation yet, so the battle was not fought and no readiness was spent. Try again once your nation is saved.':why==='gone'?`${en.n.name} is no longer a nation of this region, so the battle was not fought.`:why==='again'?'That attack was already settled by the referee. Press Attack again for a new one.':why==='unavailable'?'The referee could not be reached. Press Attack again in a moment: this attack is fought once and costs one readiness point, however many tries it takes.':'The battle was not fought: the referee could not be reached. Try again in a moment.';
      /* the line dropped: the hex stays selected, so the readiness line stays in view and pressing Attack again sends the same
         attack (k), which the referee settles once (bug report, 4 Dec 2026) */
      if(why!=='unavailable')S.mapTarget=null;updateMapPanel();redrawMaps();return;
    }
    win=!!res.win;fell=!!(win&&capHit&&res.fell);if(fell&&res.doc&&typeof res.doc.ni==='string'&&res.doc.ni)mvDoc=res.doc;if(res.doc&&res.id)wrPut(res.id,res.doc);t=Number(res.t)||Date.now();roll=typeof res.roll==='number'?res.roll:null;seal=typeof res.s==='string'?res.s:null;seal2=typeof res.s2==='string'?res.s2:null;pe=typeof res.p==='number'?res.p:od.p;if(typeof res.w==='string')w=res.w;now=Date.now();
    /* the figure the referee sealed, exactly (a computer nation's: the game's own count) */
    if(en.npc)ppGot=ppAsk;else if(typeof res.pp==='number'&&res.pp>0&&typeof res.s3==='string'){ppGot=res.pp;ppS3=res.s3;}
  }else{roll=Math.random();win=roll<od.p;}
  if(!S.db)ppGot=ppAsk;
  const n=clone(S.nation),msgs=[];
  spendReady(n,now);
  applyEffects(n,{wealth:-0.3,happy:-0.4,mil:win?0.3:-0.2});
  /* war, round two: each attack wears the nation down a little; one on land that was never its own ends its grace */
  n.wwy=clamp((+n.wwy||0)+0.25,0,100);
  /* war, round three: the battle counted in its war, and its report */
  wr3Count(n,en,win,raid);
  try{S.wrBattle={t:now,cell,where:placePhrase(cell),fn:en.n.name,win,fell,raid:raid&&win,roll,p:pe,pc:od.p,att:od.att,def:od.def,f:wr3Factors(T,cell,od,fr.get(cell),mi,bi)};}catch(e){S.wrBattle=null;}
  if(n.grc&&n.grc.u>now&&n.grc.t<=now&&T.orig[cell]!==mi)n.grc={...n.grc,u:now};
  n.conq=(n.conq||[]).slice();
  if(win&&raid){
    /* a raid: the hex stays theirs, idle for a day; the raiders bring its stores home */
    const e=w?{c:cell,t,w,d:en.id}:{c:cell,t,d:en.id};if(seal)e.s=seal;if(seal2)e.s2=seal2;if(typeof refSig(e)==='string')REF.ok.set(refK(myId(),e),true);
    n.raid=(Array.isArray(n.raid)?n.raid.filter(x=>x&&now-x.t<30*DAY):[]).concat(e).slice(-60);
    const target=cityState(T).byCell.get(cell),lv=target&&target.hi===bi?cxProtectLevel(target.rec,'econDef'):0,L=cxRaidLoot(wrLoot(cell),lv),st=stockNow(n,now);for(const r in L)st[r]=stockLimit(n,r,num0(st[r])+L[r]);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
    n.gw={...(n.gw||{}),[en.id]:clamp(((n.gw||{})[en.id]||0)-2,-GW_MAX,GW_MAX)};
    n.log.unshift({t:now,k:'raid',a:en.id,b:en.n.name,fx:landName(cell),c:cell});
    msgs.push(`Victory. Your raiders struck ${placePhrase(cell)} and came home with ${list(Object.entries(L).map(([r,v])=>v+' '+r))}. The hex yields nothing for ${en.n.name} for a day.`);
  }
  else if(win){const e=w?{c:cell,t,w,d:en.id}:{c:cell,t,d:en.id};if(seal)e.s=seal;if(seal2)e.s2=seal2;if(typeof refSig(e)==='string')REF.ok.set(refK(myId(),e),true);
    if(ppGot>0){e.pp=ppGot;if(ppS3){e.s3=ppS3;try{PPSV.ok.set(ppSealK(myId(),e),true);}catch(err){}}}n.gw={...(n.gw||{}),[en.id]:clamp(((n.gw||{})[en.id]||0)-3,-GW_MAX,GW_MAX)};n.conq.push(e);n.log.unshift({t:now,k:'conq',a:en.id,b:en.n.name,fx:landName(cell),c:cell});
    const gv=wgForPick(T,cell,bi);
    if(!gv&&ppGot>0)try{ppRampAdd(n,ppGot,now,'q',cell,en.id);ppAnchorTaken(n,T,cell,ppGot,now);ppcWarAdd(n,en.id,'pg',ppGot);n.log.unshift({t:now+2,k:'ppin',a:landName(cell),b:en.n.name,fx:cpFmt(ppGot),c:cell});ppMsg=`Its ${cpFmt(ppGot)} people are yours now; your census counts them in over the next ${fmtDur(Math.max(0,ppRampEnd(n,now)-now))}.`;}catch(err){}
    if(gv){n.bx=(n.bx||[]).concat({c:cell,t:t+1,to:gv.id,fr:myId(),wr:1,...(ppGot>0?{pp:ppGot}:{})});n.log.unshift({t:now,k:'hand',a:gv.id,b:gv.n.name,fx:landName(cell),c:cell});msgs.push(`Victory. Your forces took a hex ${placePhrase(cell)} from ${en.n.name} and handed it to ${gv.n.name}.`);}
    else if(fell&&mvDoc){n.log.unshift({t:now+1,k:'ctake',a:en.id,b:en.n.name,fx:en.n.capital||''});msgs.push(`Victory. ${en.n.capital||'Their capital'} has fallen, but the government of ${en.n.name} got out in time and has moved to ${mvDoc.nn||'another city'}. The war goes on: lay siege to its new capital to finish it. Decide the fate of ${en.n.capital||'the city you took'} on your desk.`);}
    else if(fell){n.log.unshift({t:now+1,k:'csack',a:en.id,b:en.n.name,fx:en.n.capital||''});msgs.push(`Victory. ${en.n.capital||'Their capital'} has fallen, and with it ${en.n.name}. Its land taken in war is yours to keep.`);
      /* the computer nations that condemned it think less of this one (functions/npc-falls.js) */
      const F=en.npc?wrEndsAt(null).find(f=>f.d===en.id):null;if(F&&F.cd&&F.cd.length){const gw={...(n.gw||{})};for(const id of F.cd)gw[id]=clamp((gw[id]||0)-NPC_COND_GW,-GW_MAX,GW_MAX);n.gw=gw;msgs.push(`${list(F.cd.map(nameOf))} ${F.cd.length===1?'condemns':'condemn'} the attack, and will ask the Assembly to do the same.`);}}
    else msgs.push(`Victory. Your forces took a hex ${placePhrase(cell)} from ${en.n.name}.`);}
  else msgs.push(`${en.n.name} held the line. Your attack was repelled.`);
  /* people of the place: after the word of the victory, which the report and the toast lead with */
  if(ppMsg)msgs.push(ppMsg);
  if(pe<od.p-0.005)msgs.push(`The referee put your chance at ${Math.round(pe*100)}%, not ${Math.round(od.p*100)}%: it goes by both armies as last saved.`);
  const counters=fell&&en.npc?[]:[bi];for(const id of fell&&en.npc?[]:alliesOf(en.id)){const j=T.byId[id];if(j!==undefined&&T.list[j].npc&&atWar(id,myId()))counters.push(j);}
  let struck=0;
  for(const ci of counters){
    const x=T.list[ci];if(!x.npc||struck>=2)continue;
    const ct=npcCounter(T,ci);
    if(ct&&ct.cell!==cell&&Math.random()<ct.p*(ci===bi?1:0.5)){struck++;n.conq.push({c:ct.cell,t:now+struck,n:x.id});n.log.unshift({t:now+struck,k:'lost',a:x.id,b:x.n.name,fx:landName(ct.cell),c:ct.cell});msgs.push(`${x.n.name} struck back and took a hex ${placePhrase(ct.cell)}.`);}
  }
  n.conq=dedupeConq(n.conq);n.log=n.log.slice(0,60);if(win&&!raid)gsWeary(n,now);
  commit(n);
  S.wgFor=null;S.warMsg=msgs.join(' ');S.mapTarget=null;S.mapSel=en.id;updateMapPanel();redrawMaps();toast(msgs[0]);
}
function declareWar(id){
  if(!String(id).startsWith('npc-')&&!civicRegistered()){toast('A Registered Nation is required for offensive wars against players. Link a sign-in account in your account menu.');return;}
  const x=findNation(id);if(!x||x.me||!S.nation)return;
  if(iAmHidden()){toast(HID_WAR);return;}
  if(pol(S.nation).pacifistConstitution){toast('Your pacifist constitution forbids declaring war.');return;}
  if(!canFeature(S.nation,'war')){toast('Declaring war unlocks at '+fmtPopShort(featureAt('war'))+' people.');return;}
  if(!x.npc&&!canFeature(x.n,'war')){toast(x.n.name+' has fewer than '+fmtPopShort(featureAt('war'))+' people and is protected from war.');return;}
  if(sameAlliance(myId(),id))return;
  {const tb=tyWarBlock(id);if(tb){toast(tb);return;}}
  const ws=warWith(id),now=Date.now();if(ws.war||(ws.truceUntil&&ws.truceUntil>now))return;
  const n=clone(S.nation);
  if(n.wars&&n.wars[id]&&n.wars[id].t)n.wh=(n.wh||[]).concat({w:id,a:n.wars[id].t,b:(n.peace&&n.peace[id])||now}).slice(-40);
  n.wars={...(n.wars||{}),[id]:{t:now}};
  if(n.peace&&n.peace[id]){n.peace={...n.peace};delete n.peace[id];}
  applyEffects(n,{mil:1,happy:-1,civil:-0.5});n.gw={...(n.gw||{}),[id]:clamp(((n.gw||{})[id]||0)-15,-GW_MAX,GW_MAX)};
  n.log.unshift({t:now,k:'war',a:id,b:x.n.name});n.log=n.log.slice(0,60);
  commit(n);
  const defenders=alliesOf(id).map(nameOf);
  S.confirmWar=null;S.warMsg=`${S.nation.name} is at war with ${x.n.name}${defenders.length?`, and with ${defenders.length===1?'its ally':'its allies'} ${list(defenders)}`:''}. `+(reachableFrom(territory(),id)?'Their hexes within reach are outlined in red: select one to plan an attack.':OUT_OF_REACH);
  updateMapPanel();redrawMaps();toast('War declared on '+x.n.name+'.');
  S.relMsg={id,txt:S.warMsg};if(S.view!=='map')render();
}
/* Peace on current lines keeps every conquest where it stands; withdrawing hands back the hexes
   you took from them first (border changes in your own record). A computer nation signs at once
   unless you hold its land, until the war has dragged on and it offers terms itself. */
function offerPeace(id,terms){
  const x=findNation(id);if(!x||!S.nation)return;
  const ws=warWith(id);if(!ws.war||!ws.direct)return;
  const now=Date.now(),me=myId(),T=territory(),mine=occupiedFrom(T,T.byId[me],T.byId[id]);
  terms=terms==='return'&&mine.length?'return':'keep';
  const done=()=>{S.relMsg={id,txt:S.warMsg};if(S.view==='map'){S.mapTarget=null;updateMapPanel();redrawMaps();}else render();};
  if(x.npc&&!ws.theyOffered&&terms==='keep'&&mine.length){S.warMsg=`${x.n.name} will not sign while your troops hold ${hexWord(mine.length)} of its land. Withdraw from it, or keep fighting: once the war has dragged on, it will offer peace on current lines.`;toast(`${x.n.name} refused peace on current lines.`);done();return;}
  const n=clone(S.nation),prev=S.nation;
  if(terms==='return'){n.bx=(n.bx||[]).concat(mine.map((c,k)=>({c,t:now+k,to:id,fr:me})));n.gw={...(n.gw||{}),[id]:clamp(((n.gw||{})[id]||0)+8,-GW_MAX,GW_MAX)};}
  n.peace={...(n.peace||{}),[id]:now};n.pterm={...(n.pterm||{}),[id]:terms};
  S.nation=n;const after=pairWar(me,id);S.nation=prev;
  const back=terms==='return'?` Your troops withdrew from ${hexWord(mine.length)} of ${x.n.name}’s land.`:'';
  if(!after.war){applyEffects(n,{happy:2});n.log.unshift({t:now,k:'peace',a:id,b:x.n.name,fx:terms});n.log=n.log.slice(0,60);S.warMsg=`The war with ${x.n.name} is over.${back} A truce now holds for ${truceWord(id)}${x.npc?`, and ${x.n.name} will not join an alliance with you for three days`:''}.`;}
  else S.warMsg=`You offered peace to ${x.n.name}.${back} Your army holds its fire while the offer stands; the war ends when they accept${after.ends?`, or by itself at ${peaceWhen(after.ends,now)} if they have not answered by then`:''}.`;
  commit(n);toast(after.war?'Peace offered to '+x.n.name+'.':'Peace with '+x.n.name+'.');done();
}
/* beside an offer of theirs, and its one button (Accept peace): nothing ends before it is taken or takes effect by itself */
function peaceOpen(id,ws){return ` You need not answer: the war goes on until ${ws.ends?'then':'you do'}, and your army may still attack. Accepting ends it at once, with a truce of ${truceWord(id)}.`;}
/* when an unanswered peace offer takes effect: "14:30 tomorrow" */
function peaceWhen(t,now){return fmtTime(t)+dayTail(t,now||Date.now());}
const OUT_OF_REACH='None of their hexes are within reach yet. Your army can strike up to 3 hexes beyond your border or your allies’ borders, and your border moves outward each time you spend land credits on the map.';
function reachableFrom(T,id){const bi=T.byId[id];if(bi===undefined)return 0;let k=0;for(const c of frontier(T).keys())if(T.owner[c]===bi)k++;return k;}
function warNotice(){
  if(!S.nation)return '';
  const en=enemies();if(!en.length)return '';
  const T=territory(),mi=T.byId[myId()],lost=mi===undefined?0:T.lost[mi];
  const offers=en.filter(x=>{const w=warWith(x.id);return w.direct&&w.theyOffered&&!w.iOffered;});
  return `<button class="notice war" data-act="go" data-v="war"><span class="notice-k">War office</span><span>At war with ${esc(list(en.map(x=>x.n.name)))}.${lost?` ${lost===1?'One of your hexes is':lost+' of your hexes are'} occupied.`:''}${offers.length?` ${esc(list(offers.map(x=>x.n.name)))} ${offers.length===1?'has':'have'} offered peace.`:''}</span><span class="notice-go">Open the war office →</span></button>`;
}
function allianceNotice(){
  if(!S.nation)return '';
  const me=myId(),P=politics(),bits=[];
  for(const A of P.al.values())if(!A.npc&&A.invited.includes(me)&&!A.members.includes(me))bits.push(`${A.name} has invited you to join`);
  const mine=P.al.get(me);if(mine&&mine.pending.length)bits.push(`${list(mine.pending.map(nameOf))} ${mine.pending.length===1?'wants':'want'} to join ${mine.name}`);
  if(!bits.length)return '';
  return `<button class="notice" data-act="go" data-v="diplomacy"><span class="notice-k">Foreign office</span><span>${esc(bits.join('. '))}.</span><span class="notice-go">Open diplomacy →</span></button>`;
}
function pips(r,max){max=max||READY_BASE;return `<span class="pips${max>10?' many':''}" role="img" aria-label="${r} of ${max} ready">${Array.from({length:max},(_,k)=>`<i class="pip${k<r?' on':''}"></i>`).join('')}</span>`;}
function armyBlock(T,mi){
  const rd=readiness(S.nation,Date.now()),en=enemies(),lost=T.lost[mi]||0;
  const enLinks=en.map(e=>{const w=warWith(e.id);return `<button class="linkish" data-act="map-select" data-id="${esc(e.id)}">${esc(e.n.name)}</button>${w.direct&&w.theyOffered&&!w.iOffered?' (offers peace)':''}`;});
  return `<div class="army"><p class="eyebrow">Army</p><dl class="mp-dl"><div><dt>Strength</dt><dd>${brig(S.nation)}</dd></div><div><dt>Readiness</dt><dd>${pips(rd.r,rd.max)}</dd></div>${(()=>{const w=drWords(econOf(S.nation));return w?`<div><dt><span aria-hidden="true">⚔️</span> Joint training</dt><dd>${esc(w)}</dd></div>`:'';})()}<div><dt>Alliance</dt><dd>${esc(allianceName(myId()))}</dd></div>${lost?`<div><dt>Occupied by enemies</dt><dd>${lost} ${lost===1?'hex':'hexes'}</dd></div>`:''}</dl>
    <p class="mp-note">${rd.r<rd.max?`The next readiness point arrives in ${fmtDur(rd.next)}. `:''}${en.length?`At war with ${list(enLinks)}. `+(frontier(T).size?'Hexes you can attack are outlined in red.':OUT_OF_REACH):'You are at peace. Select a nation on the map to declare war on it.'}</p></div>`;
}
function warControls(x){
  if(x.me||!S.nation||cellOf(S.nation.loc)<0)return '';
  const me=myId(),ws=warWith(x.id),now=Date.now(),nm=esc(x.n.name);
  if(sameAlliance(me,x.id))return `<div class="war-box calm"><p><b>${nm} is your ally.</b> ${typeof cptOn==='function'&&cptOn()?'Each of you is at war only when it joins the war itself: one that is attacked calls the other to arms.':'Your armies fight together: allied troops join each other’s attacks and defend each other’s land.'}</p></div>`;
  if(ws.war){
    let body;
    if(!ws.direct)body=ws.attacker===me?`<p>You attacked their ally ${esc(nameOf(ws.defending))}, so ${nm} has joined the war. It ends when you make peace with ${esc(nameOf(ws.defending))}.</p>`:`<p>${esc(nameOf(ws.attacker))} attacked your ally ${esc(nameOf(ws.defending))}, so you are at war too. ${reachableFrom(territory(),x.id)?'Select one of their hexes outlined in red to strike back.':esc(OUT_OF_REACH)}</p>`;
    else{
      const T=territory(),mi=T.byId[me],ei=T.byId[x.id],mine=occupiedFrom(T,mi,ei).length,theirs=occupiedFrom(T,ei,mi).length;
      const held=(mine?`You hold ${hexWord(mine)} of their land. `:'')+(theirs?`They hold ${hexWord(theirs)} of yours. `:'');
      const pt=x.npc?null:((x.n.pterm||{})[me]),mt=(S.nation.pterm||{})[x.id];
      if(ws.iOffered)body=`<p>You offered peace${mt==='return'?' and withdrew from their land':''}. Your army holds its fire while the offer stands; the war ends when ${nm} accepts${ws.ends?`, or by itself at ${peaceWhen(ws.ends,now)} if ${nm} has not answered by then`:''}. ${held}</p>`;
      else if(ws.theyOffered)body=`<p>${nm} has offered peace${pt==='return'?' and withdrawn from your land':x.npc?' on current lines: its generals are tired of the war':''}.${ws.ends?` Unless you answer first, the peace takes effect by itself at ${peaceWhen(ws.ends,now)}.`:''}${peaceOpen(x.id,ws)} ${held}</p>`;
      else body=`<p>${ws.byMe?'You declared this war.':`${nm} declared war on you.`} ${held}${reachableFrom(T,x.id)?'Select one of their hexes outlined in red to plan an attack.':esc(OUT_OF_REACH)}${x.npc?(mine?` ${nm} will not make peace while you hold its land, unless you withdraw or the war drags on.`:''):' They can strike back whenever they play.'}</p>`;
      body+=`<div class="row">${peaceButtons(x,ws,false)}</div>`;
    }
    return `<div class="war-box"><p class="war-k">${ws.direct?'At war':'Alliance war'} since ${fmtDate(ws.since)}${relDays(ws.since)}</p>${body}</div>`;
  }
  if(iAmHidden())return `<div class="war-box calm"><p>${esc(HID_WAR)}</p></div>`;
  if(!x.npc&&!civicRegistered())return `<div class="war-box calm"><button class="btn danger" disabled aria-describedby="account-war-requirement">Declare war</button>${accountActionHint('war')}<p class="hint">War also requires ${fmtPopShort(featureAt('war'))} people and the normal treaty and protection requirements.</p></div>`;
  if(pol(S.nation).pacifistConstitution)return `<div class="war-box calm"><p>Your pacifist constitution forbids declaring war. An edict may give you the chance to change it.</p></div>`;
  if(ws.truceUntil&&ws.truceUntil>now)return `<div class="war-box calm"><p>A truce holds until ${fmtTime(ws.truceUntil)}${dayTail(ws.truceUntil,now)}.</p></div>`;
  if(!canFeature(S.nation,'war'))return `<div class="war-box calm"><p>Declaring war unlocks at ${fmtPopShort(featureAt('war'))} people. Until then, grow, trade and make friends.</p></div>`;
  if(!x.npc&&!canFeature(x.n,'war'))return `<div class="war-box calm"><p>${nm} has fewer than ${fmtPopShort(featureAt('war'))} people, so it is protected from war.</p></div>`;
  {const tb=tyWarBlock(x.id);if(tb)return `<div class="war-box calm"><p>${esc(tb)}</p><div class="row"><button type="button" class="btn ghost sm" data-act="dp-ty-go" data-id="${esc(x.id)}">Treaties</button></div></div>`;}
  if(S.confirmWar===x.id){const def=alliesOf(x.id).map(nameOf);return `<div class="war-box"><p class="war-k">Declare war on ${nm}?</p><p>Your army can then attack their hexes within reach. Every attack costs money and morale${x.npc?`, and ${nm} will strike back`:''}.${typeof cptBeside==='function'&&cptOn()?cptBeside(x.id):def.length?` ${def.length===1?'Its ally':'Its allies'} ${esc(list(def))} will defend it.`:''}</p><div class="row"><button class="btn danger solid" data-act="war-declare" data-id="${esc(x.id)}">Declare war</button><button class="btn ghost" data-act="war-cancel">Cancel</button></div></div>`;}
  return `<div class="row" style="margin-top:16px"><button class="btn danger" data-act="war-ask" data-id="${esc(x.id)}">Declare war…</button></div>`;
}
function targetPanel(T,cell,reach){
  const mi=T.byId[myId()],bi=T.owner[cell],x=T.list[bi],od=battle(T,cell,mi,bi,reach),rd=readiness(S.nation,Date.now());
  const notes=[];
  if(od.terr>1)notes.push(`${MAP.T[cell]===4?'Mountains':'Hills'} give the defender a ${Math.round((od.terr-1)*100)}% advantage.`);
  notes.push(...cityDefNotes(T,bi,cell));
  {const l=x&&!x.npc?gsLvAt(x.n,Date.now()):0;if(l)notes.push(`${x.n.name} has a ${gsName(l)}: its army may take up to ${gsCapOf(l)} hexes in any ${gsWinH()} hours.`);}
  if(reach.gap)notes.push(`Your troops must cross ${reach.gap} ${reach.gap===1?'hex':'hexes'} of open ground or sea to reach it, losing 15% of their strength for each.`);
  if(reach.amph&&!pol(S.nation).navalFleet)notes.push('Part of the route is by sea, which costs another 25%.');
  notes.push(`${od.kA} of your or your allies’ hexes border it, against ${od.kB} of theirs.`);
  if(od.attHelp.length)notes.push(`Allied troops from ${list(od.attHelp.map(h=>h.name))} join the assault.`);
  if(od.defHelp.length)notes.push(`${list(od.defHelp.map(h=>h.name))} ${od.defHelp.length===1?'helps':'help'} defend it.`);
  notes.push(...od.intel);
  /* the factors as a list, the way the battle report shows them afterwards, so the forecast and the report read alike */
  return `<p class="eyebrow">Attack target</p><h2 class="mp-h">${terrName(cell)} on ${esc(landName(cell))}</h2><p class="muted">Held by ${esc(x.n.name)}${T.occ[cell]?', as land taken in war':''}.</p>
    <dl class="mp-dl"><div><dt>Your attacking force</dt><dd>${Math.round(od.att*10)}</dd></div><div><dt>Their defence</dt><dd>${Math.round(od.def*10)}</dd></div><div><dt>Chance of success</dt><dd>${Math.round(od.p*100)}%</dd></div></dl>
    ${notes.length?`<div class="wr3-br-f" style="margin-top:14px"><p class="eyebrow">What counts</p><ul>${notes.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`:''}${wgForField(T,cell,bi)}
    ${thrHTML(od.p,null,'The referee’s die')}
    <div class="die-wrap">${warDieHTML(S.attacking?1+Math.floor(Math.random()*99):null,S.attacking?'rolling':'')}<p class="die-say">${S.attacking?'The referee is rolling the dice…':S.db?'The die is cast on the server, once for this attack.':'The die is cast once for this attack.'}</p></div>
    <div class="row" style="margin-top:14px"><button class="btn danger solid" data-act="attack"${rd.r<1||conqCap(S.nation)||S.attacking?' disabled':''}>Attack</button><button class="btn ghost" data-act="map-untarget">Cancel</button></div>
    <p class="hint" style="margin-top:10px">${conqCap(S.nation)?esc(conqCap(S.nation)):rd.r<1?`Your army is not ready. The next readiness point arrives in ${fmtDur(rd.next)}.`:`Uses 1 readiness point. You have ${rd.r} of ${rd.max}.`}</p>${gsMeter(S.nation)}`;
}

/* alliance actions: each one a request to the server (functions/alliances.js, civic ops al*), whose answer comes back
   through the region's listener (alConnect). The nation's own log keeps what it did, for the news and achievements. */
async function alReq(d){
  const api=await Promise.resolve(window.claude&&typeof window.claude.use==='function'?window.claude.use('civic'):null);
  if(!api)throw Object.assign(new Error('offline'),{code:'unavailable'});return api.request(d);
}
function alErrText(e){const m=(e&&e.message)||'';if((e&&e.code)==='unavailable'||/network|failed to fetch|offline|internal/i.test(m))return 'The server could not be reached. Check your connection and try again.';return m||'That did not work. Try again in a moment.';}
function alPaint(){if(['diplomacy','alliance','visit','region'].includes(S.view))render();}
async function alAct(op,d,done){
  if(OBS){toast(obsWord()+': nothing can be changed.');return null;}
  if(S.mode!=='world'){toast('Alliances need the online game.');return null;}
  if(AL.busy)return null;AL.busy=op;AL.msg='';alPaint();
  try{const r=(await alReq(Object.assign({op},d)))||{};if(done)done(r);return r;}
  catch(e){AL.msg=alErrText(e);toast(AL.msg);return null;}
  finally{AL.busy='';alPaint();}
}
function alLog(k,a,b,fx){if(!S.nation)return;const n=clone(S.nation),e={t:Date.now(),k,a,b};if(fx)e.fx=fx;n.log.unshift(e);n.log=n.log.slice(0,60);commit(n);}
/* the player's own alliance of a type: the one the Alliance tab shows (AL.ty) unless a type is named */
function alMine(id,ty){const A=seatsOf(id||myId())[ty||alTy()];return A&&!A.npc?A:null;}
/* the type the Alliance tab shows: the one chosen, else the first the player holds, else a defence pact */
function alTy(){const s=S.nation?seatsOf(myId()):{};
  /* an alliance whose type changed while it was shown: follow it to its new type */
  if(AL_TY_KEYS.includes(AL.ty)){if(s[AL.ty]||!AL.tyAid)return AL.ty;const m=AL_TY_KEYS.find(t=>s[t]&&s[t].id===AL.tyAid);if(m)AL.ty=m;return AL.ty;}
  return AL_TY_KEYS.find(t=>s[t]&&!s[t].npc)||'def';}
/* the player's own alliances (no computer alliance), in type order */
function alMineAll(){if(!S.nation)return [];const s=seatsOf(myId());return AL_TY_KEYS.map(t=>s[t]).filter(A=>A&&!A.npc);}
function alRoleOf(A,id){
  if(!A||A.npc)return '';
  if(!A.srv)return A.founder===id?'ld':A.members.includes(id)?'m':'';
  const m=A.doc.mem[id];if(!m||!A.members.includes(id))return '';return A.doc.ld===id?'ld':alOfficeOf(m)||'m';
}
const AL_RANK={m:1,o:2,s:2,p:2,g:2,w:2,x:2,ld:3};
function alCan(A,id,min){return (AL_RANK[alRoleOf(A,id)]||0)>=AL_RANK[min];}
function alMigrateNow(A){
  if(!A||!A.legacy||S.mode!=='world'||OBS||AL.tried[A.founder])return;AL.tried[A.founder]=Date.now();
  alReq({op:'alMigrate',f:A.founder}).catch(()=>{});
}
function foundAlliance(){
  const f=S.alForm||{},name=String(f.name||'').trim().replace(/\s+/g,' ').slice(0,40);
  if(!canFeature(S.nation,'alli')){AL.msg='Founding an alliance unlocks at '+fmtPopShort(featureAt('alli'))+' people. You can still join one when invited.';render();return;}
  if(name.length<3){AL.msg='Give the alliance a name of at least three characters.';render();return;}
  const ty=AL_TYPES[f.ty]?f.ty:'def',have=alMine(null,ty);
  if(have){AL.msg=`You are already in a ${AL_TY_UI[ty].n.toLowerCase()}, ${have.name}. A nation belongs to one alliance of each type.`;render();return;}
  if(alSeatsHeld(myId())>=alSeatsFor(popNow(S.nation))){AL.msg=alSeatsMsg();render();return;}
  const tg=String(f.tg||'');if(tg&&!AL_TG_RE.test(tg)){AL.msg=AL_TG_BAD;render();return;}
  alAct('alFound',{name,...(tg?{tg}:{}),mo:String(f.mo||''),ty,acc:AL_ACCESS[f.acc]?f.acc:'apply',col:f.col||AL_COLS[0][0],...(f.ac?{ac:f.ac}:{}),em:alEmOf(f)},()=>{
    alLog('alfound',myId(),name);AL.tab='alliance';AL.ty=ty;AL.sub='members';S.alForm=null;toast(name+' has been founded.');});
}
function inviteAlly(id,aid){inviteAllyBase(id,aid);}
function inviteAllyBase(id,aid){
  const A=alById(aid)||alMine(),x=findNation(id);if(!A||!x)return;
  const say=t=>{AL.msg=t;S.relMsg={id,txt:t};alPaint();};
  if(A.legacy){alMigrateNow(A);say('Your alliance is moving to the new alliance office. Try again in a moment.');return;}
  if(!alMay(A,myId(),'gate')){say(`Only the ${alWho(A,'gate')} can invite nations.`);return;}
  if(warWith(id).war){say(`You are at war with ${x.n.name}. Make peace before inviting them.`);return;}
  if(x.npc){const L=findNation(A.leader),a=affinity(x.n,L?L.n:S.nation);if(a<ALLY_MIN){say(`${x.n.name} declined. Its values are too far from your leader’s: affinity ${a} of the ${ALLY_MIN} needed.`);return;}}
  if(alFull(A)){say(`${A.name} has no place left. More places come with renown and an Alliance Hall.`);return;}
  return alAct('alInvite',{aid:A.id,id},r=>{
    if(r.waits){say(cptSaid('let',A.name,id));return;}
    /* a computer nation is noted here; a player let in is noted from its membership (alAdmitSync), as one is that accepts an invitation later */
    if(r.joined&&x.npc)alLog('aladmit',id,x.n.name,A.name);
    say(r.joined?`${x.n.name} has joined ${A.name}.`:`Invitation sent to ${x.n.name}. They join when they accept.`);});
}
function withdrawAlly(id){
  const A=alMine();if(!A||!A.srv)return;
  if(A.members.includes(id)||A.doc.npc[id])return alAct('alRemove',{aid:A.id,id},r=>{if(r.waits){toast(cptSaid('off',A.name,id));return;}alLog('alremove',id,nameOf(id),A.name);});
  return alAct('alUninvite',{aid:A.id,id});
}
function joinAlliance(aid,note){
  const A=politics().al.get(aid);if(!A||A.npc)return;
  if(A.members.some(m=>warWith(m).war)){AL.msg=`You are at war with a member of ${A.name}. Make peace first.`;alPaint();return;}
  const ty=A.ty||'def',have=alMine(null,ty);
  if(have&&have!==A){AL.msg=`You are already in a ${AL_TY_UI[ty].n.toLowerCase()}, ${have.name}. A nation belongs to one alliance of each type: leave it first, or join an alliance of another type.`;alPaint();return;}
  if(alSeatsHeld(myId())>=alSeatsFor(popNow(S.nation))){AL.msg=alSeatsMsg();toast(AL.msg);alPaint();return;}
  if(A.legacy){alMigrateNow(A);AL.msg=`${A.name} is moving to the new alliance office. Try again in a moment.`;alPaint();return;}
  return alAct('alRequest',{aid,x:String(note||'').slice(0,200)},r=>{
    if(r.waits){AL.msg=cptSaid('in',A.name);toast(AL.msg);return;}
    if(r.joined){alLog('aljoin',aid,A.name);AL.tab='alliance';AL.ty=ty;AL.sub='members';toast(`${S.nation.name} has joined ${A.name}.`);}
    else{AL.msg=`Request sent. You join ${A.name} when its leader or an officer approves.`;toast('Request sent to '+A.name+'.');}});
}
function alDecline(aid){return alAct('alCancel',{aid,decline:true});}
function alCancelRequest(aid){return alAct('alCancel',{aid});}
function alAnswerRequest(id,yes,aid){const A=alById(aid)||alMine();if(!A||!A.srv)return;return alAct('alAnswer',{aid:A.id,id,yes:!!yes},r=>{/* the admission is noted from its membership (alAdmitSync) */if(r.waits)toast(cptSaid('let',A.name,id));else if(yes&&r.why==='seats')toast(`${nameOf(id)} is in as many alliances as its people allow.`);else if(yes&&r.why==='gone')toast(`${nameOf(id)} has joined another ${AL_TY_UI[A.ty]?AL_TY_UI[A.ty].n.toLowerCase():'alliance'} or left the region.`);});}
/* how many alliances the player's people allow, and when the next opens */
function alSeatsMsg(){const nx=alSeatNext(popNow(S.nation));return `Your nation has no free alliance slot.${nx?` The next slot opens at ${fmtPopShort(nx)} people. Grow your population or leave an alliance first.`:' Leave an alliance first.'}`;}
function leaveAlliance(aid){
  const A=alById(aid)||alMine();S.confirmLeave=false;
  if(!A){render();return;}
  const lead=alRoleOf(A,myId())==='ld',solo=A.members.filter(m=>!NPC_SET.has(m)).length<=1,disband=lead&&(S.alDisband||solo);
  if(A.legacy){const n=clone(S.nation),now=Date.now();
    if(n.alli){n.log.unshift({t:now,k:'aldisband',a:myId(),b:n.alli.name});delete n.alli;}else n.log.unshift({t:now,k:'alleave',a:A.id,b:A.name});
    n.allyOf='';n.alLeft=now;n.log=n.log.slice(0,60);commit(n);render();toast(lead?A.name+' has been dissolved.':'You have left '+A.name+'.');return;}
  return alAct('alLeave',{aid:A.id,disband},r=>{S.alDisband=false;
    if(r.waits){toast(cptSaid('out',A.name));return;}
    alLog(r.dissolved?'aldisband':'alleave',r.dissolved?myId():A.id,A.name);
    toast(r.dissolved?A.name+' has been dissolved.':'You have left '+A.name+'.'+(r.marked?` It was soon after supplies from its treasury: the ledger says so, and ${A.name} is closed to you for ${Math.round(AL_RULES.grant.bar/DAY)} days.`:''));});
}

/* spies */
const INTEL={caught:'Agent captured',nothing:'Nothing of interest',dossier:'Military dossier',survey:'Border survey',theft:'Stolen blueprints',sabotage:'Sabotage',informant:'An informant in their high command',master:'Masterstroke'};
const INTEL_TABLE=[['1','Agent captured','caught'],['2–5','Nothing of interest','nothing'],['6–9','Military dossier','dossier'],['10–12','Border survey','survey'],['13–15','Stolen blueprints','theft'],['16–18','Sabotage','sabotage'],['19','Informant','informant'],['20','Masterstroke','master']];
/* agents: a named roster, agRoster (the Bureau, with Intelligence). Ready ones are free and not on home duty */
function agentsMax(n){return 3+(pol(n).spyAgency?1:0)+buRecruits(n);}
function agents(n,now,id){
  const R=agRoster(n),who=id||myId();let r=0,busy=0,next=Infinity;
  for(const a of R){if(a.h)continue;const f=agFreeAt(n,a,now,who);if(f<=now)r++;else{busy++;if(f-now<next)next=f-now;}}
  return {r,max:R.length,next:busy?next:0};
}
function spyParts(me,tg,ag){
  const parts=[],sk=Math.floor((me.s.sci+me.s.edu)/70);
  if(sk)parts.push(['your science and education',sk]);
  if(pol(me).spyAgency)parts.push(['Foreign Intelligence Service',2]);
  if(pol(tg).counterIntel)parts.push(['their counter-intelligence',-2]);
  if(pol(tg).surveillance)parts.push(['their mass surveillance',-1]);
  if((tg.s.mil+tg.s.safety)/2>70)parts.push(['their security forces',-1]);
  if(ag){const lb=ag.lv>=5?2:ag.lv>=3?1:0;if(lb)parts.push([`${ag.nm}’s experience`,lb]);if(ag.sp==='s')parts.push([`${ag.nm}, a scout`,1]);}
  return parts;
}
function spyKind(die,eff){if(die===1)return 'caught';if(die===20||eff>=20)return 'master';if(eff>=19)return 'informant';if(eff>=16)return 'sabotage';if(eff>=13)return 'theft';if(eff>=10)return 'survey';if(eff>=6)return 'dossier';return 'nothing';}
function dossierOf(x){
  const tot=BUDGET.reduce((a,[k])=>a+(x.n.budget[k]||0),0)||1,now=Date.now(),wars=allNations().filter(y=>y.id!==x.id&&atWar(x.id,y.id)).length;
  return {b:brigades(x.n),rd:x.npc?null:readiness(x.n,now).r,mx:maxReady(x.n),dp:Math.round((x.n.budget.defence||0)/tot*1000)/10,al:allianceName(x.id),wp:WAR_POLICIES.filter(k=>pol(x.n)[k]).map(k=>POLICIES[k][0]),w:wars};
}
function weakestHex(T,id){
  const bi=T.byId[id];if(bi===undefined)return -1;
  const B=T.list[bi],fr=S.nation?frontier(T):new Map();let best=-1,bv=Infinity,bestFr=-1,bfv=Infinity;
  for(let c=0;c<MAP.N;c++){
    if(T.owner[c]!==bi||T.isCap[c])continue;
    let edge=false,kB=0;for(let d=0;d<6;d++){const nb=MAP.nbr[c*6+d];if(nb<0||T.owner[nb]!==bi)edge=true;else kB++;}
    if(!edge)continue;
    const v=armyPower(B.n)/(1+hexDist(B.cap,c)/30)*TERR_DEF[MAP.T[c]]*(0.7+0.15*kB)*defenceMult(B.n,c);
    if(v<bv){bv=v;best=c;}
    if(fr.has(c)&&v<bfv){bfv=v;bestFr=c;}
  }
  return bestFr>=0?bestFr:best;
}
/* A master spy's gift (27 November 2026): a readiness point, which the referee credits from the spy report at the next
   battle (functions/war-rules.js spyGifts, the same gap and age). None when the army is already fully ready, or when a gift
   came less than SPY_GIFT_GAP ago, so the game never shows a point the referee will not count. The report keeps which
   (rp: 1 given, 0 the army was full, -1 too soon after the last); one from before has no rp and counts as given. */
const SPY_GIFT_GAP=30*60000,SPY_GIFT_AGE=6*3600000;
const spyGave=r=>!!r&&typeof r==='object'&&r.k==='master'&&(r.rp===undefined||r.rp===1);
function spyGiftRule(n,now){
  if(readiness(n,now).r>=maxReady(n))return 0;
  for(const r of (n&&n.intel)||[])if(spyGave(r)&&Number(r.t)<=now&&now-Number(r.t)<SPY_GIFT_GAP)return -1;
  return 1;
}
/* a gift this game gave that the referee has not credited yet (gt: the last it credited, from its answer) */
function spyGiftUnseen(n,gt,now){return ((n&&n.intel)||[]).some(r=>spyGave(r)&&Number(r.t)>(Number(gt)||0)&&now-Number(r.t)<SPY_GIFT_AGE);}
function sendSpy(id){
  const x=findNation(id);if(!x||x.me||!S.nation||S.spyRolling)return;
  const now=Date.now(),n=clone(S.nation),ag=agPick(n,'w',now);if(!ag)return;
  const die=1+Math.floor(Math.random()*20),mod=clamp(spyParts(n,x.n,ag).reduce((s,p)=>s+p[1],0),-9,9),kind=spyKind(die,die+mod);
  const rep={t:now,tg:id,tn:x.n.name,r:die,m:mod,k:kind,ai:ag.i};if(ag.g)rep.ag=ag.g;
  ag.r=now+agRestMs(n);agGain(n,ag,!['caught','nothing'].includes(kind));agPut(n,ag,now);
  if(kind==='dossier'||kind==='informant'||kind==='master'){rep.d=dossierOf(x);ibFileSet(n,id,{a:{b:rep.d.b,rd:rep.d.rd,mx:rep.d.mx,dp:rep.d.dp,al:String(rep.d.al||'').slice(0,40),w:rep.d.w,t:now}},now);try{if(clsOf(x.n).includes('mil'))clsRead(n,id,['mil'],now);}catch(e){}}
  if(kind==='survey'||kind==='master'){rep.c=weakestHex(territory(),id);}
  if(kind==='survey'||kind==='informant')rep.u=now+6*3600000;
  if(kind==='sabotage')rep.u=now+2*3600000;
  if(kind==='master'){rep.u=now+3*3600000;rep.rp=spyGiftRule(n,now);if(rep.rp===1)addReady(n,now);}
  const ally=sameAlliance(myId(),id),gwd=(kind==='caught'?(ally?-10:-5):0)+(ally?-2:0);
  if(gwd){n.gw={...(n.gw||{}),[id]:clamp(((n.gw||{})[id]||0)+gwd,-GW_MAX,GW_MAX)};rep.gw=gwd;}
  if(kind==='theft'){if((n.intel||[]).some(r=>r.tg===id&&r.k==='theft'&&!r.dim&&now-r.t<DAY))rep.dim=1;else applyEffects(n,{sci:2,mil:1});}
  if(kind==='caught'){applyEffects(n,{happy:-1});n.log.unshift({t:now,k:'caught',a:id,b:x.n.name});n.log=n.log.slice(0,60);}
  n.intel=[rep].concat(n.intel||[]).slice(0,12);
  commit(n);
  /* the referee reads the gift from the saved report: save it now, before the next attack asks */
  if(rep.rp===1)saveSoon();
  S.spyTarget=id;S.spyShow=null;S.spyRolling=true;render();
  const done=()=>{S.spyRolling=false;S.spyShow=rep;render();redrawMaps();};
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce||(typeof axNoFlash==='function'&&axNoFlash())){done();return;}
  let k=0;const tick=setInterval(()=>{const el=document.getElementById('die-n');if(el)el.textContent=String(1+Math.floor(Math.random()*20));if(++k>=14){clearInterval(tick);done();}},70);
}
function intelEffects(tid,cell){
  const now=Date.now(),out={att:1,def:1,notes:[]};let sab=false,inf=false,sur=false;
  for(const r of (S.nation&&S.nation.intel)||[]){
    if(r.tg!==tid||!r.u||r.u<=now)continue;
    if((r.k==='sabotage'||r.k==='master')&&!sab){sab=true;const T=territory(),ct=cityState(T).byCell.get(cell),di=T.byId[tid],lv=ct&&ct.hi===di?cxProtectLevel(ct.rec,'cyberDef'):0,cut=cxCyberCut(lv);out.def*=1-cut/100;out.notes.push(`Your saboteurs have cut their defences by ${cut}%${lv?' after Cyber Defence':''} until ${fmtTime(r.u)}.`);}
    if(r.k==='informant'&&!inf){inf=true;out.att*=1.15;out.notes.push(`Your informant adds 15% to your attack until ${fmtTime(r.u)}.`);}
    if((r.k==='survey'||r.k==='master')&&r.c===cell&&!sur){sur=true;out.att*=1.25;out.notes.push('Your spies surveyed this hex: +25% to your attack.');}
  }
  return out;
}
/* the hexes a survey marks on the map: each only while the nation surveyed still holds it, as the 25% in intelEffects
   counts only against that nation. A hex taken since, by the spy's own army or anyone, or one whose nation fell and left
   it in other hands, is no weak point of theirs any more, and a mark on it read as a target on the spy's own land
   (VIT-3WAHJ). T: the territory the map is drawn from */
function activeSurveys(T){
  const now=Date.now(),R=((S.nation&&S.nation.intel)||[]).filter(r=>(r.k==='survey'||r.k==='master')&&r.c>=0&&r.u>now);
  if(!R.length)return R;T=T||territory();
  return R.filter(r=>{const bi=T.byId[r.tg];return bi!==undefined&&T.owner[r.c]===bi;});
}

/* the foreign office page */
const DIE_SVG='<svg viewBox="0 0 100 100" aria-hidden="true"><polygon class="die-o" points="50,3 91,27 91,73 50,97 9,73 9,27"/><polygon class="die-i" points="50,24 75,66 25,66"/><path class="die-l" d="M50,3L50,24M91,27L50,24M91,27L75,66M91,73L75,66M50,97L75,66M50,97L25,66M9,73L25,66M9,27L25,66M9,27L50,24"/></svg>';
function dieHTML(val,cls){return `<div class="die${cls?' '+cls:''}" id="die">${DIE_SVG}<span class="die-n" id="die-n" aria-live="polite">${val==null?'d20':val}</span></div>`;}
/* the referee's die, cast at an attack: the same component with its own ids, so it can stand beside the spy's */
function warDieHTML(val,cls){return `<div class="die war sm${cls?' '+cls:''}" id="wr3-die">${DIE_SVG}<span class="die-n${val==null?' rest':''}" id="wr3-die-n" aria-live="polite">${val==null?'d100':val}</span></div>`;}
/* the scale the roll is read against: the win zone up to the chance, and the pin where the roll landed */
function thrHTML(p,roll,label){
  const pc=clamp(Math.round(p*100),0,100),r=roll==null?null:clamp(Math.round(roll*100),0,100);
  return `<div class="thr">${label?`<p class="eyebrow">${label}</p>`:''}<div class="thr-bar" role="img" aria-label="The hex is taken on a roll under ${pc} of 100${r==null?'':`. Rolled ${r}`}"><i style="width:${pc}%"></i>${r==null?'':`<span class="thr-pin" style="left:${r}%"></span>`}</div>
    <div class="thr-sc"><span>0</span><span>${r==null?pc:r+' rolled'}</span><span>99</span></div>
    ${r==null?`<div class="thr-k"><span><i class="thr-win"></i>Under ${pc} takes the hex</span><span><i class="thr-lose"></i>${pc} and over is repelled</span></div>`:`<p class="thr-roll">Needed under ${pc} · rolled ${r}</p>`}</div>`;
}
function dossierHTML(d){
  if(!d)return '';
  return `<dl class="mp-dl">${d.b!=null?`<div><dt>Army</dt><dd>${d.b.toLocaleString('en-US')} ${d.b===1?'brigade':'brigades'}</dd></div>`:''}${d.rd!=null?`<div><dt>Readiness</dt><dd>${d.rd} of ${d.mx}</dd></div>`:''}<div><dt>Defence spending</dt><dd>${d.dp}% of the budget</dd></div><div><dt>Alliance</dt><dd>${esc(d.al)}</dd></div><div><dt>Wars</dt><dd>${d.w}</dd></div><div><dt>Military policies</dt><dd>${d.wp.length?esc(d.wp.join(', ')):'None'}</dd></div></dl>`;
}
function reportHTML(r){
  const nm=esc(r.tn),eff=r.r+r.m,tg=findNation(r.tg);
  const hex=r.c>=0?`${terrName(r.c).toLowerCase()} on ${esc(landName(r.c))}`:'';
  const show=r.c>=0&&tg?`<div class="row" style="margin-top:10px"><button class="btn ghost" data-act="map-open" data-id="${esc(r.tg)}">Show on the map</button></div>`:'';
  let body;
  switch(r.k){
    case 'caught':body=`<p>Your agent was arrested in ${esc(tg?tg.n.capital:'their capital')} and paraded on the evening news. Morale at home has slipped, and your next agent will take an extra hour to train.</p>`;break;
    case 'nothing':body='<p>Your agent came home with a tan, a fridge magnet and nothing else.</p>';break;
    case 'dossier':body=`<p>Your agent copied ${nm}’s military files.</p>${dossierHTML(r.d)}`;break;
    case 'survey':body=r.c>=0?`<p>Your agent mapped ${nm}’s defences and found the weakest point: ${hex}. Your attacks on that hex are 25% stronger until ${fmtTime(r.u)}.</p>${show}`:`<p>${nm} has no land to survey.</p>`;break;
    case 'theft':body=r.dim?`<p>Your agent photographed the plans for ${nm}’s newest weapons, but they were the same plans your agents stole yesterday. Nothing new was learned.</p>`:`<p>Your agent photographed the plans for ${nm}’s newest weapons. Your science rose by 2 and your military by 1.</p>`;break;
    case 'sabotage':body=`<p>Your agent cut ${nm}’s supply lines. Their defences against your attacks are 25% weaker until ${fmtTime(r.u)}.</p>`;break;
    case 'informant':body=`<p>A senior officer in ${nm}’s army now works for you. Your attacks on ${nm} are 15% stronger until ${fmtTime(r.u)}.</p>${dossierHTML(r.d)}`;break;
    default:body=`<p>Everything went right. Their defences against you are 25% weaker until ${fmtTime(r.u)}${r.c>=0?`, their weakest hex (${hex}) is marked on your map`:''}, ${r.rp===0?'and the stolen timetables would have readied your army sooner, but it is already fully ready':r.rp===-1?`and the stolen timetables would have readied your army sooner, but a spy’s readiness point came in the last ${Math.round(SPY_GIFT_GAP/60000)} minutes and only one comes in that time`:'and the stolen timetables gave your army an extra readiness point'}.</p>${dossierHTML(r.d)}${show}`;
  }
  return `<div class="report k-${r.k}"><p class="report-roll">Rolled ${r.r}${r.m?` ${r.m>0?'+':'−'} ${Math.abs(r.m)} = ${eff}`:''} against ${nm}</p><h3 class="report-h">${INTEL[r.k]}</h3>${body}${r.gw?`<p class="hint" style="margin-top:8px">${r.k==='caught'?'The arrest':'Spying on an ally'} cost ${-r.gw} goodwill with ${nm}.</p>`:''}</div>`;
}
function allianceSection(){
  const me=myId(),P=politics(),A=allianceOf(me),n=S.nation,msg=S.alMsg?`<p class="war-msg">${esc(S.alMsg)}</p>`:'';
  const memRow=(id,founder,canRemove)=>{const x=findNation(id);if(!x)return '';return `<li class="mem"><span class="mflag">${flagSVG(x.n.flag,'Flag of '+x.n.name)}</span><span class="mem-n">${nationLink(x.id,x.n.name,x.me)}${id===founder?'<span class="chip">Founder</span>':''}${x.npc?'<span class="chip">Computer</span>':''}</span><span class="mem-v">${brig(x.n)}</span>${canRemove?`<button class="linkish small" data-act="al-withdraw" data-id="${esc(id)}">Remove</button>`:''}</li>`;};
  let body='';
  if(A&&!A.npc){
    const isF=A.founder===me,total=A.members.reduce((s,id)=>{const x=findNation(id);return s+(x?brigades(x.n):0);},0);
    let tools='';
    if(isF){
      const req=A.pending.map(id=>`<li class="mem"><span class="mem-n">${esc(nameOf(id))} asks to join</span><button class="btn" data-act="al-invite" data-id="${esc(id)}">Approve</button></li>`).join('');
      const inv=A.invited.map(id=>`<li class="mem"><span class="mem-n">${esc(nameOf(id))} has not answered yet</span><button class="linkish small" data-act="al-withdraw" data-id="${esc(id)}">Withdraw</button></li>`).join('');
      const cands=allNations().filter(x=>!x.me&&!allianceOf(x.id)&&!A.invited.includes(x.id)&&!A.pending.includes(x.id)).map(x=>({x,af:x.npc?affinity(x.n,n):101})).sort((a,b)=>b.af-a.af).map(o=>o.x);
      tools=`${req?`<h3 class="lbl-h" style="margin-top:18px">Requests to join</h3><ul class="mems">${req}</ul>`:''}${inv?`<h3 class="lbl-h" style="margin-top:18px">Invitations sent</h3><ul class="mems">${inv}</ul>`:''}
        ${cands.length?`<div class="field" style="margin-top:18px"><label for="al-cand">Invite a nation</label><div class="name-row"><select class="input" id="al-cand">${cands.map(x=>{const af=x.npc?affinity(x.n,n):0;return `<option value="${esc(x.id)}">${esc(x.n.name)}${x.npc?` (computer, affinity ${af}: ${af>=ALLY_MIN?'would join':'too far apart'})`:' (player)'}</option>`;}).join('')}</select><button class="btn" data-act="al-invite-sel">Invite</button></div><p class="hint">Computer-run nations join if their values are close to yours: affinity ${ALLY_MIN} or more.</p></div>`:''}`;
    }
    body=`<div class="al-card"><p class="eyebrow">Your alliance</p><h3 class="al-name">${esc(A.name)}</h3><p class="muted">${A.members.length} ${A.members.length===1?'member':'members'} · ${total.toLocaleString('en-US')} brigades combined</p><ul class="mems">${A.members.map(id=>memRow(id,A.founder,isF&&id!==me)).join('')}</ul>${tools}
      ${S.confirmLeave?`<div class="war-box"><p class="war-k">${isF?'Dissolve':'Leave'} ${esc(A.name)}?</p><p>${isF?'Every member becomes unaligned.':'Your allies will no longer defend you, and you will no longer defend them.'}</p><div class="row"><button class="btn danger solid" data-act="al-leave">${isF?'Dissolve alliance':'Leave alliance'}</button><button class="btn ghost" data-act="al-leave-cancel">Cancel</button></div></div>`:`<div class="row" style="margin-top:16px"><button class="btn ghost" data-act="al-leave-ask">${isF?'Dissolve alliance…':'Leave alliance…'}</button></div>`}</div>`;
  }else{
    const req=n.allyOf?P.al.get(n.allyOf):null;
    const invites=[...P.al.values()].filter(x=>!x.npc&&x.invited.includes(me));
    const open=[...P.al.values()].filter(x=>!x.npc&&x!==req&&!invites.includes(x));
    body=`${req?`<div class="info" style="margin-bottom:14px">You asked to join <b>${esc(req.name)}</b>. You join when ${esc(nameOf(req.founder))} approves. <button class="linkish small" data-act="al-leave">Cancel request</button></div>`:''}
      ${invites.map(x=>`<div class="al-inv"><p><b>${esc(x.name)}</b> has invited you to join. Its members: ${esc(list(x.members.map(nameOf)))}.</p><button class="btn" data-act="al-join" data-id="${esc(x.id)}">Join ${esc(x.name)}</button></div>`).join('')}
      <form id="al-form" class="al-form" novalidate><label class="lbl-h" for="al-name">Found an alliance${canFeature(S.nation,'alli')?'':' · unlocks at '+fmtPopShort(featureAt('alli'))+' people'}</label><div class="name-row"><input class="input" id="al-name" data-bind="alname" maxlength="40" placeholder="The Northern Concord" value="${esc(S.alName||'')}" autocomplete="off"><button class="btn" type="submit"${accountActionHint('alliance')?' disabled aria-describedby="account-alliance-requirement"':''}>Found</button></div>${accountActionHint('alliance')}<p class="hint">You become its founder and decide who joins. Computer-run nations with similar values can be invited too.</p></form>
      ${open.length?`<h3 class="lbl-h" style="margin-top:20px">Player alliances</h3><ul class="mems">${open.map(x=>`<li class="mem"><span class="mem-n"><b>${esc(x.name)}</b> · ${x.members.length} ${x.members.length===1?'member':'members'}</span>${req?'':`<button class="btn ghost" data-act="al-join" data-id="${esc(x.id)}">Ask to join</button>`}</li>`).join('')}</ul>`:''}`;
  }
  const blocs=NPC_BLOCS.map(b=>`<li><b>${esc(b.name)}</b>: ${esc(list(b.members.map(nameOf)))}</li>`).join('');
  return `<section class="dip-sec"><h2 class="h2" id="dip-al-h">Alliance</h2>${msg}${body}<h3 class="lbl-h" style="margin-top:22px">Computer alliances</h3><ul class="blocs">${blocs}</ul><p class="hint">Attack one member of an alliance and the others defend it.</p></section>`;
}
/* an ally's war this nation has not joined. One list and one wording for the Wars tab and the war office,
   so the two cannot drift apart. */
function allyWars(){
  const me=myId(),out=[];
  if(!S.nation)return out;
  for(const a of alliesOf(me))for(const x of allNations()){
    if(x.me||x.id===a||sameAlliance(me,x.id)||warWith(x.id).war)continue;
    const w=pairWar(a,x.id);if(!w.war||w.agg!==a)continue;
    out.push({a,x,since:w.since,tr:warWith(x.id).truceUntil||0});
  }
  return out;
}
function allyWarMeta(j){return `Your ally ${esc(nameOf(j.a))} declared war on it on ${esc(fmtDate(j.since))}${relDays(j.since)} · you have not joined`;}
function allyWarCtl(j,now){
  return pol(S.nation).pacifistConstitution?'<p class="hint">Your pacifist constitution forbids joining.</p>'
    :j.tr>(now||Date.now())?`<p class="hint">A truce holds until ${esc(fmtTime(j.tr))}.</p>`
    :`<button type="button" class="btn danger" data-act="war-declare" data-id="${esc(j.x.id)}">Join the war</button>`;
}
/* what a war has come to, in four figures: the battles fought, the ground won and lost, and who holds whose
   land. A border war stops at its cap, so that takes the fourth place and carries a bar. */
function warFigs(x,T,now){
  const me=myId(),ws=warWith(x.id),mi=T.byId[me],ei=T.byId[x.id],s=(S.nation.wst||{})[x.id],out=[];
  if(s)out.push({k:'Battles',v:s.a?`${s.w} <span class="of">won of</span> ${s.a}${s.r?` (${s.r} ${s.r===1?'raid':'raids'})`:''}`:'none fought'});
  if(s){let h=null;try{h=wr3Hexes(S.nation,me,x.id,s.t,now);}catch(e){}if(h)out.push({k:'Hexes',v:`+${h.tk} / −${h.ls}`});}
  const mine=occupiedFrom(T,mi,ei).length,theirs=occupiedFrom(T,ei,mi).length;
  out.push({k:'You hold',v:mine?`${mine} of theirs`:'none of theirs'});
  if(ws.direct&&ws.byMe&&ws.g==='b'){const tk=wrTakenIn(S.nation,x.id,ws.since);
    out.push({k:'Border cap',v:`${tk} <span class="of">of</span> ${BORDER_CAP}<span class="war-cap${tk>=BORDER_CAP?' full':''}"><i style="width:${Math.min(100,Math.round(tk/BORDER_CAP*100))}%"></i></span>`});}
  else out.push({k:'They hold',v:theirs?`${theirs} of yours`:'none of yours',down:theirs>0});
  return out;
}
/* the one line that says where a war stands, and the clock on an offer nobody has answered yet */
function warWhen(x,T,now){
  const me=myId(),ws=warWith(x.id),nm=esc(x.n.name);
  if(!ws.direct)return ws.attacker===me
    ?{t:`${nm} joined the war to defend its ally. It ends when you make peace with ${esc(nameOf(ws.defending))}.`}
    :{t:`It ends when ${esc(nameOf(ws.defending))} makes peace. You cannot make peace with ${nm} on your own.`};
  const mine=occupiedFrom(T,T.byId[me],T.byId[x.id]).length;
  const clock=ws.ends>now?` It takes effect by itself in <b class="num" data-mvcd="${ws.ends}">${esc(fmtWait(ws.ends-now))}</b>.`:'';
  if(ws.iOffered)return {t:`You offered peace${((S.nation.pterm||{})[x.id])==='return'?' and withdrew from their land':''}. Your army holds its fire until ${nm} answers.${clock}`};
  if(ws.theyOffered){const pt=x.npc?null:((x.n.pterm||{})[me]);
    return {offer:true,t:`${nm} has offered peace${pt==='return'?' and withdrawn from your land':x.npc?' on current lines':''}.${clock}${mine?` You keep the ${hexWord(mine)} you hold.`:''}${peaceOpen(x.id,ws)}`};}
  if(mine&&x.npc)return {t:`${nm} will not make peace while you hold its land, unless you withdraw or the war drags on.`};
  return null;
}
/* One row for each war, ordered by what needs an answer rather than by where the nations sit on the map:
   an offer waiting on you, then an offer of yours running out, then a war in which they hold your land. */
function warRank(x,T){
  const w=warWith(x.id);
  if(!w.direct)return 4;
  if(w.theyOffered&&!w.iOffered)return 0;
  if(w.iOffered)return 1;
  return occupiedFrom(T,T.byId[x.id],T.byId[myId()]).length?2:3;
}
function warRow(x,T,now){
  const ws=warWith(x.id),chips=[`<span class="chip war">${ws.direct?'At war':'Alliance war'}</span>`];
  if(ws.direct&&ws.theyOffered&&!ws.iOffered)chips.push('<span class="chip ok">Offers peace</span>');
  else if(ws.direct&&ws.iOffered)chips.push('<span class="chip">You offered peace</span>');
  const G=WAR_GOALS[ws.g];
  const meta=ws.direct
    ?`${G?esc(G.n)+' · ':''}${ws.byMe?'you declared war':'they declared war'} on ${esc(fmtDate(ws.since))}${relDays(ws.since)}${x.npc?' · computer':''}`
    :`${ws.attacker===myId()?`You attacked their ally ${esc(nameOf(ws.defending))}`:`${esc(nameOf(ws.attacker))} attacked your ally ${esc(nameOf(ws.defending))}`} on ${esc(fmtDate(ws.since))}${relDays(ws.since)}`;
  let figs=[],when=null;
  try{figs=warFigs(x,T,now);when=warWhen(x,T,now);}catch(e){}
  return `<li class="war-r${ws.direct?'':' calm'}"><div class="war-r-h"><span class="mflag">${flagSVG(x.n.flag,'Flag of '+x.n.name)}</span>
    <span class="war-r-n"><b>${nationLink(x.id,x.n.name,false)}</b><span class="war-r-meta">${meta}</span></span>
    <span class="war-r-chips">${chips.join('')}</span></div>
    ${figs.length?`<dl class="war-f">${figs.map(f=>`<div><dt>${esc(f.k)}</dt><dd${f.down?' class="down"':''}>${f.v}</dd></div>`).join('')}</dl>`:''}
    ${when?`<p class="war-when${when.offer?' offer':''}">${when.t}</p>`:''}
    <div class="row"><button type="button" class="btn ghost sm" data-act="map-open" data-id="${esc(x.id)}">Map</button>${ws.direct?peaceButtons(x,ws,false):`<button type="button" class="btn ghost sm" data-act="map-open" data-id="${esc(ws.defending)}">Open ${esc(nameOf(ws.defending))}</button>`}</div></li>`;
}
function warsSection(){
  const now=Date.now();let T=null;try{T=territory();}catch(e){}
  if(!S.nation||!T)return `<section class="dip-sec"><h2 class="h2">Wars</h2><p class="muted">You are at peace with everyone.</p></section>`;
  const en=enemies().slice().sort((a,b)=>warRank(a,T)-warRank(b,T)||warWith(b.id).since-warWith(a.id).since);
  const joins=allyWars(),truces=allNations().filter(x=>!x.me&&!warWith(x.id).war&&(warWith(x.id).truceUntil||0)>now);
  const rows=en.map(x=>warRow(x,T,now)).join('');
  /* at peace, the section no longer says you are at peace with everyone and then lists an ally's war */
  const lede=en.length?'':joins.length
    ?`<p class="muted">Your own borders are quiet. ${joins.length===1?`Your ally ${esc(nameOf(joins[0].a))} is at war with ${esc(joins[0].x.n.name)}, and you may join it or stay out.`:'Your allies are at war, and you may join them or stay out.'}</p>`
    :'<p class="muted">You are at peace with everyone.</p>';
  const head=en.length?`<div class="row" style="margin-bottom:4px"><button class="btn ghost sm" data-act="go" data-v="war">Open the war office</button><span class="hint">${en.length===1?'One war is on':en.length+' wars are on'}. Ordered by what needs an answer.</span></div>`:'';
  const allyRows=joins.map(j=>`<li class="war-r calm"><div class="war-r-h"><span class="mflag">${flagSVG(j.x.n.flag,'Flag of '+j.x.n.name)}</span>
    <span class="war-r-n"><b>${nationLink(j.x.id,j.x.n.name,false)}</b><span class="war-r-meta">${allyWarMeta(j)}</span></span>
    <span class="war-r-chips"><span class="chip">Ally’s war</span></span></div>
    <div class="row">${allyWarCtl(j,now)}<button type="button" class="btn ghost sm" data-act="map-open" data-id="${esc(j.x.id)}">Open ${esc(j.x.n.name)}</button></div></li>`).join('');
  return `<section class="dip-sec"><h2 class="h2">Wars</h2>${head}${rows?`<ul class="wars">${rows}</ul>`:lede}
    ${allyRows?`${en.length?'<h3 class="lbl-h" style="margin-top:24px">Your allies’ wars</h3>':''}<ul class="wars"${en.length?'':' style="margin-top:18px"'}>${allyRows}</ul>`:''}
    ${truces.length?`<p class="hint" style="margin-top:16px">Truces in force with ${esc(list(truces.map(x=>x.n.name)))}.</p>`:''}${warPicker()}</section>`;
}
function spySection(now){
  const n=S.nation,ag=agents(n,now),targets=allNations().filter(x=>!x.me);
  const sel=targets.some(x=>x.id===S.spyTarget)?S.spyTarget:((enemies()[0]||targets[0]||{}).id);
  const tx=targets.find(x=>x.id===sel),parts=tx?spyParts(n,tx.n):[],mod=parts.reduce((s,p)=>s+p[1],0);
  const shown=S.spyRolling?null:S.spyShow,dieVal=S.spyRolling?'…':shown?shown.r:null,dieCls=S.spyRolling?'rolling':shown?(shown.r===20?'crit-hi':shown.r===1?'crit-lo':''):'';
  const reports=c3Reports(n,now);
  return `<section class="dip-sec"><h2 class="h2">Intelligence</h2>
    <div class="spy-card">
      <div class="spy-top">${dieHTML(dieVal,dieCls)}<div><p class="eyebrow">Agents</p>${pips(ag.r,ag.max)}<p class="hint" style="margin-top:6px">${ag.r<ag.max?`Next agent ready in ${fmtDur(ag.next)}.`:'All agents are ready.'}</p></div></div>
      <form id="spy-form" class="spy-form" novalidate><label class="lbl-h" for="spy-target">Send a spy to</label><div class="name-row"><select class="input" id="spy-target" data-bind="spyt">${targets.map(x=>`<option value="${esc(x.id)}"${x.id===sel?' selected':''}>${esc(x.n.name)}${warWith(x.id).war?' (enemy)':sameAlliance(myId(),x.id)?' (ally)':''}</option>`).join('')}</select><button class="btn" type="submit"${ag.r<1||S.spyRolling?' disabled':''}>Roll the die</button></div>
      <p class="hint">Your agent rolls a d20${mod?` ${mod>0?'+':'−'} ${Math.abs(mod)}`:''}${parts.length?`: ${esc(parts.map(p=>`${p[1]>0?'+':'−'}${Math.abs(p[1])} ${p[0]}`).join(', '))}`:''}. A natural 1 is always caught and a natural 20 always succeeds.</p></form>
      <div id="spy-result" aria-live="polite">${shown?reportHTML(shown):S.spyRolling?'<p class="muted">Your agent slips across the border…</p>':''}</div>
      <ol class="odds">${INTEL_TABLE.map(([r,l,k])=>`<li class="${shown&&shown.k===k?'hit':''}"><b>${r}</b><span>${l}</span></li>`).join('')}</ol>
    </div>
    ${reports?`<h3 class="lbl-h" style="margin-top:22px">Reports</h3><ul class="reps">${reports}</ul>`:''}</section>`;
}
function diplomacyView(now){
  return `<header class="vh"><p class="eyebrow">Foreign office</p><h1>Diplomacy</h1><p>Alliances, wars and spies. Allies fight together: their armies join your attacks and defend your land, and anyone who attacks one member is at war with all of them.</p></header>
  <div class="dip-grid"><div class="dip-col">${allianceSection()}${warsSection()}</div><div class="dip-col">${neighboursSection()}${spySection(now)}</div></div>`;
}

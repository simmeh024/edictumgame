/* ───────── the capital taken (22 November 2026) ─────────
   The owner: "write 15 different edicts when a capital gets taken, offer different choices, even of taking it over as a
   city, also captured cities should not affect the city cap". For each capital this nation takes (a fall with F.a its
   own id), one of CQ_ISSUES lands on its desk; what it decides is kept in n.cqd (the falls decided). Taken over as a city
   (cqc), the capital becomes a city of this nation on its old hex, marked cq (the nation it was taken from), with its
   finished buildings when cqb says so (not wonders; as many as a city has room for). A captured city counts for nothing
   against the cities a nation may found (cityCount), and for a fortnight it is unsettled (cxMood). */
const CQ_UNSETTLED=14*DAY,CQ_MOOD=-10;
/* the cities that count against the cap: those founded, not captured (cityCount counts them all) */
function cityFounded(n){return cityList(n).filter(c=>!c.cq).length;}
/* The captured cities a nation holds (free cities and tribes that joined it count too, and the settlements
   nations took in until 31 December 2026: all carry cq), how
   many it may hold, and why it can take no more ('' while there is room). CQ_MAX was 10 until 24 December 2026; the
   Hall of Keys (2026-12-24-hall-of-keys.js) raises cqCap and adds its advice to cqFull. A nation over its limit keeps
   every city it has. */
function cqHeld(n){return (Array.isArray(n&&n.cities)?n.cities:[]).filter(c=>c&&c.cq).length;}
function cqCap(n){return CQ_MAX;}
function cqFull(n){const k=cqCap(n);return cqHeld(n)>=k?`${n.name} holds the most captured cities it can (${k}).`:'';}
/* a building that stands in a city as it is taken over: not a second Hall of Keys, a nation has one */
function cqKeeps(n,k){return !(k==='keyhall'&&nationHas(n,k));}
/* how long a captured city stays unsettled */
function cqUnsettled(ct,now){return CQ_UNSETTLED;}
/* the fates decided (cqd, ccd) and the cities razed (czr) a record keeps: more than the captured cities it may hold */
const CQ_KEEP=250;
/* 23 November 2026, the owner: the edict about the ruins could not be opened, and two capitals' edicts could not stack.
   It arrived at Date.now(), a new time on every draw of the desk, so the card asked to open an edict the next draw no
   longer had; and one waited for the other. Now each capital taken has its own edict, all on the desk together (as
   room allows), each one of the fifteen not already there, and each arrives at the moment its capital fell (F.ft): the
   same on every draw, and the desk keeps it, so an edict knows its capital by its arrival time. An edict drawn before
   (at some other moment) stands for the oldest capital no other edict on the desk is about. What the edict decides,
   answered or vetoed, decides that capital (cqAct, CQ_NOW). */
const CQ_SET=new Set(CQ_ISSUES.map(i=>i.id));
/* the capitals this nation took whose fate it has not decided yet, the oldest first */
function cqFalls(n){
  if(!n||S.mode!=='world')return [];const me=myId(),done=new Set(Array.isArray(n.cqd)?n.cqd:[]);
  return wrFallsAt(null).filter(F=>F.a===me&&!done.has(F.id)&&F.ft>=(n.founded||0));
}
function cqFall(n){return cqFalls(n)[0]||null;}
/* the capital-taken edicts on the desk, each with the capital it is about (or null) */
function cqPairs(n,FL){
  FL=FL||cqFalls(n);const E=(Array.isArray(n&&n.inbox)?n.inbox:[]).filter(x=>x&&CQ_SET.has(x.id)),used=new Set(),out=new Map();
  for(const x of E){const F=FL.find(F=>F.ft===x.at&&!used.has(F.id));if(F){used.add(F.id);out.set(x,F);}}
  for(const x of E)if(!out.has(x)){const F=FL.find(F=>!used.has(F.id))||null;if(F)used.add(F.id);out.set(x,F);}
  return out;
}
/* the capital the edict x is about */
function cqFallOf(n,x){
  const FL=cqFalls(n);if(!x)return FL[0]||null;
  const F=FL.find(F=>F.ft===x.at);if(F)return F;
  for(const [y,G] of cqPairs(n,FL))if(y.id===x.id)return G;
  return FL[0]||null;
}
/* the edicts due: one for each capital taken that no edict on the desk is about, oldest first */
function cqDue(n,now){
  if(OBS||!n||n.npc||!Array.isArray(n.inbox)||S.mode!=='world')return [];
  const FL=cqFalls(n);if(!FL.length)return [];
  const P=cqPairs(n,FL),have=new Set([...P.values()].filter(Boolean).map(F=>F.id)),taken=new Set([...P.keys()].map(x=>x.id));
  const recent=new Set((n.answered||[]).filter(a=>now-(+a.t||0)<30*DAY).map(a=>a.id)),out=[];
  for(const F of FL){
    if(have.has(F.id))continue;
    /* a different one for each capital: the fall's own draw among those not on the desk, nor decided in the last month */
    const free=CQ_ISSUES.filter(i=>!taken.has(i.id)),L=free.filter(i=>!recent.has(i.id)),pool=L.length?L:free;if(!pool.length)break;
    const id=pool[hash(F.id)%pool.length].id;taken.add(id);out.push({id,at:F.ft});
  }
  return out;
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=[];try{if(m&&Array.isArray(m.inbox)&&deskN(m.inbox)<EDICT_KEEP)due=cqDue(m,now);}catch(e){console.warn('capital taken',e);}if(!due.length)return m;
  const out=m===n?clone(m):m;for(const x of due)if(deskN(out.inbox)<EDICT_KEEP)out.inbox.push(x);return out;
})(syncInbox);
/* {FALLCAP} and {FALLEN}: the capital the edict on the desk (x) is about, and its nation */
fill=(f=>function(s,n,x){
  if(typeof s==='string'&&(s.includes('{FALLCAP}')||s.includes('{FALLEN}'))){const N=n||S.nation,F=(x&&CQ_SET.has(x.id)?cqFallOf(N,x):cqFall(N))||wrFallsAt(null).filter(y=>y.a===myId()).pop();s=s.split('{FALLCAP}').join((F&&F.cn)||'the fallen capital').split('{FALLEN}').join((F&&F.dn)||'the fallen nation');}
  return f.apply(this,[s,...[].slice.call(arguments,1)]);
})(fill);
/* the edict being answered or vetoed, and its capital: answer() and dismiss() know only the edict's id */
let CQ_NOW=null;
function cqAct(id){
  if(!CQ_SET.has(id)||!S.nation)return null;
  try{const v=syncInbox(S.nation,Date.now()),x=v.inbox.find(y=>y.id===id);return x?{id,F:cqFallOf(v,x)}:null;}catch(e){return null;}
}
answer=(f=>function(id){const a=cqAct(id);if(!a)return f.apply(this,arguments);const was=CQ_NOW;CQ_NOW=a;try{return f.apply(this,arguments);}finally{CQ_NOW=was;}})(answer);
dismiss=(f=>function(id){const a=cqAct(id);if(!a)return f.apply(this,arguments);const was=CQ_NOW;CQ_NOW=a;try{return f.apply(this,arguments);}finally{CQ_NOW=was;}})(dismiss);
/* answered or vetoed, the capital's fate is decided: every motion, also one that names no fate (the ruins stay as they
   stand), and a veto; before, such a motion brought another edict about the same capital at once */
COMMIT_HOOKS.push(n=>{
  const a=CQ_NOW;if(!a||!a.F||!n||n.npc||!Array.isArray(n.inbox)||n.inbox.some(x=>x&&x.id===a.id))return [];
  const L=Array.isArray(n.cqd)?n.cqd:[];if(!L.includes(a.F.id))n.cqd=L.concat(a.F.id).slice(-CQ_KEEP);return [];
});
/* the ruins on the map, when their fate waits on this nation's desk: a way to the edict */
MAP_PANEL.push(ctx=>{
  const c=ctx.cell;if(c==null||S.mode!=='world'||!S.nation||OBS||!cqFalls(S.nation).some(F=>F.c===c))return '';
  try{const v=syncInbox(S.nation,Date.now());for(const [x,F] of cqPairs(v))if(F&&F.c===c)
    return `<div class="row"><button type="button" class="btn ghost sm" data-act="open" data-id="${esc(x.id)}" data-at="${x.at}">Decide the fate of ${esc(F.cn||'the capital')} →</button></div>`;}catch(e){}
  return '';
});
/* the fallen capital's finished buildings, from its nation's record while it still stands (no wonders) */
function cqBuildings(F,now){
  /* a capital its nation moved away from (the capital moves): the referee kept what stood in it, since the nation's
     record no longer holds the city */
  if(F.ni)return (F.cb||[]).filter((k,i,a)=>BUILDINGS[k]&&!BUILDINGS[k].w&&a.indexOf(k)===i).slice(0,CITY_SLOTS).map(k=>({k,s:now,d:now}));
  /* a computer nation's, as drawn */
  if(NPC_SET.has(F.d))return ((npcCities(F.d).find(c=>c.cap)||{}).b||[]).filter((k,i,a)=>BUILDINGS[k]&&!BUILDINGS[k].w&&a.indexOf(k)===i).slice(0,CITY_SLOTS).map(k=>({k,s:now,d:now}));
  const D=docOf(F.d);if(!D||(F.df&&(D.founded||0)!==F.df))return [];
  const city=(Array.isArray(D.cities)?D.cities:[]).find(c=>c&&c.c===F.c)||(Array.isArray(D.cities)?D.cities[0]:null);
  return ((city&&city.b)||[]).filter(b=>b&&BUILDINGS[b.k]&&!BUILDINGS[b.k].w&&+b.d<=now).slice(0,CITY_SLOTS).map(b=>({k:b.k,s:now,d:now}));
}
/* take the capital over as a city: '' when done, or why not */
function cqTake(n,F,how,keepB,now){
  const T=territory(),mi=T.byId[myId()];if(mi===undefined)return 'Your nation is not on the map.';
  if(T.owner[F.c]!==mi)return `${F.cn||'The fallen capital'} is no longer yours, so it could not become a city of ${n.name}.`;
  n.cities=(Array.isArray(n.cities)?n.cities:cityList(n)).slice();
  if(n.cities.some(c=>c.c===F.c))return '';
  {const full=cqFull(n);if(full)return full;}
  let nm=how==='new'?('New '+(n.capital||'Capital')).slice(0,30):String(F.cn||'Captured city').slice(0,30);
  if(n.cities.some(c=>cityLabel(n,c).toLowerCase()===nm.toLowerCase()))nm=(nm+' II').slice(0,30);
  n.cities.push({id:'q'+now.toString(36),c:F.c,nm,t:now,b:keepB?cqBuildings(F,now).filter(b=>cqKeeps(n,b.k)):[],cq:String(F.dn||'').slice(0,40)||'a fallen nation'});
  n.log.unshift({t:now,k:'city',a:nm,fx:landName(F.c)});n.log=n.log.slice(0,60);
  return '';
}
/* goodwill with every other player nation of the region */
function cqGoodwill(n,k){const gw={...(n.gw||{})};for(const y of allNations()){if(y.me||y.npc)continue;gw[y.id]=clamp((gw[y.id]||0)+k,-GW_MAX,GW_MAX);}n.gw=gw;}
applyEffects=(f=>function(n,e){
  if(e&&n&&!n.npc&&('cqc' in e||'cqb' in e||'cqr' in e||'gwall' in e)){
    e=Object.assign({},e);const now=Date.now(),F=CQ_NOW?CQ_NOW.F:cqFall(n);
    if(e.gwall)cqGoodwill(n,e.gwall);
    if(F){
      if(e.cqc){const why=cqTake(n,F,e.cqc,!!e.cqb,now);if(why)setTimeout(()=>toast(why),50);}
      if(e.cqr&&!e.cqc){n.log=Array.isArray(n.log)?n.log:[];n.log.unshift({t:now,k:'czraze',a:F.cn||'the fallen capital',b:F.dn||'the fallen nation',...(Number.isInteger(F.c)?{c:F.c}:{})});n.log=n.log.slice(0,60);}
      const L=Array.isArray(n.cqd)?n.cqd:[];if(!L.includes(F.id))n.cqd=L.concat(F.id).slice(-CQ_KEEP);
    }
    delete e.cqc;delete e.cqb;delete e.cqr;delete e.gwall;
  }
  return f.call(this,n,e);
})(applyEffects);
NORM_HOOKS.push((n,d)=>{if(Array.isArray(d.cqd)){const L=d.cqd.filter(x=>typeof x==='string'&&x.length<=200).slice(-CQ_KEEP);if(L.length)n.cqd=L;}});
/* a captured city is unsettled for a fortnight */
cxMood=(f=>function(ct,now){
  const m=f.apply(this,arguments);now=now||Date.now();
  try{const c=ct.rec;if(c&&c.cq&&now-(+c.t||0)<cqUnsettled(ct,now)){m.parts.push([CQ_MOOD,`Taken from ${c.cq}, not yet settled`]);let v=55;for(const [d] of m.parts)v+=d;m.v=clamp(Math.round(v),0,100);}}catch(e){}
  return m;
})(cxMood);
/* ───────── monuments to fallen nations (23 November 2026) ─────────
   The owner: "design an unique monument for Moradora when their capital falls, other nations that fall also have a
   smaller monument, visible on the map and players can click on it and find out info about the old nation. Moradora is
   the first player ever of the game so deserves special recognition." The nation is Moradara (MON_FIRST), founded on
   30 October 2026: the first player's, after the owner's own.
   Wherever a capital fell, a monument stands on its hex on every map of the region (the main map and a visit), whatever
   layers are ticked: a small stone stele banded in the fallen nation's colour, named beside it from mid zoom. They take
   the place of the War layer's ruins. Moradara's first fall raises the First Flame instead, the only monument of its
   kind: a fluted column of white stone on three steps, hung with a laurel wreath, a flame in a gold bowl on top, in a
   halo of light, its name always shown. A hover names it (the map's tip); a click (the map's panel) tells of the nation
   that fell: its flag, type of state, leader and motto, when it was founded and when it fell and to whom, how long it
   lasted, its people, cities, achievements and edicts decided, and whether its people rose again. What it was is kept
   with its fall by the referee (sieges/<id>.m: functions/war-rules.js, memorial); for a fall from before then, its
   record while it still stands as it fell. The region's happenings, its Fallen nations card and the Dispatch's front
   page tell of the First Flame too. */
const MON_FIRST={id:'vSaJNbKeUzO1NqwCR5gWHey5zn92',nm:'Moradara'};
const MON_STONE='#ddd6c6',MON_MARBLE='#f4efe2',MON_GOLD='#c9971f';
/* what the referee kept, read as the game reads any record: short strings and counts, the flag drawn through flagNorm */
function monNorm(m){
  if(!m||typeof m!=='object'||Array.isArray(m))return null;
  const s=(v,k)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,k):'',k=v=>typeof v==='number'&&isFinite(v)&&v>=0?v:0;
  return {pre:s(m.pre,40),ld:s(m.ld,40),ru:s(m.ru,40),mo:s(m.mo,80),dem:s(m.dem,40),cur:s(m.cur,30),ani:s(m.ani,30),fl:m.fl&&typeof m.fl==='object'&&!Array.isArray(m.fl)?m.fl:null,
    mc:s(m.mc,9),pop:k(m.pop),ct:Math.floor(k(m.ct)),ach:Math.floor(k(m.ach)),dec:Math.floor(k(m.dec))};
}
/* the fall that raises the First Flame: Moradara's first */
function monIsFirst(F){if(!F||F.ni||F.d!==MON_FIRST.id)return false;const f=wrEndsAt(null).find(x=>x.d===MON_FIRST.id);return !!f&&f.id===F.id;}
/* the fallen nation's record, while it stands as it fell (its player has not founded a nation again) */
function monRec(F){
  const D=F.d===myId()?S.nation:(S.world&&S.world[F.d])||(DORM.w&&DORM.w[F.d])||null;
  return D&&!D.npc&&D.name&&(!F.df||(+D.founded||0)===F.df)?D:null;
}
/* what the nation was: kept with its fall, or read from its record */
function monInfo(F){
  if(!F)return null;
  /* a computer nation: what it was is in the game itself, its people and cities at the fall with the fall */
  const x=NPC_BY_ID[F.d];if(x)return {pre:x.pretitle||'',ld:x.leader||'',ru:x.ruler||'',mo:x.motto||'',dem:x.demonym||'',cur:x.currency||'',ani:x.animal||'',fl:x.flag||null,mc:x.mapc||'',pop:(F.m&&F.m.pop)||0,ct:(F.m&&F.m.ct)||npcCities(F.d).length,ach:0,dec:0};
  if(F.m)return F.m;const n=monRec(F);if(!n)return null;
  return {pre:n.pretitle||'',ld:n.leader||'',ru:n.ruler||'',mo:n.motto||'',dem:n.demonym||'',cur:n.currency||'',ani:n.animal||'',fl:n.flag||null,mc:n.mapc||'',
    pop:+n.pop||0,ct:cityList(n).length,ach:achEarnedIds(n).length,dec:decisions(n)};
}
/* its people since: a nation founded again on the same account, here or in another region */
function monRisen(F){
  const R=F.d===myId()?S.nation:(S.world&&S.world[F.d])||(DORM.w&&DORM.w[F.d])||null;
  if(R&&!R.npc&&(+R.founded||0)>F.ft)return `Its people rose again as ${R.name||'a new nation'} on ${fmtDate(R.founded)}.`;
  const A=(S.worldAll&&S.worldAll[F.d])||(DORM.all&&DORM.all[F.d])||null;
  if(A&&A.reg&&A.reg!==(F.reg||REG.id))return `Its people rose again as ${A.name||'a new nation'} in ${regName(A.reg)}.`;
  return '';
}
/* the monuments: one for each hex where a capital fell, the newest fall (or the First Flame's) standing for it */
let monMemo={FL:null,id:'',v:[]};
function monSites(){
  const FL=wrEndsAt(null);if(monMemo.FL===FL&&monMemo.id===MON_FIRST.id)return monMemo.v;
  const by=new Map();
  for(const F of FL){const s=by.get(F.c)||{c:F.c,falls:[],first:null};s.falls.push(F);if(monIsFirst(F))s.first=F;by.set(F.c,s);}
  monMemo={FL,id:MON_FIRST.id,v:[...by.values()]};return monMemo.v;
}
function monLead(s){return s.first||s.falls[s.falls.length-1];}
function monColor(I){return safeColor(I&&I.mc,'')||(I&&I.fl?mapColor(I.fl):'')||'#8a8378';}
function monDark(c){const m=/^#?([0-9a-f]{6})$/i.exec(String(c&&c.sheet||'').trim());if(!m)return false;const v=parseInt(m[1],16);return (v>>16)*0.3+((v>>8)&255)*0.59+(v&255)*0.11<128;}
/* a stele: a round-topped stone on a plinth, banded in the nation's colour, three lines of names cut into it */
function monStele(g,x,y,r,band,c){
  g.save();g.translate(x,y);g.lineJoin='round';g.lineWidth=1;g.strokeStyle=c.ink;g.fillStyle=MON_STONE;
  g.beginPath();g.rect(-r*0.85,r*0.45,r*1.7,r*0.38);g.fill();g.stroke();
  g.beginPath();g.moveTo(-r*0.52,r*0.45);g.lineTo(-r*0.52,-r*0.75);g.arc(0,-r*0.75,r*0.52,Math.PI,0);g.lineTo(r*0.52,r*0.45);g.closePath();g.fill();g.stroke();
  g.fillStyle=band;g.fillRect(-r*0.52+0.5,-r*0.62,r*1.04-1,r*0.3);
  g.globalAlpha=0.45;g.beginPath();for(const yy of [-0.08,0.12,0.3]){g.moveTo(-r*0.28,r*yy);g.lineTo(r*0.28,r*yy);}g.stroke();
  g.restore();
}
/* the First Flame: a halo; three steps with a gold star; a fluted, tapering column hung with a laurel wreath; a gold
   capital and bowl; the flame */
function monFlame(g,x,y,z,c){
  const s=z*1.25;g.save();g.translate(x,y);g.lineJoin='round';g.lineWidth=1;
  const halo=g.createRadialGradient(0,-s*2,s*0.2,0,-s*2,s*2.7);halo.addColorStop(0,'rgba(255,205,90,.55)');halo.addColorStop(1,'rgba(255,205,90,0)');
  g.fillStyle=halo;g.beginPath();g.arc(0,-s*2,s*2.7,0,Math.PI*2);g.fill();
  g.strokeStyle=c.ink;g.fillStyle=MON_MARBLE;
  for(const [w,yy] of [[2.3,0.62],[1.8,0.38],[1.3,0.14]]){g.beginPath();g.rect(-s*w/2,s*yy,s*w,s*0.24);g.fill();g.stroke();}
  g.fillStyle=MON_GOLD;g.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,rr=k%2?s*0.05:s*0.11;g.lineTo(Math.cos(a)*rr,s*0.74+Math.sin(a)*rr);}g.closePath();g.fill();
  g.fillStyle=MON_MARBLE;g.beginPath();g.moveTo(-s*0.34,s*0.14);g.lineTo(-s*0.27,-s*2.1);g.lineTo(s*0.27,-s*2.1);g.lineTo(s*0.34,s*0.14);g.closePath();g.fill();g.stroke();
  g.strokeStyle='#cfc4aa';g.beginPath();for(const f of [-0.14,0,0.14]){g.moveTo(s*f*1.1,s*0.1);g.lineTo(s*f*0.85,-s*2.05);}g.stroke();
  g.fillStyle='#6f8f3a';for(const sd of [-1,1])for(let i=0;i<5;i++){const a=Math.PI/2+sd*(0.4+i*0.5),lx=Math.cos(a)*s*0.4,ly=-s*0.95+Math.sin(a)*s*0.3;g.beginPath();g.ellipse(lx,ly,s*0.12,s*0.055,a+Math.PI/2,0,Math.PI*2);g.fill();}
  g.strokeStyle=c.ink;g.fillStyle=MON_GOLD;g.beginPath();g.rect(-s*0.4,-s*2.28,s*0.8,s*0.18);g.fill();g.stroke();
  g.beginPath();g.ellipse(0,-s*2.44,s*0.44,s*0.17,0,0,Math.PI);g.closePath();g.fill();g.stroke();
  const fl=g.createLinearGradient(0,-s*3.35,0,-s*2.42);fl.addColorStop(0,'#fff2a8');fl.addColorStop(0.5,'#ffb52e');fl.addColorStop(1,'#e2531c');
  g.fillStyle=fl;g.beginPath();g.moveTo(-s*0.3,-s*2.44);g.bezierCurveTo(-s*0.44,-s*2.8,-s*0.05,-s*2.95,0,-s*3.35);g.bezierCurveTo(s*0.08,-s*3.0,s*0.46,-s*2.85,s*0.3,-s*2.44);g.closePath();g.fill();
  g.strokeStyle='#8a6510';g.lineWidth=0.8;g.stroke();
  g.restore();
}
function monLabel(g,txt,x,y,font,fill,c){g.font=font;g.textAlign='center';g.lineJoin='round';g.lineWidth=3;g.strokeStyle=c.sheet;g.strokeText(txt,x,y);g.fillStyle=fill;g.fillText(txt,x,y);}
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  if(!M.T)return;const L=monSites();if(!L.length)return;
  const g=M.g,c=wr3Cols(),z=Math.max(5,Math.min(11,M.s*HEX_R*0.45)),gold=monDark(c)?'#f0c85a':'#7d5c0e';let CS=null;
  for(const s of L){
    const [x0,y0]=M.scr(s.c);if(M.off(x0,y0))continue;
    if(!CS)try{CS=cityState(M.T);}catch(e){CS={byCell:new Map()};}
    /* beside a city standing on the hex (one taken over, say): up and to the left of its badge, clear of its spokes
       and its name, with the monument's own name above it */
    const city=!!(CS.byCell&&CS.byCell.has(s.c)),F=monLead(s),k=Math.max(6,Math.min(30,M.s*HEX_R)),x=city?x0-k*0.95:x0,y=city?y0-k*0.7:y0;
    /* the First Flame: larger, and named at every zoom */
    if(s.first){const zf=Math.max(7,Math.min(13,M.s*HEX_R*0.5)),yb=city?y-zf*1.08:y+zf*0.2,sub=M.s*HEX_R>=8;monFlame(g,x,yb,zf,c);
      if(city){const top=yb-zf*4.2;monLabel(g,F.dn,x,top-(sub?18:6),'italic 700 12px '+MAP_FONT,gold,c);if(sub)monLabel(g,'the first nation',x,top-6,'600 10px '+MAP_FONT,c.ink,c);}
      else{const lb=yb+zf*1.08+13;monLabel(g,F.dn,x,lb,'italic 700 12px '+MAP_FONT,gold,c);if(sub)monLabel(g,'the first nation',x,lb+12,'600 10px '+MAP_FONT,c.ink,c);}
      continue;}
    const r=Math.max(6.5,z),yb=city?y-r*0.8:y;monStele(g,x,yb,r,monColor(monInfo(F)),c);
    if(M.s*HEX_R>=14)monLabel(g,'Monument to '+F.dn,x,city?yb-r*1.27-6:yb+r*0.83+12,'italic 600 11px '+MAP_FONT,c.ink,c);
  }
}});
MAP_TIP.push(ctx=>{
  if(!(ctx.cell>=0)||!(ctx.kind==='main'||ctx.kind==='visit'))return null;const s=monSites().find(x=>x.c===ctx.cell);if(!s)return null;const F=monLead(s);
  return s.first?`The First Flame, monument to ${F.dn}, the first nation`:`Monument to ${F.dn}, fallen ${fmtDate(F.ft)}`;
});
/* the card: the nation that fell, as its monument tells it */
function monCard(s){
  const F=monLead(s),I=monInfo(F)||{},first=s.first===F,days=F.df&&F.ft>F.df?Math.max(1,Math.round((F.ft-F.df)/DAY)):0;
  let flag='';try{if(I.fl)flag=`<span class="mon-flag">${flagSVG(flagNorm(I.fl),'Flag of '+F.dn)}</span>`;}catch(e){}
  const title=I.pre?`The ${I.pre} of ${F.dn}`:F.dn,lasted=days?`${days} ${days===1?'day':'days'}`:'';
  const insc=first?`Before there were borders, treaties or wars, there was ${F.dn}, the nation of Edictum’s first player${F.df?`, founded on ${fmtDate(F.df)}`:''}. Its capital, ${F.cn||'its capital'}, stood here${lasted?` for ${lasted}`:''}, until the army of ${F.an||'an enemy'} took it on ${fmtDate(F.ft)}. The flame on this column burns for as long as Edictum lasts.`
    :`Here stood ${F.cn||'the capital'}, capital of ${F.dn}${lasted?` for ${lasted}`:''}, until the army of ${F.an||'an enemy'} took it after a siege on ${fmtDate(F.ft)}.`;
  const rows=[['Founded',F.df?fmtDate(F.df):''],['Fell',fmtDate(F.ft)+(F.an?`, to ${F.an}`:'')],['Lasted',lasted],['Capital',F.cn],['Leader',[I.ld,I.ru].filter(Boolean).join(' ')],
    ['Motto',I.mo?`“${I.mo}”`:''],['People',I.pop?fmtPop(I.pop):''],['Cities',I.ct?String(I.ct):''],['Achievements',I.ach?String(I.ach):''],['Edicts decided',I.dec?String(I.dec):''],
    ['Its people',I.dem?plural(I.dem):''],['Currency',I.cur||'']].filter(r=>r[1]);
  const R=monRisen(F),older=s.falls.filter(x=>x!==F).map(x=>`<li>${esc(x.dn)}, which fell to ${esc(x.an||'an enemy')} on ${esc(fmtDate(x.ft))}</li>`).join('');
  return `<div class="mon-card${first?' mon-first':''}" data-mon="${F.c}"><p class="eyebrow">${first?'The First Flame · the monument to the first nation':'A monument to a fallen nation'}</p>
    <div class="mon-h">${flag}<b>${esc(title)}</b></div><p class="mon-insc">${esc(insc)}</p>
    ${rows.length?`<dl class="mon-dl">${rows.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:''}
    ${R?`<p class="hint">${esc(R)}</p>`:''}${older?`<p class="eyebrow">Also fallen here</p><ul class="mon-old">${older}</ul>`:''}</div>`;
}
/* the card: on the hex the panel is about, or the monument clicked on another nation's land (the panel then is about
   that nation: S.monCell keeps the selection the click made, and the card goes once the panel is about anything else) */
function monPick(cell){
  const s=cell>=0?monSites().find(x=>x.c===cell):null;if(!s){S.monCell=null;return;}
  const T=territory(),o=T.owner[cell];S.monCell={c:cell,sel:o>=0&&!T.list[o].me?T.list[o].id:null};
}
MAP_PANEL.push(ctx=>{
  const m=S.monCell,c=ctx.cell!=null?ctx.cell:m&&m.sel===ctx.sel?m.c:null;if(c==null)return '';
  const s=monSites().find(x=>x.c===c);return s?monCard(s):'';
});
MAP_LEGEND.push(()=>{
  const L=monSites();if(!L.length)return '';
  return `<span class="lg"><svg width="12" height="16" viewBox="0 0 12 16" aria-hidden="true"><rect x="1" y="12" width="10" height="3" fill="${MON_STONE}" stroke="currentColor" stroke-width=".8"/><path d="M3 12V5a3 3 0 0 1 6 0v7Z" fill="${MON_STONE}" stroke="currentColor" stroke-width=".8"/><rect x="3.4" y="5.2" width="5.2" height="1.8" fill="#b8443a"/></svg>Monument to a fallen nation</span>`
    +(L.some(s=>s.first)?`<span class="lg"><svg width="12" height="18" viewBox="0 0 12 18" aria-hidden="true"><rect x="1" y="15" width="10" height="2.5" fill="${MON_MARBLE}" stroke="currentColor" stroke-width=".7"/><path d="M4.2 15l.5-9.5h2.6l.5 9.5Z" fill="${MON_MARBLE}" stroke="currentColor" stroke-width=".7"/><rect x="3.8" y="4.6" width="4.4" height="1.2" fill="${MON_GOLD}"/><path d="M4.6 4.5C4 2.8 5.6 2.2 6 .5c.5 1.6 2 2.3 1.4 4Z" fill="#ffb52e"/></svg>The First Flame</span>`:'');
});
/* ───────── the capital moves, and captured cities (24 November 2026) ─────────
   The owner: "make it so that if there are other cities, the capital moves to the 2nd largest city, so the war keeps on
   going, captured cities also need an edict to either keep, destroy or something else".
   The capital moves. When the final assault takes a capital and its nation has another city, the referee moves the
   government to the biggest of them (functions/war-rules.js, successor: the most finished buildings, then the oldest)
   and marks the siege fallen with the new capital's city id (sieges/<id>: ni, nn its name, ci the city the capital was,
   cb its finished buildings). The nation stays on the map and its wars go on: territory, pairWar, the fallen screen, the
   monuments and the Fallen nations card count only a nation's last capital (wrEndsAt). Every page reads the nation's
   record as moved (wrRewrite, applied to S.world as each snapshot of the region or of the sieges comes in: dormSift,
   wrWorldSync): its capital on the new city's hex and named after it, the city it was gone from its list. Its own page
   saves it so (wrMoveSync), with a line in its record. With the assault the attacker sends the cities it sees held by
   another nation (wrOccIds), which cannot be the new capital, and decides the fate of the capital it took in the
   capital-taken edicts, as before (cqFalls: F.a; cqBuildings: F.cb). Only a nation with no city left falls.
   Captured cities. A city of another nation on land this nation holds as taken in war (T.occ) brings an edict about its
   fate (CC_ISSUES, one for each city, arriving when its hex was taken, stable as the capital-taken ones are). Since
   30 November 2026 a computer nation's city does too (the owner: "it was against a npc, can you allow cities to be
   taken over but capitals not?"; its capital too since 31 December 2026, docs/npc-falls.md), and a city whose
   nation fell before its fate was decided still waits on the taker's desk (the cities of a fallen nation, below):
   keep it as a captured city of this nation (ccc 'keep' or 'new', ccb its finished buildings; it counts for nothing
   against the cities a nation may found, as a captured capital does), raze it (ccr), sack it and hold it under
   occupation as before (ccs), or give it back (ccf: the hex handed to its nation). What is decided, or vetoed, goes in
   n.ccd. A city kept (cities[].cf, the nation it was taken from, cfi its id there) or razed (n.czr) leaves its old
   nation's record as every page reads it (wrRewrite), and its own page saves it so; that holds only for a city whose
   hex the taker took in war: its own sealed conquest of that hex from that nation, or a hex handed to it in war. */

/* ── the records as read ── */
const WR_RW=new WeakMap();
/* the moves of nation id's capital, as the record n (the nation founded then) has lived them, oldest first */
function wrMovesOf(id,n){
  if(S.mode!=='world'||!n||n.npc)return [];const f=+n.founded||0;
  return wrFallsAt(null).filter(F=>F.ni&&F.d===id&&(F.df?F.df===f:f<=F.ft));
}
/* the cities other nations took over or razed, by the nation they were taken from: [{c, id, t, by, r, nm}] (r: razed) */
let wrLostMemo={w:null,me:null,v:new Map()};
function wrLostIdx(w){
  const me=S.nation;if(wrLostMemo.w===w&&wrLostMemo.me===me)return wrLostMemo.v;
  const recs=[];if(me&&S.uid&&!OBS)recs.push([myId(),me]);for(const id of Object.keys(w||{}))if(id!==S.uid||OBS)recs.push([id,w[id]]);
  /* the hexes handed over in war, by whom they went to */
  const handed=new Set();for(const [,n] of recs)for(const e of Array.isArray(n&&n.bx)?n.bx:[])if(e&&e.wr&&typeof e.to==='string'&&Number.isInteger(e.c))handed.add(e.to+'|'+e.c);
  const took=(by,n,c,d,t)=>handed.has(by+'|'+c)||(Array.isArray(n.conq)?n.conq:[]).some(q=>q&&!q.n&&q.c===c&&q.d===d&&q.t<=t+1000&&sealed(by,q,n));
  const v=new Map(),add=(d,e)=>{let L=v.get(d);if(!L)v.set(d,L=[]);L.push(e);};
  for(const [by,n] of recs){if(!n||n.npc)continue;
    for(const c of Array.isArray(n.cities)?n.cities:[])if(c&&typeof c.cf==='string'&&c.cf!==by&&Number.isInteger(c.c)&&took(by,n,c.c,c.cf,+c.t||0))add(c.cf,{c:c.c,id:c.cfi||'',t:+c.t||0,by,r:0});
    for(const z of Array.isArray(n.czr)?n.czr:[])if(z&&typeof z.d==='string'&&z.d!==by&&Number.isInteger(z.c)&&took(by,n,z.c,z.d,+z.t||0))add(z.d,{c:z.c,id:z.id||'',t:+z.t||0,by,r:1});}
  wrLostMemo={w,me,v};return v;
}
/* the record n of nation id as it now stands: its capital moved after each fall that moved it, and the cities other
   nations took over or razed gone from its list. n itself when nothing changed; what did is kept beside (WR_RW) */
function wrRewrite(n,id,idx){
  if(!n||n.npc||S.mode!=='world')return n;
  const M=wrMovesOf(id,n),L=(idx||wrLostIdx(S.world)).get(id)||[];if(!M.length&&!L.length)return n;
  let cs=cityList(n),loc=n.loc,name=n.capital,ch=false;const moved=[],lost=[];
  for(const F of M){
    /* a capital settled again since (a move to another region or hex) is not the one that fell */
    if(capSince(n)>F.ft)continue;
    const nc=cs.find(c=>c.id===F.ni),at=cellOf(loc);if(!nc)continue;
    if(at!==nc.c&&at!==F.c)continue;
    const keep=cs.filter(c=>c===nc||!((c.id===F.ci||c.c===F.c)&&(+c.t||0)<=F.ft));
    if(at===nc.c&&keep.length===cs.length)continue;
    if(at!==nc.c){loc=locOf(nc.c);name=nc.nm||F.nn||name;moved.push(F);}
    cs=[nc].concat(keep.filter(c=>c!==nc));ch=true;
  }
  if(L.length){const cap=cellOf(loc),left=cs.filter(c=>{if(c.c===cap)return true;const e=L.find(e=>e.c===c.c&&(+c.t||0)<e.t);if(!e)return true;lost.push({...e,nm:cityLabel(n,c)});return false;});
    if(left.length!==cs.length){cs=left;ch=true;}}
  if(!ch)return n;
  const o={...n,loc,capital:name,cities:cs};WR_RW.set(o,{moved,lost});return o;
}
/* the region's records as every page reads them */
function wrWorldSync(){
  if(S.mode!=='world'||!S.world)return;
  const w=S.world,idx=wrLostIdx(w);let out=null;
  for(const id of Object.keys(w)){const v=wrRewrite(w[id],id,idx);if(v!==w[id]){try{FADE_ID.set(v,id);}catch(e){}if(!out)out=Object.assign({},w);out[id]=v;}}
  if(out){S.world=out;passForget();}
}
dormSift=(f=>function(w){
  const k=f.apply(this,arguments);
  try{if(w&&S.mode==='world'){const idx=wrLostIdx(w);for(const id of Object.keys(w)){const v=wrRewrite(w[id],id,idx);if(v!==w[id])w[id]=v;}setTimeout(wrMoveSync,0);}}catch(e){console.warn('capital moves',e);}
  return k;
})(dormSift);
/* this nation's own record: saved as it now stands, with a line for each capital lost and each city taken */
function wrMoveSync(){
  if(!S.nation||OBS||PV||S.mode!=='world'||!WR.ready||S.moving||myFall())return;
  const v=wrRewrite(S.nation,myId());if(v===S.nation)return;
  const info=WR_RW.get(v)||{moved:[],lost:[]},n=clone(v);if(!Array.isArray(n.log))n.log=[];
  for(const F of info.moved){n.log.unshift({t:F.ft,k:'cfled',a:F.cn||'',b:F.an||nameOf(F.a),fx:F.nn||n.capital||''});applyEffects(n,{happy:-4,pol:-2});}
  for(const e of info.lost)n.log.unshift({t:e.t,k:e.r?'crazed':'clost',a:e.nm||'',b:nameOf(e.by),c:e.c});
  n.log.sort((a,b)=>(b.t||0)-(a.t||0));n.log=n.log.slice(0,60);
  commit(n);
  if(info.moved.length){const F=info.moved[info.moved.length-1];toast(`${F.cn||'Your capital'} has fallen to ${F.an||'the enemy'}. Your government has moved to ${n.capital}.`);}
}
/* a captured city keeps where it came from: the nation (cf) and the city's id there (cfi) */
function ccFrom(c){const o={};if(c&&typeof c.cf==='string'&&/^[\w-]{1,128}$/.test(c.cf)){o.cf=c.cf;if(typeof c.cfi==='string'&&c.cfi.length<=16)o.cfi=c.cfi;}return o;}
NORM_HOOKS.push((n,d)=>{
  if(Array.isArray(d.ccd)){const L=d.ccd.filter(x=>typeof x==='string'&&x.length<=160).slice(-CQ_KEEP);if(L.length)n.ccd=L;}
  if(Array.isArray(d.czr)){const L=d.czr.filter(z=>z&&typeof z.d==='string'&&/^[\w-]{1,128}$/.test(z.d)&&Number.isInteger(z.c)&&z.c>=0).slice(-CQ_KEEP).map(z=>({c:z.c,d:z.d,id:typeof z.id==='string'?z.id.slice(0,16):'',t:+z.t||0,nm:typeof z.nm==='string'?z.nm.slice(0,30):''}));if(L.length)n.czr=L;}
});

/* ── the attacker's side ── */
/* the ids of nation id's cities the map shows held by another nation, and those taken over or razed */
function wrOccIds(T,id){
  const i=T.byId[id],x=i===undefined?null:T.list[i];if(!x||x.npc)return [];
  const out=cityList(x.n).filter(c=>c.c!==x.cap&&T.owner[c.c]!==i).map(c=>c.id);
  for(const e of wrLostIdx(S.world).get(id)||[])if(e.id)out.push(e.id);
  return [...new Set(out.filter(s=>typeof s==='string'&&s&&s.length<=16))].slice(0,300);
}
/* the city the government of x would move to if its capital fell now, as the referee picks it, or null */
function wrNextCap(T,x){
  const i=T.byId[x.id];if(i===undefined||x.npc)return null;const now=Date.now(),cap=T.list[i].cap;let best=null;
  for(const c of cityList(x.n)){if(c.c===cap||T.owner[c.c]!==i)continue;const k=(c.b||[]).filter(b=>b&&typeof b.k==='string'&&+b.d<=now).length,t=+c.t||0;
    if(!best||k>best.k||(k===best.k&&(t<best.t||(t===best.t&&c.id<best.c.id))))best={c,k,t};}
  return best?best.c:null;
}
/* what follows the fall of x's capital, in words */
function wrFallWords(T,x){const c=wrNextCap(T,x);return c?`the government of ${x.n.name} moves to ${cityLabel(x.n,c)}, its biggest city, and the war goes on`:`${x.n.name} falls with it`;}
logLine=(f=>function(l,n,id){
  if(l&&l.k==='ctake')return `${n&&n.name||'The nation'} took ${l.fx||'the capital'}, the capital of ${l.b}, after a siege; its government fled.`;
  if(l&&l.k==='cfled')return `${l.b||'The enemy'} took ${l.a||'the capital'} after a siege; the government moved to ${l.fx||'another city'}.`;
  if(l&&l.k==='clost')return `${l.b||'The enemy'} took over ${l.a||'a city'} as a city of its own.`;
  if(l&&l.k==='crazed')return `${l.b||'The enemy'} razed ${l.a||'a city'}.`;
  if(l&&l.k==='czraze')return `${n&&n.name||'The nation'} razed ${l.a||'a city'}, taken from ${l.b}.`;
  if(l&&l.k==='cloot')return `${n&&n.name||'The nation'} sacked ${l.a||'a city'} of ${l.b}, and ${l.fx==='ruins'?'left it in ruins':'holds it'}.`;
  if(l&&l.k==='cfree')return `${n&&n.name||'The nation'} gave ${l.a||'a city'} back to ${l.b}.`;
  return f.apply(this,arguments);})(logLine);
Object.assign(ST_LOG,{ctake:['war','Took {fx}, the capital of {b}; its government fled'],cfled:['war','Lost the capital {a} to {b}; the government moved to {fx}'],clost:['war','{b} took over {a}'],
  crazed:['war','{b} razed {a}'],czraze:['war','Razed {a}, taken from {b}'],cloot:['war','Sacked {a}, a city of {b}'],cfree:['war','Gave {a} back to {b}']});
Object.assign(NOTIF_K,{ctake:'War office',cfled:'War office',clost:'War office',crazed:'War office'});

/* ── captured cities: their fate ── */
const CC_ISSUES=[
{id:'cc-gates',c:'world',t:'The Gates of {CCITY}',q:'Our army holds {CCITY}, a city of {CFROM}, and its gates stand open. The townspeople are waiting in the square to hear what becomes of them. So, it must be said, are our generals.',o:[
 {t:'“Raise our flag over the town hall,” says Defence Minister {DEF}. “{CCITY} is a city of {N} now, buildings and all.”',e:{mil:1,culture:1,ccc:'keep',ccb:1},fx:'{CCITY}, taken from {CFROM}, is a city of {N} now'},
 {t:'“Burn it to the ground,” says the {L}. “{CFROM} will never use {CCITY} against us again.”',e:{mil:2,happy:-2,gwall:-2,ccr:1},fx:'{CCITY} was burned to the ground, and nothing of it is left'},
 {t:'“Empty the warehouses, then hold the gates,” says Finance Minister {FIN}. “The city can stay theirs on paper. Its goods are ours.”',e:{wealth:1,corrupt:1,ccs:1},fx:'the warehouses of {CCITY} were emptied, and our garrison holds the gates'},
 {t:'“Give it back,” says Foreign Minister {FOR}. “We came for the war, not for their homes. Let the region see what kind of nation we are.”',e:{happy:1,mil:-1,gwall:3,ccf:1},fx:'{CCITY} was handed back to {CFROM}, and the region took note'}]},
{id:'cc-mayor',c:'world',t:'The Mayor of {CCITY}',q:'The mayor of {CCITY} has asked to see whoever now speaks for {N}. She has brought the city’s accounts, its keys and a list of demands, and she is not leaving until somebody reads it.',o:[
 {t:'“Let her keep her office, under our flag,” says Interior Minister {INT}. “She knows where the drains are. We do not.”',e:{pol:2,civil:1,ccc:'keep',ccb:1},fx:'the mayor of {CCITY} still runs her city, now a city of {N}'},
 {t:'“Thank her for the accounts, and pull the town hall down on top of them,” says Defence Minister {DEF}. “Then the rest of the town.”',e:{mil:2,pol:-1,gwall:-2,ccr:1},fx:'{CCITY} was razed, town hall first, and its mayor walked home to {CFROM}'},
 {t:'“Read her list, then take the treasury,” says a Treasury official. “Her demands can be met from whatever is left.”',e:{wealth:1,corrupt:2,ccs:1},fx:'the treasury of {CCITY} was carried off, and the mayor is still reading her list to an empty room'},
 {t:'“Send her home with her keys,” says Foreign Minister {FOR}. “{CCITY} belongs to {CFROM}. We only borrowed it.”',e:{pol:1,gwall:3,ccf:1},fx:'the mayor of {CCITY} went home with her keys, to a city of {CFROM} again'}]},
{id:'cc-granary',c:'world',t:'The Granaries of {CCITY}',q:'The granaries of {CCITY} are full to the rafters with the harvest of {CFROM}. Our quartermasters want it for the army. The townspeople want it for the winter.',o:[
 {t:'“The grain stays, and so do we,” says Welfare Minister {HEA}. “Feed the town and it will be a loyal city of {N} by spring.”',e:{happy:1,equal:1,ccc:'keep',ccb:1},fx:'{CCITY} kept its grain, and became a city of {N}'},
 {t:'“Load every sack onto the wagons,” says Defence Minister {DEF}. “An army marches on its stomach, and theirs is not our problem.”',e:{mil:2,happy:-1,ccs:1},fx:'the granaries of {CCITY} were emptied onto our wagons, and our garrison holds the city'},
 {t:'“Burn the granaries, and the town with them,” says the {L}. “What we cannot carry, {CFROM} shall not eat.”',e:{mil:2,env:-2,gwall:-3,ccr:1},fx:'{CCITY} and its granaries were burned, and the smoke was seen across the region'},
 {t:'“Leave the grain and leave the town,” says Foreign Minister {FOR}. “A hungry city hates its conqueror for a hundred years.”',e:{happy:1,gwall:2,ccf:1},fx:'{CCITY} was handed back to {CFROM}, its granaries untouched'}]},
{id:'cc-road',c:'world',t:'The Road out of {CCITY}',q:'Thousands of people are leaving {CCITY} on foot, with handcarts, prams and goats, heading for the border of {CFROM}. Our soldiers have asked whether they should stop them.',o:[
 {t:'“Let them go, and send our own families in,” says the {L}. “Settlers from {N} will make it a city of ours.”',e:{happy:1,dmst:{food:-30,goods:-20},ccc:'new'},fx:'settlers from {N} moved into {CCITY}, rebuilt as New {CAP}'},
 {t:'“Turn them round, gently,” says Welfare Minister {HEA}. “The city is ours now, and so are they. A city needs its people.”',e:{equal:1,happy:-1,ccc:'keep',ccb:1},fx:'the people of {CCITY} went home to a city of {N}'},
 {t:'“Let them go, and pull the empty city down behind them,” says Defence Minister {DEF}. “Nobody comes back to a heap of stones.”',e:{mil:1,culture:-2,gwall:-2,ccr:1},fx:'{CCITY} was pulled down once its people had gone'},
 {t:'“Open the road, and give them back their city,” says Foreign Minister {FOR}. “Then nobody needs to walk anywhere.”',e:{happy:1,gwall:3,ccf:1},fx:'the people of {CCITY} turned their handcarts round: the city is a city of {CFROM} again'}]},
{id:'cc-bells',c:'world',t:'The Bells of {CCITY}',q:'The great bell of {CCITY} has rung every hour for three hundred years. Since our army arrived it has rung every five minutes, and the townspeople will not say who is pulling the rope.',o:[
 {t:'“Let it ring, and keep the city with it,” says Culture Minister {CUL}. “Nothing wins hearts like a conqueror who leaves the bells alone.”',e:{relig:2,happy:1,ccc:'keep',ccb:1},fx:'the bell of {CCITY} rings on the hour again, in a city of {N}'},
 {t:'“Take the bell down and melt it into cannon,” says Defence Minister {DEF}. “Then hold the town. Quietly.”',e:{mil:2,relig:-2,ccs:1},fx:'the bell of {CCITY} was melted down for our guns, and the city is under our occupation'},
 {t:'“Tear down the tower, and the town after it,” says the {L}. “A city that rings the alarm for {CFROM} is a city we do not need.”',e:{mil:1,relig:-3,gwall:-2,ccr:1},fx:'{CCITY} was torn down, bell tower first'},
 {t:'“Ring it one last time for us, and give the city back,” says Foreign Minister {FOR}. “Bells carry far. So does goodwill.”',e:{relig:1,gwall:3,ccf:1},fx:'the bell of {CCITY} rang for the handover, and the city is a city of {CFROM} again'}]},
{id:'cc-strongroom',c:'world',t:'The Strongroom of {CCITY}',q:'Under the town hall of {CCITY} our engineers have found the strongroom of the city bank of {CFROM}: gold, bonds, ledgers, and a great deal of very old cheese, stored there by mistake in 1911.',o:[
 {t:'“Leave the bank where it is, and run it ourselves,” says Finance Minister {FIN}. “A city with a bank is a city that pays for itself.”',e:{econ:2,wealth:1,ccc:'keep',ccb:1},fx:'the bank of {CCITY} opened on Monday as a bank of {N}'},
 {t:'“Carry it all home,” says a Treasury official, rolling up his sleeves. “Gold, bonds, ledgers. The cheese can stay.”',e:{wealth:2,corrupt:2,ccs:1},fx:'the strongroom of {CCITY} was emptied into our treasury, cheese excepted'},
 {t:'“Blow the strongroom, and the town hall with it,” says Defence Minister {DEF}. “No bank, no war chest. No city, no trouble.”',e:{mil:1,econ:-1,gwall:-2,ccr:1},fx:'{CCITY} was levelled: town hall, strongroom and cheese'},
 {t:'“Return it, sealed and counted,” says Foreign Minister {FOR}. “Every coin. The region will remember who kept their word.”',e:{corrupt:-1,gwall:4,ccf:1},fx:'{CCITY} and its strongroom were handed back to {CFROM}, sealed and counted'}]},
{id:'cc-signs',c:'world',t:'What to Call {CCITY}',q:'The sign painters of {N} want to know what to paint on the road signs. {CCITY} has been a city of {CFROM} for as long as anyone can remember. Now our army holds it.',o:[
 {t:'“Leave the old name,” says Culture Minister {CUL}. “Changing a name changes nothing that matters.”',e:{culture:2,happy:1,ccc:'keep',ccb:1},fx:'{CCITY} kept its old name, and became a city of {N}'},
 {t:'“Name it after our own capital,” says the {L}. “New {CAP}. Every map in the region will know whose city it is.”',e:{mil:1,civil:-2,ccc:'new',ccb:1},fx:'{CCITY} is now New {CAP}, a city of {N}'},
 {t:'“Paint nothing,” says Defence Minister {DEF}. “By next week there will be no city to put a sign on.”',e:{mil:2,culture:-2,gwall:-2,ccr:1},fx:'no sign points to {CCITY} any more: the city was razed'},
 {t:'“Paint them back the way they were,” says Foreign Minister {FOR}. “It is their city, and we are going home.”',e:{gwall:3,ccf:1},fx:'{CCITY} was handed back to {CFROM}, its old signs still standing'}]},
{id:'cc-garrison',c:'world',t:'The Garrison of {CCITY}',q:'Our garrison in {CCITY} has written home. The townspeople are polite, the beer is excellent and nobody can tell what the soldiers are for. Their general asks whether they are staying.',o:[
 {t:'“They stay, and the city is ours,” says Defence Minister {DEF}. “A full garrison and a military governor.”',e:{mil:2,civil:-2,ccc:'keep',ccb:1},fx:'{CCITY} is a city of {N} under a military governor'},
 {t:'“They stay, but the city stays theirs on paper,” says Finance Minister {FIN}. “Occupation is cheaper than government. Collect what the town owes and hold the walls.”',e:{econ:1,corrupt:1,ccs:1},fx:'{CCITY} stays a city of {CFROM} under our occupation, and pays for the privilege'},
 {t:'“They leave, and the walls come down behind them,” says the {L}. “We will not garrison a city we do not want.”',e:{mil:1,gwall:-2,ccr:1},fx:'our garrison left {CCITY} in ruins behind it'},
 {t:'“Bring them home, and leave the beer to the locals,” says Welfare Minister {HEA}. “The city goes back to {CFROM}.”',e:{happy:2,gwall:2,ccf:1},fx:'our soldiers came home from {CCITY}, which is a city of {CFROM} again'}]}];
/* numbered after every other edict: the loop at the very end of the script ("captured cities: their edicts") */
const CC_SET=new Set(CC_ISSUES.map(i=>i.id)),CC_LOOT=3;
/* the captured cities this nation holds whose fate it has not decided, oldest first: cities of other nations (players'
   and computer nations', never a capital) on land it holds as taken in war, each with the moment its hex was taken (its
   edict's arrival); npc marks a computer nation's */
function ccOpen(n){
  if(!n||S.mode!=='world'||OBS)return [];
  let T,CS;try{T=territory();CS=cityState(T);}catch(e){return [];}const mi=T.byId[myId()];if(mi===undefined)return [];
  const done=new Set(Array.isArray(n.ccd)?n.ccd:[]),out=[];
  for(const ct of CS.all){
    if(ct.fid===T.list[mi].id||ct.hi!==mi||ct.cap||!T.occ[ct.c])continue;
    const key=ct.fid+':'+ct.id,at=Math.floor((T.tk&&T.tk[ct.c])||0);if(done.has(key)||!at)continue;
    out.push({key,c:ct.c,fid:ct.fid,id:ct.id,nm:ct.nm,fn:(ct.fn&&ct.fn.name)||nameOf(ct.fid),at,...(ct.npc?{npc:1}:{})});
  }
  for(const C of ccFallenOpen(n,T,mi,done))if(!out.some(o=>o.key===C.key))out.push(C);
  return out.sort((a,b)=>a.at-b.at);
}
/* The cities of a fallen nation. A nation whose last capital fell leaves the map (territory), and the land taken from it
   before the fall stays with whoever took it as its own (T.spoil), so its cities there were no longer anyone's: one whose
   fate was not yet decided vanished, edict and all. They wait on the taker's desk now (fl), while the fallen record still
   holds them (not founded again since: F.df), each arriving when this nation took its hex (ccTakenAt), or at the fall.
   Kept or razed, the city leaves the fallen record as every page reads it (wrRewrite); sacked, it is plundered and left
   in ruins (nobody is left to hold it for); given back, it goes free (ccFreeFallen). */
function ccFallenOpen(n,T,mi,done){
  const out=[];if(!T||!T.spoil||!Array.isArray(T.falls))return out;
  for(const F of T.falls){
    if(!F||typeof F.d!=='string'||F.d===myId())continue;
    const D=docOf(F.d);if(!D||(F.df&&(+D.founded||0)!==F.df))continue;const cap=D.npc?F.c:cellOf(D.loc);
    for(const c of D.npc?npcCities(F.d).filter(c=>!npcGone(F.d,c)):cityList(D)){
      if(!c||typeof c.id!=='string'||!c.id||c.c===F.c||c.c===cap||T.owner[c.c]!==mi||T.spoil.get(c.c)!==F.d)continue;
      const key=F.d+':'+c.id,at=ccTakenAt(n,c.c,F.d)||Math.floor(+F.ft||0);if(done.has(key)||!at)continue;
      out.push({key,c:c.c,fid:F.d,id:c.id,nm:D.npc?c.nm:cityLabel(D,c),fn:String(F.dn||D.name||nameOf(F.d)),at,fl:1,...(D.npc?{npc:1}:{})});
    }
  }
  return out;
}
/* when this nation took hex c from nation d (its latest conquest of it), or 0 */
function ccTakenAt(n,c,d){let t=0;for(const q of Array.isArray(n&&n.conq)?n.conq:[])if(q&&!q.n&&q.c===c&&q.d===d&&+q.t>t)t=+q.t;return Math.floor(t);}
/* a computer nation's city a player took over (cities[].cf) or razed (n.czr) in war is gone from that nation's list
   (cityState, the map, the harbours); seen at a moment in the past (TERR_AT), only once it was */
function npcGone(id,c){
  try{
    if(S.mode!=='world'||!c||!NPC_SET.has(id))return false;const L=wrLostIdx(S.world).get(id);if(!L||!L.length)return false;
    const at=TERR_AT;return L.some(e=>(e.id?e.id===c.id:e.c===c.c)&&(at==null||e.t<=at));
  }catch(e){return false;}
}
/* the captured-city edicts on the desk, each with the city it is about (or null) */
function ccPairs(n,L){
  L=L||ccOpen(n);const E=(Array.isArray(n&&n.inbox)?n.inbox:[]).filter(x=>x&&CC_SET.has(x.id)),used=new Set(),out=new Map();
  for(const x of E){const C=L.find(C=>C.at===x.at&&!used.has(C.key));if(C){used.add(C.key);out.set(x,C);}}
  for(const x of E)if(!out.has(x)){const C=L.find(C=>!used.has(C.key))||null;if(C)used.add(C.key);out.set(x,C);}
  return out;
}
function ccCityOf(n,x){const L=ccOpen(n);if(!x)return L[0]||null;const C=L.find(C=>C.at===x.at);if(C)return C;for(const [y,D] of ccPairs(n,L))if(y.id===x.id)return D;return L[0]||null;}
/* the edicts due: one for each captured city no edict on the desk is about */
function ccDue(n,now){
  if(OBS||!n||n.npc||!Array.isArray(n.inbox)||S.mode!=='world')return [];
  const L=ccOpen(n);if(!L.length)return [];
  const P=ccPairs(n,L),have=new Set([...P.values()].filter(Boolean).map(C=>C.key)),taken=new Set([...P.keys()].map(x=>x.id));
  const recent=new Set((n.answered||[]).filter(a=>now-(+a.t||0)<30*DAY).map(a=>a.id)),out=[];
  for(const C of L){
    if(have.has(C.key))continue;
    const free=CC_ISSUES.filter(i=>!taken.has(i.id)),R=free.filter(i=>!recent.has(i.id)),pool=R.length?R:free;if(!pool.length)break;
    const id=pool[hash(C.key)%pool.length].id;taken.add(id);out.push({id,at:C.at});
  }
  return out;
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=[];try{if(m&&Array.isArray(m.inbox)&&deskN(m.inbox)<EDICT_KEEP)due=ccDue(m,now);}catch(e){console.warn('captured cities',e);}if(!due.length)return m;
  const out=m===n?clone(m):m;for(const x of due)if(deskN(out.inbox)<EDICT_KEEP)out.inbox.push(x);return out;
})(syncInbox);
/* {CCITY} and {CFROM}: the city the edict on the desk (x) is about, and the nation it was taken from */
fill=(f=>function(s,n,x){
  if(typeof s==='string'&&(s.includes('{CCITY}')||s.includes('{CFROM}'))){const N=n||S.nation,C=(x&&CC_SET.has(x.id)?ccCityOf(N,x):ccCityOf(N,null));s=s.split('{CCITY}').join((C&&C.nm)||'the captured city').split('{CFROM}').join((C&&C.fn)||'the enemy');}
  return f.apply(this,[s,...[].slice.call(arguments,1)]);
})(fill);
let CC_NOW=null;
function ccAct(id){
  if(!CC_SET.has(id)||!S.nation)return null;
  try{const v=syncInbox(S.nation,Date.now()),x=v.inbox.find(y=>y.id===id);return x?{id,C:ccCityOf(v,x)}:null;}catch(e){return null;}
}
answer=(f=>function(id){const a=ccAct(id);if(!a)return f.apply(this,arguments);const was=CC_NOW;CC_NOW=a;try{return f.apply(this,arguments);}finally{CC_NOW=was;}})(answer);
dismiss=(f=>function(id){const a=ccAct(id);if(!a)return f.apply(this,arguments);const was=CC_NOW;CC_NOW=a;try{return f.apply(this,arguments);}finally{CC_NOW=was;}})(dismiss);
/* answered or vetoed, the city's fate is decided (vetoed: it stays under occupation, as before) */
COMMIT_HOOKS.push(n=>{
  const a=CC_NOW;if(!a||!a.C||!n||n.npc||!Array.isArray(n.inbox)||n.inbox.some(x=>x&&x.id===a.id))return [];
  const L=Array.isArray(n.ccd)?n.ccd:[];if(!L.includes(a.C.key))n.ccd=L.concat(a.C.key).slice(-CQ_KEEP);return [];
});
/* take the city over as a city of this nation: '' when done, or why not */
function ccTake(n,C,how,keepB,now){
  const T=territory(),mi=T.byId[myId()];if(mi===undefined||T.owner[C.c]!==mi)return `${C.nm||'The city'} is no longer yours, so it could not become a city of ${n.name}.`;
  n.cities=(Array.isArray(n.cities)?n.cities:cityList(n)).slice();
  if(n.cities.some(c=>c.c===C.c))return '';
  {const full=cqFull(n);if(full)return full;}
  let nm=how==='new'?('New '+(n.capital||'Capital')).slice(0,30):String(C.nm||'Captured city').slice(0,30);
  if(n.cities.some(c=>cityLabel(n,c).toLowerCase()===nm.toLowerCase()))nm=(nm+' II').slice(0,30);
  /* what stood in it: a player's city as its nation's record has it (finished ones), a computer nation's as drawn */
  const D=C.npc?null:docOf(C.fid),src=D?cityList(D).find(c=>c.id===C.id||c.c===C.c):null;
  const built=C.npc?((npcCities(C.fid).find(c=>c.id===C.id)||{}).b||[]).map(k=>({k,d:0})):src?(src.b||[]):[];
  const b=keepB?built.filter(x=>x&&BUILDINGS[x.k]&&!BUILDINGS[x.k].w&&+x.d<=now&&cqKeeps(n,x.k)).slice(0,CITY_SLOTS).map(x=>({k:x.k,s:now,d:now})):[];
  n.cities.push({id:'q'+now.toString(36),c:C.c,nm,t:now,b,cq:String(C.fn||'').slice(0,40)||'another nation',cf:C.fid,cfi:String(C.id||'').slice(0,16)});
  n.log.unshift({t:now,k:'city',a:nm,fx:landName(C.c)});n.log=n.log.slice(0,60);
  return '';
}
applyEffects=(f=>function(n,e){
  if(e&&n&&!n.npc&&('ccc' in e||'ccb' in e||'ccr' in e||'ccs' in e||'ccf' in e)){
    e=Object.assign({},e);const now=Date.now(),C=CC_NOW?CC_NOW.C:null,me=myId();
    if(e.gwall)cqGoodwill(n,e.gwall);
    if(C){
      if(e.ccc){const why=ccTake(n,C,e.ccc,!!e.ccb,now);if(why)setTimeout(()=>toast(why),50);}
      if(e.ccr){n.czr=(Array.isArray(n.czr)?n.czr:[]).concat({c:C.c,d:C.fid,id:String(C.id||'').slice(0,16),t:now,nm:String(C.nm||'').slice(0,30)}).slice(-CQ_KEEP);
        n.log.unshift({t:now,k:'czraze',a:C.nm,b:C.fn,c:C.c});}
      if(e.ccs){const L=wrLoot(C.c),st=stockNow(n,now);for(const r in L)st[r]=stockLimit(n,r,num0(st[r])+L[r]*CC_LOOT);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
        /* its nation has fallen: nobody is left to hold it for, so it is left in ruins */
        if(C.fl){n.czr=(Array.isArray(n.czr)?n.czr:[]).concat({c:C.c,d:C.fid,id:String(C.id||'').slice(0,16),t:now,nm:String(C.nm||'').slice(0,30)}).slice(-CQ_KEEP);n.log.unshift({t:now,k:'cloot',a:C.nm,b:C.fn,c:C.c,fx:'ruins'});}
        else{n.gw={...(n.gw||{}),[C.fid]:clamp(((n.gw||{})[C.fid]||0)-3,-GW_MAX,GW_MAX)};n.log.unshift({t:now,k:'cloot',a:C.nm,b:C.fn,c:C.c});}}
      /* its nation has fallen: there is no one to give it back to, so it goes free */
      if(e.ccf&&C.fl)setTimeout(()=>ccFreeFallen(C),60);
      else if(e.ccf){n.bx=(Array.isArray(n.bx)?n.bx:[]).concat({c:C.c,t:now,to:C.fid,fr:me});
        n.gw={...(n.gw||{}),[C.fid]:clamp(((n.gw||{})[C.fid]||0)+8,-GW_MAX,GW_MAX)};n.log.unshift({t:now,k:'cfree',a:C.nm,b:C.fn,c:C.c});}
      const L=Array.isArray(n.ccd)?n.ccd:[];if(!L.includes(C.key))n.ccd=L.concat(C.key).slice(-CQ_KEEP);
      n.log=n.log.slice(0,60);
    }
    delete e.ccc;delete e.ccb;delete e.ccr;delete e.ccs;delete e.ccf;delete e.gwall;
  }
  return f.call(this,n,e);
})(applyEffects);
/* "give it back" to a nation that fell: the city goes free instead, as a city its holder lets go does (functions/
   free-cities.js, k 'free'). If the referee cannot make it so, its fate waits on the desk again. */
async function ccFreeFallen(C){
  if(!C||!S.nation||OBS||PV||S.mode!=='world')return false;
  const again=()=>{if(!S.nation)return false;const n=clone(S.nation);n.ccd=(Array.isArray(n.ccd)?n.ccd:[]).filter(k=>k!==C.key);commit(n);
    toast(`${C.nm||'The city'} could not be set free just now. Its fate waits on your desk again.`);return false;};
  let T;try{T=territory();}catch(e){return again();}
  const mi=T.byId[myId()];if(mi===undefined||T.owner[C.c]!==mi)return false;
  if(!S.db||(typeof FC!=='undefined'&&FC.busy))return again();
  const p=ppHex(T,C.c);FC.busy='free';let r=null;
  try{const api=await window.claude.use('referee');r=api&&api.fc?await api.fc({k:'free',c:C.c,nm:C.nm,n0:C.nm,f:C.fid,fn:C.fn,pp:ppN(p)}):null;}catch(e){r=null;}
  FC.busy='';if(!S.nation)return false;if(!r||!r.ok)return again();
  if(r.doc&&r.id)fcPut(r.id,r.doc);
  const n=clone(S.nation),now=Date.now();ppLose(n,p,now);
  for(const k of ['prt','ppa','pbr'])if(n[k]&&n[k][C.c]!==undefined){const o={...n[k]};delete o[C.c];n[k]=o;}
  n.log=Array.isArray(n.log)?n.log:[];n.log.unshift({t:now,k:'pplet',a:C.nm,c:C.c});n.log=n.log.slice(0,60);
  commit(n);toast(`${C.nm} is a free city now: ${C.fn} has fallen, so its people govern themselves.`);return true;
}
/* the city on the map, when its fate waits on this nation's desk: a way to the edict */
MAP_PANEL.push(ctx=>{
  const c=ctx.cell;if(c==null||S.mode!=='world'||!S.nation||OBS)return '';
  try{if(!ccOpen(S.nation).some(C=>C.c===c))return '';const v=syncInbox(S.nation,Date.now());for(const [x,C] of ccPairs(v))if(C&&C.c===c)
    return `<div class="row"><button type="button" class="btn ghost sm" data-act="open" data-id="${esc(x.id)}" data-at="${x.at}">Decide the fate of ${esc(C.nm||'the city')} →</button></div>`;}catch(e){}
  return '';
});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.CMV=()=>({wrMovesOf,wrLostIdx,wrRewrite,wrWorldSync,wrMoveSync,wrOccIds,wrNextCap,wrFallWords,wrEndsAt,CC_ISSUES,ccOpen,ccFallenOpen,ccTakenAt,npcGone,ccFreeFallen,ccPairs,ccCityOf,ccDue,ccTake,ccFrom,WR_RW});}catch(e){}
/* ───────── land credits from the staff (24 November 2026) ─────────
   The owner: "refund Tela 3 land credits" (Tela tyhate spent three re-claiming land a bug had freed when Thalarara fell;
   PR #553). There was no way to give a player land credits, and a nation's bonus credits (n.lcb) live in the private half
   of its record, which only its own game saves. Now an admin grants them on the console's player page (functions/admin.js,
   landCredits: lcGrant/{uid}, the reason in the audit log), and the player's game, which alone reads that document,
   adds each grant once to its bonus credits as far as their cap allows (addBonusCredits), remembers it (n.lcgd) and
   writes a line in its record with the reason. A game open at the time takes it at once; one closed, when next opened. */
const LCG={uid:'',un:null,g:[],ready:false};
function lcgNorm(g){return (Array.isArray(g)?g:[]).filter(x=>x&&typeof x.id==='string'&&x.id&&x.id.length<=40&&Number.isInteger(x.k)&&x.k>=1&&x.k<=20).map(x=>({id:x.id,k:x.k,t:+x.t||0,why:typeof x.why==='string'?x.why.slice(0,300):''}));}
function lcgConnect(){if(hmQuiet())return;
  if(!S.db||S.mode!=='world'||OBS||PV||!S.uid)return;const me=S.uid;if(LCG.uid===me&&LCG.un)return;
  if(LCG.un)try{LCG.un();}catch(e){}LCG.uid=me;LCG.g=[];LCG.ready=false;
  try{LCG.un=S.db.doc('lcGrant/'+me).as('land.grants').onSnapshot(s=>{LCG.g=lcgNorm(s.exists?(s.data()||{}).g:[]);LCG.ready=true;lcgApply();},()=>{LCG.ready=true;});}catch(e){LCG.ready=true;}
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{lcgConnect();}catch(e){}return r;})(connect);
/* and after a save, in case the account changed or the first connect came before it was known */
window.addEventListener('edictum:saved',()=>{try{lcgConnect();lcgApply();}catch(e){}});
/* the grants this nation has not taken yet */
function lcgDue(n){const done=new Set(Array.isArray(n&&n.lcgd)?n.lcgd:[]);return LCG.g.filter(x=>!done.has(x.id));}
/* take them: each once, into the bonus credits, with a line in the record */
function lcgApply(){
  const n0=S.nation;if(!n0||OBS||PV||S.mode!=='world'||!LCG.ready||LCG.uid!==S.uid||S.moving)return;
  const due=lcgDue(n0);if(!due.length)return;
  const n=clone(n0),now=Date.now();let got=0;if(!Array.isArray(n.log))n.log=[];
  for(const x of due){const k=addBonusCredits(n,x.k);got+=k;n.lcgd=(Array.isArray(n.lcgd)?n.lcgd:[]).concat(x.id).slice(-40);n.log.unshift({t:now,k:'lcgift',a:String(k),fx:x.why});}
  n.log=n.log.slice(0,60);commit(n);
  toast(got?`The Edictum Team granted ${n.name} ${got} land credit${got===1?'':'s'}.`:`The Edictum Team granted ${n.name} land credits, but it already holds the most bonus credits it can.`);
}
NORM_HOOKS.push((n,d)=>{if(Array.isArray(d.lcgd)){const L=d.lcgd.filter(x=>typeof x==='string'&&x&&x.length<=40).slice(-40);if(L.length)n.lcgd=L;}});
logLine=(f=>function(l,n,id){if(l&&l.k==='lcgift'){const k=+l.a||0;return `The Edictum Team granted ${k} land credit${k===1?'':'s'}${l.fx?': '+l.fx:''}.`;}return f.apply(this,arguments);})(logLine);
Object.assign(ST_LOG,{lcgift:['land','Was granted {a} land credits by the Edictum Team']});
Object.assign(NOTIF_K,{lcgift:'Edictum Team'});
/* the console's player page: what was granted, and a grant */
function adminLand(p){
  if(ADMX.lcFor!==p.uid){ADMX.lcFor=p.uid;ADMX.lcK='3';ADMX.lcWhy='';ADMX.lcMsg='';}
  const L=Array.isArray(p.lcg)?p.lcg:[],busy=ADMX.lcBusy?' disabled':'';
  const list=L.length?`<ul class="adm-lc">${L.slice().reverse().map(g=>`<li><b>${esc(String(g.k))}</b> on ${esc(adminTime(g.t))}${g.why?': '+esc(g.why):''}</li>`).join('')}</ul>`:'<p class="hint">None granted yet.</p>';
  return `${list}<div class="field"><label for="admin-lc-why">Reason (kept in the audit log, and shown to the player)</label><input class="input" id="admin-lc-why" maxlength="300" value="${esc(ADMX.lcWhy||'')}" placeholder="e.g. Refund for land a bug freed"></div>
    <div class="row"><input class="input" type="number" id="admin-lc-k" min="1" max="20" step="1" value="${esc(String(ADMX.lcK||'3'))}" aria-label="How many land credits" style="width:6em"><button type="button" class="btn small" data-act="admin-lc" data-id="${esc(p.uid)}"${busy}>Grant land credits</button></div>
    ${ADMX.lcMsg?`<p class="hint" aria-live="polite">${esc(ADMX.lcMsg)}</p>`:''}`;
}
/* the console's player page: who recruited them, how many they recruited, and their note on their invitation, which an
   admin can take down (functions/recruit.js, recruitInfo and recruitNoteClear) */
function adminRecruit(p){
  const r=p.rc;if(!r)return '<p class="hint">Nothing to show.</p>';
  if(!r.by&&!r.n&&!r.note)return `<p class="hint">Not recruited through a link · has recruited no one · no note on their invitation.</p>${ADMX.rcnMsg?`<p class="hint" aria-live="polite">${esc(ADMX.rcnMsg)}</p>`:''}`;
  const by=r.by?`Recruited by ${r.byName?esc(r.byName):'a nation no longer here'} ${r.t?esc(rel(r.t)):''}${r.h==='ip'||r.h==='dev'?` <span class="chip warn">held: same ${r.h==='dev'?'device':'address'}</span>`:r.h==='no'?' <span class="chip">refused</span>':''} <button class="btn ghost small" data-act="admin-inspect" data-id="${esc(r.by)}">Inspect</button>`:'Not recruited through a link.';
  const note=r.note?`<blockquote class="rc-wel-q" data-no-tr>“${esc(r.note)}”</blockquote><div class="field"><label for="admin-rcn-why">Reason (kept in the audit log)</label><input class="input" id="admin-rcn-why" maxlength="300" value="${esc(ADMX.rcnWhy||'')}"></div><div class="row"><button class="btn ghost small" data-act="admin-rcn" data-id="${esc(p.uid)}"${ADMX.rcnBusy?' disabled':''}>Take down the note</button></div>`:'<p class="hint">No note on their invitation.</p>';
  return `<p>${by}</p><p>${r.n?`Recruited ${fmt0(r.n)} ${r.n===1?'player':'players'}.`:'Has recruited no one.'}</p><h4 class="help-h3">Their note on the invitation</h4>${note}${ADMX.rcnMsg?`<p class="hint" aria-live="polite">${esc(ADMX.rcnMsg)}</p>`:''}`;
}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='admin-rcn-why')ADMX.rcnWhy=e.target.value;});
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-act="admin-rcn"]');if(!b||ADMX.rcnBusy)return;const p=ADMX.player;if(!p||p.uid!==b.dataset.id)return;
  const reason=String(ADMX.rcnWhy||'').trim();if(!reason){ADMX.rcnMsg='Write a reason first.';render();document.getElementById('admin-rcn-why')?.focus();return;}
  ADMX.rcnBusy=true;ADMX.rcnMsg='';render();adminRequest({op:'recruitNoteClear',uid:p.uid,reason}).then(()=>{ADMX.rcnBusy=false;if(p.rc)p.rc.note='';ADMX.rcnWhy='';ADMX.rcnMsg='The note is down.';render();},e2=>{ADMX.rcnBusy=false;ADMX.rcnMsg='That did not work: '+(e2.message||'unknown error');render();});});
async function adminLandSet(uid){
  const p=ADMX.player;if(!p||p.uid!==uid||ADMX.lcBusy)return;
  const k=Math.round(Number(ADMX.lcK));if(!(k>=1&&k<=20)){ADMX.lcMsg='Grant between 1 and 20 land credits.';render();return;}
  const reason=String(ADMX.lcWhy||'').trim();if(!reason){ADMX.lcMsg='Write a reason first.';render();document.getElementById('admin-lc-why')?.focus();return;}
  ADMX.lcBusy=true;ADMX.lcMsg='';render();
  try{const r=await adminRequest({op:'landCredits',uid,k,reason});p.lcg=r.lcg;ADMX.lcWhy='';ADMX.lcMsg=`${k} land credit${k===1?'':'s'} granted. They are added the next time the player’s game is open.`;}
  catch(e){ADMX.lcMsg='That did not work: '+(e.message||e.code||'unknown error');}
  ADMX.lcBusy=false;render();
}
document.addEventListener('input',e=>{const t=e.target;if(!t)return;if(t.id==='admin-lc-why')ADMX.lcWhy=t.value;if(t.id==='admin-lc-k')ADMX.lcK=t.value;});
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-act="admin-lc"]');if(b)adminLandSet(b.dataset.id);});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.LCG=()=>({LCG,lcgNorm,lcgDue,lcgApply,lcgConnect,adminLand,adminLandSet});}catch(e){}

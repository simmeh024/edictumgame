/* ───────── three more buildings (6 December 2026): the Aqueduct, the Temple or the Philosophers’ Hall, and the Conservatory ─────────
   The owner picked these three from a list of ideas on 6 December 2026.
   Aqueduct (Society): only in a city with a river or a lake within CB3_WATER hexes (need 'water': a river's hex, a lake
     of the river network, or a lake of the map; cb3Water). Public Health +3 when completed and population growth +5%,
     more with its upgrades. With Farm Estates in the same city it irrigates the fields: food from the land around the
     city +30% (CB3_IRRIGATE, through nbCity). Nothing to keep it running.
   Temple and Philosophers’ Hall (Society): a city has one or the other, chosen when it is built. The Temple gives
     Religiousness +3 when completed (+4 under the stateReligion law) for the nation's first CB3_RELIG Temples only
     (counted from the Temples it had finished before), Happiness +1, and pilgrims add 1% to the economy, more with its
     upgrades. Until now only the Grand Cathedral gave Religiousness. The Hall gives Culture +2, Education +1 and Civil
     Rights +1 when completed, then goods +1 a day.
   Conservatory (Society, one per nation): Culture +3, Happiness +1 and Tourism +1 when completed. It opens the Anthem
     Studio's six Conservatory styles (AN_CV, anCvWhy): Baroque with the building, then Sea shanty, Lullaby, Opera, Big
     band and Tango with its five upgrades (ugx: its upgrades do only that; nbUg keeps the best one the nation holds).
     A nation of the region with a working Conservatory and an adopted anthem has it premiered in the region's chat
     (cb3PremLines): a line every player's game draws from the records it already reads, at the later of the two
     moments, for CB3_PREM_DAYS, with a button that plays the anthem. Nothing is written for it.
   The server knows only the build queue's hours (functions/build-rules.js BQ_B) and the styles (functions/anthem-rules.js).
   Tests: test/city-buildings.test.mjs (npm run test:fx). Probe: window.EDICTUM_PROBE.CB3. */
const CB3_WATER=3,CB3_IRRIGATE=0.3,CB3_RELIG=5,CB3_PREM_DAYS=3;
NEED_TXT.water=`Needs a river or a lake within ${CB3_WATER} hexes of the city.`;
Object.assign(BUILDINGS,{
  aqueduct:{n:'Aqueduct',c:'soc',need:'water',icon:'aqueduct',d:`Carries fresh water from a river, a lake or a canal within ${CB3_WATER} hexes. Public Health +3 when completed, and population growth +5%. With Farm Estates in the city it irrigates the fields: food from the land around the city +30%. Costs nothing to run.`,
    q:'Forty arches of grey stone, a channel the width of a goat, and an engineer who swears the water arrives colder than it left.',cost:{timber:20,iron:10,goods:8},h:5,growth:0.05,once:{health:3}},
  temple:{n:'Temple',c:'soc',icon:'shrine',d:`Religiousness +3 when completed (+4 under a state religion), for your first ${CB3_RELIG} Temples, and Happiness +1. Pilgrims add 1% to your economy, more with each upgrade. A city has a Temple or a Philosophers’ Hall, not both.`,
    q:'Incense, candle wax, and a collection box emptied by the same family for nine generations.',cost:{timber:12,goods:10},h:3,prosper:0.01,once:{happy:1}},
  philo:{n:'Philosophers’ Hall',c:'soc',icon:'stoa',d:'Culture +2, Education +1 and Civil Rights +1 when completed, then goods +1 a day from lectures and pamphlets. A city has a Temple or a Philosophers’ Hall, not both.',
    q:'A public debate every evening at seven. Last week’s question was whether the debate should start at eight.',cost:{timber:12,goods:10},h:3,res:{goods:[0,1]},once:{culture:2,edu:1,civil:1}},
  conserv:{n:'Conservatory',c:'soc',one:1,ugx:1,icon:'concert',d:'Culture +3, Happiness +1 and Tourism +1 when completed. Opens the Anthem Studio’s Conservatory styles: Baroque at once, then Sea shanty, Lullaby, Opera, Big band and Tango, one with each upgrade. Once you have adopted an anthem, its premiere is announced in your region’s chat. One per nation.',
    q:'Ninety practice rooms, one good piano, and a cellist who has practised the same four bars since the building opened.',cost:{timber:20,iron:5,goods:30},h:6,once:{culture:3,happy:1,tour:1}}
});
/* where they unlock (the milestones stay where they are) */
{const add=(p,...k)=>{const m=MILESTONES.find(m=>m.p===p);if(m)m.b=(m.b||[]).concat(k);};add(7,'temple','philo');add(8.5,'aqueduct');add(12.5,'conserv');}

/* whether a city on this hex has a river, a lake of the river network or a lake of the map within CB3_WATER hexes.
   Kept once known: RIVERS(true) makes the rivers on the spot, as riverOf does; should that fail, the map's lakes alone
   count and nothing is kept */
const CB3_WM=new Map();
function cb3Water(cell){
  if(!(cell>=0&&cell<MAP.N))return false;const key=(typeof REG==='object'&&REG?REG.id:'')+':'+cell;let v=CB3_WM.get(key);if(v!==undefined)return v;
  let R=null;try{R=RIVERS(true);}catch(e){R=null;}
  v=false;for(const [c] of ringCells(cell,CB3_WATER)){if(isLake(c)||R&&(R.at.has(c)||R.lake.has(c))){v=true;break;}}
  if(R)CB3_WM.set(key,v);return v;
}
/* the Temple and the Philosophers’ Hall: a city has one or the other */
const CB3_PAIR={temple:'philo',philo:'temple'};
const cb3Here=(ct,k)=>!!ct&&((ct.done||[]).includes(k)||(ct.prog||[]).some(b=>b.k===k));
bldProblemX=(f=>function(n,ct,key){
  if(!cb3Here(ct,key)){
    if(key==='aqueduct'&&!cb3Water(ct.c))return {k:'need',t:NEED_TXT.water};
    const o=CB3_PAIR[key];if(o&&cb3Here(ct,o))return {k:'have',t:`${ct.nm||'This city'} has ${o==='temple'?'a Temple':'a Philosophers’ Hall'}: a city keeps one or the other.`};
  }
  return f.apply(this,arguments);})(bldProblemX);
cxfCould=(f=>function(n,ct,k){if(k==='aqueduct'&&!cb3Water(ct.c))return false;if(CB3_PAIR[k]&&cb3Here(ct,CB3_PAIR[k]))return false;return f.apply(this,arguments);})(cxfCould);
/* in each working city: the Aqueduct's irrigation (with Farm Estates there), and the best Conservatory's upgrades */
nbCity=(f=>function(a,ct,x,yieldOf){
  f.apply(this,arguments);
  const has=k=>ct.done.includes(k);
  if(has('aqueduct')&&has('farm')){const v=yieldOf('food')*CB3_IRRIGATE*(ct.mk||1);if(v>0){a.add.food+=v;a.cb3Irr=(a.cb3Irr||0)+v;}}
  if(has('conserv')){const o=a.nbUg||(a.nbUg={}),u=clamp((ct.ug&&ct.ug.conserv)|0,0,CX_UG_MAX);if(!('conserv' in o)||u>o.conserv)o.conserv=u;}
})(nbCity);
bldEffectsX=(f=>function(a){const b=f(a);if(a&&a.cb3Irr)b.push('aqueducts irrigate '+fmtAmt(a.cb3Irr)+' more food a day');return b;})(bldEffectsX);
/* the Aqueduct's row: the food its irrigation brings, or what it would bring with Farm Estates */
bldGain=(f=>function(ct,k,T){
  const g=f.apply(this,arguments);if(k!=='aqueduct'||!g||g.dorm)return g;
  try{const farm=(ct.done||[]).includes('farm'),v=farm?bldLandYield(ct,'food')*CB3_IRRIGATE*(ct.mk||1):0;
    if(v>0){g.res.push({r:'food',m:0,f:0,land:0,v});(g.sx||(g.sx=[])).push(`+${fmtAmt(v)} food from the irrigated fields of the Farm Estates`);}
    else if(!farm)(g.x||(g.x=[])).push({t:'with Farm Estates in the city, it would irrigate the fields: food from the land +30%'});}catch(e){}
  return g;})(bldGain);
/* the Temple's Religiousness, for the nation's first CB3_RELIG: paid as the building's opening effects are (once, keyed
   by city in n.bonce), counting the Temples the nation had finished before */
syncBuildings=(f=>function(n,now){
  let pend=[];try{pend=pendingCompletions(n,now||Date.now()).filter(q=>q.b.k==='temple');}catch(e){pend=[];}
  if(!pend.length)return f.apply(this,arguments);
  const was=new Set(n.bonce||[]);let before=0;
  for(const c of cityList(n))for(const b of c.b||[])if(b.k==='temple'&&b.a)before++;
  const r=f.apply(this,arguments),got=new Set(n.bonce||[]);let i=0;
  for(const {c} of pend){const key=c.id+':temple';if(was.has(key)||!got.has(key))continue;if(before+i<CB3_RELIG)applyEffects(n,{relig:nbPol(n,'stateReligion')?4:3});i++;}
  return r;
})(syncBuildings);
/* the Conservatory's upgrades, in words: the style each one opens */
nbUgLine=(f=>function(k,g,pol){
  if(k!=='conserv')return f.apply(this,arguments);g=clamp(g|0,0,CX_UG_MAX);
  return g>=CX_UG_MAX?`all ${AN_CV.length} Conservatory styles open in the Anthem Studio, ${AN_NM[AN_CV[CX_UG_MAX]]} the last`:`opens ${AN_NM[AN_CV[g]]} in the Anthem Studio (${g+1} of ${AN_CV.length} Conservatory styles)`;
})(nbUgLine);

/* the Cities page's pictures: arches under a water channel, a domed temple, a colonnade, a concert hall with a lyre */
Object.assign(DC_GLYPH,{
  aqueduct:{w:5.6,h:3.1,f:(q,x)=>{q.box('face',x,5.6,2.6);
    for(let i=0;i<4;i++){const a=x+0.3+i*1.35;q.path('cut',(p,M)=>{p.moveTo(...M(a,0));p.lineTo(...M(a,-1.3));p.quadraticCurveTo(...M(a+0.38,-1.95),...M(a+0.76,-1.3));p.lineTo(...M(a+0.76,0));p.closePath();});}
    for(let i=0;i<8;i++){const a=x+0.27+i*0.68;q.path('cut',(p,M)=>{p.moveTo(...M(a,-2.0));p.lineTo(...M(a,-2.18));p.quadraticCurveTo(...M(a+0.17,-2.4),...M(a+0.34,-2.18));p.lineTo(...M(a+0.34,-2.0));p.closePath();});}
    q.rect('roof',x-0.1,-2.85,5.8,0.25);q.rect('glass',x,-3.05,5.6,0.2);}},
  shrine:{w:4.4,h:5.4,f:(q,x)=>{q.rect('back',x,-0.4,4.4,0.4,{ol:1});q.box('face',x+0.4,3.6,2.4);for(let i=0;i<3;i++)q.rect('cut',x+0.85+i*1.1,-1.75,0.42,1.35);
    q.rect('face',x+0.25,-2.7,3.9,0.3,{ol:1});q.dome('roof',x+2.2,-2.7,1.45,1.5,{ol:1});q.ln('ink',-0.8,[[x+2.2,-4.2],[x+2.2,-4.95]]);q.ell('fire',x+2.2,-5.12,0.22,0.22,{ol:1});}},
  stoa:{w:5.4,h:3.7,f:(q,x)=>{q.rect('back',x+0.2,-2.5,5,2.2);q.rect('back',x,-0.32,5.4,0.32,{ol:1});for(let i=0;i<6;i++)q.rect('face',x+0.3+i*0.9,-2.5,0.32,2.18,{ol:1});
    q.rect('face',x+0.05,-2.9,5.3,0.4,{ol:1});q.rect('roof',x-0.05,-3.15,5.5,0.25);q.poly('roof',[[x+2.35,-3.15],[x+2.7,-3.7],[x+3.05,-3.15]],{ol:1});}},
  concert:{w:4.8,h:4.9,f:(q,x)=>{q.box('face',x,4.8,2.8);
    for(let i=0;i<3;i++){const a=x+0.6+i*1.35;q.path('glass',(p,M)=>{p.moveTo(...M(a,-0.5));p.lineTo(...M(a,-1.7));p.quadraticCurveTo(...M(a+0.4,-2.3),...M(a+0.8,-1.7));p.lineTo(...M(a+0.8,-0.5));p.closePath();},{ol:1});}
    q.path('roof',(p,M)=>{p.moveTo(...M(x-0.15,-2.8));p.quadraticCurveTo(...M(x+2.4,-4.2),...M(x+4.95,-2.8));p.closePath();},{ol:1});
    q.ln('ink',-0.8,[[x+2.0,-3.5],[x+2.0,-4.75]],[[x+2.8,-3.5],[x+2.8,-4.75]],[[x+1.85,-4.75],[x+2.95,-4.75]]);q.ln('ink',-0.6,[[x+2.27,-3.55],[x+2.27,-4.7]],[[x+2.53,-3.55],[x+2.53,-4.7]]);}}
});

/* How to play */
HELP_EXT.push({k:'cb3',t:'The Aqueduct, the Temple, the Philosophers’ Hall and the Conservatory',body:()=>`<p><b>The Aqueduct</b> goes up only in a city with a river or a lake within ${CB3_WATER} hexes. It gives Public Health +3 and population growth +5%, and costs nothing to run. With Farm Estates in the same city it irrigates the fields: food from the land around the city +30%.</p>
  <p><b>A Temple or a Philosophers’ Hall:</b> each city may have one of the two. A Temple gives Religiousness +3 (+4 under a state religion) for your first ${CB3_RELIG} Temples, Happiness +1, and pilgrims add 1% to your economy. A Philosophers’ Hall gives Culture +2, Education +1 and Civil Rights +1, then goods +1 a day.</p>
  <p><b>The Conservatory</b> (one per nation) gives Culture +3, Happiness +1 and Tourism +1, and opens the Anthem Studio’s Conservatory styles: Baroque at once, then Sea shanty, Lullaby, Opera, Big band and Tango, one with each of its five upgrades. Once you have adopted an anthem, its premiere is announced in your region’s chat for ${CB3_PREM_DAYS} days.</p>`});

/* the premieres: a line in the region's chat for each nation of the region with a working Conservatory and an adopted
   anthem this page can play, at the later of the two moments (the Conservatory finished, the anthem adopted), for
   CB3_PREM_DAYS. Drawn from the records the game already reads, like the Games' lines: nothing is written */
let CB3_PM={k:'',v:[]};
function cb3PremLines(now){
  const k=Math.floor(now/60000)+'#'+(typeof dspSig==='function'?dspSig():'');if(CB3_PM.k===k)return CB3_PM.v;const out=[];
  try{for(const x of allNations()){if(!x||x.npc||!x.n||x.n.npc)continue;const a=anOf(x.n),c=a&&anClean(a);if(!c||c.v>AN_VER)continue;
    let done=0;for(const ct of cityList(x.n))for(const b of ct.b||[])if(b&&b.k==='conserv'&&Number.isFinite(b.d)&&b.d<=now&&(!done||b.d<done))done=b.d;
    if(!done)continue;const t=Math.max(done,Number.isFinite(+a.at)?+a.at:0);if(t>now||now-t>CB3_PREM_DAYS*DAY)continue;
    out.push({id:'cb3-pm-'+x.id+'-'+t,t,sys:'prem',a:x.me?myId():x.id,nm:x.n.name,an:c.nm||''});}}catch(e){}
  out.sort((p,q)=>p.t-q.t);CB3_PM={k,v:out};return out;
}
gmChatMix=(f=>function(list){
  const L=f.apply(this,arguments);
  try{if(!Array.isArray(L)||!S.nation)return L;const P=cb3PremLines(Date.now());if(!P.length)return L;
    /* a full window of lines (RGC_SHOW) reaches back only so far: nothing of ours goes above its first line */
    const floor=L.length>=RGC_SHOW&&L[0]?L[0].t:0,out=L.filter(m=>!(m&&m.sys==='prem'));
    for(const m of P){if(m.t<floor)continue;const i=out.findIndex(y=>y&&y.t>m.t);out.splice(i<0?out.length:i,0,m);}
    return out;}catch(e){return L;}
})(gmChatMix);
function cb3PremLine(m){
  const me=myId(),X=m.a===me?{n:S.nation}:findNation(m.a),nm=X&&X.n?X.n.name:m.nm||'A nation',when=`${fmtDate(m.t)}, ${fmtTime(m.t)}`;
  const who=m.a===me?`<b>${esc(nm)}</b>`:`<button type="button" class="linkish rgc-nm" data-act="visit" data-id="${esc(m.a)}">${esc(nm)}</button>`;
  let fl='';try{fl=X&&X.n?flagSVG(X.n.flag,'Flag of '+nm):'';}catch(e){}
  const id='n:'+(m.a||'me'),lb=(m.an||'the anthem')+', the anthem of '+nm;
  return `<li class="rgc-l rgc-sys cb3-pm${RGC.goto===m.id?' flash':''}" data-id="${esc(m.id)}"><p class="rgc-sh"><span>The Conservatory · Premiere</span><time datetime="${new Date(m.t).toISOString()}" title="${esc(when)}">${esc(fmtTime(m.t))}</time></p>`
    +`<div class="rgc-sw"><span class="mflag sm">${fl}</span><p class="rgc-x rgc-sx">The Conservatory of ${who} premieres its national anthem${m.an?`, <b>“${esc(m.an)}”</b>`:''}.</p>`
    +`<button type="button" class="an-pb an-pb-s cb3-pb" data-anp="${esc(id)}" data-anp-l="${esc(lb)}" aria-pressed="false" aria-label="${esc('Play '+lb)}">${AN_I.play}${AN_I.pause}</button></div></li>`;
}
rgcLine=(f=>function(m){if(m&&m.sys==='prem')return cb3PremLine(m);return f.apply(this,arguments);})(rgcLine);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.CB3=()=>({CB3_WATER,CB3_IRRIGATE,CB3_RELIG,CB3_PREM_DAYS,AN_CV,cb3Water,cb3PremLines,cb3PremLine,anCvWhy,nbUg,nbWorks,buildProblem,bldGain,cityState,territory,myId,BUILDINGS,MILESTONES,mileUnlocks,syncBuildings,commit,clone,S,go});}catch(e){}

/* ───────── development news achievements (2026-11-11) ─────────
   Reading posts (n.nwr, counted by nwCountRead), reading one on the day it comes out (n.nwd), and voting in polls (n.nwvn;
   the first vote also sets n.nwv, which Vox Populi reads). Never for commenting, which would reward noise. */
const nwAchReads=x=>Math.max(0,Math.floor(Number(x.n.nwr)||0)),nwAchVotes=x=>Math.max(Math.floor(Number(x.n.nwvn)||0),x.n.nwv===1?1:0);
achDef('press','news-read5','b','Keeping Up','Read 5 development news posts.',5,nwAchReads);
achDef('press','news-read20','s','Well Informed','Read 20 development news posts.',20,nwAchReads);
achDef('press','news-read50','g','Cover to Cover','Read 50 development news posts.',50,nwAchReads);
achDef('press','news-fresh','b','Ink Still Wet','Read a development news post within a day of it coming out.',1,x=>achYes(x.n.nwd===1),{fm:'bool'});
achDef('press','news-vote5','s','Regular at the Ballot Box','Vote in 5 polls on development news.',5,nwAchVotes);
achDef('press','news-vote15','g','The People Have Spoken','Vote in 15 polls on development news.',15,nwAchVotes);

/* ───────── a head start: more land in a nation's first days ─────────
   A nation is founded with FOUND_CREDITS (seven: a whole block of land), every step of the charter list pays
   HS_GOODS goods and the finished list 3 land credits (TUT_LISTS), a desk cleared in the first week pays a second
   credit (n.ddw, in the desk's own hook), and the second and third days a player comes back pay WB_CREDITS each.
   n.wbk {n: days counted, at most WB_DAYS; d: the last of them} keeps the days: any save made on a new day counts
   it, and the game saves by itself when one is due, so opening the game is enough.
   Nations founded before the head start (no n.hst) are paid it back once, at their next save, with one note. The
   founding and charter credits follow by themselves (they are worked out, not stored); the charter's goods are
   paid for each step already done; the first-week desks are counted from the desks cleared (at most one a day,
   and only on days the desk existed, from HS_DESK_FROM); and the days back come from the presence streak, the
   desks cleared and whether the nation was founded before today. */
const HS_OLD_FOUND=3,HS_GOODS=3,HS_STEPS=['settle','charter','ruler','culture','flag','cust'],HS_DESK_FROM=new Date(2026,9,30).getTime(),WB_CREDITS=2,WB_DAYS=3;
const wbDays=n=>n&&n.wbk&&Number.isInteger(n.wbk.n)&&n.wbk.n>0?Math.min(n.wbk.n,WB_DAYS):0;
const wbCredits=n=>WB_CREDITS*Math.max(0,wbDays(n)-1);
landEarned=(f=>function(n){return f.apply(this,arguments)+wbCredits(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+wbCredits(n);})(earnedAt);
NORM_HOOKS.push((n,d)=>{
  if(d&&d.hst===1)n.hst=1;else delete n.hst;
  const W=d&&d.wbk;if(W&&Number.isInteger(W.n)&&W.n>0&&W.n<=WB_DAYS&&typeof W.d==='string'&&DD_KEY_RX.test(W.d))n.wbk={n:W.n,d:W.d};else delete n.wbk;
});
/* what a nation founded before the head start is owed, from its record before this save (old): land credits for
   founding (fd), the finished charter (ch), first-week desks (dd) and days back (wb, from days), and goods */
function hsOwed(n,old,now){
  const day=ddDay(now),f=+old.founded||0,L=TUT_LISTS.find(L=>L.c==='c'),dc=Number.isInteger(old.ddc)&&old.ddc>0?old.ddc:0;
  const o={fd:old.fdc===1?Math.max(0,FOUND_CREDITS-HS_OLD_FOUND):0,ch:L&&tutChOf(old).includes(L.c)?L.bonus.lc||0:0,dd:0,
    goods:HS_GOODS*tutLcOf(old).filter(k=>HS_STEPS.includes(k)).length};
  if(dc&&f>0){const a=Math.max(f,HS_DESK_FROM),b=Math.min(f+DD_WEEK,now);o.dd=Math.max(0,Math.min(dc,b>a?Math.ceil((b-a)/DAY):0,DD_WEEK_MAX-ddwOf(n)));}
  const sk=stkDays(old)+(old.stk&&ddLater(day,old.stk.d)?1:0);
  o.days=Math.min(WB_DAYS,Math.max(1,sk,dc,f>0&&ddLater(day,ddDay(f))?2:1));o.wb=WB_CREDITS*(o.days-1);
  return o;
}
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name)return;const day=ddDay(now);
  if(n.hst!==1){
    n.hst=1;const was=old&&old.name&&old.founded===n.founded?old:null;
    if(!was){n.wbk={n:1,d:day};return;} /* a new nation: its founding day is day one */
    const o=hsOwed(n,was,now);n.wbk={n:o.days,d:day};if(o.dd)n.ddw=ddwOf(n)+o.dd;
    let got=0;if(o.goods){const st=stockNow(n,now),had=num0(st.goods);st.goods=stockLimit(n,'goods',had+o.goods,st.goods);got=Math.max(0,Math.round(num0(st.goods)-had));n.stock=roundStock(st);n.stockAt=now;}
    const lc=o.fd+o.ch+o.dd+o.wb,p=[];
    if(o.fd)p.push(`${o.fd} from the larger founding grant`);
    if(o.ch)p.push(`${o.ch} for the finished charter`);
    if(o.dd)p.push(`${o.dd} more for desks cleared in your first week`);
    if(o.wb)p.push(`${o.wb} for coming back on ${o.days>2?'a second and a third day':'a second day'}`);
    if(!lc&&!got)return;
    return [`A bigger head start, paid back to ${n.name}: ${lc?`+${lc} land credits (${list(p)})`:''}${lc&&got?', and ':''}${got?`${got} goods for the charter steps you had done`:''}.${lc?' Spend them on the map.':''}`];
  }
  if(!n.wbk){n.wbk={n:WB_DAYS,d:day};return;} /* lost: count the days as paid, so they never pay twice */
  if(wbDays(n)<WB_DAYS&&ddLater(day,n.wbk.d)){const k=wbDays(n)+1;n.wbk={n:k,d:day};
    return [`Welcome back to ${n.name}: your ${k===2?'second':'third'} day brings ${WB_CREDITS} land credits. Spend them on the map.`];}
});
/* opening the game on a new day is enough: it saves once when a day back, or the head start, is due */
setInterval(()=>{try{
  const n=S.nation;if(!n||n.npc||!n.name||document.hidden||OBS||PV||tabPassive||regBlocked()||S.mode==='readonly'||S.moving||S.db&&!RCTRL.ready)return;
  if(n.hst===1&&!(n.wbk&&wbDays(n)<WB_DAYS&&ddLater(ddDay(Date.now()),n.wbk.d)))return;
  commit(clone(n));const a=document.activeElement;if(!(a&&a.closest&&a.closest('input,textarea,select,[contenteditable]')))quietRender();
}catch(e){}},5000);

/* ───────── material balance: the extra starting goods paid back (2026-11-24) ─────────
   New nations already receive these 20 goods in START_STOCK (found marks mbg:20). Existing nations keep how many
   have actually reached their stores in mbg. Full stores defer payment; partial room never forfeits the remainder.
   This runs after actRecord, so a concurrent save replays only player actions and recalculates the payment from
   the winning record, rather than replaying the resource gift as another player action. */
const MB_GOODS=20;
function mbGoodsPaid(n){return n&&Number.isInteger(n.mbg)&&n.mbg>0?Math.min(MB_GOODS,n.mbg):0;}
NORM_HOOKS.push((n,d)=>{const p=mbGoodsPaid(d);if(p)n.mbg=p;else delete n.mbg;});
function mbGoodsBackpay(n,old,now){
  if(!n||n.npc||!n.name)return [];
  const same=old&&old.founded===n.founded&&old.seed===n.seed;
  const paid=Math.max(mbGoodsPaid(n),same?mbGoodsPaid(old):0);n.mbg=paid;
  if(paid>=MB_GOODS)return [];
  const st=stockNow(n,now),had=num0(st.goods),room=Math.max(0,Math.floor(stockCap(n,now)-had+1e-6));
  const amount=Math.min(MB_GOODS-paid,room);if(!amount)return [];
  st.goods=had+amount;n.stock=roundStock(st);n.stockAt=now;n.mbg=paid+amount;
  return [`The larger starting stock, paid back: +${amount} goods.${n.mbg<MB_GOODS?` ${MB_GOODS-n.mbg} more will arrive when your stores have room.`:''}`];
}
COMMIT_HOOKS.push(mbGoodsBackpay);
/* Opening the game is enough. While stores are full, wait without saving again until a whole good fits. */
setInterval(()=>{try{
  const n=S.nation;if(!n||n.npc||!n.name||mbGoodsPaid(n)>=MB_GOODS||document.hidden||OBS||PV||tabPassive||regBlocked()||S.mode==='readonly'||S.moving||S.db&&!RCTRL.ready)return;
  const now=Date.now();if(stockCap(n,now)-num0(stockNow(n,now).goods)<1-1e-6)return;
  commit(clone(n));const a=document.activeElement;if(!(a&&a.closest&&a.closest('input,textarea,select,[contenteditable]')))quietRender();
}catch(e){}},5000);

/* ───────── twelve fun achievements (2026-11-09) ─────────
   For corners of the game that had none. Most read the tally (isp:pgt/fwk/scd, dismiss:scd, iss:ny, cov:cclean,
   log:budget, deal:/trade: partners) with the recent decisions as a fallback; a confirmed bug report (n.bgok) and a
   vote in a news poll (n.nwv) are one-off flags set by achFlag. */
NORM_HOOKS.push((n,d)=>{for(const k of ['bgok','nwv'])if(d&&d[k]===1)n[k]=1;else delete n[k];});
function achFlag(k){try{const n=S.nation;if(!n||n.npc||!n.name||n[k]===1||OBS||S.mode==='readonly')return;const m=clone(n);m[k]=1;commit(m);}catch(e){}}
const aAns=(x,f)=>(x.n.answered||[]).filter(a=>{try{return f(a);}catch(e){return false;}}).length;
achDef('law','fun-circus','s','Bread and Circuses','Decide 5 edicts about pageants or fireworks.',5,x=>Math.max(aT(x,'isp:pgt')+aT(x,'isp:fwk'),aAns(x,a=>a.o>=0&&/^(pgt|fwk)-/.test(a.id))));
achDef('law','fun-nocomment','b','No Comment','Put a scandal aside without answering it.',1,x=>Math.max(aT(x,'dismiss:scd'),aAns(x,a=>a.o<0&&/^scd-/.test(a.id))),{sec:'The press office is, regrettably, at lunch.'});
achDef('gov','fun-books','s','Creative Accounting','Move money between departments by emergency decree 3 times.',3,x=>aT(x,'log:budget'));
achDef('soc','fun-holiday','b','Bank Holiday Enthusiast','Give every worker statutory paid holidays.',1,x=>achYes(aPol(x,'holidayEntitlement')),{fm:'bool'});
achDef('mus','fun-spade','b','Spade Work','Complete a set of finds from the field digs.',1,x=>{try{return achYes(DIG_SETS.some(sid=>{const L=digSet(sid).items.length;return L>0&&digHeld(x.n,sid)>=L;}));}catch(e){return 0;}},{fm:'bool'});
achDef('eco','fun-silk','s','Silk Road','Trade with 5 different nations.',5,x=>Math.max(aKeys(x,'deal:'),aKeys(x,'trade:')));
achDef('spy','fun-cat','g','Cat on the Note','Counterfeit a rival’s currency without being found out.',1,x=>aT(x,'cov:cclean'),{sec:'Nobody checks the portrait. Nobody ever checks the portrait.'});
achDef('dip','fun-endorse','s','Well Connected','Hold 10 endorsements in the Regional Assembly at once.',10,x=>{if(!x.me)return 0;try{const o=asmState(x.now).DD.info.get(x.id);return o&&o.k||0;}catch(e){return 0;}});
achDef('dip','fun-paper','b','Fine Paper','Choose a paper in Customise › Stationery and send a letter on it.',1,x=>{try{const c=cz(x.n);return achYes(c.lp&&c.lp!=='lp-plain'&&aT(x,'dm')>0);}catch(e){return 0;}},{fm:'bool'});
achDef('odd','fun-bug','s','Exterminator','Report a bug the team confirms.',1,x=>achYes(x.n.bgok===1),{fm:'bool'});
achDef('press','fun-poll','b','Vox Populi','Vote in a poll on a development news post.',1,x=>achYes(x.n.nwv===1),{fm:'bool'});
achDef('odd','fun-newyear','b','New Year’s Resolution','Decide an edict on the first of January.',1,x=>Math.max(aT(x,'iss:ny'),aAns(x,a=>{const d=new Date(a.t);return d.getMonth()===0&&d.getDate()===1;})),{sec:'Most resolutions last until February. Laws last longer.'});

/* ───────── 50-player gift ─────────
   A one-time pop-up for every nation founded before M50_CUT, in every region: a wrapped box in the middle that the
   player opens with a click, then 50 of every material (RES), the Royal crown shield and the gold I Was Here
   achievement. n.m50=1 once opened; closing it unopened brings it back on the next visit. */
const M50_CUT=Date.UTC(2026,10,11),M50_N=50;
const m50Due=n=>!!n&&!n.npc&&!!n.name&&n.m50!==1&&+n.founded>0&&+n.founded<M50_CUT;
NORM_HOOKS.push((n,d)=>{if(d&&d.m50===1)n.m50=1;else delete n.m50;});
let m50Later=false;
function m50Close(){const o=document.getElementById('m50');if(o)o.remove();}
function m50Show(){
  if(document.getElementById('m50'))return;const n=S.nation;
  const o=document.createElement('div');o.id='m50';o.className='m50-bg';
  o.innerHTML=`<div class="m50" role="dialog" aria-modal="true" aria-labelledby="m50-h"><p class="eyebrow">All regions · once only</p>
  <h2 class="h2" id="m50-h">50 players milestone reached!</h2><p>To celebrate, here is a small gift on us.</p>
  <button type="button" class="m50-box" id="m50-box" aria-label="Open the gift"><span class="m50-body"></span><span class="m50-lid"></span><span class="m50-rib"></span><span class="m50-bow"></span></button>
  <p class="hint m50-tap">Click the box to open it</p>
  <div class="m50-got"><div class="m50-items"><div><b>+${M50_N}</b> of every material<small>${RES.map(resName).join(', ')}</small></div>
  <div><span class="m50-sh">${czArmsSVG({...(cz(n).a||czDefaultArms(n)),s:'royal',c:''})}</span>Royal crown shield<small>In Customise › Arms</small></div>
  <div class="m50-gold"><b>Gold</b> I Was Here<small>Achievement</small></div></div>
  <button type="button" class="btn" id="m50-ok">Collect</button></div>
  <button type="button" class="linkish small m50-later" id="m50-later">Later</button></div>`;
  document.body.appendChild(o);document.getElementById('m50-box').focus();
}
function m50Open(){
  const n=S.nation;if(!m50Due(n))return m50Close();
  const m=clone(n),now=Date.now(),st=stockNow(m,now);for(const r of RES)st[r]=num0(st[r])+M50_N;
  m.m50=1;xsMark(m,st,now);m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;m.m50=1;commit(m);
  const o=document.getElementById('m50');if(o){o.classList.add('open');const l=document.getElementById('m50-later');if(l)l.remove();
    for(let i=0;i<24;i++){const c=document.createElement('i');c.className='m50-cf';c.style.cssText=`--x:${Math.round(Math.random()*300-150)}px;--y:${Math.round(-80-Math.random()*160)}px;--r:${Math.round(Math.random()*720)}deg;background:${['#E2B13C','#C0282D','#2457A6','#23804A','#743A8E'][i%5]}`;o.querySelector('.m50').appendChild(c);}
    setTimeout(()=>{const b=document.getElementById('m50-ok');if(b)b.focus();},700);}
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#m50-box,#m50-ok,#m50-later');if(!t)return;
  if(t.id==='m50-box'){if(!document.getElementById('m50').classList.contains('open'))m50Open();}
  else{if(t.id==='m50-later')m50Later=true;m50Close();quietRender();}});
document.addEventListener('keydown',e=>{const o=document.getElementById('m50');if(e.key==='Escape'&&o){if(!o.classList.contains('open'))m50Later=true;m50Close();quietRender();}});
setInterval(()=>{try{const n=S.nation;
  if(m50Later||!m50Due(n)||navigator.webdriver&&!window.EDICTUM_M50||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.mode==='readonly'||S.moving||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length))return;
  m50Show();}catch(e){}},2000);

/* ───────── 100-nation gift ─────────
   When Edictum reaches 100 nations, every one of those first hundred gets a pop-up with two gift boxes, in every
   region, each opened with a click: the first holds M100_N (100) of every material (RES, above the storage limit
   like the legendary task's, see xsMax), the second the Triumph regalia: the Centum card pattern (p-centum), the
   Triumph Purple map colour (M100_MC, ctgMcOk) and the Triumphal arch shield (CZ_SH_GIFT). n.m100 keeps the boxes
   opened as bits (m100Bits: 1 supplies, 2 regalia); closed with a box still shut, it comes back on the next visit.
   The count: summaries/ holds one public record for every player nation (NPCs have none), each with its founding time
   f, except older ones not saved since f was added, which were all founded before. So, two counts: all nations, and
   those founded after this one. The nation is among the first hundred when all less those after it is 100 or fewer.
   Until the total reaches 100 it is counted again every M100_EVERY while the page is open; then once a visit. */
const M100_EVERY=10*60e3;
const M100={tot:null,after:null,f:0,at:0,busy:false,later:false};
NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.m100)?d.m100&3:0;if(v)n.m100=v;else delete n.m100;});
/* one of the first hundred: settled once a box is open, else by this visit's counts for this nation */
function m100In(n){
  if(m100Bits(n))return true;
  return M100.f>0&&M100.f===Math.floor(+n.founded||0)&&M100.tot!=null&&M100.tot>=M100_N&&M100.after!=null&&M100.tot-M100.after<=M100_N;
}
const m100Due=n=>!!n&&!n.npc&&!!n.name&&+n.founded>0&&m100Bits(n)!==3&&m100In(n);
function m100Count(){
  const n=S.nation,f=Math.floor(+(n&&n.founded)||0);
  if(!(f>0)||m100Bits(n)||M100.busy||S.mode!=='world'||!S.db||typeof S.db.count!=='function')return;
  if(M100.f===f&&(M100.after!=null||Date.now()-M100.at<M100_EVERY))return;
  M100.busy=true;M100.at=Date.now();
  Promise.resolve().then(()=>S.db.count('summaries')).then(tot=>{
    if(!(tot>=M100_N)){M100.tot=tot;M100.after=null;M100.f=f;return;}
    return S.db.count('summaries',[['f','>',f]]).then(after=>{M100.tot=tot;M100.after=after;M100.f=f;});
  }).catch(()=>{}).then(()=>{M100.busy=false;});
}
/* the Centum card pattern: a laurel wreath round a Roman C (a hundred) on the right, beside a square of a hundred dots */
UNLOCKS['p-centum']={k:'pattern',n:'Centum',src:'m100'};
UNLOCK_SOURCES.push({earned:n=>m100Got(n)?['p-centum']:[],
  how:id=>id==='p-centum'?'A gift to the nations that were here when Edictum reached 100 nations.':null});
function m100PatBody(seed){
  const q=v=>(+v).toFixed(1),r=rng(seed||7),cx=835,cy=160,R=106;let o='';
  const leaf=(x,y,a,len,w)=>{const c=Math.cos(a),s=Math.sin(a),tx=x+len*c,ty=y+len*s,mx=x+len/2*c,my=y+len/2*s;
    return `<path d="M${q(x)},${q(y)}Q${q(mx-s*w)},${q(my+c*w)} ${q(tx)},${q(ty)}Q${q(mx+s*w)},${q(my-c*w)} ${q(x)},${q(y)}Z"/>`;};
  /* the wreath: two branches from a tie at the foot up either side, leaves in pairs along each, smaller to the top */
  for(const side of [-1,1]){
    const a0=Math.PI/2-side*0.26,a1=Math.PI/2-side*(Math.PI-0.36),pt=a=>[cx+R*Math.cos(a),cy+R*Math.sin(a)];
    const [x0,y0]=pt(a0),[x1,y1]=pt(a1);o+=`<path d="M${q(x0)},${q(y0)}A${R},${R} 0 0 ${side<0?1:0} ${q(x1)},${q(y1)}"/>`;
    for(let k=0;k<=10;k++){const a=a0+(a1-a0)*k/10,[x,y]=pt(a),len=30-k*1.3;
      /* the way the branch grows (towards the top), a leaf to either side of it, and now and then a berry inside */
      const g=Math.atan2(-side*Math.cos(a),side*Math.sin(a));
      o+=leaf(x,y,g-0.55,len,len*0.3)+leaf(x,y,g+0.55,len*0.92,len*0.28);if(k%3===1)o+=`<circle cx="${q(x-Math.cos(a)*10)}" cy="${q(y-Math.sin(a)*10)}" r="2.6"/>`;}}
  /* the tie: two loops and two tails */
  const ty=cy+R+4;o+=`<path d="M${cx},${ty}q-16,-7 -22,4q11,6 22,-4ZM${cx},${ty}q16,-7 22,4q-11,6 -22,-4ZM${cx},${ty}l-12,26M${cx},${ty}l12,26"/>`;
  /* the Roman C, with serifs */
  const Ro=50,Ri=37,A=0.72,P=(rr,a)=>q(cx+rr*Math.cos(a))+','+q(cy+rr*Math.sin(a));
  o+=`<path d="M${P(Ro,-A)}A${Ro},${Ro} 0 1 0 ${P(Ro,A)}L${P(Ri,A)}A${Ri},${Ri} 0 1 1 ${P(Ri,-A)}Z" stroke-width="1.4"/>`;
  const ca=Math.cos(A),sa=Math.sin(A),xo=cx+Ro*ca,xi=cx+Ri*ca;
  for(const sg of [-1,1])o+=`<path d="M${q(xo)},${q(cy+sg*(Ro*sa+8))}V${q(cy+sg*Ri*sa)}H${q(xi)}" stroke-width="1.4"/>`;
  /* a hundred dots, ten by ten */
  for(let i=0;i<10;i++)for(let j=0;j<10;j++)o+=`<circle cx="${560+j*14}" cy="${97+i*14}" r="2.2" fill="currentColor" stroke="none"/>`;
  /* a few sprigs further off */
  for(let i=0;i<9;i++){const x=40+i*56+r()*20,y=40+r()*240,a=-Math.PI/2+(r()-.5)*1.2;o+=`<path d="M${q(x)},${q(y)}l${q(Math.cos(a)*28)},${q(Math.sin(a)*28)}"/>`;
    for(let k=1;k<4;k++){const bx=x+Math.cos(a)*k*7,by=y+Math.sin(a)*k*7;o+=leaf(bx,by,a-0.7,11,3.4)+leaf(bx,by,a+0.7,11,3.4);}}
  return o;
}
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-centum')return f.apply(this,arguments);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${m100PatBody(seed)}</g></svg>`;
})(czPatSVG);
/* the pop-up */
function m100Close(){const o=document.getElementById('m100');if(o)o.remove();}
function m100Say(){
  const b=m100Bits(S.nation),say=document.getElementById('m100-say'),ok=document.getElementById('m100-ok'),go=document.getElementById('m100-go'),lt=document.getElementById('m100-later');
  if(say)say.textContent=b===3?'Both gifts are yours.':b?'One more box to open.':'Click a box to open it.';
  if(ok)ok.hidden=b!==3;if(go)go.hidden=!(b&2);if(lt)lt.hidden=b===3;
}
function m100Show(){
  if(document.getElementById('m100'))return;const n=S.nation,b=m100Bits(n);
  const a=cz(n).a||czDefaultArms(n),seed=hash(String(n.seed||n.name||'m100'));
  const box=(k,label,cls)=>`<button type="button" class="m50-box m100-b${k}" id="m100-box${k}" aria-label="Open the ${k===1?'first':'second'} gift: ${label}"><span class="m50-body"></span><span class="m50-lid"></span><span class="m50-rib"></span><span class="m50-bow"></span></button>`;
  const o=document.createElement('div');o.id='m100';o.className='m50-bg m100-bg';
  o.innerHTML=`<div class="m50 m100" role="dialog" aria-modal="true" aria-labelledby="m100-h" aria-describedby="m100-d"><p class="eyebrow">All regions · once only</p>
  <h2 class="h2" id="m100-h">100 nations milestone reached!</h2><p id="m100-d">Edictum has 100 nations, and ${esc(n.name)} is one of them. Two gifts to celebrate: open both.</p>
  <div class="m100-boxes">
    <div class="m100-gift${b&1?' open':''}" id="m100-g1">${box(1,'supplies')}<p class="m100-n">Supplies</p>
      <div class="m100-got"><p class="m100-big"><b>+${M100_N}</b> of every material</p><ul class="m100-list">${RES.map(r=>`<li>${resIco(r)}<span>+${M100_N} ${esc(resName(r))}</span></li>`).join('')}</ul></div></div>
    <div class="m100-gift${b&2?' open':''}" id="m100-g2">${box(2,'Triumph regalia')}<p class="m100-n">Triumph regalia</p>
      <div class="m100-got"><ul class="m100-list m100-reg">
        <li><span class="cz-pt m100-pt" aria-hidden="true">${czPatSVG('p-centum',seed,1)}</span><span><b>Centum</b><small>Card pattern</small></span></li>
        <li><span class="hexchip m100-mc" style="--hx:${M100_MC}" aria-hidden="true"></span><span><b>${esc(M100_MCN)}</b><small>Map colour</small></span></li>
        <li><span class="m100-sh" aria-hidden="true">${czArmsSVG({...a,s:'triumph',c:''})}</span><span><b>Triumphal arch</b><small>Shield for your arms</small></span></li></ul></div></div>
  </div>
  <p class="hint m100-say" id="m100-say" aria-live="polite"></p>
  <div class="m100-foot"><button type="button" class="btn" id="m100-ok" hidden>Collect</button><button type="button" class="linkish small" id="m100-go" hidden>Try the regalia on in Customise</button></div>
  <button type="button" class="linkish small m50-later" id="m100-later">Later</button></div>`;
  document.body.appendChild(o);m100Say();
  const first=document.querySelector('#m100 .m100-gift:not(.open) .m50-box')||document.getElementById('m100-ok');if(first)first.focus();
}
function m100Open(k){
  const n=S.nation,b=m100Bits(n);if(!m100Due(n)||(b&k))return;
  const m=clone(n),now=Date.now();
  if(k===1){const st=stockNow(m,now);for(const r of RES)st[r]=num0(st[r])+M100_N;m.m100=b|1;xsMark(m,st,now);m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;}
  else m.m100=b|2;
  commit(m);
  const g=document.getElementById('m100-g'+k);if(!g)return;g.classList.add('open');m100Say();
  const box=g.querySelector('.m50-box'),fr=document.querySelector('#m100 .m50');
  if(box&&fr){const x=box.offsetLeft+box.offsetWidth/2,y=box.offsetTop+box.offsetHeight/2;
    for(let i=0;i<20;i++){const c=document.createElement('i');c.className='m50-cf';c.style.cssText=`left:${x}px;top:${y}px;--x:${Math.round(Math.random()*240-120)}px;--y:${Math.round(-70-Math.random()*150)}px;--r:${Math.round(Math.random()*720)}deg;background:${(k===1?['#E2B13C','#8A5F36','#23804A','#2457A6','#C0282D']:['#E2B13C','#7A1F5C','#B4539B','#F6E2A8','#4A1238'])[i%5]}`;fr.appendChild(c);}}
  setTimeout(()=>{const nx=document.querySelector('#m100 .m100-gift:not(.open) .m50-box')||document.getElementById('m100-ok');if(nx&&!nx.hidden)nx.focus();},700);
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#m100-box1,#m100-box2,#m100-ok,#m100-go,#m100-later');if(!t)return;
  if(t.id==='m100-box1'||t.id==='m100-box2'){m100Open(t.id==='m100-box1'?1:2);return;}
  if(t.id==='m100-later')M100.later=true;
  m100Close();if(t.id==='m100-go')go('customise');else quietRender();});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!document.getElementById('m100'))return;if(m100Bits(S.nation)!==3)M100.later=true;m100Close();quietRender();});
/* another pop-up first (the 50-player gift, the founders' gift, the recovery code…), and this one after it */
const m100Busy=()=>[...document.querySelectorAll('[aria-modal="true"]')].some(e=>e.getClientRects().length>0);
setInterval(()=>{try{const n=S.nation;
  if(M100.later||!n||n.npc||navigator.webdriver&&!window.EDICTUM_M100||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.mode==='readonly'||S.moving||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length))return;
  m100Count();
  if(!m100Due(n)||document.getElementById('m100')||m50Due(n)&&!m50Later||m100Busy())return;
  m100Show();}catch(e){}},2000);

/* ───────── 200-nation gift ─────────
   The 100-nation gift again, for the first two hundred: a pop-up with two boxes, each opened with a click. The first
   holds M200_N (200) of every material (RES, above the storage limit, see xsMax), the second the Platinum regalia,
   eight things for Customise that cannot be had any other way: the Ducenti card pattern (p-ducenti), the Moonstone
   map colour (M200_MC, ctgMcOk), the Twin arches shield (CZ_SH_GIFT), the Platinum tincture (tn-plat), the Milestone
   as a charge and a flag emblem (c-milestone, e-milestone), the Platinum frame round the flag (f-platinum), the
   Platinum seal on enacted decisions (s-platinum) and the epithet "of the Two Hundred" (t-ducenti). The first box
   opened also earns the platinum achievement I Was Here at 200 (odd-here200). n.m200 keeps the boxes opened as bits
   (m200Bits: 1 supplies, 2 regalia); closed with a box still shut, it comes back on the next visit.
   Counted like the 100-nation gift (all summaries, and those founded after this one), on its own: again every
   M200_EVERY until the total reaches 200, then once a visit. It waits for the 50-player and 100-nation pop-ups. */
const M200_EVERY=10*60e3;
const M200={tot:null,after:null,f:0,at:0,busy:false,later:false};
NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.m200)?d.m200&3:0;if(v)n.m200=v;else delete n.m200;});
/* one of the first two hundred: settled once a box is open, else by this visit's counts for this nation */
function m200In(n){
  if(m200Bits(n))return true;
  return M200.f>0&&M200.f===Math.floor(+n.founded||0)&&M200.tot!=null&&M200.tot>=M200_N&&M200.after!=null&&M200.tot-M200.after<=M200_N;
}
const m200Due=n=>!!n&&!n.npc&&!!n.name&&+n.founded>0&&m200Bits(n)!==3&&m200In(n);
function m200Count(){
  const n=S.nation,f=Math.floor(+(n&&n.founded)||0);
  if(!(f>0)||m200Bits(n)||M200.busy||S.mode!=='world'||!S.db||typeof S.db.count!=='function')return;
  if(M200.f===f&&(M200.after!=null||Date.now()-M200.at<M200_EVERY))return;
  M200.busy=true;M200.at=Date.now();
  Promise.resolve().then(()=>S.db.count('summaries')).then(tot=>{
    if(!(tot>=M200_N)){M200.tot=tot;M200.after=null;M200.f=f;return;}
    return S.db.count('summaries',[['f','>',f]]).then(after=>{M200.tot=tot;M200.after=after;M200.f=f;});
  }).catch(()=>{}).then(()=>{M200.busy=false;});
}
/* the regalia's unlocks (the map colour and the shield are not unlocks: ctgMcOk and czShGot read n.m200 themselves) */
const M200_U=['p-ducenti','tn-plat','c-milestone','e-milestone','f-platinum','s-platinum','t-ducenti'];
Object.assign(UNLOCKS,{'p-ducenti':{k:'pattern',n:'Ducenti',src:'m200'},'tn-plat':{k:'tinct',n:'Platinum',src:'m200'},
  'c-milestone':{k:'charge',n:'Milestone',src:'m200'},'e-milestone':{k:'emblem',n:'Milestone',src:'m200'},'f-platinum':{k:'frame',n:'Platinum',src:'m200'},
  's-platinum':{k:'stamp',n:'Platinum seal',src:'m200'},'t-ducenti':{k:'title',n:'of the Two Hundred',src:'m200'}});
EMBLEMS['e-milestone']='Milestone';if(!CZ_EMBS.includes('e-milestone'))CZ_EMBS.push('e-milestone');CZ_CHB.milestone='a Roman milestone';
UNLOCK_SOURCES.push({earned:n=>m200Got(n)?M200_U.slice():[],
  how:id=>M200_U.includes(id)?'A gift to the nations that were here when Edictum reached 200 nations.':null});
/* the Ducenti card pattern: a medal with a beaded rim round a Roman CC (two hundred) on the right, beside two hundred dots */
function m200PatBody(seed){
  const q=v=>(+v).toFixed(1),r=rng(seed||11),cx=835,cy=160;
  let o=`<circle cx="${cx}" cy="${cy}" r="124"/><circle cx="${cx}" cy="${cy}" r="98"/><circle cx="${cx}" cy="${cy}" r="92" stroke-opacity=".6"/>`;
  for(let i=0;i<60;i++){const a=i*Math.PI/30;o+=`<circle cx="${q(cx+111*Math.cos(a))}" cy="${q(cy+111*Math.sin(a))}" r="3.4"/>`;}
  /* CC: two Roman Cs with serifs, side by side */
  const Ro=34,Ri=25,A=0.72,ca=Math.cos(A),sa=Math.sin(A);
  for(const dx of [-33,30]){const x0=cx+dx,P=(rr,a)=>q(x0+rr*Math.cos(a))+','+q(cy+rr*Math.sin(a)),xo=x0+Ro*ca,xi=x0+Ri*ca;
    o+=`<path d="M${P(Ro,-A)}A${Ro},${Ro} 0 1 0 ${P(Ro,A)}L${P(Ri,A)}A${Ri},${Ri} 0 1 1 ${P(Ri,-A)}Z" stroke-width="1.4"/>`;
    for(const sg of [-1,1])o+=`<path d="M${q(xo)},${q(cy+sg*(Ro*sa+6))}V${q(cy+sg*Ri*sa)}H${q(xi)}" stroke-width="1.4"/>`;}
  /* two hundred dots, twenty by ten */
  for(let i=0;i<10;i++)for(let j=0;j<20;j++)o+=`<circle cx="${430+j*13}" cy="${101.5+i*13}" r="2" fill="currentColor" stroke="none"/>`;
  /* and small four-pointed stars further off */
  for(let i=0;i<14;i++){const x=30+r()*360,y=24+r()*272,s=3+r()*5;
    o+=`<path d="M${q(x)},${q(y-s)}L${q(x+s*.25)},${q(y-s*.25)}L${q(x+s)},${q(y)}L${q(x+s*.25)},${q(y+s*.25)}L${q(x)},${q(y+s)}L${q(x-s*.25)},${q(y+s*.25)}L${q(x-s)},${q(y)}L${q(x-s*.25)},${q(y-s*.25)}Z" fill="currentColor" fill-opacity=".5"/>`;}
  return o;
}
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-ducenti')return f.apply(this,arguments);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${m200PatBody(seed)}</g></svg>`;
})(czPatSVG);
/* the Milestone: a Roman milestone, a round column with a domed top on a plinth and a square base, CC cut into it */
czCharge=(f=>function(k,c,d,flat){
  if(k!=='milestone')return f.apply(this,arguments);
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return czSil([['M37,76V27C37,18.5 42.5,13 50,13C57.5,13 63,18.5 63,27V76Z',0],['M33,74H67V82H33Z',0],['M27,81H73V92H27Z',0]],c,d,flat)
    +L('M37,27H63',1.2)+L('M48.5,36.3A5.5,5.5 0 1 0 48.5,44.7M60,36.3A5.5,5.5 0 1 0 60,44.7',1.9)+L('M42,54H58M43,60H57M42,66H58',1.2)+L('M33,82H67',1);
})(czCharge);
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-milestone')return f.apply(this,arguments);const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge('milestone',col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);
/* the Platinum frame: brushed platinum with a beaded rule, and a plaque with CC under the flag */
CZ_FR['f-platinum']=[18,18,264,34];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-platinum')return f.apply(this,arguments);
  const q=v=>(+v).toFixed(2),Rr=(x,y,w,h,sw,a)=>`<rect x="${x}" y="${y}" width="${q(w)}" height="${q(h)}" fill="none" stroke-width="${sw}"${a}/>`,py=H-21;
  let bd='';for(const [x,y] of czPerim(9,9,282,H-18,Math.round((282+H-18)*2/9)))bd+=`<circle cx="${q(x)}" cy="${q(y)}" r="1.9" fill="#f7fafc" stroke="#6d7782" stroke-width=".5"/>`;
  return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b96a1"/><stop offset=".18" stop-color="#eef2f5"/><stop offset=".4" stop-color="#a9b4be"/><stop offset=".58" stop-color="#f7f9fb"/><stop offset=".8" stop-color="#97a2ad"/><stop offset="1" stop-color="#dfe5ea"/></linearGradient></defs><rect width="300" height="${q(H)}" fill="url(#${id})"/>`
    +Rr(1,1,298,H-2,1.2,' stroke="#ffffff" stroke-opacity=".75"')+Rr(3.5,3.5,293,H-7,.7,' stroke="#5d6874" stroke-opacity=".6"')+Rr(16.5,16.5,267,179,1.4,' stroke="#4f5a66" stroke-opacity=".8"')+bd
    +`<rect x="124" y="${q(py-8)}" width="52" height="16" rx="3" fill="#eef2f5" stroke="#4f5a66" stroke-width=".9"/><text x="150" y="${q(py+4.3)}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="12" letter-spacing="3" fill="#3e4853">CC</text>`,''];
})(czFrameArt);
/* the Platinum seal: a platinum medal, beaded, the nation's name round a Roman CC */
czStampArt=(f=>function(s,n){
  if(s!=='s-platinum')return f.apply(this,arguments);
  const id='czs'+(++czSeq),nm=String((n&&n.name)||''),ring=('One of the two hundred · '+theName(n||{pretitle:'Republic',name:nm})+' · ').toUpperCase(),fs=Math.max(4.2,Math.min(7,250/(ring.length*.74))).toFixed(2);
  let bd='';for(let i=0;i<48;i++){const a=i*Math.PI/24;bd+=`<circle cx="${(60+51*Math.cos(a)).toFixed(2)}" cy="${(60+51*Math.sin(a)).toFixed(2)}" r="1.6" fill="#f4f7fa" stroke="#6d7782" stroke-width=".4"/>`;}
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="${id}" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#cdd5dd"/><stop offset="1" stop-color="#7c8894"/></radialGradient><path id="${id}p" d="M60,60m-41,0a41,41 0 1,1 82,0a41,41 0 1,1 -82,0"/></defs>
<circle cx="60" cy="60" r="57" fill="url(#${id})" stroke="#5b6672" stroke-width="1.2"/>${bd}<circle cx="60" cy="60" r="34" fill="none" stroke="#5b6672" stroke-width=".9"/>
<text class="cz-st-ring" font-size="${fs}" fill="#3f4954"><textPath href="#${id}p">${esc(ring)}</textPath></text><text x="60" y="70" text-anchor="middle" class="cz-st-roman" font-size="27" fill="#36404a" letter-spacing="1">CC</text><path d="${czEll(42,30,15,6.5,-32)}" fill="#fff" fill-opacity=".3"/></svg>`;
})(czStampArt);
/* the pop-up */
function m200Close(){const o=document.getElementById('m200');if(o)o.remove();}
function m200Say(){
  const b=m200Bits(S.nation),say=document.getElementById('m200-say'),ok=document.getElementById('m200-ok'),go=document.getElementById('m200-go'),lt=document.getElementById('m200-later'),ach=document.getElementById('m200-ach');
  if(say)say.textContent=b===3?'Both gifts are yours.':b?'One more box to open.':'Click a box to open it.';
  if(ok)ok.hidden=b!==3;if(go)go.hidden=!(b&2);if(lt)lt.hidden=b===3;
  if(ach){ach.classList.toggle('got',b>0);const w=ach.querySelector('small');if(w)w.textContent=b?'Platinum achievement, earned':'Platinum achievement, earned with the first box you open';}
}
function m200Show(){
  if(document.getElementById('m200'))return;const n=S.nation,b=m200Bits(n);
  const a=cz(n).a||czDefaultArms(n),seed=hash(String(n.seed||n.name||'m200'));
  const box=k=>`<button type="button" class="m50-box m200-b${k}" id="m200-box${k}" aria-label="Open the ${k===1?'first':'second'} gift: ${k===1?'supplies':'Platinum regalia'}"><span class="m50-body"></span><span class="m50-lid"></span><span class="m50-rib"></span><span class="m50-bow"></span></button>`;
  const li=(pic,nm,what)=>`<li><span class="m200-pic" aria-hidden="true">${pic}</span><span><b>${nm}</b><small>${what}</small></span></li>`;
  let fl='';try{fl=czFramed('f-platinum',flagSVG(n.flag,''));}catch(e){}
  const reg=[
    li(`<span class="cz-pt m200-pt">${czPatSVG('p-ducenti',seed,1)}</span>`,'Ducenti','Card pattern'),
    li(`<span class="hexchip m200-mc" style="--hx:${M200_MC}"></span>`,esc(M200_MCN),'Map colour'),
    li(czArmsSVG({...a,s:'twin',c:''}),'Twin arches','Shield for your arms'),
    li(czTnSw('plat'),'Platinum','Tincture for your arms'),
    li(`<svg class="m200-ch" viewBox="0 0 100 100">${czCharge('milestone',CZ_TINCT.plat[1],'#151515')}</svg>`,'Milestone','Charge for your arms and emblem for your flag'),
    li(`<span class="m200-fr">${fl}</span>`,'Platinum','Frame for your flag'),
    li(`<span class="m200-st">${czStampArt('s-platinum',n)}</span>`,'Platinum seal','Stamp on enacted decisions'),
    li('<span class="m200-ep">CC</span>','of the Two Hundred',`Epithet: ${esc(n.name)} of the Two Hundred`)].join('');
  const o=document.createElement('div');o.id='m200';o.className='m50-bg m100-bg';
  o.innerHTML=`<div class="m50 m100 m200" role="dialog" aria-modal="true" aria-labelledby="m200-h" aria-describedby="m200-d"><p class="eyebrow">All regions · once only</p>
  <h2 class="h2" id="m200-h">200 nations milestone reached!</h2><p id="m200-d">Edictum has 200 nations, and ${esc(n.name)} is one of them. Two gifts to celebrate: open both.</p>
  <div class="m100-boxes">
    <div class="m100-gift${b&1?' open':''}" id="m200-g1">${box(1)}<p class="m100-n">Supplies</p>
      <div class="m100-got"><p class="m100-big"><b>+${M200_N}</b> of every material</p><ul class="m100-list">${RES.map(r=>`<li>${resIco(r)}<span>+${M200_N} ${esc(resName(r))}</span></li>`).join('')}</ul></div></div>
    <div class="m100-gift${b&2?' open':''}" id="m200-g2">${box(2)}<p class="m100-n">Platinum regalia</p><p class="m200-sub">8 new things for Customise</p>
      <div class="m100-got"><ul class="m100-list m100-reg m200-reg">${reg}</ul></div></div>
  </div>
  <p class="m200-ach${b?' got':''}" id="m200-ach">${achMedal('p')}<span><b>I Was Here at 200</b><small></small></span></p>
  <p class="hint m100-say" id="m200-say" aria-live="polite"></p>
  <div class="m100-foot"><button type="button" class="btn" id="m200-ok" hidden>Collect</button><button type="button" class="linkish small" id="m200-go" hidden>Try the regalia on in Customise</button></div>
  <button type="button" class="linkish small m50-later" id="m200-later">Later</button></div>`;
  document.body.appendChild(o);m200Say();
  const first=document.querySelector('#m200 .m100-gift:not(.open) .m50-box')||document.getElementById('m200-ok');if(first)first.focus();
}
function m200Open(k){
  const n=S.nation,b=m200Bits(n);if(!m200Due(n)||(b&k))return;
  const m=clone(n),now=Date.now();
  if(k===1){const st=stockNow(m,now);for(const r of RES)st[r]=num0(st[r])+M200_N;m.m200=b|1;xsMark(m,st,now);m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;}
  else m.m200=b|2;
  commit(m);
  const g=document.getElementById('m200-g'+k);if(!g)return;g.classList.add('open');m200Say();
  const box=g.querySelector('.m50-box'),fr=document.querySelector('#m200 .m50');
  if(box&&fr){const x=box.offsetLeft+box.offsetWidth/2,y=box.offsetTop+box.offsetHeight/2;
    for(let i=0;i<24;i++){const c=document.createElement('i');c.className='m50-cf';c.style.cssText=`left:${x}px;top:${y}px;--x:${Math.round(Math.random()*260-130)}px;--y:${Math.round(-70-Math.random()*160)}px;--r:${Math.round(Math.random()*720)}deg;background:${(k===1?['#E2B13C','#2F4E7F','#23804A','#C0282D','#8A5F36']:['#F2F5F8','#AAB5C0','#7D8996','#3B4A8C','#E2B13C'])[i%5]}`;fr.appendChild(c);}}
  setTimeout(()=>{const nx=document.querySelector('#m200 .m100-gift:not(.open) .m50-box')||document.getElementById('m200-ok');if(nx&&!nx.hidden)nx.focus();},700);
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#m200-box1,#m200-box2,#m200-ok,#m200-go,#m200-later');if(!t)return;
  if(t.id==='m200-box1'||t.id==='m200-box2'){m200Open(t.id==='m200-box1'?1:2);return;}
  if(t.id==='m200-later')M200.later=true;
  m200Close();if(t.id==='m200-go')go('customise');else quietRender();});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!document.getElementById('m200'))return;if(m200Bits(S.nation)!==3)M200.later=true;m200Close();quietRender();});
/* after the 50-player and 100-nation gifts and any other open dialog */
setInterval(()=>{try{const n=S.nation;
  if(M200.later||!n||n.npc||navigator.webdriver&&!window.EDICTUM_M200||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.mode==='readonly'||S.moving||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length))return;
  m200Count();
  if(!m200Due(n)||document.getElementById('m200')||document.getElementById('m100')||m50Due(n)&&!m50Later||m100Due(n)&&!M100.later||m100Busy())return;
  m200Show();}catch(e){}},2000);

/* ───────── 300-nation gift ─────────
   The 200-nation gift again, for the first three hundred: a pop-up with two boxes, each opened with a click. The
   first holds M300_N (300) of every material (RES, above the storage limit, see xsMax), the second the Tercentenary
   regalia, three things for Customise that cannot be had any other way: the Trecenti card pattern (p-trecenti), the
   Triple arches shield (CZ_SH_GIFT) and the Porphyry map colour (M300_MC, ctgMcOk). The first box opened also earns
   the prismatic achievement I Was Here at 300 (odd-here300). n.m300 keeps the boxes opened as bits (m300Bits:
   1 supplies, 2 regalia); closed with a box still shut, it comes back on the next visit.
   Counted like the gifts before it (all nations, and those founded after this one), on its own: again every
   M300_EVERY until the total reaches 300, then once a visit. It waits for the three pop-ups before it. */
const M300_EVERY=10*60e3;
const M300={tot:null,after:null,f:0,at:0,busy:false,later:false};
NORM_HOOKS.push((n,d)=>{const v=d&&Number.isInteger(d.m300)?d.m300&3:0;if(v)n.m300=v;else delete n.m300;});
/* one of the first three hundred: settled once a box is open, else by this visit's counts for this nation */
function m300In(n){
  if(m300Bits(n))return true;
  return M300.f>0&&M300.f===Math.floor(+n.founded||0)&&M300.tot!=null&&M300.tot>=M300_N&&M300.after!=null&&M300.tot-M300.after<=M300_N;
}
const m300Due=n=>!!n&&!n.npc&&!!n.name&&+n.founded>0&&m300Bits(n)!==3&&m300In(n);
function m300Count(){
  const n=S.nation,f=Math.floor(+(n&&n.founded)||0);
  if(!(f>0)||m300Bits(n)||M300.busy||S.mode!=='world'||!S.db||typeof S.db.count!=='function')return;
  if(M300.f===f&&(M300.after!=null||Date.now()-M300.at<M300_EVERY))return;
  M300.busy=true;M300.at=Date.now();
  Promise.resolve().then(()=>S.db.count('summaries')).then(tot=>{
    if(!(tot>=M300_N)){M300.tot=tot;M300.after=null;M300.f=f;return;}
    return S.db.count('summaries',[['f','>',f]]).then(after=>{M300.tot=tot;M300.after=after;M300.f=f;});
  }).catch(()=>{}).then(()=>{M300.busy=false;});
}
/* the regalia's one unlock (the map colour and the shield are not unlocks: ctgMcOk and czShGot read n.m300 themselves) */
const M300_U=['p-trecenti'];
UNLOCKS['p-trecenti']={k:'pattern',n:'Trecenti',src:'m300'};
UNLOCK_SOURCES.push({earned:n=>m300Got(n)?M300_U.slice():[],
  how:id=>M300_U.includes(id)?'A gift to the nations that were here when Edictum reached 300 nations.':null});
/* the Trecenti card pattern: a rayed medal round a Roman CCC (three hundred) on the right, beside three hundred dots */
function m300PatBody(seed){
  const q=v=>(+v).toFixed(1),r=rng(seed||13),cx=835,cy=160;
  let o=`<circle cx="${cx}" cy="${cy}" r="128"/><circle cx="${cx}" cy="${cy}" r="88"/><circle cx="${cx}" cy="${cy}" r="82" stroke-opacity=".6"/>`;
  /* thirty rays between the rim and the inner ring, every other one heavier */
  for(let i=0;i<30;i++){const a=i*Math.PI/15,c=Math.cos(a),s=Math.sin(a);
    o+=`<path d="M${q(cx+92*c)},${q(cy+92*s)}L${q(cx+124*c)},${q(cy+124*s)}" stroke-width="${i%2?1:2}"/>`;}
  /* CCC: three Roman Cs with serifs, side by side */
  const Ro=27,Ri=19.5,A=0.72,ca=Math.cos(A),sa=Math.sin(A);
  for(const dx of [-47,0,47]){const x0=cx+dx,P=(rr,a)=>q(x0+rr*Math.cos(a))+','+q(cy+rr*Math.sin(a)),xo=x0+Ro*ca,xi=x0+Ri*ca;
    o+=`<path d="M${P(Ro,-A)}A${Ro},${Ro} 0 1 0 ${P(Ro,A)}L${P(Ri,A)}A${Ri},${Ri} 0 1 1 ${P(Ri,-A)}Z" stroke-width="1.4"/>`;
    for(const sg of [-1,1])o+=`<path d="M${q(xo)},${q(cy+sg*(Ro*sa+5))}V${q(cy+sg*Ri*sa)}H${q(xi)}" stroke-width="1.4"/>`;}
  /* three hundred dots, twenty-five by twelve */
  for(let i=0;i<12;i++)for(let j=0;j<25;j++)o+=`<circle cx="${405+j*11}" cy="${99.5+i*11}" r="1.9" fill="currentColor" stroke="none"/>`;
  /* and small four-pointed stars further off */
  for(let i=0;i<14;i++){const x=26+r()*330,y=24+r()*272,s=3+r()*5;
    o+=`<path d="M${q(x)},${q(y-s)}L${q(x+s*.25)},${q(y-s*.25)}L${q(x+s)},${q(y)}L${q(x+s*.25)},${q(y+s*.25)}L${q(x)},${q(y+s)}L${q(x-s*.25)},${q(y+s*.25)}L${q(x-s)},${q(y)}L${q(x-s*.25)},${q(y-s*.25)}Z" fill="currentColor" fill-opacity=".5"/>`;}
  return o;
}
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-trecenti')return f.apply(this,arguments);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${m300PatBody(seed)}</g></svg>`;
})(czPatSVG);
/* the pop-up */
function m300Close(){const o=document.getElementById('m300');if(o)o.remove();}
function m300Say(){
  const b=m300Bits(S.nation),say=document.getElementById('m300-say'),ok=document.getElementById('m300-ok'),go=document.getElementById('m300-go'),lt=document.getElementById('m300-later'),ach=document.getElementById('m300-ach');
  if(say)say.textContent=b===3?'Both gifts are yours.':b?'One more box to open.':'Click a box to open it.';
  if(ok)ok.hidden=b!==3;if(go)go.hidden=!(b&2);if(lt)lt.hidden=b===3;
  if(ach){ach.classList.toggle('got',b>0);const w=ach.querySelector('small');if(w)w.textContent=b?'Prismatic achievement, earned':'Prismatic achievement, earned with the first box you open';}
}
function m300Show(){
  if(document.getElementById('m300'))return;const n=S.nation,b=m300Bits(n);
  const a=cz(n).a||czDefaultArms(n),seed=hash(String(n.seed||n.name||'m300'));
  const box=k=>`<button type="button" class="m50-box m300-b${k}" id="m300-box${k}" aria-label="Open the ${k===1?'first':'second'} gift: ${k===1?'supplies':'Tercentenary regalia'}"><span class="m50-body"></span><span class="m50-lid"></span><span class="m50-rib"></span><span class="m50-bow"></span></button>`;
  const li=(pic,nm,what)=>`<li><span class="m200-pic" aria-hidden="true">${pic}</span><span><b>${nm}</b><small>${what}</small></span></li>`;
  const reg=[
    li(`<span class="cz-pt m200-pt">${czPatSVG('p-trecenti',seed,1)}</span>`,'Trecenti','Card pattern'),
    li(czArmsSVG({...a,s:'triarch',c:''}),'Triple arches','Shield for your arms'),
    li(`<span class="hexchip m200-mc" style="--hx:${M300_MC}"></span>`,esc(M300_MCN),'Map colour')].join('');
  const o=document.createElement('div');o.id='m300';o.className='m50-bg m100-bg';
  o.innerHTML=`<div class="m50 m100 m200 m300" role="dialog" aria-modal="true" aria-labelledby="m300-h" aria-describedby="m300-d"><p class="eyebrow">All regions · once only</p>
  <h2 class="h2" id="m300-h">300 nations milestone reached!</h2><p id="m300-d">Edictum has 300 nations, and ${esc(n.name)} is one of them. Two gifts to celebrate: open both.</p>
  <div class="m100-boxes">
    <div class="m100-gift${b&1?' open':''}" id="m300-g1">${box(1)}<p class="m100-n">Supplies</p>
      <div class="m100-got"><p class="m100-big"><b>+${M300_N}</b> of every material</p><ul class="m100-list">${RES.map(r=>`<li>${resIco(r)}<span>+${M300_N} ${esc(resName(r))}</span></li>`).join('')}</ul></div></div>
    <div class="m100-gift${b&2?' open':''}" id="m300-g2">${box(2)}<p class="m100-n">Tercentenary regalia</p><p class="m200-sub">3 new things for Customise</p>
      <div class="m100-got"><ul class="m100-list m100-reg m200-reg">${reg}</ul></div></div>
  </div>
  <p class="m200-ach m300-ach${b?' got':''}" id="m300-ach">${achMedal('x')}<span><b>I Was Here at 300</b><small></small></span></p>
  <p class="hint m100-say" id="m300-say" aria-live="polite"></p>
  <div class="m100-foot"><button type="button" class="btn" id="m300-ok" hidden>Collect</button><button type="button" class="linkish small" id="m300-go" hidden>Try the regalia on in Customise</button></div>
  <button type="button" class="linkish small m50-later" id="m300-later">Later</button></div>`;
  document.body.appendChild(o);m300Say();
  const first=document.querySelector('#m300 .m100-gift:not(.open) .m50-box')||document.getElementById('m300-ok');if(first)first.focus();
}
function m300Open(k){
  const n=S.nation,b=m300Bits(n);if(!m300Due(n)||(b&k))return;
  const m=clone(n),now=Date.now();
  if(k===1){const st=stockNow(m,now);for(const r of RES)st[r]=num0(st[r])+M300_N;m.m300=b|1;xsMark(m,st,now);m.stock=roundStock(st);m.stockAt=now;m._stockSet=true;}
  else m.m300=b|2;
  commit(m);
  const g=document.getElementById('m300-g'+k);if(!g)return;g.classList.add('open');m300Say();
  const box=g.querySelector('.m50-box'),fr=document.querySelector('#m300 .m50');
  if(box&&fr){const x=box.offsetLeft+box.offsetWidth/2,y=box.offsetTop+box.offsetHeight/2;
    for(let i=0;i<24;i++){const c=document.createElement('i');c.className='m50-cf';c.style.cssText=`left:${x}px;top:${y}px;--x:${Math.round(Math.random()*260-130)}px;--y:${Math.round(-70-Math.random()*160)}px;--r:${Math.round(Math.random()*720)}deg;background:${(k===1?['#E2B13C','#5C3D26','#23804A','#C0282D','#8A5F36']:['#6E2639','#D9A24A','#A8537A','#F2E4EA','#4E1B2A'])[i%5]}`;fr.appendChild(c);}}
  setTimeout(()=>{const nx=document.querySelector('#m300 .m100-gift:not(.open) .m50-box')||document.getElementById('m300-ok');if(nx&&!nx.hidden)nx.focus();},700);
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#m300-box1,#m300-box2,#m300-ok,#m300-go,#m300-later');if(!t)return;
  if(t.id==='m300-box1'||t.id==='m300-box2'){m300Open(t.id==='m300-box1'?1:2);return;}
  if(t.id==='m300-later')M300.later=true;
  m300Close();if(t.id==='m300-go')go('customise');else quietRender();});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!document.getElementById('m300'))return;if(m300Bits(S.nation)!==3)M300.later=true;m300Close();quietRender();});
/* after the 50-player, 100-nation and 200-nation gifts and any other open dialog */
setInterval(()=>{try{const n=S.nation;
  if(M300.later||!n||n.npc||navigator.webdriver&&!window.EDICTUM_M300||document.hidden||admHere()||OBS||PV||tabPassive||regBlocked()||S.mode==='readonly'||S.moving||S.db&&!RCTRL.ready||!(n.cities&&n.cities.length))return;
  m300Count();
  if(!m300Due(n)||document.getElementById('m300')||document.getElementById('m200')||document.getElementById('m100')||m50Due(n)&&!m50Later||m100Due(n)&&!M100.later||m200Due(n)&&!M200.later||m100Busy())return;
  m300Show();}catch(e){}},2000);


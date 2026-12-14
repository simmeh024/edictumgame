/* ── the numbers ── */
const MC_N=14,MC_IDS=Array.from({length:MC_N},(x,k)=>'mc-'+(k+1)),MC_AT=40/* MC_GATE[0] */,MC_ODDS=8,MC_GUAR=12;
const MC_TITLES=['A Letter in the Wrong Tray','First Light','Something Came Back','The Missing Eleven Minutes','The Far Side, Before Lunch','The Ice in the Dark','The Rover Has Stopped','A Light on the Moon','Fly Me to the Moon','The Weight of a Front Door','The Estimate, Revised Again','The Last Cargo Manifest','You May Land','The First Night'];
/* the facts a letter can remember ('-' in a condition: not yet set); tr, Okafor's trust, runs from -3 to 3 */
const MC_FACTS={p3:['wide','sharp'],rl:['dom','partner'],pub:['pub','keep'],ps:['high','low'],rv:['rec','route'],bk:['open','coded','anthem'],
  ch:['elected','appointed','joint','royal','civil','warrant','frontier','civilian','dual','concession','public','tender','protect','sample','tithe','vote','central','lot','foreign','local','match','shared','rates','raffle'],
  hb:['big','power','kit'],est:['ok','trim','delay'],man:['sci','home','spare'],lz:['pref','backup','dawn'],fn:['anthem','speech','quiet'],lamp:['yes','no'],cl:['chalk','room']};
/* the laws a letter notices, checked when it arrives */
const MC_POL=['space','moonBase','censorship','surveillance','noElections','directDemocracy','freeUniversity','lobbying','federalism','spaceTreaty'];
/* the city buildings the story counts, and the missions in the order the programme flies them */
const MC_BLD=['mctrl','dsts','robo','crewc','observ','spaceport'];
const MC_TEAMS={
  sci:{n:'Science & Survey',s:'Borrows university telescope time, then directs orbital scans and finds candidate landing sites.',cost:{timber:30,goods:50}},
  flt:{n:'Flight Operations',s:'Launches a small camera test, then flies the relay, the cargo landing and the crew.',cost:{oil:20,goods:50}},
  eng:{n:'Engineering & Logistics',s:'Restores an old tracking station for observing time, then builds rovers, power units and habitats.',cost:{iron:25,goods:50}}};
const MC_TEAM_KEYS=['sci','flt','eng'];
/* tm the team; h hours (hp: with a partner); need: 'b:building' or 'm:mission'; wait: the building that must stand before
   the result can be received; img: earns the first image; rv: what completing it lights on the chart */
const MC_MS={
  scope:{tm:'sci',n:'Borrowed telescope time',d:'Two nights on the university’s old refractor, between the astronomy society and a wedding photographer.',h:0.5,cost:{goods:15},img:1,rv:'a narrow crescent of the near side'},
  cam:{tm:'flt',n:'A small camera test',d:'A camera, a sounding rocket and a parachute that has been folded very carefully three times.',h:0.75,cost:{oil:10,goods:15},img:1,rv:'a narrow crescent and a thin strip along the equator'},
  trk:{tm:'eng',n:'Restore the old tracking station',d:'A dish nobody has pointed anywhere since the weather service moved out, repaired in exchange for observing time.',h:0.6,cost:{timber:20,iron:10},img:1,rv:'a narrow crescent of the near side'},
  orb:{tm:'flt',n:'The first orbital pass',d:'A camera in orbit around the Moon, flown from Mission Control.',h:3,cost:{oil:30,goods:40},need:['b:mctrl','m:cam','l:2'],rv:'most of the near side'},
  relay:{tm:'flt',n:'A relay behind the Moon',d:'A relay satellite parked where it can see the far side and home at once.',h:10,hp:6,cost:{iron:75,oil:40,goods:60},cp:{goods:80},need:['m:orb','l:3'],wait:'dsts',rv:'a belt round the far side'},
  polar:{tm:'sci',n:'The polar survey',d:'Orbital scans of both poles, read at the tracking station, looking for ice in the dark.',h:6,cost:{oil:30,goods:60},need:['b:dsts','m:relay'],rv:'the polar regions and three candidate landing sites'},
  rover:{tm:'eng',n:'A rover on the surface',d:'A rover built in the lab, landed beside the preferred site to look at the ground up close.',h:12,cost:{iron:125,oil:50,goods:100},need:['b:robo','m:polar'],rv:'the hazards and a usable approach at the preferred site'},
  cargo:{tm:'flt',n:'An uncrewed cargo landing',d:'Supplies set down from the Space Port, with a powered beacon on top.',h:18,cost:{iron:200,oil:150,goods:200},need:['b:spaceport','m:rover'],rv:'the ground around the beacon'},
  hab:{tm:'eng',n:'The first habitat test',d:'A full-size habitat, lived in for a week on the training ground of the Crew and Habitat Centre.',h:24,cost:{iron:250,oil:100,goods:250},need:['b:crewc','m:cargo'],rv:'the cargo approach and a backup landing zone'},
  plan:{tm:'sci',n:'Crew and cargo planning',d:'Who goes, what goes with them, and where it is all put down.',h:24,cost:{food:200,goods:200},need:['b:crewc','m:hab'],rv:''},
  prep:{tm:'flt',n:'Launch preparation',d:'Every plan checked by everybody who has to sign it, and then once more.',h:72,cost:{food:300,oil:200,goods:300},need:['m:plan'],rv:''}};
const MC_CHAIN=Object.keys(MC_MS);
const MC_SCAN={tm:'sci',n:'A sector survey',h:2,cost:{oil:10,goods:25},need:['b:dsts']};
/* the chart: MC_SX × MC_SY sectors of 40 × 40 tiles over the Moon (640 × 400); 0 uncharted, 1 seen from orbit, 2 charted */
const MC_SX=16,MC_SY=10,MC_SEC=MC_SX*MC_SY,MC_ST=40;
const MC_CRES=[[10,1],[11,2],[11,3],[11,4],[11,5],[11,6],[11,7],[10,8]].map(([i,j])=>j*MC_SX+i);
const mcSecName=s=>'Sector '+String.fromCharCode(65+Math.floor(s/MC_SX))+(s%MC_SX+1);
/* ── more ways to chart the Moon (2026-11-20). Repeatable surveys are keyed by kind and place in n.mc.ms, and a day after
   they finish they fold into n.mc.sv (the charted sectors as a bitmask, 40 hex digits), so the record stays small and all
   160 sectors can be charted: sc<s> one sector; wf<s> a 2×2 block of the near side, seen from an Observatory (s its top-left
   sector); os<x> a mapping orbiter's strip, half a meridian (x 0–15 the northern halves, 16–31 the southern); tv<s><n|e|s|w>
   a rover traverse, three sectors on from a charted one. One-off campaigns (MC_XS) chart the far side's belt and the dark
   rows at the poles. The second dish (dh {s,d}) gives single-sector surveys a lane of their own at the tracking station
   (v 'dish': no team, no mission slot), a queue of up to MC_QUEUE run back to back. A charted sector may hold a find
   (mcFindAt, from the seed); fc marks the finds brought home, as a bitmask like sv. */
const MC_NEAR=[4,11],MC_QUEUE=5,MC_FOLD=DAY;
const MC_SV={sc:MC_SCAN,
  wf:{tm:'sci',n:'A wide-field survey',d:'The Observatory’s widest lens on four sectors of the near side at once. Telescopes at home cannot see the far side.',h:6,cost:{timber:20,oil:20,goods:70},need:['b:dsts','b:observ']},
  os:{tm:'flt',n:'A mapping orbiter',d:'A small orbiter in a polar orbit, photographing half a meridian from the pole to the equator.',h:14,cost:{iron:50,oil:60,goods:80},need:['b:dsts','m:relay']},
  tv:{tm:'eng',n:'A rover traverse',d:'The rover drives on from a sector you have charted, three sectors in one direction.',h:10,cost:{iron:60,oil:30,goods:50},need:['b:robo','m:rover']}};
const MC_XS={
  fs1:{tm:'flt',n:'Far-side campaign I: beyond the eastern limb',sn:'the first far-side campaign',d:'A camera on the relay’s orbit, turned to the ground just past the eastern edge of the near side.',h:20,cost:{iron:100,oil:100,goods:150},need:['b:dsts','m:relay'],cols:[12,13]},
  fs2:{tm:'flt',n:'Far-side campaign II: the eastern far side',sn:'the second far-side campaign',d:'A long pass over the eastern far side, read at the tracking station through the relay.',h:24,cost:{iron:120,oil:120,goods:180},need:['m:fs1'],cols:[14,15]},
  fs3:{tm:'flt',n:'Far-side campaign III: the western far side',sn:'the third far-side campaign',d:'The part of the Moon furthest from anybody’s window, at last.',h:24,cost:{iron:120,oil:120,goods:180},need:['m:fs2'],cols:[0,1]},
  fs4:{tm:'flt',n:'Far-side campaign IV: beyond the western limb',sn:'the fourth far-side campaign',d:'The last strip of the far side, just past the western edge, where the near side begins again.',h:28,cost:{iron:140,oil:140,goods:200},need:['m:fs3'],cols:[2,3]},
  pn1:{tm:'sci',n:'The polar night survey: north',sn:'the northern polar night survey',d:'Radar over the northern polar row, where some crater floors have not seen the Sun in two billion years.',h:16,cost:{food:50,oil:70,goods:120},need:['b:dsts','m:polar'],row:0},
  pn2:{tm:'sci',n:'The polar night survey: south',sn:'the southern polar night survey',d:'The same radar over the southern polar row, where most of the ice is.',h:16,cost:{food:50,oil:70,goods:120},need:['m:pn1'],row:MC_SY-1}};
const MC_XS_KEYS=Object.keys(MC_XS);
/* the sectors a repeatable survey charts, from its key ([] when the key is not one) */
function mcRepSecs(k){
  const m=/^(sc|wf|os|tv)(\d{1,3})([nesw]?)$/.exec(k);if(!m)return [];const K=m[1],v=+m[2],d=m[3];
  if(K==='sc')return !d&&v<MC_SEC?[v]:[];
  const i=v%MC_SX,j=Math.floor(v/MC_SX);
  if(K==='wf')return !d&&v<MC_SEC&&i>=MC_NEAR[0]&&i<MC_NEAR[1]&&j<MC_SY-1?[v,v+1,v+MC_SX,v+MC_SX+1]:[];
  if(K==='os'){if(d||v>=MC_SX*2)return [];const c=v%MC_SX,r0=v>=MC_SX?MC_SY/2:0;return Array.from({length:MC_SY/2},(x,r)=>(r0+r)*MC_SX+c);}
  if(!d||v>=MC_SEC)return [];const [di,dj]={n:[0,-1],e:[1,0],s:[0,1],w:[-1,0]}[d],out=[];
  for(let q=1;q<=3;q++){const a=i+di*q,b=j+dj*q;if(a<0||a>=MC_SX||b<0||b>=MC_SY)break;out.push(b*MC_SX+a);}
  return out;
}
const mcRepKind=k=>{const m=/^(sc|wf|os|tv)\d/.exec(k);return m&&mcRepSecs(k).length?m[1]:'';};
/* a mission's definition: the story's chain, a campaign, or a repeatable survey */
const mcDef=k=>MC_MS[k]||MC_XS[k]||MC_SV[mcRepKind(k)]||null;
/* for the chart's buttons: the wide-field block that covers a sector ('' on the far side), and the orbiter strip */
const mcWfKey=s=>{const i=s%MC_SX,j=Math.floor(s/MC_SX);if(i<MC_NEAR[0]||i>MC_NEAR[1])return '';return 'wf'+(Math.min(j,MC_SY-2)*MC_SX+Math.min(i,MC_NEAR[1]-1));};
const mcOsKey=s=>'os'+(s%MC_SX+(Math.floor(s/MC_SX)>=MC_SY/2?MC_SX:0));
/* sector bitmasks: 40 hex digits, four sectors each */
const MC_HEX=MC_SEC/4,mcHexOk=h=>typeof h==='string'&&h.length===MC_HEX&&/^[0-9a-f]+$/.test(h);
const mcBitsGet=(h,s)=>mcHexOk(h)&&s>=0&&s<MC_SEC&&!!(parseInt(h[s>>2],16)&(1<<(s&3)));
function mcBitsSet(h,secs){const a=(mcHexOk(h)?h:'0'.repeat(MC_HEX)).split('').map(c=>parseInt(c,16));for(const s of secs)if(s>=0&&s<MC_SEC)a[s>>2]|=1<<(s&3);return a.map(v=>v.toString(16)).join('');}
function mcBitsList(h){const o=[];if(mcHexOk(h))for(let s=0;s<MC_SEC;s++)if(parseInt(h[s>>2],16)&(1<<(s&3)))o.push(s);return o;}
/* finished repeatable surveys fold into the bitmask a day after they finish (on the cloned record of an action) */
function mcFold(w,now){
  if(!w||!w.ms)return w;let secs=[];
  for(const k of Object.keys(w.ms)){const m=w.ms[k];if(mcRepKind(k)&&m.d<=now-MC_FOLD){secs=secs.concat(mcRepSecs(k));delete w.ms[k];}}
  if(secs.length)w.sv=mcBitsSet(w.sv,secs);return w;
}
/* the second dish at the tracking station, and the lane it gives single-sector surveys */
const MC_DISH={n:'A second dish',cost:{timber:100,iron:200,goods:150},h:8};
const mcDish=(n,t)=>{const w=mcOf(n);return !!(w&&w.dh&&w.dh.d<=t);};
function mcLane(n,t){const w=mcOf(n);if(!w)return [];return Object.keys(w.ms).filter(k=>w.ms[k].v==='dish'&&w.ms[k].d>t).map(k=>({k,...w.ms[k]})).sort((a,b)=>a.s-b.s);}
/* finds: about one charted sector in four holds one, from the nation's seed; the poles keep their own kinds */
const MC_FINDS={
  tube:{n:'A lava tube',d:'A collapsed skylight into a lava tube wide enough for a cathedral, and perfectly dry.',g:{iron:15,goods:10}},
  met:{n:'A meteorite field',d:'A scatter of iron meteorites, polished by nothing at all for three billion years.',g:{iron:25}},
  he3:{n:'Helium-rich regolith',d:'Dust that has been soaking up the solar wind since before there were fish.',g:{oil:20}},
  glass:{n:'Orange glass beads',d:'Volcanic glass the colour of marmalade, by the tonne, from a fountain of lava long ago.',g:{goods:20}},
  swirl:{n:'A lunar swirl',d:'A pale curl on the dark plain, where a little magnetic field keeps the solar wind off.',g:{oil:8,goods:12}},
  boulder:{n:'A boulder track',d:'A boulder the size of a house rolled down a hill and left its tracks, plainly, for anyone to read.',g:{iron:10,goods:10}},
  ice:{n:'Ice in a shadowed crater',d:'Frost on a crater floor the Sun has never reached: water for the greenhouses.',g:{food:25}},
  peak:{n:'A peak of eternal light',d:'A summit where the Sun hardly ever sets, the best seat on the Moon for a solar array.',g:{oil:10,goods:15}}};
const MC_FIND_POLE=['peak','ice','ice','met'],MC_FIND_ELSE=['tube','met','he3','glass','swirl','boulder'];
function mcFindAt(n,s){
  const h=hash(String((n&&n.seed)||'')+':mc-find:'+s);if(h%4)return '';
  const j=Math.floor(s/MC_SX),L=j===0||j===MC_SY-1?MC_FIND_POLE:MC_FIND_ELSE;return L[(h>>>4)%L.length];
}
/* the mandate: three spends, each once, and two gains */
const MC_MD={mcStaff:2,mcRelay:3,mcReview:4};
const MC_MD_SAVE=0.5;/* a relay window or a parallel review halves the work */

/* ── the record: bounded, known values only ── */
const mcStr=(v,max)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max):'';
const mcNum=v=>typeof v==='number'&&isFinite(v)&&v>0;
function mcBlank(){return {v:1,a:null,ms:{},c:[],x:{},r:0,rt:0,md:{}};}
function mcOf(n){const w=n&&n.mc;return w&&w.v===1&&Array.isArray(w.c)&&w.ms&&typeof w.ms==='object'?w:null;}
function mcFactsNorm(x){
  const o={};if(!x||typeof x!=='object'||Array.isArray(x))return o;
  for(const k of Object.keys(MC_FACTS))if(MC_FACTS[k].includes(x[k]))o[k]=x[k];
  if(Number.isInteger(x.tr)&&x.tr)o.tr=clamp(x.tr,-3,3);
  return o;
}
/* one resolved letter: o its answer (0 to 2) or -1 filed as failed; f, b the family and bands it arrived under; t when;
   x the ruling as recorded; sn the sponsor named in the first */
function mcRec(r){
  if(!r||typeof r!=='object'||!Number.isInteger(r.o)||r.o<-1||r.o>2)return null;
  const o={o:r.o,f:WS_FAMS.includes(r.f)?r.f:'',b:/^[0-2]{3}$/.test(r.b)?r.b:'',t:mcNum(r.t)?r.t:0,x:mcStr(r.x,240)};
  if(r.sn)o.sn=mcStr(r.sn,80);return o;
}
const mcMsKey=k=>!!(MC_MS[k]||MC_XS[k]||mcRepKind(k));
function mcNorm(raw,n){
  const w=mcBlank();if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.v!==1)return w;
  if(raw.a&&typeof raw.a==='object'){const nm=mcStr(raw.a.nm,40),t=mcNum(raw.a.t)?raw.a.t:0,tm={};
    if(raw.a.tm&&typeof raw.a.tm==='object')for(const k of MC_TEAM_KEYS)if(mcNum(raw.a.tm[k]))tm[k]=raw.a.tm[k];
    const f=MC_TEAM_KEYS.includes(raw.a.f)?raw.a.f:'';
    if(nm&&t&&f&&tm[f])w.a={nm,t,f,tm};}
  if(raw.ms&&typeof raw.ms==='object'&&!Array.isArray(raw.ms))for(const k of Object.keys(raw.ms).slice(0,120)){const m=raw.ms[k];
    if(!mcMsKey(k)||!m||!mcNum(m.s)||!mcNum(m.d)||m.d<m.s||m.d-m.s>40*DAY)continue;
    const o={s:m.s,d:m.d};if(typeof m.v==='string'&&/^[a-z]{1,8}$/.test(m.v))o.v=m.v;if(Number.isInteger(m.g)&&m.g>=0&&m.g<MC_SEC)o.g=m.g;w.ms[k]=o;}
  if(Array.isArray(raw.c))for(const r of raw.c.slice(0,MC_N)){const o=mcRec(r);if(!o)break;w.c.push(o);}
  w.x=mcFactsNorm(raw.x);
  if(Number.isInteger(raw.r)&&raw.r>=0&&raw.r<MC_GUAR)w.r=raw.r;
  if(mcNum(raw.rt))w.rt=raw.rt;
  if(raw.md&&typeof raw.md==='object')for(const k of ['c1','c4','c11','g5','g14'])if(mcNum(raw.md[k]))w.md[k]=raw.md[k];
  if(Number.isInteger(raw.pf)&&raw.pf>=0&&raw.pf<640*400)w.pf=raw.pf;
  if(mcHexOk(raw.sv))w.sv=raw.sv;if(mcHexOk(raw.fc))w.fc=raw.fc;
  if(raw.dh&&mcNum(raw.dh.s)&&mcNum(raw.dh.d)&&raw.dh.d>=raw.dh.s&&raw.dh.d-raw.dh.s<=2*DAY)w.dh={s:raw.dh.s,d:raw.dh.d};
  const xn=mcStr(raw.xn,40);if(xn)w.xn=xn;
  if(raw.ld&&mcNum(raw.ld.t)&&Number.isInteger(raw.ld.c)&&raw.ld.c>=0)w.ld={t:raw.ld.t,c:raw.ld.c,p:raw.ld.p===1?1:0};
  /* the prelude that opened the Space page (see SPX_ID): its answer, when, and at a veto the count it waits beyond */
  if(raw.p&&typeof raw.p==='object'&&Number.isInteger(raw.p.o)&&raw.p.o>=-1&&raw.p.o<=2&&mcNum(raw.p.t)){w.p={o:raw.p.o,t:raw.p.t};if(raw.p.o===-1&&Number.isInteger(raw.p.e)&&raw.p.e>=0&&raw.p.e<=1e7)w.p.e=raw.p.e;}
  if(w.c.length>=MC_N)w.d=1;
  return w;
}
const mcK=id=>MC_IDS.indexOf(id);
const mcFam=f=>MC_STORY.fam[f]||MC_STORY.fam.rep;

/* ── what has happened by a moment: buildings in the nation's own cities, the wonder, the colony, the missions ── */
function mcBldAt(n,k){let t=0;for(const c of cityList(n||{}))for(const b of c.b||[])if(b.k===k&&mcNum(b.d)&&(!t||b.d<t))t=b.d;return t;}
/* credit for a nation already on its way: 1 the Lunar Colony under construction, 2 complete, 3 a colony landed */
function mcCr(n,t){
  if(n&&n.sp&&n.sp.moon&&(n.sp.moon.ld||n.sp.moon.t)<=t)return 3;
  let s=0,d=0;for(const c of cityList(n||{}))for(const b of c.b||[])if(b.k==='lunar'){if(mcNum(b.s)&&(!s||b.s<s))s=b.s;if(mcNum(b.d)&&(!d||b.d<d))d=b.d;}
  return d&&d<=t?2:s&&s<=t?1:0;
}
function mcHas(n,k,t){const d=mcBldAt(n,k);if(d&&d<=t)return true;return ['mctrl','dsts','robo','crewc','spaceport'].includes(k)&&mcCr(n,t)>=1;}
/* when a mission is done (Infinity: not yet): its own times, the tracking station for the relay, or credit */
function mcDoneAt(n,k,t){
  const w=mcOf(n);if(!w)return Infinity;
  /* the launch preparation is credited only once a colony stands: until then it can still be flown, for its settlers */
  if(MC_MS[k]){const cr=mcCr(n,t);if(cr>=(k==='prep'?3:1))return 0;}
  if(w.a){if(k==='scope'){const o=mcBldAt(n,'observ');if(o)return Math.max(o,w.a.t);}if(k==='cam'){const p=mcBldAt(n,'spaceport');if(p)return Math.max(p,w.a.t);}}
  const m=w.ms[k];if(!m)return Infinity;
  if(k==='relay'){const st=mcBldAt(n,'dsts');return st?Math.max(m.d,st):Infinity;}
  return m.d;
}
const mcDone=(n,k,t)=>{const d=mcDoneAt(n,k,t);return d<=t;};
/* the launch preparation actually flown by t (never credited): the prepared crew's extra start on the Moon */
function mcPrepFlown(n,t){const w=mcOf(n),m=w&&w.ms&&w.ms.prep;return !!m&&mcNum(m.d)&&m.d<=t;}
spLandBonus=(n,B,now)=>B.id==='moon'&&mcPrepFlown(n,now)?{p:SP_POP_PREP,e:2}:null;
/* credited (rather than flown) */
function mcCredited(n,k,t){const w=mcOf(n);return !!w&&!(w.ms[k]&&w.ms[k].d<=t)&&mcDone(n,k,t);}
const mcImg=(n,t)=>mcDone(n,'scope',t)||mcDone(n,'cam',t)||mcDone(n,'trk',t);
/* missions under way: started, not yet due (a relay waiting for its station is in orbit, not under way) */
function mcActive(n,t){const w=mcOf(n);if(!w)return [];return Object.keys(w.ms).filter(k=>w.ms[k].s<=t&&w.ms[k].d>t).map(k=>({k,...w.ms[k]}));}
/* the missions on the agency's desk: under way, and not in the tracking station's own lane */
const mcDesk=(n,t)=>mcActive(n,t).filter(m=>m.v!=='dish');
function mcSlots(n,t){const w=mcOf(n);return w&&w.a?1+(w.md.c1||mcHas(n,'mctrl',t)?1:0):0;}
const mcTeamOf=k=>{const D=mcDef(k);return D?D.tm:'';};
/* a mission's length: the partner relay is quicker, and a reserved relay window or a parallel review halves it */
function mcHours(n,k,v){
  const D=mcDef(k)||MC_SCAN,w=mcOf(n)||mcBlank();let h=k==='relay'&&(v||w.x.rl)==='partner'?D.hp:D.h;
  if(k==='scope'&&mcBldAt(n,'observ'))h=0.25;
  if((k==='relay'&&w.md.c4)||(k==='prep'&&w.md.c11))h*=MC_MD_SAVE;
  return h;
}
function mcCost(n,k){const D=mcDef(k)||MC_SCAN,w=mcOf(n)||mcBlank();return k==='relay'&&w.x.rl==='partner'?D.cp:D.cost;}
/* why a mission cannot start now ('' when it can) */
function mcNeedText(q){const [a,b]=q.split(':');return a==='b'?'needs '+mcBldName(b):a==='l'?`waits for your answer to Dr. Okafor’s letter “${MC_TITLES[+b]}”`:'needs '+(MC_MS[b]?MC_MS[b].n.toLowerCase():MC_XS[b]?MC_XS[b].sn:b);}
/* a letter answered (or vetoed) by now: 'l:k' in a mission's needs, so the letter that asks how to fly it comes first */
const mcLetterDone=(n,k)=>{const w=mcOf(n);return !!w&&w.c.length>k;};
let mcBldName=k=>({mctrl:'Mission Control',dsts:'a Deep Space Tracking Station',robo:'a Robotics and Landing Lab',crewc:'a Crew and Habitat Centre',observ:'an Observatory',spaceport:'a Space Port'})[k]||k;
function mcStartProblem(n,k,t){
  const w=mcOf(n),D=mcDef(k);if(!D)return 'Unknown mission.';
  if(!w||!w.a)return 'Found the space agency first.';
  const rk=mcRepKind(k),lane=rk==='sc'&&mcDish(n,t);
  if(!lane&&!w.a.tm[D.tm])return `Fund the ${MC_TEAMS[D.tm].n} team first.`;
  if(w.ms[k])return w.ms[k].d>t?(w.ms[k].s>t?'Already in the queue.':'Already under way.'):'Already flown.';
  if((MC_MS[k]||MC_XS[k])&&mcDone(n,k,t))return 'Already done.';
  for(const q of D.need||[]){const [a,b]=q.split(':');if(a==='b'?!mcHas(n,b,t):a==='l'?!mcLetterDone(n,+b):!mcDone(n,b,t))return cap1(mcNeedText(q))+'.';}
  if(rk){const L=mcReveal(n,t),secs=mcRepSecs(k);
    if(rk==='tv'&&L[+k.slice(2,-1)]<2)return 'A traverse sets out from a sector you have charted in detail.';
    if(secs.every(s=>L[s]>=2))return secs.length>1?'Those sectors are already charted.':'That sector is already charted.';
    const pend=new Set(Object.keys(w.ms).filter(q=>w.ms[q].d>t).flatMap(mcRepSecs));
    if(secs.every(s=>L[s]>=2||pend.has(s)))return secs.length>1?'Those sectors are charted already, or being charted.':'That sector is being charted already.';}
  if(lane)return mcLane(n,t).length>=MC_QUEUE?`The tracking station’s queue is full: ${MC_QUEUE} sectors.`:'';
  const act=mcDesk(n,t);
  if(act.some(m=>mcTeamOf(m.k)===D.tm))return `The ${MC_TEAMS[D.tm].n} team is busy.`;
  if(act.length>=mcSlots(n,t))return mcSlots(n,t)<2?'One mission at a time until Mission Control is built.':'Both mission slots are in use.';
  return '';
}

/* ── the chart: which sectors the nation's own observations have lit, from the facts alone ── */
/* three candidate landing sites, by sector: two by one pole and one by the other, from the nation's seed */
function mcSiteSecs(n){
  const s=String((n&&n.seed)||''),h=hash(s+':mc-sites'),j=h%2?0:MC_SY-1,o=MC_SY-1-j,a=5+h%6,b=5+(a-5+1+(h>>>4)%5)%6,c=5+(h>>>8)%6;
  return [j*MC_SX+a,j*MC_SX+b,o*MC_SX+c];
}
const mcSecOf=c=>Math.floor(Math.floor(c/640)/MC_ST)*MC_SX+Math.floor((c%640)/MC_ST);
/* the preferred site: the one the player chose, else the backup zone if chapter XIII chose it, else the first candidate */
function mcPrefSec(n){const w=mcOf(n);return w&&Number.isInteger(w.pf)?mcSecOf(w.pf):mcSiteSecs(n)[w&&w.x.lz==='backup'?1:0];}
function mcReveal(n,t){
  const L=new Uint8Array(MC_SEC),w=mcOf(n);if(!w)return L;
  const up=(s,l)=>{if(s>=0&&s<MC_SEC&&L[s]<l)L[s]=l;},box=(i0,i1,j0,j1,l)=>{for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)up(j*MC_SX+i,l);};
  const ring=(s,r,l)=>{const i=s%MC_SX,j=Math.floor(s/MC_SX);box(Math.max(0,i-r),Math.min(MC_SX-1,i+r),Math.max(0,j-r),Math.min(MC_SY-1,j+r),l);};
  const D=k=>mcDone(n,k,t),m=w.ms,x=w.x,sites=mcSiteSecs(n),pref=mcPrefSec(n),bk=sites[1];
  if(D('scope')||D('cam')||D('trk'))for(const s of MC_CRES)up(s,1);
  if(D('cam'))box(4,11,5,5,1);
  if(D('orb')){const v=m.orb&&m.orb.v;if(v==='wide')box(3,12,2,7,1);else if(v==='sharp'){box(4,11,3,6,1);box(5,10,3,6,2);}else box(4,11,3,6,1);}
  if(D('relay')){box(12,15,4,5,1);if(!(m.relay&&m.relay.v==='partner'))box(0,3,4,5,1);}
  if(D('polar')){box(6,9,0,0,1);box(6,9,MC_SY-1,MC_SY-1,1);for(const s of sites)up(s,1);
    if(x.ps==='high'){box(3,12,0,1,1);box(3,12,MC_SY-2,MC_SY-1,1);}if(x.ps==='low')up(sites[0],2);}
  if(D('rover')){ring(pref,1,1);up(pref,2);if(x.rv==='route')up(bk,2);}
  if(D('cargo'))ring(m.cargo&&Number.isInteger(m.cargo.g)?m.cargo.g:pref,1,2);
  if(D('hab')){const i1=pref%MC_SX,j1=Math.floor(pref/MC_SX);for(let q=0;q<=8;q++){const i=Math.round(8+(i1-8)*q/8),j=Math.round(5+(j1-5)*q/8);up(j*MC_SX+i,1);}up(bk,2);}
  if(mcCr(n,t)>=1){box(4,11,1,8,1);ring(pref,2,2);}
  /* the campaigns: the far side's belt in detail and the rest of its columns from orbit; a pole's row, the near side in detail */
  for(const k of MC_XS_KEYS)if(m[k]&&m[k].d<=t){const X=MC_XS[k];
    if(X.cols){box(X.cols[0],X.cols[1],0,MC_SY-1,1);box(X.cols[0],X.cols[1],3,6,2);}else{box(0,MC_SX-1,X.row,X.row,1);box(MC_NEAR[0],MC_NEAR[1],X.row,X.row,2);}}
  /* the repeatable surveys, finished and folded or finished and not yet folded */
  for(const s of mcBitsList(w.sv))up(s,2);
  for(const k of Object.keys(m))if(m[k].d<=t&&!MC_MS[k]&&!MC_XS[k])for(const s of mcRepSecs(k))up(s,2);
  return L;
}
/* the finds in sectors charted by t, and whether each has been brought home */
function mcFinds(n,t){
  const w=mcOf(n),out=[];if(!w)return out;const L=mcReveal(n,t);
  for(let s=0;s<MC_SEC;s++){if(L[s]<2)continue;const k=mcFindAt(n,s);if(k)out.push({s,k,got:mcBitsGet(w.fc,s)});}
  return out;
}
const mcCharted=(n,t)=>{let k=0;for(const v of mcReveal(n,t))if(v>=2)k++;return k;};
/* the crew: four names from the nation's seed, the same on every device */
const MC_CREW_F=['Anouk','Teodor','Imara','Caspian','Wilhelmina','Oduya','Leontine','Rafferty','Sunniva','Barnaby','Ottoline','Kofi','Elspeth','Joaquín','Marisa','Ingram'];
const MC_CREW_S=['Halvorsen-Pike','Adebanjo','Quennell','Marchetti','Szabo','Lindqvist','Abernethy','Okonjo','Tremaine','Varady','Castellane','Rooksby','Nakashima','Featherstonehaugh','Mbatha','Dunleavy'];
const MC_ROLES=['Commander','Pilot','Flight engineer','Surface scientist'];
function mcCrew(n){const r=rng(hash(String((n&&n.seed)||'')+':mc-crew')),fs=MC_CREW_F.slice(),ss=MC_CREW_S.slice();
  return MC_ROLES.map(role=>{const f=fs.splice(Math.floor(r()*fs.length),1)[0],s=ss.splice(Math.floor(r()*ss.length),1)[0];return {role,nm:f+' '+s};});}
/* what goes up with the crew: the habitat, the chapter choices, and only the contracts that were accepted */
function mcManifest(n){
  const w=mcOf(n)||mcBlank(),x=w.x,out=[];
  out.push(x.hb==='big'?'a larger habitat, with a second airlock and a proper front door':x.hb==='power'?'the standard habitat, with two extra power units and a spare battery bank':x.hb==='kit'?'the standard habitat, and a full sample kit':'the standard habitat');
  out.push(x.man==='sci'?'the science instruments, first in and first out':x.man==='home'?'a crate of comforts from home, including a kettle':x.man==='spare'?'spare parts for everything with a moving part':'rations for ninety days');
  w.c.forEach((r,k)=>{if(r.o<0||!r.f)return;const v=mcVariantRaw(r.f,k,r);const o=v&&v.o[r.o];if(o&&o.cg)out.push(o.cg);});
  return out.slice(0,7);
}
/* the version of a resolved letter that was answered, for its cargo: the first version without a condition is enough,
   since a cargo line belongs to the answer, not the wording */
function mcVariantRaw(f,k){const F=MC_STORY.fam[f];if(!F)return null;const v=F.ch[k];return Array.isArray(v)?v[v.length-1]:v;}

/* ── delivery: the opening's roll, then one chapter at a time through ordinary arrival slots ── */
/* what chapter k (0 is the first) waits for, at time t */
function mcReady(n,k,t){
  const D=m=>mcDone(n,m,t),H=b=>mcHas(n,b,t),cr=mcCr(n,t);
  switch(k){
    case 1:return mcImg(n,t);
    case 2:return H('mctrl')&&D('cam');
    case 3:return D('orb');
    case 4:return H('dsts')&&D('relay');
    case 5:return D('polar');
    case 6:return H('robo')&&D('rover');
    case 7:return H('spaceport')&&D('cargo');
    case 8:return D('cargo');
    case 9:return H('crewc')&&D('hab');
    case 10:return D('plan');
    case 11:return cr>=1;
    case 12:return cr>=2;
    case 13:return cr>=3;
  }
  return false;
}
const mcEdicts=n=>Math.max(0,(n&&n.ws&&Number.isInteger(n.ws.e)?n.ws.e:0));
/* the enacted edicts each letter waits for as well, on top of its mission or building: letter I at 50 (with the opening's
   roll), II at 70 and so on, a letter every 2 to 9 days for a player who enacts 15 a day, to XI at 800; letters XII
   to XIV keep the last gate and wait for the Lunar Colony and the landing themselves */
const MC_GATE=[40,70,110,160,220,290,370,460,560,670,800];
const mcGate=k=>MC_GATE[Math.min(k,MC_GATE.length-1)];
/* the chapter that could take this slot: 0 the opening (if the roll allows), k a chapter whose moment has come, -1 none */
function mcNext(m,t){
  if(!m||m.npc||!m.name)return -1;const w=mcOf(m);if(!w||w.c.length>=MC_N)return -1;
  if((m.inbox||[]).some(x=>mcK(x.id)>=0))return -1;
  const k=w.c.length;if(mcEdicts(m)<mcGate(k))return -1;if(k===0)return spOpen(m,t)?0:-1;
  return mcReady(m,k,t)?k:-1;
}
/* the roll for one slot: derived from the slot's time and the seed, so a reload, a catch-up or another device rolls the same */
const mcRoll=(m,at)=>hash(String(m.seed)+':mc-open:'+at)%MC_ODDS===0;
/* everything a letter needs to read the same wherever and whenever it is opened, fixed when it arrives */
let mcSiteName=(n,c)=>'the preferred site';
function mcCtx(n,k,t){
  const w=mcOf(n)||mcBlank(),last=w.c[w.c.length-1],first=w.c[0];
  const c={v:1,k,f:fdFam(n),b:wsBands(n),p:MC_POL.filter(p=>n.policies&&n.policies[p]),x:{...w.x},h:w.c.map(r=>r.o),hf:w.c.map(r=>r.f),g:last?last.f:'',
    ag:w.a?w.a.nm:'',tm:w.a?w.a.f:'',dn:MC_CHAIN.filter(m=>mcDone(n,m,t)),bl:MC_BLD.filter(b=>mcHas(n,b,t)),cr:mcCr(n,t),sn:first&&first.sn||''};
  if(k>=5){try{c.st=mcStr(mcSiteName(n,w.pf),60);}catch(e){}}
  if(k>=10){c.cm=mcCrew(n)[0].nm;c.m=mcManifest(n).map(s=>mcStr(s,100));if(w.xn)c.xn=w.xn;}
  return c;
}
function mcCtxNorm(c,k){
  if(!c||typeof c!=='object'||c.v!==1||c.k!==k||!WS_FAMS.includes(c.f)||!/^[0-2]{3}$/.test(c.b))return null;
  if(!Array.isArray(c.h)||c.h.length!==k||!c.h.every(o=>Number.isInteger(o)&&o>=-1&&o<=2))return null;
  const hf=Array.isArray(c.hf)&&c.hf.length===k?c.hf.map(f=>WS_FAMS.includes(f)?f:''):Array(k).fill('');
  const o={v:1,k,f:c.f,b:c.b,p:Array.isArray(c.p)?MC_POL.filter(p=>c.p.includes(p)):[],x:mcFactsNorm(c.x),h:c.h.slice(),hf,g:WS_FAMS.includes(c.g)?c.g:'',
    ag:mcStr(c.ag,40),tm:MC_TEAM_KEYS.includes(c.tm)?c.tm:'',dn:Array.isArray(c.dn)?MC_CHAIN.filter(m=>c.dn.includes(m)):[],bl:Array.isArray(c.bl)?MC_BLD.filter(b=>c.bl.includes(b)):[],
    cr:Number.isInteger(c.cr)&&c.cr>=0&&c.cr<=3?c.cr:0,sn:mcStr(c.sn,80)};
  if(c.st)o.st=mcStr(c.st,60);if(c.cm)o.cm=mcStr(c.cm,60);if(c.xn)o.xn=mcStr(c.xn,40);
  if(Array.isArray(c.m))o.m=c.m.slice(0,7).map(s=>mcStr(s,100)).filter(Boolean);
  return o;
}
nextEntry=(f=>function(m){
  const at=m.issueClock;
  /* a follow-up or a letter from Willow Street that is due goes first: this slot is not the story's */
  if(wsChainDue(m)||wsDue(m))return f.apply(this,arguments);
  const k=mcNext(m,at);
  if(k===0){
    if(!mcOf(m))m.mc=mcBlank();const w=m.mc;
    if(at>(w.rt||0)){w.rt=at;if(mcRoll(m,at)||w.r>=MC_GUAR-1){w.r=0;return {id:MC_IDS[0],at,mc:mcCtx(m,0,at)};}w.r++;}
  }else if(k>0)return {id:MC_IDS[k],at,mc:mcCtx(m,k,at)};
  return f.apply(this,arguments);
})(nextEntry);

/* ── the letters as edicts: appended after every other edict, never drawn at random; the text comes from the frozen
   context ({MC…} placeholders, resolved in fill) ── */
for(let k=0;k<MC_N;k++){const is={id:MC_IDS[k],c:'tech',fo:1,mc:k,t:'{MCT}',q:'{MCQ}',o:[1,2,3].map(i=>({t:'{MC'+i+'}',e:{},fx:'{MCX'+i+'}'}))};
  ISSUES.push(is);is.no=ISSUES.length;is.nbx=false;ISSUE_BY_ID[is.id]=is;}
/* the old “Fly Me to the Moon” is the charter now: chapter IX tells it, so it no longer comes up on its own */
{const old=ISSUE_BY_ID['moon-base'];if(old){old.fo=1;const i=ISSUES_RANDOM.indexOf(old);if(i>=0)ISSUES_RANDOM.splice(i,1);}}

/* ── reading a stored record, and the letter on the desk ── */
NORM_HOOKS.push((n,d)=>{
  n.mc=mcNorm(d&&d.mc,n);
  const src=Array.isArray(d&&d.inbox)?d.inbox:[],next=n.mc.c.length;let held=false;
  n.inbox=n.inbox.filter(x=>{const k=mcK(x.id);if(k<0)return true;
    const raw=src.find(y=>y&&y.id===x.id&&y.at===x.at),c=mcCtxNorm(raw&&raw.mc,k);
    if(held||k!==next||!c)return false;held=true;x.mc=c;return true;});
});

/* ── conditions in the text: like Willow Street's, with fourteen letters and the programme's own facts ──
   C0..P2 bands; tr+ tr- tr0 tr++ tr-- Okafor's trust; pol:law; dN cN oN:i letter N (1 to 14) failed, answered, answered
   with option i; fN:fam; disN+; chg; was:fam; fam:a/b; key:a/b a fact; ag the agency existed; first:team the team funded
   first; done:mission flown by then; has:building standing by then; cr:0/1/2/3 the credit level; mf:man any cargo line */
function mcTerm(a,c){
  let m;
  if((m=/^([CEP])([0-2]{1,3})$/.exec(a)))return m[2].includes(c.b['CEP'.indexOf(m[1])]);
  if((m=/^tr(\+\+|--|\+|-|0)$/.exec(a))){const t=c.x.tr||0;return m[1]==='++'?t>=2:m[1]==='--'?t<=-2:m[1]==='+'?t>0:m[1]==='-'?t<0:t===0;}
  if((m=/^pol:(\w+)$/.exec(a))&&MC_POL.includes(m[1]))return c.p.includes(m[1]);
  if((m=/^([dc])(\d{1,2})$/.exec(a))&&+m[2]>=1&&+m[2]<=MC_N){const o=c.h[+m[2]-1];return o!==undefined&&(m[1]==='d'?o===-1:o>=0);}
  if((m=/^o(\d{1,2}):([1-3])$/.exec(a))&&+m[1]>=1&&+m[1]<=MC_N)return c.h[+m[1]-1]===+m[2]-1;
  if((m=/^f(\d{1,2}):(\w+)$/.exec(a))&&+m[1]>=1&&+m[1]<=MC_N&&WS_FAMS.includes(m[2]))return (c.hf||[])[+m[1]-1]===m[2];
  if((m=/^dis(\d{1,2})\+$/.exec(a)))return c.h.filter(o=>o===-1).length>=+m[1];
  if((m=/^fam:([\w/]+)$/.exec(a))&&m[1].split('/').every(f=>WS_FAMS.includes(f)))return m[1].split('/').includes(c.f);
  if(a==='chg')return !!c.g&&c.g!==c.f;
  if((m=/^was:(\w+)$/.exec(a))&&WS_FAMS.includes(m[1]))return c.g===m[1];
  if(a==='ag')return !!c.ag;
  if((m=/^first:(\w+)$/.exec(a))&&MC_TEAM_KEYS.includes(m[1]))return c.tm===m[1];
  if((m=/^done:(\w+)$/.exec(a))&&MC_MS[m[1]])return (c.dn||[]).includes(m[1]);
  if((m=/^has:(\w+)$/.exec(a))&&MC_BLD.includes(m[1]))return (c.bl||[]).includes(m[1]);
  if((m=/^cr:([0-3/]+)$/.exec(a)))return m[1].split('/').includes(String(c.cr||0));
  if((m=/^(\w+):([\w/-]+)$/.exec(a))&&MC_FACTS[m[1]]){const v=m[2].split('/');if(v.some(x=>x!=='-'&&!MC_FACTS[m[1]].includes(x)))throw new Error('unknown value in '+a);return v.includes(c.x[m[1]]||'-');}
  throw new Error('unknown condition '+a);
}
function mcCond(s,c){return String(s).split('&').every(t=>{t=t.trim();const no=t[0]==='!',r=mcTerm(no?t.slice(1):t,c);return no?!r:r;});}
/* the programme's own names in the text: {AG} the agency, {SPN} the first sponsor, {SITE} the preferred site, {CMD} the
   commander, {XN} the expedition, {CARGO} the manifest as a list */
const MC_AG_NOUN=/\b(Agency|Office|Institute|Administration|Programme|Program|Ministry|Bureau|Directorate|Service|Authority|Commission|Society|Corps|Department|Board|League|Academy|Centre|Center)$/i;
function mcAgName(nm){nm=String(nm||'').trim();return !nm?'the agency':/^the\s/i.test(nm)?'the '+nm.slice(4):MC_AG_NOUN.test(nm)?'the '+nm:nm;}
function mcNames(t,c,low){
  /* a manifest whose lines have commas of their own is listed with semicolons */
  const m=(c.m||[]).filter(Boolean),crg=!m.length?'the habitat and its rations':m.some(x=>x.includes(','))&&m.length>1?m.slice(0,-1).join('; ')+'; and '+m[m.length-1]:list(m);
  return String(t).replace(/\{AG\}/g,(m,off,str)=>{const a=mcAgName(c.ag),pre=str.slice(0,off);return /^the /.test(a)&&(off?/(^|[.!?][”’]?\s+|\n\s*|“)$/.test(pre):!low)?'T'+a.slice(1):a;}).replace(/\{SPN\}/g,()=>c.sn||'nobody in particular')
    .replace(/\{SITE\}/g,()=>c.st||'the preferred site').replace(/\{CMD\}/g,()=>c.cm||'the commander').replace(/\{XN\}/g,()=>c.xn||'the expedition').replace(/\{CARGO\}/g,()=>crg);
}
function mcDsl(t,c,low){return wsTidy(mcNames(String(t==null?'':t).replace(WS_DSL,(m,cond,yes,no)=>mcCond(cond,c)?yes:(no||'')),c,low));}
/* an answer's facts: a plain value is set; 'v<a/b' only if the fact is now a or b; tr moves by the number given */
function mcApply(x,s){
  const was={...x},out={...x};
  for(const [k,v] of Object.entries(s||{})){
    if(k==='tr'){out.tr=clamp((out.tr||0)+(+v||0),-3,3);if(!out.tr)delete out.tr;continue;}
    let val=String(v),m;
    if((m=/^(\w+)<([\w/-]+)$/.exec(val))){if(!m[2].split('/').includes(was[k]||'-'))continue;val=m[1];}
    if(MC_FACTS[k]&&MC_FACTS[k].includes(val))out[k]=val;
  }
  return out;
}
/* the chapter as this family tells it: one version, or a list whose first matching `if` wins (the last has none) */
function mcVariant(c){const v=mcFam(c.f).ch[c.k];return Array.isArray(v)?v.find(x=>!x.if||mcCond(x.if,c))||v[v.length-1]:v;}

/* ── counting and resolving, at every commit: a letter answered or vetoed is resolved with the context it arrived with ── */
let MC_ACT=null;
function mcResolve(w,k,a,c){
  if(k!==w.c.length)return null;
  c=c&&c.k===k?c:null;const v=c?mcVariant(c):null,o=a.o>=0&&v?v.o[a.o]:null;
  if(a.o>=0)w.x=mcApply(w.x,o?o.s:{});
  else{w.x=mcApply(w.x,MC_STORY.dis[k]);w.x.tr=clamp((w.x.tr||0)-1,-3,3);if(!w.x.tr)delete w.x.tr;}
  const r={o:a.o,f:c?c.f:'',b:c?c.b:'',t:a.t,x:mcStr(a.fx,240)};if(k===0&&o&&o.sn)r.sn=mcStr(c?mcDsl(o.sn,c):o.sn,80);
  w.c.push(r);
  if(w.c.length<MC_N)return null;
  w.d=1;return 'Letters from Mission Control: the correspondence is complete. Dr. Lyra Okafor’s file is on the Edicts page.';
}
COMMIT_HOOKS.unshift((n,old,now)=>{
  if(!n||n.npc||!n.name)return [];
  if(!mcOf(n))n.mc=mcBlank();
  const out=[],same=!!old&&old.founded===n.founded&&old.seed===n.seed;let w=null;const W=()=>w||(w=n.mc={...n.mc,c:n.mc.c.slice(),x:{...n.mc.x},md:{...n.mc.md}});
  if(same){
    const sig=a=>a.t+'|'+a.id+'|'+a.o,had=new Map();for(const a of old.answered||[])had.set(sig(a),(had.get(sig(a))||0)+1);
    for(const a of n.answered||[]){const h=had.get(sig(a));if(h){had.set(sig(a),h-1);continue;}const k=mcK(a.id);if(k<0)continue;
      const c=MC_ACT&&MC_ACT.id===a.id?MC_ACT.ctx:((old.inbox||[]).find(x=>x.id===a.id)||{}).mc||mcCtx(old,k,a.t);
      const t=mcResolve(W(),k,a,c);if(t)out.push(t);}
  }
  const m=n.mc;
  /* the mandate the story gives back: once for publishing the far-side charts, once after the first night's broadcast */
  if(m.x.pub==='pub'&&m.c.length>=5&&!m.md.g5&&typeof mdGain==='function'){mdGain(n,1,now);W().md.g5=now;out.push('Mission Control: the far-side charts are published. +1 mandate.');}
  /* the crewed landing: recorded once the colony stands, with whether the launch preparation was flown before it (that
     crew lands with SP_POP_PREP settlers and two more expansion points, given in spLand through spLandBonus); a landing
     lost to a faster colony takes the record with it */
  const sp=n.sp&&n.sp.moon;
  if(sp&&!m.ld&&m.a){const lt=sp.ld||sp.t;W().ld={t:lt,c:sp.c,p:mcPrepFlown(n,lt)?1:0};}
  else if(!sp&&m.ld)delete W().ld;
  if(n.mc.c.length>=MC_N&&n.mc.ld&&!n.mc.md.g14&&typeof mdGain==='function'){mdGain(n,2,now);W().md.g14=now;out.push('Mission Control: the first night is broadcast. +2 mandate.');}
  return out;
});

/* ── the text: a letter, its three answers and what came of them, from the frozen context alone ── */
function mcLetter(c){
  const S0=MC_STORY,v=mcVariant(c),D=t=>mcDsl(t,c),out=[];
  if(c.g&&c.g!==c.f)out.push(S0.trans[c.f].replace('{MCOLD}',WS_STORY.house[c.g]));
  if(S0.late&&S0.late[c.k]&&c.cr>=3)out.push(S0.late[c.k]);
  if(c.h.length&&c.h[c.h.length-1]===-1)out.push(S0.after[c.h.filter(o=>o===-1).length>=3?1:0]);
  const body=D(v.q).split(/\n\n+/).filter(Boolean),pl=S0.pol.filter(([p,k])=>k===c.k&&c.p.includes(p)).map(x=>D(x[2])).filter(Boolean).join(' ');
  if(pl){if(body.length>1)body.splice(body.length-1,0,pl);else body.push(pl);}
  return {to:D(mcFam(c.f).to),paras:out.concat(body),sign:(S0.sign.find(([q])=>!q||mcCond(q,c))||['','Yours sincerely,'])[1]};
}
function mcOutcome(c,o){const v=mcVariant(c),x=v.o[o];return x?mcDsl(x.r,c):'';}
/* a letter weighs like an ordinary edict: the story's stat changes count MC_FX times (budget nudges and laws as written) */
const MC_FX=2;
function mcFx(e){const o={};for(const [k,v] of Object.entries(e||{}))o[k]=typeof v==='number'?v*MC_FX:v;return o;}
function mcOptions(c){return mcVariant(c).o.map((o,i)=>({t:'{MC'+(i+1)+'}',fx:'{MCX'+(i+1)+'}',e:Object.assign(mcFx(o.e),{mck:c.k})}));}
function mcPiece(c,k){
  if(!c)return k==='T'?'A letter from Mission Control':k==='Q'?'A letter from Dr. Lyra Okafor, of the space agency.':k[0]==='X'?'a letter from Mission Control has been answered':'Answer the letter';
  const v=mcVariant(c);
  if(k==='T')return MC_TITLES[c.k];if(k==='Q')return mcLetter(c).paras.join(' ');
  return k[0]==='X'?mcDsl(v.o[+k[1]-1].fx,c,true):mcDsl(v.o[+k-1].t,c);
}
fill=(f=>function(t,n,x){
  if(typeof t==='string'&&t.indexOf('{MC')>=0){const c=x&&x.mc;t=t.replace(/\{MC(T|Q|[123]|X[123])\}/g,(m,k)=>mcPiece(c,k));}
  return f.call(this,t,n,x);})(fill);

/* ── deciding: the frozen answers go through the ordinary decision process; a veto files the proposal as failed ── */
answer=(f=>function(id,o){
  const k=mcK(id);if(k<0||!S.nation)return f.apply(this,arguments);
  const ent=syncInbox(S.nation,Date.now()).inbox.find(x=>x.id===id);
  if(!ent||!ent.mc)return;
  const is=ISSUE_BY_ID[id],keep=is.o;is.o=mcOptions(ent.mc);MC_ACT={id,ctx:ent.mc};
  try{const r=f.apply(this,arguments);if(S.result&&S.result.id===id)S.result.ctx=Object.assign({},S.result.ctx,{mc:ent.mc});return r;}
  finally{is.o=keep;MC_ACT=null;}
})(answer);
dismiss=(f=>function(id){
  if(mcK(id)<0||!S.nation)return f.apply(this,arguments);
  const now=Date.now(),n=clone(syncInbox(S.nation,now)),ent=n.inbox.find(x=>x.id===id);if(!ent)return;
  MC_ACT={id,ctx:ent.mc};
  try{markSeen(n,id);if(deskN(n.inbox)>=edictCapAt(now))n.issueClock=now;n.inbox=n.inbox.filter(x=>x.id!==id);
    n.answered.push({id,o:-1,t:now,fx:''});n.answered=n.answered.slice(-80);commit(n);}
  finally{MC_ACT=null;}
  S.openIssue=null;render();window.scrollTo(0,0);
  toast('Vetoed. The proposal fails, Dr. Okafor is told so, and the programme carries on without it.');
})(dismiss);

/* ── the prelude: the edict that opens the Space page ──
   The Space page stays out of the menu until a nation has enacted SPX_AT edicts (Willow Street's count, n.ws.e,
   as for the letters) and then answered “Class 4B Would Like to Know” (SPX_ID, MC_STORY.pre). It is an ordinary
   edict, after every other one and never drawn at random: the first ordinary arrival slot once the count is reached
   brings it, after any follow-up or Willow Street letter that is due, so it is certain rather than rolled. Any answer
   opens the page and backs one team (offered first when the agency is founded). A veto puts it off until SPX_AGAIN
   more edicts have been enacted. Dr. Okafor's first letter waits for the page to be open.
   A nation already in space keeps the page and never sees the prelude: an agency, a letter from Mission Control
   (resolved or on the desk), a colony on the Moon or Mars, the belt, or the Lunar Colony wonder begun.
   n.mc.p = {o: the answer (0 to 2), or -1 vetoed with e the count at the veto; t: when}. */
const SPX_AT=25,SPX_AGAIN=5,SPX_ID='mc-pre',SPX_TEAM=MC_STORY.pre.o.map(o=>o.tm);
const spPre=n=>{const w=mcOf(n);return w&&w.p||null;};
function mcVet(n,t){
  const w=mcOf(n);if(w&&(w.a||w.c.length))return true;
  if((n.inbox||[]).some(x=>mcK(x.id)>=0)||n.belt||(n.sp&&(n.sp.moon||n.sp.mars)))return true;
  return mcCr(n,t||Date.now())>=1;
}
/* whether the Space page is open to this nation (computer nations and the old ways in count as open) */
function spOpen(n,t){if(!n||n.npc)return true;const p=spPre(n);return !!p&&p.o>=0||mcVet(n,t);}
/* the count of enacted edicts the prelude waits for: SPX_AT, or SPX_AGAIN beyond the last veto */
function spPreAt(n){const p=spPre(n);return p&&p.o===-1?Math.max(SPX_AT,(p.e||0)+SPX_AGAIN):SPX_AT;}
function spPreDue(m,t){
  if(!m||m.npc||!m.name||(m.inbox||[]).some(x=>x.id===SPX_ID)||spOpen(m,t))return false;
  return mcEdicts(m)>=spPreAt(m);
}
nextEntry=(f=>function(m){
  if(wsChainDue(m)||wsDue(m)||!spPreDue(m,m.issueClock))return f.apply(this,arguments);
  return {id:SPX_ID,at:m.issueClock};
})(nextEntry);
{const P=MC_STORY.pre,is={id:SPX_ID,c:'tech',fo:1,spx:1,t:P.t,q:P.q,o:P.o.map(o=>({t:o.t,e:o.e,fx:o.fx}))};
  ISSUES.push(is);is.no=ISSUES.length;is.nbx=false;ISSUE_BY_ID[is.id]=is;}
/* a copy left on the desk after the page opened on another device goes */
NORM_HOOKS.push(n=>{const p=n.mc&&n.mc.p;if(p&&p.o>=0)n.inbox=n.inbox.filter(x=>x.id!==SPX_ID);});
/* the answer or the veto, recorded once (a replayed save sees the same decisions in the old record and adds none) */
COMMIT_HOOKS.unshift((n,old,now)=>{
  if(!n||n.npc||!n.name||!old||old.founded!==n.founded||old.seed!==n.seed)return [];
  const sig=a=>a.t+'|'+a.id+'|'+a.o,had=new Map();for(const a of old.answered||[])if(a.id===SPX_ID)had.set(sig(a),(had.get(sig(a))||0)+1);
  const out=[];
  for(const a of n.answered||[]){if(a.id!==SPX_ID)continue;const h=had.get(sig(a));if(h){had.set(sig(a),h-1);continue;}
    const w=mcOf(n)||mcBlank(),p=w.p;if(p&&p.o>=0)continue;
    n.mc={...w,p:a.o>=0?{o:a.o,t:a.t}:{o:-1,t:a.t,e:mcEdicts(n)}};
    if(a.o>=0)out.push('The Space page is open. Dr. Lyra Okafor is waiting there, with a folder marked “Agency (proposed)”.');}
  return out;
});
dismiss=(f=>function(id){
  if(id!==SPX_ID||!S.nation)return f.apply(this,arguments);
  const now=Date.now(),n=clone(syncInbox(S.nation,now));if(!n.inbox.some(x=>x.id===id))return;
  markSeen(n,id);if(deskN(n.inbox)>=edictCapAt(now))n.issueClock=now;n.inbox=n.inbox.filter(x=>x.id!==id);
  n.answered.push({id,o:-1,t:now,fx:''});n.answered=n.answered.slice(-80);commit(n);
  S.openIssue=null;render();window.scrollTo(0,0);toast(MC_STORY.pre.veto);
})(dismiss);

/* ───────── Mission Control on the Space page, the chart, the Edicts desk and the mandate ─────────
   Four city buildings serve the agency (a facility in any city the nation holds counts for it): Mission Control (a
   second mission slot; early), the Deep Space Tracking Station (receives orbital imagery; picks the next survey
   sector), the Robotics and Landing Lab (rovers and landers) and the Crew and Habitat Centre (crews, habitats, the
   loadout carried into the wonder). The Observatory, the Space Port and the Lunar Colony are the existing ones. */
Object.assign(BUILDINGS,{
  mctrl:{n:'Mission Control',c:'soc',one:1,d:'A second mission slot for your space agency, so one team can prepare while another flies. Science +1 when completed. One per nation.',q:'Forty desks, one big screen and a wall clock set to a time zone nobody lives in.',cost:{timber:75,iron:25,goods:75},h:4,once:{sci:1},icon:'tower'},
  dsts:{n:'Deep Space Tracking Station',c:'soc',one:1,d:'Receives your agency’s orbital imagery, and lets Science & Survey choose the next sector of the Moon to chart. Science +2 when completed. One per nation.',q:'Three dishes in a field, pointed at the sky and occasionally at a passing heron.',cost:{timber:75,iron:150,goods:100},h:8,once:{sci:2},icon:'dish'},
  robo:{n:'Robotics and Landing Lab',c:'soc',one:1,d:'Builds your agency’s rovers, tests its landers, and surveys alternative landing sites. Science +2 when completed. One per nation.',q:'A sandpit the size of a football pitch, and a rover that has been reversing into the same rock since Tuesday.',cost:{iron:225,oil:75,goods:200},h:12,once:{sci:2},icon:'crane'},
  crewc:{n:'Crew and Habitat Centre',c:'soc',one:1,need:'sci',d:'Trains your agency’s crews, tests habitat layouts and prepares the loadout carried into the Lunar Colony. Science +3 and Happiness +1 when completed. One per nation.',q:'A habitat on a training ground, lived in by four volunteers who now argue about the kettle like a married couple.',cost:{food:300,iron:600,oil:300,goods:600},h:24,once:{sci:3,happy:1},late:1,icon:'dome'}
});
{const add=(p,...k)=>{const m=MILESTONES.find(m=>m.p===p);m.b=(m.b||[]).concat(k);};add(15,'dsts');add(75,'robo');add(100,'crewc');}
NB_SPACE.add('crewc');
mcSiteName=(n,c)=>{const t=Number.isInteger(c)?c:mcSites(n)[0];return t>=0?spWhere(SPB.moon,t):'the preferred site';};

/* ── landing sites: the best landable tile of each candidate sector, ice first, the same on every device ── */
const MC_SITE_CACHE=new Map(),MC_SEC_SITE=new Int32Array(MC_SEC).fill(-2);
/* the best landable tile of a sector (-1: none), the same for every nation */
function mcSecSite(s){
  if(!(s>=0&&s<MC_SEC))return -1;if(MC_SEC_SITE[s]>-2)return MC_SEC_SITE[s];
  const B=SPB.moon,score=t=>t===6?4:t===1?3:t===7?2.5:t===5?2:t===2?1.5:t===0?1:0,i0=(s%MC_SX)*MC_ST,j0=Math.floor(s/MC_SX)*MC_ST;let best=-1,bs=-1;
  for(let dj=2;dj<MC_ST;dj+=5)for(let di=2;di<MC_ST;di+=5){const c=(j0+dj)*B.COLS+i0+di,t=spT(B,c);if(t<0||t===3||t===4)continue;const v=score(t)+spH(c,3,77)*0.4;if(v>bs){bs=v;best=c;}}
  return MC_SEC_SITE[s]=best;
}
function mcSites(n){
  const secs=mcSiteSecs(n),key=secs.join(',');if(MC_SITE_CACHE.has(key))return MC_SITE_CACHE.get(key);
  const out=secs.map(mcSecSite);MC_SITE_CACHE.set(key,out);return out;
}
const mcPrefTile=n=>{const w=mcOf(n);return w&&Number.isInteger(w.pf)?w.pf:mcSites(n)[w&&w.x.lz==='backup'?1:0];};
/* a tile that may be the preferred landing site: a candidate, or the best tile of any sector charted in detail (once the
   polar survey has found the candidates, and until the outpost or the colony stands) */
function mcPrefOk(n,c,now){
  if(!mcOf(n)||!(c>=0)||(n.sp&&(n.sp.moon||n.sp.op))||!mcDone(n,'polar',now))return false;if(mcSites(n).includes(c))return true;
  const s=mcSecOf(c);return c===mcSecSite(s)&&mcReveal(n,now)[s]>=2;
}

/* ── actions: each one commit, its cost and its effect together ── */
const mcNow=()=>Date.now();
function mcFound(nm,tm){
  const n0=S.nation,now=mcNow();if(!n0||OBS)return;nm=mcStr(nm,40);
  if(cellOf(n0.loc)<0){S.mcMsg='Settle your capital first.';render();return;}
  if(mcOf(n0)&&mcOf(n0).a)return;if(!MC_TEAM_KEYS.includes(tm)){S.mcMsg='Choose which team to fund first.';render();return;}
  if(!nm)nm=mcAgencyDefault(n0);
  const n=clone(n0);n.mc=mcOf(n)?n.mc:mcBlank();n.mc.a={nm,t:now,f:tm,tm:{[tm]:now}};
  S.mcMsg='';commit(n);render();toast(`${nm} is founded, in a borrowed classroom. Dr. Lyra Okafor has ${MC_TEAMS[tm].n} and one desk. Start the first assignment below.`);
}
const mcAgencyDefault=n=>(n.demonym?cap1(n.demonym):n.name)+' Space Agency';
function mcFund(tm){
  const n0=S.nation,now=mcNow(),w=mcOf(n0);if(!w||!w.a||w.a.tm[tm]||!MC_TEAMS[tm])return;
  const cost=MC_TEAMS[tm].cost,miss=lacking(cost,stockNow(n0,now));if(miss.length){S.mcMsg='You need '+list(miss)+' more to fund that team.';render();return;}
  const n=clone(n0),st=stockNow(n0,now);for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.mc.a.tm[tm]=now;S.mcMsg='';commit(n);render();toast(`${MC_TEAMS[tm].n} has joined the agency.`);
}
function mcStart(k){
  const n0=S.nation,now=mcNow(),p=mcStartProblem(n0,k,now);if(p){S.mcMsg=p;render();return false;}
  const cost=mcCost(n0,k),miss=lacking(cost,stockNow(n0,now));if(miss.length){S.mcMsg='You need '+list(miss)+' more.';render();return false;}
  const n=clone(n0),st=stockNow(n0,now);for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const w=mcFold(n.mc,now),rk=mcRepKind(k),lane=rk==='sc'&&mcDish(n0,now),v=k==='relay'?(w.x.rl==='partner'?'partner':'dom'):k==='orb'?(w.x.p3||''):lane?'dish':'';
  /* in the tracking station's lane a survey starts when the last one in the queue ends */
  const q=lane?mcLane(n0,now):[],s=q.length?Math.max(now,q[q.length-1].d):now;
  /* a mission takes its region's own hours, a quarter of the real time in the Reach (part 0, PR 9c) */
  const o={s,d:s+regMs(Math.round(mcHours(n0,k,v)*3600e3))};if(v)o.v=v;if(k==='cargo')o.g=mcPrefSec(n0);
  w.ms={...w.ms,[k]:o};S.mcMsg='';commit(n);render();
  const D=mcDef(k),secs=mcRepSecs(k),what=rk?cap1(D.n.replace(/^An? /,''))+' ('+(secs.length===1?mcSecName(secs[0]):secs.length+' sectors')+')':D.n;
  toast(s>now?`${mcSecName(secs[0])} is queued at the tracking station: ready in ${fmtDur(o.d-now)}.`:`${what} under way: ready in ${fmtDur(o.d-now)}.`);return true;
}
/* take a survey that has not started out of the tracking station's queue: its cost comes back, and the rest move up */
function mcUnqueue(k){
  const n0=S.nation,now=mcNow(),w0=mcOf(n0),m=w0&&w0.ms[k];if(!m||m.v!=='dish'||m.s<=now)return false;
  const n=clone(n0),w=n.mc,st=stockNow(n0,now),cost=mcCost(n0,k);for(const r of RES)st[r]+=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  delete w.ms[k];let end=now;
  for(const x of mcLane(n,now)){const dur=x.d-x.s;if(x.s<=now){end=x.d;continue;}const s=Math.max(now,end);w.ms[x.k]={...w.ms[x.k],s,d:s+dur};end=s+dur;}
  S.mcMsg='';commit(n);render();toast(`${mcSecName(mcRepSecs(k)[0])} is out of the queue, and its cost is back in your stockpile.`);return true;
}
/* the second dish: a lane of its own for single-sector surveys, and a queue */
function mcDishProblem(n,now){
  const w=mcOf(n);if(!w||!w.a)return 'Found the space agency first.';if(w.dh)return w.dh.d>now?'The second dish is being built.':'The second dish is built.';
  if(!mcHas(n,'dsts',now))return 'Needs a Deep Space Tracking Station.';
  const miss=lacking(MC_DISH.cost,stockNow(n,now));return miss.length?'You need '+list(miss)+' more.':'';
}
function mcDishBuild(){
  const n0=S.nation,now=mcNow(),p=mcDishProblem(n0,now);if(p){S.mcMsg=p;render();return false;}
  const n=clone(n0),st=stockNow(n0,now);for(const r of RES)st[r]-=MC_DISH.cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.mc.dh={s:now,d:now+regMs(MC_DISH.h*3600e3)};S.mcMsg='';commit(n);render();toast(`The second dish goes up beside the tracking station: ready in ${fmtDur(regMs(MC_DISH.h*3600e3))}.`);return true;
}
/* bring finds home: their resources go into the stockpile, and each is marked as brought home */
function mcBringHome(secs){
  const n0=S.nation,now=mcNow(),w0=mcOf(n0);if(!w0)return false;
  const want=new Set(secs),got=mcFinds(n0,now).filter(f=>!f.got&&want.has(f.s));if(!got.length)return false;
  const n=clone(n0),st=stockNow(n0,now),sum={};for(const f of got)for(const [r,v] of Object.entries(MC_FINDS[f.k].g)){st[r]=(st[r]||0)+v;sum[r]=(sum[r]||0)+v;}
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;n.mc.fc=mcBitsSet(n.mc.fc,got.map(f=>f.s));mcFold(n.mc,now);
  S.mcMsg='';commit(n);render();toast(`${got.length===1?MC_FINDS[got[0].k].n+' is':got.length+' finds are'} brought home: ${costText(sum)}.`);return true;
}
function mcSetPref(c){const n0=S.nation;if(!mcPrefOk(n0,c,mcNow()))return;const n=clone(n0);n.mc.pf=c;commit(n);render();}
function mcSetXn(v){const n0=S.nation;if(!mcOf(n0))return;const n=clone(n0),x=mcStr(v,40);if(x)n.mc.xn=x;else delete n.mc.xn;commit(n);S.mcXnEdit=false;render();}

/* ── the mandate: three spends, each once, charged in the same commit as their effect ── */
for(const [k,v] of Object.entries(MC_MD))Object.defineProperty(MD_COST,k,{value:v,enumerable:false,writable:true,configurable:true});
const MC_MD_WHAT={mcStaff:['Second staff for the space agency','A second mission slot now, while Mission Control is being built.'],
  mcRelay:['Reserve an earlier relay window','The relay behind the Moon flies in half the time. The tracking station must still stand before it can receive anything.'],
  mcReview:['Review crew and cargo plans in parallel','Launch preparation takes half the time. The Lunar Colony keeps its own cost, requirements and build time.']};
/* whether a spend is on offer now, and the two schedules it chooses between */
function mcMdState(n,k,now){
  const w=mcOf(n);if(!w||!w.a)return null;const used=k==='mcStaff'?w.md.c1:k==='mcRelay'?w.md.c4:w.md.c11;
  if(k==='mcStaff'){if(!used&&mcHas(n,'mctrl',now))return null;
    const bt=mcBldAt(n,'mctrl'),eta=bt>now?bt:0;return {used,ord:eta?`A second slot when Mission Control is finished, in ${fmtDur(eta-now)}.`:'A second slot once Mission Control is built in one of your cities.',fast:'A second slot from now.'};}
  const mk=k==='mcRelay'?'relay':'prep';if(!used&&(mcDone(n,mk,now)||!mcDone(n,k==='mcRelay'?'orb':'plan',now)))return null;
  const m=w.ms[mk],base=regMs(mcHours(n,mk,m&&m.v)*3600e3*(used?1/MC_MD_SAVE:1)),save=base*MC_MD_SAVE;
  if(m){const left=Math.max(0,m.d-now),fast=Math.max(0,m.d-save-now);return {used,ord:`Ready in ${fmtDur(left)}.`,fast:`Ready in ${fmtDur(fast)}: ${fmtDur(left-fast)} sooner.`};}
  return {used,ord:`${fmtDur(base)} once it starts.`,fast:`${fmtDur(base-save)} once it starts: ${fmtDur(save)} sooner.`};
}
function mcSpend(k){
  const n0=S.nation,now=mcNow(),st=mcMdState(n0,k,now);if(!st||st.used||!MC_MD[k])return;
  if(!mdOk(n0,k,now)){S.mcMsg=mdShort(n0,k,now);render();return;}
  const n=clone(n0),w=n.mc,key=k==='mcStaff'?'c1':k==='mcRelay'?'c4':'c11';
  gvDecree(n);mdSpend(n,k,now);w.md={...w.md,[key]:now};
  const mk=k==='mcRelay'?'relay':k==='mcReview'?'prep':'';
  if(mk&&w.ms[mk]&&w.ms[mk].d>now){const base=regMs(mcHours(n0,mk,w.ms[mk].v)*3600e3);w.ms={...w.ms,[mk]:{...w.ms[mk],d:Math.max(now,Math.round(w.ms[mk].d-base*MC_MD_SAVE))}};}
  S.mcMsg='';S.mcAsk=null;commit(n);render();toast(`${MC_MD_WHAT[k][0]}: done, for ${mdCost(n0,k)} mandate.`);
}
/* the Government page's mandate card lists the space agency's spends beside the decrees */
mdCard=(f=>function(n,now){
  const h=f.apply(this,arguments),w=mcOf(n);if(!w||!w.a)return h;
  const rows=Object.keys(MC_MD).map(k=>{const st=mcMdState(n,k,now);const state=st?(st.used?'Used':''):(k==='mcStaff'||(w.md[k==='mcRelay'?'c4':'c11'])?'Used':'Not yet');
    return `<li><span>${esc(MC_MD_WHAT[k][0])}${state?` <span class="hint">· ${state}</span>`:''}</span><button type="button" class="linkish small" data-act="mc-go-md" data-k="${k}">Space</button><b>${mdCost(n,k)}</b></li>`;}).join('');
  return h.replace(/(<ul class="gv-md-c">[\s\S]*?<\/ul>)/,m=>`${m}<p class="hint gv-md-sp">The space agency, ${esc(w.a.nm)}, can spend from the same mandate, each once:</p><ul class="gv-md-c mc-md-list">${rows}</ul>`);
})(mdCard);
function mcMdCard(n,k,now){
  const st=mcMdState(n,k,now);if(!st)return '';const c=mdCost(n,k),v=mdNow(n,now),ok=mdOk(n,k,now),ask=S.mcAsk===k;
  if(st.used)return `<div class="mc-md used" id="mc-md-${k}"><p class="mc-md-h"><b>${esc(MC_MD_WHAT[k][0])}</b> <span class="chip">Done</span></p></div>`;
  return `<div class="mc-md" id="mc-md-${k}"><p class="mc-md-h"><b>${esc(MC_MD_WHAT[k][0])}</b> ${gvCost(c)}</p><p class="hint">${esc(MC_MD_WHAT[k][1])}</p>
    <dl class="mc-md-dl"><div><dt>Ordinary schedule</dt><dd>${esc(st.ord)}</dd></div><div><dt>With the mandate</dt><dd>${esc(st.fast)}</dd></div><div><dt>Mandate</dt><dd>${mdFmt(v)} of ${MD_CAP}; this costs ${c}${c!==MC_MD[k]?` (${MC_MD[k]} before your laws)`:''}</dd></div></dl>
    ${ask?`<div class="row"><button type="button" class="btn small-btn" data-act="mc-md-yes" data-k="${k}"${ok?'':' disabled'}>Spend ${c} mandate</button><button type="button" class="btn ghost small-btn" data-act="mc-md-no">Not now</button></div>${ok?'':`<p class="hint">${esc(mdShort(n,k,now))}</p>`}`
      :`<button type="button" class="btn ghost small-btn" data-act="mc-md-ask" data-k="${k}">Spend mandate…</button>`}${ok?'':`<p class="hint">You have ${mdFmt(v)}: the ordinary schedule still works.</p>`}</div>`;
}

/* ── the Space page: the agency, the next thing it needs, and the chart ── */
const mcLive=(s,d)=>`<span class="bar mc-bar"><i data-live="sp-bar" data-s="${s}" data-d="${d}" style="width:${clamp((mcNow()-s)/Math.max(1,d-s)*100,0,100).toFixed(1)}%"></i></span>`;
const mcCostHTML=(cost,st)=>RES.filter(r=>cost[r]).map(r=>`<span class="cost${st[r]+1e-6<cost[r]?' short':''}">${cost[r]} ${resName(r)}</span>`).join('');
/* where a building can go up now: a city of the nation's with room, or why not */
function mcBuildSpot(n,k){
  try{const {mine}=myCityStates(),st=stockNow(n,mcNow());let why='';
    for(const ct of mine.slice().sort((a,b)=>(b.cap?1:0)-(a.cap?1:0))){if(ct.prog&&ct.prog.length)continue;const p=buildProblem(n,ct,k,st);if(!p&&ct.done.length+ct.prog.length<slotsOf(ct))return {ct};if(p&&!why)why=p.t;}
    return {why:why||'No city has a free building block.'};}catch(e){return {why:''};}
}
function mcBuildLink(n,k){
  const s=mcBuildSpot(n,k),B=BUILDINGS[k];
  return s.ct?`<button type="button" class="btn small-btn" data-act="mc-build" data-k="${k}" data-c="${esc(s.ct.id)}">Build ${esc(B.n)} in ${esc(s.ct.nm)}</button><span class="hint"> ${esc(costText(bCost(n,k)))}, ${bHours(n,k)} h</span>`
    :`<span class="hint">${esc(s.why)}</span> <button type="button" class="linkish small" data-act="go" data-v="cities">Open Cities</button>`;
}
/* what the next step costs, beside its button: the resources the stockpile is short of in red, and why it waits */
const mcNextCost=(cost,st)=>`<span class="mc-next-c"><span class="hint">Costs</span>${mcCostHTML(cost,st)}</span>`;
const mcNextShort=miss=>miss.length?`<p class="hint mc-next-w">You need ${esc(list(miss))} more. Surplus collects in your stockpile every day.</p>`:'';
/* the next step on the road to the Moon: one requirement, with the action that meets it and what it costs
   (cost: the resources the stockpile strip at the top of the page marks when it is short of them) */
function mcNextStep(n,now){
  const w=mcOf(n),D=k=>mcDone(n,k,now),act=mcActive(n,now),busy=k=>act.some(m=>m.k===k),st=stockNow(n,now);
  const msStep=k=>{const M=MC_MS[k];if(busy(k)||(w.ms[k]&&w.ms[k].d>now))return null;
    if(!w.a.tm[M.tm]){const cost=MC_TEAMS[M.tm].cost,miss=lacking(cost,st);return {t:`${M.n} needs ${MC_TEAMS[M.tm].n}.`,h:`<button type="button" class="btn small-btn" data-act="mc-fund" data-t="${M.tm}"${miss.length?' disabled':''}>Fund ${esc(MC_TEAMS[M.tm].n)}</button>${mcNextCost(cost,st)}${mcNextShort(miss)}`,cost,k};}
    for(const q of M.need||[]){const [a,b]=q.split(':');if(a==='b'&&!mcHas(n,b,now))return {t:`${M.n} needs ${BUILDINGS[b].n}.`,h:mcBuildLink(n,b),b,cost:bCost(n,b),k};}
    const p=mcStartProblem(n,k,now),cost=mcCost(n,k),miss=p?[]:lacking(cost,st);
    return {t:`Next: ${M.n}.`,h:(p?`<span class="hint">${esc(p)}</span>`:`<button type="button" class="btn small-btn" data-act="mc-start" data-k="${k}"${miss.length?' disabled':''}>Start: ${fmtDur(mcHours(n,k)*3600e3)}</button>`)+mcNextCost(cost,st)+mcNextShort(miss),rv:M.rv,cost,k};};
  if(!mcImg(n,now)){const k=w.a.f==='sci'?'scope':w.a.f==='flt'?'cam':'trk';return msStep(k)||{t:'The first image is on its way.',h:''};}
  for(const k of ['cam','orb','relay','polar','rover','cargo','hab','plan','prep']){if(D(k))continue;if(k==='relay'&&w.ms.relay&&w.ms.relay.d<=now)return {t:'The relay is in orbit, waiting for a station that can hear it.',h:mcBuildLink(n,'dsts'),b:'dsts',cost:bCost(n,'dsts')};
    const s=msStep(k);if(s&&k==='prep'&&mcCr(n,now)>=2)s.t+=` Fly it before you land: the crew brings ${fmt0(SP_POP_PREP*1e6)} settlers instead of ${fmt0(SP_POP0*1e6)}, and two more expansion points.`;
    /* the wonder opens with the habitat test: say so beside the last two missions, or ahead of them while one flies */
    const lun=(k==='plan'||k==='prep')&&mcCr(n,now)<1&&lunarOpen(n,now);
    if(s){if(lun)s.h+=`<p class="hint mc-lun">The Lunar Colony wonder is open to you now. ${mcBuildLink(n,'lunar')}</p>`;return s;}if(lun)break;return null;}
  const cr=mcCr(n,now);
  if(cr<1){const m=MILESTONES.find(m=>(m.b||[]).includes('lunar')),pop=popNow(n,now),early=m&&pop<m.p;return {t:'Next: build the Lunar Colony wonder.',h:early?`<span class="hint">It unlocks at ${fmtPopShort(m.p)} people. ${esc(n.name)} has ${fmtPop(pop)}.</span>`:mcBuildLink(n,'lunar'),cost:early?null:bCost(n,'lunar')};}
  if(cr<2){const b=mcLunarBld(n);return {t:'The Lunar Colony is under construction.',h:b?`<span class="hint">Ready in ${fmtDur(b.d-now)}.</span>${mcLive(b.s,b.d)}`:''};}
  if(cr<3)return n.sp&&n.sp.op?{t:'The Lunar Colony is complete: open the colony at your outpost.',h:`<button type="button" class="btn small-btn" data-act="sp-land-op"${lacking(SP_LANDC.moon,st).length?' disabled':''}>Land at the outpost</button>${mcNextCost(SP_LANDC.moon,st)}${mcNextShort(lacking(SP_LANDC.moon,st))}`,cost:SP_LANDC.moon}:{t:'The Lunar Colony is complete: choose where to land.',h:'<span class="hint">Use the map below.</span>'};
  return null;
}
function mcLunarBld(n){for(const c of cityList(n))for(const b of c.b||[])if(b.k==='lunar')return b;return null;}
function mcStoryLine(n,now){
  const w=mcOf(n),k=w.c.length,v=syncInbox(n,now),desk=v.inbox.find(x=>mcK(x.id)>=0);
  const dots=MC_TITLES.map((t,i)=>{const r=w.c[i];return `<i class="${r?(r.o===-1?'no':'on'):i===k&&desk?'cur':''}"></i>`;}).join('');
  let msg;
  if(w.d)msg=`All fourteen letters have arrived: ${w.c.filter(r=>r.o>=0).length} answered.`;
  else if(desk)msg=`Letter ${roman(k+1)} of XIV, “${esc(MC_TITLES[k])}”, is on your Edicts desk.`;
  else if(k===0)msg=mcEdicts(n)>=mcGate(0)?'Dr. Okafor’s first letter is on its way to the wrong department. It could arrive with any edict now.':`Dr. Okafor writes to the government once it has enacted ${fmt0(mcGate(0))} edicts (${fmt0(mcEdicts(n))} so far). The programme does not wait for her letters.`;
  else msg=`Letter ${roman(k+1)}, “${esc(MC_TITLES[k])}”, ${esc(mcWaitText(n,k,now))}.`;
  return `<p class="ws-strip-t mc-story" id="mc-letters"><span class="ws-dots" role="img" aria-label="${w.c.length} of 14 letters resolved">${dots}</span><span>${msg}</span></p>`;
}
const MC_WAITS=['','the first image of the Moon','Mission Control and the first test flight','the first orbital pass','the tracking station and the far-side relay','the polar survey','the Robotics and Landing Lab and the first rover','the Space Port and the first cargo landing','the cargo landing','the Crew and Habitat Centre and the habitat test','crew and cargo planning','the start of the Lunar Colony wonder','the finished Lunar Colony','the landing'];
/* what letter k still waits for: its mission or building, and its gate of enacted edicts */
function mcWaitText(n,k,now){
  const ready=mcReady(n,k,now),gate=mcGate(k),e=mcEdicts(n),edicts=`once ${fmt0(gate)} edicts have been enacted (${fmt0(e)} so far)`;
  if(ready&&e>=gate)return 'arrives with a coming edict';
  if(e>=gate)return 'follows '+MC_WAITS[k];
  return ready?'follows '+edicts:'follows '+MC_WAITS[k]+', '+edicts;
}
/* the agency on its Mission Control tab: one list of everything under way, the next step, the other missions folded,
   sections that open and close with a line of their own, and what is finished folded under Done so far */
function mcAgencyHTML(n,now){
  const w=mcOf(n),msg=S.mcMsg?`<p class="err">${esc(S.mcMsg)}</p>`:'';
  if(!w||!w.a){const pick=S.mcTeam||'';
    return `<section class="section mc-agency" id="mc-agency" aria-labelledby="mc-h"><p class="eyebrow">Mission Control</p><h2 class="h2" id="mc-h">Found a space agency</h2>
      <p>Dr. Lyra Okafor, an astronomer with a borrowed classroom and a great deal of patience, will run it. She starts with one desk, one mission at a time, and whichever team you fund first. Every one of them can bring back the first picture of the Moon.</p>
      <form class="mc-found" data-act="mc-found"><label class="lbl" for="mc-nm">The agency’s name</label><input class="input" id="mc-nm" maxlength="40" value="${esc(S.mcNm!=null?S.mcNm:mcAgencyDefault(n))}">
      <fieldset class="mc-teams"><legend class="lbl">Fund one team first</legend>${MC_TEAM_KEYS.map(k=>{const T=MC_TEAMS[k],M=MC_MS[k==='sci'?'scope':k==='flt'?'cam':'trk'];return `<label class="mc-team${pick===k?' on':''}"><input type="radio" name="mc-team" value="${k}"${pick===k?' checked':''}><b>${esc(T.n)}</b><span class="hint">${esc(T.s)}</span><span class="mc-first">First assignment: ${esc(M.n.toLowerCase())}, about ${Math.round(mcHours(n,k==='sci'?'scope':k==='flt'?'cam':'trk')*60)} minutes, ${esc(costText(M.cost))}.</span></label>`;}).join('')}</fieldset>
      <div class="row"><button class="btn" type="submit">Found the agency</button></div>${msg}</form></section>`;}
  const act=mcDesk(n,now),slots=mcSlots(n,now),st=stockNow(n,now),has=mcHas(n,'mctrl',now),landed=!!(n.sp&&n.sp.moon);
  /* the teams in plain words: another is funded where a step needs it (the next step's button, or a mission's) */
  const tms=MC_TEAM_KEYS.filter(k=>w.a.tm[k]).map(k=>MC_TEAMS[k].n);
  const teams=`<p class="mc-tm">Teams: ${esc(list(tms))}.${tms.length<MC_TEAM_KEYS.length?' <span class="hint">The next step says when another is needed.</span>':''}</p>`;
  const nx=mcNextStep(n,now),next=nx?`<div class="mc-next"><p class="mc-next-t"><b>${esc(nx.t)}</b>${nx.rv?` <span class="hint">It will show ${esc(nx.rv)}.</span>`:''}</p><div class="mc-next-a">${nx.h}</div>${nx.k?mcMdFor(n,nx.k,now):''}</div>`:'';
  const other=MC_CHAIN.filter(k=>!mcDone(n,k,now)&&!w.ms[k]&&!mcStartProblem(n,k,now)&&!(nx&&nx.k===k));
  const more=other.length?spSec('more',`Other missions you can start (${other.length})`,'',`<ul class="mc-avail">${other.map(k=>{const M=MC_MS[k];return `<li><b>${esc(M.n)}</b><span class="hint">${esc(M.d)}</span><span class="opt-c">${mcCostHTML(mcCost(n,k),st)}</span><button type="button" class="btn ghost small-btn" data-act="mc-start" data-k="${k}">Start: ${fmtDur(mcHours(n,k)*3600e3)}</button>${mcMdFor(n,k,now)}</li>`;}).join('')}</ul>`,'mc-more'):'';
  const sv=mcSurveyParts(n,now),op=mcOutpostHTML(n,now),si=mcSitesHTML(n,now),ex=mcExpHTML(n,now),nt=mcNightHTML(n,now);
  let secs='';
  if(sv)secs+=spSec('chart','Charting the Moon',sv.sum,sv.body,'mc-survey');
  if(op){const o=n.sp&&n.sp.op,b=o&&spOpBld(n);secs+=spSec('op','The outpost',o?cap1(spWhere(SPB.moon,o.c))+(b?' · '+SP_BLDS.moon[b.k].n:' · room for one building'):'The cargo beacon can become an outpost',op,'mc-op');}
  if(si){const pf=mcPrefTile(n);secs+=spSec('sites','Candidate landing sites',pf>=0?'Preferred: '+cap1(spWhere(SPB.moon,pf)):'',si,'mc-sites');}
  if(ex&&!landed)secs+=spSec('exp','The expedition',w.xn||'Not yet named',ex,'mc-exp');
  /* finished: the mandate spends used, the campaigns charted, the expedition and its first night once landed */
  const done=[];
  for(const k of ['mcStaff','mcRelay','mcReview']){let s=null;try{s=mcMdState(n,k,now);}catch(e){}if(s&&s.used)done.push(`<li><b>${esc(MC_MD_WHAT[k][0])}</b> <span class="hint">· with mandate</span></li>`);}
  if(sv)for(const x of sv.done)done.push(x);
  let tail='';if(ex&&landed)tail+=`<h4 class="lbl-h">The expedition</h4>${ex}`;if(nt)tail+=`<h4 class="lbl-h">The first night</h4>${nt}`;
  const dn=done.length+(ex&&landed?1:0)+(nt?1:0);
  const doneSec=dn?spSec('done','Done so far',dn===1?'one thing':dn+' things',(done.length?`<ul class="mc-done">${done.join('')}</ul>`:'')+tail,'mc-done'):'';
  const staff=mcMdLink(n,'mcStaff',now);
  return `<section class="section mc-agency" id="mc-agency" aria-labelledby="mc-h"><p class="eyebrow">Mission Control · Director Dr. Lyra Okafor</p><h2 class="h2" id="mc-h">${esc(w.a.nm)}</h2>
    <p class="hint mc-status">${has?'Working from Mission Control':'Working from a borrowed classroom'} · ${act.length} of ${slots} mission ${slots===1?'slot':'slots'} in use${!has&&!w.md.c1?' · Mission Control adds a second':''}${staff?' · '+staff:''}</p>${mcMdOpen(n,'mcStaff',now)}
    ${teams}${mcStoryLine(n,now)}<h3 class="lbl-h" id="mc-under">Under way</h3>${mcUnderHTML(n,now)}${next}${more}${secs}${doneSec}${msg}</section>`;
}
/* a mandate spend beside the mission it hurries (the relay, the launch preparation) or the slots line (a second staff):
   a link, and its card with the two schedules and the confirmation once asked */
const MC_MD_FOR={relay:'mcRelay',prep:'mcReview'};
function mcMdLink(n,k,now){let s=null;try{s=mcMdState(n,k,now);}catch(e){}if(!s||s.used)return '';const open=S.mcAsk===k;
  return `<button type="button" class="linkish small mc-md-l" data-act="${open?'mc-md-no':'mc-md-ask'}" data-k="${k}" aria-expanded="${open}">Faster with mandate · ${mdCost(n,k)}</button>`;}
function mcMdOpen(n,k,now){return S.mcAsk===k&&mcMdLink(n,k,now)?mcMdCard(n,k,now):'';}
function mcMdFor(n,mk,now){const k=MC_MD_FOR[mk];if(!k)return '';const l=mcMdLink(n,k,now);return l?`<span class="mc-md-for">${l}</span>${mcMdOpen(n,k,now)}`:'';}
/* everything with a clock, in one list by the time it is ready: missions, the second dish, the tracking station's
   queue, the agency's buildings and the wonder in your cities, the outpost's building and the colonies' buildings */
const MC_UW_B=['mctrl','dsts','robo','crewc','spaceport','observ','lunar'];
function mcUnderItems(n,now){
  const w=mcOf(n),it=[];if(!w||!w.a)return it;const left=d=>`<span data-live="mc-left" data-d="${d}">${fmtDur(d-now)}</span>`;
  for(const m of mcDesk(n,now)){const M=mcDef(m.k),rk=mcRepKind(m.k),secs=mcRepSecs(m.k);
    it.push([m.d,`<li><span class="mc-job-h"><b>${esc(rk?cap1(M.n.replace(/^An? /,''))+' · '+(secs.length===1?mcSecName(secs[0]):secs.length+' sectors'):M.n)}</b><span class="chip">${esc(MC_TEAMS[mcTeamOf(m.k)].n)}</span></span><span class="hint">Ready in ${left(m.d)}.${rk?` It charts ${secs.length===1?'the sector':secs.map(mcSecName).join(', ')} in detail.`:M.rv?' When it is done the chart shows '+esc(M.rv)+'.':MC_XS[m.k]?' It charts more of the Moon in detail.':''}${m.k==='relay'&&!mcHas(n,'dsts',now)?' Its data needs a Deep Space Tracking Station to receive it.':''}</span>${mcLive(m.s,m.d)}${mcMdFor(n,m.k,now)}</li>`]);}
  if(w.dh&&w.dh.d>now)it.push([w.dh.d,`<li><span class="mc-job-h"><b>A second dish</b><span class="chip">Tracking station</span></span><span class="hint">Ready in ${left(w.dh.d)}. Single-sector surveys then get a lane and a queue of their own.</span>${mcLive(w.dh.s,w.dh.d)}</li>`]);
  for(const x of mcLane(n,now)){const wait=x.s>now;
    it.push([x.d,`<li class="mc-qi"><span class="mc-job-h"><b>Survey · ${esc(mcSecName(mcRepSecs(x.k)[0]))}</b><span class="chip">Survey queue</span></span><span class="hint">${wait?`Starts in ${fmtDur(x.s-now)}, ready in `:'Ready in '}${left(x.d)}.${wait?` <button type="button" class="linkish small" data-act="mc-unq" data-k="${x.k}">Remove</button>`:''}</span>${wait?'':mcLive(x.s,x.d)}</li>`]);}
  for(const c of cityList(n))for(const b of c.b||[])if(b&&MC_UW_B.includes(b.k)&&BUILDINGS[b.k]&&mcNum(b.d)&&b.d>now)
    it.push([b.d,`<li><span class="mc-job-h"><b>${esc(BUILDINGS[b.k].n)}</b><span class="chip">${b.k==='lunar'?'Wonder':'Building'}</span></span><span class="hint">Ready in ${left(b.d)}${c.nm?', in '+esc(c.nm):''}.</span>${mcNum(b.s)?mcLive(b.s,b.d):''}</li>`]);
  if(!(n.sp&&n.sp.moon)){let ob=null;try{ob=spOpBld(n);}catch(e){}if(ob&&ob.d>now)it.push([ob.d,`<li><span class="mc-job-h"><b>${esc(SP_BLDS.moon[ob.k].n)}</b><span class="chip">Outpost</span></span><span class="hint">Ready in ${left(ob.d)}.</span>${mcLive(ob.s,ob.d)}</li>`]);}
  for(const id of ['moon','mars']){let col=null;try{col=spMyCol(SPB[id]);}catch(e){}if(!col)continue;
    for(const b of col.blds)if(b.d>now)it.push([b.d,`<li><span class="mc-job-h"><b>${esc(SP_BLDS[id][b.k].n)}</b><span class="chip">${id==='moon'?'On the Moon':'On Mars'}</span></span><span class="hint">Ready in ${left(b.d)}.</span>${mcLive(b.s,b.d)}</li>`]);}
  return it.sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
}
function mcUnderHTML(n,now){const it=mcUnderItems(n,now);return it.length?`<ul class="mc-jobs">${it.join('')}</ul>`:'<p class="hint">Nothing is under way.</p>';}
/* charting the Moon: how far the chart has come and the next reward, the tracking station's second dish, the campaigns
   still to fly and the finds; {sum, body, done: the campaigns charted} or null before the relay or the station */
function mcSurveyParts(n,now){
  const w=mcOf(n);if(!w||!w.a)return null;const dsts=mcHas(n,'dsts',now);if(!dsts&&!mcDone(n,'relay',now))return null;
  const st=stockNow(n,now),ch=mcCharted(n,now),nx=MC_CHART_MS.find(x=>ch<x[0]),q=w.dh&&w.dh.d<=now?mcLane(n,now):null;
  let h=`<p class="hint">${fmt0(ch)} of ${MC_SEC} sectors charted in detail.${nx?` At ${nx[0]}: ${esc(nx[1])}.`:' Every sector is charted.'} Select a sector on the survey chart to chart it, with a block, a strip or a traverse around it. <button type="button" class="linkish small" data-act="sp-jump" data-sub="map" data-layer="survey">Open the survey chart</button></p>`;
  if(dsts){
    if(!w.dh){const miss=lacking(MC_DISH.cost,st);
      h+=`<div class="mc-dish"><p><b>A second dish</b> <span class="hint">Single-sector surveys get a lane of their own at the tracking station, with a queue of up to ${MC_QUEUE}. They no longer need Science & Survey or a mission slot, and run one after another while you are away.</span></p><div class="mc-next-a"><button type="button" class="btn small-btn" data-act="mc-dish"${miss.length?' disabled':''}>Build it: ${fmtDur(MC_DISH.h*3600e3)}</button>${mcNextCost(MC_DISH.cost,st)}</div></div>`;}
    else if(w.dh.d>now)h+=`<p class="hint">The second dish is being built: it is listed under Under way.</p>`;
    else h+=`<p class="hint">The tracking station’s queue holds ${q.length} of ${MC_QUEUE}, listed under Under way. Select sectors on the survey chart to add them.</p>`;
  }
  /* the campaigns: the next of each chain once the relay or the polar survey has flown; those charted go to Done so far */
  const camp=MC_XS_KEYS.filter(k=>{const X=MC_XS[k];if(!(X.cols?mcDone(n,'relay',now):mcDone(n,'polar',now)))return false;
    return mcDone(n,k,now)||!!w.ms[k]||X.need.every(q=>!(q.startsWith('m:')&&MC_XS[q.slice(2)])||mcDone(n,q.slice(2),now));});
  const open=camp.filter(k=>!mcDone(n,k,now)),done=camp.filter(k=>mcDone(n,k,now)).map(k=>`<li><b>${esc(MC_XS[k].n)}</b> <span class="hint">· charted</span></li>`);
  if(open.length)h+=`<p class="hint mc-camp-h"><b>Survey campaigns.</b> Each charts a wide stretch of the Moon at once, and opens the next.</p><ul class="mc-avail mc-camp">${open.map(k=>{const X=MC_XS[k],run=w.ms[k]&&w.ms[k].d>now,p=run?'':mcStartProblem(n,k,now);
    return `<li><b>${esc(X.n)}</b><span class="hint">${esc(X.d)} ${esc(MC_TEAMS[X.tm].n)}, ${fmtDur(X.h*3600e3)}.</span>${run?`<span class="hint">Under way: ready in <span data-live="mc-left" data-d="${w.ms[k].d}">${fmtDur(w.ms[k].d-now)}</span>.</span>`:`<span class="opt-c">${mcCostHTML(X.cost,st)}</span>${p?`<span class="hint">${esc(p)}</span>${mcFundFor(n,p)}`:`<button type="button" class="btn ghost small-btn" data-act="mc-start" data-k="${k}">Start: ${fmtDur(X.h*3600e3)}</button>`}`}</li>`;}).join('')}</ul>`;
  const fd=mcFinds(n,now),wait=fd.filter(f=>!f.got);
  if(fd.length){const sum={};for(const f of wait)for(const [r,v] of Object.entries(MC_FINDS[f.k].g))sum[r]=(sum[r]||0)+v;
    h+=`<div class="mc-finds" id="mc-finds"><p><b>Finds on the chart</b> <span class="hint">${fd.length} found, ${fd.length-wait.length} brought home.</span></p>${wait.length?`<ul class="mc-fl">${wait.slice(0,6).map(f=>`<li><b>${esc(MC_FINDS[f.k].n)}</b> <span class="hint">${esc(mcSecName(f.s))} · ${esc(costText(MC_FINDS[f.k].g))}</span></li>`).join('')}${wait.length>6?`<li class="hint">and ${wait.length-6} more</li>`:''}</ul><button type="button" class="btn small-btn" data-act="mc-home" data-s="all">Bring ${wait.length===1?'it':'them all'} home: ${esc(costText(sum))}</button>`:''}</div>`;}
  const sum=[`${fmt0(ch)} of ${MC_SEC} charted`];if(q)sum.push(`queue ${q.length} of ${MC_QUEUE}`);if(wait.length)sum.push(`${wait.length} ${wait.length===1?'find':'finds'} to bring home`);
  return {sum:sum.join(' · '),body:h,done};
}
/* a team a mission is waiting for: the button that funds it, beside the reason */
function mcFundFor(n,p){const m=/^Fund the (.+) team first\.$/.exec(p||'');if(!m)return '';const k=MC_TEAM_KEYS.find(x=>MC_TEAMS[x].n===m[1]);if(!k)return '';const T=MC_TEAMS[k],miss=lacking(T.cost,stockNow(n,mcNow()));
  return ` <button type="button" class="btn ghost small-btn" data-act="mc-fund" data-t="${k}"${miss.length?' disabled':''}>Fund ${esc(T.n)} · ${esc(costText(T.cost))}</button>`;}
/* the selected sector on the chart: what is there, and every way to chart it from here */
function mcSecInfo(n,now,sel,L){
  const w=mcOf(n),lv=L[sel],st=stockNow(n,now),fk=lv>=2?mcFindAt(n,sel):'';
  let h=`<p><b>${mcSecName(sel)}</b> <span class="hint">${lv===2?'charted':lv===1?'seen from orbit':'uncharted'}${mcSiteSecs(n).includes(sel)&&mcDone(n,'polar',now)?' · a candidate landing site':''}${MC_NEAR[0]<=sel%MC_SX&&sel%MC_SX<=MC_NEAR[1]?' · near side':' · far side'}</span></p>`;
  if(fk)h+=`<p class="mc-find"><b>${esc(MC_FINDS[fk].n)}</b> <span class="hint">${esc(MC_FINDS[fk].d)}</span> ${mcBitsGet(w&&w.fc,sel)?'<span class="chip on">Brought home</span>':`<button type="button" class="btn small-btn" data-act="mc-home" data-s="${sel}">Bring it home: ${esc(costText(MC_FINDS[fk].g))}</button>`}</p>`;
  if(!w||!w.a)return h;
  const rows=[],btn=(k,t)=>`<button type="button" class="btn ghost small-btn" data-act="mc-start" data-k="${k}">${esc(t)}</button>`;
  const row=(k,label,go,all)=>{const D=mcDef(k);if(!D)return;const p=mcStartProblem(n,k,now);
    if(/already charted|^Unknown/.test(p)||(/^Needs /.test(p)&&!all))return;
    rows.push(`<li><b>${esc(label)}</b><span class="hint">${esc(D.d||'')}</span><span class="opt-c">${mcCostHTML(mcCost(n,k),st)}</span>${p?`<span class="hint">${esc(p)}</span>${mcFundFor(n,p)}`:btn(k,go)}</li>`);};
  if(lv<2){const lane=mcDish(n,now);row('sc'+sel,'Survey this sector',lane?`Add to the queue: ${fmtDur(mcHours(n,'sc'+sel)*3600e3)}`:`Survey this sector: ${fmtDur(MC_SCAN.h*3600e3)}`,1);}
  const wf=mcWfKey(sel);if(wf)row(wf,'Wide-field survey: '+list(mcRepSecs(wf).map(mcSecName)),`Start: ${fmtDur(MC_SV.wf.h*3600e3)}`);
  const os=mcOsKey(sel);row(os,`Mapping orbiter: the ${+os.slice(2)>=MC_SX?'southern':'northern'} half of this meridian, ${MC_SY/2} sectors`,`Start: ${fmtDur(MC_SV.os.h*3600e3)}`);
  if(lv>=2){const dirs=[['n','North'],['e','East'],['s','South'],['w','West']].map(([d,t])=>{const k='tv'+sel+d;if(!mcRepSecs(k).length)return null;const p=mcStartProblem(n,k,now);return /already charted/.test(p)?null:{k,t,p};}).filter(Boolean);
    if(dirs.length&&!dirs.every(x=>/^Needs /.test(x.p))){const p=dirs.find(x=>x.p)&&dirs.every(x=>x.p)?dirs[0].p:'';
      rows.push(`<li><b>Rover traverse from here, three sectors on</b><span class="hint">${esc(MC_SV.tv.d)} ${fmtDur(MC_SV.tv.h*3600e3)}.</span><span class="opt-c">${mcCostHTML(MC_SV.tv.cost,st)}</span>${p?`<span class="hint">${esc(p)}</span>`:`<span class="mc-dirs">${dirs.filter(x=>!x.p).map(x=>btn(x.k,x.t)).join('')}</span>`}</li>`);}}
  const site=mcSecSite(sel);
  if(lv>=2&&site>=0&&site!==mcPrefTile(n)&&mcPrefOk(n,site,now))rows.push(`<li><b>Land here</b><span class="hint">${esc(cap1(spWhere(SPB.moon,site)))}, ${esc(spTName(SPB.moon,site).toLowerCase())}: the best ground in this sector for a landing.</span><button type="button" class="btn ghost small-btn" data-act="mc-pref" data-c="${site}">Make it the preferred landing site</button></li>`);
  else if(lv>=2&&site>=0&&site===mcPrefTile(n)&&mcDone(n,'polar',now)&&!(n.sp&&(n.sp.moon||n.sp.op)))rows.push(`<li><b>Your preferred landing site</b><span class="hint">${esc(cap1(spWhere(SPB.moon,site)))}.</span></li>`);
  return h+(rows.length?`<ul class="mc-avail mc-sec-opts">${rows.join('')}</ul>`:'');
}
/* candidate landing sites, once the polar survey has found them */
function mcSitesHTML(n,now){
  if(!mcDone(n,'polar',now)||(n.sp&&(n.sp.moon||n.sp.op)))return '';const w=mcOf(n),sites=mcSites(n),pf=mcPrefTile(n),B=SPB.moon,acc=spAccess(n,'moon',now);
  return `<ul class="mc-sites">${sites.map((c,i)=>{if(c<0)return '';const p=acc?spLandProblem(B,c):'',t=spTName(B,c);
    return `<li class="${c===pf?'on':''}"><b>${esc(cap1(spWhere(B,c)))}</b><span class="hint">${esc(t)}${i===1?' · the backup zone':''}${c===pf?' · preferred':''}${p&&acc?' · '+esc(p):''}</span>${c===pf?'':`<button type="button" class="linkish small" data-act="mc-pref" data-c="${c}">Make it the preferred site</button>`}</li>`;}).join('')}${pf>=0&&!sites.includes(pf)?(()=>{const p=acc?spLandProblem(B,pf):'';return `<li class="on"><b>${esc(cap1(spWhere(B,pf)))}</b><span class="hint">${esc(spTName(B,pf))} · ${esc(mcSecName(mcSecOf(pf)))}, chosen from the chart · preferred${p?' · '+esc(p):''}</span></li>`;})():''}</ul><p class="hint">Any sector charted in detail can hold the preferred site: select it on the chart.</p>`;
}
/* the expedition: its name, crew, cargo and the wonder's real progress (from chapter XII's moment on) */
function mcExpHTML(n,now){
  if(mcCr(n,now)<1&&!mcDone(n,'plan',now))return '';const w=mcOf(n),crew=mcCrew(n),b=mcLunarBld(n);
  const nm=w.xn||'',edit=S.mcXnEdit;
  return `${edit?`<form class="mc-xn" data-act="mc-xn"><label class="lbl" for="mc-xn">Name the expedition</label><input class="input" id="mc-xn" maxlength="40" value="${esc(nm)}"><button class="btn small-btn" type="submit">Save</button></form>`:`<p><b>${esc(nm||'Not yet named')}</b> <button type="button" class="linkish small" data-act="mc-xn-edit">${nm?'Rename':'Name it'}</button></p>`}
    <ul class="mc-crew">${crew.map(c=>`<li><span class="hint">${esc(c.role)}</span> ${esc(c.nm)}</li>`).join('')}</ul>
    <p class="hint">Cargo: ${esc(list(mcManifest(n)))}.</p>
    ${b?(b.d>now?`<p class="hint">The Lunar Colony: ready in ${fmtDur(b.d-now)}.</p>${mcLive(b.s,b.d)}`:'<p class="hint">The Lunar Colony is complete.</p>'):''}
    <p class="hint">Launch preparation: ${mcDone(n,'prep',now)?'done. The cargo goes down with the crew.':w.ms.prep?`ready in ${fmtDur(w.ms.prep.d-now)}.`:'not started.'}</p>`;
}
/* after the landing: the lit habitat, the first night's log, the Gazette, the keepsake */
function mcNightHTML(n,now){
  const w=mcOf(n);if(!w||!w.ld||!n.sp||!n.sp.moon)return '';const col=spMyCol(SPB.moon),crew=mcCrew(n),cargo=mcManifest(n);
  const hab=`<svg class="mc-hab" viewBox="0 0 120 64" role="img" aria-label="The habitat, lit on its first night"><rect width="120" height="64" fill="#0b1214"/><circle cx="96" cy="14" r="7" fill="#7fb2d6"/><path d="M0 52Q30 44 60 50T120 48V64H0Z" fill="#3c4241"/><path d="M34 50V38Q34 28 48 28H62Q76 28 76 38V50Z" fill="#cdc6b4"/><rect x="50" y="36" width="10" height="14" fill="#f6c945"/><circle cx="41" cy="40" r="3" fill="#f6c945"/><circle cx="69" cy="40" r="3" fill="#f6c945"/><path d="M84 50V30" stroke="#e1ebe7"/><rect x="84" y="30" width="10" height="6" fill="#e2b84a"/></svg>`;
  return `<div class="mc-night">${hab}<div><p class="mc-gz"><span class="eyebrow">The Lunar Gazette</span><b>${esc(n.name)} lands its first crew on the Moon</b></p>
    <p class="hint">Log, first night: ${esc(crew[0].nm)} reports all four crew well, the habitat warm and the lamp on. Unloaded: ${esc(list(cargo))}.${w.ld.p?' The prepared cargo went down with them.':''}</p>
    <p class="hint">${col?esc(col.nm)+', ':''}${esc(spWhere(SPB.moon,w.ld.c))}. A keepsake waits in the Museum’s Collection.</p></div></div>`;
}
/* the chart: the nation's own survey of the Moon, black until seen */
function mcChartBox(n,now){
  const L=mcReveal(n,now),seen=L.filter(v=>v>0).length,sel=S.mcSec,acc=spAccess(n,'moon',now);
  const info=Number.isInteger(sel)&&sel>=0&&sel<MC_SEC?`<div class="mc-sec" id="mc-sec">${mcSecInfo(n,now,sel,L)}</div>`:'';
  return `<section class="section mc-chart" id="mc-chart" aria-labelledby="mc-ch-h"><h2 class="h2" id="mc-ch-h">The survey chart</h2>
    <p class="hint">${seen?`${seen} of ${MC_SEC} sectors seen, ${L.filter(v=>v>1).length} charted in detail. Every mission adds to it.`:'Nothing seen yet. The first image lights a narrow crescent.'} ${acc?'Your agency’s own survey, apart from the shared map under Colonies: keep charting, for the finds and the rewards.':'The shared map of the Moon, under Colonies, opens with the Lunar Colony.'}</p>
    ${spBox(SPB.moon,'chart')}<div class="map-legend mc-legend"><span class="lg"><i class="mc-sw0"></i>Uncharted</span><span class="lg"><i class="mc-sw1"></i>Seen from orbit</span><span class="lg"><i class="mc-sw2"></i>Charted</span><span class="lg"><i class="mc-sw3"></i>Landing site</span><span class="lg"><i class="mc-sw4"></i>Find</span></div>${info||'<p class="hint">Select a sector to see what is there and how to chart it.</p>'}</section>`;
}
spView=(f=>function(now){
  const n=S.nation;now=now||mcNow();
  if(!n||n.npc||OBS||cellOf(n.loc)<0||S.spBody==='mars'||S.spBody==='belt')return f.apply(this,arguments);
  const h=f.apply(this,arguments),ag=mcAgencyHTML(n,now),w=mcOf(n);
  /* with the Lunar Colony done the shared map takes the page, and the agency's own chart follows it */
  if(spAccess(n,'moon',now))return h.replace('<div class="map-layout sp-layout">',()=>ag+'<div class="map-layout sp-layout">')+(w&&w.a?mcChartBox(n,now):'');
  return h.replace('<div class="sp-teaser mc-tz">',m=>ag+mcChartBox(n,now)+m);
})(spView);
spTeaser=(f=>function(n,now){
  const h=f.apply(this,arguments);if(!n||n.npc||OBS||cellOf(n.loc)<0)return h;
  return h.replace(spBox(SPB.moon,'teaser'),'').replace('<div class="sp-teaser">','<div class="sp-teaser mc-tz">');
})(spTeaser);
/* the landing panel offers the preferred site first, and the surveyed alternatives if it is taken */
spPanel=(f=>function(B,now){
  const h=f.apply(this,arguments),n=S.nation,w=mcOf(n);now=now||mcNow();
  if(B.id!=='moon'||!w||!w.a||spMyCol(B)||!mcDone(n,'polar',now))return h;
  const sites=mcSites(n),pf=mcPrefTile(n),ok=c=>c>=0&&!spLandProblem(B,c),alt=sites.filter(c=>c!==pf&&ok(c));
  const pp=pf>=0?spLandProblem(B,pf):'Choose a site.';
  const box=`<div class="mc-land"><p class="eyebrow">Mission Control</p><p><b>Preferred site:</b> ${esc(cap1(spWhere(B,pf)))}${pp?` <span class="hint">· ${esc(pp)}</span>`:''}</p>
    ${pp?(alt.length?`<p class="hint">Surveyed alternatives:</p><ul class="mc-alt">${alt.map(c=>`<li>${esc(cap1(spWhere(B,c)))} <button type="button" class="linkish small" data-act="mc-sel" data-c="${c}">Select</button></li>`).join('')}</ul>`:'<p class="hint">No surveyed site is free: choose any tile on the map, as usual.</p>')
      :`<button type="button" class="linkish small" data-act="mc-sel" data-c="${pf}">Select it on the map</button>`}
    <p class="hint">The crew${w.xn?' of '+esc(w.xn):''} and the cargo go wherever you land.${mcDone(n,'prep',now)?' Their prepared cargo gives the colony two more expansion points.':''}</p></div>`;
  return h.replace('<h3 class="sp-ph">Choose a landing site</h3>',m=>m+box);
})(spPanel);
/* the colony takes the expedition's name, when it has one */
spLand=(f=>function(B,c){
  const r=f.apply(this,arguments),n=S.nation,w=mcOf(n);
  if(r&&B.id==='moon'&&w&&w.xn&&n.sp&&n.sp.moon&&!n.sp.moon.nmSet){const m=clone(n);m.sp.moon.nm=w.xn.slice(0,32);commit(m);render();}
  return r;
})(spLand);

/* ── drawing the chart: the real Moon underneath, a mask per sector on top; labels and details only where charted ── */
let MC_CHART=null;/* the levels while a chart canvas draws */
const mcChartCv=cv=>cv&&cv.dataset.mode==='chart';
function mcLv(c){if(!MC_CHART||c<0)return 2;return MC_CHART[mcSecOf(c)];}
function mcMask(g,B,s,ox,oy,L,sites,fd,busy){
  const k=8,cv=document.createElement('canvas');cv.width=MC_SX*k;cv.height=MC_SY*k;const q=cv.getContext('2d');
  for(let j=0;j<MC_SY;j++)for(let i=0;i<MC_SX;i++){const lv=L[j*MC_SX+i];if(lv===2)continue;q.fillStyle=lv===1?'rgba(3,6,7,.5)':'rgba(3,6,7,1)';q.fillRect(i*k,j*k,k,k);}
  g.save();g.imageSmoothingEnabled=true;g.drawImage(cv,ox,oy,MC_SX*MC_ST*HEX_W*s,MC_SY*MC_ST*1.5*HEX_R*s);
  /* the candidate sites, once found, and a preferred site chosen from the chart: a ring on the chart */
  for(const c of sites){if(c<0)continue;const x=spX(B,c)*s+ox,y=spY(B,c)*s+oy;g.beginPath();g.arc(x,y,Math.max(6,HEX_R*s*1.4),0,Math.PI*2);g.strokeStyle='#e2b84a';g.lineWidth=2;g.stroke();}
  const sw=MC_ST*HEX_W*s,sh=MC_ST*1.5*HEX_R*s;
  /* sectors being surveyed or waiting in the queue: a dashed outline */
  g.setLineDash([5,4]);g.strokeStyle='#e2b84a';g.lineWidth=1.4;for(const c of busy||[]){const i=c%MC_SX,j=Math.floor(c/MC_SX);g.strokeRect(ox+i*sw+2,oy+j*sh+2,sw-4,sh-4);}g.setLineDash([]);
  /* finds: a gold diamond in the corner of the sector, hollow once brought home */
  const r=clamp(sw*0.08,4,9);
  for(const f of fd||[]){const i=f.s%MC_SX,j=Math.floor(f.s/MC_SX),x=ox+(i+1)*sw-r*1.8,y=oy+j*sh+r*1.8;
    g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*0.75,y);g.lineTo(x,y+r);g.lineTo(x-r*0.75,y);g.closePath();
    g.fillStyle=f.got?'rgba(3,6,7,.55)':'#f6c945';g.fill();g.strokeStyle=f.got?'#cdc6b4':'#3b2a05';g.lineWidth=1.2;g.stroke();}
  g.restore();
}
spDraw=(f=>function(cv){
  if(!mcChartCv(cv)||!S.nation)return f.apply(this,arguments);
  const now=mcNow();MC_CHART=mcReveal(S.nation,now);
  try{return f.apply(this,arguments);}finally{MC_CHART=null;}
})(spDraw);
spMarks=(f=>function(cv,g,B,W,P,s,lod,x0,y0,x1,y1){
  if(!mcChartCv(cv))return f.apply(this,arguments);
  const hv=+(cv.dataset.hover||-1),sel=S.mcSec;
  if(hv>=0){g.beginPath();spHex(B,g,hv,HEX_R);g.closePath();g.strokeStyle=P.ink;g.lineWidth=1.6/s;g.stroke();}
  if(Number.isInteger(sel)&&sel>=0){const i=sel%MC_SX,j=Math.floor(sel/MC_SX);g.strokeStyle='#e2b84a';g.lineWidth=2.4/s;g.strokeRect(i*MC_ST*HEX_W,j*MC_ST*1.5*HEX_R,MC_ST*HEX_W,MC_ST*1.5*HEX_R);}
})(spMarks);
spLabels=(f=>function(cv,g,B,W,P,s,ox,oy,w,h,lod,teaser){
  if(!mcChartCv(cv)||!MC_CHART)return f.apply(this,arguments);
  const n=S.nation,now=mcNow(),sites=mcDone(n,'polar',now)?mcSites(n).slice():[],pf=mcPrefTile(n),mw=mcOf(n);
  if(sites.length&&pf>=0&&!sites.includes(pf)&&!(n.sp&&(n.sp.moon||n.sp.op)))sites.push(pf);
  const busy=mw?Object.keys(mw.ms).filter(k=>mw.ms[k].d>now&&mcRepKind(k)).flatMap(mcRepSecs):[];
  mcMask(g,B,s,ox,oy,MC_CHART,sites,mcFinds(n,now),busy);
  /* names only in charted sectors, and no colonies: this is the nation's own survey */
  const keepF=spFeatures,keepW=W.cols,keepO=W.order;
  try{spFeatures=BB=>keepF(BB).filter(x=>MC_CHART[Math.floor(Math.floor(x.Y/0.866)/MC_ST)*MC_SX+Math.floor(x.X/MC_ST)]===2);W.cols=[];W.order=[];W.orderV=W.ver;
    return f.call(this,cv,g,B,W,P,s,ox,oy,w,h,0,teaser);}
  finally{spFeatures=keepF;W.cols=keepW;W.order=keepO;}
})(spLabels);
spMini=(f=>function(cv,B,W,v,s){
  const r=f.apply(this,arguments);if(!mcChartCv(cv)||!MC_CHART)return r;
  const m=cv.parentElement&&cv.parentElement.querySelector('canvas.sp-mini');if(!m||!m._k||m.style.visibility==='hidden')return r;
  const g=m.getContext('2d'),dpr=Math.min(2,window.devicePixelRatio||1);g.setTransform(dpr,0,0,dpr,0,0);
  const k=m._k.k;for(let j=0;j<MC_SY;j++)for(let i=0;i<MC_SX;i++){const lv=MC_CHART[j*MC_SX+i];if(lv===2)continue;g.fillStyle=lv?'rgba(3,6,7,.5)':'#030607';g.fillRect(m._k.ox+i*MC_ST*HEX_W*k,m._k.oy+j*MC_ST*1.5*HEX_R*k,MC_ST*HEX_W*k+0.5,MC_ST*1.5*HEX_R*k+0.5);}
  return r;
})(spMini);
spTip=(f=>function(cv,c,e,tip){
  if(!mcChartCv(cv))return f.apply(this,arguments);if(!tip)return;if(c<0){tip.hidden=true;return;}
  const B=SPB.moon,L=mcReveal(S.nation,mcNow()),lv=L[mcSecOf(c)],i=mcSecOf(c)%MC_SX,j=Math.floor(mcSecOf(c)/MC_SX),sec='Sector '+String.fromCharCode(65+j)+(i+1);
  const fk=lv===2?mcFindAt(S.nation,mcSecOf(c)):'';
  mapShowTip(cv,e,tip,lv===2?spTName(B,c):lv===1?'Seen from orbit':'Uncharted',lv===2?sec+' · '+spWhere(B,c)+(fk?' · '+MC_FINDS[fk].n.toLowerCase():''):sec+(lv===1?' · '+spTName(B,c).toLowerCase():' · nothing seen here yet'));
})(spTip);
spClick=(f=>function(cv,c){
  if(!mcChartCv(cv))return f.apply(this,arguments);
  S.mcSec=c>=0?mcSecOf(c):null;render();
})(spClick);
/* the live parts of the Space page: time left on each job, and the next step's button once the stockpile can pay */
setInterval(()=>{if(S.view!=='space'||document.hidden)return;const now=mcNow();
  document.querySelectorAll('[data-live="mc-left"]').forEach(el=>{el.textContent=fmtDur(Math.max(0,+el.dataset.d-now));});
  const n=S.nation,w=mcOf(n);if(!w||!w.a)return;const ae=document.activeElement,typing=ae&&/^mc-/.test(ae.id||'');
  if(Object.values(w.ms).concat(w.dh?[w.dh]:[]).some(m=>m.d<=now&&m.d>now-2100)){if(!typing)render();return;}
  const wait=document.querySelector('.mc-next button[disabled][data-act^="mc-"]');
  if(wait&&!typing){const k=wait.dataset.k,t=wait.dataset.t,cost=wait.dataset.act==='mc-start'&&k?mcCost(n,k):wait.dataset.act==='mc-fund'&&MC_TEAMS[t]?MC_TEAMS[t].cost:null;
    if(cost&&!lacking(cost,stockNow(n,now)).length)render();}
},2000);

/* ── clicks and forms ── */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(!/^mc-/.test(a))return;
  if(a==='mc-fund'){mcFund(el.dataset.t);return;}
  if(a==='mc-start'){mcStart(el.dataset.k);return;}
  if(a==='mc-unq'){mcUnqueue(el.dataset.k);return;}
  if(a==='mc-dish'){mcDishBuild();return;}
  if(a==='mc-home'){const n=S.nation,s=el.dataset.s;mcBringHome(s==='all'?mcFinds(n,mcNow()).map(f=>f.s):[+s]);return;}
  if(a==='mc-md-ask'){S.mcAsk=el.dataset.k;render();return;}
  if(a==='mc-md-no'){S.mcAsk=null;render();return;}
  if(a==='mc-md-yes'){mcSpend(el.dataset.k);return;}
  if(a==='mc-go-md'){S.spBody='moon';S.mcAsk=el.dataset.k;try{spSubSet('moon','mc');}catch(e){}go('space');setTimeout(()=>{const t=document.getElementById('mc-md-'+el.dataset.k)||document.getElementById('mc-agency');if(t)t.scrollIntoView({block:'center'});},60);return;}
  if(a==='mc-pref'){mcSetPref(+el.dataset.c);return;}
  if(a==='mc-sel'){const c=+el.dataset.c;S.spSel={b:'moon',c};S.spMsg='';spGoto(SPB.moon,c,10);render();return;}
  if(a==='mc-xn-edit'){S.mcXnEdit=true;render();const i=document.getElementById('mc-xn');if(i)i.focus();return;}
  if(a==='mc-build'){startBuild(el.dataset.c,el.dataset.k);if(S.view!=='space')return;S.mcMsg=S.cityMsg||'';S.cityMsg='';render();return;}
});
document.addEventListener('change',e=>{if(e.target&&e.target.name==='mc-team'){S.mcTeam=e.target.value;document.querySelectorAll('.mc-team').forEach(l=>l.classList.toggle('on',l.querySelector('input').checked));}});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='mc-nm')S.mcNm=e.target.value;});
document.addEventListener('submit',e=>{
  const f=e.target.closest&&e.target.closest('form.mc-found,form.mc-xn');if(!f)return;e.preventDefault();
  if(f.classList.contains('mc-found')){const t=f.querySelector('input[name="mc-team"]:checked');mcFound((f.querySelector('#mc-nm')||{}).value||'',t?t.value:S.mcTeam);S.mcNm=null;return;}
  mcSetXn((f.querySelector('#mc-xn')||{}).value||'');
});

/* ── the Edicts desk: a gold border and a label on every letter from Mission Control, in every government's version ── */
const mcTag=k=>`<span class="edict-story mc-tag">Mission Control · Letter ${roman(k+1)} of XIV</span>`;
issuesView=(f=>function(v,now){
  let h=f.apply(this,arguments);const n=S.nation;if(!mcOf(n))return h;
  const x=v.inbox.find(e=>mcK(e.id)>=0);if(!x)return h;const k=mcK(x.id);
  h=h.replace(new RegExp(`<li class="issue-item([^"]*)"><button class="issue-card" (data-act="open" data-id="${x.id}" data-at="${x.at}"><span class="edict-tags">)([\\s\\S]*?<span class="form-code">)Edictum [^·<]*`),
    (m,cls,a,b)=>`<li class="issue-item mc-item${cls}"><button class="issue-card mc-card" ${a}${mcTag(k)}${b}From Dr. Lyra Okafor, ${esc(x.mc&&x.mc.ag||'the space agency')} `);
  return h;
})(issuesView);
function mcLetterHTML(n,x){
  const c=x.mc,L=mcLetter(c),F=t=>esc(fill(t,n,x)),room=(c.bl||[]).includes('mctrl')?'Mission Control':'Room 11 (borrowed)';
  return `<div class="ws-letter mc-letter"><p class="ws-addr">Dr. Lyra Okafor<br>${esc(c.ag||'Office of Space Affairs (proposed)')}<br>${room}, ${esc(n.capital)}</p><p class="ws-to">${F(L.to)}</p>${L.paras.map(p=>`<p>${F(p)}</p>`).join('')}<p class="ws-sign">${esc(L.sign)}<span class="ws-name">Lyra Okafor</span><span class="hint">Director${c.ag?', '+esc(c.ag):''}</span></p></div>`;
}
function mcFileHTML(n,upto){
  const w=mcOf(n);if(!w||!w.c.length)return '';
  return `<ol class="ws-file">${w.c.slice(0,upto).map((r,i)=>`<li><span class="ws-fn" aria-hidden="true">${roman(i+1)}</span><span class="ws-fb"><b>${esc(MC_TITLES[i])}</b> <span class="ws-fo">${r.o===-1?'Proposal failed':'Answered'}${r.f?' · '+esc(cap1(WS_STORY.house[r.f])):''}</span>${r.x?`<span class="ws-fx">${esc(cap1(r.x))}${/[.!?…]$/.test(r.x)?'':'.'}</span>`:''}</span></li>`).join('')}</ol>`;
}
issueView=(f=>function(v){
  const id=S.openIssue,k=mcK(id),x=k>=0&&v.inbox.find(e=>e.id===id),n=S.nation;
  if(!x||!x.mc||!n)return f.apply(this,arguments);
  const was=x.mc.f!==fdFam(n)?`<p class="hint ws-gov">This letter was addressed to ${esc(WS_STORY.house[x.mc.f])}, before your change of government. It is decided as it arrived.</p>`:'';
  const file=k>0?`<details class="ws-more"><summary>The correspondence so far</summary>${mcFileHTML(n,k)}</details>`:'';
  return f.apply(this,arguments)
    .replace('<article class="paper edict">',`<article class="paper edict mc-paper">`)
    .replace(/<p class="form-code">[\s\S]*?<\/p>/,()=>`<p class="form-code">${mcTag(k)} Letters from Mission Control · ${esc(chamberOf(n).house)} of ${esc(n.name)} · ${annoOf(n)}</p>`)
    .replace(/<p class="issue-q">[\s\S]*?<\/p>/,()=>was+mcLetterHTML(n,x)+file)
    .replace(/<div class="issue-foot">[\s\S]*?<\/div>/,()=>`<div class="issue-foot"><button class="btn ghost" data-act="dismiss" data-id="${id}" aria-label="Veto: the proposal fails">Veto</button><span class="hint">A veto means the proposal fails. Dr. Okafor is told, the next letter remembers, and the agency can still fly the mission with ordinary funding.</span></div>`);
})(issueView);
resultView=(f=>function(){
  const r=S.result,k=r?mcK(r.id):-1,n=S.nation;
  if(k>=0&&!(r.ctx&&r.ctx.mc)&&MC_ACT&&MC_ACT.id===r.id)r.ctx=Object.assign({},r.ctx,{mc:MC_ACT.ctx});
  const c=k>=0&&r.ctx&&r.ctx.mc;if(k<0||!c||!n)return f.apply(this,arguments);
  const w=mcOf(n),nx=w&&!w.d&&w.c.length<MC_N?`<p class="hint ws-next">Letter ${roman(w.c.length+1)}, “${esc(MC_TITLES[w.c.length])}”, ${esc(mcWaitText(n,w.c.length,mcNow()))}.</p>`:w&&w.d?'<p class="hint ws-next">That was the last letter. The whole correspondence is on the Space page.</p>':'';
  return f.apply(this,arguments).replace('<article class="paper result edict">','<article class="paper result edict mc-paper">')
    .replace(/<p class="form-code">[\s\S]*?<\/p>/,()=>`<p class="form-code">${mcTag(k)} ${esc(chamberOf(n).form)} · ${annoOf(n,r.t)}, ${fmtTime(r.t)}</p>`)
    .replace(/(<p class="result-fx">[\s\S]*?<\/p>)/,m=>`${m}<div class="ws-out mc-out"><h2 class="lbl-h">From Mission Control</h2><p>${esc(fill(mcOutcome(c,r.o),n,{mc:c}))}</p>${nx}<p><button type="button" class="linkish small" data-act="go" data-v="space">Open the Space page</button></p></div>`);
})(resultView);
/* covert operations never push a story letter off the desk */
/* (see cvApply: entries with x.mc are skipped like Willow Street's) */

/* ── the museum: the programme's keepsakes, earned by what it actually did ── */
{const D=(n,k)=>{try{return mcDone(n,k,Date.now());}catch(e){return false;}},W=n=>mcOf(n)||mcBlank();
  const s={id:'mc-lunar',n:'The Lunar Programme',d:'Kept by Dr. Lyra Okafor in a biscuit tin, then by the museum in a better one.',u:[],fx:{sci:1},items:[
  ['mc-print','The First Print','scroll','#C9C3B2','c','A photograph of a thin crescent Moon, with the thumbprint of the person who could not wait for it to dry.','Bring back your space agency’s first image of the Moon.',colF(n=>!!W(n).a&&(D(n,'scope')||D(n,'cam')||D(n,'trk')))],
  ['mc-antenna','The Bent Antenna','statuette','#8E9AA0','u','Brought home from the first orbital pass, eleven minutes late and slightly the wrong shape.','Fly the first orbital pass around the Moon.',colF(n=>D(n,'orb'))],
  ['mc-farside','The Far-Side Chart','book','#4F5D73','u','The first chart of the side of the Moon nobody at home had seen. Drawn before lunch.','Relay the first images of the far side.',colF(n=>D(n,'relay'))],
  ['mc-rover','The Rover’s Last Report','ticket','#B5523A','r','Forty lines of telemetry and one photograph of a rock. The last line reads: “stopping here”.','Land your agency’s first rover.',colF(n=>D(n,'rover'))],
  ['mc-beacon','The Beacon’s Spare Bulb','lamp','#E9D27A','r','Packed in case the first one failed. It did not, so the spare came home.','Land the first uncrewed cargo and its beacon.',colF(n=>D(n,'cargo'))],
  ['mc-night','The First-Night Log','seal','#2A6F8F','l','Four signatures, one weather report (“none”) and a note about the kettle.','Land your agency’s crew on the Moon.',colF(n=>!!W(n).ld)],
  ['mc-lamp','The Classroom Lamp','lamp','#F6C945','l','Approved by Finance at the fourth time of asking, and left in Room 11 for the next team.','Read Dr. Okafor’s last letter, after the first night.',colF(n=>W(n).c.length>=MC_N)]]};
  COL_SETS.push(s);COL_SET_BY_ID[s.id]=s;s.items=s.items.map(([id,nm,g,c,r,l,h,q])=>{const a={id,set:s.id,n:nm,g,c,r,l,h,q};COL_ITEMS.push(a);COL_BY_ID[id]=a;return a;});}

/* ── charting the Moon pays: finds for the Museum, rewards at 40, 80, 120 and 160 sectors, and Every Sector ──
   MC_CHART_MS rows: [sectors charted in detail, what it brings, unlocks (src 'chart'), land credits]. The count is read
   at most once a minute per nation object (mcChartedNow), since unlocks and land credits are asked for often. */
const MC_CHART_MS=[[40,'the Selenographia card pattern and 2 land credits',['p-selene'],2],[80,'the Charted Moon, a charge for your arms and an emblem for your flag, and 2 land credits',['c-moonchart','e-moonchart'],2],
  [120,'the Tracking Dish map pin and 2 land credits',['pn-dish'],2],[MC_SEC,'Every Sector, a platinum achievement',[],0]];
const MC_CH_MEMO=new WeakMap();
function mcChartedNow(n){if(!n||n.npc||!mcOf(n))return 0;const t=Date.now(),m=MC_CH_MEMO.get(n);if(m&&t-m.t<60e3)return m.v;let v=0;try{v=mcCharted(n,t);}catch(e){}MC_CH_MEMO.set(n,{t,v});return v;}
const mcChartLand=n=>{const c=mcChartedNow(n);return MC_CHART_MS.reduce((a,x)=>a+(c>=x[0]?x[3]:0),0);};
landEarned=(f=>function(n){return f.apply(this,arguments)+mcChartLand(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+mcChartLand(n);})(earnedAt);
Object.assign(UNLOCKS,{'p-selene':{k:'pattern',n:'Selenographia',src:'chart'},'c-moonchart':{k:'charge',n:'Charted Moon',src:'chart'},'e-moonchart':{k:'emblem',n:'Charted Moon',src:'chart'},'pn-dish':{k:'pin',n:'Tracking dish',src:'chart'}});
EMBLEMS['e-moonchart']='Charted Moon';if(!CZ_EMBS.includes('e-moonchart'))CZ_EMBS.push('e-moonchart');CZ_CHB.moonchart='a charted Moon';
UNLOCK_SOURCES.push({earned:n=>{const c=mcChartedNow(n);return MC_CHART_MS.filter(x=>c>=x[0]).flatMap(x=>x[2]);},
  how:id=>{const x=MC_CHART_MS.find(x=>x[2].includes(id));return x?`Chart ${x[0]} of the Moon’s ${MC_SEC} sectors in detail at Mission Control.`:null;}});
uxUnlockInfo=(f=>function(id){return UNLOCKS[id]&&UNLOCKS[id].src==='chart'?{label:'View the survey chart',view:'space',target:'#mc-chart',setup:()=>{S.spBody='moon';}}:f.apply(this,arguments);})(uxUnlockInfo);
achDef('exp','mc-chart-all','p','Every Sector',`Chart all ${MC_SEC} of the Moon’s sectors in detail at Mission Control.`,MC_SEC,x=>{if(!achMc(x))return 0;let k=0;for(const v of mcReveal(x.n,x.now))if(v>=2)k++;return k;});
/* the Selenographia card pattern: a graticuled Moon on the right, the survey's sixteen by ten sectors on the left */
function mcSelPat(seed){
  const q=v=>(+v).toFixed(1),r=rng(seed||7),cx=830,cy=160,R=128,rad=Math.PI/180;
  let o=`<circle cx="${cx}" cy="${cy}" r="${R}"/><path d="M${cx-R},${cy}H${cx+R}M${cx},${cy-R}V${cy+R}" stroke-opacity=".45"/>`;
  for(const a of [30,60]){const dy=R*Math.sin(a*rad),hw=R*Math.cos(a*rad);o+=`<path d="M${q(cx-hw)},${q(cy-dy)}H${q(cx+hw)}M${q(cx-hw)},${q(cy+dy)}H${q(cx+hw)}" stroke-opacity=".45"/><ellipse cx="${cx}" cy="${cy}" rx="${q(R*Math.sin(a*rad))}" ry="${R}" stroke-opacity=".45"/>`;}
  for(let i=0;i<9;i++){const a=r()*Math.PI*2,d=Math.sqrt(r())*(R-24),cr=5+r()*14;o+=`<circle cx="${q(cx+Math.cos(a)*d)}" cy="${q(cy+Math.sin(a)*d)}" r="${q(cr)}"/>`;}
  const gx=70,gy=48,cs=24;
  for(let j=0;j<MC_SY;j++)for(let i=0;i<MC_SX;i++)if(r()<0.45)o+=`<rect x="${gx+i*cs+3}" y="${gy+j*cs+3}" width="${cs-6}" height="${cs-6}" fill="currentColor" fill-opacity=".22" stroke="none"/>`;
  for(let i=0;i<=MC_SX;i++)o+=`<path d="M${gx+i*cs},${gy}V${gy+MC_SY*cs}" stroke-opacity=".35"/>`;
  for(let j=0;j<=MC_SY;j++)o+=`<path d="M${gx},${gy+j*cs}H${gx+MC_SX*cs}" stroke-opacity=".35"/>`;
  return o;
}
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-selene')return f.apply(this,arguments);
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${mcSelPat(seed)}</g></svg>`;
})(czPatSVG);
/* the Charted Moon: a full Moon with its graticule and three craters */
czCharge=(f=>function(k,c,d,flat){
  if(k!=='moonchart')return f.apply(this,arguments);
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return czSil([['M50,14A36,36 0 1 1 49.99,14Z',0]],c,d,flat)
    +L('M14,50H86M19,32H81M19,68H81',1.1)+L('M50,14C34,26 34,74 50,86C66,74 66,26 50,14M50,14V86',1.1)
    +L('M33,40m-5,0a5,5 0 1 0 10,0a5,5 0 1 0 -10,0M64,60m-7,0a7,7 0 1 0 14,0a7,7 0 1 0 -14,0M58,28m-3,0a3,3 0 1 0 6,0a3,3 0 1 0 -6,0',1.6);
})(czCharge);
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-moonchart')return f.apply(this,arguments);const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge('moonchart',col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);
/* the Tracking Dish pin, lower right of the capital like the other pins */
const MC_DISH_P={dish:'M45,29C49,40 64,41 71,24C62,30 52,31 45,29Z',arm:'M58,35L63,21',mast:'M58,36V44',base:'M52,44H64V47H52Z'};
SHOP_PIN['pn-dish']=`<path d="${MC_DISH_P.mast}" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="${MC_DISH_P.base}" fill="#8e9aa0" stroke="currentColor" stroke-width="1"/><path d="${MC_DISH_P.dish}" fill="#e1ebe7" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><path d="${MC_DISH_P.arm}" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><circle cx="63.4" cy="20" r="1.8" fill="#e2b84a" stroke="currentColor" stroke-width=".8"/>`;
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-dish')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-18*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+16*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    const k=0.5*u;g.save();g.translate(bx-48*k,by-46*k);g.scale(k,k);g.lineJoin='round';g.lineCap='round';
    const dish=new Path2D(MC_DISH_P.dish),base=new Path2D(MC_DISH_P.base),line=p=>{const q=new Path2D(p);g.lineWidth=4.6;g.strokeStyle=M.col.sheet;g.stroke(q);g.lineWidth=2;g.strokeStyle=M.col.ink;g.stroke(q);};
    line(MC_DISH_P.mast);line(MC_DISH_P.arm);
    for(const [p,fc] of [[base,'#8e9aa0'],[dish,'#e1ebe7']]){g.lineWidth=4.2;g.strokeStyle=M.col.sheet;g.stroke(p);g.fillStyle=fc;g.fill(p);g.lineWidth=1.3;g.strokeStyle=M.col.ink;g.stroke(p);}
    g.fillStyle='#e2b84a';g.beginPath();g.arc(63.4,20,2,0,Math.PI*2);g.fill();
    g.restore();});
}});
/* the Museum: one curiosity for every kind of find brought home */
const mcGotKind=(n,k)=>{const w=mcOf(n);if(!w)return false;for(const s of mcBitsList(w.fc))if(mcFindAt(n,s)===k)return true;return false;};
{const s={id:'mc-finds',n:'Lunar Curiosities',d:'What Mission Control’s surveys found on the Moon and brought home, labelled in Dr. Okafor’s handwriting.',u:[],fx:{sci:1},items:[
  ['mc-f-tube','The Skylight Photograph','map','#3E4A55','u','A photograph straight down a hole in the Moon, with a scale bar that had to be redrawn twice.','Bring home a lava tube found on your survey chart.',colF(n=>mcGotKind(n,'tube'))],
  ['mc-f-met','A Meteorite, Twice Travelled','rock','#6E625A','c','It fell on the Moon three billion years ago, and onto a museum shelf last week.','Bring home a meteorite field found on your survey chart.',colF(n=>mcGotKind(n,'met'))],
  ['mc-f-he3','A Phial of Solar Wind','bottle','#B8B2A0','u','Grey dust that has been catching the solar wind for longer than there have been fish.','Bring home helium-rich regolith found on your survey chart.',colF(n=>mcGotKind(n,'he3'))],
  ['mc-f-glass','Orange Glass Beads','jar','#D98A2B','c','Marmalade-coloured beads of volcanic glass, kept, inevitably, in a marmalade jar.','Bring home orange glass beads found on your survey chart.',colF(n=>mcGotKind(n,'glass'))],
  ['mc-f-swirl','The Swirl Survey Sheet','scroll','#9FB3C8','r','A survey sheet traced over a pale curl on the dark plain, with a question mark in the margin.','Bring home a lunar swirl found on your survey chart.',colF(n=>mcGotKind(n,'swirl'))],
  ['mc-f-boulder','The Boulder’s Footprints','tablet','#7C7A70','u','A plaster cast of the tracks a boulder left on its way down a hill, a billion years ago.','Bring home a boulder track found on your survey chart.',colF(n=>mcGotKind(n,'boulder'))],
  ['mc-f-ice','A Frost Sample, Kept Cold','crystal','#9ED3E6','r','Ice from a crater floor that has never seen the Sun, in a flask that is checked every morning.','Bring home ice from a shadowed crater found on your survey chart.',colF(n=>mcGotKind(n,'ice'))],
  ['mc-f-peak','The Sundial of Eternal Light','compass','#E9D27A','l','A sundial from a summit where the Sun hardly ever sets. It has been telling the same time for a very long while.','Bring home a peak of eternal light found on your survey chart.',colF(n=>mcGotKind(n,'peak'))]]};
  COL_SETS.push(s);COL_SET_BY_ID[s.id]=s;s.items=s.items.map(([id,nm,g,c,r,l,h,q])=>{const a={id,set:s.id,n:nm,g,c,r,l,h,q};COL_ITEMS.push(a);COL_BY_ID[id]=a;return a;});}

/* ── the bell: a mission finished, and a letter on its way ── */
NOTIF_SOURCES.push((n,now)=>{
  const w=mcOf(n);if(!w||!w.a||n.npc)return [];const out=[],since=now-14*DAY;
  for(const k of Object.keys(w.ms)){const t=mcDoneAt(n,k,now);if(!(t>=since&&t<=now))continue;const rk=mcRepKind(k),secs=mcRepSecs(k),D=mcDef(k);
    out.push({t,k:'space',kl:'Space',txt:rk?`${D.n} is complete: ${secs.length===1?mcSecName(secs[0])+' is':secs.length+' sectors are'} charted.${secs.some(s=>mcFindAt(n,s))?' Something was found there: bring it home from the chart.':''}`:MC_XS[k]?`${D.n}: done. The chart shows more of the Moon in detail.`:`${D.n}: done.${D.rv?' The chart now shows '+D.rv+'.':''}`,go:'space'});}
  if(w.dh&&w.dh.d>=since&&w.dh.d<=now)out.push({t:w.dh.d,k:'space',kl:'Space',txt:'The second dish is up: the tracking station keeps its own queue of sector surveys.',go:'space'});
  out.sort((a,b)=>a.t-b.t);
  return out.slice(-8);
});
HELP_EXT.push({k:'mission-control',t:'Mission Control: the space agency',body:n=>`<p>The <b>Space</b> page opens with an edict, “${esc(MC_STORY.pre.t)}”, which arrives once you have enacted ${SPX_AT} edicts. There, with your capital settled, you can found a space agency. Dr. Lyra Okafor runs it, at first from a borrowed classroom: one mission at a time, with whichever team you fund first. Science & Survey borrows telescope time, Flight Operations launches a small camera test, and Engineering & Logistics restores an old tracking station; each brings back the first image of the Moon within the hour. The other teams join for a few resources.</p>
  <p><b>Buildings.</b> Mission Control adds a second mission slot (from the start), the Deep Space Tracking Station receives orbital imagery and charts any sector you choose (from ${fmtPopShort(bldUnlockAt('dsts'))} people), the Robotics and Landing Lab builds rovers and landers (from ${fmtPopShort(bldUnlockAt('robo'))}) and the Crew and Habitat Centre trains crews (from ${fmtPopShort(bldUnlockAt('crewc'))}). The Observatory, the Space Port and the Lunar Colony wonder play their part too.</p>
  <p><b>The chart.</b> Your own survey of the Moon starts black. Each mission lights part of it: a crescent, an orbital strip, the near side, a belt round the far side, the poles and three candidate landing sites, then the ground around your preferred site. The shared map and the ordinary landing open with the Lunar Colony, as before.</p>
  <p><b>Charting the Moon.</b> Select a sector on the chart to chart it: a sector survey (Science & Survey, ${MC_SCAN.h} hours), a wide-field survey of four near-side sectors from an Observatory (${MC_SV.wf.h} hours), a mapping orbiter over half a meridian (Flight Operations, after the relay, ${MC_SV.os.h} hours) or a rover traverse three sectors on from a charted one (Engineering, after the rover, ${MC_SV.tv.h} hours). Two campaigns chart more at once: four far-side campaigns after the relay, and the polar night survey of each pole after the polar survey. A second dish at the tracking station gives sector surveys a lane of their own and a queue of ${MC_QUEUE}. All ${MC_SEC} sectors can be charted, and the chart stays on the Space page after the Lunar Colony.</p>
  <p><b>What charting brings.</b> About one charted sector in four holds a find, such as a lava tube, a meteorite field or ice in a shadowed crater: bring it home for its resources and a curiosity in the Museum. ${MC_CHART_MS.map(x=>`${x[0]} sectors bring ${x[1]}`).join('; ')}. The best ground of any charted sector can be your preferred landing site.</p>
  <p><b>The letters.</b> Once you have enacted ${MC_AT} edicts, Dr. Okafor’s first letter can arrive with any edict (one chance in ${MC_ODDS} each time, and certainly by the ${MC_GUAR}th). Thirteen more follow as the programme reaches each step, written for your type of government, and each also waits for a number of enacted edicts: ${list(MC_GATE.slice(1).map((g,i)=>'letter '+roman(i+2)+' at '+fmt0(g)))}, and the last ${MC_N-MC_GATE.length===1?'one':MC_N-MC_GATE.length===3?'three':MC_N-MC_GATE.length} at ${fmt0(MC_GATE[MC_GATE.length-1])} too, when the Lunar Colony is begun, finished and landed. A veto means the proposal fails, and the story goes on. Two missions wait for the letter that asks how to fly them: the first orbital pass for letter III and the relay for letter IV.</p>
  <p><b>Mandate.</b> Three spends from the Government page’s mandate, each once: a second staff slot (${MC_MD.mcStaff}), an earlier relay window (${MC_MD.mcRelay}) and a parallel review of the crew and cargo plans (${MC_MD.mcReview}), all changed by your laws like any decree. Publishing the far-side charts gives 1 back, and the first night on the Moon gives 2.</p>`});
/* the chart's own zoom buttons (the Space page's handler only looks for the shared map) */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="sp-zoom"],[data-act="sp-fit"]'),wrap=el&&el.closest('.sp-wrap'),cv=wrap&&wrap.querySelector('canvas.sp-cv[data-mode="chart"]');if(!cv)return;
  e.stopImmediatePropagation();
  if(el.dataset.act==='sp-zoom')spZoomAt(cv,cv.clientWidth/2,cv.clientHeight/2,+el.dataset.d>0?1.6:1/1.6);else{const v=spViewOf(cv),B=SPB.moon;v.z=1;v.cx=B.W/2;v.cy=B.H/2;spSched(cv);}
},true);


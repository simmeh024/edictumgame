/*@eager: the record (n.rno) must outlive the first read and save, its pieces must be known to the cleaners, and its land credits count from the start*/
/* ───────── the Great Renovation: the region's ninth wonder, its rules (docs/great-renovation.md) ─────────
   The owner (30 December 2026): a renovation of the first wonder, the Great Statue, straight after the Mountain of Faces. It leans,
   and more so when nobody gives; it is inspected before anybody knows the bill; "3 teams players can sign up for first, 4 days
   before start and during the event as well, but not allowed to change"; a picture of before and after; and Bartholomew the
   snail, who climbs it while the region works.
   It is announced the moment the mountain is unveiled, and the work starts RNO_SIGN days later. As the wonders before it, all of
   it is worked out from what every player nation keeps in its own record (public):
   n.rno = {r: region id, a: when the mountain was unveiled, as it saw it, t: its last act here, t0: its first gift, tm: its team
     (0 to 2, for good), j: when it joined, p: {phase: {resource: amount}}, g: {phase: when it last gave to it}, ph: [finished
     phases it has seen: of each team, of the four together], fx: {phase: when it finished it}, h: its latest gifts, lk: {spot:
     when it looked at it}, s: the spots the region had settled at the start, as it saw it (a sum of 2^spot), dy: [days of the work
     on which somebody gave, as it saw it], o: {phase: when it gave to one that was open to all}, rx: when its gift tied the last
     rope, b: when it last pulled, w: the teams in the order in which they finished, 'xyz', k: 1-3 its place in its team at the
     end, kn: 1 once it saw the end ranked lower, sn: 1 the region was faster than the snail, 2 it was not}
   n.rnox = {l: land credits earned in another region, c: phases that paid them, k: its best place, sn, t: its titles} after a move.
   Phases are numbered 0 to 27: 0-7 of Team Plinth, 8-15 of Team Bronze, 16-23 of Team Gold, 24-27 of all three together. */
/* rno-core */
const RNO_TN=8,RNO_SN=4,RNO_N=28,RNO_DAY=864e5,RNO_SIGN=4,RNO_CAP=0.4,RNO_CAPS=0.3,RNO_SHARE=0.05,RNO_LAND=3,RNO_TEAMP=[25,15,10],RNO_FORE=20,RNO_HELP=3,RNO_ROOM=2,RNO_AWAY=3,RNO_LOOKS=3,RNO_XTRA=1000,
  RNO_LEAN=8,RNO_UP=0.25,RNO_TIP=0.5,RNO_LMAX=12,RNO_PROP=500,RNO_SNAIL=18,RNO_PULL=5,RNO_HAP_N=10,RNO_RES=['food','timber','iron','oil','goods'];
const RNO_T=[['Team Plinth','timber and iron'],['Team Bronze','iron and oil'],['Team Gold','goods and oil']];
/* title, what happens, then what it costs: food, timber, iron, oil, goods. 40,000 a team and 30,000 together */
const RNO_PH=[
['Digging down','A hole is dug to see what the statue has been standing on. It turns out to be mostly confidence.',[600,1300,1100,200,600]],
['The jacks','Twelve iron jacks go under the raised corner and are turned a little every hour. Everybody nearby speaks quietly.',[500,900,2000,500,300]],
['New piles','Four hundred new piles go down beside the old ones. One of the old ones was an umbrella.',[600,2300,1200,200,300]],
['The crack','The crack from top to bottom is closed with iron clamps. A family of mice is helped to move.',[700,1200,1600,500,800]],
['The steps','Every step is lifted, scrubbed and put back, this time in the right order.',[900,1700,1300,200,900]],
['The sandals','Two bronze sandals are polished from heel to toe. The children who were told not to climb them are now in charge of the polishing.',[800,1300,2100,500,600]],
['The inscription','One word is added to the inscription. It took eleven meetings, and there were sandwiches at all of them.',[1000,1500,2000,500,800]],
['The level','A spirit level as long as a bus is laid across the plinth. The bubble takes its time.',[1000,2400,2200,400,500]],
['The wash','The statue is washed from the shoulders down. Under the dirt there is more dirt, and under that, to general surprise, bronze.',[500,200,900,1100,1100]],
['The rivets','Nine thousand rivets are tapped, one by one. The ones that answer are replaced.',[300,200,2600,800,300]],
['The robe','The forty sections of the robe are taken off, hammered straight and bolted back on. This time none of them is upside down.',[500,400,2100,900,700]],
['The patches','The holes are patched with new bronze. In one of them somebody has been keeping a bicycle.',[500,300,2300,900,800]],
['The belt buckle','The weather station in the belt buckle is repaired. It has said “fair” since the day it was built.',[500,400,1900,1000,1200]],
['The elbow','The raised arm gets a new elbow. The builders promised that it could hold up anything except an argument, and there was one.',[400,500,2400,1500,500]],
['The thumb','The thumb that fell off is back on, an inch to the left of where it was. Nobody has the heart to say so.',[500,400,2800,1300,800]],
['The cloak','The cloak is beaten smooth and left bare. It will be enamelled in the colour of the team that finishes its own work first.',[800,500,2700,1300,1200]],
['The nest','A stork has lived on the scroll for years. It is given a pole of its own, moves in, and complains about the view.',[900,700,300,500,1400]],
['The old gold','The old gold leaf, laid on in a windy week, comes off in an afternoon. Some of it had never been on.',[500,200,500,1600,1400]],
['The face','The calm face is cleaned. Every nation in the region still swears that it looks like its own founder, only younger.',[700,300,800,900,1900]],
['The scroll','The scroll gets a new sheet of white enamel and two new rollers. The old ones are now a heavy pair of candlesticks.',[600,500,1000,700,2000]],
['The first law','The first law of the region is engraved again, letter by letter. The spelling mistake stays, as four court cases depend on it.',[700,300,900,900,2200]],
['The wreath','Seven new laurel leaves for the wreath. One goes missing, and is found behind an ear.',[700,400,900,1100,2200]],
['Gold leaf','New gold leaf is laid on by hand, by brush, on a day without any wind. There is wind by noon.',[900,300,500,1400,2700]],
['The shine','The gold is polished until the pilots complain.',[900,400,700,1700,2800]],
['The ropes','Three ropes as thick as a waist are tied round the statue, one for each team. A sailor checks the knots and asks for a chair.',[1200,1800,1900,600,1000]],
['The big pull','Three teams, three ropes, one statue. Everybody pulls on three. After a short discussion everybody agrees on which three.',[2600,1500,2400,900,600]],
['The sheet','The whole statue disappears under a sheet, so that nobody will see it before the unveiling. Everybody has already seen it.',[1100,1300,700,500,2900]],
['The unveiling','The sheet comes down, the bands play, and the region looks up at its statue. It is upright. People tilt their heads all the same, out of habit.',[3400,900,700,1500,2500]]];
/* the twelve spots of the inspection: [what, the phase it makes dearer when nobody has looked, what the first, the second and the
   third inspector report] */
const RNO_SPOT=[
['The foundations',2,['Something down there creaks when it rains.','There are four hundred piles on the plan and three hundred and ninety-nine in the ground.','One of them is an umbrella. It has done very well, considering.']],
['The crack',3,['It was not there last year, or nobody had bent down.','It is deep enough to lose a glove in. We have lost a glove in it.','It goes all the way round. The mice inside have put up a shelf.']],
['The bottom step',4,['It wobbles.','It wobbles when nobody is on it.','It is not a step. It is the lid of the old plinth, three hundred years old, and the workmen have been playing cards on it.']],
['The left sandal',5,['The strap is loose.','There is a draught coming out of it.','Behind the strap is a very small door, rusted shut. We have written that down and walked away.']],
['The robe',10,['There is a rattle, about halfway down.','Nine bolts are missing. Eleven others do not belong to this statue.','One of the forty sections is upside down. It has been upside down since the first day.']],
['The belt buckle',12,['The weather station says “fair”. It is raining on it.','The needle is not stuck. It is painted on.','There is a café inside. It has a terrace, and very good reviews.']],
['The elbow',13,['It clicks.','It also clicks at night, when nobody is near it.','The hinge is worn right through. The arm is being held up by habit.']],
['The right hand',14,['We counted the fingers. We are going to count them again.','There is no thumb.','The thumb has been seen, in somebody’s rhubarb. A search party with a very large blanket is on its way.']],
['The face',18,['From close by, one eye is a little higher than the other.','The other eye is a little lower.','The nose is on loan. The label is still on the back.']],
['The scroll',19,['There is a nest on it.','Under the nest, one word is spelled wrong.','The lower roller is hollow, and somebody has been keeping a ladder in it.']],
['The wreath',21,['One of the leaves is real.','It is still growing.','Seven leaves on the drawing, six on the head, and one in the salad in the site kitchen.']],
['The gold leaf',22,['It comes off on your finger.','It comes off if you look at it.','Below the shoulders it was never gold. It was a very good yellow.']]];
/* the extra a team pays for a spot nobody settled: 1,000 of what it mostly works with */
const RNO_X=[{timber:500,iron:500},{iron:600,oil:400},{goods:600,oil:400}];
const rnoTeamOf=s=>s>=24?3:Math.floor(s/RNO_TN),rnoSlot=(k,i)=>k*RNO_TN+i,rnoSpotTeam=i=>rnoTeamOf(RNO_SPOT[i][1]),rnoHasSpot=(m,i)=>Math.floor((m||0)/2**i)%2===1;
/* what phase s costs: with the surprises nobody saw coming (m: the spots that were settled), and the iron props of a statue that
   was left alone (idle days) in the big pull */
function rnoCost(s,m,idle){
  const o={};if(!RNO_PH[s])return o;RNO_PH[s][2].forEach((v,i)=>{if(v)o[RNO_RES[i]]=v;});
  if(m!=null)RNO_SPOT.forEach((q,i)=>{if(q[1]===s&&!rnoHasSpot(m,i))for(const [r,v] of Object.entries(RNO_X[rnoTeamOf(s)]))o[r]=(o[r]||0)+v;});
  if(s===25&&idle>0)o.iron=(o.iron||0)+RNO_PROP*idle;return o;
}
const rnoSumOf=o=>Object.values(o).reduce((t,v)=>t+v,0),rnoTot=(s,m,idle)=>rnoSumOf(rnoCost(s,m,idle));
const rnoTotal=(m,idle)=>{let t=0;for(let s=0;s<RNO_N;s++)t+=rnoTot(s,m,idle);return t;};
/* the share that earns the land credits is of the price on the drawing, so that a surprise takes nobody's credits away */
const rnoShareOf=s=>Math.ceil(rnoTot(s)*RNO_SHARE),rnoCapOf=(s,m,idle)=>Math.floor(rnoTot(s,m,idle)*(s>=24?RNO_CAPS:RNO_CAP));
const rnoGave=(w,s)=>{const o=w&&w.p&&typeof w.p==='object'?w.p[s]:null;return o&&typeof o==='object'?RNO_RES.reduce((t,r)=>t+gwsAmt(o[r]),0):0;};
const rnoSum=w=>w&&w.p&&typeof w.p==='object'?Object.keys(w.p).reduce((t,k)=>t+rnoGave(w,k),0):0;
/* the answer most records have kept, the oldest where two are as common; null when none has one */
const rnoMost=a=>{const c=new Map();for(const v of a)if(v!=null)c.set(v,(c.get(v)||0)+1);let b=null,n=0;for(const [v,k] of c)if(k>n){b=v;n=k;}return b;};
/* hands on the ropes that are enough at t: five, and one fewer for every whole day they have hung there, two at the least */
const rnoHandsAt=(rx,t)=>Math.max(2,RNO_PULL-(rx>0&&t>rx?Math.floor((t-rx)/RNO_DAY):0));
/* the renovation from its region's records L ([{id, n: {name, rno, updatedAt}, me}]), the unveiling of the mountain (at) and now */
function rnoTally(L,at0,now){
  const at=rnoMost(L.map(x=>gwsTm(x.n.rno.a)||null).sort((a,b)=>a-b))||at0||0,start=at?at+RNO_SIGN*RNO_DAY:0,on=start>0&&now>=start;
  const P=Array.from({length:RNO_N},()=>({})),H=Array(RNO_N).fill(0),ft=Array(RNO_N).fill(0),lg=Array(RNO_N).fill(0),op=Array(RNO_N).fill(0),floor=[0,0,0,0],who=[],team=[[],[],[]],days=new Set();let t1=0,rx=0;
  const looks=RNO_SPOT.map(()=>[]);
  for(const x of L){const w=x.n.rno;let sum=0;const c={};
    if(Array.isArray(w.ph))for(let k=0;k<4;k++)if(Number.isInteger(w.ph[k]))floor[k]=Math.max(floor[k],Math.min(k<3?RNO_TN:RNO_SN,w.ph[k]));
    for(let s=0;s<RNO_N;s++){const o=w.p&&typeof w.p==='object'?w.p[s]:null;
      if(o&&typeof o==='object'){let t=0;for(const r of RNO_RES){const v=gwsAmt(o[r]);if(v>0){P[s][r]=(P[s][r]||0)+v;c[r]=(c[r]||0)+v;t+=v;}}if(t>0){H[s]++;sum+=t;}}
      const f=gwsTm(w.fx&&w.fx[s]);if(f&&(!ft[s]||f<ft[s]))ft[s]=f;lg[s]=Math.max(lg[s],gwsTm(w.g&&w.g[s]));const q=gwsTm(w.o&&w.o[s]);if(q&&(!op[s]||q<op[s]))op[s]=q;}
    if(w.lk&&typeof w.lk==='object')for(let i=0;i<RNO_SPOT.length;i++){const t=gwsTm(w.lk[i]);if(t&&t<start)looks[i].push({id:x.id,name:x.n.name,me:!!x.me,t});}
    if(Array.isArray(w.dy))for(const d of w.dy)if(Number.isInteger(d)&&d>=0)days.add(d);
    const r1=gwsTm(w.rx);if(r1&&(!rx||r1<rx))rx=r1;
    const e={id:x.id,name:x.n.name,me:!!x.me,sum,c,t0:gwsTm(w.t0)||gwsTm(w.j)||gwsTm(w.t),n:x.n,tm:w.tm===0||w.tm===1||w.tm===2?w.tm:-1,j:gwsTm(w.j),up:gwsTm(x.n.updatedAt)};
    if(e.tm>=0)team[e.tm].push(e);if(sum>0){who.push(e);t1=Math.max(t1,gwsTm(w.t));}}
  const byGift=(a,b)=>b.sum-a.sum||a.t0-b.t0||(a.id<b.id?-1:a.id>b.id?1:0);who.sort(byGift);for(const M of team)M.sort(byGift);
  for(const a of looks)a.sort((x,y)=>x.t-y.t||(x.id<y.id?-1:1));
  /* the spots three nations have looked at; once the work has begun, what most records have kept of it */
  let mask=0;looks.forEach((a,i)=>{if(a.length>=RNO_LOOKS)mask+=2**i;});if(on){const kept=rnoMost(L.map(x=>Number.isInteger(x.n.rno.s)?x.n.rno.s:null));if(kept!=null)mask=kept;}
  /* whole days without a gift from anybody, until the ropes are tied */
  const idleTo=t=>{let n=0;const to=Math.floor((t-start)/RNO_DAY);for(let d=0;d<to&&n<(RNO_LMAX-RNO_LEAN)/RNO_TIP;d++)if(!days.has(d))n++;return n;};
  const idle=on?idleTo(ft[24]||now):0;
  const full=s=>{const q=rnoCost(s,mask,idle);return RNO_RES.every(r=>(P[s][r]||0)+1e-6>=(q[r]||0));},done=[0,0,0,0];
  if(on)for(let k=0;k<3;k++){while(done[k]<RNO_TN&&(done[k]<floor[k]||full(rnoSlot(k,done[k]))))done[k]++;}
  const teams=done[0]+done[1]+done[2]>=RNO_TN*3;
  const pulls=L.map(x=>({id:x.id,name:x.n.name,me:!!x.me,tm:x.n.rno.tm,t:gwsTm(x.n.rno.b)})).filter(x=>x.t>0).sort((a,b)=>a.t-b.t);
  /* when the statue came upright: enough hands within one day of each other, on the first day some of every team that has anybody */
  const has=[0,1,2].filter(k=>team[k].length),pullOk=(t,r)=>{const l=pulls.filter(x=>x.t<=t&&x.t>t-RNO_DAY);return l.length>=rnoHandsAt(r,t)&&(t>=r+RNO_DAY||has.every(k=>l.some(x=>x.tm===k)));};
  const heave=()=>{const r=rx||lg[25];if(!pulls.length||!r)return 0;const c=pulls.map(x=>x.t);for(let i=1;i<=4;i++)if(r+i*RNO_DAY<=now)c.push(r+i*RNO_DAY);for(const t of c.sort((a,b)=>a-b))if(t>=r&&pullOk(t,r))return t;return 0;};
  if(teams)while(done[3]<RNO_SN){const s=24+done[3];if(done[3]<floor[3]){done[3]++;continue;}if(!full(s))break;if(s===25){const t=heave();if(!t)break;if(!ft[25]||t<ft[25])ft[25]=t;}done[3]++;}
  for(let k=0;k<4;k++)for(let i=0;i<done[k];i++){const s=rnoSlot(k,i);if(!ft[s])ft[s]=lg[s]||t1||start;}
  const all=done[0]+done[1]+done[2]+done[3],fin=done[3]>=RNO_SN,tEnd=k=>done[k]>=RNO_TN?ft[rnoSlot(k,7)]:0;
  let ord=[0,1,2].filter(tEnd).sort((a,b)=>tEnd(a)-tEnd(b)||a-b);if(teams){const kept=rnoMost(L.map(x=>/^(012|021|102|120|201|210)$/.test(x.n.rno.w||'')?x.n.rno.w:null));if(kept)ord=[...kept].map(Number);}
  /* the four tracks as they stand: what the phase at work still needs, how far it is, whether it is open to everybody */
  const track=[0,1,2,3].map(k=>{const n=k<3?RNO_TN:RNO_SN,d=done[k],s=rnoSlot(k,d),live=on&&d<n&&(k<3||teams);if(!live)return {k,d,s:d<n?s:-1,live:false,need:{},frac:d>=n?1:0,open:false,ready:false,from:0};
    const q=rnoCost(s,mask,idle),need={};let want=0,have=0;for(const r of RNO_RES)if(q[r]){const got=Math.min(q[r],P[s][r]||0);need[r]=Math.round((q[r]-got)*10)/10;want+=q[r];have+=got;}
    const from=d?ft[s-1]:k===3?Math.max(...[0,1,2].map(tEnd)):start,quiet=Math.max(from,lg[s]);
    return {k,d,s,live:true,need,frac:want?have/want:1,open:!!op[s]||now-quiet>=RNO_DAY,opens:quiet+RNO_DAY,ready:s===25&&full(s),from,hands:H[s]};});
  const prog=k=>done[k]+(track[k].live?track[k].frac:0),race=[0,1,2].map(prog),low=Math.min(...race),lagging=[0,1,2].filter(k=>race[k]-low<1e-6);
  const lean=done[3]>=2?0:Math.max(0,Math.min(RNO_LMAX,RNO_LEAN+RNO_TIP*idle-RNO_UP*(done[0]+done[1]+done[2]))),end=fin?ft[27]:0,top=start?start+RNO_SNAIL*RNO_DAY:0;
  const size=team.map(M=>M.filter(x=>x.me||now-x.up<RNO_AWAY*RNO_DAY).length),least=Math.min(...size);
  return {at,start,on,phase:!at?'':fin?'done':!on?'sign':teams?'last':'work',done,all,ft,track,who,team,size,room:size.map(v=>v<least+RNO_ROOM),mask,looks,idle,lean,ord,race,lag:on&&!teams&&lagging.length===1?lagging[0]:-1,
    pull:{ready:track[3].ready,rx:track[3].ready?rx||lg[25]:0,by:pulls},end,at1:t1,days:[...days].sort((a,b)=>a-b),snail:{f:start?Math.max(0,Math.min(1,(now-start)/(top-start))):0,top,won:fin?(end<=top?1:2):0},
    frac:on?(rnoTotal(mask,idle)-track.reduce((t,k)=>t+(k.live?Object.values(k.need).reduce((a,v)=>a+v,0):0),0)-[...Array(RNO_N).keys()].filter(s=>{const k=rnoTeamOf(s),i=k<3?s%RNO_TN:s-24;return i>done[k]||i===done[k]&&!track[k].live;}).reduce((t,s)=>t+rnoTot(s,mask,idle),0))/rnoTotal(mask,idle):0};
}
/* the hands on the ropes that still count at now */
const rnoLive=(T,now)=>T.pull.by.filter(x=>x.t>now-RNO_DAY);
/* what a record's own gifts have earned it: the phases that paid, the prize of its team, its place in it */
const rnoSeen=(w,s)=>{const k=rnoTeamOf(s),i=k<3?s%RNO_TN:s-24;return !!w&&Array.isArray(w.ph)&&i<(w.ph[k]||0);};
const rnoRewarded=w=>{const o=[];if(w)for(let s=0;s<RNO_N;s++)if(rnoSeen(w,s)&&rnoGave(w,s)>=rnoShareOf(s))o.push(s);return o;};
const rnoTeamPrize=w=>{if(!w||!(w.tm>=0)||typeof w.w!=='string')return 0;const n=rnoRewarded(w).filter(s=>rnoTeamOf(s)===w.tm).length;return n>=RNO_HELP?RNO_TEAMP[w.w.indexOf(String(w.tm))]||0:0;};
const rnoLandOf=w=>w?rnoRewarded(w).length*RNO_LAND+rnoTeamPrize(w)+(w.k===1?RNO_FORE:0):0;
const rnoLand=n=>n&&!n.npc?rnoLandOf(n.rno)+(n.rnox&&Number.isInteger(n.rnox.l)?n.rnox.l:0):0;
/* its best place in a team at the end of a renovation, 1 to 3, 0 for none */
const rnoTop=n=>{if(!n||n.npc)return 0;const a=n.rno&&n.rno.k,b=n.rnox&&n.rnox.k;return Math.min(a>=1&&a<=3?a:99,b>=1&&b<=3?b:99)%99;};
/* rno-core end */
const rnoMine=n=>!!(n&&n.rno&&n.rno.r===REG.id);
const rnoName=()=>'The Great Renovation of '+REG.the,rnoThe=()=>rnoName().replace(/^The /,'the '),rnoLow=t=>t.replace(/^[A-Z]/,c=>c.toLowerCase());
let rnoMemo={v:null};
/* {on: it has been announced, T: its tally} */
function rnoState(){
  const M=rnoMemo,now=Date.now();let m=null;try{m=mofActive()?mofState():null;}catch(e){}
  /* the start, an open phase, the ropes and the snail wait for time to pass as well: looked at again every minute */
  if(M.v&&now-M.t<6e4&&M.w===S.world&&M.n===S.nation&&M.r===REG.id&&M.d===S.mod&&M.m===m)return M.v;
  const L=allNations().filter(x=>!x.npc&&x.n&&rnoMine(x.n)),T=rnoTally(L,m&&m.T.done>=MOF_N?m.T.at:0,now),v={on:T.at>0&&T.at<=now,T};
  rnoMemo={v,t:now,w:S.world,n:S.nation,r:REG.id,d:S.mod,m};return v;
}
const rnoActive=()=>{try{return rnoState().on;}catch(e){return false;}};
const rnoOpenHere=()=>{try{return rnoActive()&&rnoState().T.phase==='done';}catch(e){return false;}};

/* ── joining, looking, giving, pulling ── */
function rnoFresh(n){
  /* a record from another region: what it earned there is kept (n.rnox), and it starts again here */
  if(n.rno&&!rnoMine(n)){const x=n.rnox||{l:0,c:0},k=rnoTop(n),o={l:(x.l||0)+rnoLandOf(n.rno),c:(x.c||0)+rnoRewarded(n.rno).length};if(k)o.k=k;const sn=n.rno.sn||x.sn;if(sn)o.sn=sn;n.rnox=o;delete n.rno;}
  n.rno=n.rno?Object.assign({},n.rno):{r:REG.id,p:{},ph:[0,0,0,0],t:0};const T=rnoState().T;if(!n.rno.a)n.rno.a=T.at;if(T.on&&n.rno.s==null)n.rno.s=T.mask;return n.rno;
}
const rnoSay=m=>{toast(m);render();};
/* why nothing can be done here just now */
function rnoStop(n){
  if(!n||n.npc||OBS)return ' ';if(!mofHeard())return 'The nations of the region are still coming in. Try again in a moment.';
  if(!rnoActive())return 'The renovation has not been announced yet.';return rnoState().T.phase==='done'?'The renovation is finished.':'';
}
/* a team is for good: it takes a nation that has none, and only while the team is not two larger than the smallest */
function rnoJoin(k){
  const n0=S.nation,no=rnoStop(n0);if(no===' '||!RNO_T[k])return;if(no){rnoSay(no);return;}
  const T=rnoState().T;if(rnoMine(n0)&&n0.rno.tm>=0){rnoSay(`${n0.name} is in ${RNO_T[n0.rno.tm][0]}, and a team is for good.`);return;}
  if(!T.room[k]){rnoSay(`${RNO_T[k][0]} is full for now: it has ${RNO_ROOM} nations more than the smallest team. Choose another, or wait until that one has grown.`);return;}
  const n=clone(n0),w=rnoFresh(n),now=Date.now();w.tm=k;w.j=now;w.t=w.t||now;commit(n);if(S.nation!==n)return;
  toast(`${n.name} is in ${RNO_T[k][0]}, for good.${T.on?' Its phase is waiting for you.':` The work starts ${fmtDate(T.start)} at ${fmtTime(T.start)}.`}`);render();
}
/* the day of the sign-up t falls on, 0 to 3 */
const rnoLookDay=(T,t)=>Math.floor((t-T.at)/RNO_DAY);
/* a look at one of the twelve spots: one a day for each nation, every spot once */
function rnoLook(i){
  const n0=S.nation,no=rnoStop(n0);if(no===' '||!RNO_SPOT[i])return;if(no){rnoSay(no);return;}
  const T=rnoState().T,now=Date.now(),lk=rnoMine(n0)&&n0.rno.lk||{};if(T.on){rnoSay('The inspection is over. What nobody found will turn up by itself.');return;}
  if(lk[i]){rnoSay('Your inspector has already been there, and would rather not go back.');return;}if(T.looks[i].length>=RNO_LOOKS){rnoSay('That spot is settled. Look at another.');return;}
  if(Object.values(lk).some(t=>rnoLookDay(T,t)===rnoLookDay(T,now))){rnoSay('Your inspector has looked at one spot today. That is what is in the contract.');return;}
  const n=clone(n0),w=rnoFresh(n);w.lk=Object.assign({},w.lk,{[i]:now});w.t=w.t||now;commit(n);if(S.nation!==n)return;
  const c=Math.min(RNO_LOOKS,rnoState().T.looks[i].length),q=RNO_SPOT[i];toast(`${q[0]}: “${q[2][Math.max(0,c-1)]}”${c>=RNO_LOOKS?' That settles it: no surprise there.':` ${RNO_LOOKS-c===1?'One more nation has':RNO_LOOKS-c+' more nations have'} to look before it is settled.`}`);render();
}
/* why this nation may not give to track k (0 to 2 a team's, 3 the last four), '' when it may */
function rnoBar(T,n,k){
  const tr=T.track[k];if(!tr||!tr.live)return 'There is nothing to give to there just now.';
  const tm=rnoMine(n)?n.rno.tm:-1;if(!(tm>=0))return 'Choose a team first.';if(k===3||k===tm||tr.open)return '';
  return T.done[tm]>=RNO_TN?'':`${RNO_T[k][0]} does its own work. You can help once your own team is done, or when nobody has given to this phase for a day.`;
}
function rnoGive(k,r,amt){
  const n0=S.nation,no=rnoStop(n0);if(no===' '||!RNO_RES.includes(r))return;if(no){rnoSay(no);return;}
  const T=rnoState().T,why=rnoBar(T,n0,k);if(why){rnoSay(why);return;}
  const tr=T.track[k],s=tr.s,left=tr.need[r]||0;if(tr.ready){rnoSay('The ropes are tied. Now it takes hands.');return;}
  if(left<=0){rnoSay(`This phase needs no more ${resName(r)}.`);return;}
  const mine=rnoMine(n0)?n0.rno:null,cap=rnoCapOf(s,T.mask,T.idle),room=tr.open?Infinity:cap-rnoGave(mine,s);
  if(room<1){rnoSay(`${n0.name} has given all it may to this phase: no nation may give more than ${Math.round((s>=24?RNO_CAPS:RNO_CAP)*100)}% of one. The rest must come from other nations.`);return;}
  const now=Date.now(),st=stockNow(n0,now),give=Math.floor(Math.min(amt,left,room,st[r]));if(give<1){rnoSay(`You have no ${resName(r)} to spare.`);return;}
  const n=clone(n0),w=rnoFresh(n);st[r]-=give;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  w.p=Object.assign({},w.p);const pd=w.p[s]=Object.assign({},w.p[s]);pd[r]=Math.round((num0(pd[r])+give)*10)/10;if(!w.t0)w.t0=now;w.t=now;w.g=Object.assign({},w.g,{[s]:now});
  if(tr.open)w.o=Object.assign({},w.o,{[s]:(w.o&&w.o[s])||now});w.dy=[...new Set([...T.days,...(w.dy||[]),Math.floor((now-T.start)/RNO_DAY)])].sort((a,b)=>a-b).slice(0,120);
  const h=(Array.isArray(w.h)?w.h:[]).map(e=>({...e,c:{...e.c}})),top=h[0];
  if(top&&!top.f&&top.s===s&&now-top.t<WND_HAP_JOIN){top.c[r]=Math.round((num0(top.c[r])+give)*10)/10;top.t=now;}else h.unshift({t:now,s,c:{[r]:give}});
  w.h=h.slice(0,RNO_HAP_N);commit(n);if(S.nation!==n)return;
  const A=rnoState().T;if(A.done[k]>tr.d)rnoFinish(s,now);
  else if(A.track[k].ready){const m=clone(S.nation);m.rno=Object.assign({},m.rno,{rx:now});commit(m);toast(`The ropes are tied. The big pull takes ${rnoHandsAt(now,now)} nations within a day, with somebody from every team.`);}
  else{const g=rnoGave(S.nation.rno,s),sh=rnoShareOf(s);toast(`${n.name} gave ${give} ${resName(r)} to ${k===3?'the renovation':RNO_T[k][0]}.${g>=sh?'':` Give ${fmt0(sh-g)} more to this phase to earn its ${RNO_LAND} land credits.`}`);}
  render();
}
/* this nation's act finished phase s: note when, settle what it brings, and say so */
function rnoFinish(s,now){
  const m=clone(S.nation),w=m.rno=Object.assign({},m.rno);w.fx=Object.assign({},w.fx,{[s]:now});w.t=now;if(Array.isArray(w.h)&&w.h[0]&&w.h[0].s===s)w.h=[Object.assign({},w.h[0],{f:1}),...w.h.slice(1)];S.nation.rno&&(rnoMemo.v=null);
  const T=rnoTallyWith(m,now),got=rnoRaise(m,T,now),k=rnoTeamOf(s),i=k<3?s%RNO_TN:s-24;commit(m);
  const next=T.phase==='done'?'':T.track[k].live?` Next: ${rnoLow(RNO_PH[T.track[k].s][0])}.`:k<3?(T.done[0]+T.done[1]+T.done[2]>=RNO_TN*3?' All three teams are done: the ropes are next, together.':` ${RNO_T[k][0]} is done${T.ord[0]===k?', the first of the three':''}, and may help the others.`):'';
  toast((T.phase==='done'?`${rnoName()} is finished, and ${m.name} finished it.`:`${k<3?`${RNO_T[k][0]}, phase ${i+1} of ${RNO_TN}`:`The last work, phase ${i+1} of ${RNO_SN}`} is finished: ${rnoLow(RNO_PH[s][0])}.`)+next+(got.length?' '+got.join(' '):''));
}
/* the tally with this nation's record as it is about to be */
const rnoTallyWith=(n,now)=>rnoTally(allNations().filter(x=>!x.npc&&x.n&&(x.me?rnoMine(n):rnoMine(x.n))).map(x=>x.me?{...x,n}:x),rnoState().T.at,now);
function rnoHeave(){
  const n0=S.nation,no=rnoStop(n0);if(no===' ')return;if(no){rnoSay(no);return;}
  const T=rnoState().T,now=Date.now();if(!T.pull.ready){rnoSay('There is no rope to pull just now.');return;}if(!(rnoMine(n0)&&n0.rno.tm>=0)){rnoSay('Choose a team first, so that we know which rope is yours.');return;}
  if(rnoLive(T,now).some(x=>x.me)){rnoSay(`${n0.name} is already on the rope.`);return;}
  const n=clone(n0),w=rnoFresh(n);w.b=now;w.t=now;commit(n);if(S.nation!==n)return;
  const A=rnoState().T;if(A.done[3]>1){rnoFinish(25,now);if(typeof rnoUpright==='function')setTimeout(rnoUpright,60);}
  else{const L=rnoLive(A,now),miss=now<A.pull.rx+RNO_DAY?[0,1,2].filter(k=>A.team[k].length&&!L.some(x=>x.tm===k)):[];toast(`${n.name} is on the rope: ${L.length} of ${rnoHandsAt(A.pull.rx,now)}.${miss.length?` Still needed: somebody from ${list(miss.map(k=>RNO_T[k][0]))}.`:''} It counts for a day.`);}
  render();
}
const rnoPhaseText=s=>{const k=rnoTeamOf(s);return `${k<3?`${RNO_T[k][0]} finished phase ${s%RNO_TN+1} of ${RNO_TN}`:`Phase ${s-23} of the last ${RNO_SN} is finished`}: ${rnoLow(RNO_PH[s][0])}. For your part: ${RNO_LAND} land credits.`;};
const rnoTeamText=(p,k)=>`${RNO_T[k][0]} finished its work ${['first','second','third'][p-1]} of the three${p===1?', and the statue will wear its colour':''}. For your part: ${RNO_TEAMP[p-1]} land credits.`;
const rnoTopText=(k,tm)=>`${rnoName()} is finished, and nobody but ${k===1?'you':k===2?'one nation':'two nations'} gave more in ${RNO_T[tm][0]}. Yours now: ${k===1?`${RNO_FORE} land credits, your nation’s name on the statue, `:''}the flag design Under Scaffolding and the card back Bartholomew’s Climb for Par Pari.`.replace('nobody but you gave more','nobody gave more than you');
const rnoSnailText=v=>v===1?'The region finished the statue before Bartholomew reached the top. Yours now: the epithet “Faster than a Snail”.':'Bartholomew reached the top before the region had finished. A golden snail stays on the scroll, and the epithet “Slower than a Snail” is yours.';
/* a record sees phases finish: land credits, the prize of its team, and at the end its place and the race with the snail */
function rnoRaise(n,T,now){
  const out=[],t=now||Date.now();if(!n||!rnoMine(n)||!T)return out;const w=n.rno,was=Array.isArray(w.ph)?w.ph:[0,0,0,0];n.log=n.log||[];
  if(T.on&&w.s==null)w.s=T.mask;
  if(T.done.some((d,k)=>d>(was[k]||0))){const old=Object.assign({},w,{ph:was.slice()});w.ph=T.done.map((d,k)=>Math.max(d,was[k]||0));
    for(const s of rnoRewarded(w))if(!rnoSeen(old,s)){n.log.unshift({t,k:'rnor',a:String(s)});out.push(rnoPhaseText(s));}}
  if(T.ord.length===3&&T.done[0]+T.done[1]+T.done[2]>=RNO_TN*3&&!w.w){w.w=T.ord.join('');if(rnoTeamPrize(w)){const p=w.w.indexOf(String(w.tm))+1;n.log.unshift({t,k:'rnot',a:p+':'+w.tm});out.push(rnoTeamText(p,w.tm));}}
  if(T.phase==='done'&&!w.k&&!w.kn){const i=w.tm>=0?T.team[w.tm].findIndex(x=>x.me):-1;
    if(i>=0&&i<3&&rnoSum(w)>0){w.k=i+1;n.log.unshift({t,k:'rnok',a:w.k+':'+w.tm});out.push(rnoTopText(w.k,w.tm));}else w.kn=1;
    if(rnoSum(w)>0&&!w.sn){w.sn=T.snail.won;n.log.unshift({t,k:'rnos',a:String(w.sn)});out.push(rnoSnailText(w.sn));}}
  n.log=n.log.slice(0,60);return out;
}
landEarned=(f=>function(n){return f.apply(this,arguments)+rnoLand(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+rnoLand(n);})(earnedAt);
COMMIT_HOOKS.unshift((n,prev,now)=>!n||n.npc||!mofHeard()||!rnoActive()||!rnoMine(n)?[]:rnoRaise(n,rnoState().T,now));
NORM_HOOKS.push((n,d)=>{
  delete n.rno;delete n.rnox;
  const x=d&&d.rnox;if(x&&typeof x==='object'){n.rnox={l:Number.isInteger(x.l)?clamp(x.l,0,999):0,c:Number.isInteger(x.c)?clamp(x.c,0,300):0};if([1,2,3].includes(x.k))n.rnox.k=x.k;if(x.sn===1||x.sn===2)n.rnox.sn=x.sn;}
  const g=d&&d.rno;if(!g||typeof g!=='object'||typeof g.r!=='string'||g.r.length>40)return;
  const amts=o=>{const a={};for(const r of RNO_RES){const v=gwsAmt(o&&o[r]);if(v>0)a[r]=v;}return a;},obj=o=>o&&typeof o==='object'&&!Array.isArray(o);
  const times=(o,m)=>{const a={};if(obj(o))for(const [k,v] of Object.entries(o)){const i=+k;if(Number.isInteger(i)&&i>=0&&i<m&&gwsTm(v))a[i]=v;}return Object.keys(a).length?a:null;};
  const o={r:g.r,p:{},ph:[0,1,2,3].map(k=>Array.isArray(g.ph)&&Number.isInteger(g.ph[k])?clamp(g.ph[k],0,k<3?RNO_TN:RNO_SN):0),t:gwsTm(g.t)};
  if(obj(g.p))for(const [k,v] of Object.entries(g.p)){const i=+k;if(!Number.isInteger(i)||i<0||i>=RNO_N||!obj(v))continue;const a=amts(v);if(Object.keys(a).length)o.p[i]=a;}
  for(const k of ['a','t0','j','rx','b'])if(gwsTm(g[k]))o[k]=g[k];
  if([0,1,2].includes(g.tm))o.tm=g.tm;if(Number.isInteger(g.s)&&g.s>=0&&g.s<2**RNO_SPOT.length)o.s=g.s;
  for(const [k,m] of [['g',RNO_N],['fx',RNO_N],['o',RNO_N],['lk',RNO_SPOT.length]]){const a=times(g[k],m);if(a)o[k]=a;}
  if(Array.isArray(g.dy)){const a=[...new Set(g.dy.filter(v=>Number.isInteger(v)&&v>=0&&v<3650))].sort((a,b)=>a-b).slice(0,120);if(a.length)o.dy=a;}
  if(Array.isArray(g.h)){const h=[];for(const e of g.h.slice(0,RNO_HAP_N)){if(!obj(e)||!gwsTm(e.t))continue;const c=amts(e.c);if(!Object.keys(c).length)continue;const y={t:e.t,s:Number.isInteger(e.s)?clamp(e.s,0,RNO_N-1):0,c};if(e.f===1)y.f=1;h.push(y);}if(h.length)o.h=h;}
  if(/^(012|021|102|120|201|210)$/.test(g.w||''))o.w=g.w;if(g.kn===1)o.kn=1;if([1,2,3].includes(g.k))o.k=g.k;if(g.sn===1||g.sn===2)o.sn=g.sn;
  n.rno=o;
});
/* what the renovated statue does for every nation of its region: its builders know their trade, so upgrades take 5% less */
const RNO_CUT=0.05;
function rnoCut(n){
  if(!n||n.npc)return 0;if(rnoMine(n)&&Array.isArray(n.rno.ph)&&n.rno.ph[3]>=RNO_SN)return RNO_CUT;return (n.reg||REG.id)===REG.id&&rnoOpenHere()?RNO_CUT:0;
}
cxUpQuote=(f=>function(n){const q=f.apply(this,arguments),k=rnoCut(n);if(!k||!q||!q.cost)return q;const c={};for(const r in q.cost)c[r]=q.cost[r]>0?Math.max(1,Math.ceil(q.cost[r]*(1-k)-1e-9)):q.cost[r];return {...q,cost:c};})(cxUpQuote);

/* ── the edicts reach the desk with the other wonders' (gwsDue) ── */
function rnoDue(n){
  if(!n||n.npc||OBS||!Array.isArray(n.inbox)||!(n.founded>0)||!rnoActive())return [];
  const T=rnoState().T;if(T.all<3)return [];const seen=issLast(n),on=new Set(n.inbox.map(x=>x.id)),ft=T.ft.filter((t,s)=>{const k=rnoTeamOf(s);return (k<3?s%RNO_TN:s-24)<T.done[k];}).sort((a,b)=>a-b);
  return RNO_ISSUES.filter(is=>T.all>=is.at&&!on.has(is.id)&&!seen.has(is.id)).map(is=>({id:is.id,at:Math.max(n.founded,ft[is.at-1]||Date.now())}));
}
gwsDue=(f=>function(n){const a=f.apply(this,arguments);let b=[];try{b=rnoDue(n);}catch(e){}return b.length?a.concat(b):a;})(gwsDue);

/* ── what the givers win: the first three of each team a flag design and a Par Pari back; everybody who gave an epithet ── */
Object.assign(UNLOCKS,{'fp-scaffold':{k:'fpat',n:'Under Scaffolding',src:'rno'},'pb-climb':{k:'ppback',n:'Bartholomew’s Climb',src:'rno'},'t-snailfast':{k:'title',n:'Faster than a Snail',src:'rno'},'t-snailslow':{k:'title',n:'Slower than a Snail',src:'rno'}});
const RNO_ST=['','t-snailfast','t-snailslow'],rnoPieces=k=>k>=1&&k<=3?['fp-scaffold','pb-climb']:[],rnoIs=id=>['fp-scaffold','pb-climb','t-snailfast','t-snailslow'].includes(id);
UNLOCK_SOURCES.push({earned:n=>n&&!n.npc?[...rnoPieces(rnoTop(n)),...new Set([n.rno&&n.rno.sn,n.rnox&&n.rnox.sn].filter(Boolean).map(v=>RNO_ST[v]))]:[],
  how:id=>!rnoIs(id)?null:id==='t-snailfast'?'Give to your region’s Great Renovation, and see the statue finished before Bartholomew the snail reaches the top.':id==='t-snailslow'?'Give to your region’s Great Renovation, and see Bartholomew the snail reach the top first.':'Be one of the three nations that gave the most in their team when your region’s Great Renovation is finished.'});
uxUnlockInfo=(f=>function(x){return rnoIs(x)?{label:'See the wonders',view:'wonder',target:'.wd-who'}:f.apply(this,arguments);})(uxUnlockInfo);
UNLOCK_AT['pb-climb']=Object.assign({},UNLOCK_AT['pb-mountain'],{target:'.prp-studio [data-k="w"][data-v="climb"]'});
/* Under Scaffolding: poles and planks in the second colour before the field, with a mason's ladder and a sheet in the third */
const RNO_FG={p:'M18,0h9v200h-9ZM106,0h9v200h-9ZM194,0h9v200h-9ZM273,0h9v200h-9ZM0,34H300V44H0ZM0,96H300V106H0ZM0,158H300V168H0Z',b:'M27,96L106,44M115,158L194,106M203,96L273,44M27,200L106,168',l:'M130,106V158M150,106V158M130,118H150M130,131H150M130,144H150'};
FG_PAT.scaffold=(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="M203,106H273V158Q256,150 238,158T203,158Z" fill="${c}"/><path d="M27,44H106V96Q86,87 66,96T27,96Z" fill="${c}"/><path d="${RNO_FG.b}" fill="none" stroke="${b}" stroke-width="5"/><path d="${RNO_FG.p}" fill="${b}"/><path d="${RNO_FG.l}" fill="none" stroke="${c}" stroke-width="5"/>`,150,100,.62];
PATTERNS.scaffold=['Under Scaffolding',3];FG_UNDER.scaffold=0;FG_PU.scaffold='fp-scaffold';FG_PFB.scaffold='plain';FG_OWN.scaffold='f';
pkBacks=(f=>function(){const L=f.apply(this,arguments),own=rnoTop(S.nation)>0;return own||rnoActive()?L.concat([{w:'climb',p:'climb',id:'pb-climb',own,pack:'the Great Renovation'}]):L;})(pkBacks);

/* civic honours: its phases count with the other wonders' */
chWonders=(f=>function(n){return f.apply(this,arguments)+(n?rnoRewarded(n.rno).length+num0(n.rnox&&n.rnox.c):0);})(chWonders);
const aRno=x=>achM(x,'rno',()=>x.n&&x.n.rno?rnoSum(x.n.rno):0);
achDef('bld','bld-rno4000','g','Good as New','Give 4,000 resources towards the Great Renovation.',4000,x=>aRno(x));
achDef('bld','bld-rnotop','g','The Foreman','Give the most of your team by the day your region’s Great Renovation is finished.',1,x=>achYes(rnoTop(x.n)===1),{fm:'bool'});
achDef('bld','bld-wonders9','g','Nine Wonders','Give to every one of your region’s nine wonders, from the Great Statue to its renovation.',1,x=>achYes(aRno(x)>0&&aMof(x)>0&&aGifts(x)>0&&aLth(x)>0&&aDam(x)>0&&aHal(x)>0&&GWS_IDS.every(id=>aGws(x,id)>0)),{fm:'bool'});
/* the numbers for the page (game/lazy/renovation.js). Here and not in the page's file, which the game reads first */
const RNO_K={day:RNO_DAY,tn:RNO_TN,sn:RNO_SN,n:RNO_N,lean:RNO_LEAN,up:RNO_UP,tip:RNO_TIP,lmax:RNO_LMAX,looks:RNO_LOOKS,land:RNO_LAND,xtra:RNO_XTRA,cap:RNO_CAP,caps:RNO_CAPS,room:RNO_ROOM,away:RNO_AWAY,prop:RNO_PROP,fore:RNO_FORE,teamp:RNO_TEAMP};
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.rno={hear(){worldHeardAt=1;Object.assign(WR,{ready:true,err:'',at:1});},state:rnoState,tally:rnoTally,join:rnoJoin,look:rnoLook,give:rnoGive,heave:rnoHeave,raise:rnoRaise,due:rnoDue,cost:rnoCost,total:rnoTotal,cap:rnoCapOf,share:rnoShareOf,top:rnoTop,land:rnoLand,cut:rnoCut,quote:(...a)=>cxUpQuote(...a),
  PH:RNO_PH,SPOT:RNO_SPOT,ISSUES:RNO_ISSUES,N:RNO_N,active:rnoActive,reg:()=>REG.id,backs:()=>pkBacks()};}catch(e){}

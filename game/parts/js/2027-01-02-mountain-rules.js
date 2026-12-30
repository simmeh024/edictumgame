/*@eager: the record (n.mof) must outlive the first read and save, its pieces must be known to the cleaners, and its land credits count from the start*/
/* ───────── the Mountain of Faces: the region's eighth wonder, its rules (docs/mountain-of-faces.md) ─────────
   The owner (29 December 2026): "the grandest so far"; the leaders of the five nations that gave the most, carved into a
   mountain, "the real leaders need to be carved though"; "30 phases, bump up iron required"; "top 10 all get a par pari
   customization and a new flag design"; "top 5 land credits, from 50 down to 10", a letter paper each "from legendary to
   common"; a leader's expression, blast days, gold seams and race news; and "2 edicts that change something about the
   project, the majority wins".
   It opens once the region's seventh wonder is open (gwsPlan's mode 'done'); there is no vote on it. As the wonders before
   it, all of it is worked out from what every player nation keeps in its own record (public):
   n.mof = {r: region id, t: its last act here, t0: its first gift, p: {phase: {resource: amount}}, ph: phases it has seen
     finished, h: its latest gifts, fx: {phase: when it finished it}, rx: {phase: when its gift completed the materials of a
     blast}, b: {phase: when it last pressed the plunger}, v: {1: {o: answer, t}, 2: …} its votes, q: {1: answer, 2: …} what the
     region decided, as it saw it, x: the expression its leader wants (MOF_XPR), e: [{t, k: place reached, o: the nation passed,
     n: its name}] when it pushed into the first five or up in them, k: 1-10 its place at the opening, kn: 1 once it saw the
     opening ranked lower, cv: {t, f: the five faces as they were carved, m: the stones of the wall}}
   n.mofx = {l: land credits earned in another region, c: phases that paid them, k: its best place} after a move.
   No gift, vote or face is settled before the region's nations are in (mofHeard): a page that knew only its own nation once
   chose a wonder nobody had voted for. */
/* mof-core */
const MOF_N=30,MOF_CAP=0.3,MOF_HANDS=4,MOF_SHARE=0.05,MOF_LAND=2,MOF_HAP_N=10,MOF_TOP=[50,40,30,20,10],MOF_DAY=864e5,MOF_RES=['food','timber','iron','oil','goods'];
/* title, what happens, then what it costs: food, timber, iron, oil, goods. 146,000 in all, 58,400 of it iron (the owner,
   30 December 2026: "Make the cost 146k instead") */
const MOF_PH=[
['The models','Forty sculptors send in a model of the mountain. The winner’s is the only one that needed a crane to get through the door.',[600,400,400,0,1100]],
['The chalk lines','Surveyors hang from ropes and chalk five outlines on the rock: the leaders of the five nations that have given the most. They redraw them whenever somebody sends more iron.',[900,600,700,100,500]],
['The road up','Eleven hairpin bends to the foot of the cliff, and a twelfth that was added by accident.',[900,900,900,400,200]],
['The camp','Huts, kitchens and a bath house for nine hundred masons, who have asked for the bath house to be next to the kitchens, for the warmth.',[1100,1100,600,100,400]],
['The forge','Granite blunts a chisel in ten minutes. Forty smiths sharpen them all day, and a small boy runs.',[600,600,1700,400,200]],
['The ropeway','An iron cable from the camp to the summit, with buckets. The buckets are for stone. This is written on the buckets.',[600,700,1800,400,200]],
['The lower scaffold','Six storeys of timber and iron against the cliff, with a ladder at one end and a queue at the other.',[600,1600,1200,100,400]],
['The upper scaffold','Eight storeys more. The view is magnificent, and nobody up there has their eyes open.',[600,1700,1300,100,400]],
['The powder house','A thick little building, a long way from everything else, with a very polite sign.',[500,800,1700,700,400]],
['The first blast','The rock over the first face comes down in one piece, bows, and rolls into the valley. The masons applaud from behind a wall.',[700,400,1700,1100,200]],
['The second blast','The second face is loose, and so are the windows of the nearest four villages.',[700,400,2100,1100,200]],
['The third blast','The third face is free. A flock of geese has changed its plans for the winter.',[700,400,2200,1100,200]],
['The fourth blast','The fourth block stands clear of the cliff. The engineer has begun to say “a little bang” and hold up both hands.',[700,400,2300,1100,200]],
['The last blast','Five blocks of granite stand on the mountain, each the size of a town hall and none of them looking like anybody yet.',[700,500,2300,1100,200]],
['The rubble railway','Ninety thousand tons of loose mountain go down to the valley by rail, and are sold there as small mountains.',[900,800,2300,600,400]],
['The first face','The leader of the nation that has given the most comes out of the rock, forehead first, and seems to approve.',[900,600,2300,400,1000]],
['The second face','The second leader is cut free. The masons have learned to work round the nose until lunch and over it afterwards.',[900,600,2300,400,1000]],
['The third face','A third head, and a first complaint: the second and the third had not been on speaking terms.',[900,600,2400,400,1000]],
['The fourth face','The fourth face goes quickly, as the masons now dream of ears.',[900,600,2400,400,1000]],
['The fifth face','The last of the five. A mason eats his sandwich in its left nostril, out of the wind.',[900,600,2600,400,1100]],
['The eyes','A shaft is cut deep into every pupil, so that the sun makes it look back. Two masons have asked to be moved to the ears.',[800,500,2100,400,1800]],
['Hats, hair and beards','Crowns, curls, helmets and moustaches, each checked against the portrait by somebody who has never cut hair in their life.',[900,600,2700,300,1200]],
['The collars','Collars, chains and medals. A tailor directs the drills through a speaking trumpet.',[800,600,2700,300,1300]],
['The iron pins','Three thousand iron pins are driven in behind the faces, so that no leader of the region will ever lose face.',[700,500,3600,600,400]],
['The names','A name under every face, in letters as tall as a house. The spelling is checked eleven times, and then by the leader’s mother.',[800,500,2400,300,1800]],
['The polish','Everybody with a cloth spends a month on the foreheads.',[1100,500,1500,600,2300]],
['The scaffold comes down','Fourteen storeys are taken apart from the top. The goat supervises, and leaves last.',[1200,1100,2100,1000,900]],
['The thousand steps','A stair to the terrace opposite, with an iron rail. There are one thousand and four steps. The mason who miscounted has offered to carry people up the last four.',[1100,1100,2900,500,700]],
['The lamps','Lamps under every chin, for the evenings. From below, everybody looks as if they are telling a ghost story.',[800,700,2200,1700,1100]],
['The unveiling','The last sheet falls, the bands of every nation play at the same time, though not the same tune, and five leaders look out over the region and find a bird on every head.',[2200,800,1000,800,2000]]];
/* the two edicts that decide something: asked when phase `at` is finished, settled when phase `to` is, and followed from then
   on for ten phases. Answer 1 (the middle one) is the mountain as it was drawn, and wins when nobody has voted */
const MOF_VOTE=[
{id:'mof-powder',at:5,to:10,n:'Powder or chisel',o:['Hammer and chisel','Powder, as drawn','Twice the powder'],
 say:['Phases 11 to 20 need 40% more iron, and each pays 3 land credits instead of 2. Nothing more is blasted.','Nothing changes: four more blasts, each with five nations on the plunger.','Phases 11 to 20 need 20% less of everything, but each blast needs seven nations on the plunger instead of five.']},
{id:'mof-height',at:15,to:20,n:'The size of the faces',o:['Bigger, hats and all','As they were drawn','Stop at the chins'],
 say:['Phases 21 to 30 need 30% more of everything. The finished mountain gives every nation of the region room for 3 more mandate instead of 2.','Nothing changes: the finished mountain gives every nation of the region room for 2 more mandate.','Phases 21 to 30 need 25% less of everything, but the finished mountain gives every nation of the region room for only 1 more mandate.']}];
/* what some phases are called, and say, when the region has decided otherwise: {vote: {answer: {phase: [title, what it says]}}} */
const MOF_ALT=[{0:{10:['The second block, by hand','Forty thousand blows free the second face. Nobody’s windows are broken, and nobody’s wrists are the same.'],11:['The third block, by hand','The masons sing while they work, to keep time. They know one song.'],12:['The fourth block, by hand','The fourth block stands clear of the cliff. The forge has made nine thousand chisels and has begun to dream about them.'],13:['The last block, by hand','Five blocks of granite stand on the mountain. The powder house is let to a family of owls.']},
 2:{10:['The second blast, doubled','The second face is loose. So is the third, which was not the plan, and the roof of the powder house.'],11:['The third blast, doubled','The third face is free. A cow is found on a roof two valleys away, in good health and unwilling to discuss it.'],12:['The fourth blast, doubled','The fourth block stands clear of the cliff. The engineer now measures powder in cartloads and time in echoes.'],13:['The last blast, doubled','Five blocks of granite stand on the mountain. The mountain beside it has leaned over to look.']}},
{0:{21:['Hats, hair and beards, larger','The hats are cut a size up. One of them has its own weather by the afternoon.'],22:['Collars and medals, larger','The collars are wide enough to walk on. A medal is finished by eleven masons, who then have lunch on it.']},
 2:{22:['Trimming the chins','The region has decided that a leader ends at the chin. Eleven tailors are thanked for their drawings and sent home.']}}];
const MOF_MD=[3,2,1],MOF_BLAST=[9,10,11,12,13],MOF_PRESS=[0,5,7];
/* what the region decided in vote k (0 or 1), 1 while it has not */
const mofW=(W,k)=>W&&W[k]!=null?W[k]:1;
/* phase d by name, as the region has decided it: [title, what it says] */
const mofPh=(d,W)=>{const a=(MOF_ALT[0][mofW(W,0)]||{})[d]||(MOF_ALT[1][mofW(W,1)]||{})[d];return a||MOF_PH[d];};
const mofCostMemo={};
/* what phase d costs under the decisions W */
function mofCost(d,W){
  const a=mofW(W,0),b=mofW(W,1),k=d+'|'+(d>=10&&d<20?a:d>=20?b:1);if(mofCostMemo[k])return mofCostMemo[k];
  const o={};if(!MOF_PH[d])return o;
  MOF_PH[d][2].forEach((v,i)=>{const r=MOF_RES[i];let f=1;if(d>=10&&d<20)f=a===2?0.8:a===0&&r==='iron'?1.4:1;else if(d>=20)f=b===0?1.3:b===2?0.75:1;if(v)o[r]=Math.round(v*f/10)*10;});
  return mofCostMemo[k]=o;
}
const mofTot=(d,W)=>Object.values(mofCost(d,W)).reduce((t,v)=>t+v,0);
const mofTotal=W=>{let t=0;for(let d=0;d<MOF_N;d++)t+=mofTot(d,W);return t;};
const mofIron=W=>{let t=0;for(let d=0;d<MOF_N;d++)t+=mofCost(d,W).iron||0;return t;};
const mofCapOf=(d,W)=>Math.floor(mofTot(d,W)*MOF_CAP),mofShareOf=(d,W)=>Math.ceil(mofTot(d,W)*MOF_SHARE);
/* the land credits a finished phase pays to a nation that gave MOF_SHARE of it */
const mofLandAt=(d,W)=>d>=10&&d<20&&mofW(W,0)===0?3:MOF_LAND;
/* how many nations a phase's plunger needs, 0 when nothing is blasted in it. The first blast comes before the decision */
const mofBlast=(d,W)=>!MOF_BLAST.includes(d)?0:d<10?5:MOF_PRESS[mofW(W,0)];
/* one hand fewer for every whole day the powder has lain there, two at the least: a quiet region gets its bang too */
const mofHandsAt=(d,W,rx,t)=>{const b=mofBlast(d,W);return b?Math.max(2,b-(rx>0&&t>rx?Math.floor((t-rx)/MOF_DAY):0)):0;};
/* the three phases of a region whose rock holds gold, MOF_SEAM_AU bars each: different in every region, the same for all in it */
const MOF_SEAM_AU=10,MOF_SEAM_IN=[[5,8],[14,18],[21,27]];
const mofSeams=reg=>MOF_SEAM_IN.map(([a,b],i)=>a+gwsHash(reg+':mof:seam:'+i)%(b-a+1));
const mofBars=(gave,d,W)=>gave>=mofShareOf(d,W)?Math.max(1,Math.round(MOF_SEAM_AU*Math.min(MOF_CAP,gave/Math.max(1,mofTot(d,W))))):0;
const mofGave=(w,d)=>{const o=w&&w.p&&typeof w.p==='object'?w.p[d]:null;return o&&typeof o==='object'?MOF_RES.reduce((t,r)=>t+gwsAmt(o[r]),0):0;};
const mofSum=w=>w&&w.p&&typeof w.p==='object'?Object.keys(w.p).reduce((t,k)=>t+mofGave(w,k),0):0;
/* the decision of vote k from the records L, cast by `close`: what the nations that saw it settled have kept (the most of
   them), else the votes: the most, then the answer that reached its count first, then the mountain as it was drawn */
function mofVotes(L,k,close){
  const by=[[],[],[]];
  for(const x of L){const v=x.n.mof.v&&x.n.mof.v[k+1],t=v&&gwsTm(v.t);if(!t||!(v.o>=0&&v.o<3)||(close&&t>close))continue;by[v.o].push({id:x.id,name:x.n.name,me:!!x.me,t});}
  for(const b of by)b.sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1));return by;
}
function mofDecide(L,k,close){
  const kept=[0,0,0];for(const x of L){const q=x.n.mof.q&&x.n.mof.q[k+1];if(q===0||q===1||q===2)kept[q]++;}
  const top=Math.max(...kept);if(top>0)return kept[1]===top?1:kept.indexOf(top);
  const by=mofVotes(L,k,close);
  return [0,1,2].map(o=>({o,n:by[o].length,last:by[o].length?by[o][by[o].length-1].t:Infinity})).sort((a,b)=>b.n-a.n||a.last-b.last||(a.o===1?-1:b.o===1?1:a.o-b.o))[0].o;
}
/* the mountain from its region's records L ([{id, n: {name, mof}, me}]) at now */
function mofTally(L,now){
  const P=Array.from({length:MOF_N},()=>({})),H=Array(MOF_N).fill(0),ft=Array(MOF_N).fill(0),rx=Array(MOF_N).fill(0),who=[];let floor=0,start=0,end=0;
  const early=(a,i,t)=>{if(t>0&&(!a[i]||t<a[i]))a[i]=t;};
  for(const x of L){const w=x.n.mof;floor=Math.max(floor,Number.isInteger(w.ph)?Math.max(0,Math.min(MOF_N,w.ph)):0);let sum=0;const c={};
    for(let i=0;i<MOF_N;i++){const o=w.p&&typeof w.p==='object'?w.p[i]:null;
      if(o&&typeof o==='object'){let t=0;for(const r of MOF_RES){const v=gwsAmt(o[r]);if(v>0){P[i][r]=(P[i][r]||0)+v;c[r]=(c[r]||0)+v;t+=v;}}if(t>0){H[i]++;sum+=t;}}
      early(ft,i,gwsTm(w.fx&&w.fx[i]));early(rx,i,gwsTm(w.rx&&w.rx[i]));}
    if(sum>0){const t0=gwsTm(w.t0)||gwsTm(w.t);who.push({id:x.id,name:x.n.name,me:!!x.me,sum,c,t0,n:x.n});if(t0>0&&(!start||t0<start))start=t0;end=Math.max(end,gwsTm(w.t));}}
  who.sort((a,b)=>b.sum-a.sum||a.t0-b.t0||(a.id<b.id?-1:a.id>b.id?1:0));
  const W=[null,null],full=d=>{const q=mofCost(d,W);return H[d]>=MOF_HANDS&&MOF_RES.every(r=>(P[d][r]||0)+1e-6>=(q[r]||0));};
  const hands=d=>L.map(x=>({id:x.id,name:x.n.name,me:!!x.me,t:gwsTm(x.n.mof.b&&x.n.mof.b[d])})).filter(x=>x.t>0).sort((a,b)=>a.t-b.t);
  /* when the plunger went down: enough nations within one day of each other, at a press or when a day passed and one hand
     fewer was enough */
  const bang=d=>{const h=hands(d);if(!h.length)return 0;const r=rx[d]||h[0].t,at=h.map(x=>x.t);for(let i=1;i<=5;i++)if(r+i*MOF_DAY<=(now||0))at.push(r+i*MOF_DAY);
    for(const t of at.sort((a,b)=>a-b))if(h.filter(x=>x.t<=t&&x.t>t-MOF_DAY).length>=mofHandsAt(d,W,r,t))return t;return 0;};
  let done=0;
  for(;done<MOF_N;done++){
    if(done===MOF_VOTE[0].to)W[0]=mofDecide(L,0,ft[done-1]);if(done===MOF_VOTE[1].to)W[1]=mofDecide(L,1,ft[done-1]);
    if(done<floor)continue;if(!full(done))break;
    if(mofBlast(done,W)){const t=bang(done);if(!t)break;early(ft,done,t);}
  }
  const need={},cur=done<MOF_N?mofCost(done,W):{};let want=0,have=0;
  for(const r of MOF_RES){const q=cur[r]||0;if(!q)continue;const got=Math.min(q,P[done][r]||0);need[r]=Math.round((q-got)*10)/10;want+=q;have+=got;}
  for(let i=0;i<done;i++)if(!ft[i])ft[i]=end||start;
  const ready=done<MOF_N&&mofBlast(done,W)>0&&full(done);
  return {done,need,frac:want?have/want:1,hands:done<MOF_N?H[done]:0,who,start,end:done>=MOF_N?end:0,ft,at:done>=MOF_N?ft[MOF_N-1]||end||start||1:0,W,
    ready,rx:ready?rx[done]||end:0,press:ready?hands(done):[],votes:[0,1].map(k=>mofVotes(L,k,done>=MOF_VOTE[k].to?ft[MOF_VOTE[k].to-1]:0)),cv:done>=MOF_N?mofCarvedIn(L):null};
}
/* the five faces as they were carved: every one of the carved nations and the one that finished it keeps a copy, and what
   the most of them have is right (then the oldest), so that one odd copy changes no mountain */
function mofCarvedIn(L){
  const by={};for(const x of L){const c=x.n.mof.cv;if(!c||!Array.isArray(c.f)||!c.f.length)continue;const k=c.f.map(f=>f.i+'/'+(f.p&&f.p.s)).join('|');const g=by[k]||(by[k]={n:0,c});g.n++;if(c.t<g.c.t)g.c=c;}
  const g=Object.values(by).sort((a,b)=>b.n-a.n||a.c.t-b.c.t)[0];return g?g.c:null;
}
/* the hands on the plunger that still count at now */
const mofLive=(T,now)=>T.press.filter(x=>x.t>now-MOF_DAY);
/* what a record's own gifts have earned it */
const mofQ=w=>[w&&w.q?w.q[1]:null,w&&w.q?w.q[2]:null];
const mofRewarded=w=>{const o=[],W=mofQ(w);if(w)for(let i=0;i<Math.min(w.ph||0,MOF_N);i++)if(mofGave(w,i)>=mofShareOf(i,W))o.push(i);return o;};
const mofLandOf=w=>w?mofRewarded(w).reduce((t,i)=>t+mofLandAt(i,mofQ(w)),0)+(w.k>=1&&w.k<=5?MOF_TOP[w.k-1]:0):0;
const mofLand=n=>n&&!n.npc?mofLandOf(n.mof)+(n.mofx&&Number.isInteger(n.mofx.l)?n.mofx.l:0):0;
/* its best place at an opening, 1 to 10, 0 for none */
const mofTop=n=>{if(!n||n.npc)return 0;const a=n.mof&&n.mof.k,b=n.mofx&&n.mofx.k;return Math.min(a>=1&&a<=10?a:99,b>=1&&b<=10?b:99)%99;};
/* mof-core end */
const MOF_XPR=['As in the portrait','Stern','Smiling','Winking','One eyebrow raised'];
const MOF_RAR=['Legendary','Epic','Rare','Uncommon','Common'];
const mofMine=n=>!!(n&&n.mof&&n.mof.r===REG.id);
const mofName=()=>'The Mountain of Faces of '+REG.the,mofThe=()=>mofName().replace(/^The /,'the ');
const mofHeard=()=>S.mode!=='world'||!!worldHeardAt&&wrHeard();
let mofMemo={v:null};
/* {on: it is being built or open, at: since when, T: its tally} */
function mofState(){
  const M=mofMemo;let g=null;try{g=gwsActive()?gwsPlan():null;}catch(e){}
  /* the plunger waits for time to pass as well as for hands: looked at again every minute while the powder is laid */
  const now=Date.now();if(M.v&&!(M.v.T.ready&&now-M.t>6e4)&&M.w===S.world&&M.n===S.nation&&M.r===REG.id&&M.d===S.mod&&M.g===g)return M.v;
  const L=allNations().filter(x=>!x.npc&&x.n&&mofMine(x.n)),T=mofTally(L,now),last=g&&g.mode==='done'?g.T[g.id]:null;
  const v={on:!!last||T.who.length>0,at:last&&last.at||T.start||0,T};
  mofMemo={v,t:now,w:S.world,n:S.nation,r:REG.id,d:S.mod,g};return v;
}
const mofActive=()=>{try{return mofState().on;}catch(e){return false;}};
const mofOpenHere=()=>{try{return mofActive()&&mofState().T.done>=MOF_N;}catch(e){return false;}};

/* ── giving, the plunger, the expression ── */
function mofFresh(n){
  /* a record from another region: what it earned there is kept (n.mofx), and it starts again here */
  if(n.mof&&!mofMine(n)){const x=n.mofx||{l:0,c:0},k=mofTop(n);n.mofx={l:(x.l||0)+mofLandOf(n.mof),c:(x.c||0)+mofRewarded(n.mof).length};if(k)n.mofx.k=k;delete n.mof;}
  n.mof=n.mof?Object.assign({},n.mof):{r:REG.id,p:{},ph:0,t:0};return n.mof;
}
const mofSay=m=>{toast(m);render();};
/* why nothing can be done here just now */
function mofStop(n){
  if(!n||n.npc||OBS)return ' ';if(!mofHeard())return 'The nations of the region are still coming in. Try again in a moment.';
  const M=mofState();if(!M.on)return 'The mountain has not been begun yet.';return M.T.done>=MOF_N?'The mountain is finished.':'';
}
function mofGive(r,amt){
  const n0=S.nation,no=mofStop(n0);if(no===' '||!MOF_RES.includes(r))return;if(no){mofSay(no);return;}
  const T=mofState().T,W=T.W,d=T.done,left=T.need[r]||0;
  if(T.ready){mofSay('Everything is up there. The powder is laid: now it takes hands on the plunger.');return;}
  if(left<=0){mofSay(`This phase needs no more ${resName(r)}.`);return;}
  const mine=mofMine(n0)?n0.mof:null,room=mofCapOf(d,W)-mofGave(mine,d);
  if(room<1){mofSay(`${n0.name} has given all it may to this phase: no nation may give more than ${Math.round(MOF_CAP*100)}% of one. The rest must come from other nations.`);return;}
  const now=Date.now(),st=stockNow(n0,now),give=Math.floor(Math.min(amt,left,room,st[r]));if(give<1){mofSay(`You have no ${resName(r)} to spare.`);return;}
  const rank=T.who.findIndex(x=>x.me),n=clone(n0),w=mofFresh(n);
  st[r]-=give;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  w.p=Object.assign({},w.p);const pd=w.p[d]=Object.assign({},w.p[d]);pd[r]=Math.round((num0(pd[r])+give)*10)/10;const first=!w.t0;if(first)w.t0=now;w.t=now;
  const h=(Array.isArray(w.h)?w.h:[]).map(e=>({...e,c:{...e.c}})),top=h[0];
  if(top&&!top.f&&top.d===d&&now-top.t<WND_HAP_JOIN){top.c[r]=Math.round((num0(top.c[r])+give)*10)/10;top.t=now;}else h.unshift({t:now,d,c:{[r]:give}});
  w.h=h.slice(0,MOF_HAP_N);commit(n);if(S.nation!==n)return;
  const A=mofState().T;let say=first?` ${n.name} now has a stone of its own in the wall at the foot of the mountain.`:'';
  /* up the row: into the first five, or higher in it (the Dispatch tells it, and the nation passed) */
  const to=A.who.findIndex(x=>x.me);
  if(d>1&&to>=0&&to<5&&(rank<0||to<rank)){const m=clone(S.nation),b=A.who[to+1],e=(m.mof.e||[]).slice(),was=e[0]&&now-e[0].t<WND_HAP_JOIN?e.shift():null,low=was&&!b?{o:was.o,n:was.n}:b?{o:b.id,n:dspClean(b.name,40)}:{};
    e.unshift(Object.assign({t:now,k:to+1},low.o?low:{}));m.mof=Object.assign({},m.mof,{e:e.slice(0,5)});commit(m);
    say+=` ${n.name} now stands ${ordinal(to+1)} among the givers, and the sculptors have your leader’s portrait${to?'':' on the largest easel'}.`;}
  if(A.done>d)mofFinish(d,now);
  else if(A.ready){const m=clone(S.nation);m.mof=Object.assign({},m.mof,{rx:Object.assign({},m.mof.rx,{[d]:now})});commit(m);
    toast(`The powder is laid. ${mofPh(d,W)[0]} needs ${mofHandsAt(d,W,now,now)} nations on the plunger within a day.${say}`);}
  else{const g=mofGave(S.nation.mof,d),sh=mofShareOf(d,W);
    toast(`${n.name} gave ${give} ${resName(r)} to the Mountain of Faces.${g>=sh?'':` Give ${fmt0(sh-g)} more to this phase to earn its ${mofLandAt(d,W)} land credits.`}${say}`);}
  render();
}
/* this nation's act finished phase d: note when, settle what it brings, and say so */
function mofFinish(d,now){
  const m=clone(S.nation),w=m.mof=Object.assign({},m.mof);w.fx=Object.assign({},w.fx,{[d]:now});w.t=now;if(Array.isArray(w.h)&&w.h[0]&&w.h[0].d===d)w.h=[Object.assign({},w.h[0],{f:1}),...w.h.slice(1)];
  const T=mofState().T,got=mofRaise(m,T,now),k=MOF_VOTE.findIndex(v=>v.to===d+1);commit(m);
  const next=T.done<MOF_N?` Next: ${mofPh(T.done,T.W)[0].replace(/^./,c=>c.toLowerCase())}.`:'';
  toast((T.done>=MOF_N?`${mofName()} is finished, and ${m.name} finished it.`:`Phase ${d+1} of ${MOF_N} of the Mountain of Faces is finished: ${mofPh(d,T.W)[0].replace(/^./,c=>c.toLowerCase())}.`)
    +(k>=0?` The region has decided: ${MOF_VOTE[k].o[mofW(T.W,k)].toLowerCase()}. ${MOF_VOTE[k].say[mofW(T.W,k)]}`:'')+next+(got.length?' '+got.join(' '):''));
}
function mofPress(){
  const n0=S.nation,no=mofStop(n0);if(no===' ')return;if(no){mofSay(no);return;}
  const T=mofState().T,d=T.done,now=Date.now();if(!T.ready){mofSay('There is no powder laid just now.');return;}
  if(mofLive(T,now).some(x=>x.me)){mofSay(`${n0.name} already has its hand on the plunger.`);return;}
  const n=clone(n0),w=mofFresh(n);w.b=Object.assign({},w.b,{[d]:now});w.t=now;commit(n);if(S.nation!==n)return;
  const A=mofState().T;
  if(A.done>d){mofFinish(d,now);if(typeof mofBoom==='function')setTimeout(()=>mofBoom(d),60);}
  else{const have=mofLive(A,now).length,of=mofHandsAt(d,A.W,A.rx,now);toast(`${n.name} has its hand on the plunger: ${have} of ${of}. It counts for a day.`);}
  render();
}
/* the expression a leader is to be carved with: a wish of the nation's, until the unveiling */
function mofFace(x){
  const n0=S.nation,no=mofStop(n0);if(no===' '||!(x>=0&&x<MOF_XPR.length))return;if(no){mofSay(no);return;}
  const n=clone(n0),w=mofFresh(n);if(x)w.x=x;else delete w.x;w.t=w.t||Date.now();commit(n);render();
}
/* a face as it is carved: the leader as they look on that day */
function mofSnap(x){
  const n=x.n,p=ptSnap(n);if(p.l)try{p.l=ptKeep(n,p.l);if(!Object.keys(p.l).length)delete p.l;}catch(e){}
  const o={i:x.id,n:dspClean(n.name,40),l:dspClean(fkLeaderNm(n),70),p};if(n.mof&&n.mof.x)o.x=n.mof.x;return o;
}
/* ── the wall at the foot: a stone for every nation that gave anything, in the order in which they came, with its emblem:
   the one on its flag, else the uppermost of its flag's layers, else its arms' charge, else its first letters (':MR').
   A stone is 'id|size|emblem': the first ten signs of the id, and 1 to 5 by what the nation gave. The stones as they were at
   the opening are kept with the five faces (cv.m), so that a stone stays when its nation goes ── */
function mofMark(n){
  const f=n&&n.flag||{},ok=e=>typeof e==='string'&&e!=='none'&&czHas(EMBLEMS,e),l=(Array.isArray(f.layers)?f.layers:[]).filter(x=>x&&x.k==='emblem'&&ok(x.e)).pop();
  if(ok(f.e))return f.e;if(l)return l.e;
  try{const a=cz(n).a;if(a&&a.on&&a.c&&czU(a.c))return a.c;}catch(e){}
  return ':'+(String(n&&n.name||'').match(/[\p{L}\p{N}]+/gu)||['?']).filter((w,i,L)=>L.length<2||!/^(the|of|and|la|de)$/i.test(w)).slice(0,2).map(w=>[...w][0].toUpperCase()).join('');
}
const MOF_STONE=/^[^|]{1,10}\|[1-5]\|(:[\p{L}\p{N}]{1,2}|[a-z0-9][a-z0-9-]{1,30})$/u;
function mofWall(T){
  const top=T.who.length?T.who[0].sum:1,was=T.cv&&Array.isArray(T.cv.m)?T.cv.m:[],has=new Set(was.map(x=>x.split('|')[0]));
  return was.concat(T.who.slice().sort((a,b)=>a.t0-b.t0||(a.id<b.id?-1:1)).filter(x=>!has.has(x.id.slice(0,10))).map(x=>`${x.id.slice(0,10)}|${1+Math.round(4*Math.sqrt(x.sum/top))}|${mofMark(x.n)}`));
}
const mofPhaseText=(d,c)=>`Phase ${d+1} of ${MOF_N} of the Mountain of Faces is finished. For your part: ${c} land credits.`;
const mofGoldText=(d,b)=>`The masons struck a gold seam in phase ${d+1} of the Mountain of Faces. Your nation’s share: ${b} gold ${b===1?'bar':'bars'}.`;
const mofPrizes=k=>`${k<=5?`${MOF_TOP[k-1]} land credits, the ${MOF_RAR[k-1].toLowerCase()} letter paper ${LP_X['lp-mof-'+k].n}, `:''}the Cliff Face design for your flag and the Carved in Stone card back for Par Pari`;
const mofTopText=k=>`${mofName()} is finished, and your nation gave the ${['most','second most','third most','fourth most','fifth most'][k-1]||ordinal(k)+' most'} towards it. ${k<=5?'Your leader looks out of the rock for good. ':''}Yours now: ${mofPrizes(k)}.`;
/* a record sees phases finish: land credits, a share of a gold seam, what the region decided, and at the end its place and
   the five faces */
function mofRaise(n,T,now){
  const out=[],t=now||Date.now();if(!n||!mofMine(n)||!T)return out;const w=n.mof,was=w.ph||0,d=T.done;n.log=n.log||[];
  for(const k of [0,1])if(T.W[k]!=null&&d>=MOF_VOTE[k].to&&!(w.q&&w.q[k+1]===T.W[k]))w.q=Object.assign({},w.q,{[k+1]:T.W[k]});
  if(d>was){w.ph=d;const seam=mofSeams(REG.id);
    for(let i=was;i<d;i++){const g=mofGave(w,i);if(g<mofShareOf(i,T.W))continue;
      const c=mofLandAt(i,T.W);n.log.unshift({t,k:'mofr',a:i+':'+c});out.push(mofPhaseText(i,c));
      if(seam.includes(i)){const b=mofBars(g,i,T.W);if(b>0){rareAdd(n,'gold',b);n.log.unshift({t,k:'mofg',a:i+':'+b});out.push(mofGoldText(i,b));}}}}
  if(d>=MOF_N&&!w.k&&!w.kn){const i=T.who.findIndex(x=>x.me);
    if(i>=0&&i<10){w.k=i+1;n.log.unshift({t,k:'mofk',a:String(i+1)});out.push(mofTopText(i+1));}else w.kn=1;}
  /* the faces: kept by whoever finished it and by the five */
  if(d>=MOF_N&&(w.k<=5||w.fx&&w.fx[MOF_N-1])&&!(w.cv&&Array.isArray(w.cv.f)&&w.cv.f.length)){
    const c=T.cv||{t,f:T.who.slice(0,5).map(x=>mofSnap(x.me?{id:x.id,n}:x)),m:mofWall(T).slice(0,150)};if(c.f.length)w.cv=clone(c);}
  n.log=n.log.slice(0,60);return out;
}
landEarned=(f=>function(n){return f.apply(this,arguments)+mofLand(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+mofLand(n);})(earnedAt);
/* before the gold's own hook, which pays what a commit has added (rareAdd) */
COMMIT_HOOKS.unshift((n,prev,now)=>{
  if(!n||n.npc||!mofHeard()||!mofActive())return [];
  const T=mofState().T;
  /* a vote: this nation's own answer to one of the two edicts, while it is open */
  MOF_VOTE.forEach((V,k)=>{if(T.done<V.at||T.done>=V.to||mofMine(n)&&n.mof.v&&n.mof.v[k+1])return;
    const a=(n.answered||[]).slice(-12).find(a=>a&&a.id===V.id&&a.o>=0&&!a.c);if(!a)return;const w=mofFresh(n);w.v=Object.assign({},w.v,{[k+1]:{o:a.o,t:a.t}});w.t=w.t||a.t;});
  return mofMine(n)?mofRaise(n,T,now):[];
});
NORM_HOOKS.push((n,d)=>{
  delete n.mof;delete n.mofx;
  const x=d&&d.mofx;if(x&&typeof x==='object'){n.mofx={l:Number.isInteger(x.l)?clamp(x.l,0,999):0,c:Number.isInteger(x.c)?clamp(x.c,0,300):0};if(Number.isInteger(x.k)&&x.k>=1&&x.k<=10)n.mofx.k=x.k;}
  const g=d&&d.mof;if(!g||typeof g!=='object'||typeof g.r!=='string'||g.r.length>40)return;
  const amts=o=>{const a={};for(const r of MOF_RES){const v=gwsAmt(o&&o[r]);if(v>0)a[r]=v;}return a;},obj=o=>o&&typeof o==='object'&&!Array.isArray(o);
  const times=o=>{const a={};if(obj(o))for(const [k,v] of Object.entries(o)){const i=+k;if(Number.isInteger(i)&&i>=0&&i<MOF_N&&gwsTm(v))a[i]=v;}return Object.keys(a).length?a:null;};
  const o={r:g.r,p:{},ph:Number.isInteger(g.ph)?clamp(g.ph,0,MOF_N):0,t:gwsTm(g.t)};
  if(obj(g.p))for(const [k,v] of Object.entries(g.p)){const i=+k;if(!Number.isInteger(i)||i<0||i>=MOF_N||!obj(v))continue;const a=amts(v);if(Object.keys(a).length)o.p[i]=a;}
  if(gwsTm(g.t0))o.t0=g.t0;
  if(Array.isArray(g.h)){const h=[];for(const e of g.h.slice(0,MOF_HAP_N)){if(!obj(e)||!gwsTm(e.t))continue;const c=amts(e.c);if(!Object.keys(c).length)continue;const y={t:e.t,d:Number.isInteger(e.d)?clamp(e.d,0,MOF_N-1):0,c};if(e.f===1)y.f=1;h.push(y);}if(h.length)o.h=h;}
  for(const k of ['fx','rx','b']){const a=times(g[k]);if(a)o[k]=a;}
  if(obj(g.v))for(const k of [1,2]){const v=g.v[k];if(obj(v)&&[0,1,2].includes(v.o)&&gwsTm(v.t))(o.v=o.v||{})[k]={o:v.o,t:v.t};}
  if(obj(g.q))for(const k of [1,2])if([0,1,2].includes(g.q[k]))(o.q=o.q||{})[k]=g.q[k];
  if(Number.isInteger(g.x)&&g.x>0&&g.x<MOF_XPR.length)o.x=g.x;
  if(Array.isArray(g.e)){const L=g.e.slice(0,5).filter(e=>obj(e)&&gwsTm(e.t)&&Number.isInteger(e.k)&&e.k>=1&&e.k<=5).map(e=>Object.assign({t:e.t,k:e.k},typeof e.o==='string'&&e.o?{o:e.o.slice(0,60),n:dspClean(e.n,40)}:{}));if(L.length)o.e=L;}
  if(g.kn===1)o.kn=1;if(Number.isInteger(g.k)&&g.k>=1&&g.k<=10)o.k=g.k;
  if(obj(g.cv)&&gwsTm(g.cv.t)&&Array.isArray(g.cv.f)){const f=g.cv.f.slice(0,5).map(f=>{const p=obj(f)&&typeof f.i==='string'&&f.i?ptSnapNorm(f.p):null;if(!p)return null;
    const y={i:f.i.slice(0,60),n:dspClean(f.n,40),l:dspClean(f.l,70),p};if(Number.isInteger(f.x)&&f.x>0&&f.x<MOF_XPR.length)y.x=f.x;return y;}).filter(Boolean);if(f.length){o.cv={t:g.cv.t,f};const m=Array.isArray(g.cv.m)?g.cv.m.slice(0,150).filter(x=>typeof x==='string'&&MOF_STONE.test(x)):[];if(m.length)o.cv.m=m;}}
  n.mof=o;
  /* the reader of the mandate stops at what research gives (0450-nation-page-in-tabs.js); the mountain's own room is above it */
  const v=d.mdt&&d.mdt.v,m=mofMandate(n);if(m&&n.mdt&&Number.isFinite(v)&&v>n.mdt.v)n.mdt.v=clamp(v,0,MD_CAP+RS_FX_CAP.mc+m);
});
/* what the finished mountain does for every nation of its region: room for more mandate, by the size the region chose */
function mofMandate(n){
  if(!n||n.npc)return 0;
  /* a nation that saw the opening knows it from its own record, before the others are in */
  if(mofMine(n)&&n.mof.ph>=MOF_N)return MOF_MD[mofW(mofQ(n.mof),1)];
  return (n.reg||REG.id)===REG.id&&mofOpenHere()?MOF_MD[mofW(mofState().T.W,1)]:0;
}
mdCap=(f=>function(n){return f.apply(this,arguments)+mofMandate(n);})(mdCap);

/* ── the edicts reach the desk (with the other wonders', gwsDue) and say what they decide ── */
function mofDue(n){
  if(!n||n.npc||OBS||!Array.isArray(n.inbox)||!(n.founded>0)||!mofActive())return [];
  const T=mofState().T;if(T.done<5)return [];const seen=issLast(n),on=new Set(n.inbox.map(x=>x.id));
  /* one that decides something comes only while it still does */
  return MOF_ISSUES.filter(is=>T.done>=is.at&&!(is.mv&&T.done>=MOF_VOTE[is.mv-1].to)&&!on.has(is.id)&&!seen.has(is.id)).map(is=>({id:is.id,at:Math.max(n.founded,T.ft[is.at-1]||Date.now()),...(is.mv?{mv:is.mv}:{})}));
}
gwsDue=(f=>function(n){const a=f.apply(this,arguments);let b=[];try{b=mofDue(n);}catch(e){}return b.length?a.concat(b):a;})(gwsDue);
for(const is of MOF_ISSUES)if(is.mv)is.o.forEach((o,i)=>{o.mw=[is.mv-1,i];});
gmbOdds=(f=>function(o){const h=f.apply(this,arguments);if(!o||!o.mw)return h;const [k,i]=o.mw;let T=null;try{T=mofActive()?mofState().T:null;}catch(e){}
  if(!T)return h;const V=MOF_VOTE[k],over=T.done>=V.to,n=T.votes[k][i].length;
  return h+`<p class="opt-isl mof-opt"><b>${over?(mofW(T.W,k)===i?'The region chose this.':'The region chose otherwise.'):`If most nations choose this (${n===1?'1 vote':n+' votes'} so far):`}</b> ${esc(V.say[i])}</p>`;})(gmbOdds);

/* ── what the givers win: for the first ten a flag design and a Par Pari back, for the first five a letter paper each,
   from legendary to common: a gold summit on black, amethyst in its rock, blue slate, a mossy ledge, and the brown paper a
   mason's sandwiches came in ── */
const mofSvg=(w,h,b)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${b}</svg>`)}")`;
const MOF_FACE='M3 14C2.6 11 .4 9.6 .4 6C.4 2.4 3 0 6 0C8.6 0 10.2 1.6 10.4 4L11.6 6.6L10.5 7.1L10.7 8.6L10 9L10.1 10.4C10 11.4 9 11.5 7.9 11.4L8.2 14C9.6 15.4 12 16 13.4 17.4H-1.4C.4 16 2.6 15.6 3 14Z';
const mofPx=(x,y,k,f)=>`<path transform='translate(${x} ${y}) scale(${k})' d='${MOF_FACE}' ${f}/>`;
const MOF_PAPER=[
{n:'Summit Gold',bg:'#15141b',ink:'#f6ecd2',bd:'#c9a24a',acc:'#f0cd74',g:'▲',bw:'2px',sh:'inset 0 0 0 3px #15141b,inset 0 0 0 4px #c9a24a,inset 0 0 26px rgba(240,205,116,.16)',ff:'"IM Fell English",Georgia,serif',
 pat:mofSvg(300,96,`<path d='M0 96L26 62L44 66L78 26L98 30L120 6L150 12L168 34L196 40L222 66L252 58L300 90V96Z' fill='#2a2620'/><path d='M0 96L26 62L44 66L78 26L98 30L120 6L150 12L168 34L196 40L222 66L252 58L300 90' fill='none' stroke='#e2b95a' stroke-width='1.4' stroke-linejoin='round'/>${mofPx(114,26,3.1,"fill='#e2b95a'")+mofPx(72,48,2.3,"fill='#c39a42'")+mofPx(166,50,2.3,"fill='#c39a42'")+mofPx(36,70,1.4,"fill='#96752f'")+mofPx(214,72,1.4,"fill='#96752f'")}`)+','+mofSvg(90,70,"<g fill='#f0cd74'><circle cx='12' cy='14' r='.9' opacity='.6'/><circle cx='58' cy='34' r='.7' opacity='.4'/><circle cx='78' cy='8' r='.8' opacity='.5'/><circle cx='34' cy='58' r='.6' opacity='.35'/></g>"),ps:'169px 54px,90px 70px',pr:'no-repeat,repeat',x:'background-position:50% calc(100% - 4px),0 0;padding-bottom:62px;min-width:190px'},
{n:'Amethyst Seam',bg:'#f3edf9',ink:'#2c1a40',bd:'#8d62bd',acc:'#6b3fa0',g:'◆',bw:'2px',sh:'inset 0 0 0 3px #f3edf9,inset 0 0 0 4px #b999dc',ff:'"IM Fell English",Georgia,serif',
 pat:mofSvg(46,190,"<path d='M0 0H18L26 22L16 46L28 74L20 104L30 130L18 160L24 190H0Z' fill='#cdbcdf'/><path d='M18 0L26 22L16 46L28 74L20 104L30 130L18 160L24 190' fill='none' stroke='#8d62bd'/><g stroke='#4f2a80' stroke-width='.6'><path d='M8 30L16 18L22 32L15 46Z' fill='#8d5cc4'/><path d='M16 18L22 32L15 34Z' fill='#c9a6ee'/><path d='M4 92L14 78L22 94L13 110Z' fill='#7a48b4'/><path d='M14 78L22 94L13 96Z' fill='#b98be6'/><path d='M8 150L17 136L23 150L16 164Z' fill='#9465cc'/><path d='M17 136L23 150L16 152Z' fill='#d3b5f2'/></g>"),ps:'46px 190px',pr:'repeat-y',pl:'52px'},
{n:'Blue Slate',bg:'#2b3f52',ink:'#eef4f8',bd:'#6d90ad',acc:'#a9cde6',ff:'Georgia,"Times New Roman",serif',
 pat:mofSvg(220,64,"<g fill='none' stroke='#a9cde6' stroke-opacity='.13'><path d='M0 10Q40 4 80 11T160 9T220 12M0 28Q50 34 110 27T220 30M0 47Q36 41 90 48T180 45T220 48'/><path d='M34 14L52 26M128 32L150 44M190 12L204 26' stroke-opacity='.2'/></g>")},
{n:'Mossy Ledge',bg:'#f2f4e7',ink:'#25301c',bd:'#a9b98c',acc:'#54752f',ff:'Georgia,"Times New Roman",serif',
 pat:mofSvg(120,20,"<path d='M0 0H120V7Q112 13 104 8T88 9T70 8T56 11T38 8T22 10T8 8T0 9Z' fill='#8fa66f'/><path d='M0 0H120V4Q108 8 96 5T70 5T44 6T18 5T0 6Z' fill='#6d8a4a'/><path d='M14 9v5M47 9v7M80 8v5M106 9v6' stroke='#8fa66f' stroke-width='1.2' stroke-linecap='round'/>"),ps:'120px 20px',pr:'repeat-x',x:'padding-top:22px'},
{n:'Mason’s Brown Paper',bg:'#d3b488',ink:'#2c1e0f',bd:'#a37d4b',acc:'#6f4c1e',bs:'dashed',ff:'"Courier Prime","Courier New",monospace',
 pat:"radial-gradient(ellipse 34px 26px at 88% 16%,rgba(110,74,28,.2) 60%,transparent 62%),radial-gradient(ellipse 15px 12px at 78% 24%,rgba(110,74,28,.16) 60%,transparent 63%),repeating-linear-gradient(92deg,rgba(80,52,20,.05) 0 2px,transparent 2px 7px)"}];
MOF_PAPER.forEach((v,i)=>{const id='lp-mof-'+(i+1);LP_X[id]=v;UNLOCKS[id]={k:'paper',n:`${v.n} (${MOF_RAR[i]})`,src:'mof'};
  try{const el=document.createElement('style');el.id=id+'-css';el.textContent=`.${id}{${['bg','ink','bd','acc','pat','ps','pr','bw','bs','sh','pl','ff'].filter(k=>v[k]).map(k=>`--lp-${k}:${v[k]}`).join(';')}}${v.x?`.bub.lpx.${id}{${v.x}}`:''}`;document.head.appendChild(el);}catch(e){}});
Object.assign(UNLOCKS,{'fp-cliff':{k:'fpat',n:'Cliff Face',src:'mof'},'pb-mountain':{k:'ppback',n:'Carved in Stone',src:'mof'}});
const mofPieces=k=>k>=1&&k<=10?[...(k<=5?['lp-mof-'+k]:[]),'fp-cliff','pb-mountain']:[],mofIs=id=>/^(lp-mof-[1-5]|fp-cliff|pb-mountain)$/.test(id);
UNLOCK_SOURCES.push({earned:n=>mofPieces(mofTop(n)),how:id=>!mofIs(id)?null:id.startsWith('lp-')?`Give the ${['most','second most','third most','fourth most','fifth most'][id.slice(-1)-1]} to your region’s Mountain of Faces by the day it is finished.`:'Be one of the ten nations that gave the most when your region’s Mountain of Faces is finished.'});
uxUnlockInfo=(f=>function(x){return mofIs(x)?{label:'See the wonders',view:'wonder',target:'.wd-who'}:f.apply(this,arguments);})(uxUnlockInfo);
/* the card back is chosen in Par Pari's Card Studio, not in Customise: a link to it opens that */
UNLOCK_AT['pb-mountain']={view:'parpari',href:'#parpari',late:1,target:'.prp-studio [data-k="w"][data-v="mountain"]',
  setup:()=>{if(PRP.tick)clearTimeout(PRP.tick);Object.assign(PRP,{tick:0,match:null,past:'',tu:null,boards:false,rec:false,studio:true,msg:''});}};
/* the Cliff Face: rock at the hoist, in the second colour, whose edge is a face looking out over the field; layers of the
   third in the rock, and its light along the profile */
const MOF_FG={f:'M0,0H104L112,12L109,26L122,40L119,58L128,70L121,76L124,88L153,118L149,127L131,130L133,138L143,144L136,151L142,158L131,166L134,181L118,193L100,200H0Z',
  e:'M104,0L112,12L109,26L122,40L119,58L128,70L121,76L124,88L153,118L149,127L131,130L133,138L143,144L136,151L142,158L131,166L134,181L118,193L100,200',
  s:'M0,34L46,26L88,38L92,46L48,36L0,45ZM0,92L38,100L70,94L74,102L40,109L0,101ZM0,150L52,142L96,156L98,164L52,152L0,160Z',y:'M92,80L118,82L108,90L94,89Z'};
FG_PAT.cliff=(a,b,c,d,R)=>[R(0,0,300,200,a)+`<path d="${MOF_FG.f}" fill="${b}"/><path d="${MOF_FG.s}" fill="${c}"/><path d="${MOF_FG.y}" fill="${a}"/><path d="${MOF_FG.e}" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>`,226,100,.62];
PATTERNS.cliff=['Cliff Face',3];FG_UNDER.cliff=0;FG_PU.cliff='fp-cliff';FG_PFB.cliff='plain';FG_OWN.cliff='f';
/* the card back stands with the Shop's in the Card Studio (functions/parpari-core.js draws it; the server asks the record) */
pkBacks=(f=>function(){const L=f.apply(this,arguments),own=mofTop(S.nation)>0;return own||mofActive()?L.concat([{w:'mountain',p:'mountain',id:'pb-mountain',own,pack:'the Mountain of Faces'}]):L;})(pkBacks);

/* civic honours: its phases count with the other wonders' */
chWonders=(f=>function(n){return f.apply(this,arguments)+(n?mofRewarded(n.mof).length+num0(n.mofx&&n.mofx.c):0);})(chWonders);
const aMof=x=>achM(x,'mof',()=>x.n&&x.n.mof?mofSum(x.n.mof):0);
achDef('bld','bld-mof4000','g','Mountain Mover','Give 4,000 resources towards the Mountain of Faces.',4000,x=>aMof(x));
achDef('bld','bld-moftop','g','Carved in Stone','Be one of the five nations whose leaders are carved into your region’s Mountain of Faces.',1,x=>{const k=mofTop(x.n);return achYes(k>0&&k<=5);},{fm:'bool'});
achDef('bld','bld-wonders8','g','The Eighth Wonder','Give to every one of your region’s eight wonders, from the Great Statue to the Mountain of Faces.',1,x=>achYes(aMof(x)>0&&aGifts(x)>0&&aLth(x)>0&&aDam(x)>0&&aHal(x)>0&&GWS_IDS.every(id=>aGws(x,id)>0)),{fm:'bool'});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.mof={wall:()=>mofWall(mofState().T),mark:mofMark,state:mofState,tally:mofTally,give:mofGive,press:mofPress,face:mofFace,raise:mofRaise,due:mofDue,cost:mofCost,total:mofTotal,iron:mofIron,cap:mofCapOf,share:mofShareOf,seams:mofSeams,top:mofTop,land:mofLand,
  PH:MOF_PH,VOTE:MOF_VOTE,ISSUES:MOF_ISSUES,N:MOF_N,pieces:mofPieces,mdCap:n=>mdCap(n),active:mofActive,reg:()=>REG.id,backs:()=>pkBacks()};}catch(e){}

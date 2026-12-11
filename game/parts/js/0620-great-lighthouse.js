/* ───────── the Great Lighthouse: the region's second wonder, begun once its Great Statue is finished ─────────
   Built like the statue, from what every player nation keeps in its own record: n.lth = {r: region id, p: {phase: {resource:
   amount}} what it gave to each phase, ph: phases it has seen finished, t: last gift, t0: first gift, h: its latest gifts for
   the happenings, fx: {phase: time} the phases its own gift finished, k: 1-3 when it was among the three biggest givers as the
   lamp was lit}. Harder than the statue: twelve phases and twice the resources. No nation may give more than LTH_CAP of a
   phase, so every phase takes at least LTH_HANDS nations, and a finished phase pays LTH_LAND land credits only to the nations
   that gave at least LTH_SHARE of it. The three biggest givers when it is lit are named in gold, silver and bronze on the
   plaque and receive the Keeper's Beam pattern for their nation card, which nothing else gives. The page stays 'wonder':
   once the statue is finished, its menu link, map marker and region card become the lighthouse's, and the statue moves to
   the page's past projects. */
const LTH_PH=[
  ['The causeway','A causeway of dressed stone out across the shallows to the rock, wide enough for two carts and one argument.',{timber:200,iron:80,food:60}],
  ['The foundations','Footings cut into the living rock, pinned with iron as thick as a wrist. The sea has been asked to stay out.',{timber:160,iron:160,goods:80}],
  ['The keeper’s cottage','Two rooms, a stove and a logbook, for a keeper who will see nobody for weeks and write about the weather every hour.',{timber:140,goods:160,food:140}],
  ['The base course','Granite blocks dovetailed together, so that every wave which hits one of them hits them all.',{iron:160,goods:300,food:80}],
  ['The lower tower','Courses of white stone with a broad red band, so that sailors can tell it from the lighthouses of other regions.',{iron:180,goods:300,food:60}],
  ['The stair','Two hundred and forty cast-iron steps in a spiral. Every nation of the region has been told that its step is the one in the middle.',{iron:260,oil:60,goods:200}],
  ['The upper tower','The tower climbs above the gulls, and a second red band goes on at a height the painters prefer not to discuss.',{iron:200,goods:320,food:80}],
  ['The gallery','An iron balcony round the top, for cleaning the windows and for looking out to sea dramatically.',{iron:240,oil:80,goods:300,food:80}],
  ['The lantern room','Twelve panes of thick glass in a bronze frame, to be polished daily by a keeper who has already started complaining about it.',{timber:100,iron:160,goods:400}],
  ['The great lens','A beehive of glass prisms taller than a person, ground to throw the light of one lamp thirty miles out to sea.',{iron:120,oil:160,goods:420}],
  ['The lamp and clockwork','A lamp with three wicks, and a clockwork that turns the lens once every ten seconds, if somebody remembers to wind it.',{iron:190,oil:220,goods:270}],
  ['The first lighting','A feast on the causeway at dusk, a brass band, and a keeper with a very long match.',{oil:180,goods:100,food:600}]];
const LTH_N=LTH_PH.length,LTH_LAND=4,LTH_SHARE=0.05,LTH_CAP=0.4,LTH_HANDS=3,LTH_HAP_N=10,LTH_MEDAL=['gold','silver','bronze'];
const lthTot=d=>RES.reduce((s,r)=>s+(LTH_PH[d][2][r]||0),0);
/* the least a nation gives to a phase to share its reward, and the most it may give to it */
const lthShareOf=d=>Math.ceil(lthTot(d)*LTH_SHARE),lthCapOf=d=>Math.floor(lthTot(d)*LTH_CAP);
const lthName=()=>regText('The Great Lighthouse of the Meridian Reach');
const lthMine=n=>!!(n&&n.lth&&n.lth.r===REG.id);
const lthGave=(w,d)=>{const o=w&&w.p&&w.p[d];return o?RES.reduce((s,r)=>s+num0(o[r]),0):0;};
const lthSum=w=>w&&w.p?Object.keys(w.p).reduce((s,k)=>s+lthGave(w,k),0):0;
const lthRes=w=>{const c={};if(w&&w.p)for(const o of Object.values(w.p))for(const r of RES){const v=num0(o&&o[r]);if(v>0)c[r]=(c[r]||0)+v;}return c;};
/* the region's lighthouse, from every player nation's gifts: phase by phase, as each gift is kept against its phase */
let lthMemo={k:'',v:null};
function lthState(records,region){
  const custom=Array.isArray(records),reg=region||REG.id,L=(custom?records:allNations()).filter(x=>!x.npc&&x.n&&x.n.lth&&x.n.lth.r===reg);
  const key=reg+'|'+L.map(x=>x.id+':'+x.n.lth.t+':'+(x.n.lth.ph||0)).join(',');if(!custom&&lthMemo.k===key)return lthMemo.v;
  const P=Array.from({length:LTH_N},()=>({})),H=Array.from({length:LTH_N},()=>0),who=[];let floor=0,start=0,end=0;
  for(const x of L){const w=x.n.lth;floor=Math.max(floor,w.ph||0);let sum=0;
    for(let i=0;i<LTH_N;i++){const o=w.p&&w.p[i];if(!o)continue;let s=0;for(const r of RES){const v=num0(o[r]);if(v>0){P[i][r]=(P[i][r]||0)+v;s+=v;}}if(s>0){H[i]++;sum+=s;}}
    if(sum>0){const t0=w.t0||w.t||0;who.push({id:x.id,name:x.n.name,me:!!x.me,sum,c:lthRes(w),t0});if(t0>0&&(!start||t0<start))start=t0;end=Math.max(end,num0(w.t));}}
  /* a phase is finished once it has all it needs from at least LTH_HANDS nations; finished phases stay finished (floor) */
  const full=d=>H[d]>=LTH_HANDS&&RES.every(r=>(P[d][r]||0)+1e-6>=(LTH_PH[d][2][r]||0));
  let done=Math.min(LTH_N,floor);while(done<LTH_N&&full(done))done++;
  const need={},cur=done<LTH_N?LTH_PH[done][2]:{};let want=0,have=0;
  for(const r of RES){const q=cur[r]||0;if(!q)continue;const got=Math.min(q,P[done][r]||0);need[r]=Math.round((q-got)*10)/10;want+=q;have+=got;}
  who.sort((a,b)=>b.sum-a.sum||a.t0-b.t0||(a.id<b.id?-1:1));
  const result={done,need,frac:want?have/want:1,hands:done<LTH_N?H[done]:0,who,start,end:done>=LTH_N?end:0};if(!custom)lthMemo={k:key,v:result};return result;
}
/* when the statue was finished: no gift can follow the last one, so the latest gift of the region's givers */
function wndEndAt(){try{if(wndState().done<WND_N)return 0;let t=0;for(const x of allNations())if(!x.npc&&x.n&&wndMine(x.n))t=Math.max(t,num0(x.n.wnd.t));return t;}catch(e){return 0;}}
/* the lighthouse opens once the region's statue is finished (or someone has already given to it). Once open it stays open,
   and a closed answer is asked again a moment later: the menu asks on every render */
let lthOpenMemo={r:'',v:false,t:0};
function lthOpen(){
  const now=Date.now();if(lthOpenMemo.r===REG.id&&(lthOpenMemo.v||now-lthOpenMemo.t<1500))return lthOpenMemo.v;
  let v=false;try{v=wndState().done>=WND_N||lthState().who.length>0;}catch(e){v=false;}
  lthOpenMemo={r:REG.id,v,t:now};return v;
}
const lthOpenAt=()=>{const a=wndEndAt();if(a)return a;try{return lthState().start;}catch(e){return 0;}};
/* give to the phase in progress: never more than it still needs, nor more than the nation's LTH_CAP of it */
function lthGive(r,amt){
  const n0=S.nation;if(!n0||n0.npc||OBS||!RES.includes(r))return;
  if(!lthOpen()){toast('The Great Lighthouse waits until the Great Statue is finished.');return;}
  const W=lthState(),d=W.done;if(d>=LTH_N){toast('The lighthouse is already lit.');return;}
  const left=W.need[r]||0;if(left<=0){toast(`This phase needs no more ${resName(r)}.`);return;}
  const room=lthCapOf(d)-(lthMine(n0)?lthGave(n0.lth,d):0);
  if(room<1){toast(`${n0.name} has given all it may to this phase: no nation may give more than ${Math.round(LTH_CAP*100)}% of one. The rest must come from other nations.`);return;}
  const now=Date.now(),st=stockNow(n0,now),give=Math.floor(Math.min(amt,left,room,st[r]));if(give<1){toast(`You have no ${resName(r)} to spare.`);return;}
  const n=clone(n0);
  /* the first gift to another region's lighthouse: what was earned at the old one is kept (n.lthx) */
  if(n.lth&&!lthMine(n)){const x=n.lthx||{l:0},k=Math.min(x.k||9,n.lth.k||9);n.lthx={l:(x.l||0)+LTH_LAND*lthRewarded(n).length};if(k<=3)n.lthx.k=k;}
  const w=lthMine(n)?clone(n.lth):{r:REG.id,p:{},ph:0,t:0};
  st[r]-=give;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  w.p=Object.assign({},w.p);const pd=w.p[d]=Object.assign({},w.p[d]);pd[r]=Math.round((num0(pd[r])+give)*10)/10;
  if(!w.t0)w.t0=now;w.t=now;
  /* the record's short list of gifts for the happenings, as the statue's: a gift to the same phase within the hour joins the one before */
  const h=(Array.isArray(w.h)?w.h:[]).map(e=>({...e,c:{...e.c}})),top=h[0];
  if(top&&!top.f&&top.d===d&&now-top.t<WND_HAP_JOIN){top.c[r]=Math.round((num0(top.c[r])+give)*10)/10;top.t=now;}
  else h.unshift({t:now,d,c:{[r]:give}});
  w.h=h.slice(0,LTH_HAP_N);n.lth=w;
  commit(n);const after=lthState();
  if(after.done>d){const m=clone(S.nation);if(m.lth.h&&m.lth.h[0])m.lth.h[0].f=1;m.lth.fx=Object.assign({},m.lth.fx,{[d]:now});const got=lthRaise(m,after.done,now);commit(m);
    toast(after.done>=LTH_N?`${lthName()} is lit, and ${n.name} lit it.${got.length?' '+got.join(' '):''}`:`Phase ${after.done} of ${LTH_N} of the lighthouse is finished: ${LTH_PH[d][0].toLowerCase()}. Next: ${LTH_PH[after.done][0].toLowerCase()}.${got.length?' '+got.join(' '):''}`);}
  else{const mine=lthGave(n.lth,d),sh=lthShareOf(d);
    toast(`${n.name} gave ${give} ${resName(r)} to ${lthName().replace(/^The /,'the ')}.${mine>=sh?'':` Give ${fmt0(sh-mine)} more to this phase to share its reward.`}`);}
  render();
}
/* a record sees phases finish (ph rises): those it gave its share to pay their land credits, noted in its log; at the
   lighting, its place among the three biggest givers is kept in the record (k) */
function lthRaise(n,d,now){
  const w=n.lth,was=w.ph||0;if(!(d>was))return [];
  w.ph=d;const out=[],t=now||Date.now();n.log=n.log||[];
  for(let i=was;i<d&&i<LTH_N;i++)if(lthGave(w,i)>=lthShareOf(i)){n.log.unshift({t,k:'lthr',a:String(i)});out.push(lthRewardText(i));}
  if(d>=LTH_N&&!w.k){let i=-1;try{i=lthState().who.findIndex(x=>x.me);}catch(e){}if(i>=0&&i<3){w.k=i+1;n.log.unshift({t,k:'lthk',a:String(i+1)});out.push(lthTopText(i+1));}}
  n.log=n.log.slice(0,60);return out;
}
const lthRewardText=i=>`Phase ${i+1} of ${LTH_N} of ${lthName().replace(/^The /,'the ')} is finished. For your part: ${LTH_LAND} land credits.`;
const lthTopText=k=>`${lthName()} is lit, and your nation gave the ${['most','second most','third most'][k-1]} towards it: its name is in ${LTH_MEDAL[k-1]} on the plaque, and the Keeper’s Beam pattern is yours in Customise.`;
const lthRewarded=n=>{const w=n&&!n.npc&&n.lth;if(!w)return [];const o=[];for(let i=0;i<Math.min(w.ph||0,LTH_N);i++)if(lthGave(w,i)>=lthShareOf(i))o.push(i);return o;};
const lthLand=n=>n&&!n.npc?LTH_LAND*lthRewarded(n).length+(n.lthx&&Number.isInteger(n.lthx.l)?n.lthx.l:0):0;
const lthTop=n=>{if(!n||n.npc)return 0;const a=n.lth&&n.lth.k,b=n.lthx&&n.lthx.k;return Math.min(a>=1&&a<=3?a:9,b>=1&&b<=3?b:9)%9;};
landEarned=(f=>function(n){return f.apply(this,arguments)+lthLand(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+lthLand(n);})(earnedAt);
COMMIT_HOOKS.push((n,prev,now)=>{if(!lthMine(n)||n.npc)return [];try{return lthRaise(n,lthState().done,now);}catch(e){return [];}});
NORM_HOOKS.push((n,d)=>{
  const w=d&&d.lth;if(!w||typeof w!=='object'||typeof w.r!=='string'||w.r.length>40)return;
  const tm=v=>typeof v==='number'&&isFinite(v)&&v>0?v:0,amts=o=>{const a={};for(const r of RES){const v=Number(o&&o[r]);if(Number.isFinite(v)&&v>0)a[r]=Math.min(v,50000);}return a;};
  const o={r:w.r,p:{},ph:Number.isInteger(w.ph)?clamp(w.ph,0,LTH_N):0,t:tm(w.t)};
  if(w.p&&typeof w.p==='object'&&!Array.isArray(w.p))for(const [k,v] of Object.entries(w.p)){const i=+k;if(!Number.isInteger(i)||i<0||i>=LTH_N||!v||typeof v!=='object')continue;const a=amts(v);if(Object.keys(a).length)o.p[i]=a;}
  if(tm(w.t0))o.t0=w.t0;
  if(Array.isArray(w.h)){const h=[];for(const e of w.h.slice(0,LTH_HAP_N)){if(!e||typeof e!=='object'||!tm(e.t))continue;const g=amts(e.c);if(!Object.keys(g).length)continue;
    const x={t:e.t,d:Number.isInteger(e.d)?clamp(e.d,0,LTH_N-1):0,c:g};if(e.f===1)x.f=1;h.push(x);}if(h.length)o.h=h;}
  if(w.fx&&typeof w.fx==='object'&&!Array.isArray(w.fx)){const fx={};for(const [k,v] of Object.entries(w.fx)){const i=+k;if(Number.isInteger(i)&&i>=0&&i<LTH_N&&tm(v))fx[i]=v;}if(Object.keys(fx).length)o.fx=fx;}
  if(Number.isInteger(w.k)&&w.k>=1&&w.k<=3)o.k=w.k;
  n.lth=o;
});
NORM_HOOKS.push((n,d)=>{const x=d&&d.lthx;if(!x||typeof x!=='object')return;n.lthx={l:Number.isInteger(x.l)?clamp(x.l,0,999):0};if(Number.isInteger(x.k)&&x.k>=1&&x.k<=3)n.lthx.k=x.k;});

/* ── the Keeper's Beam: a card pattern for the three biggest givers, earned no other way ── */
UNLOCKS['p-beam']={k:'pattern',n:'Keeper’s beam',src:'wonder'};
UNLOCK_SOURCES.push({earned:n=>lthTop(n)?['p-beam']:[],how:id=>id==='p-beam'?'Be one of the three nations that gave the most to your region’s Great Lighthouse when it is lit.':null});
uxUnlockInfo=(f=>function(id){return id==='p-beam'?{label:'Visit the lighthouse',view:'wonder',target:'.wd-who'}:f.apply(this,arguments);})(uxUnlockInfo);
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-beam')return f.apply(this,arguments);
  /* a lighthouse on its rock at the right, two beams sweeping left across the card, and the swell below */
  let w='';for(let x=0;x<880;x+=40)w+=`M${x},300q10,-7 20,0t20,0`;for(let x=20;x<820;x+=56)w+=`M${x},280q9,-6 18,0t18,0`;
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round">`
    +`<path d="M928,118L0,26L0,96Z" fill="currentColor" fill-opacity=".1" stroke="none"/><path d="M928,124L0,150L0,214Z" fill="currentColor" fill-opacity=".07" stroke="none"/>`
    +`<path d="M928,118L0,26M928,124L0,214" stroke-opacity=".35"/>`
    +`<path d="M892,320L900,296Q928,286 958,296L968,320"/><path d="M912,296L918,150H938L944,296Z"/><path d="M914.5,240H941.5M913.2,262H942.8M916.5,190H939.5M915.6,210H940.4"/>`
    +`<path d="M908,150V143H948V150ZM910,143V136M916,143V136M922,143V136M928,143V136M934,143V136M940,143V136M946,143V136M909,136H947"/>`
    +`<path d="M917,136V108H939V136ZM924,136V108M932,136V108"/><circle cx="928" cy="121" r="4" fill="currentColor" fill-opacity=".5"/><path d="M914,108L928,94L942,108ZM928,94V86"/>`
    +`<path d="${w}" stroke-opacity=".6"/></g></svg>`;
})(czPatSVG);

/* ── drawing: the lighthouse, phase by phase (in a 240 × 320 box), like the statue: a finished part is solid, the one being
   built rises behind scaffolding as its phase fills, later ones are faint outlines. Eleven parts for the first eleven phases;
   the twelfth is the lighting, at dusk. m: s stone, w the white tower (with its red bands, r), m iron, g glass, l the lens ── */
const LTH_PARTS=[
  {y:[290,300],x:[0,76],m:'s',d:'M0,290H76V300H0Z',j:'M12,290V300M26,290V300M40,290V300M54,290V300M68,290V300M0,295H76'},
  {y:[272,282],x:[78,168],m:'s',d:'M80,282V273H166V282Z',j:'M96,273V282M114,273V282M132,273V282M150,273V282'},
  {y:[238,273],x:[134,178],m:'s',d:'M140,273V252H172V273ZM135,252L156,238L177,252Z',j:'M152,273V264H158V273M144,257H149V262H144ZM163,257H168V262H163Z'},
  {y:[256,273],x:[90,130],m:'s',d:'M92,273V256H128V273Z',j:'M92,264.5H128M101,256V264.5M110,264.5V273M119,256V264.5'},
  {y:[206,256],x:[94,126],m:'w',d:'M95,256L98,206H122L125,256Z',r:'M96.7,232L97.3,222H122.7L123.3,232Z'},
  {y:[208,256],x:[100,120],m:'m',d:'M106,256V246A4,4 0 0 1 114,246V256ZM108,236H112V241H108ZM108,212H112V217H108Z'},
  {y:[160,206],x:[96,124],m:'w',d:'M98,206L101,160H119L122,206Z',r:'M99.4,186L100,176H120L120.6,186Z',j:'M108,194H112V199H108Z'},
  {y:[146,160],x:[92,128],m:'m',d:'M94,160V154H126V160Z',j:'M95,154V146M101,154V146M107,154V146M113,154V146M119,154V146M125,154V146M94.5,146H125.5'},
  {y:[128,154],x:[98,122],m:'g',d:'M101,154V128H119V154Z',j:'M107,154V128M113,154V128M101,141H105M115,141H119'},
  {y:[131,151],x:[102,118],m:'l',d:'M110,131C113.5,131 115,136 115,141C115,146 113.5,151 110,151C106.5,151 105,146 105,141C105,136 106.5,131 110,131Z',j:'M106,136H114M105.3,141H114.7M106,146H114'},
  {y:[103,128],x:[96,124],m:'m',d:'M99,128L110,116L121,128ZM108,116A2,2 0 1 1 112,116A2,2 0 1 1 108,116Z',j:'M110,114V104M110,105L116,107L110,109'}];
function lthSVG(done,frac,o){
  o=o||{};const id='lt'+(++czSeq),lit=done>=LTH_N,dusk=lit?1:done===LTH_N-1?frac:0;
  const M={s:[`url(#${id}s)`,'#7d715a'],w:[`url(#${id}w)`,'#7d7a70'],m:['#3a4644','#1f2726'],g:[lit?'#ffe9a3':'#cfe3ea','#3a4644'],l:[lit?'#fff6c8':`url(#${id}l)`,'#8a6a1c']};
  const shape=(p,cls)=>{const m=M[p.m];return `<g class="wd-p ${cls}"><path d="${p.d}" fill="${m[0]}" stroke="${m[1]}"/>${p.r?`<path d="${p.r}" fill="#b8443a" stroke="#7e2a22" stroke-width=".8"/>`:''}${p.j?`<path d="${p.j}" class="wd-ln" stroke="${m[1]}"/>`:''}</g>`;};
  let body='';
  LTH_PARTS.forEach((p,i)=>{
    if(i<done)body+=shape(p,'wd-on');
    else if(i===done){const cut=p.y[1]-(p.y[1]-p.y[0])*frac;
      body+=`<path d="${p.d}" class="wd-ghost"/><clipPath id="${id}c${i}"><rect x="0" y="${cut.toFixed(1)}" width="240" height="320"/></clipPath><g clip-path="url(#${id}c${i})">${shape(p,'wd-on')}</g>`;}
    else body+=`<path d="${p.d}" class="wd-ghost"/>`;});
  /* scaffolding round the part being built, and a crane once there is height to lift to */
  let scaf='';
  if(done<LTH_PARTS.length){const p=LTH_PARTS[done],x0=p.x[0]-5,x1=p.x[1]+5,y1=done<2?300:Math.min(p.y[1],273),y0=Math.max(96,p.y[0]-8);let s='';
    for(let x=x0;x<=x1+0.1;x+=(x1-x0)/3)s+=`M${x.toFixed(1)},${y1}V${y0}`;
    for(let y=y1-12;y>y0;y-=20)s+=`M${x0-3},${y}H${x1+3}`;
    scaf=`<g class="wd-scaf"><path d="${s}"/></g>`;
    if(p.y[0]<240){const hook=p.y[0]+4;scaf+=`<g class="wd-crane"><path d="M206,274V30M199,274H213M206,34H${(p.x[0]+p.x[1])/2-6}M206,34L190,50M198,34L206,46M${(p.x[0]+p.x[1])/2},34V${hook}"/><rect x="${(p.x[0]+p.x[1])/2-4}" y="${hook}" width="8" height="6"/><rect x="200" y="38" width="12" height="9"/></g>`;}}
  /* the lighting: dusk falls and a crowd gathers on the causeway as its phase fills; lit, the beams sweep out over the sea */
  let crowd='';const ppl=lit?16:done===LTH_N-1?Math.round(16*frac):0;
  for(let i=0;i<ppl;i++){const x=6+(i*29%66),h=6+(i*7%4);crowd+=`<g class="wd-ppl" transform="translate(${x},${290-h})"><circle cx="0" cy="0" r="2"/><path d="M-2.5,${h}C-2.5,3 2.5,3 2.5,${h}Z"/></g>`;}
  let beams='',stars='';
  if(lit){beams=`<path d="M110,138L0,92L0,124Z" fill="#fff3b0" opacity=".42"/><path d="M110,140L240,116L240,150Z" fill="#fff3b0" opacity=".3"/><circle cx="110" cy="141" r="16" fill="#fff3b0" opacity=".35"/>`
    +[[30,40,'#e2b13c'],[208,62,'#c0282d'],[58,20,'#2457a6'],[180,24,'#e2b13c']].map(([x,y,c],i)=>`<g class="wd-fw" style="--d:${i*0.5}s;color:${c}" transform="translate(${x},${y})">${Array.from({length:8},(_,k)=>`<path d="M0,-3V-9" transform="rotate(${k*45})"/>`).join('')}<circle r="1.4"/></g>`).join('');
    stars=[[18,70],[44,58],[150,40],[226,84],[132,18],[86,30],[196,100],[12,112]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".9" fill="#fdf6dc"/>`).join('');}
  const mix=(a,b)=>{const h=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),A=h(a),B=h(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*dusk).toString(16).padStart(2,'0')).join('');};
  const lab=o.label||`${lthName()}: ${lit?'lit':`phase ${done+1} of ${LTH_N}, ${Math.floor(frac*100)}% built`}`;
  return `<svg class="wd-svg${o.cls?' '+o.cls:''}" viewBox="0 0 240 320" role="img" aria-label="${esc(lab)}"><defs>
    <linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix('#cfe2ec','#1f2b47')}"/><stop offset="1" stop-color="${mix('#f3f1ea','#e7a868')}"/></linearGradient>
    <linearGradient id="${id}sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix('#8fb6c6','#41607a')}"/><stop offset="1" stop-color="${mix('#5f8fa6','#22384d')}"/></linearGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e3dac4"/><stop offset="1" stop-color="#b9ad94"/></linearGradient>
    <linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fbfaf5"/><stop offset=".6" stop-color="#ebe8de"/><stop offset="1" stop-color="#cdc9bd"/></linearGradient>
    <linearGradient id="${id}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7a1"/><stop offset="1" stop-color="#b8861c"/></linearGradient></defs>
    <rect width="240" height="320" fill="url(#${id}sky)"/>${stars}
    <rect y="282" width="240" height="38" fill="url(#${id}sea)"/>
    <path d="M0,306q8,-4 16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0M8,314q8,-4 16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/>
    <path d="M62,300L72,284Q92,272 124,272Q170,272 194,282L212,300Z" fill="#8f8573" stroke="#5e5646" stroke-width="1"/><path d="M84,288L98,282M150,284L170,290M120,292L136,296" stroke="#5e5646" stroke-width=".8" fill="none"/>
    ${beams}${body}${scaf}${crowd}</svg>`;
}

/* ── the page: the lighthouse being built, its rules, the plaque, and the region's past projects below ── */
const lthMedal=k=>k>=1&&k<=3?`<span class="wd-mt wd-mt${k}">${cap1(LTH_MEDAL[k-1])}</span>`:'';
function lthPlaque(L,lit){
  if(!L.who.length)return '<p class="hint">No nation has given anything yet. The first gift puts your name at the top of the plaque.</p>';
  return `<ol class="wd-who">${L.who.slice(0,12).map((x,i)=>`<li class="${x.me?'me ':''}${i<3?'wd-m'+(i+1):''}"><span>${nationLink(x.id,x.name,x.me)}${i<3?' '+lthMedal(i+1):''}</span><span class="hint">${esc(costText(Object.fromEntries(RES.filter(r=>x.c[r]>0).map(r=>[r,Math.round(x.c[r])]))))}</span></li>`).join('')}</ol>${L.who.length>12?`<p class="hint">And ${L.who.length-12} more.</p>`:''}
    <p class="hint">${lit?'The three biggest givers when the lamp was lit are named in gold, silver and bronze, and have the Keeper’s Beam pattern for their nation card.':'When the lamp is lit, the three biggest givers are named in gold, silver and bronze, and receive the Keeper’s Beam pattern for their nation card, which nothing else gives.'}</p>`;
}
function lthView(now){
  const n=S.nation;if(!n)return '';const L=lthState(),lit=L.done>=LTH_N,d=L.done,st=stockNow(n,now),mine=L.who.find(x=>x.me);
  const my=i=>lthMine(n)?lthGave(n.lth,i):0;
  const ph=LTH_PH.map(([t,ds,c],i)=>{const s=i<d?'done':i===d?'now':'later',g=my(i),sh=lthShareOf(i);
    const yours=g>=sh?(i<d?' · <b>Yours</b>':' · <b>Yours once it is finished</b>'):g>0?` · You gave ${fmt0(g)} of the ${fmt0(sh)} it takes`:'';
    const rw=`<span class="wd-ph-r">For every nation that gives at least ${fmt0(sh)} to it: ${LTH_LAND} land credits${yours}</span>`;
    return `<li class="wd-ph ${s}"><span class="wd-ph-n num" aria-hidden="true">${i<d?'✓':i+1}</span><span class="wd-ph-b"><b>${esc(t)}</b><span class="hint">${esc(ds)}</span><span class="wd-ph-c">${esc(costText(c))}</span>${rw}${s==='now'?`<span class="bar" role="img" aria-label="${Math.floor(L.frac*100)}% built"><i style="width:${(L.frac*100).toFixed(1)}%"></i></span>`:''}</span></li>`;}).join('');
  let give='';
  if(!lit&&!OBS){const g=my(d),sh=lthShareOf(d),cap=lthCapOf(d),room=Math.max(0,cap-g);
    const rows=RES.filter(r=>(L.need[r]||0)>0).map(r=>{const left=L.need[r],have=Math.floor(st[r]),b=(k,l)=>{const v=Math.min(k,left,have,room);return `<button type="button" class="btn ${k===Infinity?'':'ghost '}sm" data-act="lt-give" data-r="${r}" data-v="${k===Infinity?'max':k}"${v<1?' disabled':''}>${l}</button>`;};
      return `<div class="wd-give"><span class="wd-gr"><b>${esc(cap1(resName(r)))}</b><span class="hint">${fmtAmt(left)} still needed · you have ${have}</span></span><span class="wd-gb">${b(10,'Give 10')}${b(50,'Give 50')}${b(Infinity,'Give what I can')}</span></div>`;}).join('');
    give=`<section class="wd-box"><h2 class="h2">Give to this phase</h2>
      <p class="hint lt-share">You have given ${fmt0(g)} to this phase. ${g>=sh?'That is your share: its reward is yours once it is finished.':`Give ${fmt0(sh-g)} more to share its reward.`} ${room>0?`You may give ${fmt0(room)} more; no nation may give more than ${fmt0(cap)}.`:'That is all one nation may give to it; the rest must come from other nations.'}</p>
      <p class="hint lt-hands">${L.hands?`${L.hands===1?'One nation has':`${L.hands} nations have`} given to this phase`:'No nation has given to this phase yet'}${L.hands<LTH_HANDS?`: it needs at least ${LTH_HANDS} before it can be finished`:''}.</p>${rows}</section>`;}
  else if(!lit)give=`<section class="wd-box"><h2 class="h2">Gifts</h2><p class="hint">The players of ${esc(REG.the)} give to this phase from here. ${obsWord()}, you see the lighthouse as they do.</p></section>`;
  const k=lthTop(n),fin=lit?`<section class="wd-box"><h2 class="h2">Lit</h2><p>The lighthouse stands on the coast of ${esc(REG.the)}, and its beam can be seen thirty miles out. ${mine?`${esc(n.name)} is on the plaque${k?`, in ${LTH_MEDAL[k-1]}, and the Keeper’s Beam pattern is in Customise`:''}.`:'Your nation gave nothing towards it, which the keeper mentions to every visitor.'}</p></section>`:'';
  const got=lthRewarded(n).length;
  return `<header class="vh"><p class="eyebrow">A wonder of ${esc(REG.the)}</p><h1>${esc(lthName())}</h1><p>With the Great Statue finished, the Office of Monuments has turned to the coast. The lighthouse is twice the size of the statue, and no nation can build it alone: no nation may give more than ${Math.round(LTH_CAP*100)}% of a phase, so every phase needs at least ${LTH_HANDS} nations.</p></header>${lit?'':c3Strip(n,now)}
  <div class="wd-grid">
    <figure class="wd-fig paper">${lthSVG(d,L.frac,{cls:'wd-big'})}<figcaption><span class="lbl">${lit?'Lit':`Phase ${d+1} of ${LTH_N}`}</span><b>${esc(lit?'Lit, and turning every ten seconds':LTH_PH[d][0])}</b>${lit?'':`<span class="hint">${Math.floor(L.frac*100)}% of this phase is built.</span>`}</figcaption></figure>
    <div class="wd-side">
      ${fin}${give}
      <section class="wd-box lt-rules"><h2 class="h2">How it is built</h2><ul class="lt-rl">
        <li>Twelve phases, from the causeway to the first lighting: about twice what the statue took.</li>
        <li>No nation may give more than ${Math.round(LTH_CAP*100)}% of a phase, so it takes at least ${LTH_HANDS} nations to finish one.</li>
        <li>A finished phase pays ${LTH_LAND} land credits to every nation that gave at least ${Math.round(LTH_SHARE*100)}% of it.${got?` ${esc(n.name)} has earned ${LTH_LAND*got} so far.`:''}</li>
        <li>When the lamp is lit, the three biggest givers are named in gold, silver and bronze, and receive the Keeper’s Beam pattern for their nation card.</li></ul></section>
      <section class="wd-box"><h2 class="h2">The plaque</h2>${lthPlaque(L,lit)}</section>
    </div>
  </div>
  <section class="wd-box wd-phs"><h2 class="h2">Twelve phases</h2><ol class="wd-phl">${ph}</ol></section>
  ${wndPast(n)}`;
}
/* the region's finished wonders: the statue, with its plaque and its phases folded away */
function wndPast(n){
  let W;try{W=wndState();}catch(e){return '';}if(W.done<WND_N)return '';
  const mine=W.who.find(x=>x.me),end=wndEndAt(),rew=n&&wndMine(n)?wndRewarded(n).length:0;
  return `<section class="wd-box wd-past" id="wd-past"><h2 class="h2">Past projects</h2>
    <article class="wd-pp"><div class="wd-pp-fig">${wndSVG(WND_N,1,{label:`${wndName()}: finished`})}</div><div class="wd-pp-b">
      <h3 class="h3">${esc(wndName())}</h3><p class="hint">Finished${end?' on '+fmtDate(end):''} · ${WND_N} phases · ${W.who.length===1?'one nation':W.who.length+' nations'} on the plaque.</p>
      <p>${mine?`${esc(n.name)} gave ${esc(costText(Object.fromEntries(RES.filter(r=>mine.c[r]>0).map(r=>[r,Math.round(mine.c[r])]))))}${rew?`, which earned it ${WND_LAND*rew} land credits and ${rew===1?'a keepsake':rew+' keepsakes'}`:''}, and may style itself “the Patron”.`:'Your nation gave nothing towards it.'}</p>
      <details class="wd-pd"><summary>The plaque</summary>${wndPlaque(W)}</details>
      <details class="wd-pd"><summary>The ten phases</summary><ol class="wd-phl">${wndPhList(W,n&&wndMine(n)?n.wnd.g||[]:[])}</ol></details>
    </div></article></section>`;
}
VIEWS_EXT.wonder=now=>lthOpen()?lthView(now):wndView(now);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="lt-give"]');if(!el||!S.nation)return;lthGive(el.dataset.r,el.dataset.v==='max'?Infinity:+el.dataset.v);});
/* the menu link, its icon, the Dispatch's links and the office's letters follow the region's current wonder */
const LTH_ICON=NAV_SVG('<path d="M9.4 20.5 10.3 10h3.4l.9 10.5Z"/><path d="M9.6 15.6h4.8"/><path d="M9.2 10h5.6V8.6H9.2Z"/><path d="M10.2 8.6V6h3.6v2.6"/><path d="M9.8 6 12 3.8 14.2 6"/><path d="M15.4 6.6 20.5 5M15.4 7.6l5.1 1.6M8.6 6.6 3.5 5M8.6 7.6 3.5 9.2"/><path d="M6 20.5h12"/>'),WND_ICON=NAV_ICONS.wonder;
Object.defineProperty(NAV_LABELS,'wonder',{get:()=>lthOpen()?'Great Lighthouse':'Great Statue',enumerable:true,configurable:true,set(){}});
Object.defineProperty(NAV_ICONS,'wonder',{get:()=>lthOpen()?LTH_ICON:WND_ICON,enumerable:true,configurable:true,set(){}});
NAV_WORDS.wonder+=' lighthouse beacon lamp coast keeper';
Object.defineProperty(OFFICES['office-monuments'],'go',{get:()=>['wonder',lthOpen()?'Visit the lighthouse':'Visit the statue'],enumerable:true,configurable:true,set(){}});
/* the region's overview card shows the wonder being built */
rgnStatueCard=(f=>function(){
  if(!lthOpen())return f.apply(this,arguments);let L;try{L=lthState();}catch(e){return '';}
  const lit=L.done>=LTH_N,pct=Math.max(0,Math.min(100,Math.round((L.done+(lit?0:L.frac))/LTH_N*100))),link=!OBS&&!!S.nation&&pgAvailable(S.nation,'wonder');
  return `<section class="rgn-card" aria-labelledby="rgn-st-h"><p class="eyebrow">Region wonder</p><h2 class="h3" id="rgn-st-h">${esc(lthName())}</h2>
    <p>${lit?'Lit, and turning every ten seconds.':`Phase ${L.done+1} of ${LTH_N}: ${esc(LTH_PH[L.done][0].replace(/^The /,'the '))}.`}</p>
    <div class="rgn-bar" role="progressbar" aria-label="How far the lighthouse has risen" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
    <p class="hint">${pct}% built${L.who.length?` · ${L.who.length} ${L.who.length===1?'nation has':'nations have'} given towards it`:' · no nation has given towards it yet'}. The Great Statue is finished.</p>
    ${link?`<button type="button" class="linkish small" data-act="go" data-v="wonder">${lit?'See the Great Lighthouse':'Give towards it'}</button>`:''}</section>`;
})(rgnStatueCard);

/* ── on the map: the lighthouse stands on the coast nearest the statue, at least three hexes from it, so the two never share
   a spot (the statue itself may stand by the water) ── */
let lthCellMemo={m:null,c:-1};
function lthCell(){
  if(lthCellMemo.m===MAP)return lthCellMemo.c;const s=wndCell();let best=-1,bd=Infinity;
  const near=new Set(s>=0?[s]:[]);for(let k=0,ring=[s];k<2&&s>=0;k++){const nx=[];for(const a of ring)for(let e=0;e<6;e++){const j=MAP.nbr[a*6+e];if(j>=0&&!near.has(j)){near.add(j);nx.push(j);}}ring=nx;}
  if(s>=0)for(let c=0;c<MAP.N;c++){const t=MAP.T[c];if(t<2||t===4||near.has(c))continue;let sea=false;
    for(let k=0;k<6&&!sea;k++){const j=MAP.nbr[c*6+k];if(j>=0&&MAP.T[j]<2&&!isLake(j))sea=true;}
    if(!sea)continue;const dd=(MAP.cx[c]-MAP.cx[s])**2+(MAP.cy[c]-MAP.cy[s])**2;if(dd<bd){bd=dd;best=c;}}
  lthCellMemo={m:MAP,c:best};return best;
}
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  if(!lthOpen())return;const c=lthCell();if(c<0)return;const [x,y]=M.scr(c);if(x<-60||y<-50||x>M.w+60||y>M.h+30)return;
  const L=lthState(),lit=L.done>=LTH_N,g=M.g,H=6+20*Math.min(1,L.done/(LTH_N-1));
  g.save();g.translate(x,y);g.lineJoin='round';g.strokeStyle=M.col.ink;g.lineWidth=1;
  if(lit){g.fillStyle='rgba(255,226,120,.32)';g.beginPath();g.moveTo(0,-H-1);g.lineTo(-54,-H-16);g.lineTo(-54,-H+10);g.closePath();g.fill();
    g.beginPath();g.moveTo(0,-H);g.lineTo(46,-H-8);g.lineTo(46,-H+12);g.closePath();g.fill();}
  g.fillStyle=M.col.sheet;g.beginPath();g.rect(-7,-4,14,5);g.fill();g.stroke();
  if(L.done>=4){g.fillStyle='#f4f1e8';g.beginPath();g.moveTo(-4,-4);g.lineTo(4,-4);g.lineTo(2.6,-H+4);g.lineTo(-2.6,-H+4);g.closePath();g.fill();g.stroke();
    g.fillStyle='#b8443a';g.fillRect(-3.4,-4-(H-8)*0.55,6.8,3);g.strokeRect(-3.4,-4-(H-8)*0.55,6.8,3);
    if(L.done>=8){g.fillStyle=lit?'#ffe27a':'#cfe3ea';g.beginPath();g.rect(-2.6,-H-1,5.2,5);g.fill();g.stroke();
      if(L.done>=10){g.fillStyle='#3a4644';g.beginPath();g.moveTo(-3.4,-H-1);g.lineTo(0,-H-4.5);g.lineTo(3.4,-H-1);g.closePath();g.fill();g.stroke();}}}
  if(!lit){g.globalAlpha=0.55;g.beginPath();g.moveTo(-7,-4);g.lineTo(-7,-H-2);g.moveTo(7,-4);g.lineTo(7,-H-2);g.moveTo(-7,-H+6);g.lineTo(7,-H+6);g.stroke();g.globalAlpha=1;}
  /* its name on the side away from the statue, whose own name sits under it */
  if(M.s*HEX_W>=13){const sc=wndCell(),dir=sc>=0&&MAP.cx[c]<MAP.cx[sc]?-1:1;g.font='italic 600 11.5px '+MAP_FONT;g.textAlign=dir<0?'right':'left';g.fillStyle=M.col.ink;g.fillText(lit?'The Great Lighthouse':`The Great Lighthouse · ${L.done}/${LTH_N}`,dir*10,-H/2+2);}
  g.restore();
}});
MAP_TIP.push(ctx=>ctx.cell>=0&&(ctx.kind==='main'||ctx.kind==='visit')&&lthOpen()&&ctx.cell===lthCell()?(()=>{const d=lthState().done;return `${lthName()} · ${d>=LTH_N?'lit':`phase ${d+1} of ${LTH_N}`}`;})():null);
MAP_PANEL.push(ctx=>{if(ctx.cell==null||!lthOpen()||ctx.cell!==lthCell())return '';const L=lthState();
  return `<div class="wd-pn"><p class="eyebrow">A wonder of the region</p><p><b>${esc(lthName())}</b>: ${L.done>=LTH_N?'lit.':`phase ${L.done+1} of ${LTH_N}, ${Math.floor(L.frac*100)}% built.`}</p><div class="row"><button type="button" class="btn ghost" data-act="go" data-v="wonder">Visit the lighthouse</button></div></div>`;});
MAP_LEGEND.push(()=>lthOpen()?`<span class="lg"><svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><rect x="2" y="13" width="10" height="2.5" fill="var(--sheet)" stroke="currentColor"/><path d="M5 13h4l-.8-8.5H5.8Z" fill="#f4f1e8" stroke="currentColor" stroke-width=".8"/><path d="M5.4 9h3.2v1.6H5.4Z" fill="#b8443a"/><path d="M5.6 4.5h2.8V2.4H5.6Z" fill="#e2b13c" stroke="currentColor" stroke-width=".6"/></svg>The Great Lighthouse</span>`:'');

/* ── notices: each rewarded phase and the place on the plaque (dated in the log), and a phase finished (as the statue's) ── */
NOTIF_SOURCES.push(n=>(n.log||[]).filter(l=>(l.k==='lthr'&&LTH_PH[+l.a])||(l.k==='lthk'&&+l.a>=1&&+l.a<=3)).map(l=>l.k==='lthr'?{t:l.t,k:'lthr',kl:'The Great Lighthouse',txt:lthRewardText(+l.a),go:'wonder'}
  :{t:l.t,k:'lthk',kl:'The Great Lighthouse',txt:lthTopText(+l.a),go:'wonder',links:[{kind:'unlock',id:'p-beam'}]}));
NOTIF_SOURCES.push(n=>{if(!lthMine(n))return [];const L=lthState();return L.done>(n.lth.ph||0)?[{t:Date.now(),k:'lth',kl:'The Great Lighthouse',txt:L.done>=LTH_N?`${lthName()} is lit.`:`Phase ${L.done} of ${LTH_N} of ${lthName().replace(/^The /,'the ')} is finished.`,go:'wonder'}]:[];});
/* each gift in the region's happenings, as the statue's */
HAP_SOURCES.push((x,now)=>{const n=x&&x.n;if(!n||n.npc||!lthMine(n)||!Array.isArray(n.lth.h))return [];
  const nm=nationLink(x.id,n.name,x.me),st=`<button type="button" class="linkish" data-act="go" data-v="wonder">${esc(lthName().replace(/^The /,'the '))}</button>`;
  return n.lth.h.filter(e=>e.t<=now).map(e=>({t:e.t,txt:`${nm} gave ${list(RES.filter(r=>e.c[r]>0).map(r=>fmt0(e.c[r])+' '+resName(r)))} to ${st}.${e.f&&LTH_PH[e.d]?(e.d===LTH_N-1?' That lit the lighthouse.':` That finished phase ${e.d+1} of ${LTH_N}: ${esc(LTH_PH[e.d][0].toLowerCase())}.`):''}`}));
});
/* the Office of Monuments writes to every nation of the region when the statue is finished, to begin the lighthouse,
   and again when the lamp is lit */
DM_SOURCES.push(n=>{
  if(!lthOpen())return [];const t0=lthOpenAt();if(!t0)return [];const L=lthState(),the=REG.the,nm=lthName().replace(/^The /,'the ');
  const out=[{peer:'office-monuments',t:t0,x:`To every nation of ${the},

${cap1(wndName().replace(/^The /,'the '))} is finished, and this office thanks every nation that carried a bucket. It now turns to the coast.

Work begins on ${nm}, on the shore nearest the statue. It is twice the size of the statue and built in twelve phases, from a causeway across the shallows to the first lighting of its lamp.

It cannot be built by a few: no nation may give more than ${Math.round(LTH_CAP*100)}% of any phase, so every phase needs at least ${LTH_HANDS} nations. A finished phase pays ${LTH_LAND} land credits to every nation that gave at least ${Math.round(LTH_SHARE*100)}% of it.

When the lamp is lit, the three nations that gave the most will have their names on the plaque in gold, silver and bronze, and the Keeper’s Beam for their nation card, which this office will not give for anything else.

Give what your stores can spare on the Great Lighthouse page, under Abroad.

The Office of Monuments and Public Works, ${REG.name}`}];
  if(L.done>=LTH_N&&L.end){const top=L.who.slice(0,3);
    out.push({peer:'office-monuments',t:L.end,x:`To every nation of ${the},

${cap1(nm)} is lit. The keeper struck the match at dusk, the lens turned, and the beam crossed the water for the first time while the brass band played something nobody could identify.

${L.who.length} nations gave towards it.${top.length?` The plaque names ${list(top.map((x,i)=>`${x.name} in ${LTH_MEDAL[i]}`))}.`:''}

This office is now studying plans for the region’s next wonder, and will write when it has chosen one.

The Office of Monuments and Public Works, ${REG.name}`});}
  return out;
});
HELP_EXT.push({k:'lighthouse',t:'The Great Lighthouse',body:()=>`<p>Once a region’s Great Statue is finished, its player nations begin a second wonder: the Great Lighthouse, on the coast nearest the statue. The <button type="button" class="linkish" data-act="go" data-v="wonder">same page</button> under Abroad then shows the lighthouse, with the statue under Past projects, and the Office of Monuments writes to every nation of the region. The lighthouse has twelve phases and needs about twice the statue’s resources. No nation may give more than ${Math.round(LTH_CAP*100)}% of a phase, so each phase needs at least ${LTH_HANDS} nations. A finished phase pays ${LTH_LAND} land credits to every nation that gave at least ${Math.round(LTH_SHARE*100)}% of it. When the lamp is lit, the three nations that gave the most are named in gold, silver and bronze on the plaque, and receive the Keeper’s Beam pattern for their nation card.</p>`});

/* ── achievements: both wonders, a big gift, the gift that finishes a phase, and a place among the top three ── */
const aLth=x=>achM(x,'lth',()=>lthSum(x.n&&x.n.lth));
const aLastStone=x=>achM(x,'lthfx',()=>{const n=x.n||{},a=n.lth&&n.lth.fx?Object.keys(n.lth.fx).length:0,b=n.wnd&&Array.isArray(n.wnd.h)?n.wnd.h.filter(e=>e&&e.f===1).length:0;return a+b;});
achDef('bld','bld-wonders2','s','Statue and Signal','Give to both your region’s Great Statue and its Great Lighthouse.',1,x=>achYes(aGifts(x)>0&&aLth(x)>0),{fm:'bool'});
achDef('bld','bld-lth1000','g','Keeper of the Flame','Give 1,000 resources towards the Great Lighthouse.',1000,aLth);
achDef('bld','bld-laststone','s','The Last Stone','Finish a phase of a region wonder with your own gift.',1,x=>achYes(aLastStone(x)>0),{fm:'bool'});
achDef('bld','bld-lthtop','g','Top of the Plaque','Be one of the three nations that gave the most when your region’s Great Lighthouse is lit.',1,x=>achYes(lthTop(x.n)>0),{fm:'bool'});

/* the browser tests' window into the lighthouse (EDICTUM_PROBE, LTH) */
const lthProbe=()=>({state:lthState,give:lthGive,open:lthOpen,openAt:lthOpenAt,land:n=>lthLand(n),rewarded:n=>lthRewarded(n),top:n=>lthTop(n),PH:LTH_PH,N:LTH_N,share:lthShareOf,cap:lthCapOf,
  cell:lthCell,wcell:wndCell,svg:lthSVG,pat:p=>czPatSVG(p,1),reopen:()=>{lthOpenMemo.t=0;lthOpenMemo.v=false;},wndEndAt,reg:()=>REG.id});
/* ───────── the Great Dam: the region's third wonder, begun once its Great Lighthouse is lit ─────────
   Built like the lighthouse, from what every player nation keeps in its own record: n.dam = {r: region id, p: {phase:
   {resource: amount}}, ph: phases it has seen finished, t: last gift, t0: first gift, h: its latest gifts for the
   happenings, fx: {phase: time} the phases its own gift finished, s: 1 once its share was paid, k: 1-5 its place among the
   five biggest givers at the opening}. Twenty phases and 22,100 resources, heavy in food and timber early and in oil for
   the turbines. No nation may give more than DAM_CAP of a phase, so every phase takes at least DAM_HANDS nations. A nation
   that gives DAM_SHARE of the whole dam (1,105) earns DAM_LAND land credits, and the five biggest givers at the opening earn
   DAM_TOP more on top (5, 4, 3, 2 and 1), the Floodgate pattern and a place on the plaque. It stands on a river, as far from
   the lighthouse as the region's rivers allow. Every five phases a dam edict (blue on the desk) reaches every player nation
   of the region, outside the edict clock. Once open, the tier II works of every nation of the region make DAM_FTR more. */
const DAM_PH=[
  ['The survey','Surveyors walk the valley with chains, poles and a great deal of lunch, and agree where the wall should go after only three fights.',{timber:300,goods:100,food:500}],
  ['Felling the valley','The woods that will one day be under the reservoir come down, and the timber goes into everything the dam needs next.',{timber:400,goods:100,food:450}],
  ['The workers’ camp','Barracks, a canteen, a bathhouse and a cinema for two thousand workers, who will eat more than anyone planned.',{timber:300,goods:150,food:600}],
  ['The cofferdam','A temporary wall of timber cribs and clay that pushes the river aside long enough to see what it has been hiding.',{timber:350,iron:100,goods:100,food:500}],
  ['The diversion tunnel','A tunnel blasted through the valley side, so the river can run round the work instead of through it.',{timber:250,iron:200,oil:100,goods:150,food:450}],
  ['Clearing the riverbed','Centuries of gravel, boulders, three carts and one very old boot dug out of the dry riverbed, down to the rock.',{timber:200,iron:150,oil:100,goods:200,food:450}],
  ['Grouting the bedrock','Cement pumped into every crack of the rock, so the water cannot sneak under the wall it is not allowed through.',{timber:150,iron:250,oil:100,goods:250,food:400}],
  ['The footings','The first concrete is poured, block by block, in a trench as long as a town and as deep as a church.',{timber:200,iron:250,oil:100,goods:300,food:400}],
  ['The spillway','A great stone chute down the valley side, for the days when the river brings more than the dam can hold.',{timber:150,iron:200,oil:150,goods:400,food:350}],
  ['The lower wall','The wall climbs out of its trench in courses of concrete, each poured, cooled and inspected by someone with a clipboard.',{timber:150,iron:250,oil:150,goods:350,food:350}],
  ['The middle wall','Halfway up. The engineers stop saying “if” and start saying “when”, which the accountants find alarming.',{timber:100,iron:250,oil:150,goods:350,food:300}],
  ['The upper wall','The wall rises above the treetops that are left, and the view from the top is now on postcards.',{timber:100,iron:200,oil:150,goods:450,food:300}],
  ['The fish ladder','A staircase of pools beside the wall so the river’s fish can still get upstream, built after a strongly worded petition from the fish.',{timber:100,iron:150,oil:150,goods:300,food:300}],
  ['The penstocks','Four steel pipes as wide as a tram, set into the wall to carry the water down to the turbines.',{timber:50,iron:250,oil:250,goods:350,food:250}],
  ['The turbine hall','A long hall at the foot of the wall, with a travelling crane, tall windows and a floor polished for visitors.',{timber:80,iron:200,oil:300,goods:350,food:250}],
  ['The turbines','Four turbines lowered into place by the crane, a centimetre at a time, while nobody in the hall dares to sneeze.',{iron:250,oil:350,goods:450,food:200}],
  ['Generators and lines','Generators on the turbines and pylons marching out of the valley towards every city of the region.',{timber:70,iron:200,oil:350,goods:350,food:200}],
  ['The crest road','A road along the top of the wall, wide enough for two carts and a brass band, with lamps every twenty metres.',{timber:50,iron:200,oil:150,goods:300,food:250}],
  ['The floodgates','Six steel gates on the spillway, each as heavy as a ship, which open with a sound the valley will remember.',{iron:250,oil:250,goods:300,food:150}],
  ['The opening','The diversion tunnel is closed, the reservoir fills, the floodgates open once for the crowd, and the region has a feast on the crest.',{iron:150,oil:200,goods:300,food:350}]];
const DAM_N=DAM_PH.length,DAM_LAND=4,DAM_SHARE=0.05,DAM_CAP=0.4,DAM_HANDS=3,DAM_HAP_N=10,DAM_TOP=[5,4,3,2,1],DAM_FTR=0.1;
const DAM_MEDAL=['gold','silver','bronze','fourth','fifth'];
const damTot=d=>RES.reduce((s,r)=>s+(DAM_PH[d][2][r]||0),0);
const DAM_TOTAL=DAM_PH.reduce((s,p,i)=>s+damTot(i),0),DAM_SHARE_AT=Math.ceil(DAM_TOTAL*DAM_SHARE);
const damCapOf=d=>Math.floor(damTot(d)*DAM_CAP);
const damName=()=>regText('The Great Dam of the Meridian Reach');
const damMine=n=>!!(n&&n.dam&&n.dam.r===REG.id);
const damGave=(w,d)=>{const o=w&&w.p&&w.p[d];return o?RES.reduce((s,r)=>s+num0(o[r]),0):0;};
const damSum=w=>w&&w.p?Object.keys(w.p).reduce((s,k)=>s+damGave(w,k),0):0;
const damRes=w=>{const c={};if(w&&w.p)for(const o of Object.values(w.p))for(const r of RES){const v=num0(o&&o[r]);if(v>0)c[r]=(c[r]||0)+v;}return c;};
/* the region's dam, from every player nation's gifts, phase by phase; ft: when each phase was first seen finished */
let damMemo={k:'',v:null};
function damState(records,region){
  const custom=Array.isArray(records),reg=region||REG.id,L=(custom?records:allNations()).filter(x=>!x.npc&&x.n&&x.n.dam&&x.n.dam.r===reg);
  const key=reg+'|'+L.map(x=>x.id+':'+x.n.dam.t+':'+(x.n.dam.ph||0)).join(',');if(!custom&&damMemo.k===key)return damMemo.v;
  const P=Array.from({length:DAM_N},()=>({})),H=Array.from({length:DAM_N},()=>0),ft=Array.from({length:DAM_N},()=>0),who=[];let floor=0,start=0,end=0;
  for(const x of L){const w=x.n.dam;floor=Math.max(floor,w.ph||0);let sum=0;
    for(let i=0;i<DAM_N;i++){const o=w.p&&w.p[i];if(o){let s=0;for(const r of RES){const v=num0(o[r]);if(v>0){P[i][r]=(P[i][r]||0)+v;s+=v;}}if(s>0){H[i]++;sum+=s;}}
      const f=w.fx&&w.fx[i];if(f>0&&(!ft[i]||f<ft[i]))ft[i]=f;}
    if(sum>0){const t0=w.t0||w.t||0;who.push({id:x.id,name:x.n.name,me:!!x.me,sum,c:damRes(w),t0});if(t0>0&&(!start||t0<start))start=t0;end=Math.max(end,num0(w.t));}}
  const full=d=>H[d]>=DAM_HANDS&&RES.every(r=>(P[d][r]||0)+1e-6>=(DAM_PH[d][2][r]||0));
  let done=Math.min(DAM_N,floor);while(done<DAM_N&&full(done))done++;
  const need={},cur=done<DAM_N?DAM_PH[done][2]:{};let want=0,have=0;
  for(const r of RES){const q=cur[r]||0;if(!q)continue;const got=Math.min(q,P[done][r]||0);need[r]=Math.round((q-got)*10)/10;want+=q;have+=got;}
  who.sort((a,b)=>b.sum-a.sum||a.t0-b.t0||(a.id<b.id?-1:1));
  /* a phase finished without a recorded finishing gift (a record that left) is dated at the latest gift */
  for(let i=0;i<done;i++)if(!ft[i])ft[i]=end||start;
  const result={done,need,frac:want?have/want:1,hands:done<DAM_N?H[done]:0,who,start,end:done>=DAM_N?end:0,ft};if(!custom)damMemo={k:key,v:result};return result;
}
/* the dam opens once the lighthouse is lit (or someone has already given to it); once open it stays open */
let damOpenMemo={r:'',v:false,t:0};
function damOpen(){
  const now=Date.now();if(damOpenMemo.r===REG.id&&(damOpenMemo.v||now-damOpenMemo.t<1500))return damOpenMemo.v;
  let v=false;try{v=lthState().done>=LTH_N||damState().who.length>0;}catch(e){v=false;}
  damOpenMemo={r:REG.id,v,t:now};return v;
}
const damDone=()=>{try{return damOpen()&&damState().done>=DAM_N;}catch(e){return false;}};
const damPhase=()=>{try{return damOpen()?damState().done:0;}catch(e){return 0;}};
function lthEndAt(){try{if(lthState().done<LTH_N)return 0;return lthState().end||0;}catch(e){return 0;}}
const damOpenAt=()=>{const a=lthEndAt();if(a)return a;try{return damState().start;}catch(e){return 0;}};
function damGive(r,amt){
  const n0=S.nation;if(!n0||n0.npc||OBS||!RES.includes(r))return;
  if(!damOpen()){toast('The Great Dam waits until the Great Lighthouse is lit.');return;}
  const W=damState(),d=W.done;if(d>=DAM_N){toast('The dam is already open.');return;}
  const left=W.need[r]||0;if(left<=0){toast(`This phase needs no more ${resName(r)}.`);return;}
  const room=damCapOf(d)-(damMine(n0)?damGave(n0.dam,d):0);
  if(room<1){toast(`${n0.name} has given all it may to this phase: no nation may give more than ${Math.round(DAM_CAP*100)}% of one. The rest must come from other nations.`);return;}
  const now=Date.now(),st=stockNow(n0,now),give=Math.floor(Math.min(amt,left,room,st[r]));if(give<1){toast(`You have no ${resName(r)} to spare.`);return;}
  const n=clone(n0);
  if(n.dam&&!damMine(n)){const x=n.damx||{l:0},k=Math.min(x.k||9,n.dam.k||9);n.damx={l:(x.l||0)+damLandOf(n.dam)};if(k<=5)n.damx.k=k;}
  const w=damMine(n)?clone(n.dam):{r:REG.id,p:{},ph:0,t:0};
  st[r]-=give;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  w.p=Object.assign({},w.p);const pd=w.p[d]=Object.assign({},w.p[d]);pd[r]=Math.round((num0(pd[r])+give)*10)/10;
  if(!w.t0)w.t0=now;w.t=now;
  const h=(Array.isArray(w.h)?w.h:[]).map(e=>({...e,c:{...e.c}})),top=h[0];
  if(top&&!top.f&&top.d===d&&now-top.t<WND_HAP_JOIN){top.c[r]=Math.round((num0(top.c[r])+give)*10)/10;top.t=now;}
  else h.unshift({t:now,d,c:{[r]:give}});
  w.h=h.slice(0,DAM_HAP_N);n.dam=w;
  const got0=damShareCheck(n,now);
  commit(n);const after=damState();
  if(after.done>d){const m=clone(S.nation);if(m.dam.h&&m.dam.h[0])m.dam.h[0].f=1;m.dam.fx=Object.assign({},m.dam.fx,{[d]:now});const got=got0.concat(damRaise(m,after.done,now));commit(m);
    toast(after.done>=DAM_N?`${damName()} is open, and ${n.name} finished it.${got.length?' '+got.join(' '):''}`:`Phase ${after.done} of ${DAM_N} of the dam is finished: ${DAM_PH[d][0].toLowerCase()}. Next: ${DAM_PH[after.done][0].toLowerCase()}.${got.length?' '+got.join(' '):''}`);}
  else{const mine=damSum(n.dam);
    toast(`${n.name} gave ${give} ${resName(r)} to ${damName().replace(/^The /,'the ')}.${got0.length?' '+got0.join(' '):mine>=DAM_SHARE_AT?'':` Give ${fmt0(DAM_SHARE_AT-mine)} more in all to earn its ${DAM_LAND} land credits.`}`);}
  render();
}
/* the share: once a nation has given DAM_SHARE of the whole dam, its land credits are paid (s) and noted in its log */
function damShareCheck(n,now){
  const w=n.dam;if(!w||w.s||damSum(w)<DAM_SHARE_AT)return [];
  w.s=1;n.log=n.log||[];n.log.unshift({t:now||Date.now(),k:'damr',a:'s'});n.log=n.log.slice(0,60);return [damShareText()];
}
/* a record sees phases finish (ph rises); at the opening its place among the five biggest givers is kept (k) */
function damRaise(n,d,now){
  /* also once open for a record that saw the opening first (its ph already 20) and has no place yet */
  const w=n.dam,was=w.ph||0;if(!(d>was)&&!(d>=DAM_N&&!w.k&&!w.kn))return [];
  w.ph=Math.max(was,d);const out=[],t=now||Date.now();
  if(d>=DAM_N&&!w.k){let i=-1;try{i=damState().who.findIndex(x=>x.me);}catch(e){}if(i>=0&&i<5){w.k=i+1;n.log=n.log||[];n.log.unshift({t,k:'damk',a:String(i+1)});n.log=n.log.slice(0,60);out.push(damTopText(i+1));}else if(i>=5)w.kn=1;}
  return out;
}
const damShareText=()=>`${DAM_LAND} land credits for your part in ${damName().replace(/^The /,'the ')}: your nation has given ${fmt0(DAM_SHARE_AT)}, a twentieth of it.`;
const damTopText=k=>`${damName()} is open, and your nation gave the ${['most','second most','third most','fourth most','fifth most'][k-1]} towards it: its name is on the plaque in ${DAM_MEDAL[k-1]}, with ${DAM_TOP[k-1]} more land credits and the Floodgate pattern in Customise.`;
const damLandOf=w=>w?(w.s||damSum(w)>=DAM_SHARE_AT?DAM_LAND:0)+(w.k>=1&&w.k<=5?DAM_TOP[w.k-1]:0):0;
const damLand=n=>n&&!n.npc?(n.dam?damLandOf(n.dam):0)+(n.damx&&Number.isInteger(n.damx.l)?n.damx.l:0):0;
const damTop=n=>{if(!n||n.npc)return 0;const a=n.dam&&n.dam.k,b=n.damx&&n.damx.k;return Math.min(a>=1&&a<=5?a:9,b>=1&&b<=5?b:9)%9;};
landEarned=(f=>function(n){return f.apply(this,arguments)+damLand(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+damLand(n);})(earnedAt);
COMMIT_HOOKS.push((n,prev,now)=>{if(!damMine(n)||n.npc)return [];try{return damShareCheck(n,now).concat(damRaise(n,damState().done,now));}catch(e){return [];}});
NORM_HOOKS.push((n,d)=>{
  const w=d&&d.dam;if(!w||typeof w!=='object'||typeof w.r!=='string'||w.r.length>40)return;
  const tm=v=>typeof v==='number'&&isFinite(v)&&v>0?v:0,amts=o=>{const a={};for(const r of RES){const v=Number(o&&o[r]);if(Number.isFinite(v)&&v>0)a[r]=Math.min(v,50000);}return a;};
  const o={r:w.r,p:{},ph:Number.isInteger(w.ph)?clamp(w.ph,0,DAM_N):0,t:tm(w.t)};
  if(w.p&&typeof w.p==='object'&&!Array.isArray(w.p))for(const [k,v] of Object.entries(w.p)){const i=+k;if(!Number.isInteger(i)||i<0||i>=DAM_N||!v||typeof v!=='object')continue;const a=amts(v);if(Object.keys(a).length)o.p[i]=a;}
  if(tm(w.t0))o.t0=w.t0;
  if(Array.isArray(w.h)){const h=[];for(const e of w.h.slice(0,DAM_HAP_N)){if(!e||typeof e!=='object'||!tm(e.t))continue;const g=amts(e.c);if(!Object.keys(g).length)continue;
    const x={t:e.t,d:Number.isInteger(e.d)?clamp(e.d,0,DAM_N-1):0,c:g};if(e.f===1)x.f=1;h.push(x);}if(h.length)o.h=h;}
  if(w.fx&&typeof w.fx==='object'&&!Array.isArray(w.fx)){const fx={};for(const [k,v] of Object.entries(w.fx)){const i=+k;if(Number.isInteger(i)&&i>=0&&i<DAM_N&&tm(v))fx[i]=v;}if(Object.keys(fx).length)o.fx=fx;}
  if(w.s===1)o.s=1;
  if(w.kn===1)o.kn=1;
  if(Number.isInteger(w.k)&&w.k>=1&&w.k<=5)o.k=w.k;
  n.dam=o;
});
NORM_HOOKS.push((n,d)=>{const x=d&&d.damx;if(!x||typeof x!=='object')return;n.damx={l:Number.isInteger(x.l)?clamp(x.l,0,99):0};if(Number.isInteger(x.k)&&x.k>=1&&x.k<=5)n.damx.k=x.k;});

/* ── the opened dam powers the region: every tier II works of a nation of the region makes DAM_FTR more ── */
const damFtrMemo=new Map();
bEff=(f=>function(k,t,ln){
  const v=f.apply(this,arguments);if(!(t>=2)||!v||!v.res||!damDone())return v;
  const key=k+'|'+t+'|'+ln;let w=damFtrMemo.get(key);
  if(!w||w.base0!==v){const res={};for(const [r,a] of Object.entries(v.res))res[r]=Array.isArray(a)?a.map(x=>Math.round(x*(1+DAM_FTR)*100)/100):a;w=Object.assign({},v,{res,dam:1,base0:v});damFtrMemo.set(key,w);}
  return w;
})(bEff);

/* ── the Floodgate: a card pattern for the five biggest givers, earned no other way ── */
UNLOCKS['p-flood']={k:'pattern',n:'Floodgate',src:'wonder'};
UNLOCK_SOURCES.push({earned:n=>damTop(n)?['p-flood']:[],how:id=>id==='p-flood'?'Be one of the five nations that gave the most to your region’s Great Dam when it opens.':null});
uxUnlockInfo=(f=>function(id){return id==='p-flood'?{label:'Visit the dam',view:'wonder',target:'.wd-who'}:f.apply(this,arguments);})(uxUnlockInfo);
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-flood')return f.apply(this,arguments);
  /* a curved dam wall on the right, its six gates open, water falling in sheets and spreading into ripples to the left */
  let rip='';for(let i=0;i<6;i++){const y=230+i*14;rip+=`M${40+i*30},${y}q40,-8 80,0t80,0t80,0t80,0`;}
  let gates='',falls='';for(let i=0;i<6;i++){const x=720+i*38;gates+=`M${x},96h24v18h-24Z`;falls+=`M${x+2},114C${x-6},170 ${x-30},200 ${x-60},226M${x+22},114C${x+16},170 ${x-4},204 ${x-34},230`;}
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round">`
    +`<path d="M690,80Q860,64 1000,80V96H690Z" fill="currentColor" fill-opacity=".14"/><path d="M690,96H1000V114H690Z" fill="currentColor" fill-opacity=".08"/>`
    +`<path d="${gates}" fill="currentColor" fill-opacity=".22"/><path d="${falls}" stroke-opacity=".55"/>`
    +`<path d="M0,228H1000V320H0Z" fill="currentColor" fill-opacity=".06" stroke="none"/><path d="${rip}" stroke-opacity=".45"/>`
    +`<path d="M690,80V60M760,72V52M830,68V48M900,68V48M970,72V52M690,60Q830,40 1000,60" stroke-opacity=".5"/></g></svg>`;
})(czPatSVG);

/* ── the dam edicts: one every five phases, blue on the desk, to every player nation of the region ── */
const DAM_ISSUES=[
{id:'dam-valley',c:'society',dam:1,at:5,t:'The Valley Must Be Flooded',q:'The Great Dam is five phases along, and the engineers have published the map nobody wanted to see: when the reservoir fills, it will drown the meadows of the upper valley and the village of Lower Wending, with its church, its pub and two hundred families. Some of them are {D}. The families have written to {CAP}, very politely, asking what exactly {N} intends to do about it.',o:[
 {t:'“Pay them properly, and pay them first,” says Welfare Minister Rosalind Ferrabee. “Every family gets the price of its house and its land, and a little more for the trouble. A wonder should not be built on anyone’s grudge.”',h:'paid the families of Lower Wending',e:{happy:3,equal:2,econ:-2,tax:1,dmst:{goods:-60}},fx:'{N} paid every family of Lower Wending the price of its home and a little more, out of the national stores'},
 {t:'“Move them by decree and be done with it,” says Interior Minister {INT}. “The dam is for the whole region. A village is a village; there are others.”',h:'moved the village by decree',e:{econ:2,civil:-3,happy:-3,safety:1},fx:'{N} moved the families of Lower Wending by decree, and the village held a last, very angry fête'},
 {t:'“Build them a new town upstream, above the waterline,” says architect Imelda Saxthorpe. “Same church, same pub, stone by stone, with a view of the reservoir. In ten years they will thank us.”',h:'built a new Wending above the waterline',e:{happy:2,culture:2,econ:-1,dmst:{timber:-80}},fx:'{N} rebuilt Lower Wending stone by stone above the waterline, and called it Upper Wending'}]},
{id:'dam-cracks',c:'tech',dam:1,at:10,t:'Cracks in the Foundation',q:'Ten phases in, an engineer has found water seeping through hairline cracks at the foot of the Great Dam’s lower wall. It is not much water, and the senior engineer says it is perfectly normal, but she said so while backing slowly away from it. Every nation of the region has been asked how it would like the matter handled, and the {D} newspapers are already printing diagrams.',o:[
 {t:'“Pour more concrete, a lot more,” says Public Works Minister {WRK}. “Seal every crack twice and grout behind it. If we are going to be wrong, let us be wrong with extra concrete.”',h:'sent iron and goods to seal the cracks',e:{safety:3,sci:1,econ:-1,dmst:{iron:-40,goods:-40}},fx:'{N} sent iron and goods to seal the cracks in the Great Dam twice over, and the seepage stopped'},
 {t:'“Let it settle and watch it,” says geologist Hamish Oyelaran-Ross. “New concrete always weeps a little. Measure it every morning, and only panic if the numbers do.”',h:'decided to watch the cracks',e:{sci:2,econ:1,safety:-2},fx:'{N} told the dam’s engineers to measure the seepage every morning, and they are still measuring it'},
 {t:'“Hire the best foreign engineers money can buy,” says consulting engineer Margarethe Okonkwo-Lindqvist. “They will find what ours missed, and charge us for the privilege.”',h:'hired foreign engineers',e:{sci:3,safety:2,econ:-2,tax:1},fx:'{N} hired foreign engineers to inspect the Great Dam, who found three more cracks and an invoice'}]},
{id:'dam-water',c:'econ',dam:1,at:15,t:'Who Gets the Water?',q:'Fifteen phases in, the reservoir behind the Great Dam is already filling, and every nation of the region wants its share: farmers want irrigation canals, factories want cheap electricity, and the cities want both, at once, for free. The regional water board has asked each nation to send it a proposal by Friday. {N} has been sent four forms, three of them in triplicate.',o:[
 {t:'“Farms first,” says Agriculture Minister Gwenllian Ashdown-Paterson. “Water the fields, feed the people. Nobody ever starved for want of electricity.”',h:'asked for the water to go to the farms',e:{health:2,happy:1,env:1,dmst:{food:120}},fx:'{N} won irrigation canals from the Great Dam, and its harvest came in early'},
 {t:'“Factories first,” says Finance Minister {FIN}. “Cheap power keeps the works running day and night. The fields can have what is left.”',h:'asked for the power to go to the factories',e:{econ:3,wealth:1,env:-2,dmst:{goods:80}},fx:'{N} won cheap power from the Great Dam for its factories, which now run all night'},
 {t:'“A fair quota for everyone, agreed with our neighbours,” says diplomat Anselm Verhoeven-Kaur. “Less for us than we could grab, and no quarrel over it for a hundred years.”',h:'proposed a fair quota for every nation',e:{pol:1,happy:1,equal:2,dmst:{food:50,goods:30}},fx:'{N} proposed a fair water quota for every nation of the region, and the water board adopted it word for word'}]},
{id:'dam-floodgates',c:'culture',dam:1,at:20,t:'Opening the Floodgates',q:'The Great Dam is finished. Tomorrow the floodgates open for the first time, the turbines turn and the lights come on in every city of the region at once, if the wiring holds. Every nation has been offered a place on the crest for the ceremony, and the organisers want to know what {N} will bring.',o:[
 {t:'“A grand ceremony,” says festival director Ottoline Brackenridge. “A feast on the crest, a brass band, fireworks over the reservoir, and our flag on the tallest pole.”',h:'threw a grand feast on the crest',e:{happy:4,culture:2,tour:2,dmst:{food:-150}},fx:'{N} threw the grandest feast on the crest of the Great Dam, and the fireworks lit the reservoir'},
 {t:'“Send the minister, shake the hands, come home,” says Finance Minister {FIN}. “It is a wall with water behind it. We have seen water.”',h:'sent a minister and went home',e:{econ:1,cons:1},fx:'{N} sent one minister to the opening of the Great Dam, who left before the speeches'},
 {t:'“Name the turbines after the nations that gave the most,” says historian Leopold Whitcombe-Nakamura. “Let the names turn for a hundred years, and let ours be one of them.”',h:'proposed naming the turbines after the top builders',e:{culture:3,pol:1,happy:1},fx:'{N} proposed naming the Great Dam’s turbines after the nations that gave the most, and the plaque now has a second line'}]}];
for(const is of DAM_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;}
/* a dam edict's stock effect (dmst): what the nation sends or receives, never below nothing */
applyEffects=(f=>function(n,e){
  if(e&&e.dmst&&n&&!n.npc){const now=Date.now(),st=stockNow(n,now);for(const [r,v] of Object.entries(e.dmst))if(RES.includes(r))st[r]=Math.max(0,num0(st[r])+v);
    n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;e=Object.assign({},e);delete e.dmst;}
  return f.call(this,n,e);
})(applyEffects);
/* due: a dam edict whose phase the region has finished, which this nation has neither on its desk nor seen; it lands
   dated when that phase finished, outside the edict clock (only if the desk has room for it to stay) */
function damDue(n){
  if(!n||n.npc||OBS||!Array.isArray(n.inbox)||!(n.founded>0)||!damOpen())return [];
  let L;try{L=damState();}catch(e){return [];}if(L.done<5)return [];
  const seen=issLast(n),on=new Set(n.inbox.map(x=>x.id));
  return DAM_ISSUES.filter(is=>L.done>=is.at&&!on.has(is.id)&&!seen.has(is.id)).map(is=>({id:is.id,at:Math.max(n.founded,L.ft[is.at-1]||Date.now())}));
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments),due=damDue(m);if(!due.length)return m;
  const out=m===n?clone(m):m;for(const x of due)if(deskN(out.inbox)<EDICT_KEEP)out.inbox.push(x);return out;
})(syncInbox);
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.dam?'<span class="edict-dam">Great Dam</span>':'');})(edictTopicBadge);
/* what each nation chose, in the region's happenings */
HAP_SOURCES.push((x,now)=>{const n=x&&x.n;if(!n||n.npc||!damMine(n)||!Array.isArray(n.answered))return [];
  const nm=nationLink(x.id,n.name,x.me),out=[];
  for(const a of n.answered){const is=ISSUE_BY_ID[a.id];if(!is||!is.dam||!(a.o>=0)||!(a.t<=now))continue;const o=is.o[a.o];if(o&&o.h)out.push({t:a.t,txt:`On the Great Dam’s “${esc(is.t)}”, ${nm} ${esc(o.h)}.`});}
  return out;});

/* ── drawing: the dam, phase by phase, in a 240 × 320 box. The valley and the river are always there; finished parts are
   solid, the part being built fills from the bottom as its phase fills, and later ones are faint outlines ── */
const DAM_PARTS=[
  {y:[284,300],d:'M14,300V286H40V300ZM44,300V290H58V300Z'},
  {y:[270,286],d:'M190,286L196,270L202,286ZM206,286L212,272L218,286ZM222,286L228,268L234,286Z'},
  {y:[270,300],d:'M10,284V272H46V284ZM12,270L28,262L44,270Z'},
  {y:[278,300],d:'M66,300V280H82V300ZM158,300V280H174V300Z'},
  {y:[262,300],d:'M178,300V268A10,10 0 0 1 198,268V300Z'},
  {y:[294,300],d:'M84,300V294H156V294V300Z'},
  {y:[288,294],d:'M84,294V288H156V294Z'},
  {y:[276,288],d:'M80,288V276H160V288Z'},
  {y:[226,290],d:'M162,290L170,226H182L176,290Z'},
  {y:[246,276],d:'M84,276L88,246H152L156,276Z'},
  {y:[214,246],d:'M88,246L92,214H148L152,246Z'},
  {y:[186,214],d:'M92,214L95,186H145L148,214Z'},
  {y:[200,286],d:'M60,286L64,276H70L74,266H80L84,256H88V286Z'},
  {y:[214,276],d:'M100,276V214M110,276V214M120,276V214M130,276V214',pipe:1},
  {y:[262,286],d:'M92,300V280H148V300ZM92,280L120,266L148,280Z'},
  {y:[282,296],d:'M100,296a6,6 0 1 1 12,0ZM114,296a6,6 0 1 1 12,0ZM128,296a6,6 0 1 1 12,0Z'},
  {y:[150,250],d:'M200,250L210,150L220,250ZM205,200H215M207,175H213',pipe:1},
  {y:[178,186],d:'M90,186V178H150V186Z'},
  {y:[190,226],d:'M165,226V194H181V226ZM167,206H179M167,216H179'}];
function damSVG(done,frac,o){
  o=o||{};const id='dm'+(++czSeq),open=done>=DAM_N;
  /* the reservoir rises behind the wall from phase 15, full once open */
  const lvl=open?192:done>=15?250-(done-15+(done===DAM_N-1?frac:0))*10:300;
  const shape=(p,cls)=>p.pipe?`<path d="${p.d}" class="wd-p ${cls}" fill="none" stroke="#4a5052" stroke-width="3"/>`:`<path d="${p.d}" class="wd-p ${cls}" fill="url(#${id}c)" stroke="#5c5e58"/>`;
  let body='';
  DAM_PARTS.forEach((p,i)=>{
    if(i<done)body+=shape(p,'wd-on');
    else if(i===done){const cut=p.y[1]-(p.y[1]-p.y[0])*frac;
      body+=`<path d="${p.d}" class="wd-ghost"${p.pipe?' fill="none"':''}/><clipPath id="${id}k${i}"><rect x="0" y="${cut.toFixed(1)}" width="240" height="320"/></clipPath><g clip-path="url(#${id}k${i})">${shape(p,'wd-on')}</g>`;}
    else body+=`<path d="${p.d}" class="wd-ghost"${p.pipe?' fill="none"':''}/>`;});
  let crane='';if(done>=7&&done<DAM_N-1)crane=`<g class="wd-crane"><path d="M30,286V60M23,286H37M30,64H120M30,64L46,80M120,64V${Math.max(150,lvl-60)}"/><rect x="116" y="${Math.max(150,lvl-60)}" width="8" height="6"/></g>`;
  let crowd='';const ppl=open?14:done===DAM_N-1?Math.round(14*frac):0;
  for(let i=0;i<ppl;i++){const x=94+(i*17%52),h=6;crowd+=`<g class="wd-ppl" transform="translate(${x},${172})"><circle cx="0" cy="0" r="2"/><path d="M-2.5,${h}C-2.5,3 2.5,3 2.5,${h}Z"/></g>`;}
  const spill=open?`<path d="M168,226C160,250 150,280 140,300M176,226C170,256 162,284 154,300" stroke="#e9f4fb" stroke-width="2.4" fill="none" opacity=".85"/>`:'';
  const lab=o.label||`${damName()}: ${open?'open':`phase ${done+1} of ${DAM_N}, ${Math.floor(frac*100)}% built`}`;
  return `<svg class="wd-svg${o.cls?' '+o.cls:''}" viewBox="0 0 240 320" role="img" aria-label="${esc(lab)}"><defs>
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe2ec"/><stop offset="1" stop-color="#eef1ea"/></linearGradient>
    <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d93b8"/><stop offset="1" stop-color="#2f5f82"/></linearGradient>
    <linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e2e0d6"/><stop offset="1" stop-color="#b4b2a6"/></linearGradient></defs>
    <rect width="240" height="320" fill="url(#${id}s)"/>
    <path d="M0,150L40,120L70,170L90,140V320H0Z" fill="#9aa88a" stroke="#6b7760"/><path d="M150,140L180,110L210,150L240,130V320H150Z" fill="#9aa88a" stroke="#6b7760"/>
    ${lvl<300?`<path d="M90,${lvl}H150V184H90Z" fill="url(#${id}w)" opacity=".0"/><rect x="0" y="${lvl}" width="90" height="${300-lvl}" fill="url(#${id}w)" opacity=".75"/>`:''}
    <path d="M0,300H240V320H0Z" fill="#7d8d6c"/><path d="M60,320C90,306 120,304 140,300C160,296 190,304 240,302V320Z" fill="url(#${id}w)"/>
    ${body}${crane}${spill}${crowd}</svg>`;
}

/* ── the page: the dam being built, its rules, the plaque, and the region's past projects below ── */
const damMedal=k=>k>=1&&k<=5?`<span class="wd-mt wd-mt${Math.min(k,3)}">${cap1(DAM_MEDAL[k-1])}</span>`:'';
function damPlaque(L,open){
  if(!L.who.length)return '<p class="hint">No nation has given anything yet. The first gift puts your name at the top of the plaque.</p>';
  return `<ol class="wd-who">${L.who.slice(0,12).map((x,i)=>`<li class="${x.me?'me ':''}${i<3?'wd-m'+(i+1):''}"><span>${nationLink(x.id,x.name,x.me)}${i<5?' '+damMedal(i+1):''}</span><span class="hint">${esc(costText(Object.fromEntries(RES.filter(r=>x.c[r]>0).map(r=>[r,Math.round(x.c[r])]))))}</span></li>`).join('')}</ol>${L.who.length>12?`<p class="hint">And ${L.who.length-12} more.</p>`:''}
    <p class="hint">${open?'The five biggest givers when the floodgates opened are named on the plaque, and have the Floodgate pattern for their nation card.':`When the floodgates open, the five biggest givers are named on the plaque and earn ${list(DAM_TOP.map(String))} more land credits, and the Floodgate pattern for their nation card, which nothing else gives.`}</p>`;
}
function damView(now){
  const n=S.nation;if(!n)return '';const L=damState(),open=L.done>=DAM_N,d=L.done,st=stockNow(n,now),mine=L.who.find(x=>x.me);
  const my=i=>damMine(n)?damGave(n.dam,i):0,tot=damMine(n)?damSum(n.dam):0;
  const ph=DAM_PH.map(([t,ds,c],i)=>{const s=i<d?'done':i===d?'now':'later',g=my(i),ed=DAM_ISSUES.find(x=>x.at===i+1);
    return `<li class="wd-ph ${s}"><span class="wd-ph-n num" aria-hidden="true">${i<d?'✓':i+1}</span><span class="wd-ph-b"><b>${esc(t)}</b><span class="hint">${esc(ds)}</span><span class="wd-ph-c">${esc(costText(c))}</span>${g>0?`<span class="wd-ph-r">You gave ${fmt0(g)}</span>`:''}${ed?`<span class="wd-ph-r dam-ed">When it is finished: the dam edict “${esc(ed.t)}” for every nation of the region</span>`:''}${s==='now'?`<span class="bar" role="img" aria-label="${Math.floor(L.frac*100)}% built"><i style="width:${(L.frac*100).toFixed(1)}%"></i></span>`:''}</span></li>`;}).join('');
  let give='';
  if(!open&&!OBS){const g=my(d),cap=damCapOf(d),room=Math.max(0,cap-g);
    const rows=RES.filter(r=>(L.need[r]||0)>0).map(r=>{const left=L.need[r],have=Math.floor(st[r]),b=(k,l)=>{const v=Math.min(k,left,have,room);return `<button type="button" class="btn ${k===Infinity?'':'ghost '}sm" data-act="dm-give" data-r="${r}" data-v="${k===Infinity?'max':k}"${v<1?' disabled':''}>${l}</button>`;};
      return `<div class="wd-give"><span class="wd-gr"><b>${esc(cap1(resName(r)))}</b><span class="hint">${fmtAmt(left)} still needed · you have ${have}</span></span><span class="wd-gb">${b(10,'Give 10')}${b(50,'Give 50')}${b(Infinity,'Give what I can')}</span></div>`;}).join('');
    give=`<section class="wd-box"><h2 class="h2">Give to this phase</h2>
      <p class="hint dm-share">You have given ${fmt0(tot)} to the dam in all. ${tot>=DAM_SHARE_AT?`That is your share: ${DAM_LAND} land credits are yours.`:`Give ${fmt0(DAM_SHARE_AT-tot)} more in all to earn its ${DAM_LAND} land credits.`} ${room>0?`You may give ${fmt0(room)} more to this phase; no nation may give more than ${fmt0(cap)}.`:'That is all one nation may give to this phase; the rest must come from other nations.'}</p>
      <p class="hint dm-hands">${L.hands?`${L.hands===1?'One nation has':`${L.hands} nations have`} given to this phase`:'No nation has given to this phase yet'}${L.hands<DAM_HANDS?`: it needs at least ${DAM_HANDS} before it can be finished`:''}.</p>${rows}</section>`;}
  else if(!open)give=`<section class="wd-box"><h2 class="h2">Gifts</h2><p class="hint">The players of ${esc(REG.the)} give to this phase from here. ${obsWord()}, you see the dam as they do.</p></section>`;
  const k=damTop(n),fin=open?`<section class="wd-box"><h2 class="h2">Open</h2><p>The Great Dam holds back its reservoir in ${esc(REG.the)}, and its turbines light every city of the region. Every tier II works of the region makes ${Math.round(DAM_FTR*100)}% more. ${mine?`${esc(n.name)} is on the plaque${k?`, in ${DAM_MEDAL[k-1]} place, and the Floodgate pattern is in Customise`:''}.`:'Your nation gave nothing towards it, which the turbine-hall guides mention on every tour.'}</p></section>`:'';
  return `<header class="vh"><p class="eyebrow">A wonder of ${esc(REG.the)}</p><h1>${esc(damName())}</h1><p>With the Great Lighthouse lit, the Office of Monuments has turned inland, to a river far from the coast. The dam is three times the size of the lighthouse and built in twenty phases. No nation may give more than ${Math.round(DAM_CAP*100)}% of a phase, so every phase needs at least ${DAM_HANDS} nations.</p></header>${open?'':c3Strip(n,now)}
  <div class="wd-grid">
    <figure class="wd-fig paper">${damSVG(d,L.frac,{cls:'wd-big'})}<figcaption><span class="lbl">${open?'Open':`Phase ${d+1} of ${DAM_N}`}</span><b>${esc(open?'Open, and the turbines are turning':DAM_PH[d][0])}</b>${open?'':`<span class="hint">${Math.floor(L.frac*100)}% of this phase is built.</span>`}</figcaption></figure>
    <div class="wd-side">
      ${fin}${give}
      <section class="wd-box dm-rules"><h2 class="h2">How it is built</h2><ul class="lt-rl">
        <li>Twenty phases, from the survey to the opening: ${fmt0(DAM_TOTAL)} resources in all, with a great deal of food and timber at the start and oil for the turbines.</li>
        <li>No nation may give more than ${Math.round(DAM_CAP*100)}% of a phase, so it takes at least ${DAM_HANDS} nations to finish one.</li>
        <li>Every nation that gives at least ${fmt0(DAM_SHARE_AT)} in all (a twentieth of the dam) earns ${DAM_LAND} land credits.</li>
        <li>When the floodgates open, the five biggest givers earn ${list(DAM_TOP.map(String))} more land credits, a place on the plaque and the Floodgate pattern.</li>
        <li>Every five phases, a dam edict reaches the desk of every nation of the region, in blue.</li>
        <li>Once open, every tier II works of the region makes ${Math.round(DAM_FTR*100)}% more.</li></ul></section>
      <section class="wd-box"><h2 class="h2">The plaque</h2>${damPlaque(L,open)}</section>
    </div>
  </div>
  <section class="wd-box wd-phs"><h2 class="h2">Twenty phases</h2><ol class="wd-phl">${ph}</ol></section>
  ${lthPast(n)}${wndPast(n).replace('<h2 class="h2">Past projects</h2>','').replace(' id="wd-past"','')}`;
}
/* the lit lighthouse, among the past projects */
function lthPast(n){
  let L;try{L=lthState();}catch(e){return '';}if(L.done<LTH_N)return '';
  const mine=L.who.find(x=>x.me),k=lthTop(n),rew=lthRewarded(n).length;
  return `<section class="wd-box wd-past" id="wd-past"><h2 class="h2">Past projects</h2>
    <article class="wd-pp"><div class="wd-pp-fig">${lthSVG(LTH_N,1,{label:`${lthName()}: lit`})}</div><div class="wd-pp-b">
      <h3 class="h3">${esc(lthName())}</h3><p class="hint">Lit${L.end?' on '+fmtDate(L.end):''} · ${LTH_N} phases · ${L.who.length===1?'one nation':L.who.length+' nations'} on the plaque.</p>
      <p>${mine?`${esc(n.name)} gave ${esc(costText(Object.fromEntries(RES.filter(r=>mine.c[r]>0).map(r=>[r,Math.round(mine.c[r])]))))}${rew?`, which earned it ${LTH_LAND*rew} land credits`:''}${k?`, and is on the plaque in ${LTH_MEDAL[k-1]}`:''}.`:'Your nation gave nothing towards it.'}</p>
      <details class="wd-pd"><summary>The plaque</summary>${lthPlaque(L,true)}</details>
    </div></article></section>`;
}
VIEWS_EXT.wonder=(f=>now=>damOpen()?damView(now):f(now))(VIEWS_EXT.wonder);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="dm-give"]');if(!el||!S.nation)return;damGive(el.dataset.r,el.dataset.v==='max'?Infinity:+el.dataset.v);});
const DAM_ICON=NAV_SVG('<path d="M3 20.5h18"/><path d="M6 20.5 7.5 7h9L18 20.5"/><path d="M7 11h10M6.6 15h10.8"/><path d="M9.5 7v13.5M14.5 7v13.5"/><path d="M3 9c1.5-1 3-1 4.5 0"/>');
Object.defineProperty(NAV_LABELS,'wonder',{get:()=>damOpen()?'Great Dam':lthOpen()?'Great Lighthouse':'Great Statue',enumerable:true,configurable:true,set(){}});
Object.defineProperty(NAV_ICONS,'wonder',{get:()=>damOpen()?DAM_ICON:lthOpen()?LTH_ICON:WND_ICON,enumerable:true,configurable:true,set(){}});
NAV_WORDS.wonder+=' dam reservoir river turbine floodgate';
Object.defineProperty(OFFICES['office-monuments'],'go',{get:()=>['wonder',damOpen()?'Visit the dam':lthOpen()?'Visit the lighthouse':'Visit the statue'],enumerable:true,configurable:true,set(){}});
rgnStatueCard=(f=>function(){
  if(!damOpen())return f.apply(this,arguments);let L;try{L=damState();}catch(e){return '';}
  const open=L.done>=DAM_N,pct=Math.max(0,Math.min(100,Math.round((L.done+(open?0:L.frac))/DAM_N*100))),link=!OBS&&!!S.nation&&pgAvailable(S.nation,'wonder');
  return `<section class="rgn-card" aria-labelledby="rgn-st-h"><p class="eyebrow">Region wonder</p><h2 class="h3" id="rgn-st-h">${esc(damName())}</h2>
    <p>${open?'Open, and the turbines are turning.':`Phase ${L.done+1} of ${DAM_N}: ${esc(DAM_PH[L.done][0].replace(/^The /,'the '))}.`}</p>
    <div class="rgn-bar" role="progressbar" aria-label="How far the dam has risen" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
    <p class="hint">${pct}% built${L.who.length?` · ${L.who.length} ${L.who.length===1?'nation has':'nations have'} given towards it`:' · no nation has given towards it yet'}. The Great Statue and the Great Lighthouse are finished.</p>
    ${link?`<button type="button" class="linkish small" data-act="go" data-v="wonder">${open?'See the Great Dam':'Give towards it'}</button>`:''}</section>`;
})(rgnStatueCard);

/* ── on the map: the dam stands on a river hex (not a stream), as far from the lighthouse as the region's rivers allow,
   by a lake if one is near, on the charted map (the frontier's rivers lie farther off, and took it away). Asked again
   until the rivers are ready ── */
let damCellMemo={m:null,c:-1};
function damCell(){
  if(damCellMemo.m===MAP)return damCellMemo.c;let R=null;try{R=rvData();}catch(e){R=null;}if(!R)return -1;
  const from=(()=>{try{const c=lthCell();return c>=0?c:wndCell();}catch(e){return -1;}})();
  let best=-1,bs=-Infinity;
  for(const [c,rid] of R.at){const rv=R.list[rid];if(!rv||rv.kind==='stream'||MAP.T[c]<2||MAP.T[c]===4||MAP.chart&&MAP.chart[c]<0||c>=FRONT_N)continue;
    let lake=false;for(let k=0;k<6&&!lake;k++){const j=MAP.nbr[c*6+k];if(j>=0&&(isLake(j)||(R.lakeAt&&R.lakeAt.has(j))))lake=true;}
    const dd=from>=0?Math.sqrt((MAP.cx[c]-MAP.cx[from])**2+(MAP.cy[c]-MAP.cy[from])**2):0,sc=dd*(lake?1.15:1)+(rv.kind==='main'?1e-3:0);
    if(sc>bs||(sc===bs&&c<best)){bs=sc;best=c;}}
  damCellMemo={m:MAP,c:best};return best;
}
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  if(!damOpen())return;const c=damCell();if(c<0)return;const [x,y]=M.scr(c);if(x<-60||y<-50||x>M.w+60||y>M.h+30)return;
  const L=damState(),open=L.done>=DAM_N,g=M.g,H=4+10*Math.min(1,L.done/(DAM_N-1));
  g.save();g.translate(x,y);g.lineJoin='round';g.strokeStyle=M.col.ink;g.lineWidth=1;
  if(L.done>=15||open){g.fillStyle='rgba(70,130,180,.55)';g.beginPath();g.ellipse(-12,-H/2,10,5+H/3,0,0,Math.PI*2);g.fill();}
  g.fillStyle=L.done>=8?'#d9d6cb':M.col.sheet;g.beginPath();g.moveTo(-3,-H);g.lineTo(3,-H);g.lineTo(6,1);g.lineTo(-6,1);g.closePath();g.fill();g.stroke();
  if(open){g.strokeStyle='#e9f4fb';g.lineWidth=1.6;g.beginPath();g.moveTo(4,-H+3);g.quadraticCurveTo(9,-2,12,2);g.stroke();}
  else{g.globalAlpha=0.55;g.beginPath();g.moveTo(-8,1);g.lineTo(-8,-H-3);g.moveTo(8,1);g.lineTo(8,-H-3);g.moveTo(-8,-H+3);g.lineTo(8,-H+3);g.stroke();g.globalAlpha=1;}
  if(M.s*HEX_W>=13){g.font='italic 600 11.5px '+MAP_FONT;g.textAlign='left';g.fillStyle=M.col.ink;g.fillText(open?'The Great Dam':`The Great Dam · ${L.done}/${DAM_N}`,10,-H/2+2);}
  g.restore();
}});
MAP_TIP.push(ctx=>ctx.cell>=0&&(ctx.kind==='main'||ctx.kind==='visit')&&damOpen()&&ctx.cell===damCell()?(()=>{const d=damState().done;return `${damName()} · ${d>=DAM_N?'open':`phase ${d+1} of ${DAM_N}`}`;})():null);
MAP_PANEL.push(ctx=>{if(ctx.cell==null||!damOpen()||ctx.cell!==damCell())return '';const L=damState();
  return `<div class="wd-pn"><p class="eyebrow">A wonder of the region</p><p><b>${esc(damName())}</b>: ${L.done>=DAM_N?'open.':`phase ${L.done+1} of ${DAM_N}, ${Math.floor(L.frac*100)}% built.`}</p><div class="row"><button type="button" class="btn ghost" data-act="go" data-v="wonder">Visit the dam</button></div></div>`;});
MAP_LEGEND.push(()=>damOpen()?`<span class="lg"><svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true"><ellipse cx="4" cy="8" rx="4" ry="4" fill="rgba(70,130,180,.55)"/><path d="M6 13 7.5 3h3L12 13Z" fill="#d9d6cb" stroke="currentColor" stroke-width=".8"/></svg>The Great Dam</span>`:'');

/* ── notices: the share, the place on the plaque, and a phase finished ── */
NOTIF_SOURCES.push(n=>(n.log||[]).filter(l=>(l.k==='damr'&&l.a==='s')||(l.k==='damk'&&+l.a>=1&&+l.a<=5)).map(l=>l.k==='damr'?{t:l.t,k:'damr',kl:'The Great Dam',txt:damShareText(),go:'wonder'}
  :{t:l.t,k:'damk',kl:'The Great Dam',txt:damTopText(+l.a),go:'wonder',links:[{kind:'unlock',id:'p-flood'}]}));
NOTIF_SOURCES.push(n=>{if(!damMine(n))return [];const L=damState();return L.done>(n.dam.ph||0)?[{t:Date.now(),k:'dam',kl:'The Great Dam',txt:L.done>=DAM_N?`${damName()} is open.`:`Phase ${L.done} of ${DAM_N} of ${damName().replace(/^The /,'the ')} is finished.`,go:'wonder'}]:[];});
HAP_SOURCES.push((x,now)=>{const n=x&&x.n;if(!n||n.npc||!damMine(n)||!Array.isArray(n.dam.h))return [];
  const nm=nationLink(x.id,n.name,x.me),st=`<button type="button" class="linkish" data-act="go" data-v="wonder">${esc(damName().replace(/^The /,'the '))}</button>`;
  return n.dam.h.filter(e=>e.t<=now).map(e=>({t:e.t,txt:`${nm} gave ${list(RES.filter(r=>e.c[r]>0).map(r=>fmt0(e.c[r])+' '+resName(r)))} to ${st}.${e.f&&DAM_PH[e.d]?(e.d===DAM_N-1?' That opened the dam.':` That finished phase ${e.d+1} of ${DAM_N}: ${esc(DAM_PH[e.d][0].toLowerCase())}.`):''}`}));
});
DM_SOURCES.push(n=>{
  if(!damOpen())return [];const t0=damOpenAt();if(!t0)return [];const L=damState(),the=REG.the,nm=damName().replace(/^The /,'the ');
  const out=[{peer:'office-monuments',t:t0+1,x:`To every nation of ${the},

${cap1(lthName().replace(/^The /,'the '))} is lit, and this office has chosen the region’s next wonder. It turns inland, to the rivers.

Work begins on ${nm}, on a river as far from the lighthouse as the region allows. It is three times the size of the lighthouse and built in twenty phases, from the survey of the valley to the opening of its floodgates. The first phases need a great deal of food and timber, for the camp and the cofferdam; the turbines will need oil.

No nation may give more than ${Math.round(DAM_CAP*100)}% of any phase, so every phase needs at least ${DAM_HANDS} nations. Every nation that gives ${fmt0(DAM_SHARE_AT)} in all, a twentieth of the dam, earns ${DAM_LAND} land credits. When the floodgates open, the five nations that gave the most earn ${list(DAM_TOP.map(String))} more, a place on the plaque and the Floodgate pattern for their nation card.

Every five phases the dam will raise a question for every nation of the region. You will find it on your desk, in blue.

Give what your stores can spare on the Great Dam page, under Abroad.

The Office of Monuments and Public Works, ${REG.name}`}];
  if(L.done>=DAM_N&&L.end){const top=L.who.slice(0,5);
    out.push({peer:'office-monuments',t:L.end,x:`To every nation of ${the},

${cap1(nm)} is open. The diversion tunnel was closed at dawn, the reservoir rose all morning, and at noon the floodgates opened for the crowd on the crest with a roar the whole valley heard. The turbines are turning, and every tier II works of the region now makes ${Math.round(DAM_FTR*100)}% more.

${L.who.length} nations gave towards it.${top.length?` The plaque names ${list(top.map((x,i)=>`${x.name} in ${DAM_MEDAL[i]} place`))}.`:''}

This office is resting its feet, and will write when it has chosen the region’s next wonder.

The Office of Monuments and Public Works, ${REG.name}`});}
  return out;
});
HELP_EXT.push({k:'dam',t:'The Great Dam',body:()=>`<p>Once a region’s Great Lighthouse is lit, its player nations begin a third wonder: the Great Dam, on a river as far from the lighthouse as the region allows. The <button type="button" class="linkish" data-act="go" data-v="wonder">same page</button> under Abroad then shows the dam, with the lighthouse and the statue under Past projects. The dam has twenty phases and needs ${fmt0(DAM_TOTAL)} resources. No nation may give more than ${Math.round(DAM_CAP*100)}% of a phase, so each phase needs at least ${DAM_HANDS} nations. Every nation that gives ${fmt0(DAM_SHARE_AT)} in all earns ${DAM_LAND} land credits, and when the floodgates open the five that gave the most earn ${list(DAM_TOP.map(String))} more, a place on the plaque and the Floodgate pattern. Every five phases a dam edict, in blue, reaches every nation of the region. Once open, every tier II works of the region makes ${Math.round(DAM_FTR*100)}% more.</p>`});

/* ── achievements ── */
const aDam=x=>achM(x,'dam',()=>damSum(x.n&&x.n.dam));
const aDamVoice=x=>achM(x,'damv',()=>!x.n||x.npc?0:DAM_ISSUES.filter(i=>(x.n.answered||[]).some(a=>a.id===i.id&&a.o>=0)).length);
achDef('bld','bld-wonders3','g','Statue, Signal and Stream','Give to your region’s Great Statue, its Great Lighthouse and its Great Dam.',1,x=>achYes(aGifts(x)>0&&aLth(x)>0&&aDam(x)>0),{fm:'bool'});
achDef('bld','bld-dam1000','g','Dam Builder','Give 1,000 resources towards the Great Dam.',1000,aDam);
achDef('bld','bld-lastgate','s','The Last Gate','Give to the last phase of your region’s Great Dam, the opening.',1,x=>achYes(!!(x.n&&x.n.dam&&damGave(x.n.dam,DAM_N-1)>0)),{fm:'bool'});
achDef('bld','bld-damtop','g','Top Five of the Dam','Be one of the five nations that gave the most when your region’s Great Dam opens.',1,x=>achYes(damTop(x.n)>0),{fm:'bool'});
achDef('bld','bld-damvoice','s','Voice of the River','Answer all four of the Great Dam’s edicts.',4,aDamVoice);

/* the browser tests' window into the dam (EDICTUM_PROBE, DAM) */
const damProbe=()=>({state:damState,give:damGive,open:damOpen,openAt:damOpenAt,land:n=>damLand(n),top:n=>damTop(n),PH:DAM_PH,N:DAM_N,cap:damCapOf,SHARE_AT:DAM_SHARE_AT,TOTAL:DAM_TOTAL,
  cell:damCell,lcell:lthCell,svg:damSVG,pat:p=>czPatSVG(p,1),due:damDue,ISSUES:DAM_ISSUES,bEff:(k,t,ln)=>bEff(k,t,ln),reopen:()=>{damOpenMemo.t=0;damOpenMemo.v=false;},reg:()=>REG.id});



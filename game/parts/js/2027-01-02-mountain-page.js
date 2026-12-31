/* ───────── the Mountain of Faces: what the rest of the game shows of it (docs/mountain-of-faces.md) ─────────
   Its picture and its page are a lazy page, game/lazy/mountain.js, asked for when the mountain is first shown; here is what
   they are lent, and the menu, the region's card, the map, the notices, the letters and the Dispatch. The rules are in
   2027-01-02-mountain-rules.js. */
/* a portrait drawn by run, with f told where each of its layers begins (its name) and ends (the name and a 2) */
function mofLayers(f,run){const was=ptHook;ptHook=(k,X)=>{f(k,X.lay.length);if(was)was(k,X);f(k+'2',X.lay.length);};try{return run();}finally{ptHook=was;}}
LZ_API.mountain=()=>({S,OBS:!!OBS,reg:()=>REG,esc,ptBust,mofLayers,more:()=>(pt10On?1:0)+(pt2On?2:0),mofW,mofSeams,mofSnap,mofState,mofGave,mofCost,mofTot,mofTotal,mofIron,mofCapOf,mofShareOf,mofLandAt,mofHandsAt,mofLive,mofRewarded,mofLandOf,mofName,allNations,shopDark,gwsHash,
  N:MOF_N,PH:MOF_PH,mofPh,VOTE:MOF_VOTE,ISSUES:MOF_ISSUES,TOP:MOF_TOP,RAR:MOF_RAR,XPR:MOF_XPR,DAY:MOF_DAY,MD:MOF_MD,RES:MOF_RES,HANDS:MOF_HANDS,c3Strip,stockNow,costText,resName,fmt0,fmtAmt,fmtTime,dayTail,fmtDate,cap1,list,ordinal,nationLink,obsWord,
  pastAll:gwsPastAll,mofWall,emblemSVG,czCharge,syncInbox,backSvg:pkBackSvg,flagSVG,LP_X,sound:()=>[SND.k.stamp?sfxCtx():null,SND.v/100]});
VIEWS_EXT.wonder=(f=>now=>{if(!S.nation||!mofActive())return f(now);const m=lzMod('mountain');return m?m.view(now):lzWait('mountain','the Mountain of Faces');})(VIEWS_EXT.wonder);
/* the blast, seen at once by whoever's hand it was */
function mofBoom(d){const m=lzMod('mountain');if(m&&S.view==='wonder')m.boom(d);}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="mof-give"],[data-act="mof-press"],[data-act="mof-face"]');if(!el||!S.nation||el.disabled)return;const a=el.dataset.act;
  if(a==='mof-give')mofGive(el.dataset.r,el.dataset.v==='max'?Infinity:+el.dataset.v);else if(a==='mof-press')mofPress();else mofFace(+el.dataset.x);});
const MOF_SHORT='Mountain of Faces',MOF_ICON=NAV_SVG('<path d="M2.5 20.5 8 9.5l2.5 3L14 5l7.5 15.5Z"/><path d="M13 13.5c0-1.6 1-2.6 2.4-2.6s2.2 1 2.2 2.2l.9 1.4-.8.4v1.2h-1.2"/>');
{const own=(o,k)=>Object.getOwnPropertyDescriptor(o,k),was=d=>d&&d.get?d.get():d?d.value:undefined;
  for(const [o,k,v] of [[NAV_LABELS,'wonder',()=>MOF_SHORT],[NAV_ICONS,'wonder',()=>MOF_ICON],[OFFICES['office-monuments'],'go',()=>['wonder','Visit the Mountain of Faces']],[DSP_GO,'wonder',()=>'The Mountain of Faces']]){
    const d=own(o,k);Object.defineProperty(o,k,{get:()=>mofActive()?v():was(d),enumerable:true,configurable:true,set(){}});}}
NVX_NOW.add('mof').add('mofp');
NAV_WORDS.wonder+=' mountain faces rushmore carved leader plunger blast goat';
/* the menu's mark: the powder is laid and this nation's hand is not on the plunger */
nvxCompute=(f=>function(n,now){const out=f.apply(this,arguments);try{if(out&&n&&!OBS&&(n.reg||REG.id)===REG.id&&mofActive()){const T=mofState().T;if(T.ready&&!mofLive(T,now||Date.now()).some(x=>x.me)){const x=out.wonder||(out.wonder={k:0,w:[],at:[],e:0,d:0}),w='a plunger to press at the Mountain of Faces';x.k++;x.w.push(w);x.at.push({sel:'#mof-plunger .h2',k:1,w,all:false});}}}catch(e){}return out;})(nvxCompute);
rgnStatueCard=(f=>function(){
  if(!mofActive())return f.apply(this,arguments);const T=mofState().T,open=T.done>=MOF_N,pct=Math.max(0,Math.min(100,Math.round((T.done+(open?0:T.frac))/MOF_N*100))),link=!OBS&&!!S.nation&&pgAvailable(S.nation,'wonder'),top=T.who.slice(0,5);
  return `<section class="rgn-card" aria-labelledby="rgn-st-h"><p class="eyebrow">Region wonder</p><h2 class="h3" id="rgn-st-h">${esc(mofName())}</h2>
    <p>${open?'Finished.':T.ready?`Phase ${T.done+1} of ${MOF_N}: the powder is laid and waits for the plunger.`:`Phase ${T.done+1} of ${MOF_N}: ${esc(mofLow(mofPh(T.done,T.W)[0]))}.`}</p>
    <div class="rgn-bar" role="progressbar" aria-label="How far it has come" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
    <p class="hint">${pct}% built. ${top.length?`${open?'Carved in it':'On the rock now'}: the leaders of ${esc(list(top.map(x=>x.name)))}.`:'No nation has given towards it yet.'} The seven wonders before it are finished.</p>
    ${link?`<button type="button" class="linkish small" data-act="go" data-v="wonder">${open?'See the mountain':T.ready?'Press the plunger':'Give towards it'}</button>`:''}</section>`;
})(rgnStatueCard);
const mofLow=t=>t.replace(/^[A-Z]/,c=>c.toLowerCase());
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.mof?`<span class="edict-gws edict-mof">${is.mv?'The Mountain: your vote':'The Mountain'}</span>`:'');})(edictTopicBadge);
/* the World Council's comparison of the regions */
wacWonderRows=(f=>function(records){const rows=f.apply(this,arguments);
  for(const r of rows){const L=(records||[]).filter(x=>x&&x.n&&x.n.mof&&x.n.mof.r===r.reg),last=r.projects.slice(-GWS_IDS.length),seven=last.every(p=>p.open&&p.state.done>=p.total);r.projects.push({name:'Mountain of Faces',state:mofTally(L,Date.now()),total:MOF_N,open:seven||L.length>0,hands:MOF_HANDS,locked:'Locked until the seventh wonder is complete'});}
  return rows;})(wacWonderRows);

/* ── on the map: the mountain hex nearest the Great Statue, from the third ring on ── */
let mofCellMemo={m:null,c:-1};
function mofCell(){
  if(mofCellMemo.m===MAP)return mofCellMemo.c;let from=-1,out=-1,hill=-1;try{from=wndCell();}catch(e){}
  if(from>=0&&MAP&&MAP.nbr){const taken=new Set([from]);for(const f of [lthCell,damCell,halCell,...GWS_IDS.map(id=>()=>gwsCell(id))])try{const c=f();if(c>=0)taken.add(c);}catch(e){}
    const near=c=>{for(let k=0;k<6;k++)if(taken.has(MAP.nbr[c*6+k]))return true;return false;},ok=c=>!(MAP.chart&&MAP.chart[c]<0)&&!taken.has(c)&&!near(c);
    let front=[from];const seen=new Set(front);
    for(let dist=1;dist<=40&&out<0&&front.length;dist++){const next=[];for(const c of front)for(let k=0;k<6;k++){const j=MAP.nbr[c*6+k];if(j>=0&&!seen.has(j)){seen.add(j);next.push(j);}}next.sort((a,b)=>a-b);
      if(dist>=3){const m=next.find(c=>MAP.T[c]===4&&ok(c));if(m!=null)out=m;if(hill<0){const h=next.find(c=>MAP.T[c]===3&&ok(c));if(h!=null)hill=h;}}front=next;}
    if(out<0)out=hill;}
  mofCellMemo={m:MAP,c:out};return out;
}
const mofOnMap=()=>{if(!mofActive())return null;const T=mofState().T;return T.who.length||T.done>=MOF_N?T:null;};
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const T=mofOnMap();if(!T)return;const c=mofCell();if(c<0)return;const [x,y]=M.scr(c);if(x<-60||y<-50||x>M.w+60||y>M.h+30)return;
  const g=M.g,d=T.done,open=d>=MOF_N,ink=M.col.ink,poly=(p,f,s)=>{g.beginPath();p.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fillStyle=f;g.fill();if(s)g.stroke();};
  g.save();g.translate(x,y);g.lineJoin='round';g.strokeStyle=ink;g.lineWidth=.8;
  if(open){const h=g.createRadialGradient(0,-10,0,0,-10,20);h.addColorStop(0,'rgba(255,226,150,.8)');h.addColorStop(1,'rgba(255,226,150,0)');g.fillStyle=h;g.beginPath();g.arc(0,-10,20,0,Math.PI*2);g.fill();}
  poly([[-19,2],[-15,-8],[-10,-9],[-6,-19],[0,-23],[6,-18],[10,-11],[15,-9],[19,2]],'#a39c92',1);poly([[0,-23],[6,-18],[10,-11],[15,-9],[19,2],[3,2],[6,-8]],'#8a8379');
  /* a head: a skull, a face that looks right, a neck */
  const head=(hx,hy,s)=>{g.save();g.translate(hx,hy);g.scale(s,s);g.fillStyle='#e4dccb';g.strokeStyle='#544c44';g.lineWidth=.55/s;g.beginPath();g.moveTo(-2.4,5);g.quadraticCurveTo(-4,1,-3,-2.4);g.quadraticCurveTo(-1,-5.2,1.8,-3.6);g.quadraticCurveTo(3,-2.8,2.9,-1.4);g.lineTo(4,.5);g.lineTo(3,.9);g.lineTo(3,2.6);g.quadraticCurveTo(2.4,3.4,1.2,3.1);g.lineTo(1.4,5);g.closePath();g.fill();g.stroke();g.restore();};
  if(d>=2&&d<16){g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=.8;g.setLineDash([1.6,1.4]);for(const [a,b,r] of [[0,-11,4],[-8,-5,2.8],[8,-5,2.8]]){g.beginPath();g.arc(a,b,r,0,Math.PI*2);g.stroke();}g.setLineDash([]);}
  [[0,-10.5,1.25],[-7.6,-4.6,.9],[8,-4.6,.9],[-13.4,-1.4,.62],[13.8,-1.4,.62]].forEach((p,i)=>{if(d>=16+i)head(...p);});
  if(d>=7&&d<27){g.strokeStyle='#8a6334';g.lineWidth=.7;g.beginPath();for(const a of [-11,-4,4,11]){g.moveTo(a,2);g.lineTo(a,-12);}for(const b of [-2,-7,-12]){g.moveTo(-12,b);g.lineTo(12,b);}g.stroke();}
  if(T.ready){g.fillStyle='#c0392b';g.beginPath();g.moveTo(16,-14);g.lineTo(23,-11.5);g.lineTo(16,-9);g.closePath();g.fill();g.strokeStyle=ink;g.beginPath();g.moveTo(16,-14);g.lineTo(16,1);g.stroke();}
  if(M.s*HEX_W>=13){g.font='italic 600 11.5px '+MAP_FONT;g.textAlign='left';g.fillStyle=ink;g.fillText(open?'The Mountain of Faces':`The Mountain of Faces · ${d}/${MOF_N}`,22,-6);}
  g.restore();}});
MAP_TIP.push(ctx=>{if(!(ctx.cell>=0)||!(ctx.kind==='main'||ctx.kind==='visit'))return null;const T=mofOnMap();return T&&mofCell()===ctx.cell?`${mofName()} · ${T.done>=MOF_N?'finished':`phase ${T.done+1} of ${MOF_N}`}`:null;});
MAP_PANEL.push(ctx=>{if(ctx.cell==null)return '';const T=mofOnMap();if(!T||mofCell()!==ctx.cell)return '';
  return `<div class="wd-pn"><p class="eyebrow">The eighth wonder of the region</p><p><b>${esc(mofName())}</b>: ${T.done>=MOF_N?'finished.':T.ready?`phase ${T.done+1} of ${MOF_N}, waiting for the plunger.`:`phase ${T.done+1} of ${MOF_N}, ${Math.floor(T.frac*100)}% supplied.`}</p><div class="row"><button type="button" class="btn ghost" data-act="go" data-v="wonder">See the mountain</button></div></div>`;});
MAP_LEGEND.push(()=>mofOnMap()?`<span class="lg"><svg width="16" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">${MOF_ICON.replace(/^<svg[^>]*>|<\/svg>$/g,'')}</svg>The Mountain of Faces</span>`:'');

/* ── notices: what a phase paid, gold, a place at the end; and, from the others' records, a phase finished, the powder laid,
   somebody who pushed past ── */
const mofPair=a=>String(a||'').split(':').map(Number);
NOTIF_SOURCES.push(n=>(n.log||[]).filter(l=>l.k==='mofr'||l.k==='mofg'||l.k==='mofk').map(l=>{const [i,v]=mofPair(l.a);
  if(l.k==='mofk')return i>=1&&i<=10?{t:l.t,k:'mofk',kl:MOF_SHORT,txt:mofTopText(i),go:'wonder',links:mofPieces(i).map(id=>({kind:'unlock',id}))}:null;
  return i>=0&&i<MOF_N&&v>0?{t:l.t,k:l.k,kl:MOF_SHORT,txt:l.k==='mofr'?mofPhaseText(i,v):mofGoldText(i,v),go:'wonder'}:null;}).filter(Boolean));
NOTIF_SOURCES.push(n=>{
  if(!n||n.npc||OBS||!mofActive())return [];const T=mofState().T,now=Date.now(),out=[],w=mofMine(n)?n.mof:null,me=S.uid&&S.mode==='world'?S.uid:null;
  if(T.done<MOF_N&&!T.who.length&&mofState().at)out.push({t:mofState().at,k:'mof',kl:MOF_SHORT,txt:`The seventh wonder is finished, and the eighth begins: ${mofThe()}. The leaders of the five nations that give the most are carved into it.`,go:'wonder'});
  if(w&&T.done>(w.ph||0))out.push({t:now,k:'mof',kl:MOF_SHORT,txt:T.done>=MOF_N?`${mofName()} is finished.`:`Phase ${T.done} of ${MOF_N} of the Mountain of Faces is finished.`,go:'wonder'});
  if(T.ready&&T.rx&&!mofLive(T,now).some(x=>x.me))out.push({t:T.rx,k:'mofp',kl:MOF_SHORT,txt:`The powder is laid for ${mofLow(mofPh(T.done,T.W)[0])}. It takes ${mofHandsAt(T.done,T.W,T.rx,now)} nations on the plunger within a day.`,go:'wonder'});
  if(w&&me)for(const x of T.who)for(const e of x.n.mof.e||[])if(e.o===me&&e.t<=now)out.push({t:e.t,k:'mofe',kl:MOF_SHORT,txt:`${dspClean(x.name,40)} has given more than you to the Mountain of Faces and took ${['first','second','third','fourth','fifth'][e.k-1]} place.`,go:'wonder'});
  return out;});
{const g=NTF_GROUPS.find(x=>x[0]==='wnd');if(g)g[2].push('mof','mofr','mofg','mofk','mofp','mofe');}
HAP_SOURCES.push((x,now)=>{const n=x&&x.n;if(!n||n.npc||!mofMine(n))return [];const nm=nationLink(x.id,n.name,x.me),w=n.mof,out=[],go=t=>`<button type="button" class="linkish" data-act="go" data-v="wonder">${esc(t)}</button>`,M=go('the Mountain of Faces');
  for(const e of w.h||[])if(e.t<=now)out.push({t:e.t,txt:`${nm} gave ${list(MOF_RES.filter(r=>e.c[r]>0).map(r=>fmt0(e.c[r])+' '+resName(r)))} to ${M}.${e.f&&MOF_PH[e.d]?(e.d===MOF_N-1?' That finished it.':` That finished phase ${e.d+1} of ${MOF_N}: ${esc(mofLow(mofPh(e.d,mofState().T.W)[0]))}.`):''}`});
  for(const [d,t] of Object.entries(w.b||{}))if(t<=now)out.push({t,txt:`${nm} pressed the plunger at ${M}${w.fx&&w.fx[d]===t?', and the mountain jumped':''}.`});
  for(const k of [1,2]){const v=w.v&&w.v[k];if(v&&v.t<=now)out.push({t:v.t,txt:`${nm} voted on ${M}: ${esc(mofLow(MOF_VOTE[k-1].o[v.o]))}.`});}
  for(const e of w.e||[])if(e.t<=now)out.push({t:e.t+1,txt:`${nm}${e.n?` passed ${esc(e.n)} and`:''} now stands ${ordinal(e.k)} at ${M}.`});
  for(const a of n.answered||[]){const is=ISSUE_BY_ID[a.id];if(!is||!is.mof||is.mv||!(a.o>=0)||!(a.t<=now))continue;const o=is.o[a.o];if(o&&o.h)out.push({t:a.t,txt:`On the Mountain’s “${esc(is.t)}”, ${nm} ${esc(o.h)}.`});}
  return out;});
if(typeof ST_LOG==='object'&&ST_LOG){ST_LOG.mofr=['cult','Took a share of the Mountain of Faces'];ST_LOG.mofg=['cult','Struck gold in the Mountain of Faces'];ST_LOG.mofk=['cult','Was among the first ten givers to the Mountain of Faces'];}

/* ── the Office of Monuments writes: the work begins, what each vote decided, the unveiling ── */
DM_SOURCES.push(n=>{
  if(!mofActive())return [];const {T,at}=mofState(),out=[],now=Date.now(),sign=`The Office of Monuments and Public Works, ${REG.name}`,to=`To every nation of ${REG.the},`;
  if(at&&at<=now)out.push({peer:'office-monuments',t:at+120000,x:`${to}

This office has built seven wonders. It was asked for a rest, and has decided on a mountain instead.

${mofName()} will carry the leaders of the five nations that give the most, carved from the rock after their own portraits, hats and beards included. Whoever gives the most stands in the middle, larger than the rest. Until the last phase is finished the order can change, and a leader who is overtaken is chiselled off again. Every nation that gives anything at all has a stone with its emblem in the wall at the foot.

It takes thirty phases and ${fmt0(mofTotal([1,1]))} resources, ${fmt0(mofIron([1,1]))} of them iron, for granite is hard on a chisel. No nation may give more than ${Math.round(MOF_CAP*100)}% of a phase. Every finished phase pays ${MOF_LAND} land credits to each nation that gave at least ${Math.round(MOF_SHARE*100)}% of it. Five phases are blasted, and take five nations on the plunger within a day. Three strike gold, which is shared among those who gave to them. We do not know which three. If we did, we would have started there.

After phases 5 and 15 an edict on your desk asks how the work should go on. Read what each answer does before you give it: what most nations choose is what happens.

When it is finished, the first five earn ${list(MOF_TOP.map(String))} land credits and a letter paper each, from legendary to common, and the first ten a flag design and a card back for Par Pari.

Give what your stores can spare on the wonder page, under Abroad.

${sign}`});
  MOF_VOTE.forEach((V,k)=>{const t=T.ft[V.to-1],o=mofW(T.W,k),c=T.votes[k].map(a=>a.length);if(T.done<V.to||!t||t>now)return;
    out.push({peer:'office-monuments',t:t+60000,x:`${to}

The votes on the edict “${ISSUE_BY_ID[V.id].t}” are counted. ${c[0]+c[1]+c[2]?`${V.o.map((x,i)=>`${x}: ${c[i]}`).join('. ')}.`:'There were none, which saved time.'}

The region has decided: ${mofLow(V.o[o])}. ${V.say[o]}

${sign}`});});
  if(T.done>=MOF_N&&T.at&&T.at<=now){const top=T.who.slice(0,5);out.push({peer:'office-monuments',t:T.at+60000,x:`${to}

${mofName()} is finished. ${MOF_PH[MOF_N-1][1]}

${T.who.length===1?'One nation':T.who.length+' nations'} gave towards it.${top.length?` Carved into it are the leaders of ${list(top.map(x=>x.name))}.`:''} They will look exactly like this for the next eleven thousand years, so any change of hairstyle comes too late.

For as long as it stands, every nation of the region has room for ${MOF_MD[mofW(T.W,1)]} more mandate.

This office has now built eight wonders and would like to sit down.

${sign}`});}
  return out;});

/* ── the Dispatch: the work begun, each phase, a place taken in the first five, what was decided, the unveiling ── */
const MOF_RACE=[(a,b)=>[`Sculptors asked to remove a nose`,`${a} has passed ${b} among the givers to the Mountain of Faces. The chalk lines on the rock have been moved, and the nose of ${b}’s leader is now somebody else’s ear.`],
  (a,b)=>[`${a} pushes ${b} aside, on a cliff`,`The leader of ${a} moves up on the Mountain of Faces, and the leader of ${b} moves over. The surveyors have asked for more chalk and less politics.`],
  (a,b)=>[`A change of face on the mountain`,`${b} has been overtaken by ${a}. The masons say it makes no difference to them, as nobody looks like themselves from forty metres away.`],
  (a,b)=>[`Iron arrives at the mountain, and a leader leaves`,`The latest gift from ${a} was enough to pass ${b}. Its leader’s outline has been wiped off with a wet cloth and drawn again further along.`],
  (a,b)=>[`“Slightly to the left”`,`That was the instruction to the sculptors after ${a} passed ${b} at the Mountain of Faces. It concerned two heads, each the size of a town hall.`]];
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||ctx.reg!==REG.id||!mofActive())return [];const {T}=mofState(),out=[],inW=t=>typeof t==='number'&&t>=ctx.from&&t<ctx.to&&t<=ctx.now,kick='The Mountain of Faces',go='wonder';
  const L=allNations().filter(x=>!x.npc&&x.n&&x.n.name&&mofMine(x.n)),nm=x=>dspClean(x.n.name,40);
  if(inW(T.start)&&T.who.length){const f=L.find(x=>x.n.mof.t0===T.start);if(f)out.push({k:'mof:begun',t:T.start,sec:'front',kick,h:'Work begins on a mountain that has done nothing wrong',b:`${nm(f)} has sent the first cartloads to the Mountain of Faces, the region’s eighth wonder. The leaders of the five nations that give the most will be carved into it, whether or not it suits them.`,who:[f.id],w:7,go});}
  for(let i=0;i<T.done;i++){if(!inW(T.ft[i]))continue;const last=i===MOF_N-1,who=L.filter(x=>mofGave(x.n.mof,i)>0).map(x=>x.id),top=last?T.who.slice(0,5):[],blast=mofBlast(i,T.W)>0,V=MOF_VOTE.findIndex(v=>v.to===i+1);
    out.push({k:'mof:ph:'+i,t:T.ft[i],sec:last||blast?'front':'culture',kick,h:last?`${mofName()} is unveiled`:blast?`${mofPh(i,T.W)[0]}: windows rattle across ${REG.the}`:`The mountain reaches phase ${i+1} of ${MOF_N}: ${mofLow(mofPh(i,T.W)[0])}`,
      b:`${mofPh(i,T.W)[1]} ${who.length===1?'One nation':who.length+' nations'} gave to this phase.${top.length?` The five leaders are those of ${list(top.map(x=>dspClean(x.name,40)))}.`:''}`,who:(top.length?top.map(x=>x.id):who).slice(0,8),w:last?10:blast?7:(i+1)%5===0?6:4,go});
    if(V>=0){const o=mofW(T.W,V);out.push({k:'mof:vote:'+V,t:T.ft[i]+1,sec:'front',kick,h:V?['The faces will be bigger','The faces stay the size they were','The mountain stops at the chins'][o]:['The region puts the powder away','The region votes for powder, in moderation','The region votes for twice the powder'][o],b:`The nations have answered “${ISSUE_BY_ID[MOF_VOTE[V].id].t}”. ${MOF_VOTE[V].say[o]}`,who:T.votes[V][o].slice(0,8).map(x=>x.id),w:8,go});}}
  for(const x of L)for(const e of x.n.mof.e||[]){if(!inW(e.t))continue;const b=e.o&&L.find(y=>y.id===e.o),[h,t]=b?MOF_RACE[gwsHash(x.id+':'+e.t)%MOF_RACE.length](nm(x),nm(b)):[`${nm(x)} joins the mountain`,`${nm(x)} is now ${ordinal(e.k)} among the givers to the Mountain of Faces, and its leader has been asked to sit still for the sculptors.`];
    out.push({k:'mof:race:'+x.id+':'+e.t,t:e.t,sec:'culture',kick,h,b:t,who:b?[x.id,b.id]:[x.id],w:e.k===1?7:5,go});}
  return out;});
dspPic=(f=>function(s,size){
  /* by its key: the paper puts its own word over a story and x: before its key (dspExt) */
  if(!s||!/^(x:)?mof:/.test(s.k||''))return f.apply(this,arguments);
  try{const m=lzMod('mountain');if(!m)return '';const T=mofState().T,k=size==='l'?'l':'s',ph=/^(?:x:)?mof:ph:(\d+)/.exec(s.k),b=ph&&mofBlast(+ph[1],T.W)?+ph[1]-9:-1;
    return `<figure class="dsp-pic dsp-pic-${k}">${dspPlate(k,dspFit(m.print(m.art(T),b),...DSP_PLATE[k]),mofName())}<figcaption class="dsp-cap">${b>=0?'Seen from the kitchens, which is where everybody was. ':''}${esc(mofName())}${T.done>=MOF_N?', finished.':`, at phase ${T.done+1} of ${MOF_N}: ${esc(mofLow(mofPh(T.done,T.W)[0]))}.`}</figcaption></figure>`;}catch(e){return '';}
})(dspPic);

/* ── help and the French words ── */
HELP_EXT.push({k:'mountain',t:'The Mountain of Faces',body:n=>mofHelp(n)});
function mofHelp(){return `<p>When a region’s seven wonders are finished, the eighth begins on the <button type="button" class="linkish" data-act="go" data-v="wonder">wonder page</button> under Abroad: a mountain with the leaders of five nations carved into it, each from their own portrait in Customise. The five are the ones that gave the most, the first of them largest and in the middle. Until the last phase is finished anyone can push past anyone.</p>
<p>It takes thirty phases and ${fmt0(mofTotal([1,1]))} resources, ${fmt0(mofIron([1,1]))} of them iron. No nation may give more than ${Math.round(MOF_CAP*100)}% of a phase, so each needs at least ${MOF_HANDS} nations, and a finished phase pays ${MOF_LAND} land credits to every nation that gave at least ${Math.round(MOF_SHARE*100)}% of it.</p>
<ul><li>Every nation that gives anything has a stone with its emblem in the wall at the foot, wider the more it gave. The stones stay, whatever their nations do later.</li><li>Phases 10 to 14 are blasted. Once a phase has all it needs, five nations must press the plunger within one day of each other. For every full day that nothing happens one hand fewer is enough, down to two.</li><li>Three phases strike gold, different ones in every region. Each nation that gave at least ${Math.round(MOF_SHARE*100)}% of such a phase gets a share of its ${MOF_SEAM_AU} gold bars.</li><li>The edicts after phases 5 and 15 decide something about the mountain: what the next phases cost, what they pay, how many hands the plunger takes and how big the faces are. Each answer says what it does. The answer most nations give is followed; if two have the same number, the one that reached it first; if nobody votes, nothing changes.</li><li>The five in front may choose their leader’s expression until the unveiling.</li></ul>
<p>When it is finished the first five earn ${list(MOF_TOP.map(String))} land credits and a letter paper each, from legendary to common. The first ten earn the flag design Cliff Face and the Par Pari card back Carved in Stone. Every nation of the region has room for more mandate as long as it stands. The faces never change after that, whoever leads the nations later.</p>`;}
{const c=HELP_CH.find(x=>x[0]==='reg');if(c&&!c[2].includes('mountain')){const i=c[2].indexOf('wonders5');c[2].splice(i<0?c[2].length:i+1,0,'mountain');}}
HELP_SUM.mountain='The eighth wonder: five leaders carved into a mountain, the plunger, the votes and the prizes.';
for(const [k,v] of Object.entries({'Mountain of Faces':'Montagne des Visages','The Mountain of Faces':'La Montagne des Visages','See the mountain':'Voir la montagne'}))if(!(k in FR_UI))FR_UI[k]=v;
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.mofArt=()=>lzLoad('mountain');window.EDICTUM_PROBE.mofCell=mofCell;window.EDICTUM_PROBE.mofWear=w=>cbCall({op:'ppDesign',cd:{w}});window.EDICTUM_PROBE.mofNews=()=>{const n=S.nation,now=Date.now(),mine=(L,...a)=>L.flatMap(f=>{try{return f(...a)||[];}catch(e){return [{err:String(e)}];}});return {bell:mine(NOTIF_SOURCES,n,now).filter(x=>x.err||/^mof/.test(x.k)),hap:allNations().filter(x=>!x.npc).flatMap(x=>mine(HAP_SOURCES,x,now)).filter(x=>x.err||/Mountain/.test(x.txt)),dm:mine(DM_SOURCES,n,now).filter(x=>x.err||x.peer==='office-monuments'&&/Mountain of Faces|The Goat|Powder or/.test(x.x)),help:mofHelp()};};}catch(e){}

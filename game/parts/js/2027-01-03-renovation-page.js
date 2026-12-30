/* ───────── the Great Renovation: what the rest of the game shows of it (docs/great-renovation.md) ─────────
   Its picture and its page are a lazy page, game/lazy/renovation.js, asked for when the renovation is first shown; here is what
   they are lent, and the menu, the region's card, the map, the notices, the letters and the Dispatch. The rules are in
   2027-01-03-renovation-rules.js. */
/* the mountain before it: its name, the five on it, and its own page */
const rnoPast=()=>{if(!mofOpenHere())return null;const c=mofState().T.cv;return {name:mofName(),n:c&&c.f?c.f.length:0,who:c&&c.f?list(c.f.map(f=>f.l.replace(/^The /,'the '))):'',view:now=>{const m=lzMod('mountain');return m?m.view(now):lzWait('mountain','the Mountain of Faces');}};};
LZ_API.renovation=()=>({S,OBS:!!OBS,reg:()=>REG,esc,shopDark,gwsHash,allNations,stockNow,costText,resName,fmt0,fmtAmt,fmtTime,fmtDate,dayTail,cap1,list,ordinal,nationLink,obsWord,pastAll:gwsPastAll,backSvg:pkBackSvg,flagSVG,c3Strip,render:()=>render(),sound:()=>[SND.k.stamp?sfxCtx():null,SND.v/100],
  mountain:rnoPast,
  rnoState,rnoGave,rnoSum,rnoCost,rnoTot,rnoTotal,rnoShareOf,rnoCapOf,rnoRewarded,rnoLandOf,rnoTeamPrize,rnoBar,rnoLive,rnoHandsAt,rnoLookDay,rnoHasSpot,rnoSpotTeam,rnoSlot,rnoName,TEAM:RNO_T,PH:RNO_PH,SPOT:RNO_SPOT,XTRA:RNO_X,ISSUES:RNO_ISSUES,C:RNO_K});
VIEWS_EXT.wonder=(f=>now=>{if(!S.nation||!rnoActive())return f(now);const m=lzMod('renovation');return m?m.view(now):lzWait('renovation','the Great Renovation');})(VIEWS_EXT.wonder);
/* the statue comes upright, seen at once by whoever's pull it was */
function rnoUpright(){const m=lzMod('renovation');if(m&&S.view==='wonder')m.upright();}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="rno-"]');if(!el||!S.nation||el.disabled)return;const a=el.dataset.act,k=+el.dataset.k;
  if(a==='rno-give')rnoGive(k,el.dataset.r,el.dataset.v==='max'?Infinity:+el.dataset.v);else if(a==='rno-look')rnoLook(+el.dataset.i);else if(a==='rno-heave')rnoHeave();
  else{const m=lzMod('renovation');if(a==='rno-join'){if(m)m.joined();rnoJoin(k);}else if(m)m.act(a,el);}});
const RNO_SHORT='Great Renovation',RNO_ICON=NAV_SVG('<path d="M7 20.5h9"/><path d="M8.5 20.5 9 11.5h4.5l.5 9"/><circle cx="11" cy="8" r="2"/><path d="M13 10.8 15.5 5"/><path d="M4 20.5V6M4 9.5h3.5M4 14.5h4"/><path d="M19.5 20.5V8M19.5 11.5h-3.5M19.5 16h-4"/>');
{const own=(o,k)=>Object.getOwnPropertyDescriptor(o,k),was=d=>d&&d.get?d.get():d?d.value:undefined;
  for(const [o,k,v] of [[NAV_LABELS,'wonder',()=>RNO_SHORT],[NAV_ICONS,'wonder',()=>RNO_ICON],[OFFICES['office-monuments'],'go',()=>['wonder','Visit the statue']],[DSP_GO,'wonder',()=>'The Great Renovation']]){
    const d=own(o,k);Object.defineProperty(o,k,{get:()=>rnoActive()?v():was(d),enumerable:true,configurable:true,set(){}});}}
NVX_NOW.add('rno').add('rnop');
NAV_WORDS.wonder+=' renovation statue team plinth bronze gold leaning rope snail bartholomew inspection scaffold';
/* the menu's mark: the ropes are tied and this nation is not on one */
nvxCompute=(f=>function(n,now){const out=f.apply(this,arguments);try{if(out&&n&&!OBS&&(n.reg||REG.id)===REG.id&&rnoActive()){const T=rnoState().T;if(T.pull.ready&&rnoMine(n)&&n.rno.tm>=0&&!rnoLive(T,now||Date.now()).some(x=>x.me)){const x=out.wonder||(out.wonder={k:0,w:[],at:[],e:0,d:0}),w='a rope to pull at the Great Renovation';x.k++;x.w.push(w);x.at.push({sel:'#rno-pull .h2',k:1,w,all:false});}}}catch(e){}return out;})(nvxCompute);
const rnoPct=T=>T.phase==='done'?100:T.on?Math.max(0,Math.min(99,Math.floor(T.frac*100))):0;
/* what is going on, in a sentence */
const rnoNow=T=>T.phase==='done'?'Finished.':!T.on?`The teams are forming. The work starts ${fmtDate(T.start)} at ${fmtTime(T.start)}.`:T.pull.ready?'The ropes are tied: it takes nations from every team to pull it upright.':T.phase==='last'?`All three teams together: ${rnoLow(RNO_PH[T.track[3].s][0])}.`:`${RNO_T.map((t,k)=>`${t[0]} ${T.done[k]}`).join(', ')} of ${RNO_TN} phases.`;
rgnStatueCard=(f=>function(){
  if(!rnoActive())return f.apply(this,arguments);const T=rnoState().T,open=T.phase==='done',pct=rnoPct(T),link=!OBS&&!!S.nation&&pgAvailable(S.nation,'wonder'),in3=S.nation&&rnoMine(S.nation)&&S.nation.rno.tm>=0;
  return `<section class="rgn-card" aria-labelledby="rgn-st-h"><p class="eyebrow">Region wonder</p><h2 class="h3" id="rgn-st-h">${esc(rnoName())}</h2>
    <p>${esc(rnoNow(T))}</p>
    <div class="rgn-bar" role="progressbar" aria-label="How far it has come" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
    <p class="hint">${open?`${T.snail.won===1?'It was done before Bartholomew the snail reached the top.':'Bartholomew the snail got to the top first.'}`:T.on?`${pct}% done. The statue leans ${Math.round(T.lean*100)/100}°, and Bartholomew the snail is ${Math.floor(T.snail.f*100)}% of the way up.`:`${T.team.map((M,k)=>`${RNO_T[k][0]} ${M.length}`).join(', ')}.`} The eight wonders before it are finished.</p>
    ${link?`<button type="button" class="linkish small" data-act="go" data-v="wonder">${open?'See the statue':T.pull.ready?'Take the rope':in3?T.on?'Give towards it':'Look what is wrong with it':'Choose your team'}</button>`:''}</section>`;
})(rgnStatueCard);
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.rno?'<span class="edict-gws edict-rno">The Renovation</span>':'');})(edictTopicBadge);
/* the World Council's comparison of the regions */
wacWonderRows=(f=>function(records){const rows=f.apply(this,arguments),now=Date.now();
  for(const r of rows){const L=(records||[]).filter(x=>x&&x.n&&x.n.rno&&x.n.rno.r===r.reg),m=r.projects[r.projects.length-1],T=rnoTally(L,0,now);r.projects.push({name:'Great Renovation',state:Object.assign({},T,{done:T.all}),total:RNO_N,open:!!(m&&m.open&&m.state.done>=m.total)||L.length>0,hands:Math.ceil(1/RNO_CAP),locked:'Locked until the Mountain of Faces is finished'});}
  return rows;})(wacWonderRows);

/* ── on the map: the Great Statue's own hex, leaning, with what is going on round it (called by the statue's layer) ── */
const rnoOnMap=()=>{try{return rnoActive()?rnoState().T:null;}catch(e){return null;}};
function rnoMapDraw(M,x,y){
  const T=rnoOnMap();if(!T)return false;const g=M.g,ink=M.col.ink,open=T.phase==='done',[p,b,a]=T.done,sheet=T.done[3]===3,bz=b>=3?'#a9692f':'#6f7a5f',au=a>=3?'#e0ae36':'#6f7a5f',cloak=open?['#2f6ea3','#2f8a63','#eda72c'][T.ord[0]]:b>=8?'#a9692f':'#6f7a5f';
  const sh=(P,f)=>{g.beginPath();P.forEach(([u,v],i)=>i?g.lineTo(u,v):g.moveTo(u,v));g.closePath();g.fillStyle=f;g.fill();g.stroke();};
  g.save();g.translate(x,y);g.lineJoin='round';g.strokeStyle=ink;g.lineWidth=.9;
  if(open){const h=g.createRadialGradient(0,-20,0,0,-20,24);h.addColorStop(0,'rgba(255,226,150,.85)');h.addColorStop(1,'rgba(255,226,150,0)');g.fillStyle=h;g.beginPath();g.arc(0,-20,24,0,Math.PI*2);g.fill();}
  sh([[-11,2],[-11,-1],[11,-1],[11,2]],p>=5?'#e6dfcf':'#a79d86');
  g.save();g.translate(7,-1);g.rotate(T.lean*Math.PI/180);g.translate(-7,1);sh([[-7,-1],[-7,-9],[7,-9],[7,-1]],p>=4?'#e6dfcf':'#9b927a');
  if(sheet)sh([[-8,-8],[-6,-24],[-2,-31],[4,-33],[4,-43],[11,-43],[10,-26],[9,-8]],'#eef1f3');
  else{sh([[-7,-9],[-6,-24],[-3,-27],[3,-27],[6,-22],[6.5,-9]],cloak);sh([[-4,-9],[-2.5,-24],[2.5,-24],[4.2,-9]],bz);
    sh([[2.5,-25],[6,-28],[5.6,-34],[7.8,-34],[8.6,-27],[4,-22]],bz);sh([[3.5,-34],[3.5,-41],[10,-41],[10,-34]],a>=4?'#f2ecdf':'#6f7a5f');g.beginPath();g.arc(0,-29.5,2.7,0,Math.PI*2);g.fillStyle=au;g.fill();g.stroke();}
  g.restore();
  if(T.on&&T.done[3]<3){g.strokeStyle='#8a6334';g.lineWidth=1.1;g.beginPath();for(const u of [-15,-11]){g.moveTo(u,2);g.lineTo(u,-30);}for(const v of [-6,-14,-22,-30]){g.moveTo(-16.5,v);g.lineTo(-9.5,v);}g.moveTo(15,2);g.lineTo(15,-46);g.moveTo(4,-44);g.lineTo(20,-44);g.stroke();}
  if(!open)[['#2f6ea3',19],['#2f8a63',25],['#c98a17',31]].forEach(([c,u],i)=>{if(!T.team[i].length)return;g.strokeStyle=ink;g.lineWidth=.7;sh([[u-3,2],[u,-4],[u+3,2]],c);});
  if(M.s*HEX_W>=13){g.font='italic 600 11.5px '+MAP_FONT;g.textAlign='center';g.fillStyle=ink;g.fillText(open?'The Great Statue':T.on?`The Great Renovation · ${T.all}/${RNO_N}`:'The Great Renovation',0,15);}
  g.restore();return true;
}
MAP_TIP.push(ctx=>{if(!(ctx.cell>=0)||!(ctx.kind==='main'||ctx.kind==='visit'))return null;const T=rnoOnMap();return T&&wndCell()===ctx.cell?`The Great Renovation · ${T.phase==='done'?'finished':T.on?`${T.all} of ${RNO_N} phases, leaning ${Math.round(T.lean*100)/100}°`:'teams are forming'}`:null;});
MAP_PANEL.push(ctx=>{if(ctx.cell==null)return '';const T=rnoOnMap();if(!T||wndCell()!==ctx.cell)return '';
  return `<div class="wd-pn"><p class="eyebrow">The ninth wonder of the region</p><p><b>${esc(rnoName())}</b>: ${esc(rnoLow(rnoNow(T)))}</p><div class="row"><button type="button" class="btn ghost" data-act="go" data-v="wonder">${T.phase==='done'?'See the statue':'See the work'}</button></div></div>`;});

/* ── notices: what a phase paid, the team's prize, a place at the end, the race with the snail; and, from the others' records,
   the teams forming, the start, a phase finished, a phase open to all, the ropes ── */
NOTIF_SOURCES.push(n=>(n.log||[]).filter(l=>l.k==='rnor'||l.k==='rnot'||l.k==='rnok'||l.k==='rnos').map(l=>{const [a,b]=String(l.a||'').split(':').map(Number),go='wonder',kl=RNO_SHORT;
  if(l.k==='rnor')return RNO_PH[a]?{t:l.t,k:'rnor',kl,txt:rnoPhaseText(a),go}:null;
  if(l.k==='rnot')return a>=1&&a<=3&&RNO_T[b]?{t:l.t,k:'rnot',kl,txt:rnoTeamText(a,b),go}:null;
  if(l.k==='rnok')return a>=1&&a<=3&&RNO_T[b]?{t:l.t,k:'rnok',kl,txt:rnoTopText(a,b),go,links:rnoPieces(a).map(id=>({kind:'unlock',id}))}:null;
  return a===1||a===2?{t:l.t,k:'rnos',kl,txt:rnoSnailText(a),go,links:[{kind:'unlock',id:RNO_ST[a]}]}:null;}).filter(Boolean));
NOTIF_SOURCES.push(n=>{
  if(!n||n.npc||OBS||!rnoActive())return [];const T=rnoState().T,now=Date.now(),out=[],w=rnoMine(n)?n.rno:null,tm=w&&w.tm>=0?w.tm:-1,go='wonder',kl=RNO_SHORT;
  if(!T.on){if(tm<0)out.push({t:T.at,k:'rno',kl,txt:`The Mountain of Faces is finished, and the Great Statue is next: it leans. Three teams will mend it from ${fmtDate(T.start)}. Choose yours, and send an inspector.`,go});return out;}
  if(T.phase!=='done'&&(tm<0||!T.track.some(t=>t.hands)))out.push({t:T.start,k:'rno',kl,txt:tm<0?'The renovation of the Great Statue has begun. You can still join a team.':`The renovation of the Great Statue has begun, and ${RNO_T[tm][0]} is waiting for its first cartload.`,go});
  if(w){const was=w.ph||[0,0,0,0];if(T.phase==='done'&&(was[3]||0)<RNO_SN)out.push({t:now,k:'rno',kl,txt:`${rnoName()} is finished.`,go});
    else if(T.done[3]>(was[3]||0))out.push({t:now,k:'rno',kl,txt:`Phase ${T.done[3]} of the last ${RNO_SN} of the renovation is finished.`,go});
    else if(tm>=0&&T.done[tm]>(was[tm]||0))out.push({t:now,k:'rno',kl,txt:T.done[tm]>=RNO_TN?`${RNO_T[tm][0]} has finished its work, and may help the others.`:`${RNO_T[tm][0]} has finished phase ${T.done[tm]} of ${RNO_TN}.`,go});}
  if(tm>=0)for(const t of T.track)if(t.live&&t.open&&t.k<3&&t.k!==tm&&T.done[tm]<RNO_TN&&now>=t.opens&&now-t.opens<RNO_DAY)out.push({t:t.opens,k:'rno',kl,txt:`Nobody has given to ${RNO_T[t.k][0]} for a day. Its phase is open to everybody, without a limit.`,go});
  if(T.pull.ready&&tm>=0&&T.pull.rx&&!rnoLive(T,now).some(x=>x.me))out.push({t:T.pull.rx,k:'rnop',kl,txt:`The ropes are tied to the Great Statue. It takes ${rnoHandsAt(T.pull.rx,now)} nations within a day to pull it upright.`,go});
  return out;});
{const g=NTF_GROUPS.find(x=>x[0]==='wnd');if(g)g[2].push('rno','rnor','rnot','rnok','rnos','rnop');}
HAP_SOURCES.push((x,now)=>{const n=x&&x.n;if(!n||n.npc||!rnoMine(n))return [];const nm=nationLink(x.id,n.name,x.me),w=n.rno,out=[],go=t=>`<button type="button" class="linkish" data-act="go" data-v="wonder">${esc(t)}</button>`,M=go('the Great Renovation');
  if(w.tm>=0&&w.j<=now)out.push({t:w.j,txt:`${nm} joined ${esc(RNO_T[w.tm][0])} at ${M}.`});
  for(const [i,t] of Object.entries(w.lk||{}))if(t<=now&&RNO_SPOT[i])out.push({t,txt:`${nm} sent an inspector to look at ${esc(rnoLow(RNO_SPOT[i][0]))} at ${M}.`});
  for(const e of w.h||[])if(e.t<=now&&RNO_PH[e.s]){const k=rnoTeamOf(e.s);out.push({t:e.t,txt:`${nm} gave ${list(RNO_RES.filter(r=>e.c[r]>0).map(r=>fmt0(e.c[r])+' '+resName(r)))} to ${k<3?esc(RNO_T[k][0])+' at ':''}${M}.${e.f?` That finished ${e.s===RNO_N-1?'it':esc(rnoLow(RNO_PH[e.s][0]))}.`:''}`});}
  if(w.b&&w.b<=now)out.push({t:w.b,txt:`${nm} took a rope at ${M}${w.fx&&w.fx[25]===w.b?', and the statue stood up':''}.`});
  for(const a of n.answered||[]){const is=ISSUE_BY_ID[a.id];if(!is||!is.rno||!(a.o>=0)||!(a.t<=now))continue;const o=is.o[a.o];if(o&&o.h)out.push({t:a.t,txt:`On the Renovation’s “${esc(is.t)}”, ${nm} ${esc(o.h)}.`});}
  return out;});
if(typeof ST_LOG==='object'&&ST_LOG){ST_LOG.rnor=['cult','Took a share of the Great Renovation'];ST_LOG.rnot=['cult','Saw its team finish at the Great Renovation'];ST_LOG.rnok=['cult','Was among the first three of its team at the Great Renovation'];ST_LOG.rnos=['cult','Raced a snail up the Great Statue'];}

/* ── the Office of Monuments writes: the teams form, the work starts, the statue stands ── */
DM_SOURCES.push(n=>{
  if(!rnoActive())return [];const T=rnoState().T,out=[],now=Date.now(),sign=`The Office of Monuments and Public Works, ${REG.name}`,to=`To every nation of ${REG.the},`,on=t=>`${fmtDate(t)} at ${fmtTime(t)}`;
  out.push({peer:'office-monuments',t:T.at+180000,x:`${to}

From the top of the new mountain one has a fine view of our first wonder, the Great Statue. We looked. It leans.

It leans ${RNO_LEAN} degrees, to be exact. It is also green, cracked and short of a thumb, and a stork lives on the scroll. This office built it, so this office would like to mend it before anybody asks who built it.

Three teams will do the work. Team Plinth mends the foundations and wants timber and iron. Team Bronze mends the robe, the arm and the cloak and wants iron and oil. Team Gold does the face, the scroll and the shine and wants goods and oil. Each nation chooses one, now or later, and it is for good. A team that has ${RNO_ROOM} nations more than the smallest is full until that one grows.

The work starts ${on(T.start)}. Until then every nation may send an inspector to one spot a day. When three nations have looked at the same spot, we know what is wrong with it. What nobody has settled by then costs ${fmt0(RNO_XTRA)} more, and we will act surprised.

There is one thing more. Bartholomew the snail has let it be known that he will climb the statue, and that he does not need a team.

${sign}`});
  if(T.on){const bad=RNO_SPOT.filter((_,i)=>!rnoHasSpot(T.mask,i));out.push({peer:'office-monuments',t:T.start+60000,x:`${to}

The work has begun. ${bad.length?`The inspectors settled ${RNO_SPOT.length-bad.length} of the twelve spots. ${bad.length===1?'One was a surprise':`${bad.length} were a surprise`}: ${list(bad.map(q=>rnoLow(q[0])))}. That is ${fmt0(bad.length*RNO_XTRA)} more to carry up, and we are very surprised.`:'The inspectors settled all twelve spots. Nothing about this statue can surprise us any more, except possibly the statue.'}

Each team has ${RNO_TN} phases of its own, and all three share the last ${RNO_SN}. No nation may give more than ${Math.round(RNO_CAP*100)}% of a phase of its team. A phase to which nobody gives for a day is open to everybody, and a team that is done may help the others.

Please give something every day. On a day without a single gift the statue leans half a degree further, and the big pull takes ${fmt0(RNO_PROP)} iron more.

Bartholomew left at the same moment as you did. He expects to be at the top ${on(T.snail.top)}.

${sign}`});}
  if(T.phase==='done'&&T.end&&T.end<=now){const top=[0,1,2].map(k=>T.team[k].find(x=>x.sum>0)).filter(Boolean);out.push({peer:'office-monuments',t:T.end+60000,x:`${to}

The Great Statue stands upright. ${RNO_PH[RNO_N-1][1]}

${T.who.length===1?'One nation':T.who.length+' nations'} mended it. ${RNO_T[T.ord[0]][0]} was the first to finish its own work, so the cloak is ${['blue','green','gold'][T.ord[0]]}. ${top.length?`Engraved in the plinth ${top.length===1?'is':'are'} ${list(top.map(x=>x.name))}. `:''}${T.snail.won===1?'Bartholomew was still on his way up when the sheet came down. He took it well. He has not noticed yet.':'Bartholomew was at the top before we were. He has been cast in gold, life-size, and sits on the scroll, where he has asked not to be disturbed.'}

The builders have learnt a great deal, mostly about leaning. For as long as the statue stands, building upgrades take ${Math.round(RNO_CUT*100)}% less in every nation of the region.

This office has now built eight wonders and mended one. Mending is harder, because you have to look at what you did.

${sign}`});}
  return out;});

/* ── the Dispatch: the teams form, what the inspection found, each phase, a team done, the statue leans further, upright, the snail ── */
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||ctx.reg!==REG.id||!rnoActive())return [];const T=rnoState().T,out=[],inW=t=>typeof t==='number'&&t>0&&t>=ctx.from&&t<ctx.to&&t<=ctx.now,kick='The Great Renovation',go='wonder',nms=a=>list(a.slice(0,4).map(x=>dspClean(x.name,40))),L=allNations().filter(x=>!x.npc&&x.n&&x.n.name&&rnoMine(x.n));
  if(inW(T.at))out.push({k:'rno:lean',t:T.at,sec:'front',kick,h:'Our first wonder is leaning, and somebody has measured it',b:`The Great Statue leans ${RNO_LEAN} degrees. It has also lost a thumb. Three teams of nations will mend it from ${fmtDate(T.start)}, and until then anybody may go and look what else is wrong. The stork on the scroll declined to comment.`,who:[],w:9,go});
  if(T.on&&inW(T.start)){const bad=RNO_SPOT.length-RNO_SPOT.filter((_,i)=>rnoHasSpot(T.mask,i)).length;out.push({k:'rno:start',t:T.start,sec:'front',kick,h:bad?`${bad===1?'One surprise':bad+' surprises'} in the Great Statue`:'Not one surprise in the Great Statue',b:`${T.team.map((M,k)=>`${RNO_T[k][0]} has ${M.length===1?'one nation':M.length+' nations'}`).join(', ')}. ${bad?`The inspectors missed ${bad===1?'one spot':bad+' spots'}, which will cost ${fmt0(bad*RNO_XTRA)} more.`:'The inspectors settled every spot, and have asked for a certificate.'} Bartholomew the snail started to climb at the same moment. He did not wave.`,who:T.team.flat().slice(0,8).map(x=>x.id),w:8,go});}
  for(let k=0;k<4;k++)for(let i=0;i<T.done[k];i++){const s=rnoSlot(k,i);if(!inW(T.ft[s]))continue;const who=L.filter(x=>rnoGave(x.n.rno,s)>0),end=s===RNO_N-1,team=k<3&&i===RNO_TN-1,up=s===25,p=RNO_PH[s];
    const top=end?[0,1,2].map(q=>T.team[q].find(x=>x.sum>0)).filter(Boolean):[];
    out.push({k:'rno:ph:'+s,t:T.ft[s],sec:end||team||up?'front':'culture',kick,h:end?'The Great Statue is upright, and everybody tilts their head':up?'Heave! The Great Statue stands up':team?`${RNO_T[k][0]} is done${T.ord[0]===k?', the first of the three':''}`:`${k<3?RNO_T[k][0]+', ':''}${rnoLow(p[0])}: done`,
      b:`${p[1]} ${who.length===1?'One nation':who.length+' nations'} gave to it.${team&&T.ord[0]===k?` The cloak of the statue will be ${['blue','green','gold'][k]}.`:''}${top.length?` Engraved in the plinth: ${nms(top)}.`:''}`,who:(top.length?top:who).slice(0,8).map(x=>x.id),w:end?10:up?9:team?8:s%4===3?5:4,go});}
  if(T.on&&T.done[3]<1){const d=Math.floor((ctx.now-T.start)/RNO_DAY)-1;for(let i=Math.max(0,d-2);i<=d;i++){const t=T.start+(i+1)*RNO_DAY;if(!T.days.includes(i)&&inW(t))out.push({k:'rno:idle:'+i,t,sec:'front',kick,h:'Nobody gave, and the statue noticed',b:`A whole day passed at the Great Renovation without a single gift. The Great Statue now leans ${Math.round(T.lean*100)/100} degrees. Cafés on the western side have moved their tables.`,who:[],w:6,go});}}
  if(T.on&&T.phase!=='done')for(const [f,h,b] of [[.5,'Bartholomew is halfway','The snail has reached the belt of the Great Statue. He was asked how he felt and is preparing an answer.'],[1,'Bartholomew reaches the top','The snail is on the scroll of the Great Statue, before anybody had finished mending it. The region has offered its congratulations and asked him to mind the gold leaf.']]){const t=T.start+f*RNO_SNAIL*RNO_DAY;if(inW(t))out.push({k:'rno:sn:'+f,t,sec:f===1?'front':'culture',kick,h,b,who:[],w:f===1?8:5,go});}
  return out;});
dspPic=(f=>function(s,size){
  if(!s||!/^(x:)?rno:/.test(s.k||''))return f.apply(this,arguments);
  try{const m=lzMod('renovation');if(!m)return '';const T=rnoState().T,k=size==='l'?'l':'s';
    return `<figure class="dsp-pic dsp-pic-${k}">${dspPlate(k,dspFit(m.print(m.art(T)),...DSP_PLATE[k]),rnoName())}<figcaption class="dsp-cap">The Great Statue, ${T.phase==='done'?'mended':T.done[3]===3?'under its sheet':T.lean?`leaning ${Math.round(T.lean*100)/100}°. The photographer stood up straight`:'upright'}.</figcaption></figure>`;}catch(e){return '';}
})(dspPic);

/* ── help and the French words ── */
HELP_EXT.push({k:'renovation',t:'The Great Renovation',body:()=>rnoHelp()});
function rnoHelp(){return `<p>When the Mountain of Faces is finished, the region’s first wonder turns out to lean. Three teams of nations mend it on the <button type="button" class="linkish" data-act="go" data-v="wonder">wonder page</button> under Abroad.</p>
<ul><li><b>The teams.</b> Team Plinth works mostly with timber and iron, Team Bronze with iron and oil, Team Gold with goods and oil. You choose one, and it is for good. You can join in the ${RNO_SIGN} days before the work starts, and as long as it lasts. A team with ${RNO_ROOM} nations more than the smallest is full until that one grows.</li>
<li><b>The inspection.</b> Before the start every nation may look at one of twelve spots a day. When three nations have looked at the same one, it is settled. A spot nobody has settled costs its team ${fmt0(RNO_XTRA)} more.</li>
<li><b>The work.</b> Each team has ${RNO_TN} phases, and all three share the last ${RNO_SN}: ${fmt0(rnoTotal())} resources in all. No nation may give more than ${Math.round(RNO_CAP*100)}% of a phase of its team, or ${Math.round(RNO_CAPS*100)}% of one of the last. A phase to which nobody gives for a day opens to everybody, without a limit. A team that is done may help the others.</li>
<li><b>The lean.</b> The statue leans ${RNO_LEAN}° and straightens a little with every phase. A day on which nobody gives anything puts ${RNO_TIP}° back, and makes the big pull ${fmt0(RNO_PROP)} iron dearer.</li>
<li><b>The big pull.</b> Once the ropes are tied, five nations must take one within a day, with somebody from every team. For each full day that nothing happens one nation fewer is enough, down to two.</li>
<li><b>Bartholomew.</b> The snail starts with you and is at the top ${RNO_SNAIL} days later. Finish before him, or he is cast in gold.</li></ul>
<p>Every phase pays ${RNO_LAND} land credits to each nation that gave at least ${Math.round(RNO_SHARE*100)}% of it. The first team to finish its own work earns its members ${RNO_TEAMP[0]} more, the second ${RNO_TEAMP[1]}, the third ${RNO_TEAMP[2]}, if they gave at least ${Math.round(RNO_SHARE*100)}% of ${RNO_HELP} of its phases. The first three givers of each team win the flag design Under Scaffolding and the Par Pari card back Bartholomew’s Climb, and the first also ${RNO_FORE} land credits and their nation’s name on the statue. When it stands, building upgrades take ${Math.round(RNO_CUT*100)}% less in every nation of the region.</p>`;}
{const c=HELP_CH.find(x=>x[0]==='reg');if(c&&!c[2].includes('renovation')){const i=c[2].indexOf('mountain');c[2].splice(i<0?c[2].length:i+1,0,'renovation');}}
HELP_SUM.renovation='The ninth wonder: three teams mend the leaning statue, the inspection, the big pull and the snail.';
for(const [k,v] of Object.entries({'Great Renovation':'Grande Rénovation','The Great Renovation':'La Grande Rénovation','See the statue':'Voir la statue','Choose your team':'Choisissez votre équipe','Take the rope':'Prendre la corde'}))if(!(k in FR_UI))FR_UI[k]=v;
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.rnoArt=()=>lzLoad('renovation');window.EDICTUM_PROBE.rnoWear=w=>cbCall({op:'ppDesign',cd:{w}});window.EDICTUM_PROBE.rnoNews=()=>{const n=S.nation,now=Date.now(),mine=(L,...a)=>L.flatMap(f=>{try{return f(...a)||[];}catch(e){return [{err:String(e)}];}});return {bell:mine(NOTIF_SOURCES,n,now).filter(x=>x.err||/^rno/.test(x.k)),hap:allNations().filter(x=>!x.npc).flatMap(x=>mine(HAP_SOURCES,x,now)).filter(x=>x.err||/Renovation/.test(x.txt)),dm:mine(DM_SOURCES,n,now).filter(x=>x.err||x.peer==='office-monuments'&&/statue leans|It leans|The work has begun|stands upright/i.test(x.x)),help:rnoHelp()};};}catch(e){}

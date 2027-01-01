/* ───────── alliance types on the map, in war, in the Region page, the Bureau and the honours (21 November 2026) ─────────
   Map layers draws each type its own way, in each alliance's colour: defence pacts as a thick outline round their
   members' land, trade blocs as routes between their capitals, cultural unions as a soft wash over their land and
   research accords as a dotted network. */
const AL_LAYER_W={def:'thick outlines round their land',trade:'routes between capitals',culture:'a soft wash over their land',research:'a dotted network between capitals'};
function alLayerGroups(t,T,P){return [...P.al.values()].filter(A=>A.srv&&A.ty===t&&A.members.length).map(A=>({A,col:safeColor(A.doc.col,'#3A8FD1'),col2:alAccOf(A.doc),idx:new Set(A.members.map(id=>T.byId[id]).filter(i=>i!==undefined))})).filter(o=>o.idx.size);}
MAP_CONTROLS.push(()=>{if(S.mode!=='world')return '';const P=politics(),have=AL_TY_KEYS.filter(t=>[...P.al.values()].some(A=>A.srv&&A.ty===t&&A.members.length));if(!have.length)return '';
  return `<span class="al-lay" role="group" aria-label="Alliances by type">${have.map(t=>`<label class="mig-tog mfx-tog al-lay-t"><input type="checkbox" data-mp-opt="al-${t}"${mapOpt('mp-al-'+t,false)?' checked':''}> ${alTyMark(t,'',true)}${esc(cap1(AL_TY_UI[t].p))}</label>`).join('')}</span>`;});
MAP_LEGEND.push(()=>AL_TY_KEYS.filter(t=>mapOpt('mp-al-'+t,false)).map(t=>`<span class="lg al-key">${alTyMark(t,'',true)}${esc(cap1(AL_TY_UI[t].p))}: ${esc(AL_LAYER_W[t])}</span>`).join(''));
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:M=>{
  if(S.mode!=='world')return;const on=AL_TY_KEYS.filter(t=>mapOpt('mp-al-'+t,false));if(!on.length)return;
  const {g,s}=M,T=territory(),P=politics(),inV=c=>MAP.cx[c]>=M.x0-HEX_W&&MAP.cx[c]<=M.x1+HEX_W&&MAP.cy[c]>=M.y0-HEX_W&&MAP.cy[c]<=M.y1+HEX_W;
  const caps=o=>[...o.idx].map(i=>T.list[i]&&T.list[i].cap).filter(c=>c!=null&&c>=0);
  g.save();
  /* the edges of a group's land, inset by ins: the outline of a defence pact and the edge of a union's wash */
  const edge=(o,ins)=>{g.beginPath();for(let c=0;c<MAP.N;c++){if(!o.idx.has(T.owner[c])||!inV(c))continue;const x=MAP.cx[c],y=MAP.cy[c],r=HEX_R-ins;
      for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j>=0&&o.idx.has(T.owner[j]))continue;const k=(d+1)%6;g.moveTo(x+HCX[d]*r,y+HCY[d]*r);g.lineTo(x+HCX[k]*r,y+HCY[k]*r);}}g.stroke();};
  if(on.includes('culture'))for(const o of alLayerGroups('culture',T,P)){g.globalAlpha=0.22;g.fillStyle=o.col;g.beginPath();for(let c=0;c<MAP.N;c++)if(o.idx.has(T.owner[c])&&inV(c))hexFill(g,c,HEX_R);g.fill();
    g.globalAlpha=0.7;g.strokeStyle=o.col2;g.lineWidth=1.4/s;g.setLineDash([3/s,2.5/s]);edge(o,0.6);g.setLineDash([]);}
  if(on.includes('def'))for(const o of alLayerGroups('def',T,P)){g.globalAlpha=0.95;g.strokeStyle=o.col;g.lineWidth=3.4/s;g.lineCap='round';edge(o,1.3);
    g.globalAlpha=0.85;g.strokeStyle=o.col2;g.lineWidth=1.2/s;edge(o,1.3+3.2/s);}
  const net=(t,dash,round)=>{for(const o of alLayerGroups(t,T,P)){const cs=caps(o);g.globalAlpha=0.9;g.strokeStyle=o.col;g.lineWidth=(round?1.7:2.6)/s;g.setLineDash(dash.map(v=>v/s));g.beginPath();
    for(let i=0;i<cs.length;i++)for(let j=i+1;j<cs.length;j++){g.moveTo(MAP.cx[cs[i]],MAP.cy[cs[i]]);g.lineTo(MAP.cx[cs[j]],MAP.cy[cs[j]]);}
    g.stroke();g.setLineDash([]);g.fillStyle=o.col2;g.strokeStyle=o.col;g.lineWidth=1.2/s;
    for(const c of cs){g.beginPath();if(round)g.arc(MAP.cx[c],MAP.cy[c],HEX_R*0.34,0,Math.PI*2);else{const r=HEX_R*0.36;g.moveTo(MAP.cx[c],MAP.cy[c]-r);g.lineTo(MAP.cx[c]+r,MAP.cy[c]);g.lineTo(MAP.cx[c],MAP.cy[c]+r);g.lineTo(MAP.cx[c]-r,MAP.cy[c]);g.closePath();}g.fill();g.stroke();}}};
  if(on.includes('trade'))net('trade',[],false);
  if(on.includes('research'))net('research',[1.4,4.2],true);
  g.restore();
}});
MAP_TIP.push(ctx=>{
  if(ctx.kind!=='main'&&ctx.kind!=='visit'||S.mode!=='world')return null;const on=AL_TY_KEYS.filter(t=>mapOpt('mp-al-'+t,false));if(!on.length)return null;
  const T=territory(),o=T.owner[ctx.cell];if(o==null||o<0||!T.list[o])return null;const st=seatsOf(T.list[o].id),l=on.map(t=>st[t]).filter(A=>A&&A.srv);
  return l.length?l.map(A=>`${A.name} (${AL_TY_UI[A.ty].n.toLowerCase()})`).join(' · '):null;
});

/* standing guard: each ally of the defender's defence pact that stands guard for it adds to its defence (AL_GUARD) */
BATTLE_MODS.push((T,cell,ai,bi)=>{const B=T.list[bi];if(!B||B.npc)return null;const k=Math.min(AL_GUARD.max,alGuardsOf(B.id).length);
  return k?{def:1+AL_GUARD.each*k,note:`${k===1?'An ally stands':k+' allies stand'} guard for ${B.n.name}: its defence +${Math.round(AL_GUARD.each*k*100)}%`}:null;});

/* the Bureau: a member of a research accord shares a spy's report with it, as a line in the accord's channel */
function alFileText(r){
  const d=r.d||null,tg=findNation(r.tg),bits=[`File from ${S.nation.name}’s Bureau on ${r.tn||nameOf(r.tg)}, ${fmtDate(r.t)}: ${INTEL[r.k]||'a report'}.`];
  if(d)bits.push(`${d.b!=null?`${d.b} brigades${d.rd!=null?`, readiness ${d.rd} of ${d.mx}`:''}, `:''}${d.dp}% of the budget on defence, ${d.w} ${d.w===1?'war':'wars'}${d.al&&d.al!=='None'?`, alliances: ${d.al}`:''}.`);
  if(r.c>=0&&tg)bits.push(`Weakest point: ${terrName(r.c).toLowerCase()} on ${landName(r.c)}.`);
  return bits.join(' ').slice(0,1000);
}
reportHTML=(f=>function(r){const h=f.apply(this,arguments);try{const A=S.nation&&!OBS?alMine(null,'research'):null;if(!A||!A.srv||!r||r.k==='caught'||r.k==='nothing')return h;
  const i=h.lastIndexOf('</div>');return h.slice(0,i)+`<div class="row" style="margin-top:8px"><button type="button" class="btn ghost sm" data-act="dp-share-file" data-t="${esc(String(r.t))}" data-tg="${esc(r.tg||'')}">${alTyMark('research','',true)}Share with ${esc(A.name)}</button></div>`+h.slice(i);}catch(e){return h;}})(reportHTML);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="dp-share-file"]');if(!el||!S.nation)return;
  const A=alMine(null,'research'),r=(S.nation.intel||[]).find(q=>String(q.t)===el.dataset.t&&(q.tg||'')===el.dataset.tg);
  if(A&&A.srv&&r)alAct('alPost',{aid:A.id,x:alFileText(r)},()=>{achPend('rch');toast(`The file is shared in ${A.name}’s channel.`);});});

/* the Region page's Alliances tab: every type, or one, each alliance with its mark; the way in for a nation with a seat
   of that type free */
function alRanking(){
  const T=territory(),me=myId(),rt=AL_TY_KEYS.includes(AL.rkTy)?AL.rkTy:'',all=[...politics().al.values()].filter(A=>A.srv&&A.members.length),al=all.filter(A=>!rt||A.ty===rt);
  const mineAll=!OBS&&S.nation?alMineAll():[],room=!OBS&&!!S.nation&&S.mode==='world'&&alSeatsHeld(me)<alSeatsFor(popNow(S.nation));
  const canJoin=A=>room&&!alMine(null,A.ty)&&!A.members.includes(me);
  const head=`<h2 class="h2">Alliances of ${esc(REGION)}</h2>${AL.msg&&!OBS?`<p class="war-msg" role="status">${esc(AL.msg)}</p>`:''}
    <div class="seg al-rk-f" role="group" aria-label="Show alliances of a type"><button type="button" class="seg-b${rt?'':' on'}" data-act="al-rk-ty" data-v="" aria-pressed="${!rt}">All <span class="dp-n">${all.length}</span></button>${AL_TY_KEYS.map(t=>`<button type="button" class="seg-b${rt===t?' on':''}" data-act="al-rk-ty" data-v="${t}" aria-pressed="${rt===t}">${alTyMark(t,'',true)}${esc(cap1(AL_TY_UI[t].p))} <span class="dp-n">${all.filter(A=>A.ty===t).length}</span></button>`).join('')}</div>`;
  const found=!OBS&&S.nation&&S.mode==='world'?`<p><button type="button" class="linkish small" data-act="dp-alty" data-v="${rt||alTy()}">Found or join one on the Diplomacy page</button></p>`:'';
  if(!al.length)return `<section class="section al-rank" id="al-rank">${head}<p class="muted">${rt?`No ${esc(AL_TY_UI[rt].n.toLowerCase())} in ${esc(REGION)} yet.`:`No player has founded an alliance in ${esc(REGION)} yet.`}</p>${found}</section>`;
  const rows=al.map(A=>({A,pop:alPopOf(A),land:A.members.reduce((s,id)=>{const i=T.byId[id];return s+(i===undefined?0:T.count[i]);},0)})).sort((a,b)=>b.pop-a.pop);
  const takes=A=>!alFull(A)&&A.doc.acc!=='invite',open=rows.filter(r=>takes(r.A)).length;
  const access=A=>{const inv=canJoin(A)&&A.invited.includes(me);if(alFull(A)&&!inv)return ['full','Full'];if(inv)return ['inv','Invited you'];return [A.doc.acc,AL_ACCESS[A.doc.acc][0]];};
  const act=A=>{if(!canJoin(A))return '';const D=A.doc;
    if(A.invited.includes(me))return `<button type="button" class="btn sm" data-act="dp-join" data-id="${esc(A.id)}"${alBusy('alRequest')}${alFull(A)?' disabled':''}>Join</button>`;
    if(A.pending.includes(me))return `<span class="chip">Request sent</span>`;
    if(alFull(A))return '';
    if(D.acc==='open')return `<button type="button" class="btn sm" data-act="dp-join" data-id="${esc(A.id)}"${alBusy('alRequest')}>Join</button>`;
    if(D.acc==='apply')return `<button type="button" class="btn ghost sm" data-act="dp-ask-go" data-id="${esc(A.id)}">Ask to join…</button>`;
    return '';};
  return `<section class="section al-rank" id="al-rank">${head}<p class="hint">${rows.length===1?'One alliance.':rows.length+' alliances, the most populous first.'} ${open?(open===rows.length?(rows.length===1?'It takes':'All of them take'):`${open} of them take`)+' new members.':'None takes new members just now.'}${mineAll.length?` You belong to ${esc(list(mineAll.map(A=>A.name)))}.`:''}</p>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Alliance</th><th>Type</th><th>Members</th><th>People</th><th>Land</th><th>Level</th><th>Joining</th></tr></thead><tbody>
    ${rows.map((r,i)=>{const [ak,al2]=access(r.A),a=act(r.A),me2=mineAll.includes(r.A);return `<tr class="${me2?'me':''}"><td>${i+1}</td><td><span class="al-rank-n">${alBanner(r.A.doc,'sm')}<button type="button" class="linkish" data-act="al-page" data-id="${esc(r.A.id)}">${esc(r.A.name)}</button>${me2?'<span class="chip you">Yours</span>':''}${alRelChip(alMine(null,r.A.ty),r.A)}</span></td><td><span class="al-rank-ty">${alTyMark(r.A.ty,'',true)}${esc(AL_TY_UI[r.A.ty].n)}</span></td><td class="c-pop">${r.A.members.length} of ${alPlaces(r.A.doc)}</td><td class="c-pop">${fmtPop(r.pop)}</td><td class="c-pop">${fmtArea(r.land)}</td><td class="c-pop">${alLevel(r.A.doc.xp)}</td><td><span class="al-join"><span class="al-acc al-acc-${ak}">${esc(al2)}</span>${a}</span></td></tr>`;}).join('')}</tbody></table></div>
    ${found}</section>`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="al-rk-ty"]');if(!el)return;AL.rkTy=el.dataset.v||'';render();});

/* honours for the types */
const alSeatN=x=>{try{return alliancesOf(x.id).filter(A=>A.srv).length;}catch(e){return 0;}};
achDef('dip','dip-seats2','b','Two Hats','Belong to two alliances of different types at once.',2,alSeatN,{mp:1});
achDef('dip','dip-seats4','g','Grand Diplomat','Belong to a defence pact, a trade bloc, a cultural union and a research accord at once.',4,alSeatN,{mp:1});
achDef('dip','dip-fest','s','Host of the Festival','Host your cultural union’s festival.',1,x=>{try{const A=seatsOf(x.id).culture;if(!A||!A.srv)return 0;const F=alFest(A,Date.now());return F.on&&F.host===x.id?1:0;}catch(e){return 0;}},{mp:1});
achDef('dip','dip-study','s','Fellows of the Accord','Belong to a research accord while one of its studies runs.',1,x=>{try{const A=seatsOf(x.id).research;return A&&A.srv&&A.doc.sd&&Date.now()<A.doc.sd.end?1:0;}catch(e){return 0;}},{mp:1});
achDef('dip','dip-guard','b','On Guard','Stand guard for an ally in your defence pact.',1,x=>{try{const g=x.n.alg;return g&&g.to&&sameAlliance(x.id,g.to)?1:0;}catch(e){return 0;}},{mp:1});
achDef('dip','dip-tariff','b','Customs Union','Belong to a trade bloc with a common tariff.',1,x=>{try{const A=seatsOf(x.id).trade;return A&&A.srv&&A.doc.ct?1:0;}catch(e){return 0;}},{mp:1});

/* ───────── treaties between nations, and relations between alliances (13 November 2026) ─────────
   Treaties are the server's (treaties/{k}_{lo}_{hi}, functions/treaties.js; TY_RULES beside AL is its rules' copy): a
   non-aggression pact, a trade agreement, a research pact, joint military training or open skies between two nations. tyConnect keeps the region's in
   TY.docs. A non-aggression pact stops either side declaring war on the other or on the other's alliance (tyWarBlock;
   the referee refuses the battle too), and no computer nation under one attacks; a trade agreement's deals flow more
   and pay no import tariffs (economy()); a research pact adds prosperity (below). Relations between alliances are in
   each alliance's record (rel, functions/alliances.js): pacts, kept like a non-aggression pact between all their
   members, and rivalries, whose battles earn renown in the daily tally. The helpers are function declarations, as the
   economy calls them before this part of the script has run. */
const TY_K={nap:['Non-aggression pact','Neither side may declare war on the other, or on an alliance the other belongs to; a computer nation under one never attacks.','non-aggression pacts','Non-aggression'],
  trade:['Trade agreement','Deals between the two flow 10% more and pay no import tariffs.','trade agreements','Trade agreement'],
  research:['Research pact','Prosperity +1% for each side, for each pact (three count at most).','research pacts','Research pact'],
  drill:['Joint military training','Army strength +2% for each side, up to +6% for the side whose partner has the stronger army, and +1% more for a side with a Barracks; one of the two needs a Barracks for it to work. Attacks get half of it. Each side’s training uses 1 food and 0.5 iron a day and readies its army 5% sooner (three pacts count at most). It binds like a non-aggression pact, and whoever breaks it fights the other side 10% the weaker for 30 days.','joint training pacts','Joint training'],
  skies:['Open skies treaty','Opening an air route between the two costs half. Neither asks the other a landing fee, and neither closes its airspace to the other.','open skies treaties','Open skies']};
function tyId(k,a,b){return k+'_'+(a<b?a+'_'+b:b+'_'+a);}
/* a treaty of a kind, with its article: “a research pact”, “a joint military training pact” */
function tyA(k,up){const s=k==='drill'?'a joint military training pact':(k==='skies'?'an ':'a ')+TY_K[k][0].toLowerCase();return up?'A'+s.slice(1):s;}
function tyLive(T,now){return !!T&&(T.st==='active'||(T.st==='ending'&&now<T.end));}
/* one with a computer nation that fell is over (functions/npc-sweep.js ends it); a nation founded again since it signed is not bound (the server's trVoid): f holds each player's nation as it signed */
function tyVoid(T){if(T.p.some(id=>npcFell(id,null)))return true;for(const id of Object.keys(T.f||{})){const f=T.f[id],d=f?docOf(id):null,b=d?Number(d.founded):0;if(b>0&&b!==f)return true;}return false;}
function tyOf(a,b,k){if(!a||!b||a===b||!TY.docs.size)return null;const T=TY.docs.get(tyId(k,a,b));return T&&tyLive(T,Date.now())&&!tyVoid(T)?T:null;}
function tyList(id){const out=[];for(const T of TY.docs.values())if(T.p.includes(id)&&!tyVoid(T))out.push(T);return out;}
function tyIncoming(){const me=myId();return tyList(me).filter(T=>T.st==='offered'&&T.b===me);}
function tyNorm(id,d){
  const n=v=>typeof v==='number'&&isFinite(v)?v:0,s=v=>typeof v==='string'?v.slice(0,128):'';
  const k=TY_RULES.kinds.includes(d.k)?d.k:'',p=Array.isArray(d.p)?d.p.filter(x=>typeof x==='string').slice(0,2):[];
  if(!k||p.length!==2)return null;
  const f={};if(d.f&&typeof d.f==='object')for(const [u,v] of Object.entries(d.f))if(typeof v==='number'&&isFinite(v))f[u]=v;
  return {id,k,p,a:s(d.a),b:s(d.b),st:['offered','active','ending','broken'].includes(d.st)?d.st:'',t:n(d.t),at:n(d.at),end:n(d.end),bt:n(d.bt),by:s(d.by),f,npc:!!d.npc};
}
function tyConnect(){if(hmQuiet())return;
  if(!S.db||S.mode!=='world'&&!LOOK&&!(OBS&&S.obsOn))return;
  const reg=REG.id;if(TY.reg===reg&&TY.unsub)return;
  if(TY.unsub)try{TY.unsub();}catch(e){}
  TY.reg=reg;TY.ready=false;
  try{TY.unsub=S.db.collection('treaties').where('reg','==',reg).as('diplomacy.treaties').onSnapshot(qs=>{
    const m=new Map();for(const d of qs.docs){try{const T=tyNorm(d.id,d.data()||{});if(T)m.set(d.id,T);}catch(e){}}
    TY.docs=m;TY.rev++;TY.ready=true;TY.err='';polMemo.k='';NVX.ver++;
    if(['diplomacy','visit','alliance'].includes(S.view)&&!alTyping())quietRender();else if(S.view==='map')redrawMaps();
  },e=>{TY.err=(e&&e.message)||'unavailable';TY.ready=true;});}catch(e){TY.ready=true;}
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{tyConnect();}catch(e){}return r;})(connect);
async function tyAct(op,d,done){
  if(OBS){toast(obsWord()+': nothing can be changed.');return null;}
  if(S.mode!=='world'){toast('Treaties need the online game.');return null;}
  if(TY.busy)return null;TY.busy=op;TY.msg='';render();
  try{const r=(await alReq(Object.assign({op},d)))||{};if(done)done(r);return r;}
  catch(e){TY.msg=alErrText(e);toast(TY.msg);return null;}
  finally{TY.busy='';render();}
}
/* why declaring war on id is barred by a pact, or '' */
/* the treaties under which neither side may fight the other: a non-aggression pact, and joint military training */
function tyPeace(a,b){return tyOf(a,b,'nap')||tyOf(a,b,'drill');}
function tyWarBlock(id){
  const me=myId(),x=findNation(id);if(!x)return '';const nm=x.n.name,P=tyPeace(me,id);
  if(P)return P.k==='drill'?`You train with ${nm} under a joint military training pact, which binds like a non-aggression pact. End it with notice, or break it, on the Diplomacy page’s Treaties tab before you declare war.`:`You have a non-aggression pact with ${nm}. End it with notice, or break it, on the Diplomacy page’s Treaties tab before you declare war.`;
  for(const y of alliesOf(id)){const Q=tyPeace(me,y);if(Q)return `${nameOf(y)}, an ally of ${nm}, has ${Q.k==='drill'?'a joint military training pact':'a non-aggression pact'} with you, and war on ${nm} is war on its allies. End or break that pact first.`;}
  for(const A of alMineAll())for(const B of alliancesOf(id))if(alPactLive(A,B))return `${A.name} has a pact with ${B.name}, so no member of either may attack the other’s. Only ${A.name}’s leader can end it.`;
  return '';
}
/* breaking: goodwill lost with the other side, and with every computer nation and every nation it has a record with */
function tyPenalty(other){
  if(!S.nation)return;const n=clone(S.nation),G=TY_RULES.breakGw,gw={...(n.gw||{})};
  for(const x of allNations()){if(x.me)continue;const cur=gw[x.id]||0;if(x.id===other)gw[x.id]=clamp(cur-G.other,-GW_MAX,GW_MAX);else if(x.npc||cur)gw[x.id]=clamp(cur-G.all,-GW_MAX,GW_MAX);}
  n.gw=gw;n._trb=other||'*';commit(n);
}
COMMIT_HOOKS.push(n=>{if(n)delete n._trb;});
/* a research pact's prosperity, for every nation that holds one (three count at most) */
economy=(f=>function(){const v=f.apply(this,arguments);if(v&&!v._ty){v._ty=true;try{if(TY.docs.size){const now=Date.now(),c=new Map();
  for(const T of TY.docs.values())if(T.k==='research'&&tyLive(T,now)&&!tyVoid(T))for(const id of T.p)c.set(id,(c.get(id)||0)+1);
  v.T.list.forEach((x,i)=>{const k=c.get(x.id),e=v.eff[i];if(k&&e)e.prosper*=1+TY_RULES.fx.research*Math.min(k,TY_RULES.fx.researchMax);});}}catch(e){}}return v;})(economy);
function tyChips(id){const me=myId();return TY_RULES.kinds.filter(k=>tyOf(me,id,k)).map(k=>`<span class="chip ok">${tyIco(k)}${esc(TY_K[k][3])}</span>`).join('');}
/* joint military training shows crossed swords wherever a treaty is named */
function tyIco(k){return k==='drill'?'<span class="ty-ico" aria-hidden="true">⚔️</span> ':k==='skies'?'<span class="ty-ico" aria-hidden="true">✈️</span> ':'';}

/* ── joint military training (20 November 2026) ──
   A pact works while one of the two holds a finished Barracks in a city it holds (drPairs, the hosts); each side's
   training then uses food and iron a day (drUpkeep, part of the economy's demand) and adds army strength (drApply):
   fx.drill.base, up to .more again when the partner's army (before training) is the stronger, all of it at twice as
   strong, and .host for a side with a Barracks. The best .max pacts count, and the boost shrinks with a shortage of
   food or iron (the lower of the two supplies, drillS). Each nation's economy (econOf) gets drill (the boost), drillN
   (pacts at work: readiness comes 5% sooner for each, readyMs), drillL (each pact's part) and drillX (an edict's
   nudge for a week, n.drx). armyPower adds drill, attackMult takes half of it back, and the save declares it (apw), so
   other games and the referee count it; a training pact binds like a non-aggression pact (tyPeace), and whoever
   breaks one fights the other side 10% the weaker while it is on the record (the battle hook below, and the referee). */
function drHosts(CSt){const h=new Set();for(const ct of CSt.all)if(ct.active&&ct.done.includes('barracks'))h.add(ct.hi);return h;}
function drPairs(T,CSt){
  const out=[];if(!TY.docs.size)return out;const now=Date.now();let hosts=null;
  for(const D of TY.docs.values()){
    if(D.k!=='drill'||!tyLive(D,now)||tyVoid(D))continue;
    const i=T.byId[D.p[0]],j=T.byId[D.p[1]];if(i===undefined||j===undefined)continue;
    if(!hosts)hosts=drHosts(CSt);const hi=hosts.has(i),hj=hosts.has(j);if(hi||hj)out.push({D,i,j,hi,hj});
  }
  return out;
}
function drUpkeep(dr,dem,L){
  const U=TY_RULES.fx.drill.up,up={};for(const r in U)up[r]=new Float64Array(L);
  for(const q of dr)for(const k of [q.i,q.j])for(const r in U){up[r][k]+=U[r];dem[r][k]+=U[r];}
  return up;
}
function drReadyMs(ms,k){const F=TY_RULES.fx.drill;return k>0?Math.round(ms*(1-F.ready*Math.min(k,F.max))):ms;}
/* an edict's nudge to the training, for a week: n.drx {v, u (until)} */
const DRX_MAX=0.03,DRX_MS=7*86400000;
function drNudge(n,now){const x=n&&n.drx;return x&&typeof x.v==='number'&&x.u>now?clamp(x.v,-DRX_MAX,DRX_MAX):0;}
function drApply(v){
  const F=TY_RULES.fx.drill,now=Date.now(),per=new Map(),L=v.T.list;
  const base=i=>Math.max(1e-6,armyRaw(L[i].n,v.eff[i]));
  for(const q of v.dr||[]){
    const bi=base(q.i),bj=base(q.j);
    for(const [a,o,host,ba,bo] of [[q.i,q.j,q.hi,bi,bj],[q.j,q.i,q.hj,bj,bi]]){
      const more=F.more*clamp(bo/ba-1,0,1),val=F.base+more+(host?F.host:0);
      if(!per.has(a))per.set(a,[]);per.get(a).push({id:L[o].id,v:val,more,host:!!host});
    }
  }
  for(const [i,P] of per){
    const e=v.eff[i];if(!e)continue;
    P.sort((a,b)=>b.v-a.v);const use=P.slice(0,F.max),s=clamp(Math.min(v.ratio.food[i],v.ratio.iron[i]),0,1),nd=drNudge(L[i].n,now);
    e.drill=Math.max(0,use.reduce((a,b)=>a+b.v,0)+nd)*s;e.drillN=use.length;e.drillL=use;e.drillS=s;e.drillX=nd;
  }
}
economy=(f=>function(){const v=f.apply(this,arguments);if(v&&!v._dr){v._dr=true;try{drApply(v);}catch(e){}}return v;})(economy);
/* the training a nation has at work, in words: "+5.2% (Zatra +3%, Lévice +2.2%)" */
function drPct(v){return '+'+(Math.round(v*1000)/10).toLocaleString('en-US')+'%';}
function drWords(e){
  if(!e||!e.drillN)return '';
  const parts=e.drillL.map(q=>`${nameOf(q.id)} ${drPct(q.v)}`);if(e.drillX)parts.push(`an edict ${e.drillX>0?'+':'−'}${Math.round(Math.abs(e.drillX)*1000)/10}%`);
  return `${drPct(e.drill)} (${list(parts)})${e.drillS<0.999?`, cut to ${Math.round(e.drillS*100)}% by a shortage of food or iron`:''}; half of it counts in an attack`;
}
/* a pact's part for this nation, or why it does nothing */
function drNote(T){
  const me=myId(),o=T.p[0]===me?T.p[1]:T.p[0],e=econOf(S.nation),q=e&&e.drillL&&e.drillL.find(x=>x.id===o);
  if(q)return `${drPct(q.v*(e.drillS||0))} to your army${q.host?', with your Barracks':''}`;
  if(e&&e.drillN>=TY_RULES.fx.drill.max)return `only your best ${TY_RULES.fx.drill.max} count`;
  return 'idle until one of you has a Barracks';
}
/* does this nation hold a finished Barracks in a city of its own (a host)? */
function drHostOf(id){try{const T=territory(),i=T.byId[id];return i!==undefined&&drHosts(cityState(T)).has(i);}catch(e){return false;}}
/* whoever broke joint training fights the other side 10% the weaker while it is on the record */
function drBroken(a,b,now){const D=TY.docs.get(tyId('drill',a,b));return D&&D.st==='broken'&&now-D.bt<TY_RULES.record&&!tyVoid(D)?D:null;}
BATTLE_MODS.push((T,cell,ai,bi)=>{
  const A=T.list[ai],B=T.list[bi],D=drBroken(A.id,B.id,Date.now());if(!D)return null;
  const m=1+TY_RULES.fx.drill.edge,pc=Math.round(TY_RULES.fx.drill.edge*100);
  if(D.by===B.id)return {att:m,note:`${B.n.name} broke joint military training with ${A.n.name}: the attack is ${pc}% stronger`};
  if(D.by===A.id)return {def:m,note:`${A.n.name} broke joint military training with ${B.n.name}: the defence is ${pc}% stronger`};
  return null;
});
/* the week an edict nudged the training (n.drx, shared: every game counts it in the army) */
NORM_HOOKS.push((n,d)=>{
  delete n.drx;const x=d&&d.drx;if(!x||typeof x!=='object')return;
  const v=Number(x.v),u=Number(x.u);if(isFinite(v)&&isFinite(u)&&u>Date.now()&&u<=Date.now()+DRX_MS+60000)n.drx={v:clamp(v,-DRX_MAX,DRX_MAX),u};
});
/* edicts about joint military training: eight for a nation with a training pact at work (drAtWork). The partner is the
   edict's neighbour ({NB}, and nb is goodwill with it; nextEntry below), and an option's dx nudges the training for a
   week (n.drx, drNudge). */
function drPartners(){try{const e=econOf(S.nation);return e&&e.drillL?e.drillL.map(q=>q.id):[];}catch(e){return [];}}
function drAtWork(){return drPartners().length>0;}
const DRL_ISSUES=[
{id:'drl-wrong-anthem',c:'world',dr:1,w:3,req:n=>drAtWork(),t:'The Wrong Anthem',q:'At the closing parade of this year’s joint exercise with {NB}, the {D} military band played the {NBD} anthem as our own troops marched past, and then played it again for theirs. Our soldiers saluted it twice. The {NBD} press calls it “the warmest moment in our shared history.” The {D} papers want the bandmaster’s baton.',o:[
 {t:'“Learn their anthem properly and play both, in turn, at every parade,” says Bandmaster Leopold Ffrench-Asante. “A band that knows two anthems is twice as useful.”',e:{culture:2,nb:4,mil:-1},dx:0.01,fx:'the {D} military band plays both anthems at every joint parade, and has started to prefer the {NBD} one'},
 {t:'“Apologise to the troops and retire the bandmaster with full honours,” says Colonel Barnabas Penhallow-Ikeda. “A soldier should know which song is his.”',e:{mil:2,culture:-1,happy:-1},fx:'the {D} bandmaster has retired with full honours and a recording of the wrong anthem'},
 {t:'“Write a third tune for the joint brigade, one that belongs to both,” says Foreign Minister {FOR}. “Nobody can play that one wrong.”',e:{culture:3,tax:1,nb:3,weird:1},dx:0.01,fx:'the joint brigade of {N} and {NB} marches to a tune of its own, which neither army can hum'}]},
{id:'drl-instructors',c:'world',dr:1,w:3,req:n=>drAtWork(),t:'Shouted at in a Foreign Tongue',q:'Under the training pact with {NB}, {NBD} drill instructors now take the morning parade at the {D} barracks. Recruits say they are shouted at in a language they do not speak, and do press-ups for reasons nobody explains. Their families have written to parliament. The instructors call the recruits “the fittest confused people in the region.”',o:[
 {t:'“Keep them, and teach the recruits a hundred words of {NBD},” says Sergeant-Major Fergal Quarrington-Abebe. “Fit and bilingual. Nobody will know what hit them.”',e:{edu:2,mil:2,happy:-1},dx:0.02,fx:'{D} recruits learn a hundred words of {NBD}, eighty of them about press-ups'},
 {t:'“Send our own instructors over in exchange, so they learn how it feels,” says Captain Dorian Haverstock-Ansah. “Fair is fair.”',e:{mil:1,nb:3,tax:1},dx:0.01,fx:'{D} drill instructors now shout at {NBD} recruits, who say it sounds like singing'},
 {t:'“Our recruits, our instructors, our language,” says Defence Minister {DEF}. “The pact covers exercises, not breakfast parade.”',e:{happy:2,mil:-1,nb:-3},dx:-0.01,fx:'the {NBD} drill instructors have gone home, leaving behind a whistle and a list of press-ups'}]},
{id:'drl-lost-platoon',c:'world',dr:1,w:3,req:n=>drAtWork(),t:'The Lost Platoon',q:'During night manoeuvres with {NB}, a {D} platoon read its map upside down, marched eleven kilometres the wrong way and took a {NBD} cheese dairy without firing a shot. The dairy workers made them breakfast. The {NBD} defence ministry calls it “a breach of the exercise boundary.” The dairy has asked whether the platoon can come back for the harvest.',o:[
 {t:'“Send a formal apology and a wheel of our best cheese,” says Foreign Minister {FOR}. “Then buy the platoon a compass each.”',e:{nb:4,wealth:-1,mil:-1},fx:'{N} has apologised to {NB} with a wheel of cheese, and every {D} soldier now carries two compasses'},
 {t:'“Give them a medal. They took an objective without a casualty,” says Major Cosmo Fairweather-Oyelaran. “Most armies would call that a triumph.”',e:{mil:3,weird:2,nb:-3},dx:0.01,fx:'the Order of the Dairy hangs on the chests of thirty {D} soldiers, to the lasting annoyance of {NB}'},
 {t:'“Make it part of the exercise: next year they defend the dairy and we try again,” says Lieutenant Philippa Gorringe-Mensah. “Every army needs something worth guarding.”',e:{mil:1,tour:2,weird:2,nb:2},dx:0.02,fx:'the joint exercise of {N} and {NB} now ends each year with the Battle of the Dairy, which sells tickets'}]},
{id:'drl-war-games',c:'world',dr:1,w:3,req:n=>drAtWork(),t:'Who Won the War Games?',q:'The umpires say the joint war games with {NB} ended in a draw. The {NBD} newspapers say {NB} won. The {D} generals say the umpires were asleep for the decisive flanking move on the second day, which was ours. The trophy, a silver {A}, sits in a cupboard because neither side will let the other take it home.',o:[
 {t:'“Concede it gracefully and let them have the trophy this year,” says diplomat Hyacinth Ormerod-Fofanah. “A partner who wins at games is a partner who comes back.”',e:{nb:5,mil:-2,happy:-1},dx:0.01,fx:'the silver {A} spends this year in {NBCAP}, where it is polished daily and photographed often'},
 {t:'“Demand a replay, with umpires who drink coffee,” says General Ottoline Brackenbury-Nwosu. “That flanking move was the finest in our history.”',e:{mil:2,nb:-2},dx:0.02,fx:'the war games of {N} and {NB} will be fought again in spring, with three umpires and a coffee machine'},
 {t:'“Cut the trophy in half,” says retired judge Solomon Kittredge-Amankwah. “Each side keeps the half it says it won.”',e:{weird:3,culture:1,nb:1},fx:'half a silver {A} stands on a plinth in {CAP}, and the other half on a plinth in {NBCAP}'}]},
{id:'drl-night-flares',c:'society',dr:1,w:3,req:n=>drAtWork(),t:'Flares at Two in the Morning',q:'Joint training with {NB} now includes night exercises on the heath above the {D} town of Fenwick Abbas. Flares light up bedrooms at two in the morning, tanks rumble past the primary school, and a {NBD} helicopter has landed on the bowling green. The mayor says the town supports the army, “just not between midnight and six.”',o:[
 {t:'“Move the night exercises to the empty moor in the north,” says Mayor Imelda Truscott-Baptiste. “Let the sheep lose sleep instead.”',e:{happy:2,env:-2,tax:1},fx:'the night exercises of {N} and {NB} have moved to the northern moor, where the sheep have grown used to flares'},
 {t:'“Keep them, and pay for double glazing on every house in town,” says Quartermaster Tamsin Ollerenshaw-Diallo. “A soldier who trains at night can fight at night.”',e:{wealth:-2,mil:2,happy:-1},dx:0.01,fx:'every house in Fenwick Abbas has double glazing paid for by the army, and the town still hears the tanks'},
 {t:'“Day exercises only,” says Defence Minister {DEF}. “Our partners will understand that our people need their sleep.”',e:{happy:3,mil:-1},dx:-0.01,fx:'{D} soldiers no longer train at night, and {NBD} officers joke about an army with a bedtime'}]},
{id:'drl-rations',c:'society',dr:1,w:3,req:n=>drAtWork(),t:'Better Rations Across the Fence',q:'After a fortnight of exercises with {NB}, {D} troops have found that the {NBD} field ration holds a hot stew, a chocolate bar and a small bottle of hot sauce. Ours is a dry biscuit and an apple. Our soldiers now trade socks, cigarettes and, on one occasion, a regimental flag for {NBD} rations.',o:[
 {t:'“Copy their ration, hot sauce and all,” says Cook Sergeant Agnes Pumphrey-Lungu. “An army marches on its stomach, and ours has been marching on a biscuit.”',e:{mil:2,happy:2,wealth:-2},dx:0.01,fx:'{D} soldiers eat a hot stew in the field, and the biscuit survives only in the regimental museum'},
 {t:'“Ban the trading, and bring the regimental flag home,” says Colonel Barnabas Penhallow-Ikeda. “A soldier who sells his flag for chocolate has sold too cheaply.”',e:{mil:1,cons:2,nb:-2},fx:'the regimental flag of the {D} Third Foot has been bought back from {NB} for forty chocolate bars'},
 {t:'“Swap rations for good: they eat our apples, we eat their stew,” says Private Wilfred Chiltern-Osei. “The apples are excellent. Nobody has ever said so.”',e:{nb:3,env:1,weird:1},dx:0.01,fx:'{D} apples are part of the {NBD} field ration, and {NBD} soldiers have written a song about them'}]},
{id:'drl-secret-move',c:'world',dr:1,w:3,req:n=>drAtWork(),t:'The Corkscrew',q:'General Ottoline Brackenbury-Nwosu has asked to leave our best tactic, the Corkscrew, out of this year’s joint exercises with {NB}. Partners today, she says, are not always partners tomorrow. The {NBD} officers have noticed that {D} units leave the field whenever an exercise reaches the part where the Corkscrew would help.',o:[
 {t:'“Keep the Corkscrew to ourselves,” says General Ottoline Brackenbury-Nwosu. “Train with them, by all means. Teach them everything, never.”',e:{mil:2,nb:-3},dx:-0.01,fx:'the Corkscrew remains a {D} secret, and {NBD} officers now leave the field whenever {D} units do'},
 {t:'“Teach it to them. A shared tactic works twice as well,” says Major Cosmo Fairweather-Oyelaran. “And they will teach us theirs.”',e:{mil:1,nb:4,sci:1},dx:0.02,fx:'{N} and {NB} both practise the Corkscrew, and {NB} has taught {N} the Double Pretzel in return'},
 {t:'“Teach them a decoy, the Reverse Corkscrew,” says intelligence analyst Ines Valcourt-Bamidele. “It looks impressive and achieves nothing.”',e:{weird:3,mil:1,corrupt:1,nb:-1},fx:'{NB} has mastered the Reverse Corkscrew, a manoeuvre that delights spectators and goes nowhere'}]},
{id:'drl-mascot',c:'culture',dr:1,w:3,req:n=>drAtWork(),t:'A Mascot for Two Armies',q:'The joint brigade of {N} and {NB} wants a mascot. {D} soldiers have put forward a {A}. The {NBD} soldiers have put forward a donkey called Major Bramble, who already holds a rank in their army and outranks most of ours. The vote in the mess was tied, and a fight broke out over the pudding.',o:[
 {t:'“The {A}. It is our national animal, and it does not eat uniforms,” says Sergeant-Major Fergal Quarrington-Abebe.',e:{culture:2,nb:-2,happy:1},fx:'a {D} {A} leads the joint brigade on parade, while Major Bramble sulks at the back'},
 {t:'“Take the donkey, and give him a rank in our army too,” says Private Wilfred Chiltern-Osei. “Then at least we know who is in charge.”',e:{weird:3,nb:4,mil:-1},dx:0.01,fx:'Major Bramble the donkey holds a commission in two armies, and has eaten a map from each'},
 {t:'“Both animals, one either side of the colour party,” says Lieutenant Philippa Gorringe-Mensah. “If they fight, at least it will not be us.”',e:{culture:1,nb:2,weird:2},dx:0.01,fx:'the joint brigade of {N} and {NB} parades behind a {A} and a donkey, who are not on speaking terms'}]}
];
for(const is of DRL_ISSUES){ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=true;ISSUES_RANDOM.push(is);}
/* the training partner is the neighbour of a training edict (one at random, if there are several) */
nextEntry=(f=>function(m){
  const e=f.apply(this,arguments),is=e&&ISSUE_BY_ID[e.id];
  if(is&&is.dr&&!e.ch){const P=drPartners();if(P.length){const id=P[hash(m.seed+':dr:'+m.issueSeq)%P.length],x=findNation(id);if(x){e.nb=id;e.nbn=x.n.name;}}}
  return e;
})(nextEntry);
/* an option's dx: the training nudged for a week */
geoAfter=(f=>function(n,opt,ent,now,prior){
  const notes=f(n,opt,ent,now,prior);
  if(opt&&typeof opt.dx==='number'&&opt.dx&&!n.npc){n.drx={v:clamp(opt.dx,-DRX_MAX,DRX_MAX),u:now+DRX_MS};notes.push(['Joint training',`${opt.dx>0?'+':'−'}${Math.round(Math.abs(opt.dx)*1000)/10}% to your joint military training for a week`]);}
  return notes;
})(geoAfter);

/* the Treaties tab: what is in force, offers either way, a new one to propose, and the player's own record */
function dpTreaties(now){
  if(S.mode!=='world')return '<p class="muted">Treaties belong to the online game.</p>';
  const me=myId(),L=tyList(me),msg=TY.msg?`<p class="war-msg">${esc(TY.msg)}</p>`:'',busy=TY.busy?' disabled':'';
  const oth=T=>T.p[0]===me?T.p[1]:T.p[0],kn=k=>TY_K[k][0];
  const who=id=>{const x=findNation(id);return x?`${alFlag(x)}${nationLink(id,x.n.name,false)}${x.npc?'<span class="chip">Computer</span>':shopBadge(x.n,1)}`:esc(nameOf(id));};
  const inc=L.filter(T=>T.st==='offered'&&T.b===me),out=L.filter(T=>T.st==='offered'&&T.a===me),live=L.filter(T=>tyLive(T,now));
  const bro=L.filter(T=>T.st==='broken'&&T.by===me&&now-T.bt<TY_RULES.record);
  const row=(T,acts,extra)=>`<li class="dpt-i"><span class="dpt-n">${who(oth(T))}</span><span class="dpt-k"><b>${tyIco(T.k)}${esc(kn(T.k))}</b>${extra?` <span class="hint">${extra}</span>`:''}</span><span class="dpt-a">${acts}</span></li>`;
  const offers=inc.length||out.length?`<section class="section"><h2 class="h2">Offers</h2><ul class="dpt-l">${inc.map(T=>row(T,`<button type="button" class="btn sm" data-act="dp-ty-yes" data-id="${esc(T.id)}"${busy}>Accept</button><button type="button" class="btn ghost sm" data-act="dp-ty-no" data-id="${esc(T.id)}"${busy}>Decline</button>`,'offered to you '+esc(fmtDate(T.t)))).join('')}${out.map(T=>row(T,`<button type="button" class="btn ghost sm" data-act="dp-ty-cancel" data-id="${esc(T.id)}"${busy}>Withdraw</button>`,'offered by you '+esc(fmtDate(T.t)))).join('')}</ul></section>`:'';
  const force=`<section class="section"><h2 class="h2">In force</h2>${live.length?`<ul class="dpt-l">${live.map(T=>{const o=esc(nameOf(oth(T)));
      if(TY.brk===T.id)return `<li class="dpt-i dpt-brk"><p><b>Break your ${esc(kn(T.k).toLowerCase())} with ${o} now?</b> It ends at once. You lose ${TY_RULES.breakGw.other} goodwill with ${o} and ${TY_RULES.breakGw.all} with every computer nation and every nation you have a record with, it stays on your record for ${TY_RULES.record/DAY} days, and no computer nation signs a treaty with you until then.</p><div class="row"><button type="button" class="btn danger sm" data-act="dp-ty-brk" data-id="${esc(T.id)}"${busy}>Break the treaty</button><button type="button" class="btn ghost sm" data-act="dp-ty-brk-no">Keep it</button></div></li>`;
      const extra=(T.st==='ending'?'ends '+esc(fmtDate(T.end)):'since '+esc(fmtDate(T.at||T.t)))+(T.k==='drill'?' · '+esc(drNote(T)):'');
      const acts=(T.st==='ending'?'':`<button type="button" class="btn ghost sm" data-act="dp-ty-end" data-id="${esc(T.id)}"${busy}>End with ${TY_RULES.notice/DAY} days’ notice</button>`)+`<button type="button" class="btn ghost sm" data-act="dp-ty-brk-ask" data-id="${esc(T.id)}">${T.st==='ending'?'Break now…':'Break…'}</button>`;
      return row(T,acts,extra);}).join('')}</ul>`:'<p class="muted">No treaty is in force yet.</p>'}</section>`;
  const pick=allNations().filter(x=>!x.me&&!warWith(x.id).war).sort((a,b)=>a.n.name.localeCompare(b.n.name));
  const to=pick.some(x=>x.id===TY.to)?TY.to:'',k=TY_RULES.kinds.includes(TY.k)?TY.k:'nap';
  const held=L.filter(T=>T.k===k&&(tyLive(T,now)||(T.st==='offered'&&T.a===me))).length;
  let note='',stop=false;
  if(to){const x=findNation(to),nm=esc(x.n.name),T=TY.docs.get(tyId(k,me,to)),ok=T&&!tyVoid(T);
    if(ok&&tyLive(T,now)){note=`${esc(tyA(k,true))} with ${nm} is already in force.`;stop=true;}
    else if(ok&&T.st==='offered'){note=T.a===me?'You have offered it. It waits for their answer.':`${nm} has offered you this. Proposing it accepts theirs.`;stop=T.a===me;}
    else if(x.npc){const af=affinity(x.n,S.nation),need=TY_RULES.npcMin[k]+repNeedOf(me);note=bro.length?`${nm} signs nothing with a nation that broke a treaty in the last ${TY_RULES.record/DAY} days.`:`${nm} ${af>=need?'would sign':'would decline'}: its affinity with you is ${af}, and ${esc(tyA(k))} needs ${need}${esc(repNeedNote(me))}.`;}
    else note=`${nm} decides whether to accept.`;
    if(k==='drill'&&!stop&&!drHostOf(me)&&!drHostOf(to))note+=` Neither of you has a Barracks yet: the training starts once one of you finishes one.`;}
  const form=`<section class="section dpt-new"><h2 class="h2">Propose a treaty</h2><div class="dpt-form">
    <label class="field"><span class="cz-flab">With</span><select class="input" id="dpt-to"><option value="">Choose a nation…</option>${pick.map(x=>`<option value="${esc(x.id)}"${x.id===to?' selected':''}>${esc(x.n.name)}${x.npc?' (computer)':''}</option>`).join('')}</select></label>
    <fieldset class="dpt-kinds"><legend class="cz-flab">Kind</legend>${TY_RULES.kinds.map(q=>`<label class="dpt-kind${q===k?' on':''}"><input type="radio" name="dpt-k" value="${q}"${q===k?' checked':''}><b>${tyIco(q)}${esc(TY_K[q][0])}</b><span class="hint">${esc(TY_K[q][1])}</span></label>`).join('')}</fieldset>
    ${note?`<p class="hint dpt-note">${note}</p>`:''}
    <div class="row"><button type="button" class="btn" data-act="dp-ty-offer"${!to||stop||TY.busy?' disabled':''}>Propose</button><span class="hint">You hold ${held} of ${TY_RULES.max[k]} ${esc(TY_K[k][2])}.</span></div>
    </div></section>`;
  const rec=bro.length?`<section class="section"><h2 class="h2">Your record</h2><ul class="dpt-l">${bro.map(T=>`<li class="dpt-i"><span>You broke your ${esc(kn(T.k).toLowerCase())} with ${esc(nameOf(oth(T)))} on ${esc(fmtDate(T.bt))}. It stays on your record until ${esc(fmtDate(T.bt+TY_RULES.record))}.</span></li>`).join('')}</ul></section>`:'';
  const how=`<section class="section"><h3 class="lbl-h">How treaties work</h3><ul class="dpt-how">${TY_RULES.kinds.map(q=>`<li><b>${tyIco(q)}${esc(TY_K[q][0])}.</b> ${esc(TY_K[q][1])} A nation holds at most ${TY_RULES.max[q]}.</li>`).join('')}</ul>
    <p class="hint">A player accepts or declines your offer; a computer nation answers at once, by its affinity with you. Either side may end a treaty with ${TY_RULES.notice/DAY} days’ notice, or break it at once, which costs goodwill and stays on the breaker’s record for ${TY_RULES.record/DAY} days.</p></section>`;
  return `${msg}${offers}${force}${form}${rec}${how}`;
}

/* relations between alliances: a pact in force, its offers, and rivalries */
function alRelNorm(rel){
  const out={};if(!rel||typeof rel!=='object'||Array.isArray(rel))return out;
  const n=x=>typeof x==='number'&&isFinite(x)?x:0;
  for(const [id,v] of Object.entries(rel)){if(!v||typeof v!=='object')continue;
    if(v.k==='pact'&&['offered','asked','active','ending'].includes(v.st))out[id]={k:'pact',st:v.st,t:n(v.t),at:n(v.at),end:n(v.end),by:typeof v.by==='string'?v.by.slice(0,128):''};
    else if(v.k==='rival'&&(v.me||v.them))out[id]={k:'rival',me:!!v.me,them:!!v.them,t:n(v.t)};}
  return out;
}
function alRel(D,bid,now){const r=D&&D.rel?D.rel[bid]:null;if(!r)return null;if(r.k==='pact'&&r.st==='ending'&&(now||Date.now())>=r.end)return null;return r;}
function alRelLiveG(r,now){return !!r&&r.k==='pact'&&(r.st==='active'||(r.st==='ending'&&(now||Date.now())<r.end));}
function alPactLive(A,B){return !!(A&&B&&A.srv&&B.srv&&A!==B&&alRelLiveG(A.doc.rel[B.id]));}
function alPactAsks(A){if(!A||!A.srv||!alActs(A,myId()))return 0;const P=politics();return Object.entries(A.doc.rel).filter(([id,r])=>r.k==='pact'&&r.st==='asked'&&P.al.has(id)&&P.al.get(id).srv).length;}
function alRelChip(mine,B){if(!mine||!mine.srv||!B||mine===B)return '';const r=alRel(mine.doc,B.id);if(alRelLiveG(r))return '<span class="chip ok">Pact</span>';if(r&&r.k==='rival')return '<span class="chip war">Rival</span>';return '';}
function alRelFacts(A){
  const P=politics(),now=Date.now(),nm=id=>{const B=P.al.get(id);return B&&B.srv?`<button type="button" class="linkish" data-act="al-page" data-id="${esc(id)}">${esc(B.name)}</button>`:'';};
  const pacts=Object.entries(A.doc.rel).filter(([,r])=>alRelLiveG(r,now)).map(([id])=>nm(id)).filter(Boolean),rivals=Object.entries(A.doc.rel).filter(([,r])=>r.k==='rival').map(([id])=>nm(id)).filter(Boolean);
  return (pacts.length?`<div><dt>Pacts</dt><dd>${pacts.join(', ')}</dd></div>`:'')+(rivals.length?`<div><dt>Rivals</dt><dd>${rivals.join(', ')}</dd></div>`:'');
}
function alRelationsHTML(A){
  const D=A.doc,me=myId(),lead=alActs(A,me),now=Date.now(),busy=AL.busy?' disabled':'';
  const others=[...politics().al.values()].filter(B=>B.srv&&B.id!==A.id).sort((a,b)=>a.name.localeCompare(b.name));
  const pk=Object.values(D.rel).filter(r=>r.k==='pact'&&r.st!=='asked'&&(r.st!=='ending'||now<r.end)).length,rv=Object.values(D.rel).filter(r=>r.k==='rival'&&r.me).length;
  const b=(act,id,txt,cls,on)=>`<button type="button" class="btn ${cls||'ghost'} sm" data-act="${act}" data-id="${esc(id)}"${on!=null?` data-on="${on}"`:''}${busy}>${txt}</button>`;
  const brk=B=>`<span class="dpt-brk"><b>Break the pact with ${esc(B.name)} at once?</b> ${esc(A.name)} loses ${AL_RULES.xp.pactBreak} renown, and both alliances’ histories say who broke it. ${b('dp-ar-brk',B.id,'Break the pact','danger')}<button type="button" class="btn ghost sm" data-act="dp-ar-brk-no">Keep it</button></span>`;
  const rows=others.map(B=>{const r=alRel(D,B.id,now);let st='',acts='';
    if(r&&r.k==='pact'){
      if(r.st==='active'){st=`<span class="chip ok">Pact</span><span class="hint">since ${esc(fmtDate(r.at||r.t))}</span>`;acts=AL.pbrk===B.id?brk(B):b('dp-ar-end',B.id,`End with ${AL_RULES.relNotice/DAY} days’ notice`)+b('dp-ar-brk-ask',B.id,'Break…');}
      else if(r.st==='ending'){st=`<span class="chip">Pact</span><span class="hint">ends ${esc(fmtDate(r.end))}</span>`;acts=AL.pbrk===B.id?brk(B):b('dp-ar-brk-ask',B.id,'Break now…');}
      else if(r.st==='offered'){st='<span class="chip">Pact offered</span>';acts=b('dp-ar-no',B.id,'Withdraw the offer');}
      else{st='<span class="chip">Offers you a pact</span>';acts=b('dp-ar-yes',B.id,'Accept','')+b('dp-ar-no',B.id,'Decline');}
    }else if(r&&r.k==='rival'){st=`<span class="chip war">${r.me&&r.them?'Rivals':r.me?'Your rival':'Names you its rival'}</span>`;acts=r.me?b('dp-ar-rival',B.id,'Withdraw the rivalry',null,0):b('dp-ar-rival',B.id,'Name them rivals too',null,1);}
    else acts=b('dp-ar-pact',B.id,'Offer a pact')+b('dp-ar-rival',B.id,'Name as rival',null,1);
    return `<li class="dp-rel"><div class="dp-rel-h">${alBanner(B.doc,'sm')}<span class="dp-rel-n"><button type="button" class="linkish" data-act="al-page" data-id="${esc(B.id)}">${esc(B.name)}</button>${st}</span><span class="hint">${B.members.length} ${B.members.length===1?'member':'members'} · level ${alLevel(B.doc.xp)}</span></div>${lead&&acts?`<div class="dp-rel-a">${acts}</div>`:''}</li>`;}).join('');
  return `${alWebSVG(A)}<p class="hint">A pact: no member of either alliance may attack a member of the other, and the referee holds both to it. ${esc(A.name)} holds ${pk} of ${AL_RULES.rel.pact}. A rival: each battle a member wins against a rival’s member earns ${AL_RULES.xp.rival} renown in the daily tally (up to ${AL_RULES.xp.rivalCap} battles a member). ${esc(A.name)} names ${rv} of ${AL_RULES.rel.rival}.${lead?'':' Only the leader makes pacts and names rivals.'}</p>
    ${others.length?`<ul class="dp-rels al-rels">${rows}</ul>`:'<p class="muted">No other alliance in this region yet.</p>'}${alMergeHTML(A)}`;
}
Object.assign(AL_LOG,{
  pact:e=>`A pact with ${esc(e.b||'another alliance')} was signed.`,pactoffer:e=>`${esc(nameOf(e.a))} offered ${esc(e.b||'another alliance')} a pact.`,
  pactask:e=>`${esc(e.b||'Another alliance')} offered a pact.`,pactend:e=>`The pact with ${esc(e.b||'another alliance')} ends with notice.`,
  pactbrk:e=>`The pact with ${esc(e.b||'another alliance')} was broken by ${esc(nameOf(e.a))}.`,rival:e=>`${esc(nameOf(e.a))} named ${esc(e.b||'another alliance')} a rival.`,
  rivaled:e=>`${esc(e.b||'Another alliance')} named this alliance its rival.`,rivalx:e=>`${esc(nameOf(e.a))} withdrew the rivalry with ${esc(e.b||'another alliance')}.`});

/* clicks: treaties (dp-ty-…) and relations between alliances (dp-ar-…); the Diplomacy page's own handler passes them by */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="dp-ty-"],[data-act^="dp-ar-"]');if(!el||!S.nation)return;
  const a=el.dataset.act,id=el.dataset.id||'',A=alById(el.dataset.aid)||alMine(),an=bid=>{const B=politics().al.get(bid);return B?B.name:'that alliance';};
  if(a==='dp-ty-go'){TY.to=id;AL.tab='treaties';if(S.view!=='diplomacy')go('diplomacy');else render();return;}
  if(a==='dp-ty-offer'){const k=TY.k,to=TY.to;if(to)tyAct('trOffer',{id:to,k},r=>toast(r.signed?`${TY_K[k][0]} signed with ${nameOf(to)}.`:`${TY_K[k][0]} offered to ${nameOf(to)}.`));return;}
  if(a==='dp-ty-yes'){tyAct('trAnswer',{tid:id,yes:true},r=>{if(r.signed)toast('The treaty is signed.');});return;}
  if(a==='dp-ty-no'){tyAct('trAnswer',{tid:id,yes:false});return;}
  if(a==='dp-ty-cancel'){tyAct('trCancel',{tid:id});return;}
  if(a==='dp-ty-end'){tyAct('trEnd',{tid:id},r=>{if(r.end)toast(`The treaty ends on ${fmtDate(r.end)}.`);});return;}
  if(a==='dp-ty-brk-ask'){TY.brk=id;render();return;}
  if(a==='dp-ty-brk-no'){TY.brk='';render();return;}
  if(a==='dp-ty-brk'){TY.brk='';tyAct('trEnd',{tid:id,now:true},r=>{if(r.broken){tyPenalty(r.other);toast('The treaty is broken.');}});return;}
  if(!A||!A.srv)return;
  if(a==='dp-ar-pact')alAct('alPact',{aid:A.id,to:id},r=>toast(r.signed?`A pact with ${an(id)} is signed.`:`A pact is offered to ${an(id)}.`));
  else if(a==='dp-ar-yes'||a==='dp-ar-no')alAct('alPactAnswer',{aid:A.id,to:id,yes:a==='dp-ar-yes'},r=>{if(r.signed)toast(`A pact with ${an(id)} is signed.`);});
  else if(a==='dp-ar-end')alAct('alPactEnd',{aid:A.id,to:id},r=>{if(r.end)toast(`The pact with ${an(id)} ends on ${fmtDate(r.end)}.`);});
  else if(a==='dp-ar-brk-ask'){AL.pbrk=id;render();}
  else if(a==='dp-ar-brk-no'){AL.pbrk='';render();}
  else if(a==='dp-ar-brk'){AL.pbrk='';alAct('alPactEnd',{aid:A.id,to:id,now:true},r=>{if(r.broken)toast(`The pact is broken. ${A.name} lost ${r.xp} renown.`);});}
  else if(a==='dp-ar-rival')alAct('alRival',{aid:A.id,to:id,on:el.dataset.on==='1'});
});
document.addEventListener('change',e=>{const t=e.target;if(!t)return;if(t.id==='dpt-to'){TY.to=t.value;render();}else if(t.name==='dpt-k'){TY.k=t.value;render();}});

/* ───────── border agreements: lines drawn with neighbours, where each may claim (18 November 2026) ─────────
   Asked by a player: "draw some borders to expand to and agree with a neighbouring nation not to claim outside of them";
   the owner picked ideas 1, 3, 4, 6–14, 16–18. Agreements are the server's (borders/{bid}, functions/borders.js; BD_RULES
   is its rules' copy, test/borders.test.mjs checks they match), kept in BD.docs by bdConnect. A nation paints
   the hexes of each side on the main map (S.bdEd: brush per nation, a buffer nobody claims, an eraser, a fair-split
   suggestion), for itself and one to three other players, land, lakes or sea; the others accept, decline or paint it
   again (a counter-proposal). In force, its lines show on the map (Map key › Border agreements), its unclaimed hexes as
   each side's sphere, its buffer hatched; a claim past it asks first, and claimed anyway breaks it (bdBreach), costs
   goodwill and is told in the region's happenings. Agreements last 30 or 90 days (renewed by all) or until ended with
   notice. Two sides may swap a hex each (each game cedes its own, n.bx). Each can be posted in the region chat as a
   card, and the Assembly keeps the region's register.
   23 November 2026, after a player asked whether border proposals had been removed (Saffron Coast: neither side could
   find one that was still waiting): a proposal to answer, or a swap, is in the Diplomacy page's "Waiting for you" and
   counted on the Treaties tab, and the bell lands on its card (dl 'bd:'); one declined or withdrawn is kept a while as
   void, so the other sides are told (it used to vanish with no word); and the server keeps the map a proposal was
   drawn on (cv), refusing one from a page still on an older map. */
const BD_RULES={maxP:4,maxCells:1500,max:6,durs:[30,90,0],warn:3*86400000,notice:3*86400000,record:30*86400000,breakGw:10,swaps:3,told:7*86400000};
const BD={docs:new Map(),rev:0,reg:'',unsub:null,ready:false,err:'',busy:'',msg:'',pick:[],view:'',brk:'',sw:null,ask:null,ok:'',sig:''};
function bdLive(B,now){if(!B)return false;if(B.st==='active')return !(B.exp>0)||now<B.exp;return B.st==='ending'&&now<B.end&&(!(B.exp>0)||now<B.exp);}
function bdVoid(B){for(const id of Object.keys(B.f||{})){const f=B.f[id],d=f?docOf(id):null,b=d?Number(d.founded):0;if(b>0&&b!==f)return true;}return false;}
function bdNorm(id,d){
  const n=v=>typeof v==='number'&&isFinite(v)?v:0,s=v=>typeof v==='string'?v.slice(0,128):'',ids=v=>Array.isArray(v)?v.filter(x=>typeof x==='string').slice(0,BD_RULES.maxP):[];
  /* A border is drawn once, when it is offered (t), and its hexes are kept by number on the server, which knows
     nothing of maps. One drawn before the frontier was drawn on the charted map (cv 4), so every hex of it is counted
     again against the wider rows; a hex swapped since keeps the side it was given. Since 23 Nov 2026 the server keeps
     the map the sending page numbered it on (cv); one sent before then says so only by when it was sent, and a page
     opened before the frontier could still send one after it (Saffron Coast, 19 Nov 2026 19:54 UTC), so such a one
     is given cv 4 on the server by hand. */
  const cv=Number.isInteger(d.cv)?d.cv:n(d.t)<FRONT_AT?4:MAP_VER,old=cv===4,mc=old?frontCell:(c=>c);
  const cells=v=>Array.isArray(v)?v.map(c=>Number.isInteger(c)?mc(c):c).filter(c=>Number.isInteger(c)&&c>=0&&c<MAP.N).slice(0,BD_RULES.maxCells):[];
  const p=ids(d.p);if(p.length<2||!['offered','active','ending','broken','void'].includes(d.st))return null;
  const sd={};for(const q of p)sd[q]=cells(d.s&&d.s[q]);
  const f={};if(d.f&&typeof d.f==='object')for(const [u,v] of Object.entries(d.f))if(typeof v==='number'&&isFinite(v))f[u]=v;
  const sw=Array.isArray(d.sw)?d.sw.filter(x=>x&&typeof x==='object'&&typeof x.id==='string'&&Number.isInteger(x.g)&&Number.isInteger(x.k)).slice(0,20).map(x=>({id:x.id.slice(0,12),by:s(x.by),to:s(x.to),g:mc(x.g),k:mc(x.k),t:n(x.t),st:x.st==='done'?'done':'offered',at:n(x.at)})):[];
  return {id,reg:s(d.reg),p,a:s(d.a),acc:ids(d.acc),v:n(d.v),st:d.st,t:n(d.t),at:n(d.at),dur:n(d.dur),exp:n(d.exp),rn:ids(d.rn),end:n(d.end),bt:n(d.bt),by:s(d.by),bc:Number.isInteger(d.bc)?mc(d.bc):-1,s:sd,buf:cells(d.buf),sw,f,ch:old?1:0,cv,why:d.why==='withdrawn'?'withdrawn':'declined',vt:n(d.vt)};
}
/* The number the server holds hex c by in agreement B, for what this game sends it (a claim past the line, bdBreach; a
   swap, bdSwap): the server keeps each agreement as it was drawn and compares numbers, so one drawn before the frontier
   (ch) is told the charted map's. Sent as numbered now, a claim past an old line never broke it (19 Nov 2026), and a
   swap went into it on the wrong numbers. -1: a hex of the frontier, which no such agreement holds. */
function bdNum(B,c){return B&&B.ch?chartCell(c):c;}
function bdConnect(){if(hmQuiet())return;
  if(!S.db||S.mode!=='world'&&!LOOK&&!(OBS&&S.obsOn))return;
  const reg=REG.id;if(BD.reg===reg&&BD.unsub)return;
  if(BD.unsub)try{BD.unsub();}catch(e){}
  BD.reg=reg;BD.ready=false;bdIdx=null;
  try{BD.unsub=S.db.collection('borders').where('reg','==',reg).as('diplomacy.borders').onSnapshot(qs=>{
    const m=new Map();for(const d of qs.docs){try{const B=bdNorm(d.id,d.data()||{});if(B)m.set(d.id,B);}catch(e){}}
    BD.docs=m;BD.rev++;BD.ready=true;BD.err='';bdIdx=null;NVX.ver++;
    setTimeout(()=>{try{bdSettle();}catch(e){}},0);
    if(['diplomacy','visit','assembly'].includes(S.view)&&!alTyping())quietRender();else if(S.view==='map')mapNews();
  },e=>{BD.err=(e&&e.message)||'unavailable';BD.ready=true;});}catch(e){BD.ready=true;}
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{bdConnect();}catch(e){}return r;})(connect);
async function bdAct(op,d,done){
  if(OBS){toast(obsWord()+': nothing can be changed.');return null;}
  if(S.mode!=='world'){toast('Border agreements need the online game.');return null;}
  if(BD.busy)return null;BD.busy=op;BD.msg='';render();
  try{const r=(await alReq(Object.assign({op},d)))||{};if(done)done(r);return r;}
  catch(e){BD.msg=alErrText(e);toast(BD.msg);return null;}
  finally{BD.busy='';render();}
}
function bdList(id){const out=[];for(const B of BD.docs.values())if(B.p.includes(id)&&!bdVoid(B))out.push(B);return out;}
function bdOthers(B,me){return B.p.filter(x=>x!==me);}
function bdNames(ids){return list(ids.map(id=>nameOf(id)));}
/* what waits for this nation's answer: proposals it has not accepted, and swaps offered to it ({B} or {B, x}); the
   Treaties tab's number, the Diplomacy page's waiting list */
function bdWaiting(me,now){const out=[];for(const B of bdList(me)){if(B.st==='offered'&&!B.acc.includes(me))out.push({B});if(bdLive(B,now))for(const x of B.sw)if(x.st==='offered'&&x.to===me)out.push({B,x});}return out;}
/* proposals turned down in the last BD_RULES.told, newest first: every side hears who declined one, or that it was withdrawn */
function bdTold(me,now){return bdList(me).filter(B=>B.st==='void'&&now-B.vt<BD_RULES.told).sort((a,b)=>b.vt-a.vt);}
function bdToldWords(B,me){
  const by=B.by===me?'You':nameOf(B.by),whose=B.a===me?'your':B.a===B.by?'its':nameOf(B.a)+'’s',rest=B.p.filter(id=>id!==me&&id!==B.by&&id!==B.a);
  return `${by} ${B.why==='withdrawn'||B.by===B.a?'withdrew':'declined'} ${whose} border proposal${rest.length?` with ${bdNames(rest)}`:''} on ${fmtDate(B.vt)}.`;
}
/* every hex an agreement in force says something about, region-wide: cell → [{B, side}] (side an id or 'buf') */
let bdIdx=null;
function bdIndex(){
  const now=Date.now(),key=BD.rev+'|'+Math.floor(now/60000);if(bdIdx&&bdIdx.key===key)return bdIdx.m;
  const m=new Map(),put=(c,B,side)=>{const a=m.get(c);if(a)a.push({B,side});else m.set(c,[{B,side}]);};
  for(const B of BD.docs.values()){if(!bdLive(B,now)||bdVoid(B))continue;for(const id of B.p)for(const c of B.s[id])put(c,B,id);for(const c of B.buf)put(c,B,'buf');}
  bdIdx={key,m};return m;
}
/* the agreements a claim of hex c by nation id would break: those it is party to, where c is another's side or the buffer */
function bdBars(c,id){const a=bdIndex().get(c);return a?a.filter(x=>x.B.p.includes(id)&&x.side!==id):[];}
function bdSideWords(x){return x.side==='buf'?`the buffer zone of your border agreement with ${bdNames(bdOthers(x.B,myId()))}`:`${nameOf(x.side)}’s side of your border agreement`;}

/* ── claims: asked before a claim past an agreed line; spending for you keeps to your side ── */
autoPlan=(f=>function(T,k){if(!BD.docs.size)return f.apply(this,arguments);const me=myId(),out=f(T,k*2+6).filter(c=>!bdBars(c,me).length);return out.slice(0,k);})(autoPlan);
writeClaims=(f=>function(cells,msg,auto,plan){
  if(!BD.docs.size||!cells||!cells.length)return f.apply(this,arguments);
  const me=myId(),bad=cells.filter(c=>bdBars(c,me).length);
  if(!bad.length)return f.apply(this,arguments);
  if(auto){const ok=cells.filter(c=>!bad.includes(c));return ok.length?f(ok,msg,auto,plan):false;}
  const sig=cells.join(',');
  if(BD.ok!==sig){BD.ask={cells,msg,plan,sig};S.mapMsg='';updateMapPanel();redrawMaps();return false;}
  BD.ok='';BD.ask=null;
  const hits=new Map();for(const c of bad)for(const x of bdBars(c,me))if(!hits.has(x.B.id))hits.set(x.B.id,{B:x.B,c});
  const r=f.call(this,cells,msg,auto,plan);
  if(r&&S.mode==='world'&&!OBS)(async()=>{for(const {B,c} of hits.values()){try{const bc=bdNum(B,c);if(bc<0)continue;const q=(await alReq({op:'bdBreach',bid:B.id,c:bc}))||{};
    if(q.broken){bdPenalty(q.p||bdOthers(B,me));toast(`Your border agreement with ${bdNames(bdOthers(B,me))} is broken.`);}}catch(e){}}})();
  return r;
})(writeClaims);
function bdPenalty(ids){
  if(!S.nation)return;const n=clone(S.nation),gw={...(n.gw||{})};
  for(const id of ids)gw[id]=clamp((gw[id]||0)-BD_RULES.breakGw,-GW_MAX,GW_MAX);
  n.gw=gw;gbBump(n,'bdbrk',1,Date.now());commit(n);
}
MAP_PANEL_TOP.unshift(()=>{
  const A=BD.ask;if(!A||!S.nation)return '';const me=myId(),seen=new Set(),rows=[];
  for(const c of A.cells)for(const x of bdBars(c,me)){const k=x.B.id+x.side;if(seen.has(k))continue;seen.add(k);rows.push(`<li>${esc(bdSideWords(x))}</li>`);}
  if(!rows.length){BD.ask=null;return '';}
  return `<div class="mp-alert bd-ask" role="alertdialog" aria-label="This claim breaks a border agreement"><div><p><b>This claim crosses an agreed border.</b> It takes land on:</p><ul class="bd-ul">${rows.join('')}</ul>
    <p class="hint">Claimed anyway, the agreement is broken: you lose ${BD_RULES.breakGw} goodwill with every other side, it stays on your record for ${BD_RULES.record/DAY} days, and the region’s happenings say so.</p>
    <div class="row"><button type="button" class="btn danger sm" data-act="bd-claim-anyway">Claim anyway</button><button type="button" class="btn ghost sm" data-act="bd-claim-no">Keep to the line</button></div></div></div>`;
});

/* ── the painter: the main map in border mode ── */
function bdDraft(){return S.bdEd||null;}
function bdNewDraft(p,from){
  const s={};for(const id of p)s[id]=new Set(from?from.s[id]:[]);
  return {bid:from?from.id:'',v:from?from.v:0,p:p.slice(),s,buf:new Set(from?from.buf:[]),brush:myId(),rad:0,dur:from?from.dur:BD_RULES.durs[0]};
}
function bdOpenEditor(p,from){S.bdEd=bdNewDraft(p,from);BD.view='';BD.msg='';S.mpMode='';
  const T=territory(),i=T.byId[myId()];if(i!==undefined)centerMain(T.list[i].cap,NEAR_Z/2);go('map');}
function bdCount(D){let k=D.buf.size;for(const id of D.p)k+=D.s[id].size;return k;}
function bdPaint(D,cell){
  const cells=[cell];if(D.rad)for(let c=0;c<MAP.N;c++)if(c!==cell&&hexDist(c,cell)<=D.rad)cells.push(c);
  for(const c of cells){for(const id of D.p)D.s[id].delete(c);D.buf.delete(c);
    if(D.brush==='x')continue;if(bdCount(D)>=BD_RULES.maxCells){BD.msg=`An agreement covers at most ${BD_RULES.maxCells} hexes.`;break;}
    if(D.brush==='buf')D.buf.add(c);else if(D.s[D.brush])D.s[D.brush].add(c);}
}
/* a fair split: the free hexes two of the nations could both reach soon, each to the one nearer it (a tie: the buffer) */
function bdFair(p){
  const T=territory(),idx=p.map(id=>T.byId[id]);if(idx.some(i=>i===undefined))return null;
  const R=60,N=MAP.N,dist=idx.map(()=>new Int16Array(N).fill(-1)),party=new Set(idx);
  idx.forEach((oi,k)=>{const D=dist[k];let fr=[];for(let c=0;c<N;c++)if(T.owner[c]===oi){D[c]=0;fr.push(c);}
    for(let s=1;s<=R&&fr.length;s++){const nx=[];for(const c of fr)for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v<0||D[v]>=0)continue;const o=T.owner[v];if(o>=0&&!party.has(o))continue;D[v]=s;nx.push(v);}fr=nx;}});
  const out={s:{},buf:[]};p.forEach(id=>out.s[id]=[]);
  /* how far apart the nearest two are: the split reaches a little past halfway */
  const near=c=>dist.map(D=>D[c]).map((v,k)=>[v,k]).filter(([v])=>v>0).sort((a,b)=>a[0]-b[0]);
  let gap=1e9;for(let c=0;c<N;c++){if(T.owner[c]>=0)continue;const ds=near(c);if(ds.length>=2)gap=Math.min(gap,ds[0][0]+ds[1][0]);}
  if(gap===1e9)return out;const reach=Math.ceil(gap/2)+3;
  for(let c=0;c<N;c++){if(T.owner[c]>=0)continue;const ds=near(c);
    if(ds.length<2||ds[0][0]>reach||ds[0][0]+ds[1][0]>gap+6)continue;
    if(ds[0][0]===ds[1][0])out.buf.push(c);else out.s[p[ds[0][1]]].push(c);}
  return out;
}
function bdEditorHTML(){
  const D=bdDraft();if(!D)return '';const me=myId(),busy=BD.busy?' disabled':'',n=bdCount(D);
  const sw=id=>`<span class="bd-sw" style="background:${esc(id==='buf'?'transparent':nationColor(docOf(id)))}"></span>`;
  const brushes=D.p.map(id=>[id,id===me?'Your side':esc(nameOf(id))+'’s side']).concat([['buf','Buffer zone (nobody claims)'],['x','Eraser']]);
  const empty=D.p.filter(id=>!D.s[id].size);
  return `<section class="mp-tools bd-ed"><p class="eyebrow">Border agreement${D.bid?' · counter-proposal':''}</p><h2 class="mp-h">Draw the border with ${esc(bdNames(D.p.filter(x=>x!==me)))}</h2>
    <p class="hint">Choose a brush, then select hexes on the map. Land, lakes and sea may all be painted. Each nation agrees to claim only its own side; the buffer is left to nobody.</p>
    <fieldset class="bd-brushes"><legend class="cz-flab">Brush</legend>${brushes.map(([k,l])=>`<label class="bd-brush${D.brush===k?' on':''}"><input type="radio" name="bd-brush" value="${esc(k)}"${D.brush===k?' checked':''}>${k==='x'?'':k==='buf'?'<span class="bd-sw bd-sw-buf"></span>':sw(k)}<span>${l}</span>${k!=='x'&&k!=='buf'?`<small>${D.s[k].size}</small>`:k==='buf'?`<small>${D.buf.size}</small>`:''}</label>`).join('')}</fieldset>
    <label class="field"><span class="cz-flab">Brush size</span><select class="input" id="bd-rad">${[[0,'One hex'],[1,'Seven hexes'],[2,'Nineteen hexes']].map(([v,l])=>`<option value="${v}"${D.rad===v?' selected':''}>${l}</option>`).join('')}</select></label>
    <div class="row"><button type="button" class="btn ghost sm" data-act="bd-fair">Suggest a fair split</button><button type="button" class="btn ghost sm" data-act="bd-clear">Clear</button></div>
    <label class="field"><span class="cz-flab">Lasts</span><select class="input" id="bd-dur">${BD_RULES.durs.map(v=>`<option value="${v}"${D.dur===v?' selected':''}>${v?v+' days, then renewed by all':'Until a side ends it'}</option>`).join('')}</select></label>
    <p class="hint">${n} of ${BD_RULES.maxCells} hexes painted.${empty.length?` Still to paint: ${esc(empty.map(id=>id===me?'your side':nameOf(id)+'’s side').join(', '))}.`:''}</p>
    ${BD.msg?`<p class="err">${esc(BD.msg)}</p>`:''}
    <div class="row"><button type="button" class="btn" data-act="bd-send"${empty.length?' disabled':''}${busy}>${D.bid?'Send it back':'Send the proposal'}</button><button type="button" class="btn ghost" data-act="bd-ed-x">Cancel</button></div>
    </section>`;
}
function bdViewHTML(){
  const B=BD.view&&BD.docs.get(BD.view);if(!B||bdDraft())return '';const me=myId();
  return `<section class="mp-tools bd-ed"><p class="eyebrow">Border agreement</p><h2 class="mp-h">${esc(bdNames(B.p))}</h2>${bdLegend(B)}${bdStatus(B,Date.now())}
    <div class="row">${B.st==='offered'&&B.p.includes(me)&&!B.acc.includes(me)?`<button type="button" class="btn sm" data-act="bd-yes" data-id="${esc(B.id)}" data-v="${B.v}">Accept</button><button type="button" class="btn ghost sm" data-act="bd-redraw" data-id="${esc(B.id)}">Draw it again</button>`:''}<button type="button" class="btn ghost sm" data-act="bd-view-x">Close</button></div></section>`;
}
function bdLegend(B){return `<ul class="bd-leg">${B.p.map(id=>`<li><span class="bd-sw" style="background:${esc(nationColor(docOf(id)))}"></span>${esc(nameOf(id))} <small>${B.s[id].length} ${B.s[id].length===1?'hex':'hexes'}</small></li>`).join('')}${B.buf.length?`<li><span class="bd-sw bd-sw-buf"></span>Buffer zone <small>${B.buf.length}</small></li>`:''}</ul>`;}
MAP_PANEL_TOP.unshift(()=>bdEditorHTML()||bdSwapHTML()||bdViewHTML());
/* while painting, the land office below the painter would only confuse */
mapPanel0=(f=>function(){return bdDraft()?'':f.apply(this,arguments);})(mapPanel0);
MAP_CLICK.unshift(ctx=>{
  if(ctx.kind!=='main'||!S.nation||ctx.cell==null||ctx.cell<0)return false;
  const D=bdDraft();if(D){BD.msg='';bdPaint(D,ctx.cell);return true;}
  const W=BD.sw;if(W&&W.give!=null&&W.take==null){const T=territory(),o=T.owner[ctx.cell];if(o>=0&&T.list[o].id===W.to&&!T.isCap[ctx.cell]){W.take=ctx.cell;return true;}}
  return false;
});
MAP_TIP.unshift(ctx=>{
  if(ctx.kind!=='main'&&ctx.kind!=='visit')return null;
  if(bdDraft()){const D=bdDraft(),c=ctx.cell;for(const id of D.p)if(D.s[id].has(c))return (id===myId()?'Your side':nameOf(id)+'’s side')+' of the border you are drawing';return D.buf.has(c)?'Buffer zone of the border you are drawing':null;}
  if(!mapOpt('mp-borders',true))return null;const a=bdIndex().get(ctx.cell);if(!a)return null;
  const T=territory();if(T.owner[ctx.cell]>=0)return null;
  return a.map(x=>x.side==='buf'?`Buffer zone between ${bdNames(x.B.p)}`:`Sphere of ${nameOf(x.side)} (border agreement with ${bdNames(bdOthers(x.B,x.side))})`).join(' · ');
});
MAP_CONTROLS.push(()=>BD.docs.size?`<label class="mig-tog mfx-tog"><input type="checkbox" data-mp-opt="borders"${mapOpt('mp-borders',true)?' checked':''}> Border agreements</label>`:'');
MAP_LEGEND.push(()=>BD.docs.size&&mapOpt('mp-borders',true)?'<span class="lg bd-key">Dashed coloured lines: agreed borders · Tinted free land: a nation’s sphere · Hatched: buffer zone</span>':'');
/* the lines, spheres and buffers: of every agreement in force (when shown), the one being looked at, and the draft */
function bdDrawOne(M,sides,buf,strong){
  const {g,s,T}=M,inV=c=>MAP.cx[c]>=M.x0-HEX_W&&MAP.cx[c]<=M.x1+HEX_W&&MAP.cy[c]>=M.y0-HEX_W&&MAP.cy[c]<=M.y1+HEX_W,where=new Map();
  for(const [id,set] of sides)for(const c of set)where.set(c,id);for(const c of buf)where.set(c,'buf');
  for(const [id,set] of sides){const col=nationColor(docOf(id)),cells=[...set].filter(inV);if(!cells.length)continue;
    g.globalAlpha=strong?0.38:0.16;g.fillStyle=col;g.beginPath();for(const c of cells)if(strong||T.owner[c]<0)hexFill(g,c,HEX_R-0.4);g.fill();
    g.globalAlpha=0.95;g.strokeStyle=col;g.lineWidth=(strong?2.6:2)/s;g.setLineDash([5/s,4/s]);g.beginPath();edgeList(g,cells,(i,j)=>j<0||where.get(j)!==id);g.stroke();g.setLineDash([]);}
  const bc=[...buf].filter(inV);if(bc.length){g.globalAlpha=strong?0.3:0.18;g.fillStyle=M.col.ink;g.beginPath();for(const c of bc)hexFill(g,c,HEX_R-0.4);g.fill();
    g.globalAlpha=strong?0.6:0.4;g.strokeStyle=M.col.ink;g.lineWidth=0.8/s;g.beginPath();for(const c of bc){const x=MAP.cx[c],y=MAP.cy[c],r=HEX_R*0.6;g.moveTo(x-r,y+r*0.5);g.lineTo(x+r*0.5,y-r);g.moveTo(x-r*0.4,y+r);g.lineTo(x+r,y-r*0.4);}g.stroke();}
  g.globalAlpha=1;
}
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:M=>{
  const D=M.kind==='main'?bdDraft():null;
  if(D){bdDrawOne(M,D.p.map(id=>[id,D.s[id]]),D.buf,true);return;}
  const V=M.kind==='main'&&BD.view?BD.docs.get(BD.view):null;
  if(V){bdDrawOne(M,V.p.map(id=>[id,V.s[id]]),V.buf,true);}
  if(mapOpt('mp-borders',true)){const now=Date.now();for(const B of BD.docs.values())if(B!==V&&bdLive(B,now)&&!bdVoid(B))bdDrawOne(M,B.p.map(id=>[id,B.s[id]]),B.buf,false);}
  const W=M.kind==='main'?BD.sw:null;if(W){const {g,s}=M;g.lineWidth=3/s;for(const [c,col] of [[W.give,M.col.accent],[W.take,M.col.stamp]]){if(c==null)continue;g.strokeStyle=col;g.beginPath();hexPath(g,c,HEX_R-1);g.stroke();}}
}});

/* ── swaps: a hex of yours for one of theirs, between sides of an agreement in force ── */
function bdSwapHTML(){
  const W=BD.sw;if(!W||!S.nation)return '';const busy=BD.busy?' disabled':'';
  return `<section class="mp-tools bd-ed"><p class="eyebrow">Swap hexes</p><h2 class="mp-h">With ${esc(nameOf(W.to))}</h2>
    <p>You give the hex on <b>${esc(landName(W.give))}</b>${W.take!=null?` and get theirs on <b>${esc(landName(W.take))}</b>`:''}.</p>
    <p class="hint">${W.take==null?`Now select a hex of ${esc(nameOf(W.to))}’s on the map (not its capital).`:'Each side’s line moves with its hex once they accept.'}</p>
    <div class="row">${W.take!=null?`<button type="button" class="btn sm" data-act="bd-sw-send"${busy}>Offer the swap</button>`:''}<button type="button" class="btn ghost sm" data-act="bd-sw-x">Cancel</button></div></section>`;
}
MAP_PANEL.push(ctx=>{
  const c=S.mapCell;if(c==null||BD.sw||bdDraft()||!S.nation)return '';const T=territory(),mi=T.byId[myId()];if(T.owner[c]!==mi||T.isCap[c])return '';
  const now=Date.now(),me=myId(),with_=new Set();for(const B of bdList(me))if(bdLive(B,now))for(const id of bdOthers(B,me))with_.add(id);
  const to=[...with_].filter(id=>T.byId[id]!==undefined);if(!to.length)return '';
  return `<div class="bd-swq" style="margin-top:14px"><label class="lbl">Swap this hex</label><div class="row" style="margin-top:6px">${to.map(id=>`<button type="button" class="btn ghost sm" data-act="bd-sw-go" data-c="${c}" data-id="${esc(id)}">For one of ${esc(nameOf(id))}’s</button>`).join('')}</div></div>`;
});
/* a swap both sides agreed: this game cedes its own hex, once, while it still holds it */
function bdSettle(){
  if(!S.nation||OBS||S.mode!=='world')return;const me=myId(),T=territory(),mi=T.byId[me];if(mi===undefined)return;
  let n=null;const now=Date.now();
  for(const B of bdList(me))for(const x of B.sw){if(x.st!=='done'||now-x.at>7*DAY)continue;
    const mine=x.by===me?x.g:x.to===me?x.k:-1,other=x.by===me?x.to:x.by;if(mine<0)continue;
    const L=(n||S.nation).bx||[];if(L.some(e=>e.c===mine&&e.to===other&&e.t>=x.at))continue;
    if(T.owner[mine]!==mi||T.isCap[mine])continue;
    n=n||clone(S.nation);n.bx=(n.bx||[]).concat({c:mine,t:Math.max(now,x.at),to:other,fr:me});
    n.log.unshift({t:now,k:'cede',a:other,b:nameOf(other),fx:landName(mine),c:mine});n.log=n.log.slice(0,60);gbBump(n,'bdsw',1,now);}
  if(n){commit(n);toast('A hex swap is done: the land has changed hands.');redrawMaps();}
}

/* ── the Treaties tab: border agreements ── */
function bdStatus(B,now){
  const me=myId();
  if(B.st==='offered'){const wait=B.p.filter(id=>!B.acc.includes(id));return `<p class="hint">${B.v>1?`Version ${B.v}, drawn by ${esc(B.a===me?'you':nameOf(B.a))}`:`Proposed by ${esc(B.a===me?'you':nameOf(B.a))}`} on ${esc(fmtDate(B.t))}. Waiting for ${esc(wait.map(id=>id===me?'you':nameOf(id)).join(', '))}. ${B.dur?`It would last ${B.dur} days.`:'It would last until a side ends it.'}</p>`;}
  if(B.st==='void')return `<p class="hint">${esc(bdToldWords(B,me))}</p>`;
  if(B.st==='broken')return `<p class="hint">Broken on ${esc(fmtDate(B.bt))} by ${esc(B.by===me?'you':nameOf(B.by))}${B.bc>=0?`, claiming a hex on ${esc(landName(B.bc))}`:''}.</p>`;
  const end=B.st==='ending'?`Ends on ${esc(fmtDate(B.end))} (notice given by ${esc(B.by===me?'you':nameOf(B.by))}).`:B.exp?`Runs until ${esc(fmtDate(B.exp))}.`:'Runs until a side ends it.';
  const rn=B.rn.length?` Renewal asked by ${esc(B.rn.map(id=>id===me?'you':nameOf(id)).join(', '))}.`:'';
  return `<p class="hint">In force since ${esc(fmtDate(B.at))}. ${end}${rn}</p>`;
}
function bdTabHTML(now){
  if(S.mode!=='world')return '';const me=myId(),busy=BD.busy?' disabled':'',L=bdList(me).filter(B=>B.st!=='void'&&(B.st!=='broken'||now-B.bt<BD_RULES.record)),told=bdTold(me,now);
  const b=(act,B,txt,cls,extra)=>`<button type="button" class="btn ${cls||'ghost'} sm" data-act="${act}" data-id="${esc(B.id)}"${extra||''}${busy}>${txt}</button>`;
  const card=B=>{const live=bdLive(B,now),acts=[];
    acts.push(b('bd-show',B,'Show on the map'));
    if(B.st==='offered'){if(!B.acc.includes(me))acts.push(b('bd-yes',B,'Accept','',` data-v="${B.v}"`));acts.push(b('bd-redraw',B,'Draw it again'));acts.push(b('bd-no',B,B.a===me&&B.acc.length===1?'Withdraw':'Decline'));}
    if(live){if(B.dur&&B.st==='active'&&!B.rn.includes(me))acts.push(b('bd-renew',B,`Renew for ${B.dur} days`));if(B.st==='active')acts.push(b('bd-end',B,`End with ${BD_RULES.notice/DAY} days’ notice`));}
    if(B.st!=='broken')acts.push(b('bd-chat',B,'Post in the region chat'));
    const swaps=B.sw.filter(x=>x.st==='offered'&&(x.to===me||x.by===me)).map(x=>`<li>${x.by===me?`You offered ${esc(nameOf(x.to))}`:`${esc(nameOf(x.by))} offers you`} a hex on ${esc(landName(x.g))} for one on ${esc(landName(x.k))}. ${x.to===me?`<button type="button" class="btn sm" data-act="bd-sw-yes" data-id="${esc(B.id)}" data-s="${esc(x.id)}"${busy}>Accept</button>`:''}<button type="button" class="btn ghost sm" data-act="bd-sw-no" data-id="${esc(B.id)}" data-s="${esc(x.id)}"${busy}>${x.to===me?'Decline':'Withdraw'}</button></li>`).join('');
    return `<li class="dpt-i bd-card" id="bd-c-${esc(B.id)}"><div class="bd-card-h"><span class="bd-mini">${bdMiniSVG(B,120,80)}</span><div><b>With ${list(bdOthers(B,me).map(id=>esc(nameOf(id))+idBadge(id)))}</b>${bdLegend(B)}${bdStatus(B,now)}</div></div>${swaps?`<ul class="bd-ul">${swaps}</ul>`:''}<div class="row">${acts.join('')}</div></li>`;};
  const pick=allNations().filter(x=>!x.me&&!x.npc).sort((a,b)=>a.n.name.localeCompare(b.n.name));
  const sel=BD.pick.filter(id=>pick.some(x=>x.id===id));
  const held=L.filter(B=>B.st==='offered'||bdLive(B,now)).length;
  const form=`<div class="dpt-form bd-new"><p class="hint">Agree with one to ${BD_RULES.maxP-1} neighbours where each of you may claim. You hold ${held} of ${BD_RULES.max}.</p>
    <fieldset class="bd-pick"><legend class="cz-flab">With</legend>${pick.length?pick.map(x=>`<label class="bd-pk"><input type="checkbox" name="bd-pick" value="${esc(x.id)}"${sel.includes(x.id)?' checked':''}${!sel.includes(x.id)&&sel.length>=BD_RULES.maxP-1?' disabled':''}>${esc(x.n.name)}</label>`).join(''):'<span class="muted">No other player in this region yet.</span>'}</fieldset>
    <div class="row"><button type="button" class="btn" data-act="bd-draw"${!sel.length||held>=BD_RULES.max?' disabled':''}>Draw the border on the map</button></div></div>`;
  return `<section class="section bd-sec"><h2 class="h2">Border agreements</h2>${BD.msg?`<p class="war-msg">${esc(BD.msg)}</p>`:''}${L.length?`<ul class="dpt-l">${L.map(card).join('')}</ul>`:''}${told.length?`<ul class="dpt-l bd-told" aria-label="Proposals turned down">${told.map(B=>`<li class="dpt-i" id="bd-c-${esc(B.id)}"><span>${esc(bdToldWords(B,me))}</span></li>`).join('')}</ul>`:''}${form}
    <p class="hint">In force, the lines show on the map, and a claim past them asks first. Claimed anyway, the agreement breaks: ${BD_RULES.breakGw} goodwill lost with each other side, and the region hears of it. Two sides may swap hexes: select a hex of yours on the map.</p></section>`;
}
dpTreaties=(f=>function(now){return f.apply(this,arguments)+bdTabHTML(now);})(dpTreaties);
/* the Diplomacy page's "Waiting for you": a proposal or a swap to answer. It was only at the foot of the Treaties tab,
   uncounted, and a neighbour never found one (Saffron Coast, 23 Nov 2026). */
dpWaiting=(f=>function(now){const it=f.apply(this,arguments);try{if(S.mode==='world'&&!OBS){const me=myId();
  for(const {B,x} of bdWaiting(me,now||Date.now())){const y=findNation(x?x.by:B.a),others=bdOthers(B,me).filter(id=>id!==B.a);
    it.push({k:'border',h:`${y?alFlag(y):'<span class="al-wi-g" aria-hidden="true">⬡</span>'}<span>${x?`<b>${esc(nameOf(x.by))}</b> offers to swap a hex on ${esc(landName(x.g))} for yours on ${esc(landName(x.k))}.`
      :`<b>${esc(nameOf(B.a))}</b> ${B.v>1?'drew your border agreement again':'proposes a border agreement'}${others.length?`, with ${esc(bdNames(others))} too`:''}.`}</span>`,
      b:`<button type="button" class="btn sm" data-act="go" data-v="diplomacy" data-dl="bd:${esc(B.id)}">See it</button><button type="button" class="btn ghost sm" data-act="bd-show" data-id="${esc(B.id)}">Show on the map</button>`});}}}catch(e){}return it;})(dpWaiting);
/* a link to one agreement: its card on the Treaties tab (the bell, the waiting list); one turned down, its line there */
dlPlan=(f=>function(spec){const m=typeof spec==='string'&&/^bd:([a-z0-9]{12})$/.exec(spec);if(!m)return f.apply(this,arguments);
  if(OBS||S.mode!=='world')return null;return {view:'diplomacy',setup:()=>{AL.tab='treaties';},target:BD.docs.has(m[1])?'#bd-c-'+m[1]:'.bd-sec'};})(dlPlan);
/* a small drawing of an agreement's sides, for the Treaties tab, the chat card and the register */
function bdMiniSVG(B,w,h){
  const all=[];for(const id of B.p)for(const c of B.s[id])all.push([c,id]);for(const c of B.buf)all.push([c,'buf']);
  if(!all.length)return '';let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const [c] of all){x0=Math.min(x0,MAP.cx[c]);x1=Math.max(x1,MAP.cx[c]);y0=Math.min(y0,MAP.cy[c]);y1=Math.max(y1,MAP.cy[c]);}
  const pad=HEX_R*1.2,W=x1-x0+pad*2,H=y1-y0+pad*2,col={};B.p.forEach(id=>col[id]=nationColor(docOf(id)));
  return `<svg viewBox="${(x0-pad).toFixed(1)} ${(y0-pad).toFixed(1)} ${W.toFixed(1)} ${H.toFixed(1)}" width="${w}" height="${h}" role="img" aria-label="The border between ${esc(bdNames(B.p))}" preserveAspectRatio="xMidYMid meet">${all.map(([c,id])=>`<circle cx="${MAP.cx[c].toFixed(1)}" cy="${MAP.cy[c].toFixed(1)}" r="${(HEX_R*0.95).toFixed(1)}" fill="${id==='buf'?'#888':esc(col[id])}"${id==='buf'?' fill-opacity=".5"':''}/>`).join('')}</svg>`;
}
/* the chat card: the agreement as each reader's game knows it */
function bdCardHTML(c){
  const B=BD.docs.get(c.id);
  if(!B)return '<div class="rgc-cd"><p class="rgc-cd-t">Border agreement</p><p class="muted">No longer in this region’s register.</p></div>';
  const st=B.st==='offered'?'Proposed':B.st==='void'?(B.why==='withdrawn'?'Withdrawn':'Declined'):B.st==='broken'?'Broken':bdLive(B,Date.now())?'In force':'Ended';
  return `<div class="rgc-cd bd-cd"><p class="rgc-cd-t">Border agreement · ${esc(st)}</p><p class="rgc-cd-big">${esc(bdNames(B.p))}</p><span class="bd-mini">${bdMiniSVG(B,200,120)}</span>${bdLegend(B)}<button type="button" class="linkish" data-act="bd-show" data-id="${esc(B.id)}">Show on the map</button></div>`;
}

/* ── clicks and fields ── */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="bd-"]');if(!el||!S.nation)return;
  const a=el.dataset.act,id=el.dataset.id||'',me=myId(),B=id?BD.docs.get(id):null;
  if(a==='bd-claim-anyway'){const A=BD.ask;if(A){BD.ok=A.sig;writeClaims(A.cells,A.msg,false,A.plan);}return;}
  if(a==='bd-claim-no'){BD.ask=null;BD.ok='';S.mapClaim=null;updateMapPanel();redrawMaps();return;}
  if(a==='bd-draw'){if(BD.pick.length)bdOpenEditor([me,...BD.pick]);return;}
  if(a==='bd-redraw'){if(B)bdOpenEditor(B.p,B);return;}
  if(a==='bd-ed-x'){S.bdEd=null;BD.msg='';updateMapPanel();redrawMaps();return;}
  if(a==='bd-clear'){const D=bdDraft();if(D){for(const k of D.p)D.s[k].clear();D.buf.clear();updateMapPanel();redrawMaps();}return;}
  if(a==='bd-fair'){const D=bdDraft();if(!D)return;const F=bdFair(D.p);if(!F){BD.msg='Every nation needs land on this map first.';updateMapPanel();return;}
    let k=0;for(const q of D.p)for(const c of F.s[q]){if(bdCount(D)>=BD_RULES.maxCells)break;if(!D.buf.has(c)&&!D.p.some(x=>D.s[x].has(c))){D.s[q].add(c);k++;}}
    for(const c of F.buf)if(bdCount(D)<BD_RULES.maxCells&&!D.p.some(x=>D.s[x].has(c))){D.buf.add(c);k++;}
    BD.msg=k?'':'No free land lies between you to share out.';toast(k?`Suggested: ${k} hexes shared out by who is nearer. Paint over anything you would change.`:'Nothing to suggest.');updateMapPanel();redrawMaps();return;}
  if(a==='bd-send'){const D=bdDraft();if(!D)return;const s={};for(const q of D.p)s[q]=[...D.s[q]];
    bdAct('bdOffer',{p:D.p,s,buf:[...D.buf],dur:D.dur,mv:MAP_VER,...(D.bid?{bid:D.bid}:{})},r=>{if(r.ok){S.bdEd=null;BD.pick=[];BD.view=r.bid;toast(r.counter?'Your version is sent back.':'The border proposal is sent.');updateMapPanel();redrawMaps();}});return;}
  if(a==='bd-show'){if(B){BD.view=id;S.bdEd=null;const c=B.s[me]&&B.s[me][0]!=null?B.s[me][0]:B.s[B.p[0]][0];if(c!=null)centerMain(c,NEAR_Z/2);go('map');}return;}
  if(a==='bd-view-x'){BD.view='';updateMapPanel();redrawMaps();return;}
  if(a==='bd-yes'){bdAct('bdAnswer',{bid:id,yes:true,v:+el.dataset.v||0},r=>toast(r.signed?'The border agreement is in force.':'Accepted. It waits for the others.'));return;}
  if(a==='bd-no'){bdAct('bdAnswer',{bid:id,yes:false},()=>{if(BD.view===id)BD.view='';});return;}
  if(a==='bd-renew'){bdAct('bdRenew',{bid:id},r=>toast(r.renewed?`Renewed until ${fmtDate(r.exp)}.`:'Renewal asked. It runs on once every side has asked.'));return;}
  if(a==='bd-end'){bdAct('bdEnd',{bid:id},r=>{if(r.end)toast(`The border agreement ends on ${fmtDate(r.end)}.`);});return;}
  if(a==='bd-chat'){if(!B)return;if(OBS){toast(obsWord()+': nothing can be changed.');return;}
    rgcCivic({op:'rcPost',reg:(typeof RGC!=='undefined'&&RGC.reg)||S.nation.reg||REG.id,x:'Border agreement: '+bdNames(B.p),cd:{k:'border',id}}).then(()=>toast('Posted in the region chat.'),err=>toast(alErrText(err)));return;}
  if(a==='bd-sw-go'){BD.sw={give:+el.dataset.c,to:id,take:null};BD.view='';S.mapCell=null;updateMapPanel();redrawMaps();return;}
  if(a==='bd-sw-x'){BD.sw=null;updateMapPanel();redrawMaps();return;}
  if(a==='bd-sw-send'){const W=BD.sw;if(!W||W.take==null)return;const L=bdList(me).find(Q=>bdLive(Q,Date.now())&&Q.p.includes(W.to));if(!L){toast('No border agreement with them is in force.');return;}
    const g=bdNum(L,W.give),k=bdNum(L,W.take);if(g<0||k<0){toast('That agreement was drawn before the frontier, and holds no hex of it to swap.');return;}
    bdAct('bdSwap',{bid:L.id,to:W.to,g,k},()=>{BD.sw=null;toast(`Swap offered to ${nameOf(W.to)}.`);updateMapPanel();redrawMaps();});return;}
  if(a==='bd-sw-yes'||a==='bd-sw-no'){bdAct('bdSwapAnswer',{bid:id,sid:el.dataset.s,yes:a==='bd-sw-yes'},r=>{if(r.done){toast('The swap is agreed. The hexes change hands.');setTimeout(()=>{try{bdSettle();}catch(e){}},400);}});return;}
});
document.addEventListener('change',e=>{const t=e.target;if(!t)return;const D=bdDraft();
  if(t.name==='bd-pick'){BD.pick=[...document.querySelectorAll('input[name="bd-pick"]:checked')].map(x=>x.value).slice(0,BD_RULES.maxP-1);render();}
  else if(t.name==='bd-brush'&&D){D.brush=t.value;updateMapPanel();}
  else if(t.id==='bd-rad'&&D){D.rad=+t.value||0;}
  else if(t.id==='bd-dur'&&D){const v=+t.value;D.dur=BD_RULES.durs.includes(v)?v:BD_RULES.durs[0];}
});

/* ── the bell, the region's happenings and the Assembly's register ── */
NOTIF_SOURCES.push((n,now)=>{
  const me=myId(),out=[];if(!BD.docs.size)return out;
  for(const B of bdList(me)){const o=bdNames(bdOthers(B,me));
    if(B.st==='offered'&&!B.acc.includes(me))out.push({t:B.t,k:'border',kl:'Border agreements',go:'diplomacy',dl:'bd:'+B.id,txt:`${nameOf(B.a)} ${B.v>1?'drew your border agreement again':'proposes a border agreement'}: ${o}. See it on the Diplomacy page’s Treaties tab.`});
    if(B.st==='active'&&B.exp&&B.exp-now<BD_RULES.warn&&now<B.exp)out.push({t:B.exp-BD_RULES.warn,k:'border',kl:'Border agreements',go:'diplomacy',txt:`Your border agreement with ${o} runs out on ${fmtDate(B.exp)}. Renew it on the Diplomacy page’s Treaties tab.`});
    if(B.st==='broken'&&B.by!==me)out.push({t:B.bt,k:'border',kl:'Border agreements',go:'diplomacy',txt:`${nameOf(B.by)} broke your border agreement by claiming a hex${B.bc>=0?' on '+landName(B.bc):''}.`});
    for(const x of B.sw)if(x.st==='offered'&&x.to===me)out.push({t:x.t,k:'border',kl:'Border agreements',go:'diplomacy',dl:'bd:'+B.id,txt:`${nameOf(x.by)} offers to swap a hex on ${landName(x.g)} for yours on ${landName(x.k)}.`});
    if(B.st==='void'&&B.by!==me&&now-B.vt<BD_RULES.told)out.push({t:B.vt,k:'border',kl:'Border agreements',go:'diplomacy',dl:'bd:'+B.id,txt:bdToldWords(B,me)});}
  return out;
});
HAP_SOURCES.push((x,now)=>{
  const out=[];if(!BD.docs.size)return out;const nm=nationLink(x.id,x.n.name,x.me),id=x.me?myId():x.id;
  for(const B of BD.docs.values()){if(!B.p.includes(id)||bdVoid(B))continue;const o=esc(bdNames(bdOthers(B,id)));
    if(B.at&&B.p[0]===id&&now-B.at<30*DAY)out.push({t:B.at,txt:`${nm} agreed a border with ${o}.`});
    if(B.st==='broken'&&B.by===id&&now-B.bt<30*DAY)out.push({t:B.bt,txt:`${nm} broke its border agreement with ${o}, claiming a hex${B.bc>=0?' on '+esc(landName(B.bc)):''} on the other side of the line.`});}
  return out;
});
function bdRegisterHTML(now){
  const L=[...BD.docs.values()].filter(B=>!bdVoid(B)&&(bdLive(B,now)||(B.st==='broken'&&now-B.bt<BD_RULES.record))).sort((a,b)=>(b.at||b.t)-(a.at||a.t));
  if(!L.length)return '';
  return `<section class="section bd-reg"><h2 class="h2">Register of borders</h2><p class="hint">The border agreements of this region, as the Assembly records them.</p><ul class="dpt-l">${L.map(B=>`<li class="dpt-i bd-card"><div class="bd-card-h"><span class="bd-mini">${bdMiniSVG(B,96,64)}</span><div><b>${B.p.map(id=>{const y=findNation(id);return y?nationLink(id,y.n.name,!!y.me):esc(nameOf(id));}).join(', ')}</b>${bdStatus(B,now)}</div></div></li>`).join('')}</ul></section>`;
}
VIEWS_EXT.assembly=(f=>now=>f(now)+(S.mode==='world'?bdRegisterHTML(now):''))(VIEWS_EXT.assembly);

/* for the browser test (test/borders-e2e.mjs) */
function bdProbe(){return {BD,bdList,bdIndex,bdBars,bdFair,bdSettle,bdWaiting,bdTold,draft:()=>S.bdEd,ask:(op,d)=>alReq(Object.assign({op},d)),
  paint:(c,brush)=>{const D=bdDraft();if(!D)return false;D.brush=brush;bdPaint(D,c);updateMapPanel();redrawMaps();return true;},
  free:(id,k)=>{const T=territory(),i=T.byId[id];if(i===undefined)return [];const cap=T.list[i].cap,out=[];for(let c=0;c<MAP.N;c++)if(T.owner[c]<0&&MAP.T[c]>=2&&!T.isCap[c])out.push(c);return out.sort((a,b)=>hexDist(cap,a)-hexDist(cap,b)).slice(0,k);},
  water:id=>{const T=territory(),i=T.byId[id];if(i===undefined)return -1;const cap=T.list[i].cap;let best=-1;for(let c=0;c<MAP.N;c++)if(MAP.T[c]<2&&T.owner[c]<0&&(best<0||hexDist(cap,c)<hexDist(cap,best)))best=c;return best;},
  frontier:()=>[...claimFrontier(territory())],held:id=>{const T=territory(),i=T.byId[id],out=[];for(let c=0;c<MAP.N;c++)if(T.owner[c]===i&&!T.isCap[c])out.push(c);return out;},
  claim:cells=>writeClaims(cells,'test claim'),credits:()=>landCredits(S.nation),force:cells=>{BD.ok=cells.join(',');const seq=mpClaimSequence(territory(),cells);const r=writeClaims(cells,'test claim');return {r,msg:S.mapMsg,blocked:seq.blocked,cost:seq.cost,wait:landWait()};},ui:()=>{updateMapPanel();redrawMaps();}};}
/* ── achievements ── */
const aBdLive=x=>achM(x,'bd',()=>{try{const id=x.me?myId():x.id;return bdList(id).filter(B=>bdLive(B,x.now));}catch(e){return [];}});
achDef('dip','dip-bd1','b','Fences Make Friends','Have a border agreement in force with a neighbour.',1,x=>aBdLive(x).length,{mp:1});
achDef('dip','dip-bd3','s','Cartographer of Peace','Have 3 border agreements in force at once.',3,x=>aBdLive(x).length,{mp:1});
achDef('dip','dip-bdmulti','s','Three’s Company','Have a border agreement in force with at least two other nations at once in it.',1,x=>achYes(aBdLive(x).some(B=>B.p.length>=3)),{fm:'bool',mp:1});
achDef('dip','dip-bdbuf','b','No Man’s Land','Have a border agreement in force with a buffer zone.',1,x=>achYes(aBdLive(x).some(B=>B.buf.length>0)),{fm:'bool',mp:1});
achDef('dip','dip-bdsea','b','Lines on the Water','Have a border agreement in force that divides water too.',1,x=>achYes(aBdLive(x).some(B=>B.p.some(id=>B.s[id].some(c=>MAP.T[c]<2)))),{fm:'bool',mp:1});
achDef('dip','dip-bdold','s','Ancient Landmark','Keep a border agreement in force for 60 days.',60,x=>Math.floor(aBdLive(x).reduce((m,B)=>Math.max(m,B.at>0?(x.now-B.at)/DAY:0),0)),{mp:1});
achDef('dip','dip-bdrenew','s','Renewed Vows','Have a border agreement in force that has been renewed.',1,x=>achYes(aBdLive(x).some(B=>B.dur&&B.exp-B.at>B.dur*DAY+60000)),{fm:'bool',mp:1});
achDef('dip','dip-bdsw','b','Fair Exchange','Swap a hex with a neighbour under a border agreement.',1,x=>aT(x,'bdsw'),{mp:1});
achDef('dip','dip-bdbrk','b','Moving the Goalposts','Claim land past an agreed border.',1,x=>aT(x,'bdbrk'),{sec:'A line on a map is only ink.'});


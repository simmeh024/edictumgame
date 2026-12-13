/* ───────── works done (WD): the bell tells of every work the builders finish, not only new buildings ─────────
   A building's upgrade, a retool, an economy level and a city's walls are written into the record (settled) by the
   first save after they finish (the COMMIT_HOOKS above), and the moment they finished goes with it; a Warehouse's tier
   and a road keep theirs. The last hook here compares each save with the record before it and keeps every work that
   save finished in n.wd (the private half: src/shim.js NX_KEYS), the newest WD_MAX of the last 14 days, as
   [{t, w, c, k, l, ln}] (w: up, tier, el, wh, wall; c the city's id, k the building, l the level or tier reached).
   The bell reads n.wd, the works finished but not saved yet, and the roads, and each notice opens the work itself
   (deep links): the building's row with its next upgrade pulsing, the city's walls, the road on the map. Settings ›
   Notifications mutes them with finished buildings. */
const WD_KINDS=['up','tier','el','wh','wall'],WD_MAX=20,WD_AGE=14*DAY,WD_K={up:'bup',tier:'retool',el:'elup',wh:'whup',wall:'wallup'};
const wdKey=x=>x.w+'|'+x.c+'|'+x.k+'|'+x.l;
/* the works of a record finished by now and not settled into it yet */
function wdLive(n,now){
  const out=[];
  for(const c of cityList(n)){
    for(const b of c.b||[]){if(!b||!BUILDINGS[b.k]||!(b.d<=now))continue;const e=cxBldExtras(b,true),l=elExtras(b),h=whExtras(b);
      for(const u of (e.uu?[e.uu]:[]).concat(e.uq||[]))if(u.d<=now)out.push({t:u.d,w:'up',c:c.id,k:b.k,l:u.u,s:u.s});
      if(e.tu&&e.tu.d<=now)out.push({t:e.tu.d,w:'tier',c:c.id,k:b.k,l:e.tu.l,ln:e.tu.ln,s:e.tu.s});
      if(l.eu&&l.eu.d<=now)out.push({t:l.eu.d,w:'el',c:c.id,k:b.k,l:l.eu.l,s:l.eu.s});
      if(h.wu&&h.wu.d<=now)out.push({t:h.wu.d,w:'wh',c:c.id,k:b.k,l:h.wu.l,s:h.wu.s});}
    const e=cxCityExtras(c,true);for(const w of (e.wu?[e.wu]:[]).concat(e.wq||[]))if(w.d<=now)out.push({t:w.d,w:'wall',c:c.id,k:'',l:w.l,s:w.s});}
  return out;
}
/* what this save finished: the works done in the record before it that it no longer carries */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!old||old.npc)return [];
  const sig=x=>x.w+'|'+x.c+'|'+x.k+'|'+x.s,after=new Set(wdLive(n,Infinity).map(sig)),got=[];
  for(const x of wdLive(old,now))if(!after.has(sig(x))){const o={t:x.t,w:x.w,c:x.c,k:x.k,l:x.l};if(x.ln)o.ln=x.ln;got.push(o);}
  if(!got.length)return [];
  const seen=new Set(got.map(wdKey));
  n.wd=got.concat((Array.isArray(n.wd)?n.wd:[]).filter(x=>!seen.has(wdKey(x)))).filter(x=>now-x.t<WD_AGE).sort((a,b)=>b.t-a.t).slice(0,WD_MAX);
  return [];
});
NORM_HOOKS.push((n,d)=>{
  const a=d&&Array.isArray(d.wd)?d.wd:null;if(!a)return;const o=[];
  for(const x of a.slice(0,WD_MAX)){if(!x||typeof x!=='object'||!Number.isFinite(x.t)||!WD_KINDS.includes(x.w)||typeof x.c!=='string'||!x.c||x.c.length>40)continue;
    const k=typeof x.k==='string'&&(x.k===''?x.w==='wall':Object.hasOwn(BUILDINGS,x.k))?x.k:null;if(k===null||!Number.isInteger(x.l)||x.l<1||x.l>999)continue;
    const e={t:x.t,w:x.w,c:x.c,k,l:x.l};if(typeof x.ln==='string'&&/^[a-z]{1,12}$/.test(x.ln))e.ln=x.ln;o.push(e);}
  if(o.length)n.wd=o;
});
function wdText(n,c,x){
  const city=cityLabel(n,c),B=BUILDINGS[x.k];
  if(x.w==='wall')return x.l>=1&&x.l<=3?`The walls of ${city} reach level ${x.l} of 3.`:'';
  if(!B)return '';
  if(x.w==='up'){const U=CX_UG[x.l-1];if(!U)return '';const b=(c.b||[]).find(y=>y&&y.k===x.k),tq=b?cxTier(b,Date.now()):{t:1},nm=tq.t>=2?bEff(x.k,tq.t,tq.ln).n:B.n;
    return `The ${nm} in ${city} has its ${U.c} upgrade, ${x.l} of ${CX_UG_MAX}${x.l===CX_UG_MAX?': it works at double strength':''}.`;}
  if(x.w==='tier'){const L=bTierLine(x.k,x.l,x.ln);return L?`The ${B.n} in ${city} is retooled: it is now ${tierA(L.n)}, tier ${TIER_ROMAN[x.l]||x.l}. Its five upgrades start again.`:'';}
  if(x.w==='el')return `The ${B.n} in ${city} reaches economy level ${x.l}.`;
  if(x.w==='wh')return `The Warehouse in ${city} reaches tier ${x.l+1}.`;
  return '';
}
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||n!==S.nation)return [];
  const out=[],seen=new Set(),cities=new Map(cityList(n).map(c=>[c.id,c]));
  for(const x of wdLive(n,now).concat(Array.isArray(n.wd)?n.wd:[])){
    if(!(x.t<=now)||now-x.t>=WD_AGE||seen.has(wdKey(x)))continue;seen.add(wdKey(x));
    const c=cities.get(x.c);if(!c)continue;let txt='';try{txt=wdText(n,c,x);}catch(e){}if(!txt)continue;
    out.push({t:x.t,k:WD_K[x.w],kl:'Ministry of Works',txt,go:'cities',dl:x.w==='wall'?'walls:'+x.c:'bldup:'+x.c+':'+x.k});}
  let CS=null,T0=null;
  for(const r of Array.isArray(n.infra)?n.infra:[]){if(!r||!(r.d<=now)||now-r.d>=WD_AGE||r.reg!==REG.id||!Object.hasOwn(MP_TYPES,r.k)||!mpRouteShape(r))continue;
    if(!CS){T0=territory();CS=cityState(T0);}const nm=cell=>{const q=CS.byCell.get(cell);return q?q.nm:terrName(cell);};
    let tail='';try{tail=typeof mpOpenNote==='function'?mpOpenNote(T0,CS,r,now):'';}catch(e){}
    out.push({t:r.d,k:'route',kl:'Ministry of Works',txt:`The ${MP_TYPES[r.k].n.toLowerCase()} from ${nm(r.a)} to ${nm(r.b)} is open.`+tail,go:'map',dl:'hex:'+r.path[Math.floor(r.path.length/2)]});}
  return out;
});
{const g=NTF_GROUPS.find(x=>x[0]==='build');if(g){g[1]='Finished buildings, upgrades, walls and roads';g[2].push('bup','retool','elup','whup','wallup','route');}}
/* the hex a notice of land taken, lost, handed or ceded is about: kept with the log entry since 2026-11-21; a conquest
   logged before then is matched with the conqueror's own record of it (n.conq: the hex, the time, the loser) */
const DL_HEX=new Set(['lost','conq','cede','hand']);
function dlHexOf(l,x){
  if(!l||!DL_HEX.has(l.k))return undefined;let c=Number.isInteger(l.c)?l.c:-1;
  if(c<0&&x&&l.k==='conq'){const me=myId();for(const e of (x.n&&x.n.conq)||[])if(e&&e.d===me&&Number.isInteger(e.c)&&Math.abs((e.t||0)-l.t)<120000){c=e.c;break;}}
  return c>=0&&c<MAP.N?'hex:'+c:undefined;
}

/* ───────── what is missing: a work short of materials says by how much, with a way to trade for each ─────────
   The building catalogue lists what a new building lacks (uxCostRequirements); an upgrade, an economy level, a road,
   the walls and the outfitters' and the bureau's blocks only greyed their button out, or said it in a tooltip that a
   phone never shows. Trade for opens the Trade page on that resource (ux-resource), with a way back. */
function dlShortHTML(cost,st){
  const miss=RES.filter(r=>(cost&&cost[r]||0)>num0(st&&st[r])+1e-6);if(!miss.length)return '';
  const need=r=>Math.max(1,Math.ceil(cost[r]-num0(st[r])));
  return `<span class="ux-short">Short of ${esc(list(miss.map(r=>need(r)+' '+resName(r))))}.${miss.map(r=>`<button type="button" class="linkish small" data-act="ux-resource" data-r="${r}" data-need="${need(r)}">Trade for ${esc(resName(r))}</button>`).join('')}</span>`;
}
cxLvBits=(f=>function(ct,k,mine,now){const h=f.apply(this,arguments);if(typeof h!=='string'||!/data-act="cx-up"[^>]* disabled/.test(h))return h;
  try{const n=S.nation,b=ct.rec.b.find(x=>x.k===k),st=stockNow(n,now),p=cxUpProblem(n,ct,k,st,now);if(!p||!/^You need/.test(p))return h;
    const q=cxUpQuote(n,ct,k,cxUps(b,now)+1,cxTier(b,now).t),sh=dlShortHTML(q.cost,st)+(q.gold>0?xu3GoldShortHTML(n,q.gold,now):'');return sh?h.replace(/<\/span>$/,sh+'</span>'):h;}catch(e){return h;}})(cxLvBits);
elBits=(f=>function(ct,k,mine,now){const h=f.apply(this,arguments);if(typeof h!=='string'||!/data-act="el-up"[^>]* disabled/.test(h))return h;
  try{const n=S.nation,st=stockNow(n,now),p=elProblem(n,ct,k,st,now);if(!p||!/^You need/.test(p))return h;const b=ct.rec.b.find(x=>x.k===k);
    const sh=dlShortHTML(elQuote(n,ct,k,elLv(b,now)+1).cost,st);return sh?h.replace(/<\/span>$/,sh+'</span>'):h;}catch(e){return h;}})(elBits);

/* ───────── stopping work asks first when it loses materials ─────────
   Cancel on a building going up, and Stop on an upgrade, a retool, an economy level, the walls or a Warehouse tier,
   gave back half the materials at a single tap. The first tap now says what is lost and asks; Stop work goes ahead,
   Keep going leaves it. A building still waiting in the queue, the outfitters and the bureau give everything back
   and go at once, as before. The question is kept in STOP.ask and drawn again after every render, for a minute, with the link it stands in for
   (html) to put back. */
const STOP={ask:null};
const STOP_ACTS={
  'ct-cancel':(id,k,now)=>{const c=(S.nation.cities||[]).find(x=>x.id===id),b=c&&(c.b||[]).find(x=>x.k===k&&x.d>now);return b&&!(b.s>now)?bPaid(S.nation,b):null;},
  'cx-up-no':(id,k,now)=>{const ct=cxHeld(id),b=ct&&ct.rec&&ct.rec.b.find(x=>x.k===k),e=b&&cxBldExtras(b);return e&&e.uu&&e.uu.d>now?e.uu.p||cxUpQuote(S.nation,ct,k,e.uu.u,e.tr).cost:null;},
  'tier-stop':(id,k,now)=>{const ct=cxHeld(id),b=ct&&ct.rec&&ct.rec.b.find(x=>x.k===k),e=b&&cxBldExtras(b);return e&&e.tu&&e.tu.d>now?e.tu.p||tierQuote(S.nation,ct,k,e.tu.l).cost:null;},
  'el-up-no':(id,k,now)=>{const ct=cxHeld(id),b=ct&&ct.rec&&ct.rec.b.find(x=>x.k===k),e=b&&elExtras(b);return e&&e.eu&&e.eu.d>now?e.eu.p||elQuote(S.nation,ct,k,e.eu.l).cost:null;},
  'cx-wall-no':(id,k,now)=>{const ct=cxHeld(id),e=ct&&ct.rec&&cxCityExtras(ct.rec);return e&&e.wu&&e.wu.d>now?e.wu.p||cxWallQuote(S.nation,ct,e.wu.l).cost:null;},
  'wh-cancel':(id,k,now)=>{const c=(S.nation.cities||[]).find(x=>x.id===id),b=c&&(c.b||[]).find(x=>x.k==='warehouse'),u=b&&whExtras(b).wu;return u&&u.d>now?u.c:null;}
};
/* what a stop loses: the half not given back */
function stopLoss(cost){if(!cost)return null;const o={};for(const r of RES){const v=(cost[r]||0)-Math.floor((cost[r]||0)/2);if(v>0)o[r]=v;}return Object.keys(o).length?o:null;}
const stopQ=v=>'"'+String(v).replace(/["\\]/g,'\\$&')+'"';
function stopSel(q){return `[data-act="${q.a}"]${q.id?`[data-id=${stopQ(q.id)}]`:''}${q.k?`[data-k=${stopQ(q.k)}]`:''}:not([data-stop-ok])`;}
window.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act;
  /* Keep going puts the link back itself: a render that would draw the same page leaves the page alone */
  if(a==='stop-keep'){e.stopImmediatePropagation();const q=STOP.ask;STOP.ask=null;const box=el.closest('.stop-ask');if(box&&q&&q.html)box.outerHTML=q.html;else render();
    if(q){const b=document.querySelector(stopSel(q));if(b)try{b.focus({preventScroll:true});}catch(x){}}return;}
  const f=STOP_ACTS[a];if(!f)return;if(el.dataset.stopOk==='1'){STOP.ask=null;return;}
  let lose=null;try{lose=stopLoss(f(el.dataset.id||'',el.dataset.k||'',Date.now()));}catch(x){lose=null;}if(!lose)return;
  e.preventDefault();e.stopImmediatePropagation();STOP.ask={a,id:el.dataset.id||'',k:el.dataset.k||'',lose,t:Date.now()};render();
  const keep=()=>{const b=document.querySelector('.stop-ask [data-act="stop-keep"]');if(b&&document.activeElement!==b)try{b.focus({preventScroll:true});}catch(x){}};keep();setTimeout(keep,0);
},true);
function stopDraw(){
  const q=STOP.ask;if(!q)return;if(Date.now()-q.t>60000){STOP.ask=null;return;}
  const el=document.querySelector(stopSel(q));if(!el)return;q.html=el.outerHTML;
  el.outerHTML=`<span class="stop-ask" role="group" aria-label="Stop this work?"><span class="stop-ask-t">Stop now and lose half the materials (${esc(costText(q.lose))})?${typeof bqStopNote==='function'?esc(bqStopNote(q)):''}</span><button type="button" class="btn danger small-btn" data-act="${esc(q.a)}" data-id="${esc(q.id)}"${q.k?` data-k="${esc(q.k)}"`:''} data-stop-ok="1">Stop work</button><button type="button" class="linkish small" data-act="stop-keep">Keep going</button></span>`;
}
render=(f=>function(){const r=f.apply(this,arguments);try{stopDraw();}catch(e){}return r;})(render);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.wd={wdLive,wdText,dlHexOf,dlShortHTML,stopLoss,STOP,STOP_ACTS,WD_K};}catch(e){}

/* ───────── food, timber and iron sinks (2026-11-22) ─────────
   The owner picked 1, 2, 3, 4, 6, 13 and 14 of twenty ideas for more ways to spend food, timber and iron: field
   rations for an army at war (1), famine relief for the computer nations (2), the Brewery (3) and the Cannery (4,
   CAN_FOOD and its share of economy()), big cities eat (6, CITY_EAT in economy()), railways relaid from roads with
   iron to keep them up (13, MP_RAIL_UP and MP_RAIL_IRON beside MP_TYPES) and statues in the capital (14). A price that
   should weigh on a big nation as much as on a small one is reckoned in days of the nation's own stockpile gain. */

/* when something happens: "at 14:05" today, "on 25 Nov 2026 at 14:05" another day */
const snkAt=t=>fmtDate(t)===fmtDate(Date.now())?'at '+fmtTime(t):'on '+fmtDate(t)+' at '+fmtTime(t);

/* ── the Brewery and the Cannery (ugx: their upgrades do their own thing, written here) ── */
Object.assign(BUILDINGS,{
  brewery:{n:'Brewery',c:'soc',ugx:1,mood:6,d:'Happiness +2 and Tourism +1 when completed, and the city’s mood +6, one more with each upgrade. Uses 3 food a day for the malt, more with each upgrade.',q:'Copper kettles, a cellar of oak barrels, and a head brewer who will not say what goes into the winter ale.',cost:{timber:15,iron:5,goods:10},h:3,once:{happy:2,tour:1},up:{food:3},icon:'brewery'},
  cannery:{n:'Cannery',c:'prod',ugx:1,can:CAN_FOOD,d:`Cans up to ${CAN_FOOD} food a day that nothing else needs into ${fmtAmt(CAN_FOOD*CAN_RATE)} goods (four tins of food to a crate of goods), more with each upgrade, up to double at gold. Your people, growth at its best and the state’s share come first, so it slows and stops by itself when food runs short.`,q:'A conveyor belt, a soldering line, and a cellar of tins that will still be good when your grandchildren open them.',cost:{timber:15,iron:10,goods:5},h:4,icon:'cannery'}
});
{const add=(p,k)=>{const m=MILESTONES.find(m=>m.p===p);if(m)m.b=(m.b||[]).concat(k);};add(7,'brewery');add(8.5,'cannery');}
Object.assign(DC_GLYPH,{
  brewery:{w:4.8,h:4.4,f:(q,x)=>{q.box('face',x,2.9,2.2,{win:1});dcRoof(q,{x,w:2.9,h:2.2,roof:'gable'});q.rect('back',x+3.05,-1.4,1.6,1.4,{ol:1});q.dome('roof',x+3.85,-1.4,0.8,0.9,{ol:1});for(let i=0;i<2;i++)q.ell('sheet',x+3.4+i*0.75,-0.4,0.3,0.36,{ol:1});q.smoke(x+3.85,-2.6);}},
  cannery:{w:4.8,h:4.6,f:(q,x)=>{q.box('face',x,3.3,2.4,{win:1});dcRoof(q,{x,w:3.3,h:2.4,roof:'saw'});q.rect('back',x+2.5,-4.1,0.5,1.7,{ol:1});q.smoke(x+2.75,-4.3);for(let i=0;i<3;i++)q.rect('sheet',x+3.5,-0.55-i*0.6,0.95,0.5,{ol:1});}}
});
/* their icons on the Cities page (every building has one of its own): a tankard with a head of foam, a stacked tin */
Object.assign(BLD_ICO,{
  brewery:'<path d="M5.5 9h10v10.5a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1Z"/><path d="M15.5 11h2a2 2 0 0 1 2 2v2.5a2 2 0 0 1-2 2h-2"/><path d="M5.5 9a2.4 2.4 0 0 1 2.4-3.3 3 3 0 0 1 5.3 0A2.4 2.4 0 0 1 15.5 9"/><path d="M9 12.5v5M12 12.5v5"/>',
  cannery:'<ellipse cx="12" cy="5.5" rx="6" ry="2"/><path d="M6 5.5v13c0 1.1 2.7 2 6 2s6-.9 6-2v-13"/><path d="M7.4 13.5c1.6-2.1 5-2.1 6.6 0-1.6 2.1-5 2.1-6.6 0Z"/><path d="M14 13.5l2.4-1.6v3.2Z"/>'
});
/* the Cannery's reach: CAN_FOOD a day, its upgrades' share on top (CX_LV) and the city's mood, for economy() to fill */
cxCityAgg=(f=>function(a,ct){f.apply(this,arguments);try{if(ct&&Array.isArray(ct.done)&&ct.done.includes('cannery')){const u=ct.ug&&ct.ug.cannery;a.can=(a.can||0)+CAN_FOOD*(u?CX_LV[u]:1)*(ct.mk||1);}}catch(e){}})(cxCityAgg);
bldGain=(f=>function(ct,k,T){const g=f.apply(this,arguments);try{if(!g||g.dorm)return g;
  if(k==='cannery'){const cap=CAN_FOOD*g.lm*g.mk;g.x.push({t:`cans up to ${fmtAmt(cap)} spare food a day into ${fmtAmt(cap*CAN_RATE)} goods`});}
  if(k==='brewery'){const u=ct.done.includes(k)&&ct.ug&&ct.ug[k]||0;g.x.push({t:`the city’s mood +${BUILDINGS.brewery.mood+u}`});}
}catch(e){}return g;})(bldGain);
nbUgLine=(f=>function(k,g,pol){g=clamp(g|0,0,CX_UG_MAX);
  if(k==='brewery')return `the city’s mood +${BUILDINGS.brewery.mood+g}, for ${fmtAmt(BUILDINGS.brewery.up.food*CX_LV[g])} food a day`;
  if(k==='cannery')return `it cans up to ${fmtAmt(CAN_FOOD*CX_LV[g])} spare food a day into ${fmtAmt(CAN_FOOD*CX_LV[g]*CAN_RATE)} goods`;
  return f.apply(this,arguments);})(nbUgLine);

/* ── the stockpile's breakdown: big cities, canneries and railway upkeep each on a line of their own ── */
rbdParts=(f=>function(n,r){
  const P=f.apply(this,arguments);
  try{if(!P)return P;const E=economy(),i=E.byDoc.get(n);if(i===undefined)return P;
    if(r==='food'){
      const ce=E.ceat?E.ceat[i]:0;if(ce>=0.05){const big=cityState(E.T).all.filter(ct=>ct.active&&ct.hi===i&&ct.population>1).length;P.used.push([`Big cities (${fmt0(big)} past a million residents, ${fmtAmt(CITY_EAT)} for every million more)`,-ce]);}
      const cn=E.can?E.can[i]:0;if(cn>=0.05){const t=P.trade.find(x=>/^Imports in trade deals/.test(x[0]));
        if(t){t[1]+=cn;if(Math.abs(t[1])<0.05)P.trade.splice(P.trade.indexOf(t),1);}
        P.used.push([`Canneries (spare food canned into ${fmtAmt(cn*CAN_RATE)} goods)`,-cn]);}
    }
    if(r==='goods'){const cn=E.can?E.can[i]:0;if(cn>=0.05){const g=cn*CAN_RATE,o=P.made.find(x=>x[0]==='Other sources');if(o){o[1]-=g;if(Math.abs(o[1])<0.05)P.made.splice(P.made.indexOf(o),1);}P.made.push([`Canneries (${fmtAmt(cn)} spare food canned)`,g]);}}
    if(r==='iron'){const a=cityState(E.T).agg[i];if(a&&a.railUp>=0.05){const b=P.used.find(x=>x[0]==='Building upkeep');if(b){b[1]+=a.railUp;if(Math.abs(b[1])<0.05)P.used.splice(P.used.indexOf(b),1);}
      P.used.push([`Railway upkeep (${fmt0(a.railHx)} ${a.railHx===1?'hex':'hexes'} of track, ${fmtAmt(MP_RAIL_IRON)} each)`,-a.railUp]);}}
  }catch(e){}
  return P;
})(rbdParts);

/* ── field rations: food for an army at war. n.rat lists when each issue runs out, RAT.max at most; each makes the army
   RAT.k stronger (economy's army factor, so attack, defence and the saved figure all carry it) for RAT.ms ── */
const RAT={k:0.03,max:3,ms:2*DAY,days:2,min:60,fill:0.9};
function ratLive(n,now){return Array.isArray(n&&n.rat)?n.rat.filter(t=>t>now):[];}
function ratSteps(n,now){return n&&!n.npc?Math.min(RAT.max,ratLive(n,now||Date.now()).length):0;}
/* an issue costs RAT.days of what the food stockpile gains, at least RAT.min, and never more than most of what it holds */
function ratPrice(n,now){let g=0;try{g=stockRates(n).food||0;}catch(e){}const cap=Math.max(RAT.min,Math.floor(stockCap(n,now||Date.now())*RAT.fill/10)*10);return clamp(Math.round(RAT.days*g/10)*10,RAT.min,cap);}
economy=(f=>function(){const v=f.apply(this,arguments);if(v&&!v._rat){v._rat=true;try{const now=Date.now();v.T.list.forEach((x,i)=>{const k=ratSteps(x.n,now);if(k&&v.eff[i])v.eff[i].army*=1+RAT.k*k;});}catch(e){}}return v;})(economy);
function ratBuy(){
  const n0=S.nation,now=Date.now();if(!n0||n0.npc||OBS)return;
  if(!enemies().length){toast('Field rations are issued only to an army at war.');return;}
  const live=ratLive(n0,now);if(live.length>=RAT.max){toast(`Your army already carries ${RAT.max} issues of rations, as much as it can.`);return;}
  const p=ratPrice(n0,now),st=stockNow(n0,now);if(st.food+1e-6<p){toast(`An issue of rations costs ${fmt0(p)} food. You have ${fmtStock(st.food)}.`);return;}
  const n=clone(n0);st.food-=p;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;n.rat=live.concat(now+RAT.ms).sort((a,b)=>b-a);
  commit(n);saveSoon();toast(`Rations are issued. Your army is ${Math.round(RAT.k*100*n.rat.length)}% stronger, and the newest issue lasts two days.`);render();
}
function ratCard(now){
  const n=S.nation;if(!n||n.npc||OBS)return '';const war=enemies().length>0,live=ratLive(n,now);if(!war&&!live.length)return '';
  const k=Math.min(RAT.max,live.length),p=ratPrice(n,now),st=stockNow(n,now).food,short=st+1e-6<p;
  return `<section class="dip-sec rat-card" id="rat-card"><h2 class="h2">Field rations</h2><p>An army marches on its stomach. Each issue of rations, ${fmt0(p)} food (two days of what your stockpile gains), makes your army ${Math.round(RAT.k*100)}% stronger, in attack and in defence, for two days. It carries up to ${RAT.max} issues at once.</p>
    <p class="rat-pips"><span class="rat-pipw" role="img" aria-label="${k} of ${RAT.max} issues of rations">${Array.from({length:RAT.max},(_,i)=>`<span class="rat-pip${i<k?' on':''}"></span>`).join('')}</span><b>Army +${Math.round(RAT.k*100*k)}%</b>${live.length?`<span class="hint">The next issue runs out ${esc(snkAt(Math.min(...live)))}.</span>`:''}</p>
    ${war?`<button type="button" class="btn" data-act="rat-buy"${k>=RAT.max||short?' disabled':''}>Issue rations: ${fmt0(p)} food</button>${short&&k<RAT.max?`<p class="hint">You have ${fmtStock(st)} food.</p>`:''}`:'<p class="hint">You are at peace. The rations already issued last their two days, and no more are issued until the next war.</p>'}</section>`;
}
warsSection=(f=>function(){const h=f.apply(this,arguments);let r='';try{r=ratCard(Date.now());}catch(e){}return h+r;})(warsSection);

/* ── famine relief: once a week (FAM.wk, from a moment of the week set by the region) one computer nation of the region
   has a bad harvest, and for FAM.len asks the region's nations for food (one of FAM.need, by the week). Nothing is kept
   centrally: each player nation keeps what it sent in its record, n.fam = {r: region, g: [{w: week, id: the nation
   fed, q: food, t: last gift}], newest first, one entry a famine, FAM.keep at most; s: food sent in all}, and the
   famine's progress is the sum of them (as with the Great Statue). A sender gains goodwill (1 for every FAM.gw food, up
   to FAM.gwMax a famine) and, for FAM.thanks or more, FAM.disc off what that nation asks in trade for FAM.thanksMs
   (famDeal, in npcVerdict and npcWant). The nation that sent the most in a calendar month (UTC) is the region's
   Breadbasket. ── */
const FAM={wk:7*DAY,len:3*DAY,need:[500,750,1000,1250,1500],gw:50,gwMax:8,thanks:100,thanksMs:30*DAY,disc:0.1,keep:12,give:[25,100,250]};
const FAM_QMAX=FAM.need[FAM.need.length-1];
function famAt(now){
  const ids=allNations().filter(x=>x.npc).map(x=>x.id).sort();if(!ids.length)return null;
  const off=hash('fam:'+REG.id)%FAM.wk,w=Math.floor((now-off)/FAM.wk),start=off+w*FAM.wk,h=hash('fam:'+REG.id+':'+w);
  return {w,start,end:start+FAM.len,id:ids[h%ids.length],need:FAM.need[(h>>>8)%FAM.need.length],on:now<start+FAM.len};
}
const famRec=n=>n&&!n.npc&&n.fam&&n.fam.r===REG.id?n.fam:null;
function famTally(F){
  let got=0;const who=[];if(!F)return {got,who,done:false};
  for(const x of allNations()){const f=famRec(x.n);if(!f)continue;
    const q=Math.min(F.need,(f.g||[]).filter(e=>e.w===F.w&&e.id===F.id).reduce((s,e)=>s+e.q,0));
    if(q>0){got+=q;who.push({id:x.id,name:x.n.name,me:!!x.me,q});}}
  who.sort((a,b)=>b.q-a.q||(a.name<b.name?-1:1));
  return {got:Math.min(got,F.need),who,done:got>=F.need-1e-6};
}
/* what a computer nation asks in trade of a nation that fed it lately */
function famDeal(n,id){const f=famRec(n);if(!f)return 1;const now=Date.now();return (f.g||[]).some(e=>e.id===id&&e.q>=FAM.thanks&&now-e.t<FAM.thanksMs)?1-FAM.disc:1;}
const famMonth=t=>new Date(t).toISOString().slice(0,7);
const famMonthName=t=>{try{return new Date(t).toLocaleDateString('en-GB',{month:'long',timeZone:'UTC'});}catch(e){return 'this month';}};
/* the region's Breadbasket: the player nation that sent the most food to famines this month */
function famTop(now){
  const m=famMonth(now);let best=null;
  for(const x of allNations()){const f=famRec(x.n);if(!f)continue;const q=(f.g||[]).filter(e=>famMonth(e.t)===m).reduce((s,e)=>s+e.q,0);
    if(q>0&&(!best||q>best.q||(q===best.q&&x.n.name<best.name)))best={id:x.id,name:x.n.name,me:!!x.me,q};}
  return best;
}
function famGive(amt){
  const n0=S.nation,now=Date.now();if(!n0||n0.npc||OBS)return;const F=famAt(now);
  if(!F||!F.on){toast(`No computer nation in ${REG.the} is short of food now.`);return;}
  const T=famTally(F),left=F.need-T.got,nm=nameOf(F.id);if(left<1){toast(`${nm} has all the food it needs.`);return;}
  const st=stockNow(n0,now),give=Math.floor(Math.min(amt,left,st.food));if(give<1){toast('You have no food to spare.');return;}
  const n=clone(n0),was=famRec(n0),fam=was?{r:REG.id,g:(was.g||[]).map(e=>({...e})),s:num0(was.s)}:{r:REG.id,g:[],s:num0(n0.fam&&n0.fam.s)};
  st.food-=give;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  let e=fam.g.find(e=>e.w===F.w&&e.id===F.id);const before=e?e.q:0;
  if(e){e.q=Math.min(FAM_QMAX,e.q+give);e.t=now;fam.g=[e].concat(fam.g.filter(x=>x!==e));}else{e={w:F.w,id:F.id,q:give,t:now};fam.g.unshift(e);}
  fam.g=fam.g.slice(0,FAM.keep);fam.s=Math.round(fam.s+give);n.fam=fam;
  const gw=Math.min(FAM.gwMax,Math.floor(e.q/FAM.gw))-Math.min(FAM.gwMax,Math.floor(before/FAM.gw));
  if(gw>0){n.gw={...(n.gw||{})};n.gw[F.id]=clamp((n.gw[F.id]||0)+gw,-GW_MAX,GW_MAX);}
  commit(n);saveSoon();const done=famTally(F).done;
  toast(`${n.name} sent ${fmt0(give)} food to ${nm}.${gw>0?` Its goodwill towards you rises by ${gw}.`:''}${e.q>=FAM.thanks&&before<FAM.thanks?` For 30 days it asks ${Math.round(FAM.disc*100)}% less in trade deals.`:''}${done?' That is all the food it needed: the famine is over.':''}`);
  render();
}
function famCard(now,where){
  let F;try{F=famAt(now);}catch(e){return '';}if(!F)return '';
  const T=famTally(F),nm=nameOf(F.id),live=F.on&&!T.done,cls=where==='rgn'?'rgn-card fam-card':'section fam-card';
  if(where!=='rgn'&&!live)return '';
  const pct=Math.round(T.got/F.need*100),mine=T.who.find(w=>w.me),top=famTop(now),left=Math.max(0,F.need-T.got);
  const can=!!S.nation&&!S.nation.npc&&!OBS,st=can?stockNow(S.nation,now).food:0;
  const by=T.who.length?` by ${T.who.length===1?'one nation':T.who.length+' nations'}`:'';
  let body;
  if(live)body=`<p>${esc(nm)}’s harvest has failed, and it asks the nations of ${esc(REG.the)} for ${fmt0(F.need)} food. The appeal closes ${esc(snkAt(F.end))}. Every ${FAM.gw} food you send raises its goodwill towards you by one; send ${FAM.thanks} or more and it asks ${Math.round(FAM.disc*100)}% less in trade deals for 30 days.</p>
    <div class="rgn-bar" role="progressbar" aria-label="Food sent to ${esc(nm)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
    <p class="hint">${fmt0(T.got)} of ${fmt0(F.need)} food sent${by}${mine?`, ${fmt0(mine.q)} of it by you`:''}.</p>
    ${can?`<div class="row fam-give">${FAM.give.filter(q=>q<left).map(q=>`<button type="button" class="btn ghost small-btn" data-act="fam-give" data-q="${q}"${st+1e-6<q?' disabled':''}>Send ${q}</button>`).join('')}<button type="button" class="btn small-btn" data-act="fam-give" data-q="${Math.ceil(left)}"${st<1?' disabled':''}>Send ${st+1e-6>=left?`all ${fmt0(Math.ceil(left))} it needs`:fmt0(Math.floor(st))}</button></div><p class="hint">You have ${fmtStock(st)} food in your stockpile.</p>`:''}`;
  else body=`<p>${T.done?`${esc(nm)} had all the ${fmt0(F.need)} food it asked for${by}${mine?`, ${fmt0(mine.q)} of it from you`:''}.`:F.on?'':T.got?`${esc(nm)}’s famine is over. It was sent ${fmt0(T.got)} of the ${fmt0(F.need)} food it asked for${by}.`:`${esc(nm)}’s famine is over. Nobody sent it food.`} The next harvest reports come in ${esc(fmtDate(F.start+FAM.wk))}.</p>`;
  return `<section class="${cls}" aria-labelledby="fam-h-${where}"><p class="eyebrow">Famine relief</p><h2 class="h3" id="fam-h-${where}">${live?`A bad harvest in ${esc(nm)}`:`Harvests in ${esc(REG.the)}`}</h2>${body}
    ${top?`<p class="hint fam-top">Breadbasket of ${esc(REG.the)} for ${esc(famMonthName(now))}: ${nationLink(top.id,top.name,top.me)}, with ${fmt0(top.q)} food sent.</p>`:''}</section>`;
}
dpGifts=(f=>function(now){let c='';try{c=famCard(now||Date.now(),'dp');}catch(e){}return c+f.apply(this,arguments);})(dpGifts);
NOTIF_SOURCES.push((n,now)=>{try{if(!n||n.npc)return [];const F=famAt(now);if(!F||!F.on||F.start<(n.founded||0))return [];
  return [{t:F.start,k:'famine',kl:'Famine',txt:`A bad harvest in ${nameOf(F.id)}: it asks ${REG.the} for ${fmt0(F.need)} food before ${fmtDate(F.end)}. Send what you can spare from the Region page.`,go:'region'}];}catch(e){return [];}});
HAP_SOURCES.push((x,now)=>{const f=x&&famRec(x.n);if(!f)return [];const nm=nationLink(x.id,x.n.name,x.me);
  return (f.g||[]).filter(e=>e.t<=now).map(e=>({t:e.t,txt:`${nm} sent ${fmt0(e.q)} food to famine-struck ${esc(nameOf(e.id))}.`}));});
function famBadge(x,now){try{const t=famTop(now);if(!t||t.id!==x.id)return '';return `<section class="section fam-badge"><p><span class="chip fam-chip">Breadbasket of ${esc(REG.the)}</span> ${esc(x.n.name)} has sent more food to famine-struck nations than anyone else this month: ${fmt0(t.q)}.</p></section>`;}catch(e){return '';}}

/* ── statues in the capital: n.sta = [{k: subject, f: finish, t: commissioned, d: unveiled, l: the leader's name when
   it was cast}], STA_MAX at most, one being cast at a time. For show only. Each costs STA_STEP more than the last for
   every statue standing, and takes longer to cast. ── */
const STA_SUB={
  founder:{n:'The Founder',nm:s=>`${s.l||'The leader'}, the Founder`},
  rider:{n:'On horseback',nm:s=>`${s.l||'The leader'} on horseback`},
  lion:{n:'The Lion',nm:(s,n)=>`The Lion of ${n.capital||'the capital'}`},
  torch:{n:'The Torch-Bearer',nm:(s,n)=>`The Torch of ${n.name}`},
  scholar:{n:'The Scholar',nm:()=>'The Scholar'},
  soldier:{n:'The Unknown Soldier',nm:()=>'The Unknown Soldier'},
  farmer:{n:'The Harvester',nm:()=>'The Harvester'},
  eagle:{n:'The Eagle',nm:(s,n)=>`The ${cap1(n.demonym||'national')} Eagle`}
};
const STA_FIN={
  iron:{n:'Cast iron',c:'#565B62',l:'#9AA1A9',d:'#24272B',s:'#16181B',cost:{iron:60,timber:40},h:6},
  bronze:{n:'Bronze',c:'#9B6233',l:'#E0A766',d:'#4A2A12',s:'#2B1708',cost:{iron:90,timber:50,goods:20},h:8},
  verdigris:{n:'Weathered bronze',c:'#5C9A84',l:'#A9DCC8',d:'#2A5A4B',s:'#183A30',cost:{iron:90,timber:50,goods:35},h:10},
  gilded:{n:'Gilded',c:'#D3A532',l:'#FFF1A6',d:'#83600E',s:'#4F3906',cost:{iron:120,timber:60,goods:80},h:12}
};
const STA_MAX=8,STA_STEP=0.5,STA_HSTEP=0.25;
const staClean=v=>typeof v==='string'?v.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,40):'';
function staList(n){return Array.isArray(n&&n.sta)?n.sta.filter(s=>s&&Object.hasOwn(STA_SUB,s.k)&&Object.hasOwn(STA_FIN,s.f)).slice(0,STA_MAX):[];}
function staCost(cnt,f){const m=1+STA_STEP*cnt,F=STA_FIN[f]||STA_FIN.bronze;return Object.fromEntries(Object.entries(F.cost).map(([r,v])=>[r,Math.ceil(v*m/5)*5]));}
const staHours=(cnt,f)=>Math.round((STA_FIN[f]||STA_FIN.bronze).h*(1+STA_HSTEP*cnt)*10)/10;
const staName=(s,n)=>STA_SUB[s.k].nm(s,n||{});
/* the drawings (2026-11-22, second pass): each part shaded by its own gradient, lit from the upper left, with fold and
   highlight lines, on a moulded stone plinth whose plaque is cast in the statue's own metal. viewBox 0 0 100 146; the
   plinth's top is at y 100. */
let STA_UID=0;
const staFold=(F,d,w,o)=>`<path d="${d}" fill="none" stroke="${F.s}" stroke-opacity="${o||0.5}" stroke-width="${w||0.8}" stroke-linecap="round" stroke-linejoin="round"/>`;
const staShine=(d,w)=>`<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="${w||1}" stroke-linecap="round"/>`;
/* a ring of tufts (a lion's mane): quadratic curls between an inner and an outer radius */
function staMane(cx,cy,r1,r2,k,tilt){
  const P=(a,r)=>`${(cx+r*Math.cos(a)).toFixed(1)} ${(cy+r*Math.sin(a)).toFixed(1)}`;let d='';
  for(let i=0;i<k;i++){const a0=tilt+Math.PI*2*i/k,a1=tilt+Math.PI*2*(i+1)/k,am=(a0+a1)/2;d+=(i?'':'M'+P(a0,r1))+`Q${P(am-0.12,r2*1.04)} ${P(am+0.18,r2)}Q${P(a1,r2*0.86)} ${P(a1,r1)}`;}
  return d+'Z';
}
const STA_DRAW={
  founder:F=>`<path d="M43.6 87 L49 87 L48.6 97.6 L43.2 97.6Z"/><path d="M51 87 L56.4 87 L56.8 97.6 L51.4 97.6Z"/>
    <path d="M41.6 100 C41.6 97.8 42.8 96.8 45 96.8 L48.9 97 L48.9 100Z"/><path d="M51.1 97 L55 96.8 C57.2 96.8 58.4 97.8 58.4 100Z"/>
    <path d="M41.8 41.4 L39.4 44.6 L37 62 L41 63 L43.6 47.4Z"/>
    <path d="M41.4 41.6 C44 39 56 39 58.6 41.6 L60.6 54 C61.2 63 60.6 70 62 78 L65.2 91.4 C59.4 94 40.6 94 34.8 91.4 L38 78 C39.4 70 38.8 63 39.4 54Z"/>
    ${staFold(F,'M46.8 40.4 L50 51 L53.2 40.4')}${staFold(F,'M50 51 L50 92.6')}${staFold(F,'M39.8 69 C45 71 55 71 60.2 69',1.1)}${staFold(F,'M45 74 C44 81 42 87 40.6 92.4')}${staFold(F,'M55.2 74 C56.4 81 58 87 59.4 92.4')}
    ${staShine('M40.6 55 C40.2 64 40.8 71 39 79.6')}${staShine('M43 42.6 C45.4 41.2 48 40.8 50 40.8',0.8)}
    <rect x="35" y="58.4" width="4.8" height="14.4" rx="1.8" transform="rotate(8 37.4 65.6)"/>${staFold(F,'M35.6 61.2 L40 61.8',0.7)}${staFold(F,'M34.8 69.6 L39.2 70.2',0.7)}
    <path d="M55.6 41.2 L60.8 44.6 L66.8 33.8 L62.4 31.2Z"/><path d="M62.4 32.6 L66.6 34.2 L69 20.8 L64.8 20.2Z"/>
    <path d="M64.6 21.2 C63.8 17.8 65 15 67 14.8 C69.2 14.6 70.4 16.8 69.8 19.6 L68.9 21.4Z"/>${staShine('M57.6 41 L62.8 32.4 L65.6 21.8',0.8)}
    <path d="M47.6 35.6 L52.4 35.6 L52.8 39.8 L47.2 39.8Z"/><circle cx="50" cy="31" r="5.6"/>
    <path d="M44.6 30.2 C44 25.4 47 23.8 50 23.8 C53.6 23.8 56.2 25.8 55.6 30.6 C55 29 54.4 28 53.4 27.6 C51.6 28.6 48.6 28.8 46.4 28 C45.6 28.6 45 29.2 44.6 30.2Z"/>${staShine('M46.2 33.6 C45.8 31.6 46.2 30 47 29',0.7)}`,
  rider:F=>{const hoof=d=>`<path d="${d}" fill="${F.s}" fill-opacity=".38" stroke="none"/>`;return `<path d="M27 67.4 C19.4 70.4 18.4 81 21.4 91 C22.2 93.2 24.6 92.6 24.4 90.4 C23.4 82 24.8 75.6 30 71.6Z"/>
    <path d="M36.4 77 L41.4 78 L41 86 L42.2 89 L43.8 98.6 L39.8 98.8 L38.6 90 L38.2 86Z"/><path d="M60.4 75.6 L65 76.4 L65.2 86 L64.4 88.6 L66 98.8 L62.2 98.8 L61.2 88.6 L61.4 86Z"/>
    <path d="M28.6 72.6 C29.6 78 31.6 80.6 34.2 82.4 L33.8 89 L31 98.8 L35 99 L37.4 89.4 L39 80Z"/>
    <path d="M65.6 74 L70.6 74.4 L76.4 80.6 L75 87.6 L72.2 87.8 L72.8 84.4 L71.2 81.2 L67 79.4Z"/>
    ${hoof('M40 97 L43.6 96.8 L43.8 98.6 L39.8 98.8Z')}${hoof('M62.2 97 L65.8 97 L66 98.8 L62.2 98.8Z')}${hoof('M31.4 97.2 L35.4 97.4 L35 99 L31 98.8Z')}${hoof('M72.4 85.8 L75.3 86.2 L75 87.6 L72.2 87.8Z')}
    <path d="M28 70 C27.4 62.6 33 59.6 41 59.6 L62 59 C67.6 58.8 72 61 73 66.5 C74 72 71.6 77.6 64.6 78.8 C56 80 44 80 36 79.2 C30.6 78.6 28.2 75.4 28 70Z"/>
    <path d="M64 61.6 C66 54 70.4 48 75.6 44.4 L80.8 43.2 C82.2 46.6 81.2 50.4 79 53.4 C76.4 57.4 74.8 62.6 73.6 68Z"/>
    <path d="M74.6 44 C76.6 41 79.6 39.6 82 40 L88.6 46.4 C90 48.2 89.2 50.6 86.8 50.8 L82.4 50.6 C80.6 50.4 79.4 49 79.6 47.2Z"/><path d="M77.2 41.6 L78.2 36.6 L80.4 40.6Z"/><circle cx="82.4" cy="44" r=".7" fill="${F.s}"/>
    ${staFold(F,'M74.8 44.2 C70.4 47.4 66.8 53 64.8 60.4',2.6,0.55)}${staFold(F,'M36.6 66 C34 70 34.4 75 37 78')}${staFold(F,'M64.4 64 C66.6 68 66.6 73 64.6 77')}
    <path d="M43.6 60.6 L60.2 60 L61 70.4 C55 72 49 72 43.2 70.8Z" fill="${F.s}" fill-opacity=".22" stroke="none"/>
    ${staShine('M33.6 62 C42 60.6 54 60.2 62 60')}${staShine('M66.6 57 C68.6 52 72 48 76 45.6',0.8)}
    <path d="M47.4 44 C48.6 41.6 55 41.6 56.4 44 L57.8 57 C58 61 55.6 62.4 52 62.4 C48.6 62.4 46.4 61 46.4 57.4Z"/>
    <path d="M47 58 L56.8 59 C58 62.4 59.6 66 61.4 69.6 L60.4 77.4 L56.6 77.2 L57.4 70.6 C55 67.6 51 64 47 62Z"/>
    <path d="M48.8 45 L45.6 45.6 L41.6 34 L44.4 33Z"/><path d="M42.2 33.4 L44.4 32.8 C42.6 25.2 39.6 18.6 35.2 13 C37.4 19.4 39.8 26.4 42.2 33.4Z"/><path d="M39.4 33.4 L46.8 30.8 L47.4 32.2 L40 34.8Z"/>
    <path d="M54.6 45 L57.4 44.6 L64.6 52 L62.8 54.2Z"/>${staFold(F,'M63.6 53 C70 52 78 50.6 85.6 49.6',0.6,0.8)}
    <circle cx="52" cy="37.6" r="4.4"/><path d="M44.8 35.4 C46.2 30.4 57.8 30.4 59.2 35.4 L55.8 34.6 C53.8 33.8 50.2 33.8 48.2 34.6Z"/>${staShine('M48.6 46 C48 50 47.8 54 48 58',0.8)}`;},
  lion:F=>`<path d="M24 96 C15 96.6 12.4 90.4 15.6 85 C16.6 83.4 18.8 84.4 18 86.2 C16 90 18 93.2 23.6 93Z"/><ellipse cx="15.8" cy="84" rx="2.6" ry="3.4" transform="rotate(-20 15.8 84)"/>
    <path d="M21.6 99.6 C18.4 92 20 84 27 80.4 C33 77.4 42 77 52 76.2 L63 75.6 C68.4 77.6 70.6 83 68.6 89 L66.6 99.6Z"/>
    ${staFold(F,'M24.6 95 C24.2 86.6 30 81.4 38.4 80.8')}${staFold(F,'M38 99 C38.4 94 40.6 91 44 89.6')}${staShine('M28.4 82 C32.6 79.4 40.4 78.4 50 77.8')}
    <path d="M61 92.6 C67 92.6 72.4 93.4 77.2 94.6 C80.6 94.4 83 96 83 98 C83 99.2 82.2 99.6 80.6 99.6 L60 99.6Z"/>
    <path d="M57 84.6 C59.6 82.6 63.4 82.8 66 84.6 C70.8 86.2 75.4 87.8 79.8 89.8 C84.2 89.6 87.8 91.8 87.8 95.4 C87.8 98.4 86 99.6 83.6 99.6 L58.4 99.6 C55.4 95 55.2 88.6 57 84.6Z"/>
    ${staFold(F,'M84.6 91.4 C85.8 92.4 86.2 93.8 86 95.4')}${staFold(F,'M82 90.6 C83 91.8 83.4 93.4 83.2 95')}${staFold(F,'M79.6 94.2 C80.6 95.2 81 96.4 80.8 97.8')}${staFold(F,'M62.4 89.4 C66.6 90.4 71.4 92 76.4 94.2',0.7,0.4)}${staFold(F,'M59.6 86.6 C61 89 61.6 92 61.2 95',0.7,0.45)}
    ${staShine('M59 86 C66 86.6 72 88 77.6 90.2',0.8)}
    <path d="${staMane(68.6,68.6,10.6,15.2,13,-1.2)}"/>${staFold(F,'M60.4 60 C62.6 63.6 63 68 62 72.6')}${staFold(F,'M58.6 70 C60.6 74.6 63 77.8 66 80')}${staFold(F,'M66.6 55.6 C64.6 58 63.6 61 63.8 64')}
    <circle cx="67.4" cy="59.6" r="2.4"/>
    <path d="M66.4 63 C69.8 60.4 76 60.8 78.6 64.4 L83 69 C84.4 70.8 83.6 73.6 81.4 74.2 L77 75.6 C73.6 76.6 69 76 67 73.6 C64.4 70.8 64.2 65.4 66.4 63Z"/>
    <ellipse cx="82" cy="70" rx="1.5" ry="1.1" fill="${F.s}"/>${staFold(F,'M73.4 66.2 L76.6 66.6',1,0.8)}${staFold(F,'M80.6 73 C79 74.4 77.2 74.6 75.6 73.8')}${staFold(F,'M77.8 64.6 C79.8 66 80.6 67.6 81 69')}
    ${staShine('M68 64 C70.6 62.2 74.4 62 77 63.6',0.8)}`,
  torch:F=>`<path d="M43.4 41.4 L40.4 44 L39 58 L42.6 59Z"/>
    <path d="M43 40.6 C45.4 38.4 54.6 38.4 57 40.6 L59.4 55 C61 68 62.6 82 65.4 99.6 L34.6 99.6 C37.4 82 39 68 40.6 55Z"/>
    <path d="M43.2 41.2 L46.8 40 L60.6 62.4 L58.6 66.4Z" fill="#fff" fill-opacity=".14" stroke-width=".6"/>
    ${staFold(F,'M48 60 C47 73 45.6 86 44 99')}${staFold(F,'M53.4 62 C54 75 55.2 88 56.8 99')}${staFold(F,'M44 67 C42.6 79 40.6 90 38.6 99')}${staFold(F,'M57.6 70 C58.8 82 60.4 92 61.8 99')}
    ${staShine('M41.6 58 C40.6 70 39.2 82 37.4 95')}
    <path d="M36.2 52 L45.6 50.8 L46.8 63.8 L37.4 65Z"/>${staFold(F,'M38.6 55.6 L44.4 54.8')}${staFold(F,'M38.8 58.6 L44.6 57.8')}${staFold(F,'M39 61.6 L44.8 60.8')}
    <path d="M53.8 41.4 L57.6 40.4 L59.2 17.6 L55.6 17.4Z"/><path d="M55 18.8 C54.4 15.8 55.6 14 57.4 14 C59.4 14 60.2 15.8 59.8 18.8Z"/>
    <path d="M55.6 14.6 L59.4 14.6 L60.4 9.2 L54.6 9.2Z"/><path d="M53.4 9.6 L61.6 9.6 L60.8 7.4 L54.2 7.4Z"/>
    <path d="M57.4 0.6 C60.8 3.2 62.8 5 61.8 7.4 L53.2 7.4 C52.4 5.4 53.8 4.2 54.8 2.4 C55.2 3.8 55.8 4.6 56.6 4.8 C56.6 3.2 56.8 1.8 57.4 0.6Z"/>${staShine('M56 6 C55.6 4.8 56 3.6 56.8 2.8',0.6)}
    ${staShine('M55.4 38.6 L56.8 19.4',0.7)}
    <path d="M47.8 36 L52.2 36 L52.6 40 L47.4 40Z"/><circle cx="50" cy="31.4" r="5.4"/>
    <path d="M44.6 30.8 C44.2 25.6 47.4 24 50.2 24 C53.8 24 56 26 55.6 30.6 C54 28.4 52 27.6 50 27.6 C47.8 27.6 45.8 28.6 44.6 30.8Z"/><circle cx="50.4" cy="23.2" r="2.4"/>
    ${staFold(F,'M45 29.2 C48 27.6 52.2 27.6 55.4 29.2',0.9,0.65)}${staShine('M46.4 33.8 C45.8 31.8 46.2 30.2 47 29.2',0.7)}`,
  scholar:F=>`<path d="M30.6 52 C30.6 50.4 34.8 50.4 34.8 52 L35.4 79 L31 79Z"/><path d="M31 81.6 L34.8 81.6 L34.6 99.6 L31 99.6Z"/><path d="M55.6 81.6 L59.4 81.6 L59 99.6 L55.8 99.6Z"/>
    <path d="M29.4 78 L61 78 L61 81.8 L29.4 81.8Z"/>${staFold(F,'M34.6 90 L55.8 90',1.2,0.45)}${staShine('M30.4 79 L60 79',0.7)}${staShine('M31.8 53 L32.4 77',0.7)}
    <path d="M63.6 77 L72 77.6 L73.4 96.4 L64.6 96.4Z"/><path d="M63.6 96.4 L72.6 96.4 C76 96.6 77.6 97.8 77.6 99.6 L63.6 99.6Z"/>
    <path d="M40.2 47 C41.6 44.2 50.4 44 52.4 46.6 L55.4 60 C56.8 68 56 74 52.4 78 L38 78 C36.6 72 37 60 40.2 47Z"/>
    <path d="M41 70 L68.4 71 C71.2 71.2 72.6 73.8 71.8 77 L71 80 L42 80 C39.6 80 38.6 76 39.4 73Z"/>
    ${staFold(F,'M48 72.4 C55 74 63 74.4 70.6 74.8')}${staFold(F,'M45 49 C44 58 43.6 66 44.2 72')}${staFold(F,'M66 80 C67 86 67.6 91 68.4 96.2')}
    ${staShine('M41.2 50 C39.6 60 39.2 68 39.4 76')}${staShine('M45 71.8 C53 72.6 61 73 68 73.2',0.7)}
    <path d="M45.4 47.6 L50.4 46.8 L52.8 61 L48.8 62.6Z"/>
    <path d="M52.6 56.4 L60.6 52.6 L61 62.6 L53 66Z"/><path d="M60.6 52.6 L68 55.2 L67.6 65.4 L61 62.6Z"/>
    <path d="M53.6 57 L60.2 53.8 L60.4 61.8 L54 64.8Z M61.2 53.8 L67 56 L66.6 64.4 L61.4 62.2Z" fill="#fff" fill-opacity=".24" stroke="none"/>${staFold(F,'M60.6 52.6 L61 62.6',0.7,0.8)}${staFold(F,'M55 59 L59.2 57',0.5)}${staFold(F,'M55.2 61.4 L59.4 59.4',0.5)}${staFold(F,'M62.2 57 L66.2 58.4',0.5)}${staFold(F,'M62.2 59.4 L66.2 60.8',0.5)}
    <path d="M49 59.8 L52.6 58.4 L56.6 61.6 L54.2 64.4Z"/>
    <path d="M47.8 36.2 L52.2 36.2 L52.4 40 L47.6 40Z"/><circle cx="51" cy="38.2" r="5.2"/><path d="M52.4 41.2 C54 44.8 56.6 45.4 57.6 43.8 C57.2 41.8 56.6 40.2 56.4 38.6Z"/>
    <path d="M45.8 38 C45.4 33 48 32.4 51 32.8 C53 33 54.6 34 55.4 36 C53.4 35.2 51 35 49 35.6 C47.4 36 46.4 36.8 45.8 38Z"/>${staShine('M47 40.6 C46.4 39 46.6 37.4 47.4 36.4',0.7)}`,
  soldier:F=>`<path d="M63.4 10 L65.2 10 L65.2 100 L63.4 100Z"/><path d="M62.6 10.4 L64.3 5.4 L66 10.4Z"/>
    <path d="M65.2 12 C71 9.6 76 14 82 11.6 C84.4 10.6 86 10.8 87 11.4 L87 30 C84 28.4 81 29 78 30.4 C73.4 32.4 69.6 29.6 65.2 31.6Z"/>
    ${staFold(F,'M71 12 C72 18 71.4 24 71.8 31.2')}${staFold(F,'M78 12.6 C79 18 78.6 24 78.6 30.4')}${staShine('M66.6 13.6 C70 12.4 73 14 76 14.2',0.7)}
    <path d="M43.4 42 L40.4 44.4 L38.6 64 L42 64.6Z"/><ellipse cx="40.2" cy="65.2" rx="2" ry="2.4"/>
    <path d="M43.6 87 L49 87 L48.6 97.6 L43.4 97.6Z"/><path d="M51.4 87 L56.8 87 L57 97.6 L51.8 97.6Z"/>
    ${staFold(F,'M43.6 90 L48.8 89')}${staFold(F,'M43.5 93 L48.7 92')}${staFold(F,'M51.6 90 L56.8 89')}${staFold(F,'M51.7 93 L56.9 92')}
    <path d="M42 100 C42 98 43 97.2 45 97.2 L48.8 97.4 L48.8 100Z"/><path d="M51.6 97.4 L55.2 97.2 C57.2 97.2 58.2 98 58.2 100Z"/>
    <path d="M42 41.6 C44.6 39.4 55.6 39.4 58.2 41.6 L60 55 C60.4 64 61 74 63 88.6 C58 90.6 42.4 90.6 37.4 88.6 C39.4 74 40 64 40.4 55Z"/>
    ${staFold(F,'M40.6 62 C46 63.6 54.4 63.6 59.8 62',1.4,0.6)}<rect x="48.2" y="61.4" width="3.6" height="3" rx=".6"/>
    ${staFold(F,'M50 41 L50 61')}${staFold(F,'M50 65 L50 89.4')}${staFold(F,'M44.6 67 C43.6 75 42.2 82 40.6 88.6')}${staFold(F,'M55.4 67 C56.6 75 58 82 59.6 88.6')}
    <circle cx="48" cy="46" r=".8" fill="${F.s}"/><circle cx="48" cy="51" r=".8" fill="${F.s}"/><circle cx="48" cy="56" r=".8" fill="${F.s}"/>
    ${staShine('M41 56 C40.6 66 40 76 38.6 86')}
    <path d="M56.2 42 L59.8 42.6 L64.8 50 L62.2 53Z"/><ellipse cx="64" cy="51.6" rx="2.2" ry="2.6"/>
    <path d="M47.8 36.4 L52.6 36.4 L52.8 40.2 L47.6 40.2Z"/><circle cx="50.2" cy="33.2" r="4.9"/>
    <path d="M43.4 30.6 C43.6 24.6 47 22.4 50.4 22.4 C54 22.4 57.2 24.8 57.4 30.6 L60 31.6 C56 33 44.6 33 40.8 31.6Z"/>${staShine('M45 29.4 C45.6 26 47.6 24.4 50.2 24.2',0.8)}`,
  farmer:F=>{
    let sh='';for(let i=0;i<7;i++){const x=60.6+i*2.3,y=20.4+Math.abs(i-3)*1.6,a=(i-3)*7;sh+=`<path d="M65.4 46 L${(x+0.2).toFixed(1)} ${(y+5).toFixed(1)}" fill="none" stroke-width="1"/><ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="1.5" ry="4" transform="rotate(${a} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;}
    return `<path d="M43.4 41.4 L40.4 44 L37.6 62 L41.2 62.8Z"/>
    <path d="M37.4 64.6 L40.4 64 L38.8 55.4 L36.2 56Z"/>
    <path d="M38.6 56.4 C40.6 48.4 36.4 42 30 42.4 C26.4 42.8 24 46 24.8 49.8 C26.2 47 28.4 45.4 31 45.6 C35.2 46 37.2 50.6 36 56.6Z"/>${staShine('M37 52 C37.6 47.6 34.6 44 30.6 43.8',0.6)}
    <ellipse cx="39.2" cy="63.4" rx="2" ry="2.3"/>
    <path d="M43 40.6 C45.4 38.6 54.2 38.6 56.6 40.6 L58.2 56 L41.4 56Z"/>
    <path d="M41.6 55 L58 55 C59.8 70 62.6 86 65.8 99.6 L33.6 99.6 C36.8 86 39.6 70 41.6 55Z"/>
    <path d="M44.4 57 L55.2 57 L57.4 90.6 L42.2 90.6Z" fill="#fff" fill-opacity=".13" stroke-width=".6"/>
    ${staFold(F,'M41.6 56 C46 57.4 53.6 57.4 58 56',1.3,0.6)}${staFold(F,'M38.8 72 C37.6 82 36 91 34.6 99')}${staFold(F,'M61 74 C62.2 84 63.6 92 64.8 99')}${staFold(F,'M49.8 61 C49.6 72 49.6 82 49.6 90.4')}
    ${staShine('M41.2 60 C40 72 38.4 84 36.2 95')}
    <path d="M57 74 L61.2 74.6 L68.4 45.4 L64.2 44.4Z"/>${sh}
    ${staFold(F,'M62.8 51 L66.6 52',1.4,0.65)}${staFold(F,'M60.4 62 L62.8 51.6')}${staFold(F,'M62.6 64 L64.6 52.4')}
    <path d="M54.6 41.4 L58.4 41.6 L62.4 52 L58.6 54Z"/><path d="M58 51 L61.6 54.6 L66.2 46.2 L62.8 44.2Z"/>
    <path d="M47.6 35.8 L52 35.8 L52.4 39.8 L47.2 39.8Z"/><circle cx="49.6" cy="31.4" r="5.2"/>
    <path d="M43.8 31.8 C43.4 25.4 47 23.6 50 23.6 C53.4 23.6 56.4 25.6 56 32 C55 28.6 52.6 27.4 50 27.4 C47.4 27.4 44.8 28.8 43.8 31.8Z"/><path d="M44.2 30.4 C42 31.6 40.6 33.6 40.4 36 L43 34.4Z"/>
    ${staShine('M45.8 33.8 C45.4 31.8 45.8 30.2 46.6 29.2',0.7)}`;},
  eagle:F=>{
    const fe=(x,y,ang,len,w)=>{const r=ang*Math.PI/180,cx=x+Math.cos(r)*len/2,cy=y+Math.sin(r)*len/2;return `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(len/2).toFixed(1)}" ry="${w}" transform="rotate(${ang} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`;};
    const wing=s=>{const X=x=>s>0?x:100-x,A=a=>s>0?a:180-a;let o='';
      for(const [a,l] of [[-128,15],[-142,16],[-156,15.4],[-170,14],[176,12.4]])o+=fe(X(31),27,A(a),l,1.9);
      for(const [x,y,l,a] of [[28.4,35.4,9.4,128],[31.6,37.8,9.2,122],[34.8,40.2,8.8,116],[38,42.4,8.2,110],[41.2,44.6,7.6,104],[44.2,46.8,6.6,98]])o+=fe(X(x),y,A(a),l,2.4);
      o+=`<path d="M${X(47.6)} 43 C${X(42)} 38.6 ${X(36)} 32 ${X(31.6)} 25.4 C${X(29.6)} 28.6 ${X(28)} 32 ${X(27.2)} 35.6 C${X(32)} 39.4 ${X(38)} 43.4 ${X(43)} 46.6 C${X(44.6)} 47.6 ${X(46)} 48.6 ${X(47.2)} 49.6Z"/>`;
      o+=staFold(F,`M${X(45.4)} 44.4 C${X(40.4)} 41 ${X(35)} 36.4 ${X(31)} 31`)+staFold(F,`M${X(44.6)} 47 C${X(40)} 44.6 ${X(35)} 41 ${X(30.4)} 36.6`);
      return o;};
    return `<path d="M40 99.6 L60 99.6 L58.6 95.6 L41.4 95.6Z"/><path d="M43 95.6 L57 95.6 L56 74 L44 74Z"/>
    ${staFold(F,'M47 76 L47.2 94')}${staFold(F,'M50 76 L50 94')}${staFold(F,'M53 76 L52.8 94')}${staShine('M44.8 76 L45.4 94',0.8)}
    <path d="M40.6 74 L59.4 74 L58 70.4 L42 70.4Z"/>
    <circle cx="50" cy="61.6" r="9"/><ellipse cx="50" cy="61.6" rx="4.2" ry="9" fill="none" stroke-opacity=".6" stroke-width=".7"/>${staFold(F,'M41 61.6 L59 61.6',0.7)}${staFold(F,'M42.4 57 C47 58.4 53 58.4 57.6 57',0.6)}${staFold(F,'M42.4 66.2 C47 64.8 53 64.8 57.6 66.2',0.6)}
    ${staShine('M44.6 56.4 C46 54.4 48 53.6 50 53.4',0.9)}
    ${wing(1)}${wing(-1)}${staShine('M45 42 C40 38.4 35.4 33.4 32 28',0.8)}
    <path d="M46 53.6 C45 47 47 40.6 50 37.4 C53 40.6 55 47 54 53.6 C52.6 55.2 47.4 55.2 46 53.6Z"/>
    <path d="M45.6 52.4 L44.2 55.4 L46.4 54.8Z"/><path d="M54.4 52.4 L55.8 55.4 L53.6 54.8Z"/>
    <path d="M48 38.8 C48 34.2 50.4 31.8 53 32 C55.4 32.2 56.6 34.2 56.4 35.8 L59.8 37.2 C58.8 38.8 56.8 39 55.2 38.4 C53.8 39.6 52 40.8 50 40.6Z"/><circle cx="53.4" cy="34.8" r=".7" fill="${F.s}"/>
    ${staFold(F,'M48 44 C49.4 46 50.6 46 52 44')}${staFold(F,'M47.6 48 C49.2 50 50.8 50 52.4 48')}`;}
};
function staSVG(k,f,label){
  const F=STA_FIN[f]||STA_FIN.bronze,u='sta'+(++STA_UID),m=`url(#${u}m)`,st=`url(#${u}s)`;
  return `<svg class="sta-svg" viewBox="0 0 100 146" role="img" aria-label="${esc(label)}"><defs>
    <linearGradient id="${u}m" x1="0" y1="0" x2="1" y2=".3"><stop offset="0" stop-color="${F.l}"/><stop offset=".42" stop-color="${F.c}"/><stop offset="1" stop-color="${F.d}"/></linearGradient>
    <linearGradient id="${u}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E9E3D7"/><stop offset=".55" stop-color="#CEC6B6"/><stop offset="1" stop-color="#A39A8A"/></linearGradient></defs>
    <ellipse cx="50" cy="144.6" rx="44" ry="2.4" fill="#000" fill-opacity=".14"/>
    <g stroke="#776F61" stroke-width=".8" stroke-linejoin="round" fill="${st}">
      <path d="M13 138.6 L87 138.6 L87 144 L13 144Z"/><path d="M18 133.4 L82 133.4 L82 138.6 L18 138.6Z"/><path d="M24.4 130 L75.6 130 L78.4 133.4 L21.6 133.4Z"/>
      <path d="M25 108 L75 108 L75 130 L25 130Z"/><path d="M22 105 L78 105 L75.4 108 L24.6 108Z"/><path d="M19.4 102 L80.6 102 L80.6 105 L19.4 105Z"/>
      <path d="M21 100 L79 100 L80.6 102 L19.4 102Z" fill="#EFE9DF"/></g>
    <path d="M14 139.4 L86 139.4 M19 134.2 L81 134.2 M20.4 102.8 L79.6 102.8" stroke="#fff" stroke-opacity=".5" stroke-width=".7"/>
    <path d="M30 111.2 L70 111.2 L70 126.8 L30 126.8Z" fill="#000" fill-opacity=".05" stroke="#8C8373" stroke-opacity=".7" stroke-width=".7"/>
    <rect x="37" y="114" width="26" height="10" rx="1.2" fill="${m}" stroke="${F.s}" stroke-width=".7"/>${staFold(F,'M40.6 117.6 L59.4 117.6',0.8,0.6)}${staFold(F,'M43 120.8 L57 120.8',0.8,0.6)}
    <ellipse cx="50" cy="100.6" rx="23" ry="1.6" fill="#000" fill-opacity=".2"/>
    <g fill="${m}" stroke="${F.s}" stroke-width=".8" stroke-linejoin="round">${(STA_DRAW[k]||STA_DRAW.founder)(F)}</g></svg>`;
}
function staFig(s,n,now,i,manage){
  const nm=staName(s,n),cast=s.d>now,F=STA_FIN[s.f];
  const tools=!manage||cast?'':S.staAsk===i?`<span class="sta-ask"><span class="hint">Pull it down? Nothing comes back.</span><button type="button" class="btn danger small-btn" data-act="sta-down" data-i="${i}">Pull it down</button><button type="button" class="linkish small" data-act="sta-keep">Keep it</button></span>`:`<button type="button" class="linkish small" data-act="sta-ask" data-i="${i}">Pull down</button>`;
  return `<li class="sta-i${cast?' cast':''}"><figure>${staSVG(s.k,s.f,`${nm}, in ${F.n.toLowerCase()}`)}<figcaption><b>${esc(nm)}</b><span class="hint">${esc(F.n)}${cast?` · being cast, unveiled ${esc(snkAt(s.d))}`:` · ${esc(fmtDate(s.d))}`}</span></figcaption></figure>${tools}</li>`;
}
function staPane(ct,n,now){
  const L=staList(n),busy=L.find(s=>s.d>now),cnt=L.length,st=stockNow(n,now);
  const k=Object.hasOwn(STA_SUB,S.staK)?S.staK:'founder',f=Object.hasOwn(STA_FIN,S.staF)?S.staF:'bronze',cost=staCost(cnt,f),miss=lacking(cost,st);
  const prev={k,f,l:staClean(n.leader)};
  const form=cnt>=STA_MAX?`<p class="hint">The square has room for ${STA_MAX} statues, and all of them stand. Pull one down to raise another.</p>`
    :busy?`<p class="hint">The foundry is casting ${esc(staName(busy,n))}, which is unveiled ${esc(snkAt(busy.d))}. The next can be commissioned then.</p>`
    :`<div class="sta-form"><div class="sta-prev">${staSVG(k,f,`Preview: ${staName(prev,n)}, in ${STA_FIN[f].n.toLowerCase()}`)}</div><div class="sta-pick">
      <label class="lbl" for="sta-k">Subject</label><select class="input" id="sta-k">${Object.entries(STA_SUB).map(([key,s])=>`<option value="${key}"${key===k?' selected':''}>${esc(s.n)}</option>`).join('')}</select>
      <label class="lbl" for="sta-f">Finish</label><select class="input" id="sta-f">${Object.entries(STA_FIN).map(([key,F])=>`<option value="${key}"${key===f?' selected':''}>${esc(F.n)}</option>`).join('')}</select>
      <p class="sta-nm"><b>${esc(staName(prev,n))}</b>, in ${esc(STA_FIN[f].n.toLowerCase())}: ${esc(costText(cost))}, cast in ${esc(fmtDur(staHours(cnt,f)*36e5))}.</p>
      ${uxCostRequirements(cost,st)}<button type="button" class="btn" data-act="sta-go"${miss.length?' disabled':''}>Commission it</button>${miss.length?`<p class="err">Need ${esc(list(miss))}.</p>`:''}</div></div>`;
  return `<section class="cx-sec sta-sec"><h4 class="lbl-h">Statues of ${esc(ct.nm)}</h4><p class="hint">Statues for the capital square, cast in iron in timber moulds. They are for show: every visitor to your nation page sees them. Finer finishes cost goods as well, and each statue costs half as much again as the last for every one standing.</p>
    ${L.length?`<ul class="sta-row">${L.map((s,i)=>staFig(s,n,now,i,true)).join('')}</ul>`:'<p class="muted">The square is empty, apart from the pigeons.</p>'}${form}</section>`;
}
function staGo(){
  const n0=S.nation,now=Date.now();if(!n0||n0.npc||OBS)return;const L=staList(n0);
  if(L.length>=STA_MAX){toast(`The square has room for ${STA_MAX} statues.`);return;}
  if(L.some(s=>s.d>now)){toast('The foundry is still casting the last statue.');return;}
  const k=Object.hasOwn(STA_SUB,S.staK)?S.staK:'founder',f=Object.hasOwn(STA_FIN,S.staF)?S.staF:'bronze',cost=staCost(L.length,f),st=stockNow(n0,now),miss=lacking(cost,st);
  if(miss.length){toast('You need '+list(miss)+' more.');return;}
  const n=clone(n0);for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const s={k,f,t:now,d:now+regMs(Math.round(staHours(L.length,f)*36e5))},l=staClean(n0.leader);if(l)s.l=l;
  n.sta=L.map(x=>({...x})).concat(s);commit(n);saveSoon();
  toast(`The foundry has begun ${staName(s,n)}, in ${STA_FIN[f].n.toLowerCase()}. It is unveiled ${snkAt(s.d)}.`);render();
}
function staDown(i){
  const n0=S.nation,now=Date.now();if(!n0||OBS)return;const L=staList(n0),s=L[i];if(!s||s.d>now)return;
  const n=clone(n0);n.sta=L.filter((x,j)=>j!==i).map(x=>({...x}));if(!n.sta.length)delete n.sta;S.staAsk=null;commit(n);saveSoon();
  toast(`${staName(s,n0)} has come down. The pigeons are furious.`);render();
}
function staShow(x,now,own){
  const n=x&&x.n;if(!n||x.npc)return '';const L=staList(n),up=L.filter(s=>s.d<=now);if(!up.length)return '';
  return `<section class="section sta-show"><h2 class="h2">Statues of ${esc(n.capital||'the capital')}</h2><ul class="sta-row">${up.map((s,i)=>staFig(s,n,now,i,false)).join('')}</ul>${own?'<p class="hint">Raise more on the Cities page, in your capital’s Statues tab.</p>':''}</section>`;
}
NATION_SECTIONS.push(nvTag('honours',(x,now)=>famBadge(x,now)+staShow(x,now,true)));
vsAdd('sta',(x,now)=>famBadge(x,now)+staShow(x,now,false));
HAP_SOURCES.push((x,now)=>{const n=x&&x.n;if(!n||n.npc)return [];const nm=nationLink(x.id,n.name,x.me);
  return staList(n).filter(s=>s.d<=now).map(s=>({t:s.d,txt:`${nm} unveiled ${esc(staName(s,n))}, in ${esc(STA_FIN[s.f].n.toLowerCase())}, in ${esc(n.capital||'its capital')}.`}));});

/* ── railways relaid from roads: the end with a Railway Station becomes the railway's origin ── */
function mpRailUpPlan(r,T,CS){
  if(!r||r.k!=='road'||!Array.isArray(r.path))return null;const hi=T.byId[myId()];
  const st=c=>{const ct=CS.byCell.get(c);return !!ct&&ct.active&&ct.hi===hi&&ct.done.includes('rail');};
  let a=r.a,b=r.b,path=r.path.slice();
  if(!st(a)){if(!st(b))return {why:'A Railway Station in either city it joins would let you relay it as a railway.'};[a,b]=[b,a];path.reverse();}
  if((S.nation.infra||[]).some(x=>x&&x.k==='rail'&&((x.a===a&&x.b===b)||(x.a===b&&x.b===a))))return {why:'A railway already joins these two places.'};
  const steps=path.length-1,cost=Object.fromEntries(Object.entries(MP_RAIL_UP).map(([k,v])=>[k,v*steps]));
  return {a,b,path,steps,cost,ms:steps*MP_TYPES.rail.mins*60000};
}
function mpRailUpHTML(r,status,T,CS,stock){
  if(!r||r.k!=='road'||status!=='Active')return '';const p=mpRailUpPlan(r,T,CS);if(!p||p.why)return '';
  if(S.mpRailAsk!==r.id)return `<button type="button" class="linkish small mp-rail-up" data-act="mp-rail-up" data-id="${esc(r.id)}">Relay as a railway</button>`;
  const miss=lacking(p.cost,stock);
  return `<span class="mp-rail-ask"><span class="hint">Relay it as a railway for ${esc(costText(p.cost))}? The road closes for ${esc(fmtDur(p.ms))} while the rails go down; then it adds ${Math.round(MP_TYPES.rail.bonus*100)}% instead of ${Math.round(MP_TYPES.road.bonus*100)}%, and takes ${fmtAmt(MP_RAIL_IRON*p.path.length)} iron a day to keep up.</span><button type="button" class="btn small-btn" data-act="mp-rail-go" data-id="${esc(r.id)}"${miss.length?' disabled':''}>Relay it</button><button type="button" class="linkish small" data-act="mp-rail-keep">Keep the road</button>${miss.length?`<span class="err">Need ${esc(list(miss))}.</span>`:''}</span>`;
}
function mpRailUp(id){
  const n0=S.nation,now=Date.now();if(!n0||OBS||!pgAvailable(n0,'map'))return;const T=territory(),CS=cityState(T),r=(n0.infra||[]).find(x=>x&&x.id===id);
  const p=mpRailUpPlan(r,T,CS);S.mpRailAsk=null;if(!p||p.why){S.mpMsg=p?p.why:'That road is no longer there.';updateMapPanel();return;}
  if(mpRouteStatus(r,T,T.byId[myId()],CS.byCell,now)!=='Active'){S.mpMsg='Only a finished road that is not cut can be relaid.';updateMapPanel();return;}
  const st=stockNow(n0,now),short=lacking(p.cost,st);if(short.length){S.mpMsg='You need '+list(short)+'.';updateMapPanel();return;}
  const n=clone(n0);for(const k of RES)st[k]-=p.cost[k]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.infra=(n.infra||[]).map(x=>x&&x.id===id?{...x,k:'rail',a:p.a,b:p.b,path:p.path,t:now,d:now+regMs(p.ms)}:x);
  commit(n);saveSoon();const A=CS.byCell.get(p.a),B=CS.byCell.get(p.b);
  S.mpMsg=`The road from ${A?A.nm:'the city'} to ${B?B.nm:terrName(p.b)} is being relaid as a railway, ready in ${fmtDur(p.ms)}.`;render();
}
{const h=HELP_EXT.find(h=>h.k==='map-development');if(h&&typeof h.body==='function'){const b=h.body;h.body=function(){return b.apply(this,arguments)+`<p>Railways cost timber for their sleepers as well as iron for their rails (${esc(costText(MP_TYPES.rail.cost))} a hex), and every hex of working track takes ${fmtAmt(MP_RAIL_IRON)} iron a day to keep up, shown on its own line in the iron stockpile’s breakdown. A finished road from a city with a Railway Station can be relaid as a railway from its row under Transport, for ${esc(costText(MP_RAIL_UP))} a hex: the road closes while the rails go down.</p>`;};}}

/* ── achievements ── */
achDef('war','war-rations3','s','Marching on Its Stomach','Have three issues of field rations in hand at once.',1,x=>achYes(ratSteps(x.n,x.now||Date.now())>=RAT.max),{fm:'bool'});
achDef('dip','dip-fam1','b','Bread for the Hungry','Send food to a computer nation struck by famine.',1,x=>achYes(!x.n.npc&&num0(x.n.fam&&x.n.fam.s)>0),{fm:'bool'});
achDef('dip','dip-fam1000','s','Granary of Mercy','Send 1,000 food to famine-struck nations in all.',1000,x=>x.n.npc?0:Math.floor(num0(x.n.fam&&x.n.fam.s)));
achDef('dip','dip-famtop','g','Breadbasket of the Region','Send more food to famine-struck nations than anyone else in your region in a month.',1,x=>{if(x.n.npc)return 0;const t=famTop(x.now||Date.now());return achYes(!!t&&(t.id===x.id||(t.me&&x.me)));},{fm:'bool'});
achDef('bld','bld-sta1','b','First in the Square','Unveil a statue in your capital.',1,x=>achYes(staList(x.n).some(s=>s.d<=(x.now||Date.now()))),{fm:'bool'});
achDef('bld','bld-sta5','s','A Square of Heroes','Have five statues standing in your capital at once.',5,x=>staList(x.n).filter(s=>s.d<=(x.now||Date.now())).length);
achDef('bld','bld-stagold','g','Cast in Gold','Unveil a gilded statue in your capital.',1,x=>achYes(staList(x.n).some(s=>s.f==='gilded'&&s.d<=(x.now||Date.now()))),{fm:'bool'});

/* ── the records: what loading reads, so each stays in the shared half of the record ── */
NORM_HOOKS.push((n,d)=>{
  if(Array.isArray(d.rat)){const now=Date.now(),a=d.rat.filter(t=>Number.isFinite(t)&&t>now-DAY&&t<=now+RAT.ms+6e4).sort((a,b)=>b-a).slice(0,RAT.max);if(a.length)n.rat=a;}
  const f=d.fam;if(f&&typeof f==='object'&&!Array.isArray(f)&&typeof f.r==='string'&&f.r.length<=40){
    const g=[];for(const e of Array.isArray(f.g)?f.g.slice(0,FAM.keep):[]){if(!e||!Number.isInteger(e.w)||typeof e.id!=='string'||e.id.length>60||!Number.isFinite(e.q)||e.q<=0||!Number.isFinite(e.t)||e.t<=0)continue;g.push({w:e.w,id:e.id,q:Math.min(Math.round(e.q),FAM_QMAX),t:e.t});}
    n.fam={r:f.r,g,s:Number.isFinite(f.s)&&f.s>0?Math.min(Math.round(f.s),1e7):0};}
  if(Array.isArray(d.sta)){const a=[];for(const s of d.sta.slice(0,STA_MAX)){if(!s||typeof s!=='object'||!Object.hasOwn(STA_SUB,s.k)||!Object.hasOwn(STA_FIN,s.f)||!Number.isFinite(s.t)||!Number.isFinite(s.d)||s.d<s.t||s.d-s.t>10*DAY)continue;const o={k:s.k,f:s.f,t:s.t,d:s.d},l=staClean(s.l);if(l)o.l=l;a.push(o);}if(a.length)n.sta=a;}
});

/* ── help ── */
HELP_EXT.push({k:'famine',t:'Famine relief',body:()=>`<p>Once a week a bad harvest strikes one of the computer nations of ${esc(REG.the)}, and for three days it asks the region’s nations for food: between ${fmt0(FAM.need[0])} and ${fmt0(FAM_QMAX)} in all. Send what you can spare from the Region page’s overview, or from the Gifts tab of Diplomacy while the famine lasts. Every ${FAM.gw} food you send raises its goodwill towards you by one (up to ${FAM.gwMax} a famine); send ${FAM.thanks} or more and, for 30 days, it asks ${Math.round(FAM.disc*100)}% less in the trade deals you offer it. The nation that sends the most food to famines in a calendar month is the Breadbasket of the region, and its nation page says so.</p>`});
HELP_EXT.push({k:'rations',t:'Field rations',body:()=>`<p>While you are at war, the Wars tab of Diplomacy can issue your army field rations. Each issue costs two days of what your food stockpile gains (at least ${RAT.min} food) and makes your army ${Math.round(RAT.k*100)}% stronger, in attack and in defence, for two days. Your army carries up to ${RAT.max} issues at once, for +${Math.round(RAT.k*RAT.max*100)}%. Rations already issued last their two days if peace comes first.</p>`});
HELP_EXT.push({k:'statues',t:'Statues in the capital',body:()=>`<p>Your capital’s page on Cities has a Statues tab. Choose a subject (${esc(Object.values(STA_SUB).map(s=>s.n.replace(/^The /,'the ')).join(', '))}) and a finish (${esc(Object.values(STA_FIN).map(f=>f.n.toLowerCase()).join(', '))}), and the foundry casts it in a few hours. Statues are for show: they stand on your nation page for every visitor to see. They cost iron and timber, the finer finishes goods as well, and each costs half as much again as the first for every statue already standing. The square has room for ${STA_MAX}; pull one down to make room for another.</p>`});

/* ── wiring ── */
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='rat-buy'){ratBuy();return;}
  if(a==='fam-give'){famGive(+el.dataset.q||0);return;}
  if(a==='sta-go'){staGo();return;}
  if(a==='sta-ask'){S.staAsk=+el.dataset.i;render();return;}
  if(a==='sta-keep'){S.staAsk=null;render();return;}
  if(a==='sta-down'){staDown(+el.dataset.i);return;}
  if(a==='mp-rail-up'){S.mpRailAsk=el.dataset.id;updateMapPanel();return;}
  if(a==='mp-rail-keep'){S.mpRailAsk=null;updateMapPanel();return;}
  if(a==='mp-rail-go'){mpRailUp(el.dataset.id);return;}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.id)return;
  if(t.id==='sta-k'&&Object.hasOwn(STA_SUB,t.value)){S.staK=t.value;render();document.getElementById('sta-k')?.focus({preventScroll:true});}
  if(t.id==='sta-f'&&Object.hasOwn(STA_FIN,t.value)){S.staF=t.value;render();document.getElementById('sta-f')?.focus({preventScroll:true});}
});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.snk={CITY_EAT,cityEaten,CAN_FOOD,CAN_RATE,RAT,ratSteps,ratPrice,ratLive,FAM,famAt,famTally,famTop,famDeal,STA_SUB,STA_FIN,STA_MAX,staCost,staHours,staList,MP_RAIL_UP,MP_RAIL_IRON,mpRailUpPlan};}catch(e){}

/* ───────── Community Board, round three (2026-11-22): easier to find, read and answer ─────────
   - One board per region: the Region page's Board tab shows the region's Community Board topics first (cbRegionBlock),
     with the short messages under them as Quick messages (rmbBoardHTML, unchanged).
   - The front page: filters (a kind; unanswered, started by me, following: cbFlt*, kept on this device), the latest
     topics of every board in one list (cbLatest: each board with topics read once every CB_LT_TTL, the boards open on
     the page live), the own region, then only the boards with topics; the empty ones behind a picker (cbOtherPick).
   - Rows: the first line of the post, and who replied last (lr, written by functions/board.js on each reply).
   - A topic: long threads open on the latest CB_SHOW replies, or from the first unread, with Show earlier; a Reply
     button on every post (mentions its author) and a Reply bar that stays in view; at the bottom, back to the boards
     (where the list was left) and the previous and next topic of the list it was opened from (CB.seq).
   - Drafts: a topic or reply being written is kept on this device for 14 days, per topic (cbDraft*).
   - Pacing: the form says when the next post may go (cbPace*: this device's own posts against functions/board.js's
     CB_GAP, CB_HOUR and CB_TOPICS, and the wait the server last gave); Post stays pressable, the server decides. */
const CB_LT_N=15,CB_LT_SHOW=10,CB_LT_TTL=90e3,CB_SHOW=20,LS_CBF='edictum.cbFlt',LS_CBLT='edictum.cbLtOpen',CB_PACE={gap:30000,hour:20,topics:5};
/* ── filters ── */
function cbFltGet(){
  if(!CB.flt){let o=null;try{o=JSON.parse(localStorage.getItem(LS_CBF)||'null');}catch(e){}CB.flt={tg:o&&CB_TAG[o.tg]?o.tg:'',w:o&&['un','mine','fw'].includes(o.w)?o.w:''};}
  return CB.flt;
}
function cbFltSet(k,v){const F=cbFltGet();if(k==='tg')F.tg=CB_TAG[v]?v:'';else if(k==='w')F.w=['un','mine','fw'].includes(v)?v:'';try{localStorage.setItem(LS_CBF,JSON.stringify(F));}catch(e){}}
function cbFltOn(){const F=cbFltGet();return !!(F.tg||F.w);}
function cbFltOk(p){
  const F=cbFltGet();if(F.tg&&p.tg!==F.tg)return false;
  if(F.w==='un')return !(p.rc>0)&&!p.lk;
  if(F.w==='mine')return p.a===S.uid;
  if(F.w==='fw'){const w=CB.watch&&CB.watch.get(p.id);return !!(w&&w.f===1);}
  return true;
}
function cbFltWords(){const F=cbFltGet();return [F.tg?CB_TAG[F.tg]:'',{un:'unanswered',mine:'started by you',fw:'followed by you'}[F.w]||''].filter(Boolean).join(', ');}
function cbFilterBar(){
  const F=cbFltGet(),chip=(k,v,l,on)=>`<button type="button" class="chip-btn${on?' on':''}" data-act="cb-flt" data-k="${k}" data-v="${v}" aria-pressed="${on}">${esc(l)}</button>`;
  return `<div class="cb-flt"><div class="cb-flt-r" role="group" aria-label="Kind of topic">${chip('tg','','All kinds',!F.tg)}${CB_TAGS.map(([k,l])=>chip('tg',k,l,F.tg===k)).join('')}</div>
    <div class="cb-flt-r" role="group" aria-label="Which topics">${chip('w','','Every topic',!F.w)}${chip('w','un','Unanswered',F.w==='un')}${S.uid?chip('w','mine','Started by me',F.w==='mine')+chip('w','fw','Following',F.w==='fw'):''}</div></div>`;
}
function cbNoMatch(){return `<p class="hint cb-nomatch">Nothing here is ${esc(cbFltWords())}. <button type="button" class="linkish small" data-act="cb-flt-clear">Show every topic</button></p>`;}
/* ── the first line of a post, for the lists: no embeds, quotes or marks ── */
function cbExcerpt(x){
  const t=String(x||'').split('\n').map(l=>l.trim()).filter(l=>l&&!/^\[(?:my flag|my arms|offer|want)\b/i.test(l)&&!/^>/.test(l)).join(' ').replace(/\*\*|__|[*_`~]/g,'').replace(/\s+/g,' ').trim();
  return t.length>140?t.slice(0,138).trimEnd()+'…':t;
}
/* ── the latest topics on every board ── */
function cbLtBoards(){
  const out=new Set();if(REG&&REG.id&&cbBoardOk(REG.id))out.add(REG.id);
  for(const [r,m] of Object.entries(CB.meta||{}))if(m&&m.n>0&&cbBoardOk(r)&&(r===CB_CH.id||!regDisabled(r)||(REG&&r===REG.id)))out.add(r);
  return [...out];
}
function cbLtLoad(){
  if(!S.db)return;const L=CB.lt||(CB.lt={list:null,at:0,busy:false,err:'',key:'',n:CB_LT_SHOW}),regs=cbLtBoards(),key=regs.slice().sort().join(','),now=Date.now();
  if(L.busy||L.key===key&&now-L.at<CB_LT_TTL)return;L.busy=true;L.key=key;
  Promise.all(regs.map(reg=>S.db.collection('cb/'+reg+'/posts').orderBy('la','desc').limit(CB_LT_N).get().then(qs=>qs.docs.map(d=>({reg,p:cbPost(d.id,d.data())})).filter(x=>x.p),()=>[])))
    .then(A=>{L.list=A.flat();L.at=Date.now();L.busy=false;L.err='';if(S.view==='community')quietRender();},()=>{L.busy=false;L.err='The latest topics could not be fetched.';if(S.view==='community')quietRender();});
}
/* what was fetched, with the boards open on the page (kept live) in their place */
function cbLtItems(){
  const live=new Set(),out=[],seen=new Set();
  for(const [reg,B] of Object.entries(CB.lists))if(B&&B.list){live.add(reg);for(const p of (B.pins||[]).concat(B.list))out.push({reg,p});}
  for(const x of (CB.lt&&CB.lt.list)||[])if(!live.has(x.reg))out.push(x);
  return out.filter(x=>{const k=x.reg+'/'+x.p.id;if(seen.has(k))return false;seen.add(k);return (!x.p.hd||cbStaff())&&cbFltOk(x.p);}).sort((a,b)=>b.p.la-a.p.la);
}
function cbLtOpen(){if(CB.ltOpen===undefined){let v=null;try{v=localStorage.getItem(LS_CBLT);}catch(e){}CB.ltOpen=v!=='0';}return CB.ltOpen;}
function cbLatest(){
  cbLtLoad();const L=CB.lt,open=cbLtOpen(),k=cbLtBoards().length;
  let inner='';
  if(open){const items=L&&L.list?cbLtItems():null;
    inner=`<div class="cb-reg-b" id="cb-b-latest">${L&&L.err&&!L.list?`<p class="err">${esc(L.err)}</p>`:items==null?'<p class="hint">Fetching the latest topics…</p>':!items.length?(cbFltOn()?cbNoMatch():'<p class="hint">No topics on any board yet.</p>')
      :`<ul class="cb-rows" data-l="latest">${items.slice(0,L.n).map(x=>cbRow(x.reg,x.p,{lt:1})).join('')}</ul>${items.length>L.n?'<p><button type="button" class="btn ghost small" data-act="cb-lt-more">More topics</button></p>':''}`}</div>`;}
  return `<section class="cb-reg cb-lt${open?' open':''}" data-reg="latest"><h2 class="cb-reg-h"><button type="button" class="cb-reg-tg" data-act="cb-lt-tg" aria-expanded="${open}"${open?' aria-controls="cb-b-latest"':''}>
    <span class="cb-car" aria-hidden="true">${open?'▾':'▸'}</span><span class="cb-reg-n">Latest on every board</span><span class="cb-reg-c">${k} ${k===1?'board':'boards'} with topics</span></button></h2>${inner}</section>`;
}
/* the boards with no topic yet, behind a picker */
function cbOtherPick(shown){
  if(CB.sq)return '';const rest=regionsByAvail().filter(R=>!shown.has(R.id)&&!regDisabled(R.id));if(!rest.length)return '';
  return `<div class="cb-other"><label class="lbl" for="cb-goreg">${rest.length} more ${rest.length===1?'board has':'boards have'} no topics yet</label><span class="row"><select class="input" id="cb-goreg">${rest.map(R=>`<option value="${R.id}">${esc(R.name)}</option>`).join('')}</select><button type="button" class="btn ghost small" data-act="cb-goreg">Open the board</button></span></div>`;
}
/* ── drafts ── */
const LS_CBD=()=>'edictum.cbDraft.'+(S.uid||'');
function cbDraftGet(){
  let o=null;try{o=JSON.parse(localStorage.getItem(LS_CBD())||'null');}catch(e){}o=o&&typeof o==='object'?o:{};const now=Date.now(),r={};
  for(const [k,v] of Object.entries(o.r&&typeof o.r==='object'?o.r:{}))if(CB_ID.test(k)&&v&&typeof v.x==='string'&&v.x.trim()&&now-(+v.t||0)<14*DAY)r[k]={x:v.x.slice(0,CB_TEXT),t:+v.t};
  const g=o.f,f=g&&typeof g==='object'&&now-(+g.t||0)<14*DAY&&(String(g.ti||'').trim()||String(g.x||'').trim())?{reg:String(g.reg||''),ti:String(g.ti||'').slice(0,CB_TITLE),x:String(g.x||'').slice(0,CB_TEXT),tg:CB_TAG[g.tg]?g.tg:'general',t:+g.t}:null;
  return {f,r};
}
function cbDraftPut(o){try{localStorage.setItem(LS_CBD(),JSON.stringify({f:o.f||null,r:Object.fromEntries(Object.entries(o.r||{}).sort((a,b)=>b[1].t-a[1].t).slice(0,20))}));}catch(e){}}
function cbDraftSaveNow(){
  if(!S.uid)return;const o=cbDraftGet(),now=Date.now();
  if(CB.form){const f=CB.f;o.f=f.ti.trim()||f.x.trim()?{reg:f.reg,ti:f.ti,x:f.x,tg:f.tg,t:now}:null;}
  if(CB.topic){if(CB.rx.trim())o.r[CB.topic.id]={x:CB.rx,t:now};else delete o.r[CB.topic.id];}
  cbDraftPut(o);
}
let cbDraftT=0;
function cbDraftSave(){clearTimeout(cbDraftT);cbDraftT=setTimeout(cbDraftSaveNow,300);}
function cbDraftReply(id){const d=cbDraftGet().r[id];return d?d.x:'';}
function cbDraftDone(k){clearTimeout(cbDraftT);const o=cbDraftGet();if(k==='f')o.f=null;else delete o.r[k];cbDraftPut(o);}
/* ── pacing ── */
const LS_CBP=()=>'edictum.cbPace.'+(S.uid||'');
function cbPaceGet(){
  let o=null;try{o=JSON.parse(localStorage.getItem(LS_CBP())||'null');}catch(e){}const now=Date.now(),ok=a=>(Array.isArray(a)?a:[]).filter(t=>typeof t==='number'&&t<=now&&now-t<3600e3);
  return {p:ok(o&&o.p),q:ok(o&&o.q)};
}
function cbPaceNote(topic){const P=cbPaceGet(),now=Date.now();P.p=P.p.concat(now).slice(-CB_PACE.hour);if(topic)P.q=P.q.concat(now).slice(-CB_PACE.topics);try{localStorage.setItem(LS_CBP(),JSON.stringify(P));}catch(e){}}
function cbPaceWait(topic){
  if(cbStaff())return 0;const P=cbPaceGet(),now=Date.now();
  const gap=P.p.length?Math.max(...P.p)+CB_PACE.gap-now:0,hour=P.p.length>=CB_PACE.hour?Math.min(...P.p.slice(-CB_PACE.hour))+3600e3-now:0,
    top=topic&&P.q.length>=CB_PACE.topics?Math.min(...P.q.slice(-CB_PACE.topics))+3600e3-now:0;
  return Math.max(0,gap,hour,top,(CB.paceAt||0)-now);
}
const cbPaceWords=ms=>{const s=Math.ceil(ms/1000);return s<90?s+(s===1?' second':' seconds'):Math.ceil(s/60)+' minutes';};
function cbPaceText(k){const w=cbPaceWait(k==='new');return w>0?'You can post again in '+cbPaceWords(w)+'.':'';}
function cbPaceHint(k){const t=cbPaceText(k);return `<span class="hint cb-pace-h" data-cb-pace="${k}" role="status"${t?'':' hidden'}>${esc(t)}</span>`;}
/* the wait the server gave when it refused a post */
function cbPaceFrom(e){
  if(!e||e.code!=='cb_paced')return;let w=Number(e.details&&e.details.wait);
  if(!(w>0)){const m=/again in (\d+) (second|minute)/.exec(String(e.message||''));if(m)w=+m[1]*(m[2]==='minute'?60e3:1e3);}
  if(w>0)CB.paceAt=Date.now()+w;
}
setInterval(()=>{if(S.view!=='community'||document.hidden)return;
  for(const el of document.querySelectorAll('[data-cb-pace]')){const t=cbPaceText(el.dataset.cbPace);if(el.textContent!==t)el.textContent=t;if(el.hidden!==!t)el.hidden=!t;}},1000);
/* ── a topic: earlier replies, Reply, the bar and the way on. The bar sits just above the reply box: held at the
   foot of the screen while the replies scroll by, it comes to rest above the box rather than over its Post button ── */
function cbReplyFocus(){
  const f=document.getElementById('cb-rf'),x=document.getElementById('cb-r-x');
  if(!f){const h=document.querySelector('.cb-reps ~ .hint, .cb-reps ~ .info, .cb-botnav');if(h)try{h.scrollIntoView({block:'center'});}catch(e){}return;}
  try{f.scrollIntoView({block:'center'});}catch(e){}
  if(x)try{x.focus({preventScroll:true});x.setSelectionRange(x.value.length,x.value.length);}catch(e){}
}
function cbReplyBar(can){
  return `<div class="cb-rbar" role="group" aria-label="This topic">${can?'<button type="button" class="btn small" data-act="cb-reply-go">Reply</button>':''}<button type="button" class="linkish small" data-act="cb-top">↑ Top</button><a class="linkish small" href="#community" data-act="cb-back">All boards</a></div>`;
}
function cbBotNav(T){
  const L=CB.seq||[],i=L.findIndex(x=>x.reg===T.reg&&x.id===T.id),pv=i>0?L[i-1]:null,nx=i>=0&&i<L.length-1?L[i+1]:null,
    a=(x,l)=>`<a class="cb-step" href="#community/${x.reg}/${x.id}" data-act="cb-step" data-reg="${x.reg}" data-t="${x.id}"><span class="cb-step-l">${l}</span>${x.ti?`<span class="cb-step-t">${esc(x.ti)}</span>`:''}</a>`;
  return `<nav class="cb-botnav" aria-label="More topics"><a class="cb-bk" href="#community" data-act="cb-back">← Back to the boards</a>${pv?a(pv,'‹ Previous topic'):''}${nx?a(nx,'Next topic ›'):''}</nav>`;
}
/* ── the Region page's Board tab: the region's Community Board, then its Quick messages ── */
function cbRegionBlock(){
  const reg=REG&&REG.id;if(!reg||!S.db||S.mode==='local')return '';cbListen();cbLoad(reg);
  const L=CB.lists[reg],pins=L&&L.pins||[],ids=new Set(pins.map(p=>p.id)),items=L&&L.list?pins.concat(L.list.filter(p=>!ids.has(p.id))).filter(p=>!p.hd||cbStaff()):null,n=(CB.meta[reg]||{}).n||0;
  const rows=L&&L.err?`<p class="err">${esc(L.err)}</p>`:items==null?'<p class="hint">Fetching the topics…</p>':items.length?`<ul class="cb-rows" data-l="${reg}">${items.slice(0,8).map(p=>cbRow(reg,p)).join('')}</ul>${n>8?`<p class="hint">${n} topics in all: <button type="button" class="linkish small" data-act="cb-goboard" data-reg="${reg}">see them all</button>.</p>`:''}`
    :`<p class="hint">No topics yet. Start the first: every nation, here and in other regions, can read it and answer.</p>`;
  return `<section class="rgn-cb" aria-labelledby="rgn-cb-h"><div class="rgn-cb-hd"><div><p class="eyebrow">Community Board</p><h2 class="h3" id="rgn-cb-h">Topics in ${esc(REGION)}</h2></div><span class="row">${S.mode==='world'&&S.nation&&!OBS?`<button type="button" class="btn small" data-act="cb-new" data-reg="${reg}">New topic</button>`:''}<button type="button" class="btn ghost small" data-act="cb-goboard" data-reg="${reg}">Open the board</button></span></div>${rows}</section>`;
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(a.slice(0,3)!=='cb-')return;
  if(a==='cb-flt'){cbFltSet(el.dataset.k,el.dataset.v);render();const b=document.querySelector(`[data-act="cb-flt"][data-k="${el.dataset.k}"][data-v="${el.dataset.v}"]`);if(b)try{b.focus({preventScroll:true});}catch(err){}return;}
  if(a==='cb-flt-clear'){cbFltSet('tg','');cbFltSet('w','');render();return;}
  if(a==='cb-lt-tg'){CB.ltOpen=!cbLtOpen();try{localStorage.setItem(LS_CBLT,CB.ltOpen?'1':'0');}catch(err){}render();const b=document.querySelector('[data-act="cb-lt-tg"]');if(b)try{b.focus({preventScroll:true});}catch(err){}return;}
  if(a==='cb-lt-more'){if(CB.lt)CB.lt.n+=CB_LT_SHOW;render();return;}
  if(a==='cb-goreg'){const s=document.getElementById('cb-goreg'),v=s&&s.value;if(!v||!REG_BY_ID[v])return;cbOpenSet().add(v);cbKeepOpen();render();
    const sec=document.querySelector(`.cb-reg[data-reg="${v}"]`);if(sec){try{sec.scrollIntoView({block:'start'});}catch(err){}const b=sec.querySelector('.cb-reg-tg');if(b)try{b.focus({preventScroll:true});}catch(err){}}return;}
  if(a==='cb-earlier'){const t=el.dataset.t;CB.all=CB.all||{};CB.all[t]=true;const first=document.querySelector('.cb-reps .cb-post'),id=first&&first.id,y0=first?first.getBoundingClientRect().top:0;render();
    const f=id&&document.getElementById(id);if(f){window.scrollBy(0,f.getBoundingClientRect().top-y0);const top=document.querySelector('.cb-reps .cb-post');if(top){top.setAttribute('tabindex','-1');try{top.focus({preventScroll:true});}catch(err){}}}return;}
  if(a==='cb-reply-go'){cbReplyFocus();return;}
  if(a==='cb-reply-to'){const nm=el.dataset.nm||'',u=el.dataset.u||'';
    if(nm&&u){CB.mnPick=CB.mnPick||new Map();CB.mnPick.set(nm,u);if(!CB.rx.includes('@'+nm))CB.rx=(CB.rx.trim()?CB.rx.replace(/\s*$/,'\n'):'')+'@'+nm+' ';}
    CB.pv['cb-r-x']=false;render();cbDraftSave();cbReplyFocus();return;}
  if(a==='cb-top'){window.scrollTo({top:0,left:0,behavior:mfxRM()?'auto':'smooth'});const h=document.querySelector('.cb-post .cb-ti');if(h){h.setAttribute('tabindex','-1');try{h.focus({preventScroll:true});}catch(err){}}return;}
  if(a==='cb-step'){e.preventDefault();cbOpenTopic(el.dataset.reg,el.dataset.t);render();window.scrollTo(0,0);return;}
  if(a==='cb-draft-go'){const d=cbDraftGet().f;if(!d)return;CB.f={reg:cbBoardOk(d.reg)?d.reg:REG?REG.id:'',ti:d.ti,x:d.x,tg:d.tg};CB.form=true;render();const i=document.getElementById(d.ti?'cb-f-x':'cb-f-ti');if(i)try{i.focus();}catch(err){}return;}
  if(a==='cb-draft-no'){cbDraftDone('f');CB.f={reg:'',ti:'',x:'',tg:'general'};render();toast('The unfinished topic is gone.');return;}
  if(a==='cb-goboard'){e.preventDefault();const reg=el.dataset.reg;if(!cbBoardOk(reg))return;uxOpen('community',()=>{cbOpenSet().add(reg);cbKeepOpen();cbCloseTopic();},`.cb-reg[data-reg="${reg}"]`);return;}
  if(a==='cb-qm'){uxOpen('region',()=>{RGN.tab='board';},'#rgn-mb-h');return;}
});


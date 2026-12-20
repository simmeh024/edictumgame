/* ───────── people of the place, made clear (29 November 2026) ─────────
   The owner picked 1-5, 7, 9, 12, 13, 17, 19 and 20 of twenty ideas to make "people of the place" clearer to players:
   the bell tells of people moving; the war reports count them; the captured-city edicts and the edicts about places say
   what each answer does to a city's people; a city come home says so on its card; the population figure shows the
   people still being counted in; the Nation page shows where the people live and the lands they lost; every captured
   city wears its loyalty in the list, on its card and on the map; the attack panel says what taking a hex would bring;
   How to play explains it; the People lens has a key in numbers and a figure under the pointer; and the Dispatch
   tells of exoduses, breakaways, referendums and homecomings. */
const PPC_GOOD=70,PPC_POOR=40;
/* a loyalty as a word and a class: steady, uneasy, restive */
function ppcBand(v){return v>=PPC_GOOD?['steady','Steady','ok','up']:v>=PPC_POOR?['uneasy','Uneasy','warn','warn']:['restive','Restive','war','down'];}
function ppcBadge(L){if(!L)return '';if(L.home)return '<span class="chip ok pp-loy" title="Home again under its own flag">Home again</span>';const b=ppcBand(L.v);return `<span class="chip ${b[2]} pp-loy pp-loy-${b[0]}" title="Loyalty ${L.v} of 100: ${b[1].toLowerCase()}">Loyalty ${L.v}</span>`;}
/* how far its people still have to be counted in: {left, done (0-1), end} or null */
function ppcCounting(n,now){
  now=now||Date.now();const L=(Array.isArray(n&&n.ppr)?n.ppr:[]).filter(e=>e&&e.u>now);if(!L.length)return null;
  const tot=L.reduce((s,e)=>s+e.p,0),left=ppRampLeft(n,now);return {left,tot,done:tot>0?clamp(1-left/tot,0,1):1,end:Math.max(...L.map(e=>e.u))};
}

/* ── 2. war reports count the people ── */
NORM_HOOKS.push((n,d)=>{
  const P=v=>Number.isFinite(+v)&&+v>0?ppN(Math.min(+v,1e9)):0;
  if(n.wst&&d.wst&&typeof d.wst==='object')for(const k of Object.keys(n.wst)){const w=d.wst[k];if(!w)continue;if(P(w.pg))n.wst[k].pg=P(w.pg);if(P(w.pl))n.wst[k].pl=P(w.pl);}
  if(Array.isArray(n.wrp)&&Array.isArray(d.wrp))for(const r of n.wrp){const x=d.wrp.find(y=>y&&y.id===r.id&&y.t0===r.t0);if(!x)continue;if(P(x.pg))r.pg=P(x.pg);if(P(x.pl))r.pl=P(x.pl);}
});
/* the people a war brought in (pg) or cost by conquest (pl), counted in the war's tally */
function ppcWarAdd(n,id,k,p){try{if(!(p>0)||!id)return;const w=warWith(id);if(!w||!w.since)return;const s=wr3Stat(n,id,w.since);s[k]=ppN((s[k]||0)+p);}catch(e){}}
wr3Close=(f=>function(n,id,s){const r=f.apply(this,arguments);try{if(r&&s){if(s.pg>0)r.pg=s.pg;if(s.pl>0)r.pl=s.pl;}}catch(e){}return r;})(wr3Close);
wr3ReportHTML=(f=>function(r){
  const h=f.apply(this,arguments);if(!r||!(r.pg>0||r.pl>0))return h;
  return h.replace('<dl class="wr3-dl">',`<dl class="wr3-dl"><div><dt>People taken in</dt><dd>${r.pg>0?'+'+esc(cpFmt(r.pg)):'none'}${r.pl>0?` · lost with land ${esc(cpFmt(r.pl))}`:''}</dd></div>`);
})(wr3ReportHTML);
/* the war's end, said with its people (after the report's own word, wr3's hook, which comes before this one) */
COMMIT_HOOKS.push((n,old)=>{
  const was=new Set((Array.isArray(old&&old.wrp)?old.wrp:[]).map(r=>r.id+'|'+r.t0)),out=[];
  for(const r of Array.isArray(n&&n.wrp)?n.wrp:[])if(!was.has(r.id+'|'+r.t0)&&(r.pg>0||r.pl>0))out.push(`In the war with ${r.nm}, ${r.pg>0?`${cpFmt(r.pg)} people came under your flag`:''}${r.pg>0&&r.pl>0?' and ':''}${r.pl>0?`${cpFmt(r.pl)} people were lost with the land taken from you`:''}.`);
  return out;
});

/* ── 3. what each answer does to a city's people ── */
function ppcOptNote(o,n,x){
  const e=o&&o.e;if(!e||!x)return '';const ks=Object.keys(e);
  if(CC_SET.has(x.id)){
    const C=ccCityOf(n,x);let p=0;try{if(C)p=ppHex(territory(),C.c);}catch(err){}const P=p>0?cpFmt(p):'its',from=(C&&C.fn)||'its old nation';
    const fl=!!(C&&C.fl),home=fl?'abroad':'home to '+from;
    if(e.ccr)return `Its ${P} people: about 60% flee ${home} as refugees, the rest are scattered.`;
    if(e.ccs)return fl?`${from} has fallen, so nobody is left to hold the city for: it is plundered and left in ruins, and about a quarter of its ${P} people flee.`:`About a quarter of its ${P} people flee home to ${from}; the city is sacked, loyalty −25 for a month.`;
    if(e.ccc==='new')return `About half of its ${P} people walk ${home}; settlers move in, and the new name costs loyalty for a month.`;
    if(e.ccc)return `Its ${P} people stay and become yours, born under ${from}; loyalty starts near 35 and rises as they settle in.`;
    if(e.ccf)return fl?`${from} has fallen, so there is no one to give it back to: it becomes a free city, with its ${P} people.`:`Its ${P} people go home with the city to ${from}.`;
    return '';
  }
  if(!PP_SET.has(x.id))return '';
  const C=(PP_NOW&&PP_NOW.C)||(()=>{try{return ppPick(x.id,n);}catch(err){return null;}})();let p=0,R=null;
  try{const T=territory(),ct=C?cityState(T).byCell.get(C.c):null;if(ct){p=cpPop(ct,T);R=ppRootsOf(ct,T);}}catch(err){}
  const nm=(C&&C.nm)||'the city';
  if(ks.includes('ppCharter'))return `${nm}: loyalty +20 for good; the city keeps a tenth of what it makes.`;
  if(ks.includes('ppCrack'))return `${nm}: loyalty +15 for 10 days, then −5 for 20 more.`;
  if(ks.includes('ppGarrison'))return `${nm}: loyalty +10 for 14 days.`;
  if(ks.includes('ppFree'))return `${nm} becomes a free city, and its ${p>0?cpFmt(p):''} people leave your census.`;
  if(ks.includes('ppExpel'))return R&&!R.home?`About ${cpFmt(p*R.foreign)} people born elsewhere leave ${nm}; 80% of them reach ${nameOf(R.f)}.`:'';
  if(ks.includes('ppIntegrate'))return `Half of ${nm}’s people born elsewhere count as yours at once.`;
  if(ks.includes('ppResettle'))return `About ${Math.round(clamp(+e.ppResettle||0,0,0.1)*100)}% of your capital’s people move to ${nm}.`;
  if(e.ppHome==='rebuild')return `${nm} grows by about a tenth as families who fled come back.`;
  if(e.ppHome)return `${nm} is glad to be home whichever you choose: +10 mood for 14 days.`;
  return '';
}
gmbOdds=(f=>function(o,n,x){const h=f.apply(this,arguments);try{const t=ppcOptNote(o,n||S.nation,x);if(t)return h+`<p class="hint pp-opt">${esc(t)}</p>`;}catch(e){}return h;})(gmbOdds);

/* ── 4 and 9. a city come home, and loyalty on every captured city ── */
cxPeople=(f=>function(ct,T){
  const h=f.apply(this,arguments);try{const L=ppLoyalty(ct,T,Date.now());if(L&&L.home&&L.R.E&&L.R.E.hm>0)return `<p class="pp-home-banner" role="status">${esc(ct.nm)} is home again, a city of ${esc(L.R.x.n.name)} since ${esc(fmtDate(L.R.E.hm))}. Its people are glad of it: +10 mood until ${esc(fmtDate(L.R.E.hm+PP_HOME_MS))}.</p>`+h;}catch(e){}return h;
})(cxPeople);
cxItem=(f=>function(ct,T){const h=f.apply(this,arguments);try{if(!ct.active)return h;const b=ppcBadge(ppLoyalty(ct,T,Date.now()));return b?h.replace('</b>','</b>'+b):h;}catch(e){return h;}})(cxItem);
cpCardPop=(f=>function(ct,T){const h=f.apply(this,arguments);try{if(!ct.active)return h;const b=ppcBadge(ppLoyalty(ct,T,Date.now()));return b?h+`<p class="pp-loy-row">${b}</p>`:h;}catch(e){return h;}})(cpCardPop);
/* on the map: a dot beside each captured city, in the colour of its loyalty */
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const hw=M.s*HEX_W;if(hw<7)return;let CS;try{CS=cityState(M.T);}catch(e){return;}const g=M.g,now=Date.now(),cs=getComputedStyle(document.documentElement),col={up:cs.getPropertyValue('--up').trim()||'#1b7843',warn:'#c8952a',down:cs.getPropertyValue('--down').trim()||'#b3302a'};
  for(const ct of CS.all){if(!ct.active||ct.npc)continue;const L=ppLoyalty(ct,M.T,now);if(!L)continue;const [px,py]=M.scr(ct.c);if(M.off(px,py))continue;
    const r=clamp(2.2+hw*0.07,2.5,4.5),x=px+r*2.6,y=py-r*2.6;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=L.home?col.up:col[ppcBand(L.v)[3]];g.fill();g.lineWidth=1.2;g.strokeStyle=M.col.sheet;g.stroke();}
}});
MAP_LEGEND.push(()=>'<span class="lg"><i class="pp-lg-dot"></i>A captured city’s loyalty: green steady, amber uneasy, red restive</span>');

/* ── 12. the attack panel: what taking the hex would bring ── */
function ppcCapLeft(x,now){
  if(!x||x.npc)return Infinity;now=now||Date.now();const L=(Array.isArray(x.n.ppl)?x.n.ppl:[]).filter(q=>Array.isArray(q)&&now-q[0]<DAY);let recent=L.reduce((s,q)=>s+num0(q[1]),0);
  for(const e of ppPendOf(x.id,x.n))if(e.p<0&&now-e.t<DAY)recent+=-e.p;const P=Math.max(0.1,x.pop||0.1);return Math.max(0,Math.min(PP_DAYCAP*(P+recent)-recent,P-PP_FLOOR));
}
function ppcAttackCard(T,cell){
  const bi=T.owner[cell],x=T.list[bi];if(!x||!S.nation)return '';const here=ppHex(T,cell);if(!(here>0))return '';
  const now=Date.now(),p=ppWantAt(T,cell,bi),ct=cityState(T).byCell.get(cell),rows=[];
  rows.push(['People living here',cpFmt(here)]);
  rows.push(['Yours if you take it',p>0?cpFmt(p):'none: '+esc(x.n.name)+' may lose no more today']);
  if(p>0&&ct&&ct.hi===bi){const O=ppOrigin(ct,T);if(O.f===myId())rows.push(['Its people','your own: it would come home, loyalty 100']);else{rows.push(['Born elsewhere','all of them, at first']);rows.push(['Loyalty to start','about 35, rising as they settle in']);}}
  if(p>0){const start=Math.max(now,ppRampEnd(S.nation,now)),end=start+ppRampDur(Math.max(0.1,popNow(S.nation,now)),p);rows.push(['Counted into your census',`by ${fmtTime(end)}${end-now>DAY?` on ${fmtDate(end)}`:''}`]);}
  if(!x.npc){const cap=ppcCapLeft(x,now);if(isFinite(cap))rows.push([`${esc(x.n.name)} may still lose today`,cpFmt(cap)]);}
  if(ct&&ct.cap){const f=ppFleeOf(x.id,now);if(f>0.005)rows.push(['Fled the siege',ppPct(f)+' of the capital']);}
  return `<div class="pp-atk"><p class="eyebrow">People</p><dl class="mp-dl">${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`;
}
targetPanel=(f=>function(T,cell,reach){
  let h=f.apply(this,arguments);try{
    /* the people line the first version added (people of the place) gives way to the card */
    h=h.replace(/<p class="hint pp-target">[\s\S]*?<\/p>/,'').replace('<div><dt>People living here</dt><dd>'+cpFmt(ppHex(T,cell))+'</dd></div>','');
    const card=ppcAttackCard(T,cell);if(card)h=h.replace('<div class="wr3-br-f"',card+'<div class="wr3-br-f"');if(card&&!h.includes('pp-atk'))h+=card;
  }catch(e){}return h;
})(targetPanel);

/* ── 13. lost lands, on the Nation page and on the map ── */
function ppcLostSection(x){
  if(!x||x.npc||S.mode!=='world')return '';let L;try{L=ppLostOf(x.id);}catch(e){return '';}if(!L.list.length)return '';
  return `<section class="st-card pp-lost-card" id="pp-lost" aria-labelledby="pp-lost-h"><h3 class="st-h" id="pp-lost-h">Lost lands</h3>
    <p class="hint">Cities ${esc(x.n.name)} founded that another nation holds now. ${cpFmt(L.abroad)} of your people live in them under another flag. Your armies fight ${Math.round((PP_LOST_ATT-1)*100)}% harder to take one back, and a city that comes home is glad of it.</p>
    <ul class="pp-lost">${L.list.map(q=>`<li><b>${esc(q.ct.nm)}</b>, held by ${esc(q.by.n.name)}: ${cpFmt(q.p)} people, ${ppPct(q.R.foreign)} still of ${esc(x.n.name)} <button type="button" class="btn ghost sm" data-act="pp-show" data-c="${q.ct.c}">Show on the map</button></li>`).join('')}</ul></section>`;
}
MAP_LAYERS.push({stage:'over',kinds:['main'],draw:M=>{
  if(S.mode!=='world'||!S.nation)return;let L;try{L=ppLostOf(myId(),M.T);}catch(e){return;}if(!L.list.length)return;const g=M.g;
  g.setLineDash([3/M.s,2.4/M.s]);g.lineWidth=2.2/M.s;g.strokeStyle=M.col.stamp;
  for(const q of L.list){g.beginPath();hexPath(g,q.ct.c,HEX_R-0.8);g.stroke();}g.setLineDash([]);
}});
document.addEventListener('click',e=>{const el=e.target.closest('[data-act="pp-show"]');if(!el)return;e.preventDefault();const c=+el.dataset.c;if(!Number.isInteger(c))return;try{S.mapSel=null;S.mapInspect=c;go('map');setTimeout(()=>{try{centerMain(c);updateMapPanel();redrawMaps();}catch(err){}},60);}catch(err){}});

/* ── 7 and 5. where the people live, and the people still being counted in ── */
function ppcWhereSection(x){
  if(!x||x.npc||(S.mode!=='world'&&S.mode!=='local'))return '';let T,Z;try{T=territory();Z=ppPlaces(T);}catch(e){return '';}const i=T.byId[x.id],h=i===undefined?null:Z.hold.get(i);if(!h)return '';
  const now=Date.now();let cities=0,nc=0;for(const v of Z.city.values())if(v.hi===i){cities+=v.p;nc++;}
  const rural=Math.max(0,h.P-cities-h.left),abroad=(()=>{try{return ppLostOf(x.id,T).abroad;}catch(e){return 0;}})(),tot=cities+rural+h.left+abroad||1;
  const seg=[['cities','In its '+nc+' '+(nc===1?'city':'cities'),cities],['rural','In the countryside',rural],['count','Still being counted in',h.left],['abroad','Abroad, in lost lands',abroad]].filter(s=>s[2]>0.0005);
  const C=ppcCounting(x.n,now);
  return `<section class="st-card pp-where" id="pp-where" aria-labelledby="pp-where-h"><h3 class="st-h" id="pp-where-h">Where your people live</h3>
    <div class="pp-bar" role="img" aria-label="${esc(seg.map(s=>s[1]+': '+cpFmt(s[2])).join('; '))}">${seg.map(s=>`<i class="pp-seg pp-seg-${s[0]}" style="width:${(s[2]/tot*100).toFixed(2)}%"></i>`).join('')}</div>
    <ul class="pp-where-l">${seg.map(s=>`<li><i class="pp-sw pp-seg-${s[0]}" aria-hidden="true"></i>${s[1]}: <b>${cpFmt(s[2])}</b></li>`).join('')}</ul>
    ${C?`<p class="hint">${cpFmt(C.left)} people taken in are still being counted into your census, all of them by ${esc(fmtTime(C.end))}${C.end-now>DAY?` on ${esc(fmtDate(C.end))}`:''}. The server lets a nation's count grow only so fast between saves.</p>`:''}</section>`;
}
NATION_SECTIONS.push(nvTag('people',(x)=>{try{return ppcWhereSection(x)+ppcLostSection(x);}catch(e){return '';}}));

/* ── 19. the People lens: a key in numbers, and the people under the pointer ── */
function ppcLensKey(){
  const P=(typeof lensPal!=='undefined'&&lensPal&&lensPal.ppl)||null;if(!P)return 'People on a hex';
  const lab=['under 50,000','50,000 to 200,000','200,000 to 800,000','800,000 to 3 million','over 3 million'];
  return `<span class="pp-lens-key">People on a hex: ${P.map((c,k)=>`<i style="background:${esc(c)}" title="${lab[k]}"></i>${lab[k]}`).join(' ')}</span>`;
}
{const k=MAP_LEGEND.findIndex(f=>String(f).includes('People on a hex: under 50,000')),nf=()=>lensKey()==='ppl'?`<span class="lg">${ppcLensKey()}</span>`:'';if(k>=0)MAP_LEGEND[k]=nf;else MAP_LEGEND.push(nf);}
MAP_TIP.push(ctx=>{
  if(ctx.kind==='mini'||ctx.kind==='atlas'||!(ctx.cell>=0&&ctx.cell<MAP.N)||lensKey()!=='ppl')return null;
  try{const T=mapTerr(ctx.kind),o=T.owner[ctx.cell];if(!(o>=0))return null;const p=ppHex(T,ctx.cell);if(!(p>0))return null;const ct=cityState(T).byCell.get(ctx.cell);
    return ct&&ct.hi===o?`${ct.nm}: ${cpFmt(p)} people`:`About ${cpFmt(p)} people live here`;}catch(e){return null;}
});

/* ── 1. the bell tells of people moving: lines in the nation's own record (log), read by the bell (NOTIF_K) ── */
const PPC_KIND={q:'with land taken in war',b:'with land handed over',raze:'as refugees from a razed city',sack:'as refugees from a sacked city',road:'turned out of a captured city',expel:'expelled from a city'};
function ppcLogMoves(n,items,now){
  if(!n||!Array.isArray(items)||!items.length)return;n.log=Array.isArray(n.log)?n.log:[];
  for(const it of items){const e=it.e;if(!e)continue;
    if(it.cut>0)n.log.unshift({t:now,k:'pplost',a:e.by||'',b:nameOf(e.by),c:Number.isInteger(e.c)?e.c:undefined,fx:cpFmt(it.cut)});
    else if(it.got>0)n.log.unshift({t:now,k:'ppgot',a:e.by||'',b:nameOf(e.by),c:Number.isInteger(e.c)?e.c:undefined,fx:cpFmt(it.got)+'|'+String(e.k||'')});}
  n.log=n.log.slice(0,60);
}
logLine=(f=>function(l,n){
  if(l&&l.k==='pplost')return `${l.fx||'Some'} people left ${n&&n.name||'the nation'} with land ${l.b||'another nation'} took${l.c!=null?' '+placePhrase(l.c):''}.`;
  if(l&&l.k==='ppgot'){const [amt,kd]=String(l.fx||'').split('|');return `${amt||'Some'} people came to ${n&&n.name||'the nation'} from ${l.b||'another nation'}${PPC_KIND[kd]&&kd!=='q'?', '+PPC_KIND[kd]:''}; they are counted into the census over the next hours.`;}
  if(l&&l.k==='ppin')return `${l.fx||'Its'} people came under ${n&&n.name||'the nation'}’s flag with ${l.a||'land'} taken from ${l.b||'the enemy'}.`;
  if(l&&l.k==='pphome')return `${l.a||'A city'} is home again, a city of ${n&&n.name||'the nation'}.`;
  return f.apply(this,arguments);
})(logLine);
Object.assign(ST_LOG,{pplost:['war','{fx} people left with land {b} took'],ppgot:['land','People came from {b}'],ppin:['war','{fx} people came with {a}, taken from {b}'],pphome:['land','{a} is home again']});
Object.assign(NOTIF_K,{pplost:'Census office',ppgot:'Census office',ppin:'Census office',pphome:'Census office',ppbreak:'Census office',pplet:'Census office',ppjoin:'Census office',ppsettle:'Census office'});

/* the bell: these lines of the nation's own record, as notices of the Census office (counted, and mutable in Settings) */
const PPC_BELL=['pplost','ppgot','ppin','pphome','ppbreak','pplet','ppjoin','ppsettle'];
NOTIF_SOURCES.push(n=>(n.log||[]).filter(l=>PPC_BELL.includes(l.k)).slice(0,8).map(l=>({t:l.t,k:l.k,kl:'Census office',txt:logLine(l,n,myId()),go:l.k==='pplost'||l.k==='ppin'?'map':'cities',...(Number.isInteger(l.c)?{dl:'hex:'+l.c}:{})})));
try{for(const k of PPC_BELL)BELL_ACT.add(k);}catch(e){}
{const g=['census','Census office: people moving',PPC_BELL];try{if(!NTF_GROUPS.some(x=>x[0]==='census'))NTF_GROUPS.push(g);}catch(e){}}

/* ── 5. the population figure: the people still being counted in, beside it ── */
factbook=(f=>function(n){
  const h=f.apply(this,arguments);try{if(!n||n.npc||n!==S.nation)return h;const C=ppcCounting(n,Date.now());if(!C||!(C.left>=0.0005))return h;
    const r=`<div><dt>Being counted in</dt><dd>+${esc(cpFmt(C.left))} by ${esc(fmtTime(C.end))} <span class="bar pp-cbar" aria-hidden="true"><i style="width:${(C.done*100).toFixed(1)}%"></i></span></dd></div>`;
    return h.replace(/(<div><dt>Population<\/dt><dd>[\s\S]*?<\/dd><\/div>)/,'$1'+r);}catch(e){return h;}
})(factbook);

/* ── 17. How to play: People of the place ── */
HELP_EXT.push({k:'people',t:'People of the place',body:()=>`<p>Your people live somewhere: in your cities, or in the countryside around them. When land changes hands, the people living on it go with it.</p>
<ul><li><b>A city’s people stay with it.</b> Take a city in war and its people become yours; lose one and they leave your count at once. A city whose people do not match its natural share of your nation (its <i>room</i>) drifts back towards it, by half the gap every ${PP_HALF} days, as people move between your places.</li>
<li><b>Counted in over hours.</b> People who come to you are counted into your census a little at a time, at most about a tenth of your nation a day; the Nation page shows how many are still to come, and by when.</li>
<li><b>Limits.</b> No nation loses more than ${Math.round(PP_DAYCAP*100)}% of its people a day this way, or falls below half a million. While a capital is besieged, up to ${Math.round(PP_FLEE*100)}% of its people flee to the rest of the nation.</li>
<li><b>Roots and loyalty.</b> A captured city remembers who founded it. Its people born elsewhere count as yours over a few weeks, and its loyalty, shown beside its name, counts in its mood. Sacking or renaming it costs loyalty; a charter, a garrison or time win it back. A city below ${PP_BREAK_AT} for three days breaks away as a free city.</li>
<li><b>Lost lands.</b> The cities you founded and lost are listed on your Nation page, and your armies fight ${Math.round((PP_LOST_ATT-1)*100)}% harder to take one back. A city that comes home is glad of it.</li>
<li><b>Free cities and settlements.</b> A free city belongs to no nation: court it with envoys, trade with it, buy it, or win it in a referendum. A dissolved nation leaves its cities as settlements; claim the hex and their people are yours.</li></ul>
<p>The attack panel says how many people live on a hex and what taking it would bring; the People lens on the map shades every hex by its people, and Statistics › People › Great cities ranks the region’s cities.</p>`});
{const c=HELP_CH.find(x=>x[0]==='land');if(c&&!c[2].includes('people')){const i=c[2].indexOf('pop');c[2].splice(i<0?c[2].length:i+1,0,'people');}}
HELP_SUM.people='Cities keep their people when they change hands; captured cities have roots and loyalty; free cities belong to no nation.';

/* ── 20. the Dispatch: breakaways, free cities joining, settlements, homecomings, and a capital emptying under siege ── */
Object.assign(DSP_LOG,{
  ppbreak:{sec:'world',w:7,kick:'Free cities',go:'map',h:['{A1} breaks away from {N}','{A1} declares itself a free city','{N} loses {A1}'],b:'The city of {A1} no longer answers to {N}. Its council has raised a flag of its own and declared {A1} a free city, belonging to no nation.'},
  pplet:{sec:'world',w:6,kick:'Free cities',go:'map',h:['{N} lets {A1} go','{A1} goes its own way, with {N}’s blessing'],b:'{N} has let {A1} go. The city is free now, and its neighbours are already sending envoys.'},
  ppjoin:{sec:'world',w:6,kick:'Free cities',go:'map',h:['{A1} joins {N}','The free city of {A1} is free no more'],b:'{A1}, until now a free city, has joined {N} {FX}. Its people are counted into the census of {N} over the coming hours.'},
  ppsettle:{sec:'society',w:5,kick:'Settlers',go:'map',h:['{N} settles {A1}','New life in old {A1}'],b:'Settlers from {N} have moved into {A1}, left behind when its nation was dissolved. The people who stayed are wary of the new flag.'},
  pphome:{sec:'front',w:7,kick:'Homecoming',go:'map',h:['{A1} comes home to {N}','Bells ring in {A1}','{N} welcomes {A1} home'],b:'{A1} is a city of {N} again. The old flag is back over the town hall, and people who fled are coming home.'}
});
DISPATCH_SOURCES.push(ctx=>{
  const out=[];let docs;try{docs=[...WR.docs.values()];}catch(e){return out;}
  for(const s of docs){if(s.st!=='on'||!(s.t>=ctx.from&&s.t<=ctx.to+SIEGE_MS)||ctx.now-s.t<SIEGE_MS/3)continue;
    const f=Math.round(PP_FLEE*Math.min(1,(ctx.now-s.t)/SIEGE_MS)*100);if(f<5)continue;
    out.push({t:Math.min(ctx.to,s.t+SIEGE_MS/3),sec:'world',h:`Exodus from ${s.cn||'the capital'} as the siege tightens`,b:`With the army of ${s.an||'the enemy'} at the gates, about ${f}% of the people of ${s.cn||'the capital'} have left for the rest of ${s.dn||'their nation'}, on foot, by cart and by anything that floats.`,who:[s.d,s.a],w:6,k:'ppx:'+s.id});}
  return out;
});

/* ───────── neighbours (29 November 2026): welcome baskets, newcomers' questions and civic honours ─────────
   Three things that keep a region a place where people look after each other, as it grows.
   Welcome baskets: a nation of the region at least WLB_GIVER old adds a parcel (WLB_AMT of timber, iron, goods or oil
   from its own stock, with a set phrase) to the basket of a nation in its first WLB_DAYS, from the newcomer's welcome
   line in the chat or the Region page's Newcomers card. The giver keeps what it gave (n.wlg [{to, k, m, t, s?}], shared,
   so the newcomer reads it as it reads diplomatic gifts); the newcomer's game takes in the parcels of the first WLB_MAX
   givers, once each (n.wlr [{f, k, m, t}]), and says who sent them. Nothing new is made: what a newcomer gets, a
   neighbour gave, so a basket is no way to make stock with second accounts. A giver fills WLB_DAY baskets a day, one for
   any newcomer; s marks a parcel whose newcomer was still playing WLB_STAY later (counted once, for civic honours).
   Questions: a nation in its first QA_AGE may send a line as a question to the region (functions/regionchat.js, rcPost
   q). It stands out, with Answer on it, and counts its answers (qn, qb the first to answer); one unanswered for QA_WAIT
   goes up to the World chat (rcAskUp: the asker's game asks, the region's other games a little later).
   Civic honours: points for helping others (CH_SRC: baskets given and newcomers who stayed, questions answered,
   newcomers greeted, gifts, wonder phases, peace, trade deals, allies admitted, recruits, Assembly laurels, dig finds
   given), each source capped, the ranks CH_RANKS, a title at three of them. The nation's own game counts them from its
   tallies (private) and keeps the total in n.chp (shared, and never lower than before), so others see the rank: beside
   its name in the chat, on its pages and in the region's civic table. They make no nation stronger. */
const WLB_AMT=20,WLB_MAX=5,WLB_DAY=3,WLB_DAYS=7*DAY,WLB_GIVER=3*DAY,WLB_STAY=5*DAY,WLB_KEEP=40,WLB_GOT=10;
const WLB_KINDS={timber:'Timber for the first houses',iron:'Iron for the first tools',goods:'Goods for the market stalls',oil:'Oil for the lamps'};
const WLB_MSG=['Welcome, neighbour!','Ask us anything in the chat.','From one nation of the region to another.','May your harvests be long and your edicts short.','We were new once too. Good luck!'];
const wlbSent=n=>Array.isArray(n&&n.wlg)?n.wlg:[];
const wlbGot=n=>Array.isArray(n&&n.wlr)?n.wlr:[];
const wlbNew=(x,now)=>!!x&&!x.npc&&!!x.n&&(x.n.founded||0)>now-WLB_DAYS;
const wlbDay=t=>new Date(t).toISOString().slice(0,10);
/* the parcels for nation id, as its neighbours' records hold them: the first WLB_MAX givers, each old enough when it gave,
   each parcel given in the newcomer's first week (a day's grace for a late save) */
function wlbFor(id,now){
  const x=findNation(id);if(!x||x.npc||!x.n)return [];
  const f0=x.n.founded||0,out=[];if(!f0)return out;
  for(const y of allNations()){
    if(!y||y.npc||!y.n||y.id===id)continue;const yf=y.n.founded||0;if(!yf)continue;
    for(const g of wlbSent(y.n))if(g&&g.to===id&&WLB_KINDS[g.k]&&g.t>=f0&&g.t<=f0+WLB_DAYS+DAY&&g.t<=now+DAY&&yf<=g.t-WLB_GIVER){out.push({f:y.id,nm:y.n.name,k:g.k,m:g.m,t:g.t});break;}
  }
  return out.sort((a,b)=>a.t-b.t).slice(0,WLB_MAX);
}
/* why this player cannot add to the basket of nation `to` now ('' when it can); n: its own record */
function wlbWhy(to,now,n){
  n=n||S.nation;now=now||Date.now();
  if(!n||n.npc||S.mode!=='world'||OBS||PV)return 'Welcome baskets are filled by the nations of a region.';
  const x=findNation(to);if(!x||x.npc||!x.n||x.me||to===myId())return 'Choose another nation.';
  if(!wlbNew(x,now))return `${x.n.name} is no longer new to the region.`;
  const f=n.founded||0;if(!(f>0&&f<=now-WLB_GIVER))return `Nations a few days old fill the baskets: yours can from ${fmtDate((f||now)+WLB_GIVER)}.`;
  if(wlbSent(n).some(g=>g&&g.to===to))return `You have already added to ${x.n.name}’s basket.`;
  if(wlbSent(n).filter(g=>g&&wlbDay(g.t)===wlbDay(now)).length>=WLB_DAY)return `You have filled ${WLB_DAY} baskets today. More tomorrow.`;
  if(wlbFor(to,now).length>=WLB_MAX)return `${x.n.name}’s basket is full: ${WLB_MAX} neighbours have added to it.`;
  return '';
}
const wlbShort=(n,k,now)=>{try{return num0(stockNow(n,now)[k])<WLB_AMT;}catch(e){return true;}};
/* the chooser's state: for whom, which parcel, which note, and where it is open (the chat's line or the Region page) */
const WLB_P={to:'',r:'',m:0,in:''};
function wlbGive(to,k,m){
  const now=Date.now(),why=wlbWhy(to,now);if(why){toast(why);return false;}
  if(!WLB_KINDS[k]||!(Number.isInteger(m)&&m>=0&&m<WLB_MSG.length))return false;
  if(wlbShort(S.nation,k,now)){toast(`You need ${WLB_AMT} ${k} to give, and have less.`);return false;}
  const n=clone(S.nation);n._wlb={to,k,m};commit(n);render();try{rgcPaint();}catch(e){}
  return true;
}
/* the gift, paid inside the commit as other gifts are: out of the giver's stock, into its record */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n)return [];const q=n._wlb;delete n._wlb;if(!q||n.npc)return [];
  const why=wlbWhy(q.to,now,n);if(why)return [why];
  const st=stockNow(n,now);if(num0(st[q.k])<WLB_AMT)return [`You need ${WLB_AMT} ${q.k} to give, and have less.`];
  const x=findNation(q.to),nm=x&&x.n?x.n.name:'the newcomer';
  st[q.k]=num0(st[q.k])-WLB_AMT;n.stock=roundStock(st);n.stockAt=now;
  n.wlg=wlbSent(n).filter(g=>g&&now-g.t<60*DAY).concat({to:q.to,k:q.k,m:q.m,t:now}).slice(-WLB_KEEP);
  n.gw={...(n.gw||{})};try{n.gw[q.to]=alGiftGw(n.gw[q.to],q.to);}catch(e){}
  gbBump(n,'wlg',1,now);
  n.log=n.log||[];n.log.unshift({t:now,k:'wlgive',a:q.to,b:nm,fx:q.k});n.log=n.log.slice(0,60);
  return [`${WLB_KINDS[q.k]} is in ${nm}’s welcome basket. They will see it came from you.`];
});
/* the newcomer's side: parcels not yet taken in */
function wlbDue(n,now){
  if(!n||n.npc||S.mode!=='world'||OBS||PV)return [];const me=myId();if(!me||!((n.founded||0)>now-WLB_DAYS-2*DAY))return [];
  const had=new Set(wlbGot(n).map(g=>g.f));if(had.size>=WLB_MAX)return [];
  return wlbFor(me,now).filter(g=>!had.has(g.f)).slice(0,WLB_MAX-had.size);
}
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc)return [];let due;try{due=wlbDue(n,now);}catch(e){return [];}if(!due.length)return [];
  const st=stockNow(n,now);
  for(const g of due)st[g.k]=stockLimit(n,g.k,num0(st[g.k])+WLB_AMT,st[g.k]);
  n.stock=roundStock(st);n.stockAt=now;
  n.wlr=wlbGot(n).concat(due.map(g=>({f:g.f,k:g.k,m:g.m,t:g.t}))).slice(-WLB_GOT);
  n.gw={...(n.gw||{})};for(const g of due)try{n.gw[g.f]=alGiftGw(n.gw[g.f],g.f);}catch(e){}
  gbBump(n,'wlget',due.length,now);
  n.log=n.log||[];for(const g of due)n.log.unshift({t:now,k:'wlget',a:g.f,b:g.nm,fx:g.k});n.log=n.log.slice(0,60);
  return due.map(g=>`${g.nm} put ${WLB_AMT} ${g.k} in your welcome basket: “${WLB_MSG[g.m]||WLB_MSG[0]}”`);
});
/* a parcel whose newcomer still plays WLB_STAY on is counted once for the giver's civic honours */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||S.mode!=='world'||!Array.isArray(n.wlg)||!n.wlg.some(g=>g&&!g.s&&now-g.t>=WLB_STAY))return [];
  let k=0;n.wlg=n.wlg.map(g=>{if(!g||g.s||now-g.t<WLB_STAY)return g;let x=null;try{x=findNation(g.to);}catch(e){}
    if(!x||x.npc||!x.n||!(dormLast(x.n)>=g.t+WLB_STAY))return g;k++;return {...g,s:1};});
  if(k)gbBump(n,'wls',k,now);return [];
});
/* a newcomer's game looks for new parcels now and then, so they arrive without waiting for another save */
setInterval(()=>{try{const n=S.nation,now=Date.now();if(!n||document.hidden||!wlbDue(n,now).length)return;commit(clone(n));render();try{rgcPaint();}catch(e){}}catch(e){}},45000);
NORM_HOOKS.push((n,d)=>{
  const id=v=>typeof v==='string'&&v.length>0&&v.length<=200,tm=v=>typeof v==='number'&&isFinite(v)&&v>0,mi=v=>Number.isInteger(v)&&v>=0&&v<WLB_MSG.length;
  if(Array.isArray(d.wlg)){const a=d.wlg.filter(g=>g&&id(g.to)&&WLB_KINDS[g.k]&&mi(g.m)&&tm(g.t)).slice(-WLB_KEEP).map(g=>Object.assign({to:g.to,k:g.k,m:g.m,t:g.t},g.s?{s:1}:{}));if(a.length)n.wlg=a;}
  if(Array.isArray(d.wlr)){const a=d.wlr.filter(g=>g&&id(g.f)&&WLB_KINDS[g.k]&&mi(g.m)&&tm(g.t)).slice(-WLB_GOT).map(g=>({f:g.f,k:g.k,m:g.m,t:g.t}));if(a.length)n.wlr=a;}
  if(Number.isInteger(d.chp)&&d.chp>0&&d.chp<=1e6)n.chp=d.chp;
});
/* the chooser: four parcels, a note, and the button */
function wlbPicker(to,nm,where){
  const now=Date.now(),q=WLB_P,ok=q.to===to&&q.in===where;
  return `<div class="wlb-ask" role="group" aria-label="A parcel for ${esc(nm)}"><p>Add a parcel to <b>${esc(nm)}</b>’s welcome basket: ${WLB_AMT} of one thing, from your own stock.</p>
    <div class="wlb-kinds" role="group" aria-label="What to give">${Object.entries(WLB_KINDS).map(([k,l])=>{const low=wlbShort(S.nation,k,now);
      return `<button type="button" class="wlb-k" data-wlb="k" data-k="${k}" aria-pressed="${ok&&q.r===k}"${low?' disabled':''}><b>${esc(l)}</b><span class="hint">${WLB_AMT} ${k}${low?' · you have too little':''}</span></button>`;}).join('')}</div>
    <label class="wlb-ml" for="wlb-m-${where}">With a note</label><select class="input" id="wlb-m-${where}" data-wlbm="1">${WLB_MSG.map((t,j)=>`<option value="${j}"${ok&&q.m===j?' selected':''}>${esc(t)}</option>`).join('')}</select>
    <div class="row"><button type="button" class="btn small solid" data-wlb="go"${ok&&q.r?'':' disabled'}>Add it to the basket</button><button type="button" class="btn ghost small" data-wlb="no">Cancel</button></div></div>`;
}
const wlbRepaint=()=>{if(WLB_P.in==='rgc'){try{rgcPaint();}catch(e){}}else render();};
function wlbClose(){const was=WLB_P.in;Object.assign(WLB_P,{to:'',r:'',m:0,in:''});if(was==='rgc'){if(RGC.ask&&RGC.ask.k==='wlb')RGC.ask=null;try{rgcPaint();}catch(e){}}else render();}
document.addEventListener('click',e=>{
  const t=e.target,el=t.closest&&t.closest('[data-wlb],[data-rgc="wlb"],[data-act="wlb-open"],[data-act="wlb-thanks"]');if(!el)return;
  if(el.dataset.rgc==='wlb'){const to=el.dataset.to||'',why=wlbWhy(to);if(why){toast(why);return;}
    Object.assign(WLB_P,{to,r:'',m:0,in:'rgc'});RGC.menu='';RGC.ask={k:'wlb',id:el.dataset.id||''};rgcPaint();
    const b=document.querySelector('#rgc-list .wlb-k:not(:disabled)');if(b)b.focus({preventScroll:true});return;}
  if(el.dataset.act==='wlb-open'){const to=el.dataset.id||'',why=wlbWhy(to);if(why){toast(why);return;}
    Object.assign(WLB_P,{to,r:'',m:0,in:'rgn'});render();const b=document.querySelector('.rgn-wlbp .wlb-k:not(:disabled)');if(b)b.focus({preventScroll:true});return;}
  if(el.dataset.act==='wlb-thanks'){const L=wlbGot(S.nation).map(g=>{const x=findNation(g.f);return x?x.n.name:'';}).filter(Boolean);
    if(!rgcOn()){toast('The region chat needs a connection to the region.');return;}
    rgcHome();RGC.draft=`Thank you for the welcome basket, ${L.map(nm=>'@'+nm).join(', ')}!`;RGC.foot='';RGC.stick=true;RGC.tab='region';rgcOpen(true);if(RGC.tab!=='region')rgcSetTab('region');
    const f=document.getElementById('rgc-x');if(f){f.value=RGC.draft;f.focus();}return;}
  const a=el.dataset.wlb;
  if(a==='k'){WLB_P.r=el.dataset.k||'';wlbRepaint();const b=document.querySelector(`.wlb-k[data-k="${CSS.escape(WLB_P.r)}"]`);if(b)b.focus({preventScroll:true});}
  else if(a==='no')wlbClose();
  else if(a==='go'){if(wlbGive(WLB_P.to,WLB_P.r,WLB_P.m))wlbClose();}
});
document.addEventListener('change',e=>{const el=e.target;if(el&&el.matches&&el.matches('[data-wlbm]'))WLB_P.m=Math.max(0,Math.min(WLB_MSG.length-1,parseInt(el.value,10)||0));});
/* the newcomer's own card on the Region page: who filled the basket, and a line of thanks */
function wlbMineCard(now){
  const n=S.nation;if(!n||n.npc||OBS||S.mode!=='world'||!((n.founded||0)>now-WLB_DAYS-2*DAY))return '';
  const got=wlbGot(n);
  const rows=got.map(g=>{const x=findNation(g.f);return `<li><span class="mflag">${x?flagSVG(x.n.flag,'Flag of '+x.n.name):''}</span><span class="rgn-nw-n">${x?nationLink(x.id,x.n.name,false):'A former neighbour'}<span class="hint">${WLB_AMT} ${esc(g.k)} · “${esc(WLB_MSG[g.m]||WLB_MSG[0])}”</span></span></li>`;}).join('');
  return `<section class="rgn-card rgn-wlb" aria-labelledby="rgn-wlb-h"><p class="eyebrow">Welcome basket</p><h2 class="h3" id="rgn-wlb-h">${got.length?`From ${got.length} ${got.length===1?'neighbour':'neighbours'}`:'Your welcome basket'}</h2>
    ${rows?`<ul class="rgn-nw">${rows}</ul><button type="button" class="btn ghost sm" data-act="wlb-thanks">Thank them in the chat</button>`:`<p class="muted">In your first week, nations of ${esc(REGION)} can put a parcel in your basket. Say hello in the region chat: neighbours who know you are there are the ones who give.</p>`}</section>`;
}

/* ── newcomers' questions ── */
const QA_AGE=7*DAY,QA_WAIT=15*60000,QA_LATE=3*60000,QA_MAX=DAY,QA_TRIED=new Map(),QA_TOLD=new Set();
const QA_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9.4 9.3a2.7 2.7 0 1 1 3.7 2.5c-.7.3-1.1.9-1.1 1.6v.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="17" r="1.15" fill="currentColor"/></svg>';
/* may this player send a question: a nation in its first week, writing in its region */
function qaCan(){const n=S.nation;return !!n&&!n.npc&&!OBS&&!PV&&S.mode==='world'&&(n.founded||0)>Date.now()-QA_AGE&&!rgcWrite();}
/* the toggle above the writing box, on the Region tab, while the player may ask */
function qaFoot(){
  const f=RGC.dock&&RGC.dock.querySelector('#rgc-foot');if(!f)return;const form=f.querySelector('#rgc-form'),ta=f.querySelector('#rgc-x');let bar=f.querySelector('#rgc-nqa');
  const on=rgcTab()==='region'&&!rgcAway()&&!!form&&qaCan()&&!RGC.re;
  const root=document.documentElement;
  if(!on){if(bar)bar.remove();root.classList.remove('rgc-nqa-on');RGC.q=false;if(ta&&ta.dataset.qph){ta.placeholder=ta.dataset.qph;delete ta.dataset.qph;}return;}
  if(!bar){bar=document.createElement('div');bar.id='rgc-nqa';bar.className='rgc-nqa';form.parentNode.insertBefore(bar,form);}
  const k=RGC.q?'1':'0';
  if(bar.dataset.k!==k){bar.dataset.k=k;bar.innerHTML=`<button type="button" class="rgc-nqab" data-rgc="qa" aria-pressed="${!!RGC.q}">${QA_SVG}<span>${RGC.q?'Asking the region':'Ask the region'}</span></button><span class="hint">${RGC.q?'Your line goes out as a question that stands out. With no answer in 15 minutes, it goes to the World chat too.':'New here? Send your line as a question.'}</span>`;}
  if(ta){if(RGC.q){if(!ta.dataset.qph)ta.dataset.qph=ta.placeholder;ta.placeholder='Ask the region a question…';}else if(ta.dataset.qph){ta.placeholder=ta.dataset.qph;delete ta.dataset.qph;}}
  /* the bar makes the writing box taller: a notice over the drawer (full screen, or a phone) stands that much higher */
  root.classList.add('rgc-nqa-on');const hh=bar.offsetHeight;if(hh>0)root.style.setProperty('--rgc-nqa',(hh+6)+'px');
}
rgcFoot=(f=>function(){f.apply(this,arguments);try{qaFoot();}catch(e){}})(rgcFoot);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-rgc="qa"]');if(!el)return;RGC.q=!RGC.q;qaFoot();const t=document.getElementById('rgc-x');if(t)t.focus({preventScroll:true});});
/* a question line: marked, with its answers counted and Answer on it */
rgcLine=(f=>function(m,run,by,me,mod,memo){
  if(!m||!m.q||m.sys||m.tm||m.ally)return f.apply(this,arguments);
  let h=f.call(this,m,false,by,me,mod,memo);
  try{
    const mine=m.a===me,wd=!!m.w,R=wd&&m.qr&&REG_BY_ID[m.qr.reg]?REG_BY_ID[m.qr.reg]:null;
    const chip=`<p class="rgc-nqh">${QA_SVG}<span>${R?`A newcomer’s question, from ${esc(R.name)}`:mine?'Your question to the region':'A newcomer’s question'}</span></p>`;
    const st=m.qn>0?`<span class="rgc-nqs ok">${m.qb&&m.qb.nm?`Answered by ${esc(m.qb.nm)}${m.qn>1?` and ${m.qn-1} more`:''}`:`${m.qn} ${m.qn===1?'answer':'answers'}`}</span>`
      :m.up&&!wd?'<span class="rgc-nqs">No answer here yet, so it is in the World chat too</span>':'<span class="rgc-nqs">Waiting for an answer</span>';
    const can=!mine&&!OBS&&!rgcWrite();
    const bar=`<div class="rgc-nqb">${st}${can?`<button type="button" class="btn ghost small" data-rgc="reply" data-id="${esc(m.id)}">Answer</button>`:''}</div>`;
    h=h.replace('<li class="rgc-l','<li class="rgc-l rgc-nq');
    const i=h.indexOf('<p class="rgc-lh">');if(i>=0)h=h.slice(0,i)+chip+h.slice(i);
    const j=h.lastIndexOf('</li>');if(j>0)h=h.slice(0,j)+bar+h.slice(j);
  }catch(e){}
  return h;
})(rgcLine);
/* a question no one has answered goes up to the World chat: the asker's game asks once the wait is over, the region's
   other games a little later (each at its own moment), in case the asker has gone; each asks once in five minutes */
function qaTick(){
  try{
    if(!RGC.reg||rgcAway()||OBS||PV||!S.nation||S.mode!=='world')return;const me=myId(),now=Date.now();
    for(const m of RGC.list){
      if(!m.q||m.qn>0||m.up)continue;const age=now-m.t,tried=QA_TRIED.get(m.id)||0;
      if(age<QA_WAIT||age>QA_MAX||now-tried<5*60000)continue;
      if(m.a!==me&&age<QA_WAIT+QA_LATE+hash(m.id+':'+me)%60000)continue;
      QA_TRIED.set(m.id,now);
      rgcCivic({op:'rcAskUp',id:m.id}).then(r=>{if(r&&r.id&&m.a===me)toast('No one had answered your question yet, so it has gone to the World chat as well. You will hear when someone answers.');},()=>{});
      break;
    }
  }catch(e){}
}
setInterval(qaTick,30000);
/* a newcomer's question that arrives while the player is not reading the region chat: a notice, once */
function qaNote(fresh){
  if(OBS||!S.nation||RGC.open&&!document.hidden&&rgcTab()==='region')return;
  const me=myId(),now=Date.now(),q=fresh.filter(m=>m.q&&m.a!==me&&!m.qn&&now-m.t<10*60000&&!QA_TOLD.has(m.id));if(!q.length)return;
  for(const m of q)QA_TOLD.add(m.id);const m=q[q.length-1];
  toast({m:`A newcomer asks the region: “${String(m.x).slice(0,120)}” Open the chat to answer.`,k:'qa'});
}
rgcCastNote=(f=>function(fresh){f.apply(this,arguments);try{qaNote(fresh);}catch(e){}})(rgcCastNote);
/* what the chat counts for civic honours is kept at once, not at the next thing the player does */
const qaKeep=()=>setTimeout(()=>{try{if(S.nation&&!S.nation.npc&&!OBS&&!PV)commit(clone(S.nation));}catch(e){}},50);
/* greeting newcomers in the chat: counted once for each, on this device */
function qaWelc(mn){
  try{const me=myId(),k='edictum.welc.'+me;let L=[];try{L=JSON.parse(localStorage.getItem(k)||'[]');if(!Array.isArray(L))L=[];}catch(e){L=[];}
    const now=Date.now(),hit=mn.filter(id=>id!==me&&!L.includes(id)&&RGC.list.some(l=>l.sys==='found'&&l.a===id&&now-l.t<WLB_DAYS));
    if(!hit.length)return;for(const id of hit)achPend('welc');qaKeep();try{localStorage.setItem(k,JSON.stringify(L.concat(hit).slice(-200)));}catch(e){}}catch(e){}
}

/* ── civic honours ── */
const CH_SRC=[
  ['wlg','Welcome baskets filled',5,40,n=>tallyOf(n,'wlg')],
  ['wls','Newcomers you welcomed who stayed',5,40,n=>tallyOf(n,'wls')],
  ['qans','Newcomers’ questions answered',4,50,n=>tallyOf(n,'qans')],
  ['welc','Newcomers greeted in the chat',2,50,n=>tallyOf(n,'welc')],
  ['gft','Diplomatic gifts sent',1,60,n=>tallyOf(n,'gft')],
  ['gfr','Gifts answered with thanks',1,60,n=>tallyOf(n,'gfr')],
  ['wndr','Wonder phases you helped finish',3,60,n=>tallyOf(n,'log:wndr')],
  ['damr','Shares in the Great Dam',2,20,n=>tallyOf(n,'log:damr')],
  ['peace','Peace made',3,20,n=>tallyOf(n,'log:peace')],
  ['trade','Trade deals signed',1,40,n=>tallyOf(n,'log:trade')],
  /* each nation once (the tally's aladmit:<id>), as Open Doors counts them: admitting the same one again earns nothing */
  ['ally','Nations admitted to your alliance',2,25,n=>Object.keys((n&&n.tly)||{}).filter(k=>k.startsWith('aladmit:')).length],
  ['rc','Players recruited',8,25,n=>rcCount(n)],
  ['lau','Commended by the Assembly',10,10,n=>tallyOf(n,'asm:lau')],
  ['dig','Dig finds given and digs shared',2,25,n=>{const c=(n&&n.dgc)||{};return num0(c.g)+num0(c.j);}]];
const CH_RANKS=[['Resident',0,'Every nation starts here. Help a neighbour and it shows.'],['Citizen',10,'Known in the region for more than its borders.'],
  ['Good Neighbour',40,'The kind of nation a newcomer is glad to find next door.'],['Trusted Neighbour',100,'Others in the region count on it.'],
  ['Benefactor',220,'It gives more than it takes, and the region knows it.'],['Patron of the Region',400,'Few nations have done as much for those around them.'],
  ['Pillar of the Region',700,'The region would not be the same without it.']];
const CH_TITLES={2:'t-goodneighbour',4:'t-benefactor',6:'t-pillar'};
Object.assign(UNLOCKS,{'t-goodneighbour':{k:'title',n:'the Good Neighbour',src:'civic'},'t-benefactor':{k:'title',n:'the Benefactor',src:'civic'},'t-pillar':{k:'title',n:'the Pillar of the Region',src:'civic'}});
function chParts(n){return CH_SRC.map(([k,l,p,cap,f])=>{let c=0;try{c=Math.max(0,Math.floor(num0(f(n))));}catch(e){}return {k,l,p,cap,c,pts:Math.min(c,cap)*p};});}
function chPoints(n){if(!n||n.npc)return 0;return chParts(n).reduce((s,q)=>s+q.pts,0);}
/* a nation's points: its own live, another's as its record keeps them */
const chOfX=x=>!x||x.npc||!x.n?0:x.me||x.n===S.nation?Math.max(chPoints(x.n),x.n.chp|0):Math.max(0,x.n.chp|0);
function chRank(p){let i=0;for(let j=0;j<CH_RANKS.length;j++)if(p>=CH_RANKS[j][1])i=j;const R=CH_RANKS[i],N=CH_RANKS[i+1]||null;
  return {i,name:R[0],blurb:R[2],at:R[1],next:N?{name:N[0],at:N[1]}:null,pct:N?Math.max(0,Math.min(100,(p-R[1])/(N[1]-R[1])*100)):100};}
const chTier=i=>i>=5?3:i>=3?2:1;
const CH_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.2 20.6C6.7 19.8 3.6 16 3.6 11.4c0-1.6.4-3.1 1.1-4.4M12.8 20.6c4.5-.8 7.6-4.6 7.6-9.2 0-1.6-.4-3.1-1.1-4.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><g fill="currentColor"><ellipse cx="4.9" cy="8.3" rx="1" ry="2" transform="rotate(-18 4.9 8.3)"/><ellipse cx="4.4" cy="12.6" rx="1" ry="2" transform="rotate(-40 4.4 12.6)"/><ellipse cx="6.4" cy="16.6" rx="1" ry="2" transform="rotate(-62 6.4 16.6)"/><ellipse cx="9.4" cy="19.4" rx="1" ry="2" transform="rotate(-80 9.4 19.4)"/><ellipse cx="19.1" cy="8.3" rx="1" ry="2" transform="rotate(18 19.1 8.3)"/><ellipse cx="19.6" cy="12.6" rx="1" ry="2" transform="rotate(40 19.6 12.6)"/><ellipse cx="17.6" cy="16.6" rx="1" ry="2" transform="rotate(62 17.6 16.6)"/><ellipse cx="14.6" cy="19.4" rx="1" ry="2" transform="rotate(80 14.6 19.4)"/><circle cx="12" cy="20.8" r="1.2"/></g></svg>';
const chMarkHTML=(i,big)=>i>0?`<i class="ch-mk ch-t${chTier(i)}${big?' lg':''}" role="img" aria-label="Civic honours: ${esc(CH_RANKS[i][0])}" title="Civic honours: ${esc(CH_RANKS[i][0])}">${CH_SVG}</i>`:'';
/* the nation's own game keeps its total in its record, never lower; a new rank is told and noted in the log */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name)return [];
  const p=chPoints(n),was=n.chp|0;if(p<=was)return [];
  n.chp=p;const a=chRank(was).i,b=chRank(p).i;if(b<=a)return [];
  n.log=n.log||[];n.log.unshift({t:now,k:'civic',a:String(b)});n.log=n.log.slice(0,60);
  return [`Civic honours: you are now ${b===1?'a Citizen':'a '+CH_RANKS[b][0]} of ${REGION}. See Achievements › Civic honours.`];
});
UNLOCK_SOURCES.push({earned:n=>{if(!n||n.npc)return [];const r=chRank(Math.max(n.chp|0,n.tly?chPoints(n):0)).i;return Object.entries(CH_TITLES).filter(([i])=>r>=+i).map(([,id])=>id);},
  how:id=>{const e=Object.entries(CH_TITLES).find(([,u])=>u===id);return e?`Reach ${CH_RANKS[+e[0]][0]} in civic honours (${CH_RANKS[+e[0]][1]} points): welcome newcomers, answer their questions, give, make peace and build with the region.`:null;}});
/* beside a name in the region chat, from Good Neighbour up */
rgcBadges=(f=>function(x,memo){const had=!!memo&&memo.has(x.id);let h=f.apply(this,arguments);if(had)return h;
  try{const i=chRank(chOfX(x)).i;if(i>=2){h+=chMarkHTML(i);if(memo)memo.set(x.id,h);}}catch(e){}return h;})(rgcBadges);
/* a neighbour's new rank draws its lines in the chat again, as a new prestige rank does (rgcPaint keeps the signature) */
rgcWhoSig=(f=>function(){let h=f.apply(this,arguments);
  try{const by=new Map(allNations().map(x=>[x.id,x])),seen=new Set();for(const m of rgcCh().list){if(m.tm||seen.has(m.a))continue;seen.add(m.a);const x=by.get(m.a);if(x&&!x.npc)h+=';'+m.a+'~'+chRank(chOfX(x)).i;}}catch(e){}return h;})(rgcWhoSig);
/* on the Nation page and other players' pages, under the honours */
achSummary=(f=>function(x,me){const h=f.apply(this,arguments);
  try{if(!x||!x.n||x.n.npc)return h;const p=chOfX(x.me||x.n===S.nation?{...x,me:true,n:S.nation}:x),R=chRank(p);if(p<=0&&!x.me&&x.n!==S.nation)return h;
    return h+`<p class="ch-sum">${chMarkHTML(R.i)||CH_SVG.replace('<svg','<svg class="ch-mk ch-none"')}<span>Civic honours: <b>${esc(R.name)}</b> · ${fmt0(p)} ${p===1?'point':'points'}</span></p>`;}catch(e){return h;}})(achSummary);
/* the Achievements page: a panel after the prestige, and the region's civic table after the prestige table */
function chPanel(x){
  const me=!!x.me,p=chOfX(x),R=chRank(p),parts=me?chParts(S.nation):[];
  const src=me?`<ul class="ch-src">${parts.map(q=>`<li><span>${esc(q.l)}<span class="hint"> · ${q.p} ${q.p===1?'point':'points'} each${q.c>q.cap?`, the first ${q.cap} count`:''}</span></span><span class="num">${fmt0(q.c)}</span><b class="num">${fmt0(q.pts)}</b></li>`).join('')}</ul>`:'';
  return `<section class="ch-panel" id="ach-civic" aria-labelledby="ch-h"><div class="ch-top"><span class="ch-crest">${chMarkHTML(Math.max(1,R.i),true)}</span><div class="ch-hd"><p class="eyebrow">Civic honours</p><h2 class="h3" id="ch-h">${esc(R.name)}</h2>
    <p class="hint"><b class="num">${fmt0(p)}</b> civic ${p===1?'point':'points'}${R.next?` · ${fmt0(R.next.at-p)} to ${esc(R.next.name)}`:' · the top of the ladder'}</p>${R.next?`<span class="bar"><i style="width:${R.pct.toFixed(1)}%"></i></span>`:''}</div></div>
    <p class="ch-why">${me?'Points for helping others: filling newcomers’ welcome baskets, answering their questions, greeting them, gifts, wonders built together, peace, trade and allies. They make no nation stronger; they show who the region can count on.':`${esc(R.blurb)}`}</p>
    ${src}<ol class="ch-ladder" aria-label="The ranks">${CH_RANKS.map((r,i)=>`<li class="${i<=R.i?'on':''}${i===R.i?' cur':''}"${i===R.i?' aria-current="true"':''}>${chMarkHTML(i)}<span>${esc(r[0])}</span><span class="hint num">${fmt0(r[1])}</span>${CH_TITLES[i]?`<span class="hint">· title ${esc(UNLOCKS[CH_TITLES[i]].n)}</span>`:''}</li>`).join('')}</ol></section>`;
}
function chTable(id){
  const L=allNations().filter(x=>x&&!x.npc&&x.n&&!isDormant(x.n)).map(x=>({x,p:chOfX(x)})).filter(r=>r.p>0).sort((a,b)=>b.p-a.p||String(a.x.n.name).localeCompare(String(b.x.n.name))).slice(0,15);
  return `<section class="section ch-tsec"><h2 class="h2">Civic table</h2><p class="muted" style="margin-bottom:14px">The nations of ${esc(REGION)} the others count on most, by civic honours.</p>
    ${L.length?`<div class="tbl-wrap"><table class="tbl ch-tbl"><thead><tr><th>#</th><th>Nation</th><th>Rank</th><th class="num">Points</th></tr></thead><tbody>${L.map((r,k)=>`<tr${r.x.me||r.x.id===id?' class="me"':''}><td>${k+1}</td><td>${nationLink(r.x.id,r.x.n.name,!!r.x.me)}</td><td>${chMarkHTML(chRank(r.p).i)} ${esc(chRank(r.p).name)}</td><td class="num">${fmt0(r.p)}</td></tr>`).join('')}</tbody></table></div>`
      :'<p class="hint">No nation has earned civic honours here yet. Fill a newcomer’s welcome basket to be the first.</p>'}</section>`;
}
VIEWS_EXT.achievements=(f=>function(now){
  const h=f.apply(this,arguments);if(!h||!S.nation)return h;
  try{let x={id:myId(),n:S.nation,me:true};if(S.achFor&&S.achFor!==myId()){const y=findNation(S.achFor);if(y&&!y.npc)x=y;}
    const at=h.indexOf('<div class="ach-strips">'),panel=chPanel(x);
    return (at>0?h.slice(0,at)+panel+h.slice(at):h+panel)+chTable(x.id);}catch(e){return h;}
})(VIEWS_EXT.achievements);
/* achievements for all three */
achDef('soc','soc-wb1','b','A Basket at the Door','Add a parcel to a newcomer’s welcome basket.',1,x=>aTP(x,'wlg'),{fm:'bool'});
achDef('soc','soc-wb10','s','Welcome Committee','Add to the welcome baskets of 10 newcomers.',10,x=>aTP(x,'wlg'));
achDef('soc','soc-wb25','g','Never a Stranger','Add to the welcome baskets of 25 newcomers.',25,x=>aTP(x,'wlg'));
achDef('soc','soc-wbget','b','Open Arms','Receive a parcel in your welcome basket from a neighbour.',1,x=>aTP(x,'wlget'),{fm:'bool'});
achDef('soc','soc-qask','b','No Silly Questions','Ask your region a question in your first week.',1,x=>aTP(x,'qask'),{fm:'bool'});
achDef('soc','soc-qans','b','Show Them the Ropes','Answer a newcomer’s question in the chat.',1,x=>aTP(x,'qans'),{fm:'bool'});
achDef('soc','soc-qans25','s','The Region’s Helpline','Answer 25 questions from newcomers.',25,x=>aTP(x,'qans'));
achDef('soc','soc-ch2','b','Next Door to Everyone','Reach Good Neighbour in civic honours.',1,x=>achYes(chRank(chOfX(x)).i>=2),{fm:'bool'});
achDef('soc','soc-ch4','s','Benefactor of the Region','Reach Benefactor in civic honours.',1,x=>achYes(chRank(chOfX(x)).i>=4),{fm:'bool'});
achDef('soc','soc-ch6','g','Pillar of the Region','Reach Pillar of the Region, the top of civic honours.',1,x=>achYes(chRank(chOfX(x)).i>=6),{fm:'bool'});
/* the bell, and the portal's statistics */
NOTIF_SOURCES.push(n=>(n.log||[]).filter(l=>l.k==='wlget').map(l=>({t:l.t,k:'wlget',kl:'Welcome basket',txt:`${l.b||'A neighbour'} put ${WLB_AMT} ${WLB_KINDS[l.fx]?l.fx:'of something'} in your welcome basket.`,go:'region'})));
NOTIF_SOURCES.push(n=>(n.log||[]).filter(l=>l.k==='civic'&&CH_RANKS[+l.a]).map(l=>({t:l.t,k:'civic',kl:'Civic honours',txt:`You are now ${+l.a===1?'a Citizen':'a '+CH_RANKS[+l.a][0]} of the region in civic honours.`,go:'achievements'})));
if(typeof ST_LOG==='object')Object.assign(ST_LOG,{wlgive:['dip','Filled the welcome basket of {b}'],wlget:['dip','Was given a welcome parcel by {b}'],civic:['other','Rose in civic honours']});
if(typeof ST_LAST==='object')Object.assign(ST_LAST,{wlgive:'Filled a welcome basket',wlget:'Was given a welcome parcel',civic:'Rose in civic honours'});
HELP_EXT.push({k:'neighbours',t:'Neighbours and newcomers',body:n=>`<p><b>Welcome baskets.</b> When a nation is founded, the region chat welcomes it. In its first week, any nation of the region that is at least three days old can add a parcel to its <b>welcome basket</b>: ${WLB_AMT} timber, iron, goods or oil from its own stock, with a short note. Use <b>Add to the welcome basket</b> on the welcome line in the chat, or on the Region page’s Newcomers card. A basket holds parcels from ${WLB_MAX} neighbours; each nation fills up to ${WLB_DAY} baskets a day.</p>
  <p><b>Ask the region.</b> In your first week, the button above the region chat’s writing box sends your line as a <b>question</b>. It stands out for everyone, with an Answer button. If no one answers within 15 minutes, it goes to the World chat too, where the Ambassadors keep an eye out.</p>
  <p><b>Civic honours.</b> Helping others earns civic points: welcome baskets (and more when the newcomer stays), questions answered, newcomers greeted, gifts, wonder phases, peace, trade deals, allies admitted, recruits and Assembly commendations. They rise through ${CH_RANKS.length} ranks, from ${CH_RANKS[0][0]} to ${CH_RANKS[CH_RANKS.length-1][0]}, with a title at ${list(Object.keys(CH_TITLES).map(i=>CH_RANKS[+i][0]))}. From Good Neighbour up, a small wreath stands beside your name in the chat. Civic honours make no nation stronger: Achievements › Civic honours shows where your points come from, and the region’s civic table.</p>`});
for(const [k,v] of Object.entries({'Add to the welcome basket':'Ajouter au panier de bienvenue','Add to the basket':'Ajouter au panier','Add it to the basket':'L’ajouter au panier','With a note':'Avec un mot',
  'Ask the region':'Demander à la région','Asking the region':'Question à la région','Waiting for an answer':'En attente d’une réponse','A newcomer’s question':'Question d’un nouveau venu',
  'Your question to the region':'Votre question à la région','Civic honours':'Honneurs civiques','Civic table':'Tableau civique','Welcome basket':'Panier de bienvenue','Your welcome basket':'Votre panier de bienvenue',
  'Thank them in the chat':'Les remercier dans le chat','Neighbours and newcomers':'Voisins et nouveaux venus'}))if(!(k in FR_UI))FR_UI[k]=v;
/* the browser tests' window into it (EDICTUM_PROBE.NB) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.NB=()=>({WLB_AMT,WLB_MAX,WLB_DAY,WLB_DAYS,WLB_GIVER,WLB_STAY,WLB_KINDS,WLB_MSG,WLB_P,wlbFor,wlbWhy,wlbDue,wlbGive,unlocksOf:n=>unlocksOf(n),QA_AGE,QA_WAIT,qaCan,qaTick,chOf:id=>{const x=findNation(id);return x?{chp:x.n.chp,r:chRank(chOfX(x)).i,me:!!x.me}:null},qaView:()=>({reg:RGC.reg,me:myId(),q:!!RGC.q,list:RGC.list.filter(m=>m.q).map(m=>({id:m.id,t:m.t,qn:m.qn,up:m.up,a:m.a,x:m.x}))}),CH_SRC,CH_RANKS,CH_TITLES,chParts,chPoints,chOfX,chRank});}catch(e){}
/* ═════════ Flag Studio, round five (29 November 2026) ═════════
   21 thirty new charges for the arms, the same thirty as emblems for the flag; 4 what the flag means; 20 the flag in the
   sizes people share; 1 the naval ensign, the war flag and the leader's standard fly on the map. */
/* ── 21. thirty charges: animals, beasts of heraldry, tools, plants and the sky ──
   Drawn as the others are (czCharge): a silhouette in a 100 × 100 box (parts: [path, stroke width or 0 for a fill,
   extra attributes]) with darker detail lines, so they sit beside the old charges on a shield and read as a flat
   emblem on a flag (czEmblemSVG). Each takes S (the silhouette), L (a detail line) and D (a detail dot). */
const FG5_ART=(()=>{
  const MX='transform="matrix(-1 0 0 1 100 0)"';
  /* a horse rearing to dexter, shared by the horse, the unicorn and the pegasus */
  const horse=[[czEll(58,58,22,13,38),0],['M37,54C33,44 32,34 35,25L49,19C53,30 55,40 55,49Z',0],['M46,17C39,13 30,17 24,25L14,36Q13,41 18,42L27,40Q35,36 41,33Z',0],[czCirc(38,27,8.5),0],
    ['M40,15L42,4L46,16Z',0],['M45,17L49,7L50,19Z',0],['M47,14Q57,25 56,45',4.5],
    ['M42,50L30,48L23,40',6],['M46,58L36,64L30,58',6],['M65,68L62,81L67,92',6.5],['M74,63L79,78L83,90',6.5],[czEll(22,39,3.6,2.4,-40),0],[czEll(29,57,3.6,2.4,-30),0],[czEll(68,92,4.4,2.6,0),0],[czEll(84,90,4.4,2.6,0),0]];
  const horseDet=(L,D)=>D(34,24,1.5)+D(18,37.5,1.1)+L('M25,39Q30,35 33,30',1)+L('M50,22Q56,32 55,44',1.1)+L('M50,52Q58,60 66,62',1);
  return {
    horse:(S,L,D)=>S([...horse,['M77,52C90,52 93,68 86,82',5]],horseDet(L,D)+L('M80,58Q86,66 84,76',1)),
    wolf:(S,L,D)=>S([[czEll(63,72,17,14,0),0],['M36,75Q32,52 40,38L58,38Q66,56 68,75Z',0],[czEll(45,32,11.5,10,0),0],['M37,33L25,14Q26,9 31,10L51,26Z',0],['M47,25L58,14L58,31Z',0],
      ['M42,70V91',6.5],['M51,72V91',6.5],[czEll(41,92,4.6,2.6,0),0],[czEll(52,92,4.6,2.6,0),0],['M74,84C88,88 97,79 93,63C91,72 85,77 74,76Z',0]],
      D(44,27,1.6)+D(26.5,12,1.2)+L('M31,25L37,30',1)+L('M38,44L41,48L44,44L47,48L50,44',1.1)+L('M56,46Q62,56 60,66',1)+L('M62,60Q72,64 74,76',1)+L('M80,82Q88,80 91,70',1)),
    bear:(S,L,D)=>S([[czEll(56,50,29,16,0),0],['M40,40Q55,26 74,33L80,46Z',0],[czEll(25,50,12.5,10.5,0),0],[czEll(13,54,7.5,5.5,-8),0],[czCirc(23,39,4.6),0],[czCirc(32,40.5,4.2),0],
        ['M34,58L32,84',11],['M48,62L49,83',10],['M68,62L67,83',10],['M80,56L84,84',11],[czEll(30,87,7,3.6,0),0],[czEll(48,86,6.5,3.4,0),0],[czEll(66,86,6.5,3.4,0),0],[czEll(85,87,7,3.6,0),0],[czEll(86,46,3,2.4,20),0]],
      D(23,46,1.6)+D(7,52.5,1.7)+L('M10,57Q14,59 18,57',1)+L('M44,42Q56,34 70,38',1)+L('M30,62Q34,66 40,64',1)),
    bull:(S,L,D)=>{const h=['M38,32C24,35 13,27 15,9',6.5];return S([h,[h[0],h[1],MX],[czEll(29,40,9,4.2,22),0],[czEll(71,40,9,4.2,-22),0],['M37,30Q50,23 63,30Q67,52 59,70Q50,79 41,70Q33,52 37,30Z',0],[czEll(50,72,11,8,0),0]],
      D(43,45,1.9)+D(57,45,1.9)+D(46,73,1.7)+D(54,73,1.7)+L('M44,30Q47,36 50,31Q53,36 56,30',1.1)+L('M50,50V62',1));},
    swan:(S,L,D)=>S([[czEll(58,66,28,12,0),0],['M48,62C50,40 68,32 92,38C84,46 78,54 72,64Z',0],['M38,64C26,52 24,36 31,27C35,21 30,15 24,19',6.5],[czEll(25,19,6.5,4.6,0),0],['M19,18L9,22L19,23Z',0]],
      D(26,17.5,1.2)+L('M58,48Q66,44 80,42M60,56Q70,52 82,50',1)+L('M10,84Q20,80 30,84T50,84T70,84T90,84',1.4)+L('M44,72Q60,76 78,70',1)),
    tortoise:(S,L,D)=>S([['M22,64Q26,30 56,28Q86,30 90,64Z',0],[czEll(15,58,9,5.5,-12),0],['M20,58H28V64H20Z',0],[czEll(31,69,6,9,12),0],[czEll(48,70,6,8,0),0],[czEll(66,70,6,8,0),0],[czEll(82,68,6,8,-12),0],['M88,61L97,65L88,66Z',0]],
      D(11,56,1.3)+L('M22,64H90',1.4)+L('M41,44L48,36H64L71,44L64,54H48Z',1.2)+L('M41,44L30,54M71,44L82,54M48,54L44,64M64,54L68,64M48,36L42,31M64,36L70,31',1.1)),
    cockerel:(S,L,D)=>S([[czEll(56,58,20,16,-10),0],['M44,52Q36,40 38,28L50,26Q54,40 56,48Z',0],[czCirc(43,26,7.5),0],['M36,21L37,11L42,18L46,8L49,17L53,12L51,23Z',0],['M36,25L27,28L36,31Z',0],[czEll(38,35,2.6,4.5,0),0],
      ['M70,50C78,30 92,28 95,42',5.5],['M72,56C86,46 97,52 93,66',5.5],['M70,62C84,64 88,76 80,85',5],['M52,72L50,89',3.2],['M60,72L63,89',3.2]],
      D(42,24.5,1.3)+L('M44,89H54M58,89H68',2.2)+L('M48,56Q56,62 66,58M50,64Q58,68 66,64',1)),
    hare:(S,L,D)=>S([[czEll(56,58,24,13,-12),0],[czEll(30,48,10.5,7.5,-15),0],[czEll(40,28,4.2,15,-28),0],[czEll(47,30,3.6,13,-12),0],
      ['M66,62Q84,68 93,84L80,85Q72,74 60,70Z',0],['M38,60L26,72L18,72',4.5],['M44,64L36,78L28,79',4.5],[czCirc(80,50,5.5),0]],
      D(27,45,1.5)+L('M20,50L17,51',1)+L('M40,20Q41,28 37,36',1)+L('M60,52Q70,56 76,64',1)),
    dragon:(S,L,D)=>S([['M54,48L60,12L70,24L80,9L84,30L95,28L82,50Z',0],[czEll(55,61,17,12,-30),0],['M44,54Q35,42 30,29',8],[czEll(26,25,10,5.8,-20),0],['M20,25L8,22L18,30Z',0],['M30,21L37,12',2.4],['M26,20L29,11',2.2],
      ['M46,66L38,78L30,76',5],['M63,69L67,84L58,90',6],['M44,57L32,60L27,53',4],['M68,66C84,74 92,88 77,93C70,94 66,89 72,86',5],['M73,86L63,83L67,94Z',0]],
      D(27,22.5,1.3)+L('M60,18L64,44M70,24L70,46M80,12L76,46',1)+L('M40,48L36,44M37,42L33,38M34,36L31,32',1.2)+L('M48,60Q56,66 64,64',1)),
    griffin:(S,L,D)=>S([['M54,46L58,10L68,20L76,8L80,26L91,24L78,46Z',0],[czEll(57,60,16,14,-25),0],['M42,50Q38,38 38,30L48,28Q50,40 52,46Z',0],[czCirc(38,26,8.5),0],['M30,23L20,28L24,33L31,31Z',0],['M42,18L46,9L48,20Z',0],
      ['M44,48L31,44L24,36',5],['M46,56L32,62L25,57',5],['M61,70Q57,82 61,92',7],['M71,66Q81,76 79,90',7],['M71,60C87,56 91,40 85,32',3],[czEll(84,29,4,6.5,30),0]],
      D(36,23.5,1.4)+L('M24,36L20,33M24,36L21,39M25,57L21,55M25,57L22,60',1.4)+L('M60,16L62,42M68,20L68,44M76,12L74,44',1)+L('M56,92H66M74,90H84',1.2)),
    unicorn:(S,L,D)=>S([...horse,['M35,19L18,2L39,15Z',0],['M21,41L17,50L26,42Z',0],['M77,52C90,50 94,62 90,72',3],[czEll(89,76,4,6,10),0]],
      horseDet(L,D)+L("M23,5L26,8M27,9L30,12",1)),
    phoenix:(S,L,D)=>{const w='M46,40C30,36 14,24 8,8C22,14 30,18 36,22C28,12 26,6 28,2C38,12 44,24 48,34Z';
      return S([[w,0],[w,0,MX],[czEll(50,48,8.5,16,0),0],[czCirc(50,27,6.5),0],['M48,30L50,38L52,30Z',0],['M47,21L44,13M50,20V11M53,21L56,13',2],
        ['M46,62C42,70 44,78 40,84',3.5],['M54,62C58,70 56,78 60,84',3.5],['M50,63V80',3.5],['M26,96C27,84 36,83 35,72C43,79 45,86 50,74C55,86 57,79 65,72C64,83 73,84 74,96Z',0]],
      D(48,26,1.2)+D(52,26,1.2)+L('M20,12Q32,22 42,32M30,6Q38,18 44,28',1)+`<g ${MX}>${L('M20,12Q32,22 42,32M30,6Q38,18 44,28',1)}</g>`+L('M38,92Q44,84 50,90Q56,84 62,92',1.2));},
    pegasus:(S,L,D)=>S([...horse,['M77,52C90,52 93,68 86,82',5],['M50,46C50,26 62,12 84,8C78,16 82,20 76,26C84,26 88,30 80,36C86,38 84,44 76,46Z',0]],
      horseDet(L,D)+L('M56,40Q64,26 78,16M58,44Q68,34 80,30',1)),
    seahorse:(S,L,D)=>S([['M44,50C64,48 85,60 81,79C78,92 60,95 56,85C64,87 70,83 70,77C70,66 58,62 46,64Z',0],['M57,85L44,92L52,78Z',0],[czEll(46,50,12,14,20),0],['M42,44L33,22L45,17L55,40Z',0],[czEll(32,20,11.5,6,-52),0],['M39,11L42,2L45,12Z',0],
      ['M40,56L28,62L23,56',5],['M44,62L34,72L28,69',5],['M23,56L17,52L19,60Z',0],['M28,69L21,67L24,75Z',0],['M46,14Q56,22 58,38',4]],
      D(33,16,1.3)+L('M26,26L24,28',1)+L('M54,60Q66,64 70,74M50,66Q60,70 62,78',1)+L('M60,24L66,22M58,30L64,30',1.2)),
    anvil:(S,L)=>S([['M12,30H70Q86,30 93,23Q91,40 72,44H64V58H72V64H28V58H36V44H30Q16,40 12,30Z',0],['M22,64H78L84,77H16Z',0]],L('M16,34H70M36,44H64M30,70H70',1.1)),
    plough:(S,L,D)=>S([['M14,52L70,44',5],['M62,45L86,13',4.5],['M70,45L95,20',4.5],['M76,30L84,30',3],['M58,46L61,66',5],['M40,48L44,70',3],
        ['M34,76C46,66 60,62 74,62L76,71C62,73 48,76 34,76Z',0],['M34,76L22,77L36,70Z',0],[czCirc(16,66,11)+czCirc(16,66,7),0,'fill-rule="evenodd"'],[czCirc(16,66,2.6),0],['M16,58V52',4]],
      L('M16,59V73M9.9,62.5L22.1,69.5M9.9,69.5L22.1,62.5',1.4)),
    pickaxe:(S,L)=>S([['M30,90L64,32',6.5],['M26,30Q54,6 90,20L88,28Q58,16 33,36Z',0],['M58,30L70,26L72,38L62,40Z',0]],L('M36,78L40,72M42,68L46,62',1.2)+L('M34,28Q56,14 84,22',1)),
    lyre:(S,L)=>S([['M33,84Q21,60 26,42Q29,26 17,16',7],['M67,84Q79,60 74,42Q71,26 83,16',7],['M20,30H80',5],[czEll(50,84,20,8,0),0],['M42,30V82',1.8],['M50,30V82',1.8],['M58,30V82',1.8]],
      L('M33,84H67',1.1)+L('M24,30h4M72,30h4',1.4)),
    cartwheel:(S,L,D)=>{let sp=[];for(let i=0;i<8;i++){const a=i*Math.PI/4,x=v=>(50+v*Math.cos(a)).toFixed(1),y=v=>(50+v*Math.sin(a)).toFixed(1);sp.push([`M${x(8)},${y(8)}L${x(34)},${y(34)}`,4.5]);}
      return S([[czCirc(50,50,41)+czCirc(50,50,32),0,'fill-rule="evenodd"'],...sp,[czCirc(50,50,10),0]],L(czCirc(50,50,36.5),1)+D(50,50,3));},
    bow:(S,L)=>S([['M36,6C76,24 76,76 36,94',6],['M36,6L22,50L36,94',1.8],['M22,50H90',3.4],['M96,50L82,42V58Z',0],['M24,50L14,42M24,50L14,58M30,50L20,42M30,50L20,58',2.6]],L('M44,14Q60,30 62,50',1)),
    lotus:(S,L)=>{const p1='M50,74Q30,64 22,34Q42,44 50,74Z',p2='M50,76Q20,74 7,54Q30,52 50,76Z';
      return S([[p2,0],[p2,0,MX],[p1,0],[p1,0,MX],['M50,20Q63,40 50,76Q37,40 50,20Z',0],['M16,82Q50,92 84,82Q50,86 16,82Z',0]],
        L('M50,30V70',1)+L('M28,42Q38,54 48,70',1)+`<g ${MX}>${L('M28,42Q38,54 48,70',1)}</g>`);},
    palm:(S,L,D)=>{const f1='M52,36Q30,18 8,32Q30,28 52,40Z',f2='M52,36Q36,40 22,62Q38,46 54,40Z',f3='M52,36Q46,18 30,8Q44,20 50,38Z';
      return S([['M53,94Q45,66 52,38',7],[f1,0],[f1,0,'transform="matrix(-1 0 0 1 104 0)"'],[f2,0],[f2,0,'transform="matrix(-1 0 0 1 104 0)"'],[f3,0],[f3,0,'transform="matrix(-1 0 0 1 104 0)"'],[czCirc(46,44,4),0],[czCirc(56,45,4),0],['M28,94H78V97H28Z',0]],
        L('M49,56H54M48,66H53M48,76H53M49,86H54',1.1)+L('M14,32Q32,30 48,38',1)+`<g transform="matrix(-1 0 0 1 104 0)">${L('M14,32Q32,30 48,38',1)}</g>`);},
    thistle:(S,L)=>{const lf='M50,76L28,62L35,70L22,71L38,80Z';return S([['M35,42L33,17L41,31L44,10L50,29L56,10L59,31L67,17L65,42Z',0],[czEll(50,50,14,12,0),0],['M50,60V95',4],[lf,0],[lf,0,MX]],
      L('M40,44L60,58M60,44L40,58M38,52L50,62M62,52L50,62M42,40L58,40',1)+L('M50,76L33,66',1)+`<g ${MX}>${L('M50,76L33,66',1)}</g>`);},
    olive:(S,L)=>{const B=t=>[(1-t)*(1-t)*18+2*t*(1-t)*46+t*t*78,(1-t)*(1-t)*92+2*t*(1-t)*64+t*t*16],q=v=>+v.toFixed(1);
      /* leaves along the stem, turned up and out: [where on the stem, which way it leans] */
      const lv=[[.16,-25],[.3,75],[.46,-25],[.62,75],[.78,-25],[.9,70]].map(([t,r])=>{const [x,y]=B(t),a=r*Math.PI/180;return [q(x+10*Math.sin(a)),q(y-10*Math.cos(a)),r];}).concat([[82,10,35]]);
      const ol=[.24,.55,.84].map(t=>{const [x,y]=B(t);return [q(x+7),q(y+5)];});
      return S([['M18,92Q46,64 78,16',3],...lv.map(([x,y,r])=>[czEll(x,y,4.2,10.5,r),0]),...ol.map(([x,y])=>[czEll(x,y,3.6,5,20),0])],
        lv.map(([x,y,r])=>{const a=r*Math.PI/180,dx=q(8*Math.sin(a)),dy=q(8*Math.cos(a));return L(`M${q(x-dx)},${q(y+dy)}L${q(x+dx)},${q(y-dy)}`,.8);}).join(''));},
    cactus:(S,L)=>S([['M42,92V22Q42,12 50,12Q58,12 58,22V92Z',0],['M42,60H32Q23,60 23,51V34Q23,28 28.5,28Q34,28 34,34V48H42Z',0],['M58,48H67V30Q67,24 72.5,24Q78,24 78,30V49Q78,57 70,57H58Z',0],['M24,92H76V97H24Z',0]],
      L('M50,18V90M46,22V90M54,22V90',.9)+L('M28.5,34V52M72.5,30V50',.9)),
    comet:(S,L,D)=>S([['M58,22Q30,40 8,80Q36,56 63,43Z',0],['M66,44Q46,64 22,93Q50,72 72,47Z',0],['M54,32Q26,58 16,90Q38,62 62,40Z',0],[czCirc(68,32,13),0],[czStarPts(84,74,4,9,2.6,-90),0],[czStarPts(30,20,4,7,2,-90),0]],
      L(czCirc(68,32,8),1)+L('M44,48L30,64M52,50L40,66',1)),
    planet:(S,L,D)=>S([[czCirc(50,50,23),0],[czEll(50,50,45,11,-20)+czEll(50,50,39,7,-20),0,'fill-rule="evenodd"'],[czCirc(82,22,3),0],[czCirc(16,80,2.4),0]],
      L('M32,40Q50,34 70,38M30,52Q50,46 72,50',1)+L('M8.5,64.5Q50,52 91.5,35.5',1.4)),
    cloud:(S,L)=>{const drop=(x,y)=>[`M${x},${y}Q${x-4.5},${y+8} ${x},${y+11}Q${x+4.5},${y+8} ${x},${y}Z`,0];
      return S([[czCirc(34,44,14),0],[czCirc(54,34,18),0],[czCirc(71,45,13),0],['M24,44H82Q90,44 90,51Q90,58 82,58H22Q14,58 14,51Q14,44 24,44Z',0],drop(30,66),drop(50,70),drop(70,66),drop(40,82),drop(60,84)],
        L('M24,50Q40,54 56,50',1)+L('M46,24Q54,20 62,24',1));},
    rainbow:(S,L)=>S([['M12,74A38,38 0 0 1 88,74',6.5],['M23,74A27,27 0 0 1 77,74',6.5],['M34,74A16,16 0 0 1 66,74',6.5],[czCirc(14,78,8),0],[czCirc(25,80,6.5),0],[czCirc(86,78,8),0],[czCirc(75,80,6.5),0],['M6,80H94V87H6Z',0]],
      L('M10,84H32M68,84H90',1)),
    dipper:(S,L)=>{const P=[[10,36],[26,33],[40,41],[54,51],[58,73],[84,75],[88,53]];
      return S([[`M${P.map(p=>p.join(',')).join('L')}L${P[3].join(',')}`,2.6],...P.map(([x,y],i)=>[czStarPts(x,y,5,i===6?10.5:9,i===6?4.4:3.7,-90),0]),[czStarPts(81,15,5,7,2.8,-90),0]],L('M88,53L82,20',1));}
  };
})();
const FG5_NAMES={horse:'Horse',wolf:'Wolf',bear:'Bear',bull:'Bull',swan:'Swan',tortoise:'Tortoise',cockerel:'Cockerel',hare:'Hare',
  dragon:'Dragon',griffin:'Griffin',unicorn:'Unicorn',phoenix:'Phoenix',pegasus:'Pegasus',seahorse:'Sea-horse',
  anvil:'Anvil',plough:'Plough',pickaxe:'Pickaxe',lyre:'Lyre',cartwheel:'Cartwheel',bow:'Bow and arrow',
  lotus:'Lotus',palm:'Palm',thistle:'Thistle',olive:'Olive branch',cactus:'Cactus',
  comet:'Comet',planet:'Ringed planet',cloud:'Rain cloud',rainbow:'Rainbow',dipper:'Seven Stars'};
/* who may use them: fifteen are free; ten come with an achievement (one achievement gives the charge and, through tw,
   the emblem); the five beasts of heraldry are the Bestiary Pack's (registered with the shop's other pieces) */
const FG5_FREE=['horse','wolf','bear','bull','swan','tortoise','cockerel','hare','lotus','palm','thistle','olive','cactus','comet','rainbow'];
const FG5_ACH={pickaxe:'bld-lode',anvil:'eco-iron10',plough:'bld-granary',cartwheel:'tr-10',bow:'war-hold',lyre:'dip-fest',planet:'mc-rover',cloud:'sp-te4',dipper:'desk-compass',phoenix:'war-phoenix'};
const FG5_SHOP=['dragon','griffin','unicorn','pegasus','seahorse'];
Object.assign(CZ_CHB,{horse:'a horse rampant',wolf:'a wolf sejant, howling',bear:'a bear passant',bull:'a bull’s head caboshed',swan:'a swan naiant',tortoise:'a tortoise',cockerel:'a cockerel',hare:'a hare courant',
  dragon:'a dragon segreant',griffin:'a griffin segreant',unicorn:'a unicorn rampant',phoenix:'a phoenix rising from flames',pegasus:'a pegasus rampant',seahorse:'a sea-horse',
  anvil:'an anvil',plough:'a plough',pickaxe:'a pickaxe',lyre:'a lyre',cartwheel:'a cartwheel',bow:'a bow and arrow',lotus:'a lotus flower',palm:'a palm tree',thistle:'a thistle slipped',olive:'an olive branch',cactus:'a cactus',
  comet:'a comet',planet:'a ringed planet',cloud:'a rain cloud',rainbow:'a rainbow',dipper:'seven stars in the form of the Plough'});
for(const k of FG5_FREE){UNLOCKS['c-'+k]={k:'charge',n:FG5_NAMES[k],src:'free'};UNLOCKS['e-'+k]={k:'emblem',n:FG5_NAMES[k],src:'free'};}
for(const k of Object.keys(FG5_ACH)){UNLOCKS['c-'+k]={k:'charge',n:FG5_NAMES[k],src:'ach',tw:'e-'+k};UNLOCKS['e-'+k]={k:'emblem',n:FG5_NAMES[k],src:'ach'};}
for(const [k,a] of Object.entries(FG5_ACH)){const A=ACH_BY_ID[a];if(A&&!A.u){A.u='c-'+k;ACH_BY_U['c-'+k]=A;ACH_BY_U['e-'+k]=A;}}
for(const k of Object.keys(FG5_NAMES)){const id='e-'+k;EMBLEMS[id]=FG5_NAMES[k];if(!CZ_EMBS.includes(id))CZ_EMBS.push(id);}
/* emblems earned elsewhere that never joined the list (the tutorial's Lantern and Signpost, the Raised arm, the Ballot
   box were added after CZ_EMBS was read into EMBLEMS), so the flag half of what they promise could not be flown */
for(const id of Object.getOwnPropertyNames(UNLOCKS)){const u=UNLOCKS[id];if(!u||u.k!=='emblem'||EMBLEMS[id]||SHOP_IDS[u.src])continue;let ok=false;try{ok=/<(path|circle|rect|ellipse|polygon)/.test(czEmblemSVG(id,50,50,40,'#000'));}catch(e){}if(ok){EMBLEMS[id]=u.n;if(!CZ_EMBS.includes(id))CZ_EMBS.push(id);}}
/* the Bestiary Pack's emblems fly only on the flags of nations that hold them, as the founders' do (FG_EU) */
for(const k of FG5_SHOP)FG_EU.add('e-'+k);
for(const k of FG5_SHOP)for(const id of ['c-'+k,'e-'+k])if(UNLOCKS[id]&&!SHOP_IDS.beastpack.includes(id))SHOP_IDS.beastpack.push(id);
czCharge=(f=>function(k,c,d,flat){const a=FG5_ART[k];if(!a)return f.apply(this,arguments);
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.5}" stroke-linecap="round" stroke-linejoin="round"/>`,D=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${d}"/>`;
  return a((parts,det)=>czSil(parts,c,d,flat)+(det||''),L,D);})(czCharge);
czEmblemSVG=(f=>function(e,x,y,r,col){const k=typeof e==='string'&&e.startsWith('e-')?e.slice(2):'';if(!FG5_ART[k])return f.apply(this,arguments);
  const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge(k,col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);
/* the Bestiary Pack in the Shop: the player's own arms and flag with each beast */
function shopBeastArms(n,c){const a=Object.assign({s:'heater',d:'plain',t:['vert','or'],c:'',ct:'or',m:0,on:1},cz(n).a||{});return czArmsSVG({...a,s:'wyvern',d:'plain',t:['vert','or'],c,ct:'or'});}
function shopBeastArt(n){try{return `<span class="shop-bf-art mini">${shopBeastArms(n,'c-dragon')}</span>`;}catch(e){return '';}}
function shopBeastWorn(n,c){const fl=n.flag||{},on=new Set([...(fglNorm(fl.layers)||[]).map(l=>l.e),fl.e,fl.ce]),v=Object.values(c);
  return SHOP_IDS.beastpack.filter(id=>(c.a&&(c.a.c===id||c.a.c2===id||CZ_SH_SHOP[c.a.s]===id))||on.has(id)||v.includes(id)||(id==='fp-serpent'&&fl.p==='serpent'));}
/* the pack in the Shop: the eight beasts on the Wyvern shield, the Serpent flag in its Ouroboros frame, the card with its
   banner and epithet, the other banner, the stamp, the hoard beside the capital, the land in Dragon Scale, and a letter */
function shopBeastPack(n){
  const own=shopOwns('beastpack'),B=[['dragon','Dragon'],['griffin','Griffin'],['unicorn','Unicorn'],['pegasus','Pegasus'],['seahorse','Sea-horse'],['cockatrice','Cockatrice'],['hydra','Hydra'],['salamander','Salamander']];
  const fig=(h,c,cls)=>`<figure${cls?` class="${cls}"`:''}>${h}<figcaption>${esc(c)}</figcaption></figure>`,T=f=>{try{return f();}catch(e){return '';}};
  const arms=B.map(([k,nm])=>fig(T(()=>shopBeastArms(n,'c-'+k)),nm)).join(''),flag=T(()=>czFramed('f-ouroboros',flagSVG(Object.assign({},n.flag||{},{p:'serpent',e:'e-hydra'}),'')));
  const card=T(()=>`<div class="shop-pv-hero" inert>${hero(shopPv(n,{cd:'cd-bestiary',p:'p-scales',t:'t-dragontamer'}))}</div>`),feath=T(()=>czPatSVG('p-feathers',hash(n.name||'')%9973)),scales=T(()=>czPatSVG('p-scales',hash(n.name||'')%9973));
  const stamp=T(()=>czStampArt('s-dragons',n)),pin=`<svg viewBox="44 4 42 46" class="shop-or-pin">${SHOP_PIN['pn-hoard']}</svg>`,land=T(()=>ctgLandSVG(n,{big:1,te:'te-scales'}));
  const letter=T(()=>shopEmbLetter(n,'lp-i-bestiary','ls-e-griffin','','',`To the Keeper of Beasts. A hydra was seen at dawn on the eastern road. It has been counted twice and found to have five heads both times. We await instruction, and a longer ladder.`));
  const items=[['Dragon','segreant, wings raised and tail knotted'],['Griffin','an eagle before and a lion behind'],['Unicorn','rampant, with its horn and tufted tail'],['Pegasus','the winged horse, rampant'],['Sea-horse','a horse before and a fish behind'],
    ['Cockatrice','a cock’s head and legs, a dragon’s wings, a serpent’s tail'],['Hydra','one body, five heads'],['Salamander','a lizard in flames'],
    ['Wyvern shield','a shield whose chief rises in two wings'],['Serpent','a flag pattern: a serpent winding across the field to its head at the fly'],['Ouroboros','a frame for your flag: a serpent all the way round, taking its own tail'],
    ['Dragon Scales','overlapping scales for your banner'],['Griffin Feathers','griffin feathers laid herringbone, for your banner'],['Here Be Dragons','a stamp on every edict you sign, as old maps marked the unknown'],
    ['Dragon’s Hoard','a green dragon curled on a heap of gold beside your capital on the map'],['Dragon Scale','scales over your land on the map, as every neighbour sees it'],
    ['Bestiary Folio','a card of vellum between bands of green scales, the name in a scribe’s red'],['Illuminated Bestiary','letter paper with a green and gold rule and faint scales'],['Griffin Seal','the Griffin in gold on green wax'],['“the Dragon-Tamer”','an epithet after your nation’s name']];
  return `<section class="shop-item shop-beastpack" aria-labelledby="shop-bst-h"><div class="shop-head"><div><p class="eyebrow">Permanent · one payment · twenty pieces</p><h2 class="h2" id="shop-bst-h">Bestiary Pack</h2></div><p class="shop-price" id="shop-beastpack-price">${shopWas('beastpack')}${esc(shopPrice('beastpack'))}<span>once</span>${shopLocalTag('beastpack')}</p></div>
    <p>From the old books of beasts: eight creatures of heraldry for your arms (and your cities’ crests) and your flag, and twelve pieces that carry them everywhere else, from your edicts and letters to your land on the map. Wear all of it or a piece at a time.</p>
    <div class="shop-pv-box"><p class="shop-pv-l">The eight beasts, on the Wyvern shield</p><div class="shop-or-grid">${arms}</div></div>
    <div class="shop-or-grid">${fig(flag,'The Serpent flag in the Ouroboros frame, with the Hydra')}${fig(stamp,'Here Be Dragons','shop-or-st')}${fig(pin,'The Dragon’s Hoard beside your capital')}${fig(land,'Your land in Dragon Scale')}</div>
    <div class="shop-pv-box"><p class="shop-pv-l">Your card: the Bestiary Folio, with Dragon Scales and “the Dragon-Tamer”</p>${card}</div>
    <div class="shop-pv-box"><p class="shop-pv-l">Your banner, in Dragon Scales or Griffin Feathers</p><div class="shop-af-pats">${fig(scales,'Dragon Scales')}${fig(feath,'Griffin Feathers')}</div></div>
    <div class="shop-pv-box"><p class="shop-pv-l">Your letters, on Illuminated Bestiary under the Griffin Seal</p><div class="emb-letters">${letter}</div></div>
    <ul class="shop-list">${items.map(([a,b])=>`<li><b>${esc(a)}</b>: ${esc(b)}.</li>`).join('')}</ul>
    ${own?shopOwned('beastpack'):`<div class="row shop-row">${shopCta('beastpack','Buy the Bestiary Pack · '+shopPay('beastpack'))}</div>`}${shopGiftHTML('beastpack')}
  </section>`;
}

/* ── 4. what the flag means ──
   A line of words for each part of the flag (n.flag.mn, kept by fgOpt): each colour, each emblem, and the flag as a
   whole. The Studio's Meaning tab writes them; the nation page shows them beside the flag, opened by hovering over the
   flag or with the button (a tap on a phone). Saved versions and the flags flown before keep their own words. The flag
   competition never sees them: judging is blind. */
const FG_MN_MAX=12,FG_MN_LEN=80,FS_MN_PH=['the sea that feeds us','the blood of the founders','our fields of wheat','peace with our neighbours','the snow on the passes','the gold under the hills'];
function fgMeanParts(f){
  if(!f||!Array.isArray(f.c))return [];
  const out=fsColours(f).map(x=>{const nm=String(fgColName(x.c)||'');return {k:x.c,t:'c',nm:nm.charAt(0).toUpperCase()+nm.slice(1),w:x.w};}),em=new Set();
  if(f.e&&f.e!=='none'&&!f.ar)em.add(f.e);if(f.cn&&f.ce&&f.ce!=='none')em.add(f.ce);for(const l of f.layers||[])if(l.k==='emblem'&&!l.hd&&l.e)em.add(l.e);
  for(const e of em)if(EMBLEMS[e])out.push({k:e,t:'e',nm:EMBLEMS[e]});
  return out.slice(0,FG_MN_MAX-1).concat({k:'_',t:'_',nm:'The flag as a whole'});
}
function fgMeanList(f){const m=f&&f.mn;if(!m||typeof m!=='object')return [];return fgMeanParts(f).filter(p=>typeof m[p.k]==='string'&&m[p.k].trim()).map(p=>({...p,txt:m[p.k].trim()}));}
const fgMeanIcon=e=>`<svg class="fgm-ic" viewBox="0 0 100 100" aria-hidden="true">${emblemSVG(e,50,50,42,'currentColor')}</svg>`;
const fgMeanMark=p=>p.t==='c'?`<i class="fgm-sw" style="background:${p.k}" aria-hidden="true"></i>`:p.t==='e'?fgMeanIcon(p.k):'<i class="fgm-sw fgm-all" aria-hidden="true"></i>';
function fgMeanHero(n){
  const L=fgMeanList(n.flag),mine=n===S.nation&&S.view==='nation'&&!OBS&&!PV;
  if(!L.length)return mine?`<p class="fgm fgm-none"><button type="button" class="linkish small" data-act="fgm-edit">Say what your flag means</button></p>`:'';
  return `<div class="fgm"><button type="button" class="fgm-b" data-act="fgm" aria-expanded="false">What the flag means</button>${mine?'<button type="button" class="linkish small fgm-ed" data-act="fgm-edit">Change</button>':''}<ul class="fgm-l">${L.map(p=>`<li>${fgMeanMark(p)}<b>${esc(p.nm)}</b><span>${esc(p.txt)}</span></li>`).join('')}</ul></div>`;
}
hero=(f=>function(n){const h=f.apply(this,arguments);if(typeof h!=='string'||!n)return h;let m='';try{m=fgMeanHero(n);}catch(e){m='';}return m?h.replace('<div class="hero-cat">',()=>m+'<div class="hero-cat">'):h;})(hero);
/* the check asks once: until the Meaning tab has been opened on this device, or the flag means something */
function fsMeanAsk(check){
  const k='edictum.fsmean.'+myId();
  if(!check){try{localStorage.setItem(k,'1');}catch(e){}return false;}
  const f=S.czFlag;if(!f||(f.mn&&Object.keys(f.mn).length))return false;try{return !localStorage.getItem(k);}catch(e){return false;}
}
function fsMeanHTML(f,n){
  fsMeanAsk(false);const P=fgMeanParts(f),m=f.mn||{};
  return `<p class="hint">Say what each part of your flag stands for. Visitors read it beside your flag on your nation page, and each saved version keeps its own words.</p>
    <div class="fs-mean">${P.map((p,i)=>{const id='fs-mn-'+i,sub=p.t==='c'?(p.w||[]).join(', '):p.t==='e'?'emblem':'';
      return `<label class="fs-mn-l" for="${id}">${fgMeanMark(p)}<span><b>${esc(p.nm)}</b>${sub?`<span class="hint"> · ${esc(sub)}</span>`:''}</span></label><input type="text" class="fs-mn-i" id="${id}" data-fst-mn="${esc(p.k)}" maxlength="${FG_MN_LEN}" value="${esc(m[p.k]||'')}" placeholder="${esc(p.t==='_'?'Our flag in a few words':'For example: '+FS_MN_PH[i%FS_MN_PH.length])}" autocomplete="off">`;}).join('')}</div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-act="fgm"],[data-act="fgm-edit"]');if(!b)return;
  if(b.dataset.act==='fgm'){const w=b.closest('.fgm');if(w){const o=!w.classList.contains('open');w.classList.toggle('open',o);b.setAttribute('aria-expanded',String(o));}return;}
  if(!S.nation||OBS)return;e.preventDefault();fsOpen();FS.tab='mean';FS.guide=-1;fsMeanAsk(false);fsPaint();
});

/* ── 20. the flag in the sizes people share ──
   Beside the SVG and PNG: a round avatar (Discord crops it round itself; the corners are left clear), a phone wallpaper,
   a profile banner (the flag across it, the name on the right, clear of an avatar at the lower left) and an emoji set
   of three sizes in a zip. The wallpaper and the banner carry edictumgame.com small in a corner; the avatar and the
   emoji are too small for it. Each is drawn from the design in the Studio, as Export is. */
const FS_SIZES=[['avatar','Discord avatar','512 × 512, round','avatar'],['wall','Phone wallpaper','1080 × 2340','wallpaper'],['banner','Profile banner','1500 × 500','banner'],['emoji','Emoji set','16, 32 and 64 pixels, in a zip','emoji']];
function fsShareRow(){return `<div class="cst-row"><span class="cst-lab">Share sizes</span><div class="cst-seg fs-xs">${FS_SIZES.map(([k,l,d])=>`<button type="button" class="cst-b cst-out" data-fst="xs" data-v="${k}" title="${esc(d)}">${esc(l)}</button>`).join('')}</div><span class="hint">Made to fit where people share them. The wallpaper and the banner carry edictumgame.com small in a corner.</span></div>`;}
/* the flag as a picture W × H (its viewBox sliced to fill it, so a square crops the middle) */
function fsSvgImg(svg,W,H){return fuReady(svg).then(svg=>new Promise((ok,no)=>{const s=svg.replace('<svg ',`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" `),u=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'})),img=new Image();
  img.onload=()=>{URL.revokeObjectURL(u);ok(img);};img.onerror=()=>{URL.revokeObjectURL(u);no(new Error('svg'));};img.src=u;}));}
const fsVB=svg=>(svg.match(/viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"/)||[0,300,200]).slice(1).map(Number);
const fsFont=k=>{try{return getComputedStyle(document.documentElement).getPropertyValue(k).trim()||'serif';}catch(e){return 'serif';}};
function fsShade(h,k){const v=safeColor(h,'#333333'),c=[1,3,5].map(i=>Math.round(parseInt(v.slice(i,i+2),16)*k));return `rgb(${c.join(',')})`;}
/* text that fits: the largest size from px down to min that keeps it within w */
function fsFit(g,txt,font,px,min,w){let s=px;for(;s>min;s-=2){g.font=font.replace('#',s+'px');if(g.measureText(txt).width<=w)break;}g.font=font.replace('#',s+'px');return s;}
async function fsSizeCanvas(k,f,n){
  const svg=flagSVG(f,'Flag of '+n.name),[vw,vh]=fsVB(svg),ar=vw/vh,cv=document.createElement('canvas'),g=cv.getContext('2d'),disp=fsFont('--f-display'),body=fsFont('--f-body'),mark='edictumgame.com';
  const pre='The '+(n.pretitle||'Nation')+' of',name=String(n.name||''),motto=n.motto?'“'+n.motto+'”':'';
  if(k==='avatar'){cv.width=cv.height=512;const img=await fsSvgImg(svg,512,512);g.save();g.beginPath();g.arc(256,256,256,0,Math.PI*2);g.clip();g.drawImage(img,0,0,512,512);g.restore();return cv;}
  if(k==='wall'){const W=1080,H=2340;cv.width=W;cv.height=H;const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,fsShade(f.c[0],.42));gr.addColorStop(1,fsShade(f.c[0],.16));g.fillStyle=gr;g.fillRect(0,0,W,H);
    const fw=ar>=1?820:Math.round(600*ar),fh=Math.round(fw/ar),img=await fsSvgImg(svg,fw,fh),fx=(W-fw)/2,fy=Math.round(H*0.42-fh/2);
    g.save();g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=40;g.shadowOffsetY=16;g.drawImage(img,fx,fy,fw,fh);g.restore();
    g.textAlign='center';g.fillStyle='rgba(255,255,255,.78)';fsFit(g,pre,`italic # ${body}`,40,24,W-160);g.fillText(pre,W/2,fy+fh+110);
    g.fillStyle='#fff';fsFit(g,name,`700 # ${disp}`,110,40,W-120);g.fillText(name,W/2,fy+fh+225);
    if(motto){g.fillStyle='rgba(255,255,255,.82)';fsFit(g,motto,`italic # ${disp}`,46,24,W-160);g.fillText(motto,W/2,fy+fh+305);}
    g.fillStyle='rgba(255,255,255,.55)';g.font=`600 30px ${body}`;g.fillText(mark,W/2,H-110);return cv;}
  if(k==='banner'){const W=1500,H=500;cv.width=W;cv.height=H;const gr=g.createLinearGradient(0,0,W,0);gr.addColorStop(0,fsShade(f.c[0],.38));gr.addColorStop(1,fsShade(f.c[0],.14));g.fillStyle=gr;g.fillRect(0,0,W,H);
    /* the whole flag on the left, the name on the right */
    const fh=ar>=1.6?Math.round(560/ar):340,fw=Math.round(fh*ar),img=await fsSvgImg(svg,fw,fh);
    g.save();g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=26;g.shadowOffsetY=10;g.drawImage(img,90,Math.round((H-fh)/2),fw,fh);g.restore();
    const tw=W-fw-90-140;g.textAlign='right';g.fillStyle='rgba(255,255,255,.85)';fsFit(g,pre,`italic # ${body}`,30,18,tw);g.fillText(pre,W-70,motto?190:215);
    g.fillStyle='#fff';fsFit(g,name,`700 # ${disp}`,84,32,tw);g.fillText(name,W-70,motto?275:300);
    if(motto){g.fillStyle='rgba(255,255,255,.85)';fsFit(g,motto,`italic # ${disp}`,32,18,tw);g.fillText(motto,W-70,330);}
    g.fillStyle='rgba(255,255,255,.6)';g.font=`600 20px ${body}`;g.fillText(mark,W-40,H-28);return cv;}
  /* an emoji: the whole flag in a square, rounded a little, with a fine edge so a white flag reads on white */
  const s=+k,w=ar>=1?s:Math.round(s*ar),h=ar>=1?Math.round(s/ar):s,img=await fsSvgImg(svg,w*2,h*2),x=(s-w)/2,y=(s-h)/2,r=Math.max(1,s*0.08);cv.width=cv.height=s;
  g.save();g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h);g.clip();g.drawImage(img,x,y,w,h);g.restore();
  if(s>=32){g.beginPath();g.roundRect?g.roundRect(x+.5,y+.5,w-1,h-1,r):g.rect(x+.5,y+.5,w-1,h-1);g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=1;g.stroke();}return cv;
}
/* files packed in a ZIP without compression (stored), as the survey's workbook is (svCrc) */
function fsZip(files){
  const enc=new TextEncoder(),parts=[],dir=[];let off=0;const u16=v=>[v&255,(v>>>8)&255],u32=v=>[v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255];
  const now=new Date(),dt=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate(),tm=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
  for(const [name,data] of files){const nb=enc.encode(name),crc=svCrc(data);
    const head=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(tm),...u16(dt),...u32(crc),...u32(data.length),...u32(data.length),...u16(nb.length),...u16(0)]);
    parts.push(head,nb,data);dir.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(tm),...u16(dt),...u32(crc),...u32(data.length),...u32(data.length),...u16(nb.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nb);
    off+=head.length+nb.length+data.length;}
  let size=0;for(const x of dir)size+=x.length;
  return new Blob([...parts,...dir,new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(size),...u32(off),...u16(0)])],{type:'application/zip'});
}
const fsPng=cv=>new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error('png')),'image/png'));
async function fsShareSize(k){
  const f=S.czFlag,n=fsN(),it=FS_SIZES.find(x=>x[0]===k);if(!f||!n||!it||FS.xsBusy)return;FS.xsBusy=true;
  const base=String(n.name||'flag').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'flag';
  try{
    if(k==='emoji'){const files=[];for(const s of [16,32,64]){const b=await fsPng(await fsSizeCanvas(String(s),f,n));files.push([`${base}-flag-${s}.png`,new Uint8Array(await b.arrayBuffer())]);}
      cstDown(fsZip(files),base+'-flag-emoji.zip');toast('The emoji set is saved: three sizes in a zip.');}
    else{cstDown(await fsPng(await fsSizeCanvas(k,f,n)),`${base}-flag-${it[3]}.png`);toast(`The ${it[1].toLowerCase()} is saved.`);}
  }catch(e){toast('The picture could not be made in this browser. Export SVG instead.');}
  finally{FS.xsBusy=false;}
}

/* ── 1. the variants fly on the map ──
   Close enough in (a city wide on the screen): the naval ensign over every city with a finished Harbour and at the
   masthead of a landing party's ship (the war flag when it lands on someone else's shore); the war flag over the
   capital of a nation at war, at each siege (the besieger's) and on land taken in war in the last day (the taker's,
   thinned out so a front carries a few); the leader's standard over the capital while its player is online (the
   region's presence, ONL, asked for at most every five minutes while a map is drawn). Each variant is drawn once into a
   picture (fvImg, kept by the flag's object and by its drawing) and the map waits for none of them: a flag not ready is
   left out, and the map is drawn again when it is. The map key's Flags switch turns them all off. */
const FV_W=new WeakMap(),FV_IMG=new Map(),FV_MAX=200,FV_T={on:false,war:false};/* FV_T: the browser tests' stand-ins for presence and war */let fvRT=0,fvOnlAt=0,fvWarMemo={k:'',v:new Set()};
const fvOn=()=>mapOpt('mp-flags',true)!==false;
MAP_CONTROLS.push(()=>S.nation?`<label class="mig-tog mfx-tog" title="Naval ensigns over Harbours, war flags at war, and the leader’s standard over the capital of each player who is online"><input type="checkbox" data-mp-opt="flags"${fvOn()?' checked':''}> Flags</label>`:'');
function fvRedraw(){if(fvRT)return;fvRT=setTimeout(()=>{fvRT=0;try{redrawMaps();}catch(e){}},150);}
function fvImg(n,k){
  const fl=n&&n.flag;if(!fl||typeof fl!=='object')return null;let w=FV_W.get(fl);if(!w){w={};FV_W.set(fl,w);}
  if(w[k]===undefined){let svg='';try{svg=fgVariantSVG(fl,n,k);}catch(e){svg='';}
    if(!svg){w[k]=null;return null;}
    /* an uploaded picture on the flag: drawn into the SVG once fetched (fuFetch redraws the map), until then not yet */
    svg=fuIn(svg);if(fuPending(svg))return null;
    const key=k+'|'+hash(svg)+'|'+svg.length;let e=FV_IMG.get(key);
    if(!e){const [vw,vh]=fsVB(svg),W=k==='std'?64:96,H=Math.round(W*vh/vw);e={img:new Image(),ok:false,ar:vw/vh};FV_IMG.set(key,e);if(FV_IMG.size>FV_MAX)FV_IMG.delete(FV_IMG.keys().next().value);
      e.img.onload=()=>{e.ok=true;fvRedraw();};e.img.onerror=()=>{e.bad=true;};
      e.img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ',`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" `));}
    w[k]=e;}
  const e=w[k];return e&&e.ok?e:null;
}
/* a flag on its pole: the foot of the pole at x, y; the flag h high, flying to the right from the top of the pole; moved
   down clear of the names already lettered (boxes), as the capital's markers are, and its own room added to them */
function fvFly(g,e,x,y,h,col,boxes){const w=h*e.ar;let top=y-h*1.9;
  if(boxes){for(let k=0;k<5&&boxes.some(q=>q.x<x+w+2&&x-2<q.x+q.w&&q.y<y&&top-2<q.y+q.h);k++){y+=5;top+=5;}boxes.push({x:x-2,y:top-2,w:w+4,h:y-top+4});}
  g.save();g.lineCap='round';g.strokeStyle=col.sheet;g.lineWidth=3.4;g.beginPath();g.moveTo(x,y);g.lineTo(x,top-1);g.stroke();
  g.strokeStyle=col.ink;g.lineWidth=1.2;g.beginPath();g.moveTo(x,y);g.lineTo(x,top-1);g.stroke();
  g.shadowColor='rgba(0,0,0,.4)';g.shadowBlur=2;g.shadowOffsetY=0.8;g.imageSmoothingQuality='high';g.drawImage(e.img,x+0.6,top,w,h);g.restore();
  g.beginPath();g.arc(x,top-1,1.5,0,Math.PI*2);g.fillStyle=col.ink;g.fill();}
function fvAtWar(id){
  if(S.mode!=='world'||!WR||!WR.docs)return false;const k=WR.rev+'|'+Math.floor(Date.now()/60000);
  if(fvWarMemo.k!==k){const v=new Set();for(const x of WR.docs.values())if(x&&x.st==='on'){v.add(x.a);v.add(x.d);}fvWarMemo={k,v};}
  return fvWarMemo.v.has(id);
}
function fvOnl(){const t=Date.now();if(t-fvOnlAt<300000||S.mode!=='world')return;fvOnlAt=t;try{Promise.resolve(onlRefresh()).then(fvRedraw,()=>{});}catch(e){}}
/* the masthead of a landing party's ship (drawn by lndShip, r its size) */
function fvShip(g,x,y,r,n,hostile){try{if(!fvOn())return;const e=fvImg(n,hostile?'war':'naval');if(!e)return;const h=Math.max(4,r*0.6);
  g.save();g.strokeStyle='#2a2a2a';g.lineWidth=1;g.beginPath();g.moveTo(x,y-r*1.3);g.lineTo(x,y-r*1.3-h*1.2);g.stroke();g.restore();
  g.save();g.shadowColor='rgba(0,0,0,.4)';g.shadowBlur=1.5;g.drawImage(e.img,x+0.5,y-r*1.3-h*1.2,h*e.ar,h);g.restore();}catch(err){}}
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  if(!fvOn()||!M.T||!S.nation)return;const T=M.T,z=M.s*HEX_W;if(z<7)return;
  /* the layer runs once for each turn of the globe on screen (drawMap): the record of flags drawn starts on the first,
     or near the seam the last turn's (only the far side's Harbour, say) stood for the whole picture */
  const g=M.g,col=M.col,now=Date.now(),u=clamp(0.85+0.1*M.s,0.9,1.5),h=Math.round(8*u),B=M.boxes||[];fvOnl();if(M.first!==false)FV_T.drawn=[];
  /* the capitals: the war flag while the nation is at war, or else the standard while its player is online */
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc||!x.n)return;const war=FV_T.war||fvAtWar(x.id);if(!war&&!FV_T.on&&!onlSeen(x,now))return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const e=fvImg(x.n,war?'war':'std');if(!e)return;
    fvFly(g,e,px-9*u-h*e.ar,py+12*u,h,col,B);FV_T.drawn.push((war?'war':'std')+':'+x.id);});
  /* sieges: the besieger's war flag on the ring round the capital */
  if(S.mode==='world'&&WR&&WR.docs)for(const w of WR.docs.values()){if(!w||w.st!=='on')continue;let s=null;try{s=wrSiege(w.a,w.d,now);}catch(err){}if(s!==w)continue;
    const di=T.byId[w.d],ai=T.byId[w.a];if(di===undefined||ai===undefined)continue;const [px,py]=M.scr(T.list[di].cap);if(M.off(px,py))continue;
    const e=fvImg(T.list[ai].n,'war');if(!e)continue;const R=Math.max(18,M.s*HEX_R*1.6);fvFly(g,e,px+R*0.71,py-R*0.71+h,h,col,B);FV_T.drawn.push('siege:'+w.a);}
  if(z<12)return;
  /* land taken in war in the last day: the taker's war flag, a few to a front */
  if(T.tk&&wr3On()){const D=wr3MapData(T),put=[];for(const c of D.fought){if(put.length>=24)break;if(put.some(q=>hexDist(q,c)<3))continue;const o=T.owner[c],x=T.list[o];if(!x||x.npc)continue;
    const [px,py]=M.scr(c);if(M.off(px,py))continue;const e=fvImg(x.n,'war');if(!e)continue;put.push(c);fvFly(g,e,px,py+2*u,h*0.8,col,B);FV_T.drawn.push('taken:'+x.id);}}
  if(z<16)return;
  /* Harbours: the naval ensign over each city that has one (the capital flies its standard or war flag instead) */
  let k=0;for(const x of T.list){if(x.npc||!x.n||k>=80)continue;for(const ct of cityList(x.n)){if(k>=80)break;if(ct.c===x.cap||!(ct.b||[]).some(b=>b.k==='harbour'&&b.d<=now))continue;
    const [px,py]=M.scr(ct.c);if(M.off(px,py))continue;const e=fvImg(x.n,'naval');if(!e)break;k++;fvFly(g,e,px+5*u,py-4*u,h*0.75,col,B);FV_T.drawn.push('naval:'+x.id);}}
}});

/* in French (FR_UI) */
for(const [k,v] of Object.entries({'Meaning':'Signification','What the flag means':'Ce que dit le drapeau','Say what your flag means':'Dites ce que signifie votre drapeau','Change':'Modifier',
  'The flag as a whole':'Le drapeau tout entier','Our flag in a few words':'Notre drapeau en quelques mots','Nobody knows yet what your colours stand for':'Personne ne sait encore ce que disent vos couleurs','Say what they mean':'Dites ce qu’elles signifient',
  'Say what each part of your flag stands for. Visitors read it beside your flag on your nation page, and each saved version keeps its own words.':'Dites ce que représente chaque partie de votre drapeau. Les visiteurs le lisent à côté de votre drapeau sur la page de votre nation, et chaque version enregistrée garde ses propres mots.',
  'Share sizes':'Formats de partage','Discord avatar':'Avatar Discord','Phone wallpaper':'Fond d’écran de téléphone','Profile banner':'Bannière de profil','Emoji set':'Jeu d’émojis',
  'Made to fit where people share them. The wallpaper and the banner carry edictumgame.com small in a corner.':'Faits pour les endroits où l’on partage. Le fond d’écran et la bannière portent edictumgame.com en petit dans un coin.',
  'Flags':'Drapeaux','Bestiary Pack':'Pack Bestiaire'}))if(!(k in FR_UI))FR_UI[k]=v;
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.FG5={FG5_ART,FG5_NAMES,FG5_FREE,FG5_ACH,FG5_SHOP,fgVariantSVG,fgMeanParts,fgMeanList,fgMeanHero,fsSizeCanvas,fsZip,fsShareSize,fvImg,fvAtWar,fvOn,FV_T,emblems:()=>({...EMBLEMS}),drawEmb:id=>czEmblemSVG(id,50,50,40,'#000'),lostEmblems:()=>Object.getOwnPropertyNames(UNLOCKS).filter(id=>UNLOCKS[id]&&UNLOCKS[id].k==='emblem'&&!EMBLEMS[id]),unlock:id=>UNLOCKS[id]||null,ach:id=>{const A=ACH_BY_ID[id];return A?{u:A.u,n:A.n}:null;},achBy:u=>{const A=ACH_BY_U[u];return A?A.id:null;},blazon:k=>CZ_CHB[k],charge:(k,c,d,fl)=>czCharge(k,c||'#e8b730',d||'#5a3a00',fl),shopIds:()=>SHOP_IDS.beastpack.slice(),shopBeastPack:()=>shopBeastPack(S.nation),fgOpt,emblemSVG:(...a)=>emblemSVG(...a),icons:()=>({emb:Object.entries(EMBLEMS).filter(([k])=>k!=='none').map(([k,n])=>({k,n,src:(UNLOCKS[k]||{}).src||'base',fg:FG_EMB[k]!==undefined})),ch:Object.getOwnPropertyNames(UNLOCKS).filter(id=>UNLOCKS[id]&&UNLOCKS[id].k==='charge').map(id=>({k:id,n:UNLOCKS[id].n,src:UNLOCKS[id].src}))})};}catch(e){}
/* ═════════ Flag Studio uploads (6 December 2026) ═════════
   The owner asked for an upload in the Flag Studio: a picture of the player's own on the flag, safely kept, seen by
   everyone at once, which an admin or a moderator can remove, with a page in the portal that counts the new ones; and
   compressed without losing quality. The Upload tab takes a PNG, JPEG, WebP or GIF, makes it smaller in the browser
   (fuShrink: pixel for pixel whenever that fits), sends it to the server (functions/flagup.js, civic op fuUp), and puts
   it on the flag as a layer {k: 'img', u: its id} (fglNorm, fglArt). Every game draws it from /fu/<id>, which Firebase
   Hosting caches. docs/flag-uploads.md. */
const FUP={busy:'',err:'',fit:'cover',last:null,checked:new Set(),send:null};
const FU_SIDE_MAX=2048,FU_MIN_SIDE=1024,FU_BYTES=740*1024,FU_FILE_MAX=25*1024*1024;
const FU_ACCEPT='image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp';
const fuKB=b=>b>=1048576?(b/1048576).toFixed(1).replace(/\.0$/,'')+' MB':Math.max(1,Math.round(b/1024))+' KB';
const fuErr=(code,msg)=>Object.assign(new Error(msg||code),{code});

/* ── a picture inside an SVG drawn on a canvas loads nothing from an address, so where a flag becomes a picture (the
   PNG and share sizes, the map's flags, the identity card, the poster, the office) its uploads are written into the
   SVG: FU_DATA keeps each one fetched as a data URL ('' once it is gone), fuIn puts in those it has and asks for the
   rest, fuReady waits for them first. A fetch that failed is not tried again for a minute (FU_FAIL) ── */
const FU_DATA=new Map(),FU_WAIT=new Map(),FU_FAIL=new Map(),FU_HREF=/href="\/fu\/([A-Za-z0-9]{20})"/g;
const fuDataURL=b=>new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(String(fr.result||''));fr.onerror=()=>no(fuErr('fu_read'));fr.readAsDataURL(b);});
function fuKeep(id,d){if(!FU_DATA.has(id)&&FU_DATA.size>=48)FU_DATA.delete(FU_DATA.keys().next().value);FU_DATA.set(id,/^data:image\/(png|webp|jpeg);base64,/.test(d)?d:'');return FU_DATA.get(id);}
function fuFetch(id){
  if(FU_DATA.has(id))return Promise.resolve(FU_DATA.get(id));
  let p=FU_WAIT.get(id);if(p)return p;
  if(Date.now()-(FU_FAIL.get(id)||0)<60000)return Promise.resolve('');
  p=fetch(fuSrc(id)).then(r=>r.status===404?null:r.ok?r.blob():Promise.reject(new Error('HTTP '+r.status))).then(b=>b?fuDataURL(b):'')
    .then(d=>{FU_WAIT.delete(id);const v=fuKeep(id,d);try{if(typeof fvRedraw==='function')fvRedraw();}catch(e){}return v;},()=>{FU_WAIT.delete(id);FU_FAIL.set(id,Date.now());return '';});
  FU_WAIT.set(id,p);return p;
}
function fuIn(svg){return String(svg).replace(FU_HREF,(m,id)=>{if(FU_DATA.has(id)){const d=FU_DATA.get(id);return d?`href="${d}"`:'href=""';}if(Date.now()-(FU_FAIL.get(id)||0)<60000)return 'href=""';fuFetch(id);return m;});}
const fuPending=svg=>/href="\/fu\/[A-Za-z0-9]{20}"/.test(svg);
async function fuReady(svg){const s=String(svg),ids=[...new Set([...s.matchAll(FU_HREF)].map(m=>m[1]))];if(ids.length)await Promise.all(ids.map(fuFetch));return fuIn(s);}

/* ── made smaller without losing quality ──
   The picture is drawn anew on a canvas (nothing a camera wrote into the file goes with it, where a photo was taken
   included), at most FU_SIDE_MAX pixels on its long side, which is more than any flag, share size or export shows.
   Then the smaller of a PNG and a lossless WebP is kept if it fits FU_BYTES, each first read back to check it gives
   exactly the pixels drawn. Only a photograph too detailed for that goes as a WebP of very high quality (95%, then
   92%, 90%; a JPEG where the browser writes no WebP and nothing in it is see-through), and only if even that does not
   fit is it drawn smaller, never under FU_MIN_SIDE. Answers {d, w, h, size, lossless, q, kind, from} */
async function fuDecode(file){
  try{return await createImageBitmap(file);}catch(e){}
  return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);ok(im);};im.onerror=()=>{URL.revokeObjectURL(u);no(fuErr('fu_read'));};im.src=u;});
}
/* the blob gives back the pixels drawn (px), exactly where they are opaque, within 3 of 255 where they are partly
   see-through (the canvas keeps those premultiplied), and wholly see-through ones are alike whatever their colour */
async function fuSame(b,px,w,h){
  try{const im=await createImageBitmap(b);if(im.width!==w||im.height!==h)return false;
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.drawImage(im,0,0);const q=g.getImageData(0,0,w,h).data;
    for(let i=0;i<q.length;i+=4){const a=px[i+3];if(a===0&&q[i+3]===0)continue;const t=a===255?0:3;
      if(Math.abs(q[i]-px[i])>t||Math.abs(q[i+1]-px[i+1])>t||Math.abs(q[i+2]-px[i+2])>t||Math.abs(q[i+3]-a)>t)return false;}
    return true;}catch(e){return false;}
}
async function fuShrink(file){
  const bmp=await fuDecode(file),W0=bmp.width,H0=bmp.height;if(!W0||!H0)throw fuErr('fu_read');
  const blob=(cv,type,q)=>new Promise(ok=>{try{cv.toBlob(b=>ok(b&&b.type===type?b:null),type,q);}catch(e){ok(null);}});
  const out=async(b,w,h,lossless,q)=>({d:await fuDataURL(b),w,h,size:b.size,lossless,q,kind:b.type.slice(6),from:file.size||0});
  let side=Math.min(FU_SIDE_MAX,Math.max(W0,H0));
  for(;;){
    const k=side/Math.max(W0,H0),w=Math.max(1,Math.round(W0*k)),h=Math.max(1,Math.round(H0*k)),cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const g=cv.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(bmp,0,0,w,h);
    const px=g.getImageData(0,0,w,h).data;let alpha=false;for(let i=3;i<px.length;i+=4)if(px[i]<255){alpha=true;break;}
    const kept=[];
    for(const [type,q] of [['image/png'],['image/webp',1]]){const b=await blob(cv,type,q);if(b&&b.size<=FU_BYTES&&await fuSame(b,px,w,h))kept.push(b);}
    kept.sort((a,b)=>a.size-b.size);
    if(kept.length)return out(kept[0],w,h,true,1);
    for(const q of [.95,.92,.9]){const b=await blob(cv,'image/webp',q)||(alpha?null:await blob(cv,'image/jpeg',q));if(b&&b.size<=FU_BYTES)return out(b,w,h,false,q);}
    if(side<=FU_MIN_SIDE)throw fuErr('fu_big');
    side=Math.max(FU_MIN_SIDE,Math.round(side*.8));
  }
}

/* ── sending it, and putting it on the flag ── */
async function fuSend(pic){
  if(typeof FUP.send==='function')return FUP.send(pic);
  const api=await Promise.resolve(window.claude&&typeof window.claude.use==='function'?window.claude.use('civic'):null);
  if(!api||typeof api.request!=='function')throw fuErr('unavailable');
  return api.request({op:'fuUp',pic:{d:pic.d,w:pic.w,h:pic.h}});
}
function fuErrText(e){
  const c=(e&&(e.code||(e.details&&e.details.code)))||'',m=(e&&e.message)||'';
  if(c==='fu_big')return `That picture is too detailed to keep at a good quality within ${fuKB(FU_BYTES)}. Try a smaller picture, or one with fewer colours.`;
  if(c==='fu_read')return 'That file could not be read as a picture. Choose a PNG, JPEG, WebP or GIF.';
  if(c==='unavailable'||/network|failed to fetch|offline|internal/i.test(m))return 'The server could not be reached. Check your connection and try again.';
  return m||'The picture could not be uploaded. Try again in a moment.';
}
/* a new picture goes in front of the rest: over the whole flag, filling it (the edges that do not fit are cropped),
   or whole in the middle as an emblem about half the flag's height */
function fuAddLayer(id,w,h){
  const ar=w>0&&h>0?w/h:1.5,emb=FUP.fit==='emb';let W=300,H=200;
  if(emb){H=96;W=H*ar;if(W>200){W=200;H=W/ar;}}
  fsDo('Uploaded a picture',f=>{const a=f.layers||(f.layers=[]);if(a.length>=FGL_MAX)return;
    a.push({k:'img',u:id,x:50,y:50,w:Math.round(W/3*10)/10,h:Math.round(H/2*10)/10,r:0,c:'#FFFFFF',...(emb?{}:{sl:1})});FS.sel='l'+(a.length-1);});
  FS.multi.clear();
}
async function fuTake(file){
  if(FUP.busy||!FS.on||!S.czFlag)return;
  if(typeof OBS!=='undefined'&&OBS||typeof PV!=='undefined'&&PV){toast('Nothing can be changed while looking on.');return;}
  const fail=t=>{FUP.err=t;fsPaint();};
  if(fsAl)return fail('An alliance’s banner takes no uploaded picture. Upload one on your nation’s flag.');
  if(fsPv)return fail('A division’s flag takes no uploaded picture. Upload one on your nation’s flag.');
  if(S.mode!=='world'&&typeof FUP.send!=='function')return fail('Uploading a picture needs the online game.');
  if(!file||!/^image\//.test(file.type||'')||/svg/i.test(file.type))return fail('Choose a picture: a PNG, JPEG, WebP or GIF.');
  if(file.size>FU_FILE_MAX)return fail(`That picture is ${fuKB(file.size)}. Choose one of at most ${fuKB(FU_FILE_MAX)}.`);
  if((S.czFlag.layers||[]).length>=FGL_MAX)return fail(`A flag holds at most ${FGL_MAX} layers. Delete one first.`);
  FUP.err='';FUP.busy='shrink';fsPaint();
  try{
    const pic=await fuShrink(file);
    FUP.busy='send';fsPaint();
    const r=await fuSend(pic);
    if(!r||!FU_ID.test(String(r.id||'')))throw fuErr('fu_answer','The server did not take the picture. Try again in a moment.');
    fuKeep(r.id,pic.d);
    FUP.last={id:r.id,w:pic.w,h:pic.h,size:pic.size,from:pic.from,lossless:pic.lossless,q:pic.q,kind:pic.kind};
    if(FS.on&&S.czFlag){fuAddLayer(r.id,pic.w,pic.h);toast(FUP.fit==='emb'?'Your picture is on the flag as an emblem. Save flag to fly it.':'Your picture covers the flag. Save flag to fly it.');}
  }catch(e){FUP.err=fuErrText(e);}
  finally{FUP.busy='';if(FS.on)fsPaint();}
}
/* the Upload tab */
function fuTabHTML(f,n){
  const L=f.layers||[],pics=L.map((l,i)=>[l,i]).filter(([l])=>l.k==='img'),full=L.length>=FGL_MAX,busy=FUP.busy,last=FUP.last;
  const seg=(v,l,d)=>`<button type="button" class="cst-b${FUP.fit===v?' on':''}" id="fs-up-${v}" data-fst="upfit" data-v="${v}" aria-pressed="${FUP.fit===v}" title="${esc(d)}">${esc(l)}</button>`;
  return `<div class="cst-row"><span class="cst-lab">Upload a picture</span>
    <div class="cst-seg" role="group" aria-label="Where the picture goes">${seg('cover','Cover the whole flag','The picture fills the flag; the edges that do not fit are cropped')}${seg('emb','As an emblem','The picture sits whole in the middle of your flag')}</div>
    <label class="fu-drop${busy?' busy':''}${full?' off':''}" for="fs-up-file" data-fu-drop="1"><input type="file" id="fs-up-file" class="u-sr" accept="${FU_ACCEPT}" data-fu-file="1"${busy||full?' disabled':''}><b>${busy==='shrink'?'Making it smaller…':busy==='send'?'Uploading…':'Choose a picture'}</b><span class="hint">${busy?'One moment.':'or drop one here · PNG, JPEG, WebP or GIF, up to '+fuKB(FU_FILE_MAX)}</span></label>
    ${FUP.err?`<p class="err" role="alert">${esc(FUP.err)}</p>`:''}
    ${last&&!busy&&!FUP.err?`<p class="hint" role="status">Uploaded: ${last.w} × ${last.h} pixels, ${fuKB(last.size)}${last.from>last.size?` (from ${fuKB(last.from)})`:''}, ${last.lossless?'kept pixel for pixel':`at ${Math.round(last.q*100)}% quality, with no visible loss`}.</p>`:''}
    ${full?`<p class="hint">A flag holds at most ${FGL_MAX} layers: delete one to add a picture.</p>`:''}</div>
  <div class="cst-row"><span class="cst-lab">Pictures on this flag</span>${pics.length?`<div class="fu-pics">${pics.map(([l,i])=>`<figure class="fu-pic${FS.sel==='l'+i?' on':''}"><img src="${fuSrc(l.u)}" alt="Uploaded picture, layer ${i+1}" loading="lazy"><figcaption>Layer ${i+1} · ${l.sl?'fills its box':'fits its box'}<br><button type="button" class="linkish small" data-fst="uppick" data-k="${i}">Place it</button> · <button type="button" class="linkish small" data-fst="updel" data-k="${i}">Take it off</button></figcaption></figure>`).join('')}</div>`:'<p class="hint">None yet. A picture becomes a layer of its own: move it, size it, turn it and make it see-through like any other layer.</p>'}</div>
  <p class="hint">Pictures are made smaller in your browser before they are sent, without losing quality: kept pixel for pixel whenever they fit (as PNG or lossless WebP), never wider than ${FU_SIDE_MAX} pixels, more than any flag shows, and anything a camera wrote into the file, where a photo was taken included, stays behind. Everyone sees the picture on your flag as soon as you save it. Upload only pictures you have the right to use and nothing offensive: Edictum’s moderators look at every upload and remove any that break the rules.</p>`;
}
document.addEventListener('change',e=>{const t=e.target;if(!FS.on||!t||!t.matches||!t.matches('[data-fu-file]'))return;const fl=t.files&&t.files[0];t.value='';if(fl)fuTake(fl);});
document.addEventListener('dragover',e=>{const z=e.target.closest&&e.target.closest('[data-fu-drop]');if(!z||!FS.on)return;e.preventDefault();z.classList.add('over');});
document.addEventListener('dragleave',e=>{const z=e.target.closest&&e.target.closest('[data-fu-drop]');if(z)z.classList.remove('over');});
document.addEventListener('drop',e=>{const z=e.target.closest&&e.target.closest('[data-fu-drop]');if(!z||!FS.on)return;e.preventDefault();z.classList.remove('over');const fl=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(fl)fuTake(fl);});

/* ── a picture a moderator removed comes off the player's own flag ──
   Asked once a session for each picture the flag flies (its uploader may read flagUp), when the Studio opens and after
   the nation's first save. The flag is saved without it, the draft and its base follow, and the player is told. */
async function fuCheckMine(){
  const n=S.nation;if(!n||S.mode!=='world'||!S.db||typeof S.db.doc!=='function'||typeof OBS!=='undefined'&&OBS||typeof PV!=='undefined'&&PV)return;
  const ids=[...new Set(((n.flag&&n.flag.layers)||[]).filter(l=>l&&l.k==='img'&&FU_ID.test(String(l.u||''))).map(l=>l.u))].filter(id=>!FUP.checked.has(id));
  if(!ids.length)return;ids.forEach(id=>FUP.checked.add(id));
  const gone=[];
  await Promise.all(ids.map(id=>S.db.doc('flagUp/'+id).get().then(s=>{const d=s&&s.exists?s.data():null;if(d&&d.a===S.uid&&d.st==='gone')gone.push(id);},()=>{})));
  if(!gone.length||!S.nation)return;
  const strip=f=>{if(!f||!Array.isArray(f.layers))return false;const k=f.layers.length;f.layers=f.layers.filter(l=>!(l&&l.k==='img'&&gone.includes(l.u)));const ch=f.layers.length!==k;if(!f.layers.length)delete f.layers;return ch;};
  const m=clone(S.nation);if(strip(m.flag))commit(m);
  if(S.czFlag)strip(S.czFlag);
  if(S.czFlagBase){try{const b=JSON.parse(S.czFlagBase);if(strip(b))S.czFlagBase=JSON.stringify(b);}catch(e){}}
  gone.forEach(id=>fuKeep(id,''));
  toast(gone.length===1?'A moderator removed a picture you uploaded, so it is off your flag.':'A moderator removed pictures you uploaded, so they are off your flag.');
  if(FS.on)fsPaint();else render();
}
fsOpen=(f=>function(){const r=f.apply(this,arguments);fuCheckMine();return r;})(fsOpen);
window.addEventListener('edictum:saved',()=>{setTimeout(()=>{try{fuCheckMine();}catch(e){}},0);});

/* ── the portal's Flag uploads page ──
   Every picture players uploaded, newest first; the new ones (no one of the staff has looked yet) unless another
   filter is chosen. Admins and moderators mark each seen, back to new, every new one seen at once, or remove one with
   a reason: its picture is deleted at once and comes off every flag (browsers that already have it keep it at most an
   hour), the record stays with who removed it and why, and the audit log says so (functions/flagup.js). The count
   beside the page in the menu, and a row in Needs attention, is the new ones. */
const FUA={list:null,n:null,f:'new',busy:false,err:'',act:'',ask:'',why:{},more:'',seen:0,serial:0};
const FUA_F={new:'New',seen:'Seen',gone:'Removed',all:'All'};
/* a function, so the menu may ask before this block has run */
function fuaNew(){try{return FUA.n&&FUA.n.new||0;}catch(e){return 0;}}
function fuaLoad(more){
  if(FUA.busy)return;FUA.busy=true;FUA.err='';const f=FUA.f,serial=++FUA.serial;
  adminRequest({op:'flagUps',f,...(more&&FUA.more?{after:FUA.more}:{})}).then(r=>{FUA.busy=false;if(serial!==FUA.serial||f!==FUA.f)return;
    const rows=Array.isArray(r&&r.rows)?r.rows:[];FUA.list=more&&FUA.list?FUA.list.concat(rows.filter(x=>!FUA.list.some(y=>y.id===x.id))):rows;FUA.more=r&&r.more||'';FUA.n=r&&r.n||FUA.n;
    if(ADM_VIEWS.includes(S.view))render();},
    e=>{FUA.busy=false;FUA.err=(e&&e.message)||'The uploads could not be loaded.';if(S.view==='admin-flagup')render();});
}
/* the count of new uploads for the menu, read straight from Firestore (staff may count flagUp), as the bug reports' is */
function fuaCount(){
  if(!S.db||typeof S.db.count!=='function'||!(S.isOwner||S.isMod))return;
  S.db.count('flagUp',[['st','==','new']]).then(k=>{if(k==null)return;const n=Object.assign({new:0,seen:0,gone:0},FUA.n||{});if(n.new!==k){n.new=k;FUA.n=n;if(ADM_VIEWS.includes(S.view))render();}},()=>{});
}
function fuaWho(uid){return uid&&uid===S.uid?'you':'a staff member';}
function fuaCard(u){
  const id=esc(u.id),gone=u.st==='gone',ask=FUA.ask===u.id;
  const btn=(act,l,cls)=>`<button type="button" class="btn ghost small${cls?' '+cls:''}" data-act="${act}" data-id="${id}">${l}</button>`;
  return `<li class="fua-card st-${esc(u.st)}" id="fua-${id}">
    <div class="fua-pic">${gone?'<span class="fua-gone">Removed</span>':`<a href="${fuSrc(u.id)}" target="_blank" rel="noopener" title="Open the picture full size"><img src="${fuSrc(u.id)}" alt="Uploaded by ${esc(u.nm||'a nation')}" loading="lazy"></a>`}</div>
    <div class="fua-meta"><p class="adm-rep-h"><span class="chip fua-st-${esc(u.st)}">${{new:'New',seen:'Seen',gone:'Removed'}[u.st]||'New'}</span> ${esc(rel(u.t))}</p>
      <b>${esc(u.nm||'A nation')}</b>${u.reg?` · ${esc(regName(u.reg))}`:''}${u.g?' · <span class="hint">guest</span>':''}
      <p class="hint">${u.w} × ${u.h} px · ${fuKB(u.sz)} · ${esc(String(u.k||'').toUpperCase())}${u.st==='seen'&&u.sb?` · seen by ${fuaWho(u.sb)}`:''}${gone?` · removed by ${fuaWho(u.gby)} ${esc(rel(u.gt))}${u.why?`: “${esc(u.why)}”`:''}`:''}</p>
      <div class="row">${portalRole()==='amb'?(gone?'':`<button type="button" class="btn small" data-act="amb-pass-for" data-k="upload" data-id="${esc(u.a)}" data-up="${id}" data-x="About a flag picture ${esc(u.nm?'from '+u.nm:'')}: ">Ask a moderator to look…</button>`)
        :`${u.st==='new'?btn('fua-seen','Mark as seen'):''}${u.st==='seen'?btn('fua-new','Back to new'):''}${gone?'':btn('fua-rm','Remove','adm-danger')}`}<button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${esc(u.a)}">Inspect player</button></div>
      ${ask?`<div class="adm-ask"><label class="admh-lbl" for="fua-why-${id}">Why it is removed (kept with the record and in the audit log)</label><input class="input" id="fua-why-${id}" data-fua-why="${id}" maxlength="300" value="${esc(FUA.why[u.id]||'')}" placeholder="Offensive, someone else’s work, personal details…"><p>Remove this picture? It comes off every flag that shows it, and cannot be uploaded again.</p><div class="row"><button type="button" class="btn danger small" data-act="fua-rm-yes" data-id="${id}">Yes, remove it</button><button type="button" class="btn ghost small" data-act="fua-rm-no">Cancel</button></div></div>`:''}
    </div></li>`;
}
function fuaView(){
  const now0=Date.now();if(!FUA.busy&&(FUA.list==null||now0-FUA.seen>3e4))fuaLoad();FUA.seen=now0;
  const L=FUA.list,N=Object.assign({new:0,seen:0,gone:0},FUA.n||{}),cnt=k=>k==='all'?N.new+N.seen+N.gone:N[k]||0;
  return admShell('admin-flagup',`
    <p class="eyebrow">Admin portal</p><h1 class="display">Flag uploads</h1>
    <p class="lede">${portalRole()==='amb'?'Pictures players uploaded in the Flag Studio, newest first, as a moderator sees them. One that breaks the rules you pass to a moderator with a note; they mark it seen or take it off every flag. ':''}Pictures players uploaded in the Flag Studio, newest first. Each one flies on its nation’s flag as soon as it is saved: mark it seen once you have looked, or remove it if it breaks the rules, and it comes off every flag at once. <button type="button" class="linkish" data-act="fua-refresh"${FUA.busy?' disabled':''}>${FUA.busy?'Loading…':'Load again'}</button></p>
    <div class="fua-count" role="status"><span><b>${N.new}</b> new</span><span><b>${N.seen}</b> seen</span><span><b>${N.gone}</b> removed</span><span><b>${cnt('all')}</b> uploaded in all</span></div>
    ${FUA.err?`<p class="err" role="alert">${esc(FUA.err)}</p>`:''}${FUA.act?`<p class="hint" role="status">${esc(FUA.act)}</p>`:''}
    <div class="adme-cats" role="group" aria-label="Show">${Object.entries(FUA_F).map(([k,l])=>`<button type="button" class="btn ghost small" data-act="fua-f" data-f="${k}" aria-pressed="${FUA.f===k}">${l} <span class="chip">${cnt(k)}</span></button>`).join('')}
      ${FUA.f==='new'&&L&&L.length&&portalRole()!=='amb'?`<button type="button" class="btn small" data-act="fua-allseen">Mark all ${N.new} as seen</button>`:''}</div>
    ${!L?(FUA.busy?admSkel(4):''):!L.length?`<p class="hint">${FUA.f==='new'?'No new uploads: every picture has been looked at.':'No uploads here.'}</p>`:`<ul class="fua-grid">${L.map(fuaCard).join('')}</ul>`}
    ${FUA.more?`<button type="button" class="btn ghost" data-act="fua-more"${FUA.busy?' disabled':''}>Show older uploads</button>`:''}`);
}
/* a row changed state: the list and the counts follow without another load (a row leaves the New list once seen) */
function fuaMove(u,st,extra){
  const N=Object.assign({new:0,seen:0,gone:0},FUA.n||{});if(N[u.st]>0)N[u.st]--;N[st]=(N[st]||0)+1;FUA.n=N;
  Object.assign(u,{st},extra||{});if(FUA.f!=='all'&&FUA.f!==st)FUA.list=(FUA.list||[]).filter(x=>x.id!==u.id);
}
document.addEventListener('input',e=>{const id=e.target&&e.target.dataset&&e.target.dataset.fuaWhy;if(id)FUA.why[id]=e.target.value;});
document.addEventListener('click',async e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="fua-"]');if(!el||S.view!=='admin-flagup'||!portalOk('admin-flagup'))return;
  const a=el.dataset.act,id=el.dataset.id||'',u=(FUA.list||[]).find(x=>x.id===id);e.preventDefault();
  if(a==='fua-refresh'){FUA.act='';fuaLoad();render();return;}
  if(a==='fua-more'){fuaLoad(true);render();return;}
  if(a==='fua-f'){FUA.f=FUA_F[el.dataset.f]?el.dataset.f:'new';FUA.list=null;FUA.more='';FUA.act='';FUA.ask='';FUA.busy=false;fuaLoad();render();return;}
  if(a==='fua-rm'){FUA.ask=id;FUA.act='';render();document.getElementById('fua-why-'+id)?.focus();return;}
  if(a==='fua-rm-no'){FUA.ask='';render();return;}
  if(rolePreview()){FUA.act='The preview is read-only.';render();return;}
  if(portalRole()==='amb')return;
  try{
    if(a==='fua-allseen'){const upTo=Math.max(0,...(FUA.list||[]).map(x=>x.t||0))||Date.now();const r=await adminRequest({op:'flagUp',action:'allSeen',upTo});
      FUA.act=`${r.n} ${r.n===1?'upload':'uploads'} marked as seen.${r.more?' There are more: mark them too.':''}`;FUA.list=null;FUA.more='';fuaLoad();render();return;}
    if(!u)return;
    if(a==='fua-seen'){const r=await adminRequest({op:'flagUp',action:'seen',id});fuaMove(u,'seen',{sb:r.sb||S.uid,sat:r.sat||Date.now()});FUA.act=`The picture from ${u.nm||'a nation'} is marked as seen.`;}
    else if(a==='fua-new'){await adminRequest({op:'flagUp',action:'new',id});fuaMove(u,'new',{sb:'',sat:0});FUA.act=`The picture from ${u.nm||'a nation'} is back among the new ones.`;}
    else if(a==='fua-rm-yes'){const why=String(FUA.why[id]||document.getElementById('fua-why-'+id)?.value||'').trim().slice(0,300);
      const r=await adminRequest({op:'flagUp',action:'remove',id,why});FUA.ask='';delete FUA.why[id];fuaMove(u,'gone',{gby:r.gby||S.uid,gt:r.gt||Date.now(),why:r.why||why});fuKeep(id,'');
      FUA.act=`The picture from ${u.nm||'a nation'} is removed. It is off every flag.`;}
  }catch(err){FUA.act='That did not work: '+((err&&err.message)||(err&&err.code)||'unknown error')+'.';}
  render();
});
ADM_VIEWS.push('admin-flagup');MOD_VIEWS.push('admin-flagup');
try{ADM_ICONS['admin-flagup']=NAV_SVG('<path d="M5 21V3.5"/><path d="M5 4.5h13l-2.6 4 2.6 4H5"/><path d="M14.5 15.5v6M11.8 18.2l2.7-2.7 2.7 2.7"/>');}catch(e){}
shell=(f=>function(){if(S.view==='admin-flagup'&&portalOk('admin-flagup'))return fuaView();return f.apply(this,arguments);})(shell);
/* counted with the rest when the portal loads its queues, and in Needs attention as one row */
admLoad=(f=>function(){const was=ADM.busy,r=f.apply(this,arguments);if(!was&&ADM.busy)fuaCount();return r;})(admLoad);
TRI_SRC.flagup=['Flag uploads','admin-flagup'];
triRows=(f=>function(){const out=f.apply(this,arguments),k=fuaNew();if(k){const old=(FUA.f==='new'&&FUA.list&&FUA.list.length)?FUA.list[FUA.list.length-1].t:0;
  out.push({k:'flagup',id:'flagup',t:old||Date.now(),ti:`${k} new flag ${k===1?'upload':'uploads'}`,x:'Pictures players put on their flags: look at them, and remove any that break the rules'});out.sort((a,b)=>(a.t||0)-(b.t||0));}return out;})(triRows);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.FU={FUP,FUA,FU_DATA,FU_BYTES,FU_SIDE_MAX,FGL_ADDS,fuSrc,fuIn,fuReady,fuPending,fuShrink,fuSame,fuTake,fuAddLayer,fuTabHTML,fuCheckMine,fuaView,fuaCard,fuaNew,fglNorm,fglArt,flagSVG,fsExport,fsSvgImg,fvImg};}catch(e){}

/* ═════════ the icon pass (30 November 2026) ═════════
   Every flag emblem and arms charge drawn side by side, at full size and at 16 pixels; seventeen that read poorly are
   redrawn (the owner took all seventeen from the comparison page). Three are round five's own and changed in FG5_ART
   (the plough, the bear, the seven stars). Here: drawings that read as something else (the raised arm, clasped hands,
   axe, hammer, fleur-de-lis, open door), emblems that turned grey on a flag under too many thin lines (the sealed
   letter, the milestone, the charted Moon), the base flag crown, and four flag-only emblems that were small or thin
   beside their arms charge and now take its drawing (lion, fish, key, wheat sheaf). Only drawings change: every flag
   and coat of arms that uses them shows the new one, nobody's choice is touched, and no shop piece is redrawn. */
const ICN_ART={
  /* the statue's raised arm: a cubit arm erect from a cuff, the fist round a rolled edict held aslant (it read as a T) */
  arm:(S,L,D)=>S([['M20,47L84,17',9],[czCirc(19,48,6.5),0],[czCirc(85,16,6.5),0],
      ['M38,95L41,78H61L64,95Z',0],['M42,80L44,52H60L60,80Z',0],['M40,56C37,44 38,33 45,29C50,26 62,26 66,30C70,34 69,44 66,56Z',0]],
    L('M45,32V48M52,30V47M59,31V47',1.3)+L('M41,49Q52,54 64,47',1.5)+L('M40,82H62',1.2)+L('M19,48m-3,0a3,3 0 1 0 6,0M85,16m-3,0a3,3 0 1 0 6,0',1)),
  /* two hands conjoined: two cuffed sleeves meeting in a handshake (they read as sheets of paper) */
  hands:(S,L,D)=>{const MX='transform="matrix(-1 0 0 1 100 0)"',sl=[['M3,40H22V66H3Z',0],['M20,37H29V69H20Z',0]];
    return S([...sl,...sl.map(([p])=>[p,0,MX]),['M28,44C40,36 60,36 72,44V64C60,72 40,72 28,64Z',0],['M42,44C44,32 54,30 58,38L56,46Z',0]],
      L('M50,46C55,50 55,60 50,64M57,46C62,50 62,60 57,64M64,47C67,51 67,59 64,62',1.3)+L('M42,44C46,40 52,40 56,46',1.3)+L('M24,38V68M76,38V68',1.1));},
  /* an axe erect: a bearded blade with a curved edge and a short poll, on a long haft (it read as the letter P) */
  axe:(S,L,D)=>S([['M46,8H54V93Q54,97 50,97Q46,97 46,93Z',0],['M53,14C64,12 76,8 88,4C96,22 96,46 86,66C76,57 64,45 53,41Z',0],['M47,17H38Q33,24 38,33H47Z',0]],
    L('M83,11C89,28 89,47 81,60',1.3)+L('M46,72H54M46,78H54M46,84H54',1.1)+L('M53,14V41',1.1)),
  /* a smith's hammer, a little aslant: a flared head and a turned handle (it was a plain block on a stick) */
  hammer:(S,L,D)=>`<g transform="rotate(-24 50 54)">${S([['M18,12H30L33,17H67L70,12H82V36H70L67,31H33L30,36H18Z',0],['M45,33H55V90Q55,95 50,95Q45,95 45,90Z',0]],
    L('M30,17V31M70,17V31',1.2)+L('M45,72H55M45,78H55M45,84H55',1.1)+L('M45,40H55',1.1))}</g>`,
  /* a fleur-de-lis as the heralds draw it: a tall middle petal, side petals curling down, a band and three feet (it leaned) */
  fleur:(S,L,D)=>{const MX='transform="matrix(-1 0 0 1 100 0)"',side='M45,51C33,52 21,46 16,36C11,26 16,16 25,16C32,16 35,23 31,29C30,23 24,22 22,27C20,34 30,42 45,43Z',foot='M42,60C36,64 30,72 31,84C38,80 43,72 46,60Z';
    return S([['M50,4C61,17 64,34 56,53H44C36,34 39,17 50,4Z',0],[side,0],[side,0,MX],['M27,51H73Q75,51 75,53V58Q75,60 73,60H27Q25,60 25,58V53Q25,51 27,51Z',0],[foot,0],[foot,0,MX],['M45,60H55L53,72Q50,80 47,72Z',0]],
      L('M50,14V50',1.2)+L('M27,55.5H73',1.1));},
  /* an open door: a solid arched frame and the leaf swung open toward us (it was a thin outline) */
  door:(S,L,D)=>S([['M30,92V44A20,20 0 0 1 70,44V92',11],['M44,8H56L54,20H46Z',0],['M36,46L6,32V97L36,91Z',0],['M4,92H92V99H4Z',0],['M48,92L54,72H62L70,92Z',0]],
    D(13,66,2.4)+L('M12,40V90',1.2)+L('M20,44V88',1.2)),
  /* a sealed letter: the flap only, and the seal a solid star of wax (the cross-folds greyed it on a flag) */
  letter:(S,L,D,c,d)=>S([['M8,24H92V80H8Z',0]],L('M8,24L50,54L92,24',2)+`<path d="${czStarPts(50,57,12,13,10.8,-90)}" fill="${d}"/><path d="${czCirc(50,57,6)}" fill="${c}"/>`),
  /* a Roman milestone: the column on its plinth with one carved line (its lettering greyed it on a flag) */
  milestone:(S,L,D)=>S([['M37,76V27C37,18.5 42.5,13 50,13C57.5,13 63,18.5 63,27V76Z',0],['M33,74H67V82H33Z',0],['M27,81H73V92H27Z',0]],
    L('M37,28H63',1.4)+L('M43,44H57M45,52H55',2)+L('M33,82H67',1.2)),
  /* the charted Moon: craters as solid marks and one meridian (the full grid greyed it on a flag) */
  moonchart:(S,L,D)=>S([['M50,14A36,36 0 1 1 49.99,14Z',0]],
    L('M50,14C34,26 34,74 50,86',1.4)+L('M14,50H86',1.2)+D(66,62,7)+D(36,38,5)+D(60,30,3.2)+D(32,66,2.6)),
};
/* the base crown, in the 100 box round the origin: a jewelled band and three points with pearls (it was a bare zigzag) */
const ICN_FG={crown:'<path fill-rule="evenodd" d="M-42,26V-6L-24,10L-12,-22L0,4L12,-22L24,10L42,-6V26Z M-30,14m-4,0a4,4 0 1 0 8,0a4,4 0 1 0 -8,0 M0,14m-4.5,0a4.5,4.5 0 1 0 9,0a4.5,4.5 0 1 0 -9,0 M30,14m-4,0a4,4 0 1 0 8,0a4,4 0 1 0 -8,0"/><circle cx="-42" cy="-10" r="6"/><circle cx="-12" cy="-27" r="6"/><circle cx="12" cy="-27" r="6"/><circle cx="42" cy="-10" r="6"/><path d="M-42,30H42V38H-42Z"/>'};
/* flag emblems that take the arms charge's drawing (larger, and in the hand of the other emblems) */
const ICN_TO_CHARGE=['lion','fish','key','sheaf'];
czCharge=(f=>function(k,c,d,flat){const a=ICN_ART[k];if(!a)return f.apply(this,arguments);
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.5}" stroke-linecap="round" stroke-linejoin="round"/>`,D=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${d}"/>`;
  return a((parts,det)=>czSil(parts,c,d,flat)+(det||''),L,D,c,d);})(czCharge);
Object.assign(FG_EMB,ICN_FG);
/* drawn as the e- emblems are, the charge scaled to r/40 round the point */
emblemSVG=(f=>function(e,x,y,r,col){if(!ICN_TO_CHARGE.includes(e))return f.apply(this,arguments);const s=r/40;
  return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge(e,col,'rgba(0,0,0,.28)',1)}</g>`;})(emblemSVG);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ICN={ICN_ART,ICN_FG,ICN_TO_CHARGE};}catch(e){}

/* ═════════ the Bestiary Pack, grown (30 November 2026) ═════════
   Fifteen more pieces for the pack, each in its own place: three more beasts for the arms and the flag (the Cockatrice,
   the Hydra, the Salamander), the Wyvern shield, two banner patterns (Dragon Scales, Griffin Feathers), the Serpent flag
   pattern, the Ouroboros flag frame, the Here Be Dragons stamp on every edict, the Dragon's Hoard beside the capital,
   Dragon Scale over the land on the map, the Bestiary Folio card, Illuminated Bestiary letter paper sealed with the
   Griffin Seal, and the epithet "the Dragon-Tamer". The pieces are registered with the shop's others (beastpack); the
   paper is in LP_X, the card's look in the stylesheet, and the Serpent in the flag's own tables (before fdawn). */
const BST_ART={
  /* the cockatrice: a cock's head, comb and legs, a dragon's wings and a serpent's tail */
  cockatrice:(S,L,D)=>S([['M52,46L57,12L67,23L75,8L82,27L93,23L80,48Z',0],['M66,64C82,66 92,78 86,88C80,96 66,94 68,84',5],['M68,84L58,80L62,92Z',0],
      [czEll(55,58,15,12,-15),0],['M46,54Q38,42 40,30',8],[czCirc(40,25,8),0],['M33,23L24,26L33,29Z',0],['M35,18L37,9L41,15L45,8L48,17Z',0],[czEll(35,33,2.8,4.6,0),0],
      ['M50,68L48,86',3.4],['M60,68L62,86',3.4]],
    D(39,23,1.4)+L('M42,88H54M56,88H68',2)+L('M58,18L62,44M67,24L68,46M75,12L73,46',1)+L('M48,60Q56,64 64,60',1)),
  /* the hydra: one squat body and five necks, each with its own head */
  hydra:(S,L,D)=>{const heads=[[16,30,-35],[32,17,-70],[51,11,0],[70,17,70],[86,30,35]];
    return S([['M74,68C88,66 95,78 88,88',4.5],[czEll(52,68,23,13,0),0],['M38,76L35,90',6],['M64,76L68,90',6],[czEll(34,92,5,2.6,0),0],[czEll(69,92,5,2.6,0),0],
      ['M40,60Q26,48 18,34',5],['M45,57Q38,38 33,22',5],['M51,56Q51,34 51,16',5],['M57,57Q64,38 69,22',5],['M62,60Q76,48 84,34',5],
      ...heads.map(([x,y,r])=>[czEll(x,y,r?6.4:4.4,r?4.2:6.2,r),0])],
      heads.map(([x,y])=>D(x,y,1.1)).join('')+L('M36,70Q52,76 68,70',1.1));},
  /* the salamander in flames, as the heralds draw it: a lizard over a row of fire */
  salamander:(S,L,D)=>S([['M12,93C12,82 20,79 18,69C26,75 28,83 32,71C36,81 41,77 42,64C48,76 53,80 57,67C61,78 66,74 69,63C73,75 79,78 79,68C87,76 89,85 87,93Z',0],
      ['M38,46L33,38L28,38',3],['M60,45L66,37L72,37',3],[czEll(50,50,25,7.5,-6),0],[czEll(21,47,9.5,6,-12),0],['M73,47C86,44 93,34 88,25C86,22 82,23 84,27',4.2],
      ['M33,54L27,63L21,63',3.6],['M64,52L71,61L77,61',3.6]],
    D(17,45,1.4)+D(40,48,1.7)+D(50,47,1.7)+D(60,49,1.7)+L('M30,90Q34,82 32,76M50,90Q54,82 52,74M70,90Q73,82 70,72',1.1))
};
const BST_NAMES={cockatrice:'Cockatrice',hydra:'Hydra',salamander:'Salamander'};
Object.assign(CZ_CHB,{cockatrice:'a cockatrice',hydra:'a hydra',salamander:'a salamander in flames'});
for(const k of Object.keys(BST_ART)){const id='e-'+k;EMBLEMS[id]=BST_NAMES[k];if(!CZ_EMBS.includes(id))CZ_EMBS.push(id);FG_EU.add(id);}
czCharge=(f=>function(k,c,d,flat){const a=BST_ART[k];if(!a)return f.apply(this,arguments);
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.5}" stroke-linecap="round" stroke-linejoin="round"/>`,D=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${d}"/>`;
  return a((parts,det)=>czSil(parts,c,d,flat)+(det||''),L,D);})(czCharge);
czEmblemSVG=(f=>function(e,x,y,r,col){const k=typeof e==='string'&&e.startsWith('e-')?e.slice(2):'';if(!BST_ART[k])return f.apply(this,arguments);
  const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge(k,col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);
/* the Wyvern shield: its chief scalloped like a pair of spread wings, rising to a peak */
CZ_SHIELDS.wyvern='Wyvern';CZ_SH_SHOP.wyvern='sh-wyvern';
czShieldPath=(f=>function(s){return s==='wyvern'?'M6,32Q8,16 20,10Q19,19 27,19Q26,10 36,7Q35,16 43,16Q44,8 50,3Q56,8 57,16Q65,16 64,7Q74,10 73,19Q81,19 80,10Q92,16 94,32V62C94,90 74,107 50,117C26,107 6,90 6,62Z':f.apply(this,arguments);})(czShieldPath);
/* the two banner patterns: overlapping scales in rows, and griffin feathers laid herringbone */
czPatSVG=(f=>function(p,seed,mini){
  if(p==='p-scales'){let o='',i='';for(let r=0;r<15;r++){const y=r*24-6,dx=r%2?20:0;for(let x=-40+dx;x<1040;x+=40){o+=`M${x},${y}a20,20 0 0 0 40,0`;i+=`M${x+9},${y}a11,11 0 0 0 22,0`;}}
    return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><path d="${o}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-opacity=".55"/><path d="${i}" fill="none" stroke="currentColor" stroke-width="1.2" stroke-opacity=".28"/></svg>`;}
  if(p==='p-feathers'){let b='';for(let c=0,x=30;x<1030;c++,x+=56)for(let y=-10+(c%2)*22;y<340;y+=44){const a=c%2?28:-28;
      b+=`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0,-24C9,-12 9,10 0,24C-9,10 -9,-12 0,-24Z" fill-opacity=".3"/><path d="M0,-22V28M0,-8L6,-14M0,0L-6,-6M0,8L6,2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-opacity=".6"/></g>`;}
    return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="currentColor">${b}</g></svg>`;}
  return f.apply(this,arguments);
})(czPatSVG);
/* the Serpent flag pattern: a serpent winds across the field from the hoist, its head at the fly (FG_PAT.serpent) */
let fgSerpG=null;
function fgSerpent(){if(fgSerpG)return fgSerpG;const q=v=>v.toFixed(1),Y=x=>100+42*Math.sin((x-30)*2*Math.PI/170),dY=x=>42*2*Math.PI/170*Math.cos((x-30)*2*Math.PI/170);
  const up=[],dn=[];for(let x=18;x<=248;x+=5){const w=3+11*Math.min(1,(x-18)/110),n=Math.hypot(1,dY(x)),nx=-dY(x)/n,ny=1/n;up.push(q(x+nx*w)+','+q(Y(x)+ny*w));dn.push(q(x-nx*w)+','+q(Y(x)-ny*w));}
  const hx=262,hy=Y(248)+dY(248)*14,a=Math.atan(dY(248))*180/Math.PI;
  fgSerpG={body:'M'+up.join('L')+'L'+dn.reverse().join('L')+'Z',head:`<ellipse cx="${q(hx)}" cy="${q(hy)}" rx="20" ry="14" transform="rotate(${q(a)} ${q(hx)} ${q(hy)})"/>`,
    eye:[hx+8*Math.cos((a-38)*Math.PI/180),hy+8*Math.sin((a-38)*Math.PI/180)],tongue:(()=>{const t=a*Math.PI/180,bx=hx+19*Math.cos(t),by=hy+19*Math.sin(t),ex=bx+12*Math.cos(t),ey=by+12*Math.sin(t);
      return `M${q(bx)},${q(by)}L${q(ex)},${q(ey)}M${q(ex)},${q(ey)}l${q(6*Math.cos(t-.5))},${q(6*Math.sin(t-.5))}M${q(ex)},${q(ey)}l${q(6*Math.cos(t+.5))},${q(6*Math.sin(t+.5))}`;})()};
  return fgSerpG;}
/* the Ouroboros frame: a serpent all the way round the flag, its head at the upper hoist taking its own tail */
CZ_FR['f-ouroboros']=[18,18,264];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-ouroboros')return f.apply(this,arguments);
  const q=v=>(+v).toFixed(2),body=`M30,9H281Q291,9 291,19V${q(H-19)}Q291,${q(H-9)} 281,${q(H-9)}H19Q9,${q(H-9)} 9,${q(H-19)}V30`;
  return [`<rect width="300" height="${q(H)}" fill="#163522"/><path d="${body}" fill="none" stroke="#1b2a14" stroke-width="14.5" stroke-linecap="round"/><path d="${body}" fill="none" stroke="#5f8f3a" stroke-width="12" stroke-linecap="round"/>`+
    `<path d="${body}" fill="none" stroke="#3f6a26" stroke-width="7" stroke-dasharray="3 4.5"/><path d="${body}" fill="none" stroke="#c9d98a" stroke-width="1" stroke-opacity=".7" transform="translate(0 2.2)"/>`,
    `<path d="M9,30L9,22L12,26Z" fill="#5f8f3a"/><g transform="translate(19 15) rotate(35)"><ellipse rx="13" ry="9" fill="#5f8f3a" stroke="#1b2a14" stroke-width="1.3"/><path d="M8,-2L15,0L8,2Z" fill="#a4161a"/><circle cx="2" cy="-3.6" r="2" fill="#f4d35e"/><circle cx="2.4" cy="-3.6" r=".9" fill="#1b2a14"/></g>`];
})(czFrameArt);
/* the Here Be Dragons stamp: an old map's cartouche, a dragon and the warning in two languages */
czStampArt=(f=>function(s,n){
  if(s!=='s-dragons')return f.apply(this,arguments);
  return `<svg viewBox="0 0 176 96" aria-hidden="true"><g transform="rotate(-3 88 48)"><g fill="none" stroke="#2f5d3a"><ellipse cx="88" cy="48" rx="84" ry="44" stroke-width="3"/><ellipse cx="88" cy="48" rx="77" ry="37" stroke-width="1" stroke-dasharray="3 2.5"/></g>`+
    `<g transform="translate(14 22) scale(.52)">${czCharge('dragon','#2f5d3a','rgba(255,255,255,.55)',1)}</g><g fill="#2f5d3a"><text x="114" y="42" text-anchor="middle" class="cz-st-big" font-size="12" letter-spacing="1.2">HERE BE</text>`+
    `<text x="114" y="59" text-anchor="middle" class="cz-st-big" font-size="16" letter-spacing="1.5">DRAGONS</text><text x="114" y="73" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="9">hic sunt dracones</text></g></g></svg>`;
})(czStampArt);
/* the Dragon's Hoard beside the capital: a green dragon curled on a heap of gold, drawn on the map from the Shop's own
   drawing (a picture made once, BST_PIN), lower right of the capital and moved clear of its name as the other markers are */
SHOP_PIN['pn-hoard']=`<ellipse cx="64" cy="45" rx="17" ry="4.5" fill="#b8861f" stroke="currentColor" stroke-width="1.1"/><path d="M48,44Q52,34 64,33Q76,34 80,44Z" fill="#e2b33c" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/>`+
  `<g fill="#f3d36b" stroke="currentColor" stroke-width=".7"><ellipse cx="55" cy="41" rx="3.2" ry="1.4"/><ellipse cx="66" cy="37" rx="3.2" ry="1.4"/><ellipse cx="73" cy="42" rx="3.2" ry="1.4"/><ellipse cx="60" cy="38" rx="2.6" ry="1.1"/></g>`+
  `<g transform="translate(51 8) scale(.27)">${czCharge('dragon','#3f7d3a','#1a2f18',0)}</g>`;
let BST_PIN=null;
function bstPinImg(){if(BST_PIN)return BST_PIN.ok?BST_PIN.img:null;const img=new Image();BST_PIN={img,ok:false};img.onload=()=>{BST_PIN.ok=true;try{redrawMaps();}catch(e){}};
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="44 4 42 46" width="168" height="184" color="#1d2a2a">${SHOP_PIN['pn-hoard']}</svg>`);return null;}
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-hoard')return;const img=bstPinImg();if(!img)return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-18*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+16*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    const k=0.56*u;g.drawImage(img,bx+(44-48)*k,by+(4-46)*k,42*k,46*k);});
}});
/* Dragon Scale over the land: three overlapping scales in every hex, the same in every hex (and in the Shop's picture,
   ctgLandSVG) */
const BST_SCALE=[[-.34,.1],[.34,.1],[0,-.32]];/* te-scales is in the MLK_TE list itself (test/map-look.test.mjs reads it) */
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-scales')return f.apply(this,arguments);
  if(M.draft||M.s*HEX_W<7)return;
  const R=HEX_R,s=M.s,ink=ctgMix(col,ctgDark(M.col.sheet)?0.55:-0.5);g.beginPath();for(const i of cells)hexFill(g,i,R+0.4);g.clip();
  g.beginPath();for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i];for(const [u,v] of BST_SCALE){const cx=x+u*R,cy=y+v*R,r=R*.36;g.moveTo(cx+r,cy);g.arc(cx,cy,r,0,Math.PI);}}
  g.globalAlpha=0.5;g.strokeStyle=ink;g.lineWidth=Math.max(0.7/s,R*0.08);g.stroke();g.globalAlpha=1;
})(ctgFinish);
/* the Griffin Seal on letters: the Griffin in gold on green wax */
dmWaxN=(f=>function(n,ls){if(ls!=='ls-e-griffin'||!n)return f.apply(this,arguments);
  return `<span class="dm-wax ls-e-griffin" aria-hidden="true"><svg viewBox="0 0 100 100">${czCharge('griffin','#ecc95e','rgba(0,0,0,.35)',1)}</svg></span>`;})(dmWaxN);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.BST={BST_ART,BST_NAMES,fgSerpent,shopPack:()=>shopBeastPack(S.nation),charge:(k,c,d,fl)=>czCharge(k,c||'#e8b730',d||'#5a3a00',fl),
  flag:p=>flagSVG(Object.assign({},S.nation.flag,p),''),framed:(fr,p)=>czFramed(fr,flagSVG(Object.assign({},S.nation.flag,p||{}),'')),stamp:s=>czStampArt(s,S.nation),pat:p=>czPatSVG(p,7),
  land:te=>ctgLandSVG(S.nation,{big:1,te}),letter:(lp,ls,x)=>shopEmbLetter(S.nation,lp,ls,'','',x),hero:o=>hero(shopPv(S.nation,o)),arms:(s,c)=>czArmsSVG({...(cz(S.nation).a||czDefaultArms(S.nation)),s,c,d:'plain',t:['vert','or'],ct:'or'}),
  pin:()=>`<svg viewBox="44 4 42 46" width="84" height="92">${SHOP_PIN['pn-hoard']}</svg>`,cz:()=>cz(S.nation),mine:()=>[...czMine()].filter(id=>SHOP_IDS.beastpack.includes(id)),ids:()=>SHOP_IDS.beastpack.slice()};}catch(e){}


/* ───────── Citadel Ares: base sieges, and a base that falls (#832; docs/ca-sieges.md; ideas 48, 474 and 471) ─────────
   A division that wins the hex of an enemy's base besieges it: 2, 4, 6, 9 or 12 hours by the base's level, then the final
   storm. The server decides all of it (functions/ca-siege-due.js); this part shows it to the two nations it is about, from
   what the page follows already: the nation's own bases (ca.bases: sg, who besieges one, and sl, how the last siege of it
   ended), its own marches (ca.marches: sg, the siege a division stands in, and se, how it ended) and its army (ca.army: ru,
   the ruins its fallen bases left). It adds:
     - on a besieged base's card and in the besieger's, when the final storm comes; a notice on the first page, bell entries,
       and a ring with the time left on the World map;
     - the ruins: on the Cities page under the bases, and on the map's panel at their hex, with Rebuild (civic op caRebuild,
       functions/ca-siege.js): a founding on the ruin's hex under its old name, for a share of a new base's price;
     - when a siege is due, the server is asked for it at once (op caResolve), as for a march.
   The divisions a fallen base left with no base are on the divisions section (game/lazy/cadivs.js). A final storm's
   pop-up is the battles' own (2026-12-26-ca-battle-popup.js); the push message and the letter are not here yet.
   Dark: only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is off. */
const CBG={asked:0,t:0};
/* the nation's bases under siege; the sieges its own divisions stand in, one a base: {c, nm, end, t}; its ruins, latest first */
const cbgOn=()=>cabMine().filter(b=>b&&b.sg&&b.sg.end>0);
function cbgMine(){const out=new Map();for(const m of CMR.all?CMR.all.values():[])if(m.hd&&m.sg&&m.sg.end>0&&Number.isInteger(m.to)&&!out.has(m.to))out.set(m.to,{c:m.to,nm:m.sg.nm,end:m.sg.end,t:m.sg.t,cp:m.sg.cp});return [...out.values()];}
function cbgRuins(){const ru=CDV.army&&CDV.army.ru;return Object.entries(ru&&typeof ru==='object'?ru:{}).filter(([,r])=>r&&Number.isInteger(r.c)&&r.c>=0&&r.c<MAP.N&&r.nm).map(([id,r])=>({...r,id})).sort((a,b)=>b.t-a.t);}
const cbgRuinAt=c=>caHere('ca1')&&cbgRuins().find(r=>r.c===c)||null;
const cbgPaid=id=>cbgRuins().some(r=>Array.isArray(r.py)&&r.py.includes(id));
/* cbg-rules */
/* what rebuilding a ruin costs now: a share (siege.rebuild) of what a new base would, rounded up (the server's ruinPrice) */
function cbgPrice(){
  const whole=cabPrice(cabCounted()+1),x=caCfg('siege.rebuild'),share=typeof x==='number'&&x>=0?Math.min(1,x):0.5;if(!whole)return null;
  const out={};for(const [r,v] of Object.entries(whole)){const p=Math.ceil(v*share-1e-9);if(p>0)out[r]=p;}
  return out;
}
/* why a ruin cannot be rebuilt now, or '': its hex is the nation's own still, a founding's rules hold there, and there is room
   for one more base (Muster Day's, mu, does not count, as before it fell) */
function cbgWhy(r,T,now){
  const mi=T.byId[myId()];if(mi===undefined)return 'Settle your nation on the map first.';
  if(T.owner[r.c]!==mi)return 'Its hex is not your land any more. Win it back first.';
  return cabSpotWhy(r.c,T,now)||(r.mu===true&&cabMine().length<CAB_MAX?'':cabLimitWhy(now));
}
/* cbg-rules end */
/* the ceasefire that holds a siege up now, in a sentence (#845, functions/ca-siege-hold.js siegeStill); or '' */
const cbgStill=(cp,now)=>cp&&cp.x>now?` The siege stands still in the ceasefire, until ${peaceWhen(cp.x,now)}.`:'';
const cbgLeft=(end,now)=>end>now?`in ${fmtDur(end-now)} (${peaceWhen(end,now)})`:'any moment now';
/* how a siege ended with the base still standing */
const CBG_END={held:()=>'its last stand held',relief:who=>`${who} was driven off its hex`,left:who=>`${who} left it`,peace:()=>'the war was over'};
const cbgShow=c=>`<button type="button" class="linkish small" data-act="cab-show" data-c="${c}">Show on the map</button>`;

/* ── on a base's card ── */
cabCardHTML=(f=>function(b){
  const h=f.apply(this,arguments);
  try{const now=Date.now(),p=b.mine?cabMine().find(x=>x.id===b.id):null,g=p&&p.sg,mine=b.mine?null:cbgMine().find(x=>x.c===b.hex);let x='';
    if(g&&g.end>0)x=`<div class="cbg-on"><p><b>Under siege</b> by ${esc(nameOf(g.by))}. The final storm comes ${esc(cbgLeft(g.end,now))}.${esc(cbgStill(g.cp,now))}</p><p class="hint">Win its hex back before then, and the siege is over. If not, the divisions inside make a last stand, or the Home Guard where it is stronger. If the storm wins, the base falls.</p></div>`;
    else if(mine)x=`<div class="cbg-on"><p><b>You besiege it.</b> Your final storm comes ${esc(cbgLeft(mine.end,now))}.${esc(cbgStill(mine.cp,now))}</p><p class="hint">Your divisions there defend the hex until then. If they lose it, or all go home, the siege is over.</p></div>`;
    else if(p&&p.sl&&CBG_END[p.sl.how]&&now-p.sl.t<regMs(2*864e5))x=`<p class="hint cbg-was">The siege by ${esc(nameOf(p.sl.by))} is over: ${esc(CBG_END[p.sl.how](nameOf(p.sl.by)))}.</p>`;
    /* under its name, above everything else there is to do with it */
    return x?h.replace(/<p class="cab-nm">[\s\S]*?<\/p>/,m=>m+x):h;}catch(e){return h;}
})(cabCardHTML);
/* the free move of Muster Day's base waits until the siege is over (the server's moveWhy) */
camMoveWhy=(f=>function(b){return b&&b.sg?`${b.nm||'Your base'} is under siege. It cannot be moved now.`:f.apply(this,arguments);})(camMoveWhy);

/* ── the ruins ── */
function cbgRuinHTML(r,T,now,where){
  const why=cbgWhy(r,T,now),price=cbgPrice(),x=caCfg('siege.rebuild'),id='ru:'+r.id,busy=CAB.busy&&CAB.mc===id;
  const msg=CAB.msg&&CAB.mc===id?`<p class="war-msg" role="alert">${esc(CAB.msg)}</p>`:'',miss=price?lacking(price,cabHave(now)):[];
  let h=`<div class="cbg-ruin" data-id="${esc(r.id)}">${where==='mp'?'':`<p class="cab-nm"><b>${esc(r.nm)}</b> <span class="chip">In ruins</span></p>`}<p class="hint">${esc(cap1(placePhrase(r.c)))} · once ${esc(CAB_LV[r.lv]?(/^[AEIOU]/.test(CAB_LV[r.lv])?'an ':'a ')+CAB_LV[r.lv]:'a base')}, it fell to ${esc(nameOf(r.by))} on ${esc(fmtDate(r.t))}.</p>`;
  if(cabActs()&&price){
    h+=`<p class="hint">Rebuilding it costs ${esc(costText(price))}, ${Math.round((typeof x==='number'?x:0.5)*100)}% of a new base’s price. It rises as an Outpost, with no buildings and no free division.</p>`;
    h+=why?`<p class="hint cab-why">${esc(why)}</p>`:`<button type="button" class="btn sm" data-act="cbg-build" data-id="${esc(r.id)}"${miss.length||CAB.busy?' disabled':''}>${busy?'Rebuilding…':'Rebuild '+esc(r.nm)}</button>`+(miss.length?`<p class="hint">You need ${esc(list(miss))} more.</p>`:'');
  }
  return h+msg+(where==='mp'?'':`<p>${cbgShow(r.c)}</p>`)+`</div>`;
}
cabCitiesHTML=(f=>function(){
  const h=f.apply(this,arguments);if(!h)return h;const L=cbgRuins();if(!L.length)return h;
  const T=territory(),now=Date.now();
  return h.replace(/<\/section>$/,()=>`<h3 class="h3" id="cbg-h">Bases in ruins</h3><div class="cab-list">${L.map(r=>cbgRuinHTML(r,T,now,'cx')).join('')}</div></section>`);
})(cabCitiesHTML);
MAP_PANEL.push(ctx=>{
  const c=ctx&&ctx.cell;if(!(c>=0)||!caHere('ca1')||!S.nation||cabAt(c))return '';
  try{const r=cbgRuinAt(c);return r?`<section class="cab-panel" data-ca="ca1" aria-label="The ruins of a military base"><h3 class="lbl-h">The ruins of ${esc(r.nm)}</h3>${cbgRuinHTML(r,territory(),Date.now(),'mp')}</section>`:'';}catch(e){return '';}
});
/* a ruin keeps its name and its hex for the day it is rebuilt: a new base takes neither */
cabIdea=(f=>function(c,k,t){const used=new Set(cbgRuins().map(r=>r.w));let x=f(c,k,t);for(let i=1;i<=CAB_WORDS.length&&used.has(x.w);i++)x=f(c,k,t+i);return x;})(cabIdea);
cabSites=(f=>function(){return f.apply(this,arguments).filter(c=>!cbgRuinAt(c));})(cabSites);
/* a payment a ruin took has paid: it goes to nothing else, and is let go */
cabLeft=(f=>function(){const e=f.apply(this,arguments);return e&&cbgPaid(e.id)?null:e;})(cabLeft);
cabSettle=(f=>function(){const e=caHere('ca1')&&!CAB.busy?cabEsc(S.nation):null;if(e&&cbgPaid(e.id))return cabPayDo('drop',e.id);return f.apply(this,arguments);})(cabSettle);
/* rebuilding: the price set aside and saved first (cabPaid, as a founding's), then the server raises the ruin */
async function cbgBuild(id){
  if(CAB.busy||!caHere('ca1')||!S.nation||!cabActs())return;
  CAB.mc='ru:'+id;const draw=()=>{if(S.view==='map'){try{updateMapPanel();redrawMaps();}catch(e){render();}}else render();},say=m=>{CAB.msg=m;draw();};
  if(CAB.mine===null)return say('Your bases are still being read. Try again in a moment.');
  cabSettle();
  const now=Date.now(),r=cbgRuins().find(x=>x.id===id);if(!r)return say('No such ruin of yours.');
  const why=cbgWhy(r,territory(),now),price=cbgPrice();if(why)return say(why);if(!price)return say('Military bases are not ready yet.');
  const miss=lacking(price,cabHave(now));if(miss.length)return say('You need '+list(miss)+' more.');
  CAB.busy=true;say('');
  const x=await cabPaid(price,op=>op({op:'caRebuild',id}),say,'The base could not be rebuilt just now.');if(!x)return;
  if(Array.isArray(CAB.mine)&&!CAB.mine.some(b=>b.id===x.base.id)){CAB.mine=CAB.mine.concat([x.base]);CAB.ver++;}
  if(CDV.army&&CDV.army.ru){const ru={...CDV.army.ru};delete ru[id];CDV.army={...CDV.army,ru};}
  CAB.msg='';CAB.mc=-1;draw();toast(`${x.base.nm} stands again ${placePhrase(x.base.c)}.`);
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="cbg-build"]');if(!el||!S.nation||!caHere('ca1'))return;e.preventDefault();cbgBuild(el.dataset.id||'');});

/* ── a siege falls due: the server is asked for it at once, once every 30 seconds at most ── */
function cbgDue(){
  clearTimeout(CBG.t);if(!S.nation||!caHere('ca1'))return;
  const now=Date.now(),ends=cbgOn().map(b=>b.sg.end).concat(cbgMine().map(m=>m.end));if(!ends.length)return;
  let soon=Math.min(...ends);
  if(soon<=now){if(now-CBG.asked>=30000){CBG.asked=now;window.claude.use('referee').then(a=>a&&a.caResolve&&a.caResolve()).catch(()=>{});}soon=CBG.asked+30000;}
  CBG.t=setTimeout(()=>{try{cbgDue();if(S.view==='cities')render();else if(S.view==='map'){updateMapPanel();redrawMaps();}}catch(e){}},Math.min(Math.max(1000,soon-now+1500),6*3600000));
}
cabDue=(f=>function(){const r=f.apply(this,arguments);try{cbgDue();}catch(e){}return r;})(cabDue);
cmrDue=(f=>function(){const r=f.apply(this,arguments);try{cbgDue();}catch(e){}return r;})(cmrDue);

/* ── the notice on the first page, and the bell ── */
warNotice=(f=>function(){
  let h='';
  try{const now=Date.now(),L=S.nation&&S.mode==='world'&&caHere('ca1')?cbgOn().sort((a,b)=>a.sg.end-b.sg.end):[],b=L[0];
    if(b)h=`<button class="notice war cbg-n" data-ca="ca1" data-act="cab-show" data-c="${b.c}"><span class="notice-k">Siege</span><span>${esc(nameOf(b.sg.by))} besieges ${esc(b.nm)}. The final storm comes ${esc(cbgLeft(b.sg.end,now))}.${esc(cbgStill(b.sg.cp,now))} Win its hex back before then.${L.length>1?` ${L.length-1} more of your bases ${L.length===2?'is':'are'} under siege.`:''}</span><span class="notice-go">Show the map →</span></button>`;}catch(e){}
  return h+f.apply(this,arguments);
})(warNotice);
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n!==S.nation||S.mode!=='world'||!caHere('ca1'))return [];
  const out=[],say=(t,txt,go)=>{if(t>0&&now-t<7*864e5)out.push({t,k:'war',kl:'War office',txt,go:go||'cities'});};
  for(const b of cabMine()){const g=b.sg,l=b.sl;
    if(g&&g.end>0)say(g.t,`${nameOf(g.by)} has laid siege to ${b.nm}. The final storm comes at ${peaceWhen(g.end,now)}.`,'map');
    else if(l&&CBG_END[l.how])say(l.t,`The siege of ${b.nm} is over: ${CBG_END[l.how](nameOf(l.by))}.`);}
  for(const r of cbgRuins())say(r.t,`${r.nm} has fallen to ${nameOf(r.by)}. You may rebuild it from its ruins.`);
  const seen=new Set();
  for(const m of CMR.all?CMR.all.values():[]){const e=m.se,g=m.sg;
    if(g&&g.end>0&&m.hd&&!seen.has(m.to)){seen.add(m.to);say(g.t,`Your division besieges ${g.nm}. Its final storm comes at ${peaceWhen(g.end,now)}.`,'map');}
    else if(e&&e.nm&&!seen.has(e.nm+e.t)){seen.add(e.nm+e.t);say(e.t,e.how==='fell'?`${e.nm} has fallen to your division.`:`Your siege of ${e.nm} is over: ${({held:'its last stand held',relief:'your division was driven off its hex',left:'your division left it',peace:'the war was over'})[e.how]||'its base is gone'}.`);}}
  return out;
});

/* ── the World map: a ring and the time left at a siege of the nation's own, and its ruins. Nobody else sees either, so
   they are drawn on the main map alone, as its marches are (2026-12-23-ca-march-map.js) ── */
let cbgDrawn={sieges:0,ruins:0};
const cbgMap=()=>caHere('ca1')&&!OBS&&!PV&&!!S.nation;
MAP_LAYERS.push({stage:'top',kinds:['main'],draw:M=>{
  if(!cbgMap()||!M.T)return;const {g,s,col}=M,now=Date.now(),W=clamp(HEX_W*s*0.8,13,30),fs=Math.round(11*(typeof axMapL==='function'?axMapL():1)),u=W/16;let n=0,k=0;
  g.save();
  for(const r of cbgRuins()){const [x,y]=M.scr(r.c);if(M.off(x,y)||cabAt(r.c))continue;k++;
    g.save();g.translate(x,y);g.lineJoin='round';g.lineWidth=Math.max(1,u*1.1);g.strokeStyle=col.ink;g.fillStyle=col.sheet;g.globalAlpha=0.75;
    g.beginPath();[[-7,6],[-7,-3],[-5,-1],[-3,-4],[-2,1],[1,2],[3,-1],[4,3],[7,1],[7,6]].forEach(([a,b],i)=>{if(i)g.lineTo(a*u,b*u);else g.moveTo(a*u,b*u);});g.closePath();g.fill();g.stroke();g.restore();}
  g.font='600 '+fs+'px '+MAP_FONT;g.textAlign='center';g.textBaseline='middle';
  for(const q of cbgOn().map(b=>({c:b.c,end:b.sg.end})).concat(cbgMine())){const [x,y]=M.scr(q.c);if(M.off(x,y))continue;n++;
    g.strokeStyle=col.stamp;g.lineWidth=Math.max(1.6,u*1.6);g.setLineDash([4*u,2.4*u]);g.beginPath();g.arc(x,y-u,12*u,0,Math.PI*2);g.stroke();g.setLineDash([]);
    if(s*HEX_W<9)continue;
    const t='Storm '+(q.end>now?'in '+fmtDur(q.end-now):'any moment'),w=mapTW(g,t)+14,h=fs+8,bx={x:x-w/2,y:y-13*u-h-3,w,h};
    for(let i=0;i<4&&(M.boxes||[]).some(z=>z.x<bx.x+w&&bx.x<z.x+z.w&&z.y<bx.y+h&&bx.y<z.y+z.h);i++)bx.y-=8;
    if(M.boxes)M.boxes.push(bx);g.fillStyle=col.sheet;g.lineWidth=1.5;g.beginPath();g.rect(bx.x,bx.y,w,h);g.fill();g.stroke();g.fillStyle=col.ink;g.fillText(t,x,bx.y+h/2+0.5);}
  g.restore();cbgDrawn=M.first?{sieges:n,ruins:k}:{sieges:cbgDrawn.sieges+n,ruins:cbgDrawn.ruins+k};
}});
MAP_LEGEND.push(()=>cbgMap()&&(cbgOn().length||cbgMine().length)?`<span class="lg" data-ca="ca1"><svg class="lg-ico cbg-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/></svg>A base under siege</span>`:'');
MAP_TIP.push(({kind,cell})=>{if(kind!=='main'||cell<0||!cbgMap())return '';try{const now=Date.now(),q=cbgOn().map(b=>({c:b.c,end:b.sg.end})).concat(cbgMine()).find(x=>x.c===cell),r=q||cabAt(cell)?null:cbgRuinAt(cell);
  return q?`Under siege: the final storm comes ${cbgLeft(q.end,now)}`:r?`The ruins of ${r.nm}`:'';}catch(e){return '';}});

/* ── the Forbidden Reach's scenario "Besiege and take a base" (2026-12-14-reach-scenarios.js): the hex of nation id's land nearest
   to a base of this nation where a base could stand, or -1 ── */
function cbgSceneHex(id){
  const T=territory(),i=T.byId[id],from=cabMine().map(b=>b.c);if(i===undefined||!from.length)return -1;
  const C=cityState(T),now=Date.now(),kept=cabWonderCells(),L=[];
  for(let c=0;c<MAP.N;c++)if(T.owner[c]===i&&MAP.T[c]>=2)L.push([Math.min(...from.map(b=>hexDist(b,c))),c]);
  const x=L.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).find(([,c])=>!isLake(c)&&!T.isCap[c]&&!C.byCell.has(c)&&!cabAt(c)&&!fcFreeAt(c)&&!gtAtCell(T,c,now)&&!gdAt(c,now)&&!riverOf(c)&&!kept.includes(c));
  return x?x[1]:-1;
}
/* for the tests (test/ca-siege-e2e.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caSieges={CBG,on:cbgOn,mine:cbgMine,ruins:cbgRuins,price:cbgPrice,why:id=>{const r=cbgRuins().find(x=>x.id===id);return r?cbgWhy(r,territory(),Date.now()):'none';},build:cbgBuild,hex:cbgSceneHex,drawn:()=>cbgDrawn,due:cbgDue};}catch(e){}

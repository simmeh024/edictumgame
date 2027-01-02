/* ───────── Citadel Ares: asking for passage in secret (#927; docs/ca-passage.md; ideas 687 to 691) ─────────
   A nation that is no friend may be asked to let this nation's armies over some hexes of its land, for some hours, against an offer
   or a promise. The two do it in a room of their own, which nobody else can see: a window (lazy page caask), opened from the march
   planner where that land lies in the way, from the other nation's war box, the War Room, the first page and the notices.
   The server keeps each side its own copy (caForces/{uid}/ask/{other}, functions/ca-ask-core.js askView) and judges every act (civic
   op caAsk). This part follows the copies, and does what the rest of the game needs of them:
     - cakLets, the land open to this nation's armies, hex by hex, and cakMay, whether a nation can be asked: for the planner;
     - what comes back, or comes in, goes into the stock once each, with what refits give back (CRF_BACKS);
     - a nation told in confidence has a line of its own (t-{request}): who asked whom, and for which hexes.
   Dark: only where Citadel Ares 1 is on (caHere('ca1')), and sent only where its lever Casus belli is open too (casHere). */
const CAK={key:'',off:null,reads:0,ready:false,err:'',all:new Map(),tips:new Map(),old:[],sn:[],busy:'',f:null,show:'',t:0,asked:0};
LZ_API.caaskcore=()=>({});
LZ_API.caask=()=>({S,CAK,MAP,HEX_R,HEX_W,hexFill,edgeList,esc,list,hexWord,peaceWhen,casName,casLeft,casUI,casGone,regMs,lzMod,corCost,cabHave,enemies,findNation,allies:cakAllies,may:cakMay,act:cakAct,pay:cakAsk,look:cakLook,go});
const cakHere=()=>caHere('ca1')&&!OBS&&!PV&&!!S.nation&&S.mode==='world';
/* a copy that still waits for its answer, and one whose land is open now */
const cakWaits=(c,now)=>!!c&&c.st==='ask'&&now<c.x,cakOn=(c,now)=>!!c&&c.st==='yes'&&now<c.x;
const cakName=c=>casName(c.o,c.on);
const cakLive=now=>[...CAK.all.values()].filter(c=>cakWaits(c,now)||cakOn(c,now)).sort((a,b)=>a.x-b.x);
/* the nations that let this one's armies over their land now: id → {hx: the hexes, x: until when} */
function cakLets(now){const m=new Map();if(cakHere())for(const c of CAK.all.values())if(c.s==='u'&&cakOn(c,now))m.set(c.o,{hx:new Set(c.hx),x:c.x});return m;}
/* can nation id be asked for passage? {k}: '' never (an ally, an enemy, one that is hidden); 'ask' yes; or what stands in the way:
   'wait' this nation's request, 'mine' theirs to it, 'on' a passage either way, 'no' a refusal and 'day' three requests in a day, both until t */
function cakMay(id,now=Date.now()){
  const x=findNation(id);if(!cakHere()||!casHere()||!CAK.ready||!x||x.me||x.hid||alSame(S.uid,id)||warWith(id).war||x.npc&&REG.id!==CA_REG)return {k:''};
  const c=CAK.all.get(id),K=lzMod('caaskcore');if(!K)return {k:'load'};
  if(cakWaits(c,now))return {k:c.s==='u'?'wait':'mine',t:c.x};if(c&&c.st==='yes')return {k:'on',t:c.x,s:c.s};
  if(c&&c.ag>now)return {k:'no',t:c.ag};const t=K.askDay({sn:CAK.sn},now,regMs);return t?{k:'day',t}:{k:'ask'};
}
/* all that cakMay and cakLets go by, for a page that keeps what it worked out */
const cakSig=now=>[CAK.ready,!!lzMod('caaskcore'),CAK.sn.join(),...[...CAK.all.values()].map(c=>c.o+c.st+c.x+(c.ag||'')+(now<c.x))].join('|');
/* the players' nations that share an alliance with this one: those a host may tell */
function cakAllies(){const out=new Map();for(const A of alliancesOf(S.uid))if(A.srv&&!A.npc)for(const id of A.members){const x=id!==S.uid&&!NPC_SET.has(id)?findNation(id):null;if(x&&!x.hid)out.set(id,x.n.name);}return [...out].map(([id,n])=>({id,n})).sort((a,b)=>a.n.localeCompare(b.n));}

/* ── sent ── only where the update is on; anywhere else no call leaves the page */
const cakOut='There is no asking for passage here yet.';
const cakAway='The server could not be reached. Check your connection and try again.';
const cakDraw=()=>{try{const m=lzMod('caask');if(m)m.again();}catch(e){}if(S.view==='map'){updateMapPanel();redrawMaps();}else if(S.view==='war'||S.view==='visit'||S.view==='nation')quietRender();};
function cakTook(r){if(r&&r.ok&&r.ask){const c=r.ask,k=CAK.all.get(c.o);if(!k||!(k.at>c.at))CAK.all.set(c.o,c);cakTick();}}
const cakWhy=e=>{const c=e&&e.code,u=e&&e.details&&e.details.until,now=Date.now();return c==='unavailable'||c==='internal'||c==='deadline-exceeded'||!(e&&e.message)?cakAway:e.message+(u>now?` It can be done again at ${peaceWhen(u,now)}.`:'');};
/* an answer, or what else is done about the request with nation id (q: {a, i, to}). → '' or what went wrong */
async function cakAct(id,q){
  if(!cakHere())return cakOut;if(CAK.busy)return 'Try again in a moment.';CAK.busy=q.a;let r=null,why='';
  try{const api=await window.claude.use('civic');r=await api.request({op:'caAsk',d:id,...q});}catch(e){why=cakWhy(e);}
  CAK.busy='';if(!why&&!(r&&r.ok&&r.ask))why=cakAway;if(why)return why;
  cakTook(r);const c=r.ask,nm=cakName(c),now=Date.now();
  toast(q.a==='yes'?`${nm} may cross your land until ${peaceWhen(c.x,now)}.`:q.a==='no'?`You refused ${nm}.`:q.a==='back'?'You took your request back.':q.a==='end'?`${nm} must be off your land by ${peaceWhen(c.x,now)}.`:`${r.n===1?'One ally knows':`${r.n||q.to.length} allies know`} of it now.`);
  return '';
}
/* a request sent: what it offers is set aside first, as the price of a base is (cabPaid). q: {hx, n, r, vow, tg}. → '' or what went wrong */
async function cakAsk(id,q){
  const r=q.r||{},d={op:'caAsk',a:'ask',d:id,hx:q.hx,n:q.n,r,...(q.vow?{vow:q.vow}:{}),...(q.tg?{tg:q.tg}:{})};let got=null,why='';
  if(!cakHere())return cakOut;if(CAK.busy||CAB.busy)return 'Try again in a moment.';CAK.busy='ask';
  if(!Object.keys(r).length){try{const api=await window.claude.use('civic');got=await api.request(d);}catch(e){why=cakWhy(e);}}
  else if(CAB.mine===null)why='Your bases are still being read. Try again in a moment.';
  else{
    cabSettle();const e=cabLeft();if(e&&JSON.stringify(Object.entries(e.r).sort())!==JSON.stringify(Object.entries(r).sort()))cabPayDo('rel',e.id);
    CAB.busy=true;got=await cabPaid(r,send=>send(d).catch(x=>{throw Object.assign(new Error(cakWhy(x)),{details:x&&x.details});}),m=>{why=m;},cakAway);
  }
  CAK.busy='';if(!why&&!(got&&got.ok&&got.ask))why=cakAway;if(why)return why;
  cakTook(got);const c=got.ask,now=Date.now();
  toast(cakOn(c,now)?`${cakName(c)} lets your armies through until ${peaceWhen(c.x,now)}.`:`${cakName(c)} has your request. It can answer until ${peaceWhen(c.x,now)}.`);return '';
}
/* what came of an offer, into the stock: back to the one that made it, or to the host of a passage that ran its time. Of a region this
   nation has moved away from too (old) */
CRF_BACKS.push(()=>!cakHere()?[]:!CAK.ready&&!CAK.err?null:[...CAK.all.values(),...CAK.old].flatMap(c=>(Array.isArray(c.py)?c.py:[]).map(p=>({id:p.id,r:p.r,say:s=>p.w==='in'?`${cakName(c)} paid for its passage: ${s}.`:`What you offered ${cakName(c)} is back in your stock: ${s}.`}))));

/* ── following them ── */
function cakStop(){if(CAK.off)try{CAK.off();}catch(e){}clearTimeout(CAK.t);Object.assign(CAK,{key:'',off:null,ready:false,err:'',all:new Map(),tips:new Map(),old:[],sn:[],show:''});}
/* drawn again when the next of them is over; the server is asked to end it at once, once every 30 seconds at most (cmrDue) */
function cakTick(){
  clearTimeout(CAK.t);const now=Date.now();let soon=Infinity;for(const c of CAK.all.values())if(c.st==='ask'||c.st==='yes')soon=Math.min(soon,c.x);if(soon===Infinity)return;
  if(soon<=now){if(now-CAK.asked>=30000){CAK.asked=now;window.claude.use('referee').then(a=>a&&a.caResolve&&a.caResolve()).catch(()=>{});}soon=CAK.asked+30000;}
  CAK.t=setTimeout(()=>{try{cakTick();cakDraw();}catch(e){}},Math.min(Math.max(1000,soon-now+700),6*3600000));
}
function cakFollow(){
  const on=!!(S.db&&S.uid&&REG&&cakHere()),key=on?S.uid+'|'+REG.id:'';if(key===CAK.key)return;cakStop();if(!on)return;CAK.key=key;
  CAK.off=S.db.collection('caForces/'+S.uid+'/ask').as('ca.asks').onSnapshot(qs=>{CAK.reads++;if(CAK.key!==key)return;
    const all=new Map(),tips=new Map(),old=[];let sn=[];
    for(const d of qs.docs){const c=d.data();if(!c)continue;if(c.reg!==REG.id){if(Array.isArray(c.py))old.push(c);continue;}if(d.id==='_')sn=Array.isArray(c.sn)?c.sn:[];else if(!Array.isArray(c.hx))continue;else if(c.s==='t')tips.set(d.id,{...c,id:d.id});else if(c.s==='u'||c.s==='h')all.set(c.o,c);}
    Object.assign(CAK,{all,tips,old,sn,ready:true,err:''});cakTick();try{crfTake();}catch(e){}cakDraw();refreshBell(Date.now());},()=>{CAK.err='Your requests for passage could not be read just now.';});
}
shell=(f=>function(){try{cakFollow();}catch(e){}return f.apply(this,arguments);})(shell);

/* ── the room ── its window, and what it goes by, are fetched first. o: {hx: the hexes a march needs, tg: the nation it goes against} */
function cakRoom(id,el,o){
  if(!cakHere()||document.querySelector('[aria-modal="true"]'))return Promise.resolve();if(el)CCB.opener=el;
  return Promise.all(['cacasuscore','cacasus','caaskcore','caask'].map(n=>lzLoad(n))).then(m=>m[3].room(id,o),()=>toast('The room could not be loaded. Check the connection and try again.'));
}
/* the hexes of one on the World map, outlined until another is looked at */
function cakLook(key,c){CAK.show=key;casGone();centerMain(c,NEAR_Z);const at=()=>{S.mapSel=null;S.mapCell=c;S.mapTarget=null;S.mapClaim=null;S.mapSite=null;S.mapInspect=null;};at();if(S.view!=='map'){go('map');at();}updateMapPanel();redrawMaps();}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-cak]');if(!el||el.disabled||!cakHere())return;e.preventDefault();
  if(el.dataset.cak==='room'){const o=document.getElementById('cas-dlg');if(!o)cakRoom(el.dataset.id,el);return;}
  const m=lzMod('caask');if(m)m.on(el);else lzLoad('caask').then(x=>x.on(el),()=>{});});
for(const ev of ['input','change'])document.addEventListener(ev,e=>{if(!CAK.f||!e.target.closest||!e.target.closest('.cak'))return;const m=lzMod('caask');if(m)m.edit(e.target);});

/* ── on the map ── those that stand, and the one that is looked at */
const cakShown=now=>{const l=cakLive(now),o=CAK.show&&(CAK.all.get(CAK.show)||CAK.tips.get(CAK.show));return o&&!l.includes(o)?[...l,o]:l;};
MAP_LAYERS.push({stage:'over',kinds:['main'],draw:M=>{if(!M.T||!cakHere()||!(CAK.all.size||CAK.tips.size))return;const l=cakShown(Date.now());if(!l.length)return;const m=lzMod('caask');if(m)m.area(M,l);}});
MAP_PANEL.push(ctx=>{
  if(S.mpMode||!cakHere()||!(CAK.all.size||CAK.tips.size)||(ctx&&ctx.sel!=null&&ctx.sel===S.uid))return '';const c=csnCell(),now=Date.now(),l=c==null?[]:cakShown(now).filter(x=>x.hx.includes(c));if(!l.length)return '';
  const at=x=>esc(peaceWhen(x.x,now)),nm=x=>esc(cakName(x));
  return l.map(x=>`<p class="hint" data-ca="ca1">${x.s==='t'?`${nm(x)} asked ${esc(casName(x.h,x.hn))} to let its armies over this hex.`
    :cakOn(x,now)?x.s==='u'?`Your armies may go over this hex until ${at(x)}.`:`You let the armies of ${nm(x)} over this hex until ${at(x)}.`
    :cakWaits(x,now)?x.s==='u'?`You asked ${nm(x)} to let your armies over this hex.`:`${nm(x)} asks to let its armies over this hex.`:`Passage over this hex was asked for, and is over.`}${x.s==='t'?'':` <button type="button" class="linkish small" data-cak="room" data-id="${esc(x.o)}">Open the room</button>`}</p>`).join('');
});

/* ── the other nation's war box, the War Room, the first page and the notices ── */
warControls=(f=>function(x){
  const h=f.apply(this,arguments);if(!x||x.me||!cakHere())return h;const c=CAK.all.get(x.id),now=Date.now(),on=cakWaits(c,now)||cakOn(c,now);if(!on&&!c&&!cakMay(x.id,now).k)return h;
  const b=`<div class="row cak-row" data-ca="ca1"><button type="button" class="btn ghost small" data-cak="room" data-id="${esc(x.id)}">${on?cakOn(c,now)?'Passage':c.s==='h'?'They ask for passage':'You asked for passage':'Passage…'}</button></div>`;
  return !h?`<div class="war-box calm" data-ca="ca1">${b}</div>`:/<\/div>\s*$/.test(h)?h.replace(/<\/div>\s*$/,()=>b+'</div>'):h+b;
})(warControls);
warOfficeView=(f=>function(){
  const h=f.apply(this,arguments);if(!cakHere()||!(CAK.all.size||CAK.tips.size))return h;
  const m=lzMod('caaskcore')&&lzMod('caask'),s=m?m.office():`<section class="section" data-ca="ca1" aria-label="Passage">${lzWait('caask','your requests for passage')}</section>`,i=Math.max(h.indexOf('<section class="cwm-old"'),h.indexOf('<div class="wo-grid">')*(h.includes('class="cwm-old"')?0:1));
  return !s?h:i<=0?h+s:h.slice(0,i)+s+h.slice(i);
})(warOfficeView);
warNotice=(f=>function(){
  let h='';try{const now=Date.now();if(cakHere())for(const c of cakLive(now))if(c.s==='h'&&c.st==='ask')h+=`<button class="notice war" data-ca="ca1" data-cak="room" data-id="${esc(c.o)}"><span class="notice-k">Passage</span><span>${esc(cakName(c))} asks to cross ${hexWord(c.hx.length)} of your land. Only the two of you know. You can answer until ${esc(peaceWhen(c.x,now))}.</span><span class="notice-go">Answer it →</span></button>`;}catch(e){}
  return h+f.apply(this,arguments);
})(warNotice);
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n!==S.nation||!cakHere())return [];const t=now||Date.now(),out=[],say=(at,txt)=>{if(at>0&&at<=t&&t-at<14*DAY)out.push({t:at,k:'war',kl:'War office',txt,go:'war'});};
  for(const c of CAK.all.values()){const nm=cakName(c),me=c.s==='u',w=hexWord(c.hx.length);
    if(!me&&c.st==='ask')say(c.at,`${nm} asks to let its armies over ${w} of your land. You can answer until ${peaceWhen(c.x,t)}.`);
    if(!me&&c.st==='off')say(c.ed,`${nm} took its request to cross your land back.`);
    if(me&&c.oa)say(c.oa,`${nm} let your armies over ${w} of its land.`);
    if(me&&c.rv)say(c.rv,`${nm} called your passage off.`);
    if(me&&c.st==='no')say(c.ed,`${nm} does not let your armies over its land.`);
    if(c.st==='late')say(c.ed,me?`${nm} did not answer your request to cross its land.`:`You did not answer ${nm}, which asked to cross your land.`);
    if(c.st==='end')say(c.ed,me?`Your passage through the land of ${nm} is over.`:`The passage of ${nm} through your land is over.`);}
  for(const c of CAK.tips.values())say(c.at,`${casName(c.h,c.hn)} tells you in confidence: ${casName(c.o,c.on)} asked to march over ${hexWord(c.hx.length)} of its land${c.tg?`, against ${casName(c.tg.u,c.tg.n)}`:''}.`);
  return out;
});
/* for the tests (test/ca-ask-e2e.mjs, test/ca-ask-page.test.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caAsk={CAK,here:cakHere,may:cakMay,lets:cakLets,live:()=>cakLive(Date.now()),allies:cakAllies,act:cakAct,ask:cakAsk,room:cakRoom,notice:()=>warNotice(),box:x=>warControls(x),bell:()=>notifItems(Date.now()).ev.filter(x=>/passage|land/.test(x.txt||'')&&x.kl==='War office')};}catch(e){}

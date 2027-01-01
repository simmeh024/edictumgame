/* ───────── the World Gateway: paying, filing, the menu and the notices (30 December 2026; docs/world-gateway.md) ─────────
   What the economy does not need at the first page: the World Gateway page's place in the menu, a link asked for, answered
   and ended, the round every ten seconds that puts right what came of it (wgTick), stamps and exports, the stockpile's
   breakdown, the notices, the World page's table, the exports' hall of the Museum, and How to play. The page itself is
   game/lazy/gateway.js. */

/* ── what comes from where: one export of each region, for the Museum ── */
const WG_EXP={meridian:['Harbour brass','A ship’s bell, polished on Tuesdays and rung on no particular day.'],frostmarch:['Ice-road lantern','Burns for a whole polar night, and complains about it.'],northernpale:['Reindeer cheese','Aged in a snowdrift. The snowdrift has been thanked.'],driftlands:['Bottled fog','Open away from paperwork.'],
  silentmoors:['Peat whisky','Tastes of the moor, including the part you lost a boot in.'],wildwood:['Carved acorn','A whole village, in an acorn. The mayor waves.'],saffron:['Saffron tin','Worth more than the ship that carried it.'],hollow:['Echo flute','Plays every tune twice.'],
  ashen:['Volcanic glass','Sharp, black and still slightly offended.'],ironsteppe:['Iron stirrup','Made for a horse nobody has caught yet.'],gilded:['Gilded teacup','For display. Tea has been tried once.'],verdantbasin:['River orchid','Blooms whenever it is being described to someone.'],
  coralreach:['Coral comb','Grown, not cut, over eleven patient years.'],emberisles:['Ember pepper','One is enough for a town.'],lanterncoast:['Paper lantern','Folds flat, unlike the festival it belongs to.'],jadeterraces:['Terrace tea','Picked before sunrise by people who say little until after it.'],
  highcrags:['Goat-wool shawl','Warm in any wind. The goat kept half.'],cloudspine:['Prayer bell','Rings by itself above three thousand metres.'],obsidianrim:['Obsidian mirror','Shows you as you are at six in the morning.'],ambershallows:['Amber drop','With a gnat in it, looking surprised.'],
  sunkenkingdoms:['Drowned coin','From a treasury that is still open, at low tide.'],mistral:['Sail-maker’s needle','Has mended a sail, a coat and one marriage.'],stormwrack:['Storm glass','Always forecasts storms. Usually right.'],longvalley:['Valley plum jam','Labelled by hand, by somebody’s aunt.'],
  greywater:['Grey pearl','The oysters were in no mood for colour.'],scatteredcrown:['Crown fragment','One of forty. Every island says that its own is the front.'],terra:['Old globe','Shows countries that nobody can find.'],cedarshore:['Cedar chest','Keeps moths out and secrets in.'],
  inlandseas:['Salt block','From a sea that has never met the others.'],thornwood:['Thorn walking stick','Walks slightly ahead of its owner.'],turquoise:['Turquoise tile','Blue on one side of the street, green on the other.'],cypressbayou:['Bayou accordion','Slightly damp. Better for it.'],
  rumcays:['Barrel of rum','Forty litres on the label, thirty-eight on arrival.'],jaguarhighlands:['Cocoa mask','Carved from chocolate. Do not smile in it.'],acaciaplains:['Beaded collar','Every bead is a cow, and the cows know it.'],condorheights:['Reed pipe','Heard in the next valley, and answered.'],
  redoutback:['Red ochre','Gets into everything, starting with the parcel.'],windward:['Plaited lasso','Has caught a bull, a train and a tax inspector.'],australice:['Bottled ice core','Eight hundred thousand years old. Drink by Friday.'],
  birchlands:['Birch-bark box','Holds mushrooms, and will not say from where.'],storiedrealms:['Sealed letter','Do not open it before the third chapter.'],sardinecoast:['Painted tin','Eleven sardines inside, each with opinions about the twelfth.'],
  peacockhills:['Peacock feather fan','It looks at you. It has found a few things to improve.'],vanillacoast:['Vanilla pod','Signed by the planter, the guard and the guard’s guard.'],fernlands:['Woollen jumper','Knitted for a cold day, which is most of them.']};

/* ── the page's place ── */
/* tab links, arrivals, regions, passport; k what is being asked for, rg and to the region and the nation it is for, f the form's
   fields, rec the records of nations looked at {id: {n, at, busy, err}}, nm the nations of a region {rg: {L, at, busy}}, end a
   link asked to be ended, sign one whose guest book is being signed, all every link of the world {L, at, busy} for the Great Map */
const WGP={tab:'links',k:'',rg:'',to:'',f:{},m:'',end:'',sign:'',rec:{},nm:{},all:{L:[],at:0,busy:false}};
/* has this nation anything to do with it: an Airport of tier II or better, a link, or a region that is building its own */
function wgInMenu(){const n=S.nation;if(!n||n.npc||!wgOn())return false;try{return wgPorts(n).some(p=>p.t>=WG_RULES.near)||wgMine().length>0||wgEntries(n).length>0||!!asmIdent(Date.now()).gw;}catch(e){return false;}}
HELP_FOR.gateway='gateway';HELP_T.gateway='The World Gateway';EXT_PAGES.push('gateway');NAV_LABELS.gateway='World Gateway';
NAV_WORDS.gateway='world gateway tier iv airport twin city twins consulate region regions intercontinental links overseas aid flight disaster passport stamps arrivals hall guest book world fair air bridge airline exports';
NAV_ICONS.gateway=NAV_SVG('<circle cx="12" cy="12" r="8.6"/><path d="M3.6 12h16.8M12 3.4c2.7 2.4 3.9 5.3 3.9 8.6s-1.2 6.2-3.9 8.6c-2.7-2.4-3.9-5.3-3.9-8.6s1.2-6.2 3.9-8.6Z"/>');
(()=>{const g=NAV_GROUPS.find(x=>x.k==='abroad');if(!g||g.v.includes('gateway'))return;const i=g.v.indexOf('airroutes');g.v.splice(i>=0?i+1:g.v.length,0,'gateway');})();
{const base=navGroups;navGroups=function(){const g=base.apply(this,arguments);if(wgInMenu())return g;return g.map(x=>({...x,items:x.items.filter(([v])=>v!=='gateway')})).filter(x=>x.items.length);};}
VIEWS_EXT.gateway=now=>{const u=lzMod('gateway');return u?u.view(now||Date.now()):`<header class="vh"><p class="eyebrow">Abroad</p><h1>World Gateway</h1></header>${lzWait('gateway','the World Gateway page')}`;};
LZ_API.gateway=()=>({S,WG,WGP,WG_RULES,WG_EXP,RES,REG,REGIONS,REG_BY_ID,BTIER,OBS,TIER_ROMAN,AIR_RULES,WORLD_AT,wgOn,wgReg,wgFair,wgTable,wgLinks,wgBridge,wgShut,wgRegionOpen,wgPorts,wgAccess,wgHosts,wgLive,wgWait,wgOther,wgMine,wgState,wgFlyPays,wgOwnFx,wgEntries,wgCost,wgPrice,wgOil,wgCargo,wgFund,regDisabled,wgStart,wgAnswer,wgEnd,wgBack,wgSign,wgCall,wgGuests,wgGive,wgWhyNot,wgNames,wgRecord,wgHasCons,wgRound,wgCrisis,wgPayable,wgWeek,wgKind,wgAir,wgFlag,
  asmIdent,bTierFrom,cxUps,cxTier,airlineOf,airLogo,airlineSVG,airFarD,airFarOpen,airOil,territory,economy,myId,allNations,cityList,cityLabel,nationLink,flagSVG,resName,costText,stockNow,lacking,fmt0,fmtAmt,fmtDur,fmtDate,fmtTime,rel,esc,cap1,list,clamp,hash,num0,render,go,toast,toMap:wgToMap,still:()=>mfxRM()||document.hidden});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-wg]');if(!el)return;if(el.dataset.wg==='go'){WGP.tab=el.dataset.v||'links';go('gateway');return;}if(S.view!=='gateway')return;const u=lzMod('gateway');if(u)u.on(e,el);});
for(const ev of ['input','change'])document.addEventListener(ev,e=>{const el=e.target;if(!el||!el.dataset||!el.dataset.wgf||S.view!=='gateway')return;const u=lzMod('gateway');if(u)u.field(el,ev);});
/* the airline and the flag of the nation at the other end, as its record said when it was last told of */
const wgAir=o=>airlineOf({name:o.nm,aln:o.al,flag:o.fl}),wgFlag=(o,l)=>flagSVG(flagNorm(o.fl),l||'Flag of '+o.nm);
const wgKind=V=>({twin:'a twin city',fly:'a flight',deal:'a trade by air',cons:'a consulate',fleet:'a world airline',aid:'an aid flight'})[V.k||V];

/* ── nations of other regions: who lives there, and one's record, each read when it is asked for ── */
function wgNames(rg){
  const o=WGP.nm[rg]||(WGP.nm[rg]={L:null,at:0,busy:false,err:''});if(o.busy||!S.db||!WORLD_AT[rg]||Date.now()-o.at<3e5)return o;o.busy=true;o.at=Date.now();
  S.db.collection('summaries').where('reg','==',rg).where('t','>',dormSince(Date.now())).orderBy('t','desc').limit(100).get().then(qs=>{o.L=qs.docs.map(d=>({id:d.id,...(d.data()||{})})).filter(x=>x.name&&!(S.mod&&S.mod[x.id]&&S.mod[x.id].hidden)).map(x=>({id:x.id,name:String(x.name).slice(0,40),pop:num0(x.pop),t:num0(x.t)})).sort((a,b)=>b.pop-a.pop);o.err='';},()=>{o.err='The nations of that region could not be read. Try again in a moment.';o.at=Date.now()-2.8e5;}).then(()=>{o.busy=false;if(['gateway','greatmap'].includes(S.view))quietRender();});
  return o;
}
/* a nation of another region, from its record as it stands: normalize would hold its cities to this region's map */
function wgLight(d){
  const s=(v,n)=>typeof v==='string'?v.slice(0,n):'',L=Array.isArray(d.cities)?d.cities.slice(0,60).filter(c=>c&&Number.isInteger(c.c)):[];if(!s(d.name,40).trim())return null;
  return {name:s(d.name,40).trim(),pretitle:s(d.pretitle,40),motto:s(d.motto,120),capital:s(d.capital,40),loc:d.loc,flag:flagNorm(d.flag),aln:airlineClean(d.aln),s:{tour:clamp(num0(d.s&&d.s.tour),0,100)},gwno:d.gwno===1?1:0,crt:num0(d.crt),
    inbox:(Array.isArray(d.inbox)?d.inbox:[]).filter(x=>x&&x.cr).map(()=>({cr:1})),cities:L.map(c=>({c:c.c,nm:s(c.nm,40),b:(Array.isArray(c.b)?c.b:[]).filter(b=>b&&b.k==='airport')}))};
}
function wgRecord(id){
  const o=WGP.rec[id]||(WGP.rec[id]={n:null,at:0,busy:false,err:''});if(o.busy||!S.db||Date.now()-o.at<3e5)return o;o.busy=true;o.at=Date.now();
  S.db.doc('nations/'+id).get().then(d=>{const n=d.exists?wgLight(d.data()||{}):null;o.n=n;o.err=n?'':'That nation could not be read.';},()=>{o.err='That nation could not be read. Try again in a moment.';o.at=Date.now()-2.8e5;}).then(()=>{o.busy=false;if(['gateway','greatmap'].includes(S.view))quietRender();});
  return o;
}

/* ── asking for a link ── */
const wgHasCons=id=>wgMine().some(V=>V.k==='cons'&&wgLive(V)&&wgOther(V,myId()).id===id);
const wgHolds=(V,k,now)=>{const me=myId();return V.k===k&&(wgLive(V)||wgWait(V,now))&&(k==='fleet'?!!V.m[me]&&(!!V.m[me].ok||V.a===me):k==='twin'?V.a===me||V.b===me&&wgLive(V):V.a===me);};
/* what it costs to ask for entry e: half with a consulate there (not for the consulate, nor for a world airline); an aid
   flight's cargo is loaded as well */
function wgPrice(e){const c=wgCost(e.k,e.to&&['twin','fly','deal'].includes(e.k)&&wgHasCons(e.to));for(const r in e.g||{})c[r]=(c[r]||0)+e.g[r];return c;}
const wgPayable=(c,n=S.nation)=>lacking(c,stockNow(n,Date.now()));
/* a crisis on its desk, or one dealt with in the last three days: as the server reads it (gwCrisis) */
const wgCrisis=(n,now=Date.now())=>!!n&&((n.inbox||[]).some(x=>x&&x.cr)||num0(n.crt)>0&&now-n.crt<WG_RULES.aid.crisis);
/* why entry e cannot be asked for now, or '' */
function wgWhyNot(e,now=Date.now()){
  const n=S.nation,host=e.v?(findNation(e.v)||{}).n:null,A=wgAccess(n,now,host),R=WG_RULES,L=wgMine();if(!wgOn())return 'Nothing flies from this region to the others.';if(S.mode!=='world')return 'Links with other regions need the online game.';
  if(!A)return 'You need a World Gateway, or a tier II Airport and a Gateway in your region that you may fly through.';
  if(e.k!=='aid'){const max=A.w==='own'?e.k==='deal'&&A.A.ln==='hub'?R.trade:R.max[e.k]:Math.min(R.one,R.max[e.k]),had=L.filter(V=>wgHolds(V,e.k,now)).length+wgEntries(n).filter(x=>x.k===e.k&&!WG.docs.has(myId()+'_'+x.id)).length;if(had>=max)return `You have ${had===1?'one':had} of these, as many as ${A.w==='own'?'a nation may':'a guest may'}. End one first.`;}
  if(e.k==='fleet'){if(String(e.nm||'').trim().length<R.fleet.nm[0])return 'Give the airline a name of three letters or more.';if((e.m||[]).length<R.fleet.min-1)return `Choose at least ${R.fleet.min-1} other nations.`;for(const u of e.m)if(wgShut(REG.id,e.rgs[u],now))return `The Council has closed the lane to ${wgReg(e.rgs[u])} for now.`;}
  else{if(!e.to||!e.rg)return 'Choose a nation.';if(e.k!=='aid'&&wgShut(REG.id,e.rg,now))return `The Council has closed the lane to ${wgReg(e.rg)} for now.`;
    if(e.k!=='aid'&&L.some(V=>V.k===e.k&&wgOther(V,myId()).id===e.to&&(wgLive(V)||wgWait(V,now))))return 'You have one of these with them already, or an offer of one.';
    const x=wgRecord(e.to).n;if(x&&['fly','deal'].includes(e.k)&&!wgPorts(x,now).length)return `${x.name} has no finished Airport.`;}
  if(e.k==='deal'){if(!e.ag||!e.bg)return 'Say what each side sends.';if(e.ag[0]===e.bg[0])return 'Choose two different resources.';for(const q of [e.ag,e.bg])if(!Number.isInteger(q[1])||q[1]<R.units[0]||q[1]>R.units[1])return `Each side sends ${R.units[0]} to ${R.units[1]} a day.`;
    const x=e.ag[1]*R.worth[e.ag[0]],y=e.bg[1]*R.worth[e.bg[0]];if(Math.max(x,y)>Math.min(x,y)*R.fair+1e-9)return 'The two sides must be worth about the same.';}
  if(e.k==='aid'){let t=0;for(const r in e.g||{})t+=e.g[r];if(!(t>0))return 'Load something first.';if(t>R.aid.units)return `An aid flight carries ${R.aid.units} units at most.`;}
  const miss=wgPayable(wgPrice(e));return miss.length?`It takes ${list(miss)} more.`:'';
}
/* asks for it: the price is taken and saved, then the server files what the saved record says */
async function wgStart(e){
  if(OBS||PV||tabPassive){toast(OBS?obsWord()+': nothing can be changed.':'The game is open in another tab.');return false;}if(WG.busy)return false;const why=wgWhyNot(e);if(why){WG.msg=why;render();return false;}
  return wgPay({...e,id:(Date.now().toString(36)+Math.random().toString(36).slice(2,8)).slice(-12),p:wgPrice(e)});
}
/* a gift to the region's own Gateway */
async function wgGive(r,v){
  if(OBS||WG.busy)return false;const g={[r]:Math.round(v)},miss=wgPayable(g);if(miss.length){WG.msg=`It takes ${list(miss)} more.`;render();return false;}
  return wgPay({k:'fund',g,id:(Date.now().toString(36)+Math.random().toString(36).slice(2,8)).slice(-12),p:{...g}});
}
async function wgPay(e){
  const m=clone(S.nation);m._gw={add:e};commit(m);const E=wgEntries(S.nation).find(x=>x.id===e.id);if(!E){WG.msg='The price could not be taken from your stockpile.';render();return false;}
  WG.busy=e.k;WG.msg='';render();
  try{try{saveSoon();await flushNow();}catch(err){}const r=await wgFile(E);if(r==='wait')toast('It goes as soon as your nation is saved.');return r!=='back';}finally{WG.busy='';render();}
}
function wgDrop(id,back){const m=clone(S.nation);m._gw={drop:id,back};commit(m);saveSoon();}
/* files entry e. The server refuses with a code: then all of the price comes back. Anything else is tried again later */
async function wgFile(e){
  if(remoteDirty||remoteBusy||saveFailed)return 'wait';let r;
  try{r=await alReq({op:e.k==='fund'?'gwFund':'gwOffer',id:e.id});}
  catch(err){const c=err&&err.details&&err.details.code||'';if(/^gw_/.test(c)&&c!=='gw_unpaid'||err&&/invalid-argument/.test(String(err.code))){wgDrop(e.id,1);WG.msg=`${(err&&err.message)||'It was refused.'} The price is back in your stockpile.`;toast(WG.msg);return 'back';}return 'wait';}
  if(e.k==='fund'){const rest={},took=wgObj(r&&r.took);for(const q in e.g){const v=e.g[q]-num0(took[q]);if(v>0)rest[q]=v;}wgDrop(e.id,rest);WG.fund=null;wgFund(true);toast(Object.keys(took).length?`Your region’s Gateway has ${costText(took)} more, from you.${Object.keys(rest).length?` It needed no more than that: ${costText(rest)} ${Object.values(rest).length===1?'is':'are'} back.`:''}`:'Your region’s Gateway needs nothing more of that. It is all back in your stockpile.');return 'ok';}
  const st=r&&r.st;if(st==='active')wgDrop(e.id,0);else{const n=clone(S.nation);n.gwq=wgEntries(n).map(x=>x.id===e.id?{...x,f:1}:x);commit(n);saveSoon();}
  toast(e.k==='aid'?`The aid flight has left. It lands in ${WG_RULES.hours} hours.`:e.k==='fleet'?`The invitations are out: the airline flies once ${WG_RULES.fleet.min} members are in it, you among them.`:`${cap1(wgKind(e.k))} is offered. They have ${Math.round(WG_RULES.offer/DAY)} days to answer.`);return 'ok';
}
async function wgAsk(op,d,say){
  if(OBS){toast(obsWord()+': nothing can be changed.');return null;}if(WG.busy)return null;WG.busy=op;WG.msg='';render();
  try{const r=(await alReq({op,...d}))||{};if(say)toast(say);return r;}catch(e){WG.msg=alErrText(e);toast(WG.msg);return null;}finally{WG.busy='';render();}
}
const wgAnswer=(id,yes)=>wgAsk('gwAnswer',{lid:id,yes},yes?'Agreed. The first aircraft is on its way.':'Declined. They have their price back.');
/* ends a link that stands, or takes one's own offer back */
async function wgEnd(id){const V=WG.docs.get(id);if(!V)return;const r=await wgAsk('gwEnd',{lid:id},'It is over. The gate is free.');if(r){WGP.end='';WG.docs.delete(id);wgChanged();}}
async function wgBack(id){const V=WG.docs.get(id),e=V&&wgEntries(S.nation).find(x=>myId()+'_'+x.id===id);const r=await wgAsk('gwEnd',{lid:id,off:true},'The offer is off, and you have the price back.');if(r){if(e)wgDrop(e.id,1);WG.docs.delete(id);wgChanged();}}
const wgSign=(id,x)=>wgAsk('gwSign',{lid:id,x},x?'It stands in their guest book.':'Your line is out of their guest book.'),wgCall=on=>wgAsk('gwCall',{on},on?'Every region hears that you need help.':'Your call for help is off.');
function wgGuests(on){const m=clone(S.nation);if(on)delete m.gwno;else m.gwno=1;commit(m);saveSoon();render();}
/* the region's own Gateway: what is in the fund */
function wgFund(force){
  const reg=REG.id,o=WG.fund;if(o&&o.reg===reg&&!force&&Date.now()-o.at<12e4||!S.db||!wgOn())return o&&o.reg===reg?o.v:null;WG.fund={reg,at:Date.now(),v:o&&o.reg===reg?o.v:null};
  S.db.doc('gatewayState/r-'+reg).get().then(d=>{if(WG.fund&&WG.fund.reg===reg)WG.fund.v=d.exists?d.data()||{}:{};if(S.view==='gateway')quietRender();},()=>{});return WG.fund.v;
}

/* ── every ten seconds: what came of what was paid for, aid that lands, links that ended, stamps, exports and Tourism ── */
/* what the server has of link id, {V} (V null: it is gone), or null while it is asked: the list on the page may be an old copy */
const WG_SRV=new Map();
function wgServer(id,now){
  let o=WG_SRV.get(id);if(!o)WG_SRV.set(id,o={V:null,at:0,next:0,busy:false});if(o.at&&now-o.at<6e4)return o;if(o.busy||now<o.next)return null;o.busy=true;o.next=now+3e5;
  Promise.resolve().then(()=>S.db.doc('regionLinks/'+id).server()).then(d=>{o.V=d.exists?wgNorm(id,d.data()||{})||{id,st:''}:null;o.at=Date.now();},()=>{o.next=Date.now()+3e4;}).then(()=>{o.busy=false;});return null;
}
/* the regions this nation has linked with since when: links and long-haul flights that stand */
function wgReached(n,now){
  const me=myId(),o={},add=(r,t)=>{if(WORLD_AT[r]&&r!==REG.id&&t>0&&t<=now&&!(o[r]<=t))o[r]=t;};
  for(const V of wgMine(me)){if(!wgLive(V)||V.k==='aid')continue;if(V.k==='fleet'){if(V.m[me].ok)for(const u in V.m)if(V.m[u].ok)add(V.m[u].rg,V.at);}else add(wgOther(V,me).rg,V.at);}
  for(const r of n.air||[])if(r&&r.k==='far')add(r.rg,r.t);return o;
}
function wgTick(){
  const n=S.nation;if(!n||n.npc||OBS||PV||tabPassive||S.moving||S.dissolving||regBlocked()||S.mode!=='world'||!S.ownIn||!S.db||WG.busy)return;const now=Date.now(),me=myId();
  if(!wgOn()){if(n.gwtr){const m=clone(n);wgTourSync(m,0);commit(m);saveSoon();}return;}if(!WG.ready)return;
  /* moved to another region: what was linked there is over */
  if(n.gwr&&n.gwr!==REG.id){if(WG.busy||now<num0(WG.ask.moved))return;WG.ask.moved=now+3e5;S.db.collection('regionLinks').where('p','array-contains',me).get().then(async qs=>{for(const d of qs.docs){const v=d.data()||{};if(!(v.r||[]).includes(REG.id))await alReq({op:'gwEnd',lid:d.id});}const m=clone(S.nation);delete m.gwr;commit(m);saveSoon();}).catch(()=>{});return;}
  const later=(k)=>{if(now<num0(WG.ask[k]))return true;const t=(WG.tries[k]||0)+1;WG.tries[k]=t;WG.ask[k]=now+Math.min(18e5,2e4*t);return false;};
  for(const e of wgEntries(n)){
    const id=me+'_'+e.id;let V=WG.docs.get(id);
    if(e.k==='fund'||!V&&!e.f){if(remoteDirty||remoteBusy||saveFailed||later(e.id))continue;WG.busy='file';wgFile(e).catch(()=>{}).then(()=>{WG.busy='';});return;}
    if(!V||V.st==='offered'&&now>V.x){if(now-e.t<6e4)continue;const o=wgServer(id,now);if(!o)continue;V=o.V;if(V&&!V.st)continue;}
    if(V&&(wgLive(V)||V.st==='over')){wgDrop(e.id,0);if(wgLive(V))toastNews(V.k==='fleet'?`${V.nm} flies: ${WG_RULES.fleet.min} members have joined.`:`${V.bn} accepted: ${wgKind(V)} with ${wgReg(V.rb)}.`);return;}
    if(!V||V.st==='declined'||now>V.x){wgDrop(e.id,1);if(V)alReq({op:'gwEnd',lid:id}).catch(()=>{});toastNews(`${cap1(wgKind(e.k))} came to nothing: ${!V?'the other nation is gone':V.st==='declined'?'they declined':'nobody answered in time'}. The price is back in your stockpile.`);return;}
  }
  for(const V of wgMine(me)){
    if(V.k==='aid'&&V.b===me&&V.st==='active'&&now>=V.at+WG_RULES.hours*36e5){
      if(!(n.gwt||[]).includes(V.id)){const m=clone(n);m._gw={take:{id:V.id,g:V.cg}};commit(m);saveSoon();toastNews(`An aid flight from ${V.an} of ${wgReg(V.ra)} has landed: ${costText(V.cg)}.`);return;}
      if(remoteDirty||remoteBusy||saveFailed||later('t'+V.id))continue;alReq({op:'gwTook',lid:V.id}).catch(()=>{});return;}
    if(V.st==='over'&&(V.ob!==me||now-V.ot>14*DAY)&&!later('o'+V.id)){if(V.ob!==me)toastNews(`${V.k==='fleet'?V.nm+' has stopped flying':`${wgOther(V,me).nm} ended ${wgKind(V)} with you`}. The gate is free.`);alReq({op:'gwEnd',lid:V.id}).catch(()=>{});return;}
  }
  /* stamps, exports and Tourism, as they stand now */
  const T=territory(),hi=T.byId[me];if(hi===undefined)return;const F=wgFx(T,now)[hi],R=wgReached(n,now),m=clone(n);let ch=wgTourSync(m,F?F.tour:0);const st=[],ex=[];
  for(const r in R){if(!(m.psp||{})[r]){m.psp={...(m.psp||{}),[r]:now};st.push(r);}if(now-R[r]>=WG_RULES.stamp&&!(m.gwx||{})[r]){m.gwx={...(m.gwx||{}),[r]:now};ex.push(r);}}
  if(st.length||ex.length)ch=true;if(ch){commit(m);saveSoon();if(st.length)toastNews(`Stamped: ${list(st.map(wgReg))}. ${Object.keys(m.psp).length} of ${Object.keys(WORLD_AT).length-1} regions in your nation’s passport.`);for(const r of ex.slice(0,3))toastNews(`From ${wgReg(r)}, for the Museum: ${WG_EXP[r][0].toLowerCase()}.`);}
  /* the other side is told once a day that this one is there, and sooner when it can send less or more than before */
  const L=wgMine(me).filter(V=>wgLive(V)&&V.k!=='aid'&&(V.k!=='fleet'||V.m[me].ok));if(!L.length||remoteDirty||remoteBusy||now-WG.synced<36e5)return;
  const due=L.filter(V=>{const s=WG.share[V.id];return now-num0(V.sy[me])>72e6||V.k==='deal'&&typeof s==='number'&&Math.abs(s-(typeof V.sh[me]==='number'?V.sh[me]:1))>.05;});
  if(due.length){WG.synced=now;alReq({op:'gwSync',L:due.slice(0,20).map(V=>({id:V.id,...(typeof WG.share[V.id]==='number'&&V.k==='deal'?{sh:WG.share[V.id]}:{})}))}).catch(()=>{});}
}
setInterval(()=>{if(document.hidden)return;try{wgTick();}catch(e){console.warn('gateway',e);}},10000);

/* what the economy made of the nation's links: only it says how much of a trade really goes (wgEcon, d.f) */
function wgOwnFx(){try{const E=economy(),i=E.byDoc.get(S.nation);return i===undefined?null:cityState(E.T).agg[i].gwy||null;}catch(e){return null;}}
/* ── the stockpile's breakdown ── */
rbdParts=(f=>function(n,r){
  const P=f.apply(this,arguments);
  try{const E=economy(),i=P?E.byDoc.get(n):undefined,v=i===undefined?null:cityState(E.T).agg[i].gwy;if(!v)return P;const goods=r==='goods'?num0(v.goods):0,got=num0(v.in[r]),out=num0(v.out[r]),sum=goods+got-out;
    if(Math.abs(sum)>=0.05){const o=P.made.find(x=>x[0]==='Other sources');if(o){o[1]-=sum;if(Math.abs(o[1])<0.05)P.made.splice(P.made.indexOf(o),1);}else P.made.push(['Other sources',-sum]);}
    if(goods>=0.05)P.made.push(['Visitors from other regions',goods]);if(got>=0.05)P.made.push(['Trade with other regions: comes in',got]);if(out>=0.05)P.made.push(['Trade with other regions: goes out',-out]);
    if(r==='oil'&&num0(v.fuel)>=0.05)P.used.push(['Flights to other regions',-v.fuel]);
  }catch(e){}
  return P;
})(rbdParts);
/* the words on the tiers, on How to play's cities page */
tierHelp=(f=>function(){const h=f.apply(this,arguments);try{const T=bTier('airport',4);if(!h||!T)return h;return h+` An Intercontinental Airport with ${T.from} of its upgrades can be retooled to tier IV, the ${T.n}, for ${costText(T.cost)}, ${T.gold} gold bars and ${T.h} hours’ work, one per nation. It links you with nations of other regions.`;}catch(e){return h;}})(tierHelp);

/* ── notices ── */
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||n!==S.nation||!WG.docs.size)return [];const out=[],me=myId(),kl='World Gateway';
  for(const V of wgMine(me)){const o=V.k==='fleet'?null:wgOther(V,me);
    if(V.k==='fleet'){if(!V.m[me].ok&&(wgWait(V,now)||wgLive(V)&&now<V.x))out.push({t:V.t,k:'gwo',kl,txt:`${V.an} of ${wgReg(V.ra)} asks you to join ${V.nm}, an airline of nations in ${new Set(Object.values(V.m).map(m=>m.rg)).size} regions. Answer by ${fmtDate(V.x)}.`,go:'gateway'});else if(wgLive(V)&&now-V.at<WD_AGE)out.push({t:V.at,k:'gwy',kl,txt:`${V.nm} flies, and you are part of it.`,go:'gateway'});continue;}
    if(wgWait(V,now)&&V.b===me)out.push({t:V.t,k:'gwo',kl,txt:`${V.an} of ${wgReg(V.ra)} offers you ${wgKind(V)}. Answer by ${fmtDate(V.x)}.`,go:'gateway'});
    else if(V.k==='aid'&&V.b===me&&V.st==='active')out.push({t:V.at,k:'gwy',kl,txt:`${V.an} of ${wgReg(V.ra)} sends you ${costText(V.cg)}.`,go:'gateway'});
    else if(wgLive(V)&&V.a===me&&V.k!=='aid'&&now-V.at<WD_AGE)out.push({t:V.at,k:'gwy',kl,txt:`${o.nm} of ${wgReg(o.rg)} accepted ${wgKind(V)}.`,go:'gateway'});
    for(const [u,q] of Object.entries(V.gb))if(u!==me&&q&&now-num0(q.t)<WD_AGE)out.push({t:q.t,k:'gwy',kl,txt:`${o.nm} wrote in your guest book: “${String(q.x||'').slice(0,90)}”`,go:'gateway'});}
  if(wgFair(now)===REG.id)out.push({t:wgWeek(now)*7*DAY+4*DAY,k:'gwy',kl,txt:`The World Fair is in ${REG.name} this week: flights from other regions earn double.`,go:'gateway'});
  return out.slice(0,10);
});
{const g=typeof NTF_GROUPS!=='undefined'&&NTF_GROUPS.find(x=>x[0]==='build');if(g&&!g[2].includes('gwy'))g[2].push('gwy');if(typeof BELL_ACT!=='undefined')BELL_ACT.add('gwo');}

/* ── the World page: the best connected regions and the World Fair ── */
function wgTableHTML(now){
  if(!WG.st)return '';const L=wgTable(WG.st.n).slice(0,5),fair=wgFair(now);if(!L.length&&!fair)return '';
  return `<section class="section wgt"><h2 class="h2">Best connected regions</h2>${fair?`<p><b>The World Fair is in ${esc(wgReg(fair))}</b> until Monday: flights there earn double.</p>`:''}${L.length?`<ol class="wgt-l">${L.map(([r,n])=>`<li><b>${esc(wgReg(r))}</b> <span class="num">${n} ${n===1?'link':'links'}</span></li>`).join('')}</ol><p class="hint">Every link between nations of two regions counts for both. The region at the top on Monday 00:00 UTC holds the World Fair that week.</p>`:''}<div class="row"><button type="button" class="btn ghost small-btn" data-wg="go" data-v="regions">See every region’s links</button></div></section>`;
}
VIEWS_EXT.world=(f=>function(now){
  const h=f.apply(this,arguments);if(typeof h!=='string')return h;const i=h.indexOf('<div class="wr-grid"'),x=(()=>{try{return wgTableHTML(now||Date.now());}catch(e){return '';}})();return i<0?h+x:h.slice(0,i)+x+h.slice(i);
})(VIEWS_EXT.world);
/* from the Great Map: a nation, or a region, on the World Gateway page */
function wgToMap(rg){if(typeof WMP!=='undefined')WMP.want=rg||'';go('greatmap');}

/* ── the Passport: the regions reached ── */
VIEWS_EXT.passport=(f=>function(){
  const h=f.apply(this,arguments),n=S.nation;if(typeof h!=='string'||!n||!n.psp||PP.tab!=='book')return h;const k=Object.keys(n.psp).length;
  return h+`<section class="section"><h2 class="h2">Across the world</h2><p>${k} of ${Object.keys(WORLD_AT).length-1} regions stamped by your links and long-haul flights${wgRound(n)?', all the way round the world':''}.</p><button type="button" class="btn ghost small-btn" data-wg="go" data-v="passport">See the region stamps</button></section>`;
})(VIEWS_EXT.passport);

/* ── the Museum: exports of every region ── */
MU_HALLS.splice(MU_HALLS.length-1,0,['exports','World exports']);MU_NO.exports=typeof roman==='function'?roman(MU_HALLS.length-1):'';MU_HALL_NM.exports='The Hall of World Exports';MU_WALL.exports='One thing from every region this nation has been linked with.';
museumView=(f=>function(now){
  if(S.muHall!=='exports')return f.apply(this,arguments);const x=muTarget();if(!x)return f.apply(this,arguments);const html=f.apply(this,arguments),g=(x.n&&x.n.gwx)||{},own=REG_BY_ID[x.n.reg]?x.n.reg:REG.id,L=Object.keys(WG_EXP).filter(r=>r!==own&&REG_BY_ID[r]),k=L.filter(r=>g[r]).length;
  const body=`<p>${k} of ${L.length} exports. ${k===L.length?'The set is complete.':'A region’s export arrives once a link or a long-haul flight there has stood for two days.'}</p><ul class="wgx">${L.map(r=>`<li class="${g[r]?'on':''}"><b>${esc(g[r]?WG_EXP[r][0]:'Not here yet')}</b><span class="wgx-r">${esc(wgReg(r))}</span>${g[r]?`<p>${esc(WG_EXP[r][1])}</p><p class="hint">Since ${esc(fmtDate(g[r]))}</p>`:''}</li>`).join('')}</ul>`;
  return html.replace(/(<div class="mu-hall" data-hall="[a-z]+">(?:<p class="mu-wall">[\s\S]*?<\/p>)?)[\s\S]*?(<\/div>\s*<nav class="mu-walk")/,(m0,a,b)=>a+body+b);
})(museumView);

/* ── How to play ── */
HELP_EXT.push({k:'gateway',t:'The World Gateway',body:()=>{const R=WG_RULES,T=BTIER.airport[4],c=k=>esc(costText(R.fee[k]));return `<p>The <b>World Gateway</b> is an Airport of tier IV: it links you with nations of <b>other regions</b>. An Intercontinental Airport with ${T.from} of its upgrades can be retooled to one for ${esc(costText(T.cost))}, ${T.gold} gold bars and ${T.h} hours’ work. A nation has one, as a <b>Trade Gateway</b> (${esc(T.lines.hub.s)}) or a <b>Grand Gateway</b> (${esc(T.lines.grand.s)}).</p>
  <p><b>Without one</b> you can still take part. Any nation may accept a link that another offers. With a tier II Airport you can start one of each kind through your <b>Regional Gateway</b>, once your Assembly has voted for it and your region has paid for it together, or as a guest at a neighbour’s Gateway, who then keeps ${Math.round(R.lay*100)}% of what the flight brings home.</p>
  <p>Only the nation that asks pays. If the other declines or does not answer within ${Math.round(R.offer/DAY)} days, all of it comes back, as far as your stores can hold it.</p>
  <ul><li><b>Twin city</b> (${c('twin')}; one): both cities gain +${R.twin.mood} mood, and both nations Tourism +${R.twin.tour}.</li>
  <li><b>Flight</b> (${c('fly')}; up to ${R.max.fly}): you earn goods every day by their Tourism, twice a passenger route within the region, and Tourism +${R.fly.tour}. They earn half as much by yours, and Tourism +${R.fly.in}.</li>
  <li><b>Trade</b> (${c('deal')}; ${R.max.deal}, or ${R.trade} with a Trade Gateway): ${R.units[0]} to ${R.units[1]} a day from each side, worth about the same. Its cargo burns twice the oil of a trade within the region, or as much with a Trade Gateway.</li>
  <li><b>Consulate</b> (${c('cons')}; up to ${R.max.cons}): Tourism +${R.cons.tour} for both, and flights, trades and a twin city with that nation cost half to open.</li>
  <li><b>World airline</b> (${c('fleet')}; one): ${R.fleet.min} to ${R.fleet.max} nations, each but yours of another region. Every member earns ${R.fleetFx.goods} goods a day and Tourism +${R.fleetFx.tour} for each other member.</li>
  <li><b>Aid flight</b> (${c('aid')} and its cargo): up to ${R.aid.units} units to a nation that asks for help after a crisis. One a week from you, ${R.aid.per} for each call.</li></ul>
  <p>All links together bring Tourism +${R.tour} at most. A link rests while an Airport at either end is gone, while nobody has been seen at the other end for ${Math.round(R.quiet/DAY)} days, or while the Council has closed the lane.</p>
  <p><b>Regions together.</b> Once ${R.bridge} links join two regions there is an <b>air bridge</b>: flights between them burn half the oil. The Council of Regions can close the lane between two regions for up to ${Math.round(R.lane/DAY)} days, or open it again. The best connected region of a week holds the <b>World Fair</b> in the next, and flights there earn double.</p>
  <p><b>To collect.</b> Every region you link with stamps your nation’s passport, and after two days its export goes to the Museum.</p>`;}});

if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.gateway=()=>({WG,WGP,WG_RULES,WG_EXP,wgNorm,wgPorts,wgAccess,wgHosts,wgFx,wgOwnFx,wgEcon,wgState,wgFlyPays,wgMine,wgOther,wgLane,wgFair,wgTable,wgBridge,wgShut,wgTick,wgChanged,wgStart,wgWhyNot,wgPrice,wgEntries,wgTourSync,wgRound,wgReached,wgFund,wgInMenu,cxBldExtras,cxUps,cxTier,tierProblem,cxHeld,economy,territory,cityState,rbdParts,mod:()=>lzMod('gateway')});}catch(e){}

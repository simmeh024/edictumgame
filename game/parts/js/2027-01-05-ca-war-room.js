/* ───────── Citadel Ares: the War Room (#861; docs/ca-war-room.md; ideas 387, 443 and 491) ─────────
   Where Citadel Ares 1 is on, the war office (#war) is the War Room: one page for everything to do with war, with the daily muster
   first, and a place of its own in the menu. This part keeps the hooks: the menu, the page that asks for its lazy pages, what is
   folded, and drawing it again as news comes in. The page itself is cawarroom; it is drawn from what the game follows already
   (the wars, demands, channels, marches, warnings, sieges, divisions and battles), so it opens no listener of its own. Three reads
   belong to it: the designs and what the nation lost of late, while it is open (ca.refit-designs, 2026-12-23-ca-refits.js;
   ca.cap-day, 2027-01-06-ca-caps.js), and, on a day of more battles than the
   last eight the page follows, the older ones of that day, once.
   Dark: only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is off. Elsewhere the war office is
   as it was. */
/* old: the day's older battles, by key of nation and region; sig, min: what the page was last drawn from, and in which minute */
const CWM={old:[],oldKey:'',oldAt:0,sig:'',min:0};
const cwmHere=()=>caHere('ca1')&&!OBS&&!PV&&!!S.nation&&S.mode==='world';
const CWM_MODS=['cawarroom','cadivcore','careadycore','cadivs','camarchcore'];
const cwmMod=()=>{const l=CWM_MODS.map(k=>lzMod(k));return l.every(Boolean)?l[0]:null;};

/* ── what is folded ── a war and the regular army's cards start open where there is room, and folded on a phone, where the page is one compact list. What the
   player chose is kept for the visit, by the game's own memory for folding parts (uxDetailKey: data-uxk) */
const cwmPhone=()=>{try{return window.matchMedia('(max-width:700px)').matches;}catch(e){return false;}};
const cwmOpen=k=>{const shut=UXP.data.folds['native:war:'+k];return typeof shut==='boolean'?!shut:/^(w:|army$)/.test(k)&&!cwmPhone();};

/* ── the battles of the day ── the page follows the last eight. When all eight are of this day there may be more: those are read
   once, and again only when more than eight came since, after ten minutes at the soonest */
const CWM_READ=200;
function cwmBattles(){
  const at=new Map();for(const r of CWM.oldKey===CRP.key?CWM.old:[])at.set(r.id,r);for(const r of CRP.all||[])at.set(r.id,r);
  return [...at.values()].sort((a,b)=>b.at-a.at);
}
function cwmOld(){
  const now=Date.now(),L=CRP.all,since=now-gsWin(now);if(!S.db||!CRP.key||!L||L.length<CRP_KEPT)return;const last=L[L.length-1];
  if(!(last.t>since)||CWM.oldKey===CRP.key&&(now-CWM.oldAt<600000||CWM.old.some(r=>r.id===last.id)))return;const key=CRP.key;Object.assign(CWM,{old:CWM.oldKey===key?CWM.old:[],oldKey:key,oldAt:now});
  S.db.collection('caForces/'+S.uid+'/rep').where('t','>',since).orderBy('t','desc').limit(CWM_READ).get().then(qs=>{
    if(CWM.oldKey!==key||CRP.key!==key)return;CWM.old=qs.docs.map(d=>Object.assign({},d.data(),{id:d.id})).filter(crpWell);
    /* See the battle finds them where the war channel's are */
    for(const r of CWM.old)CRP.old.set(r.id,r);if(S.view==='war')quietRender();},()=>{CWM.oldAt=now-540000;});
}

/* ── what the page is lent ── each from the part it belongs to, as that part has it now */
const cwmWarns=()=>{const m=cwnMod(),now=Date.now();return m?m.all():[...CWN.all].map(([id,w])=>({...w,id})).filter(w=>w.end>now).sort((a,b)=>a.end-b.end);};
const cwmCasus=()=>{const u=casHere()&&CCB.out.size+CCB.in.size?casUI():null;return u?u.office():'';};
const cwmChans=()=>{const u=wchHere()&&WCH.heads.size?wchUI():null;return u?u.office():'';};
const cwmWar=id=>{const W=cwrHere()&&cwrUI()?cwrOf(S.uid,id):null;return W&&W.st==='war'?W:null;};
const cwmBrief=W=>{const now=Date.now(),cf=ccfOn(W,now);return cwrUI().brief(W)+(cf?`<span>A ceasefire holds until ${esc(peaceWhen(cf.x,now))}</span>`:'');};
const cwmList=l=>{const u=crpPage();return u?u.listHTML(l):'';};
LZ_API.cawarroom=()=>({S,CDV,CMR,CRF,COR,CWN,esc,lzMod,lzWait,regMs,fmtWait,fmtDate,peaceWhen,placePhrase,nameOf,enemies,territory,myId,cellOf,cabMine,
  sieged:cbgOn,sieging:cbgMine,siegeLeft:cbgLeft,siegeStill:cbgStill,open:cwmOpen,refitNow:crfOld,warnings:cwmWarns,alertRow:cdpRow,casus:cwmCasus,channels:cwmChans,
  warOf:cwmWar,warBrief:cwmBrief,dayMs:gsWin,dayMeter:gsMeter,caps:cpsNow,battles:cwmBattles,battleList:cwmList,
  strip:(...a)=>woStrip(...a),front:(...a)=>woFront(...a),joins:(...a)=>woJoins(...a),targets:(...a)=>woTargetCard(...a),groundItems:(...a)=>woGroundItems(...a),ground:(...a)=>woGround(...a),
  cities:(...a)=>woCities(...a),weary:(...a)=>wwCard(...a),reports:(...a)=>woReports(...a)});

/* ── the page, in the war office's place ── */
const cwmSig=()=>[CAB.ver,CDV.reads,CDV.err,CMR.reads,CWN.reads,CWN.all.size,CRP.reads,CRF.reads,COR.reads].join('|');
warOfficeView=(f=>function(now){
  if(!cwmHere())return f.apply(this,arguments);now=now||Date.now();CWM.sig=cwmSig();CWM.min=Math.floor(now/60000);
  const m=cwmMod();if(!m)return `<header class="vh" data-ca="ca1"><p class="eyebrow">Ministry of war</p><h1>The War Room</h1></header>${lzWait(CWM_MODS.find(k=>!lzMod(k))||'cawarroom','the War Room')}`;
  cwmOld();return m.page(now);
})(warOfficeView);
/* news of the army draws the page again: the marches, warnings, sieges and battles redraw only the pages they had. A minute that
   passed draws again what counts down, and leaves the rest alone */
setInterval(()=>{try{
  if(S.view!=='war'||document.hidden||!cwmHere()||!cwmMod())return;const min=Math.floor(Date.now()/60000);
  if(cwmSig()!==CWM.sig){quietRender();return;}
  if(min!==CWM.min){CWM.min=min;cwmMod().again(Date.now());}}catch(e){}},1000);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="cwm-refit"],[data-act="cwm-divs"]');if(!el||!cwmHere())return;e.preventDefault();if(el.dataset.act==='cwm-refit')crfGo();else tutGo('cities','','cdv-sec');});

/* ── the menu ── the war office was reached from Diplomacy alone; the War Room has a place of its own, after it */
NAV_WHEN.push(['war','War Room',cwmHere]);NAV_WORDS.war='war room office wars demands muster readiness marches sieges warnings losses battles army front';
NAV_ICONS.war=NAV_SVG('<path d="m5 4 11.5 11.5M19 4 7.5 15.5"/><path d="m4.5 14 5.5 5.5M19.5 14 14 19.5"/><path d="m7 17-2.8 2.8M17 17l2.8 2.8"/>');
{const g=NAV_GROUPS.find(x=>x.k==='abroad');if(g&&!g.v.includes('war'))g.v.splice(g.v.indexOf('diplomacy')+1||g.v.length,0,'war');}
Object.defineProperty(NAV_PARENT,'war',{enumerable:true,configurable:true,get:()=>cwmHere()?undefined:'diplomacy'});
/* the way there from Diplomacy goes by its new name */
diplomacyView=(f=>function(){const h=f.apply(this,arguments);return cwmHere()?h.replace('data-v="war">Open the war office<','data-v="war">Open the War Room<'):h;})(diplomacyView);
/* for the tests (test/ca-war-room-e2e.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caWarRoom={CWM,here:cwmHere,mod:cwmMod,open:cwmOpen,battles:cwmBattles,sig:cwmSig,old:cwmOld};}catch(e){}

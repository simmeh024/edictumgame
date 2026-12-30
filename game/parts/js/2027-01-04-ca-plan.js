/* ───────── Citadel Ares: the Defence Plan, standing orders and the alert (#860; docs/ca-plan.md; ideas 469, 272, 233 and 155) ─────────
   Standing orders: what the divisions of a base do when the border patrols see an attack coming, with the game closed too. Hold,
   where every base starts, or Fall back: they leave for the nearest other base, and the Home Guard defends. The order is on the
   base's own document (so, listener ca.bases), given with civic op caPlan; the server alone acts on it (functions/ca-fall.js).
   The alert: a nation warned of an attack may raise it (civic op caAlert), for a price in materials. Every defence of its near
   that hex is stronger for some hours. It is in the nation's army record (al, listener ca.army), and nobody else hears of it.
   This part keeps the hooks: the section on the Cities page under the divisions, the alert in the warning's card and on the World
   map, the bell while divisions stand away after falling back, and the button in the pop-up of a casus belli. The drawing, the
   words and the requests are a lazy page, caplan, with the server's own rules (caplancore, camarchcore).
   Dark: only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is off. */
/* busy: what is asked of the server now, msg: what was refused, at: where that is said ('plan', or the march warned of) */
const CDP={busy:'',msg:'',at:'',t:0,end:0};
LZ_API.caplancore=()=>({});
LZ_API.caplan=()=>({S,CDP,CDV,CMR,CAB,CWN,CAB_LV,CPW_TITLES,MAP,MAP_T0,HEX_W,HEX_R,hexFill,edgeList,esc,list,render,toast,caCfg,lzMod,pol,regMs,fmtWait,peaceWhen,placePhrase,nameOf,enemies,territory,myId,cpwTitle,cabMine,cabActs,cabPaid,cabLack,cabCost,cabSettle,tunnels:csnTunnels,draw:cdpDraw,look:cdpLook});
const cdpHere=()=>caHere('ca1')&&!OBS&&!PV&&!!S.nation;
/* the page once it is here, with the rules it goes by */
const cdpMod=()=>{const l=['caplan','caplancore','camarchcore','cadivcore','cadivs'].map(k=>lzMod(k));return l.every(Boolean)?l[0]:null;};
const cdpLook=c=>{centerMain(c,NEAR_Z);redrawMaps();};
function cdpDraw(){if(S.view==='map'){try{updateMapPanel();redrawMaps();}catch(e){render();}}else render();}
/* the alerts of this nation that still stand */
const cdpAlerts=()=>{const l=CDV.army&&CDV.army.al,now=Date.now();return cdpHere()&&Array.isArray(l)?l.filter(a=>a&&Number.isInteger(a.c)&&a.c>=0&&a.c<MAP.N&&a.end>now):[];};
/* a division of base b would leave when troops come, so it is no defence of the hexes round it (game/lazy/cawarn.js cover) */
function cdpFalls(b,d){if(!b||b.so!=='f'||cabMine().length<2)return false;const m=cdpMod();return !!m&&m.leaves(b,d);}

/* ── the section, under the divisions ── */
citiesView=(f=>function(){const h=f.apply(this,arguments);if(!caHere('ca1')||!S.nation||cellOf(S.nation.loc)<0||!cabMine().length)return h;let x='';
  try{const m=cdpMod();x=m?m.section():`<section class="section" id="cdp-sec" data-ca="ca1" aria-label="Defence plan">${lzWait('caplan','your defence plan')}</section>`;}catch(e){x='';}return h+x;})(citiesView);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-cdp]');if(!el||el.disabled||!cdpHere())return;const m=cdpMod();if(!m)return;e.preventDefault();m.on(el);});
UX_SETTINGS.push({v:'focus:cdp-sec',l:'Defence plan',g:'Cities',words:'standing order hold fall back base divisions attack alert defence war retreat withdraw',view:'cities',target:'#cdp-sec',when:()=>cdpHere()&&cabMine().length>0});
/* what a nation can do when it is threatened, or at war (2026-12-23-ca-casus.js) */
CAS_READY.push({k:'plan',n:'Check your defence plan',s:'Say which bases hold and which fall back when troops come.',on:()=>cabMine().length>0,go:()=>tutGo('cities','','cdp-sec')});

/* ── the alert's payment: one that raised an alert has paid (functions/ca-siege-core.js armyPays) ── */
const cdpPaid=id=>!!(CDV.army&&Array.isArray(CDV.army.alp)&&CDV.army.alp.includes(id));
cabLeft=(f=>function(){const e=f.apply(this,arguments);return e&&cdpPaid(e.id)?null:e;})(cabLeft);
cabSettle=(f=>function(){const e=caHere('ca1')&&!CAB.busy?cabEsc(S.nation):null;if(e&&cdpPaid(e.id))return cabPayDo('drop',e.id);return f.apply(this,arguments);})(cabSettle);

/* ── on the World map: the hexes on alert, their hover, the key and a card of their own ── */
/* the key is written with the page and an alert comes and goes under the open map, so its line is there, hidden, and every drawing
   of the map shows it or takes it away */
function cdpKey(on){const k=document.getElementById('cdp-key');if(k&&k.hidden===on)k.hidden=!on;}
MAP_LAYERS.push({stage:'over',kinds:['main'],draw:M=>{const on=cdpAlerts().length>0;cdpKey(on);if(!M.T||!on)return;const m=cdpMod();if(m)m.area(M);}});
MAP_LEGEND.push(()=>cdpHere()?`<span class="lg" id="cdp-key" data-ca="ca1"${cdpAlerts().length?'':' hidden'}><svg class="lg-ico cdp-ico" viewBox="0 0 26 16" aria-hidden="true"><path d="M13 1.5 19.5 4.7v6.6L13 14.5l-6.5-3.2V4.7z"/></svg>Yours, on alert: whoever defends it is stronger</span>`:'');
MAP_TIP.push(({kind,cell})=>{if(kind!=='main'||cell<0||!cdpAlerts().length)return '';const m=cdpMod();return m?m.tip(cell):'';});
mprDock=(f=>function(){const h=f.apply(this,arguments),m=cdpAlerts().length?cdpMod():null,x=m?m.card():'';return !x?h:h?h.replace(/<\/div>$/,()=>x+'</div>'):`<div class="mpr-dock">${x}</div>`;})(mprDock);
/* in the card of a warning, beside the hex the troops are coming to (game/lazy/cawarn.js panel): the button, or until when it stands */
const cdpRow=w=>{if(!cdpHere())return '';const m=cdpMod();return m?m.row(w):'';};

/* ── the bell: divisions that fell back stand away until they are ordered home ── */
notifItems=(f=>function(now){const r=f.apply(this,arguments);try{
  if(cdpHere()&&CMR.all){const by=new Map();let n=0;for(const m of CMR.all.values())if(m.fl&&(m.st==='go'||m.st==='in')){const k=m.b+'|'+m.to,x=by.get(k);n++;if(x)x.n++;else by.set(k,{n:1,fl:m.fl});}
    [...by.values()].forEach((x,i)=>r.pin.push({k:'cdp',kl:'War office',go:'cities',dl:'sel:cities:#cdp-sec',txt:`${x.n===1?'A division':x.n+' divisions'} fell back from ${x.fl.nm||'your base'} to ${x.fl.to||'another base'}. Order ${x.n===1?'it':'them'} home when the danger is over.`,...(i?{}:{cn:n})}));}}catch(e){}return r;})(notifItems);
NVX_PIN.cdp=x=>x.cn?[x.cn,x.cn===1?'a division that fell back':x.cn+' divisions that fell back']:null;

/* the map and its panel drawn again as an alert ends, and a payment whose alert stands let go */
shell=(f=>function(){try{
  const end=cdpAlerts().reduce((t,a)=>Math.min(t,a.end),Infinity);if(end!==CDP.end){CDP.end=end;clearTimeout(CDP.t);if(end<Infinity)CDP.t=setTimeout(()=>{CDP.end=0;cdpDraw();},Math.min(2e9,Math.max(1000,end-Date.now()+500)));}
  const e=!CAB.busy&&cdpHere()?cabEsc(S.nation):null;if(e&&cdpPaid(e.id))cabSettleSoon();}catch(e){}return f.apply(this,arguments);})(shell);
/* for the tests (test/ca-plan-e2e.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caPlan={CDP,mod:cdpMod,alerts:cdpAlerts,falls:cdpFalls,bell:()=>notifItems(Date.now()).pin.filter(x=>x.k==='cdp'),drawn:()=>{const m=cdpMod();return m?m.drawn():null;}};}catch(e){}

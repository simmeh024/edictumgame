/* ───────── Citadel Ares: warnings, and the Home Guard layer (#856; docs/ca-warnings.md; ideas 151, 460, 487 and 491) ─────────
   Warnings: every border hex has border patrols, for free. When an attack on one has a tenth of its way left (config
   warn.left) the server writes the nation attacked a warning (caForces/{uid}/wrn/{march}, functions/ca-warn-due.js), and this
   part follows it (listener ca.warnings): a card among the alerts of the World map's panel, a ring round the hex and a line on its
   hover. A warning holds only what its level tells, and it goes when the troops arrive or turn back; a march nobody has seen
   leaves nothing here.
   How a warning reaches the player (#859): a notice in the bell and a number on the menu, a red arrow on the map with the time
   it is there, and, sent by the server (functions/ca-warn-tell.js), a push message and a letter by post. The card for those is
   in Settings › Notifications; the choices and the time zone for the quiet hours go to the server with civic op caWarnMe.
   The server looks at what is due every five minutes (75 seconds in the Reach), which is long beside a short march. So the
   page of a nation at war with another player's asks it to look once a minute while it is on the screen (op caResolve), as a
   march of the nation's own asks when it is due. It asks blindly: the answer tells it nothing.
   The Home Guard layer, a tick box in the map key: it hatches the nation's own hexes that none of its divisions can defend,
   by the rule the battle goes by (functions/ca-fight.js defendersOf). It reads nothing: the page has its divisions, bases and
   marches already, and nobody else sees any of them.
   The drawing and the words are a lazy page, cawarn, asked for with the first warning or when the layer is turned on.
   Dark: only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is off. */
const CWN={all:new Map(),off:null,key:'',err:'',reads:0,asked:0,t:0,me:null,say:'',busy:false,zs:''};
/* alert, falls, plan: the alert beside a warning, and the divisions of a base on Fall back (#860, 2027-01-04-ca-plan.js) */
LZ_API.cawarn=()=>({CWN,CDV,CMR,CAB,MAP,HEX_W,HEX_R,hexPath,hexFill,edgeList,esc,lzMod,caCfg,fmtDur,peaceWhen,placePhrase,nameOf,warWith,territory,myId,guard:()=>cwnGuard(),MAP_FONT,mapTW,clamp,bold:()=>typeof axMapB==='function'?axMapB():1,big:()=>typeof axMapL==='function'?axMapL():1,
  PUSH,pushLook:()=>cwnPush(),reach:()=>REG.id==='forbidden',zone:cwnZone,ask:cwnAsk,
  alert:w=>typeof cdpRow==='function'?cdpRow(w):'',falls:(b,d)=>typeof cdpFalls==='function'&&cdpFalls(b,d),plan:()=>typeof cdpMod==='function'&&cabMine().some(b=>b.so==='f')?cdpMod():null});
const cwnHere=()=>caHere('ca1')&&!OBS&&!PV&&!!S.nation;
const cwnGuard=()=>cwnHere()&&cellOf(S.nation.loc)>=0&&mapOpt('mp-guard',false);
/* the page once it is here; the layer waits for the march and division rules, and for the nation's army, bases and marches */
const cwnMod=()=>cwnHere()&&(CWN.all.size||cwnGuard())?lzMod('cawarn'):null;
const cwnCover=()=>{if(!cwnGuard()||!CDV.army||!CDV.head||!CMR.all||!CAB.mine)return null;const l=['cawarn','camarchcore','cadivcore','cadivs'].map(k=>lzMod(k));return l.every(Boolean)?l[0]:null;};
MAP_LAYERS.push({stage:'over',kinds:['main'],draw:M=>{if(!M.T)return;const m=cwnCover();if(m)m.hatch(M);const w=cwnMod();if(w)w.rings(M,wr3On());}});
/* the red arrows under the names, their times over them, as the nation's own marches are drawn */
MAP_LAYERS.push({stage:'screen',kinds:['main'],draw:M=>{const w=M.T&&wr3On()?cwnMod():null;if(w)w.arrows(M);}});
MAP_LAYERS.push({stage:'top',kinds:['main'],draw:M=>{const w=M.T&&wr3On()?cwnMod():null;if(w)w.times(M);}});
MAP_CONTROLS.push(()=>cwnHere()&&cellOf(S.nation.loc)>=0?`<label class="mig-tog mfx-tog" data-ca="ca1" title="Hatches the hexes of yours that no division of yours can defend from its base. Your Home Guard defends them alone."><input type="checkbox" data-mp-opt="guard"${mapOpt('mp-guard',false)?' checked':''}> Home Guard alone</label>`:'');
MAP_LEGEND.push(()=>(cwnGuard()?'<span class="lg" data-ca="ca1"><svg class="lg-ico cwn-ico" viewBox="0 0 26 16" aria-hidden="true"><path class="cwn-e" d="M13 1 20 4.5v7L13 15l-7-3.5v-7z"/><path class="cwn-x" d="M6.5 9.5 13 3M8 13 18.5 3.8M13 14.5l6.5-5.5"/></svg>Yours, with only your Home Guard to defend it</span>':'')
  +(cwnHere()&&CWN.all.size&&wr3On()?'<span class="lg" data-ca="ca1"><svg class="lg-ico cwn-ico" viewBox="0 0 26 16" aria-hidden="true"><path class="cwn-r" d="M13 1.5 19.5 4.7v6.6L13 14.5l-6.5-3.2V4.7z"/></svg>Troops are coming to this hex</span><span class="lg" data-ca="ca1"><svg class="lg-ico cwn-ico" viewBox="0 0 26 16" aria-hidden="true"><path class="cwn-r" d="M2 8h14"/><path class="cwn-h" d="M15 2.8 24.5 8 15 13.2z"/></svg>An attack on its way, with the time it is there (it points from their nation’s side)</span>':''));
MAP_TIP.push(({kind,cell})=>{if(kind!=='main'||cell<0)return '';const m=cwnMod(),g=cwnCover();return [m?m.tip(cell):'',g?g.guardTip(cell):''].filter(Boolean).join(' · ');});
/* the card leads the alerts above the panel's tabs, whichever of them is open; on a phone the folded sheet names it (mapxTitle) */
const cwnCard=()=>{if(!CWN.all.size)return '';const m=cwnMod();return m?m.panel():'';};
const cwnGrab=()=>cwnCard()?'Troops are coming · open for where and when':'';
mprDock=(f=>function(){const h=f.apply(this,arguments),w=cwnCard();return !w?h:h?h.replace('<div class="mpr-dock">',m=>m+w):`<div class="mpr-dock">${w}</div>`;})(mprDock);
MAP_PANEL.push(ctx=>{if(S.mpMode)return '';const m=cwnCover();return m?m.guardPanel(ctx):'';});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="cwn-show"]');if(!el||!cwnHere())return;const c=+el.dataset.c;if(!Number.isSafeInteger(c)||c<0||c>=MAP.N)return;
  e.preventDefault();centerMain(c,NEAR_Z);redrawMaps();});

/* ── the bell, and the menu's number on the map ── */
notifItems=(f=>function(now){const r=f.apply(this,arguments);try{const m=CWN.all.size?cwnMod():null;if(m)r.pin.unshift(...m.pins(now||Date.now()));}catch(e){}return r;})(notifItems);
NVX_PIN.cwn=x=>x.cn?[x.cn,x.cn===1?'an attack on its way to your land':x.cn+' attacks on their way to your land']:null;

/* ── how word is sent (Settings › Notifications) ── */
/* whether this device shows notifications, looked up once (0810-settings-tabs.js) */
const cwnPush=()=>{if(!PUSH.st){PUSH.st='…';pushCheck();}};
const cwnZone=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){return '';}};
/* the choices, asked for or changed: d what is to change, {} to read them */
async function cwnAsk(d){
  if(CWN.busy)return;CWN.busy=true;CWN.say='';const key=CWN.key;
  try{const a=await window.claude.use('civic'),r=await a.request({op:'caWarnMe',...d});if(CWN.key===key)CWN.me=r&&r.me||null;}
  catch(e){if(CWN.key===key)CWN.say=(e&&e.message)||'That did not work. Try again in a moment.';}
  finally{CWN.busy=false;if(S.view==='settings')render();}
}
/* the quiet hours go by the player's own clock: this device's time zone, told once while the nation is at war, and again when
   the device is somewhere else */
function cwnTellZone(){
  const z=cwnZone(),v=S.uid+'|'+REG.id+'|'+z;let was=CWN.zs;try{was=localStorage.getItem('edictum.cwn.z')||was;}catch(e){}
  if(!z||was===v)return;CWN.zs=v;
  window.claude.use('civic').then(a=>a.request({op:'caWarnMe',z})).then(()=>{try{localStorage.setItem('edictum.cwn.z',v);}catch(e){}}).catch(()=>{});
}
ntfSection=(f=>function(){const h=f.apply(this,arguments),m=cwnHere()&&S.mode==='world'?lzMod('cawarn'):null;return m?h+m.card():h;})(ntfSection);
document.addEventListener('change',e=>{const t=e.target,k=t&&t.dataset&&t.dataset.cwnMe;if(!k||!CWN.me||!cwnHere())return;const q=CWN.me.q||CWN_Q;
  cwnAsk(k==='on'?{on:!!t.checked}:k==='q'?{q:t.checked?CWN_Q:0}:{q:k==='a'?[+t.value,q[1]]:[q[0],+t.value]});});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="cwn-me"]');if(el&&cwnHere())cwnAsk({});});
/* the quiet hours a player who turns them on again starts with (functions/ca-tell-core.js TELL_QUIET) */
const CWN_Q=[22,8];
UX_SETTINGS.push({v:'focus:set-warn',l:'Attacks on their way',g:'Settings',words:'attack warning push notification quiet hours night sleep war troops',view:'settings',target:'#set-warn',when:cwnHere});

/* ── following them ── */
/* at war with another player's nation: a march of its may be on its way */
const cwnWar=()=>enemies().some(x=>!x.npc&&warWith(x.id).direct);
function cwnTick(){
  clearTimeout(CWN.t);if(!CWN.key)return;const now=Date.now();let next=60000;
  /* a warning whose time has come goes as soon as the server has seen to the battle */
  for(const w of CWN.all.values())if(w.end>now)next=Math.min(next,w.end-now+1500);
  if(!document.hidden&&now-CWN.asked>=30000&&(CWN.all.size||cwnWar())){CWN.asked=now;cwnTellZone();window.claude.use('referee').then(a=>a&&a.caResolve&&a.caResolve()).catch(()=>{});}
  CWN.t=setTimeout(()=>{try{cwnTick();}catch(e){}},Math.max(1000,next));
}
function cwnStop(){if(CWN.off)try{CWN.off();}catch(e){}clearTimeout(CWN.t);Object.assign(CWN,{all:new Map(),off:null,key:'',err:'',asked:0,me:null,say:''});}
function cwnFollow(){
  const on=!!(S.db&&S.nation&&S.uid&&REG&&caHere('ca1')&&!OBS&&!PV),key=on?S.uid+'|'+REG.id:'';if(key===CWN.key)return;
  cwnStop();if(!on)return;CWN.key=key;
  CWN.off=S.db.collection('caForces/'+S.uid+'/wrn').as('ca.warnings').onSnapshot(qs=>{CWN.reads++;if(CWN.key!==key)return;
    CWN.all=new Map(qs.docs.map(d=>[d.id,d.data()]).filter(([,w])=>w.reg===REG.id&&Number.isInteger(w.c)&&w.c>=0&&w.c<MAP.N&&typeof w.end==='number'));CWN.err='';
    cwnTick();if(S.view==='map')mapNews();refreshBell(Date.now());},()=>{CWN.err='The warnings could not be read just now.';});
  cwnTick();
}
shell=(f=>function(){try{cwnFollow();}catch(e){}return f.apply(this,arguments);})(shell);
/* for the tests (test/ca-warnings-e2e.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caWarnings={CWN,cwnTick,here:cwnHere,war:cwnWar,bell:()=>notifItems(Date.now()).pin.filter(x=>x.k==='cwn'),mod:cwnMod,cover:()=>{const m=cwnCover();return m?m.cover(territory()):null;},drawn:()=>{const m=cwnMod();return m?m.drawn():null;},guard:v=>setMapOpt('mp-guard',v),view:(c,z)=>{centerMain(c,z||NEAR_Z);redrawMaps();}};}catch(e){}

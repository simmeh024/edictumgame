/* ───────── Citadel Ares: the wars of a region paused (#846; docs/ca-pause.md; ideas 449 and 441) ─────────
   An admin, and the go-live of the update, can pause the wars of a region. Nothing moves and nothing is fought until it is over: the
   server moves every march, siege and war clock by as much (functions/ca-pause-due.js) and refuses what would begin one
   (functions/ca-gate.js caPause). The pause is on the switches' document, which every page follows already, so the page knows it at
   once (caPzOn, 0190-regions-after-load.js). This part keeps what the player sees of it:
     - a word on the first page, the map, the War Room and the Armed Forces page: until when, and what still goes on;
     - no attack, no siege, no declaration of war and no casus belli to press, each with the reason; no strike of a computer nation;
     - a line in the bell and in the region's news.
   And Admin portal › Forbidden Reach › Pause the wars, a lazy page (game/lazy/capause.js), sent as the admin ops caPz, caPzSet and
   caPzSync (functions/ca-pause.js).
   Dark: only where Citadel Ares 1 is on (caPzOn asks). */
const CPZ={t:0,d:null,busy:'',err:'',ask:null,note:'',warn:''};
/* what goes on and what does not, in a box for the head of a page; '' while there is no pause */
function cpzBox(){
  const p=caPzOn();if(!p)return '';const now=Date.now();
  return `<section class="cpz" data-ca="ca1" role="status" aria-label="The wars are paused"><p><b>${esc(CA_PZ_WHY[p.w])} until ${esc(peaceWhen(p.x,now))}.</b> <span class="cpz-l">${esc(fmtWait(p.x-now))} left.</span></p>
    <p>Divisions on the march stay where they are, and sieges, wars and every time to answer stand still. Until then no march sets out, no war begins and no battle is fought. Readiness still comes back, and you can build, train, call a division home and make peace.</p></section>`;
}

/* lent to the pages that draw marches, divisions and the form that sends one */
for(const k of ['cadivs','casend','camarchmap'])LZ_API[k]=(f=>()=>Object.assign(f(),{caPzOn,caPzSay,caPzClock}))(LZ_API[k]);

/* ── what waits ── */
wrAttackWhy=(f=>function(en){return caPzOn()?caPzSay():f.apply(this,arguments);})(wrAttackWhy);
npcCounter=(f=>function(T,ni,ts){return ts&&caPzOn(ts)?null:f.apply(this,arguments);})(npcCounter);
/* the map's panel of a hex: the reason, and no button that attacks */
targetPanel=(f=>function(){
  const h=f.apply(this,arguments);if(!caPzOn())return h;
  return cpzShut(h,/data-act="(?:attack|csg-start)"/).replace('</dl>',`</dl><p class="mp-note cpz-tp">${esc(caPzSay())}</p>`);
})(targetPanel);
/* buttons of h that match re, switched off */
function cpzShut(h,re){return String(h).replace(/<button\b[^>]*>/g,b=>re.test(b)&&!/ disabled/.test(b)?b.slice(0,-1)+' disabled>':b);}
/* the war box of a nation: no war is declared and no casus belli is sent. What is under way, and peace, stays as it is */
warControls=(f=>function(x){
  const h=f.apply(this,arguments);if(!h||!x||x.me||!caPzOn())return h;const re=/data-act="war-(?:ask|declare)"|data-cas="open"|data-cund="/;
  return re.test(h)?`<p class="hint cpz-w" data-ca="ca1">${esc(caPzSay())}</p>`+cpzShut(h,re):h;
})(warControls);
declareWar=(f=>function(){if(!caPzOn())return f.apply(this,arguments);S.confirmWar=null;toast(caPzSay());if(S.view==='map')updateMapPanel();else render();})(declareWar);
casOpen=(f=>function(){if(!caPzOn())return f.apply(this,arguments);toast(caPzSay());})(casOpen);

/* ── where it is said ── */
worldMapView=(f=>function(){const h=f.apply(this,arguments),b=cpzBox();return b?h.replace(/<div class="(?:mpr )?map-layout/,m=>b+m):h;})(worldMapView);
/* below a page's own head */
const cpzHead=h=>{const b=cpzBox(),i=b?h.indexOf('</header>'):-1;return i<0?h:h.slice(0,i+9)+b+h.slice(i+9);};
warOfficeView=(f=>function(){return cpzHead(f.apply(this,arguments));})(warOfficeView);
VIEWS_EXT.army=(f=>function(){return cpzHead(f.apply(this,arguments));})(VIEWS_EXT.army);
warNotice=(f=>function(){
  const p=S.nation&&S.mode==='world'?caPzOn():null;
  return (p?`<button class="notice war cpz-n" data-ca="ca1" data-act="go" data-v="war"><span class="notice-k">Pause</span><span>${esc(CA_PZ_WHY[p.w])} until ${esc(peaceWhen(p.x,Date.now()))}. Your divisions stay where they are.</span><span class="notice-go">War Room →</span></button>`:'')+f.apply(this,arguments);
})(warNotice);
NOTIF_SOURCES.push((n,now)=>{const p=n&&n===S.nation?caPzOn(now):null;return p?[{t:p.a,k:'war',kl:'War office',txt:`${CA_PZ_WHY[p.w]} until ${peaceWhen(p.x,now)}.`,go:'war'}]:[];});
HAP_REGION_SOURCES.push(()=>{const p=caPzOn();return p?[{t:p.a,txt:esc(`${CA_PZ_WHY[p.w]} until ${peaceWhen(p.x,Date.now())}.`)}]:[];});
/* over: every page is drawn again, with its buttons back */
function cpzTick(){
  clearTimeout(CPZ.t);const p=caPzOn();if(!p)return;
  CPZ.t=setTimeout(()=>{try{cpzTick();if(!caPzOn()){render();if(S.view==='map')redrawMaps();}}catch(e){}},Math.min(6*3600000,Math.max(500,p.x-Date.now()+300)));
}
shell=(f=>function(){try{cpzTick();}catch(e){}return f.apply(this,arguments);})(shell);

/* ── the portal: a region's wars paused, and a pause ended sooner or later ── */
async function cpzLoad(){
  if(CPZ.busy)return;CPZ.busy='load';CPZ.err='';
  try{CPZ.d=await adminRequest({op:'caPz'});}catch(e){CPZ.err=e.message||'The pauses could not be fetched.';}
  CPZ.busy='';if(S.view==='admin-forbidden')render();
}
LZ_API.capause=()=>({S,CPZ,esc,render,adminRequest,adminTime,toast,cpzLoad,fmtWait});
function cpzSection(){
  if(!S.isOwner)return '';if(!CPZ.d&&!CPZ.busy&&!CPZ.err)setTimeout(cpzLoad,0);const m=lzMod('capause');
  return m?m.view():`<section class="section" aria-labelledby="cpz-h"><h2 class="h2" id="cpz-h">Pause the wars</h2>${lzWait('capause','the pauses')}</section>`;
}
caAdmSection=(f=>function(){return f.apply(this,arguments)+cpzSection();})(caAdmSection);
go=(f=>function(v){if(v==='admin-forbidden'&&S.view!=='admin-forbidden')Object.assign(CPZ,{d:null,busy:'',err:'',ask:null,note:'',warn:''});return f.apply(this,arguments);})(go);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caPause={CPZ,caPzOf,caPzOn,caPzSay,cpzBox,cpzTick,cpzSection,wrAttackWhy:en=>wrAttackWhy(en),targetPanel:(...a)=>targetPanel(...a),npcCounter:(...a)=>npcCounter(...a),warControls:x=>warControls(x),declareWar:id=>declareWar(id),warNotice:()=>warNotice()};}catch(e){}

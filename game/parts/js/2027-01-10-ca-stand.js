/* ───────── Citadel Ares: keep your army, or stand it down (#809; docs/ca-stand.md; idea 439) ─────────
   Muster Day turns a nation's army into units (functions/ca-muster-day.js). At its first visit after that, a window asks once what to
   do with them: keep them, or stand them down for their price. The server works out what would go and what comes back, and seals the
   answer (functions/ca-stand.js, civic op caStand); this part says when to ask, sends the answer and keeps a notice at the top of the
   Cities and Armed Forces pages while the question is still open. The window itself is a lazy page, castand, which only such a nation fetches.
   It waits while the page is hidden, another window is open or the player is typing, as the battle pop-up does. What comes back waits
   in the army record and goes into the stock as a refit's called off does (crfTake, 2026-12-23-ca-refits.js).
   Dark: asked, drawn and sent only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is off. */
/* q: what the server said last; show: a window that waits for its turn; wait: not asked again before then */
const CSD={q:null,show:false,busy:false,wait:0,opener:null};
LZ_API.castand=()=>({CDV,CSD,esc,corCost,cabMine,peaceWhen});
/* the question, while it stands: Muster Day's mark with no answer, in its week once that began */
function csdMu(){
  const m=S.nation&&S.mode==='world'&&caHere('ca1')&&!OBS&&!PV&&CDV.army&&CDV.army.mu;
  return m&&typeof m==='object'&&!m.a&&(!m.q||Date.now()<=m.q.x)?m:null;
}
const csdCall=async q=>{const api=await window.claude.use('civic');return api.request({op:'caStand',...q});};
/* looked at: the server's figures, then the window. el: the button that asked; say: a line to show in it */
async function csdAsk(el,say){
  if(CSD.busy||!csdMu())return;CSD.busy=true;
  try{const u=await lzLoad('castand').then(()=>lzMod('castand')),q=await csdCall({a:'see'});CSD.q=q&&q.n>0?q:null;CSD.busy=false;
    if(!CSD.q){if(u)u.shut();return;}
    if(el)CSD.opener=el;CSD.show=!el&&!say;if(!CSD.show)u.open(CSD.q,say);}
  catch(e){CSD.busy=false;CSD.wait=Date.now()+60000;if(el||say)toast((e&&e.message)||'That could not be asked just now. Try again in a moment.');}
}
async function csdSend(a){
  const u=lzMod('castand'),q=CSD.q;if(CSD.busy||!q||!u)return;CSD.busy=true;u.busy(a);
  try{const r=await csdCall(a==='down'?{a,rv:q.rv}:{a});CSD.busy=false;CSD.q=null;
    CDV.army={...CDV.army,mu:{...CDV.army.mu,a:{k:a,t:Date.now(),u:r.n}},...(a==='down'?{...r.army,rv:r.rv,rfo:r.rfo}:{})};
    u.shut();render();toast(a==='down'?`${r.n===1?'One unit is':r.n.toLocaleString('en-GB')+' units are'} stood down. Your Home Guard still defends your land.`:'You keep your army.');
    if(a==='down')crfTake();}
  catch(e){CSD.busy=false;const c=e&&(e.details&&e.details.code||e.code),m=(e&&e.message)||'Your answer did not get through. Try again in a moment.';
    if(c==='ca_sd_stale')csdAsk(null,m);else u.open(q,m);}
}
setInterval(()=>{try{
  const m=csdMu(),o=document.getElementById('csd-dlg');
  /* answered in another tab, or its week is over */
  if(o&&!m&&!CSD.busy){CSD.q=null;lzMod('castand').shut();return;}
  if(!m||o||CSD.busy||m.q&&!CSD.show||document.hidden||admHere()||tabPassive||regBlocked()||S.moving||!S.ownIn||Date.now()<CSD.wait)return;
  if(Date.now()-CRP.typed<5000||document.querySelector('[aria-modal="true"],.m50-bg'))return;
  if(CSD.show&&CSD.q){CSD.show=false;CSD.opener=null;lzMod('castand').open(CSD.q);}else csdAsk();}catch(e){}},1000);
function csdLater(){const m=csdMu(),u=lzMod('castand');if(CSD.busy||!u)return;u.shut();render();if(m&&m.q)toast(`You can still decide until ${peaceWhen(m.q.x)}, on the Cities page.`);}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-csd]');if(!el||!csdMu())return;const a=el.dataset.csd,u=lzMod('castand');e.preventDefault();
  if(a==='ask')csdAsk(el);else if(a==='later')csdLater();else if(a==='keep'||a==='down')csdSend(a);else if(u&&CSD.q)u.open(CSD.q,'',a==='sure');});
document.addEventListener('keydown',e=>{const o=document.getElementById('csd-dlg'),u=o&&lzMod('castand');if(u&&u.key(e,o)==='close'){e.preventDefault();e.stopPropagation();csdLater();}},true);
/* ── the notice at the top of both pages, once it was asked and not answered ── */
function csdNote(){
  const m=csdMu();if(!m||!m.q)return '';
  return `<button type="button" class="notice csd-note" id="csd-ask" data-csd="ask" data-ca="ca1"><span class="notice-k">Muster Day</span><span>Keep your army, or stand it down and get its price back? You can decide until ${esc(peaceWhen(m.q.x))}. If you do nothing, you keep it.</span><span class="notice-go">Decide →</span></button>`;
}
const csdTop=h=>{let x='';try{x=csdNote();}catch(e){}return x?h.replace('</header>',()=>'</header>'+x):h;};
citiesView=(f=>function(){return csdTop(f.apply(this,arguments));})(citiesView);
VIEWS_EXT.army=(f=>function(){return csdTop(f.apply(this,arguments));})(VIEWS_EXT.army);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caStand={CSD,mu:()=>csdMu(),note:()=>csdNote()};}catch(e){}

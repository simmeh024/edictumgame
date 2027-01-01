/* ───────── Citadel Ares: ceasefires, and marches a peace calls home (#845; docs/ca-ceasefires.md; ideas 448 and 457) ─────────
   A ceasefire pauses the war of two nations for as many days as they agree on. The server keeps it on the war (caWars: co an
   offer, cf the latest ceasefire, pa those before it, cr an offer refused; functions/ca-cease-core.js) and enforces it: marches
   turn back, sieges and the war's own clocks stand still, and no attack is let through. This part keeps what must work before
   the page arrives:
     - no attack of today's game, nor a computer nation's strike, while one holds (wrAttackWhy, targetPanel, npcCounter): said
       here before the referee has to;
     - the clock: the war box and the map are drawn again as an offer or a ceasefire runs out;
     - the notice on the first page, bell entries, the region's news and the Dispatch.
   What the war box shows (ccfBox, which cawar puts into it), the form that offers one and the warning before it is ended
   early are a lazy page, cacease. Sent as civic op caCease (functions/ca-cease.js).
   Dark: only where Citadel Ares 1 is on (cwrHere); offering and answering where its lever Casus belli is open too (casHere). */
const CCF={busy:'',msg:'',id:'',t:0,ph:''};
LZ_API.cacease=()=>({S,CCF,CCB,esc,peaceWhen,casName,casLeft,casUI,casGone,CWR,regMs,cwrDraw,ccfOn,ccfOffer,ccfSpans,ccfSoon,ccfSend,ccfMay});
/* cease-rules: the server's own (ceaseOn, ceaseOffer, ceaseSoon; ceaseSpans): test/ca-cease-page.test.mjs keeps them the same */
const ccfLive=(W,t)=>!!W&&W.st==='war'&&t<W.x;
/* the ceasefire of war W that holds at t, and the offer that stands then; or null */
const ccfOn=(W,t)=>ccfLive(W,t)&&W.cf&&t>=W.cf.at&&t<W.cf.x?W.cf:null;
const ccfOffer=(W,t)=>ccfLive(W,t)&&W.co&&t<W.co.x?W.co:null;
/* its numbers: k: the notice, o: how long an offer stands, max: the most days. null while one is not set: none can be offered */
function ccfSpans(){const v=k=>{const x=caCfg('cease.'+k);return typeof x==='number'&&Number.isFinite(x)?x:null;},k=v('notice'),o=v('offer'),max=v('max');return k===null||o===null||!(max>=1)?null:{k:regMs(k*3600000),o:regMs(o*3600000),max:Math.floor(max)};}
/* until when nation uid has to wait before it offers another, or 0: once none stands, as one that does can be replaced at once (#848) */
function ccfSoon(W,uid,now){const s=ccfSpans(),t=s&&W.cq&&typeof W.cq[uid]==='number'?W.cq[uid]+s.o:0;return t>now?t:0;}
/* cease-rules end */
/* was there one at t, the latest or one before it */
const ccfThen=(W,t)=>!!W&&[W.cf&&{a:W.cf.at,x:W.cf.x},...(Array.isArray(W.pa)?W.pa:[])].some(p=>p&&t>=p.a&&t<p.x);
/* the war that stands between this nation and nation id: their own, or the one of an ally's that has brought them into it */
function ccfWar(id){if(!cwrHere()||!S.nation)return null;const w=warWith(id);return !w.war?null:w.direct?cwrOf(myId(),id):cwrOf(w.attacker,w.defending);}
/* until when a ceasefire keeps this nation and nation id apart, or 0 */
function ccfHold(id,now){const cf=ccfOn(ccfWar(id),now===undefined?Date.now():now);return cf?cf.x:0;}
function ccfWaitSay(id){const now=Date.now(),W=ccfWar(id),t=ccfHold(id,now),mine=!W||W.a===myId()||W.d===myId();
  return `A ceasefire holds between ${mine?'the two of you':`${casName(W.a,W.an)} and ${casName(W.d,W.dn)}`}${t?` until ${peaceWhen(t,now)}`:''}. Nobody may attack in that war before it is over.`;}
/* may this player offer or answer one now: in a pause of the region's wars nobody may (#846) */
const ccfMay=()=>casHere()&&!OBS&&!PV&&!!S.nation&&S.mode==='world'&&!caPzOn();

/* ── what waits while one holds ── */
wrAttackWhy=(f=>function(en){const why=f.apply(this,arguments);return why||!en||!ccfHold(en.id)?why:ccfWaitSay(en.id);})(wrAttackWhy);
/* the map's panel of a hex says so before anything is tried: no attack, no siege laid to a city, no storm of it */
targetPanel=(f=>function(T,cell){
  const h=f.apply(this,arguments);try{const x=T.list[T.owner[cell]];if(!x||!ccfHold(x.id))return h;
    return h.replace(/<button class="btn danger solid" data-act="(?:attack|csg-start)"[^>]*>/,b=>/ disabled/.test(b)?b:b.slice(0,-1)+' disabled>').replace('</dl>',`</dl><p class="mp-note ccf-tp">${esc(ccfWaitSay(x.id))}</p>`);}catch(e){return h;}
})(targetPanel);
/* a computer nation strikes at no moment of one (npcWarTick says which): one in the Reach, where a war with it is kept too. Nor
   before the wars are read */
npcCounter=(f=>function(T,ni,ts){const x=ts&&cwrHere()?T.list[ni]:null;return x&&x.npc&&(S.db&&CWR.key&&CWR.reads<3||ccfThen(cwrOf(myId(),x.id),ts))?null:f.apply(this,arguments);})(npcCounter);

/* ── sent, and answered ── */
/* one act about war W: 'offer' (n days), 'take', 'off' or 'end'. → '' or what went wrong */
async function ccfSend(W,a,n){
  if(CCF.busy||!ccfMay())return 'Try again in a moment.';const foe=W.a===S.uid?W.d:W.a,who=casName(foe,W.a===S.uid?W.dn:W.an),away='The server could not be reached. Check your connection and try again.';let r=null;
  CCF.busy=a;CCF.msg='';CCF.id=W.p;
  try{const api=await window.claude.use('civic');r=await api.request({op:'caCease',d:foe,a,...(a==='offer'?{n}:a==='end'?{}:{t:W.co&&W.co.at})});}
  catch(e){const c=e&&e.code;CCF.busy='';return c==='unavailable'||c==='internal'||c==='deadline-exceeded'||!(e&&e.message)?away:e.message+(e.details&&e.details.until&&e.details.code==='ca_cf_many'?` You can send the next one ${peaceWhen(e.details.until,Date.now())}.`:'');}
  CCF.busy='';if(!r||!r.ok||!r.war)return away;
  const w=r.war,now=Date.now(),cf=ccfOn(w,now);(w.a===S.uid?CWR.a:CWR.d).set(w.p,w);if(CWR.live.has(w.p))CWR.live.set(w.p,w);
  toast(a==='offer'?(cf?`${who} takes your ceasefire. It holds until ${peaceWhen(cf.x,now)}.`:`Your offer is with ${who}. It can take it until ${peaceWhen(w.co?w.co.x:now,now)}.`):a==='take'?`The ceasefire holds until ${peaceWhen(cf?cf.x:now,now)}.`:a==='end'?`You gave notice: the ceasefire holds until ${peaceWhen(cf?cf.x:now,now)}.`:W.co&&W.co.u===S.uid?'You took your offer back.':`You refused the ceasefire of ${who}.`);
  cwrTick();return '';
}
/* a button of the war box or of a form */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-ccf]');if(!el||!ccfMay())return;e.preventDefault();
  const u=casUI()&&lzMod('cacease');if(u)u.on(el);else casWith(m=>m.on(el),'cacease');});
document.addEventListener('change',e=>{const el=e.target;if(el&&el.id==='ccf-n'){const u=lzMod('cacease');if(u)u.days(el);}});
/* what the war box shows of war W: {top: above its score, foot: below all else} (game/lazy/cawar.js) */
function ccfBox(W){const u=casUI()&&lzMod('cacease');return u?u.box(W):{top:'',foot:''};}

/* ── as time passes ── */
function ccfTick(){
  clearTimeout(CCF.t);const now=Date.now();let next=Infinity,ph='';
  for(const W of cwrAll().values()){const cf=ccfOn(W,now),co=ccfOffer(W,now),me=W.a===S.uid||W.d===S.uid;
    if(cf){ph+=W.p+cf.at+'|'+cf.x+';';next=Math.min(next,cf.x-now);}else if(me&&(co||W.cr))ph+=W.p+(co?co.u+co.at:'r'+W.cr.t)+';';
    if(co&&me)next=Math.min(next,co.x-now);if(me){const s=ccfSoon(W,S.uid,now);if(s)next=Math.min(next,s-now);}}
  if(ph!==CCF.ph){CCF.ph=ph;cwrDraw();}
  if(next<Infinity)CCF.t=setTimeout(()=>{try{ccfTick();cwrDraw();}catch(e){}},Math.min(6*3600000,Math.max(1000,next+300)));
}
cwrTick=(f=>function(){const r=f.apply(this,arguments);try{ccfTick();}catch(e){}return r;})(cwrTick);

/* ── the first page, the bell, the region's news and the Dispatch ── */
const ccfDays=n=>n===1?'one day':n+' days';
warNotice=(f=>function(){
  let h='';
  try{const now=Date.now(),L=casHere()&&S.nation&&S.mode==='world'?cwrMine().filter(W=>{const co=ccfOffer(W,now);return co&&co.u!==S.uid;}).sort((a,b)=>a.co.x-b.co.x):[];
    for(const W of L){const foe=W.a===S.uid?W.d:W.a;h+=`<button class="notice war ccf-n" data-ca="ca1" data-act="visit" data-id="${esc(foe)}"><span class="notice-k">Ceasefire</span><span>${esc(casName(foe,W.a===S.uid?W.dn:W.an))} offers you a ceasefire of ${ccfDays(W.co.n)}. You can take it until ${esc(peaceWhen(W.co.x,now))}.</span><span class="notice-go">Answer it →</span></button>`;}}catch(e){}
  return h+f.apply(this,arguments);
})(warNotice);
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n!==S.nation||!cwrHere())return [];const out=[],say=(t,txt)=>{if(t>0&&t<=now&&now-t<14*DAY)out.push({t,k:'war',kl:'War office',txt,go:'war'});};
  for(const W of cwrMine()){const att=W.a===S.uid,who=casName(att?W.d:W.a,att?W.dn:W.an),co=ccfOffer(W,now),f=W.cf;
    if(co&&co.u!==S.uid)say(co.at,`${who} offers you a ceasefire of ${ccfDays(co.n)}. You can take it until ${peaceWhen(co.x,now)}.`);
    if(W.cr&&W.cr.u!==S.uid)say(W.cr.t,`${who} refused your ceasefire.`);
    if(!f)continue;const on=ccfOn(W,now),till=peaceWhen(f.x,now);
    say(f.at,`${f.by===S.uid?`${who} took your ceasefire`:`You agreed on a ceasefire with ${who}`}.${on&&!f.nb?` It holds until ${till}.`:''}`);
    if(f.nb)say(f.nt,`${f.nb===S.uid?`You ended the ceasefire with ${who} early`:`${who} ended your ceasefire early`}.${on?` It holds until ${till}.`:''}`);
    if(ccfLive(W,now)&&now>=f.x)say(f.x,`The ceasefire with ${who} is over. You may attack each other again.`);}
  return out;
});
/* one ceasefire in a sentence, for everyone: that it began, or that one side has ended it early */
const ccfSay=(W,early)=>{const a=casName(W.a,W.an),b=casName(W.d,W.dn),f=W.cf;return early?`${f.nb===W.a?a:b} ends its ceasefire with ${f.nb===W.a?b:a} early.`:`${a} and ${b} agree on a ceasefire of ${ccfDays(f.n)}.`;};
HAP_REGION_SOURCES.push(()=>cwrHere()?[...CWR.live.values()].filter(W=>W.cf).flatMap(W=>[{t:W.cf.at,txt:esc(ccfSay(W))},...(W.cf.nb?[{t:W.cf.nt,txt:esc(ccfSay(W,true))}]:[])]):[]);
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id)||!cwrHere())return [];const out=[];
  for(const W of cwrAll().values()){const f=W.cf,a=casName(W.a,W.an),b=casName(W.d,W.dn);if(!f)continue;
    for(const early of [false,true]){const t=early?f.nt:f.at;if(!(early?f.nb:true)||!(t>=ctx.from&&t<ctx.to))continue;
      out.push({t,sec:'world',kick:'Ceasefire',h:early?`${f.nb===W.a?a:b} ends a ceasefire early`:`The guns fall silent between ${a} and ${b}`,b:`${ccfSay(W,early)} ${early?`It holds until ${peaceWhen(f.x,ctx.to)}. After that the two may attack each other again.`:'Marches between the two turn back, and sieges stand still. There is no peace yet.'}`,who:[W.a,W.d],w:7,k:'cacf:'+W.p+t});}}
  return out;
});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caCease={CCF,ccfOn,ccfOffer,ccfSpans,ccfSoon,ccfThen,ccfHold,ccfWaitSay,ccfSend,ccfTick,ccfBox,ccfSay,wrAttackWhy:en=>wrAttackWhy(en),targetPanel:(T,c)=>targetPanel(T,c),warNotice:()=>warNotice(),npcCounter:(T,i,ts)=>npcCounter(T,i,ts)};}catch(e){}

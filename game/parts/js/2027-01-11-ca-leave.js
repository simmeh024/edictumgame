/* ───────── Citadel Ares: leave, made safe (#852; docs/ca-leave.md; ideas 450 and 270) ─────────
   Where Citadel Ares 1 is on, holiday mode is leave: a player asks the server for a number of days (civic op caLeave), it begins
   some time later, and while it lasts nobody may begin a war with the nation. The rules are the server's own (game/lazy/
   caleavecore.js, written from functions/ca-leave-core.js); the words are the lazy page caleave. This part keeps what the rest of
   the game goes by:
     - n.away {a, b}, the holiday in the saved record, is the leave the army record says (lv): no edicts come, and the fade clock
       waits, from its first moment to its last. The server keeps no other there (functions/ca-leave.js leaveSave). A holiday from
       before Citadel Ares 1 runs on as it was;
     - n.cup.lv {a, b, food, oil, iron}, in the player's own half: what the army costs a day while it is on, all of it in reserve. It
       is there for a page that has not read the army yet; once it has, the army record says when leave was on.
   Dark: with the part off holiday mode is as it was, and nothing here is asked, drawn or kept: only in the Forbidden Reach while the
   switch is off. */
const LVE={busy:false,say:'',days:'',ask:false,no:undefined,t:0,tried:''};
LZ_API.caleavecore=()=>({});
LZ_API.caleave=()=>({S,LVE,esc,caCfg,lzMod,regMs,DAY,fmtWait,awayOf,awayWhen,lveLv,lveMissed});
const lveHere=()=>!!(S.nation&&!S.nation.npc&&S.mode==='world'&&caHere('ca1')&&!OBS&&!PV);
const lveCore=()=>lzMod('caleavecore');
/* the leave the nation has, from its army record, made whole by the rules; null while either is not in yet */
function lveLv(){const K=lveHere()&&CDV.army?lveCore():null;return K?K.lvOf(CDV.army):null;}
/* whether it is on leave, without the page of the rules: what its record says */
const lveRaw=()=>{const v=CDV.army&&CDV.army.lv;return v&&typeof v==='object'?v:null;};
function lveOn(now){const v=lveHere()&&lveRaw();return !!(v&&v.on===true&&now>=v.a&&now<v.b);}
/* ── the holiday in the record follows the leave ── */
/* what n.away should be by the army record: the leave asked for or on; after one that ended sooner, its end. undefined: as it is */
function lveAway(n){
  const v=lveRaw(),w=awayOf(n);if(!v)return undefined;
  if(v.a>0&&v.b>v.a)return w&&w.a===v.a&&w.b===v.b?undefined:{a:v.a,b:v.b};
  if(!w)return undefined;
  const L=(Array.isArray(v.l)?v.l:[]).filter(x=>x&&x.a===w.a).pop();if(L)return L.b<w.b?{a:L.a,b:L.b}:undefined;
  return v.no&&v.no.w==='off'&&w.a>v.no.t?null:undefined;
}
/* the nation with the leave put in, before its window: edicts due come first, and the clock keeps the time it has run, so an older holiday is not lost */
function lvePut(w){
  const now=Date.now(),n0=S.nation;if(!n0)return;const n=clone(syncInbox(n0,now));
  if(!w){if(!n.away)return;delete n.away;}
  else{const o=awayOf(n);if(!o||o.a!==w.a){const at=Math.min(now,w.a);n.issueClock=at-Math.max(0,at-n.issueClock-awayIn(n,n.issueClock,at));}n.away={a:w.a,b:w.b};}
  commit(n);saveSoon();render();
}
function lveSync(){
  LVE.t=0;if(!cupMine()||!lveHere()||!CDV.army||regBlocked())return;const w=lveAway(S.nation);if(w===undefined)return;
  /* once for each: a save the server puts right is not sent again and again */
  const k=JSON.stringify([S.uid,w]);if(LVE.tried===k)return;LVE.tried=k;lvePut(w);
}
/* what the server said of a war with another nation was said of a nation that was not on leave, or was: asked again once that changes */
function lveTurn(){const on=lveOn(Date.now());if(on!==LVE.was){if(LVE.was!==undefined)CPW.vs.clear();LVE.was=on;}}
shell=(f=>function(){try{lveTurn();if(!LVE.t&&!LVE.busy&&lveHere()&&CDV.army&&lveAway(S.nation)!==undefined)LVE.t=setTimeout(lveSync,1200);}catch(e){}return f.apply(this,arguments);})(shell);
/* ── what its army costs while it is on: all of it in reserve ── */
/* the spans of leave until now [[a,b]…]: by the army record once it is read, by the saved bill before */
function lveSpans(n){
  const c=n&&n.cup&&n.cup.lv;if(!c)return [];if(!CDV.army)return [[c.a,c.b]];
  const v=lveRaw();return v?[...(Array.isArray(v.l)?v.l:[]),...(v.on===true?[v]:[])].filter(x=>x&&x.b>x.a).map(x=>[x.a,x.b]):[];
}
cupAt=(f=>n=>{const c=f(n),l=c&&c.lv;if(!l)return c;const t=CUP.at||Date.now();return lveSpans(n).some(([a,b])=>t>=a&&t<b)?l:c;})(cupAt);
/* a stock that grew while there was leave: each part of the time at its own rate */
whAccrue=(f=>function(n,st,at,now,rt){
  const sp=n&&n.cup&&n.cup.lv&&!CUP.at&&now>at&&caHere('ca1')?lveSpans(n):[];if(!sp.length)return f.apply(this,arguments);
  let o=st,from=at;
  try{for(const to of [...[...new Set(sp.flat())].filter(t=>t>at&&t<now).sort((a,b)=>a-b),now]){CUP.at=from;o=f.call(this,n,o,from,to,stockRates(n));from=to;}}finally{CUP.at=0;}
  return o;})(whAccrue);
/* the bill the save holds has the one for leave beside it, while one is asked for or on */
cupNow=(f=>function(n){
  const c=f.apply(this,arguments),v=c&&lveRaw(),U=v&&v.b>Date.now()?lzMod('caupkeep'):null,r=U&&U.bill(true);
  return r?{...c,lv:{a:v.a,b:v.b,food:r.food,oil:r.oil,iron:r.iron}}:c;})(cupNow);
NORM_HOOKS.push((n,d)=>{const l=d&&d.cup&&d.cup.lv;if(!n.cup||!l||typeof l!=='object'||!(l.a>0&&l.b>l.a&&l.b-l.a<=31*DAY))return;
  const o={a:Number(l.a),b:Number(l.b)};for(const r of ['food','oil','iron'])o[r]=Number.isFinite(l[r])&&l[r]>0?Math.min(Math.round(l[r]*100)/100,n.cup[r]):0;n.cup.lv=o;});

/* ── asking for it ── */
async function lveCall(q){
  /* the leave it is about, noted before asking: the army's own word may be here before the answer is */
  if(LVE.busy||!lveHere())return;const was=lveRaw();LVE.busy=true;LVE.say='';render();
  try{const api=await window.claude.use('civic'),r=await api.request({op:'caLeave',...q});
    CDV.army={...(CDV.army||{}),lv:r.lv};LVE.ask='';LVE.busy=false;
    /* the record follows at once: the army's own word comes a moment later */
    LVE.tried=JSON.stringify([S.uid,r.away||null]);lvePut(r.away||(S.nation.away&&was&&S.nation.away.a===was.a?null:S.nation.away)||null);
    toast(q.a==='ask'?`Your leave begins ${awayWhen(r.away.a)}.`:was&&was.on?'Welcome back. Your leave is over.':'Your leave is called off.');}
  catch(e){LVE.busy=false;LVE.say=(e&&e.message)||'That did not get through. Try again in a moment.';render();}
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-lve]');if(!el||!lveHere())return;const a=el.dataset.lve;
  if(a==='ask'){const s=document.getElementById('lve-n'),n=Number(s&&s.value||LVE.days);lveCall({a:'ask',n});}
  else if(a==='end')lveCall({a:'end'});
  else if(a==='sure'||a==='no'){LVE.ask=a==='sure';LVE.say='';render();}
  else if(a==='later'){try{localStorage.setItem('edictum.lve.no',String(Date.now()));}catch(x){}LVE.no=Date.now();render();}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='lve-n'&&lveHere()){LVE.days=e.target.value;LVE.say='';render();}});

/* ── where it is seen ── */
/* Settings › Edicts: leave in place of holiday mode. A holiday from before it, still on, is drawn as it was */
awayBox=(f=>function(n,now){
  if(!lveHere()||n!==S.nation&&n.seed!==S.nation.seed)return f.apply(this,arguments);
  const v=lveRaw(),w=awayOf(n);if(awayOn(n,now)&&!(v&&v.a===w.a)&&!lveMissed(now))return f.apply(this,arguments);
  const K=CDV.army!==undefined&&lveCore(),U=K&&lzMod('caleave');
  return U?U.card(now):`<div class="away-box" id="away-box" data-ca="ca1"><h3 class="sub-h">Leave</h3>${lzWait(K?'caleave':'caleavecore','your leave')}</div>`;})(awayBox);
/* a word at the head of the first page, the War Room and the Armed Forces page */
const lveNotice=(k,t)=>`<button class="notice lve-n" data-ca="ca1" data-act="go" data-v="settings" data-sg-tab="edicts"><span class="notice-k">${k}</span><span>${t}</span><span class="notice-go">Settings →</span></button>`;
function lveNote(now){
  const v=lveHere()&&lveRaw();if(!v)return '';
  if(lveOn(now))return lveNotice('On leave',`Nobody can begin a war with you until ${esc(awayWhen(v.b))}. Your divisions stay home.`);
  return v.a>now?lveNotice('Leave',`Your leave begins ${esc(awayWhen(v.a))}, if you are at peace then.`):'';
}
/* whether its last leave did not begin, while the time it was for is not over */
const lveMissed=now=>{const v=lveHere()&&lveRaw(),o=v&&v.no,w=S.nation&&awayOf(S.nation);return !!(o&&(o.w==='war'||o.w==='casus')&&w&&w.b>now&&w.a<=o.t&&o.t<w.b);};
awayNotice=(f=>function(n,now){
  if(!lveHere())return f.apply(this,arguments);const x=lveNote(now);if(x)return x;
  if(lveMissed(now))return lveNotice('Leave',`Your leave did not begin: ${lveRaw().no.w==='war'?'you were at war':'a casus belli was open'}. You can be attacked. No new edicts come until ${esc(awayWhen(awayOf(n).b))}.`);
  return f.apply(this,arguments)||lvePrompt(now);})(awayNotice);
/* a player on a phone with an army: what to do before going away. Put away, it stays away for a month */
function lvePrompt(now){
  const A=CDV.army;if(!A||!A.div||!Object.keys(A.div).length||(A.lv&&A.lv.a>0))return '';
  if(LVE.no===undefined)try{LVE.no=Number(localStorage.getItem('edictum.lve.no'))||0;}catch(e){LVE.no=0;}
  if(now-LVE.no<30*DAY)return '';
  return `<div class="notice lve-go" data-ca="ca1" role="note"><span class="notice-k">Going away?</span><span>Ask for leave a day ahead. Nobody can begin a war with you while you are gone.</span><span class="lve-go-b"><button type="button" class="linkish" data-act="go" data-v="settings" data-sg-tab="edicts">Ask for leave</button><button type="button" class="linkish" data-lve="later">Not now</button></span></div>`;
}
const lveTop=h=>{let x='';try{x=lveNote(Date.now());}catch(e){}return x?h.replace('</header>',()=>'</header>'+x):h;};
VIEWS_EXT.army=(f=>function(){return lveTop(f.apply(this,arguments));})(VIEWS_EXT.army);
warOfficeView=(f=>function(){return lveTop(f.apply(this,arguments));})(warOfficeView);
/* and in the factbook of any nation on leave: the public summary says until when */
factbook=(f=>function(n,now,live,id){
  const h=f.apply(this,arguments),s=n&&caHere('ca1')&&CAB.sum.get(id),t=Date.now();
  return s&&s.lv>t?h.replace(/<div class="cpw-fb"[\s\S]*?<\/dd><\/div>/,m=>m+`<div data-ca="ca1"><dt>On leave</dt><dd>until ${esc(awayWhen(s.lv))}</dd></div>`):h;})(factbook);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caLeave={LVE,raw:()=>lveRaw(),on:()=>lveOn(Date.now()),spans:()=>lveSpans(S.nation),bill:()=>cupAt(S.nation),away:()=>awayOf(S.nation),card:()=>awayBox(S.nation,Date.now())+awayNotice(S.nation,Date.now())};}catch(e){}

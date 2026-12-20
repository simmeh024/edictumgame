/* ───────── the first steps: a new player's first edicts, guided (retention, 6 December 2026) ─────────
   Most new players left before deciding a single edict. For a new nation (ntrNew: its own, in its first three days):
     the founding edict   a card at the foot of the screen walks through it (what an edict is, the map, the motions);
                          the map takes a click anywhere (see the founding edict's MAP_CLICK), not only on a pin
     effect chips         under each motion, the three figures it mainly moves (▲ up, ▼ down; green good for the
                          people, red not), for the first NTR_FIRST decisions, or always or never (Settings › Display)
     a goal               Rich, Free, Green or Strong, chosen after the founding edict: the motion that suits it is
                          marked "Fits your goal" on the first edicts
     the first pick       the founding edict's result page (and the top of the desk) offers the edicts waiting, each a
                          card; the one chosen opens with the card walking through it
     short speeches       on the first edicts each speech shows its first sentence, with Read more
     the result page      the three biggest changes marked, each a link to its place in the census, where it is shown;
                          a countdown to the next edict and one thing to do meanwhile; notifications offered
     the tour             five stops after the first decision (desk, census, map, a building, the chat), each with a
                          thing to do that the tutorial pays for; finishing it is a bonus task (btour, mark 't')
     a chime              a new edict arriving while the tab is in the background, in the first day
     starter edicts       the first edicts drawn (two at founding, the fourth and fifth) come from NTR_STARTERS: short,
                          plain and funny, with effects that are easy to see
   What is only this device's (the goal, how far the tour got, the chips' setting) is kept in localStorage by the
   nation's seed (NTR_KEY). The visit statistics hear of each step (fdEvent, only when the visitor allowed them). */
const NTR_KEY='edictum.ntr',NTR_FX_KEY='edictum.fxchips',NTR_FIRST=5,NTR_DAYS=3;
const NTR_STARTERS=['wage','smog','satire','sugar','rent','vote','fourday','arts','phones','police','army-pay','triplicate','mammoth','lonely','rocket'];
const NTR_GOALS=[['rich','Rich','wealth','econ','A rich nation'],['free','Free','civil','pol','A free nation'],['green','Green','env','health','A green nation'],['strong','Strong','mil','safety','A strong nation']];
const NTR={c:null,open:new Set(),chimed:-1,spotT:0,spotId:'',spotTo:0};
function ntrGet(n){const s=String(n&&n.seed);try{const o=JSON.parse(localStorage.getItem(NTR_KEY)||'null');if(o&&o.s===s)return o;}catch(e){}return {s};}
function ntrSet(n,p){if(!n)return null;const o=Object.assign(ntrGet(n),p);try{localStorage.setItem(NTR_KEY,JSON.stringify(o));}catch(e){}return o;}
/* the decisions that count: every edict decided but the founding one (where the capital stands) */
function ntrReal(n){return ((n&&n.answered)||[]).filter(a=>a&&a.o>=0&&a.id!==FD_ID).length;}
function ntrNew(n){return !window.EDICTUM_GUIDE_OFF&&!!n&&!n.npc&&!OBS&&S.mode!=='readonly'&&!!n.name&&Date.now()-(+n.founded||0)<NTR_DAYS*DAY;}
function ntrGuided(n){return ntrNew(n)&&ntrReal(n)<NTR_FIRST;}
/* the chips: '1' always, '0' never, unset for the first NTR_FIRST decisions */
function ntrFxPref(){try{return localStorage.getItem(NTR_FX_KEY)||'';}catch(e){return '';}}
function ntrFxOn(n){const p=ntrFxPref();return p==='1'||(p!=='0'&&ntrGuided(n));}
function ntrChips(o){
  const e=o&&o.e;if(!e||typeof e!=='object')return [];
  return STAT_KEYS.filter(k=>STATS[k]&&typeof e[k]==='number'&&Math.abs(e[k])>=1).map(k=>({k,v:e[k]})).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)).slice(0,3);
}
function ntrChipsHTML(o){
  const L=ntrChips(o);if(!L.length)return '';
  const say=L.map(x=>`${STATS[x.k].n} ${x.v>0?'up':'down'}`).join(', ');
  return `<p class="ntr-chips" aria-label="Mainly moves: ${esc(say)}"><span class="ntr-chips-k" aria-hidden="true">Mainly</span>${L.map(x=>{const g=(STATS[x.k].g||0)*Math.sign(x.v);
    return `<span class="ntr-chip${g>0?' up':g<0?' down':''}" aria-hidden="true">${x.v>0?'▲':'▼'} ${esc(STATS[x.k].n)}</span>`;}).join('')}</p>`;
}
const ntrGoal=n=>{const g=ntrGet(n).g;return NTR_GOALS.find(x=>x[0]===g)||null;};
/* the motion that suits the goal best: the sum of its two figures, if it raises them at all */
function ntrFit(is,G){
  if(!G||!is||!Array.isArray(is.o))return -1;let best=-1,bv=0;
  is.o.forEach((o,i)=>{const e=(o&&o.e)||{};const v=(+e[G[2]]||0)+(+e[G[3]]||0);if(v>bv){bv=v;best=i;}});return best;
}
/* a speech's first sentence and the rest: the first full stop (or ! ?) followed by a space, past a title such as Dr. */
const NTR_ABBR=/(?:^|[\s“(])(?:Dr|Mr|Mrs|Ms|St|Prof|Gen|Col|Capt|Lt|Sgt|Rev|Jr|Sr|No|Mt|Fr|Sq|vs|etc|[A-Z])$/;
function ntrSplit(t){
  const s=String(t||'');let from=24;
  for(;;){const m=/[.!?](?:”|’|&rdquo;)?\s+/g;m.lastIndex=from;const x=m.exec(s);if(!x)return [s,''];
    const end=x.index;if(s[end]==='.'&&NTR_ABBR.test(s.slice(Math.max(0,end-6),end))){from=x.index+x[0].length;continue;}
    const a=s.slice(0,x.index+x[0].length).trimEnd(),b=s.slice(x.index+x[0].length);return b.length<40?[s,'']:[a,b];}
}
/* ── the edict page: chips, the goal, short speeches ── */
issueView=(f=>function(v){
  const h=f.apply(this,arguments),n=S.nation,id=S.openIssue,is=id&&ISSUE_BY_ID[id];
  if(!n||!is||S.result||!Array.isArray(is.o))return h;
  const chips=ntrFxOn(n),short=ntrGuided(n),G=id===FD_ID?null:ntrGoal(n),fit=ntrGuided(n)?ntrFit(is,G):-1;
  if(!chips&&!short&&fit<0)return h;
  return h.replace(/<li class="opt">([\s\S]*?)<\/li>/g,(all,body)=>{
    const m=/data-act="answer" data-id="[^"]*" data-o="(\d+)"/.exec(body);if(!m)return all;const i=+m[1],o=is.o[i];
    let b=body;
    if(short&&!NTR.open.has(id+':'+i))b=b.replace(/<div class="opt-b"><p>([\s\S]*?)<\/p>/,(x,t)=>{const [a,r]=ntrSplit(t);if(!r)return x;
      return `<div class="opt-b"><p>${a} <span class="ntr-rest" hidden>${r}</span><button type="button" class="linkish small ntr-more" data-act="ntr-more" data-k="${esc(id)}:${i}" aria-expanded="false">Read more</button></p>`;});
    const add=(i===fit?`<p class="ntr-fit"><span aria-hidden="true">★</span> Fits your goal: ${esc(G[4].toLowerCase())}</p>`:'')+(chips?ntrChipsHTML(o):'');
    if(add)b=b.replace(/(<button class="btn" data-act="answer")/,add+'$1');
    return `<li class="opt${i===fit?' ntr-fits':''}">${b}</li>`;
  });
})(issueView);
/* ── the first pick: the goal, and the edicts waiting, as cards ── */
function ntrPickHTML(n,v){
  if(!ntrNew(n)||ntrReal(n)>0||cellOf(n.loc)<0)return '';
  const G=ntrGoal(n),desk=(v.inbox||[]).filter(x=>x.id!==FD_ID&&ISSUE_BY_ID[x.id]).slice(0,3);if(!desk.length)return '';
  const goals=NTR_GOALS.map(g=>`<button type="button" class="btn ghost ntr-goal${G&&G[0]===g[0]?' on':''}" data-act="ntr-goal" data-g="${g[0]}" aria-pressed="${G&&G[0]===g[0]?'true':'false'}">${esc(g[1])}</button>`).join('');
  const cards=desk.map(x=>{const is=ISSUE_BY_ID[x.id];let q='';try{q=fill(is.q,n,x);}catch(e){q=is.q;}const [a]=ntrSplit(q);
    return `<button type="button" class="ntr-ecard" data-act="ntr-open" data-id="${esc(x.id)}" data-at="${x.at}"><span class="eyebrow">${esc(edictTopic(is)[1])}</span><b>${esc(fill(is.t,n,x))}</b><span class="ntr-ecard-q">${esc(a.length>170?a.slice(0,168)+'…':a)}</span><span class="ntr-ecard-go">Decide this one →</span></button>`;}).join('');
  return `<section class="ntr-pick" aria-labelledby="ntr-pick-h"><p class="eyebrow">Your first real decision</p><h2 class="h2" id="ntr-pick-h">What kind of nation will ${esc(n.name)} be?</h2>
    <p class="muted">Choose a goal and the motion that suits it is marked on your first edicts. You can always choose otherwise.</p>
    <div class="ntr-goals" role="group" aria-label="Your goal">${goals}</div>
    <p class="ntr-pick-k">Then choose the edict to decide first:</p><div class="ntr-cards">${cards}</div></section>`;
}
issuesView=(f=>function(v){const h=f.apply(this,arguments),n=S.nation;if(!ntrNew(n))return h;let p='';try{p=ntrPickHTML(n,syncInbox(n,Date.now()));}catch(e){}return p?p+h:h;})(issuesView);
/* ── the result page: the biggest changes marked, the next edict's countdown, something to do meanwhile ── */
function ntrMeanwhile(n){
  if(cellOf(n.loc)<0)return null;
  if(landCredits(n)>0&&!(n.claims||[]).length)return {t:'Claim your first land',d:'Tap a free hex beside your border.',act:'go',v:'map'};
  if(!fdBuilt(n))return {t:'Start your first building',d:'A farm, a sawmill or a market hall makes its resource every hour.',act:'go',v:'cities'};
  if(!tutChatMine())return {t:'Say hello in the region chat',d:'Your neighbours are there.',act:'ntr-chat',v:''};
  return {t:'Design your flag',d:'Your flag flies on the map and beside your name.',act:'go',v:'customise'};
}
function ntrWaitHTML(n,now){
  if(!ntrNew(n))return '';let v;try{v=syncInbox(n,now);}catch(e){return '';}
  const f=(v.freq||FREQ_DEF)*60000,at=awayAdd(v,v.issueClock,f)-now;if(!(at>0)||at>60*60000||awayOn(v,now)||deskN(v.inbox)>=edictCapAt(now))return '';
  const w=deskN(v.inbox)?null:ntrMeanwhile(n);
  return `<div class="ntr-wait" role="status"><p class="ntr-wait-t"><span aria-hidden="true">⏳</span> The next edict arrives in <b data-live="next">${esc(fmtDur(at))}</b>.</p>${w?`<p class="ntr-wait-m">While you wait: <button type="button" class="btn ghost small" data-act="${w.act}"${w.v?` data-v="${w.v}"`:''}>${esc(w.t)}</button> <span class="hint">${esc(w.d)}</span></p>`:''}</div>`;
}
function ntrTourOffer(n){
  if(!ntrNew(n)||ntrReal(n)!==1||ntrGet(n).td)return '';
  return `<section class="ntr-offer" aria-labelledby="ntr-offer-h"><h2 class="h3" id="ntr-offer-h">Take the two-minute tour?</h2><p class="muted">Five stops: your desk, your census, your land, your first building and your neighbours. Its stops show where to claim your first land and start your first building, which the tutorial pays for, and finishing it earns the Shown Around achievement and the title “the Initiate”.</p>
    <div class="row"><button type="button" class="btn" data-act="ntr-tour" data-v="1">Start the tour</button><button type="button" class="btn ghost" data-act="ntr-tour" data-v="0">Not now</button></div></section>`;
}
function ntrPushOffer(n){
  if(!ntrNew(n)||ntrReal(n)!==1||ntrGet(n).po||typeof pushOk!=='function'||!pushOk()||S.mode!=='world')return '';
  try{if(Notification.permission==='denied')return '';}catch(e){return '';}
  if(PUSH.st==='on'&&ntrGet(n).pe)return '';
  return `<div class="ntr-push"><p class="ntr-push-row"><button type="button" class="btn ghost small" data-act="ntr-push">🔔 Tell me when the next edict arrives</button> <button type="button" class="linkish small" data-act="ntr-push-no">No thanks</button></p><p class="hint">A notification on this device for your next edicts, even with the game closed. Settings › Letters turns it off.</p></div>`;
}
resultView=(f=>function(){
  let h=f.apply(this,arguments);const r=S.result,n=S.nation;if(!r||!n||!ntrNew(n))return h;
  if(r.id===FD_ID){try{const p=ntrPickHTML(n,syncInbox(n,Date.now())),c=h.indexOf('<h2 class="lbl-h">Census changes</h2>'),k=h.lastIndexOf('</article>');
    if(p&&c>=0)h=h.slice(0,c)+p+h.slice(c);else if(p&&k>=0)h=h.slice(0,k+10)+p+h.slice(k+10);}catch(e){}return h;}
  const real=ntrReal(n);
  if(real<=NTR_FIRST){
    const top=STAT_KEYS.map(k=>({k,d:r.after[k]-r.before[k]})).filter(x=>Math.abs(x.d)>=0.05).sort((x,y)=>Math.abs(y.d)-Math.abs(x.d)).slice(0,3);let i=0;
    h=h.replace(/<li class="(d-up|d-down|)"><span class="d-name">([^<]*)<\/span>/g,(m,c,nm)=>{if(i>=top.length)return m;const x=top[i++];
      return `<li class="${c} ntr-top"><span class="d-name">${nm} <button type="button" class="linkish small ntr-see" data-act="ntr-see" data-k="${x.k}" aria-label="See ${esc(STATS[x.k].n)} in the census">See it</button></span>`;});
    if(top.length)h=h.replace('<h2 class="lbl-h">Census changes</h2>',`<h2 class="lbl-h">Census changes</h2><p class="hint ntr-top-k">The ${top.length===1?'biggest change is':top.length+' biggest changes are'} marked. “See it” shows where it puts ${esc(n.name)} among its neighbours.</p>`);
  }
  const extra=ntrWaitHTML(n,Date.now())+ntrPushOffer(n)+ntrTourOffer(n);
  return extra?h.replace(/(<div class="row">)(?![\s\S]*<div class="row">)/,extra+'$1'):h;
})(resultView);
/* ── the guided card at the foot of the screen (the Assembly tour's look) ── */
const NTR_FD=[
  {sel:'.paper.edict .h1',h:'Your first edict',x:n=>`An edict is a matter your government must decide. This one comes first: where ${n.capital} will stand.`},
  {sel:'.fd-map',h:'Choose on the map',x:()=>'Your advisors have stuck three pins in the map. Tap a pin, or any free hex of land, to choose your own spot.'},
  {sel:'.paper.edict .opts',h:'Or hear the advisors out',x:()=>'Each argues for one motion. Under each, what it mainly moves in your nation: ▲ up, ▼ down, green good for your people and red not. Choose one and your capital is founded there.'}];
const NTR_ED=[
  {sel:'.paper.edict .issue-q',h:'The matter',x:()=>'Each edict sets out a matter before your government. Read it, then hear the motions.'},
  {sel:'.paper.edict .opts',h:'The motions',x:n=>{const G=ntrGoal(n);return 'Each speaker argues for one motion. Under each, the figures it mainly moves: ▲ up, ▼ down; green is good for your people, red is not.'+(G?` The one marked ★ suits ${G[4].toLowerCase()}.`:'');}},
  {sel:'.paper.edict [data-act="answer"]',h:'Your decision',x:()=>'Choose one. It cannot be undone, but the next edict is never far away, and every decision moves your nation a little further.'}];
const NTR_TOUR=[
  {v:'issues',sel:'.nav [data-v="issues"],.vh',h:'Your desk',x:n=>{let t='';try{const v=syncInbox(n,Date.now()),at=awayAdd(v,v.issueClock,regMs((v.freq||FREQ_DEF)*60000))-Date.now();if(at>0)t=` The next arrives in ${fmtDur(at)}.`;}catch(e){}
    return `New edicts land here, ${freqLabel(n.freq).toLowerCase()} (sooner at first). Up to ${CAP_BASE} wait for you; when the desk is full, no more come until you decide one.${t}`;}},
  {v:'census',sel:'.cen-group',h:'Your census',x:n=>`Every edict moves these figures, and each puts ${n.name} somewhere among its neighbours. Tap one to see who leads it.`},
  {v:'map',sel:'canvas[data-map="main"],.map-wrap',h:'Your land',x:n=>{const c=landCredits(n);return c?`You have ${c} land credit${c===1?'':'s'}. Tap a free hex beside your border, then Claim. More credits come as your people multiply.`:'Land credits come as your people multiply. Each one claims a free hex beside your border.';},
   task:n=>(n.claims||[]).length>0,todo:'Claim one hex'},
  {v:'cities',sel:'.ffb,[data-act="build"],.cities',h:'Your first building',x:()=>'A farm, a sawmill or a market hall makes its resource every hour, and your first building opens a second city.',task:n=>fdBuilt(n),todo:'Start a building'},
  {v:'',chat:1,sel:'#rgc-foot,#rgc-body',h:'Your neighbours',x:()=>`Every nation in ${REGION} talks here: neighbours trade, ally and now and then go to war. Say hello.`,task:()=>tutChatMine(),todo:'Say hello'}];
function ntrSteps(c){return c&&c.k==='fd'?NTR_FD:c&&c.k==='ed'?NTR_ED:c&&c.k==='tour'?NTR_TOUR:null;}
function ntrEl(sel){for(const s of String(sel).split(',')){const el=document.querySelector(s.trim());if(el&&el.getClientRects().length)return el;}return null;}
/* a mark for ms (See it on the census): kept by its element's id until then, so a page drawn again meanwhile, which builds
   that element anew, has it put back (ntrPaint) */
function ntrSpot(el,ms){for(const x of document.querySelectorAll('[data-ntr-spot]'))if(x!==el)x.removeAttribute('data-ntr-spot');NTR.spotId='';NTR.spotTo=0;if(!el)return;el.setAttribute('data-ntr-spot','');
  clearTimeout(NTR.spotT);if(ms){if(el.id){NTR.spotId=el.id;NTR.spotTo=Date.now()+ms;}
    NTR.spotT=setTimeout(()=>{const x=NTR.spotId?document.getElementById(NTR.spotId):null;NTR.spotId='';NTR.spotTo=0;el.removeAttribute('data-ntr-spot');if(x)x.removeAttribute('data-ntr-spot');},ms);}}
function ntrStart(k,n){NTR.c={k,i:0,id:S.openIssue||''};if(k==='tour'){ntrSet(n,{ts:0});ntrGoStop(0);}else render();try{fdEvent(n,'tour_'+k+'_start',Date.now());}catch(e){}}
function ntrEnd(done){
  const c=NTR.c,n=S.nation;NTR.c=null;ntrSpot(null);const el=document.getElementById('ntr-card');if(el){el.hidden=true;el.innerHTML='';}
  if(c&&c.k==='tour'&&n){ntrSet(n,{td:done?2:1});if(done)achPend('ntour');try{fdEvent(n,done?'tour_done':'tour_skip',Date.now());}catch(e){}if(done)render();}
}
function ntrGoStop(i){
  const s=NTR_TOUR[i],n=S.nation;if(!s||!n){ntrEnd(true);return;}NTR.c={k:'tour',i};ntrSet(n,{ts:i});
  try{fdEvent(n,'tour_stop_'+(i+1),Date.now());}catch(e){}
  if(s.chat){if(typeof rgcOpen==='function')rgcOpen(true);render();}else if(S.view!==s.v)go(s.v);else render();
}
/* the card above a phone's tab bar, and what it points at scrolled into the room above the card (once a step: the
   player may scroll on); a target taller than that room shows from its top */
function ntrPlace(el,t){
  const tb=document.querySelector('.tabbar'),off=tb&&tb.getClientRects().length?Math.ceil(tb.getBoundingClientRect().height):0;
  el.style.bottom=off?(off+10)+'px':'';
  if(!t)return;
  requestAnimationFrame(()=>{try{
    const r=t.getBoundingClientRect(),top=innerWidth<760?76:16,room=el.getBoundingClientRect().top-12,smooth=matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
    let dy=0;if(r.height>room-top||r.top<top)dy=r.top-top;else if(r.bottom>room)dy=r.bottom-room;
    if(Math.abs(dy)>4)window.scrollBy({top:dy,behavior:smooth});}catch(e){}});
}
/* painted after every draw: the card follows the page it speaks of, and goes when the page is no longer that one */
function ntrPaint(){
  const c=NTR.c,n=S.nation,L=ntrSteps(c);
  if(c&&(c.k==='fd'||c.k==='ed')&&(S.view!=='issues'||S.result||S.openIssue!==c.id)){NTR.c=null;}
  const el0=document.getElementById('ntr-card');
  if(!NTR.c||!L||!n){if(el0&&!el0.hidden){el0.hidden=true;el0.innerHTML='';}for(const x of document.querySelectorAll('[data-ntr-spot]'))if(!NTR.spotT)x.removeAttribute('data-ntr-spot');
    if(NTR.spotId&&Date.now()<NTR.spotTo){const x=document.getElementById(NTR.spotId);if(x&&!x.hasAttribute('data-ntr-spot'))x.setAttribute('data-ntr-spot','');}return;}
  const s=L[c.i];if(!s){ntrEnd(c.k==='tour');return;}
  const t=ntrEl(s.sel);ntrSpot(t);
  let el=el0;if(!el){el=document.createElement('aside');el.id='ntr-card';el.className='asj-tour ntr-card';el.setAttribute('aria-labelledby','ntr-card-h');el.setAttribute('aria-live','polite');document.body.appendChild(el);}
  const last=c.i===L.length-1,done=s.task?(()=>{try{return !!s.task(n);}catch(e){return false;}})():false;
  const eb=c.k==='tour'?`A tour of ${esc(n.name)} · ${c.i+1} of ${L.length}`:c.k==='fd'?`Your first edict · ${c.i+1} of ${L.length}`:`How an edict works · ${c.i+1} of ${L.length}`;
  const key=c.k+':'+c.i+':'+(done?1:0);if(el.dataset.k===key&&!el.hidden)return;el.dataset.k=key;
  el.innerHTML=`<p class="eyebrow">${eb}</p><h2 class="asj-tour-h" id="ntr-card-h">${esc(s.h)}</h2><p>${esc(s.x(n))}</p>${s.task?`<p class="ntr-task${done?' done':''}">${done?'✓ Done':'To do (optional): '+esc(s.todo)}</p>`:''}
    <div class="row">${c.i?'<button type="button" class="btn ghost small-btn" data-act="ntr-step" data-v="-1">Back</button>':''}<button type="button" class="btn small-btn" id="ntr-next" data-act="ntr-step" data-v="${last?0:1}">${last?(c.k==='tour'?'Finish the tour':'Got it'):'Next'}</button>${last?'':`<button type="button" class="linkish small" data-act="ntr-step" data-v="x">${c.k==='tour'?'Skip the tour':'Skip'}</button>`}</div>`;
  el.hidden=false;ntrPlace(el,t);
}
/* the founding edict opens with its card; the first edict picked from the cards, or opened while none is decided, with its */
edictOpen=(f=>function(id){
  const r=f.apply(this,arguments),n=S.nation;
  if(ntrNew(n)&&!NTR.c){const g=ntrGet(n);
    if(id===FD_ID&&cellOf(n.loc)<0&&!g.fd){ntrSet(n,{fd:1});NTR.c={k:'fd',i:0,id};render();}
    else if(id!==FD_ID&&ntrReal(n)===0&&!g.ed){ntrSet(n,{ed:1});NTR.c={k:'ed',i:0,id};render();}}
  return r;
})(edictOpen);
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b||!S.nation)return;const a=b.dataset.act,n=S.nation;
  if(a==='ntr-more'){e.preventDefault();NTR.open.add(b.dataset.k);const p=b.closest('p'),r=p&&p.querySelector('.ntr-rest');if(r)r.hidden=false;b.remove();return;}
  if(a==='ntr-goal'){e.preventDefault();const g=b.dataset.g,cur=ntrGet(n).g;ntrSet(n,{g:cur===g?'':g});try{fdEvent(n,'goal_'+g,Date.now());}catch(x){}render();
    const k=document.querySelector(`[data-act="ntr-goal"][data-g="${g}"]`);if(k)k.focus({preventScroll:true});return;}
  if(a==='ntr-open'){e.preventDefault();const id=b.dataset.id,x=(syncInbox(n,Date.now()).inbox||[]).find(y=>y.id===id);if(!x)return;S.result=null;if(S.view!=='issues')go('issues');edictOpen(id,x.at);
    try{fdEvent(n,'first_pick',Date.now());}catch(y){}return;}
  if(a==='ntr-step'){e.preventDefault();const c=NTR.c,L=ntrSteps(c);if(!c||!L)return;const v=b.dataset.v;
    if(v==='x'){ntrEnd(false);return;}if(v==='0'){ntrEnd(true);return;}
    const i=Math.max(0,Math.min(L.length-1,c.i+(+v)));if(c.k==='tour')ntrGoStop(i);else{c.i=i;render();}return;}
  if(a==='ntr-tour'){e.preventDefault();if(b.dataset.v==='1'){S.result=null;ntrStart('tour',n);}else{ntrSet(n,{td:1});try{fdEvent(n,'tour_not_now',Date.now());}catch(x){}render();}return;}
  if(a==='ntr-see'){e.preventDefault();const k=b.dataset.k;if(!STATS[k])return;S.result=null;S.censusKey=k;go('census');
    setTimeout(()=>{const el=document.getElementById('cen-'+k);if(el){try{el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}catch(x){}ntrSpot(el,4000);}},60);
    try{fdEvent(n,'see_census',Date.now());}catch(x){}return;}
  if(a==='ntr-chat'){e.preventDefault();if(typeof rgcOpen==='function')rgcOpen(true);return;}
  if(a==='ntr-push'){e.preventDefault();ntrSet(n,{po:1});ntrPushOn(n);return;}
  if(a==='ntr-push-no'){e.preventDefault();ntrSet(n,{po:1});render();return;}
});
/* Escape puts the card away and nothing else: first (capture), so the edict page's own Escape (edKeysFree skips a key
   already handled) does not also close the edict under it */
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&NTR.c&&!document.querySelector('[aria-modal="true"]')){e.preventDefault();ntrEnd(false);}},true);
/* notifications: the device's subscription (pushOn, Settings › Letters), and the server asked to tell it of new edicts
   for the nation's first days (accounts op letters, step edicts: pushSubs/<uid>.ed, functions/letters.js) */
async function ntrPushOn(n){
  if(PUSH.st!=='on')await pushOn();
  if(PUSH.st!=='on'){render();return;}
  try{const api=await ltApi();if(api&&typeof api.push==='function'){await api.push('edicts',{on:true});ntrSet(n,{pe:1});toast('You will hear of your next edicts on this device.');try{fdEvent(n,'push_edicts',Date.now());}catch(e){}}}
  catch(e){toast('Notifications for edicts could not be turned on just now.');}
  render();
}
/* ── the chime: a new edict arriving while the tab is in the background, in the nation's first day ── */
tabTitle=(f=>function(){
  const r=f.apply(this,arguments);
  try{const n=S.nation;if(!n||!ntrNew(n)||Date.now()-(+n.founded||0)>DAY){NTR.chimed=-1;return r;}
    const w=tabWaiting(n,Date.now()),k=w?w.iss:0;
    if(!document.hidden){NTR.chimed=k;return r;}
    if(NTR.chimed<0)NTR.chimed=k;else if(k>NTR.chimed){NTR.chimed=k;sfx('edict');}}catch(e){}
  return r;
})(tabTitle);
/* ── the starter edicts: the first ones drawn ── */
pickIssue=(f=>function(n){
  try{if(n&&!n.npc&&(n.issueSeq|0)<4&&Date.now()-(+n.founded||Date.now())<DAY){
    const on=new Set((n.inbox||[]).map(x=>x.id)),seen=new Set((n.answered||[]).map(a=>a&&a.id));
    const L=NTR_STARTERS.filter(id=>{const is=ISSUE_BY_ID[id];return is&&!on.has(id)&&!seen.has(id)&&regionIssueOk(is)&&safeReq(is,n);});
    if(L.length)return L[Math.floor(rng(hash(n.seed+':st:'+(n.issueSeq|0)))()*L.length)];}}catch(e){}
  return f.apply(this,arguments);
})(pickIssue);
settingsView=(f=>function(){const h=f.apply(this,arguments),i=h.indexOf('id="sg-p-edicts"');if(i<0||!S.nation)return h;const j=h.indexOf('>',i)+1;const p=ntrFxPref();
  const opt=(v,l)=>`<option value="${v}"${p===v?' selected':''}>${l}</option>`;
  return h.slice(0,j)+`<div class="sg-sec ntr-set"><h3 class="sub-h"><label for="ntr-fx">What each motion moves</label></h3><p class="hint">Under each motion, the three figures it mainly moves: ▲ up, ▼ down.</p>
    <select class="input" id="ntr-fx" data-act="ntr-fx">${opt('','For my first ${NTR_FIRST} decisions')}${opt('1','Always')}${opt('0','Never')}</select></div>`.replace('${NTR_FIRST}',String(NTR_FIRST))+h.slice(j);})(settingsView);
document.addEventListener('change',e=>{const t=e.target;if(!t||t.dataset.act!=='ntr-fx')return;try{if(t.value)localStorage.setItem(NTR_FX_KEY,t.value);else localStorage.removeItem(NTR_FX_KEY);}catch(x){}});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.NTR=()=>({NTR,NTR_STARTERS,NTR_GOALS,NTR_FD,NTR_ED,NTR_TOUR,ntrGet,ntrSet,ntrReal,ntrNew,ntrGuided,ntrFxOn,ntrChips,ntrFit,ntrSplit,ntrPickHTML,ntrWaitHTML,ntrStart,ntrEnd,ntrPaint,ISSUE_BY_ID,go});}catch(e){}
/* ───────── the echo of war (7 December 2026) ─────────
   The owner's list "the echo of war" (7 Dec 2026), picked 1, 2, 3, 5, 7, 8, 9, 14, 18, 21, 22 and 24. A war leaves a gap
   in the births. The missing children grow up and have fewer children of their own, so a generation later a second, smaller
   gap shows, and an echo of the echo after that. A boom after peace echoes the same way. docs/war-echo.md has the rest.
   - Time: a game year is YEAR_MS (2 days). It is one slot of the births ledger and one row of the age pyramid.
   - Cohorts (ecCohorts): C, the size of each year's births against a nation whose history had no wars (1). C = F × P:
     F from that year's wars (EC_CUT fewer births for each war, at least EC_FLOOR; a war's k weighs it, 1 unless set) and the
     boom after one (EC_BOOM more, fading over EC_BOOM_Y years, after a war of EC_BOOM_MIN or longer); P from the parents,
     the cohorts born EC_PAR_LO to EC_PAR_HI years before, weighted round EC_PAR_C (EC_W), of which EC_DAMP counts: the
     members of a small generation each have a few more children (they find work and room more easily). So the echo comes
     out of the cohorts themselves, and fades a little each generation.
   - The births ledger, n.bl (in the shared half): {s: the slot (ecSlot) of its first entry; f: each year's C, per mille;
     b: its births, in thousands; w: the wars it remembers, the last EC_WN, {a, b (0 while it goes on), nm, id}; t: when it
     was last brought up to date; k: the years at its start filled in from the war history instead of counted (idea 3)}.
     A commit hook (ecRecord) brings it up to date. The years finished before its last update keep their C for good, so a
     war's scar outlives the war reports (WR3_KEEP) that told of it; the years after come from the war history (n.wrp, n.wst,
     n.wh, and the player's own wars on now).
   - Births and deaths a day (vitalRows, popEst): births are the nation's usual births (deaths, plus the growth of a nation
     at peace) times this moment's factor (ecBirthFactor); deaths are what is left of the natural change, so the rows still
     add up to the growth the rest of the game shows. A nation no war ever touched keeps the split as it was.
   - The peace boom also speeds growth: growthSnap takes the rate times 1 + the boom, under RATE_TOP (idea 5).
   - The hollow classes (ecArmy, idea 14): a small generation at call-up age (EC_CALL) weakens the army a little, more
     under conscription (never below EC_HOLLOW_MIN, or EC_HOLLOW_PRO without it). It only ever lowers an army.
   - Computer nations have old wars of their own (ecLore, idea 21): two between the region's computer nations, so their
     pyramids show scars and echoes from the start, and an echo of an echo already.
   - Seen: the age pyramid year by year with its notches named (Statistics › Population, ideas 1 and 7), births each year
     with the wars shaded and the echo due (idea 8), births lost and the echo due in each war report (idea 9), the call-up
     years among the army's factors.
   - Six edicts (EC_ISSUES, idea 18) come through the chain when the ledger says so (ecDue): the boom babies, the missing
     men, the empty classrooms, the demographer's warning, the hollow class and the echo boom. n.ech: {k: what was sent,
     t: when the last went}.
   - The Demographer honours (idea 22, n.dmg {o, x, e}): spot an echo on your own pyramid (bronze), on another nation's
     (silver), and an echo's echo (gold).
   - Admin portal › Statistics › Births (idea 24): every ledger of a region or the world added up year by year, with the
     nations at war and a CSV (functions/stats-births.js). */
const EC_Y=YEAR_MS,EC_N=80,EC_WN=16,EC_CUT=0.3,EC_FLOOR=0.4,EC_BOOM=0.15,EC_BOOM_Y=1.5,EC_BOOM_MIN=12*3600e3,EC_BOOM_TOP=0.3,
  EC_PAR_C=27,EC_PAR_SD=2.5,EC_PAR_LO=21,EC_PAR_HI=33,EC_DAMP=0.7,EC_CALL=[18,21],EC_SCHOOL=6,EC_HOLLOW_MIN=0.94,EC_HOLLOW_PRO=0.97,
  EC_GAP=12*3600e3,EC_AHEAD=30;
const EC_W=(()=>{const w=[];let s=0;for(let a=EC_PAR_LO;a<=EC_PAR_HI;a++){const v=Math.exp(-((a-EC_PAR_C)**2)/(2*EC_PAR_SD*EC_PAR_SD));w.push([a,v]);s+=v;}return w.map(([a,v])=>[a,v/s]);})();
const ecSlot=t=>Math.floor(t/EC_Y);
function ecName(id){try{return id?nameOf(id):'';}catch(e){return '';}}
/* the browser suites switch the story edicts off (EDICTUM_NO_SNAIL, test/lib.mjs); the echo's edicts go with them */
function ecQuiet(){return typeof window!=='undefined'&&!!window.EDICTUM_NO_SNAIL;}

/* ── the computer nations' old wars (idea 21) ── */
const EC_LORE_NM=['the Salt Roads','the Three Bridges','the Herring Banks','the Bell Tower','the Long Winter','the Ferry Tolls','the Chestnut Groves','the Border Stones',
  'the Lighthouse','the Wool Tax','the Mill Race','the Boundary Oak','the Copper Pass','the Goose Fair','the Iron Ford','the Pepper Fleet','the Clockmakers','the Silver Weir',
  'the Hollow Hill','the Seven Lanterns'];
let EC_LORE=null;
/* two wars for each region, between two of its computer nations each: a great one about 33 game years before NPC_EPOCH (its
   echo is grown up now, and the echo of its echo is being born) and a smaller one about 14 years before (its echo is being
   born now) */
function ecLore(){
  if(EC_LORE)return EC_LORE;
  const L=(typeof NPC_NATIONS!=='undefined'?NPC_NATIONS:[]).filter(n=>n&&n.id&&!(+n.founded>0));EC_LORE=[];if(L.length<2)return EC_LORE;
  const h=hash('echo-lore:'+((typeof REG!=='undefined'&&REG&&REG.id)||''));
  const pair=k=>{const i=(h>>>k)%L.length;let j=(h>>>(k+5))%(L.length-1);if(j>=i)j++;return [L[i],L[j]];};
  const n1=h%EC_LORE_NM.length;let n2=(h>>>13)%EC_LORE_NM.length;if(n2===n1)n2=(n2+1)%EC_LORE_NM.length;
  const mk=([x,y],ago,len,nm,k)=>({x:x.id,y:y.id,xn:x.name,yn:y.name,a:NPC_EPOCH-ago*EC_Y,b:NPC_EPOCH-(ago-len)*EC_Y,nm:'the War of '+nm,k});
  EC_LORE.push(mk(pair(0),33+h%3,4+(h>>>3)%3,EC_LORE_NM[n1],1.5));
  EC_LORE.push(mk(pair(11),14+(h>>>7)%3,3+(h>>>9)%2,EC_LORE_NM[n2],1.2));
  return EC_LORE;
}

/* ── the ledger ── */
function ecLedgerOf(n){const L=n&&n.bl;return L&&Number.isInteger(L.s)&&Array.isArray(L.f)&&Array.isArray(L.b)&&L.f.length===L.b.length&&L.f.length?L:null;}
NORM_HOOKS.push((n,d)=>{
  delete n.bl;const L=d&&d.bl;if(!L||typeof L!=='object'||Array.isArray(L))return;
  const s=+L.s,f=Array.isArray(L.f)?L.f:null,b=Array.isArray(L.b)?L.b:null;
  if(!Number.isInteger(s)||s<0||s>1e7||!f||!b||!f.length||f.length!==b.length||f.length>EC_N)return;
  if(!f.every(v=>Number.isInteger(v)&&v>=0&&v<=3000)||!b.every(v=>typeof v==='number'&&isFinite(v)&&v>=0&&v<=1e10))return;
  const o={s,f:f.slice(),b:b.map(v=>Math.round(v*10)/10),t:Number.isFinite(+L.t)&&+L.t>0?+L.t:0,k:Number.isInteger(L.k)?clamp(L.k,0,f.length):0,w:[]};
  for(const w of Array.isArray(L.w)?L.w.slice(-EC_WN):[]){
    if(!w||!(+w.a>0)||!(+w.b>=0)||(+w.b>0&&+w.b<+w.a))continue;
    const e={a:+w.a,b:+w.b,nm:String(w.nm||'').slice(0,40)};if(typeof w.id==='string'&&w.id.length<=128)e.id=w.id;o.w.push(e);
  }
  n.bl=o;
});
/* the honours and the edicts sent */
NORM_HOOKS.push((n,d)=>{
  delete n.dmg;delete n.ech;
  const g=d&&d.dmg;if(g&&typeof g==='object'&&!Array.isArray(g)){const o={};for(const k of ['o','x','e'])if(Number.isFinite(+g[k])&&+g[k]>0)o[k]=+g[k];if(Object.keys(o).length)n.dmg=o;}
  const e=d&&d.ech;if(e&&typeof e==='object'&&!Array.isArray(e)){const k=(Array.isArray(e.k)?e.k:[]).filter(s=>typeof s==='string'&&s.length<=40).slice(-30);const t=Number.isFinite(+e.t)&&+e.t>0?+e.t:0;if(k.length||t)n.ech={k,t};}
});

/* ── the wars a nation remembers ── */
/* {a, b, nm, id, on, k, lore}: b is now for a war still on. From the ledger, the war reports, the running tallies, the old
   wars and (for the player's own nation) the wars on now, one entry for each war */
function ecWarList(n,id,now){
  if(!n)return [];
  if(n.npc){const me=id||n.id;return ecLore().filter(w=>w.x===me||w.y===me).map(w=>({a:w.a,b:w.b,nm:w.x===me?w.yn:w.xn,id:w.x===me?w.y:w.x,on:false,k:w.k,lore:`${w.nm}, ${w.xn} against ${w.yn}`}));}
  const L=[];
  const add=(a,b,nm,wid,on)=>{
    a=+a;b=+b;if(!(a>0)||!(b>=a)||a>now)return;b=Math.min(b,now);
    const o=L.find(w=>((wid&&w.id===wid)||(nm&&w.nm===nm))&&Math.abs(w.a-a)<DAY);
    if(o){o.b=Math.max(o.b,b);if(on)o.on=true;if(!o.nm&&nm)o.nm=nm;if(!o.id&&wid)o.id=wid;return;}
    L.push({a,b,nm:nm||'',id:wid||'',on:!!on});
  };
  const bl=ecLedgerOf(n);for(const w of bl?bl.w:[])add(w.a,w.b||now,w.nm,w.id||'',!w.b);
  for(const r of Array.isArray(n.wrp)?n.wrp:[])if(r)add(r.t0,r.t1,r.nm,r.id,false);
  for(const [wid,s] of Object.entries(n.wst&&typeof n.wst==='object'?n.wst:{}))if(s)add(s.t,now,ecName(wid),wid,true);
  for(const w of Array.isArray(n.wh)?n.wh:[])if(w)add(w.a,w.b,ecName(w.w),w.w,false);
  if(id&&typeof myId==='function'&&id===myId()&&typeof wrWarsOf==='function')for(const w of wrWarsOf(id)){let since=0;try{since=pairWar(id,w.id).since||0;}catch(e){}if(since)add(since,now,ecName(w.id),w.id,true);}
  /* a war still on never stays on in a record older than its end: a closed report or old war ends it */
  return L.sort((p,q)=>p.a-q.a);
}
/* the factor F of slot s: the wars of that year and the booms after them */
function ecF(wars,s){
  const t0=s*EC_Y,t1=t0+EC_Y;let k=0,bm=0;
  for(const w of wars){
    const ov=Math.max(0,Math.min(t1,w.b)-Math.max(t0,w.a));if(ov>0)k+=(w.k||1)*ov/EC_Y;
    if(!w.on&&w.b-w.a>=EC_BOOM_MIN){const B0=w.b,B1=w.b+EC_BOOM_Y*EC_Y,u0=Math.max(t0,B0),u1=Math.min(t1,B1);
      if(u1>u0){const fd=t=>1-(t-B0)/(B1-B0);bm+=EC_BOOM*(fd(u0)+fd(u1))/2*(u1-u0)/EC_Y;}}
  }
  return Math.max(EC_FLOOR,1-EC_CUT*k)*(1+Math.min(EC_BOOM_TOP,bm));
}
/* F at one moment: the wars on now and the boom of those just over */
function ecFNow(wars,now){
  let k=0,bm=0;
  for(const w of wars){if(w.a<=now&&(w.on||w.b>now))k+=w.k||1;bm+=ecBoomOf(w,now);}
  return Math.max(EC_FLOOR,1-EC_CUT*k)*(1+Math.min(EC_BOOM_TOP,bm));
}
function ecBoomOf(w,now){return !w.on&&w.b-w.a>=EC_BOOM_MIN&&now>=w.b&&now<w.b+EC_BOOM_Y*EC_Y?EC_BOOM*(1-(now-w.b)/(EC_BOOM_Y*EC_Y)):0;}
/* the cohorts of a nation x ({id, n}): {sA, sN, c, f, p, wars}, from slot sA to EC_AHEAD years ahead (the years ahead as if
   at peace from now). Kept for ten minutes for each record. */
const EC_MEMO=new WeakMap();
function ecCohorts(x,now){
  const n=x&&x.n;if(!n)return null;now=now||Date.now();
  const key=(x.id||'')+'|'+Math.floor(now/6e5),m=EC_MEMO.get(n);if(m&&m.k===key)return m.v;
  const sN=ecSlot(now),wars=ecWarList(n,x.id,now),bl=ecLedgerOf(n),fixed=bl?Math.min(sN,ecSlot(bl.t||0)):-Infinity;
  let sA=sN-EC_N-EC_PAR_HI;for(const w of wars)sA=Math.min(sA,ecSlot(w.a));if(bl)sA=Math.min(sA,bl.s);
  const sZ=sN+EC_AHEAD,len=sZ-sA+1,c=new Float64Array(len),f=new Float64Array(len),p=new Float64Array(len);
  for(let s=sA;s<=sZ;s++){
    const i=s-sA;let P=0;for(const [g,w] of EC_W){const j=i-g;P+=w*(j>=0?c[j]:1);}
    P=1-EC_DAMP*(1-P);if(Math.abs(P-1)<1e-9)P=1;p[i]=P;f[i]=ecF(wars,s);
    const j=bl?s-bl.s:-1;c[i]=bl&&s<fixed&&j>=0&&j<bl.f.length?bl.f[j]/1000:f[i]*P;
  }
  const v={sA,sN,sZ,c,f,p,wars};EC_MEMO.set(n,{k:key,v});return v;
}
const ecAt=(v,arr,s)=>s<v.sA?1:s>v.sZ?1:arr[s-v.sA];
const ecC=(v,s)=>ecAt(v,v.c,s);
/* this moment's births against a nation at peace with an even history */
function ecBirthFactor(x,now){const v=ecCohorts(x,now);return v?ecFNow(v.wars,now)*ecAt(v,v.p,v.sN):1;}
/* the boom now, for the growth rate */
function ecBoomNow(n,id,now){let bm=0;for(const w of ecWarList(n,id,now))bm+=ecBoomOf(w,now);return Math.min(EC_BOOM_TOP,bm);}

/* ── births and deaths a day ── */
/* deaths a day (millions), as the Population tab counts them: a game year's deaths every YEAR_MS */
function ecD0(n,P,A){const old=(A&&A.old)||15,h=(n.s&&n.s.health)||50;return P*(0.0045+0.00045*old+0.00006*(100-h))*DAY/YEAR_MS;}
/* births and deaths a day, in millions: the usual births (deaths d0, plus the natural growth of a nation at peace) times
   this moment's factor; deaths what is left of the natural change nat, so births less deaths is still nat */
function ecVital(x,P,d0,nat,now){
  const n=x.n;let base=d0,f=1;try{f=ecBirthFactor(x,now);}catch(e){}
  /* an even history (no war ever touched it): the split as it always was */
  if(f===1)return {births:Math.max(0,d0+nat),deaths:d0,f,base:d0+Math.max(0,nat)};
  try{if(n.npc)base+=Math.max(0,nat);else{const K=n.pk||Math.max(50,P*1.5),r=rateOf(n,now);base+=P<K?r*P*(1-P/K):0;}}catch(e){base+=Math.max(0,nat);}
  let births=base*f,deaths=births-nat;
  if(deaths<0.3*d0){deaths=0.3*d0;births=nat+deaths;}
  return {births:Math.max(0,births),deaths,f,base};
}
function ecVitalOf(x,now,A){const n=x.n,P=popNow(n,now),nat=growth(n);return ecVital(x,P,ecD0(n,P,A),nat,now);}

/* ── bringing the ledger up to date (ideas 2 and 3) ── */
/* the population at t: the record's history, and before it a young nation's fast growth backwards */
function ecPopAt(n,t,now){
  if(n.npc)return npcPop(n,t);
  const H=(Array.isArray(n.hist)?n.hist:[]).filter(h=>h&&Number.isFinite(h.t)&&Number.isFinite(h.p)&&h.p>0).sort((a,b)=>a.t-b.t);
  if(!H.length||t>=now)return popNow(n,now);
  if(t<=H[0].t)return Math.max(1,H[0].p*Math.exp(-0.08*(H[0].t-t)/DAY));
  let best=H[0];for(const h of H){if(h.t>t)break;best=h;}return best.p;
}
function ecRecord(n,id,now){
  const x={id,n},sN=ecSlot(now),f0=+n.founded||now,old=ecLedgerOf(n);
  EC_MEMO.delete(n);const v=ecCohorts(x,now),V=ecVitalOf(x,now),perDay=V.births*1000,base=V.base*1000;
  let L;
  if(!old){
    const s0=Math.max(sN-EC_N+1,ecSlot(f0)),P0=Math.max(0.1,popNow(n,now));
    L={s:s0,f:[],b:[],t:now,k:sN-s0,w:[]};
    for(let s=s0;s<=sN;s++){
      const c=ecC(v,s),t0=Math.max(s*EC_Y,f0),t1=Math.min((s+1)*EC_Y,now),days=Math.max(0,t1-t0)/DAY;
      L.f.push(Math.round(clamp(c,0,3)*1000));L.b.push(Math.round(base*c*ecPopAt(n,(t0+t1)/2,now)/P0*days*10)/10);
    }
  }else{
    L={s:old.s,f:old.f.slice(),b:old.b.slice(),t:old.t||now,k:old.k||0,w:[]};
    while(L.s+L.f.length-1<sN){L.f.push(1000);L.b.push(0);}
    const from=Math.max(L.t,f0);
    for(let s=ecSlot(from);s<=sN;s++){const a=Math.max(from,s*EC_Y),b=Math.min(now,(s+1)*EC_Y),j=s-L.s;if(b>a&&j>=0&&j<L.b.length)L.b[j]=Math.round((L.b[j]+perDay*(b-a)/DAY)*10)/10;}
    for(let s=Math.max(L.s,ecSlot(L.t));s<=sN;s++)L.f[s-L.s]=Math.round(clamp(ecC(v,s),0,3)*1000);
    if(L.f.length>EC_N){const drop=L.f.length-EC_N;L.f=L.f.slice(drop);L.b=L.b.slice(drop);L.s+=drop;L.k=Math.max(0,L.k-drop);}
    L.t=now;
  }
  L.w=v.wars.slice(-EC_WN).map(w=>{const e={a:w.a,b:w.on?0:w.b,nm:String(w.nm||'').slice(0,40)};if(w.id)e.id=w.id;return e;});
  n.bl=L;EC_MEMO.delete(n);
  return L;
}

/* ── the notches (idea 7) ── */
/* the wars grouped where their years touch: {a, b (slots), t0, t1, w (the wars), on, boom} */
function ecEvents(v){
  const ev=[];
  for(const w of v.wars){
    const a=ecSlot(w.a),b=ecSlot(Math.max(w.a,w.b-1));const e=ev.find(e=>a<=e.b+1&&b>=e.a-1);
    if(e){e.a=Math.min(e.a,a);e.b=Math.max(e.b,b);e.w.push(w);e.t0=Math.min(e.t0,w.a);e.t1=Math.max(e.t1,w.b);e.on=e.on||w.on;}
    else ev.push({a,b,w:[w],t0:w.a,t1:w.b,on:w.on});
  }
  for(const e of ev)e.boom=e.w.some(w=>!w.on&&w.b-w.a>=EC_BOOM_MIN);
  return ev;
}
function ecWho(e){
  const L=[...new Set(e.w.map(w=>w.lore||w.nm).filter(Boolean))];
  if(e.w.some(w=>w.lore))return list(L);
  return L.length?`the ${L.length>1?'wars':'war'} with ${list(L)}`:`a war`;
}
/* deepest dip (sign −1) or highest rise (+1) of C over the years s0..s1 born by now: {d, lo, hi} with lo..hi the years
   where it is at least half as deep */
/* the deepest (sign -1) or highest (+1) year between s0 and s1, and the years round it at least half as far off: of the
   whole cohort C (arr v.c, for a war or a boom), or of the parents' share P alone (v.p, for an echo, so a war that falls
   in the same years as an echo is not counted as the echo) */
function ecDev(v,s0,s1,sign,arr){
  const A=arr||v.c,q_=s=>ecAt(v,A,s)-1;let d=0,at=-1;s1=Math.min(s1,v.sN);
  for(let s=s0;s<=s1;s++){const q=q_(s);if(sign<0?q<d:q>d){d=q;at=s;}}
  if(at<0)return {d:0,lo:0,hi:-1};
  let lo=at,hi=at;while(lo-1>=s0&&q_(lo-1)*sign>=Math.abs(d)/2)lo--;while(hi+1<=s1&&q_(hi+1)*sign>=Math.abs(d)/2)hi++;
  return {d,lo,hi};
}
/* every notch on the pyramid: {k: war, boom, echo, echo2 or eboom; lo, hi (slots); d; e (the event)}, and the echoes still
   to come: {k, due: when it begins, deep: when it is deepest, d (the dip ahead, from the parents already born)} */
function ecNotches(x,now){
  const v=ecCohorts(x,now);if(!v)return {v:null,list:[],ahead:[]};
  const out=[],ahead=[];
  for(const e of ecEvents(v)){
    const war=ecDev(v,e.a,e.b,-1);if(war.d<=-0.03)out.push({k:'war',...war,e});
    const sb=ecSlot(e.t1);if(e.boom){const bm=ecDev(v,sb,sb+Math.ceil(EC_BOOM_Y),1);if(bm.d>=0.02)out.push({k:'boom',...bm,e});}
    for(const [k,g,sign,min] of [['echo',1,-1,-0.01],['echo2',2,-1,-0.01],['eboom',1,1,0.01]]){
      if(k==='eboom'&&!e.boom)continue;
      const a=(k==='eboom'?sb:e.a)+g*EC_PAR_LO,b=(k==='eboom'?sb+1:e.b)+g*EC_PAR_HI;
      if(a<=v.sN){const q=ecDev(v,a,b,sign,v.p);if(q.d*sign>=Math.abs(min))out.push({k,...q,e});}
      else if(k!=='echo2'||a<=v.sZ){
        let d=0;for(let s=a;s<=Math.min(b,v.sZ);s++){const q=ecAt(v,v.p,s)-1;if(sign<0?q<d:q>d)d=q;}
        if(d*sign>=Math.abs(min))ahead.push({k,due:a*EC_Y,deep:((k==='eboom'?sb:(e.a+e.b)/2)+g*EC_PAR_C)*EC_Y,d,e});
      }
    }
  }
  out.sort((p,q)=>q.hi-p.hi);ahead.sort((p,q)=>p.due-q.due);
  return {v,list:out,ahead};
}
function ecAges(v,o){const a0=v.sN-o.hi,a1=v.sN-o.lo;return a0===a1?`Age ${a0}`:`Ages ${a0}–${a1}`;}
function ecSay(v,o){
  const pc=Math.max(1,Math.round(Math.abs(o.d)*100)),who=ecWho(o.e),when=`${fmtDate(o.e.t0)}${o.e.on?' to now':' to '+fmtDate(o.e.t1)}`;
  if(o.k==='war')return `Born during ${who}, ${when}: ${pc}% fewer than in peace.`;
  if(o.k==='boom')return `The peace babies, born after ${who}: ${pc}% more.`;
  if(o.k==='echo')return `The children of the war generation, a generation after ${who}: ${pc}% fewer.`;
  if(o.k==='echo2')return `The grandchildren of the war generation, two generations after ${who}: ${pc}% fewer. An echo of the echo.`;
  return `The children of the peace babies, after ${who}: ${pc}% more.`;
}
function ecSayAhead(o){
  const pc=Math.max(1,Math.round(Math.abs(o.d)*100)),who=ecWho(o.e);
  const what=o.k==='echo'?`the echo of ${who}`:o.k==='echo2'?`the echo of the echo of ${who}`:`the echo boom after ${who}`;
  return `Coming: ${what}, from about ${fmtDate(o.due)}, deepest about ${fmtDate(o.deep)} (${o.k==='eboom'?'+':'−'}${pc}% births).`;
}

/* ── the age pyramid, year by year (ideas 1 and 7) ── */
/* the year group last chosen, so a redraw (a save, the clock) keeps it lit: {id: the nation, i: its number less one} */
let EC_PICK={id:null,i:-1};
/* the pyramid's people, year by year (ages 0 to 79): base, the expected shape (the census's sixteen bands, a year each,
   smoothed), and act, each year's cohort factor on it (none without cohorts v), scaled back to the same whole. The
   manpower pool reads its fighting ages from act (#803, game/parts/js/2026-12-20-ca-manpower.js) */
function ecShape(v,E){
  const groups=[[0,3,E.kids],[3,13,E.work],[13,16,E.old]],bands=[];
  for(const [a,b,share] of groups){const w=[];for(let j=a;j<b;j++)w.push(Math.exp(-((j-a)/(b-a))*(b-a>4?0.9:0.6)));const s=w.reduce((p,q)=>p+q,0);w.forEach((q,j)=>bands[a+j]=share*q/s);}
  let base=[];for(let a=0;a<80;a++)base.push(bands[Math.min(15,Math.floor(a/5))]/5);
  for(let k=0;k<2;k++)base=base.map((q,a)=>(base[Math.max(0,a-1)]+q+base[Math.min(79,a+1)])/3);
  const act0=base.map((q,a)=>v?q*ecC(v,v.sN-a):q),sb=base.reduce((p,q)=>p+q,0),sa=act0.reduce((p,q)=>p+q,0)||1;
  return {base,act:act0.map(q=>q*sb/sa)};
}
function ecPyramid(x,E,now){
  const N=ecNotches(x,now),v=N.v;if(!v)return popPyramid(E);
  const {base,act}=ecShape(v,E);
  const max=Math.max(...act,...base),W=360,R=3,T=8,H=T+80*R+20,half=W/2-40,y=a=>T+(79-a)*R;
  const bars=act.map((q,a)=>{const w=q/max*half,m=w*0.49,f=w*0.51;return `<rect class="pp-m" x="${(W/2-m).toFixed(1)}" y="${y(a)}" width="${m.toFixed(1)}" height="${R-0.4}"/><rect class="pp-f" x="${W/2}" y="${y(a)}" width="${f.toFixed(1)}" height="${R-0.4}"/>`;}).join('');
  const side=sg=>'M'+base.map((q,a)=>{const w=q/max*half*(sg<0?0.49:0.51),X=(W/2+sg*w).toFixed(1);return `${X},${y(a)+R} ${X},${y(a)}`;}).join(' L');
  const ticks=[0,10,20,30,40,50,60,70].map(a=>`<text class="sb-at" x="4" y="${y(a)+R}">${a}</text>`).join('');
  const L=N.list,pk=EC_PICK.id===(x.id||'')&&EC_PICK.i<L.length?EC_PICK.i:-1,bandsH=L.map((o,i)=>{const a0=v.sN-o.hi,a1=v.sN-o.lo,y0=y(a1),h=(a1-a0+1)*R;return `<rect class="ec-band${i===pk?' on':''}" data-ec-b="${i}" x="24" y="${y0}" width="${W-48}" height="${h}"/>`;}).join('');
  const placed=[],marks=L.map((o,i)=>{const a0=v.sN-o.hi,a1=v.sN-o.lo,ym=(y(a1)+y(a0)+R)/2;let X=W-6;while(placed.some(p=>p.x===X&&Math.abs(p.y-ym)<11))X-=12;placed.push({x:X,y:ym});return `<text class="ec-mk k-${o.k}" x="${X}" y="${(ym+3.5).toFixed(1)}" text-anchor="end">${i+1}</text>`;}).join('');
  const hits=L.map((o,i)=>{const a0=v.sN-o.hi,a1=v.sN-o.lo,y0=y(a1),h=Math.max(6,(a1-a0+1)*R);return `<rect class="ec-hit" data-ec-i="${i}" x="24" y="${(y0-(h>(a1-a0+1)*R?(h-(a1-a0+1)*R)/2:0)).toFixed(1)}" width="${W-30}" height="${h}"><title>${esc(ecAges(v,o)+': '+ecSay(v,o))}</title></rect>`;}).join('');
  const label=`Age pyramid, year by year: ${Math.round(E.kids)}% children, ${Math.round(E.work)}% of working age, ${Math.round(E.old)}% retired${L.length?`; ${L.length} ${L.length===1?'year group stands':'year groups stand'} out, listed below`:''}`;
  const svg=`<svg class="ec-pyr" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${bandsH}${bars}<path class="ec-base" d="${side(-1)}"/><path class="ec-base" d="${side(1)}"/>${ticks}${marks}${hits}<text class="sb-at" x="${W/2-6}" y="${H-3}" text-anchor="end">Men</text><text class="sb-at" x="${W/2+6}" y="${H-3}">Women</text></svg>`;
  const items=L.map((o,i)=>`<li><button type="button" class="ec-note k-${o.k}${i===pk?' on':''}" data-ec-i="${i}" data-k="${o.k}" aria-pressed="${i===pk}"><span class="ec-n">${i+1}</span><span><b>${esc(ecAges(v,o))}</b> ${esc(ecSay(v,o))}</span></button></li>`).join('');
  const due=N.ahead.slice(0,3).map(o=>`<p class="ec-due">${esc(ecSayAhead(o))}</p>`).join('');
  const cap=pk>=0?ecAges(v,L[pk])+' '+ecSay(v,L[pk]):L.length?'Tap a numbered year group to read about it.':(v.wars.length?'No year group stands out yet: the wars so far were short, or too recent to have grown up.':'No war has marked this nation’s people yet.');
  return `<div class="ec-pyr-box" data-id="${esc(x.id||'')}">${svg}<p class="ec-cap" aria-live="polite">${esc(cap)}</p>${items?`<ol class="ec-notes">${items}</ol>`:''}${due}
    <p class="hint">Bars are each year’s people; the dashed line is the shape of a nation that never fought. A war thins the births of its years, and a generation later its children have fewer children of their own: the echo.</p></div>`;
}
/* choosing a year group: the caption, the band, and the Demographer honours */
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-ec-i]');if(!el)return;const box=el.closest('.ec-pyr-box');if(!box)return;
  const i=+el.dataset.ecI;ecPick(box,i);
});
function ecPick(box,i){
  EC_PICK={id:box.dataset.id||'',i};
  box.querySelectorAll('.ec-note').forEach(b=>{const on=+b.dataset.ecI===i;b.setAttribute('aria-pressed',on?'true':'false');b.classList.toggle('on',on);});
  box.querySelectorAll('.ec-band').forEach(r=>r.classList.toggle('on',+r.dataset.ecB===i));
  const btn=box.querySelector(`.ec-note[data-ec-i="${i}"]`),cap=box.querySelector('.ec-cap');if(cap&&btn)cap.textContent=btn.textContent.replace(/^\d+/,'').trim();
  const k=btn&&btn.dataset.k;if(k==='echo'||k==='echo2')ecSpot(box.dataset.id,k);
}
const EC_HON={o:['Demographer','bronze'],x:['Reading the Generations','silver'],e:['Grandchildren of the War','gold']};
function ecSpot(id,k){
  if(!S.nation||OBS||S.mode==='readonly'||!S.nation.name)return;
  const me=myId(),d=S.nation.dmg||{},want=[id===me?'o':'x'].concat(k==='echo2'?['e']:[]),fresh=want.filter(w=>!d[w]);if(!fresh.length)return;
  const n=clone(S.nation),now=Date.now();n.dmg={...(n.dmg||{})};for(const w of fresh)n.dmg[w]=now;commit(n);
  toast(`You spotted ${k==='echo2'?'an echo of an echo':'the echo of a war'}. ${fresh.map(w=>`Honour earned: ${EC_HON[w][0]} (${EC_HON[w][1]})`).join('. ')}.`);
}

/* ── births each year, with the wars and the echo due (idea 8) ── */
function ecSeries(x,now){
  const v=ecCohorts(x,now),n=x.n,L=ecLedgerOf(n),V=ecVitalOf(x,now),base=V.base,P0=Math.max(0.1,popNow(n,now)),f0=n.npc?0:+n.founded||0,out=[];
  for(let s=v.sN-39;s<=v.sN+EC_AHEAD;s++){
    const t0=s*EC_Y,t1=t0+EC_Y;let val=null,kind='m';
    if(s>v.sN)kind='f',val=base*ecAt(v,v.p,s);
    else if(t1<=f0)continue;
    else if(L&&s>=L.s&&s<L.s+L.b.length){const j=s-L.s,a=Math.max(t0,f0),b=s===v.sN?Math.min(now,L.t||now):t1,days=(b-a)/DAY;if(days>0.05){val=L.b[j]/1000/days;kind=j<L.k?'e':'l';}}
    if(val==null&&s<=v.sN){val=base*ecC(v,s)*ecPopAt(n,(t0+t1)/2,now)/P0;kind='m';}
    out.push({s,t:t0,v:val,k:kind});
  }
  return {v,out};
}
function ecBirthsChart(x,now){
  const {v,out}=ecSeries(x,now);if(!out.length)return '<p class="hint">Not enough history yet.</p>';
  const W=640,H=210,P={l:54,r:10,t:18,b:22},s0=v.sN-39,s1=v.sN+EC_AHEAD,X=t=>P.l+(t/EC_Y-s0)/(s1+1-s0)*(W-P.l-P.r),bw=(W-P.l-P.r)/(s1+1-s0);
  const max=Math.max(...out.map(q=>q.v||0))*1.12||1,Y=val=>P.t+(1-val/max)*(H-P.t-P.b),x0=s0*EC_Y,x1=(s1+1)*EC_Y,clip=t=>Math.max(x0,Math.min(x1,t));
  const wars=v.wars.filter(w=>w.b>x0&&w.a<x1).map(w=>`<rect class="ec-war" x="${X(clip(w.a)).toFixed(1)}" y="${P.t}" width="${Math.max(1.5,X(clip(w.b))-X(clip(w.a))).toFixed(1)}" height="${H-P.t-P.b}"><title>${esc((w.lore||('War with '+(w.nm||'another nation')))+': '+fmtDate(w.a)+(w.on?' to now':' to '+fmtDate(w.b)))}</title></rect>`).join('');
  const echoes=[];for(const e of ecEvents(v))for(const g of [1,2]){const a=(e.a+g*EC_PAR_LO)*EC_Y,b=(e.b+g*EC_PAR_HI+1)*EC_Y;if(b<=x0||a>=x1)continue;const xa=X(clip(a)),xb=X(clip(b));
    echoes.push(`<rect class="ec-echo" x="${xa.toFixed(1)}" y="${P.t}" width="${(xb-xa).toFixed(1)}" height="${H-P.t-P.b}"><title>${esc(`${g===1?'Echo':'Echo of the echo'} of ${ecWho(e)}: ${fmtDate(a)} to ${fmtDate(b)}`)}</title></rect><text class="ec-lab" x="${(xa+3).toFixed(1)}" y="${P.t-5}">${g===1?'echo':'2nd echo'}</text>`);}
  const bars=out.filter(q=>q.k!=='f').map(q=>`<rect class="ec-bar${q.k==='e'||q.k==='m'?' est':''}" x="${(X(q.t)+0.6).toFixed(1)}" y="${Y(q.v).toFixed(1)}" width="${Math.max(1,bw-1.2).toFixed(1)}" height="${(H-P.b-Y(q.v)).toFixed(1)}"><title>${esc(fmtDate(q.t)+': '+fmtPeople(q.v)+' births a day'+(q.k==='l'?'':' (estimated)'))}</title></rect>`).join('');
  const fc=out.filter(q=>q.k==='f'),line=fc.length?`<path class="sb-l2" d="${fc.map((q,i)=>(i?'L':'M')+(X(q.t)+bw/2).toFixed(1)+','+Y(q.v).toFixed(1)).join('')}"/>`:'';
  const xn=X(now),lab=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  const axis=`<line class="sb-g" x1="${P.l}" x2="${W-P.r}" y1="${H-P.b}" y2="${H-P.b}"/><text class="sb-at" x="${P.l-6}" y="${P.t+4}" text-anchor="end">${esc(fmtPeople(max/1.12).replace(' thousand','k').replace(' million','m'))}</text><text class="sb-at" x="${P.l-6}" y="${H-P.b}" text-anchor="end">0</text>
    <text class="sb-at" x="${P.l}" y="${H-5}">${esc(lab(x0))}</text><text class="sb-at" x="${xn.toFixed(1)}" y="${H-5}" text-anchor="middle">today</text><text class="sb-at" x="${W-P.r}" y="${H-5}" text-anchor="end">${esc(lab(x1))}</text>`;
  const N=ecNotches(x,now),big=N.list.filter(o=>o.k==='war').sort((a,b)=>a.d-b.d)[0],next=N.ahead[0];
  const say=[big?`Births fell ${Math.round(-big.d*100)}% during ${ecWho(big.e)}.`:'',next?ecSayAhead(next):''].filter(Boolean).join(' ');
  return `<svg class="sb-chart ec-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc('Births a day, each game year, from '+lab(x0)+' to '+lab(x1)+(say?'. '+say:''))}">${wars}${echoes.join('')}${bars}${line}<line class="ec-now" x1="${xn.toFixed(1)}" x2="${xn.toFixed(1)}" y1="${P.t}" y2="${H-P.b}"/>${axis}</svg>
    <p class="sb-legend"><span class="ec-k ec-k-bar">Births a day</span><span class="ec-k ec-k-fc">Ahead, at today’s size</span><span class="ec-k ec-k-war">At war</span><span class="ec-k ec-k-echo">Echo due</span></p>
    ${say?`<p class="hint">${esc(say)}</p>`:''}<p class="hint">One bar for each game year (two days). A generation is about ${EC_PAR_C} game years, so a war’s echo comes ${EC_PAR_LO*2}–${EC_PAR_HI*2} days after it. Paler bars are estimated from the nation’s history before its births were counted.</p>`;
}

/* ── the war report: births lost and the echo due (idea 9) ── */
let EC_RX=null;
wr3WarsSection=(f=>function(x){EC_RX=x;try{return f.apply(this,arguments);}finally{EC_RX=null;}})(wr3WarsSection);
function ecReportRows(r,x,now){
  if(!r||!(r.t1>r.t0))return '';
  let lost=Number.isFinite(+r.bl)&&+r.bl>0?+r.bl:0;
  if(!lost&&x&&x.n){try{lost=ecVitalOf(x,now).base*(r.t1-r.t0)/DAY*EC_CUT;}catch(e){}}
  const a=r.t0+EC_PAR_LO*EC_Y,deep=(r.t0+r.t1)/2+EC_PAR_C*EC_Y,b=r.t1+EC_PAR_HI*EC_Y;
  const echo=now<a?`due from about ${fmtDate(a)}, deepest about ${fmtDate(deep)}`:now<b?`under way, deepest about ${fmtDate(deep)}`:`came ${fmtDate(a)} to ${fmtDate(b)}`;
  return `<div><dt>Births lost</dt><dd>${lost>0?'about '+esc(fmtPeople(lost)):'none counted'}</dd></div><div><dt>Echo</dt><dd>${esc(cap1(echo))}</dd></div>`;
}
wr3ReportHTML=(f=>function(r){const h=f.apply(this,arguments);try{const e=ecReportRows(r,EC_RX,Date.now());if(e&&h.includes('</dl></li>'))return h.replace('</dl></li>',e+'</dl></li>');}catch(err){}return h;})(wr3ReportHTML);
/* the births a war cost, kept in its report as it closes (the report's bl) */
wr3Close=(f=>function(n){const r=f.apply(this,arguments);try{if(r&&n&&!n.npc&&r.t1>r.t0){const V=ecVitalOf({id:myId(),n},Date.now());r.bl=Math.round(V.base*(r.t1-r.t0)/DAY*EC_CUT*1e4)/1e4;}}catch(e){}return r;})(wr3Close);

/* ── the peace boom speeds growth (idea 5) ── */
growthSnap=(f=>function(n){f.apply(this,arguments);try{if(n&&!n.npc&&n.pr>0){const bm=ecBoomNow(n,myId(),Date.now());if(bm>0)n.pr=Math.round(Math.min(RATE_TOP,n.pr*(1+bm))*1e5)/1e5;}}catch(e){}})(growthSnap);

/* ── the hollow classes (idea 14) ── */
/* the call-up years (ages EC_CALL) against an even history */
function ecCallUp(x,now){const v=ecCohorts(x,now);if(!v)return 1;let s=0,k=0;for(let a=EC_CALL[0];a<=EC_CALL[1];a++){s+=ecC(v,v.sN-a);k++;}return s/k;}
/* a record with no war in it anywhere (most of them) has no hollow class to look for */
function ecHasWars(n){const L=ecLedgerOf(n);return !!n&&((L&&L.f.some(v=>v!==1000))||(Array.isArray(n.wrp)&&n.wrp.length>0)||(Array.isArray(n.wh)&&n.wh.length>0)||(!!n.wst&&Object.keys(n.wst).length>0));}
function ecIdOf(n){return S.nation&&n&&!n.npc&&(n===S.nation||n.name===S.nation.name)?myId():(n&&n.id)||'';}
function ecArmy(n){
  try{if(!n||n.npc||!n.s||!ecHasWars(n))return 1;const H=ecCallUp({id:ecIdOf(n),n},Date.now());if(!(H<1))return 1;
    const p=pol(n);return Math.max(p.conscription?EC_HOLLOW_MIN:EC_HOLLOW_PRO,1-(p.conscription?0.25:0.1)*(1-H));}catch(e){return 1;}
}
function ecConscripts(n){try{return n&&!n.npc&&ecHasWars(n)?Math.min(1,ecCallUp({id:ecIdOf(n),n},Date.now())):1;}catch(e){return 1;}}
armyMult=(f=>function(n){return f.apply(this,arguments)*ecArmy(n);})(armyMult);

/* ── six edicts the ledger sets off (idea 18) ── */
const EC_ISSUES=[
{id:'ec-boom-babies',c:'welfare',t:'The Boom Babies',q:'The soldiers are home from the war with {NB}, and the maternity wards of {CAP} are full. Midwives deliver babies in the corridors, the hospital laundry has run out of small blankets, and the registry office now opens on Sundays. The Census Office calls it a peace boom. It expects to see it in {N}’s classrooms in six years, and in its maternity wards again in a generation.',o:[
 {t:'“Build the maternity wing now and the schools after it,” says Minister of Health and Education {HEA}. “These children will need a bed, then a desk, then a job. Let us be ready for all three.”',e:{health:3,edu:2,tax:2,b:{health:3}},fx:'a new maternity wing is going up beside {CAP} General, and the foundations of a primary school are already marked out next door'},
 {t:'“Pay a bonus for every peace baby,” says Finance Minister {FIN}. “A grateful nation, a small cheque and a commemorative rattle.”',e:{happy:3,equal:1,tax:3,p:{babyBonus:1}},fx:'every baby born since the war receives a commemorative rattle and a cheque, and the rattle is the more popular of the two'},
 {t:'“Babies were being born long before there was a ministry,” says Interior Minister {INT}. “Open a few more corridors and let nature take its course.”',e:{econ:2,health:-2,happy:-1},fx:'babies in {CAP} are still born in the corridors, now with better signposting'}]},
{id:'ec-missing-men',c:'society',t:'The Missing Men',q:'The war with {NB} took far more young men than young women. At the dance halls of {CAP} the women now outnumber the men three to two, the matchmakers’ guild has raised its fees, and a factory in the north has advertised for “a foreman, a welder and, if at all possible, a husband.” The Census Office says the gap will follow this generation all its life.',o:[
 {t:'“Then the jobs the men left go to the women who are already doing them,” says Interior Minister {INT}. “Equal pay and equal titles, starting with that factory in the north.”',e:{equal:4,econ:2,civil:2,cons:-3},fx:'women hold the jobs the war left empty, on equal pay, and the factory in the north has a forewoman'},
 {t:'“A pension for every widow, and a free place at the war college for every orphan,” says Defence Minister {DEF}. “It is the least we owe them.”',e:{equal:2,happy:2,mil:1,tax:3,b:{welfare:3}},fx:'war widows draw a state pension, and the orphans of the war study free at the war college'},
 {t:'“Open the borders to young men from abroad,” says the matchmaker Ludmila Fairweather-Okafor. “Carpenters, poets, anyone who can dance a waltz without counting out loud.”',e:{culture:2,econ:2,cons:-2,p:{openBorders:1}},fx:'young men from abroad arrive in {CAP} with work permits and dancing shoes'}]},
{id:'ec-classrooms',c:'welfare',t:'The Empty Classrooms',q:'The children born during the war with {NB} have started school, and there are not many of them. In {CAP} whole classrooms stand empty. One village school has two pupils, a teacher, a caretaker and a hamster, and the hamster is the only one who has never missed a day. The Ministry wants to know what to do with all the space.',o:[
 {t:'“Merge the small schools and spend the savings on the big ones,” says Finance Minister {FIN}. “A bus costs less than a building.”',e:{econ:2,tax:-2,edu:-1,happy:-1},fx:'the small village schools have closed, and a fleet of yellow buses carries the war generation to bigger ones'},
 {t:'“Keep every school open and halve the classes,” says Minister of Health and Education {HEA}. “A child in a class of twelve learns twice as much. This generation is small, so let it be well taught.”',e:{edu:4,tax:2,b:{edu:3}},fx:'the war generation is taught in classes of twelve, and the hamster has been promoted to class pet'},
 {t:'“Fill the empty classrooms with grown-ups,” says Culture Minister {CUL}. “Free evening classes in anything from carpentry to Latin.”',e:{edu:2,culture:3,happy:1},fx:'the empty classrooms of {CAP} hold free evening classes for adults, and the Latin course has a waiting list'}]},
{id:'ec-warning',c:'gov',t:'The Demographer’s Warning',q:'Dr. Eudora Blackwood-Mensah of the Census Office has brought the cabinet a chart with a dent in it. The children born during the war with {NB} are nearly grown up. Because there are fewer of them, there will soon be fewer babies too: an echo of the war, a generation after it. “It has happened everywhere there has ever been a war,” she says. “The only question is what you do about it.”',o:[
 {t:'“Help young families before the dent arrives,” says Minister of Health and Education {HEA}. “Cheap nurseries, longer parental leave and a bonus for every newborn.”',e:{happy:2,equal:2,tax:3,p:{babyBonus:1},b:{welfare:2}},fx:'young families in {N} get cheap nurseries and longer parental leave, and the Census Office has pinned the chart to the wall'},
 {t:'“Invite young workers from abroad to fill the gap,” says Finance Minister {FIN}. “People are the one thing you cannot build in a factory.”',e:{econ:3,culture:1,cons:-2},fx:'the Census Office’s chart now appears on a recruiting poster for young workers from abroad'},
 {t:'“A chart is not a crisis,” says Interior Minister {INT}. “Thank the doctor, file the chart and see what happens.”',e:{econ:1,sci:-1,weird:1},fx:'the chart with the dent in it has been filed under “later”, which the Census Office points out is exactly where the dent is'}]},
{id:'ec-hollow',c:'world',t:'The Hollow Class',q:'This year’s call-up papers have gone out to the young {D} citizens born during the war with {NB}, and the army has noticed that there are not many of them. Barracks built for a full intake stand half empty. The generals call it a hollow class, the old name for a call-up year that a war has thinned.',o:[
 {t:'“Call them up a year younger,” says Defence Minister {DEF}. “Seventeen is old enough to march.”',e:{mil:3,civil:-3,happy:-2,edu:-1,p:{conscription:1}},fx:'the call-up age is now seventeen, and the barracks are full of young people who still ask permission to leave the table'},
 {t:'“Hire the soldiers we cannot raise,” says Finance Minister {FIN}. “Contractors arrive trained, and they never ask for leave at harvest time.”',e:{mil:2,tax:3,civil:-1,p:{mercenaries:1}},fx:'private soldiers fill the empty bunks in {D} barracks, and the canteen has added three new cuisines'},
 {t:'“A smaller class, better trained,” says General Teodora Ashgrove. “Give every recruit twice the drill and the best kit we have.”',e:{mil:1,sci:1,tax:2,p:{militaryAcademy:1}},fx:'the hollow class trains in small squads with the best kit in the army, and the instructors know every recruit by name'}]},
{id:'ec-echo-boom',c:'society',t:'Echo Boom',q:'The peace babies born after the war with {NB} have grown up, and now they are having babies of their own. The maternity wards of {CAP} are as full as they were a generation ago, the same midwives are back in the same corridors, and one of them says she has now delivered a mother and her daughter. The Census Office calls it an echo boom.',o:[
 {t:'“This time we are ready,” says Minister of Health and Education {HEA}. “Open the maternity wing we built last time, and dust off the cots.”',e:{health:3,happy:2,tax:1,b:{health:2}},fx:'the maternity wing built for the peace babies is busy again, delivering their children'},
 {t:'“Every grandparent of the boom gets a week off work,” says Culture Minister {CUL}. “Two generations of peace deserve a holiday.”',e:{happy:4,culture:2,econ:-2},fx:'the grandparents of the echo boom have a week off work, and the parks of {CAP} are full of prams pushed by proud veterans'},
 {t:'“Twice the babies means twice the taxpayers, eventually,” says Finance Minister {FIN}. “Put a little aside for each child now and collect in twenty years.”',e:{econ:2,wealth:2,tax:1},fx:'every child of the echo boom has a small savings account, opened by the state and to be closed, it hopes, at a profit'}]},
];
/* the edict due now, if any: {id, key, nb, nbn}. Each war sends each edict once (n.ech.k), and EC_GAP apart. */
function ecDue(n,id,now){
  if(ecQuiet()||!n||n.npc||!n.name)return null;
  const E=n.ech||{k:[],t:0};if(now-(+E.t||0)<EC_GAP)return null;
  const v=ecCohorts({id,n},now);if(!v)return null;
  const sent=new Set(E.k||[]),busy=new Set([...(n.inbox||[]),...(n.chain||[])].map(e=>e&&e.id)),Y=EC_Y,P=Math.max(0.1,popNow(n,now));
  for(const e of ecEvents(v).reverse()){
    const key=Math.round(e.t0/60000).toString(36),last=e.w[e.w.length-1],mid=(e.t0+e.t1)/2,done=!e.on,len=e.t1-e.t0;
    let cMin=1;for(let s=e.a;s<=e.b;s++)cMin=Math.min(cMin,ecC(v,s));
    const lost=(Array.isArray(n.wrp)?n.wrp:[]).filter(r=>r&&e.w.some(w=>w.id&&w.id===r.id&&Math.abs(w.a-r.t0)<DAY)).reduce((a,r)=>a+(+r.p||0),0);
    let ahead=0;for(let s=e.a+EC_PAR_LO;s<=e.b+EC_PAR_HI;s++)ahead=Math.min(ahead,ecAt(v,v.p,s)-1);
    const C=[
      ['ec-boom-babies',done&&e.boom&&now>=e.t1+3*3600e3&&now<e.t1+2*DAY],
      ['ec-missing-men',done&&(len>=3*DAY||(len>=DAY&&lost>=0.01*P))&&now>=e.t1+DAY&&now<e.t1+4*DAY],
      ['ec-classrooms',cMin<=0.92&&now>=mid+EC_SCHOOL*Y&&now<mid+(EC_SCHOOL+4)*Y],
      ['ec-warning',ahead<=-0.02&&now>=mid+(EC_PAR_LO-6)*Y&&now<mid+EC_CALL[0]*Y],
      ['ec-hollow',cMin<=0.92&&now>=mid+EC_CALL[0]*Y&&now<mid+(EC_CALL[0]+3)*Y],
      ['ec-echo-boom',done&&e.boom&&now>=e.t1+(EC_PAR_C-3)*Y&&now<e.t1+(EC_PAR_C+3)*Y],
    ];
    for(const [eid,ok] of C){if(!ok||busy.has(eid)||sent.has(eid+':'+key)||!ISSUE_BY_ID[eid])continue;return {id:eid,key,nb:last.id||'',nbn:String(last.nm||'').slice(0,40)};}
  }
  return null;
}
/* the ledger and the edicts, at every save of the player's own nation */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name||OBS)return [];
  try{ecRecord(n,myId(),now);}catch(e){console.warn('echo ledger',e);}
  try{const due=ecDue(n,myId(),now);if(due){const c={id:due.id,at:now};if(due.nb){c.nb=due.nb;c.nbn=due.nbn;}n.chain=(Array.isArray(n.chain)?n.chain:[]).concat(c).slice(-12);
    const E=n.ech||{k:[],t:0};n.ech={k:(E.k||[]).concat(due.id+':'+due.key).slice(-30),t:now};}}catch(e){console.warn('echo edicts',e);}
  return [];
});

/* ── the Demographer honours (idea 22) ── */
function ecDmg(n,k){return n&&n.dmg&&+n.dmg[k]>0?1:0;}
achDef('soc','soc-demog','b','Demographer','Spot the echo of a war on your own age pyramid (Statistics › Population).',1,x=>ecDmg(x&&x.n,'o'),{fm:'bool'});
achDef('soc','soc-demog-far','s','Reading the Generations','Spot the echo of a war on another nation’s age pyramid.',1,x=>ecDmg(x&&x.n,'x'),{fm:'bool'});
achDef('soc','soc-demog-two','g','Grandchildren of the War','Spot an echo of an echo: the second dip, two generations after a war.',1,x=>ecDmg(x&&x.n,'e'),{fm:'bool'});

/* ── Admin portal › Statistics › Births (idea 24): functions/stats-births.js counts it ── */
ST_TABS.splice(ST_TABS.findIndex(t=>t[0]==='regions'),0,['births','Births']);
ST_GLOSSARY.births='world.bt and regions.*.bt: the Births tab (functions/stats-births.js), from every nation’s births ledger (n.bl). y = the game year in ms (2 days), s0 = the first year (slot × y = its start), b = births in thousands, f = the mean cohort factor per mille (1000 = a year untouched by war), n = nations counted, est = of them estimated from war history, war = nations at war that year.';
function stBirthsEchoes(B){
  /* where the echo of the years at war falls: each year's share of nations at war, a generation on (EC_W) */
  const out=Array(B.b.length+EC_AHEAD).fill(0);
  B.war.forEach((w,i)=>{const sh=B.n[i]?w/B.n[i]:0;if(!sh)return;for(const [g,q] of EC_W){const j=i+g;if(j<out.length)out[j]+=sh*q;}});
  return out;
}
function stBirths(d){
  const B=d.bt;if(!B||!Array.isArray(B.b))return '<p class="hint">Count again to see the births.</p>';
  const L=B.b.length,lab=i=>new Date((B.s0+i)*B.y).toLocaleDateString('en-GB',{day:'numeric',month:'short'}),last=L-2>=0?L-2:0;
  const echo=stBirthsEchoes(B),em=Math.max(0.0001,...echo);
  const W=720,H=230,P={l:46,r:10,t:16,b:22},N=L+EC_AHEAD,X=i=>P.l+i/N*(W-P.l-P.r),bw=(W-P.l-P.r)/N;
  const fv=B.f.map((f,i)=>B.n[i]?f/1000:null),lo=Math.min(0.9,...fv.filter(v=>v!=null)),hi=Math.max(1.05,...fv.filter(v=>v!=null)),Y=v=>P.t+(1-(v-lo)/(hi-lo))*(H-P.t-P.b);
  const war=B.war.map((w,i)=>w&&B.n[i]?`<rect class="ec-war" x="${X(i).toFixed(1)}" y="${P.t}" width="${bw.toFixed(1)}" height="${H-P.t-P.b}" style="opacity:${(0.06+0.5*w/B.n[i]).toFixed(2)}"><title>${esc(`${lab(i)}: ${w} of ${B.n[i]} nations at war`)}</title></rect>`:'').join('');
  const ech=echo.map((q,i)=>q>em*0.15?`<rect class="ec-echo" x="${X(i).toFixed(1)}" y="${(H-P.b-8).toFixed(1)}" width="${bw.toFixed(1)}" height="8" style="fill-opacity:${(0.1+0.6*q/em).toFixed(2)};stroke:none"><title>${esc(`${i<L?lab(i):'Ahead'}: where the echo of the years at war falls`)}</title></rect>`:'').join('');
  const pts=fv.map((v,i)=>v==null?null:`${(X(i)+bw/2).toFixed(1)},${Y(v).toFixed(1)}`).filter(Boolean);
  const chart=`<figure class="adst-fig"><h3>Births against a year of peace</h3><p class="hint">The mean cohort factor of the nations counted (1 = a year no war touched), each game year (two days). Red: nations at war that year. The dashes under it: where the echo of those years falls, about ${EC_PAR_C} game years (${EC_PAR_C*2} days) later.</p>
    <svg class="sb-chart ec-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`Mean cohort factor from ${lab(0)} to ${lab(L-1)}, with the years at war and where their echo falls`)}">${war}${ech}<line class="sb-g" x1="${P.l}" x2="${W-P.r}" y1="${Y(1).toFixed(1)}" y2="${Y(1).toFixed(1)}"/><text class="sb-at" x="${P.l-6}" y="${(Y(1)+3).toFixed(1)}" text-anchor="end">1.00</text><text class="sb-at" x="${P.l-6}" y="${(Y(lo)+3).toFixed(1)}" text-anchor="end">${lo.toFixed(2)}</text>
    ${pts.length>1?`<path class="sb-l1" d="M${pts.join('L')}"/>`:''}<line class="ec-now" x1="${X(L).toFixed(1)}" x2="${X(L).toFixed(1)}" y1="${P.t}" y2="${H-P.b}"/><text class="sb-at" x="${P.l}" y="${H-5}">${esc(lab(0))}</text><text class="sb-at" x="${X(L).toFixed(1)}" y="${H-5}" text-anchor="middle">today</text></svg></figure>`;
  const rows=B.b.map((v,i)=>[lab(i),Math.round(v/((B.y/864e5)))]);
  return `<div class="adm-kpis"><div class="adm-kpi"><b>${stN(B.nations)}</b><span>nations with a births ledger</span></div><div class="adm-kpi"><b>${esc(fmtPeople((B.b[last]||0)/1000/(B.y/864e5)))}</b><span>births a day, last full game year</span></div><div class="adm-kpi"><b>${stN(B.war[L-1]||0)}</b><span>nations at war this game year</span></div></div>
    ${stSec('Births and the echo of war','Every nation’s births ledger, added up. A war thins the births of its years; a generation later the children of that thin year have fewer children of their own. Years before a nation’s ledger began are estimated from its war history.',`<div class="adst-grid">${chart}${stCols('Births a day, each game year','In thousands, every nation counted that year (more nations, more births); the game year under way is left out until it ends.',rows.slice(0,-1),'thousand births a day')}</div>
      <p><button type="button" class="btn" data-act="st-births-csv">Download as CSV</button></p>
      <details class="adst-tbl"><summary>Show as a table</summary><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Game year from</th><th class="num">Births (thousands)</th><th class="num">Cohort factor</th><th class="num">Nations</th><th class="num">Estimated</th><th class="num">At war</th></tr></thead><tbody>${B.b.map((v,i)=>`<tr><td>${esc(lab(i))}</td><td class="num">${stN(v)}</td><td class="num">${B.n[i]?(B.f[i]/1000).toFixed(3):'–'}</td><td class="num">${stN(B.n[i])}</td><td class="num">${stN(B.est[i])}</td><td class="num">${stN(B.war[i])}</td></tr>`).reverse().join('')}</tbody></table></div></details>`)}`;
}
function stBirthsCsv(){
  const d=ADMST.d[ADMST.reg],B=d&&d.bt;if(!B)return;
  const rows=[['game_year_start_utc','births_thousands','mean_cohort_factor','nations_counted','nations_estimated','nations_at_war']];
  B.b.forEach((v,i)=>rows.push([new Date((B.s0+i)*B.y).toISOString(),v,B.n[i]?(B.f[i]/1000).toFixed(3):'',B.n[i],B.est[i],B.war[i]]));
  const url=URL.createObjectURL(new Blob([rows.map(r=>r.join(',')).join('\n')+'\n'],{type:'text/csv'})),a=document.createElement('a');
  a.href=url;a.download=`edictum-births-${ADMST.reg||'world'}-${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
document.addEventListener('click',e=>{const el=e.target&&e.target.closest&&e.target.closest('[data-act="st-births-csv"]');if(el&&S.isOwner)stBirthsCsv();});

if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.echo={ecCohorts,ecNotches,ecRecord,ecDue,ecLore,ecArmy,ecVitalOf,ecBirthsChart,ecPyramid,ecSeries,EC_ISSUES,EC_W,stBirths};}catch(e){}


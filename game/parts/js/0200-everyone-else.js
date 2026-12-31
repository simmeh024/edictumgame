/* ───────── everyone else ───────── */
/* each viewer's next save quietly ends its own ties with a sleeper */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name||S.mode==='local')return [];
  const out=[],me=myId();
  for(const {id,n:d} of dormList()){
    const nm=d.name||'a former nation';
    if(n.wars&&n.wars[id]){const w=n.wars[id];if(dormWarLive(n,d,id,me))out.push(`The war with ${nm} has ended quietly. ${nm} has fallen silent, and there is nobody left to fight.`);
      if(w&&w.t&&!(n.wh||[]).some(h=>h.w===id&&h.a===w.t))n.wh=(n.wh||[]).concat({w:id,a:w.t,b:(n.peace&&n.peace[id]>w.t)?n.peace[id]:Math.min(now,dozeAt(d))}).slice(-40);delete n.wars[id];}
    if(n.peace&&n.peace[id])delete n.peace[id];
    if(Array.isArray(n.deals)&&n.deals.some(x=>x.w===id)){n.deals=n.deals.filter(x=>x.w!==id);out.push(`Your trade deal with ${nm} has lapsed. Nobody there is signing anything.`);}
    if(n.allyOf===id){n.allyOf='';out.push(`${nm}, which led your alliance, has fallen silent, and the alliance has gone quiet with it.`);}
    if(n.alli&&Array.isArray(n.alli.inv))n.alli.inv=n.alli.inv.filter(e=>e.id!==id);
  }
  return out;
});
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc)return [];
  const out=[],me=myId(),since=Math.max(now-14*DAY,n.founded||0,n.mvAt||0);
  for(const {id,n:d} of dormList()){
    const t=dozeAt(d);if(t<since||t>now)continue;
    const war=dormWarLive(n,d,id,me),ally=n.allyOf===id||d.allyOf===me,deal=(n.deals||[]).some(x=>x.w===id)||(d.deals||[]).some(x=>x.w===me);
    out.push({t,k:war?'peace':'dorm',kl:'Land office',go:war?'map':'region',txt:`${d.name} has fallen silent after ${Math.max(1,Math.floor((t-dormLast(d))/DAY))} days without a word, and its land lies open.${war?' Your war with it ends quietly: there is nobody left to fight.':ally?' Your alliance with it goes quiet too.':deal?' Your trade deal with it lapses.':''}`});
  }
  return out;
});
function dormLink(id,n){return `<button class="linkish" data-act="visit" data-id="${esc(id)}">${esc(n.name)}</button>`;}
HAP_SOURCES.push((x,now)=>{
  const out=[];
  for(const l of x.n.log||[])if(l.k==='wake'&&l.t<=now)out.push({t:l.t,txt:`${nationLink(x.id,x.n.name,x.me)} has woken after ${esc(l.a)} days of silence.`});
  if(x.me)for(const {id,n} of dormList()){const t=dozeAt(n);if(t<=now)out.push({t,txt:`${dormLink(id,n)} has fallen silent, and its land lies open.`});}
  return out;
});
function dormNote(){const k=dormList().length;return k?(k===1?' One more lies dormant, its land open to all comers.':` ${k} more lie dormant, their land open to all comers.`):'';}
/* letters to and from a sleeper stay readable, and can still be sent: they wait for it to wake */
dmThreads=(f=>function(now){
  const th=f.apply(this,arguments),me=myId();
  for(const {id,n} of dormList()){let got=0;const seen=new Set();
    const put=(t,x)=>{if(seen.has(t))return;seen.add(t);let a=th.get(id);if(!a)th.set(id,a=[]);a.push({from:id,t,x,mine:false});got=1;};
    for(const m of Array.isArray(n.dm)?n.dm:[])if(m&&m.w===me&&!m.i&&typeof m.x==='string')put(m.t,m.x);
    for(const l of LT.list)if(l.by===id&&!l.g)put(l.t,l.x);
    if(got)th.get(id).sort((p,q)=>p.t-q.t);}
  return th;
})(dmThreads);
findNation=(f=>function(id){const x=f.apply(this,arguments);return x||(DORM.letters>0&&dormFind(id))||x;})(findNation);
messagesView=(f=>function(){
  let h;DORM.letters++;try{h=f.apply(this,arguments);}finally{DORM.letters--;}
  const d=S.msgPeer&&dormFind(S.msgPeer);
  return d&&!findNation(S.msgPeer)?h.replace('<ol class="bubs"',`<p class="hint dorm-thread">${esc(d.n.name)} has fallen silent. Your letters will wait in its archive until it wakes.</p><ol class="bubs"`):h;
})(messagesView);
sendDm=(f=>function(){DORM.letters++;try{return f.apply(this,arguments);}finally{DORM.letters--;}})(sendDm);
nameOf=(f=>function(id){const r=f.apply(this,arguments),d=r==='a former nation'&&dormFind(id);return d?d.n.name:r;})(nameOf);
logLine=(f=>function(l,n,id){return l&&l.k==='wake'?`${n.name} woke after ${l.a} days of silence.`:f.apply(this,arguments);})(logLine);
/* a sleeper's page: links from old happenings, letters and board posts land here */
visitView=(f=>function(now){const d=!findNation(S.visit)&&dormFind(S.visit);return d?dormVisitView(d,now||Date.now()):f.apply(this,arguments);})(visitView);
function dormVisitView(d,now){
  const n=d.n,last=dormLast(n),days=Math.floor((now-last)/DAY);
  return `<button class="back" data-act="go" data-v="region">← ${REGION}</button>
  <header class="vh"><p class="eyebrow">Dormant nation</p><h1>${esc(n.name)}</h1><p>${esc(fullName(n))} has not been heard from since ${esc(dormDate(last))}. Its land lies open to anyone with land credits, its embassy is shuttered, and a lone caretaker hums the anthem on Sundays.</p></header>
  <div class="dorm-visit"><div class="pv"><canvas class="guill" data-seed="${hash(String(n.seed||'1')+':dorm')%9973}" data-cx="1.02" data-cy=".97" data-alpha=".3" aria-hidden="true"></canvas><div class="pv-in">
    <span class="dorm-stamp" aria-hidden="true">Dormant</span><div class="flag-frame">${flagSVG(n.flag,'Flag of '+n.name)}</div>
    <dl class="pv-fr dorm-fr"><div><dt>Founded</dt><dd>${esc(fmtDate(n.founded))}</dd></div><div><dt>Last heard from</dt><dd>${esc(fmtDate(last))}</dd></div><div><dt>Asleep for</dt><dd>${days.toLocaleString('en-US')} days</dd></div><div><dt>Population</dt><dd>${esc(fmtPop(n.pop))}</dd></div></dl>
  </div></div>
  <div class="dorm-visit-t"><p>If its founder returns and remembers its name, ${esc(n.name)} will wake and choose a new place to begin. Nothing of it has been deleted.</p>${S.mode==='world'&&S.nation?`<div class="row" style="margin-top:16px"><button class="btn ghost" data-act="dm-open" data-id="${esc(d.id)}">Leave a letter</button></div>`:''}</div></div>`;
}
/* past sleeps on the Nation page and on visits */
function dormPast(n){
  const d=Array.isArray(n&&n.dorm)?n.dorm:[];if(!d.length)return '';
  return `<section class="section dorm-past"><h2 class="h2">Long sleeps</h2><ul class="haps">${d.slice().reverse().map(e=>`<li><span class="hap-t">${esc(fmtDate(e.b))}</span><span>Woke after ${Math.floor((e.b-e.a)/DAY).toLocaleString('en-US')} days of silence, having last been heard from on ${esc(fmtDate(e.a))}.</span></li>`).join('')}</ul></section>`;
}
NATION_SECTIONS.push(nvTag('people',x=>dormPast(x&&x.n)));
vsAdd('dorm',x=>dormPast(x&&x.n));
/* the Daily Dispatch */
const DORM_DOZE=[nm=>`${nm} falls silent; neighbours eye the fences`,nm=>`No word from ${nm}, and none expected`,nm=>`${nm} goes quiet. Very quiet.`,nm=>`Land agents circle as ${nm} sleeps`];
const DORM_WAKE=[(nm,k)=>`${nm} wakes after ${k} days, asks what it missed`,(nm,k)=>`Rip Van ${nm}: sleeping nation stirs after ${k} days`,(nm,k)=>`${nm} is back, and would like a word about its land`,(nm,k)=>`${nm} returns from ${k}-day nap, demands coffee`];
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id))return [];
  const out=[],inW=t=>t>=ctx.from&&t<ctx.to;
  for(const {id,n} of dormList()){const t=dozeAt(n);if(!inW(t))continue;const nm=n.name;
    out.push({t,sec:'society',h:DORM_DOZE[hash(id+':doze:'+t)%DORM_DOZE.length](nm),b:`${nm} has not been heard from since ${dormDate(dormLast(n))}. Under regional custom its land now lies open to anyone with land credits and a shovel. Its embassy declined to comment, mainly because nobody is in.`,who:[id],w:5,k:'dorm:doze:'+id+':'+t});}
  for(const x of allNations()){if(x.npc||!Array.isArray(x.n.dorm))continue;for(const e of x.n.dorm){if(!inW(e.b))continue;const nm=x.n.name,k=Math.floor((e.b-e.a)/DAY);
    out.push({t:e.b,sec:'society',h:DORM_WAKE[hash(x.id+':wake:'+e.b)%DORM_WAKE.length](nm,k),b:`After ${k} days of silence, ${nm} has woken. Its people, laws and museum are as it left them; its land is not, and its capital is out looking for a new hill.`,who:[x.id],w:6,k:'dorm:wake:'+x.id+':'+e.b});}}
  return out;
});
HELP_EXT.push({k:'dormant',t:'Dormant nations',body:()=>`<p>A nation whose founder has saved nothing for <b>${DORMANT_DAYS} days</b> falls dormant. Every save counts, and so does simply opening the game: a returning founder’s visit is recorded once a day.</p>
  <p>A dormant nation disappears from the map and from the region’s lists. Its land, cities and claims are free for anyone with land credits, but land taken from it in war, sold or handed over stays with the nation that has it; wars with it end quietly, alliances it led go quiet, and its trade deals lapse. Old letters and board posts stay readable.</p>
  <p>When its founder comes back, the game asks for the nation’s name, in any capitals and with or without a leading “The”. After 5 wrong tries the archivist gives the first letter and the length, and after 10 she shows every other letter. The right name wakes it: its people, laws, cabinet, treasury, history, honours, museum and land credits are kept, and its land starts again as after a move, but in the same region, with no land credits lost and no 14-day wait. It then chooses where its capital stands, and the old capital’s hex is offered if it is still free.</p>
  <p>Nothing is ever deleted because a nation slept.</p>`});

/* ───────── Round 9 (D): issues keep their distance ───────── */
/* An issue the player has answered or dismissed stays away for at least ISSUE_REPEAT_DAYS days.
   n.iseen lists issue numbers in the order they were last seen, oldest first; n.isd says when, as runs
   over that list: [day, count, day, count, …], where day counts whole days since 1 January 1970 (UTC)
   and never decreases along the list. Days are kept to the day, so “30 days” is checked as 31 day
   numbers apart, which is always at least 30 full days. Past ISD_RUNS runs the two oldest merge under
   the later day, so the field stays under about 1 KB and an old issue never looks older than it is.
   Draws are judged at the inbox slot's own time (n.issueClock), never at the viewer's clock, so the
   same record always draws the same issues. */
const ISSUE_REPEAT_DAYS=30,ISD_RUNS=96;
const ISSUE_HOT=new Set(['ai-anthem', 'ai-judge', 'ai-essays', 'ai-companion', 'ai-welfare-flag', 'ai-finance-shadow', 'ai-fake-reviews', 'ai-novels-deposit', 'ai-dead-crooner', 'ai-deepfake-defence', 'ai-complaints', 'ai-targeting', 'ai-spy-party', 'ai-treaty-1', 'ai-treaty-2', 'ai-animal-translate', 'ai-prompted-church', 'ai-four-day', 'ai-data-centre', 'ai-polder-pumps', 'ai-scan-doctor', 'ai-chess-cheat', 'ai-perfect-dish', 'ai-griefbot-founder', 'ai-corrupt-audit', 'ai-gaffe-earpiece', 'ai-sovereign-model', 'ai-super-wheat', 'ai-consultation', 'ai-plain-law', 'ai-price-sync', 'ai-civil-sunday', 'ai-cyber-grid', 'ai-invented-heroine', 'ai-border-gate', 'ai-storm-1', 'ai-storm-2a', 'ai-storm-2b', 'ai-label-req', 'ai-rubber-stamp', 'rob-tax', 'rob-tax-dodge', 'rob-citizen-1', 'rob-citizen-2', 'rob-kick', 'rob-pavement', 'rob-police', 'rob-bus', 'rob-platoon', 'rob-jaywalk', 'rob-exo', 'rob-sport', 'rob-strike-1', 'rob-strike-2', 'rob-weeders', 'rob-mine', 'rob-planters', 'rob-rig', 'rob-mower', 'rob-pigeon', 'rob-buyout', 'rob-double', 'rob-pets', 'rob-priest', 'rob-chef', 'rob-mech-1', 'rob-mech-2', 'rob-vacuum', 'rob-litter', 'rob-mimic', 'rob-dark-factory', 'rob-rescue-dogs', 'rob-marsh', 'rob-dyke', 'rob-bricklayer', 'rob-protest', 'rob-scrapheap', 'rob-sergeant', 'rob-human', 'rob-heir', 'rx-cure-1', 'rx-cure-2', 'rx-superbug-sub', 'rx-longevity-1', 'rx-longevity-2', 'rx-telemed', 'rx-nurse-short', 'rx-placebo', 'rx-sun-sutures', 'rx-pig-kidney', 'rx-mushroom-vets', 'rx-trip-retreats', 'rx-sad-lamps', 'rx-queue-market', 'rx-vax-diplomacy', 'rx-lettuce-vax', 'rx-dish-remedy', 'rx-mega-hospital', 'rx-worried-well', 'rx-trial-pay', 'rx-out-of-stock', 'rx-lab-spies', 'rx-garage-genes', 'rx-a-flu-1', 'rx-a-flu-2', 'rx-quarantine-isle', 'rx-sanatorium', 'rx-leeches', 'rx-antivenom', 'rx-bark-cure', 'rx-pharm-goats', 'rx-hea-hypocrite', 'rx-leader-health', 'rx-brain-implant', 'rx-crisis-teams', 'rx-cryonics', 'rx-genome-1', 'rx-genome-police', 'rx-awake-pill', 'rx-cap-resale', 'yth-phone-pouch', 'yth-playground-post', 'yth-experience', 'yth-guarantee-jobs', 'yth-loan-book', 'yth-takeover-1', 'yth-takeover-2', 'yth-sixteen-campaign', 'yth-exam-stress', 'yth-skate-ministry', 'yth-tax-slang', 'yth-smart-blazer', 'yth-late-start', 'yth-night-owls', 'yth-dawn-disco', 'yth-mosquito', 'yth-prison-halls', 'yth-tractor-teens', 'yth-island-boarders', 'yth-exchange-1', 'yth-exchange-r', 'yth-union-embargo', 'yth-prom-tank', 'yth-gloomcore', 'yth-birthday-sack', 'yth-mayor-1', 'yth-mayor-2', 'yth-bedroom-hacker', 'yth-cubesat', 'yth-uni-lottery', 'yth-teen-court', 'yth-baby-bonds', 'yth-foreign-freshers', 'yth-quiet-playtime', 'yth-minister-exam', 'yth-future-lawsuit', 'yth-forever-student', 'yth-toddler-tutor', 'yth-school-scanners', 'yth-adulting', 'soc-viral-animal', 'soc-night-1', 'soc-night-2', 'soc-statenet-1', 'soc-statenet-2', 'soc-plaza-abroad', 'soc-meme-1', 'soc-meme-2', 'soc-meme-r', 'soc-bot-farm', 'soc-dish-rumour', 'soc-news-block', 'soc-doomscroll', 'soc-outrage', 'soc-chrono-dawn', 'soc-cancel', 'soc-comments', 'soc-statue-challenge', 'soc-pension-pump', 'soc-licence-exam', 'soc-boring-capital', 'soc-fitness-map', 'soc-forget', 'soc-fake-ministry', 'soc-moderators', 'soc-microtarget', 'soc-captain-abuse', 'soc-outage', 'soc-emoji', 'soc-short-culture', 'soc-petfluencer', 'soc-clerk-star', 'soc-fan-vote', 'soc-kill-switch', 'soc-crowd-ship', 'soc-watch-group', 'soc-digital-estate', 'soc-age-check', 'soc-ambitious', 'soc-gaffe-live']);
const HOT_W=5;
const issDay=t=>Math.floor((+t||0)/DAY);
function issPack(days){
  const r=[];for(const d of days){if(r.length&&r[r.length-2]===d)r[r.length-1]++;else r.push(d,1);}
  while(r.length>ISD_RUNS*2){r[3]+=r[1];r.splice(0,2);}
  return r;
}
/* runs → one day per entry of ids, or null when they do not cover ids exactly */
function issUnpack(r,len){
  if(!Array.isArray(r)||r.length%2||r.length>ISD_RUNS*4)return null;
  const out=[];let prev=0;
  for(let k=0;k<r.length;k+=2){const d=r[k],c=r[k+1];
    if(!Number.isInteger(d)||d<0||d<prev||!Number.isInteger(c)||c<1||out.length+c>len)return null;
    prev=d;for(let j=0;j<c;j++)out.push(d);}
  return out.length===len?out:null;
}
/* Undated history (records from before this round): an issue still in n.answered takes the day of its
   latest answer. Any other issue was last seen no later than the oldest answer on record, because every
   answer or dismissal is logged there and only the last 80 are kept, so it takes that day: the latest it
   can have been, which never lets an issue back early. With no answers on record, the founding day. */
function issEstimate(n,ids){
  const ans=new Map();let first=Infinity;
  for(const a of n.answered||[]){const t=+a.t;if(!(t>0))continue;const d=issDay(t);if(d<first)first=d;if(!(ans.get(a.id)>=d))ans.set(a.id,d);}
  const base=first<Infinity?first:issDay(n.founded);
  return ids.map(no=>{const is=ISSUES[no-1],d=is&&ans.get(is.id);return d!=null?d:base;});
}
function issDays(n){const ids=n.iseen||[];return issUnpack(n.isd,ids.length)||issEstimate(n,ids);}
/* the day of each seen issue, kept in step with n.iseen (markSeen calls this) */
function issSeenAt(n,no,t){
  const ids=(n.iseen||[]).slice(),days=issDays(n),i=ids.indexOf(no);
  if(i>=0){ids.splice(i,1);days.splice(i,1);}
  ids.push(no);days.push(Math.max(issDay(t),days.length?days[days.length-1]:0));
  const cut=Math.max(0,ids.length-2500);n.iseen=ids.slice(cut);n.isd=issPack(days.slice(cut));
}
/* id → {d: day last seen, r: place in the seen order}; memoised for the few draws of one inbox sync */
let issMemo={a:null,b:null,c:null,k:'',v:null};
function issLast(n){
  const ids=n.iseen||[],ans=n.answered||[],k=ids.length+'|'+ans.length+'|'+(ans.length?ans[ans.length-1].t:0)+'|'+(Array.isArray(n.isd)?n.isd.length:-1);
  if(issMemo.v&&issMemo.a===n.iseen&&issMemo.b===n.isd&&issMemo.c===n.answered&&issMemo.k===k)return issMemo.v;
  const m=new Map(),days=issDays(n);
  ids.forEach((no,k)=>{const is=ISSUES[no-1];if(is)m.set(is.id,{d:days[k],r:k});});
  for(const a of ans){const t=+a.t;if(!(t>0))continue;const d=issDay(t),s=m.get(a.id);if(!s)m.set(a.id,{d,r:-1});else if(d>s.d)s.d=d;}
  issMemo={a:n.iseen,b:n.isd,c:n.answered,k,v:m};return m;
}
/* The candidates for the next random draw, in order: issues never seen; then issues last seen more than
   ISSUE_REPEAT_DAYS ago, weighted up to three times by age so the longest-unseen lead; and only when
   neither exists, the single least recently seen issue that is otherwise allowed. */
function issPool(n,ok){
  const now=typeof n.issueClock==='number'&&isFinite(n.issueClock)?n.issueClock:Date.now(),today=issDay(now),last=issLast(n);
  const fresh=[],old=[];let near=null,nd=null;
  for(const i of ISSUES_RANDOM){
    if(!ok(i))continue;const s=last.get(i.id);
    if(!s)fresh.push(i);
    else if(today-s.d>ISSUE_REPEAT_DAYS)old.push(i);
    else if(!near||s.d<nd.d||(s.d===nd.d&&s.r<nd.r)){near=i;nd=s;}
  }
  if(fresh.length)return {pool:fresh,tier:1};
  if(old.length)return {pool:old,tier:2,age:i=>Math.min(3,(today-last.get(i.id).d)/ISSUE_REPEAT_DAYS)};
  if(near)return {pool:[near],tier:3};
  /* (an edict of the update only where its part is on: caIssueOn) */
  return {pool:ISSUES_RANDOM.filter(i=>!i.ca||caIssueOn(i)),tier:4};
}
NORM_HOOKS.push((n,d)=>{
  const ids=n.iseen||[],raw=Array.isArray(d.iseen)?d.iseen:null,top=issDay(Date.now())+2;
  let days=null;
  if(raw){const u=issUnpack(d.isd,raw.length);
    if(u){const by=new Map();raw.forEach((no,k)=>{if(!(by.get(no)>=u[k]))by.set(no,u[k]);});
      const est=issEstimate(n,ids);days=ids.map((no,k)=>by.has(no)?by.get(no):est[k]);}}
  if(!days)days=issEstimate(n,ids);
  let prev=0;days=days.map(x=>prev=Math.max(prev,Math.min(top,x|0)));
  n.isd=issPack(days);
});
/* Seen numbers from before the Great Dam (23 Nov 2026). n.iseen keeps issue numbers, so a new issue may only ever be
   added after every other (test/edict-order.test.mjs). The Great Dam's four follow-ups (PR #425, live 17 November
   15:25 UTC) went in before the museum's issues instead, and every issue from number 2052 to 2831 moved four places on:
   a number recorded earlier now named the issue four places before the one seen. Issues a nation had answered looked
   unseen and came back long before their 30 days, while others were held back. Once per record (n.isv), entries dated
   before that day move four places on as well. An entry dated that day moves too, unless n.answered shows its issue
   under the new number answered that day (a page reloaded after the build); later entries were numbered by the new
   list. A nation founded after the build never had the old numbers. */
const ISS_MOVE={a:2052,b:2831,by:4,day:issDay(Date.UTC(2026,10,17)),live:Date.UTC(2026,10,17,15,26)};
function issRenumber(n,d){
  const had=!!d&&d.isv===1;n.isv=1;
  if(had||!d||!Array.isArray(d.iseen)||!(+n.founded<ISS_MOVE.live))return false;
  const ids=n.iseen||[],days=issDays(n),M=ISS_MOVE;
  const sameDay=new Set((n.answered||[]).filter(a=>a&&issDay(a.t)===M.day).map(a=>a.id));
  let moved=0;
  const out=ids.map((no,k)=>{
    if(no<M.a||no>M.b||days[k]>M.day)return no;
    if(days[k]===M.day){const is=ISSUES[no-1];if(is&&sameDay.has(is.id))return no;}
    moved++;return no+M.by;
  });
  if(!moved)return false;
  /* a number now listed twice keeps its later place (the issue seen again since) */
  const last=new Map();out.forEach((no,k)=>last.set(no,k));
  const keep=out.map((no,k)=>last.get(no)===k);
  n.iseen=out.filter((no,k)=>keep[k]);n.isd=issPack(days.filter((x,k)=>keep[k]));
  return true;
}
NORM_HOOKS.push((n,d)=>{issRenumber(n,d);});
function issHelp(){
  const w=['','once','twice','three times','four times','five times','six times','seven times','eight times','nine times','ten times'][HOT_W]||HOT_W+' times';
  return `<p>An edict you have answered or dismissed stays away for at least ${ISSUE_REPEAT_DAYS} days. Edicts you have never seen come first, then the ones you saw longest ago. Only a nation that has seen every available edict in the past ${ISSUE_REPEAT_DAYS} days gets one back sooner, and then it is the one it saw longest ago.${ISSUE_HOT.size?` Newer edicts on artificial intelligence, robots, medicine, young people and social media are ${w} as likely to be drawn as the rest.`:''}</p>`;
}

/* ───────── the Regional Assembly and its Delegate (Round 9, A) ───────── */
/* Every region has a parliament. Every player nation in it holds a seat unless it resigns, and every
   computer-run nation sits too. Members draft resolutions, support them, vote on them and endorse one
   another; the player member with the most endorsements is the Delegate.
   Nobody can write another player's record, so each player keeps their own part in n.asm and every
   viewer works out the same Assembly from all the records of the region:
   - a resolution comes to the vote every three days on a fixed clock (asmCyc), the same everywhere;
   - which one goes is decided from the records as they stood when the cycle began: the Delegate's
     pick, then the most-supported proposal, then a computer nation's ready-made resolution;
   - each page copies the resolution at the vote into its own record (n.asm.cur, "the lock"), and once
     the cycle is over records the outcome (n.asm.h). The earliest lock and the earliest outcome win,
     so the resolution and its result stay the same for everyone even if the proposer leaves;
   - a passed resolution enters the region's rulebook (asmBookAt): at most ASM_BOOK resolutions, one a category.
     While it is in the book it binds every member: a member's page applies it to its own nation when it passes or
     when the nation takes its seat, and lifts it again when it leaves the book (repealed, replaced by a newer one on
     the same subject, or retired as the oldest) or the nation leaves the Assembly (n.asm.f, asmBind/asmLift);
   - a member absent for ASM_ABSENT (no save) keeps its seat and vote, but its endorsements stop counting and it
     cannot hold the chair; the Delegate's vote counts 1 plus its endorsements, up to ASM_DCAP of them;
   - computer nations vote by their character and back the player they like best. */
const ASM_EPOCH=GAMES_EPOCH,ASM_P=3*DAY,ASM_NPC_W=1/3,ASM_AFF=78,ASM_REJOIN=3*DAY,ASM_LAPSE=3,ASM_BACK=6,ASM_TOMB=4*DAY,ASM_REEND=DAY,ASM_MSG_GAP=3600e3,ASM_REDRAFT=6*3600e3,ASM_HMAX=10,ASM_HTX=4,ASM_EMAX=24,ASM_SMAX=12,ASM_TI=60,ASM_TX=280,ASM_MSG=100,ASM_OX=100,ASM_ABSENT=14*DAY,ASM_DCAP=4,ASM_BOOK=5,ASM_WHY=100;
const asmCyc=t=>Math.floor((t-ASM_EPOCH)/ASM_P),asmT0=c=>ASM_EPOCH+c*ASM_P,asmNo=c=>c+1;
/* the Delegate's powers (29 Nov 2026): the chair changes hands only on a lead of ASM_DGAP endorsements; a veto once in
   ASM_VETO cycles; an emergency session of ASM_EM_LEN once in ASM_EM_GAP, closing before the cycle does; a Delegate
   unseen for ASM_AWAY lets the Vice-Delegate stand in */
const ASM_DGAP=2,ASM_VETO=4,ASM_EM_LEN=DAY,ASM_EM_GAP=7*DAY,ASM_AWAY=3*DAY;
/* sixteen kinds of resolution; m: mild, s: strong (p: a law the strong version makes, unless a member's own laws contradict it) */
const ASM_CATS={
  env:{n:'Environmental standards',m:{env:2,econ:-1},s:{env:4,econ:-2,health:1,b:{env:1}},p:'plasticBagBan'},
  trade:{n:'Free trade',m:{econ:2,wealth:1,equal:-1},s:{econ:3,wealth:2,equal:-2,b:{commerce:1}}},
  rights:{n:'Human rights',m:{civil:2,pol:1},s:{civil:3,pol:2,safety:-1},p:'whistleblowerProtection'},
  tax:{n:'A regional tax floor',m:{tax:2,equal:1,wealth:-1},s:{tax:3,equal:2,econ:-2,b:{welfare:1}},p:'wealthTax'},
  sci:{n:'Science funding',m:{sci:2,tax:1},s:{sci:4,edu:2,tax:1,b:{edu:1}}},
  decency:{n:'Moral decency',m:{cons:2,weird:-1,civil:-1},s:{cons:3,weird:-2,civil:-2,relig:1},p:'sundayClosing'},
  borders:{n:'Open borders',m:{civil:1,econ:1,cons:-1},s:{civil:2,econ:2,cons:-2,safety:-1},p:'openBorders'},
  arms:{n:'Arms limits',m:{mil:-2,happy:1},s:{mil:-4,safety:1,happy:1,b:{defence:-1,aid:1}}},
  animals:{n:'Animal welfare',m:{env:1,happy:1},s:{env:2,happy:1,econ:-1},p:'freeRange'},
  digital:{n:'Digital rights',m:{civil:1,sci:1},s:{civil:2,sci:1,safety:-1},p:'dataPrivacy'},
  ai:{n:'AI safety',m:{safety:1,sci:-1},s:{safety:2,sci:-2,weird:-1,b:{admin:1}}},
  social:{n:'Social media rules',m:{happy:1,civil:-1},s:{happy:2,edu:1,civil:-1},p:'socialMediaAge'},
  culture:{n:'A culture fund',m:{culture:2,tax:1},s:{culture:3,tour:2,tax:1},p:'artsCouncil'},
  holiday:{n:'A public holiday',m:{happy:2,econ:-1},s:{happy:3,culture:1,econ:-2},p:'holidayEntitlement'},
  metric:{n:'Metric everything',m:{sci:1,weird:-1},s:{sci:2,edu:1,weird:2,cons:-1},p:'decimalTime'},
  health:{n:'Public health',m:{health:2,happy:-1},s:{health:3,happy:-1,tax:1,b:{health:1}},p:'junkFoodTax'},
  /* the scientific conventions of the National Research Programme: proposed only by a nation that has researched their
     technology (rsAsmOk, near the end); passed strong, each makes its law */
  healthcoop:{n:'International health cooperation',m:{health:1},s:{health:2,happy:1},p:'healthCoop'},
  sciex:{n:'Scientific exchange',m:{sci:1,edu:1},s:{sci:2,edu:1},p:'sciExchange'},
  standards:{n:'Trade standardisation',m:{econ:1},s:{econ:2,wealth:1},p:'tradeStandards'},
  natcon:{n:'Environmental protection',m:{env:2},s:{env:3,econ:-1},p:'natureConvention'},
  resfund:{n:'International research funding',m:{sci:1,tax:1},s:{sci:2,tax:1},p:'researchFund'},
  nuclear:{n:'Nuclear safety',m:{safety:1},s:{safety:2,env:1},p:'nuclearSafety'},
  armsctl:{n:'Arms control',m:{mil:-1,safety:1},s:{mil:-2,safety:1,happy:1},p:'armsControl'},
  /* two that name one nation of the region instead (tg: c commends it, x condemns it): no effect on the members, never
     in the rulebook; a passed one marks the nation named for a week (asmMarks) */
  commend:{n:'A commendation',m:{},s:{},tg:'c'},
  condemn:{n:'A condemnation',m:{},s:{},tg:'x'},
  sanction:{n:'Sanctions',m:{},s:{},tg:'s'},
  exilepetition:{n:'Recognition of a government in exile',m:{},s:{},story:1},
  /* three decisions for the region itself (rd; Assembly round three, 29 Nov 2026): its motto (the title is the motto),
     its banner (bf: the nation of the region whose flag it flies) and its day (dy: {m, d}). Like a commendation, no effect
     on the members and never in the rulebook; a passed one sets the region's identity (functions/civic.js,
     regionIdentity/<region>) */
  regmotto:{n:'A region motto',m:{},s:{},rd:'mo'},
  regbanner:{n:'A region banner',m:{},s:{},rd:'fl'},
  regday:{n:'A region day',m:{},s:{},rd:'dy'},
  /* the region's script (31 Dec 2026, docs/script-studio.md): bf is the nation of the region whose signs it writes in;
     passed, they are kept as they were (regionIdentity/<region> sc) */
  regscript:{n:'A region script',m:{},s:{},rd:'sc'},
  /* the region's trunk line (17 Dec 2026, docs/region-ventures.md part 3): ta and tb, the two nations at its ends
     (tan, tbn their names); passed, it is charted (regionIdentity/<region> tl) and built stretch by stretch */
  regtrunk:{n:'A regional trunk line',m:{},s:{},rd:'tl'},
  /* the region's own World Gateway (30 Dec 2026, docs/world-gateway.md): the title is its name; passed, every nation may
     give materials for it (regionIdentity/<region> gw, functions/gateway.js gwFund) */
  reggate:{n:'A Regional Gateway',m:{},s:{},rd:'gw'}
};
const asmRd=cat=>{const C=ASM_CATS[cat];return C&&C.rd||'';};
/* a decision for the region that names one of its nations: the banner is its flag, the script its signs */
const asmRdBf=rd=>rd==='fl'||rd==='sc';
/* a region day as words: 12 April */
const ASM_MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const asmDyOk=dy=>!!(dy&&Number.isInteger(dy.m)&&Number.isInteger(dy.d)&&dy.m>=1&&dy.m<=12&&dy.d>=1&&new Date(Date.UTC(2027,dy.m-1,dy.d)).getUTCMonth()===dy.m-1);
const asmDyWords=dy=>asmDyOk(dy)?dy.d+' '+ASM_MONTHS[dy.m-1]:'';
for(const k of Object.keys(ASM_CATS))if(ASM_CATS[k].p&&!POLICIES[ASM_CATS[k].p])delete ASM_CATS[k].p;
/* what a computer nation tables when no member has proposed anything */
const ASM_RES=[
  {c:'env',g:0,ti:'The Polite Chimney Accord',tx:'Factory chimneys across the region may emit only clean, well-mannered smoke, and must apologise when the wind changes.'},
  {c:'env',g:1,ti:'The Great Plastic Bag Amnesty',tx:'Every plastic bag hidden under every sink in the region is to be handed in, no questions asked, to a regional museum of regret. No new ones may be sold.'},
  {c:'env',g:0,ti:'Lights Out for the Stars',tx:'Street lamps dim at midnight so the region can see the stars again. Burglars are asked to bring their own torches.'},
  {c:'trade',g:0,ti:'On the Free Movement of Cheese',tx:'Cheese may cross any border in the region without papers, inspection or questions about its age.'},
  {c:'trade',g:1,ti:'The Open Markets Act',tx:'Tariffs between member nations fall to nothing, and customs officers are retrained as greeters.'},
  {c:'rights',g:0,ti:'The Right to a Second Opinion',tx:'Every citizen may appeal any government decision once, in writing, in crayon if necessary.'},
  {c:'rights',g:1,ti:'The Charter of Inconvenient Truths',tx:'Members protect whistleblowers and the free press, and citizens may say what they like about their ministers, preferably within earshot.'},
  {c:'tax',g:0,ti:'The Minimum Effort Tax Floor',tx:'No member may tax its citizens at less than the price of a decent sandwich.'},
  {c:'tax',g:1,ti:'The Yacht Registration Act',tx:'Tax havens are abolished across the region. Large fortunes pay a yearly levy, and yachts must now be registered somewhere damp.'},
  {c:'sci',g:0,ti:'Explosions on Tuesdays',tx:'Laboratories receive a small regional grant and permission to blow things up on Tuesdays, under supervision.'},
  {c:'sci',g:1,ti:'The Very Large Telescope Fund',tx:'Members pool their money for a telescope big enough to see what the neighbours are doing on the Moon.'},
  {c:'decency',g:0,ti:'Trousers in Parliament',tx:'Legislators must wear trousers, or a dignified equivalent, during all debates and most votes.'},
  {c:'decency',g:1,ti:'The Sunday Best Act',tx:'Shops close on Sundays, swearing in public earns a stern look, and topiary must be modest.'},
  {c:'borders',g:0,ti:'The Visa-Free Picnic Zone',tx:'Citizens may cross any border in the region for a picnic, provided they take their crumbs home.'},
  {c:'borders',g:1,ti:'The Open Borders Compact',tx:'Anyone with a job offer may move to any member nation. Border guards will be offered new jobs, abroad.'},
  {c:'arms',g:0,ti:'No Tanks on Sundays',tx:'Tanks may not be driven on Sundays, except to church, and then only slowly.'},
  {c:'arms',g:0,ti:'The Ceremonial Cannon Register',tx:'Every cannon in the region must be registered, named and given one day off a week.'},
  {c:'arms',g:1,ti:'Swords into Ploughshares',tx:'Members cut military spending, give more in aid, and melt down one ceremonial cannon each for garden furniture.'},
  {c:'animals',g:0,ti:'A Bill of Rights for Ducks',tx:'Ducks may cross any road in the region with right of way and, on request, a police escort.'},
  {c:'animals',g:1,ti:'The Happy Hen Convention',tx:'Cages are banned, hens may roam free, and every farm must keep a quiet room for nervous geese.'},
  {c:'digital',g:0,ti:'The Cookie Disclosure Act',tx:'Websites must say exactly what their cookies are made of, and whether they contain nuts.'},
  {c:'digital',g:1,ti:'The Right to Be Forgotten, Mostly',tx:'Citizens own their personal data, and governments must stop asking for their mother’s maiden name.'},
  {c:'ai',g:0,ti:'Please and Thank You',tx:'Every chatbot in the region must say please and thank you, and may not claim to have feelings before lunch.'},
  {c:'ai',g:1,ti:'The Big Red Button Accord',tx:'Every artificial intelligence must have a large red off switch, clearly labelled and well out of its own reach.'},
  {c:'social',g:0,ti:'The Like Limit',tx:'Citizens may give no more than a hundred likes a day, to protect the value of the like.'},
  {c:'social',g:1,ti:'Go and Play Outside',tx:'Nobody under sixteen may hold a social media account. Teenagers will be issued with a ball.'},
  {c:'culture',g:0,ti:'Poetry on the Buses',tx:'Every bus must display a poem, which drivers may read aloud at red lights.'},
  {c:'culture',g:1,ti:'The Regional Culture Fund',tx:'Members set up arts councils to pay for orchestras, theatres and at least one deeply confusing sculpture each.'},
  {c:'holiday',g:0,ti:'Assembly Day',tx:'A new public holiday celebrates the Assembly itself, with fireworks, bunting and a reading of the minutes.'},
  {c:'holiday',g:1,ti:'The Long Weekend Treaty',tx:'Workers across the region get generous paid holidays by law, and Mondays are to be approached gently.'},
  {c:'metric',g:0,ti:'Metric Pints',tx:'Beer is to be served in half litres, and nobody may complain about it in imperial units.'},
  {c:'metric',g:1,ti:'Metric Everything',tx:'Clocks go decimal: ten hours a day and a hundred minutes an hour. Lunch is at five point oh.'},
  {c:'health',g:0,ti:'An Apple a Day',tx:'Every school serves fruit at break, and canteen chips are reduced to a garnish.'},
  {c:'health',g:1,ti:'The Doughnut Levy',tx:'Sugary, salty and fatty snacks carry a regional health levy. Doughnuts may be sold only with a leaflet.'}
].filter(r=>ASM_CATS[r.c]);

/* ── small helpers ── */
const asmClean=(v,max)=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
const asmKeyOk=k=>typeof k==='string'&&k.length>=3&&k.length<=100&&!/[\s<>"'&]/.test(k);
const asmIdOk=v=>typeof v==='string'&&v.length>0&&v.length<=60;
const asmCmp=(a,b)=>a<b?-1:a>b?1:0;
const asmPKey=(id,p)=>String(id)+'~'+Math.round(p.t).toString(36);
const asmA=n=>n&&n.asm&&n.asm.r===REG.id?n.asm:null;
const asmArr=n=>Math.max((n&&n.founded)||0,(n&&n.mvAt)||0);
const asmW=v=>{const r=Math.round(v*10)/10;return Number.isInteger(r)?String(r):r.toFixed(1);};
const asmVotes=v=>asmW(v)+(Math.abs(v-1)<1e-9?' vote':' votes');
const asmG=g=>g?'Strong':'Mild';
/* absent at T: a player nation not saved for ASM_ABSENT (lastSave, the server's time of its last save) */
const asmAbsentAt=(n,T)=>!!(n&&n.lastSave>0&&T-n.lastSave>=ASM_ABSENT);
/* the weight of the Delegate's vote: 1 plus its endorsements, up to ASM_DCAP of them */
const asmDW=k=>1+Math.min(Math.max(0,k||0),ASM_DCAP);
function asmPerm(L,seed){const r=rng(seed),a=[...Array(L).keys()];for(let i=L-1;i>0;i--){const j=Math.floor(r()*(i+1));const t=a[i];a[i]=a[j];a[j]=t;}return a;}
/* a member at time T: arrived by then, and not resigned (or back after resigning) */
function asmMemberAt(n,T){
  if(!n||n.npc||T<asmArr(n))return false;
  const a=asmA(n);if(!a||!a.o)return true;
  if(T<a.o)return true;return !!(a.j&&a.j>a.o&&T>=a.j);
}
/* the effects of a resolution, as data and in plain words */
function asmFx(cat,g){const C=ASM_CATS[cat];return C?(g?C.s:C.m):{};}
function asmFxItems(cat,g){
  const C=ASM_CATS[cat];if(!C)return [];const e=asmFx(cat,g),out=[];
  for(const k of Object.keys(e)){if(k==='b'||!STATS[k])continue;out.push({t:`${STATS[k].n} ${e[k]>0?'+':'−'}${Math.abs(e[k])}`,up:e[k]>0});}
  if(e.b)for(const bk of Object.keys(e.b)){const B=BUDGET.find(x=>x[0]===bk);if(B)out.push({t:`${e.b[bk]>0?'more':'less'} spent on ${B[2]}`,up:e.b[bk]>0,b:1});}
  if(g&&C.p)out.push({t:`${POLICIES[C.p][0]} becomes law`,law:1});
  return out;
}
const asmFxWords=(cat,g)=>asmFxItems(cat,g).map(x=>x.t).join(', ');
/* apply a passed resolution to a member's own nation; returns a note on the law it carries */
function asmApply(n,cat,g){
  const C=ASM_CATS[cat];if(!C)return '';const e=clone(asmFx(cat,g));let note='';
  if(g&&C.p){if(n.policies[C.p])note='had';else{const cf=conflictsOf(C.p).find(q=>n.policies[q]);if(cf)note='x:'+cf;else{e.p={[C.p]:1};note='law';}}}
  applyEffects(n,e);return note;
}
function asmLawNote(cat,pn){const C=ASM_CATS[cat];if(!C||!C.p||!pn)return '';const L=POLICIES[C.p][0];
  if(pn==='law')return `${L} is now law.`;if(pn==='had')return `${L} was already law.`;
  if(pn.startsWith('x:')){const q=POLICIES[pn.slice(2)];return `${L} did not pass into law: your ${q?q[0]:'own laws'} stands in its way.`;}return '';}

/* ── commendations and condemnations: a resolution that names one nation of the region (tg on the proposal and its
   lock, tn its name then). A passed one marks that nation for ASM_MARK from the close of its count: a laurel or a
   censure. Its effects (city mood, computer nations' terms of trade) are the game's, worked out from the finished locks
   every player of the region receives (asmMarks), so every viewer sees the same. A condemnation needs two votes for
   every one against, and may not name a nation in its first fortnight or one not seen for a fortnight (ASM_MK_NEW);
   no nation can be named again for what it already wears. Computer nations vote by how much they like the nation
   named, and now and then one tables a commendation of the member it admires most (asmNpcLaud) */
const ASM_MARK=7*DAY,ASM_MK_NEW=14*DAY,ASM_NPC_LAUD=6;
/* sanctions (s, 1 December 2026) last a fortnight; a laurel and a censure a week */
const ASM_SANC=14*DAY,asmMarkLen=m=>m==='s'?ASM_SANC:ASM_MARK;
const asmTg=cat=>{const C=ASM_CATS[cat];return C&&C.tg||'';};
const asmNpcOf=id=>NPC_NATIONS.find(x=>x.id===id)||null;
/* the computer nations of the region that fell (functions/npc-falls.js): [{d, t, a, an, dn, cd}], oldest first; a took its
   capital at t, and cd are the others that condemned it. The server's engine has the list (tools/build-civic.mjs), the
   game's reads the region's sieges (set below). One that fell has no seat from that moment: it backs nobody, tables
   nothing, and is not counted in a vote that had not closed */
let asmFalls=()=>[];
/* the computer nations with a seat at T: settled by the start of its cycle, and standing */
function asmNpcs(T){const F=asmFalls(),t0=asmT0(asmCyc(T));return NPC_NATIONS.filter(x=>!(x.founded&&x.founded>t0)&&!F.some(f=>f.d===x.id&&f.t<=T));}
/* the marks in force at T, from the finished counts */
function asmMarks(L,T){
  const out=[];
  for(const x of L.values()){const m=x&&x.f&&x.ok&&x.tg?asmTg(x.cat):'';if(!m)continue;const a=asmT0(x.c+1),b=a+asmMarkLen(m);
    if(T>=a&&T<b)out.push({k:x.k,c:x.c,m,tg:x.tg,tn:x.tn||'',ti:x.ti,by:x.by,bn:x.bn||'',a,b});}
  return out.sort((p,q)=>p.a-q.a||asmCmp(p.k,q.k));
}
/* the nation named, as a record: a computer nation of the region, or a player nation in it */
function asmTgRec(id,recs,T){const x=asmNpcOf(id);if(x)return T&&asmFalls().some(f=>f.d===id&&f.t<=T)?null:{id,n:x,npc:true};return recs.find(r=>r.id===id)||null;}
/* why a resolution may not name nation id for mark m at time T (by: its proposer); '' when it may */
function asmTgWhy(id,m,recs,T,by,L){
  if(!asmIdOk(id))return 'Choose the nation the resolution names.';
  if(id===by)return 'A resolution cannot name the nation that proposes it.';
  const r=asmTgRec(id,recs,T);if(!r||r.hidden)return 'That nation is not in the region.';
  const nm=r.n.name||'That nation';
  if((m==='x'||m==='s')&&!r.npc){
    if(T-(r.n.founded||0)<ASM_MK_NEW)return `${nm} is in its first fortnight, so it cannot be ${m==='s'?'sanctioned':'condemned'} yet.`;
    if(asmAbsentAt(r.n,T))return `${nm} has not been seen for a fortnight, so it could not answer ${m==='s'?'sanctions':'a condemnation'}.`;
  }
  if(asmMarks(L,T).some(x=>x.tg===id&&x.m===m))return m==='c'?`${nm} already wears the Assembly’s laurel.`:m==='s'?`${nm} is already under the Assembly’s sanctions.`:`${nm} is already under the Assembly’s censure.`;
  return '';
}
/* a computer nation's commendation of the player member it likes best, in about one cycle in ASM_NPC_LAUD that no
   member has proposed anything for: the nation and the member with the highest affinity (at least ASM_AFF) */
const ASM_LAUD=[
  ['In Praise of {N}','{B} moves that the Assembly thank {N} for being a good neighbour, a fair trader and an excellent host at receptions.'],
  ['A Vote of Thanks to {N}','{B} asks the chamber to recognise {N}’s steady conduct, and to send it a modest wreath and a strongly worded compliment.'],
  ['Laurels for {N}','{B} proposes that {N} be crowned with the Assembly’s laurel, on the grounds that nobody has complained about it all month.']
];
function asmNpcLaud(c,recs){
  const t0=asmT0(c),np=asmNpcs(t0);if(!recs||!np.length||hash(REG.id+':asmlaud:'+c)%ASM_NPC_LAUD)return null;
  const mem=recs.filter(r=>!r.hidden&&asmMemberAt(r.n,t0)&&!asmAbsentAt(r.n,t0));if(!mem.length)return null;
  const L=asmLocks(recs);let best=null;
  for(const x of np){const b=asmNpcBacks(x,mem,c);if(!b.r||asmTgWhy(b.r.id,'c',recs,t0,x.id,L))continue;
    if(!best||b.a>best.a||(b.a===best.a&&asmCmp(x.id,best.x.id)<0))best=b;}
  if(!best)return null;
  const T=ASM_LAUD[hash(REG.id+':laudt:'+c)%ASM_LAUD.length],N=best.r.n.name,put=s=>s.split('{N}').join(N).split('{B}').join(best.x.name);
  return {c,k:'npc~'+REG.id+'~'+c,ti:asmClean(put(T[0]),ASM_TI),tx:asmClean(put(T[1]),ASM_TX),cat:'commend',g:0,by:best.x.id,bn:best.x.name,w:'n',lt:0,tg:best.r.id,tn:asmClean(N,40)};
}

/* A motion to condemn the nation that ended a computer nation, from those of the others that rolled to condemn it (31
   December 2026): the first of them still standing proposes it, the rest support it, and all of them vote for it
   (asmNpcVote). It waits for the vote among the members' proposals, and lapses as they do. T: when it is looked for */
const ASM_FALL_RES=[
  ['For the Fall of {D}','{B} moves that the Assembly condemn {N}, whose army stormed the capital of {D} and took a whole nation off the map.'],
  ['An Empty Seat in the Chamber','{D} sat among us, voted among us and was late with its papers among us. {B} asks the Assembly to condemn {N}, which ended it.'],
  ['Who Is Next?','{B} would like it noted that {D} had a flag, an anthem and a table booked for spring, and moves that {N} be condemned for taking all three.']
];
const asmFallKey=F=>'npcx~'+F.d+'~'+F.t.toString(36);
const asmFallOf=k=>typeof k==='string'&&k.startsWith('npcx~')&&asmFalls().find(F=>asmFallKey(F)===k)||null;
function asmFallMotions(recs,T){
  const out=[];
  for(const F of asmFalls()){
    if(!(F.t<T)||!F.cd||!F.cd.length)continue;const up=asmNpcs(T).filter(x=>F.cd.includes(x.id));if(!up.length)continue;
    const k=asmFallKey(F),r=recs.find(x=>x.id===F.a),N=(r&&r.n.name)||F.an||'a nation',R=ASM_FALL_RES[hash(k)%ASM_FALL_RES.length],put=s=>s.split('{N}').join(N).split('{B}').join(up[0].name).split('{D}').join(F.dn||'a neighbour');
    out.push({r:{id:up[0].id,n:up[0]},p:{t:F.t,ti:asmClean(put(R[0]),ASM_TI),tx:asmClean(put(R[1]),ASM_TX),c:'condemn',g:0,tg:F.a,tn:asmClean(N,40)},k,np:up.slice(1).map(x=>x.id)});
  }
  return out;
}

/* ── the records of the region ── */
function asmRecs(me){
  const my=me===undefined?S.nation:me,out=[];
  if(my&&!my.npc&&my.name&&(my.reg||REG.id)===REG.id)out.push({id:myId(),n:my,me:true});
  if(S.mode!=='local'&&S.world)for(const id of Object.keys(S.world)){if(id===S.uid)continue;const n=S.world[id];if(n&&n.name&&!n.npc&&(n.reg||'meridian')===REG.id)out.push({id,n});}
  return out;
}
/* each computer nation backs the player member it likes best, if it likes them enough */
function asmNpcBacks(x,mem,c){
  const src=npcAt(x.id,asmT0(c))||x;let best=null,ba=-1;
  for(const r of mem){let a=0;try{a=affinity(src,r.n);}catch(e){a=0;}if(a>ba||(a===ba&&best&&asmCmp(r.id,best.id)<0)){ba=a;best=r;}}
  return {x,r:best&&ba>=ASM_AFF?best:null,a:ba,best};
}
/* the Delegate at time T: the player member with the most endorsements; a tie goes to whoever reached
   that count first (computer nations' backing counts from the start of the cycle), then the older nation.
   An absent member (asmAbsentAt) is listed with the endorsements it holds (ab), but its own endorsements do
   not count, no computer nation backs it, and it cannot hold the chair: the next in line takes it.
   A Guest Nation's seat (n.gu, functions/civic.js civicRecord) votes and endorses like any other, but the chair needs a
   linked sign-in: no computer nation backs a guest, and a guest never holds the chair */
function asmDelegateAt(recs,T){
  const c=asmCyc(T),mem=recs.filter(r=>asmMemberAt(r.n,T)),here=mem.filter(r=>!asmAbsentAt(r.n,T));
  const info=new Map(mem.map(r=>[r.id,{r,k:0,by:[],np:[],reach:0,ab:asmAbsentAt(r.n,T)}]));
  for(const r of here){const a=asmA(r.n);if(!a||!a.e)continue;const seen=new Set();
    for(const e of a.e){if(e.i===r.id||seen.has(e.i)||!info.has(e.i)||e.t>T||(e.w&&e.w<=T))continue;seen.add(e.i);const o=info.get(e.i);o.k++;o.by.push(r.id);o.reach=Math.max(o.reach,e.t);}}
  const npc=asmNpcs(T).map(x=>asmNpcBacks(x,here.filter(r=>!r.n.gu),c));
  for(const b of npc)if(b.r){const o=info.get(b.r.id);o.k++;o.np.push(b.x.id);o.reach=Math.max(o.reach,asmT0(c));}
  for(const o of info.values()){o.by.sort(asmCmp);o.np.sort(asmCmp);}
  let best=null;
  for(const o of info.values()){if(!o.k||o.ab||o.r.n.gu)continue;if(!best||o.k>best.k||(o.k===best.k&&(o.reach<best.reach||(o.reach===best.reach&&((o.r.n.founded||0)<(best.r.n.founded||0)||((o.r.n.founded||0)===(best.r.n.founded||0)&&asmCmp(o.r.id,best.r.id)<0))))))best=o;}
  /* the sitting Delegate keeps the chair on a tie or a lead of one: another member takes it with ASM_DGAP endorsements
     more. Sitting: the last Delegate the region's list had noted by T (asmIncAt) */
  const inc=asmIncAt(T),io=inc?info.get(inc):null;
  if(best&&io&&io!==best&&io.k>0&&!io.ab&&!io.r.n.gu&&best.k<io.k+ASM_DGAP)best=io;
  return {D:best?{id:best.r.id,r:best.r,k:best.k,by:best.by,np:best.np,...(io&&best===io?{inc:1}:{})}:null,info,npc};
}
/* the region's Delegates one after another (dh: [{u, t}], functions/civic.js delegateNext); the server's engine has the
   list (tools/build-civic.mjs), the game's reads the Assembly's answer (S.civic.dh, set below) */
let asmDh=()=>[];
function asmIncAt(T){let u='';try{for(const x of asmDh()||[])if(x&&typeof x.u==='string'&&x.t<=T)u=x.u;}catch(e){u='';}return u;}
const asmDel=(recs,T)=>asmDelegateAt(recs,T).D;
/* support for a proposal at time T, from members other than its author */
function asmSupAt(recs,k,author,T){
  const by=[];for(const r of recs){if(r.id===author||!asmMemberAt(r.n,T))continue;const a=asmA(r.n);if(a&&a.s&&a.s.some(x=>x.k===k&&x.t<T&&(!x.w||x.w>=T)))by.push(r.id);}
  return by;
}
/* the computer nations' ready-made resolution for a cycle, tabled by the nation it suits best */
function asmNpcScore(x,R,c){
  const cat=R.cat||R.c,C=ASM_CATS[cat];if(!C)return 0;const e=asmFx(cat,R.g),src=npcAt(x.id,asmT0(c))||x,B=NPC_BASE[x.id];let sc=0;
  if(cat==='exilepetition'){if(['npc-cloudspine-dhaluun','npc-cloudspine-haalesh','npc-cloudspine-kethavaar'].includes(x.id))return -9;return src.s.civil>=70?2:0;}
  /* a resolution naming a nation: by how much this one likes it (the nation named defends itself). Most like their
     neighbours well enough (affinity about 75), so a commendation of one leans for and a condemnation against */
  if(C.tg){if(R.tg===x.id)return C.tg==='c'?9:-9;const t=asmNpcOf(R.tg)||(S.world&&S.world[R.tg]);if(!t||!t.s)return 0;
    let a=70;try{a=affinity(src,t);}catch(err){a=70;}return C.tg==='c'?(a-70)/8:(62-a)/8;}
  /* a decision for the region: by how much this one likes the nation behind it (the banner's nation, or the proposer) */
  if(C.rd){if(C.rd==='tl'&&(R.ta===x.id||R.tb===x.id))return 9;const id=asmRdBf(C.rd)?R.bf:R.by;if(id===x.id)return 9;const t=asmNpcOf(id)||(S.world&&S.world[id]);if(!t||!t.s)return 0;
    let a=70;try{a=affinity(src,t);}catch(err){a=70;}return (a-66)/8;}
  for(const k of Object.keys(e)){if(k==='b'||!(k in src.s))continue;const w=(src.s[k]-50)/50;sc+=e[k]*(k==='tax'?w*0.5:w);}
  if(R.g&&C.p){const pl=B?B.pol:Object.keys(x.policies||{});if(pl.includes(C.p))sc+=1.5;else if(conflictsOf(C.p).some(q=>pl.includes(q)))sc-=2.5;}
  /* a repeal takes away what its resolution gave: a nation that liked the one dislikes the other */
  return R.rp?-sc:sc;
}
/* now and then (one cycle in ASM_NPC_RD) a computer nation tables a decision for the region instead: a motto or a day */
const ASM_NPC_RD=9;
/* names for a Regional Gateway to borrow: kept apart, as the computer nations draw their own proposals from the list below */
const ASM_RD_GW=[['Gateway of the Four Winds','One great airport for all of us, so that no nation has to build its own to see the rest of the world.'],['The Long Runway','It will be the longest runway in the region, and nobody will be allowed to park on it.'],['Commonwealth International','Every nation gives a little, every nation gets a gate, and the coffee will cost the same for everyone.'],['Lanternfield','The lamps along the runway will be lit by schoolchildren, once, and by electricity after that.']].map(([ti,tx])=>({c:'reggate',ti,tx}));
const ASM_RD_RES=[
  {c:'regmotto',ti:'Steady as the Hills',tx:'A motto for the whole region, to be carved over every town hall door and quietly ignored by every committee.'},
  {c:'regmotto',ti:'Many Flags, One Weather',tx:'Whatever divides us, it rains on all of us equally. Let the motto say so.'},
  {c:'regmotto',ti:'We Meet Halfway',tx:'A motto for a region that argues about everything and agrees, eventually, over soup.'},
  {c:'regmotto',ti:'Neighbours First',tx:'Before treaties, before tariffs, before the Games: the people next door.'},
  {c:'regmotto',ti:'Patience, Then Progress',tx:'The Assembly takes three days over everything. The motto should be honest about it.'},
  {c:'regday',ti:'Founders’ Day',dy:{m:3,d:21},tx:'One day a year when every nation of the region remembers the surveyors who first drew its borders, and forgives them.'},
  {c:'regday',ti:'The Day of Open Doors',dy:{m:6,d:14},tx:'Embassies, town halls and the better kitchens open to every neighbour for a day.'},
  {c:'regday',ti:'Harvest Accord Day',dy:{m:9,d:23},tx:'A shared holiday at the end of the harvest, with a regional pie contest the Assembly will regret.'},
  {c:'regday',ti:'Lantern Night',dy:{m:12,d:1},tx:'On the first night of December every member lights a lantern in its capital, and the region looks lovely from the moon.'}
];
function asmNpcRd(c){
  const pool=asmNpcs(asmT0(c));if(!pool.length||hash(REG.id+':asmrd:'+c)%ASM_NPC_RD)return null;
  const R=ASM_RD_RES[hash(REG.id+':asmrdk:'+c)%ASM_RD_RES.length];
  const by=pool[hash(REG.id+':asmrdby:'+c)%pool.length];
  return Object.assign({c,k:'npc~'+REG.id+'~'+c,ti:R.ti,tx:R.tx,cat:R.c,g:0,by:by.id,bn:by.name,w:'n',lt:0},R.dy?{dy:{m:R.dy.m,d:R.dy.d}}:{});
}
function asmNpcRes(c,recs){
  const L=ASM_RES.length,np=asmNpcs(asmT0(c));if(!L||!np.length)return null;
  const lau=asmNpcLaud(c,recs);if(lau)return lau;
  const rd=asmNpcRd(c);if(rd)return rd;
  const b=Math.floor(c/L),R=ASM_RES[asmPerm(L,hash(REG.id+':asmres:'+b))[c-b*L]];
  let by=np[0],bs=-Infinity;for(const x of np){const s=asmNpcScore(x,R,c);if(s>bs){bs=s;by=x;}}
  return {c,k:'npc~'+REG.id+'~'+c,ti:R.ti,tx:R.tx,cat:R.c,g:R.g,by:by.id,bn:by.name,w:'n',lt:0};
}
/* the resolution that goes to the vote in cycle c, computed from the records as they stood at its start */
function asmPickRaw(c,recs,ex){
  const t0=asmT0(c),cands=[],emk=asmEmKeys(recs);let bk=null;
  for(const r of recs){const a=asmA(r.n),p=a&&a.p;if(!p||p.t>=t0)continue;const cp=asmCyc(p.t);if(cp<c-ASM_LAPSE||cp>=c||!asmMemberAt(r.n,t0))continue;
    const k=asmPKey(r.id,p);if(ex.has(k)||emk.has(k))continue;
    /* a repeal whose resolution has already left the rulebook has nothing left to do */
    if(p.rp){if(!bk)bk=asmBookAt(c,asmLocks(recs));if(!bk.some(e=>e.k===p.rp))continue;}
    /* nor one naming a nation it may no longer name: gone from the region, or already wearing that mark */
    if(asmTg(p.c)&&asmTgWhy(p.tg,asmTg(p.c),recs,t0,r.id,asmLocks(recs)))continue;
    cands.push({r,p,k});}
  for(const x of asmFallMotions(recs,t0)){const cp=asmCyc(x.p.t);if(cp<c-ASM_LAPSE||cp>=c||ex.has(x.k)||emk.has(x.k)||asmTgWhy(x.p.tg,'x',recs,t0,x.r.id,asmLocks(recs)))continue;cands.push(x);}
  const res=(x,w)=>Object.assign({c,k:x.k,ti:x.p.ti,tx:x.p.tx,cat:x.p.c,g:x.p.g,by:x.r.id,bn:x.r.n.name,w,lt:0},x.p.rp?{rp:x.p.rp,rt:x.p.rt||''}:{},x.p.tg?{tg:x.p.tg,tn:x.p.tn||''}:{},
    x.p.bf&&asmRdBf(asmRd(x.p.c))?{bf:x.p.bf,bfn:x.p.bfn||''}:{},asmRd(x.p.c)==='dy'&&asmDyOk(x.p.dy)?{dy:{m:x.p.dy.m,d:x.p.dy.d}}:{},
    x.p.ta&&x.p.tb&&asmRd(x.p.c)==='tl'?{ta:x.p.ta,tb:x.p.tb,tan:x.p.tan||'',tbn:x.p.tbn||''}:{});
  if(!cands.length)return asmNpcRes(c,recs);
  const D=asmDel(recs,t0),ag=D&&asmA(D.r.n)&&asmA(D.r.n).a;
  if(ag&&ag.c===c&&ag.t<t0){const hit=cands.find(x=>x.k===ag.k);if(hit)return res(hit,'d');}
  for(const x of cands)x.sup=x.np?x.np.length:asmSupAt(recs,x.k,x.r.id,t0).length;
  cands.sort((a,b)=>b.sup-a.sup||a.p.t-b.p.t||asmCmp(a.r.id,b.r.id));
  return res(cands[0],'s');
}
/* locks (n.asm.cur) and recorded outcomes (n.asm.h): per cycle, the earliest wins */
function asmLocks(recs){
  const m=new Map(),put=(L,id)=>{if(!L||!asmKeyOk(L.k))return;const b=m.get(L.c);if(!b||L.lt<b.lt||(L.lt===b.lt&&asmCmp(id,b._id)<0))m.set(L.c,Object.assign({},L,{_id:id}));};
  for(const r of recs){const a=r.n.asm;if(!a)continue;if(a.r===REG.id&&a.cur)put(a.cur,r.id);for(const h of a.h||[])if(h.r===REG.id)put(h,r.id);}
  return m;
}
function asmPickFor(c,recs,L){
  if(L.has(c))return L.get(c);
  const ex=new Set();for(const [cc,x] of L)if(cc<c)ex.add(x.k);
  for(const cc of [c-2,c-1])if(!L.has(cc)){const p=asmPickRaw(cc,recs,ex);if(p)ex.add(p.k);}
  return asmPickRaw(c,recs,ex);
}
/* the count. Players vote with 1, the Delegate with 1 + endorsements (up to ASM_DCAP), computer nations with a third each */
function asmNpcVote(x,L,c){
  /* an emergency session (et0 to et1) is voted on within its own day */
  const a0=L.et0>0?L.et0:asmT0(c),span=L.et0>0&&L.et1>L.et0?L.et1-L.et0:ASM_P;
  const r=rng(hash(x.id+':asmv:'+L.k)),at=a0+3600e3+Math.floor(r()*span*0.8);
  if(L.by===x.id)return {v:1,t:a0+600e3,sc:9};
  {const F=asmFallOf(L.k);if(F&&F.cd.includes(x.id))return {v:1,t:a0+600e3,sc:9};}
  if(L.tg===x.id&&asmTg(L.cat)){const v=asmTg(L.cat)==='c'?1:-1;return {v,t:a0+600e3,sc:9*v};}
  const sc=asmNpcScore(x,L,c)+(r()*2-1)*0.8;
  return {v:sc>=0.6?1:sc<=-0.6?-1:0,t:at,sc};
}
/* sways: members' agents leaning on computer nations (asm.w, kept by the server). The earliest successful sway of each
   computer nation that had not voted yet decides its vote (two a sway, three with Honorary Consuls at gold III, the
   bureau's tier III) */
function asmSways(recs,L,c){const m=new Map();for(const r of recs){const w=r.n&&r.n.asm&&r.n.asm.w;if(!w||w.c!==c||w.k!==L.k||!w.ok||![1,-1].includes(w.v)||!Array.isArray(w.np))continue;
  for(const id of w.np.slice(0,3)){const o=m.get(id);if(!o||w.t<o.t)m.set(id,{v:w.v,t:w.t,by:r.id,ex:!!w.ex});}}return m;}
/* the computer nations a sway at time T can reach: up to k (two, or three with Honorary Consuls at gold III) that have
   not voted yet and would not vote that way, those nearest to it first */
function asmSwayPick(L,c,T,v,k){
  return asmNpcs(T).filter(x=>x.id!==L.by).map(x=>({x,nv:asmNpcVote(x,L,c)})).filter(o=>o.nv.t>T&&o.nv.v!==v)
    .sort((a,b)=>v*(b.nv.sc-a.nv.sc)||(a.x.id<b.x.id?-1:1)).slice(0,k===3?3:2).map(o=>o.x.id);
}
/* ── a seat that votes without its member (Assembly round three, 29 Nov 2026) ──
   A member's own vote always wins. Failing that, a member that lends its vote (asm.px {u, t}) votes as the member it
   follows voted (that member's own vote, else its standing instruction; never further along, so lending cannot go round
   in a circle); failing that, its own standing instruction on the subject (asm.si {cat: 1|0|-1}, set at asm.sit; a
   repeal turns it round: for a subject is against its repeal); failing that, a member on holiday (n.away) abstains.
   vb on a row: 'p' lent, 's' standing instruction, 'h' holiday; pf: the member followed. Kept by the server like votes
   (functions/civic.js, standing and proxy), so every viewer counts the same */
const ASM_SI_KEYS=()=>Object.keys(ASM_CATS).filter(k=>!ASM_CATS[k].story);
function asmSiOf(a,L){const si=a&&a.si;if(!si||typeof si!=='object'||!L)return null;const C=ASM_CATS[L.cat];if(!C||C.story)return null;const v=si[L.cat];if(![1,0,-1].includes(v))return null;return L.rp?(v?-v:0):v;}
function asmOwnVote(a,L,c,T){const t0=asmT0(c),t1=asmT0(c+1);return a&&Array.isArray(a.v)?a.v.find(x=>x.c===c&&x.k===L.k&&x.t>=t0&&x.t<t1&&x.t<=T)||null:null;}
function asmSiVote(a,L,c,T){const v=asmSiOf(a,L);if(v===null)return null;const t=Math.max(asmT0(c),Number(a.sit)||0);return t<=T&&t<asmT0(c+1)?{v,t}:null;}
const asmAwayAt=(n,T)=>{const w=n&&n.away;return !!(w&&typeof w.a==='number'&&typeof w.b==='number'&&T>=w.a&&T<w.b);};
function asmSeatVote(r,L,c,recs,T){
  const a=asmA(r.n),t0=asmT0(c),t1=asmT0(c+1),Tm=Math.min(T,t1-1),own=asmOwnVote(a,L,c,T);
  if(own)return {v:own.v,t:own.t,x:own.x,vb:''};
  const px=a&&a.px;
  if(px&&typeof px.u==='string'&&px.u!==r.id){const f=recs.find(x=>x.id===px.u);
    if(f&&asmMemberAt(f.n,Tm)){const fa=asmA(f.n),fv=asmOwnVote(fa,L,c,T)||asmSiVote(fa,L,c,T);
      if(fv){const t=Math.max(fv.t,Number(px.t)||0);if(t<=T&&t<t1)return {v:fv.v,t,vb:'p',pf:f.id};}}}
  const sv=asmSiVote(a,L,c,T);if(sv)return {v:sv.v,t:sv.t,vb:'s'};
  if(asmAwayAt(r.n,Tm))return {v:0,t:Math.max(t0,r.n.away.a),vb:'h'};
  return null;
}
function asmTally(L,c,recs,T,D){
  const t0=asmT0(c),t1=asmT0(c+1),Tm=Math.min(T,t1-1),rows=[],sw=asmSways(recs,L,c);let y=0,no=0,shown=0;
  for(const r of recs){if(!asmMemberAt(r.n,Tm))continue;const v=asmSeatVote(r,L,c,recs,T);
    const del=!!(D&&D.id===r.id),w=del?asmDW(D.k):1,row={id:r.id,n:r.n,me:!!r.me,v:v?v.v:0,t:v?v.t:0,w,del};if(v&&v.x)row.x=asmClean(v.x,ASM_WHY);
    if(v&&v.vb){row.vb=v.vb;if(v.pf)row.pf=v.pf;}
    rows.push(row);if(v){if(v.v>0)y+=w;else if(v.v<0)no+=w;}}
  for(const x of asmNpcs(Tm)){let nv=asmNpcVote(x,L,c);const s=sw.get(x.id);if(s&&s.t<nv.t)nv={...nv,v:s.v};const on=nv.t<=T;if(on)shown++;rows.push({id:x.id,n:x,npc:true,v:on?nv.v:null,t:nv.t,w:ASM_NPC_W,...(s&&s.ex&&s.t<nv.t?{sw:s.by}:{})});if(on){if(nv.v>0)y+=ASM_NPC_W;else if(nv.v<0)no+=ASM_NPC_W;}}
  y=Math.round(y*100)/100;no=Math.round(no*100)/100;
  /* a condemnation, and a resolution the Delegate has vetoed, needs two votes for every one against. On a tie the
     Delegate's vote decides: For carries it (the casting vote) */
  const vt=asmVetoOf(recs,L,c),two=asmTg(L.cat)==='x'||asmTg(L.cat)==='s'||!!vt,dr=D?rows.find(r=>r.id===D.id):null;
  const cast=!two&&y>0&&Math.abs(y-no)<1e-9&&!!(dr&&dr.t&&dr.v>0);
  return {rows,y,n:no,ok:two?y>no&&y>=2*no:y>no||cast,shown,...(vt?{vt:vt.by}:{}),...(cast?{cv:D.id}:{})};
}
/* the Delegate's veto of the resolution L at the vote (asm.vt {c, k, t} on its record, kept by the server, which lets only
   the Delegate cast one, once in ASM_VETO cycles) */
function asmVetoOf(recs,L,c){for(const r of recs||[]){const a=asmA(r.n),v=a&&a.vt;if(v&&v.c===c&&v.k===L.k)return {by:r.id,t:v.t};}return null;}
/* ── emergency sessions: once in ASM_EM_GAP the Delegate puts a queued proposal to a vote of ASM_EM_LEN beside the
   cycle's own (asm.em on its record, kept by the server, which makes it close before the cycle does). It is counted like
   any other vote; what it passes enters the rulebook when the cycle closes, just before the cycle's own resolution
   (asmBookStep reads the finished one from L.em) ── */
function asmEmOf(c,recs){
  let best=null,by='';
  for(const r of recs||[]){const a=asmA(r.n),e=a&&a.em;if(!e||e.c!==c||!asmKeyOk(e.k)||!(e.t1>e.t0)||!ASM_CATS[e.cat])continue;
    if(best&&(e.t0>best.et0||(e.t0===best.et0&&asmCmp(r.id,by)>0)))continue;by=r.id;
    best=Object.assign({c,k:e.k,ti:asmClean(e.ti,ASM_TI),tx:asmClean(e.tx,ASM_TX),cat:e.cat,g:e.g?1:0,by:e.by,bn:asmClean(e.bn,40),w:'e',lt:e.t0,et0:e.t0,et1:e.t1,cd:r.id},e.rp?{rp:e.rp,rt:asmClean(e.rt,ASM_TI)}:{});}
  return best;
}
function asmEmTally(E,c,recs,T,D){return asmTally(E,c,recs,Math.min(T,E.et1-1),D);}
/* the keys put to an emergency vote, which the cycle's own pick passes over */
function asmEmKeys(recs){const s=new Set();for(const r of recs||[]){const a=asmA(r.n),e=a&&a.em;if(e&&asmKeyOk(e.k))s.add(e.k);}return s;}
/* ── the Delegate's order of the day: once a cycle, one boost for every member (asm.od {c, o, t} on the record of the
   Delegate or the Vice-Delegate standing in; the earliest of a cycle stands) ── */
/* the orders of the day: what each gives every member for the rest of the cycle (game: asmOrderEcon, asmOrderMood,
   asmOrderTrade below the engine) */
const ASM_ORDERS={
  markets:{n:'Open the markets',d:'Income +3% for every member',prosper:0.03},
  harvest:{n:'Bring in the harvest',d:'Population growth +2% for every member',growth:0.02},
  festival:{n:'A regional holiday',d:'City mood +3 in every member’s cities',mood:3},
  envoys:{n:'Trade envoys abroad',d:'Computer nations trade on 5% better terms with every member',trade:0.95},
  muster:{n:'Stand to arms',d:'Army strength +3% for every member',army:0.03}
};
function asmOrderAt(recs,T){
  const c=asmCyc(T);let best=null;
  for(const r of recs||[]){const a=asmA(r.n),o=a&&a.od;if(!o||o.c!==c||typeof o.o!=='string'||!(o.t<=T))continue;if(!best||o.t<best.t||(o.t===best.t&&asmCmp(r.id,best.by)<0))best={c,o:o.o,t:o.t,by:r.id};}
  return best;
}
/* ── the regional cabinet: the posts the Delegate fills (asm.cb {v, e, h} on its record): Vice-Delegate, Envoy and
   Herald. A post holds while its holder is a member present, and lapses with the Delegate who filled it ── */
const ASM_POSTS={v:'Vice-Delegate',e:'Envoy',h:'Herald'};
function asmCabinetAt(recs,T,D){
  const out={v:'',e:'',h:''};if(!D)return out;const a=asmA(D.r.n),cb=a&&a.cb;if(!cb||typeof cb!=='object')return out;const used=new Set([D.id]);
  for(const p of Object.keys(ASM_POSTS)){const id=cb[p];if(typeof id!=='string'||used.has(id))continue;const r=(recs||[]).find(x=>x.id===id);if(!r||!asmMemberAt(r.n,T)||asmAbsentAt(r.n,T)||r.n.gu)continue;out[p]=id;used.add(id);}
  return out;
}
/* away: a Delegate the server has not seen save for ASM_AWAY; the Vice-Delegate then uses its powers at home */
const asmDelAway=(D,T)=>!!(D&&D.r&&D.r.n&&D.r.n.lastSave>0&&T-D.r.n.lastSave>=ASM_AWAY);
/* how many resolutions the rulebook holds when cycle c closes: ASM_BOOK, and one more in a region whose Hall of Edicts had
   opened by then (asmBookPlus, set by the hall; tools/build-civic.mjs gives the server's engine its own, from the hall's records) */
let asmBookPlus=c=>false;
function asmBookMax(c){let p=false;try{p=!!asmBookPlus(c);}catch(e){p=false;}return ASM_BOOK+(p?1:0);}
/* the rulebook: the resolutions in force, at most ASM_BOOK and one a category. A passed resolution enters it, and
   pushes out one of the same category (s, superseded) and then, past ASM_BOOK, the oldest (o, retired); a passed repeal
   takes its resolution out (r). A finished cycle's lock keeps the book as it left it (bk) and what went (bx). */
function asmBookStep(bk,L){
  let b=Array.isArray(bk)?bk.slice():[];const bx=[];
  if(!L||!L.f)return {bk:b,bx};
  /* what the cycle's emergency session passed goes in first (L.em, kept on the lock when the cycle closes) */
  for(const E of Array.isArray(L.em)?L.em:[])b=asmBookOne(b,E,L.c,bx);
  return {bk:asmBookOne(b,L,L.c,bx),bx};
}
function asmBookOne(b,L,c,bx){
  if(!L||!L.ok||!L.k||asmTg(L.cat)||asmRd(L.cat)||ASM_CATS[L.cat]?.story)return b;
  if(L.rp){const i=b.findIndex(e=>e.k===L.rp);if(i>=0){bx.push({k:b[i].k,ti:b[i].ti,w:'r'});b.splice(i,1);}return b;}
  for(const e of b)if(e.cat===L.cat)bx.push({k:e.k,ti:e.ti,w:'s'});
  b=b.filter(e=>e.cat!==L.cat);
  b.push({k:L.k,c,ti:L.ti,tx:L.tx||'',cat:L.cat,g:L.g?1:0,by:L.by,bn:L.bn||''});
  while(b.length>asmBookMax(c)){const e=b.shift();bx.push({k:e.k,ti:e.ti,w:'o'});}
  return b;
}
/* the book in force during cycle c (as cycle c-1 left it): the latest finished lock that keeps one, and the cycles
   finished after it folded in. Before any lock kept one, the book starts from the outcomes the locks still hold. */
function asmBookAt(c,L){
  const F=[...L.values()].filter(x=>x&&x.f&&x.c<c).sort((a,b)=>a.c-b.c);
  let i=F.length-1;while(i>=0&&!Array.isArray(F[i].bk))i--;
  let bk=i>=0?F[i].bk.slice():[];
  for(let j=i+1;j<F.length;j++)bk=asmBookStep(bk,F[j]).bk;
  return bk;
}
/* the outcome of a finished cycle: the earliest recorded one, or the count from the records */
function asmFinal(c,recs,L){
  let best=null;
  for(const r of recs)for(const h of (r.n.asm&&r.n.asm.h)||[])if(h.r===REG.id&&h.c===c&&(!best||h.f<best.f||(h.f===best.f&&asmCmp(r.id,best._id)<0)))best=Object.assign({},h,{_id:r.id});
  if(best)return best;
  const R=asmPickFor(c,recs,L);if(!R)return null;
  const T=asmT0(c+1)-1,D=asmDel(recs,T),V=asmTally(R,c,recs,T,D);
  return Object.assign({},R,{r:REG.id,y:V.y,n:V.n,ok:V.ok?1:0,f:0});
}
/* everything the pages need, memoised by the records and the minute */
let asmMemo={k:'',v:null},asmDrawn='';
function asmState(now,me){
  now=now||Date.now();const mine=me===undefined||me===S.nation;if(me===undefined)me=S.nation;
  const c=asmCyc(now),recs=asmRecs(me);
  const base=mine?[REG.id,c,npcRev,S.mode,S.uid||'',...recs.map(r=>r.id+':'+(r.n.updatedAt||0))].join('|'):'';
  const k=base+'|'+Math.floor(now/60000);
  if(mine&&asmMemo.k===k)return asmMemo.v;
  const L=asmLocks(recs),cur=asmPickFor(c,recs,L),DD=asmDelegateAt(recs,now),D=DD.D,V=cur?asmTally(cur,c,recs,now,D):null;
  const E=asmEmOf(c,recs),EV=E?asmEmTally(E,c,recs,now,now<E.et1?D:asmDel(recs,E.et1-1)):null;
  const v={c,t0:asmT0(c),t1:asmT0(c+1),now,recs,L,cur,locked:L.has(c),D,DD,V,E,EV,od:asmOrderAt(recs,now),cab:asmCabinetAt(recs,now,D),away:asmDelAway(D,now),sig:hash(base)+':'+(V?V.shown:0)+':'+(EV?EV.shown:0)};
  if(mine)asmMemo={k,v};
  return v;
}
/* proposals waiting for the next vote, and the state of each */
function asmQueue(st){
  const {c,recs,L,cur,D,now}=st,done=new Set(),E=st.E,emk=asmEmKeys(recs);for(const [cc,x] of L)if(cc<c)done.add(x.k);
  const all=[],bk=asmBookAt(c,L);
  for(const r of recs){const a=asmA(r.n),p=a&&a.p;if(!p)continue;const k=asmPKey(r.id,p),cp=asmCyc(p.t);
    /* moot: a repeal whose resolution has left the rulebook (asmPickRaw passes it over); em: at an emergency vote */
    const status=cur&&cur.k===k?'vote':E&&E.k===k&&now<E.et1?'em':done.has(k)||emk.has(k)?'done':cp<c+1-ASM_LAPSE?'lapsed':!asmMemberAt(r.n,now)?'out':p.rp&&!bk.some(e=>e.k===p.rp)?'moot':asmTg(p.c)&&asmTgWhy(p.tg,asmTg(p.c),recs,now,r.id,st.L)?'moot':'queue';
    all.push({r,p,k,cp,status,sup:asmSupAt(recs,k,r.id,now+1)});}
  /* the computer nations' motions after a fall: npc, which no member supports or sends back */
  for(const x of asmFallMotions(recs,now)){const cp=asmCyc(x.p.t),k=x.k;
    all.push({r:x.r,p:x.p,k,cp,sup:x.np,npc:1,status:cur&&cur.k===k?'vote':done.has(k)?'done':cp<c+1-ASM_LAPSE?'lapsed':asmTgWhy(x.p.tg,'x',recs,now,x.r.id,st.L)?'moot':'queue'});}
  const ag=D&&asmA(D.r.n)&&asmA(D.r.n).a,pick=ag&&ag.c===c+1&&all.some(x=>x.k===ag.k&&x.status==='queue')?ag.k:'';
  const q=all.filter(x=>x.status==='queue').sort((a,b)=>(b.k===pick)-(a.k===pick)||b.sup.length-a.sup.length||a.p.t-b.p.t||asmCmp(a.r.id,b.r.id));
  return {q,all,pick,mine:all.find(x=>x.r.me)||null};
}
/* the region's past resolutions, as recorded in its members' records */
function asmHistory(st,max){
  const m=new Map();
  for(const r of st.recs)for(const h of (r.n.asm&&r.n.asm.h)||[]){if(h.r!==REG.id||h.c>=st.c)continue;const b=m.get(h.c);if(!b||h.f<b.f||(h.f===b.f&&asmCmp(r.id,b._id)<0))m.set(h.c,Object.assign({},h,{_id:r.id}));}
  return [...m.values()].sort((a,b)=>b.c-a.c).slice(0,max||ASM_HMAX);
}
/* ready: the shared records have arrived (or there are none to wait for) */
const ASM_BOOT=Date.now();
function asmReady(){
  if(S.worldAll)return true;
  if(S.mode==='local'&&!(window.claude&&typeof window.claude.use==='function'))return true;
  return S.mode==='local'&&Date.now()-ASM_BOOT>20000;
}
/* a member's own Assembly record, with the region-bound part reset when it belongs to another region.
   st: when this nation first took part, so that a nation older than the Assembly is not handed the
   outcomes of cycles from before it existed */
/* what a record keeps when it moves region: its past resolutions, terms as Delegate, when it first took part, the
   resolutions it follows (f: lifted in the new region, where they are not in force), whether it has known the
   rulebook (fv) and its attendance (vs) */
const ASM_KEEP=['h','d','st','f','fv','vs'],ASM_FMAX=12;
function asmKeep(a){const o={};for(const k of ASM_KEEP)if(a&&k in a)o[k]=a[k];return o;}
function asmOwn(n){
  let a=n.asm;if(!a||typeof a!=='object'||Array.isArray(a))a=n.asm={};
  if(a.r!==REG.id){const keep=asmKeep(a);for(const k of Object.keys(a))delete a[k];Object.assign(a,keep);a.r=REG.id;}
  if(!Array.isArray(a.h))a.h=[];if(!Array.isArray(a.d))a.d=[];if(!Array.isArray(a.e))a.e=[];if(!Array.isArray(a.s))a.s=[];if(!Array.isArray(a.v))a.v=[];if(!Array.isArray(a.f))a.f=[];
  return a;
}
function asmPrune(a,now,c){
  a.e=a.e.filter(e=>!e.w||now-e.w<ASM_TOMB).slice(-ASM_EMAX);
  a.s=a.s.filter(s=>(!s.w||now-s.w<ASM_TOMB)&&now-s.t<(ASM_LAPSE+2)*ASM_P).slice(-ASM_SMAX);
  a.v=a.v.filter(v=>v.c>=c-4).slice(-5);
  a.h=a.h.slice(-ASM_HMAX);a.h.forEach((h,i)=>{if(i<a.h.length-ASM_HTX){delete h.tx;delete h.k;delete h.lt;delete h.w;}});
  a.d=a.d.slice(-8);
  if(Array.isArray(a.f))a.f=a.f.slice(-ASM_FMAX);
  if(a.a&&a.a.c<c)delete a.a;
  for(const k of ['e','s','v','f'])if(Array.isArray(a[k])&&!a[k].length)delete a[k];
}
const asmLockOf=(L,now)=>Object.assign({c:L.c,k:L.k,ti:L.ti,tx:L.tx,cat:L.cat,g:L.g?1:0,by:L.by,bn:L.bn,w:L.w,lt:L.lt||now},L.rp?{rp:L.rp,rt:L.rt||''}:{},L.tg?{tg:L.tg,tn:L.tn||''}:{},L.bf?{bf:L.bf,bfn:L.bfn||''}:{},L.dy?{dy:{m:L.dy.m,d:L.dy.d}}:{},L.ta&&L.tb?{ta:L.ta,tb:L.tb,tan:L.tan||'',tbn:L.tbn||''}:{},L.dt?{dt:L.dt}:{});
/* what a member reads once a resolution is decided */
function asmResultText(h,n,bound){
  const t=`“${h.ti}”`,sc=`${asmVotes(h.ok?h.y:h.n)} to ${asmW(h.ok?h.n:h.y)}`;
  if(h.cat==='exilepetition')return h.ok?`The Assembly passed ${t}, ${sc}. The server grants Free Haalesh its seven-hex homeland. The rulebook and members’ laws stay as they were.`:`The Assembly rejected ${t}, ${sc}. No nation is created and no borders change.`;
  if(h.tg&&asmTg(h.cat))return asmMarkResult(h,n);
  if(asmRd(h.cat))return h.ok?`The Assembly passed ${t}, ${sc}: ${asmRdWhat(h)}.`:`The Assembly rejected ${t}, ${sc}. The region stays as it was.`;
  if(!h.ok)return `The Assembly rejected ${t}, ${sc}. Nothing changes.`;
  if(h.rp)return `The Assembly passed ${t}, ${sc}: “${h.rt||'the resolution'}” leaves the rulebook${h.m?`, and what it asked of ${n.name} is lifted`:''}.`;
  if(!h.m)return `The Assembly passed ${t}, ${sc}. ${n.name} is not a member, so it is not bound.`;
  if(bound===false)return `The Assembly passed ${t}, ${sc}. It has already left the rulebook, so it does not bind ${n.name}.`;
  const items=asmFxItems(h.cat,h.g).filter(x=>!x.law).map(x=>x.t);
  return `The Assembly passed ${t}, ${sc}, and it enters the rulebook. ${n.name} follows it while it is in force: ${items.join(', ')}.${h.g&&h.pn?' '+asmLawNote(h.cat,h.pn):''}`.trim();
}
/* a resolution in force bound to this nation: what it did to the census and the budget, so lifting it undoes that */
function asmBind(n,e,now){
  const s0=Object.assign({},n.s),b0=Object.assign({},n.budget||{}),pn=asmApply(n,e.cat,e.g),ds={},db={};
  for(const k of Object.keys(n.s))if(typeof s0[k]==='number'&&Math.abs(n.s[k]-s0[k])>1e-9)ds[k]=Math.round((n.s[k]-s0[k])*1000)/1000;
  for(const k of Object.keys(n.budget||{}))if(Math.abs((n.budget[k]||0)-(b0[k]||0))>1e-9)db[k]=Math.round(((n.budget[k]||0)-(b0[k]||0))*1000)/1000;
  const f={k:e.k,c:e.c,r:REG.id,cat:e.cat,g:e.g?1:0,t:now,ti:asmClean(e.ti,ASM_TI)};
  if(Object.keys(ds).length)f.ds=ds;if(Object.keys(db).length)f.db=db;if(pn)f.pn=pn;
  return f;
}
/* lift it: take back what it did. One bound before the rulebook kept that (old) has its nominal effects taken back.
   A law it made stays: the nation may repeal it like any other */
function asmLift(n,f){
  if(f.ds||f.db){
    for(const k of Object.keys(f.ds||{}))if(typeof n.s[k]==='number')n.s[k]=clamp(n.s[k]-f.ds[k],0,100);
    if(f.db&&n.budget){for(const k of Object.keys(f.db))n.budget[k]=clamp((n.budget[k]||0)-f.db[k],0,60);normBudget(n.budget);}
    return;
  }
  const e=asmFx(f.cat,f.g),neg={};
  for(const k of Object.keys(e)){if(k==='b'){neg.b={};for(const bk of Object.keys(e.b))neg.b[bk]=-e.b[bk];}else neg[k]=-e[k];}
  applyEffects(n,neg);
}
/* why a resolution has left the rulebook, from the lock of the cycle that took it out (bx) */
function asmGone(L,k){for(const x of [...L.values()].sort((a,b)=>b.c-a.c))for(const g of x.bx||[])if(g.k===k)return {w:g.w,by:x};return null;}
function asmLiftText(f,n,inside,st){
  const t=`“${f.ti||'A resolution'}”`;
  if(f.r&&f.r!==REG.id)return `${t}, in the rulebook of the ${regName(f.r)} Assembly, no longer binds ${n.name}: what it asked is lifted.`;
  if(!inside)return `${t} no longer binds ${n.name}, which has no seat in the Assembly: what it asked is lifted.`;
  const g=asmGone(st.L,f.k);
  const why=!g?'has left the rulebook':g.w==='r'?`was repealed by Resolution No. ${asmNo(g.by.c)}`:g.w==='s'?`was replaced by “${g.by.ti}”`:`retired from the rulebook when “${g.by.ti}” passed`;
  return `${t} ${why}. What it asked of ${n.name} is lifted.`;
}
/* attendance: votes cast in the counts this nation sat through, and the run of them unbroken (vs {n, s, b, lc}) */
function asmCount(a,c,mem,voted){
  const v=a.vs&&typeof a.vs==='object'?a.vs:(a.vs={n:0,s:0,b:0,lc:-1});
  if(mem&&voted){v.n=(v.n||0)+1;v.s=(v.lc===c-1?v.s||0:0)+1;v.b=Math.max(v.b||0,v.s);}else v.s=0;
  v.lc=c;
}

/* ── saving: the lock, outcomes recorded once, the rulebook bound and lifted, attendance, the Delegate's chair ── */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name)return [];
  if((n.reg||REG.id)!==REG.id){if(n.asm&&n.asm.r&&n.asm.r!==n.reg)n.asm=asmKeep(n.asm);return [];}
  const a=asmOwn(n);if(!a.st)a.st=now;
  if(!asmReady()){asmPrune(a,now,asmCyc(now));return [];}
  const st=asmState(now,n),out=[],me=myId();
  if(st.cur&&(!a.cur||a.cur.c!==st.c||a.cur.k!==st.cur.k))a.cur=asmLockOf(st.cur,now);
  const bk=asmBookAt(st.c,st.L);
  /* the first save that knows the rulebook: a resolution in it that this nation followed under the old rule (applied
     once when it passed) counts as bound already, so nothing applies twice */
  if(!a.fv){for(const e of bk)if(!a.f.some(f=>f.k===e.k)&&a.h.some(h=>h.r===REG.id&&h.c===e.c&&h.ok&&h.m&&!h.rp))a.f.push({k:e.k,c:e.c,r:REG.id,cat:e.cat,g:e.g?1:0,t:now,ti:asmClean(e.ti,ASM_TI),old:1});a.fv=1;}
  const arr=Math.max(asmArr(n),a.st),from=Math.max(st.c-ASM_BACK,asmCyc(arr)),rec=[];
  for(let c=from;c<st.c;c++){
    if(asmT0(c+1)<=arr||a.h.some(h=>h.r===REG.id&&h.c===c))continue;
    const O=asmFinal(c,st.recs,st.L);if(!O)continue;
    const mem=asmMemberAt(n,asmT0(c+1)-1),mv=mem?asmHookVote(a,O,c,st):null;
    const e={c,r:REG.id,k:O.k,ti:O.ti,tx:O.tx||'',cat:O.cat,g:O.g?1:0,by:O.by,bn:O.bn,w:O.w||'n',lt:O.lt||now,y:O.y,n:O.n,ok:O.ok?1:0,f:O.f||now,at:now,m:mem?1:0};
    if(O.rp){e.rp=O.rp;if(O.rt)e.rt=asmClean(O.rt,ASM_TI);}
    if(O.tg&&asmTg(O.cat)){e.tg=O.tg;e.tn=asmClean(O.tn,40);}
    if(asmRd(O.cat)){if(O.bf){e.bf=O.bf;e.bfn=asmClean(O.bfn,40);}if(asmDyOk(O.dy))e.dy={m:O.dy.m,d:O.dy.d};if(O.ta&&O.tb){e.ta=O.ta;e.tb=O.tb;e.tan=asmClean(O.tan,40);e.tbn=asmClean(O.tbn,40);}}
    if(mv&&[-1,0,1].includes(mv.v)){e.mv=mv.v;if(mv.x&&!mv.vb)e.mx=1;if(mv.vb)e.mb=mv.vb;}
    asmCount(a,c,mem,!!mv);
    a.h.push(e);a.h.sort((x,y)=>x.c-y.c);rec.push(e);
  }
  /* the rulebook: a member follows every resolution in it; what has left it, or everything for a nation without a seat,
     is lifted. The census before and after goes with the newest outcome, for its result card */
  const inside=asmMemberAt(n,now),want=new Set(inside?bk.map(e=>e.k):[]),s0=Object.assign({},n.s),notes=[],newest=rec[rec.length-1],fresh=now-(n.founded||0)<120000;
  let joined=0;
  for(const f of a.f.slice())if(!want.has(f.k)){asmLift(n,f);a.f=a.f.filter(x=>x!==f);if(!newest||!newest.rp||newest.rp!==f.k)notes.push(asmLiftText(f,n,inside,st));}
  for(const e of bk){if(!want.has(e.k)||a.f.some(f=>f.k===e.k))continue;const f=asmBind(n,e,now);a.f.push(f);
    const h=rec.find(x=>x.k===e.k);if(h){if(f.pn)h.pn=f.pn;}else if(fresh)joined++;else notes.push(`“${e.ti}” is in the rulebook, so ${n.name} follows it: ${asmFxItems(e.cat,e.g).filter(x=>!x.law).map(x=>x.t).join(', ')}.${e.g&&f.pn?' '+asmLawNote(e.cat,f.pn):''}`);}
  /* a nation just founded takes on the whole rulebook at once: one line that says what that is, not a toast a law */
  if(joined)notes.push(`${n.name} has a seat in the ${REGION} Assembly. ${joined===1?'One law it passed is':joined+' laws it passed are'} already in force, and ${n.name} follows ${joined===1?'it':'them'}. The Assembly page has the rulebook.`);
  if(newest){const dx=[];for(const k of Object.keys(n.s))if(typeof s0[k]==='number'&&Math.abs(n.s[k]-s0[k])>=0.05)dx.push([k,Math.round(s0[k]*10)/10,Math.round(n.s[k]*10)/10]);if(dx.length)newest.dx=dx.slice(0,8);}
  if(!fresh)for(const e of rec)out.push(asmResultText(e,n,e.ok&&!e.rp&&e.m?a.f.some(f=>f.k===e.k):undefined));
  out.push(...notes);
  const isD=!!(st.D&&st.D.id===me),ld=a.d.filter(x=>x.r===REG.id).pop();
  if(isD&&!(ld&&ld.on)){a.d.push({t:now,r:REG.id,on:1});if(!fresh)out.push(`${n.name} is now the Delegate of the ${REGION} Assembly, with ${st.D.k} ${st.D.k===1?'endorsement':'endorsements'}. Its vote counts ${asmDW(st.D.k)} times and breaks ties, it chooses which proposal goes to the vote next, gives the order of the day, may veto and call emergency sessions, and appoints a cabinet. Your letter of appointment has the details.`);}
  else if(!isD&&ld&&ld.on){a.d.push({t:now,r:REG.id,on:0});out.push(`${n.name} is no longer the Delegate of the ${REGION} Assembly. ${st.D?`${st.D.r.n.name} has the chair.`:'The chair stands empty.'}`);}
  asmPrune(a,now,st.c);
  return out.slice(-3);
});
/* does the own record need a save: a new cycle to lock, an outcome to record, a change of Delegate */
function asmDue(n,now){
  if(!n||(n.reg||REG.id)!==REG.id)return false;
  const st=asmState(now),a=asmA(n);
  if(st.cur&&(!a||!a.cur||a.cur.c!==st.c||a.cur.k!==st.cur.k))return true;
  const h=(n.asm&&n.asm.h)||[],arr=Math.max(asmArr(n),(n.asm&&n.asm.st)||now);
  for(let c=Math.max(st.c-ASM_BACK,asmCyc(arr));c<st.c;c++)if(asmT0(c+1)>arr&&!h.some(x=>x.r===REG.id&&x.c===c))return true;
  const ld=((n.asm&&n.asm.d)||[]).filter(x=>x.r===REG.id).pop(),isD=!!(st.D&&st.D.id===myId());
  return isD!==!!(ld&&ld.on);
}
let asmAutoAt=0;
function asmTick(){
  try{
    const n=S.nation;if(!n||S.moving||(n.reg||REG.id)!==REG.id)return;const now=Date.now();
    if(asmReady()&&now-asmAutoAt>30000&&asmDue(n,now)){asmAutoAt=now;commit(clone(S.nation));saveSoon();if(['assembly','nation','region','visit'].includes(S.view))render();return;}
    if(S.view==='assembly'){const st=asmState(now);if(st.sig!==asmDrawn){render();return;}}
    document.querySelectorAll('[data-live="asmclose"]').forEach(el=>{el.textContent=fmtWait(Math.max(0,+el.dataset.t-now));});
  }catch(e){}
}
setInterval(()=>{if(!document.hidden)asmTick();},5000);/* not in a background tab (quiet tabs) */

/* ── what a record keeps, checked: other players' records are not to be trusted ── */
NORM_HOOKS.push((n,d)=>{
  const a=d&&d.asm;if(!a||typeof a!=='object'||Array.isArray(a))return;
  const reg=typeof d.reg==='string'&&REG_BY_ID[d.reg]?d.reg:'meridian',lim=Date.now()+DAY;/* a day's leeway for clocks that run fast */
  const tm=v=>typeof v==='number'&&isFinite(v)&&v>0&&v<=lim,int=v=>Number.isInteger(v)&&v>=0&&v<1e6,num=(v,lo,hi)=>typeof v==='number'&&isFinite(v)?clamp(Math.round(v*100)/100,lo,hi):lo;
  const res=(x,needLt)=>{if(!x||typeof x!=='object'||!int(x.c)||(needLt&&!asmKeyOk(x.k))||!ASM_CATS[x.cat])return null;const ti=asmClean(x.ti,ASM_TI);if(!ti)return null;
    const o={c:x.c,k:x.k,ti,tx:asmClean(x.tx,ASM_TX),cat:x.cat,g:x.g?1:0,by:asmIdOk(x.by)?x.by:'',bn:asmClean(x.bn,40),w:['d','s','n'].includes(x.w)?x.w:'n',lt:tm(x.lt)?x.lt:0};
    if(asmKeyOk(x.rp)){o.rp=x.rp;const rt=asmClean(x.rt,ASM_TI);if(rt)o.rt=rt;}
    if(asmTg(o.cat)&&asmIdOk(x.tg)){o.tg=x.tg;o.tn=asmClean(x.tn,40);}
    if(asmRd(o.cat)){if(asmIdOk(x.bf)){o.bf=x.bf;o.bfn=asmClean(x.bfn,40);}if(asmDyOk(x.dy))o.dy={m:x.dy.m,d:x.dy.d};if(asmIdOk(x.ta)&&asmIdOk(x.tb)&&x.ta!==x.tb){o.ta=x.ta;o.tb=x.tb;o.tan=asmClean(x.tan,40);o.tbn=asmClean(x.tbn,40);}}
    if(typeof x.dt==='string'&&/^[A-Za-z0-9]{20}$/.test(x.dt))o.dt=x.dt;
    if(needLt&&(o.lt<asmT0(o.c)||o.lt>=asmT0(o.c+1)))return null;if(!o.by)return null;return o;};
  const o={};
  if(Array.isArray(a.h))o.h=a.h.slice(-ASM_HMAX*2).map(h=>{const r=res(h,false);if(!r||typeof h.r!=='string'||!REG_BY_ID[h.r]||!tm(h.f)||h.f<asmT0(h.c+1))return null;
    Object.assign(r,{r:h.r,y:num(h.y,0,1000),n:num(h.n,0,1000),ok:h.ok?1:0,f:h.f,at:tm(h.at)?h.at:h.f,m:h.m?1:0});
    if(typeof h.pn==='string'&&/^(law|had|x:[A-Za-z]{1,40})$/.test(h.pn))r.pn=h.pn;if(!r.tx)delete r.tx;
    /* the nation's own vote (mv), whether it gave a reason (mx) and the census before and after (dx [stat, from, to]) */
    if([-1,0,1].includes(h.mv))r.mv=h.mv;if(h.mx)r.mx=1;if(['p','s','h'].includes(h.mb))r.mb=h.mb;
    if(Array.isArray(h.dx)){const dx=h.dx.filter(x=>Array.isArray(x)&&STATS[x[0]]&&typeof x[1]==='number'&&typeof x[2]==='number').slice(0,8).map(x=>[x[0],num(x[1],0,100),num(x[2],0,100)]);if(dx.length)r.dx=dx;}
    if(asmKeyOk(h.k)){if(!tm(h.lt))r.lt=r.f;}else{delete r.k;delete r.lt;delete r.w;}return r;}).filter(Boolean).slice(-ASM_HMAX);
  if(tm(a.st))o.st=a.st;
  if(Array.isArray(a.d))o.d=a.d.filter(x=>x&&tm(x.t)&&typeof x.r==='string'&&REG_BY_ID[x.r]).slice(-8).map(x=>({t:x.t,r:x.r,on:x.on?1:0}));
  /* the resolutions in force this nation follows, with what each did to it (asmBind), and its attendance */
  const dmap=(m,lo,hi)=>{if(!m||typeof m!=='object'||Array.isArray(m))return null;const out={};for(const k of Object.keys(m).slice(0,24))if(/^[A-Za-z]{1,24}$/.test(k)&&typeof m[k]==='number'&&isFinite(m[k]))out[k]=clamp(m[k],lo,hi);return Object.keys(out).length?out:null;};
  if(Array.isArray(a.f)){const f=a.f.filter(x=>x&&asmKeyOk(x.k)&&int(x.c)&&ASM_CATS[x.cat]&&typeof x.r==='string'&&REG_BY_ID[x.r]&&tm(x.t)).slice(-ASM_FMAX).map(x=>{
      const r={k:x.k,c:x.c,r:x.r,cat:x.cat,g:x.g?1:0,t:x.t,ti:asmClean(x.ti,ASM_TI)},ds=dmap(x.ds,-100,100),db=dmap(x.db,-60,60);
      if(ds)r.ds=ds;if(db)r.db=db;if(typeof x.pn==='string'&&/^(law|had|x:[A-Za-z]{1,40})$/.test(x.pn))r.pn=x.pn;if(x.old)r.old=1;return r;});
    if(f.length)o.f=f;}
  if(a.fv)o.fv=1;
  if(a.vs&&typeof a.vs==='object'){const v=a.vs;o.vs={n:int(v.n)?v.n:0,s:int(v.s)?v.s:0,b:int(v.b)?v.b:0,lc:Number.isInteger(v.lc)&&v.lc>=-1&&v.lc<1e6?v.lc:-1};if(o.vs.b<o.vs.s)o.vs.b=o.vs.s;}
  if(a.r===reg){
    o.r=reg;
    if(tm(a.o)){o.o=a.o;const ox=asmClean(a.ox,ASM_OX);if(ox)o.ox=ox;}
    if(tm(a.j))o.j=a.j;
    if(Array.isArray(a.e)){const e=a.e.filter(x=>x&&asmIdOk(x.i)&&tm(x.t)).slice(-ASM_EMAX).map(x=>{const r={i:x.i,t:x.t};if(tm(x.w)&&x.w>=x.t)r.w=x.w;return r;});if(e.length)o.e=e;}
    if(Array.isArray(a.s)){const s=a.s.filter(x=>x&&asmKeyOk(x.k)&&tm(x.t)).slice(-ASM_SMAX).map(x=>{const r={k:x.k,t:x.t};if(tm(x.w)&&x.w>=x.t)r.w=x.w;return r;});if(s.length)o.s=s;}
    if(Array.isArray(a.v)){const now=Date.now(),c0=asmCyc(now);const v=a.v.filter(x=>x&&int(x.c)&&x.c>=c0-6&&x.c<=c0+1&&asmKeyOk(x.k)&&[-1,0,1].includes(x.v)&&tm(x.t)&&x.t>=asmT0(x.c)&&x.t<asmT0(x.c+1)).slice(-5).map(x=>{const r={c:x.c,k:x.k,v:x.v,t:x.t},w=asmClean(x.x,ASM_WHY);if(w)r.x=w;return r;});if(v.length)o.v=v;}
    const p=a.p;if(p&&typeof p==='object'&&tm(p.t)&&ASM_CATS[p.c]){const ti=asmClean(p.ti,ASM_TI);if(ti){o.p={t:p.t,c:p.c,g:p.g?1:0,ti,tx:asmClean(p.tx,ASM_TX)};if(tm(p.ed))o.p.ed=p.ed;if(asmKeyOk(p.rp)){o.p.rp=p.rp;const rt=asmClean(p.rt,ASM_TI);if(rt)o.p.rt=rt;}if(asmTg(p.c)&&asmIdOk(p.tg)){o.p.tg=p.tg;o.p.tn=asmClean(p.tn,40);}}}
    if(tm(a.pw))o.pw=a.pw;
    if(a.a&&typeof a.a==='object'&&int(a.a.c)&&asmKeyOk(a.a.k)&&tm(a.a.t))o.a=Object.assign({c:a.a.c,k:a.a.k,t:a.a.t},asmIdOk(a.a.by)?{by:a.a.by}:{});
    if(a.m&&typeof a.m==='object'&&tm(a.m.t)){const x=asmClean(a.m.x,ASM_MSG);if(x)o.m=Object.assign({x,t:a.m.t},asmIdOk(a.m.by)?{by:a.m.by,bp:a.m.bp==='v'?'v':'h'}:{});}
    /* the Delegate's powers (the server keeps them; functions/civic.js): its veto, emergency session, order and cabinet */
    if(a.vt&&typeof a.vt==='object'&&int(a.vt.c)&&asmKeyOk(a.vt.k)&&tm(a.vt.t))o.vt={c:a.vt.c,k:a.vt.k,t:a.vt.t};
    if(a.od&&typeof a.od==='object'&&int(a.od.c)&&ASM_ORDERS[a.od.o]&&tm(a.od.t))o.od={c:a.od.c,o:a.od.o,t:a.od.t};
    if(a.em&&typeof a.em==='object'&&int(a.em.c)&&asmKeyOk(a.em.k)&&tm(a.em.t0)&&tm(a.em.t1)&&ASM_CATS[a.em.cat])o.em=Object.assign({c:a.em.c,k:a.em.k,t0:a.em.t0,t1:a.em.t1,ti:asmClean(a.em.ti,ASM_TI),tx:asmClean(a.em.tx,ASM_TX),cat:a.em.cat,g:a.em.g?1:0,by:asmIdOk(a.em.by)?a.em.by:'',bn:asmClean(a.em.bn,40)},asmKeyOk(a.em.rp)?{rp:a.em.rp,rt:asmClean(a.em.rt,ASM_TI)}:{});
    if(a.cb&&typeof a.cb==='object'){const cb={};for(const q of Object.keys(ASM_POSTS))if(asmIdOk(a.cb[q])){cb[q]=a.cb[q];if(tm(a.cb[q+'t']))cb[q+'t']=a.cb[q+'t'];}if(Object.keys(cb).length)o.cb=cb;}
    const cur=res(a.cur,true);if(cur)o.cur=cur;
  }
  n.asm=o;
});

/* ── actions ── */
function asmNote(t){S.asmMsg=t;}
function asmRefocus(sel){try{const el=document.querySelector(sel);if(el)el.focus({preventScroll:true});}catch(e){}}
function asmEndorse(id,on){return civicAction({op:'endorse',target:id,on});}
function asmSupport(k,on){return civicAction({op:'support',key:k,on});}
/* a vote, with the reason typed beside it (sent each time, so the reason can change with the vote) */
function asmVote(v){
  const st=asmState(),el=document.getElementById('asm-why'),mine=st.V&&st.V.rows.find(r=>r.me),why=asmClean(el?el.value:S.asmWhy!=null?S.asmWhy:(mine&&!mine.vb&&mine.x)||'',ASM_WHY);
  return civicAction({op:'vote',vote:v,cycle:st.c,key:st.cur&&st.cur.k,why}).then(ok=>{if(ok){S.asmWhy=null;render();}else if(S.view!=='assembly'&&S.asmMsg)toast(S.asmMsg);return ok;});
}
function asmDraftProblem(d){
  if(!d.rp&&!ASM_CATS[d.cat])return 'Choose a category.';
  if(!d.rp&&!S.asmEdit&&asmRdBf(asmRd(d.cat))&&!d.bf)return asmRd(d.cat)==='sc'?'Choose the nation whose script the region should write in.':'Choose the nation whose flag the region should fly.';
  if(!d.rp&&!S.asmEdit&&asmRd(d.cat)==='dy'&&!asmDyOk({m:+d.dm,d:+d.dd}))return 'Choose a day of the year: a day and a month.';
  if(!d.rp&&!S.asmEdit&&asmRd(d.cat)==='tl'){const why=tlDraftWhy(d.ta,d.tb,Date.now());if(why)return why;}
  if(!d.rp&&asmTg(d.cat)&&!S.asmEdit){if(!d.tg)return 'Choose the nation the resolution names.';const st=asmState(),why=asmTgWhy(d.tg,asmTg(d.cat),st.recs,Date.now(),myId(),st.L);if(why)return why;}
  const ti=asmClean(d.ti,ASM_TI),tx=asmClean(d.tx,ASM_TX);
  if(ti.length<4)return 'Give the proposal a title of at least four characters.';
  if(tx.length<10)return 'Write a sentence or two on what the resolution does.';
  return '';
}
function asmSubmit(){
  const d=S.asmDraft||{},problem=asmDraftProblem(d);if(problem){S.asmErr=problem;render();return;}
  const mk=!d.rp&&asmTg(d.cat),rd=!d.rp&&asmRd(d.cat);
  return civicAction(Object.assign({op:'propose',title:d.ti,body:d.tx,category:d.cat,strength:d.g&&!mk&&!rd?1:0,edit:!!S.asmEdit},d.rp&&!S.asmEdit?{repeal:d.rp}:{},mk&&!S.asmEdit?{target:d.tg}:{},asmRdBf(rd)&&!S.asmEdit?{banner:d.bf}:{},rd==='dy'&&!S.asmEdit?{month:+d.dm,day:+d.dd}:{},rd==='tl'&&!S.asmEdit?{ends:[d.ta,d.tb]}:{})).then(ok=>{if(ok){S.asmDraft=null;S.asmEdit=false;S.asmErr='';render();}});
}
function asmWithdraw(){return civicAction({op:'withdraw'});}
function asmAgenda(k){return civicAction({op:'agenda',key:k});}
function asmSetMsg(x){return civicAction({op:'message',message:x});}
function asmResign(){const el=document.getElementById('asm-ox');return civicAction({op:'resign',reason:el?el.value:S.asmOx});}
function asmRejoin(){return civicAction({op:'rejoin'});}

document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const act=el.dataset.act;if(!act||act.slice(0,4)!=='asm-')return;
  if(act==='asm-end'){asmEndorse(el.dataset.id,true);return;}
  if(act==='asm-unend'){asmEndorse(el.dataset.id,false);return;}
  if(act==='asm-sup'){asmSupport(el.dataset.k,true);return;}
  if(act==='asm-unsup'){asmSupport(el.dataset.k,false);return;}
  if(act==='asm-vote'){asmVote(+el.dataset.v||0);return;}
  if(act==='asm-vote-adv'){asmVote(+el.dataset.v||0);return;}
  if(act==='asm-end-many'){const ids=String(el.dataset.ids||'').split(',').filter(Boolean);if(ids.length)civicAction({op:'endorseMany',targets:ids});return;}
  if(act==='asm-si'){const d=asmSiDraft(),k=el.dataset.k,v=el.dataset.v;if(!ASM_CATS[k])return;if(v==='')delete d[k];else d[k]=+v;render();asmRefocus(`[data-act="asm-si"][data-k="${k}"][data-v="${v}"]`);return;}
  if(act==='asm-si-adv'){const d=asmSiDraft();for(const k of ASM_SI_KEYS()){const v=asmAdviceCat(S.nation,k);if(v!==null)d[k]=v;}render();asmRefocus('[data-act="asm-si-save"]');return;}
  if(act==='asm-si-clear'){S.asmSi={};render();asmRefocus('[data-act="asm-si-save"]');return;}
  if(act==='asm-si-save'){const si=Object.assign({},asmSiDraft());civicAction({op:'standing',si}).then(ok=>{if(ok){S.asmSi=null;render();}});return;}
  if(act==='asm-px-save'){const sel=document.getElementById('asm-px');civicAction({op:'proxy',target:sel?sel.value:''});return;}
  if(act==='asm-sug'){const k=el.dataset.k,g=+el.dataset.g?1:0;if(!ASM_CATS[k])return;const pool=ASM_RES.filter(r=>r.c===k&&(r.g?1:0)===g),R=pool[0]||ASM_RES.find(r=>r.c===k);S.asmEdit=false;S.asmDraft={cat:k,g,ti:R?R.ti:'',tx:R?R.tx:''};S.asmErr='';render();asmRefocus('#asm-ti');return;}
  if(act==='asm-pick'){asmAgenda(el.dataset.k);return;}
  if(act==='asm-g'){S.asmDraft=Object.assign(asmDraftNow(),{g:+el.dataset.g?1:0});asmPreview();return;}
  if(act==='asm-idea'&&asmRd(asmDraftNow().cat)==='tl'){const d=asmDraftNow(),R=tlIdea(d);if(!R){S.asmErr='Choose the two ends first, then borrow an idea.';render();return;}
    Object.assign(d,{ti:asmClean(R[0],ASM_TI),tx:asmClean(R[1],ASM_TX),g:0});S.asmErr='';render();return;}
  if(act==='asm-idea'&&asmRd(asmDraftNow().cat)){const d=asmDraftNow(),rd=asmRd(d.cat);
    if(asmRdBf(rd)){const r=d.bf&&asmRecs().find(x=>x.id===d.bf),P=rd==='sc'?ASM_RD_SC:ASM_RD_FL;if(!r){S.asmErr='Choose the nation first, then borrow an idea.';render();return;}
      const i=(P.findIndex(x=>asmClean(x[0].split('{N}').join(r.n.name),ASM_TI)===d.ti)+1)%P.length,put=x=>x.split('{N}').join(r.n.name);
      Object.assign(d,{ti:asmClean(put(P[i][0]),ASM_TI),tx:asmClean(put(P[i][1]),ASM_TX),g:0});S.asmErr='';render();return;}
    const pool=rd==='gw'?ASM_RD_GW:ASM_RD_RES.filter(r=>r.c===d.cat),i=(pool.findIndex(r=>r.ti===d.ti)+1)%Math.max(1,pool.length),R=pool[i];
    if(R)Object.assign(d,{ti:R.ti,tx:R.tx,g:0},R.dy?{dm:R.dy.m,dd:R.dy.d}:{});S.asmErr='';render();return;}
  if(act==='asm-idea'&&asmTg(asmDraftNow().cat)){const d=asmDraftNow(),m=asmTg(d.cat),st=asmState(),t=d.tg&&asmTgRec(d.tg,st.recs);
    if(!t){S.asmErr='Choose the nation first, then borrow an idea.';render();return;}
    const pool=ASM_MK_IDEAS[m],i=(pool.findIndex(r=>asmClean(r[0].split('{N}').join(t.n.name),ASM_TI)===d.ti)+1)%pool.length,put=x=>x.split('{N}').join(t.n.name);
    Object.assign(d,{ti:asmClean(put(pool[i][0]),ASM_TI),tx:asmClean(put(pool[i][1]),ASM_TX),g:0});S.asmErr='';render();return;}
  if(act==='asm-idea'){const d=asmDraftNow(),pool=ASM_RES.filter(r=>r.c===d.cat),i=(pool.findIndex(r=>r.ti===d.ti)+1)%Math.max(1,pool.length),R=pool[i]||ASM_RES[0];S.asmDraft=Object.assign(d,{ti:R.ti,tx:R.tx,g:R.g});S.asmErr='';render();return;}
  if(act==='asm-withdraw'){asmWithdraw();return;}
  if(act==='asm-edit'){const m=asmQueue(asmState()).mine;if(m){S.asmEdit=true;S.asmDraft=Object.assign({cat:m.p.c,g:m.p.g,ti:m.p.ti,tx:m.p.tx},m.p.rp?{rp:m.p.rp,rt:m.p.rt||''}:{},m.p.tg?{tg:m.p.tg,tn:m.p.tn||''}:{},m.p.bf?{bf:m.p.bf,bfn:m.p.bfn||''}:{},m.p.dy?{dm:m.p.dy.m,dd:m.p.dy.d}:{});S.asmErr='';render();asmRefocus('#asm-ti');}return;}
  /* the reason beside a vote already cast: the same vote again, with the new reason */
  if(act==='asm-why-save'){const st=asmState(),m=st.V&&st.V.rows.find(r=>r.me);if(m&&m.t)asmVote(m.v);return;}
  /* the repeal of a resolution in the rulebook: a draft on the Proposals tab, its title begun */
  if(act==='asm-repeal'){const st=asmState(),e=asmBookAt(st.c,st.L).find(x=>x.k===el.dataset.k);if(!e)return;
    S.asmEdit=false;S.asmErr='';S.asmDraft={cat:e.cat,g:e.g?1:0,ti:('Repeal of '+e.ti).slice(0,ASM_TI),tx:'',rp:e.k,rt:e.ti};
    ASMX.tab='prop';render();asmxSetTab('prop');asmRefocus('#asm-tx');return;}
  if(act==='asm-rp-no'){S.asmDraft=null;S.asmErr='';render();return;}
  if(act==='asm-cer-ok'){const c=+el.dataset.c;if(Number.isInteger(c))asmCerSee(c);render();asmRefocus('#asmx-tab-vote');return;}
  if(act==='asm-tab'){if(S.view!=='assembly'){ASMX.tab=el.dataset.v;go('assembly');return;}asmxSetTab(el.dataset.v,!el.closest('.asmx-pane'));return;}
  if(act==='asm-arc-more'){asmArcLoad(true);return;}
  if(act==='asm-arc-retry'){ASMX.arc.c=-1;ASMX.arc.err='';asmArcLoad();render();return;}
  if(act==='asm-edit-no'){S.asmEdit=false;S.asmDraft=null;S.asmErr='';render();return;}
  if(act==='asm-resign-ask'){S.asmAsk='resign';render();asmRefocus('#asm-ox');return;}
  if(act==='asm-resign-no'){S.asmAsk=null;render();return;}
  if(act==='asm-resign'){asmResign();return;}
  if(act==='asm-rejoin'){asmRejoin();return;}
  if(act==='asm-msg-clear'){asmSetMsg('');return;}
});
function asmDraftNow(){if(!S.asmDraft)S.asmDraft={cat:'env',g:0,ti:'',tx:''};return S.asmDraft;}
function asmPreview(){
  const d=asmDraftNow(),pv=document.getElementById('asm-fx-prev');if(pv)pv.innerHTML=asmRd(d.cat)?asmRdFx(asmRdDraftL(d)):asmTg(d.cat)?asmMarkPrev(d):asmFxList(d.cat,d.g);
  /* a resolution on a subject the rulebook already covers would replace the one in force */
  const rp=document.getElementById('asm-fx-rep');if(rp){const st=asmState(),on=!asmTg(d.cat)&&!asmRd(d.cat)&&asmBookAt(st.c,st.L).some(e=>e.cat===d.cat);rp.hidden=!on;rp.textContent=on?'The rulebook already holds a resolution on this subject: this one would replace it.':'';}
  document.querySelectorAll('[data-act="asm-g"]').forEach(b=>{const on=+b.dataset.g===(d.g?1:0);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
}
document.addEventListener('input',e=>{
  const el=e.target,f=el&&el.dataset&&el.dataset.asm;if(!f)return;
  if(f==='msg'){S.asmMsgDraft=el.value;return;}
  if(f==='ox'){S.asmOx=el.value;return;}
  if(f==='why'){S.asmWhy=el.value;const b=document.querySelector('[data-act="asm-why-save"]');if(b){const st=asmState(),m=st.V&&st.V.rows.find(r=>r.me);b.disabled=asmClean(el.value,ASM_WHY)===((m&&m.x)||'');}return;}
  const d=asmDraftNow(),was=asmTg(d.cat)+'|'+asmRd(d.cat);d[f]=el.value;S.asmErr='';
  /* what was wrong may be put right by this change: the old error goes from the page too, not only at the next draw */
  {const er=el.closest('#asm-form')&&document.querySelector('#asm-form .err');if(er)er.remove();}
  if(f==='tx'){const c=document.getElementById('asm-tx-n');if(c)c.textContent=el.value.length+' / '+ASM_TX;}
  /* to or from a resolution naming a nation, the form changes its fields */
  if(f==='cat'){if(asmTg(d.cat)+'|'+asmRd(d.cat)!==was){delete d.tg;delete d.tn;delete d.bf;delete d.bfn;delete d.ta;delete d.tb;if(asmTg(d.cat)||asmRd(d.cat))d.g=0;render();asmRefocus('#asm-cat');}else asmPreview();}
  if(f==='tg'||f==='bf'||f==='dm'||f==='dd'||f==='ta'||f==='tb'||(f==='ti'&&asmRd(d.cat)))asmPreview();
});
document.addEventListener('submit',e=>{
  const id=e.target&&e.target.id;if(id!=='asm-form'&&id!=='asm-msg-form')return;e.preventDefault();
  if(id==='asm-form')asmSubmit();
  else{const el=document.getElementById('asm-msg');asmSetMsg(el?el.value:(S.asmMsgDraft||''));}
});

/* ── the Assembly page, in five tabs: the vote, proposals, members, the rulebook and the records ──
   As on Government and Region, every pane is drawn and .asmx[data-tab] shows one, so switching a tab redraws nothing.
   The tabs' wiring (the address #assembly/<tab>, jumps, the tutorial) is at the end of the script. ASMX.arc holds the
   pages of the Book of Resolutions the server has sent (civic op 'book'), ASMX.rc the reply counts of the debates. */
const ASMX_TABS=[['vote','The vote'],['chair','The chair'],['prop','Proposals'],['mem','Members'],['book','Rulebook'],['rec','Records']];
const ASMX={tab:'vote',rc:{},rcAt:{},arc:{list:[],more:false,busy:false,err:'',c:-1,reg:'',next:null}};
const LS_ASM_CER='edictum.asmCer';
function asmFxList(cat,g){const it=asmFxItems(cat,g);return it.length?`<ul class="asm-fx">${it.map(x=>`<li class="${x.law?'law':x.b?'bud':x.up?'up':'down'}">${esc(x.t)}</li>`).join('')}</ul>`:'';}
/* what a repeal takes back: its resolution's effects the other way round (a law it made stays) */
function asmUndoItems(cat,g){
  const C=ASM_CATS[cat];if(!C)return [];const e=asmFx(cat,g),out=[];
  for(const k of Object.keys(e)){if(k==='b'||!STATS[k])continue;out.push({t:`${STATS[k].n} ${e[k]>0?'−':'+'}${Math.abs(e[k])}`,up:e[k]<0});}
  if(e.b)for(const bk of Object.keys(e.b)){const B=BUDGET.find(x=>x[0]===bk);if(B)out.push({t:`${e.b[bk]>0?'less':'more'} spent on ${B[2]}`,up:e.b[bk]<0,b:1});}
  return out;
}
function asmUndoList(cat,g){const it=asmUndoItems(cat,g);return it.length?`<ul class="asm-fx">${it.map(x=>`<li class="${x.b?'bud':x.up?'up':'down'}">${esc(x.t)}</li>`).join('')}</ul>`:'';}
function asmWho(id,name){const x=asmRecs().find(r=>r.id===id);if(x)return nationLink(x.id,x.n.name,x.me);if(NPC_BY_ID[id])return nationLink(id,NPC_BY_ID[id].name,false);return esc(name||'a former member');}
function asmFlag(n){return n&&n.flag?`<span class="mflag">${flagSVG(n.flag,'Flag of '+n.name)}</span>`:'';}
/* an absent member with at least the Delegate's endorsements: the reason the chair is someone else's */
function asmAbsentNote(st){
  const D=st.D,o=[...st.DD.info.values()].filter(x=>x.ab&&x.k>0&&x.r&&(!D||x.k>=D.k)).sort((a,b)=>b.k-a.k)[0];
  return o?`<p class="hint asm-abs">${esc(o.r.n.name)} holds ${o.k} ${o.k===1?'endorsement':'endorsements'}, but has not been seen for ${Math.round(ASM_ABSENT/DAY)} days, so it cannot hold the chair.</p>`:'';
}
function asmDelBanner(st,now){
  const D=st.D,me=myId();
  if(!D)return `<section class="asm-del none"><div class="asm-del-b"><p class="eyebrow">Delegate of the Assembly</p><h2 class="asm-del-n">The chair stands empty</h2><p class="muted">No member present has a single endorsement. Endorse a member you trust, or win over a computer nation: each backs the player it likes best once its affinity reaches ${ASM_AFF}.</p>${asmAbsentNote(st)}</div></section>`;
  const n=D.r.n,a=asmA(n),msg=a&&a.m?a.m.x:'',mine=D.id===me,since=asmTermsOf(n,D.id).filter(x=>x.r===REG.id&&!x.f).pop();
  const mby=a&&a.m&&a.m.by?`<p class="hint asm-msg-by">Posted by ${a.m.bp==='v'?'the Vice-Delegate':'the Herald'}, ${asmWho(a.m.by,asmNm(a.m.by))}.</p>`:'';
  const form=asmMayVoice(st)?`<form id="asm-msg-form" class="asm-msg-form" novalidate><label class="lbl" for="asm-msg">Your message to the region</label><div class="name-row"><input class="input" id="asm-msg" data-asm="msg" maxlength="${ASM_MSG}" placeholder="A word from the chair…" value="${esc(S.asmMsgDraft!=null?S.asmMsgDraft:msg)}" autocomplete="off"><button class="btn" type="submit">Post</button></div><p class="hint">${mine?'':`As ${asmStandIn(st)?'Vice-Delegate':'Herald'} you post it for the Delegate. `}Up to ${ASM_MSG} characters, shown here and on the Region page. It can change once an hour.${msg?' <button type="button" class="linkish small" data-act="asm-msg-clear">Take it down</button>':''}</p></form>`:'';
  return `<section class="asm-del${mine?' mine':''}"><span class="asm-seal" aria-hidden="true">Delegate</span>
    <div class="asm-del-flag">${flagSVG(n.flag,'Flag of '+n.name)}</div>
    <div class="asm-del-b"><p class="eyebrow">Delegate of the ${esc(REG.name)} Assembly</p><h2 class="asm-del-n">${mine?esc(n.name):nationLink(D.id,n.name,false)}${shopBadge(n,1)}${mine?' <span class="chip you">You</span>':''}</h2>
      <p class="muted">${D.k} ${D.k===1?'endorsement':'endorsements'}${D.by.length&&D.np.length?`: ${D.by.length} from ${D.by.length===1?'a player':'players'}, ${D.np.length} from computer nations`:D.np.length?`, all from computer nations`:''}. Votes with the weight of ${asmDW(D.k)}${D.k>ASM_DCAP?` (endorsements beyond ${ASM_DCAP} add no weight)`:''}${since&&since.on?` · in the chair since ${esc(fmtDate(since.t))}`:''}.</p>
      ${msg?`<blockquote class="asm-msg">“${esc(msg)}”</blockquote>${mby}`:''}${asmAbsentNote(st)}${form}</div></section>`;
}
function asmSeat(st,now){
  if(!S.civic||S.civic.reg!==REG.id||!S.civic.account.eligible)return '';
  const n=S.nation,a=asmA(n)||{},mem=asmMemberAt(n,now);
  if(!mem){const left=a.o?a.o+ASM_REJOIN-now:0;
    return `<section class="asm-seat out"><p><b>${esc(n.name)} has no seat.</b> It resigned on ${esc(fmtDate(a.o||now))}${a.ox?` with the words “${esc(a.ox)}”`:''}. It has no say here, and nothing in the rulebook binds it.</p>${left>0?`<p class="hint">You can rejoin in <span data-live="asmclose" data-t="${a.o+ASM_REJOIN}">${esc(fmtWait(left))}</span>.</p>`:`<button class="btn" data-act="asm-rejoin">Take your seat again</button>`}</section>`;}
  if(S.asmAsk==='resign')return `<section class="asm-seat war-box"><p class="war-k"><b>Resign from the ${esc(REG.name)} Assembly?</b></p><p>${esc(n.name)} will have no vote, no proposals and no endorsements, and the rulebook will no longer bind it: what its resolutions asked of it is lifted. Endorsements of it stop counting, so if it is Delegate it gives up the chair. You can rejoin after ${fmtWait(ASM_REJOIN)}, and the rulebook binds it again.</p>
    <div class="field" style="margin-top:10px"><label for="asm-ox">Parting words (optional)</label><input class="input" id="asm-ox" data-asm="ox" maxlength="${ASM_OX}" placeholder="I will not sit in a chamber that bans doughnuts." value="${esc(S.asmOx||'')}" autocomplete="off"></div>
    <div class="row"><button class="btn danger solid" data-act="asm-resign">Resign</button><button class="btn ghost" data-act="asm-resign-no">Stay</button></div></section>`;
  const given=(a.e||[]).filter(e=>!e.w).length,got=st.DD.info.get(myId());
  return `<section class="asm-seat"><p><b>${esc(n.name)} holds a seat.</b> It votes, may table one proposal at a time, supports others and endorses members. Every resolution in the rulebook binds it.</p><p class="hint">You endorse ${given===1?'one member':given+' members'} · ${got&&got.k?`${got.k} ${got.k===1?'endorsement':'endorsements'} for you`:'nobody endorses you yet'}.</p><button class="btn ghost small-btn" data-act="asm-resign-ask">Resign from the Assembly…</button></section>`;
}
function asmWhy(L){return L.k==='haalesh-exile-v1'?'A petition from Haalesh’s former ministers, sponsored by Saaveri.':L.k==='dhaluun-condemnation-v1'?'Tabled following Dhaluun’s customs sabotage.':asmFallOf(L.k)?'Tabled by the computer nations that condemn the fall of one of their own.':L.w==='d'?'Chosen for the vote by the Delegate.':L.w==='s'?'Put to the vote as the most-supported proposal.':`No member proposed anything, so ${esc(L.bn)} tabled one of its own.`;}
/* the debate on the Community Board (functions/civic.js, debateTopic), with its replies so far */
function asmDebateCount(dt){
  if(!S.db||Date.now()-(ASMX.rcAt[dt]||0)<120e3)return;ASMX.rcAt[dt]=Date.now();
  try{S.db.doc('cb/'+REG.id+'/posts/'+dt).get().then(s=>{const v=s&&s.exists?Number((s.data()||{}).rc)||0:null;if(ASMX.rc[dt]!==v){ASMX.rc[dt]=v;if(S.view==='assembly')quietRender();}},()=>{});}catch(e){}
}
function asmDebateLink(dt){
  if(!/^[A-Za-z0-9]{20}$/.test(dt)||S.mode!=='world')return '';asmDebateCount(dt);const rc=ASMX.rc[dt];
  return `<p class="asm-deb"><a class="btn ghost small-btn" href="#community/${REG.id}/${dt}" data-act="cba-open" data-reg="${REG.id}" data-t="${dt}">Debate it on the Community Board</a>${typeof rc==='number'?`<span class="hint">${rc?`${rc} ${rc===1?'reply':'replies'} so far`:'No replies yet: make the first case'}</span>`:''}</p>`;
}
/* seats in rows of a half circle, between radius 0.5 and 0.96 of the figure (the count sits inside), each row's seats in
   proportion to its length and none at the very ends; sorted from the left. dr: a seat's radius, at most ASM_SEAT */
const ASM_SEAT=9,asmHemiMemo=new Map();
function asmHemiPos(D){
  if(asmHemiMemo.has(D))return asmHemiMemo.get(D);
  const rows=D<=14?1:Math.max(2,Math.min(9,Math.round(Math.sqrt(D/4)))),R=[];
  for(let i=0;i<rows;i++)R.push(rows===1?0.78:0.5+0.46*i/(rows-1));
  const sum=R.reduce((a,b)=>a+b,0),cnt=R.map(r=>Math.floor(D*r/sum));let left=D-cnt.reduce((a,b)=>a+b,0);
  for(let i=rows-1;left>0;i=(i+rows-1)%rows){cnt[i]++;left--;}
  let gap=rows>1?0.46/(rows-1):0.4;const out=[];
  R.forEach((r,i)=>{const c=cnt[i];if(c>0)gap=Math.min(gap,Math.PI*r/c);for(let j=0;j<c;j++)out.push({a:Math.PI*(1-(j+0.5)/c),r});});
  out.sort((p,q)=>q.a-p.a||p.r-q.r);
  const res=out.map(p=>[(100*p.r*Math.cos(p.a)).toFixed(1),(-100*p.r*Math.sin(p.a)).toFixed(1)]);
  res.dr=Math.min(ASM_SEAT,100*gap*0.4);
  if(asmHemiMemo.size>30)asmHemiMemo.clear();asmHemiMemo.set(D,res);
  return res;
}
function asmVoteCard(st,now){
  const L=st.cur;if(!L)return '';const V=st.V,n=S.nation,mem=asmMemberAt(n,now);
  const mine=V.rows.find(r=>r.me),cast=!!(mine&&mine.t);
  const vb=(v,l)=>`<button class="seg-b${cast&&mine.v===v?' on':''}" data-act="asm-vote" data-v="${v}" aria-pressed="${cast&&mine.v===v?'true':'false'}"${mem?'':' disabled'}>${l}</button>`;
  /* a player who abstained has a vote on record (t); one who has not voted has none */
  const vw=r=>vw0(r)+(r.vb?`<span class="asm-vb hint">${esc(asmVbWords(r,st))}</span>`:''),vw0=r=>r.v===null?'<span class="chip">Undeclared</span>':r.v>0?'<span class="chip ok">For</span>':r.v<0?'<span class="chip war">Against</span>':r.npc||r.t?'<span class="chip">Abstains</span>':'<span class="chip">Not yet</span>';
  const pl=V.rows.filter(r=>!r.npc),np=V.rows.filter(r=>r.npc),away=id=>{const o=st.DD.info.get(id);return !!(o&&o.ab);};
  const mk=asmTg(L.cat),two=mk==='x'||mk==='s'||!!V.vt,fx=asmRd(L.cat)?asmRdFx(L):L.cat==='exilepetition'?'<div class="asm-fxbox"><p class="lbl">If it passes</p><p>Free Haalesh becomes a small computer-run nation on seven unclaimed hexes, with its capital at Refuge. No existing nation loses land. Haalesh’s government will swear revenge.</p><p class="hint">A simple majority passes; a tie fails. Rejection creates no nation and changes no borders. The server settles the result when the count closes.</p></div>':mk?asmMarkFx(mk,L.tg,`If it passes, ${esc(L.tn||'the nation named')}`):L.rp?`<div class="asm-fxbox"><p class="lbl">If it passes, “${esc(L.rt||'the resolution')}” leaves the rulebook, and every member loses what it gave</p>${asmUndoList(L.cat,L.g)}<p class="hint">A law it made stays on the books.</p></div>`
    :`<div class="asm-fxbox"><p class="lbl">If it passes, it enters the rulebook, and every member</p>${asmFxList(L.cat,L.g)}${L.g&&ASM_CATS[L.cat].p?'<p class="hint">The law is skipped in a nation whose own laws contradict it.</p>':''}</div>`;
  const had=(mine&&mine.x)||'',why=S.asmWhy!=null?S.asmWhy:had;
  const reason=mem?`<div class="asm-why-f"><label class="lbl" for="asm-why">Your reason <span class="asm-opt">optional, shown beside your vote</span></label><div class="name-row"><input class="input" id="asm-why" data-asm="why" maxlength="${ASM_WHY}" value="${esc(why)}" placeholder="For the ducks, who cannot vote for themselves." autocomplete="off">${cast?`<button class="btn ghost" type="button" data-act="asm-why-save"${why===had?' disabled':''}>Save reason</button>`:''}</div>${cast?'':'<p class="hint">It goes with your vote when you choose For, Against or Abstain.</p>'}</div>`:'';
  return `<section class="asm-vote paper"><p class="form-code">At the vote · Resolution No. ${asmNo(st.c)} · ${L.rp?'Repeal':mk?ASM_MK[mk].n:esc(ASM_CATS[L.cat].n)}${L.rp||mk||ASM_CATS[L.cat].story||asmRd(L.cat)?'':' · '+asmG(L.g)}</p>
    <h2 class="asm-res-t">${esc(L.ti)}</h2><p class="asm-by">Proposed by ${asmWho(L.by,L.bn)}. ${asmWhy(L)}</p>
    ${mk?`<p class="asm-tgl asm-mkb ${mk}">${asmMarkIcon(mk)}<span>${asmMkWord(mk,'Commends','Condemns','Sanctions')} ${asmFlag((asmTgRec(L.tg,st.recs)||{}).n)}${asmWho(L.tg,L.tn)}${L.tg===myId()?' <span class="chip you">You</span>':''}</span></p>`:''}
    ${L.tx?`<p class="asm-tx">${esc(L.tx)}</p>`:''}${L.dt?asmDebateLink(L.dt):''}
    ${V.vt?asmVetoNote():''}${fx}${asmForYou(L,st,now)}${asmAdviceHTML(L,mem)}
    <div class="asm-tally"><div class="asm-tn lk">${asmLkStamp(V,mk)}<span class="asm-left">Closes in <b data-live="asmclose" data-t="${st.t1}">${esc(fmtWait(st.t1-now))}</b></span></div>
      ${asmLkBar(V,two)}
      <p class="hint">${asmTallyWords(V,true,mk)} ${asmLkSwayWords(V,two)} The count closes at ${esc(fmtTime(st.t1))} on ${esc(fmtDate(st.t1))}.</p>
      ${asmChamber(st,now)}${asmLkTimeline(st,now)}</div>${asmCases(st)}
    <div class="asm-my"><span class="lbl">${mem?'Your vote':'Members only'}</span><div class="seg" role="group" aria-label="Your vote">${vb(1,'For')}${vb(-1,'Against')}${vb(0,'Abstain')}</div>${mine&&mine.del?`<span class="hint">As Delegate your vote counts ${asmW(mine.w)} times, and on a tie it decides.</span>`:''}</div>${reason}${asmVetoButton(st,L,V,now)}${accountActionHint('vote',true)}${asmSeatLine(st,mem)}
    <div class="asm-voters"><div><p class="lbl-h">Players</p><ul class="asm-vl">${pl.map(r=>`<li data-seat="${esc(r.id)}">${asmFlag(r.n)}<span class="asm-vn">${r.me?'<b>'+esc(r.n.name)+'</b>':nationLink(r.id,r.n.name,false)}${shopBadge(r.n,1)}${r.del?' <span class="chip">Delegate</span>':''}${away(r.id)?' <span class="chip">Absent</span>':''}${r.x&&(r.t||r.v)?`<q class="asm-vx">${esc(r.x)}</q>`:''}</span>${vw(r)}<span class="asm-vw num">×${asmW(r.w)}</span></li>`).join('')||'<li class="hint">No player members.</li>'}</ul></div>
      <div><p class="lbl-h">Computer nations</p><ul class="asm-vl">${np.map(r=>`<li data-seat="${esc(r.id)}">${asmFlag(r.n)}<span class="asm-vn">${nationLink(r.id,r.n.name,false)}</span>${vw(r)}<span class="asm-vw num">×⅓</span></li>`).join('')}</ul><p class="hint">Each votes by its character at a time of its own during the three days.</p></div></div>
  </section>`;
}
/* the result card: the newest count this nation has on record, until its player has seen it (LS_ASM_CER, per nation) */
function asmCerSeen(){try{const o=JSON.parse(localStorage.getItem(LS_ASM_CER)||'{}');const v=o&&o[myId()+'@'+REG.id];return Number.isInteger(v)?v:-1;}catch(e){return -1;}}
function asmCerSee(c){try{const o=JSON.parse(localStorage.getItem(LS_ASM_CER)||'{}')||{};o[myId()+'@'+REG.id]=c;localStorage.setItem(LS_ASM_CER,JSON.stringify(o));}catch(e){}}
const asmF1=v=>{const r=Math.round(v*10)/10;return Number.isInteger(r)?String(r):r.toFixed(1);};
function asmCeremony(st){
  const n=S.nation,h=(((n&&n.asm&&n.asm.h)||[]).filter(x=>x.r===REG.id)).pop();
  if(!h||!h.m||h.c<st.c-2||asmCerSeen()>=h.c)return '';
  const L=st.L.get(h.c),gone=((L&&L.bx)||[]),tot=h.y+h.n,py=tot?h.y/tot*100:0;
  const my=h.mv===undefined?(h.m?'You did not vote in this count.':`${esc(n.name)} had no seat in this count.`):h.mb?`Your seat ${h.mv>0?'voted for':h.mv<0?'voted against':'abstained'} ${h.mb==='p'?'as the member it follows voted':h.mb==='s'?'by your standing instruction':'while you were on holiday'}.`:`You voted ${h.mv>0?'for':h.mv<0?'against':'to abstain'}${h.mv&&(h.mv>0)===!!h.ok?', and your side carried the day':h.mv?', and lost the count':''}.`;
  const why={r:'repealed',s:'replaced',o:'retired as the oldest'};
  const mk=h.tg&&asmTg(h.cat),book=asmRd(h.cat)?(h.ok?`<li>${cap1(asmRdWhatH(h))}.</li>`:'<li>The region stays as it was.</li>')+'<li>The rulebook stays as it was.</li>':h.cat==='exilepetition'?(h.ok?'<li>The request for Free Haalesh passed. The server grants its seven-hex homeland.</li><li>The rulebook stays as it was.</li>':'<li>The request failed. No nation is created and no borders change.</li>'):mk?(h.ok?`<li>${esc(h.tn||'The nation named')} is ${ASM_MK[mk].verb} until ${esc(fmtDate(asmT0(h.c+1)+ASM_MARK))}.</li>`:`<li>${esc(h.tn||'The nation named')} is not ${ASM_MK[mk].verb}.</li>`)+'<li>The rulebook stays as it was.</li>':h.ok?(h.rp?`<li>“${esc(h.rt||'The resolution')}” leaves the rulebook.</li>`:`<li>“${esc(h.ti)}” enters the rulebook.</li>`)+gone.filter(g=>g.w!=='r').map(g=>`<li>“${esc(g.ti||'A resolution')}” leaves it, ${why[g.w]||'retired'}.</li>`).join(''):'<li>The rulebook stays as it was.</li>';
  const dx=(h.dx||[]).filter(x=>STATS[x[0]]).map(([k,a,b])=>`<li><span>${esc(STATS[k].n)}</span><b class="num">${asmF1(a)} → ${asmF1(b)}</b><span class="${b>a?'up':'down'}">${b>a?'+':'−'}${asmF1(Math.abs(b-a))}</span></li>`).join('');
  const anim=ASMX.cerAnim!==h.c;ASMX.cerAnim=h.c;
  return `<section class="asm-cer${h.ok?' ok':' no'}${anim?' anim':''}" aria-labelledby="asm-cer-h">
    <p class="eyebrow">The count is in · Resolution No. ${asmNo(h.c)}</p>
    <h2 class="asm-cer-t" id="asm-cer-h" tabindex="-1">${esc(h.ti)}</h2>
    <span class="asm-cer-st" aria-hidden="true">${h.ok?'Passed':'Rejected'}</span>
    <p class="sr">${h.ok?'Passed':'Rejected'}, ${asmW(h.y)} for and ${asmW(h.n)} against.</p>
    <div class="asm-cer-bar" aria-hidden="true"><i class="y" style="--w:${py.toFixed(1)}%"></i><i class="n" style="--w:${(tot?100-py:0).toFixed(1)}%"></i></div>
    <p class="asm-cer-n" aria-hidden="true"><span class="asm-y"><b class="num">${asmW(h.y)}</b> for</span><span class="asm-n"><b class="num">${asmW(h.n)}</b> against</span></p>
    <p>${my}</p>
    <ul class="asm-cer-bk">${book}</ul>
    ${dx?`<p class="lbl">What changed in ${esc(n.name)}</p><ul class="asm-cer-dx">${dx}</ul>`:''}
    <div class="row"><button class="btn" data-act="asm-cer-ok" data-c="${h.c}">Done</button><button class="btn ghost" data-act="asm-tab" data-v="rec">See it in the Book</button></div></section>`;
}
function asmScheduledCard(L,first){return `<article class="paper asm-scheduled"><p class="form-code">${first?'Next scheduled vote':'Later scheduled vote'} · Resolution No. ${asmNo(L.c)}</p><h3 class="asm-res-t">${esc(L.ti)}</h3><p class="asm-by">Proposed by ${asmWho(L.by,L.bn)}.</p><p class="hint">Opens ${esc(fmtDate(asmT0(L.c)))}, ${esc(fmtTime(asmT0(L.c)))}. Closes ${esc(fmtDate(asmT0(L.c+1)))}, ${esc(fmtTime(asmT0(L.c+1)))}. Vote on the Assembly page once it opens.</p><p class="asm-tx">${esc(L.tx||'')}</p>${L.dt?asmDebateLink(L.dt):''}</article>`;}
function asmQueueSec(st,now){
  const Q=asmQueue(st),n=S.nation,me=myId(),mem=asmMemberAt(n,now),isD=!!(st.D&&st.D.id===me)||asmStandIn(st),a=asmA(n)||{},scheduled=st.L.get(st.c+1),upcoming=[...st.L.values()].filter(L=>L.c>st.c&&!L.f).sort((a,b)=>a.c-b.c);
  const fxw=x=>asmRd(x.p.c)?esc(cap1(asmRdWhat(Object.assign({},x.p,{cat:x.p.c}))))+'.':asmTg(x.p.c)?`Names ${esc(x.p.tn||'a nation')}: ${esc(asmMarkWords(asmTg(x.p.c),!!asmNpcOf(x.p.tg)))}.`:x.p.rp?`Repeals “${esc(x.p.rt||'a resolution')}”: ${esc(asmUndoItems(x.p.c,x.p.g).map(i=>i.t).join(', '))}.`:esc(cap1(asmFxWords(x.p.c,x.p.g)))+'.';
  const row=(x,i)=>{const sup=x.sup.includes(me),own=x.r.me,next=i===0&&!scheduled;
    return `<li class="asm-p${next?' next':''}"><div class="asm-p-h">${asmKindChips(x.p)}${next?`<span class="chip ok">${x.k===Q.pick?'Delegate’s choice':'Next to the vote'}</span>`:''}${x.k===Q.pick&&!next?'<span class="chip ok">Delegate’s choice</span>':''}</div>
      <p class="asm-p-t">${esc(x.p.ti)}</p>${x.p.tx?`<p class="asm-p-x">${esc(x.p.tx)}</p>`:''}
      <p class="hint">Proposed by ${own?'you':nationLink(x.r.id,x.r.n.name,false)+shopBadge(x.r.n,1)} · ${x.npc?(x.sup.length?`supported by ${esc(list(x.sup.map(nameOf)))}`:'no supporters'):`${x.sup.length} ${x.sup.length===1?'supporter':'supporters'}`} · if not chosen, lapses after Resolution No. ${asmNo(x.cp+ASM_LAPSE)}</p>
      <p class="hint asm-p-fx">${fxw(x)}</p>
      <div class="row">${own?`<button class="btn ghost small-btn" data-act="asm-edit">Edit wording</button><button class="btn ghost small-btn" data-act="asm-withdraw">Withdraw</button>`:mem&&!x.npc?(sup?`<button class="btn small-btn" data-act="asm-unsup" data-k="${esc(x.k)}" aria-pressed="true">Supported · withdraw</button>`:`<button class="btn ghost small-btn" data-act="asm-sup" data-k="${esc(x.k)}" aria-pressed="false">Support</button>`):''}${isD&&!scheduled&&!x.npc?`<button class="btn ghost small-btn" data-act="asm-pick" data-k="${esc(x.k)}" aria-pressed="${x.k===Q.pick}">${x.k===Q.pick?'Your choice · undo':'Choose for the next vote'}</button>`:''}${asmEmButton(st,x,now)}</div></li>`;};
  const nextNpc=asmNpcRes(st.c+1),laud=npcsUp().length&&!(hash(REG.id+':asmlaud:'+(st.c+1))%ASM_NPC_LAUD);
  const lead=scheduled?'The next vote is scheduled below. Player proposals remain in the queue for later cycles.':Q.q.length?(Q.pick?`The Delegate has chosen what goes next.`:`Unless the Delegate chooses, the proposal with the most support goes next.`):`Nothing is waiting. Unless a member tables a proposal before the cycle ends, ${esc(nextNpc?nextNpc.bn:'a computer nation')} will table “${esc(nextNpc?nextNpc.ti:'something')}”${laud?`, or a computer nation will propose to commend the member it admires most`:''}.`;
  const m=Q.mine;let own='';
  if(m&&m.status==='vote')own=`<p class="info">Your proposal “${esc(m.p.ti)}” is at the vote now. It can no longer be edited or withdrawn.</p>`;
  else if(m&&m.status==='em')own=`<p class="info">Your proposal “${esc(m.p.ti)}” is before an emergency session of the Assembly. It can no longer be edited or withdrawn.</p>`;
  else if(m&&m.status==='moot'&&asmTg(m.p.c))own=`<p class="info">Your proposal naming ${esc(m.p.tn||'a nation')} cannot go to the vote: ${esc(asmTgWhy(m.p.tg,asmTg(m.p.c),st.recs,now,myId(),st.L))} <button class="linkish small" data-act="asm-withdraw">Clear it away</button></p>`;
  else if(m&&m.status==='moot')own=`<p class="info">Your repeal of “${esc(m.p.rt||'a resolution')}” has nothing left to do: that resolution has already left the rulebook. <button class="linkish small" data-act="asm-withdraw">Clear it away</button></p>`;
  else if(m&&(m.status==='lapsed'||m.status==='done'))own=`<p class="info">${m.status==='lapsed'?`Your proposal “${esc(m.p.ti)}” waited three cycles without reaching the vote, and has lapsed.`:`Your proposal “${esc(m.p.ti)}” has been voted on.`} You can table a new one. <button class="linkish small" data-act="asm-withdraw">Clear it away</button></p>`;
  const canDraft=mem&&(!m||!['queue','vote','moot','em'].includes(m.status)||S.asmEdit);
  return `<section class="section asm-qs"><h2 class="h2">Proposals</h2><p class="muted">${lead} A proposal waits for at most three cycles. To repeal a resolution in force, open it in the Rulebook; to commend or condemn a nation, choose that kind of resolution below.</p>
    ${upcoming.map((L,i)=>asmScheduledCard(L,i===0)).join('')}
    ${Q.q.length?`<ul class="asm-q">${Q.q.map(row).join('')}</ul>`:''}${own}${canDraft&&!S.asmEdit&&!(S.asmDraft&&(S.asmDraft.ti||S.asmDraft.rp))?asmSuggestHTML(st):''}${canDraft?asmDraftForm(a,now,st):!mem?(accountActionHint('proposal',true)||'<p class="hint" style="margin-top:12px">Rejoin the Assembly to table and support proposals.</p>'):''}</section>`;
}
function asmDraftForm(a,now,st){
  const d=asmDraftNow(),ed=!!S.asmEdit,wait=!ed&&a.pw&&now-a.pw<ASM_REDRAFT?a.pw+ASM_REDRAFT-now:0;
  if(wait)return `<p class="hint" style="margin-top:14px">You withdrew a proposal recently. You can table a new one in ${esc(fmtWait(wait))}.</p>`;
  if(d.rp){
    const e=ed?null:asmBookAt(st.c,st.L).find(x=>x.k===d.rp);
    if(!ed&&!e)return `<p class="info" style="margin-top:14px">That resolution has left the rulebook, so there is nothing to repeal. <button class="linkish small" data-act="asm-rp-no">Write a proposal instead</button></p>`;
    const rt=e?e.ti:d.rt||'the resolution';
    return `<form id="asm-form" class="asm-form asm-rpf" novalidate><p class="lbl-h">${ed?'Edit your repeal':`Propose the repeal of “${esc(rt)}”`}</p>
      <div class="fields"><div class="field full"><label for="asm-ti">Title</label><input class="input" id="asm-ti" data-asm="ti" maxlength="${ASM_TI}" value="${esc(d.ti)}" autocomplete="off"></div>
        <div class="field full"><label for="asm-tx">Why it should go</label><textarea class="input" id="asm-tx" data-asm="tx" maxlength="${ASM_TX}" rows="3" placeholder="It has done its work, and the hens are free to go home.">${esc(d.tx)}</textarea><span class="hint" id="asm-tx-n">${String(d.tx||'').length} / ${ASM_TX}</span></div></div>
      <div class="asm-fxbox"><p class="lbl">If it passes, “${esc(rt)}” leaves the rulebook, and every member loses what it gave</p>${e?asmUndoList(e.cat,e.g):asmUndoList(d.cat,d.g)}<p class="hint">A law it made stays on the books.</p></div>
      ${S.asmErr?`<p class="err" role="alert">${esc(S.asmErr)}</p>`:''}
      <div class="row"><button class="btn" type="submit">${ed?'Save the wording':'Table the repeal'}</button><button type="button" class="btn ghost" data-act="${ed?'asm-edit-no':'asm-rp-no'}">Cancel</button></div></form>`;
  }
  const mk=asmTg(d.cat),catOpt=k=>`<option value="${k}"${k===d.cat?' selected':''}>${esc(ASM_CATS[k].n)}</option>`,ks=Object.keys(ASM_CATS).filter(k=>!ASM_CATS[k].story&&(k===d.cat||typeof rsAsmOk!=='function'||rsAsmOk(S.nation,k)));
  return `<form id="asm-form" class="asm-form" novalidate><p class="lbl-h">${ed?'Edit your proposal':'Table a proposal'}</p>
    <div class="fields"><div class="field"><label for="asm-cat">Category</label><select class="input" id="asm-cat" data-asm="cat"${ed?' disabled':''}><optgroup label="A law for every member">${ks.filter(k=>!asmTg(k)&&!asmRd(k)).map(catOpt).join('')}</optgroup><optgroup label="Name one nation">${ks.filter(k=>asmTg(k)).map(catOpt).join('')}</optgroup><optgroup label="Decide for the region">${ks.filter(k=>asmRd(k)).map(catOpt).join('')}</optgroup></select></div>
      ${asmRd(d.cat)?asmRdFields(d,st,now):mk?`<div class="field"><label for="asm-tg">${asmMkWord(mk,'The nation to commend','The nation to condemn','The nation to sanction')}</label><select class="input" id="asm-tg" data-asm="tg"${ed?' disabled':''}>${asmTgOptions(d,st,now)}</select></div>`:`<div class="field"><span class="flabel" id="asm-g-l">Strength</span><div class="seg" role="group" aria-labelledby="asm-g-l">${[0,1].map(g=>`<button type="button" class="seg-b${(d.g?1:0)===g?' on':''}" data-act="asm-g" data-g="${g}" aria-pressed="${(d.g?1:0)===g}"${ed?' disabled':''}>${asmG(g)}</button>`).join('')}</div></div>`}
      <div class="field full"><label for="asm-ti">${asmRd(d.cat)==='mo'?'The motto':asmRd(d.cat)==='gw'?'The Gateway’s name':'Title'}</label><input class="input" id="asm-ti" data-asm="ti" maxlength="${ASM_TI}" value="${esc(d.ti)}" placeholder="${asmRd(d.cat)==='mo'?'Steady as the Hills':asmRd(d.cat)==='dy'?'Founders’ Day':asmRd(d.cat)==='fl'?'Under One Banner':asmRd(d.cat)==='sc'?'One Region, One Hand':asmRd(d.cat)==='gw'?'Gateway of the Four Winds':mk==='c'?'A Vote of Thanks':mk==='x'?'A Strongly Worded Letter':'The Polite Chimney Accord'}" autocomplete="off"></div>
      <div class="field full"><label for="asm-tx">${mk||asmRd(d.cat)?'Why':'What it does'}</label><textarea class="input" id="asm-tx" data-asm="tx" maxlength="${ASM_TX}" rows="3" placeholder="${mk==='c'?'For keeping the peace, paying its dues and lending us its snowploughs.':mk==='x'?'For annexing a lighthouse on the grounds that it looked lonely.':mk==='s'?'For blockading the cheese trade and refusing every summit.':'Factory chimneys may emit only clean, well-mannered smoke.'}">${esc(d.tx)}</textarea><span class="hint" id="asm-tx-n">${String(d.tx||'').length} / ${ASM_TX}</span></div></div>
    ${asmRd(d.cat)?`<div id="asm-fx-prev">${asmRdFx(asmRdDraftL(d))}</div>`:mk?`<div class="asm-fxbox asm-mkfx ${mk}"><p class="lbl">If it passes, the nation named</p><div id="asm-fx-prev">${asmMarkPrev(d)}</div></div>`:`<div class="asm-fxbox"><p class="lbl">${ed?'Its effects stay as they are':'If it passes, it enters the rulebook, and every member'}</p><div id="asm-fx-prev">${asmFxList(d.cat,d.g)}</div>${asmBookAt(st.c,st.L).some(e=>e.cat===d.cat)?`<p class="hint" id="asm-fx-rep">The rulebook already holds a resolution on this subject: this one would replace it.</p>`:'<p class="hint" id="asm-fx-rep" hidden></p>'}</div>`}
    ${S.asmErr?`<p class="err" role="alert">${esc(S.asmErr)}</p>`:''}
    <div class="row">${ed?`<button class="btn" type="submit">Save the wording</button><button type="button" class="btn ghost" data-act="asm-edit-no">Cancel</button>`:`<button class="btn" type="submit">Table the proposal</button><button type="button" class="linkish small" data-act="asm-idea">Borrow an idea</button>`}</div></form>`;
}
function asmEndSec(st,now){
  const n=S.nation,me=myId(),mem=asmMemberAt(n,now),a=asmA(n)||{},info=st.DD.info,act=new Set((a.e||[]).filter(e=>!e.w).map(e=>e.i));
  const nm=id=>{if(NPC_BY_ID[id])return NPC_BY_ID[id].name;const r=st.recs.find(x=>x.id===id);return r?r.n.name:'?';};
  const rows=[...info.values()].filter(o=>o.r).sort((x,y)=>(x.ab?1:0)-(y.ab?1:0)||y.k-x.k||x.reach-y.reach||asmCmp(x.r.id,y.r.id)).map(o=>{const x=o.r,isD=st.D&&st.D.id===x.id,on=act.has(x.id);
    const by=[...o.by,...o.np].map(nm);
    return `<li class="mem${x.me?' me':''}${o.ab?' asm-ab':''}">${asmFlag(x.n)}<span class="mem-n">${nationLink(x.id,x.n.name,x.me)}${shopBadge(x.n,1)}${x.me?'<span class="chip you">You</span>':''}${isD?'<span class="chip ok">Delegate</span>':''}${(()=>{const c=st.cab||{},p=Object.keys(ASM_POSTS).find(q=>c[q]===x.id);return p?`<span class="chip">${ASM_POSTS[p]}</span>`:'';})()}${o.ab?'<span class="chip">Absent</span>':''}${x.n.gu?'<span class="chip asj-gu">Guest</span>':''}<span class="mem-s">${by.length?'Endorsed by '+esc(list(by)):x.n.gu?'A Guest Nation: it votes and endorses, but the chair needs a linked sign-in':'No endorsements yet'}${o.ab?` · not seen for ${Math.round(ASM_ABSENT/DAY)} days: its endorsements do not count, and it cannot hold the chair`:''}</span></span><span class="mem-v">${o.k}</span><span class="mem-b">${!x.me&&mem&&!x.n.gu?(on?`<button class="btn small-btn" data-act="asm-unend" data-id="${esc(x.id)}" aria-pressed="true">Endorsed · withdraw</button>`:`<button class="btn ghost small-btn" data-act="asm-end" data-id="${esc(x.id)}" aria-pressed="false">Endorse</button>`):''}</span></li>`;}).join('');
  const npc=st.DD.npc.map(b=>`<li>${asmFlag(b.x)}<span>${nationLink(b.x.id,b.x.name,false)} ${b.r?`backs <b>${esc(b.r.n.name)}</b> <span class="hint">(affinity ${b.a})</span>`:`<span class="hint">backs nobody${b.best?`: closest is ${esc(b.best.n.name)}, at ${b.a}`:''}</span>`}</span></li>`).join('');
  const out=st.recs.filter(r=>!asmMemberAt(r.n,now)&&now>=asmArr(r.n));
  return `<section class="section asm-es"><h2 class="h2">Endorsements</h2>${accountActionHint('leadership',true)}<p class="muted">Endorse as many members as you like. The player member with the most endorsements is Delegate; a tie goes to whoever reached that count first. Once in the chair, a Delegate keeps it until another member has ${ASM_DGAP} endorsements more. The Delegate’s vote counts 1 plus its endorsements, up to ${asmDW(ASM_DCAP)}. A member not seen for ${Math.round(ASM_ABSENT/DAY)} days keeps its seat and its vote, but its endorsements stop counting and it cannot hold the chair.</p>
    ${asmEndBulk(st,now)}<ul class="mems asm-ends">${rows||'<li class="mem hint">No player members.</li>'}</ul>
    ${out.length?`<p class="hint" style="margin-top:10px">Outside the Assembly: ${esc(list(out.map(r=>r.n.name)))}.</p>`:''}
    <h3 class="lbl-h" style="margin-top:22px">Computer nations</h3><ul class="asm-npcb">${npc}</ul><p class="hint">Each backs the player member it likes best, once its affinity reaches ${ASM_AFF}. Shared values, a friendly cabinet and goodwill all raise it. They back only members who are present.</p></section>`;
}
/* the rulebook: what is in force, and what has left it lately */
function asmBookSec(st,now,bk){
  const n=S.nation,me=myId(),mem=asmMemberAt(n,now),Q=asmQueue(st),busy=Q.mine&&['queue','vote','moot'].includes(Q.mine.status);
  const f=new Map((((n&&n.asm&&n.asm.f)||[])).filter(x=>x.r===REG.id).map(x=>[x.k,x]));
  const reps=k=>Q.all.filter(x=>x.p.rp===k&&['queue','vote'].includes(x.status));
  const rows=bk.slice().reverse().map(e=>{const mine=f.get(e.k),R=reps(e.k),C=ASM_CATS[e.cat];
    return `<li class="asm-p asm-bk"><div class="asm-p-h"><span class="chip">${esc(C?C.n:e.cat)}</span><span class="chip">${asmG(e.g)}</span>${R.length?`<span class="chip war">${R.some(x=>x.status==='vote')?'Repeal at the vote':'Repeal proposed'}</span>`:''}</div>
      <p class="asm-p-t">${esc(e.ti)}</p>${e.tx?`<p class="asm-p-x">${esc(e.tx)}</p>`:''}
      <p class="hint">Resolution No. ${asmNo(e.c)} · in force since ${esc(fmtDate(asmT0(e.c+1)))} · proposed by ${asmWho(e.by,e.bn)}</p>
      <p class="hint asm-p-fx">Every member: ${esc(asmFxWords(e.cat,e.g))}.</p>${ASM_BOON[e.cat]?`<p class="hint asm-p-fx">Members’ perk while it is in force: ${esc(asmBoonWords(e.cat,e.g))} (${esc(ASM_BOON[e.cat][3])}).</p>`:''}
      ${mine?`<p class="hint">${esc(n.name)} has followed it since ${esc(fmtDate(mine.t))}.</p>`:''}
      ${mem&&!busy&&!R.some(x=>x.r.me)?`<div class="row"><button class="btn ghost small-btn" data-act="asm-repeal" data-k="${esc(e.k)}">Propose its repeal</button></div>`:''}</li>`;}).join('');
  const why={r:'repealed by',s:'replaced by',o:'retired when this passed:'};
  const gone=[...st.L.values()].filter(L=>L.f&&L.c<st.c&&Array.isArray(L.bx)&&L.bx.length).sort((a,b)=>b.c-a.c).flatMap(L=>L.bx.map(g=>({g,L}))).slice(0,6)
    .map(({g,L})=>`<li><span class="when">No. ${asmNo(L.c)}<br>${esc(fmtDate(asmT0(L.c+1)))}</span><span>“${esc(g.ti||'A resolution')}” left the rulebook, ${why[g.w]||'retired:'} “${esc(L.ti)}”.</span></li>`).join('');
  return `<section class="section"><h2 class="h2">In force</h2><p class="muted">${bk.length?`${bk.length} of at most ${asmBookMax(st.c)} resolutions are in force.`:'Nothing is in force yet: the next resolution to pass enters the rulebook.'} A passed resolution binds every member while it stays in the book. A newer one on the same subject replaces it; when a ${ordinal(asmBookMax(st.c)+1)} passes, the oldest retires; a passed repeal takes it out. Whatever leaves the book is lifted from every member, though a law it made stays on the books. A nation that takes its seat follows the whole book; one that resigns, none of it.</p>
    ${asmBookTotalHTML(bk)}${rows?`<ul class="asm-q asm-bks">${rows}</ul>`:''}</section>
    ${gone?`<section class="section"><h2 class="h2">Left the rulebook lately</h2><ul class="legis">${gone}</ul></section>`:''}`;
}
/* the Book of Resolutions (civic op 'book'): fetched a page at a time, again once a new cycle has begun */
async function asmArcLoad(more){
  const A=ASMX.arc,c=S.civic&&S.civic.reg===REG.id?S.civic.c:-1;
  if(A.busy||c<0||!S.uid||S.mode==='local')return;
  if(!more&&A.reg===REG.id&&A.c===c)return;
  A.busy=true;if(!more)A.err='';
  try{
    civicApi=civicApi||await window.claude.use('civic');if(!civicApi)throw new Error('Reconnect to read the Book of Resolutions.');
    const r=await civicApi.request(Object.assign({op:'book'},more&&Number.isInteger(A.next)?{before:A.next}:{},OBS||PV?{obs:REG.id}:{}));
    const L=Array.isArray(r&&r.list)?r.list.filter(x=>x&&Number.isInteger(x.c)&&typeof x.ti==='string'):[];
    if(more&&A.reg===REG.id)A.list=A.list.concat(L.filter(x=>!A.list.some(y=>y.c===x.c)));else{A.list=L;A.reg=REG.id;}
    A.c=c;A.more=!!(r&&r.more);A.next=r&&Number.isInteger(r.next)?r.next:null;A.err='';
  }catch(e){A.err=e&&e.message||'The Book of Resolutions could not be fetched.';A.c=c;A.reg=REG.id;}
  finally{A.busy=false;if(['assembly','nation','visit'].includes(S.view))quietRender();}
}
/* a nation's voting record: its last counts, from the Book (a member at the close who did not vote missed it) */
function asmRecordHTML(id,list,name,own){
  const L=list.filter(x=>x.vm&&((x.vu||[]).includes(id)||id in x.vm)).slice(0,12);
  if(!L.length)return own?'<p class="hint">Your voting record fills in as the counts close.</p>':'';
  const k={y:0,n:0,a:0,m:0},w={y:'for',n:'against',a:'abstained',m:'did not vote'};
  const cells=L.slice().reverse().map(x=>{const v=x.vm[id],c=v===1?'y':v===-1?'n':v===0?'a':'m';k[c]++;return `<i class="asm-rc ${c}" title="No. ${asmNo(x.c)}, “${esc(x.ti)}”: ${w[c]}"></i>`;}).join('');
  return `<div class="asm-rec"><span class="asm-rcs" aria-hidden="true">${cells}</span><p class="hint">${own?'Your':esc(name)+'’s'} last ${L.length===1?'count':L.length+' counts'}: ${k.y} for, ${k.n} against, ${k.a} abstained, ${k.m} missed.</p></div>`;
}
/* who voted how, in one count of the Book */
function asmVotersHTML(st,h){
  if(!h.vm)return '';const rec=id=>st.recs.find(x=>x.id===id),nm=id=>{const r=rec(id);return r?r.n.name:'';};
  const g=v=>Object.keys(h.vm).filter(id=>h.vm[id]===v),miss=(h.vu||[]).filter(id=>!(id in h.vm));
  const names=ids=>{const known=ids.map(id=>({id,nm:nm(id)})).filter(x=>x.nm),gone=ids.length-known.length;
    return known.map(x=>`${esc(x.nm)}${shopBadge(rec(x.id).n,1)}${h.vx&&h.vx[x.id]?` <q class="asm-vx">${esc(h.vx[x.id])}</q>`:''}`).concat(gone?[`${gone} former ${gone===1?'member':'members'}`]:[]).join(' · ')||'—';};
  const nv=h.nv||{},nc=v=>Object.keys(nv).filter(id=>nv[id]===v).map(id=>NPC_BY_ID[id]?NPC_BY_ID[id].name:'').filter(Boolean);
  const row=(l,ids)=>ids.length?`<dt>${l} <span class="num">${ids.length}</span></dt><dd>${names(ids)}</dd>`:'';
  const npc=Object.keys(nv).length?`<dt>Computer nations</dt><dd>${[['for',1],['against',-1],['abstaining',0]].map(([l,v])=>{const x=nc(v);return x.length?`${x.length} ${l} (${esc(list(x))})`:'';}).filter(Boolean).join('; ')}</dd>`:'';
  return `<details class="asm-hv"><summary>How the members voted</summary><dl>${row('For',g(1))}${row('Against',g(-1))}${row('Abstained',g(0))}${row('Did not vote',miss)}${npc}</dl>${h.dl&&h.dl.w>1?`<p class="hint">The Delegate, ${esc(nm(h.dl.id)||'a former member')}, voted with the weight of ${asmW(h.dl.w)}.</p>`:''}</details>`;
}
function asmRecSec(st,now){
  const n=S.nation,me=myId(),A=ASMX.arc,vs=(n&&n.asm&&n.asm.vs)||{n:0,s:0,b:0};
  asmArcLoad();
  const byC=new Map();
  if(A.reg===REG.id)for(const x of A.list)byC.set(x.c,x);
  for(const L of st.L.values())if(L.f&&L.c<st.c&&!byC.has(L.c))byC.set(L.c,L);
  const list=[...byC.values()].sort((a,b)=>b.c-a.c),mineH=new Map(((n&&n.asm&&n.asm.h)||[]).filter(h=>h.r===REG.id).map(h=>[h.c,h]));
  const you=h=>{const v=h.vm&&me in h.vm?h.vm[me]:mineH.has(h.c)?mineH.get(h.c).mv:undefined,my=mineH.get(h.c);
    return v!==undefined?`You voted ${v>0?'for':v<0?'against':'to abstain'}.`:my?(my.m?'You did not vote.':`${esc(n.name)} had no seat.`):'';};
  const rows=list.map(h=>{const y=you(h),C=ASM_CATS[h.cat];return `<li><span class="when">No. ${asmNo(h.c)}<br>${esc(fmtDate(asmT0(h.c+1)))}</span><span><b class="asm-h-t">${esc(h.ti)}</b> <span class="pill ${h.ok?'up':'down'}">${h.ok?'Passed':'Failed'}</span>${h.rp?' <span class="chip war">Repeal</span>':''}${h.ve?' <span class="chip war">Vetoed</span>':''}${h.cv?' <span class="chip">Casting vote</span>':''}<br><span class="hint">${asmW(h.y)} for, ${asmW(h.n)} against · ${h.rp?`repeal of “${esc(h.rt||'a resolution')}”`:C?esc(asmKindText(h)):''} · proposed by ${asmWho(h.by,h.bn)}</span>${y?`<br><span class="hint">${y}</span>`:''}${(Array.isArray(h.em)?h.em:[]).map(E=>`<br><span class="hint asm-h-em">Emergency session: “${esc(E.ti)}” ${E.ok?'passed':'failed'}, ${asmW(E.y)} for, ${asmW(E.n)} against${E.ve?', vetoed':''}${E.cv?', on the casting vote':''}.</span>`).join('')}${asmVotersHTML(st,h)}</span></li>`;}).join('');
  const tail=A.busy?'<p class="hint">Opening the Book…</p>':A.err?`<p class="err">${esc(A.err)} <button class="linkish small" data-act="asm-arc-retry">Try again</button></p>`:A.more?`<p><button class="btn ghost small" data-act="asm-arc-more">Older resolutions</button></p>`:'';
  return `<section class="section"><h2 class="h2">Your attendance</h2>
    <div class="figs asm-figs"><div class="fig"><span class="lbl">Counts in a row</span><span class="fig-v num">${fmt0(vs.s||0)}</span><span class="hint">${vs.s?'Votes in every count since your last miss':'Vote in the next count to start a run'}</span></div><div class="fig"><span class="lbl">Best run</span><span class="fig-v num">${fmt0(vs.b||0)}</span></div><div class="fig"><span class="lbl">Votes cast</span><span class="fig-v num">${fmt0(vs.n||0)}</span><span class="hint">${vs.n?'An abstention is a vote cast':'Counted from the next count to close'}</span></div></div>
    ${asmRecordHTML(me,list,n?n.name:'',true)}</section>
  <section class="section"><h2 class="h2">The Book of Resolutions</h2><p class="muted">Every count the Assembly has closed, newest first, with how each member voted and the reasons they gave.</p>${rows?`<ul class="legis asm-hist">${rows}</ul>`:'<div class="empty"><p class="empty-h">No resolutions yet</p><p>The first count comes at the end of this cycle.</p></div>'}${tail}</section>`;
}
/* ── commendations and condemnations, in the game: the marks in force (from the finished counts the server sends every
   player of the region, so all of them agree), what each does, and how it reads. A laurel lifts the mood of every city
   of the nation named and gets it better terms from computer nations; a censure does the opposite, more gently. A
   computer nation named wears the mark, and that is all ── */
const ASM_MK={c:{n:'Commendation',w:'laurel',verb:'commended',mood:5,trade:0.9},x:{n:'Condemnation',w:'censure',verb:'condemned',mood:-3,trade:1.15},s:{n:'Sanctions',w:'sanctions',verb:'put under sanctions',mood:-4,trade:1.25}};
const asmMkWord=(m,c,x,s)=>m==='c'?c:m==='s'?s:x;
const ASM_MK_IDEAS={
  c:[['A Vote of Thanks to {N}','The Assembly thanks {N} for its good conduct, its fair dealing and the excellent biscuits at its embassy.'],
    ['Laurels for {N}','{N} is crowned with the Assembly’s laurel for keeping the peace, paying its dues and never once reading the minutes aloud.'],
    ['In Praise of {N}','The chamber recognises {N} as a model neighbour, and asks the other members to take notes.']],
  x:[['A Censure of {N}','The Assembly condemns {N} for conduct unbecoming a member, and asks it to sit quietly at the back for a week.'],
    ['A Strongly Worded Letter to {N}','The chamber deplores {N}’s recent behaviour and will write to it in very formal language, on the good paper.'],
    ['A Wagging Finger at {N}','{N} is formally tutted at by the whole Assembly, and its delegates must stand in the corridor during lunch.']]
};
let asmMkMemo={c:null,m:-1,v:[]};
function asmMarksNow(now){
  now=now||Date.now();const c=S.civic&&S.civic.reg===REG.id&&Array.isArray(S.civic.locks)?S.civic:null;if(!c)return [];
  const mm=Math.floor(now/60000);if(asmMkMemo.c===c&&asmMkMemo.m===mm)return asmMkMemo.v;
  let v=[];try{v=asmMarks(new Map(c.locks.map(L=>[L.c,L])),now);}catch(e){v=[];}
  asmMkMemo={c,m:mm,v};return v;
}
const asmMarkOn=(id,now)=>asmMarksNow(now).filter(m=>m.tg===id);
/* city mood, and the factor on what computer nations ask in trade */
function asmMarkMood(id,now){let d=0;for(const m of asmMarkOn(id,now))d+=ASM_MK[m.m].mood;return d;}
function asmMarkTrade(id,now){let k=1;for(const m of asmMarkOn(id,now))k*=ASM_MK[m.m].trade;return k;}
const asmPct=k=>Math.round(Math.abs(k-1)*100);
function asmMarkItems(m,npc){
  const M=ASM_MK[m],days=Math.round(asmMarkLen(m)/DAY);
  const out=[{t:m==='c'?`Wears the Assembly’s laurel for ${days} days`:`Is under the Assembly’s censure for ${days} days`,up:m==='c'}];
  if(npc)out.push({t:m==='c'?'A computer nation: the honour is all it gets':'A computer nation: only its pride is hurt',up:m==='c'});
  else out.push({t:`${M.mood>0?'+':'−'}${Math.abs(M.mood)} mood in each of its cities`,up:M.mood>0},
    {t:m==='c'?`Computer nations ask ${asmPct(M.trade)}% less of it in trade`:`Computer nations ask ${asmPct(M.trade)}% more of it in trade`,up:M.trade<1});
  return out;
}
const asmMarkWords=(m,npc)=>asmMarkItems(m,npc).map(x=>x.t.charAt(0).toLowerCase()+x.t.slice(1)).join(', ');
function asmMarkList(m,npc){return `<ul class="asm-fx">${asmMarkItems(m,npc).map(x=>`<li class="${x.up?'up':'down'}">${esc(x.t)}</li>`).join('')}</ul>`;}
/* what a resolution naming a nation does, in its box: lead, the effects, and the rules for it */
function asmMarkFx(m,tg,lead){
  return `<div class="asm-fxbox asm-mkfx ${m}"><p class="lbl">${lead}</p>${asmMarkList(m,!!asmNpcOf(tg))}<p class="hint">${m==='x'?'A condemnation passes only with two votes for every one against. ':''}It never enters the rulebook, and asks nothing of the members.</p></div>`;
}
/* the result of a count that named a nation, in words, for the nation reading it (n) */
function asmMarkResult(h,n){
  const m=asmTg(h.cat),M=ASM_MK[m],me=h.tg===myId(),tn=me?n.name:(h.tn||'the nation named'),t=`“${h.ti}”`;
  if(!h.ok){const short=m==='x'&&h.y>h.n;
    return `The Assembly ${short?'did not pass':'rejected'} ${t}, ${asmW(h.y)} for and ${asmW(h.n)} against${short?': a condemnation needs two votes for every one against':''}. ${tn} is not ${M.verb}.`;}
  const until=fmtDate(asmT0(h.c+1)+ASM_MARK),sc=`${asmVotes(h.y)} to ${asmW(h.n)}`;
  return `The Assembly passed ${t}, ${sc}: ${tn} is ${M.verb} until ${until}.${me?' '+cap1(asmMarkWords(m,false))+'.':''}`;
}
/* the kind of a resolution: in a line of text, and as chips (x: a proposal, a lock or an outcome) */
function asmKindText(x){const cat=x.cat||x.c,C=ASM_CATS[cat];if(!C)return '';return C.tg?`${C.n} of ${x.tn||'a nation'}`:`${C.n}, ${asmG(x.g).toLowerCase()}`;}
function asmKindChips(x){const cat=x.cat||x.c,m=asmTg(cat);
  if(x.rp)return '<span class="chip war">Repeal</span>';
  if(asmRd(cat))return `<span class="chip asm-rdc">For the region</span><span class="chip">${esc(ASM_CATS[cat].n)}</span>`;
  if(m)return `<span class="chip asm-mkc ${m}">${ASM_MK[m].n}</span><span class="chip">${esc(x.tn||'a nation')}</span>`;
  return `<span class="chip">${esc(ASM_CATS[cat]?ASM_CATS[cat].n:cat)}</span><span class="chip">${asmG(x.g)}</span>`;}
/* the laurel and the censure's seal, drawn */
function asmMarkIcon(m){
  if(m==='s')return `<svg class="asm-mki s" viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="9" width="20" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 14h20M11 9V6h10v3M16 23v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M9 18l14 0" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  return m==='c'?`<svg class="asm-mki c" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 27C8 25 5 18 6 9M16 27c8-2 11-9 10-18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>${[[7,12,-40],[7.5,17,-25],[10,21.5,-10],[25,12,40],[24.5,17,25],[22,21.5,10]].map(([x,y,r])=>`<ellipse cx="${x}" cy="${y}" rx="1.9" ry="3.6" transform="rotate(${r} ${x} ${y})" fill="currentColor"/>`).join('')}<circle cx="16" cy="27" r="1.6" fill="currentColor"/></svg>`
    :`<svg class="asm-mki x" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="16" r="8.5" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 2"/><path d="M11 11l10 10M21 11L11 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`;
}
/* a nation's marks in force, on its page */
function asmMarkHTML(id,now){
  const ms=asmMarkOn(id,now);if(!ms.length)return '';const npc=!!asmNpcOf(id);
  return ms.map(x=>`<div class="asm-mkb ${x.m}">${asmMarkIcon(x.m)}<div><p><b>${asmMkWord(x.m,'Commended','Condemned','Under sanctions')} by the ${esc(REG.name)} Assembly</b> until ${esc(fmtDate(x.b))}</p><p class="hint">“${esc(x.ti)}”, Resolution No. ${asmNo(x.c)}, proposed by ${asmWho(x.by,x.bn)}. ${esc(cap1(asmMarkWords(x.m,npc)))}.</p></div></div>`).join('');
}
/* the Rulebook tab: the laurels and censures in force */
function asmMarksSec(st,now){
  const ms=asmMarks(st.L,now);
  return `<section class="section asm-mks"><h2 class="h2">Laurels and censures</h2><p class="muted">A commendation or a condemnation names one nation of the region. It never enters the rulebook: once passed, it marks that nation for ${Math.round(ASM_MARK/DAY)} days.</p>
    ${ms.length?`<ul class="asm-mkl">${ms.map(x=>`<li class="asm-mkb ${x.m}">${asmMarkIcon(x.m)}<div><p><b>${asmWho(x.tg,x.tn)}</b> · ${ASM_MK[x.m].verb} until ${esc(fmtDate(x.b))}</p><p class="hint">“${esc(x.ti)}”, Resolution No. ${asmNo(x.c)}, proposed by ${asmWho(x.by,x.bn)}.</p></div></li>`).join('')}</ul>`:'<p class="hint">No nation is commended or condemned just now.</p>'}</section>`;
}
/* the Trade page: what a mark does to this nation's terms with computer nations */
function asmMarkTradeNote(id){
  const ms=asmMarkOn(id);if(!ms.length)return '';
  return ms.map(x=>`<p class="info asm-mk-tr ${x.m}">${asmMarkIcon(x.m)} ${x.m==='c'?`The Assembly’s laurel: computer nations ask ${asmPct(ASM_MK.c.trade)}% less of you`:x.m==='s'?`The Assembly’s sanctions: deals with its members deliver ${Math.round(SX_LEVY*100)}% less, and computer nations ask ${asmPct(ASM_MK.s.trade)}% more of you`:`The Assembly’s censure: computer nations ask ${asmPct(ASM_MK.x.trade)}% more of you`} until ${esc(fmtDate(x.b))}.</p>`).join('');
}
/* the proposal form: the nations a resolution may name, those it may not shown but closed, with why in brief */
const asmTgShort=w=>/first fortnight/.test(w)?'in its first fortnight':/not been seen/.test(w)?'away':/laurel/.test(w)?'already commended':/censure/.test(w)?'already condemned':'not now';
function asmTgOptions(d,st,now){
  const m=asmTg(d.cat),me=myId(),opt=(id,name)=>{const why=asmTgWhy(id,m,st.recs,now,me,st.L);return `<option value="${esc(id)}"${id===d.tg?' selected':''}${why?' disabled':''}>${esc(name)}${why?' · '+asmTgShort(why):''}</option>`;};
  const pl=st.recs.filter(r=>r.id!==me).sort((a,b)=>String(a.n.name).localeCompare(String(b.n.name))).map(r=>opt(r.id,r.n.name)).join('');
  const np=npcsUp().slice().sort((a,b)=>a.name.localeCompare(b.name)).map(x=>opt(x.id,x.name)).join('');
  return `<option value="">Choose a nation…</option>${pl?`<optgroup label="Players">${pl}</optgroup>`:''}${np?`<optgroup label="Computer nations">${np}</optgroup>`:''}`;
}
/* what a draft naming a nation would do, or why it cannot */
function asmMarkPrev(d){
  const m=asmTg(d.cat);if(!m)return '';if(!d.tg)return `<p class="hint">Choose the nation to ${m==='c'?'commend':'condemn'}.</p>`;
  const st=asmState(),why=S.asmEdit?'':asmTgWhy(d.tg,m,st.recs,Date.now(),myId(),st.L);
  return asmMarkList(m,!!asmNpcOf(d.tg))+(why?`<p class="err">${esc(why)}</p>`:'')+`<p class="hint">${m==='x'?'A condemnation passes only with two votes for every one against. ':''}It never enters the rulebook, and asks nothing of the members.</p>`;
}
function asmRules(){
  return `<details class="asm-rules-d"><summary>How the count works</summary><div class="info asm-rules"><ul>
    <li>A resolution comes to the vote every three days, at 00:00 UTC, and the count closes three days later. A vote cast after the close does not count; until then you can change it, and the reason you give with it.</li>
    <li>Each player member votes with 1. The Delegate votes with 1 plus its endorsements, up to ${asmDW(ASM_DCAP)} in all. Each computer nation casts a third of a vote, so three players voting together outweigh all of them.</li>
    <li>More votes for than against passes it. On a tie the Delegate’s vote decides: if it voted For, the resolution passes (the casting vote); otherwise a tie fails. Abstaining counts as attending, but not for either side.</li>
    <li>Once in ${ASM_VETO} votes the Delegate may veto the resolution at the vote: it then passes only with two votes for every one against. Once a week the Delegate may also call an emergency session, a vote of one day on a waiting proposal; what it passes enters the rulebook when the cycle closes.</li>
    <li>A commendation or a condemnation names one nation of the region, and never enters the rulebook. Passed, it marks that nation for ${Math.round(ASM_MARK/DAY)} days: a laurel gives its cities +${ASM_MK.c.mood} mood and better terms from computer nations; a censure gives them ${ASM_MK.x.mood} mood and worse terms. A condemnation needs two votes for every one against, and cannot name a nation in its first fortnight or one not seen for a fortnight.</li>
    <li>Sanctions name one nation too, and need two votes for every one against. Passed, for ${Math.round(ASM_SANC/DAY)} days every deal between that nation and a member delivers ${Math.round(SX_LEVY*100)}% less, its cities lose ${Math.abs(ASM_MK.s.mood)} mood, and a member still trading with it after a day is named a sanctions breaker.</li>
    <li>If you have not voted, your seat can still vote: as the member you lend your vote to, by your standing instruction on the subject, or, on holiday, by abstaining. Set these on the Members tab.</li>
    <li>A passed resolution enters the rulebook, which holds ${asmBookMax(asmCyc(Date.now()))}, and binds every member while it is there. Mild ones move two or three census figures by 1 or 2; strong ones move three or four figures by up to 4, nudge a budget line, and may make a law.</li></ul></div></details>`;
}

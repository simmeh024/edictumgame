/* ───────── Letters by post: the player's email address, confirmed by a code, and the letters they choose ─────────
   Settings › Letters by post (src/shim.js mail; functions/mail.js). The address lives only on the server; this card
   asks for it each time Settings opens. Things this nation does to another player's nation (a letter, a war, a deal)
   leave a ping (mail.ping) that the hourly mail job may turn into a letter for that player, if they asked for one. */
const ML_KINDS=[['msg','Letters from other nations','Who wrote, never what'],['now','Each letter right away','Instead of in the hourly digest; with the kind above'],['war','War','Wars declared on you, land seized, peace made'],['warn','Attacks on their way','What your border patrols have seen: the first at once, and at most one letter an hour'],['dip','Diplomacy','Trade deals, alliances, matters raised'],['news','Development news','When the Edictum team posts news'],['away','A reminder when I am away','Once, after 3 days without a visit']];
const ML_PING={war:'war',conq:'conq',peace:'peace',trade:'trade',shared:'shared',alremove:'alremove',aladmit:'aladmit',cede:'cede',hand:'cede'};
const ML={st:null,busy:false,err:'',msg:'',email:'',code:'',edit:false,loading:false,tries:0,retryAt:0};
/* the "Confirm in one click" button in the confirmation letter opens /?mailcode=<code>#settings: the code is taken
   from the address at once, and confirmed as soon as the Herald says a code is waiting for this account */
let ML_LINK=(()=>{try{const u=new URL(location.href),c=(u.searchParams.get('mailcode')||'').replace(/\D/g,'');if(!u.searchParams.has('mailcode'))return '';u.searchParams.delete('mailcode');history.replaceState(history.state,'',u.pathname+u.search+u.hash);return c.length===6?c:'';}catch(e){return '';}})();
function mlApi(){return Promise.resolve(window.claude&&typeof window.claude.use==='function'?window.claude.use('mail'):null);}
/* what an emailed confirmation link (ML_LINK) means once the Herald has said where this account stands: a code still
   waiting is confirmed at once; otherwise the player is told why the link did nothing */
function mlLinkNote(r){
  if(r&&r.wait)return null;
  if(r&&r.ok)return {msg:'This address is already confirmed.'};
  if(r&&r.email)return {err:'This confirmation link has expired: a code lasts 30 minutes. Send yourself a new one below.'};
  if(r)return {err:'This confirmation link was sent for another account. Sign in with the account you asked from and open the link again, or give your address below.'};
  return {err:'Letters by post are not available here, so the confirmation link cannot be used.'};
}
/* after a failed status check, the next try waits 5 s, then 10, 20 … up to 5 minutes */
function mlRetryWait(tries){return Math.min(300e3,5e3*Math.pow(2,Math.max(0,tries-1)));}
function mlLoad(force){if(ML.loading)return;if(ML.st&&!force&&!(ML.st.fail&&Date.now()>=ML.retryAt))return;ML.loading=true;
  mlApi().then(a=>a?a.request({step:'status'}):null).then(r=>{ML.st=r||{off:true};ML.tries=0;if(ML_LINK){const c=ML_LINK;ML_LINK='';const lk=mlLinkNote(r);if(!lk){ML.code=c;setTimeout(()=>mlDo({step:'verify',code:c},()=>{ML.code='';ML.msg='Confirmed from your letter. A welcome letter is on its way.';}),0);}else if(lk.msg)ML.msg=lk.msg;else ML.err=lk.err;}},
    ()=>{ML.st={off:true,fail:true};ML.tries++;const w=mlRetryWait(ML.tries);ML.retryAt=Date.now()+w;setTimeout(()=>{if(ML.st&&ML.st.fail&&S.view==='settings')mlLoad();},w+50);}).finally(()=>{ML.loading=false;if(S.view==='settings')render();});}
function mlDo(data,ok){if(ML.busy)return;ML.busy=true;ML.err='';ML.msg='';render();
  mlApi().then(a=>{if(!a)throw new Error('Letters are not available here.');return a.request(data);})
    .then(r=>{ML.busy=false;if(ok)ok(r);mlLoad(true);render();},e=>{ML.busy=false;ML.err=(e&&e.message)||'That did not work. Try again in a moment.';render();});}
function mailSection(){
  if(OBS)return '';mlLoad();const st=ML.st,dis=ML.busy?' disabled':'';
  const note=`${ML.err?`<p class="hint" role="alert" style="color:var(--danger,#b0262c)">${esc(ML.err)}</p>`:''}${ML.msg?`<p class="hint" role="status">${esc(ML.msg)}</p>`:''}`;
  let inner;
  if(!st)inner='<p class="hint">Asking the Herald…</p>';
  else if(st.off)inner=st.fail?`<p class="hint">The Herald could not be reached just now. The game tries again by itself. <button type="button" class="btn ghost" data-act="mail" data-f="retry">Try again</button></p>`:'<p class="hint">Letters by post are not available here.</p>';
  else if(st.ok&&!ML.edit)inner=`<p>Letters go to <b>${esc(st.email)}</b>. <button type="button" class="btn ghost" data-act="mail" data-f="edit"${dis}>Change address</button> <button type="button" class="btn ghost danger" data-act="mail" data-f="remove"${dis}>Forget my address</button></p>
      <div class="ntf-mute" role="group" aria-label="Letters I want">${ML_KINDS.filter(([k])=>k!=='warn'||caHere('ca1')).map(([k,l,h])=>`<label class="tog"${k==='warn'?' data-ca="ca1"':''}><input type="checkbox" data-ml-pref="${k}"${st.p&&st.p[k]?' checked':''}${dis}> ${esc(l)} <span class="hint">${esc(h)}</span></label>`).join('')}</div>
      <p class="hint">At most one letter about other nations every six hours, and never about what you have already seen in the game.</p>`;
  else if(st.wait&&!ML.edit)inner=`<p>A six-figure seal is on its way to <b>${esc(st.email)}</b>. It expires in 30 minutes.</p>
      <div class="field"><label for="ml-code">Confirmation code</label><input class="input" id="ml-code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" value="${esc(ML.code)}" data-ml-in="code" style="max-width:10em"></div>
      <p><button type="button" class="btn" data-act="mail" data-f="verify"${dis}>Confirm</button> <button type="button" class="btn ghost" data-act="mail" data-f="edit"${dis}>Use another address</button> <button type="button" class="btn ghost" data-act="mail" data-f="resend"${dis}>Send a new code</button></p>`;
  else inner=`<p class="hint">Give the Herald an address and choose what you want to hear about: letters from other nations, wars, diplomacy, development news, a reminder when you are away. Nothing is sent until you confirm it, and every letter has a link to stop them.</p>
      <div class="field"><label for="ml-email">Email address</label><input class="input" id="ml-email" type="email" autocomplete="email" maxlength="200" value="${esc(ML.email||(st.email||''))}" data-ml-in="email" placeholder="you@example.com"></div>
      <p><button type="button" class="btn" data-act="mail" data-f="send"${dis}>Send me a code</button>${ML.edit?` <button type="button" class="btn ghost" data-act="mail" data-f="cancel"${dis}>Cancel</button>`:''}</p>`;
  return `<section class="sg-card" id="set-mail"><h3 class="sg-ch">Letters by post <span class="sg-scope">Your account</span></h3>${inner}${note}</section>`;
}
document.addEventListener('input',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.mlIn;if(k)ML[k]=e.target.value;});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="mail"]');if(!el)return;const f=el.dataset.f;
  if(f==='retry'){if(ML.loading)return;ML.st=null;ML.tries=0;ML.retryAt=0;mlLoad(true);render();return;}
  if(f==='edit'){ML.edit=true;ML.err=ML.msg='';render();return;}
  if(f==='cancel'){ML.edit=false;ML.err='';render();return;}
  if(f==='send'||f==='resend'){const email=f==='resend'?ML.st.email:String(ML.email||'').trim();if(!email){ML.err='Write your email address first.';render();return;}
    mlDo({step:'set',email},()=>{ML.edit=false;ML.code='';ML.msg='The Herald has sent a code to '+email+'. Check your inbox (and the spam folder).';});return;}
  if(f==='verify'){const code=String(ML.code||'').replace(/\D/g,'');if(code.length!==6){ML.err='The code has six figures.';render();return;}
    mlDo({step:'verify',code},()=>{ML.code='';ML.email='';ML.msg='Confirmed. A welcome letter is on its way.';});return;}
  if(f==='remove')mlDo({step:'remove'},()=>{ML.email='';ML.msg='The Herald has forgotten your address.';});
});
document.addEventListener('change',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.mlPref;if(!k||!ML.st||!ML.st.p)return;
  const p={...ML.st.p,[k]:!!e.target.checked};ML.st.p=p;mlDo({step:'prefs',p});});
/* pings: after each save, what this nation just did to another player's nation */
const ML_SENT=new Map();
function mlPings(prev,n){
  if(OBS||!prev||!n||!n.name)return;const now=Date.now(),out=new Map();
  const player=id=>typeof id==='string'&&!!id&&!id.startsWith('npc-')&&!dmIsGroup(id)&&!NPC_SET.has(id)&&!isOffice(id)&&id!==myId()&&!dmBlocked(id);
  const top=((prev.log||[])[0]||{}).t||0;
  for(const l of n.log||[]){if(!(l.t>top))break;if(ML_PING[l.k]&&player(l.a)&&now-l.t<60000)out.set(l.a+'|'+l.k,[l.a,ML_PING[l.k]]);}
  const dmTop=Math.max(0,...(prev.dm||[]).map(m=>m.t||0));
  for(const m of n.dm||[])if(m.t>dmTop&&!m.i&&player(m.w)&&now-m.t<60000)out.set(m.w+'|msg',[m.w,'msg']);
  if(!out.size)return;
  mlApi().then(a=>{if(!a||typeof a.ping!=='function')return;for(const [key,[to,k]] of out){
    if(k==='msg'&&now-(ML_SENT.get(key)||0)<600000)continue;ML_SENT.set(key,now);a.ping(to,k,n.name);}}).catch(()=>{});
}
commit=(f=>function(n){const prev=S.nation,r=f.apply(this,arguments);try{if(S.nation!==prev)mlPings(prev,n);}catch(e){}return r;})(commit);
/* ───────── recruiting: a player's own link, and rewards for both sides as the new nation grows ─────────
   Region › Invite is its home (Settings › Account keeps the link and points there). Each player shares a link: their
   /join/<slug> (functions/join.js, made once from the nation's name: no account id in it, and a preview with their card
   where it is pasted), or, until that is known, /?recruit=<uid>&rg=<region>; each share button adds its channel
   (&via=, RC_VIA) for the admins' funnel. A visitor who opens it keeps the recruiter's id on this device (RC_KEY {r, t:
   when it was opened, g: the recruiter's region, v: the channel, hd: held for a check}); the founding page welcomes them
   by the recruiter's name and note, starts them in the recruiter's region (HOME_REG reads g, hmChosen keeps it) with the
   advisors' pins near the recruiter's capital (fdSites), and the server notes the visit for the admins' funnel
   (recruitApi.open). Once they have founded a nation after opening it, saved it and linked a sign-in account (a
   Registered Nation), the server files recruits/<own uid> {r} (functions/recruit.js, 'recruit': once only, for a nation
   founded in the last 30 days and after the recruiter's). A Guest Nation keeps the link until it links an account, with
   the two steps on its Nation page (edictum:linked asks again); its recruiter sees it waiting and may nudge it with a
   letter. A claim from the address or the device the recruiter plays from is held until the staff look (h): neither
   side is paid meanwhile (the device tells by RC_UIDS, the accounts that played on it).
   A newly filed one pays the recruit the founding gift (n.rcb {r, t, e?, x?, m?, xm?}): RC_GIFT of each of RC_RES or
   RC_SHARE.f of a day's income of each, whichever is more (ddAmt, as the daily desk scales), and RC_LAND land credits;
   ×RC_QUIET_K when it founded in a region that needs players (e), ×2 in a double-rewards weekend (x, rcEvent/live). Later
   steps (RC_STEPS: a week of play, a second city, a trade with the recruiter within RC_GOAL_MS) are read by the server
   from the saved nations (recruitApi.stepx, recruits/<uid>.m, xm the ones reached in a weekend) and pay both sides once
   each (n.rcb.m; the recruiter's n.rcm {id: steps}, n.rcx {id: 1 e | 16 x | the weekend's steps}). The recruiter's game
   lists its recruits (rcPoll), pays itself the founding gift for each new one, up to RC_MAX, and the steps they reach,
   unless it went to war with them (n.rcf); it tells the bell and the menu (log kinds recruit, rcstep and rcgrand, with
   the amounts in fx; n.rcv the last look at Invite). The recruits of its recruits pay it RC_GRAND each (n.rcgp, up to
   RC_GMAX). For RC_SPONSOR_MS after a recruit is filed, its recruiter is its sponsor: one more Supply Cache a day to it
   (SC_RULES.sponsor), and a view of how it is doing (rcMentor). The two start warmer towards each other (n.gw +RC_GW)
   with a Note of Friendship from the recruiter (their note, else a welcome), and for RC_PACT_MS neither may go to war
   with the other (functions/recruit-rules.js; n.rct {id: when filed} keeps the recruiter's side). Recruits earn the
   recruiter cosmetics (RC_UNLOCKS). The Invite tab draws an invitation card with a QR code to save or share, and a card
   for each of the nation's latest great moments (RC_MOMENTS). The words of the cards and the shared text follow the
   player's language (rcL). */
const RC_GIFT=15,RC_RES=['goods','oil','timber','iron'],RC_LAND=3,RC_MAX=100,RC_KEY='edictum.recruitBy.v1',RC_ID=/^[A-Za-z0-9_-]{6,128}$/;
/* the later steps: [bit, key, what the recruit did, materials of each of RC_RES (the floor), land credits, as its recruiter hears it] */
const RC_STEPS=[[2,'week','played a week',10,2,'played a week'],[4,'city','founded a second city',10,3,'founded a second city'],[8,'goal','traded with its recruiter',10,2,'traded with you']],RC_WEEK=7*DAY,RC_SPONSOR_MS=14*DAY;
const RC_GOAL_MS=14*DAY,RC_PACT_MS=30*DAY,RC_GW=10,RC_UIDS='edictum.uids.v1';
/* materials follow the nation's own income: a share of a day's income of each, or the floor, whichever is more */
const RC_SHARE={f:.25,s:.2,g:.1};
/* the lineage: each recruit of one of the player's recruits pays the player [materials floor, land credits] */
const RC_GRAND=[5,1],RC_GMAX=100;
/* founded where players are wanted: ×RC_QUIET_K, for a region with at most RC_QUIET of the average open region's nations
   (functions/recruit.js, quietRegion) */
const RC_QUIET_K=1.5,RC_QUIET=0.6;
/* the share buttons' channels, and the other ways a link travels (copied, the share sheet, the card's QR code, a moment's card) */
const RC_VIA={Facebook:'fb',X:'x',Mastodon:'md',WhatsApp:'wa',Bluesky:'bs',Telegram:'tg',Reddit:'rd',LinkedIn:'li',Email:'em'},RC_VIA_OK=/^[a-z]{1,8}$/;
/* what recruits earn the recruiter: [unlock, recruits needed]; and what the recruits of its recruits earn it (the lineage,
   n.rcgp): [unlock, recruits of recruits needed]. Both count the recruits paid, so up to RC_MAX and RC_GMAX */
const RC_UNLOCKS=[['t-welcoming',1],['ls-friend',2],['s-seconded',3],['e-door',4],['m-garland',5],['f-chain',10],['p-rings',15],['lp-confetti',20],
  ['c-hands',25],['t-hospitable',30],['f-bunting',35],['c-hive',40],['s-welcomed',45],['pn-arch',50],['t-host',100]];
const RC_GUNLOCKS=[['s-passed',1],['ls-heirloom',2],['e-seedling',3],['p-family',5],['f-rings',10],['c-nest',25],['pn-oak',50],['t-wellspring',100]];
const RC={busy:false,at:0,n:null,list:null,lin:null,fun:null,funAt:0,ev:null,evAt:0,tries:0,copied:false,api:null,ok:false,stepAt:0,stepBusy:false,slug:'',slugAt:0,note:null,noteBy:null,noteMsg:'',noteBusy:false,cardH:'',mo:null,held:false};
/* the player's language: French words where the page is in French (the cards and shared text are not on the page, so the
   page's translation never reaches them) */
const rcFr=()=>{try{return uiLang()==='fr';}catch(e){return false;}};
const rcL=(en,fr)=>rcFr()?fr:en;
const RC_RES_FR={goods:'biens',oil:'pétrole',timber:'bois',iron:'fer'};
(()=>{try{const u=new URL(location.href),r=u.searchParams.get('recruit'),g=u.searchParams.get('rg'),v=u.searchParams.get('via');if(!u.searchParams.has('recruit'))return;
  u.searchParams.delete('recruit');u.searchParams.delete('rg');u.searchParams.delete('via');history.replaceState(history.state,'',u.pathname+u.search+u.hash);
  if(r&&RC_ID.test(r)&&!localStorage.getItem(RC_KEY))localStorage.setItem(RC_KEY,JSON.stringify(Object.assign({r,t:Date.now()},g&&REG_BY_ID[g]?{g}:{},v&&RC_VIA_OK.test(v)?{v}:{})));}catch(e){}})();
function rcRead(){try{const o=JSON.parse(localStorage.getItem(RC_KEY)||'null');return o&&RC_ID.test(o.r)?o:null;}catch(e){return null;}}
function rcPending(){const o=rcRead();return o?o.r:'';}
function rcForget(){try{localStorage.removeItem(RC_KEY);}catch(e){}}
function rcKeep(x){try{const o=rcRead();if(o)localStorage.setItem(RC_KEY,JSON.stringify(Object.assign({},o,x)));}catch(e){}}
/* the accounts that have played on this device, for the claim (a recruit's browser that played as its recruiter) */
function rcDevNote(){try{const me=myId();if(!me||!RC_ID.test(me))return;const a=JSON.parse(localStorage.getItem(RC_UIDS)||'[]'),L=Array.isArray(a)?a.filter(x=>typeof x==='string'&&RC_ID.test(x)):[];if(L.includes(me))return;L.push(me);localStorage.setItem(RC_UIDS,JSON.stringify(L.slice(-12)));}catch(e){}}
function rcDev(by){try{const a=JSON.parse(localStorage.getItem(RC_UIDS)||'[]');return Array.isArray(a)&&a.includes(by);}catch(e){return false;}}
function rcApi(){return Promise.resolve(window.claude&&typeof window.claude.use==='function'?window.claude.use('recruit'):null).then(a=>{RC.api=a&&typeof a.claim==='function'?a:null;RC.ok=true;return RC.api;},()=>null);}
const rcPaid=n=>Array.isArray(n&&n.rcp)?n.rcp:[];
const rcmOf=n=>n&&n.rcm&&typeof n.rcm==='object'?n.rcm:{};
const rcxOf=n=>n&&n.rcx&&typeof n.rcx==='object'?n.rcx:{};
const rcfOf=n=>n&&n.rcf&&typeof n.rcf==='object'?n.rcf:{};
const rcGPaid=n=>Array.isArray(n&&n.rcgp)?n.rcgp:[];
const rcMult=(e,x)=>(e?RC_QUIET_K:1)*(x>1?2:1);
const rcLandAmt=(base,e,x)=>Math.round(base*rcMult(e,x));
const rcStepLand=(m,xm)=>RC_STEPS.reduce((s,st)=>s+((m&st[0])?st[4]*((xm&st[0])?2:1):0),0);
const rcLand=n=>{if(!n||n.npc)return 0;let s=n.rcb?rcLandAmt(RC_LAND,n.rcb.e,n.rcb.x)+rcStepLand(n.rcb.m|0,n.rcb.xm|0):0;const X=rcxOf(n),M=rcmOf(n);
  for(const id of rcPaid(n).slice(0,RC_MAX)){const c=X[id]|0;s+=rcLandAmt(RC_LAND,c&1,c&16?2:0)+rcStepLand(M[id]|0,c&14);}
  return s+Math.min(RC_GMAX,rcGPaid(n).length)*RC_GRAND[1];};
const rcCount=n=>Math.min(RC_MAX,rcPaid(n).length),rcGCount=n=>Math.min(RC_GMAX,rcGPaid(n).length);
landEarned=(f=>function(n){return f.apply(this,arguments)+rcLand(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+rcLand(n);})(earnedAt);
NORM_HOOKS.push((n,d)=>{
  const tm=v=>Number.isFinite(v)&&v>0;
  if(d&&d.rcb&&typeof d.rcb.r==='string'&&RC_ID.test(d.rcb.r)){const b={r:d.rcb.r},m=(d.rcb.m|0)&14,xm=(d.rcb.xm|0)&14;if(m)b.m=m;if(xm)b.xm=xm;if(d.rcb.e)b.e=1;if(d.rcb.x>1)b.x=2;if(d.rcb.p)b.p=1;if(tm(d.rcb.t))b.t=d.rcb.t;n.rcb=b;}else delete n.rcb;
  if(d&&Array.isArray(d.rcp)){const a=[...new Set(d.rcp.filter(x=>typeof x==='string'&&RC_ID.test(x)))].slice(0,RC_MAX);if(a.length)n.rcp=a;else delete n.rcp;}else delete n.rcp;
  const of=(k,mask)=>{const o={};if(d&&d[k]&&typeof d[k]==='object'&&n.rcp)for(const id of n.rcp){const v=(d[k][id]|0)&mask;if(v)o[id]=v;}if(Object.keys(o).length)n[k]=o;else delete n[k];};
  of('rcm',14);of('rcx',31);of('rcf',1);
  if(d&&d.rct&&typeof d.rct==='object'){const o={},now=Date.now();for(const [id,t] of Object.entries(d.rct))if(RC_ID.test(id)&&tm(t)&&now-t<RC_PACT_MS+DAY)o[id]=t;if(Object.keys(o).length)n.rct=o;else delete n.rct;}else delete n.rct;
  if(d&&Array.isArray(d.rcgp)){const a=[...new Set(d.rcgp.filter(x=>typeof x==='string'&&RC_ID.test(x)))].slice(0,RC_GMAX);if(a.length)n.rcgp=a;else delete n.rcgp;}else delete n.rcgp;
  if(d&&d.rcnu&&typeof d.rcnu==='object'){const e=Object.entries(d.rcnu).filter(([id,t])=>RC_ID.test(id)&&tm(t)).sort((a,b)=>b[1]-a[1]).slice(0,30);if(e.length)n.rcnu=Object.fromEntries(e);else delete n.rcnu;}else delete n.rcnu;
  for(const k of ['rcv','rcmo'])if(d&&tm(d[k]))n[k]=d[k];else delete n[k];
});
/* commit() keeps the stock it can account for, so gifts are paid inside a commit hook, like the desk's: m._rcg lists
   the amounts ({resource: amount} of RC_RES, worked out once before the commit so the words and the payment agree; a
   number is that much of each), or counts founding gifts */
COMMIT_HOOKS.push(n=>{if(!n)return;const k=n._rcg;delete n._rcg;
  if(Array.isArray(k))for(const a of k.slice(0,RC_MAX*4))rcGift(n,a);else if(Number.isInteger(k)&&k>0&&k<=RC_MAX)for(let i=0;i<k;i++)rcGift(n,RC_GIFT);});
function rcGift(n,a){
  const o=typeof a==='number'?Object.fromEntries(RC_RES.map(r=>[r,a])):a&&typeof a==='object'?a:null;if(!o)return;
  const now=Date.now(),st=stockNow(n,now);let any=false;
  for(const r of RC_RES){const v=Math.max(0,Math.min(1e5,Math.round(Number(o[r])||0)));if(v){st[r]=stockLimit(n,r,num0(st[r])+v,st[r]);any=true;}}
  if(any){n.stock=roundStock(st);n.stockAt=now;}
}
/* the materials a gift pays nation n: of each of RC_RES the floor or share of a day's income, whichever is more, ×k */
function rcAmts(n,floor,share,k){const o={};for(const r of RC_RES){let v=floor;try{v=ddAmt(n,r,floor,share);}catch(e){}o[r]=Math.min(1e5,Math.round(v*(k||1)));}return o;}
const rcResList=fr=>{const w=RC_RES.map(r=>fr?RC_RES_FR[r]:resName(r));return w.slice(0,-1).join(', ')+(fr?' et ':' and ')+w[w.length-1];};
/* "+15 goods, oil, timber and iron and +3 land credits", or each amount when they differ */
function rcAmtText(o,l){
  const fr=rcFr(),v=RC_RES.map(r=>Math.round(o&&typeof o==='object'?o[r]||0:o||0)),same=v.every(x=>x===v[0]);
  const mats=same?`+${fmt0(v[0])} ${rcResList(fr)}`:RC_RES.map((r,i)=>`+${fmt0(v[i])} ${fr?RC_RES_FR[r]:resName(r)}`).join(', ');
  return fr?`${mats} et +${l} crédit${l===1?'':'s'} de terre`:`${mats} and +${l} land credit${l===1?'':'s'}`;
}
const rcGiftText=(a,l)=>rcAmtText(a||RC_GIFT,l||RC_LAND);
const rcGiftWords=()=>rcL(`at least ${RC_GIFT} goods, oil, timber and iron and ${RC_LAND} land credits`,`au moins ${RC_GIFT} biens, pétrole, bois et fer et ${RC_LAND} crédits de terre`);

/* names: a nation of this region, else its public headline (summaries/, name and region, read once a while) */
const RCS=new Map(),RCSQ=new Set();
function rcHead(id){
  const x=findNation(id);if(x)return {id,name:x.n.name,reg:REG.id,x,t:Number(x.n.updatedAt)||0};
  const s=RCS.get(id);if(s&&Date.now()-s.at<10*60e3)return s;
  if(S.db&&!RCSQ.has(id)&&RC_ID.test(id)){RCSQ.add(id);
    Promise.resolve().then(()=>S.db.doc('summaries/'+id).get()).then(sn=>{const d=sn&&sn.exists?(sn.data()||{}):null;
      RCS.set(id,{id,name:d&&d.name?String(d.name).slice(0,80):'',reg:d&&REG_BY_ID[d.reg]?d.reg:'',t:d?Number(d.e)>Number(d.t)?Number(d.e):Number(d.t)||0:0,f:d?Number(d.f)||0:0,at:Date.now(),gone:!d});
      RCSQ.delete(id);
      if(id===rcPending()){const h=RCS.get(id);if(h.reg&&!(rcRead()||{}).g)rcKeep({g:h.reg});}
      quietRender();},()=>{RCSQ.delete(id);});}
  return s||null;
}
const rcNameOf=id=>{const h=rcHead(id);return h&&h.name?h.name:rcL('a new nation','une nouvelle nation');};
const rcAnon=id=>{const h=rcHead(id);return !(h&&h.name);};

/* a region that needs players: open, with at most RC_QUIET of the average open region's active nations (RSTAT, the
   counts the region picker shows; the server decides from the same counts in home/live) */
function rcQuiet(id){
  try{const open=REGIONS.map(r=>r.id).filter(r=>!regDisabled(r));if(!open.includes(id)||open.length<2)return false;
    const c=r=>Number(RSTAT.n[r])||0,avg=open.reduce((s,r)=>s+c(r),0)/open.length;return avg>0&&c(id)<=avg*RC_QUIET;}catch(e){return false;}
}
/* the double-rewards weekend now running, as the game last read it (rcEvent/live) */
const rcEv=()=>RC.ev&&RC.ev.until>Date.now()?RC.ev:null;
function rcEvRead(force){
  const now=Date.now();if(!force&&now-RC.evAt<30*60e3)return;RC.evAt=now;
  rcApi().then(api=>api&&typeof api.event==='function'?api.event():null).then(ev=>{const was=JSON.stringify(RC.ev);RC.ev=ev||null;if(was!==JSON.stringify(RC.ev))quietRender();},()=>{});
}
const rcEvWords=ev=>rcL(`Double recruiting rewards until ${fmtDate(ev.until)}: founding gifts filed now, and steps reached now, pay twice.`,`Récompenses de recrutement doublées jusqu’au ${fmtDate(ev.until)} : les bonus de fondation et les étapes atteintes maintenant comptent double.`);

/* the recruits' pact: until when this nation and `id` may not go to war (0 when they may) */
function rcPactUntil(id,now){
  const n=S.nation;now=now||Date.now();if(!n||!id||!RC_ID.test(id))return 0;let u=0;
  if(n.rcb&&n.rcb.r===id&&n.rcb.p&&n.rcb.t)u=Math.max(u,n.rcb.t+RC_PACT_MS);
  const t=(n.rct||{})[id];if(t)u=Math.max(u,t+RC_PACT_MS);
  for(const x of RC.list||[])if(x.id===id&&x.p&&!x.h&&x.t)u=Math.max(u,x.t+RC_PACT_MS);
  return u>now?u:0;
}
const rcPactWords=(id,u)=>rcL(`The recruits’ pact binds you and ${nameOf(id)} until ${fmtDate(u)}: for a month after one recruited the other, neither may declare war on the other.`,`Le pacte des recrues vous lie à ${nameOf(id)} jusqu’au ${fmtDate(u)} : pendant un mois après le recrutement, aucun des deux ne peut déclarer la guerre à l’autre.`);
tyWarBlock=(f=>function(id){const u=rcPactUntil(id);return u?rcPactWords(id,u):f.apply(this,arguments);})(tyWarBlock);
/* war on one of the player's own recruits: the steps it still owes are never paid */
declareWar=(f=>function(id){const r=f.apply(this,arguments);try{const n=S.nation;if(n&&n.wars&&n.wars[id]&&rcPaid(n).includes(id)&&!rcfOf(n)[id]){const m=clone(n);m.rcf=Object.assign({},rcfOf(m),{[id]:1});commit(m);}}catch(e){}return r;})(declareWar);
/* goodwill's reason, for the record: the recruit and its recruiter start warmer towards each other */
alGwWhy=(f=>function(n,old,id,d){if(n&&old){if(n.rcb&&n.rcb.r===id&&!(old.rcb&&old.rcb.r===id))return rcL('They recruited you','Ils vous ont recruté');if(rcPaid(n).includes(id)&&!rcPaid(old).includes(id))return rcL('You recruited them','Vous les avez recrutés');}return f.apply(this,arguments);})(alGwWhy);
const rcGwUp=(m,id)=>{m.gw=Object.assign({},m.gw||{});m.gw[id]=clamp((Number(m.gw[id])||0)+RC_GW,-GW_MAX,GW_MAX);};

/* a letter from this nation, sent with the next flush of letters (dmFlush) */
function rcLetter(m,to,x,k){if(S.mode!=='world'||OBS||!to||!RC_ID.test(to)||!x)return false;m.dm=(m.dm||[]).concat(Object.assign({w:to,t:Date.now()+Math.floor(Math.random()*900),x:String(x).slice(0,DM_MAX),q:1},k?{k}:{}));dmTrim(m);return true;}
function rcWelcomeText(id){
  const h=rcHead(id),nm=rcAnon(id)?'':rcNameOf(id),here=!h||!h.reg||h.reg===REG.id,note=(RC.note||'').trim();
  const head=rcL(`Welcome to ${here?REG.name:'Edictum'}${nm?', '+nm:''}! I am glad you founded your nation through my link.`,`Bienvenue ${here?'en '+REG.name:'dans Edictum'}${nm?', '+nm:''} ! Je suis heureux que vous ayez fondé votre nation grâce à mon lien.`);
  const pact=rcL('For a month we are bound by the recruits’ pact, so there will be no war between us. Trade with me in your first two weeks and we both get a bonus. Write to me any time if you want a hand.',
    'Pendant un mois, le pacte des recrues nous lie : pas de guerre entre nous. Commercez avec moi pendant vos deux premières semaines et nous recevrons tous les deux un bonus. Écrivez-moi quand vous voulez un coup de main.');
  return (note?note+'\n\n':'')+head+' '+pact;
}
const rcNudgeText=id=>rcL(`Hello from ${S.nation?S.nation.name:'your neighbour'}! When you link a sign-in account (the account menu, at the foot of the side bar), your nation is safe on every device, and we both get the founding bonus for my recruiting link.`,
  `Bonjour de la part de ${S.nation?S.nation.name:'votre voisin'} ! Liez un compte de connexion (le menu du compte, en bas de la barre latérale) : votre nation sera en sécurité sur tous vos appareils, et nous recevrons tous les deux le bonus de fondation de mon lien de recrutement.`);
const RC_NUDGE_MS=DAY;
const rcNudgeAt=id=>Number(((S.nation||{}).rcnu||{})[id])||0;

/* the recruit's side: after the founding save, file the claim; it pays only if it is new (or was held and is released) */
function rcClaim(){
  const n=S.nation,o=rcRead(),by=o?o.r:'';
  if(!n||!n.name||n.npc||OBS||n.rcb||!by||by===myId()){if(n&&n.name&&(n.rcb||by===myId()))rcForget();return;}
  /* a link counts for a nation founded after it was opened, not for one the player had already */
  if(o.t>0&&n.founded>0&&n.founded<o.t-60000){rcForget();return;}
  if(RC.claiming)return;RC.claiming=true;
  rcApi().then(api=>!api?{res:'none'}:typeof api.claimx==='function'?api.claimx(by,{dev:rcDev(by),via:o.v||''}):api.claim(by).then(res=>({res}))).then(r=>{RC.claiming=false;const res=r&&r.res;
    if(res==='retry'){if(++RC.tries<6)setTimeout(rcClaim,5000*RC.tries);return;}
    if(res==='none')return;
    const who=rcAnon(by)?rcL('another player','un autre joueur'):rcNameOf(by);
    if(res==='guest'){
      RC.guest=true;const o2=rcRead();
      /* once more in a while: a claim that beat the first save to the server left no founding on the funnel */
      if(o2&&!o2.gt)setTimeout(()=>{if(RC.guest&&S.nation&&!S.nation.rcb)rcClaim();},20000);
      if(o2&&!o2.gt){rcKeep({gt:1});toast({m:rcL(`You came through ${who}’s recruiting link. Link a sign-in account from the account menu and you both get a founding bonus.`,`Vous êtes venu par le lien de recrutement de ${who}. Liez un compte de connexion depuis le menu du compte et vous recevrez tous les deux un bonus de fondation.`)});}
      render();return;
    }
    if(res==='held'){
      RC.guest=false;RC.held=true;const o2=rcRead();
      if(o2&&!o2.hd){rcKeep({hd:1});toast({m:rcL(`Your founding bonus for ${who}’s link is waiting for a quick check by the Edictum Team, because you seem to play from the same place. It is paid as soon as they clear it.`,`Votre bonus de fondation pour le lien de ${who} attend une rapide vérification de l’équipe d’Edictum, car vous semblez jouer depuis le même endroit. Il sera versé dès qu’elle l’aura validé.`)});}
      render();return;
    }
    /* filed already, for this nation, and no bonus in it: the first answer was lost on the way (until 28 December 2026 the
       bonus then went with it). One filed for a nation before this one pays nothing again */
    const lost=res==='done'&&r.t>0&&S.nation&&S.nation.founded>0&&r.t>=S.nation.founded-60000;
    RC.guest=false;RC.held=false;const paid=res==='ok'||(res==='done'&&(o.hd||lost));rcForget();
    if(res==='refused'){toast(rcL(`The Edictum Team could not confirm your recruiting link, so no founding bonus was paid for it.`,`L’équipe d’Edictum n’a pas pu confirmer votre lien de recrutement : aucun bonus de fondation n’a été versé.`));render();return;}
    if(!paid||!S.nation||S.nation.rcb)return;
    rcPayFounding(by,r.e,r.x);
  });
}
function rcPayFounding(by,e,x){
  const cur=S.nation,amt=rcAmts(cur,RC_GIFT,RC_SHARE.f,rcMult(e,x)),land=rcLandAmt(RC_LAND,e,x);
  const m=clone(cur);m.rcb=Object.assign({r:by,t:Date.now(),p:1},e?{e:1}:{},x>1?{x:2}:{});m._rcg=[amt];rcGwUp(m,by);commit(m);render();
  const who=rcAnon(by)?rcL('another player','un autre joueur'):rcNameOf(by),extra=[e?rcL('more, as your region needs players','davantage, car votre région a besoin de joueurs'):'',x>1?rcL('doubled this weekend','doublé ce week-end'):''].filter(Boolean).join(', ');
  toast({m:rcL(`Welcome, recruit! You joined through ${who}’s link, so you both get a founding bonus${extra?' ('+extra+')':''}: ${rcAmtText(amt,land)} for you. More follows after a week of play, with a second city and when you trade with each other. For a month the recruits’ pact keeps war away between you.`,
    `Bienvenue, recrue ! Vous êtes venu par le lien de ${who} : vous recevez tous les deux un bonus de fondation${extra?' ('+extra+')':''}, ${rcAmtText(amt,land)} pour vous. D’autres suivront après une semaine de jeu, avec une deuxième ville et quand vous commercerez ensemble. Pendant un mois, le pacte des recrues écarte la guerre entre vous.`),cf:1});
  setTimeout(rcStepCheck,4000);
}
commit=(f=>function(n){const prev=S.nation,r=f.apply(this,arguments);try{
  if(n&&n.name&&!(prev&&prev.name)&&rcPending())setTimeout(rcClaim,4000);
  /* a second city, or a first trade with the recruiter: ask the server once the save has landed */
  if(n&&n.rcb&&prev&&((cityList(n).length>=2&&cityList(prev).length<2)||rcTraded(n)&&!rcTraded(prev)))setTimeout(()=>{RC.stepAt=0;rcStepCheck();},15000);
}catch(e){}return r;})(commit);
/* a trade with the recruiter on this side's record (the server reads both sides' records) */
function rcTraded(n){const r=n&&n.rcb&&n.rcb.r;if(!r)return false;return (n.log||[]).some(l=>l&&(l.k==='trade'||l.k==='tradeend')&&l.a===r)||(n.deals||[]).some(x=>x&&x.w===r);}
/* the recruit's later steps: asked of the server when the nation could have reached one it has not been paid for */
function rcStepCheck(){
  const n=S.nation,now=Date.now();if(!n||!n.name||n.npc||OBS||!n.rcb||RC.stepBusy||now-RC.stepAt<10*60e3)return;
  const t0=n.rcb.t||n.founded||0,goal=!t0||now-t0<=RC_GOAL_MS+DAY;
  const could=(n.founded>0&&now-n.founded>=RC_WEEK?2:0)|(cityList(n).length>=2?4:0)|(goal&&rcTraded(n)?8:0),want=could&~(n.rcb.m|0);if(!want)return;
  /* a trade the server may not count yet (an offer still open on either side): asked at most once an hour */
  if(want===8&&now-RC.goalAt<3600e3)return;if(want&8)RC.goalAt=now;
  RC.stepBusy=true;RC.stepAt=now;
  rcApi().then(api=>!api?null:typeof api.stepx==='function'?api.stepx():typeof api.step==='function'?api.step().then(m=>m==null?null:{m,xm:0}):null).then(res=>{RC.stepBusy=false;
    const cur=S.nation;if(!res||!cur||!cur.rcb)return;const pay=res.m&14&~(cur.rcb.m|0);if(!pay)return;
    const x=clone(cur),by=x.rcb.r,xm=(res.xm|0)&pay;x.rcb=Object.assign({},x.rcb,{m:(x.rcb.m|0)|pay});if(xm)x.rcb.xm=(x.rcb.xm|0)|xm;x._rcg=[];const said=[];
    for(const st of RC_STEPS)if(pay&st[0]){const k=xm&st[0]?2:1,amt=rcAmts(cur,st[3],RC_SHARE.s,k);x._rcg.push(amt);said.push(`${st[0]===8?rcL(`traded with ${rcNameOf(by)}`,`commercé avec ${rcNameOf(by)}`):rcL(st[2],{2:'joué une semaine',4:'fondé une deuxième ville'}[st[0]])}: ${rcAmtText(amt,st[4]*k)}`);}
    commit(x);render();
    toast({m:rcL(`Your nation has ${list(said)}. ${cap1(rcNameOf(by))} gets a reward too, for recruiting you.`,`Votre nation a ${said.join(' ; ')}. ${cap1(rcNameOf(by))} est récompensé aussi, pour vous avoir recruté.`),cf:1});
  },()=>{RC.stepBusy=false;});
}
RC.goalAt=0;
/* the recruiter's side: new recruits pay the founding gift, every step a recruit reaches pays once, and the recruits of
   recruits pay RC_GRAND; recruits held for a check pay nothing until they are released */
function rcPoll(force){
  const n=S.nation,now=Date.now();
  if(!n||!n.name||n.npc||OBS||RC.busy||!force&&now-RC.at<5*60e3)return;
  RC.busy=true;RC.at=now;rcEvRead(force);
  const wantFun=force||now-RC.funAt>10*60e3;if(wantFun)RC.funAt=now;
  rcApi().then(api=>api?Promise.all([api.mine(),typeof api.lineage==='function'?api.lineage():[],wantFun&&typeof api.funnel==='function'?api.funnel():undefined]):null).then(got=>{RC.busy=false;if(!got||!Array.isArray(got[0]))return;const [list0,lin0,fun]=got,me=myId();
    const was=JSON.stringify([RC.list,RC.lin,RC.fun]);if(fun!==undefined){RC.fun=fun||RC.fun;}
    const lst=list0.filter(x=>x&&RC_ID.test(x.id)&&x.id!==me).map(x=>({id:x.id,t:Number(x.t)||0,m:(Number(x.m)|0)&14,h:typeof x.h==='string'?x.h:'',e:x.e?1:0,x:Number(x.x)>1?2:0,xm:(Number(x.xm)|0)&14,p:x.p?1:0})).sort((a,b)=>b.t-a.t);
    const lin=Array.isArray(lin0)?lin0.filter(x=>x&&RC_ID.test(x.id)&&x.id!==me&&RC_ID.test(x.r)).map(x=>({id:x.id,r:x.r,t:Number(x.t)||0,h:typeof x.h==='string'?x.h:''})).sort((a,b)=>b.t-a.t):[];
    RC.list=lst;RC.lin=lin;RC.n=lst.filter(x=>!x.h).length;
    const cur=S.nation;if(!cur||!cur.name)return;const paid=new Set(rcPaid(cur)),room=Math.max(0,RC_MAX-paid.size),ok=lst.filter(x=>!x.h);
    const fresh=ok.filter(x=>!paid.has(x.id)).slice(0,room),rcm=rcmOf(cur),F=rcfOf(cur),stepped=[];
    for(const x of ok){const isPaid=paid.has(x.id)||fresh.includes(x);if(!isPaid||F[x.id])continue;const due=x.m&~(rcm[x.id]|0);if(due)stepped.push([x,due]);}
    const gpaid=new Set(rcGPaid(cur)),gfresh=lin.filter(x=>!x.h&&!gpaid.has(x.id)).slice(0,Math.max(0,RC_GMAX-gpaid.size));
    if(!fresh.length&&!stepped.length&&!gfresh.length){if(was!==JSON.stringify([RC.list,RC.lin,RC.fun]))quietRender();return;}
    const m=clone(cur),t=Date.now(),gifts=[],log=[],said=[],mx=Object.assign({},rcxOf(m)),mt=Object.assign({},m.rct||{});let letters=0;
    m.rcp=rcPaid(m).concat(fresh.map(x=>x.id)).slice(0,RC_MAX);
    for(const x of fresh){const amt=rcAmts(cur,RC_GIFT,RC_SHARE.f,rcMult(x.e,x.x)),land=rcLandAmt(RC_LAND,x.e,x.x),fx=rcAmtText(amt,land);
      gifts.push(amt);log.push({t,k:'recruit',a:x.id,fx});const c=(x.e?1:0)|(x.x?16:0);if(c)mx[x.id]=c;if(x.p&&x.t)mt[x.id]=x.t;
      rcGwUp(m,x.id);if(rcLetter(m,x.id,rcWelcomeText(x.id),'friend'))letters++;
      said.push(rcL(`${cap1(rcNameOf(x.id))} founded a nation through your recruiting link: ${fx}`,`${cap1(rcNameOf(x.id))} a fondé une nation grâce à votre lien de recrutement : ${fx}`));}
    const mm=Object.assign({},rcmOf(m));
    for(const [x,due] of stepped){mm[x.id]=(mm[x.id]|0)|due;for(const st of RC_STEPS)if(due&st[0]){const k=x.xm&st[0]?2:1,amt=rcAmts(cur,st[3],RC_SHARE.s,k),fx=rcAmtText(amt,st[4]*k);
      if(k>1)mx[x.id]=(mx[x.id]|0)|st[0];gifts.push(amt);log.push({t,k:'rcstep',a:x.id,b:st[1],fx});said.push(`${cap1(rcNameOf(x.id))} ${rcL(st[5],{2:'a joué une semaine',4:'a fondé une deuxième ville',8:'a commercé avec vous'}[st[0]])}: ${fx}`);}}
    for(const x of gfresh){const amt=rcAmts(cur,RC_GRAND[0],RC_SHARE.g,1),fx=rcAmtText(amt,RC_GRAND[1]);gifts.push(amt);log.push({t,k:'rcgrand',a:x.id,b:x.r,fx});
      said.push(rcL(`${cap1(rcNameOf(x.id))} founded a nation through ${rcNameOf(x.r)}’s link, one of your recruits: ${fx}`,`${cap1(rcNameOf(x.id))} a fondé une nation grâce au lien de ${rcNameOf(x.r)}, l’une de vos recrues : ${fx}`));}
    if(gfresh.length)m.rcgp=rcGPaid(m).concat(gfresh.map(x=>x.id)).slice(0,RC_GMAX);
    if(Object.keys(mm).length)m.rcm=mm;if(Object.keys(mx).length)m.rcx=mx;if(Object.keys(mt).length)m.rct=mt;m._rcg=gifts;
    /* in the record for everyone to see (the newspaper reports new recruits) */
    m.log=log.concat(m.log||[]).slice(0,60);
    const nu=rcNewUnl(cur,m);if(nu.length)said.push(rcL(`New in Customise: ${list(nu.map(id=>achUnlockWords(id)||UNLOCKS[id].n))}`,`Nouveau dans Personnaliser : ${nu.map(id=>UNLOCKS[id].n).join(', ')}`));
    commit(m);render();if(letters)setTimeout(dmFlush,0);
    toast({m:said.join('. ')+'.',cf:1});
  },()=>{RC.busy=false;});
}
setTimeout(()=>{rcDevNote();rcClaim();rcPoll(true);rcStepCheck();rcNoteLoad();},8000);
window.addEventListener('edictum:linked',()=>{RC.tries=0;RC.guest=false;rcDevNote();setTimeout(rcClaim,1500);});
/* every ten minutes: the recruiter's list, the recruit's steps, and a claim held for a check, asked again */
setInterval(()=>{if(!document.hidden){rcPoll(false);rcStepCheck();const o=rcRead();if(o&&o.hd&&S.nation&&S.nation.name&&!S.nation.rcb){RC.tries=0;rcClaim();}}},10*60e3);
/* the visit, once per device and recruiter, for the admins' funnel */
setTimeout(()=>{const o=rcRead();if(!o||o.op||S.nation&&S.nation.name)return;rcApi().then(api=>api&&typeof api.open==='function'?api.open(o.r,o.v||''):false).then(ok=>{if(ok)rcKeep({op:1});});},6000);
/* the player's link: their /join/ link once the server has made it (asked for once a session), else the plain one;
   via: the channel it is shared through */
function rcSlug(){
  if(RC.slug||OBS||!S.nation||!S.nation.name||!RC.api||!S.uid)return RC.slug;const now=Date.now();if(now-RC.slugAt<60e3)return '';RC.slugAt=now;
  Promise.resolve(typeof RC.api.joinLink==='function'?RC.api.joinLink():'').then(s=>{if(s&&/^[a-z0-9-]{1,48}$/.test(s)&&s!==RC.slug){RC.slug=s;const c=document.getElementById('rc-card');if(c)delete c.dataset.drawn;quietRender();}},()=>{});
  return '';
}
function rcLink(via){const v=via&&RC_VIA_OK.test(via)?via:'';const s=RC.slug;return s?location.origin+'/join/'+s+(v?'?via='+v:''):location.origin+'/?recruit='+encodeURIComponent(myId())+'&rg='+encodeURIComponent(REG.id)+(v?'&via='+v:'');}
function rcSponsoring(id,now){const x=(RC.list||[]).find(r=>r.id===id);return !!x&&!x.h&&x.t>0&&(now||Date.now())-x.t<=RC_SPONSOR_MS;}
/* the player's own note on their invitation (recruitNote/<uid>): read once a session, saved through the server */
function rcNoteLoad(){if(RC.note!==null||OBS||!S.uid)return;RC.note='';rcApi().then(api=>api&&typeof api.noteOf==='function'?api.noteOf(myId()):'').then(m=>{RC.note=m||'';quietRender();},()=>{});}
/* the recruiter's note, for the visitor's welcome */
function rcNoteOf(by){if(RC.noteBy&&RC.noteBy.id===by)return RC.noteBy.m;RC.noteBy={id:by,m:''};rcApi().then(api=>api&&typeof api.noteOf==='function'?api.noteOf(by):'').then(m=>{if(RC.noteBy&&RC.noteBy.id===by&&m){RC.noteBy.m=m;quietRender();}},()=>{});return '';}
const RC_NOTE_MAX=140;
function rcNoteSave(){
  const el=document.getElementById('rc-note');if(!el||RC.noteBusy)return;const m=el.value.replace(/\s+/g,' ').trim().slice(0,RC_NOTE_MAX);
  RC.noteBusy=true;RC.noteMsg='';render();
  rcApi().then(api=>api&&typeof api.note==='function'?api.note(m):{ok:false}).then(r=>{RC.noteBusy=false;
    if(r&&r.ok){RC.note=r.m||'';RC.noteMsg=RC.note?rcL('Saved. Visitors who open your link read it, and it is on your card.','Enregistré. Les visiteurs qui ouvrent votre lien le lisent, et il figure sur votre carte.'):rcL('Your note is cleared.','Votre mot est effacé.');const c=document.getElementById('rc-card');if(c)delete c.dataset.drawn;}
    else RC.noteMsg=r&&r.why==='rc_note_link'?rcL('Leave links and web addresses out of your note: your recruiting link is on the card already.','Pas de liens ni d’adresses web dans votre mot : votre lien de recrutement figure déjà sur la carte.'):rcL('That did not save. Try again in a moment.','L’enregistrement a échoué. Réessayez dans un instant.');
    render();},()=>{RC.noteBusy=false;RC.noteMsg=rcL('That did not save. Try again in a moment.','L’enregistrement a échoué. Réessayez dans un instant.');render();});
}

/* cosmetics for recruiting: a title, a decree stamp, a flag frame and a charge for the arms */
Object.assign(UNLOCKS,{'t-welcoming':{k:'title',n:'the Welcoming',src:'rc'},'s-seconded':{k:'stamp',n:'Seconded, in green',src:'rc'},
  'f-chain':{k:'frame',n:'Chain of friendship',src:'rc'},'c-hands':{k:'charge',n:'Clasped hands',src:'rc'}});
UNLOCK_SOURCES.push({earned:n=>{if(!n||n.npc)return [];const a=rcCount(n),g=rcGCount(n);return RC_UNLOCKS.filter(([,k])=>a>=k).concat(RC_GUNLOCKS.filter(([,k])=>g>=k)).map(([id])=>id);},
  how:id=>{const r=RC_UNLOCKS.find(q=>q[0]===id);if(r)return `Recruit ${r[1]===1?'a player':r[1]+' players'} through your link (Region › Invite).`;
    const g=RC_GUNLOCKS.find(q=>q[0]===id);return g?`Have the players you recruited bring in ${g[1]===1?'a player':g[1]+' players'} of their own (Region › Invite).`:null;}});
CZ_CHB.hands='two hands conjoined';
czCharge=(f=>function(k,c,d,flat){
  if(k!=='hands')return f.apply(this,arguments);
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.4}" stroke-linecap="round" stroke-linejoin="round"/>`;
  /* two cuffed forearms meeting in a clasp: the lower hand from the dexter side, the upper from the sinister, its
     thumb along the top */
  return czSil([['M3,36L22,31L27,73L8,78Z',0],['M97,36L78,31L73,73L92,78Z',0],
    ['M24,38C36,33 47,35 55,41L71,50C77,54 76,62 70,64L56,67C45,72 34,73 26,70Z',0],
    ['M76,35C64,29 49,31 40,38L27,47C22,51 24,58 30,58L46,56C57,61 67,63 74,67Z',0],['M40,38C44,28 56,27 60,33L52,39Z',0]],c,d,flat)
    +L('M34,47L50,46M33,52L51,52M36,57L53,58M60,58L70,57',1.3)+L('M22,33L27,73M78,33L73,73',1.2);
})(czCharge);
CZ_FR['f-chain']=[18,18,264];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-chain')return f.apply(this,arguments);
  /* links of a chain all round, upright and lying in turn */
  const pts=czPerim(8,8,284,H-16,Math.max(26,Math.round((568+2*(H-16))/14)));
  const links=pts.map(([x,y,a],i)=>`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${i%2?3.6:7.2}" ry="${i%2?7.2:3.6}" transform="rotate(${a} ${x.toFixed(1)} ${y.toFixed(1)})" fill="none" class="czf-ink" stroke-width="2.4"/>`).join('');
  return [`<rect width="300" height="${H}" class="czf-sheet"/>${links}`,''];
})(czFrameArt);
czStampArt=(f=>function(s){return s==='s-seconded'?'<span class="cz-enx cz-enx-sec">Seconded</span>':f.apply(this,arguments);})(czStampArt);

/* ── more for recruiting (27 Nov 2026): designs at 2, 4, 5, 15, 20, 30, 35, 40, 45, 50 and 100 recruits, and designs of
   their own for the recruits of a player's recruits at 1, 2, 3, 5, 10, 25, 50 and 100 (RC_UNLOCKS, RC_GUNLOCKS). Each is
   a kind Customise already has: wax and paper for letters, a flag emblem, a motto frame, a banner pattern, a flag frame,
   a charge, a decree stamp, a mark beside the capital on the map and a title ── */
Object.assign(UNLOCKS,{
  'ls-friend':{k:'seal',n:'Friendship wax',src:'rc'},'e-door':{k:'emblem',n:'Open door',src:'rc'},'m-garland':{k:'motto',n:'Garland',src:'rc'},
  'p-rings':{k:'pattern',n:'Linked rings',src:'rc'},'lp-confetti':{k:'paper',n:'Confetti',src:'rc'},'t-hospitable':{k:'title',n:'the Hospitable',src:'rc'},
  'f-bunting':{k:'frame',n:'Bunting',src:'rc'},'c-hive':{k:'charge',n:'Beehive',src:'rc'},'s-welcomed':{k:'stamp',n:'Welcomed, in gold',src:'rc'},
  'pn-arch':{k:'pin',n:'Welcome arch',src:'rc'},'t-host':{k:'title',n:'the Host of Nations',src:'rc'},
  's-passed':{k:'stamp',n:'Passed on',src:'rc'},'ls-heirloom':{k:'seal',n:'Heirloom wax',src:'rc'},'e-seedling':{k:'emblem',n:'Seedling',src:'rc'},
  'p-family':{k:'pattern',n:'Family tree',src:'rc'},'f-rings':{k:'frame',n:'Growth rings',src:'rc'},'c-nest':{k:'charge',n:'Nest',src:'rc'},
  'pn-oak':{k:'pin',n:'Great oak',src:'rc'},'t-wellspring':{k:'title',n:'the Wellspring',src:'rc'}});
/* the designs a nation gains between two of its records: a recruit or a recruit's recruit paid takes the count past a step */
function rcNewUnl(a,b){const a1=rcCount(a),b1=rcCount(b),a2=rcGCount(a),b2=rcGCount(b);
  return RC_UNLOCKS.filter(([,k])=>a1<k&&b1>=k).concat(RC_GUNLOCKS.filter(([,k])=>a2<k&&b2>=k)).map(([id])=>id);}
/* the charges and emblems: an open door, a seedling, a beehive and a nest (100 × 100, as czCharge draws) */
Object.assign(CZ_CHB,{hive:'a beehive',nest:'a nest with three eggs'});
czCharge=(f=>function(k,c,d,flat){
  if(k!=='door'&&k!=='seedling'&&k!=='hive'&&k!=='nest')return f.apply(this,arguments);
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.4}" stroke-linecap="round" stroke-linejoin="round"/>`,D=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${d}"/>`;
  switch(k){
    /* an arched doorway with a keystone, its door swung open on the left, and a step before it */
    case 'door':return czSil([['M30,90V41A20,20 0 0 1 70,41V90',7],['M45,12H55L53,22H47Z',0],['M31,44L14,38V93L31,90Z',0],['M18,93H86',5]],c,d,flat)
      +L('M18,47L27,49.5V62L18,60Z',1.2)+L('M18,68L27,68.5V82L18,84Z',1.2)+D(25,66,1.8);
    /* a sprout of two leaves from a mound of earth */
    case 'seedling':return czSil([['M14,88Q50,64 86,88Z',0],['M50,80C50,66 47,56 50,44',5],['M49,54C39,54 25,48 20,33C35,30 47,39 49,54Z',0],['M51,46C55,33 68,24 83,26C82,41 67,48 51,46Z',0]],c,d,flat)
      +L('M48,52C40,48 30,41 24,35',1.2)+L('M53,44C61,38 70,31 80,28',1.2);
    /* a straw skep on its board, banded, its door at the foot, and a bee on either side */
    case 'hive':return czSil([['M24,80C19,55 28,25 50,19C72,25 81,55 76,80Z',0],['M15,80H85V88H15Z',0],[czEll(85,30,5,3.4,-25),0],[czEll(15,42,5,3.4,25),0]],c,d,flat)
      +L('M25,70Q50,66 75,70',1.6)+L('M25,58Q50,53 75,58',1.6)+L('M29,46Q50,41 71,46',1.6)+L('M37,33Q50,29 63,33',1.6)
      +`<path d="M43,80V74A7,7 0 0 1 57,74V80Z" fill="${d}"/>`
      +L('M83,27Q80,21 85,22M87,27Q89,21 92,24',1.1)+L('M13,39Q10,33 15,34M17,39Q19,33 22,36',1.1)+L('M84,31L86,29.5M15,43L17,41.5',1);
    /* three eggs in a nest of woven twigs */
    case 'nest':return czSil([[czEll(37,50,9,12,-14),0],[czEll(63,50,9,12,14),0],[czEll(50,45,9.5,12.5,0),0],
        ['M13,52C15,78 32,89 50,89C68,89 85,78 87,52C70,61 30,61 13,52Z',0],['M13,52L5,46',3],['M87,52L95,46',3],['M86,63L95,66',2.5],['M14,63L5,66',2.5]],c,d,flat)
      +L('M40.5,50A9.5,12.5 0 0 1 59.5,50',1.3)+L('M13,52C30,61 70,61 87,52',1.6)+L('M19,63C35,71 65,71 81,63',1.4)+L('M23,73C39,80 61,80 77,73',1.4)+L('M31,82C43,86 57,86 69,82',1.4)
      +L('M30,61L44,67M56,67L70,61M38,78L50,74L62,78',1.1);
  }
  return '';
})(czCharge);
/* the flag designer's emblems were listed when the game loaded (CZ_EMBS): these two join them */
for(const id of ['e-door','e-seedling']){EMBLEMS[id]=UNLOCKS[id].n;if(!CZ_EMBS.includes(id))CZ_EMBS.push(id);}
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-door'&&e!=='e-seedling')return f.apply(this,arguments);const s=r/40;
  return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${czCharge(e.slice(2),col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);
/* the banner patterns: linked rings, and a family tree (a forebear, two children, four grandchildren) */
function rcFamTree(x,y){const O=(cx,cy)=>`<circle cx="${cx}" cy="${cy}" r="3"/>`;
  return O(x,y)+`<path d="M${x},${y+3}V${y+12}M${x-16},${y+20}V${y+12}H${x+16}V${y+20}M${x-16},${y+26}V${y+32}M${x-24},${y+40}V${y+32}H${x-8}V${y+40}M${x+16},${y+26}V${y+32}M${x+8},${y+40}V${y+32}H${x+24}V${y+40}"/>`
    +O(x-16,y+23)+O(x+16,y+23)+[-24,-8,8,24].map(dx=>O(x+dx,y+43)).join('');}
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-rings'&&p!=='p-family')return f.apply(this,arguments);
  const id='czp'+(++czSeq),O=(x,y)=>`<circle cx="${x}" cy="${y}" r="9"/>`;
  const tile=p==='p-rings'?`<pattern id="${id}" width="64" height="44" patternUnits="userSpaceOnUse">${O(14,11)+O(29,11)+O(46,33)+O(61,33)+O(-3,33)}</pattern>`
    :`<pattern id="${id}" width="120" height="96" patternUnits="userSpaceOnUse">${rcFamTree(30,8)+rcFamTree(90,56)+rcFamTree(90,-40)}</pattern>`;
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><defs>${tile}</defs><rect width="1000" height="320" fill="url(#${id})" stroke="none"/></g></svg>`;
})(czPatSVG);
/* the flag frames: bunting in two swags along the top, and the growth rings of a slice of trunk */
CZ_FR['f-bunting']=[18,30,264,18];CZ_FR['f-rings']=[20,20,260];
czFrameArt=(f=>function(fr,H,id){
  const q=v=>(+v).toFixed(1);
  if(fr==='f-bunting'){
    const C=['#d9434e','#f2b632','#3a7bd5','#45a35a','#e86fa6'];let str='',fl='',i=0;
    for(const [x0,x1] of [[4,150],[150,296]]){str+=`M${x0},6Q${(x0+x1)/2},26 ${x1},6`;
      for(let k=1;k<8;k++){const t=k/8,x=x0+(x1-x0)*t,y=6+40*t*(1-t);fl+=`<path d="M${q(x-5.5)},${q(y)}H${q(x+5.5)}L${q(x)},${q(y+13)}Z" fill="${C[i++%C.length]}" stroke="rgba(0,0,0,.35)" stroke-width=".6" stroke-linejoin="round"/>`;}}
    return [`<rect width="300" height="${q(H)}" class="czf-sheet"/><rect x="3" y="3" width="294" height="${q(H-6)}" fill="none" class="czf-ink" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="0.1 5" opacity=".7"/>`,
      `<path d="${str}" fill="none" class="czf-ink" stroke-width="1.2"/>${fl}`];
  }
  if(fr==='f-rings'){
    const r=rng(hash('rings'));let rings='';
    for(let i=0;i<6;i++){const ins=6+i*2.6,j=()=>q((r()-.5)*.8);
      rings+=`<rect x="${q(ins)}" y="${q(ins)}" width="${q(300-2*ins)}" height="${q(H-2*ins)}" rx="${Math.max(4,16-i*2)}" transform="translate(${j()} ${j()})" fill="none" stroke="${i%2?'#b4824e':'#8a5a2c'}" stroke-width="${i%2?1:1.6}" opacity=".85"/>`;}
    return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ecd2a6"/><stop offset=".5" stop-color="#dfbb85"/><stop offset="1" stop-color="#cfa369"/></linearGradient></defs><rect x="1.5" y="1.5" width="297" height="${q(H-3)}" rx="18" fill="url(#${id})" stroke="#5d3b1e" stroke-width="3"/>`+rings,''];
  }
  return f.apply(this,arguments);
})(czFrameArt);
/* the decree stamps: Welcomed in gold, and Passed on, hand to hand */
czStampArt=(f=>function(s){return s==='s-welcomed'?'<span class="cz-enx cz-enx-wel">Welcomed</span>':s==='s-passed'?'<span class="cz-enx cz-enx-pass">Passed on<span>hand to hand</span></span>':f.apply(this,arguments);})(czStampArt);
/* beside the capital: a welcome arch hung with a garland, and a great oak */
const RC_ARCH='<path d="M47,46V25Q56,13 65,25V46" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M47,25Q56,13 65,25" fill="none" stroke="#45a35a" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="1.5 2.6"/><circle cx="51" cy="19.5" r="1.6" fill="#e0566b"/><circle cx="56" cy="17.2" r="1.6" fill="#3a7bd5"/><circle cx="61" cy="19.5" r="1.6" fill="#f2b632"/>';
const RC_OAK='<path d="M57,46V30" stroke="#6b4a2b" stroke-width="2.6" stroke-linecap="round"/><circle cx="50" cy="26" r="6" fill="#4f7a3a" stroke="currentColor" stroke-width="1"/><circle cx="64" cy="26" r="6" fill="#4f7a3a" stroke="currentColor" stroke-width="1"/><circle cx="57" cy="20" r="7.5" fill="#4f7a3a" stroke="currentColor" stroke-width="1"/><circle cx="57" cy="28" r="6" fill="#4f7a3a"/>';
pnSVG=(f=>function(id,n){const h=f.apply(this,arguments);return id==='pn-arch'?h.replace('</svg>',()=>RC_ARCH+'</svg>'):id==='pn-oak'?h.replace('</svg>',()=>RC_OAK+'</svg>'):h;})(pnSVG);
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];g.lineCap='round';g.lineJoin='round';
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-arch'&&pin!=='pn-oak')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-17*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+16*u&&bx-6*u<q.x+q.w&&q.y<by&&top-8*u<q.y+q.h);k++){by+=6;top+=6;}
    if(pin==='pn-arch'){
      /* two posts and a round top, the garland along it with three flowers */
      const w=12*u,y0=top+6*u,arch=new Path2D(),gar=new Path2D();
      arch.moveTo(bx,by);arch.lineTo(bx,y0);arch.quadraticCurveTo(bx+w/2,top-5*u,bx+w,y0);arch.lineTo(bx+w,by);
      gar.moveTo(bx,y0);gar.quadraticCurveTo(bx+w/2,top-5*u,bx+w,y0);
      g.strokeStyle=M.col.sheet;g.lineWidth=5;g.stroke(arch);g.strokeStyle=M.col.ink;g.lineWidth=1.8;g.stroke(arch);
      g.setLineDash([1.5*u,2.4*u]);g.strokeStyle='#45a35a';g.lineWidth=3*u;g.stroke(gar);g.setLineDash([]);
      for(const [t,c] of [[.25,'#e0566b'],[.5,'#3a7bd5'],[.75,'#f2b632']]){g.beginPath();g.arc(bx+w*t,y0-11*u*t*(1-t)*2,1.6*u,0,Math.PI*2);g.fillStyle=c;g.fill();}
    }else{
      /* a trunk and a round crown of four clumps, a paper halo round it all */
      const cx=bx+6*u,tr=new Path2D(),C=[[-6,6,5.5],[6,6,5.5],[0,0,7],[0,8,5.5]].map(([dx,dy,r])=>[cx+dx*u,top+dy*u,r*u]);
      tr.moveTo(cx,by);tr.lineTo(cx,top+9*u);
      g.strokeStyle=M.col.sheet;g.lineWidth=5;g.stroke(tr);
      const disc=(r0,col)=>{g.fillStyle=col;for(const [x0,y0,r] of C){g.beginPath();g.arc(x0,y0,r+r0,0,Math.PI*2);g.fill();}};
      disc(2.4,M.col.sheet);g.strokeStyle='#6b4a2b';g.lineWidth=2.4;g.stroke(tr);disc(1,M.col.ink);disc(0,'#4f7a3a');
    }});
}});
/* the ladders on the Invite tab: each design drawn small, what it is, and how far the player is from it */
const RC_UL_KW={title:['a title for your nation','un titre pour votre nation'],stamp:['a stamp for your decrees','un tampon pour vos décrets'],
  frame:['a frame for your flag','un cadre pour votre drapeau'],charge:['a charge for your arms','un meuble pour vos armoiries'],
  emblem:['an emblem for your flag','un emblème pour votre drapeau'],pattern:['a pattern behind your banner','un motif derrière votre bannière'],
  motto:['a frame for your motto','un cadre pour votre devise'],seal:['wax for your letters','une cire pour vos lettres'],
  paper:['paper for your letters','un papier pour vos lettres'],pin:['beside your capital on the map','à côté de votre capitale sur la carte']};
function rcUlArt(id,n){const U=UNLOCKS[id];if(!U)return '';try{switch(U.k){
  case 'title':return '<svg class="rc-ul-ti" viewBox="0 0 34 20" aria-hidden="true"><path d="M2,4H32L28,10L32,16H2L6,10Z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M10,10H24" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
  case 'stamp':return `<span class="rc-ul-st">${czStampArt(id,n)}</span>`;
  case 'pin':return pnSVG(id,n);
  case 'motto':return `<span class="cz-mf mf-${esc(id.slice(2))} rc-ul-mf">Aa</span>`;
  case 'charge':case 'emblem':return `<svg class="rc-ul-ch" viewBox="0 0 100 100" aria-hidden="true">${czCharge(id.slice(2),'currentColor','var(--sheet)',1)}</svg>`;
}return tutArt(id);}catch(e){return '';}}
function rcUlRow(n,id,k,cnt){const u=UNLOCKS[id];if(!u)return '';const got=cnt>=k,kw=RC_UL_KW[u.k]||['',''];
  return `<li class="${got?'ok':''}" data-id="${esc(id)}"><span class="rc-ul-k">${esc(rcL(k===1?'1 recruit':k+' recruits',k===1?'1 recrue':k+' recrues'))}</span><span class="rc-ul-v" aria-hidden="true">${rcUlArt(id,n)}</span><span><b>${esc(cap1(u.n))}</b> <span class="hint">${esc(rcL(kw[0],kw[1]))}</span></span><span class="rc-ul-s">${got?rcL('✓ Yours','✓ À vous'):rcL(`${cnt} of ${k}`,`${cnt} sur ${k}`)}</span></li>`;}
/* what the player has and the next three in view, the rest folded (open as the player left it, across redraws) */
function rcUlHTML(n,L,cnt,key){
  const nx=L.findIndex(([,k])=>cnt<k),cut=nx<0?L.length:Math.min(L.length,nx+3),rows=a=>a.map(([id,k])=>rcUlRow(n,id,k,cnt)).join(''),rest=L.slice(cut);
  const open=!!(RC.ulOpen&&RC.ulOpen[key]),top=rest.length?rest[rest.length-1][1]:0;
  return `<div class="rc-uls" id="rc-uls-${key}"><ul class="rc-ul">${rows(L.slice(0,cut))}</ul>${rest.length?`<details class="rc-ul-more" data-rcul="${key}"${open?' open':''}><summary>${esc(rcL(`${rest.length} more, up to ${top} recruits`,`${rest.length} de plus, jusqu’à ${top} recrues`))}</summary><ul class="rc-ul">${rows(rest)}</ul></details>`:''}</div>`;
}
if(typeof document!=='undefined'&&typeof document.addEventListener==='function')document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.rcul){RC.ulOpen=Object.assign({},RC.ulOpen,{[d.dataset.rcul]:d.open});}},true);

/* ── the Invite tab on the Region page, its home ── */
let RC_FREE={T:null,k:0,all:0};
function rcFreeLand(){const T=territory();if(RC_FREE.T!==T){let k=0,all=0;for(let i=0;i<MAP.N;i++)if(MAP.T[i]>=2){all++;if(T.owner[i]<0)k++;}RC_FREE={T,k,all};}return RC_FREE.k;}
/* how much of the region's land is unclaimed, in words: "Most of the land", "About 30% of the land", "Only 12 hexes of land" */
function rcFreeWords(){const k=rcFreeLand(),a=RC_FREE.all||1,p=k/a;if(!k)return '';
  return p>=0.6?`Most of the land in ${REG.name} is still unclaimed.`:p>=0.02?`About ${Math.round(p*100)}% of the land in ${REG.name} is still unclaimed.`:`Only ${fmt0(k)} ${k===1?'hex':'hexes'} of land ${k===1?'is':'are'} still unclaimed in ${REG.name}.`;}
const RC_SHARE_TO=[
  ['Facebook',(u,t)=>`https://www.facebook.com/sharer/sharer.php?u=${u}`],
  ['X',(u,t)=>`https://x.com/intent/post?text=${t}&url=${u}`],
  ['Mastodon',(u,t)=>`https://mastodonshare.com/?text=${t}&url=${u}`],
  ['WhatsApp',(u,t)=>`https://wa.me/?text=${t}%20${u}`],
  ['Bluesky',(u,t)=>`https://bsky.app/intent/compose?text=${t}%20${u}`],
  ['Telegram',(u,t)=>`https://t.me/share/url?url=${u}&text=${t}`],
  ['Reddit',(u,t)=>`https://www.reddit.com/submit?url=${u}&title=${t}`],
  ['LinkedIn',(u,t)=>`https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
  ['Email',(u,t)=>`mailto:?subject=${encodeURIComponent(rcL('Come and found a nation in Edictum','Venez fonder une nation dans Edictum'))}&body=${t}%0A%0A${u}`]
];
const rcShareText=n=>rcL(`I rule ${n.name} in ${REG.name}, in Edictum, a game of nations and edicts. Found yours beside me through my link and we both get a bonus:`,
  `Je gouverne ${n.name} en ${REG.name}, dans Edictum, un jeu de nations et d’édits. Fondez la vôtre à côté de moi grâce à mon lien et nous recevrons tous les deux un bonus :`);
function rcLinkRow(n){
  const link=rcLink(),t=encodeURIComponent(rcShareText(n));
  return `<div class="field"><label for="rc-link">${rcL('Your recruiting link','Votre lien de recrutement')}</label><div class="rc-row"><input class="input" id="rc-link" readonly value="${esc(link)}" data-no-tr><button type="button" class="btn" data-act="rc-copy">${RC.copied?rcL('Copied','Copié'):rcL('Copy link','Copier le lien')}</button>${navigator.share?`<button type="button" class="btn ghost" data-act="rc-share">${rcL('Share…','Partager…')}</button>`:''}</div></div>
    <div class="rc-share" role="group" aria-label="${rcL('Share your link on','Partager votre lien sur')}">${RC_SHARE_TO.map(([nm,f])=>`<a class="chip-btn" href="${esc(f(encodeURIComponent(rcLink(RC_VIA[nm])),t))}" target="_blank" rel="noopener noreferrer" data-via="${RC_VIA[nm]}">${nm}</a>`).join('')}</div>`;
}
function rcStatus(n){
  const paid=rcPaid(n).length,cnt=Math.max(paid,RC.n||0),cr=rcLand(n)-(n.rcb?rcLandAmt(RC_LAND,n.rcb.e,n.rcb.x)+rcStepLand(n.rcb.m|0,n.rcb.xm|0):0);
  return `${cnt?`${cnt===1?'One player has':cnt+' players have'} founded a nation through your link${paid?`, earning you ${cr} land credits so far`:''}.${cnt>=RC_MAX?` Rewards stop at ${RC_MAX} recruits; thank you for the rest.`:''}`:'No one has founded a nation through your link yet.'}`;
}
/* the steps of one recruit, as ticks */
const RC_TICKS=[[1,'Founded','Fondée'],[2,'A week of play','Une semaine de jeu'],[4,'A second city','Une deuxième ville'],[8,'A trade together','Un échange ensemble']];
function rcStepsHTML(m,cls){return `<ol class="rc-st${cls?' '+cls:''}">${RC_TICKS.map(([b,en,fr])=>`<li class="${m&b?'ok':''}"><span class="rc-st-m" aria-hidden="true">${m&b?'✓':'○'}</span>${rcL(en,fr)}<span class="u-sr">${m&b?rcL(', done',', fait'):rcL(', not yet',', pas encore')}</span></li>`).join('')}</ol>`;}
/* how a recruit of this region is doing, for its sponsor: a few figures and what would help */
function rcMentor(r,x,now){
  const n=x.n,c=cityList(n).length,dec=(n.answered||[]).filter(a=>a&&a.o>=0).length,last=Number(n.updatedAt)||0,days=last?Math.floor((now-last)/DAY):0,hints=[];
  if(c<2)hints.push(rcL('No second city yet. When they found one, you are both paid again.','Pas encore de deuxième ville. Quand elle sera fondée, vous serez tous deux récompensés à nouveau.'));
  if(days>=2)hints.push(rcL(`Has not played for ${days} days: a letter may bring them back.`,`N’a pas joué depuis ${days} jours : une lettre pourrait les faire revenir.`));
  const goalBy=(r.t||0)+RC_GOAL_MS;if(!((r.m|0)&8)&&r.t&&now<goalBy)hints.push(rcL(`Trade with them before ${fmtDate(goalBy)} (a deal on their nation’s page) and you both get a bonus.`,`Commercez avec eux avant le ${fmtDate(goalBy)} (un accord sur la page de leur nation) et vous recevrez tous les deux un bonus.`));
  if(!dec)hints.push(rcL('No edict decided yet: the Edicts page is where a nation takes shape.','Aucun édit encore décidé : c’est sur la page des édits qu’une nation prend forme.'));
  return `<details class="rc-mt"><summary>${rcL('How they are doing','Comment ils s’en sortent')}</summary>
    <dl class="rc-mt-f"><div><dt>${rcL('People','Habitants')}</dt><dd>${esc(fmtPop(Number(n.pop)||0))}</dd></div><div><dt>${rcL('Cities','Villes')}</dt><dd>${fmt0(c)}</dd></div><div><dt>${rcL('Edicts decided','Édits décidés')}</dt><dd>${fmt0(dec)}${dec>=80?'+':''}</dd></div><div><dt>${rcL('Last played','Dernière partie')}</dt><dd>${last?esc(rel(last)):'–'}</dd></div></dl>
    ${hints.length?`<ul class="rc-mt-h">${hints.slice(0,3).map(h=>`<li>${esc(h)}</li>`).join('')}</ul>`:`<p class="hint">${rcL('Doing well. Keep in touch.','Tout va bien. Restez en contact.')}</p>`}</details>`;
}
function rcRow(r,now){
  const h=rcHead(r.id),x=h&&h.x,nm=h&&h.name||rcL('A new nation','Une nouvelle nation'),R=h&&h.reg&&REG_BY_ID[h.reg],here=!!x,last=h&&h.t||0;
  const held=r.h==='ip'||r.h==='dev',no=r.h==='no',sp=!r.h&&r.t>0&&now-r.t<=RC_SPONSOR_MS,why=here?scWhyNot(r.id,now):'',lost=!!rcfOf(S.nation)[r.id];
  const seen=!last?'':now-last<DAY?rcL('played today','a joué aujourd’hui'):now-last<7*DAY?rcL('played this week','a joué cette semaine'):rcL(`last played ${rel(last)}`,`dernière partie ${rel(last)}`);
  const chips=[R&&!here?`<span class="chip">${esc(R.name)}</span>`:'',sp?`<span class="chip ok" title="${rcL('For 14 days after a recruit joins, you may send them one more Supply Cache a day','Pendant 14 jours après l’arrivée d’une recrue, vous pouvez lui envoyer une Caisse de ravitaillement de plus par jour')}">${rcL('Sponsor until','Parrain jusqu’au')} ${esc(fmtDate(r.t+RC_SPONSOR_MS))}</span>`:'',
    held?`<span class="chip warn">${rcL('Waiting for a staff check','En attente d’une vérification')}</span>`:'',no?`<span class="chip">${rcL('Not counted','Non comptée')}</span>`:'',r.e?`<span class="chip">${rcL('Wanted region ×1.5','Région en quête ×1,5')}</span>`:'',r.x?`<span class="chip">${rcL('Double weekend','Week-end double')}</span>`:'',lost?`<span class="chip">${rcL('At war: no more steps','En guerre : plus d’étapes')}</span>`:''].filter(Boolean).join(' ');
  return `<li class="rc-r${sp?' sp':''}${held||no?' rc-held':''}" data-id="${esc(r.id)}">${x?`<span class="mflag">${flagSVG(x.n.flag,'Flag of '+nm)}</span>`:`<span class="rc-r-i" aria-hidden="true">${esc((nm||'?').charAt(0).toUpperCase())}</span>`}
    <div class="rc-r-m"><p class="rc-r-h">${x?nationLink(r.id,nm,false):`<b>${esc(nm)}</b>`} ${chips}</p>
      <p class="hint">${r.t?rcL(`Joined ${rel(r.t)}`,`Arrivée ${rel(r.t)}`):rcL('Joined','Arrivée')}${seen?' · '+esc(seen):''}</p>${held?`<p class="hint">${rcL('You both play from the same place, so the Edictum Team takes a quick look before either of you is paid. Nothing is lost meanwhile.','Vous jouez depuis le même endroit : l’équipe d’Edictum vérifie rapidement avant de vous récompenser. Rien n’est perdu en attendant.')}</p>`:''}${rcStepsHTML(1|(r.m|0))}${here&&!r.h&&r.t&&now-r.t<=RC_PACT_MS?rcMentor(r,x,now):''}</div>
    ${here&&!OBS?`<div class="rc-r-a"><button type="button" class="btn ghost small-btn" data-act="rc-write" data-id="${esc(r.id)}">${rcL('Write','Écrire')}</button><button type="button" class="btn ghost small-btn" data-act="sc-send-open" data-id="${esc(r.id)}"${why?` disabled title="${esc(why)}"`:''}>${rcL('Send a Supply Cache','Envoyer une Caisse')}</button></div>`:''}</li>`;
}
/* the guests who founded through the link but have not linked an account: their bonus waits for it */
function rcWaitHTML(now){
  const W=(RC.fun&&RC.fun.wait||[]).filter(w=>w&&RC_ID.test(w.id));if(!W.length)return '';
  return `<section class="rc-sec" aria-labelledby="rc-wt-h"><h3 class="h3" id="rc-wt-h">${rcL('Waiting for a sign-in','En attente d’une connexion')} <span class="rgn-tab-n">${W.length}</span></h3>
    <p class="hint">${rcL('These players founded a nation through your link as guests. Once they link a sign-in account, you both get the founding bonus. A friendly letter may help.','Ces joueurs ont fondé une nation grâce à votre lien, en invités. Dès qu’ils lient un compte de connexion, vous recevez tous les deux le bonus de fondation. Une lettre amicale peut aider.')}</p>
    <ul class="rc-list">${W.map(w=>{const at=rcNudgeAt(w.id),soon=now-at<RC_NUDGE_MS,R=REG_BY_ID[w.reg];
      return `<li class="rc-r"><span class="rc-r-i" aria-hidden="true">${esc((w.name||'?').charAt(0).toUpperCase())}</span><div class="rc-r-m"><p class="rc-r-h"><b>${esc(w.name||rcL('A guest nation','Une nation invitée'))}</b>${R&&R.id!==REG.id?` <span class="chip">${esc(R.name)}</span>`:''}</p><p class="hint">${rcL(`Founded ${rel(w.f)}`,`Fondée ${rel(w.f)}`)}${at?' · '+rcL(`nudged ${rel(at)}`,`relancée ${rel(at)}`):''}</p></div>
        ${OBS?'':`<div class="rc-r-a"><button type="button" class="btn ghost small-btn" data-act="rc-nudge" data-id="${esc(w.id)}"${soon?` disabled title="${rcL('Once a day','Une fois par jour')}"`:''}>${rcL('Send a reminder','Envoyer un rappel')}</button></div>`}</li>`;}).join('')}</ul></section>`;
}
/* the recruits of the player's recruits */
function rcLinHTML(){
  const L=(RC.lin||[]).filter(x=>!x.h);if(!L.length)return '';const by=new Map();for(const x of L){if(!by.has(x.r))by.set(x.r,[]);by.get(x.r).push(x);}
  return `<section class="rc-sec" aria-labelledby="rc-ln-h"><h3 class="h3" id="rc-ln-h">${rcL('Your lineage','Votre lignée')} <span class="rgn-tab-n">${L.length}</span></h3>
    <p class="hint">${rcL(`Your recruits recruit too. Each player they bring pays you ${RC_GRAND[0]} or more of each material and ${RC_GRAND[1]} land credit (up to ${RC_GMAX}).`,`Vos recrues recrutent aussi. Chaque joueur qu’elles amènent vous rapporte au moins ${RC_GRAND[0]} de chaque matériau et ${RC_GRAND[1]} crédit de terre (jusqu’à ${RC_GMAX}).`)}</p>
    <ul class="rc-ln">${[...by.entries()].map(([r,xs])=>`<li><b>${esc(cap1(rcNameOf(r)))}</b> <span aria-hidden="true">→</span> ${xs.map(x=>esc(rcNameOf(x.id))).join(', ')}</li>`).join('')}</ul></section>`;
}
/* the player's link in numbers: opened, founded through it, recruits */
function rcFunHTML(){
  const F=RC.fun;if(!F)return '';const held=(RC.list||[]).filter(x=>x.h==='ip'||x.h==='dev').length;
  const cell=(v,en,fr)=>`<div class="fig"><div class="fig-v">${fmt0(v||0)}</div><div class="fig-l">${rcL(en,fr)}</div></div>`;
  return `<div class="figs rc-fun" role="group" aria-label="${rcL('Your link in numbers','Votre lien en chiffres')}">${cell(F.o,'Opened your link','Ont ouvert votre lien')}${cell(F.f,'Founded a nation','Ont fondé une nation')}${cell(F.n,'Linked an account: recruits','Ont lié un compte : recrues')}${held?cell(held,'Waiting for a check','En attente de vérification'):''}</div>`;
}
function rcNoteBox(){
  const cur=RC.note==null?'':RC.note;
  return `<div class="field rc-note"><label for="rc-note">${rcL('Your note on the invitation','Votre mot sur l’invitation')} <span class="hint">(${rcL('optional','facultatif')}, ${RC_NOTE_MAX} ${rcL('characters','caractères')})</span></label>
    <textarea class="input" id="rc-note" rows="2" maxlength="${RC_NOTE_MAX}" placeholder="${esc(rcL('e.g. Come and be my neighbour: the north coast is still free!','ex. Venez être mon voisin : la côte nord est encore libre !'))}" data-no-tr>${esc(cur)}</textarea>
    <div class="row"><button type="button" class="btn ghost small-btn" data-act="rc-note-save"${RC.noteBusy?' disabled':''}>${rcL('Save the note','Enregistrer le mot')}</button><span class="hint" aria-live="polite">${esc(RC.noteMsg||rcL('Shown to visitors who open your link, on your card, and in the Note of Friendship your game sends each new recruit.','Montré aux visiteurs qui ouvrent votre lien, sur votre carte, et dans la Note d’amitié que votre jeu envoie à chaque nouvelle recrue.'))}</span></div></div>`;
}
function rcRegionPane(now){
  const n=S.nation;now=now||Date.now();
  if(OBS||!n||!n.name||n.npc)return `<section class="rc-panel" id="rc-panel"><p class="hint">${rcL('Recruiting is for players with a nation.','Le recrutement est réservé aux joueurs qui ont une nation.')}</p></section>`;
  /* while the tab is open: the list and the link's numbers at most a minute old */
  rcPoll(now-RC.at>60e3);rcEvRead(false);rcNoteLoad();if(!RC.ok)rcApi().then(()=>{if(S.view==='region')quietRender();});else rcSlug();
  const free=rcFreeLand(),cnt=rcCount(n),list=(RC.list||[]).slice(0,RC_MAX),ev=rcEv(),quiet=rcQuiet(REG.id);
  const intro=`<header class="rc-hero"><p class="eyebrow">${rcL('Recruiting','Recrutement')}</p><h2 class="h2" id="rc-h">${rcL('Invite a neighbour','Invitez un voisin')}</h2>
    <p>${free?`<b>${esc(rcFreeWords())}</b> `:''}${rcL(`A friend who founds a nation through your link starts in ${REG.name}, with their advisors’ pins near ${n.capital||n.name}. When they link a sign-in account you both get ${rcGiftWords()}, and more as their nation grows.`,`Un ami qui fonde une nation grâce à votre lien commence en ${REG.name}, avec les repères de ses conseillers près de ${n.capital||n.name}. Quand il lie un compte de connexion, vous recevez tous les deux ${rcGiftWords()}, et davantage à mesure que sa nation grandit.`)}</p>
    ${quiet?`<p class="rc-flag">${rcL(`${REG.name} needs players: recruits who found here get half as much again at founding, and so do you.`,`${REG.name} a besoin de joueurs : les recrues qui y fondent leur nation reçoivent moitié plus à la fondation, et vous aussi.`)}</p>`:''}${ev?`<p class="rc-flag rc-flag-ev">${esc(rcEvWords(ev))}</p>`:''}</header>`;
  const online=RC.api&&S.uid;
  const share=online?`<div class="rc-grid"><div class="rc-box">${rcLinkRow(n)}<p class="hint" role="status">${esc(rcStatus(n))}</p>${rcNoteBox()}</div>
    <figure class="rc-card-f"><canvas id="rc-card" class="rc-card" width="1200" height="630" role="img" aria-label="${esc(rcL(`Invitation card: ${theName(n)} invites you to found a nation in ${REG.name}, with a QR code for your link`,`Carte d’invitation : ${theName(n)} vous invite à fonder une nation en ${REG.name}, avec un code QR pour votre lien`))}"></canvas>
      <figcaption class="row rc-card-a"><button type="button" class="btn ghost small-btn" data-act="rc-card-save">${rcL('Save the card','Enregistrer la carte')}</button>${navigator.canShare?`<button type="button" class="btn ghost small-btn" data-act="rc-card-share">${rcL('Share the card…','Partager la carte…')}</button>`:''}<span class="hint">${rcL('With a QR code to scan from a phone. Where your link is pasted, its preview shows this card.','Avec un code QR à scanner depuis un téléphone. Là où votre lien est collé, son aperçu montre cette carte.')}</span></figcaption></figure></div>${rcFunHTML()}`
    :`<p class="hint">${RC.ok?'Recruiting links work when the game is online.':'Loading your recruiting link…'}</p>`;
  const steps=[[rcL('When they found a nation and link a sign-in account','Quand ils fondent une nation et lient un compte de connexion'),RC_GIFT,RC_LAND]].concat(RC_STEPS.map(st=>[st[0]===8?rcL('When you trade with each other in their first two weeks','Quand vous commercez ensemble pendant leurs deux premières semaines'):rcL(`When their nation has ${st[2]}`,{2:'Quand leur nation a joué une semaine',4:'Quand leur nation a fondé une deuxième ville'}[st[0]]),st[3],st[4]]));
  const rewards=`<section class="rc-sec" aria-labelledby="rc-rw-h"><h3 class="h3" id="rc-rw-h">${rcL('What you both get','Ce que vous recevez tous les deux')}</h3><ul class="rc-rw">${steps.map(([t,a,l])=>`<li><span>${esc(t)}</span><b>${rcL(`${a} goods, oil, timber and iron · ${l} land credits`,`${a} biens, pétrole, bois et fer · ${l} crédits de terre`)}</b></li>`).join('')}</ul>
    <p class="hint">${rcL(`The materials are a floor: a nation with a larger income gets a share of a day’s income of each instead (a quarter at founding, a fifth for each step). Founding in a region that needs players pays half as much again; a double-rewards weekend doubles what is filed or reached during it. For a month after joining, the recruits’ pact keeps war away between the two of you.`,`Les matériaux sont un minimum : une nation au revenu plus élevé reçoit plutôt une part d’une journée de revenu de chacun (un quart à la fondation, un cinquième à chaque étape). Fonder dans une région qui a besoin de joueurs rapporte moitié plus ; un week-end de récompenses doublées double ce qui est obtenu pendant celui-ci. Pendant un mois après l’arrivée, le pacte des recrues écarte la guerre entre vous deux.`)}</p>
    <h3 class="h3 rc-ul-h" id="rc-ul-ah">${rcL('What recruits earn you','Ce que vous rapportent les recrues')}</h3>${rcUlHTML(n,RC_UNLOCKS,cnt,'a')}
    <p class="hint">${got1(cnt)}</p>
    <h3 class="h3 rc-ul-h" id="rc-ul-gh">${rcL('What your recruits’ recruits earn you','Ce que vous rapportent les recrues de vos recrues')}</h3>
    <p class="hint">${rcL('When a player you recruited brings in a player of their own, that one counts here.','Quand un joueur que vous avez recruté en amène un à son tour, celui-ci compte ici.')}</p>${rcUlHTML(n,RC_GUNLOCKS,rcGCount(n),'g')}</section>`;
  const nOk=list.filter(r=>!r.h).length;
  const mine=`<section class="rc-sec" aria-labelledby="rc-my-h"><h3 class="h3" id="rc-my-h">${rcL('Your recruits','Vos recrues')}${list.length?` <span class="rgn-tab-n">${nOk}</span>`:''}</h3>
    ${list.length?`<ul class="rc-list">${list.map(r=>rcRow(r,now)).join('')}</ul><p class="hint">${rcL('For 14 days after a recruit joins you are their sponsor: you may send them one more Supply Cache a day, and see how they are doing.','Pendant 14 jours après l’arrivée d’une recrue, vous êtes son parrain : vous pouvez lui envoyer une Caisse de ravitaillement de plus par jour, et voir comment elle s’en sort.')}</p>`:`<p class="muted">${online?rcL('No one has founded a nation through your link yet. Your recruits, their progress and your rewards will show here.','Personne n’a encore fondé de nation grâce à votre lien. Vos recrues, leurs progrès et vos récompenses apparaîtront ici.'):'Your recruits show here when the game is online.'}</p>`}</section>`;
  const pu=n.rcb?rcPactUntil(n.rcb.r,now):0;
  const me=n.rcb?`<section class="rc-sec rc-me" aria-labelledby="rc-me-h"><h3 class="h3" id="rc-me-h">${rcL(`You joined through ${cap1(rcNameOf(n.rcb.r))}’s link`,`Vous êtes venu par le lien de ${cap1(rcNameOf(n.rcb.r))}`)}</h3>${rcStepsHTML(1|(n.rcb.m|0))}<p class="hint">${rcL('Each step pays you both once.','Chaque étape vous récompense tous les deux, une fois.')}${pu?' '+esc(rcL(`The recruits’ pact keeps war away between you until ${fmtDate(pu)}.`,`Le pacte des recrues écarte la guerre entre vous jusqu’au ${fmtDate(pu)}.`)):''}</p></section>`
    :RC.held||(rcRead()||{}).hd?`<section class="rc-sec rc-me" aria-labelledby="rc-me-h"><h3 class="h3" id="rc-me-h">${rcL(`You came through ${cap1(rcNameOf(rcPending()))}’s link`,`Vous êtes venu par le lien de ${cap1(rcNameOf(rcPending()))}`)}</h3><p class="hint">${rcL('Your founding bonus is waiting for a quick check by the Edictum Team, because you seem to play from the same place. It is paid as soon as they clear it.','Votre bonus de fondation attend une rapide vérification de l’équipe d’Edictum, car vous semblez jouer depuis le même endroit. Il sera versé dès qu’elle l’aura validé.')}</p></section>`:'';
  return `<section class="rc-panel" id="rc-panel" aria-labelledby="rc-h">${intro}${share}${mine}${rcWaitHTML(now)}${rcLinHTML()}${me}${rcMomentsHTML(n,now)}${rewards}</section>`;
}
const got1=cnt=>cnt?`You have recruited ${cnt===1?'one player':cnt+' players'}. The cosmetics are in Customise.`:'The cosmetics are in Customise once earned.';
/* the overview's card while land is free */
function rgnInviteCard(){
  const n=S.nation;if(OBS||!n||!n.name||n.npc||S.mode!=='world')return '';const free=rcFreeLand();if(!free)return '';
  return `<section class="rgn-card rgn-inv" aria-labelledby="rgn-inv-h"><p class="eyebrow">Recruiting</p><h2 class="h3" id="rgn-inv-h">Invite a neighbour</h2>
    <p>${esc(rcFreeWords())} A friend who founds a nation through your link starts near you, and you both get rewards as it grows.</p>
    <button type="button" class="btn ghost sm" data-act="rgn-invite">Your link and rewards</button></section>`;
}
/* the menu and the Invite tab count what has happened since the tab was last open */
const rcNews=n=>(n&&n.log||[]).filter(l=>(l.k==='recruit'||l.k==='rcstep'||l.k==='rcgrand')&&l.t>(n.rcv||0)).length;
function rcSeen(){const n=S.nation;if(!n||OBS||!rcNews(n))return;setTimeout(()=>{const c=S.nation;if(!c||!rcNews(c))return;const m=clone(c);m.rcv=Date.now();commit(m);},0);}
rgnShow=(f=>function(t){const r=f.apply(this,arguments);if(t==='invite'){rcSeen();rcCardSoon();}return r;})(rgnShow);
nvxCompute=(f=>function(n,now){const out=f.apply(this,arguments);try{const k=rcNews(n);if(k){const x=out.region||(out.region={k:0,w:[],at:[],e:0,d:0});x.k+=k;x.w.push(k===1?'news of a recruit':k+' pieces of news of your recruits');x.at.push({sel:'#rgn-tab-invite',k,w:'recruits',all:false});}}catch(e){}return out;})(nvxCompute);
/* the bell: a new recruit, each step a recruit reaches, a recruit of a recruit (with what it paid, as the record says) */
NOTIF_SOURCES.push((n,now)=>(n.log||[]).filter(l=>l.k==='recruit'||l.k==='rcstep'||l.k==='rcgrand').map(l=>{const nm=cap1(rcNameOf(l.a)),st=l.k==='rcstep'?RC_STEPS.find(s=>s[1]===l.b):null,got=l.fx||(st?rcGiftText(st[3],st[4]):rcGiftText());
  return {t:l.t,k:'recruit',kl:'Recruiting',go:'region',txt:l.k==='rcgrand'?rcL(`${nm} founded a nation through ${rcNameOf(l.b)}’s link, one of your recruits: ${got} for you.`,`${nm} a fondé une nation grâce au lien de ${rcNameOf(l.b)}, l’une de vos recrues : ${got} pour vous.`):st?rcL(`${nm} ${st[5]}: ${got} for you.`,`${nm} ${{2:'a joué une semaine',4:'a fondé une deuxième ville',8:'a commercé avec vous'}[st[0]]} : ${got} pour vous.`):rcL(`${nm} founded a nation through your recruiting link: ${got} for you.`,`${nm} a fondé une nation grâce à votre lien de recrutement : ${got} pour vous.`)};}));
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-v="region"]');if(!el)return;const k=el.querySelector('.nt-k');if(k&&/^(Recruiting|Recrutement)/.test(k.textContent))RGN.tab='invite';},true);

/* ── the visitor's side: a welcome on the founding page, and the two steps on a guest's Nation page ── */
function rcWelcome(){
  const by=rcPending();if(!by||S.nation&&S.nation.name)return '';
  const h=rcHead(by),nm=h&&h.name,R=h&&h.reg&&REG_BY_ID[h.reg],here=!!R&&R.id===REG.id,x=h&&h.x,note=rcNoteOf(by),ev=rcEv(),quiet=here&&rcQuiet(REG.id);if(!RC.evAt)rcEvRead(true);
  const go=R&&!here&&!regDisabled(R.id)&&!regFull(R.id);
  return `<div class="rc-wel" id="rc-wel">${x?`<span class="mflag rc-wel-f">${flagSVG(x.n.flag,'Flag of '+nm)}</span>`:''}<div class="rc-wel-b"><p class="eyebrow">${rcL('An invitation','Une invitation')}</p>
    <p class="rc-wel-h">${nm?rcL(`<b>${esc(nm)}</b> invited you to Edictum.`,`<b>${esc(nm)}</b> vous invite dans Edictum.`):rcL('Another player invited you to Edictum.','Un autre joueur vous invite dans Edictum.')}</p>
    ${note?`<blockquote class="rc-wel-q" data-no-tr>“${esc(note)}”</blockquote>`:''}
    <p>${rcL(`Found your nation${here&&nm?` in ${esc(REG.name)}, beside ${esc(nm)}`:''}, link a sign-in account, and you both get ${rcGiftWords()}. More follows after a week of play, when you found a second city and when you trade with each other.`,`Fondez votre nation${here&&nm?` en ${esc(REG.name)}, à côté de ${esc(nm)}`:''}, liez un compte de connexion, et vous recevrez tous les deux ${rcGiftWords()}. D’autres récompenses suivent après une semaine de jeu, avec une deuxième ville et quand vous commercerez ensemble.`)}${quiet?' '+rcL(`${esc(REG.name)} needs players, so the founding bonus is half as much again.`,`${esc(REG.name)} a besoin de joueurs : le bonus de fondation est augmenté de moitié.`):''}${ev?' '+esc(rcEvWords(ev)):''}</p>
    ${here&&nm?`<p class="hint">${rcL(`Your advisors’ pins on the map are near ${esc(nm)}.`,`Les repères de vos conseillers sur la carte sont près de ${esc(nm)}.`)}</p>`:go?`<button type="button" class="btn ghost small-btn" data-act="rc-goreg" data-id="${esc(R.id)}">${rcL(`Found in ${esc(R.name)}, beside ${esc(nm)}`,`Fonder en ${esc(R.name)}, à côté de ${esc(nm)}`)}</button>`:R&&!here?`<p class="hint">${rcL(`${esc(nm)} plays in ${esc(R.name)}, which takes no new nations just now.`,`${esc(nm)} joue en ${esc(R.name)}, qui n’accueille pas de nouvelles nations pour le moment.`)}</p>`:''}</div></div>`;
}
/* under the founding page's heading, first thing the visitor reads */
/* on the front page the invitation stands above the founding card; in the charter, under its heading */
foundView=(f=>function(){const h=f.apply(this,arguments),w=rcWelcome();if(!w)return h;if(h.includes('<section class="hm-qf"'))return h.replace('<section class="hm-qf"',w+'<section class="hm-qf"');return h.replace('<h1 class="display">Found a nation</h1>','<h1 class="display">Found a nation</h1>'+w);})(foundView);
/* where the recruiter's capital is, for the advisors' pins (fdSites); -1 when they are not in this region */
function rcInvCap(T){const by=rcPending();if(!by||!T)return -1;const i=T.byId[by];return i===undefined?-1:T.list[i].cap;}
function rcGuestCard(){
  const n=S.nation;if(!n||!n.name||n.npc||OBS||n.rcb||!RC.guest)return '';const by=rcPending();if(!by)return '';
  const nm=rcNameOf(by);
  return `<section class="rc-gc" aria-labelledby="rc-gc-h"><p class="eyebrow">Your invitation</p><h2 class="h3" id="rc-gc-h">${rcAnon(by)?'Another player':esc(cap1(nm))} invited you</h2>
    <ol class="rc-st rc-st-v"><li class="ok"><span class="rc-st-m" aria-hidden="true">✓</span>Your nation is founded</li><li><span class="rc-st-m" aria-hidden="true">○</span>Link a sign-in account</li><li><span class="rc-st-m" aria-hidden="true">○</span>You both get ${rcGiftWords()}</li></ol>
    <button type="button" class="btn small-btn" data-act="acct-open">Link a sign-in account</button></section>`;
}
nationView=(f=>function(v){return rcGuestCard()+f.apply(this,arguments);})(nationView);

/* ── Settings › Account keeps the link and points to Region › Invite ── */
function rcSection(){
  const n=S.nation;if(OBS||!n||n.npc)return '';
  rcPoll(false);if(!RC.ok)rcApi().then(()=>{if(S.view==='settings')render();});else rcSlug();
  if(!RC.api||!S.uid)return `<section class="sg-card" id="set-social"><h3 class="sg-ch">Recruit a player</h3><p class="hint">${RC.ok?'Recruiting links work when the game is online.':'Loading your recruiting link…'}</p></section>`;
  return `<section class="sg-card" id="set-social"><h3 class="sg-ch">Recruit a player</h3>
    <p class="hint fs-hint">Share your own link. When someone opens it, founds a nation and links a sign-in account, you both get at least ${RC_GIFT} goods, ${RC_GIFT} oil, ${RC_GIFT} timber, ${RC_GIFT} iron and ${RC_LAND} land credits, and more as their nation grows.</p>
    ${rcLinkRow(n)}
    <p class="hint" role="status">${esc(rcStatus(n))}${n.rcb?' You joined through another player’s link yourself.':RC.guest&&rcPending()?' You came through another player’s link: link a sign-in account from the account menu to collect the founding bonus for you both.':''}</p>
    <p><button type="button" class="linkish" data-act="rgn-invite">Your recruits, rewards and invitation card are on the Region page, under Invite</button></p>
  </section>`;
}
document.addEventListener('focusin',e=>{if(e.target&&e.target.id==='rc-link')try{e.target.select();}catch(err){}});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='rc-copy'||a==='rc-share'){const link=rcLink(a==='rc-share'?'sh':'cp');
    if(a==='rc-share'){navigator.share({title:'Edictum',text:rcShareText(S.nation||{name:'my nation'}),url:link}).catch(()=>{});return;}
    const done=()=>{RC.copied=true;render();setTimeout(()=>{RC.copied=false;if(S.view==='settings'||S.view==='region')render();},2500);};
    const fallback=()=>{const i=document.getElementById('rc-link');if(i){const was=i.value;i.value=link;i.select();try{document.execCommand('copy');done();}catch(err){}i.value=was;}};
    try{navigator.clipboard.writeText(link).then(done,fallback);}catch(err){fallback();}return;}
  if(a==='rgn-invite'){RGN.tab='invite';if(S.view!=='region')go('region');else rgnSetTab('invite',true);setTimeout(()=>{rcSeen();rcCardSoon();},60);return;}
  if(a==='rc-goreg'){const id=el.dataset.id;if(!REG_BY_ID[id]||regDisabled(id))return;draftKeep(id);try{localStorage.setItem('statehood.region',id);}catch(err){}location.reload();return;}
  if(a==='rc-write'){const id=el.dataset.id;if(!findNation(id))return;dmSetPeer(id);go('messages');return;}
  if(a==='rc-note-save'){rcNoteSave();return;}
  if(a==='rc-nudge'){const id=el.dataset.id,n=S.nation;if(!n||!RC_ID.test(id)||Date.now()-rcNudgeAt(id)<RC_NUDGE_MS)return;const m=clone(n);
    if(!rcLetter(m,id,rcNudgeText(id))){toast(rcL('Letters go out when the game is online.','Les lettres partent quand le jeu est en ligne.'));return;}
    m.rcnu=Object.assign({},m.rcnu||{},{[id]:Date.now()});commit(m);setTimeout(dmFlush,0);render();toast(rcL('Your reminder is on its way.','Votre rappel est en route.'));return;}
  if(a==='rc-card-save'){rcCardBlob().then(b=>{if(!b)return;rcSaveBlob(b,`invitation-${(S.nation.name||'nation').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'nation'}.png`);});return;}
  if(a==='rc-card-share'){rcCardBlob().then(b=>{if(!b)return;const f=new File([b],'invitation.png',{type:'image/png'});const d={files:[f],title:'Edictum',text:rcShareText(S.nation)+' '+rcLink('sh')};
    if(navigator.canShare&&navigator.canShare(d))navigator.share(d).catch(()=>{});else toast(rcL('This browser cannot share pictures. Save the card instead.','Ce navigateur ne peut pas partager d’images. Enregistrez plutôt la carte.'));});return;}
  if(a==='rc-mo'){const t=Number(el.dataset.t);if(t>0){RC.mo=t;render();setTimeout(rcMoSoon,30);}return;}
  if(a==='rc-mo-save'||a==='rc-mo-share'){const c=document.getElementById('rc-mo-card');if(!c)return;rcMoBlob(c).then(b=>{if(!b)return;
    if(a==='rc-mo-save'){rcSaveBlob(b,'edictum-moment.png');return;}
    const mo=rcMoments(S.nation,Date.now()).find(x=>x.t===RC.mo),f=new File([b],'edictum-moment.png',{type:'image/png'}),d={files:[f],title:'Edictum',text:(mo?`${S.nation.name} ${mo.h}. `:'')+rcL('Found your nation beside us:','Fondez votre nation à côté de nous :')+' '+rcLink('mo')};
    if(navigator.canShare&&navigator.canShare(d))navigator.share(d).catch(()=>{});else toast(rcL('This browser cannot share pictures. Save the card instead.','Ce navigateur ne peut pas partager d’images. Enregistrez plutôt la carte.'));});return;}
  if(a==='rc-mo-go'){RGN.tab='invite';RC.mo=Number(el.dataset.t)||RC.mo;if(S.view!=='region')go('region');else rgnSetTab('invite',true);setTimeout(()=>{document.getElementById('rc-mo-h')?.scrollIntoView({block:'start'});rcMoSoon();},120);return;}
});
/* a share button's link carries its channel already; the count is the server's (recruitTrail.v) */
function rcSaveBlob(b,name){const u=URL.createObjectURL(b),l=document.createElement('a');l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);}
/* ── the invitation card: the flag, the name and the motto, the region, and a QR code for the link ── */
/* ── a QR code for the recruiting link (ISO/IEC 18004: byte mode, error correction level M, versions 1 to 10, the
   mask with the lowest penalty), for the invitation card and the Invite tab; no library and no request ── */
const QR_ECC=[0,10,16,26,18,24,16,18,22,22,26],QR_BLK=[0,1,1,1,2,2,4,4,4,5,5];
function qrRaw(v){let r=(16*v+128)*v+64;if(v>=2){const a=Math.floor(v/7)+2;r-=(25*a-10)*a-55;if(v>=7)r-=36;}return r;}
function qrMul(x,y){let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x;}return z;}
function qrDivisor(d){const r=new Array(d).fill(0);r[d-1]=1;let root=1;for(let i=0;i<d;i++){for(let j=0;j<d;j++){r[j]=qrMul(r[j],root);if(j+1<d)r[j]^=r[j+1];}root=qrMul(root,2);}return r;}
function qrRS(data,d){const div=qrDivisor(d),r=new Array(d).fill(0);for(const b of data){const f=b^r.shift();r.push(0);for(let i=0;i<d;i++)r[i]^=qrMul(div[i],f);}return r;}
/* how far a matrix is from a clean read (the standard's four penalty rules) */
function qrPenalty(M,N){
  let p=0,dark=0;
  for(let a=0;a<2;a++)for(let i=0;i<N;i++){let run=1,line=[];
    for(let j=0;j<N;j++){const c=a?M[j][i]:M[i][j];line.push(c);if(!a&&c)dark++;
      if(j){const q=a?M[j-1][i]:M[i][j-1];if(c===q){run++;if(run===5)p+=3;else if(run>5)p++;}else run=1;}}
    const s=line.map(c=>c?1:0).join(''),pad='0000'+s+'0000';
    for(const pat of ['10111010000','00001011101'])for(let k=pad.indexOf(pat);k>=0;k=pad.indexOf(pat,k+1))p+=40;}
  for(let y=0;y+1<N;y++)for(let x=0;x+1<N;x++){const c=M[y][x];if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1])p+=3;}
  const t=N*N;return p+(Math.ceil(Math.abs(dark*20-t*10)/t)-1)*10;
}
/* the matrix for some text: rows of booleans (true is dark), or null when it needs more than version 10; fm forces a mask */
function qrMatrix(text,fm){
  const bytes=[...new TextEncoder().encode(String(text))];
  let v=1,cap=0;for(;v<=10;v++){cap=Math.floor(qrRaw(v)/8)-QR_ECC[v]*QR_BLK[v];if(4+(v<10?8:16)+bytes.length*8<=cap*8)break;}
  if(v>10)return null;
  const bits=[],put=(x,n)=>{for(let i=n-1;i>=0;i--)bits.push((x>>>i)&1);};
  put(4,4);put(bytes.length,v<10?8:16);for(const b of bytes)put(b,8);
  put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
  const data=[];for(let i=0;i<bits.length;i+=8){let b=0;for(let j=0;j<8;j++)b=b<<1|bits[i+j];data.push(b);}
  for(let pd=0xEC;data.length<cap;pd^=0xEC^0x11)data.push(pd);
  /* split into blocks, each with its error correction, then interleaved */
  const nb=QR_BLK[v],ec=QR_ECC[v],raw=Math.floor(qrRaw(v)/8),nShort=nb-raw%nb,sLen=Math.floor(raw/nb),blocks=[];
  for(let i=0,k=0;i<nb;i++){const dl=sLen-ec+(i<nShort?0:1),d=data.slice(k,k+dl);k+=dl;blocks.push([d,qrRS(d,ec)]);}
  const cw=[];for(let i=0;i<=sLen-ec;i++)for(const [d] of blocks)if(i<d.length)cw.push(d[i]);
  for(let i=0;i<ec;i++)for(const [,e] of blocks)cw.push(e[i]);
  /* the function patterns: timing, finders, alignment, format and version */
  const N=v*4+17,M=Array.from({length:N},()=>new Array(N).fill(false)),F=Array.from({length:N},()=>new Array(N).fill(false));
  const set=(x,y,on)=>{M[y][x]=on;F[y][x]=true;};
  for(let i=0;i<N;i++){set(6,i,i%2===0);set(i,6,i%2===0);}
  const finder=(cx,cy)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=N||y>=N)continue;const d=Math.max(Math.abs(dx),Math.abs(dy));set(x,y,d!==2&&d!==4);}};
  finder(3,3);finder(N-4,3);finder(3,N-4);
  if(v>=2){const na=Math.floor(v/7)+2,step=Math.ceil((v*4+4)/(na*2-2))*2,pos=[6];for(let q=N-7;pos.length<na;q-=step)pos.splice(1,0,q);
    for(let i=0;i<na;i++)for(let j=0;j<na;j++){if((!i&&!j)||(!i&&j===na-1)||(i===na-1&&!j))continue;
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(pos[i]+dx,pos[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);}}
  const fmt=mask=>{let r=mask;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((mask<<10)|r)^0x5412,g=i=>((b>>>i)&1)!==0;
    for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));
    for(let i=0;i<8;i++)set(N-1-i,8,g(i));for(let i=8;i<15;i++)set(8,N-15+i,g(i));set(8,N-8,true);};
  fmt(0);
  if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=v<<12|r;for(let i=0;i<18;i++){const on=((b>>>i)&1)!==0,a=N-11+i%3,c=Math.floor(i/3);set(a,c,on);set(c,a,on);}}
  /* the codewords, two columns at a time, upwards and downwards in turn, from the bottom right */
  let k=0;for(let right=N-1;right>=1;right-=2){if(right===6)right=5;
    for(let vert=0;vert<N;vert++)for(let j=0;j<2;j++){const x=right-j,y=((right+1)&2)===0?N-1-vert:vert;
      if(!F[y][x]&&k<cw.length*8){M[y][x]=((cw[k>>>3]>>>(7-(k&7)))&1)!==0;k++;}}}
  const MASK=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,
    (x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
  const flip=m=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!F[y][x]&&MASK[m](x,y))M[y][x]=!M[y][x];};
  let best=fm>=0&&fm<8?fm:0,low=Infinity;if(!(fm>=0&&fm<8))for(let m=0;m<8;m++){flip(m);fmt(m);const pn=qrPenalty(M,N);if(pn<low){low=pn;best=m;}flip(m);}
  flip(best);fmt(best);return M;
}
/* ── the cards: the invitation (its QR code the link, 'qr') and a moment's (its QR code the link, 'mo') ── */
function rcCardSoon(){requestAnimationFrame(()=>{const c=document.getElementById('rc-card');if(c&&!c.dataset.drawn)rcCardDraw(c);rcMoSoon();});}
function rcMoSoon(){requestAnimationFrame(()=>{const c=document.getElementById('rc-mo-card');if(c&&c.dataset.t!==String(RC.mo))rcMoDraw(c);});}
render=(f=>function(){const r=f.apply(this,arguments);try{if(S.view==='region'&&RGN.tab==='invite')rcCardSoon();}catch(e){}return r;})(render);
const rcDate=t=>{try{return uiLang()!=='en'?new Date(t).toLocaleDateString(uiLocale(),{day:'numeric',month:'long',year:'numeric'}):fmtDate(t);}catch(e){return fmtDate(t);}};
/* lines of at most `max` pixels, as many as `rows` (the last cut short with an ellipsis) */
function rcWrap(g,s,max,rows){const w=String(s).split(/\s+/),out=[];let cur='';
  for(const x of w){const t=cur?cur+' '+x:x;if(g.measureText(t).width<=max||!cur)cur=t;else{out.push(cur);cur=x;}}if(cur)out.push(cur);
  if(out.length>rows){out.length=rows;let l=out[rows-1];while(l.length>1&&g.measureText(l+'…').width>max)l=l.slice(0,-1);out[rows-1]=l.replace(/[\s,.;:]+$/,'')+'…';}return out;}
/* o: {mo: the moment ({t, h}) for a moment's card, else the invitation} */
async function rcDrawCard(cv,o){
  const n=S.nation;if(!n||!cv)return;o=o||{};const fr=rcFr();
  try{await Promise.race([document.fonts&&document.fonts.ready,new Promise(r=>setTimeout(r,1500))]);}catch(e){}
  const g=cv.getContext('2d');if(!g)return;const W=1200,H=630,ink='#1d2a2a',soft='#5a6662',paper='#f6f1e3';
  g.fillStyle=paper;g.fillRect(0,0,W,H);
  g.strokeStyle=ink;g.lineWidth=3;g.strokeRect(18,18,W-36,H-36);g.lineWidth=1;g.strokeRect(28,28,W-56,H-56);
  /* the flag, from the same SVG as everywhere else */
  const fsv=await fuReady(flagSVG(n.flag,''));
  const img=await new Promise(res=>{try{const s=fsv.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" '),im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);}catch(e){res(null);}});
  const fx=80,fy=96,fw=270,fh=180;
  if(img){g.drawImage(img,fx,fy,fw,fh);}g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(fx,fy,fw,fh);
  const fit=(t,size,max,font)=>{let s=size;g.font=font(s);while(s>18&&g.measureText(t).width>max){s-=2;g.font=font(s);}return s;};
  const disp=s=>`600 ${s}px "Bodoni Moda","Bodoni 72",Didot,Georgia,serif`,body=s=>`400 ${s}px "Public Sans",system-ui,sans-serif`,mono=s=>`500 ${s}px "IBM Plex Mono",ui-monospace,monospace`;
  g.fillStyle=soft;g.font=mono(20);g.textBaseline='alphabetic';
  g.fillText((fr?String(n.pretitle||''):'The '+n.pretitle+' of').toUpperCase(),fx,fy+fh+56);
  g.fillStyle=ink;fit(n.name,64,600,disp);g.fillText(n.name,fx,fy+fh+122);
  if(o.mo){
    g.fillStyle=ink;g.font=`600 34px "Public Sans",system-ui,sans-serif`;const L=rcWrap(g,o.mo.h,620,2);L.forEach((s,i)=>g.fillText(s,fx,fy+fh+172+i*42));
    g.fillStyle=soft;g.font=body(22);g.fillText(`${REG.name} · ${rcDate(o.mo.t)}`,fx,fy+fh+172+L.length*42+6);
  }else{
    let y=fy+fh+166;
    if(n.motto){g.font=`italic 400 26px Georgia,serif`;g.fillStyle=soft;let m='“'+n.motto+'”';while(m.length>8&&g.measureText(m).width>600)m=m.slice(0,-2)+'…”';g.fillText(m,fx,y);y+=56;}else y+=10;
    g.fillStyle=ink;g.font=body(28);g.fillText(fr?`vous invite à fonder une nation en ${REG.name}.`:`invites you to found a nation in ${REG.name}.`,fx,y);
    const note=(RC.note||'').trim();if(note){g.font=`italic 400 22px Georgia,serif`;g.fillStyle=ink;rcWrap(g,'“'+note+'”',640,2).forEach((s,i)=>g.fillText(s,fx,y+40+i*28));}
  }
  g.fillStyle=soft;g.font=body(20);g.fillText(fr?'Edictum · un simulateur de nations multijoueur gratuit':'Edictum · a free multiplayer nation simulator',fx,H-50);
  /* the QR code, black on white with its quiet zone */
  const M=qrMatrix(rcLink(o.mo?'mo':'qr'));if(M){const N=M.length,q=4,box=300,u=Math.floor(box/(N+2*q)),side=u*(N+2*q),x0=W-80-side,y0=96;
    g.fillStyle='#fff';g.fillRect(x0,y0,side,side);g.fillStyle='#000';for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(M[y][x])g.fillRect(x0+(x+q)*u,y0+(y+q)*u,u,u);
    g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(x0-1,y0-1,side+2,side+2);
    g.fillStyle=ink;g.font=body(22);g.textAlign='center';g.fillText(o.mo?(fr?'Scannez pour nous rejoindre':'Scan to join us'):(fr?'Scannez pour accepter':'Scan to accept'),x0+side/2,y0+side+40);
    g.fillStyle=soft;g.font=mono(18);g.fillText(location.host,x0+side/2,y0+side+70);g.textAlign='left';}
}
async function rcCardDraw(cv){if(!cv)return;cv.dataset.drawn='1';await rcDrawCard(cv,{});rcCardUpload(cv);}
async function rcMoDraw(cv){const mo=rcMoments(S.nation,Date.now()).find(x=>x.t===RC.mo);if(!cv||!mo)return;cv.dataset.t=String(mo.t);await rcDrawCard(cv,{mo});}
function rcCardBlob(){const c=document.getElementById('rc-card');if(!c)return Promise.resolve(null);const p=c.dataset.drawn?Promise.resolve():rcCardDraw(c);return p.then(()=>new Promise(r=>c.toBlob(b=>r(b),'image/png')));}
function rcMoBlob(c){const p=c.dataset.t===String(RC.mo)?Promise.resolve():rcMoDraw(c);return p.then(()=>new Promise(r=>c.toBlob(b=>r(b),'image/png')));}
/* the invitation card as the preview of the player's /join/ link (functions/join.js): a JPEG, sent when it changes */
const rcHash=s=>{let h=5381;for(let i=0;i<s.length;i+=7)h=(h*33+s.charCodeAt(i))|0;return String(h>>>0)+':'+s.length;};
function rcCardUpload(cv){
  if(!RC.slug||!RC.api||typeof RC.api.joinCard!=='function'||OBS||!cv)return;
  let d='';try{d=cv.toDataURL('image/jpeg',.86);if(d.length>270000)d=cv.toDataURL('image/jpeg',.7);}catch(e){return;}
  if(!/^data:image\/jpeg;base64,/.test(d)||d.length>272000)return;
  const h=rcHash(d);if(h===RC.cardH)return;RC.cardH=h;
  Promise.resolve(RC.api.joinCard(d)).catch(()=>{});
}
/* ── great moments to share: the nation's latest from its record, each with a card that invites the reader beside it ── */
const RC_MO_DAYS=30,RC_MO_BIG=new Set(['wonder','wrep','ctake','csack','damk','lthk','halk','rsc','hostwin']);
const rcThe=s=>String(s||'').replace(/^The /,'the ');
/* the words for one record line ("built the Grand Library"), or '' when it is no moment */
function rcMomentOf(l){
  if(!l||typeof l.k!=='string')return '';const fr=rcFr(),b=String(l.b||'').slice(0,80);
  const top=(a,nm,en1,en2,fr1,fr2)=>a==='1'?(fr?`${fr1} ${nm}`:`${en1} ${rcThe(nm)}`):(fr?`${fr2} ${nm} (n° ${a})`:`${en2} ${rcThe(nm)} (number ${a} of its builders)`);
  try{switch(l.k){
    case 'wonder':return b?(fr?`a bâti ${b}`:`built ${rcThe(b)}`):'';
    case 'wrep':return l.fx==='won'&&b?(fr?`a gagné la guerre contre ${b}`:`won the war against ${b}`):'';
    case 'ctake':return b?(fr?`a pris la capitale de ${b}`:`took the capital of ${b}`):'';
    case 'csack':return b?(fr?`a fait tomber ${b}`:`brought down ${b}`):'';
    case 'damk':return /^[1-5]$/.test(l.a)?top(l.a,damName(),'finished','helped finish','a achevé','a aidé à achever'):'';
    case 'lthk':return /^[1-5]$/.test(l.a)?top(l.a,lthName(),'lit','helped light','a allumé','a aidé à allumer'):'';
    case 'halk':return /^[1-5]$/.test(l.a)?top(l.a,halName(),'opened','helped open','a ouvert','a aidé à ouvrir'):'';
    case 'mile':return l.a?(fr?`a atteint ${l.a} d’habitants`:`reached ${l.a} people`):'';
    case 'rsc':return b?(fr?`a relevé le Grand Défi « ${b} »`:`completed the Grand Challenge ${b}`):'';
    case 'hostwin':return fr?'a remporté les Jeux qu’elle accueillait':'won the Games it hosted';
  }}catch(e){}return '';
}
function rcMoments(n,now){
  const out=[];for(const l of (n&&n.log)||[]){if(!l||now-l.t>RC_MO_DAYS*DAY)continue;if(l.k==='wrep'&&l.fx!=='won')continue;const h=rcMomentOf(l);if(h&&!out.some(x=>x.t===l.t))out.push({t:l.t,k:l.k,h});if(out.length>=6)break;}
  return out;
}
function rcMomentsHTML(n,now){
  const M=rcMoments(n,now);if(!M.length)return '';const sel=M.find(x=>x.t===RC.mo);
  return `<section class="rc-sec" aria-labelledby="rc-mo-h"><h3 class="h3" id="rc-mo-h">${rcL('Share a moment','Partagez un moment')}</h3>
    <p class="hint">${rcL('Your nation’s latest great moments, each with a card to share. Its QR code is your recruiting link.','Les derniers grands moments de votre nation, chacun avec une carte à partager. Son code QR est votre lien de recrutement.')}</p>
    <ul class="rc-mo">${M.map(x=>`<li class="${sel&&sel.t===x.t?'on':''}"><span class="rc-mo-d">${esc(fmtDate(x.t))}</span><span class="rc-mo-t">${esc(cap1(n.name))} ${esc(x.h)}</span><button type="button" class="btn ghost small-btn" data-act="rc-mo" data-t="${x.t}"${sel&&sel.t===x.t?' aria-pressed="true"':''}>${rcL('Make a card','Créer une carte')}</button></li>`).join('')}</ul>
    ${sel?`<figure class="rc-card-f rc-mo-f"><canvas id="rc-mo-card" class="rc-card" width="1200" height="630" role="img" aria-label="${esc(rcL(`A card: ${n.name} ${sel.h}, with a QR code for your recruiting link`,`Une carte : ${n.name} ${sel.h}, avec un code QR pour votre lien de recrutement`))}"></canvas>
      <figcaption class="row rc-card-a"><button type="button" class="btn ghost small-btn" data-act="rc-mo-save">${rcL('Save the card','Enregistrer la carte')}</button>${navigator.canShare?`<button type="button" class="btn ghost small-btn" data-act="rc-mo-share">${rcL('Share the card…','Partager la carte…')}</button>`:''}</figcaption></figure>`:''}</section>`;
}
/* a great moment just entered the record: say so, with a way to its card (at most once in six hours) */
commit=(f=>function(n){const prev=S.nation,r=f.apply(this,arguments);try{
  if(n&&n.name&&prev&&prev.name===n.name&&!OBS&&S.mode==='world'&&Date.now()-(RC.moToast||0)>6*3600e3){
    /* lines the record did not have (a wonder's line carries the time it was finished, which may be earlier than others) */
    const key=l=>l.t+'|'+l.k+'|'+(l.a||'')+'|'+(l.b||''),had=new Set((prev.log||[]).filter(Boolean).map(key));
    const fresh=(n.log||[]).filter(l=>l&&!had.has(key(l))&&Date.now()-l.t<DAY&&RC_MO_BIG.has(l.k)&&(l.k!=='wrep'||l.fx==='won')&&rcMomentOf(l));
    if(fresh.length){const l=fresh[0];RC.moToast=Date.now();RC.mo=l.t;
      setTimeout(()=>toast({m:rcL(`${n.name} ${rcMomentOf(l)}. A card of it, with your recruiting link, is ready to share.`,`${n.name} ${rcMomentOf(l)}. Une carte de ce moment, avec votre lien de recrutement, est prête à partager.`),act:{a:'rc-mo-go',l:rcL('Make a card','Créer une carte')}}),2500);}
  }}catch(e){}return r;})(commit);


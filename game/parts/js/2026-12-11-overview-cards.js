/* ───────── the Overview's cards (owner, 11 Dec 2026) ─────────
   "all cards should be clickable, visually I want to update it, next to bug reports add a new card, PR's on the train
   (the PR's that are currently held, clicking should give a modal window with the current PR's and the next sync time)".
   Ten cards in three rows: the players, the world, and what waits on the team. Each opens what it counts: a portal page
   (Player search with the matching filter for today and this week), or a dialog for the two that have no page of their
   own, the nations in space and the release train. A card in the last row that has something waiting is marked in its
   colour; one with nothing waiting says so.
   The release train (scripts/release-train.mjs) puts main live at 00:00, 06:00, 12:00 and 18:00 UTC. Held is every pull
   request merged into main after the commit that is live, which /version.json names (build.py, live_commit: c, the
   commit, and ct, its time in ms). The pull requests come from GitHub's public API, as the news editor's changelog's do
   (the repository is public, so no key), asked at most every AO_ASK, and on Refresh.
   Owner, 15 Dec 2026: "Move the total nations below the world to the players card and move the players card that are
   active in the last 50 days to the middle, also add a card with stats, a block last online 24 hours and if you click
   this it shows more line graphs", then "I want the total nation count in the top left" and "Add the online now card
   to the world one, so 2nd row gets 3 cards". So the first row is Nations (every nation, dormant ones included), the
   Online card (the server's count of who is online, every five minutes, functions/online-log.js, over the last 24
   hours; it opens the charts, a lazy page, game/lazy/onlinehist.js, since only admins open it), Today and This week;
   the middle row, The world, is Players (active in the last DORMANT_DAYS days), Playing now and In space. */
const AO_REPO='simmeh024/edictumgame',AO_API='https://api.github.com',AO_SLOTS=[0,6,12,18],AO_HOUR=3600e3,AO_ASK=90e3;
const AO_ICON=k=>({
  players:NAV_SVG('<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9.5" r="2.4"/><path d="M15.8 14.3a4.6 4.6 0 0 1 4.7 5.2"/>'),
  live:ADM_ICONS['admin-online'],
  nations:NAV_SVG('<path d="M5.5 21V3.5"/><path d="M5.5 4.5h11.5l-2.2 4 2.2 4H5.5"/>'),
  hist:NAV_SVG('<path d="M3.5 20.5h17"/><path d="m4.5 16 4.5-5.5 3.5 3 6.5-8"/><circle cx="19" cy="5.5" r="1.4" fill="currentColor" stroke="none"/>'),
  today:NAV_SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  week:NAV_SVG('<rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M7.5 13.5h2M11 13.5h2M14.5 13.5h2M7.5 17h2M11 17h2"/>'),
  space:NAV_SVG('<circle cx="12" cy="12" r="5.2"/><ellipse cx="12" cy="12" rx="10" ry="3.4" transform="rotate(-22 12 12)"/>'),
  reports:ADM_ICONS['admin-reports'],
  help:ADM_ICONS['admin-help'],
  bugs:ADM_ICONS['admin-bugs'],
  train:NAV_SVG('<rect x="5" y="3" width="14" height="13.5" rx="3"/><path d="M5 10h14"/><circle cx="8.8" cy="13.3" r=".9" fill="currentColor" stroke="none"/><circle cx="15.2" cy="13.3" r=".9" fill="currentColor" stroke="none"/><path d="m8 16.5-2.5 4M16 16.5l2.5 4M6.8 19h10.4"/>')
}[k]||NAV_IC_DEF);
const AO_GO='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

/* the train's slots, as scripts/release-train.mjs works them out (test/overview-cards.test.mjs holds the two together) */
function aoDay(now){const d=new Date(now);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate());}
/* the first slot time after now (ms) */
function aoNextSlot(now,slots=AO_SLOTS){const day=aoDay(now),h=slots.find(x=>day+x*AO_HOUR>now);return h!==undefined?day+h*AO_HOUR:day+24*AO_HOUR+slots[0]*AO_HOUR;}
/* the latest slot time at or before now (ms) */
function aoSlotStart(now,slots=AO_SLOTS){const day=aoDay(now),h=slots.filter(x=>day+x*AO_HOUR<=now);return h.length?day+h[h.length-1]*AO_HOUR:day-24*AO_HOUR+slots[slots.length-1]*AO_HOUR;}
/* a pull request as the dialog lists it; a link only to the repository's own pages */
function aoPr(p){
  const n=Number(p&&p.number)||0,url=String(p&&p.html_url||'');
  return {n,ti:String(p&&p.title||'').replace(/\s+/g,' ').trim().slice(0,200)||'(no title)',by:String(p&&p.user&&p.user.login||'').slice(0,40),
    br:String(p&&p.head&&p.head.ref||'').slice(0,80),at:Date.parse(p&&p.merged_at)||0,
    url:url.indexOf('https://github.com/'+AO_REPO+'/pull/')===0?url:'https://github.com/'+AO_REPO+'/pull/'+n,
    lb:((p&&p.labels)||[]).map(l=>String(l&&l.name||l||'').slice(0,30)).filter(Boolean).slice(0,4)};
}
/* What is on the train: the pull requests merged into main after the live commit (live {c, ct}), oldest first. A pull
   request merged into main at or before the live commit's time is in it, and so is the one that made it; null when
   there is no live commit to count from. */
function aoHeld(prs,live){
  if(!live||!live.c||!(live.ct>0)||!Array.isArray(prs))return null;
  return prs.filter(p=>p&&p.merged_at&&(!p.base||p.base.ref==='main')&&p.merge_commit_sha!==live.c&&Date.parse(p.merged_at)>live.ct)
    .map(aoPr).sort((a,b)=>a.at-b.at||a.n-b.n);
}
/* how many each of the last trains took, oldest first, and last how many are waiting for the next one. GitHub lists the
   hundred pull requests touched last: a slot that reaches back past the oldest of them is left out, its count unknown */
function aoPerTrain(prs,now,n=8){
  if(!Array.isArray(prs))return [];
  const at=prs.filter(p=>p&&p.merged_at&&(!p.base||p.base.ref==='main')).map(p=>Date.parse(p.merged_at)),full=prs.length<100;
  const floor=full?0:Math.min(...prs.map(p=>Date.parse(p&&p.updated_at)||now)),out=[];
  let end=Infinity,start=aoSlotStart(now);
  for(let i=0;i<n;i++){if(start<floor)break;out.unshift(at.filter(t=>t>start&&t<=end).length);end=start;start=aoSlotStart(end-1);}
  return out;
}

/* ── the train, as GitHub and /version.json say ── */
const AOT={at:0,busy:false,err:'',live:null,livePr:null,held:null,run:null,per:[]};
async function aoGh(path){
  const r=await fetch(AO_API+path,{headers:{accept:'application/vnd.github+json'}});
  if(r.ok)return r.json();
  const reset=Number(r.headers.get('x-ratelimit-reset'))*1000;
  if((r.status===403||r.status===429)&&r.headers.get('x-ratelimit-remaining')==='0'&&reset>0)
    throw new Error('GitHub’s hourly limit for this connection is used up until '+new Date(reset).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}));
  throw new Error('GitHub answered '+r.status);
}
function aoTrainLoad(force){
  const now=Date.now();
  if(AOT.busy||(!force&&AOT.at&&now-AOT.at<AO_ASK))return;
  AOT.busy=true;AOT.err='';AOT.at=now;aoTrainDraw();
  (async()=>{
    let v=null;try{const r=await fetch('/version.json',{cache:'no-store'});if(r.ok)v=await r.json();}catch(e){}
    AOT.live=v&&/^[0-9a-f]{40}$/.test(String(v.c||''))&&Number(v.ct)>0?{c:v.c,ct:Number(v.ct)}:null;
    const [prs,runs]=await Promise.all([
      aoGh(`/repos/${AO_REPO}/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100`),
      aoGh(`/repos/${AO_REPO}/actions/workflows/deploy.yml/runs?branch=main&per_page=5`).catch(()=>null)]);
    if(!Array.isArray(prs))throw new Error('GitHub listed no pull requests');
    AOT.held=aoHeld(prs,AOT.live);AOT.per=aoPerTrain(prs,Date.now());
    const lp=AOT.live&&prs.find(p=>p&&p.merge_commit_sha===AOT.live.c);AOT.livePr=lp?aoPr(lp):null;
    /* a Deploy run under way: the slot's own, or a merge's (which ends at once, held) */
    const run=runs&&Array.isArray(runs.workflow_runs)?runs.workflow_runs.find(x=>x&&(x.status==='in_progress'||x.status==='queued')):null;
    AOT.run=run?{n:Number(run.run_number)||0,ev:String(run.event||''),t:Date.parse(run.run_started_at||run.created_at)||0,
      url:String(run.html_url||'').indexOf('https://github.com/'+AO_REPO+'/')===0?run.html_url:'https://github.com/'+AO_REPO+'/actions'}:null;
  })().catch(e=>{AOT.err=(e&&e.message)||'GitHub could not be reached';})
    .finally(()=>{AOT.busy=false;if(S.view==='admin')render();aoTrainDraw();});
}
const aoHM=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const aoUTC=t=>new Date(t).toISOString().slice(11,16)+' UTC';
/* "tomorrow" when the time falls on another day of the staff member's own calendar */
const aoDayWord=(t,now)=>{const a=new Date(t).toLocaleDateString('en-GB'),b=new Date(now).toLocaleDateString('en-GB');return a===b?'':a===new Date(now+864e5).toLocaleDateString('en-GB')?' tomorrow':' on '+new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'});};

/* ── the Online card: the last 24 hours, and the 24 hours before to compare with (functions/admin.js op onlineRange) ── */
const AOH={at:0,busy:false,err:'',d:null},AOH_ASK=60e3;
function aohLoad(force){
  const now=Date.now();if(AOH.busy||(!force&&AOH.at&&now-AOH.at<AOH_ASK))return;
  AOH.busy=true;AOH.at=now;
  adminRequest({op:'onlineRange',from:now-DAY,to:now,pf:now-2*DAY,pt:now-DAY})
    .then(r=>{AOH.d=r&&typeof r==='object'?r:null;AOH.err='';},e=>{AOH.err=(e&&e.message)||'not read';})
    .finally(()=>{AOH.busy=false;if(S.view==='admin')render();});
}
/* the card's line: the 24 hours, broken where no count was made for over 12 minutes */
function aohSpark(r){
  const t=r&&Array.isArray(r.t)?r.t:[],n=r&&Array.isArray(r.n)?r.n:[];if(t.length<2||!(r.to>0))return '';
  const W=200,H=36,from=r.to-DAY,top=Math.max(4,...n)*1.12,X=a=>((a-from)/DAY*W).toFixed(1),Y=c=>(H-1-c/top*(H-3)).toFixed(1);
  let d='',area='',run=[];
  const flush=()=>{if(run.length>1){d+=run.map((p,i)=>(i?'L':'M')+X(p[0])+' '+Y(p[1])).join('');area+=`M${X(run[0][0])} ${H}`+run.map(p=>'L'+X(p[0])+' '+Y(p[1])).join('')+`L${X(run[run.length-1][0])} ${H}Z`;}run=[];};
  for(let i=0;i<t.length&&i<n.length;i++){if(run.length&&t[i]-run[run.length-1][0]>12*60000)flush();run.push([+t[i],+n[i]]);}
  flush();
  return d?`<svg class="akc-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="akc-sa" d="${area}"/><path class="akc-sl" d="${d}" vector-effect="non-scaling-stroke"/></svg>`:'';
}
/* the card's last line: when the most were online, and the mean against the 24 hours before */
function aohSub(){
  const r=AOH.d,s=r&&r.sum,P=r&&r.prev;
  if(!r)return AOH.err?'could not be read':'counting…';
  if(!s||!s.c)return 'no counts yet in the last 24 hours';
  let vs='';
  if(P&&P.c>=(P.to-P.from)/3e5*0.6&&P.avg>0){const pc=Math.round((s.avg-P.avg)/P.avg*100);
    vs=pc?` · <span class="${pc>0?'akc-up':'akc-down'}"><span aria-hidden="true">${pc>0?'▲':'▼'}</span> ${Math.abs(pc)}%</span><span class="u-sr"> ${pc>0?'more':'fewer'}</span> on the day before`:' · as the day before';}
  return `at ${esc(aoHM(s.hiT))} · mean ${Number(s.avg).toLocaleString('en-GB')}${vs}`;
}
function aohOpen(){
  const go=m=>{try{m.open();}catch(e){toast('The charts could not be opened.');}};
  if(LZ.mods.onlinehist){go(LZ.mods.onlinehist);return;}
  lzLoad('onlinehist').then(go,()=>toast('The charts could not be loaded. Check the connection and try again.'));
}
/* what the charts' file may use (game/lazy/onlinehist.js) */
LZ_API.onlinehist=()=>({S,AOH,esc,adminRequest,aoDlg,zone:cagZone,zoneOffset:cagOffset,zoneName:z=>admTzName(z||admTzDevice())});

/* ── the cards ── */
function aoCards(d){
  aoTrainLoad();aohLoad();aoqLoad();
  const now=Date.now(),num=v=>v==null?'–':Number(v).toLocaleString('en-GB'),pc=(a,b)=>a!=null&&b?Math.min(100,Math.round(a/b*100)):null;
  const ok='<span class="akc-ok">✓ All clear</span>',next=aoNextSlot(now),H=AOT.held;
  const card=o=>{
    const desk=o.row==='desk',hot=desk&&Number(o.v)>0,calm=desk&&o.v===0,to=o.dlg?'Opens a dialog':'Opens '+o.to;
    const open=o.dlg?`<button type="button" aria-haspopup="dialog"`:`<a href="#${o.to2}"`,close=o.dlg?'</button>':'</a>';
    return `${open} class="akc akc-${o.k}${o.wide?' wide':''}${hot?' hot':''}${calm?' calm':''}" data-act="adm-kpi" data-k="${o.k}">
      <span class="akc-top"><span class="akc-ic">${AO_ICON(o.k)}</span><span class="akc-k">${o.kick}</span>${o.live?'<span class="akc-dot" aria-hidden="true"></span>':''}<span class="akc-go" aria-hidden="true">${AO_GO}</span></span>
      <span class="akc-n"><b class="akc-v">${num(o.v)}</b>${o.d||''}</span><span class="akc-l">${o.l}</span>
      <span class="akc-b">${o.spark||''}${o.bar!=null&&!o.spark?`<span class="akc-bar" aria-hidden="true"><i style="width:${o.bar}%"></i></span>`:''}${o.sub?`<span class="akc-f"${o.subId?` data-ao-sub="${o.subId}"`:''}>${o.sub}</span>`:''}</span>
      <span class="u-sr">. ${to}</span>${close}`;
  };
  const rep=d.reports,oldRep=rep&&rep.length?Math.min(...rep.map(r=>r.t||now)):0,dorm=d.all!=null&&d.active!=null?Math.max(0,d.all-d.active):null;
  const hs=AOH.d&&AOH.d.sum;
  const players=[
    {k:'nations',kick:'Nations',v:d.all,l:'nations in all, dormant ones included',to:'Player search',to2:'admin-players',bar:pc(d.active,d.all),sub:dorm!=null?`${num(d.active)} active · ${num(dorm)} dormant`:''},
    {k:'hist',kick:'Online 24 h',dlg:1,v:hs&&hs.c?hs.hi:null,l:'most online at once in the last 24 hours',spark:aohSpark(AOH.d),sub:aohSub()},
    {k:'today',kick:'Today',v:d.today,l:'active in the last 24 hours',to:'Player search, active in the last 24 hours',to2:'admin-players',bar:pc(d.today,d.active),sub:d.active?`${pc(d.today,d.active)}% of players`:''},
    {k:'week',kick:'This week',v:d.week,l:'active in the last 7 days',to:'Player search, active in the last 7 days',to2:'admin-players',bar:pc(d.week,d.active),sub:d.active?`${pc(d.week,d.active)}% of players`:''}];
  const world=[
    {k:'players',kick:'Players',v:d.active,l:`active in the last ${DORMANT_DAYS} days`,to:'Statistics',to2:'admin-stats',bar:pc(d.active,d.all),sub:d.all?`${pc(d.active,d.all)}% of all nations`:''},
    {k:'live',kick:'Playing now',live:1,v:d.live,l:'saved in the last 15 minutes',to:'Online players',to2:'admin-online',bar:pc(d.live,d.today),sub:d.today?`of ${num(d.today)} active today`:''},
    {k:'space',kick:'In space',dlg:1,v:d.space,l:'nations on the Moon, Mars or the belt',bar:pc(d.space,d.all),sub:d.all&&d.space!=null?`${pc(d.space,d.all)}% of all nations · see who`:''}];
  const desk=[
    {k:'reports',kick:'Reports',row:'desk',v:rep?rep.length:null,l:'open reports',to:'Reports',to2:'admin-reports',sub:rep&&rep.length?`oldest ${esc(rel(oldRep))}`:rep?ok:''},
    {k:'help',kick:'Help',row:'desk',v:d.help,l:'help queries to answer',to:'Help queries',to2:'admin-help',sub:d.help?'waiting for an answer':d.help===0?ok:''},
    {k:'bugs',kick:'Bugs',row:'desk',v:BGA.n,l:'new bug reports',to:'Bug reports',to2:'admin-bugs',sub:BGA.n?'not looked at yet':BGA.n===0?ok:''},
    {k:'train',kick:'Release train',row:'desk',dlg:1,v:H?H.length:null,l:'PRs on the train',subId:'train',sub:aoTrainSub(now,next)}];
  /* the line and the week's change, where there are nights enough */
  const T={nations:'nations',today:'a1',week:'a7',players:'act',space:'space',reports:'rep',help:'help',bugs:'bugs'};
  for(const o of [...players,...world,...desk]){const t=o.k==='live'?aoqLive(AOQ.wk,now):T[o.k]?aoqOf(AOQ.d,T[o.k],o.row==='desk'):o.k==='train'?{spark:aoqLine(AOT.per,`Pull requests on each train, the next one last: ${AOT.per.join(', ')}`)}:null;if(t)Object.assign(o,t);}
  const row=(id,h,cards,cls='')=>`<section class="akc-g${cls}" aria-labelledby="akc-${id}"><h2 class="akc-gh" id="akc-${id}">${h}</h2>${cards.map(card).join('')}</section>`;
  return `${sv7Morning(AOQ.mor,AOQ.nights)}<div class="adm-kpis akc-groups">${row('players','Players',players)}${row('world','The world',world,' akc-g3')}${row('desk','Waiting on the team',desk)}</div>`;
}
/* the train card's last line: when it leaves, or why it cannot say */
function aoTrainSub(now,next){
  const H=AOT.held,t=`${aoHM(next)}${aoDayWord(next,now)}`;
  if(H&&H.length)return `next train ${t} · in ${fmtDur(next-now)}`;
  if(H)return `<span class="akc-ok">✓ All live</span> · next train ${t}`;
  if(AOT.busy||!AOT.at)return 'asking GitHub…';
  return AOT.live?'GitHub could not be asked':'the live build names no commit yet';
}
/* the time left moves on while the page stays open, without drawing the page again */
setInterval(()=>{
  if(document.hidden||S.view!=='admin')return;const now=Date.now(),next=aoNextSlot(now);
  for(const el of document.querySelectorAll('[data-ao-sub="train"]'))el.innerHTML=aoTrainSub(now,next);
  if(AOT.at&&now-AOT.at>10*60000)aoTrainLoad();
  if(AOH.at&&now-AOH.at>5*60000)aohLoad();
},30000);
function aoGo(k){
  if(k==='space'){aoSpaceOpen();return;}
  if(k==='train'){aoTrainOpen();return;}
  if(k==='hist'){aohOpen();return;}
  if(k==='today'||k==='week'||k==='nations')Object.assign(ADMX,{q:'',reg:'',eng:'',act:k==='today'?'d1':k==='week'?'d7':'',sort:k==='nations'?ADMX.sort:'act',player:null,menu:false});
  const v={players:'admin-stats',live:'admin-online',today:'admin-players',week:'admin-players',nations:'admin-players',reports:'admin-reports',help:'admin-help',bugs:'admin-bugs'}[k];
  if(!v)return;go(v);const m=document.getElementById('adm-main');if(m)m.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
  const t=e.target;if(!t||!t.closest)return;
  if(t.closest('[data-act="admin-refresh"]')&&S.isOwner){aoTrainLoad(true);aohLoad(true);return;}
  const el=t.closest('[data-act="adm-kpi"]');if(!el||!S.isOwner)return;
  e.preventDefault();aoGo(el.dataset.k);
});

/* ── the dialogs: the nations in space and the release train here, the Online charts in game/lazy/onlinehist.js ── */
function aoDlg(id,head,body,foot){
  let d=document.getElementById(id);if(d)d.remove();
  d=document.createElement('dialog');if(typeof d.showModal!=='function')return null;
  d.id=id;d.className='dwb aod';d.setAttribute('aria-labelledby',id+'-h');
  d.innerHTML=`<div class="dwb-in aod-in">${head}<div class="aod-body">${body}</div><div class="aod-foot">${foot}<button type="button" class="btn small" data-aod-close>Close</button></div></div>`;
  document.body.appendChild(d);
  /* back to the card that opened it, which a redraw of the page may have replaced meanwhile */
  const k=id.replace(/^ao-/,'');
  d.addEventListener('close',()=>{clearInterval(d._tick);d.remove();
    if(!document.activeElement||document.activeElement===document.body){const c=document.querySelector(`[data-act="adm-kpi"][data-k="${k}"]`);if(c)c.focus({preventScroll:true});}},{once:true});
  d.addEventListener('click',e=>{const t=e.target;if(t===d||t.closest('[data-aod-close]')||t.closest('[data-act="admin-inspect"]')||t.closest('[data-act="adm-tab"]'))d.close();});
  d.showModal();try{d.querySelector('#'+id+'-h').focus({preventScroll:true});}catch(e){}
  return d;
}
/* the nations in space, newest save first, each a click from its Player page. They come from the space records this
   page already has (S.worldAll, filled by connect() in 0440-quiet-tabs.js): a read of its own here would be a third
   read of the whole space collection, which the space feed keeps to its one listener and one read (space-feed.test) */
const aoWhere=a=>{const sp=a&&a.sp,w=[];if(sp&&sp.moon)w.push('Moon colony');else if(sp&&sp.op)w.push('Moon outpost');if(sp&&sp.mars)w.push('Mars colony');if(a&&a.bt)w.push('The belt');return w;};
function aoSpaceRows(all){
  const rows=[];
  for(const [id,a] of Object.entries(all||{})){if(!a||!(a.sp||a.bt))continue;const w=aoWhere(a);if(!w.length)continue;
    rows.push({id,name:String(a.name||'A nation').slice(0,60),reg:a.reg,t:Number(a.t)||0,w,c:typeof a.col==='string'&&/^#[0-9a-f]{3,8}$/i.test(a.col)?a.col:''});}
  return rows.sort((x,y)=>y.t-x.t||(x.id<y.id?-1:1));
}
function aoSpaceOpen(){
  const rows=aoSpaceRows(S.worldAll),shown=rows.slice(0,200),counted=ADM.d&&ADM.d.space;
  const more=counted>rows.length?` The card counts ${Number(counted).toLocaleString('en-GB')}: the rest are hidden, or not yet in what this page has read.`:'';
  const html=!rows.length?`<p class="hint">No nation has reached space yet${counted?', as far as this page has read. Reload it for the latest records.':'.'}</p>`:`<p class="hint">${rows.length>shown.length?'The 200 most recently saved':rows.length+(rows.length===1?' nation':' nations')}, the most recently saved first, as this page last read the space records.${more}</p>
      <ul class="aos-list">${shown.map(r=>`<li><span class="aos-sw"${r.c?` style="background:${r.c}"`:''} aria-hidden="true"></span><span class="aos-n"><b>${esc(r.name)}</b><span class="hint">${esc(regName(r.reg))}${r.t?` · saved ${esc(rel(r.t))}`:''}</span></span>
        <span class="aos-w">${r.w.map(x=>`<span class="chip">${x}</span>`).join('')}</span><button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${esc(r.id)}">Inspect</button></li>`).join('')}</ul>`;
  aoDlg('ao-space',`<p class="eyebrow">The world</p><h2 id="ao-space-h" tabindex="-1">Nations in space</h2>`,html,'');
}
/* the release train: what is on it, when it leaves, what is live */
function aoTrainOpen(){
  const d=aoDlg('ao-train',`<p class="eyebrow">Release train</p><h2 id="ao-train-h" tabindex="-1">${aoTrainHead()}</h2>`,aoTrainBody(),
    `<button type="button" class="btn ghost small" data-act="adm-tab" data-v="admin-deploy">Deployment Operations</button><a class="btn ghost small" data-aot-cmp href="${aoCmp()}" target="_blank" rel="noopener noreferrer">Compare on GitHub ↗</a><button type="button" class="btn ghost small" data-aot-again>Check again</button>`);
  if(!d)return;
  d.addEventListener('click',e=>{if(e.target.closest('[data-aot-again]'))aoTrainLoad(true);});
  /* the time left, and a fresh look once the train has left */
  let due=aoNextSlot(Date.now());
  d._tick=setInterval(()=>{const now=Date.now(),next=aoNextSlot(now);
    if(next!==due){due=next;aoTrainLoad(true);return;}
    const l=d.querySelector('[data-aot-left]'),bar=d.querySelector('[data-aot-bar]'),s=aoSlotStart(now);
    if(l)l.textContent=fmtDur(next-now);if(bar)bar.style.width=(Math.min(1,(now-s)/(next-s))*100).toFixed(1)+'%';},15000);
  aoTrainLoad();
}
const aoCmp=()=>`https://github.com/${AO_REPO}/compare/${AOT.live?AOT.live.c.slice(0,12):'main'}...main`;
function aoTrainHead(){const H=AOT.held;return H?H.length?`${H.length} pull ${H.length===1?'request':'requests'} on the train`:'Nothing on the train':AOT.busy||!AOT.at?'Checking the train…':'The train could not be counted';}
function aoTrainBody(){
  const now=Date.now(),next=aoNextSlot(now),s=aoSlotStart(now),H=AOT.held,L=AOT.live,R=AOT.run;
  const zone=admTzName(ADMTZ.z||admTzDevice()),frac=Math.min(1,(now-s)/(next-s));
  const dep=`<div class="aot-dep">
    <div class="aot-when"><span class="aot-k">Next departure</span><b>${aoHM(next)}${aoDayWord(next,now)}</b><span class="hint">${esc(zone)} · ${aoUTC(next)}</span></div>
    <div class="aot-when"><span class="aot-k">Leaves in</span><b data-aot-left>${fmtDur(next-now)}</b><span class="hint">every six hours: ${AO_SLOTS.map(h=>String(h).padStart(2,'0')+':00').join(', ')} UTC</span></div>
    <div class="aot-track"><span class="aot-bar" role="img" aria-label="${Math.round(frac*100)}% of the way from the ${aoHM(s)} departure to the next"><i data-aot-bar style="width:${(frac*100).toFixed(1)}%"></i></span><span class="aot-ends"><span>${aoHM(s)}</span><span>${aoHM(next)}</span></span></div></div>`;
  const run=R?`<p class="aot-run"><span class="akc-dot" aria-hidden="true"></span><span>Deploy run #${R.n} is under way${R.t?`, started ${aoHM(R.t)}`:''}${R.ev==='push'?' by a merge (one between slots ends at once, held)':R.ev==='workflow_dispatch'?' by the bell or by hand':''}. When it is the train’s, these go live within a few minutes. <a href="${esc(R.url)}" target="_blank" rel="noopener noreferrer">Watch it ↗</a></span></p>`:'';
  const list=!H?'':!H.length?`<p class="aot-none"><span class="akc-ok">✓</span> Everything merged is live. A pull request merged from now on waits here for the ${aoHM(next)} train.</p>`:
    `<ol class="aot-list">${H.map(p=>`<li><a class="aot-n" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">#${p.n}</a><span class="aot-p"><span class="aot-ti"><b>${esc(p.ti)}</b>${p.lb.map(l=>` <span class="chip">${esc(l)}</span>`).join('')}</span>
      <span class="hint">${p.br?`<code>${esc(p.br)}</code> · `:''}merged ${aoHM(p.at)}${aoDayWord(p.at,now)} (${esc(rel(p.at))})${p.by?' · '+esc(p.by):''}</span></span></li>`).join('')}</ol>`;
  const live=L?`<p class="hint aot-live">Live now: ${AOT.livePr?`<a href="${esc(AOT.livePr.url)}" target="_blank" rel="noopener noreferrer">#${AOT.livePr.n}</a> ${esc(AOT.livePr.ti)}, `:''}commit <code>${esc(L.c.slice(0,7))}</code> of ${aoHM(L.ct)}${aoDayWord(L.ct,now)}.</p>`
    :AOT.at&&!AOT.busy?'<p class="hint">The live build does not name its commit (/version.json), so what is waiting cannot be counted. Every build from this one on does.</p>':'';
  return `${dep}${AOT.err?`<p class="err">${esc(AOT.err)}. Try Check again in a minute.</p>`:''}${run}${AOT.busy&&!H?'<p class="hint">Asking GitHub…</p>':''}${list}${live}
    <details class="aot-how"><summary>Sending a fix early</summary><p class="hint">Before merging, put <code>[deploy now]</code> in the pull request’s title or give it the <b>Hotfix</b> label: its merge goes live at once. Already merged: Actions › Deploy › Run workflow deploys main’s newest commit. Either way the whole train goes with it.</p></details>`;
}
/* the open dialog follows the data: its heading's words, its body and the compare link (the buttons stay, and so does the focus) */
function aoTrainDraw(){
  const d=document.getElementById('ao-train');if(!d||!d.open)return;
  const h=d.querySelector('#ao-train-h'),b=d.querySelector('.aod-body'),c=d.querySelector('[data-aot-cmp]'),g=d.querySelector('[data-aot-again]');
  if(h)h.textContent=aoTrainHead();if(b)b.innerHTML=aoTrainBody();if(c)c.href=aoCmp();
  if(g){g.setAttribute('aria-busy',AOT.busy?'true':'false');g.textContent=AOT.busy?'Checking…':'Check again';}
}

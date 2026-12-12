/* ───────── Deployment Operations (12 December 2026) ─────────
   The portal's control room for the release train, under Health: what is live, what is deploying, what waits, and
   whether all is well. Everything on it comes from deployOps/ (docs/deploy-ops.md), which the watcher
   (.github/workflows/deploy-ops.yml, scripts/deploy-ops.mjs) writes from GitHub's own records of the Deploy runs and the
   pull requests; this page never asks GitHub itself. The summary (deployOps/live) is one listener while the page is open
   (deploy.live); the history's rows, the figures and the control log are read once when the page opens and when a train
   moves; a train's manifest only when its row is opened. The controls (Depart now, Suspend, Resume, Sync now) go through
   the admin console (functions/deploy-ops-admin.js), which keeps each in the audit log. Admins only. CSS prefix dop-. */
const DOP_REPO='simmeh024/edictumgame',DOP_GH='https://github.com/'+DOP_REPO;
/* functions/deploy-ops.js says the same (test/deploy-ops.test.mjs holds them together) */
const DOP_STAGES=[['board','Boarding'],['depart','Departure'],['build','Building'],['check','Pre-flight check'],['deploy','Deploying'],['verify','Production verification'],['arrive','Arrival']];
const DOP_COMP=[['hosting','Frontend'],['assets','Static assets'],['functions','Cloud Functions'],['rules','Security rules'],['indexes','Indexes'],['reach','Forbidden Reach DB'],['pipeline','Pipeline and jobs'],['none','No runtime effect']];
const DOP_PARTS=[['functions','Cloud Functions'],['rules','Firestore rules and indexes'],['hosting','Firebase Hosting']];
const DOP_KIND={bell:'Scheduled slot (the bell)',cron:'Scheduled slot (back-up schedule)',slot:'First merge after a slot',now:'[deploy now] in the merge',hotfix:'Hotfix label',hand:'Run workflow (by hand)',retry:'Re-run of a failed deploy',merge:'Merge (before the release train)'};
/* the same, short, for the history's column */
const DOP_KS={bell:'Bell',cron:'Schedule',slot:'Slot',now:'[deploy now]',hotfix:'Hotfix',hand:'By hand',retry:'Re-run',merge:'Merge'};
const DOP_ST={arrived:['Arrived','ok'],running:['On its way','run'],failed:['Failed','bad'],partial:['Partial','bad'],cancelled:['Cancelled','warn'],
  boarded:['Assigned to train','info'],deploying:['Deploying','run'],ready:['Ready to board','ok'],checks:['Awaiting checks','wait'],blocked:['Blocked','bad']};
const DOP_H={reading:['Reading the history','info'],ok:['Healthy','ok'],deploying:['Deploying','run'],failed:['Failed deploy','bad'],partial:['Partial deploy','bad'],suspended:['Suspended','warn'],late:['Train late','warn'],mismatch:['Version mismatch','bad']};
const DOP_PER=[['d1','Today'],['d7','7 days'],['d30','30 days'],['d90','90 days']];
const DOP={off:null,live:null,idx:null,stats:null,ctl:null,st:null,err:'',per:'d7',q:'',f:'',open:{},det:{},cmpA:'',cmpB:'',busy:'',msg:'',ask:'',why:'',shown:25,at:0,seenE:'',autoAt:0};
ADM_VIEWS.push('admin-deploy');ADM_BACK['admin-deploy']='Deployment Operations';
ADM_ICONS['admin-deploy']=NAV_SVG('<rect x="5" y="3" width="14" height="12.5" rx="3"/><path d="M5 9.5h14"/><circle cx="8.8" cy="12.6" r=".9" fill="currentColor" stroke="none"/><circle cx="15.2" cy="12.6" r=".9" fill="currentColor" stroke="none"/><path d="m8 15.5-2.5 4M16 15.5l2.5 4M3 19.5h18"/>');

/* ── reading ── */
function dopStart(){
  if(DOP.off||!S.db||!S.isOwner)return;
  try{DOP.off=S.db.doc('deployOps/live').as('deploy.live').onSnapshot(s=>{DOP.live=s&&s.exists?s.data():null;DOP.err='';dopMoved();if(S.view==='admin-deploy')render();},
    e=>{DOP.err='The deployment records could not be read'+(e&&e.code?` (${e.code})`:'')+'.';if(S.view==='admin-deploy')render();});}catch(e){DOP.err='The deployment records could not be read.';}
  dopRead();
  if(!DOP.st)adminRequest({op:'deployOps',action:'status'}).then(r=>{DOP.st=r||{};},()=>{DOP.st={controls:false,server:''};}).finally(()=>{if(S.view==='admin-deploy')render();});
}
function dopStop(){if(DOP.off){try{DOP.off();}catch(e){}DOP.off=null;}}
/* the index, the figures and the control log: when the page opens, and again when a train has moved */
function dopRead(){
  if(!S.db)return;DOP.at=Date.now();
  const get=p=>Promise.resolve().then(()=>S.db.doc(p).get()).then(s=>s&&s.exists?s.data():null);
  Promise.all([get('deployOps/index'),get('deployOps/stats'),get('deployOps/control')]).then(([i,s,c])=>{DOP.idx=i;DOP.stats=s;DOP.ctl=c;},()=>{DOP.err='The deployment history could not be read.';})
    .finally(()=>{if(S.view==='admin-deploy')render();});
}
function dopMoved(){
  const L=DOP.live,now=Date.now();if(!L)return;
  const mark=[L.live&&L.live.e,L.active&&L.active.stage,L.inc&&L.inc.i,L.feed&&L.feed[0]&&L.feed[0].t].join('|');
  if(mark!==DOP.seenE){DOP.seenE=mark;if(now-DOP.at>5e3)dopRead();}
  /* older than ten minutes when the page opens: ask the watcher to look (the server lets one such ask through in five minutes) */
  if(DOP.st&&DOP.st.controls&&L.at&&now-L.at>10*60e3&&now-DOP.autoAt>5*60e3){DOP.autoAt=now;adminRequest({op:'deployOps',action:'sync',auto:true}).catch(()=>{});}
}
go=(f=>function(v){if(v!=='admin-deploy')dopStop();return f.apply(this,arguments);})(go);
shell=(f=>function(){if(S.view==='admin-deploy'&&S.isOwner){dopStart();return dopView();}return f.apply(this,arguments);})(shell);

/* ── words and little pieces ── */
const dopHM=t=>t?new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):'–';
const dopDT=t=>t?new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'–';
function dopDur(ms){if(!(ms>0))return '–';const s=Math.round(ms/1e3);if(s<60)return s+' s';const m=Math.floor(s/60);if(m<60)return m+' min'+(s%60?' '+(s%60)+' s':'');const h=Math.floor(m/60);if(h<48)return h+' h'+(m%60?' '+(m%60)+' min':'');return Math.round(h/24)+' days';}
const dopSha=h=>h?`<a href="${DOP_GH}/commit/${esc(h)}" target="_blank" rel="noopener noreferrer"><code>${esc(String(h).slice(0,7))}</code></a>`:'–';
const dopPrA=n=>`<a href="${DOP_GH}/pull/${+n}" target="_blank" rel="noopener noreferrer">#${+n}</a>`;
const dopRun=(u,t)=>u&&String(u).indexOf(DOP_GH+'/')===0?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t||'Run on GitHub'} ↗</a>`:'';
const dopChip=(st,map)=>{const x=(map||DOP_ST)[st]||[st||'–','info'];return `<span class="dop-chip dop-${x[1]}">${esc(x[0])}</span>`;};
function dopScope(bits,none){
  if(bits==null)return '<span class="hint">not known yet</span>';
  const L=DOP_COMP.filter((c,i)=>bits&(1<<i));if(!L.length)return none||'<span class="hint">no files</span>';
  return L.map(c=>`<span class="dop-cmp dop-cmp-${c[0]}">${esc(c[1])}</span>`).join(' ');
}
const dopE=e=>e?`<b class="dop-edr">${esc(e)}</b>`:'<span class="hint">number to come</span>';
const dopPc=v=>v==null?'–':Math.round(v*100)+'%';
const dopRows=()=>(DOP.idx&&Array.isArray(DOP.idx.rows)?DOP.idx.rows:[]);
const dopSec=(id,h,body,hint)=>`<section class="dop-sec" id="dop-${id}" aria-labelledby="dop-${id}-h"><h2 class="h2" id="dop-${id}-h" tabindex="-1">${h}</h2>${hint?`<p class="hint">${hint}</p>`:''}${body}</section>`;

/* ── the page ── */
function dopView(){
  const L=DOP.live,now=Date.now();
  const head=`<p class="eyebrow">Admin portal · Health</p><h1 class="display">Deployment Operations</h1>
    <p class="lede">How changes travel from GitHub to the live game: the release train, read from GitHub’s own records of the Deploy runs.</p>`;
  if(!L)return admShell('admin-deploy',`${head}${DOP.err?`<p class="err" role="alert">${esc(DOP.err)}</p>`:DOP.off?`<div class="shl-empty"><span><b>No deployment records yet</b><span class="hint">The watcher (Actions › Deployment Operations) writes them the first time a Deploy or Preview run starts or ends after it was merged${DOP.st&&DOP.st.controls?', or now with Sync now below':''}. Its first look reads the whole history, which can take a few looks.</span></span></div>${dopControls()}`:admSkel(8)}`);
  const age=now-(L.at||0),stale=age>6.5*3600e3,reading=!!(L.sync&&L.sync.bf===false);
  const sync=`<p class="adm-fresh dop-sync${stale?' stale':''}" role="status"><span class="adm-dot" aria-hidden="true"></span>Synchronised from GitHub ${esc(rel(L.at||0))}${L.sync&&L.sync.run?` · ${dopRun(L.sync.run,'the look')}`:''}${stale?' · <b>stale</b>: no look for over six hours, so the trains below may have moved':''}${L.sync&&L.sync.bf===false?` · reading the history (${L.sync.backlog||0} runs to go)`:''}
    ${DOP.st&&DOP.st.controls?` <button type="button" class="linkish" data-act="dop-sync"${DOP.busy?' disabled':''}>Sync now</button>`:''}</p>`;
  const nav=`<nav class="dop-nav" aria-label="Sections">${[['now','Now'],['train','Live train'],['queue','Boarding'],['history','History'],['figures','Figures'],['feed','Activity'],['controls','Controls']].map(([k,l])=>`<a href="#dop-${k}" data-act="dop-jump" data-k="${k}">${l}</a>`).join('')}</nav>`;
  return admShell('admin-deploy',`${head}${sync}${nav}${DOP.err?`<p class="err" role="alert">${esc(DOP.err)}</p>`:''}${DOP.msg?`<p class="dop-msg" role="status">${esc(DOP.msg)}</p>`:''}
    ${reading?`<div class="shl-empty" id="dop-now"><span><b>Reading the deploy history</b><span class="hint">The watcher is still reading GitHub’s records of the earlier Deploy runs (${+L.sync.backlog||0} to go, about forty a look). What is live, what waits and whether all is well show once it has caught up; the history below grows meanwhile.</span></span></div>`:`${dopFour(L,now)}${dopIncident(L)}`}${dopKpis(L,now)}${dopTrainSec(L,now)}${reading?'':dopQueue(L,now)}${dopHistory()}${dopFigures()}${dopFeed(L)}${dopControls()}${dopHow()}`);
}

/* the four questions, answered first */
function dopFour(L,now){
  const lv=L.live,v=L.ver,A=L.active,b=(L.board&&L.board.prs)||[],waiting=b.filter(p=>p.st!=='deploying'),h=L.health||{st:'ok',x:''};
  const vline=!v?'not checked yet':v.ok?'<span class="dop-ok">✓ verified on the live site</span>':`<span class="dop-bad">the live site serves ${esc(String(v.c||'another build').slice(0,7))}</span>`;
  const tile=(k,q,big,line)=>`<div class="dop-q dop-q-${k}"><span class="dop-qk">${q}</span><b class="dop-qv">${big}</b><span class="dop-ql">${line}</span></div>`;
  return `<div class="dop-four" id="dop-now">
    ${tile('live','What is live?',lv?esc(lv.e||'–'):'Nothing recorded',lv?`${dopSha(lv.h)} · arrived ${esc(rel(lv.a))} · ${vline}`:'No train has arrived since the records began.')}
    ${tile('going','What is deploying?',A?esc(A.e||'Deploy #'+A.run):L.deciding?'Deciding':'Nothing',A?`${esc((DOP_STAGES.find(s=>s[0]===A.stage)||['',A.stage])[1])}${A.stepName?': '+esc(A.stepName):''} · ${dopRun(A.url,'watch the run')}`:L.deciding?`Deploy run #${+L.deciding.run} is checking whether the train leaves. ${dopRun(L.deciding.url)}`:L.next?`Next departure ${esc(dopHM(L.next))}, in <span data-dop-left>${esc(fmtDur(L.next-now))}</span>`:'The train is off: every merge deploys.')}
    ${tile('wait','What is waiting?',`${waiting.length} merged`,`${waiting.length?`on ${dopE(L.board.e)} for the ${esc(dopHM(L.next))} departure`:'everything merged is live'} · ${(L.open||[]).length} open ${(L.open||[]).length===1?'pull request':'pull requests'} on the way`)}
    ${tile('health','Is everything healthy?',dopChip(h.st,DOP_H),esc(h.x||''))}</div>`;
}
/* a failed, partial or mismatched train: what happened, what it touched, what is live, what to do */
function dopIncident(L){
  const I=L.inc;if(!I)return '';
  if(I.kind==='late')return `<div class="dop-inc warn" role="alert"><h2 class="h3">The ${esc(dopHM(I.at))} train has not left</h2><p>${+I.n} merged pull ${I.n===1?'request is':'requests are'} waiting, and no Deploy run departed since the slot’s time. The bell (the trainBell function) may not have rung: check its logs in the Firebase console, or depart now below.</p></div>`;
  if(I.kind==='mismatch')return `<div class="dop-inc bad" role="alert"><h2 class="h3">Version mismatch</h2><p>${esc(I.e)} deployed ${dopSha(I.h)}, but edictumgame.com’s /version.json names ${dopSha(I.c)} (since ${esc(dopDT(I.at))}). A newer or older Hosting release may have gone out by hand, or a Hosting cache has not caught up.</p>${I.lkg?`<p>Last known good release: ${dopE(I.lkg.e)} ${dopSha(I.lkg.h)}.</p>`:''}</div>`;
  const mod={yes:'Yes: part of production was changed.',maybe:'Possibly: a deploy step began and failed part-way.',no:'No: it stopped before deploying anything.'}[I.modified]||'Not known.';
  const parts=DOP_PARTS.map(([k,l])=>{const p=(I.parts||{})[k]||{st:'waiting'};return `<li>${esc(l)}: <b>${{ok:'deployed',failed:'failed',running:'was deploying',skipped:'not reached',waiting:'not reached'}[p.st]||p.st}</b>${p.b&&p.a?` <span class="hint">${dopDur(p.b-p.a)}</span>`:''}</li>`;}).join('');
  return `<div class="dop-inc ${I.modified==='no'?'warn':'bad'}" role="alert"><p class="eyebrow">${{build:'Failed build',check:'Failed pre-flight check',partial:'Failed production deployment',cancelled:'Cancelled deployment'}[I.kind]||'Failed deployment'}</p>
    <h2 class="h3">${dopE(I.e)} ${I.kind==='partial'?'stopped half-way':I.kind==='cancelled'?'was cancelled':'failed'}${I.stage?` at ${esc((DOP_STAGES.find(s=>s[0]===I.stage)||['',I.stage])[1])}`:''} · ${esc(dopDT(I.at))}</h2>
    ${I.err&&I.err.length?`<pre class="dop-err">${I.err.map(esc).join('\n')}</pre>`:'<p class="hint">GitHub’s log gave no error line; open the run for the full log.</p>'}
    <div class="dop-inc-g"><div><h3 class="lbl-h">Production changed?</h3><p>${mod}</p><ul class="dop-plain">${parts}</ul></div>
      <div><h3 class="lbl-h">What is live now</h3><p>${I.prod?`${dopE(I.prod.e)} ${dopSha(I.prod.h)}`:'–'}${I.lkg&&(!I.prod||I.lkg.e!==I.prod.e)?`<br>Last known good: ${dopE(I.lkg.e)} ${dopSha(I.lkg.h)}`:''}</p>
        <h3 class="lbl-h">On the train</h3><p>${(I.p||[]).map(dopPrA).join(' ')||'–'}</p><p>${dopScope(I.c)}</p></div>
      <div><h3 class="lbl-h">What to do</h3><ul class="dop-plain">${(I.hints||[]).map(x=>`<li>${esc(x)}</li>`).join('')}
        <li>${I.modified==='yes'||I.modified==='maybe'?'The functions or rules may now be ahead of the site: departing again finishes the deploy (the train goes at once after a half-done one).':'Nothing of production changed: the next departure tries again with these pull requests.'}</li>
        <li>To leave a change out: revert its pull request on GitHub (its page › Revert), merge the revert, then depart.</li></ul>
        <p>${dopRun(I.url,'Open the failed run')}</p></div></div></div>`;
}
/* the overview's figures over a period */
function dopKpis(L,now){
  const P=DOP.stats&&DOP.stats.periods&&DOP.stats.periods[DOP.per],b=(L.board&&L.board.prs)||[],h=L.health||{};
  const short=P&&P.covered<P.days?` <span class="hint">(records cover ${Math.round(P.covered)} of ${P.days} days)</span>`:'';
  const k=(kick,v,l,tone)=>`<div class="dop-k${tone?' dop-'+tone:''}"><span class="dop-kk">${kick}</span><b class="dop-kv">${v}</b><span class="dop-kl">${l}</span></div>`;
  const per=`<div class="dop-per" role="group" aria-label="Period">${DOP_PER.map(([p,l])=>`<button type="button" class="btn small${DOP.per===p?'':' ghost'}" data-act="dop-per" data-p="${p}" aria-pressed="${DOP.per===p}">${l}</button>`).join('')}</div>`;
  return dopSec('kpis','Overview',`${per}<div class="dop-ks">
    ${k('System status',dopChip(h.st||'ok',DOP_H),esc(h.x||''))}
    ${k('Active train',L.active?esc(L.active.e||'#'+L.active.run):'None',L.active?esc((DOP_STAGES.find(s=>s[0]===L.active.stage)||['',''])[1]):'no train on the line')}
    ${k('Awaiting deployment',String(b.filter(p=>p.st!=='deploying').length),'merged pull requests not live yet')}
    ${k('PRs deployed',P?stN(P.prs):'–',DOP_PER.find(x=>x[0]===DOP.per)[1].toLowerCase()+short)}
    ${k('Deployments completed',P?stN(P.ok):'–',P?`of ${stN(P.trains)} departed`:'')}
    ${k('Success rate',P?dopPc(P.rate):'–',P&&P.trains?`${stN(P.bad)} failed, partial or cancelled`:'no trains in this period',P&&P.rate!=null&&P.rate<.9?'bad':'')}
    ${k('Average duration',P&&P.dur!=null?dopDur(P.dur*1e3):'–','departure to arrival')}
    ${k('Average PR wait',P&&P.wait!=null?dopDur(P.wait*1e3):'–','merge to live')}
    ${k('Last successful deploy',L.live?esc(rel(L.live.a)):'–',L.live?esc(dopDT(L.live.a))+' · '+esc(L.live.e):'')}
    ${k('Production commit',L.ver&&L.ver.c?dopSha(L.ver.c):L.live?dopSha(L.live.h):'–',L.ver?`build ${esc(String(L.ver.b||'').slice(0,10))} · checked ${esc(rel(L.ver.at))}`:'as the last train deployed it')}
    ${k('Last known good',L.lkg?esc(L.lkg.e):'–',L.lkg?dopSha(L.lkg.h)+' · '+esc(dopDT(L.lkg.a)):'no verified release yet')}</div>`);
}

/* ── the train on the line, or the last one ── */
function dopStations(x,now){
  const st=x.stages||{},pa=x.parts||{},done=!!x.s&&x.s!=='running',fi=x.fail?DOP_STAGES.findIndex(s=>s[0]===x.fail.stage):-1;
  return DOP_STAGES.map(([k,l],i)=>{
    let cls='todo',t='';
    if(k==='board'){cls=x.d?'done':'now';t=x.first?`from ${dopHM(x.first)}`:'';}
    else if(k==='deploy'){const P=DOP_PARTS.map(p=>pa[p[0]]||{st:'waiting'});cls=P.some(p=>p.st==='failed')?'fail':P.every(p=>p.st==='ok')?'done':P.some(p=>p.st==='running'||p.st==='ok')?'now':'todo';
      const a=Math.min(...P.map(p=>p.a||Infinity)),b=Math.max(...P.map(p=>p.b||0));t=cls==='done'&&b&&isFinite(a)?dopDur(b-a):'';}
    /* the watcher's look at the live site: due for half an hour after arrival, then not checked (the early history) */
    else if(k==='verify'){if(x.ver){cls=x.ver.ok?'done':'fail';t=dopHM(x.ver.at);}else if(x.s==='arrived'){cls=now-(x.a||0)<30*60e3?'now':'skip';t=cls==='skip'?'not checked':'';}}
    else if(k==='arrive'){cls=x.s==='arrived'?'done':'todo';t=x.a?dopHM(x.a):'';}
    else{const s=st[k];cls=s&&s.b?'done':s&&s.a?'now':'todo';t=s&&s.b?dopDur(s.b-s.a):'';}
    /* a train that ended: what it passed is done, where it stopped failed, the rest not reached */
    if(done&&fi>=0){if(i===fi)cls='fail';else if(i<fi&&cls!=='fail')cls='done';else if(i>fi)cls='skip';}
    else if(done&&cls==='todo')cls=x.s==='arrived'?'done':'skip';
    if(!done&&x.cur===k&&cls==='todo')cls='now';
    return `<li class="dop-stn ${cls}"${cls==='now'?' aria-current="step"':''}><span class="dop-dot" aria-hidden="true"></span><b>${l}</b><span class="hint">${esc(t)||({done:'done',now:'now',fail:'stopped',skip:'not reached',todo:''}[cls])}</span></li>`;}).join('');
}
function dopParts(pa){return `<ul class="dop-parts">${DOP_PARTS.map(([k,l])=>{const p=(pa||{})[k]||{st:'waiting'};return `<li class="dop-part ${p.st}"><span>${esc(l)}</span><b>${{ok:'Deployed',failed:'Failed',running:'Deploying…',skipped:'Not reached',waiting:'Waiting'}[p.st]||esc(p.st)}</b><span class="hint">${p.a&&p.b?dopDur(p.b-p.a):p.a?'since '+dopHM(p.a):''}</span></li>`;}).join('')}</ul>`;}
function dopTrainSec(L,now){
  const A=L.active,rows=dopRows();
  if(A){
    const el=now-(A.d||now),eta=A.eta,frac=eta?Math.min(.98,el/eta):null;
    const first=Math.min(...((L.board&&L.board.prs)||[]).filter(p=>p.st==='deploying').map(p=>p.m||Infinity));
    return dopSec('train','Live train',`<div class="dop-train run"><div class="dop-th">${dopE(A.e)} ${dopChip('running')} <span class="hint">${esc(DOP_KIND[A.k]||A.k||'')}</span></div>
      <ol class="dop-track" aria-label="Stages">${dopStations({...A,s:'running',cur:A.stage,first:isFinite(first)?first:0},now)}</ol>
      ${frac!=null?`<div class="dop-prog" role="img" aria-label="About ${Math.round(frac*100)}% of a typical deploy"><i style="width:${(frac*100).toFixed(1)}%"></i></div>`:''}
      <dl class="dop-dl"><dt>Departed</dt><dd>${esc(dopDT(A.d))} · <span data-dop-el="${+A.d}">${esc(dopDur(el))}</span> ago</dd>
        <dt>Expected arrival</dt><dd>${eta?`about ${esc(dopHM(A.d+eta))} <span class="hint">(a typical train takes ${esc(dopDur(eta))}, the median of the last ten)</span>`:'<span class="hint">not enough trains yet to say (three are needed)</span>'}</dd>
        <dt>Now</dt><dd>${esc((DOP_STAGES.find(s=>s[0]===A.stage)||['',A.stage])[1])}${A.stepName?': '+esc(A.stepName):''}</dd>
        <dt>Commit</dt><dd>${dopSha(A.h)}</dd><dt>Pull requests</dt><dd>${(A.p||[]).map(dopPrA).join(' ')||'–'}</dd>
        <dt>Scope</dt><dd>Full deployment: every part goes out together. Changed: ${dopScope(A.c)}</dd>
        <dt>Workflow</dt><dd>Deploy, run #${+A.run} ${dopRun(A.url)}</dd></dl>${dopParts(A.parts)}</div>`);
  }
  const last=rows.find(r=>r.s!=='running');
  if(!last)return dopSec('train','Live train','<p class="hint">No train has run since the records began.</p>');
  const m=DOP.det[last.i];if(!m&&!DOP.det['?'+last.i])dopDet(last.i);
  return dopSec('train','Live train',`<div class="dop-train"><p class="dop-idle">No train on the line.${L.next?` The next departs at <b>${esc(dopHM(L.next))}</b>, in <span data-dop-left>${esc(fmtDur(L.next-now))}</span>.`:''}</p>
    <div class="dop-th">Last: ${dopE(last.e)} ${dopChip(last.s)} <span class="hint">${esc(dopDT(last.d))} · ${esc(dopDur(last.u))}</span> <button type="button" class="linkish" data-act="dop-open" data-i="${esc(last.i)}">Details</button></div>
    <ol class="dop-track" aria-label="Stages">${dopStations(m?{...m,first:Math.min(...(m.prs||[]).map(p=>p.m||Infinity).filter(isFinite))}:{s:last.s,d:last.d,a:last.a,fail:last.f?{stage:last.f}:null},now)}</ol>${m?dopParts(m.parts):''}</div>`);
}

/* ── the boarding queue ── */
function dopQueue(L,now){
  const B=(L.board&&L.board.prs)||[],O=L.open||[];
  const wait=p=>p.m?dopDur(now-p.m):'–';
  const merged=B.length?`<div class="tbl-wrap"><table class="tbl dop-tbl"><thead><tr><th>PR</th><th>Title</th><th>Author</th><th>State</th><th>Merged</th><th>Waiting</th><th>Expected scope</th></tr></thead><tbody>
    ${B.map(p=>`<tr><td>${dopPrA(p.n)}</td><td>${esc(p.ti)}${(p.lb||[]).map(l=>` <span class="chip">${esc(l)}</span>`).join('')}</td><td>${esc(p.by||'–')}</td><td>${dopChip(p.st)}${p.e?` ${esc(p.e)}`:L.board.e?` ${esc(L.board.e)}`:''}</td><td>${esc(dopDT(p.m))}</td><td>${wait(p)}</td><td>${dopScope(p.c)}</td></tr>`).join('')}</tbody></table></div>`
    :'<p class="dop-none"><span class="dop-ok">✓</span> Everything merged is live.</p>';
  const ci=c=>!c?'–':c.st==='success'?`<span class="dop-ok">✓ ${+c.ok} passed</span>`:c.st==='failure'?`<span class="dop-bad">✗ ${+c.bad} failed</span>`:c.st==='pending'?`${+c.run} running`:'none yet';
  const open=O.length?`<div class="tbl-wrap"><table class="tbl dop-tbl"><thead><tr><th>PR</th><th>Title</th><th>Author</th><th>State</th><th>Checks</th><th>Merge</th><th>Opened</th><th>Expected scope</th></tr></thead><tbody>
    ${O.map(p=>`<tr><td>${dopPrA(p.n)}</td><td>${esc(p.ti)}${p.draft?' <span class="chip">Draft</span>':''}${p.auto?' <span class="chip">Auto-merge</span>':''}</td><td>${esc(p.by||'–')}</td><td>${dopChip(p.st)}${p.why?` <span class="hint">${esc(p.why)}</span>`:''}</td><td>${ci(p.ci)}</td><td>${esc({clean:'clean',dirty:'conflicts',blocked:'blocked',behind:'behind main',unstable:'unstable',unknown:'not known',draft:'draft'}[p.mg]||p.mg||'–')}</td><td>${esc(rel(p.o))}</td><td>${dopScope(p.c)}</td></tr>`).join('')}</tbody></table></div>`
    :'<p class="hint">No open pull requests into main.</p>';
  const left=L.next?`Next departure <b>${esc(dopHM(L.next))}</b> (${esc(new Date(L.next).toISOString().slice(11,16))} UTC), in <b data-dop-left>${esc(fmtDur(L.next-now))}</b>. Slots: ${(L.slots||[]).map(h=>String(h).padStart(2,'0')+':00').join(', ')} UTC.`:'The train is off (DEPLOY_SLOTS = off): every merge deploys at once.';
  return dopSec('queue',`Boarding: ${L.board&&L.board.e?esc(L.board.e):'the next train'}`,`<p class="dop-left">${left}${L.wf&&L.wf!=='active'?' <b class="dop-bad">Departures are suspended.</b>':''}</p>
    <h3 class="lbl-h">Merged, waiting for the train</h3>${merged}
    <h3 class="lbl-h">On the way: open pull requests into main</h3>${open}
    <details class="dop-how"><summary>What the states mean</summary><ul class="dop-plain"><li><b>Awaiting checks</b>: the checks on its newest commit are still running (or have not started).</li><li><b>Blocked</b>: a draft, a conflict with main, or a failed check.</li><li><b>Ready to board</b>: every check passed and it merges cleanly; it boards when merged (with auto-merge on, by itself).</li><li><b>Assigned to train</b>: merged into main, so it rides the next departure (in this train every merged pull request is queued and assigned at once).</li><li><b>Deploying</b>: on the train under way. <b>Failed</b>: its train failed; it stays aboard for the next.</li></ul></details>`);
}

/* ── the history ── */
const DOP_F=[['','All'],['arrived','Arrived'],['failed','Failed'],['partial','Partial'],['cancelled','Cancelled'],['rb','Rolled back'],['running','Running']];
function dopHistory(){
  const R=dopRows();if(!DOP.idx)return dopSec('history','Deployment history',admSkel(6));
  const q=DOP.q.trim().toLowerCase(),f=DOP.f;
  const hit=r=>(!f||(f==='rb'?!!r.rb:r.s===f))&&(!q||[r.e,r.h,(r.p||[]).map(n=>'#'+n).join(' '),(r.pt||[]).join(' '),DOP_KIND[r.k]||''].join(' ').toLowerCase().includes(q.replace(/^edr-?/,'edr-')));
  const L=R.filter(hit),shown=L.slice(0,DOP.shown);
  const opts=R.slice(0,200).map(r=>`<option value="${esc(r.i)}">${esc(r.e)} · ${esc(dopDT(r.d))} · ${esc((DOP_ST[r.s]||[r.s])[0])}</option>`).join('');
  const row=r=>{const open=!!DOP.open[r.i];return `<tr class="${open?'open':''}"><td>${dopE(r.e)}${r.x?'<br><span class="hint">before the train</span>':''}</td><td>${dopChip(r.s)}${r.rb?` <span class="chip">Rolled back by ${esc(r.rb)}</span>`:''}${r.v===false?' <span class="chip">Mismatch</span>':''}</td>
    <td class="dop-nw">${esc(dopDT(r.d))}</td><td class="dop-nw">${esc(dopDur(r.u))}</td><td>${(r.p||[]).slice(0,4).map(dopPrA).join(' ')}${(r.p||[]).length>4?` +${r.p.length-4}`:''}</td><td class="dop-nw">${dopSha(r.h)}</td><td>${dopScope(r.c)}</td><td class="dop-nw"><span class="hint" title="${esc(DOP_KIND[r.k]||'')}">${esc(DOP_KS[r.k]||r.k||'')}</span></td>
    <td><button type="button" class="btn ghost small" data-act="dop-open" data-i="${esc(r.i)}" aria-expanded="${open}">${open?'Hide':'Details'}</button></td></tr>${open?`<tr class="dop-detrow"><td colspan="9">${dopDetail(r)}</td></tr>`:''}`;};
  return dopSec('history','Deployment history',`<div class="dop-filters"><label class="sr" for="dop-q">Search the history</label><input class="input" id="dop-q" type="search" placeholder="EDR number, PR, commit or title" value="${esc(DOP.q)}" autocomplete="off">
    <div class="dop-fchips" role="group" aria-label="Show">${DOP_F.map(([k,l])=>`<button type="button" class="btn small${DOP.f===k?'':' ghost'}" data-act="dop-f" data-f="${k}" aria-pressed="${DOP.f===k}">${l}</button>`).join('')}</div></div>
    <p class="hint">${stN(L.length)} of ${stN(R.length)} trains${R.length?`, back to ${esc(dopDT(R[R.length-1].d))}`:''}.</p>
    ${shown.length?`<div class="tbl-wrap"><table class="tbl dop-tbl dop-hist"><thead><tr><th>Train</th><th>Status</th><th>Departed</th><th>Took</th><th>Pull requests</th><th>Commit</th><th>Changed</th><th>Why</th><th><span class="sr">Details</span></th></tr></thead><tbody>${shown.map(row).join('')}</tbody></table></div>`:'<p class="hint">No train matches.</p>'}
    ${L.length>shown.length?`<button type="button" class="btn ghost small" data-act="dop-more">Show 25 more</button>`:''}
    <details class="dop-cmp-box"${DOP.cmpA&&DOP.cmpB?' open':''}><summary>Compare two releases</summary><div class="row"><label>From <select class="input" data-dop-cmp="a"><option value="">choose…</option>${opts}</select></label><label>to <select class="input" data-dop-cmp="b"><option value="">choose…</option>${opts}</select></label></div>${dopCompare(R)}</details>`,
    'Every train since the records began: each Deploy run that left, with what it carried and how it ended. Open one for its timeline and release manifest.');
}
function dopCompare(R){
  const a=R.find(r=>r.i===DOP.cmpA),b=R.find(r=>r.i===DOP.cmpB);if(!a||!b)return '';
  const [x,y]=a.n<b.n?[a,b]:[b,a],mid=R.filter(r=>r.n>x.n&&r.n<=y.n).sort((p,q)=>p.n-q.n),arr=mid.filter(r=>r.s==='arrived');
  const prs=[...new Map(mid.flatMap(r=>(r.p||[]).map((n,i)=>[n,(r.pt||[])[i]||''])))].sort((p,q)=>p[0]-q[0]),bits=mid.reduce((c,r)=>c|(r.c||0),0);
  return `<div class="dop-cmp-out"><p>From ${dopE(x.e)} ${dopSha(x.h)} to ${dopE(y.e)} ${dopSha(y.h)}: ${mid.length} ${mid.length===1?'train':'trains'} (${arr.length} arrived), ${prs.length} pull ${prs.length===1?'request':'requests'}. <a href="${DOP_GH}/compare/${esc(x.h)}...${esc(y.h)}" target="_blank" rel="noopener noreferrer">The commits on GitHub ↗</a></p>
    <p>Components changed: ${dopScope(bits)}</p><ul class="dop-plain dop-cols">${prs.map(([n,t])=>`<li>${dopPrA(n)} ${esc(t)}</li>`).join('')}</ul></div>`;
}
/* a train's release manifest, read when its row is opened */
function dopDet(i){
  if(DOP.det['?'+i]||!S.db)return;DOP.det['?'+i]=1;
  Promise.resolve().then(()=>S.db.doc('deployOps/history/trains/'+i).get()).then(s=>{DOP.det[i]=s&&s.exists?s.data():{gone:1};},()=>{DOP.det[i]={err:1};}).finally(()=>{if(S.view==='admin-deploy')render();});
}
function dopDetail(r){
  const m=DOP.det[r.i];if(!m){dopDet(r.i);return admSkel(4);}
  if(m.err||m.gone)return `<p class="hint">${m.gone?'This train’s manifest is no longer kept (older than a year).':'The manifest could not be read.'}</p>`;
  const tl=[[m.q,'Deploy run asked for'+(m.by?` by ${m.by}`:'')],[m.d,`Departed: ${DOP_KIND[m.k]||m.k}`]];
  for(const [k,l] of DOP_STAGES){const s=(m.stages||{})[k];if(s&&s.b&&k!=='deploy')tl.push([s.b,`${l} done in ${dopDur(s.b-s.a)}`]);}
  for(const [k,l] of DOP_PARTS){const p=(m.parts||{})[k];if(p&&p.a&&p.st!=='skipped'){tl.push([p.a,`${l}: started`]);if(p.b)tl.push([p.b,`${l}: ${p.st==='ok'?'deployed':'failed'} after ${dopDur(p.b-p.a)}`]);}}
  if(m.a)tl.push([m.a,'Arrived: the site is live']);
  if(m.ver)tl.push([m.ver.at,m.ver.ok?'Verified: the live site serves this commit':`Mismatch: the live site serves ${String(m.ver.c||'').slice(0,7)}`]);
  if(m.vr)tl.push([m.vr.at,m.vr.ok?'Verified: the Firestore rules in production are this commit’s':'The Firestore rules in production differ from this commit’s']);
  if(m.z&&m.s!=='arrived')tl.push([m.z,`Ended: ${(DOP_ST[m.s]||[m.s])[0]}${m.fail?` at ${(DOP_STAGES.find(s=>s[0]===m.fail.stage)||['',m.fail.stage])[1]}`:''}`]);
  for(const a of (m.att||[]).slice(0,-1))tl.push([a.z||a.q,`Attempt ${a.a}: ${(DOP_ST[a.s]||[a.s])[0]}`]);
  tl.sort((x,y)=>x[0]-y[0]);
  const R=dopRows(),rec=m.s!=='arrived'?R.filter(x=>x.n>m.n&&x.s==='arrived').sort((x,y)=>x.n-y.n)[0]:null;
  const steps=(m.steps||[]).filter(s=>['settings','newest','train','reach'].includes(s.k)).map(s=>`${esc({settings:'Settings',newest:'Newest commit',train:'Train check',reach:'Forbidden Reach database'}[s.k])}: ${esc(s.c||'–')}`).join(' · ');
  const fbOk=DOP.st&&DOP.st.server&&m.fb?(DOP.st.server===m.fb?'<span class="dop-ok">✓ the functions in production are this build</span>':'<span class="hint">the functions in production are another build</span>'):'';
  return `<div class="dop-det"><div class="dop-det-g">
    <div><h3 class="lbl-h">Timeline</h3><ol class="dop-tl">${tl.filter(x=>x[0]).map(([t,x])=>`<li><time>${esc(dopDT(t))}</time> ${esc(x)}</li>`).join('')}</ol>
      ${m.fail?`<h3 class="lbl-h">What went wrong</h3>${m.fail.err&&m.fail.err.length?`<pre class="dop-err">${m.fail.err.map(esc).join('\n')}</pre>`:'<p class="hint">No error line in the log.</p>'}${(m.fail.hints||[]).map(h=>`<p class="hint">${esc(h)}</p>`).join('')}`:''}
      ${rec?`<p>Recovered by ${dopE(rec.e)} at ${esc(dopDT(rec.a))}, ${esc(dopDur(rec.a-(m.z||m.d)))} later.</p>`:''}${m.rb?`<p>Rolled back: ${dopE(m.rb)} carried a revert of one of its pull requests.</p>`:''}</div>
    <div><h3 class="lbl-h">Release manifest</h3><dl class="dop-dl">
      <dt>Release</dt><dd>${dopE(m.e)} · ${dopChip(m.s)}${m.era==='pre'?' <span class="hint">before the release train</span>':''}</dd>
      <dt>Source commit</dt><dd>${dopSha(m.h)}</dd><dt>Previous production</dt><dd>${m.b?`${dopSha(m.b)} ${m.be?esc(m.be):''}`:'–'}</dd>
      <dt>Workflow runs</dt><dd>${(m.att||[]).map(a=>dopRun(a.url,`#${+m.rn} attempt ${+a.a}`)).join(' · ')||dopRun(m.url)}</dd>
      <dt>Checks</dt><dd>${steps||'–'}</dd><dt>Production changed</dt><dd>${esc({yes:'yes',maybe:'possibly (a step failed part-way)',no:'no'}[m.m]||'–')}</dd>
      <dt>Builds</dt><dd>${m.ver&&m.ver.b?`site <code>${esc(m.ver.b)}</code>`:'site –'}${m.fb?` · functions <code>${esc(m.fb)}</code> ${fbOk}`:''}${m.vr&&m.vr.name?` · rules <code>${esc(String(m.vr.name).split('/').pop())}</code>`:''}</dd>
      <dt>Components</dt><dd>${dopScope(m.c)}${m.ct?' <span class="hint">(over 300 files: the list may be short)</span>':''}</dd>
      <dt>Bug desk</dt><dd>${esc(m.desk||'–')}</dd></dl>${dopParts(m.parts)}
      <h3 class="lbl-h">Pull requests</h3><ul class="dop-plain">${(m.prs||[]).map(p=>`<li>${dopPrA(p.n)} ${esc(p.ti)} <span class="hint">${esc(p.by||'')}${p.m?` · merged ${esc(dopDT(p.m))}`:''}${p.m&&m.a?` · waited ${esc(dopDur(m.a-p.m))}`:''}</span></li>`).join('')||'<li class="hint">None recorded.</li>'}</ul>
      ${m.b?`<p><a href="${DOP_GH}/compare/${esc(m.b)}...${esc(m.h)}" target="_blank" rel="noopener noreferrer">What changed on GitHub ↗</a></p>`:''}</div></div></div>`;
}

/* ── the figures ── */
function dopFigures(){
  const S_=DOP.stats;if(!S_)return dopSec('figures','Health and analytics',admSkel(5));
  const P=S_.periods&&S_.periods[DOP.per],n=Math.max(7,(P&&P.days)||7),D=(S_.days||[]).slice(-n),lbl=x=>stDay(x.d);
  const col=(t,h,f,u)=>stCols(t,h,D.map(x=>[lbl(x),f(x)]),u);
  const stg=['Building','Pre-flight check','Cloud Functions','Rules and indexes','Hosting'],avg=stg.map((_,i)=>{const v=D.map(x=>(x.st||[])[i]).filter(x=>x>0);return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):null;}),mx=Math.max(1,...avg.filter(x=>x));
  const Dm=P&&P.dora||{},dora=[['Deployment frequency',Dm.freq!=null?`${Dm.freq} a day`:'–','Arrived trains a day, over the days the records cover in the period.'],
    ['Change lead time',Dm.lead!=null?dopDur(Dm.lead*1e3):'–','The median time from a pull request being opened to its train arriving.'],
    ['Change failure rate',dopPc(Dm.cfr),'Of the trains that arrived, the share followed within 24 hours by a train carrying a revert or one that left by the Hotfix label: a change that needed fixing at once.'],
    ['Failed deployment recovery time',Dm.recovery!=null?dopDur(Dm.recovery*1e3):'–','The median time from a failed, partial or cancelled train ending to the next train arriving.'],
    ['Deployment rework rate',dopPc(Dm.rework),'Of the trains that arrived, the share that left outside the timetable: by [deploy now], the Hotfix label, Run workflow or a re-run. GitHub does not say which of those answered a fault in production, so this is the most it can be.']];
  return dopSec('figures','Health and analytics',`${P?`<p class="hint">${esc(DOP_PER.find(x=>x[0]===DOP.per)[1])}: ${stN(P.trains)} trains, ${stN(P.ok)} arrived, ${stN(P.failed)} failed, ${stN(P.partial)} partial, ${stN(P.cancelled)} cancelled, ${stN(P.rolled)} rolled back.${P.covered<P.days?` The records cover ${Math.round(P.covered)} of the ${P.days} days; nothing is counted for days before them.`:''}</p>`:''}
    <div class="adst-grid">${col('Deployments per day','Trains that departed each day (UTC).',x=>x.n,'trains')}
      ${col('Success rate','The share of each day’s trains that arrived; a day without trains has none.',x=>x.n?Math.round(x.ok/x.n*100):null,'per cent')}
      ${col('Average duration','Departure to arrival, in minutes, for the trains that arrived.',x=>x.dur!=null?Math.round(x.dur/6)/10:null,'minutes')}
      ${col('Average queue wait','From merge to live, in hours, for the pull requests that went live that day.',x=>x.wait!=null?Math.round(x.wait/360)/10:null,'hours')}
      ${col('Pull requests per train','For the trains that arrived.',x=>x.ok?Math.round(x.prs/x.ok*10)/10:null,'pull requests')}
      ${col('Failures over time','Trains that failed, stopped half-way or were cancelled.',x=>x.bad,'trains')}</div>
    <figure class="adst-fig"><h3>Time in each stage</h3><p class="hint">The average over the trains that arrived in the period shown.</p><div class="adst-rows">${stg.map((l,i)=>`<div class="adst-row"><span class="adst-l">${l}</span><span class="adst-meter" aria-hidden="true"><i style="width:${avg[i]?(avg[i]/mx*100).toFixed(1):0}%"></i></span><span class="adst-v">${avg[i]!=null?dopDur(avg[i]*1e3):'–'}</span></div>`).join('')}</div></figure>
    <h3 class="lbl-h">Software delivery (DORA)</h3><div class="dop-ks">${dora.map(([t,v,h])=>`<div class="dop-k"><span class="dop-kk">${t}</span><b class="dop-kv">${v}</b><span class="dop-kl">${h}</span></div>`).join('')}</div>
    <div class="dop-k dop-wide"><span class="dop-kk">Deploys saved by batching (estimate)</span><b class="dop-kv">${P?stN(P.avoided):'–'}</b><span class="dop-kl">Before the train every merge deployed. Each train since carried its pull requests in one deploy, so the count is the sum over the arrived trains of (pull requests carried − 1). Pull requests that were merged together in one push would not have deployed apart, so the true number may be a little lower.</span></div>`);
}

/* ── the feed ── */
function dopFeed(L){
  const F=L.feed||[];
  return dopSec('feed','Activity',F.length?`<ol class="dop-feed">${F.slice(0,40).map(f=>`<li class="dop-f-${esc(f.k||'x')}"><time>${esc(dopDT(f.t))}</time><span>${esc(f.x)}</span></li>`).join('')}</ol>`:'<p class="hint">Nothing in the last two days.</p>','What the trains and the pull requests did, from the times GitHub recorded (two days, newest first).');
}

/* ── the controls ── */
function dopControls(){
  const st=DOP.st,L=DOP.live||{},last=dopRows().find(r=>r.s!=='running');
  if(!st)return dopSec('controls','Controls','<p class="hint">Checking what this server can do…</p>');
  const gh=`<p class="hint">On GitHub: <a href="${DOP_GH}/actions/workflows/deploy.yml" target="_blank" rel="noopener noreferrer">the Deploy runs ↗</a> · <a href="${DOP_GH}/actions/workflows/deploy-ops.yml" target="_blank" rel="noopener noreferrer">the watcher’s runs ↗</a></p>`;
  if(!st.controls)return dopSec('controls','Controls',`<p>The controls need the release train’s GitHub token on the server (repository variable TRAIN_BELL on, Firebase secret GITHUB_TRAIN_TOKEN). Until then: Actions › Deploy › Run workflow departs at once, and a pull request with <code>[deploy now]</code> or the Hotfix label goes live when merged.</p>${gh}`);
  /* suspended or not: the control log when it is newer than the watcher's last look, else what GitHub said then */
  const lc=((DOP.ctl&&DOP.ctl.log)||[]).filter(x=>x.a==='suspend'||x.a==='resume').pop(),sus=lc&&lc.t>(L.at||0)?lc.a==='suspend':!!(L.wf&&L.wf!=='active');
  const si=DOP.ctl&&DOP.ctl.sus||L.ctl,failed=last&&last.s!=='arrived',busy=!!DOP.busy;
  const ask=(a,title,text,danger)=>DOP.ask!==a?'':`<div class="adm-ask dop-ask" role="group" aria-label="${esc(title)}"><p><b>${title}</b> ${text}</p><label class="admh-lbl" for="dop-why">Reason (kept in the audit log)</label><input class="input" id="dop-why" maxlength="300" value="${esc(DOP.why)}" autocomplete="off"><div class="row"><button type="button" class="btn small${danger?' danger':''}" data-act="dop-go" data-a="${a}"${busy?' disabled':''}>${busy?'Working…':'Confirm'}</button><button type="button" class="btn ghost small" data-act="dop-cancel">Cancel</button></div></div>`;
  return dopSec('controls','Controls',`<div class="dop-ctl">
    <div class="dop-c"><h3 class="lbl-h">${failed?`Retry ${esc(last.e)}`:'Depart now'}</h3><p class="hint">Runs Deploy on main at once (Run workflow): the whole train, main’s newest commit. The same button retries a failed train or sends an emergency fix. Refused while a Deploy run is going.</p><button type="button" class="btn small" data-act="dop-ask" data-a="depart"${busy||sus?' disabled':''}>${failed?'Retry now…':'Depart now…'}</button>${ask('depart',failed?`Retry ${last.e}?`:'Depart now?','Everything merged into main goes live in a few minutes, with the functions and the rules.',false)}</div>
    <div class="dop-c"><h3 class="lbl-h">${sus?'Resume departures':'Suspend departures'}</h3><p class="hint">${sus?`Suspended${si&&si.t?` ${esc(rel(si.t))}${si.name?' by '+esc(si.name):''}${si.why?': '+esc(si.why):''}`:''}. Resuming switches the Deploy workflow on again; the next slot deploys what waited.`:'Switches the Deploy workflow off on GitHub: no merge, bell or schedule deploys until resumed, not even a hotfix. Refused while a deploy is going, so it never stops one half-way.'}</p>
      <button type="button" class="btn small${sus?'':' danger'}" data-act="dop-ask" data-a="${sus?'resume':'suspend'}"${busy?' disabled':''}>${sus?'Resume…':'Suspend…'}</button>${ask(sus?'resume':'suspend',sus?'Resume departures?':'Suspend departures?',sus?'Deploys start again at the next slot.':'Nothing reaches the live game until someone resumes.',!sus)}</div>
    <div class="dop-c"><h3 class="lbl-h">Roll back</h3><p class="hint">Not a button: Hosting’s own rollback would put the site behind the functions and the rules, and the referee refuses saves from an older map. Revert the pull request on GitHub (its page › Revert), merge the revert with <code>[deploy now]</code> in its title, and the train deploys main without it.${L.lkg?` Last known good: ${esc(L.lkg.e)}.`:''}</p>${L.lkg&&L.live&&L.lkg.h!==L.live.h?`<a href="${DOP_GH}/compare/${esc(L.lkg.h)}...${esc(L.live.h)}" target="_blank" rel="noopener noreferrer">Since the last known good ↗</a>`:''}</div>
    <div class="dop-c"><h3 class="lbl-h">Maintenance</h3><p class="hint">A region’s maintenance notice is in <a href="#admin-regions" data-act="adm-tab" data-v="admin-regions">Region control</a>; it is not part of a deploy.</p></div></div>${gh}`);
}
function dopHow(){
  return `<details class="dop-how"><summary>How this page knows</summary><p class="hint">The watcher (Actions › Deployment Operations) runs when a Deploy or Preview run is asked for or ends, reads GitHub’s records of the Deploy runs (each step’s start, end and outcome) and the pull requests, and writes what it found here; while a deploy runs it looks every few seconds. A train is a Deploy run whose release-train check let it leave; held runs are not trains. After Hosting it reads the live site’s /version.json and, when it can, the Firestore rules in production, to verify the release. The functions’ build is checked by this page against the admin console’s own (the same source deploys every function). Figures never count what is not recorded: “–” means not known. docs/deploy-ops.md has the details.</p></details>`;
}

/* ── doing ── */
async function dopAct(a){
  if(DOP.busy)return;DOP.busy=a;DOP.msg='';render();
  try{const r=await adminRequest({op:'deployOps',action:a,confirm:a,why:DOP.why.trim()});DOP.msg=r&&r.msg||'Done.';if(r&&r.ok!==false){DOP.ask='';DOP.why='';}toast(DOP.msg);}
  catch(e){DOP.msg=(e&&e.message)||'The admin service could not be reached.';}
  finally{DOP.busy='';dopRead();render();}
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="dop-"]');if(!el||!S.isOwner)return;const a=el.dataset.act;
  if(a==='dop-jump'){e.preventDefault();const t=document.getElementById('dop-'+el.dataset.k);if(t){t.scrollIntoView({behavior:'smooth',block:'start'});const h=t.querySelector('h2,[tabindex]');if(h)h.focus({preventScroll:true});}return;}
  if(a==='dop-per'){DOP.per=el.dataset.p;render();return;}
  if(a==='dop-f'){DOP.f=el.dataset.f;DOP.shown=25;render();return;}
  if(a==='dop-more'){DOP.shown+=25;render();return;}
  if(a==='dop-open'){const i=el.dataset.i;DOP.open[i]=!DOP.open[i];if(DOP.open[i]&&!dopRows().slice(0,DOP.shown).some(r=>r.i===i)){DOP.f='';DOP.q='';DOP.shown=Math.max(DOP.shown,dopRows().findIndex(r=>r.i===i)+1);}render();
    const row=document.querySelector(`.dop-hist [data-i="${CSS.escape(i)}"]`);if(row&&el.closest('#dop-train'))row.scrollIntoView({block:'center'});return;}
  if(a==='dop-ask'){DOP.ask=el.dataset.a;DOP.msg='';render();const w=document.getElementById('dop-why');if(w)w.focus();return;}
  if(a==='dop-cancel'){DOP.ask='';render();return;}
  if(a==='dop-go'){dopAct(el.dataset.a);return;}
  if(a==='dop-sync'){dopAct('sync');return;}
});
document.addEventListener('input',e=>{const t=e.target;if(!t||S.view!=='admin-deploy')return;
  if(t.id==='dop-q'){DOP.q=t.value;DOP.shown=25;const at=t.selectionStart;render();const n=document.getElementById('dop-q');if(n){n.focus();try{n.setSelectionRange(at,at);}catch(x){}}}
  if(t.id==='dop-why')DOP.why=t.value;});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.dopCmp){if(t.dataset.dopCmp==='a')DOP.cmpA=t.value;else DOP.cmpB=t.value;render();}});
/* the times that run on while the page stays open, without drawing it again */
setInterval(()=>{
  if(document.hidden||S.view!=='admin-deploy'||!DOP.live)return;const now=Date.now(),L=DOP.live;
  if(L.next)for(const el of document.querySelectorAll('[data-dop-left]'))el.textContent=fmtDur(Math.max(0,L.next-now));
  for(const el of document.querySelectorAll('[data-dop-el]'))el.textContent=dopDur(now-(+el.dataset.dopEl));
  if(L.next&&now>L.next+60e3&&!L.active&&now-DOP.at>60e3)render();
},15000);

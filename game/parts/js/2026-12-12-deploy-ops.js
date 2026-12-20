/*@lazy staff*/
/* ───────── Deployment Operations (12 December 2026) ─────────
   The portal's control room for the release train, under Health: what is live, what is deploying, what waits, and
   whether all is well (docs/deploy-ops.md). Everything on it comes from deployOps/, which the watcher
   (.github/workflows/deploy-ops.yml, scripts/deploy-ops.mjs) writes from GitHub's own records of the Deploy runs and the
   pull requests; the page never asks GitHub itself. Admins, and since 18 December 2026 moderators, who read it: the
   controls, and the watcher's nudge on opening a stale page, are an admin's (dopAdmin).
   Only admins open it, so the page itself (its drawing, its buttons) is a lazy page, game/lazy/deployops.js, fetched the
   first time it is shown (docs/game-source.md › Lazy pages). The game keeps what must work without it: the menu entry
   and icon, and the records: the summary (deployOps/live) is one listener while the page is open (deploy.live); the
   history's rows, the figures and the control log are read once when the page opens and again when a train moves; a
   train's manifest only when its row is opened. The controls go through the admin console (functions/deploy-ops-admin.js),
   which keeps each in the audit log. CSS prefix dop- (2026-12-12-deploy-ops.css). */
const DOP={off:null,live:null,idx:null,stats:null,ctl:null,st:null,err:'',per:'d7',q:'',f:'',open:{},det:{},cmpA:'',cmpB:'',busy:'',msg:'',ask:'',why:'',shown:25,at:0,seenE:'',autoAt:0};
ADM_VIEWS.push('admin-deploy');ADM_BACK['admin-deploy']='Deployment Operations';
ADM_ICONS['admin-deploy']=NAV_SVG('<rect x="5" y="3" width="14" height="12.5" rx="3"/><path d="M5 9.5h14"/><circle cx="8.8" cy="12.6" r=".9" fill="currentColor" stroke="none"/><circle cx="15.2" cy="12.6" r=".9" fill="currentColor" stroke="none"/><path d="m8 15.5-2.5 4M16 15.5l2.5 4M3 19.5h18"/>');

/* ── reading ── */
const dopAdmin=()=>portalRole()==='admin';
function dopStart(){
  if(DOP.off||!S.db||!portalOk('admin-deploy'))return;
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
  if(dopAdmin()&&DOP.st&&DOP.st.controls&&L.at&&now-L.at>10*60e3&&now-DOP.autoAt>5*60e3){DOP.autoAt=now;adminRequest({op:'deployOps',action:'sync',auto:true}).catch(()=>{});}
}
/* a train's release manifest, read when its row is opened */
function dopDet(i){
  if(DOP.det['?'+i]||!S.db)return;DOP.det['?'+i]=1;
  Promise.resolve().then(()=>S.db.doc('deployOps/history/trains/'+i).get()).then(s=>{DOP.det[i]=s&&s.exists?s.data():{gone:1};},()=>{DOP.det[i]={err:1};}).finally(()=>{if(S.view==='admin-deploy')render();});
}
go=(f=>function(v){if(v!=='admin-deploy')dopStop();return f.apply(this,arguments);})(go);
shell=(f=>function(){if(S.view==='admin-deploy'&&portalOk('admin-deploy')){dopStart();const m=lzMod('deployops');
  return m?m.view():admShell('admin-deploy',`<p class="eyebrow">Admin portal · Health</p><h1 class="display">Deployment Operations</h1>${lzWait('deployops','Deployment Operations')}`);}
  return f.apply(this,arguments);})(shell);
/* what the page's file may use (game/lazy/deployops.js) */
LZ_API.deployops=()=>({S,DOP,esc,rel,fmtDur,stN,stDay,stCols,admShell,admSkel,adminRequest,render,toast,dopRead,dopDet,dopAdmin,dopSee:()=>portalOk('admin-deploy')});
/*@lazy-end*/

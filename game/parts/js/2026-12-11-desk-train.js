/*@lazy staff*/
/* ════ Bug desk, part 4: the clocks and the train (docs/bug-desk.md) ════
   The clocks: each priority has a target for the first reply and for the fix (deskConfig/sla, which the admins set in
   the Playbook; the owner's defaults below). The table's Due column and the Overdue view show the nearer one.
   Impact × urgency sets the priority.
   The train: a ticket linked to the pull request that fixes it (Fixed by) is resolved only once GitHub says that pull
   request is merged. It then goes On train, and the player gets a letter giving the time the fix reaches the game: the
   next slot of the release train (00:00, 06:00, 12:00 and 18:00 UTC), or a few minutes for a hotfix or [deploy now].
   After the deploy, scripts/bug-train.mjs makes it Resolved and tells the player; when the deploy failed, the staff see
   Error, not deployed, and the next train tries again. A Resolved ticket closes itself after five days; a player who
   writes after that sends a new report, which names the old one. */
const DKX={sla:null,slaAt:0,slaErr:'',last:null,prBusy:{}};
const DK_REPO='simmeh024/edictumgame';
const DK_SLOTS=[0,6,12,18];
/* hours to the first reply and to the fix, per priority (no priority counts as Normal); w: days a ticket Waiting for
   player stays open */
const DK_SLA_DEF={Urgent:[4,24],High:[24,72],Normal:[72,336],Low:[168,720],w:7};
const DK_IMP=[['one','One player'],['some','Some players'],['many','Many players'],['all','Everyone']];
const DK_URG=[['wait','Can wait'],['soon','Soon'],['now','Now']];
/* impact × urgency → priority: rows the impact, columns Can wait, Soon, Now */
const DK_MATRIX={one:['Low','Low','Normal'],some:['Low','Normal','High'],many:['Normal','High','Urgent'],all:['Normal','High','Urgent']};
const dkMatrix=(imp,urg)=>{const r=DK_MATRIX[imp],i=DK_URG.findIndex(u=>u[0]===urg);return r&&i>=0?r[i]:'';};
const dkPrOf=b=>{const p=Number(b&&b.staff&&b.staff.pr);return Number.isInteger(p)&&p>0?p:0;};
/* the first train after t (ms), as scripts/release-train.mjs nextSlot */
function dkNextSlot(t){const d=new Date(t),day=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()),h=DK_SLOTS.find(x=>day+x*36e5>t);return h!==undefined?day+h*36e5:day+DAY+DK_SLOTS[0]*36e5;}
function dkSla(){const s=DKX.sla||{},o={};for(const p of DK_PRI){const v=s[p];o[p]=Array.isArray(v)&&v.length===2&&v.every(x=>typeof x==='number'&&x>0)?v:DK_SLA_DEF[p];}o.w=Number.isInteger(s.w)&&s.w>=1&&s.w<=60?s.w:DK_SLA_DEF.w;return o;}
const dkSlaOf=b=>{const s=dkSla(),p=dkPri(b);return s[p]||s.Normal;};
/* a ticket's clocks at now → {r, f}: each {due, late} or null. The reply clock runs while nobody on the team has answered,
   or the player wrote since; the fix clock while the ticket is open. Waiting for player and On train stop both. */
function dkClocks(b,now){
  const [r,f]=dkSlaOf(b),out={r:null,f:null};
  if(!dkOpen(b)||b.st==='waiting'||b.st==='train')return out;
  if(!b.ut||b.responseAt>0){const due=(b.responseAt>0?b.responseAt:b.t||0)+r*36e5;out.r={due,late:now>due};}
  const due=(b.t||0)+f*36e5;out.f={due,late:now>due};
  return out;
}
const dkIn=d=>{d=Math.abs(d);return d<36e5?Math.max(1,Math.round(d/60e3))+' min':d<DAY?Math.round(d/36e5)+' h':Math.round(d/DAY)+' d';};
/* the nearer clock: what the table's Due column shows, and sorts by */
function dkDue(b,now){const k=dkClocks(b,now),c=[k.r&&{w:'Reply',...k.r},k.f&&{w:'Fix',...k.f}].filter(Boolean).sort((x,y)=>x.due-y.due);return c[0]||null;}
const dkDueKey=(b,now)=>{const d=dkDue(b,now);return d?d.due:9e15;};
const dkLate=(b,now)=>{const k=dkClocks(b,now);return !!((k.r&&k.r.late)||(k.f&&k.f.late));};
function dkDueHtml(b,now){
  const d=dkDue(b,now);
  if(!d)return b.st==='train'?'<span class="hint">On the train</span>':'<span class="hint">–</span>';
  return `<span class="dk-due${d.late?' late':d.due-now<6*36e5?' soon':''}" title="${esc(adminTime(d.due))}">${d.late?`${d.w} ${dkIn(now-d.due)} late`:`${d.w} in ${dkIn(d.due-now)}`}</span>`;
}
/* the side panel: the clocks, the self-closing, and the targets that apply */
function dkClockProps(b,now){
  const k=dkClocks(b,now),[r,f]=dkSlaOf(b),line=(w,c)=>c?`<li class="${c.late?'late':''}">${w} by ${esc(adminTime(c.due))} · ${c.late?dkIn(now-c.due)+' late':'in '+dkIn(c.due-now)}</li>`:'';
  const auto=b.st==='waiting'&&!b.responseAt?`<li>Closes itself ${esc(adminTime(Math.max(b.ut||0,b.t||0)+dkSla().w*DAY))} unless the player answers</li>`
    :b.st==='fixed'?`<li>Closes itself ${esc(adminTime(Math.max(b.ut||0,b.t||0)+5*DAY))}; after that the player sends a new report</li>`:'';
  const pr=dkPri(b)==='Unspecified'?'Normal (no priority yet)':dkPri(b);
  return `<dt>Clocks</dt><dd><ul class="dk-clocks">${line('First reply',k.r)}${line('Fix',k.f)}${auto}${!k.r&&!k.f&&!auto?'<li class="hint">No clock running</li>':''}</ul><p class="hint">${esc(pr)}: reply within ${dkIn(r*36e5)}, fix within ${dkIn(f*36e5)}.</p></dd>`;
}
function dkSlaLoad(force){
  if(!force&&DKX.slaAt)return;DKX.slaAt=1;
  if(!S.db||typeof S.db.doc!=='function')return;
  Promise.resolve().then(()=>S.db.doc('deskConfig/sla').get()).then(s=>{DKX.sla=s&&s.exists?s.data():null;if(S.view==='admin-bugs')render();},()=>{});
}
/* the newest deploy that went live (deskTrain/last, from the deploy): read at each Resolve, one document */
async function dkTrainLast(){
  try{const s=await S.db.doc('deskTrain/last').get();DKX.last=s&&s.exists?s.data():{};}catch(e){DKX.last={};}
  return DKX.last;
}
/* Resolve with a pull request linked: GitHub (the repository is public) says whether it is merged → {err} | {live, pm}
   (its deploy already went live) | {eta, pm, soon} (it goes On train) */
async function dkTrainCheck(b,now){
  const pr=dkPrOf(b);let j;
  try{const r=await fetch(`https://api.github.com/repos/${DK_REPO}/pulls/${pr}`,{headers:{accept:'application/vnd.github+json'}});
    if(r.status===404)return {err:`There is no pull request #${pr}. Check the number under Fixed by.`};
    if(!r.ok)return {err:`GitHub did not answer (${r.status}), so the ticket stays as it is. Try again in a minute.`};
    j=await r.json();}catch(e){return {err:'GitHub could not be reached, so the ticket stays as it is. Try again in a minute.'};}
  if(!j||!j.merged_at)return {err:`Pull request #${pr} is not merged yet${j&&j.state==='closed'?': it was closed without merging':''}. Resolve the ticket once it is merged: it then goes On train, and the player is told when the fix reaches the game.`};
  const pm=Date.parse(j.merged_at),last=await dkTrainLast();
  /* in the live commit: merged at or before it, or merged by it (GitHub's merge time is often a second after its
     commit's; inCommit in scripts/bug-train.mjs) */
  if(last&&last.ok&&((typeof last.headT==='number'&&pm<=last.headT)||(last.pr>0&&last.pr===pr)))return {live:true,pm};
  const soon=/\[deploy now\]/i.test(String(j.title||''))||(Array.isArray(j.labels)&&j.labels.some(l=>l&&l.name==='hotfix'));
  return {eta:soon?Math.max(now,pm)+15*60e3:dkNextSlot(Math.max(now,pm)),pm,soon};
}
/* the side panel's Fixed by and, On train, when and whether it went */
function dkTrainProps(b){
  const id=esc(b.id),pr=dkPrOf(b),st=b.staff||{};
  const err=b.st==='train'&&st.dep==='err';
  return `<dt><label for="dk-pr-${id}">Fixed by</label></dt><dd><div class="row dk-pr"><span aria-hidden="true">#</span><input class="input dk-pr-in dk-keep" id="dk-pr-${id}" inputmode="numeric" maxlength="7" autocomplete="off" placeholder="pull request" value="${esc(DESK.sel['dk-pr-'+b.id]!=null?DESK.sel['dk-pr-'+b.id]:pr||'')}"><button type="button" class="btn ghost small" data-act="dk-pr-save" data-id="${id}"${DKX.prBusy[b.id]?' disabled':''}>${pr?'Change':'Link'}</button></div>
      ${pr?`<p class="hint"><a href="https://github.com/${DK_REPO}/pull/${pr}" target="_blank" rel="noopener">Pull request #${pr}</a> · Resolve checks it is merged, then the ticket goes On train.</p>`:'<p class="hint">The pull request that fixes it. One whose title names this ticket links itself when it is opened, and puts the ticket On train when it is merged. With one linked, Resolve puts the ticket On train and the player is told when the fix reaches the game.</p>'}</dd>
    ${b.st==='train'?`<dt>On the train</dt><dd>${err?`<p class="dk-dep-err"><b>Error, not deployed.</b> The update ${st.depT?esc(adminTime(st.depT)):''} failed; the next train tries again${st.depRun?` (<a href="${esc(st.depRun)}" target="_blank" rel="noopener">the run</a>)`:''}. Only the staff see this.</p>`:''}<p class="hint">In the game ${b.eta?esc(adminTime(b.eta)):'with the next update'}. It becomes Resolved by itself after that deploy.</p></dd>`:''}`;
}
/* impact × urgency, beside the priority they set */
function dkImpUrg(b){
  const id=esc(b.id),st=b.staff||{},sel=(k,L,v)=>`<select class="input dk-iu" id="dk-${k}-${id}" data-k="${k}" data-id="${id}"><option value="">${k==='imp'?'Impact…':'Urgency…'}</option>${L.map(([x,l])=>`<option value="${x}"${v===x?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
  return `<dt>Impact × urgency</dt><dd><div class="row dk-iu-r">${sel('imp',DK_IMP,st.imp)}<span aria-hidden="true">×</span>${sel('urg',DK_URG,st.urg)}</div><p class="hint">Both chosen set the priority: ${esc(dkMatrix(st.imp,st.urg)||'pick them to see it')}.</p></dd>`;
}
async function dkIuSet(id,k,v){
  const b=(BGA.list||[]).find(x=>x.id===id);if(!b)return;
  const st=Object.assign({},b.staff,{[k]:v}),p=dkMatrix(st.imp,st.urg),d={[k]:v},was=b.staff&&b.staff[k];if(p)d.priority=p;
  /* kept at once, so the other picker, chosen before this one is saved, sees it */
  b.staff=Object.assign({},b.staff,{[k]:v});
  const L=a=>(DK_IMP.concat(DK_URG).find(x=>x[0]===a)||['',''])[1];
  try{const api=await bgApi();const it=await api.staffSave(id,d,p?{k:'e',x:`set impact × urgency: ${L(st.imp)} × ${L(st.urg)}, so the priority is ${p}`}:null);b.staff=Object.assign({},b.staff,d);if(it)dkLogAdd(b,it);
    BGA.act=p?`Priority ${p}, from ${L(st.imp)} × ${L(st.urg)}.`:'';}
  catch(e){b.staff=Object.assign({},b.staff,{[k]:was});BGA.act='That did not work: '+dkErrSay(e)+'.';}
  render();
}
async function dkPrSave(id){
  const b=(BGA.list||[]).find(x=>x.id===id),box=document.getElementById('dk-pr-'+id);if(!b||!box||DKX.prBusy[id])return;
  const raw=String(box.value||'').replace(/^#/,'').trim(),n=raw?Number(raw):0;
  if(raw&&!(Number.isInteger(n)&&n>0&&n<1e6)){BGA.act='Give the pull request’s number, such as 1068.';render();return;}
  DKX.prBusy[id]=true;delete DESK.sel['dk-pr-'+id];
  try{const api=await bgApi();const it=await api.staffSave(id,{pr:n},{k:'e',x:n?'linked pull request #'+n:'took the pull request off'});b.staff=Object.assign({},b.staff,{pr:n});dkLogAdd(b,it);
    BGA.act=n?`Linked to pull request #${n}.`:'The pull request was taken off.';}
  catch(e){BGA.act='That did not work: '+dkErrSay(e)+'.';}
  DKX.prBusy[id]=false;render();
}
/* the Playbook's clocks: everyone on the desk reads them, the admins change them */
function dkSlaCard(){
  const s=dkSla(),ed=!!S.isOwner,cell=(p,i)=>ed?`<input class="input dk-sla-in" id="dk-sla-${p}-${i}" inputmode="numeric" maxlength="4" value="${s[p][i]}" aria-label="${p}: ${i?'fix':'first reply'}, hours">`:`${dkIn(s[p][i]*36e5)}`;
  return `<section class="dk-sla" aria-labelledby="dk-sla-h"><h3 class="dk-h3" id="dk-sla-h">The clocks</h3>
    <p class="hint">How soon the team answers a ticket and fixes it, by priority${ed?', in hours':''}. A ticket with no priority counts as Normal. Waiting for player and On train stop the clocks.</p>
    <table class="adm-table dk-sla-t"><thead><tr><th scope="col">Priority</th><th scope="col">First reply</th><th scope="col">Fix</th></tr></thead><tbody>${DK_PRI.map(p=>`<tr><th scope="row">${p}</th><td>${cell(p,0)}</td><td>${cell(p,1)}</td></tr>`).join('')}</tbody></table>
    <p>${ed?`<label for="dk-sla-w">A ticket Waiting for player closes itself after</label> <input class="input dk-sla-in" id="dk-sla-w" inputmode="numeric" maxlength="2" value="${s.w}"> days without an answer.`:`A ticket Waiting for player closes itself after ${s.w} days without an answer.`} A Resolved ticket closes itself after 5 days.</p>
    ${ed?`<div class="row"><button type="button" class="btn ghost small" data-act="dk-sla-save">Save the clocks</button> <button type="button" class="linkish small" data-act="dk-sla-def">The defaults</button></div>`:''}${DKX.slaErr?`<p class="err">${esc(DKX.slaErr)}</p>`:''}</section>`;
}
async function dkSlaSave(def){
  const d=def?{...DK_SLA_DEF}:{};
  if(!def){for(const p of DK_PRI){const a=[0,1].map(i=>Number((document.getElementById(`dk-sla-${p}-${i}`)||{}).value));if(!a.every(x=>x>0&&x<=(9000)))return dkSlaMsg(`Give ${p} two numbers of hours.`);d[p]=a;}
    d.w=Number((document.getElementById('dk-sla-w')||{}).value);if(!(Number.isInteger(d.w)&&d.w>=1&&d.w<=60))return dkSlaMsg('Give the days to wait as a whole number, 1 to 60.');}
  d.by=S.uid;d.t=Date.now();
  try{await S.db.doc('deskConfig/sla').set(d);DKX.sla=d;DKX.slaErr='';BGA.act='The clocks are saved: every ticket now runs on them.';}
  catch(e){DKX.slaErr='The clocks could not be saved: '+((e&&(e.code||e.message))||'unknown error')+'.';}
  render();
}
function dkSlaMsg(m){DKX.slaErr=m;render();}

/*@lazy-end*/
/* ── the player's page: On train, "Did this fix it?", and a new report after Closed ── */
function bgTrainHtml(b){
  const id=esc(b.id);
  if(b.st==='train')return `<p class="bg-train"><b>The fix is finished.</b> It moves to the game ${esc(bgEtaWords(b.eta,b.ut||Date.now()))}. You do not need to do anything: if the game is open, your browser refreshes itself.</p>`;
  if(b.st==='fixed')return `<div class="bg-ok" role="group" aria-label="Did this fix it?"><p><b>Did this fix it?</b></p><div class="row"><button type="button" class="btn small" data-act="bg-ok" data-id="${id}">Yes, it is fixed</button><button type="button" class="btn ghost small" data-act="bg-notok" data-id="${id}">No, it is still broken</button></div></div>`;
  return '';
}
function bgAgainHtml(b){return `<p class="hint">This report is closed, so it cannot be answered any more. Still a problem? Send a new report: it names this one, so the team sees the history.</p><button type="button" class="btn small" data-act="bg-again" data-id="${esc(b.id)}">Report it again</button>`;}
async function bgOk(id){
  try{const api=await bgApi();if(!api)throw new Error('offline');await api.fixedOk(id);const b=(BG.list||[]).find(x=>x.id===id);if(b)b.st='closed';toast({m:'Thank you for telling us. The report is closed.'});BG.list=null;bgLoad();}
  catch(e){toast({m:'That did not work. Try again in a moment.'});}
}
function bgAgain(id){
  const b=(BG.list||[]).find(x=>x.id===id);if(!b)return;
  BG.f={ti:String(b.ti||'').slice(0,120),x:'',where:b.where||'',often:b.often||'always',wset:true,prev:b.id};BG.sent='';render();
  setTimeout(()=>{const x=document.getElementById('bg-x');if(x){x.scrollIntoView({block:'center'});x.focus();}},0);
}

/* ── hooks ── */
/*@lazy staff*/
DK_ST_ORDER.splice(DK_ST_ORDER.indexOf('fixed'),0,'train');DK_ST_ORDER.push('reopened');
Object.assign(DK_IS,{train:'train',ontrain:'train',resolved:'fixed',reopened:'reopened'});
{const i=DK_VIEWS.findIndex(v=>v.k==='reply');DK_VIEWS.splice(i+1,0,{k:'overdue',l:'Overdue',f:(b,c)=>dkLate(b,c.now),warn:true});}
{const i=DK_VIEWS.findIndex(v=>v.k==='fixed');DK_VIEWS.splice(i,0,{k:'train',l:'On the train',f:b=>b.st==='train'});DK_VIEWS[i+1].l='Recently resolved';}
DK_COLS.splice(DK_COLS.findIndex(c=>c.k==='age'),0,{k:'due',l:'Due',on:true,v:(b,c)=>dkDueHtml(b,c.now)});
dkPlaybook=(f=>function(){dkSlaLoad();return f.apply(this,arguments)+dkSlaCard();})(dkPlaybook);
bgaView=(f=>function(){if(dkSee())dkSlaLoad();return f.apply(this,arguments);})(bgaView);
/*@lazy-end*/
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act,id=el.dataset.id;
  if(a==='bg-ok'){bgOk(id);return;}
  if(a==='bg-notok'){btAction('bt-open',id,false).then(()=>{const t=document.getElementById('bt-reply-'+id);if(t){t.focus();t.scrollIntoView({block:'center'});}});return;}
  if(a==='bg-again'){bgAgain(id);return;}
  if(a==='bg-prev-rm'){if(BG.f)delete BG.f.prev;render();return;}
  if(a==='bg-letter-reply'){go('bugs');setTimeout(()=>{if(!BUG_THREAD.threads[id])btAction('bt-open',id,false);},0);return;}
  if(S.view!=='admin-bugs'||!dkCan())return;
  if(a==='dk-pr-save'){dkPrSave(id);return;}
  if(a==='dk-sla-save'&&S.isOwner){dkSlaSave(false);return;}
  if(a==='dk-sla-def'&&S.isOwner){dkSlaSave(true);return;}
});
/*@lazy staff*/
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.classList||S.view!=='admin-bugs'||!dkCan())return;
  if(t.classList.contains('dk-iu'))dkIuSet(t.dataset.id,t.dataset.k,t.value);
});
document.addEventListener('input',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('dk-pr-in'))DESK.sel[t.id]=t.value;});
/*@lazy-end*/

/* ───────── the admin portal's Diplomatic relations page (10 December 2026) ─────────
   An admin's view of every relationship between alliances (functions/diplomacy.js faAdmin): the switch (open to all,
   which it is with no document; staff and testers only; closed), the regions left out, the figures, the reports on
   diplomatic posts, every relationship with search and filters, one relationship inspected (its channel, forum,
   communiques and requests, each post removable), suspended, restored or ended with a reason, its audit, the
   consistency check and its repair, and the analytics. Every read of a relationship's private record is in the admin
   audit log (fa_read), as is every change. Moderators judge diplomatic reports in the Reports queue instead. */
const FAA={d:null,busy:false,err:'',act:'',q:'',st:'',ty:'',reg:'',rows:null,rid:'',ins:null,tid:'',rep:null,aud:null,chk:null,stats:null,why:'',ask:'',tst:'',ex:null,cfgWhy:'',serial:0};
function faaCount(){try{return FAA.d&&Array.isArray(FAA.d.reports)?FAA.d.reports.length:0;}catch(e){return 0;}}
async function faaReq(d){return adminRequest({op:'faAdmin',...d});}
function faaLoad(){
  if(FAA.busy)return;FAA.busy=true;FAA.err='';const serial=++FAA.serial;
  const list=FAA.q||FAA.st||FAA.ty||FAA.reg;
  faaReq(list?{act:'list',q:FAA.q,st:FAA.st,ty:FAA.ty,reg:FAA.reg}:{act:'dash'}).then(r=>{FAA.busy=false;if(serial!==FAA.serial)return;FAA.d=r||{};FAA.rows=Array.isArray(r&&r.rows)?r.rows:[];
    if(FAA.ex===null)FAA.ex={...((r&&r.cfg&&r.cfg.ex)||{})};if(!FAA.tst)FAA.tst=((r&&r.cfg&&r.cfg.tst)||[]).join(', ');if(S.view==='admin-diplomacy')render();},
    e=>{FAA.busy=false;FAA.err=(e&&e.message)||'The relationships could not be loaded.';if(S.view==='admin-diplomacy')render();});
}
const FAA_ST={active:'Active',suspended:'Suspended',ended:'Ended'};
const faaNames=r=>Object.values(r.n||{}).map(n=>n&&n.nm||'An alliance').join(' & ');
function faaRow(r){
  return `<tr${FAA.rid===r.id?' class="on"':''}><td><button type="button" class="linkish" data-act="faa-open" data-id="${esc(r.id)}">${esc(faaNames(r))}</button></td><td>${esc((AL_TY_UI[r.ty]||{}).n||r.ty)}</td><td>${esc([...new Set(r.rg||[])].map(regName).join(' · '))}</td>
    <td><span class="chip${r.st==='active'?'':' warn'}">${esc(FAA_ST[r.st]||r.st)}</span>${r.st==='ended'&&r.why?` <span class="hint">${esc(r.why)}</span>`:''}</td><td>${esc(fmtDate(r.t))}</td><td>${r.pc||0}</td><td>${r.tu?esc(rel(r.tu)):''}</td></tr>`;
}
function faaInspect(){
  const I=FAA.ins;if(!I)return FAA.rid?admSkel(5):'';
  const R=I.rel||{},P=I.priv||{},nm=a=>((R.n||{})[a]||{}).nm||'An alliance',live=R.st!=='ended',ask=FAA.ask;
  const del=(post)=>`<button type="button" class="btn ghost small adm-danger" data-act="faa-del" data-post="${esc(post)}">Remove</button>`;
  const line=m=>`<li><p class="adm-rep-h"><b>${esc(m.nm||'A nation')}</b> for ${esc(nm(m.al))}${m.ro?` (${m.ro==='ld'?'leader':'Diplomatic Officer'})`:''} · ${esc(fmtDate(m.t))} ${esc(fmtTime(m.t))}${m.sys?' · <span class="hint">notice</span>':''}</p><p>${esc(m.x||(m.gf?'(a GIF)':''))}</p>${m.sys?'':`<div class="row"><button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${esc(m.a)}">Inspect player</button>${del('fa:'+R.id+':'+m.id)}</div>`}</li>`;
  const topic=t=>`<li><p class="adm-rep-h"><b>${esc(t.ti)}</b> by ${esc(t.nm||'A nation')} · ${t.n||0} replies · ${esc(rel(t.u||t.t))}${t.pin?' · pinned':''}${t.lk?' · locked':''}</p><p class="hint">${esc(String(t.x||'').slice(0,240))}</p><div class="row"><button type="button" class="btn ghost small" data-act="faa-topic" data-id="${esc(t.id)}">${FAA.tid===t.id?'Hide the replies':'Read the replies'}</button>${del('fat:'+R.id+':'+t.id)}</div>
    ${FAA.tid===t.id?(FAA.rep?`<ul class="faa-sub">${FAA.rep.map(x=>`<li><p class="adm-rep-h"><b>${esc(x.nm||'A nation')}</b> · ${esc(fmtDate(x.t))}</p><p>${esc(x.x)}</p><div class="row">${del('far:'+R.id+':'+t.id+':'+x.id)}</div></li>`).join('')||'<li class="hint">No replies.</li>'}</ul>`:admSkel(2)):''}</li>`;
  const cq=c=>`<li><p class="adm-rep-h"><b>${esc(c.ti)}</b> · ${esc(c.st)} · version ${c.v||1} · ${esc(fmtDate(c.u||c.t))}</p><p class="hint">${esc(String(c.x||'').slice(0,300))}</p>${c.st==='published'?`<div class="row"><button type="button" class="btn ghost small" data-act="faa-cqhide" data-id="${esc(c.id)}" data-on="1">Hide from the public pages</button><button type="button" class="btn ghost small" data-act="faa-cqhide" data-id="${esc(c.id)}" data-on="0">Show it again</button>${del('facq:'+c.id)}</div>`:''}</li>`;
  const stAct=k=>`<button type="button" class="btn ${k==='end'?'adm-danger ':''}small" data-act="faa-ask" data-v="${k}">${{suspend:'Suspend',restore:'Restore',end:'End it'}[k]}…</button>`;
  return `<section class="adm-card faa-ins" aria-labelledby="faa-ins-h"><h2 class="h3" id="faa-ins-h">${esc(faaNames(R))}</h2>
    <p class="hint">${esc((AL_TY_UI[R.ty]||{}).n||R.ty)} · ${esc([...new Set(R.rg||[])].map(regName).join(' and '))} · <span class="chip${R.st==='active'?'':' warn'}">${esc(FAA_ST[R.st]||R.st)}</span> · since ${esc(fmtDate(R.t))}${R.end?` · ended ${esc(fmtDate(R.end))} (${esc(R.why)})`:''} · ${Number(P.mc)||0} lines, ${Number(P.tc)||0} topics, ${Number(P.rc)||0} replies, ${R.pc||0} communiques published. This reading is in the admin audit log.</p>
    <div class="row">${R.st==='active'?stAct('suspend'):''}${R.st==='suspended'?stAct('restore'):''}${live?stAct('end'):''}<button type="button" class="btn ghost small" data-act="faa-audit" data-id="${esc(R.id)}">Its audit</button>${(R.al||[]).map(a=>`<button type="button" class="btn ghost small" data-act="faa-alaudit" data-id="${esc(a)}">Audit of ${esc(nm(a))}</button>`).join('')}<button type="button" class="btn ghost small" data-act="faa-close">Close</button></div>
    ${ask?`<div class="adm-ask"><label class="admh-lbl" for="faa-why">Why (both alliances’ representatives are told; kept in both audits)</label><input class="input" id="faa-why" data-faa-why maxlength="300" value="${esc(FAA.why)}"><p>${ask==='end'?'End these relations for good? Both slots are freed; the archives stay readable.':ask==='suspend'?'Suspend these relations? Nothing new can be written until they are restored.':'Restore these relations?'}</p><div class="row"><button type="button" class="btn small${ask==='end'?' adm-danger':''}" data-act="faa-state" data-v="${ask}">${{suspend:'Suspend',restore:'Restore',end:'End it'}[ask]}</button><button type="button" class="btn ghost small" data-act="faa-ask" data-v="">Cancel</button></div></div>`:''}
    ${FAA.aud&&FAA.aud.rid===R.id?`<h3 class="h4">Audit</h3><ul class="faa-sub">${FAA.aud.list.map(e=>`<li><p class="adm-rep-h">${esc(fmtDate(e.t))} ${esc(fmtTime(e.t))} · <b>${esc(e.bn||'')}</b> (${esc(e.r||'')}) · ${esc(e.k)}${e.x?`: ${esc(e.x)}`:''}</p></li>`).join('')||'<li class="hint">Nothing.</li>'}</ul>`:''}
    <details open><summary>The channel (${(I.chat||[]).length})</summary><ul class="faa-sub">${(I.chat||[]).map(line).join('')||'<li class="hint">No lines.</li>'}</ul></details>
    <details><summary>The forum (${(I.topics||[]).length} topics)</summary><ul class="faa-sub">${(I.topics||[]).map(topic).join('')||'<li class="hint">No topics.</li>'}</ul></details>
    <details><summary>Communiques (${(I.cq||[]).length})</summary><ul class="faa-sub">${(I.cq||[]).map(cq).join('')||'<li class="hint">None.</li>'}</ul></details>
    <details><summary>Requests between them (${(I.reqs||[]).length})</summary><ul class="faa-sub">${(I.reqs||[]).map(q=>`<li><p class="adm-rep-h">${esc(fmtDate(q.t))} · ${esc(nm(q.f))} to ${esc(nm(q.to))} · ${esc(q.st)}${q.nm?` · by ${esc(q.nm)}`:''}</p>${q.x?`<p class="hint">${esc(q.x)}</p>`:''}</li>`).join('')||'<li class="hint">None.</li>'}</ul></details></section>`;
}
function faaStats(){
  const s=FAA.stats;if(!s)return `<button type="button" class="btn ghost" data-act="faa-stats"${FAA.busy?' disabled':''}>Load the analytics</button>`;
  const kv=(l,v)=>`<div><dt>${esc(l)}</dt><dd>${esc(String(v))}</dd></div>`;
  return `<dl class="mp-dl faa-stats">${kv('Requests sent',s.requests.sent)}${kv('Accepted',s.requests.accepted)}${kv('Declined',s.requests.declined)}${kv('Withdrawn',s.requests.cancelled)}${kv('Waiting',s.requests.open)}${kv('Acceptance rate',s.requests.rate+'%')}
    ${kv('Active relations',s.relationships.active)}${kv('Suspended',s.relationships.suspended)}${kv('Ended',s.relationships.ended)}${kv('Across regions',s.relationships.cross)}${kv('Within a region',s.relationships.same)}${kv('Average length',s.relationships.avgDays+' days')}
    ${kv('By type',Object.entries(s.relationships.byType||{}).map(([k,v])=>((AL_TY_UI[k]||{}).p||k)+' '+v).join(', ')||'None')}${kv('Alliances in relations',`${s.alliances} (${s.alliancePct}%)`)}${kv('Nations in those alliances',s.nations)}${kv('Regions connected',s.regions)}
    ${kv('Channel lines',s.activity.lines)}${kv('Forum topics',s.activity.topics)}${kv('Forum replies',s.activity.replies)}${kv('Communiques published',s.activity.communiques)}
    ${kv('Took part, last 30 days',`${s.participants.d30} (${s.participants.pct}% of active players)`)}${kv('Took part, ever',s.participants.all)}${kv('Back within 7 days',s.participants.repeat7)}${kv('Back within 30 days',s.participants.repeat30)}${kv('Officers active, 30 days',s.participants.officer30)}
    ${kv('Retention of participants',`${s.retention.back} of ${s.retention.participants} (${s.retention.pct}%)`)}${kv('Retention, all players',`${s.retention.allBack} of ${s.retention.all} (${s.retention.allPct}%)`)}</dl>`;
}
function faaView(){
  if(!FAA.d&&!FAA.busy&&!FAA.err)setTimeout(faaLoad,0);
  const D=FAA.d||{},C=D.cfg||{mode:'on'},rows=FAA.rows,cnt=k=>(rows||[]).filter(r=>r.st===k).length,opt=(v,l,cur)=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`;
  const regs=(typeof REGIONS!=='undefined'?REGIONS:[]).map(r=>r.id);
  return admShell('admin-diplomacy',`<p class="eyebrow">Admin portal</p><h1 class="display">Diplomatic relations</h1>
    <p class="lede">Relationships between alliances of the same type, across every region: their channels, forums and joint communiques. Diplomacy is open to every player unless it is switched off here. <button type="button" class="linkish" data-act="faa-refresh"${FAA.busy?' disabled':''}>Refresh</button></p>
    ${FAA.err?`<p class="err" role="alert">${esc(FAA.err)}</p>`:''}${FAA.act?`<p class="hint" role="status">${esc(FAA.act)}</p>`:''}
    <div class="fua-count" role="status"><span><b>${cnt('active')}</b> active</span><span><b>${cnt('suspended')}</b> suspended</span><span><b>${cnt('ended')}</b> ended</span><span><b>${D.open||0}</b> requests waiting</span><span><b>${faaCount()}</b> reports on diplomatic posts</span></div>
    <section class="adm-card"><h2 class="h3">The switch</h2><p class="hint">Now: <b>${C.mode==='on'?'open to every player':C.mode==='staff'?'staff and testers only':'closed'}</b>. Closing it keeps every relationship and archive; nothing new can be asked for or written until it opens again.</p>
      <div class="row"><label class="sr" for="faa-mode">Diplomacy is</label><select class="input" id="faa-mode" data-faa-f="mode">${opt('on','Open to every player',FAA.mode||C.mode)}${opt('staff','Staff and testers only',FAA.mode||C.mode)}${opt('off','Closed',FAA.mode||C.mode)}</select></div>
      <label class="admh-lbl" for="faa-tst">Testers (player IDs, separated by commas), who use it while it is for staff only</label><input class="input" id="faa-tst" data-faa-f="tst" value="${esc(FAA.tst)}" autocomplete="off">
      <fieldset class="faa-regs"><legend class="admh-lbl">Regions left out (their alliances are not offered, and ask nothing)</legend>${regs.map(r=>`<label class="fa-chk"><input type="checkbox" data-faa-ex="${esc(r)}"${FAA.ex&&FAA.ex[r]?' checked':''}> ${esc(regName(r))}</label>`).join(' ')}</fieldset>
      <label class="admh-lbl" for="faa-cwhy">Why (kept in the admin audit log)</label><input class="input" id="faa-cwhy" data-faa-f="cfgWhy" maxlength="300" value="${esc(FAA.cfgWhy)}">
      <div class="row"><button type="button" class="btn small" data-act="faa-cfg"${FAA.busy?' disabled':''}>Save the switch</button></div></section>
    ${(D.reports||[]).length?`<section class="adm-card"><h2 class="h3">Reports on diplomatic posts</h2><p class="hint">Judged in the Reports queue too. A report names the post as fa (a line), fat (a topic), far (a reply) or facq (a communique).</p><ul class="faa-sub">${D.reports.map(r=>{const m=/^(?:fa|fat|far):([A-Za-z0-9]{20})/.exec(r.post||'');return `<li><p class="adm-rep-h">${esc(r.reason||'')} · ${esc(r.t?rel(r.t):'')} · <code>${esc(r.post)}</code></p>${r.x?`<p class="hint">${esc(r.x)}</p>`:''}<div class="row">${m?`<button type="button" class="btn ghost small" data-act="faa-open" data-id="${esc(m[1])}">Inspect the relationship</button>`:''}<button type="button" class="btn ghost small adm-danger" data-act="faa-del" data-post="${esc(r.post)}">Remove the post</button></div></li>`;}).join('')}</ul></section>`:''}
    ${faaInspect()}
    <section class="adm-card"><h2 class="h3">Relationships</h2>
      <form class="row faa-f" id="faa-search" role="search"><label class="sr" for="faa-q">Alliance name</label><input class="input" id="faa-q" data-faa-f="q" value="${esc(FAA.q)}" placeholder="Alliance name" autocomplete="off">
        <label class="sr" for="faa-st">Status</label><select class="input" id="faa-st" data-faa-f="st">${opt('','Any status',FAA.st)}${Object.entries(FAA_ST).map(([k,l])=>opt(k,l,FAA.st)).join('')}</select>
        <label class="sr" for="faa-ty">Type</label><select class="input" id="faa-ty" data-faa-f="ty">${opt('','Any type',FAA.ty)}${AL_TY_KEYS.map(k=>opt(k,AL_TY_UI[k].n,FAA.ty)).join('')}</select>
        <label class="sr" for="faa-reg">Region</label><select class="input" id="faa-reg" data-faa-f="reg">${opt('','Any region',FAA.reg)}${regs.map(r=>opt(r,regName(r),FAA.reg)).join('')}</select><button class="btn small"${FAA.busy?' disabled':''}>Search</button></form>
      ${!rows?admSkel(5):!rows.length?'<p class="hint">No relationships match.</p>':`<div class="tbl-wrap"><table class="tbl faa-tbl"><thead><tr><th>Alliances</th><th>Type</th><th>Regions</th><th>Status</th><th>Since</th><th>Communiques</th><th>Last activity</th></tr></thead><tbody>${rows.map(faaRow).join('')}</tbody></table></div>`}</section>
    <section class="adm-card"><h2 class="h3">Consistency</h2><p class="hint">Checks that every alliance’s regional slots match the relationships in force, that no two alliances of different types are related, and that the pair records agree.</p>
      <div class="row"><button type="button" class="btn ghost small" data-act="faa-check"${FAA.busy?' disabled':''}>Run the check</button>${FAA.chk&&FAA.chk.length?`<button type="button" class="btn small" data-act="faa-repair"${FAA.busy?' disabled':''}>Repair ${FAA.chk.length} ${FAA.chk.length===1?'issue':'issues'}</button>`:''}</div>
      ${FAA.chk?FAA.chk.length?`<ul class="faa-sub">${FAA.chk.map(i=>`<li><code>${esc(i.k)}</code> ${i.rid?`relationship <button type="button" class="linkish" data-act="faa-open" data-id="${esc(i.rid)}">${esc(i.rid)}</button>`:''}${i.aid?` alliance ${esc(i.aid)}`:''}${i.reg?` in ${esc(regName(i.reg))}`:''}${i.err?` <span class="err">${esc(i.err)}</span>`:''}</li>`).join('')}</ul>`:'<p class="hint">Everything is consistent.</p>':''}</section>
    <section class="adm-card"><h2 class="h3">Analytics</h2>${faaStats()}</section>`);
}
document.addEventListener('input',e=>{const el=e.target;if(!el||!el.dataset||S.view!=='admin-diplomacy')return;if(el.dataset.faaF)FAA[el.dataset.faaF]=el.value;else if('faaWhy' in el.dataset)FAA.why=el.value;});
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||S.view!=='admin-diplomacy')return;if(el.dataset.faaEx){FAA.ex=FAA.ex||{};if(el.checked)FAA.ex[el.dataset.faaEx]=true;else delete FAA.ex[el.dataset.faaEx];}else if(el.dataset.faaF)FAA[el.dataset.faaF]=el.value;});
document.addEventListener('submit',e=>{if(!e.target||e.target.id!=='faa-search')return;e.preventDefault();FAA.rows=null;faaLoad();render();});
document.addEventListener('click',async e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="faa-"]');if(!el||S.view!=='admin-diplomacy'||!portalOk('admin-diplomacy'))return;
  const a=el.dataset.act,id=el.dataset.id||'';e.preventDefault();FAA.act='';
  try{
    if(a==='faa-refresh'){FAA.d=null;FAA.rows=null;FAA.ex=null;faaLoad();render();return;}
    if(a==='faa-close'){FAA.rid='';FAA.ins=null;FAA.tid='';FAA.aud=null;FAA.ask='';render();return;}
    if(a==='faa-ask'){FAA.ask=el.dataset.v||'';FAA.why='';render();const t=document.getElementById('faa-why');if(t)t.focus();return;}
    if(a==='faa-open'){FAA.rid=id;FAA.ins=null;FAA.tid='';FAA.rep=null;FAA.aud=null;FAA.ask='';render();FAA.ins=await faaReq({act:'inspect',rid:id});render();
      const s=document.querySelector('.faa-ins');if(s)s.scrollIntoView({block:'start'});return;}
    if(a==='faa-topic'){if(FAA.tid===id){FAA.tid='';render();return;}FAA.tid=id;FAA.rep=null;render();const r=await faaReq({act:'topic',rid:FAA.rid,tid:id});FAA.rep=r.replies||[];render();return;}
    if(a==='faa-audit'||a==='faa-alaudit'){const r=await faaReq({act:'audit',...(a==='faa-audit'?{rid:id}:{aid:id})});FAA.aud={rid:FAA.rid,list:r.list||[]};render();return;}
    if(a==='faa-stats'){FAA.busy=true;render();try{FAA.stats=await faaReq({act:'stats'});}finally{FAA.busy=false;}render();return;}
    if(a==='faa-check'){FAA.busy=true;render();try{FAA.chk=(await faaReq({act:'check'})).issues||[];}finally{FAA.busy=false;}render();return;}
    if(modPreview()){FAA.act='The moderator preview is read-only.';render();return;}
    if(a==='faa-repair'){if(!confirm('Repair every issue the check found?'))return;FAA.busy=true;render();try{const r=await faaReq({act:'repair'});FAA.act=`${(r.done||[]).filter(x=>!x.err).length} repaired.`;FAA.chk=null;}finally{FAA.busy=false;}faaLoad();render();return;}
    if(a==='faa-state'){const why=String(FAA.why||'').trim();if(!why){FAA.act='Give a reason first.';render();return;}
      await faaReq({act:el.dataset.v,rid:FAA.rid,why});FAA.act={suspend:'Suspended.',restore:'Restored.',end:'Ended.'}[el.dataset.v]||'Done.';FAA.ask='';FAA.why='';FAA.ins=await faaReq({act:'inspect',rid:FAA.rid});faaLoad();render();return;}
    if(a==='faa-del'){const why=prompt('Why is it removed? (kept in the audit logs)');if(why===null)return;await faaReq({act:'del',post:el.dataset.post,why});FAA.act='Removed.';if(FAA.rid)FAA.ins=await faaReq({act:'inspect',rid:FAA.rid});if(FAA.tid){const r=await faaReq({act:'topic',rid:FAA.rid,tid:FAA.tid});FAA.rep=r.replies||[];}faaLoad();render();return;}
    if(a==='faa-cqhide'){const on=el.dataset.on==='1';await faaReq({act:'cqhide',cid:id,on});FAA.act=on?'The communique is hidden from the public pages.':'The communique is on the public pages again.';render();return;}
    if(a==='faa-cfg'){const tst=String(FAA.tst||'').split(/[\s,]+/).filter(Boolean);
      await faaReq({act:'cfg',mode:FAA.mode||(FAA.d&&FAA.d.cfg&&FAA.d.cfg.mode)||'on',tst,ex:FAA.ex||{},why:FAA.cfgWhy});FAA.act='The switch is saved.';FAA.cfgWhy='';FAA.mode='';FAA.d=null;FAA.ex=null;FAA.tst='';faaLoad();render();return;}
  }catch(err){FAA.act='That did not work: '+((err&&err.message)||(err&&err.code)||'unknown error')+'.';render();}
});
ADM_VIEWS.push('admin-diplomacy');
try{ADM_ICONS['admin-diplomacy']=NAV_SVG('<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z"/><path d="M3.5 9h17M3.5 15h17M12 3c2.5 2.6 3.6 5.6 3.6 9s-1.1 6.4-3.6 9c-2.5-2.6-3.6-5.6-3.6-9S9.5 5.6 12 3z"/>');}catch(e){}
try{ADM_BACK['admin-diplomacy']='Diplomatic relations';}catch(e){}
shell=(f=>function(){if(S.view==='admin-diplomacy'&&portalOk('admin-diplomacy'))return faaView();return f.apply(this,arguments);})(shell);
/* ───────── scroll speed (4 Dec 2026): nothing drawn again under a scrolling reader ─────────
   Kept at the end, outside every other wrapper of render. While the reader scrolls (scrollBusy), a page drawn again
   from a timer, the server or a promise waits for the pause and is drawn once then; the 10-second tick waits too (its
   wrapper sits inside the tick's one pass, passRun, which stays the outermost: before the desk's memo, SI_KEEP).
   Each was a stop in the scroll: the tick alone took 45-165 ms on a phone, a whole page drawn again far more. What the
   reader does (a click, a key, a change, the address) draws at once, as before (scqByHand: window.event). */
function scqByHand(){const e=window.event;return !!e&&/^(click|dblclick|auxclick|contextmenu|keydown|keyup|keypress|input|beforeinput|change|submit|reset|pointerdown|pointerup|mousedown|mouseup|touchstart|touchend|focusin|focusout|focus|blur|popstate|hashchange|drop|paste|cut|copy|toggle|compositionend|pageshow|load)$/.test(e.type);}
render=(f=>function(){
  if(scrollBusy()&&!scqByHand()){if(!SCQ.held){SCQ.held=true;scrollQuiet(()=>{if(SCQ.held){SCQ.held=false;render();}});}return;}
  SCQ.held=false;return f.apply(this,arguments);
})(render);

/* ── tier II for Farm Estates, the Hospital, Housing Estates and the Theatre (2026-12-05) ──
   Four more buildings can be retooled once they have all five upgrades: Model Farms (five lines), the General Hospital
   (four), the New Town (five) and the Theatre District (four). As with the others, each line starts near what gold tier I
   gives and doubles again by gold II (CX_LV). bEff lays a line's growth and room over the building as well, and keeps
   the line itself (xl) for the fields that do their own thing:
   - mig: immigration, times its blocks, the best one only (cityState);
   - room: room for people, times its blocks (bldRoom; a.room for the economy's list);
   - stores: a food shortage costs the land half as much room for people (capacityOf), and wartime shortages of food do
     not sour its city's mood (wrCityMood);
   - phi: Public Health counts phi × CX_LV more towards the room for people, the best one (capacityOf);
   - warcut: that share fewer people lost to war for each, at most CT2_WAR_MAX (wrPopFx);
   - blk: building blocks on top of the high-rise flats, one more at gold II (blkMs);
   - taxfree: points of income tax above 50 that no longer slow growth, times its blocks, the best one (rateOf);
   - wwhalf: war weariness costs its city half as much mood (wrCityMood);
   - ww: war weariness grows that share slower, times its blocks; two count, at most CT2_WW_MAX (the weariness hook and
     wwState);
   - fest: one day a week, set by its city's id, every city of the nation within CT2_FEST_R hexes is in a better mood;
   - once (with ow, the same in words): figures moved when it opens, once for each one standing. n.bt2['o:k:ln'] keeps
     how many have paid, so a city abandoned and built again does not pay twice.
   The Theatre now takes the five upgrades too: each lifts its city's mood by 1 more, like the Brewery's, and each new
   one is Tourism +1. n.bt2.th keeps the most upgrades ever counted across the nation's Theatres (a retooled one counts
   its five), so only a new high pays.
   The rates (rateOf, the weariness hook, wrPopFx) read the nation's own records (ct2Lms), not cityState: popNow calls
   rateOf while the cities are being worked out. A computer-run nation's capital shows its buildings at tier II, for
   looks (npcTr): its economy stays as it was. */
Object.assign(BTIER,{
  farm:{2:{n:'Model Farms',cost:{timber:140,goods:80,iron:40},h:24,ug:2,uh:1.5,lines:{
    grain:{n:'Grain Belt',s:'food from its land +200% and 4 more a day, doubling again by gold II',d:'Food from the land around the city +200%, and 4 more a day.',res:{food:[2,4]}},
    orchard:{n:'Orchard Estate',s:'food from its land +150% and 3 more a day, and goods +3 a day from fruit and wine',d:'Food from the land around the city +150% and 3 more a day, and goods +3 a day from fruit and wine.',res:{food:[1.5,3],goods:[0,3]}},
    ranch:{n:'Cattle Ranch',s:'food from its land +150% and 3 more a day, and army strength +1% from horses and leather',d:'Food from the land around the city +150% and 3 more a day. Horses and leather for the army: army strength +1%.',res:{food:[1.5,3]},army:0.01},
    fertiliser:{n:'Fertiliser Works',s:'food from its land +300% and 6 more a day, for a flat 1 oil and 1 mood',d:'Food from the land around the city +300%, and 6 more a day. Uses 1 oil a day, however many upgrades it has, and the smell costs the city 1 mood.',res:{food:[3,6]},up:{oil:1},mood:-1},
    stores:{n:'Grain Reserve',s:'food from its land +150% and 3 more a day, and stores that soften a famine and keep wartime hunger from the city’s mood',d:'Food from the land around the city +150% and 3 more a day. Its stores soften a famine: a food shortage takes half as much room for people from your land, and wartime shortages of food do not sour this city’s mood.',res:{food:[1.5,3]},stores:1}}}},
  /* the Hospital's own mood (CX_MOOD_B 6) is 11 at gold; every line keeps that */
  hospital:{2:{n:'General Hospital',cost:{timber:120,goods:140,iron:40},h:24,ug:2,uh:1.5,lines:{
    teaching:{n:'University Hospital',s:'population growth +10%, doubling by gold II, and Public Health +4 and Education +3 when it opens',d:'Population growth +10%. Public Health +4 and Education +3 when it opens.',growth:0.10,mood:11,once:{health:4,edu:3},ow:'Public Health +4 and Education +3'},
    military:{n:'Veterans’ Hospital',s:'population growth +5% and army strength +2%, and a quarter fewer people lost to war',d:'Population growth +5% and army strength +2%. A quarter fewer people are lost to war, half with two.',growth:0.05,army:0.02,mood:11,warcut:0.25},
    spa:{n:'Spa Sanatorium',s:'population growth +5% and goods +3 a day from visitors, and Tourism +4 and Happiness +2 when it opens',d:'Population growth +5%, and goods +3 a day from visitors. Tourism +4 and Happiness +2 when it opens.',growth:0.05,res:{goods:[0,3]},mood:11,once:{tour:4,happy:2},ow:'Tourism +4 and Happiness +2'},
    institute:{n:'Public Health Institute',s:'population growth +8%, and Public Health counts 50% more towards the room your land has for people, 100% at gold II',d:'Population growth +8%. Public Health counts 50% more towards how many people your land can hold, rising to 100% at gold II. The best one counts.',growth:0.08,mood:11,phi:0.5}}}},
  /* Housing Estates: growth +16% and mood 9 at gold; the lines' food upkeep is flat (upFlat) */
  housing:{2:{n:'New Town',cost:{timber:180,goods:60,iron:60},h:24,ug:2,uh:1.5,lines:{
    tower:{n:'Tower Estate',s:'population growth +16%, and one more building block on top of the high-rise flats, two at gold II',d:'Population growth +16%. On top of the high-rise flats, the towers give the city one more building block, two at gold II. Uses 3 food a day, however many upgrades it has.',growth:0.16,up:{food:3},mood:7,blk:1},
    garden:{n:'Garden Suburb',s:'population growth +12%, a happier city, and room for as many people as a new city brings, twice as many at gold II',d:'Population growth +12%, and the parks lift the city’s mood. Room for as many more people as a new city brings, twice as many at gold II. Uses 2 food a day, however many upgrades it has.',growth:0.12,up:{food:2},mood:13,room:6},
    company:{n:'Company Town',s:'population growth +8%, and goods +3 and iron +1 a day from the works beside it',d:'Population growth +8%, and goods +3 and iron +1 a day from the works beside it. Uses 2 food a day, however many upgrades it has.',growth:0.08,res:{goods:[0,3],iron:[0,1]},up:{food:2},mood:9},
    coop:{n:'Housing Co-operative',s:'population growth +10%, Happiness +3 when it opens, and income tax up to 55% no longer slows growth, 60% at gold II',d:'Population growth +10%, and Happiness +3 when it opens. Tenants who own their homes shrug off taxes: income tax up to 55% no longer slows population growth, 60% at gold II. The best one counts. Uses 2 food a day, however many upgrades it has.',growth:0.10,up:{food:2},mood:9,once:{happy:3},ow:'Happiness +3',taxfree:5},
    welcome:{n:'Newcomers’ Quarter',s:'population growth +8%, and immigration +4%, +8% at gold II',d:'Population growth +8%, and homes for newcomers: immigration +4%, rising to +8% at gold II. The best one counts. Uses 2 food a day, however many upgrades it has.',growth:0.08,up:{food:2},mood:9,mig:0.04}}}},
  /* the Theatre's own mood (CX_MOOD_B 10) is 15 with its five upgrades */
  theatre:{2:{n:'Theatre District',cost:{timber:120,goods:160,iron:30},h:24,ug:2,uh:1.5,lines:{
    opera:{n:'Opera House',s:'the city’s mood +15, goods +3 a day, and Culture +6 and Tourism +4 when it opens',d:'The city’s mood +15, and goods +3 a day from the box office. Culture +6 and Tourism +4 when it opens.',res:{goods:[0,3]},mood:15,once:{culture:6,tour:4},ow:'Culture +6 and Tourism +4'},
    people:{n:'People’s Theatre',s:'the city’s mood +20, and war weariness costs the city half as much mood',d:'The city’s mood +20, and war weariness costs this city half as much mood.',mood:20,wwhalf:1},
    cinema:{n:'Newsreel Cinema',s:'the city’s mood +15, and war weariness grows 10% slower, 20% at gold II',d:'The city’s mood +15. Its newsreels keep spirits up: war weariness grows 10% slower, 20% at gold II. Two count, up to 35% in all.',mood:15,ww:0.1},
    festival:{n:'Festival Park',s:'the city’s mood +15, Tourism +6 when it opens, and a festival one day a week that lifts every city of yours within 5 hexes by 10',d:'The city’s mood +15, and Tourism +6 when it opens. One day a week it holds a festival: that day every city of yours within 5 hexes, this one too, is in a better mood, +10.',mood:15,once:{tour:6},ow:'Tourism +6',fest:1}}}}
});
const CT2_WW_MAX=0.35,CT2_WAR_MAX=0.5,CT2_FEST_R=5,CT2_FEST_MOOD=10;
/* a city's line for building k at tier II or more ('' for none), from cityState's tr */
function ct2LineOf(ct,k){const q=ct&&ct.tr&&ct.tr[k];return q&&q.t>=2?bTierLineKey(k,q.t,q.ln):'';}
/* CX_LV of each finished building of kind k a nation's records hold at tier II or more in line ln, largest first */
function ct2Lms(n,k,ln,now){
  const out=[];if(!n||n.npc||!Array.isArray(n.cities))return out;now=now||Date.now();
  for(const c of n.cities)for(const b of (c&&c.b)||[]){if(!b||b.k!==k||!(b.d<=now))continue;const t=cxTier(b,now);if(t.t<2||bTierLineKey(k,t.t,t.ln)!==ln)continue;out.push(CX_LV[clamp(cxUps(b,now)|0,0,CX_UG_MAX)]);}
  return out.sort((a,b)=>b-a);
}
function ct2TaxFree(n,now){const l=ct2Lms(n,'housing','coop',now);return l.length?Math.round(BTIER.housing[2].lines.coop.taxfree*l[0]*10)/10:0;}
function ct2Cinema(n,now){const w=BTIER.theatre[2].lines.cinema.ww,l=ct2Lms(n,'theatre','cinema',now).slice(0,2);return Math.min(CT2_WW_MAX,Math.round(l.reduce((s,v)=>s+w*v,0)*1000)/1000);}
/* capacityOf, for each city of the nation: a Grain Reserve softens a famine (q.stores); a Public Health Institute makes
   Public Health count for more, the best one (q.phi) */
function ct2Cap(ct,q){if(ct2LineOf(ct,'farm')==='stores')q.stores=1;if(ct2LineOf(ct,'hospital')==='institute')q.phi=Math.max(q.phi,BTIER.hospital[2].lines.institute.phi*CX_LV[clamp((ct.ug&&ct.ug.hospital)|0,0,CX_UG_MAX)]);}
function ct2WarCut(n,now){return Math.min(CT2_WAR_MAX,BTIER.hospital[2].lines.military.warcut*ct2Lms(n,'hospital','military',now).length);}
/* Veterans' Hospitals: fewer people lost to war (after the Military Hospital's cut) */
wrPopFx=(f=>function(n){const x=f.apply(this,arguments);try{const c=x&&x.l>0?ct2WarCut(n):0;if(c>0)return Object.assign({},x,{l:Math.round(x.l*(1-c)*1e5)/1e5});}catch(e){}return x;})(wrPopFx);
/* Festival Parks: the ones a nation holds whose festival is today, kept for the day and the territory */
const ct2FestMemo=new WeakMap();
function ct2FestDay(fid,cid,now){return (Math.floor(now/DAY)+hash(fid+':'+cid+':fest'))%7===0;}
function ct2Fests(fid,n,T,now){
  if(!n||n.npc||!Array.isArray(n.cities))return [];const d=Math.floor(now/DAY),m=ct2FestMemo.get(n);if(m&&m.d===d&&m.T===T)return m.v;
  const v=[],me=T?T.byId[fid]:undefined;
  for(const c of n.cities){const b=((c&&c.b)||[]).find(x=>x&&x.k==='theatre');if(!b||!(b.d<=now))continue;const t=cxTier(b,now);if(t.t<2||bTierLineKey('theatre',t.t,t.ln)!=='festival')continue;
    if(T&&me!==undefined&&T.owner[c.c]!==me)continue;if(ct2FestDay(fid,c.id,now))v.push({c:c.c,nm:cityLabel(n,c)});}
  ct2FestMemo.set(n,{d,T,v});return v;
}
cxMood=(f=>function(ct,now){
  const m=f.apply(this,arguments);
  try{if(!ct||ct.npc||!ct.fn)return m;now=now||Date.now();const T=ct.tT;if(T&&T.owner[ct.c]!==T.byId[ct.fid])return m;
    const F=ct2Fests(ct.fid,ct.fn,T,now).filter(x=>hexDist(x.c,ct.c)<=CT2_FEST_R);if(!F.length)return m;
    m.parts.push([CT2_FEST_MOOD,`Festival day at ${F[0].nm}`]);let v=55;for(const [d] of m.parts)v+=d;m.v=clamp(Math.round(v),0,100);}catch(e){}
  return m;
})(cxMood);
/* the Housing Estates' blocks, in words, for a building with all five upgrades */
function ct2HsWords(ct,b,now){const t=cxTier(b,now);if(t.t>=2&&bTierLineKey('housing',t.t,t.ln)==='tower')return ', and with its towers it gives the city three more blocks';return ', and its high-rise flats give the city one more block';}
/* the Theatre's upgrades, in words */
nbUgLine=(f=>function(k,g,pol){if(k==='theatre'){g=clamp(g|0,0,CX_UG_MAX);return `the city’s mood +${g}${g?', and Tourism +1 for each new one':''}`;}return f.apply(this,arguments);})(nbUgLine);
/* a computer-run nation's capital, at tier II: the line each shows (the first eight nations' own; any other by its id) */
const NPC_TR={'npc-brennoch':{hospital:'military',farm:'stores'},'npc-oskaloo':{theatre:'opera',farm:'orchard',market:'trading'},'npc-karvesk':{hospital:'teaching',factory:'steel'},
  'npc-lucanto':{theatre:'festival',hospital:'spa',market:'covered'},'npc-marrowmere':{farm:'grain',theatre:'people',market:'covered'},'npc-ilsund':{farm:'ranch',harbour:'fleet'},
  'npc-vellmark':{factory:'steel'},'npc-tarrow':{market:'trading',factory:'asm'}};
function npcTr(id,keys){
  const o={},pick=NPC_TR[id]||{};let k0=0;
  for(const k of keys||[]){const T=bTier(k,2);if(!T||!BUILDINGS[k])continue;const L=Object.keys(T.lines),ln=Object.hasOwn(T.lines,pick[k])?pick[k]:L[hash(id+':'+k)%L.length];o[k]={t:2,ln};k0++;}
  return k0?o:null;
}
/* the opening figures of a tier II line, and the Theatre's upgrades, at each save */
COMMIT_HOOKS.push((n,old,now)=>{
  const out=[];if(!n||n.npc||!Array.isArray(n.cities))return out;
  const bt=Object.assign({},n.bt2&&typeof n.bt2==='object'&&!Array.isArray(n.bt2)?n.bt2:{}),lines={};let th=0,ch=false;
  for(const c of n.cities)for(const b of (c&&c.b)||[]){
    if(!b||!(b.d<=now)||!BUILDINGS[b.k])continue;const t=cxTier(b,now);
    if(b.k==='theatre')th+=(t.t>=2?CX_UG_MAX:0)+clamp(cxUps(b,now)|0,0,CX_UG_MAX);
    if(t.t>=2){const L=bTierLine(b.k,t.t,t.ln);if(L&&L.once){const key='o:'+b.k+':'+bTierLineKey(b.k,t.t,t.ln);(lines[key]||(lines[key]={L,c:[]})).c.push(cityLabel(n,c));}}
  }
  const was=bt.th|0;
  if(th>was){applyEffects(n,{tour:th-was});bt.th=Math.min(999,th);ch=true;out.push(`Tourism +${th-was}: audiences flock to the newly upgraded ${th-was===1?'Theatre':'Theatres'}.`);}
  for(const key of Object.keys(lines)){const {L,c}=lines[key],paid=bt[key]|0;if(c.length<=paid)continue;const k=c.length-paid;for(let i=0;i<k;i++)applyEffects(n,L.once);bt[key]=Math.min(999,c.length);ch=true;
    out.push(k===1?`The ${L.n} in ${c[c.length-1]} opens its doors: ${L.ow}.`:`${k} new ${L.n} lines open their doors: ${L.ow}, ${k} times over.`);}
  if(ch)n.bt2=bt;return out;
});
NORM_HOOKS.push((n,d)=>{
  const s=d&&d.bt2;if(!s||typeof s!=='object'||Array.isArray(s)){delete n.bt2;return;}
  const o={};let k=0;for(const key of Object.keys(s).slice(0,200)){const v=s[key];if(k>=100||key.length>40||!Number.isInteger(v)||v<1||v>999)continue;o[key]=v;k++;}
  if(k)n.bt2=o;else delete n.bt2;
});
/* ── honours: Master of Works, for one of every building that can be retooled standing at tier II at once. Its title,
   a keystone arch for the arms and scaffolding for the banner ── */
Object.assign(UNLOCKS,{'t-works':{k:'title',n:'Master of Works',src:'ach'},'c-keyarch':{k:'charge',n:'Keystone Arch',src:'ach'},'p-scaffold':{k:'pattern',n:'Scaffolding',src:'ach'}});
CZ_CHB.keyarch='a keystone arch';
czCharge=(f=>function(k,c,d,flat){
  if(k!=='keyarch')return f.apply(this,arguments);
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return czSil([['M20,84V62A30,30 0 0 1 80,62V84H67V62A17,17 0 0 0 33,62V84Z',0],['M42.5,26H57.5L54.6,47H45.4Z',0],['M14,84H86V90H14Z',0]],c,d,flat)
    +L('M42.5,26H57.5L54.6,47H45.4Z',1.2)+L('M35.3,53.5L24,47M41.5,47.3L35,36M58.5,47.3L65,36M64.7,53.5L76,47M20,62H33M67,62H80M20,84H80',1.1);
})(czCharge);
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-scaffold')return f.apply(this,arguments);
  const X=[560,660,760,860,960],Y=[40,110,180,250,316];let o='';
  for(const x of X)o+=`<path d="M${x},28V316"/>`;
  for(const y of Y.slice(0,4))o+=`<path d="M540,${y}H980"/><path d="M540,${y-7}H980" stroke-opacity=".5"/>`;
  for(let i=0;i<X.length-1;i++)for(let j=0;j<Y.length-1;j++){const x1=X[i],x2=X[i+1],y1=Y[j],y2=Y[j+1];o+=`<path d="${(i+j)%2?`M${x1},${y1}L${x2},${y2}`:`M${x1},${y2}L${x2},${y1}`}" stroke-opacity=".45"/>`;}
  for(const x of X)for(const y of Y.slice(0,4))o+=`<circle cx="${x}" cy="${y}" r="3.5"/>`;
  o+='<path d="M560,28H490"/><circle cx="498" cy="35" r="7"/><path d="M498,42V150"/><rect x="484" y="150" width="28" height="20"/><path d="M470,316H1000" stroke-opacity=".5"/>';
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.2">${o}</g></svg>`;
})(czPatSVG);
{const K=Object.keys(BTIER).filter(k=>BUILDINGS[k]&&bTier(k,2)&&!Object.hasOwn(TS_TYPES,k));
  achDef('bld','bld-works','p','Master of Works',`Have one of every building that can be retooled standing at tier II at the same time: ${list(K.map(k=>BUILDINGS[k].n))}.`,K.length,
    x=>achM(x,'tierKinds',()=>{const s=new Set();for(const c of x.n.cities||[])for(const b of (c&&c.b)||[]){try{if(b&&b.d<=x.now&&K.includes(b.k)&&cxTier(b,x.now).t>=2)s.add(b.k);}catch(e){}}return s.size;}),
    {u:'t-works',us:['c-keyarch','p-scaffold']});}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.CT2={blkOf,cityState,territory,myId,unlocksOf,unlockHow,ct2Lms,ct2TaxFree,ct2Cinema,ct2WarCut,ct2Fests,npcTr,capacityOf};}catch(e){}

/* ── gold (2026-12-06, the owner: "a Gold deposit system, randomly located on the map, 12 of them at a time, they run
   out, new building: Gold Mine, costs 500 goods, 1000 timber and 2000 food, each upgrade doubles the price, Gold is a
   special material, required for Tier III buildings … the gold mine needs a city within reach, and the first level only
   gives 1 gold bar per day, gold level gives 6 a day, give a notification when the gold mine has been exhausted and
   offer the option to dismantle it, no material back"; storage "needs to be upgraded, it's part of it").
   Deposits: GD_N lanes on every region's map, each holding one deposit at a time, so there are always GD_N of them. A
   lane's deposits follow one another: each lasts its own GD_LIFE days (from a hash), and the next appears the moment it
   runs out, somewhere else. Where and when follow from the region and the lane alone, so every player sees the same
   deposits and nothing is stored. Each lane owns its own share of the land as the map was made (MAP_T0; a hex's lane
   from its key), hills and mountains three times as likely as flat land; never water.
   The Gold Mine is built in a city with a deposit within GD_REACH hexes, on land the nation holds. It works the deposit
   that lay within reach when it was ordered (gdOfMine: the nearest; nothing is stored on the building) while the nation
   holds both the city and the deposit's hex: 1 bar a day, one more for each upgrade, 6 at gold. Each upgrade costs
   twice the one before (cxUpQuote, cxUpList). When its deposit runs out the mine stands idle: the bell says so (gdBell)
   and its row offers to dismantle it (demolish, which gives nothing back).
   Gold is n.au {v, t}, the bars held as at t: every save credits what the mines dug since, worked out from the record
   as it was before the save (gdDug), so nothing is counted twice. No storage limit, no trade, no raids: it is kept for
   tier III buildings. ── */
const GD_N=12,GD_LIFE=[12,30],GD_REACH=4,GD_EPOCH=Date.UTC(2026,11,6),GD_RATE=1,GD_MAX_V=1e6,GD_HILLS=3;
let GDM=null;
/* every lane's hexes (a hill or mountain listed GD_HILLS times), worked out once for the region's map */
function gdLanes(){
  if(GDM&&GDM.reg===REG.id&&GDM.N===MAP.N)return GDM;
  const L=Array.from({length:GD_N},()=>[]),N=Math.min(MAP.N,MAP_T0.length);
  for(let c=0;c<N;c++){const t=MAP_T0[c];if(t<2)continue;const k=hash('gdl:'+cellKey(c))%GD_N;for(let i=t>=3?GD_HILLS:1;i>0;i--)L[k].push(c);}
  return GDM={reg:REG.id,N:MAP.N,L};
}
/* how long the g-th deposit of lane k lasts (whole hours between GD_LIFE's days), and when the lane's first began: part
   of the way through it at GD_EPOCH, so the first twelve do not all run out together */
function gdLife(k,g){return (GD_LIFE[0]*24+hash('gdt:'+REG.id+':'+k+':'+g)%((GD_LIFE[1]-GD_LIFE[0])*24+1))*3600000;}
function gdStart(k){return GD_EPOCH-Math.floor(gdLife(k,0)*(hash('gd0:'+REG.id+':'+k)%1000)/1000);}
/* the deposit lane k holds at time t: {id, k, g, c (its hex), a (when it appeared), e (when it runs out)}, or null */
function gdLaneAt(k,t){
  const C=gdLanes().L[k];if(!C||!C.length||!Number.isFinite(t))return null;
  let a=gdStart(k),g=0;if(t<a)return null;
  for(;;){const l=gdLife(k,g);if(t<a+l)break;a+=l;g++;if(g>5000)return null;}
  const c=C[hash('gdc:'+REG.id+':'+k+':'+g)%C.length];return {id:k+'.'+g,k,g,c,a,e:a+gdLife(k,g)};
}
/* the region's deposits at time t, one for each lane */
function goldDeposits(t){const out=[];for(let k=0;k<GD_N;k++){const d=gdLaneAt(k,t);if(d&&MAP.T[d.c]>=2)out.push(d);}return out;}
function gdAt(c,t){return goldDeposits(t).find(d=>d.c===c)||null;}
/* the deposits within reach of a city on hex cell at time t, nearest first: [[deposit, hexes]] */
function gdNear(cell,t){
  const out=[];if(!(cell>=0&&cell<MAP.N))return out;const B=new Map(fsBall(MAP.nbr,cell,GD_REACH));
  for(const d of goldDeposits(t)){const k=B.get(d.c);if(k!==undefined)out.push([d,k]);}
  return out.sort((x,y)=>x[1]-y[1]||x[0].k-y[0].k);
}
/* a deposit by its id ('lane.g'), as it stood at time t (null if its lane held another then) */
function gdById(id,t){if(typeof id!=='string'||!Number.isFinite(t))return null;const p=id.split('.'),k=+p[0];if(!(Number.isInteger(k)&&k>=0&&k<GD_N))return null;const d=gdLaneAt(k,t);return d&&d.id===id?d:null;}
/* the deposit a Gold Mine works: the nearest within reach of its city when it was ordered; or, once its shaft was re-sunk
   (gdResink: b.rs when, b.rd the deposit), that one */
function gdOfMine(c,b){
  if(b&&Number.isFinite(b.rs)&&typeof b.rd==='string')return gdById(b.rd,b.rs);
  const t=b&&(Number.isFinite(b.s)?b.s:b.d);if(!c||!(c.c>=0)||!Number.isFinite(t))return null;const L=gdNear(c.c,t);return L.length?L[0][0]:null;}
/* where a nation stands on the map (its own record or another's, as the Warehouse finds it) */
function gdIdx(n,T){try{if(b1Mine(n))return T.byId[myId()];const i=T.list.findIndex(x=>x.n===n||(x.n.seed===n.seed&&x.n.founded===n.founded&&x.n.name===n.name));return i<0?undefined:i;}catch(e){return undefined;}}
/* a Gold Mine's state: 'build' (going up), 'dig' (r bars a day), 'lost' (its city or its deposit's hex not held), 'out'
   (its deposit has run out) or 'none' (no deposit found for it) */
function gdState(c,b,now,T,mi){
  const d=gdOfMine(c,b);if(!d)return {st:'none'};if(!(b.d<=now))return {st:'build',d};if(now>=d.e)return {st:'out',d};
  if(T&&(mi===undefined||T.owner[d.c]!==mi||T.owner[c.c]!==mi))return {st:'lost',d};
  return {st:'dig',d,r:GD_RATE*(1+cxUps(b,now))};
}
const gdMines=n=>{const out=[];if(n&&!n.npc)for(const c of cityList(n))for(const b of (c&&c.b)||[])if(b&&b.k==='goldmine')out.push([c,b]);return out;};
/* the bars a nation's mines dug between t0 and t1: each from when it was finished to when its deposit ran out, a bar a day
   and one more for each upgrade block, as the blocks were at each moment; only while the nation holds the city and the
   deposit's hex (as T has them now) */
function gdDug(n,t0,t1,T,mi){
  if(!n||n.npc||!(t1>t0))return 0;let v=0;
  for(const [c,b] of gdMines(n)){
    if(!Number.isFinite(b.d))continue;const d=gdOfMine(c,b);if(!d)continue;
    if(T&&(mi===undefined||T.owner[d.c]!==mi||T.owner[c.c]!==mi))continue;
    const a=Math.max(t0,b.d,Number.isFinite(b.rs)?b.rs:0),z=Math.min(t1,d.e);if(!(z>a))continue;
    const e=cxBldExtras(b,a),cut=[a,z];if(e.uu&&e.uu.d>a&&e.uu.d<z)cut.push(e.uu.d);for(const q of e.uq||[])if(q&&q.d>a&&q.d<z)cut.push(q.d);
    cut.sort((x,y)=>x-y);for(let i=0;i+1<cut.length;i++){const s=cut[i],f=cut[i+1];if(f>s)v+=GD_RATE*(1+cxUps(b,(s+f)/2))*(f-s)/DAY;}
  }
  return v;
}
function gdHeld(n){const a=n&&n.au;return a&&Number.isFinite(a.v)&&Number.isFinite(a.t)?a:null;}
function gdTerr(n){try{const T=territory();return {T,mi:gdIdx(n,T)};}catch(e){return {T:null,mi:undefined};}}
/* the gold a nation holds now, and the bars a day its mines dig now */
function goldNow(n,now){now=now||Date.now();const a=gdHeld(n);if(!a)return 0;if(n.npc)return a.v;const {T,mi}=gdTerr(n);return Math.min(GD_MAX_V,a.v+gdDug(n,a.t,now,T,mi)+gdTownDug(n,a.t,now,T,mi));}
function goldRate(n,now){now=now||Date.now();const {T,mi}=gdTerr(n);let r=0;for(const [c,b] of gdMines(n)){const s=gdState(c,b,now,T,mi);if(s.st==='dig')r+=s.r;}
  if(typeof gtRate==='function'&&T&&mi!==undefined)try{const id=T.list[mi].id;r+=gtRate(n,now,T,mi,id)+gtShareRate(id,now,T);}catch(e){}return r;}
/* what the nation's gold towns dug between t0 and t1, and its half of what allies' towns dug on its land (gold towns) */
function gdTownDug(n,t0,t1,T,mi){if(typeof gtDug!=='function'||!T||mi===undefined||!(t1>t0))return 0;try{const id=T.list[mi].id;return gtDug(n,t0,t1,T,mi,id)+gtShareIn(id,t0,t1,T);}catch(e){return 0;}}
const goldShown=n=>!!n&&!n.npc&&(!!gdHeld(n)||gdMines(n).length>0);
/* every save: the bars dug since the last, from the record as it was before (a mine dismantled in this save still dug
   until now), then what rareAdd asked of this save (a market reservation, a delivery), never below nothing; a record
   with no gold, no mine and nothing asked gets none */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc)return [];
  /* gold towns move on first (gtTick), so a move made late still counts the bars dug since it was due. A town's legs
     are only ever added to, so the bars come from the record as it is now (gdTownDug), the mines' from the old one */
  let notes=[];if(typeof gtTick==='function')try{notes=gtTick(n,now)||[];}catch(e){notes=[];}
  const towns=typeof gtList==='function'&&(gtList(n).length>0||Array.isArray(n.gmr)&&n.gmr.length>0);
  const by=rareTake(n,'gold'),a=gdHeld(old)||gdHeld(n);if(!a&&!by&&!gdMines(n).length&&!gdMines(old).length&&!towns)return notes;
  let v=a?a.v:0;if(a&&old&&now>a.t){const {T,mi}=gdTerr(old);v+=gdDug(old,a.t,now,T,mi)+gdTownDug(n,a.t,now,T,mi);}
  v=Math.max(0,v+by);
  n.au={v:Math.min(GD_MAX_V,Math.round(v*1e4)/1e4),t:Math.max(now,a?a.t:0)};return notes;
});
NORM_HOOKS.push((n,d)=>{const a=d&&d.au;if(!a||typeof a!=='object'||Array.isArray(a))return;const v=Number(a.v),t=Number(a.t);if(Number.isFinite(v)&&v>=0&&Number.isFinite(t)&&t>0)n.au={v:Math.min(v,GD_MAX_V),t:Math.min(t,Date.now()+DAY)};});
/* rare goods at work (see RARE): what a nation holds of one now, with a change still waiting for its save; what it earns
   a day; and a change for the next save. rareAdd goes on a record about to be committed, or from a COMMIT hook that runs
   before the good's own, which lays it on after banking (rareTake) */
function rareNow(n,r,now){if(!n||!isRare(r))return 0;const F=RARE_FN[r],a=n[RARE_INFO[r].f];const v=F&&F.now?F.now(n,now):a&&Number.isFinite(a.v)?a.v:0;return Math.max(0,v+(n._rare&&+n._rare[r]||0));}
function rareRate(n,r,now){const F=RARE_FN[r];try{return F&&F.rate?F.rate(n,now):0;}catch(e){return 0;}}
function rareAdd(n,r,by){if(!n||!isRare(r)||!Number.isFinite(by)||!by)return;const o=n._rare&&typeof n._rare==='object'?n._rare:(n._rare={});o[r]=(+o[r]||0)+by;}
function rareTake(n,r){const o=n&&n._rare;if(!o||typeof o!=='object')return 0;const by=+o[r]||0;delete o[r];if(!Object.keys(o).length)delete n._rare;return Number.isFinite(by)?by:0;}
RARE_FN.gold={now:goldNow,rate:goldRate,help:'gold',bd:goldBd};

/* the building */
NEED_TXT.gold=`Needs a gold deposit within ${GD_REACH} hexes of the city, on land you hold.`;
Object.assign(BUILDINGS,{
  /* the owner's prices: 500 goods, 1,000 timber and 2,000 food, after the 20% that bMaterialCost adds to timber and food */
  goldmine:{n:'Gold Mine',c:'prod',ugx:1,need:'gold',icon:'goldmine',d:`Gold bars from a gold deposit within ${GD_REACH} hexes of the city, on land you hold: 1 a day, one more for each upgrade, 6 at gold. Each upgrade costs twice the one before. A deposit runs out after a few weeks; the mine then stands idle, to be dismantled. Gold is kept for tier III buildings and can be traded at the nation market.`,
    q:'Lanterns down the shaft at dawn, a scale that weighs to the grain, and a foreman who counts every bar twice before it goes up.',cost:{goods:500,timber:833,food:1666},h:12}
});
/* an upgrade costs twice the one before: the building's price × 2, 4, 8, 16, 32, all of it in the same materials (no
   share of the timber asked in iron); the hours as for any building */
cxUpQuote=(f=>function(n,ct,k,to,tr){const q=f.apply(this,arguments);if(k!=='goldmine'||!(to>=1))return q;const b=bCost(n,k),c={};for(const r in b)c[r]=b[r]*Math.pow(2,to);return {...q,cost:c};})(cxUpQuote);
cxUpList=(f=>function(k,to,m,tr){if(k!=='goldmine'||!(to>=1)||m)return f.apply(this,arguments);const b=bCost(null,k),c={};for(const r in b)c[r]=b[r]*Math.pow(2,to);return c;})(cxUpList);
nbUgLine=(f=>function(k,g,pol){if(k!=='goldmine')return f.apply(this,arguments);const r=GD_RATE*(1+(g|0));return `${r} gold ${r===1?'bar':'bars'} a day`;})(nbUgLine);
/* why a city cannot have one: no deposit within reach, one on land the nation does not hold, or a deposit another of its
   mines already works */
function gdNeedWhy(n,ct,now){
  const T=ct.tT||territory(),mi=T.byId[myId()],near=gdNear(ct.c,now);
  if(!near.length){let best=null;for(const d of goldDeposits(now)){const k=hexDist(ct.c,d.c);if(!best||k<best)best=k;}return NEED_TXT.gold+(best?` The nearest deposit is ${best} hexes away.`:'');}
  /* a mine works the nearest deposit in reach (gdOfMine), so that is the one that must be held */
  const [d0,k0]=near[0],o=T.owner[d0.c];
  if(o!==mi)return `The gold deposit ${k0===1?'1 hex':k0+' hexes'} from the city lies on ${o>=0?esc(T.list[o].n.name)+'’s land':'land nobody holds'}: hold its hex to mine it.`;
  for(const [c,b] of gdMines(n)){const d=gdOfMine(c,b);if(d&&now<d.e&&d.id===d0.id&&c.id!==ct.id)return {have:`The Gold Mine in ${cityLabel(n,c)} already works this deposit.`};}
  if(typeof gtTaken==='function'){const tk=gtTaken(d0,T,now,null);if(tk&&tk.k==='town')return `The gold town ${tk.nm}${tk.x.id!==myId()?' of '+esc(tk.x.n.name):''} works the gold deposit ${k0===1?'1 hex':k0+' hexes'} from the city.`;}
  return '';
}
bldProblemX=(f=>function(n,ct,key){
  if(key==='goldmine'&&!(ct.done.includes(key)||ct.prog.some(b=>b.k===key))){const w=gdNeedWhy(n,ct,Date.now());if(w)return typeof w==='string'?{k:'need',t:w}:{k:'have',t:w.have};}
  return f.apply(this,arguments);})(bldProblemX);
cxfCould=(f=>function(n,ct,k){if(k==='goldmine'&&!gdNear(ct.c,Date.now()).length)return false;return f.apply(this,arguments);})(cxfCould);
/* its row on the Buildings tab: what it digs and for how long, or why it stands idle, with Dismantle once it has run out */
function gdRowHtml(ct,now){
  const c=ct.rec,b=c&&(c.b||[]).find(x=>x.k==='goldmine');if(!b)return '';
  const T=ct.tT||territory(),mine=ct.fid===myId(),mi=T.byId[ct.fid],s=gdState(c,b,now,T,mi);
  const far=s.d?hexDist(ct.c,s.d.c):0,where=s.d?(far?`the deposit ${far===1?'1 hex':far+' hexes'} away`:'the deposit under the city'):'its deposit';
  const dm=mine?` <button class="linkish small" data-act="ct-demo-ask" data-id="${esc(ct.id)}" data-k="goldmine">Dismantle…</button> Nothing comes back.`:'';
  if(s.st==='dig')return `<b>+${s.r} gold ${s.r===1?'bar':'bars'}</b> a day from ${where}, which runs out in ${esc(fmtDur(s.d.e-now))}.`;
  if(s.st==='lost')return `<b class="gd-idle">Idle:</b> ${T.owner[c.c]!==mi?'the city is not held.':`${where} lies on land you no longer hold.`} It runs out in ${esc(fmtDur(s.d.e-now))}.`;
  const rs=mine?gdResinkSpot(S.nation,ct,now):null,rsb=rs?` <button class="btn sm" data-act="gd-resink" data-id="${esc(ct.id)}">Re-sink the shaft: ${esc(costText(gdResinkCost(S.nation)))}</button> It digs the deposit ${rs[1]===1?'1 hex':rs[1]+' hexes'} away and keeps its upgrades.`:'';
  if(s.st==='out')return `<b class="gd-idle">Idle: ${where} has run out.</b>${rsb}${dm}`;
  return `<b class="gd-idle">Idle: no gold deposit within reach.</b>${rsb}${dm}`;
}
bldLead=(f=>function(ct,k){if(k!=='goldmine')return f.apply(this,arguments);try{const h=gdRowHtml(ct,Date.now());if(h)return {h,d:true};}catch(e){}return f.apply(this,arguments);})(bldLead);
bldRow=(f=>function(ct,b,mine,now){const h=f.apply(this,arguments);return (b&&(b.k||b))==='goldmine'?h.replace('>Demolish</button>','>Dismantle: nothing comes back</button>'):h;})(bldRow);
/* a mine whose deposit has run out takes no more upgrades: it is only to be dismantled */
function gdSpent(ct,now){try{const c=ct&&ct.rec,b=c&&(c.b||[]).find(x=>x.k==='goldmine');if(!b||!(b.d<=now))return false;const s=gdState(c,b,now,null);return s.st==='out'||s.st==='none';}catch(e){return false;}}
cxUpProblem=(f=>function(n,ct,k,st,now){if(k==='goldmine'&&gdSpent(ct,now||Date.now()))return 'Its gold deposit has run out: dismantle it instead.';return f.apply(this,arguments);})(cxUpProblem);
cxLvBits=(f=>function(ct,k,mine,now){if(k==='goldmine'&&gdSpent(ct,now||Date.now()))return '';return f.apply(this,arguments);})(cxLvBits);
/* the bell: a pinned notice for each mine whose deposit has run out, until it is dismantled */
NOTIF_K.gold='Bureau of Mines';
function gdBell(n,now){
  if(!n||n.npc||OBS||n!==S.nation)return [];const out=[];let T;try{T=territory();}catch(e){return out;}const mi=T.byId[myId()];if(mi===undefined)return out;
  for(const [c,b] of gdMines(n)){if(!(b.d<=now)||T.owner[c.c]!==mi)continue;const s=gdState(c,b,now,T,mi);
    if(s.st==='out'||s.st==='none'){let rs=null;try{rs=gdResinkSpot(n,{id:c.id,c:c.c,rec:c,tT:T},now);}catch(e){}
      out.push({k:'gold',kl:'Bureau of Mines',txt:rs?`The gold deposit by ${cityLabel(n,c)} has run out. Another lies ${rs[1]===1?'1 hex':rs[1]+' hexes'} away: re-sink the shaft for ${costText(gdResinkCost(n))} and the Gold Mine keeps its upgrades.`:`The gold deposit by ${cityLabel(n,c)} has run out, and its Gold Mine stands idle. Dismantle it to free the block; nothing comes back.`,cx:c.id,tab:'b',go:'cities'});}}
  return out;
}
notifItems=(f=>function(now){const r=f.apply(this,arguments);try{if(!ntfMuted('gold'))r.pin.push(...gdBell(S.nation,now||Date.now()));}catch(e){}return r;})(notifItems);
/* re-sinking the shaft (7 Dec 2026, gold towns idea 22): a Gold Mine whose deposit has run out may switch to another
   free deposit within GD_REACH of its city, on land the nation holds, for GD_RESINK of its building price, keeping its
   upgrades. b.rs is when, b.rd the deposit; gdOfMine reads them, and gdDug counts from b.rs. The save that re-sinks it
   banks the old deposit's last bars first, from the record as it was. */
const GD_RESINK=0.25;
function gdResinkCost(n){const b=bCost(n,'goldmine'),o={};for(const r in b)o[r]=Math.max(1,Math.round(b[r]*GD_RESINK));return o;}
/* the deposit a city's spent mine could re-sink to now: [deposit, hexes], or null */
function gdResinkSpot(n,ct,now){
  const c=ct&&ct.rec,b=c&&(c.b||[]).find(x=>x.k==='goldmine');if(!b||!(b.d<=now))return null;const s=gdState(c,b,now,null);if(s.st!=='out'&&s.st!=='none')return null;
  const T=ct.tT||territory(),mi=T.byId[myId()];if(mi===undefined||T.owner[ct.c]!==mi)return null;
  for(const [d,k] of gdNear(ct.c,now)){if(T.owner[d.c]!==mi)continue;if(typeof gtTaken==='function'&&gtTaken(d,T,now,null))continue;if(gdMines(n).some(([c2,b2])=>{const q=gdOfMine(c2,b2);return q&&q.id===d.id;}))continue;return [d,k];}
  return null;
}
function gdResink(cid){
  const now=Date.now(),n0=S.nation,T=territory(),ct=cityState(T).all.find(x=>x.fid===myId()&&x.id===cid),rs=ct?gdResinkSpot(n0,ct,now):null;
  if(!rs){toast('No free gold deposit lies within reach of this city on your land.');return false;}
  const cost=gdResinkCost(n0),miss=lacking(cost,stockNow(n0,now));if(miss.length){toast(`You need ${list(miss)} more.`);return false;}
  const n=ensureCities(clone(n0)),c=n.cities.find(x=>x.id===cid),b=c&&(c.b||[]).find(x=>x.k==='goldmine');if(!b)return false;
  const st=stockNow(n0,now);for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;b.rs=now;b.rd=rs[0].id;
  commit(n);render();toast(`The shaft is re-sunk: the Gold Mine in ${cityLabel(n,c)} digs the deposit ${rs[1]===1?'1 hex':rs[1]+' hexes'} away, at its old rate.`);return true;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="gd-resink"]');if(!el||!S.nation)return;e.preventDefault();gdResink(el.dataset.id);});
/* a re-sunk mine keeps b.rs and b.rd through every save */
NORM_HOOKS.push((n,d)=>{try{const D=new Map();for(const c of (d&&Array.isArray(d.cities)?d.cities:[]))for(const b of (c&&c.b)||[])if(b&&b.k==='goldmine')D.set(c.id,b);
  for(const c of n.cities||[])for(const b of (c&&c.b)||[]){if(!b||b.k!=='goldmine')continue;delete b.rs;delete b.rd;const o=D.get(c.id);
    if(o&&Number.isFinite(+o.rs)&&+o.rs>0&&typeof o.rd==='string'&&/^\d{1,2}\.\d{1,5}$/.test(o.rd)){b.rs=+o.rs;b.rd=o.rd;}}}catch(e){}});

/* on the map: a gold ingot on a soft glow, drawn in screen pixels under the cities (the 'screen' stage), GD_PX to 24
   pixels across however far the map is zoomed; close up it sits in the hex's lower right, so one under a city shows */
const GD_PX=13;
function gdGlyphs(M){
  const {g,s,ox,oy,w,h}=M;let D;try{D=goldDeposits(Date.now());}catch(e){return;}if(!D.length)return;
  const hx=HEX_W*s,W=clamp(hx*0.55,GD_PX,24),k=W/9.4,dx=hx>=24?hx*0.24:0,dy=hx>=24?hx*0.2:0;
  for(const d of D){const x=MAP.cx[d.c]*s+ox+dx,y=MAP.cy[d.c]*s+oy+dy;if(x<-W||y<-W||x>w+W||y>h+W)continue;
    g.save();g.translate(x,y);g.scale(k,k);
    g.beginPath();g.arc(0,0.4,6.8,0,Math.PI*2);g.fillStyle='rgba(255,206,64,.34)';g.fill();
    g.beginPath();g.moveTo(-4.7,2.6);g.lineTo(4.7,2.6);g.lineTo(3.1,-1.7);g.lineTo(-3.1,-1.7);g.closePath();g.fillStyle='#d9a514';g.fill();
    g.strokeStyle='#5c3f05';g.lineWidth=1.2/k;g.lineJoin='round';g.stroke();
    g.beginPath();g.moveTo(-3.1,-1.7);g.lineTo(3.1,-1.7);g.lineTo(2.3,-0.4);g.lineTo(-2.3,-0.4);g.closePath();g.fillStyle='#fbe48a';g.fill();
    g.restore();}
}
MAP_LAYERS.push({stage:'screen',kinds:['main','visit','found'],draw:gdGlyphs});
const GD_ICO='<svg class="lg-t" width="20" height="15" viewBox="0 0 20 15" aria-hidden="true"><circle cx="10" cy="8" r="6.6" fill="rgba(255,206,64,.35)"/><path d="M4.5 11h11l-1.9-5h-7.2Z" fill="#d9a514" stroke="#5c3f05" stroke-width="1" stroke-linejoin="round"/><path d="M6.4 6h7.2l-.9 1.5H7.3Z" fill="#fbe48a"/></svg>';
MAP_LEGEND.push(()=>`<span class="lg">${GD_ICO}Gold deposit</span>`);
/* what a deposit means for the player: how long it lasts, who holds it, and whether a city of theirs reaches it */
function gdSays(d,T,now){
  const left=`Runs out in ${fmtDur(d.e-now)}.`,mi=T.byId[myId()],o=T.owner[d.c];
  let work='';try{for(let i=0;i<T.list.length&&!work;i++){const x=T.list[i];if(x.npc)continue;for(const [c,b] of gdMines(x.n)){const q=gdOfMine(c,b);if(q&&q.id===d.id&&b.d<=now&&T.owner[c.c]===i){work=` Worked by the Gold Mine in ${cityLabel(x.n,c)}.`;break;}}}}catch(e){}
  if(o<0)return `${left} Unclaimed: hold its hex, with a city of yours within ${GD_REACH} hexes, to mine it.`;
  if(o!==mi)return `${left} On ${T.list[o].n.name}’s land.${work}`;
  if(work)return left+work;
  let city=null;try{for(const ct of cityState(T).all)if(ct.fid===myId()&&T.owner[ct.c]===mi&&hexDist(ct.c,d.c)<=GD_REACH&&gdNear(ct.c,now).some(([x])=>x.id===d.id)){city=ct;break;}}catch(e){}
  return city?`${left} ${city.nm} is within reach: build a Gold Mine there.`:`${left} No city of yours lies within ${GD_REACH} hexes.`;
}
inspectFacts=(f=>function(T,cell,noHead){const h=f.apply(this,arguments);try{const now=Date.now(),d=MAP.T[cell]>=2?gdAt(cell,now):null;if(d)return h.replace(/<\/dl>$/,`<div><dt>Gold deposit</dt><dd>${esc(gdSays(d,T,now))}</dd></div></dl>`);}catch(e){}return h;})(inspectFacts);
MAP_TIP.push(({kind,cell})=>{if(cell<0||kind==='mini'||MAP.T[cell]<2)return '';const now=Date.now(),d=gdAt(cell,now);return d?`Gold deposit, ${fmtDur(d.e-now)} left`:'';});

/* gold beside the stockpile on the Cities page: bars held, bars a day, and no limit */
STK_ICON.gold='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18.5h18l-3-7H6Z"/><path d="M7.5 11.5 9 7.5h6l1.5 4"/></svg>';
/* a small square for each rare good beside the five materials (the owner: "add a small square next to the other
   materials") on every stockpile bar: the goods bar (c3Strip), and the Cities page's slim bar and build tab's mini bar.
   Every player nation sees it, a mine or not, so gold is there to be found; it opens a card of its own (rareBdHTML). */
const rareShown=n=>!!n&&!n.npc&&cellOf(n.loc)>=0;
function rareTitle(n,r,now){const v=rareNow(n,r,now),d=rareRate(n,r,now),I=RARE_INFO[r];return `${RES_INFO[r][0]}: ${fmtStock(v)} ${v===1?I.one:I.many}${d>0?`, +${fmtAmt(d)} a day`:''}. No storage limit. See more`;}
const rareB=(n,r,now)=>`<b data-live="rare" data-r="${r}">${fmtStock(rareNow(n,r,now))}</b>`;
function rareStripSq(n,now){return `<span class="stk-rare" role="group" aria-label="Rare goods">${RARE.map(r=>`<button type="button" class="stk-sq stk-${r}" data-act="res-bd" data-r="${r}" aria-haspopup="dialog" title="${esc(rareTitle(n,r,now))}"><span class="stk-sq-ic" aria-hidden="true">${STK_ICON[r]}</span>${rareB(n,r,now)}<span class="stk-sq-l">${esc(RES_INFO[r][0])}</span></button>`).join('')}</span>`;}
const rareSlimSq=(n,now)=>RARE.map(r=>`<button type="button" class="cx-ss-r cx-ss-sq stk-${r}" data-act="res-bd" data-r="${r}" aria-haspopup="dialog" title="${esc(rareTitle(n,r,now))}">${resIco(r,'s')}<span class="u-sr">${esc(RES_INFO[r][0])} </span>${rareB(n,r,now)}<small>${(d=>d>0?'+'+fmtAmt(d)+'/day':'no limit')(rareRate(n,r,now))}</small></button>`).join('');
const rareMiniSq=(n,now)=>RARE.map(r=>`<button type="button" class="cx-mn cx-mn-sq stk-${r}" data-act="res-bd" data-r="${r}" aria-haspopup="dialog" title="${esc(rareTitle(n,r,now))}">${resIco(r,'s')}<span class="u-sr">${esc(RES_INFO[r][0])} </span>${rareB(n,r,now)}</button>`).join('');
c3Strip=(f=>function(n,now){const h=f.apply(this,arguments);try{if(!h||!rareShown(n))return h;const R='<div class="stk-row">',i=h.indexOf(R),j=i<0?-1:h.indexOf('</div>',i);if(j<0)return h;
  return h.slice(0,i)+'<div class="stk-row stk-has-r">'+h.slice(i+R.length,j)+rareStripSq(n,now||Date.now())+h.slice(j);}catch(e){return h;}})(c3Strip);
cxStockSlim=(f=>function(n,now){const h=f.apply(this,arguments);try{if(rareShown(n))return h.replace(/<\/div>$/,`<span class="cx-ss-rare"><span class="gd-sep" aria-hidden="true"></span>${rareSlimSq(n,now||Date.now())}</span></div>`);}catch(e){}return h;})(cxStockSlim);
cxMiniStock=(f=>function(n){const h=f.apply(this,arguments);try{if(rareShown(n))return h.replace(/<\/div>$/,`<span class="gd-sep" aria-hidden="true"></span>${rareMiniSq(n,Date.now())}</div>`);}catch(e){}return h;})(cxMiniStock);
/* the squares keep count as the stockpile does */
setInterval(()=>{try{if(!S.nation||document.hidden)return;const els=document.querySelectorAll('[data-live="rare"]');if(!els.length)return;const now=Date.now(),v={};
  els.forEach(el=>{const r=el.dataset.r;if(!isRare(r))return;if(!(r in v))v[r]=rareNow(S.nation,r,now);el.textContent=fmtStock(v[r]);});}catch(e){}},10000);
/* a rare good's card, from its square: what is held and earned, what the market holds back, and where to trade it */
function rareBdHTML(n,r){
  const now=Date.now(),I=RARE_INFO[r],F=RARE_FN[r]||{},nm=RES_INFO[r][0],v=rareNow(n,r,now),d=rareRate(n,r,now),u=q=>q===1?I.one:I.many;
  const held=mkEntries(n).filter(e=>e.resource===r).reduce((a,e)=>a+e.amount,0);
  let body='';try{body=F.bd?F.bd(n,now):'';}catch(e){body='';}
  return `<div class="rbd-modal" role="dialog" aria-modal="true" aria-labelledby="rbd-h"><button type="button" class="rbd-scrim" data-act="rbd-close" aria-label="Close" tabindex="-1"></button>
    <div class="rbd-sheet"><button type="button" class="rbd-x linkish small" data-act="rbd-close" id="rbd-x">Close</button>
    <p class="eyebrow">Rare goods</p><h2 class="rbd-h" id="rbd-h">${resIco(r)}${esc(nm)}</h2>
    <p class="rbd-sum"><b>${fmtStock(v)}</b> ${u(v)} held, with no storage limit${d>0?`, gaining <b>${fmtAmt(d)}</b> a day`:''}.${held?` ${fmtStock(held)} more ${u(held)} reserved at the nation market.`:''}</p>${body}
    <p class="rbd-note">${esc(cap1(resName(r)))} can be traded with other nations in one-time exchanges at the nation market, and never at the Bureau’s market. It cannot be raided.</p>
    <div class="row" style="margin-top:14px"><button type="button" class="linkish small" data-act="rare-mk" data-r="${r}">Trade ${esc(resName(r))} at the nation market</button>${F.help?`<button type="button" class="linkish small" data-act="go" data-v="help" data-dl="sel:help:#help-${F.help}">How ${esc(resName(r))} works</button>`:''}</div></div></div>`;
}
/* gold's part of the card: each Gold Mine and how it stands */
function goldBd(n,now){
  const ms=gdMines(n);if(!ms.length)return `<p class="rbd-note">No Gold Mine yet. One goes up in a city with a gold deposit within ${GD_REACH} hexes, on land you hold: look for the gold bars on the map.</p>`;
  const {T,mi}=gdTerr(n);
  const rows=ms.map(([c,b])=>{const s=gdState(c,b,now,T,mi),v=s.st==='dig'?`+${fmtAmt(s.r)} a day, ${fmtDur(s.d.e-now)} left`:s.st==='build'?'Being built':s.st==='lost'?'Idle: land not held':'Idle: run out';return `<tr><td>${esc(cityLabel(n,c))}</td><td>${esc(v)}</td></tr>`;}).join('');
  return `<h3 class="rbd-sec">Gold Mines</h3><table class="rbd-t">${rows}<tr class="rbd-tot"><td>Dug a day</td><td>${rbdNum(goldRate(n,now))}</td></tr></table>`;
}
rbdHTML=(f=>function(n,r){return isRare(r)?rareBdHTML(n,r):f.apply(this,arguments);})(rbdHTML);
rbdShow=(f=>function(r){if(!isRare(r))return f.apply(this,arguments);if(!S.nation)return;let el=document.getElementById('rbd-root');
  if(!el){el=document.createElement('div');el.id='rbd-root';document.body.appendChild(el);}
  rbdOpen=r;el.innerHTML=rbdHTML(S.nation,r);const x=document.getElementById('rbd-x');if(x)x.focus();})(rbdShow);
/* "Trade gold at the nation market": Trade › Market, with gold offered in the form */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="rare-mk"]');if(!el||!S.nation||!isRare(el.dataset.r))return;
  MK.gv=el.dataset.r;if(MK.wv===MK.gv)MK.wv=MK_FORM.wv;TRV.want='market';go('trade');requestAnimationFrame(()=>{const m=document.getElementById('nation-market');if(m)m.scrollIntoView({block:'start'});});});
/* a posted offer sets the whole form back, gold chosen included (mkFormReset in mkPrepare) */

/* the Cities page's picture of it, and its icon: a headframe over the shaft, a shed and a pile of bars */
Object.assign(DC_GLYPH,{
  goldmine:{w:5.6,h:3.9,f:(q,x)=>{q.box('face',x,2.0,1.3,{flat:1});q.rect('roof',x-0.1,-1.55,2.2,0.25);q.rect('cut',x+0.7,-0.8,0.6,0.8);
    q.ln('ink',0.18,[[x+2.6,0],[x+3.6,-3.4]],[[x+4.6,0],[x+3.6,-3.4]],[[x+2.95,-1.2],[x+4.25,-1.2]]);q.rect('back',x+3.25,-3.85,0.7,0.7,{ol:1});
    q.poly('fire',[[x+4.7,0],[x+5.6,0],[x+5.35,-0.45],[x+4.95,-0.45]],{ol:1});}}
});
Object.assign(BLD_ICO,{goldmine:'<path d="M3.5 20.5h17"/><path d="M5.5 20.5 10 6l4.5 14.5M7.4 14.5h5.2"/><circle cx="10" cy="5.5" r="1.8"/><path d="M15 20.5l1.2-3h3.6l1.2 3"/>'});
HELP_EXT.push({k:'gold',t:'Gold deposits and the Gold Mine',body:()=>`<p>Every region always has <b>${GD_N} gold deposits</b>, drawn on the map as a gold bar. Each one runs out after ${GD_LIFE[0]} to ${GD_LIFE[1]} days, and the moment it does a new one appears somewhere else on the map. Hills and mountains hold gold more often than flat land. Select a deposit's hex to see how long it has left and who holds it.</p>
  <p><b>The Gold Mine</b> goes up in a city with a deposit within ${GD_REACH} hexes, on land you hold, for ${esc(costText(bCost(S.nation,'goldmine')))}. It digs <b>1 gold bar a day</b>, and one more for each of its five upgrades: <b>6 a day at gold</b>. Each upgrade costs twice the one before, so the last ones need a large stockpile and Warehouses to hold it. The mine digs while you hold both its city and the deposit's hex.</p>
  <p>When its deposit runs out, the mine stands idle and the bell tells you. If another free deposit lies within ${GD_REACH} hexes of the city, on land you hold, you may <b>re-sink the shaft</b> for a quarter of the mine’s price: it digs the new deposit and keeps its upgrades. Otherwise dismantle it from its row on the Cities page to free the block. Nothing comes back.</p>
  <p>No city near the gold? A <b>gold town</b> stands on the deposit itself and follows the gold from one deposit to the next (see Gold towns).</p>
  <p><b>Gold</b> has no storage limit and cannot be raided. It sits in a small square beside the five materials on every stockpile bar; tap it to see your mines. Trade it with other nations in one-time exchanges at the nation market (Trade › Market). It is kept for <b>tier III</b> buildings.</p>`});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.GOLD={RARE,isRare,rareNow,rareRate,rareAdd,rareTake,qtyName,mkTerms,mkEntry,mkReserve,mkView,MK,c3Strip,cxStockSlim,cxMiniStock,rbdShow,goldDeposits,gdLaneAt,gdNear,gdOfMine,gdState,gdDug,goldNow,goldRate,gdBell,gdNeedWhy,gdSays,gdRowHtml,inspectFacts,cityState,territory,myId,buildProblem,cxUpQuote,cxUpList,cxUpProblem,bCost,stockNow,MAP,centerMain};}catch(e){}
/* ── gold towns (2026-12-07, the owner: "a small gold town, cost a bit of goods/timber/food and oil, whenever a gold
   deposit spawns within the territory and once the gold is finished the town moves on"; then "build everything as you
   said", the ideas in gold-town-ideas.md). A Gold Mine needs a city within GD_REACH hexes of a deposit, so gold cost a
   city: a gold town needs none. It stands on the deposit's own hex, on land the nation holds, and counts toward no city
   limit (it is no city: no blocks, no district, no land).
   A nation has one, and one more at each step of GT_POP (gtMax): five from 100 million people. Each is a record in n.gt: {id, nm (its name), f (founded),
   u (its upgrades: [{s, d}], the level from each d on), fo (1: "Follow the gold", it chooses on its own), w (deposits it
   worked out before its oldest leg kept), ls (when its hex was first seen held by another), L (its legs)}. A leg is one
   stay: {c (the hex), dp (the deposit's id, '' while it waits for a strike), s (when it set off, or was founded), a (when
   it arrived, or was set up), z (when it left), x (1: it stayed until the deposit ran out), b (bars it dug there, once it
   left), on (the id of the nation whose land it is, under mining rights)}. Legs are only ever added, and a closed one
   is never changed, so the gold a town dug between two moments follows from its legs alone (gtDug), whichever save
   counts it: every save banks from the last one's moment (n.au.t) to now, with the legs as they now stand.
   Digging: GT_RATE[level] bars a day, GT_HAND more for each deposit the town has worked out (old hands), at most GT_MAXR;
   times the gold rush edict's choice (gtMult); half of it under mining rights (the other half to the land's holder).
   While it digs it eats GT_UPKEEP a day (gtEcon). When its deposit runs out it moves to the nearest free deposit it may
   work (gtSpots), GT_HEX_H hours a hex (half along roads) and GT_OIL_HEX oil a hex; with two or more to choose from and
   "Follow the gold" off, it waits GT_PICK hours for the player to choose. With none, it waits where it is, eating
   nothing, and sets off the moment one appears. Taken by another nation, it stops; after GT_FLEE hours it flees. ── */
const GT_COST={goods:150,timber:240,food:360,oil:80},GT_SETUP=6*3600e3,GT_RATE=[0.5,1,1.5],GT_HAND=0.25,GT_MAXR=2,GT_UPKEEP={food:3,oil:1};
const GT_UP=[{cost:{goods:300,timber:120,oil:160},h:6},{cost:{goods:600,timber:240,oil:320},h:12}],GT_LV=['Camp','Town','Boomtown'];
const GT_HEX_H=3600e3,GT_OIL_HEX=2,GT_PICK=12*3600e3,GT_FLEE=24*3600e3,GT_GHOST=7*DAY,GT_HUNCH=2*DAY,GT_HUNCH_R=2,GT_SHARE=0.5,GT_KEEP=8,GT_NAME_MAX=30;
/* a span of time: days and hours past two days (a deposit's life, a long road), else as everywhere else */
const gtDur=ms=>ms>=2*DAY&&typeof fmtWait==='function'?fmtWait(ms):fmtDur(ms);
const GT_NAMES=['Lucky Strike','Glitter Gulch','Last Chance','Shovel Hill','Nugget Flats','Fool’s Hope','Pan Hollow','Bright Creek','Sluice Bend','Dustpan','Goldfinch Rise','Pickaxe Ridge','Assayer’s Rest','Golden Fleece','Grubstake','Panhandle','Sunny Seam','Payday','Motherlode','Little Klondike','Prosper Gap','Yellowjacket','Shiny Penny','Tin Cup','Eureka Flats','Two Bits','Hopeful','Glint','Bonanza','Gilded Elbow'];
/* the people (millions) a nation needs for its second, third, fourth and fifth town (the owner, 12 Dec 2026; a second
   came at 50 million before) */
const GT_POP=[25,50,75,100],GT_MAX=GT_POP.length+1,GT_ORD=['first','second','third','fourth','fifth'],GT_NUMW=['no','one','two','three','four','five'];
const GT_RUSH={open:{m:1.5,t:'Open claims'},charter:{m:1,t:'Chartered company'},licence:{m:0.75,t:'Licence fees'}};
/* a nation's towns, each well formed */
function gtList(n){const a=n&&!n.npc&&Array.isArray(n.gt)?n.gt:[];return a.filter(t=>t&&typeof t==='object'&&Array.isArray(t.L)&&t.L.length&&t.L.every(l=>l&&l.c>=0));}
const gtLeg=t=>t.L[t.L.length-1];
/* a deposit by its id, as it stood at time t (null if the lane held another then) */
const gtDep=(dp,t)=>gdById(dp,t);
/* the deposit a leg works: as it stood when the town set off for it, or arrived */
function gtLegDep(l){return l&&l.dp?gtDep(l.dp,l.s)||gtDep(l.dp,l.a):null;}
/* its level at t: one for each upgrade finished by then */
function gtLv(t,at){let v=0;for(const u of t.u||[])if(u&&u.d<=at)v++;return Math.min(v,GT_RATE.length-1);}
/* deposits worked out before leg i (old hands) */
function gtHands(t,i){let v=+t.w||0;for(let j=0;j<i&&j<t.L.length;j++)if(t.L[j].x)v++;return v;}
function gtWorked(t){return gtHands(t,t.L.length);}
/* the gold rush edict's choice, from its moment on */
function gtRushOf(n){const r=n&&n.gtr;return r&&GT_RUSH[r.k]&&Number.isFinite(r.t)?r:null;}
function gtMult(n,at){const r=gtRushOf(n);return r&&at>=r.t?GT_RUSH[r.k].m:1;}
/* bars a day at t, on leg i, before any share */
function gtRateAt(n,t,i,at){return Math.min(GT_MAXR,GT_RATE[gtLv(t,at)]+GT_HAND*gtHands(t,i))*gtMult(n,at);}
/* whether a town may dig on its leg's hex: on its own nation's land, or on the land of a nation that grants it mining
   rights (gtGrants), as T has the land now. oid is the town's nation's id, mi its place in T */
function gtLandOk(l,T,mi,oid){if(!T)return true;const o=T.owner[l.c];if(o<0||o===undefined)return false;if(!l.on)return o===mi;const j=T.byId[l.on];return j!==undefined&&o===j&&gtGrants(T.list[j],oid);}
/* whether two nations share an alliance, of any kind */
function gtAllied(a,b){try{if(!a||!b||a===b)return false;const A=alliancesOf(a);return A.length>0&&alliancesOf(b).some(x=>A.includes(x));}catch(e){return false;}}
/* whether nation x ({id, n}, the land's holder) lets nation oid's towns work its deposits: it named oid, and they are
   allies */
function gtGrants(x,oid){return !!(x&&x.n&&!x.npc&&Array.isArray(x.n.gmr)&&x.n.gmr.includes(oid)&&gtAllied(x.id,oid));}
/* the bars town t of nation n dug on its legs between t0 and t1, for the town's nation (whole, or its share) or, with
   forLand, for the land's holder (the other share) */
function gtDugTown(n,t,t0,t1,T,mi,oid,forLand){
  let v=0;if(!(t1>t0))return 0;
  t.L.forEach((l,i)=>{
    if(!l.dp||(forLand&&!l.on))return;const d=gtLegDep(l);if(!d)return;
    const a=Math.max(t0,l.a),z=Math.min(t1,d.e,Number.isFinite(l.z)?l.z:Infinity);if(!(z>a))return;
    if(!gtLandOk(l,T,mi,oid))return;
    const sh=l.on?GT_SHARE:1,cut=[a,z];for(const u of t.u||[])if(u&&u.d>a&&u.d<z)cut.push(u.d);const r=gtRushOf(n);if(r&&r.t>a&&r.t<z)cut.push(r.t);
    cut.sort((x,y)=>x-y);for(let k=0;k+1<cut.length;k++){const s=cut[k],f=cut[k+1];if(f>s)v+=gtRateAt(n,t,i,(s+f)/2)*sh*(regNow(f)-regNow(s))/DAY;}
  });
  return v;
}
function gtDug(n,t0,t1,T,mi,oid){let v=0;for(const t of gtList(n))v+=gtDugTown(n,t,t0,t1,T,mi,oid,false);return v;}
/* what the land's holder (nation id lid) earns from other nations' towns working its land under mining rights */
function gtShareIn(lid,t0,t1,T){
  let v=0;if(!T||!(t1>t0))return 0;
  T.list.forEach((x,j)=>{if(x.npc||x.id===lid)return;for(const t of gtList(x.n))if(t.L.some(l=>l.on===lid))v+=gtDugTown(x.n,t,t0,t1,T,j,x.id,true);});
  return v;
}
/* where a town stands now: {st, l (its leg), d (its deposit), r (bars a day, its own share), p (the leg before, while
   it travels)}. st: 'setup' (being set up), 'travel', 'dig', 'lost' (its hex held by another), 'out' (its deposit has
   run out), 'wait' (no deposit to go to) */
function gtState(n,t,now,T,mi,oid){
  const i=t.L.length-1,l=t.L[i],p=i>0?t.L[i-1]:null;
  if(now<l.a)return {st:i===0?'setup':'travel',l,p,d:gtLegDep(l)};
  if(!l.dp)return {st:'wait',l};
  const d=gtLegDep(l);if(!d||now>=d.e)return {st:'out',l,d};
  if(T&&!gtLandOk(l,T,mi,oid))return {st:'lost',l,d};
  return {st:'dig',l,d,r:gtRateAt(n,t,i,now)*(l.on?GT_SHARE:1)};
}
/* the bars a day a nation's towns dig now, and what it is owed from towns on its land */
function gtRate(n,now,T,mi,oid){let r=0;for(const t of gtList(n)){const s=gtState(n,t,now,T,mi,oid);if(s.st==='dig')r+=s.r;}return r;}
function gtShareRate(lid,now,T){let r=0;if(!T)return 0;T.list.forEach((x,j)=>{if(x.npc||x.id===lid)return;for(const t of gtList(x.n)){const s=gtState(x.n,t,now,T,j,x.id);if(s.st==='dig'&&s.l.on===lid)r+=s.r;}});return r;}
/* who works a deposit: any nation's Gold Mine (gdOfMine), or any nation's town on its way to it or digging it (but
   skip, the town asking); null if nobody. self {id, n}: that nation's record as it is being changed, read in place of
   the saved one (so a town that has just moved in this same tick holds its new deposit) */
function gtTaken(d,T,now,skip,self){
  if(!d||!T)return null;
  for(let j=0;j<T.list.length;j++){const x=T.list[j];if(x.npc)continue;const xn=self&&self.n&&x.id===self.id?self.n:x.n;
    for(const [c,b] of gdMines(xn)){const q=gdOfMine(c,b);if(q&&q.id===d.id)return {k:'mine',x,nm:cityLabel(xn,c)};}
    for(const t of gtList(xn)){if(t===skip)continue;const l=gtLeg(t);if(l.dp===d.id&&!Number.isFinite(l.z))return {k:'town',x,t,nm:t.nm};}}
  return null;
}
/* where a nation's town may go or be founded at time now: free deposits on its own land ('own'), on an ally's that
   grants it mining rights ('rights', on: that nation's id), or on a hex nobody holds beside its land ('claim', a land
   credit takes it); each with its distance from hex `from` (or 0). Nearest first. */
function gtSpots(n,now,T,mi,oid,skip,from){
  const out=[];if(!T||mi===undefined)return out;
  for(const d of goldDeposits(now)){
    if(gtTaken(d,T,now,skip,{id:oid,n}))continue;const o=T.owner[d.c];let s=null;
    if(o===mi)s={d,how:'own'};
    else if(o>=0){const x=T.list[o];if(x&&gtGrants(x,oid))s={d,how:'rights',on:x.id};}
    else{for(let k=0;k<6;k++){const j=MAP.nbr[d.c*6+k];if(j>=0&&T.owner[j]===mi){s={d,how:'claim'};break;}}}
    if(!s)continue;s.k=from>=0?hexDist(from,d.c):0;s.h=from>=0?gtTravel(from,d.c,T,mi):0;
    if(now+s.h>=d.e)continue;out.push(s);
  }
  return out.sort((a,b)=>a.k-b.k||a.d.k-b.d.k);
}
/* hours on the road from hex a to hex b: GT_HEX_H a hex, half that when both ends lie on one network of the nation's
   own roads, railways, bridges or tunnels (mpNets) */
/* the road, and every other span a gold town waits out, is its region's own time: a quarter of the real time in the
   Forbidden Reach (docs/forbidden-reach.md, part 0 PR 9c) */
function gtTravel(a,b,T,mi){
  const k=hexDist(a,b);let f=1;
  try{if(T&&mi!==undefined){const N=mpNets(T,mi,Date.now());if(N.on(a)&&N.on(b)&&N.netOf(a)===N.netOf(b))f=0.5;}}catch(e){}
  return regMs(Math.round(k*GT_HEX_H*f));
}
const gtOil=k=>GT_OIL_HEX*k;
/* closing a town's last leg at z: x, it stayed until the deposit ran out; b, the bars it dug there */
function gtClose(n,t,z,x,T,mi,oid){
  const l=gtLeg(t);if(Number.isFinite(l.z))return;l.z=Math.max(l.s,z);if(x)l.x=1;
  if(l.dp){const v=gtDugTown(n,t,l.a,l.z,T,mi,oid,false);l.b=Math.round(v*10)/10;}
  while(t.L.length>GT_KEEP){const o=t.L.shift();if(o&&o.x)t.w=(+t.w||0)+1;}
}
/* a new leg: to spot sp (from gtSpots), setting off at s */
function gtGoLeg(t,sp,s){const l={c:sp.d.c,dp:sp.d.id,s,a:s+sp.h};if(sp.on)l.on=sp.on;t.L.push(l);return l;}
/* a town's place in the world, worked out each save before the gold is banked (the gold hook calls it), so that a move
   made at a later save still counts the bars dug since it was due:
     out    the deposit ran out at e. With "Follow the gold" on, or one place or none to go, it decides at e; otherwise at
            e + GT_PICK, unless the player chose first (gtSend). It goes to the nearest free deposit it may work without
            a land credit, setting off at that moment, or waits where it stands from e.
     wait   it sets off for the nearest free deposit the moment one stands on land it may work.
     lost   another holds its hex: after GT_FLEE it flees to the nearest free deposit, or back to the capital to wait. It
            needs no oil to flee.
   A move costs gtOil a hex, taken from the stockpile now; without the oil the town stays put (t.no) until it has it, and
   then sets off from that moment. Returns the toasts. */
function gtTick(n,now,T){
  const out=[];if(!n||n.npc||!Array.isArray(n.gt)||!n.gt.length)return out;
  T=T||territory();const oid=myId(),mi=T.byId[oid];if(mi===undefined)return out;
  const oilHas=()=>num0(n.stock&&n.stock.oil),pay=k=>{if(!n.stock)return false;const v=gtOil(k);if(oilHas()+1e-6<v)return false;n.stock.oil=Math.round((oilHas()-v)*100)/100;return true;};
  for(const t of gtList(n)){
    const s=gtState(n,t,now,T,mi,oid),l=s.l;
    if(s.st==='lost'){
      if(!(t.ls>0)){t.ls=now;continue;}
      const z=t.ls+regMs(GT_FLEE);if(now<z)continue;
      gtClose(n,t,z,0,T,mi,oid);delete t.ls;
      const sp=gtSpots(n,z,T,mi,oid,t,l.c).filter(x=>x.how!=='claim')[0];
      if(sp){gtGoLeg(t,sp,z);out.push(`${t.nm} fled the land it lost and set off for a deposit ${gtHexes(sp.k)} away.`);}
      else{const cap=cellOf(n.loc),h=cap>=0?gtTravel(l.c,cap,T,mi):0;t.L.push({c:cap>=0?cap:l.c,dp:'',s:z,a:z+h});out.push(`${t.nm} fled the land it lost and fell back to the capital, to wait for a strike.`);}
      continue;
    }
    if(t.ls)delete t.ls;
    if(s.st==='out'){
      const e=s.d?s.d.e:l.a,sp=gtSpots(n,now,T,mi,oid,t,l.c).filter(x=>x.how!=='claim'),due=e+(t.fo||sp.length<=1?0:regMs(GT_PICK));
      if(now<due)continue;
      if(!sp.length){gtClose(n,t,e,s.d?1:0,T,mi,oid);t.L.push({c:l.c,dp:'',s:e,a:e});delete t.no;out.push(`${t.nm}’s deposit has run out and no other is free on your land: it waits for the next strike.`);continue;}
      if(!pay(sp[0].k)){if(!t.no)t.no=now;continue;}
      const go=t.no?Math.max(due,now):Math.max(due,sp[0].d.a);delete t.no;
      gtClose(n,t,e,s.d?1:0,T,mi,oid);gtGoLeg(t,sp[0],go);
      out.push(`${t.nm}’s deposit has run out. It packed up and set off for the deposit ${gtHexes(sp[0].k)} away, for ${gtOil(sp[0].k)} oil${go+sp[0].h>now?`; it arrives in ${gtDur(go+sp[0].h-now)}`:''}.`);
      continue;
    }
    if(s.st==='wait'){
      const sp=gtSpots(n,now,T,mi,oid,t,l.c).filter(x=>x.how!=='claim')[0];if(!sp)continue;
      if(!pay(sp.k)){if(!t.no)t.no=now;continue;}
      const go=t.no?now:Math.max(l.a,sp.d.a);delete t.no;
      gtClose(n,t,go,0,T,mi,oid);gtGoLeg(t,sp,go);
      out.push(`Gold struck ${gtHexes(sp.k)} from ${t.nm}: the town has packed up and set off for it${go+sp.h>now?`, arriving in ${gtDur(go+sp.h-now)}`:''}.`);
    }
  }
  return out;
}
const gtHexes=k=>k===1?'1 hex':k+' hexes';
/* whether a save would change a town now (the minute timer below saves when it would) */
function gtWants(n,now){
  try{if(!n||n.npc||!Array.isArray(n.gt)||!n.gt.length||OBS)return false;const T=territory(),oid=myId(),mi=T.byId[oid];if(mi===undefined)return false;
    for(const t of gtList(n)){const s=gtState(n,t,now,T,mi,oid);
      if(s.st==='lost'&&(!(t.ls>0)||now>=t.ls+regMs(GT_FLEE)))return true;
      if(s.st!=='lost'&&t.ls)return true;
      if(s.st==='out'||s.st==='wait'){const sp=gtSpots(n,now,T,mi,oid,t,s.l.c).filter(x=>x.how!=='claim');if(!sp.length&&s.st==='wait')continue;
        if(s.st==='out'){const e=s.d?s.d.e:s.l.a;if(now<e+(t.fo||sp.length<=1?0:regMs(GT_PICK)))continue;if(!sp.length)return true;}
        if(num0(stockNow(n,now).oil)+1e-6>=gtOil(sp[0].k))return true;if(!t.no)return true;}}
  }catch(e){}
  return false;
}
setInterval(()=>{try{if(!S.nation||document.hidden||OBS)return;const now=Date.now();if(gtWants(S.nation,now)){commit(clone(S.nation));render();}}catch(e){}},60000);
/* ── what a player does with gold towns ── */
const gtCabK=n=>{try{return cabFx(n).cost||1;}catch(e){return 1;}};
function gtCost(n){const k=gtCabK(n),o={};for(const r in GT_COST)o[r]=Math.max(1,Math.round(GT_COST[r]*k));return o;}
function gtUpCost(n,i){const U=GT_UP[i];if(!U)return null;const k=gtCabK(n),o={};for(const r in U.cost)o[r]=Math.max(1,Math.round(U.cost[r]*k));return o;}
/* how many towns a nation may have: one, and one more at each step of GT_POP */
function gtMax(n){try{const p=popNow(n,Date.now());return 1+GT_POP.filter(v=>p>=v).length;}catch(e){return 1;}}
/* the people a nation with k towns needs for one more (null at GT_MAX) */
const gtPopFor=k=>k>=1&&k<GT_MAX?GT_POP[k-1]:null;
/* how far a nation is from `need` million people: " Aurum has 23.4 million now." ('' once there, or unknown) */
function gtPopSays(n,need){try{const p=popNow(n,Date.now());return Number.isFinite(p)&&need>0&&p<need?` ${n.name||'Your nation'} has ${fmtPop(p)} now.`:'';}catch(e){return '';}}
function gtById(n,id){return gtList(n).find(t=>t.id===id)||null;}
/* a name for a new town: from GT_NAMES by the hex, never one the nation already uses */
function gtNameFor(n,cell){const used=new Set(gtList(n).map(t=>t.nm.toLowerCase()));const i=hash('gtn:'+(n.seed||n.name)+':'+cell)%GT_NAMES.length;
  for(let k=0;k<GT_NAMES.length;k++){const v=GT_NAMES[(i+k)%GT_NAMES.length];if(!used.has(v.toLowerCase()))return v;}return 'Gold Town '+(gtList(n).length+1);}
/* the spot on hex cell a town (or a new one, t null) may take now, with T and the nation's place in it */
function gtSpotAt(n,t,cell,now){const T=territory(),oid=myId(),mi=T.byId[oid];if(mi===undefined)return {T,mi,oid,sp:null,s:null};
  const s=t?gtState(n,t,now,T,mi,oid):null;return {T,mi,oid,s,sp:gtSpots(n,now,T,mi,oid,t,s?s.l.c:-1).find(x=>x.d.c===cell)||null};}
/* why a gold town cannot be founded on hex cell now ('' if it can) */
function gtFoundWhy(n,cell,now){
  if(!n||!n.name||n.npc)return 'Found your nation first.';if(cellOf(n.loc)<0)return 'Settle on the map first.';
  const have=gtList(n).length,mx=gtMax(n);if(have>=mx){const need=gtPopFor(have);
    return need?`You have ${have===1?'a gold town already':GT_NUMW[have]+' gold towns'}. A ${GT_ORD[have]} comes at ${need} million people.${gtPopSays(n,need)}`:`You have ${GT_NUMW[have]||have} gold towns, the most a nation may have.`;}
  const d=gdAt(cell,now);if(!d)return 'There is no gold deposit here.';
  const {T,sp}=gtSpotAt(n,null,cell,now),tk=gtTaken(d,T,now,null);
  if(tk)return tk.k==='mine'?`The Gold Mine in ${tk.nm} already works this deposit.`:`The gold town ${tk.nm} already works this deposit.`;
  if(!sp){const o=T.owner[cell];return o>=0?`This deposit lies on ${T.list[o].n.name}’s land, which has not granted you mining rights.`:'This deposit lies on land nobody holds, away from yours: hold its hex, or a hex beside it, first.';}
  if(now+regMs(GT_SETUP)>=d.e)return 'This deposit runs out before a town could be set up on it.';
  if(sp.how==='claim'&&landCredits(n)<1)return 'Taking this deposit’s hex needs a land credit, and you have none.';
  const miss=lacking(gtCost(n),stockNow(n,now));if(miss.length)return `You need ${list(miss)} more.`;
  return '';
}
function gtSaved(msg){render();try{if(rbdOpen==='gold'&&document.getElementById('rbd-root'))rbdShow('gold');}catch(e){}try{updateMapPanel();redrawMaps();}catch(e){}if(msg)toast(msg);}
/* founding: on a hex nobody holds, the land credit takes it first (writeClaims saves on its own) */
function gtFound(cell){
  let now=Date.now();const why=gtFoundWhy(S.nation,cell,now);if(why){toast(why);return false;}
  {const {sp}=gtSpotAt(S.nation,null,cell,now);if(sp&&sp.how==='claim'){if(!writeClaims([cell],null))return false;now=Date.now();const w=gtFoundWhy(S.nation,cell,now);if(w){toast(w);return false;}}}
  const {sp}=gtSpotAt(S.nation,null,cell,now);if(!sp)return false;
  const n=clone(S.nation),st=stockNow(S.nation,now),cost=gtCost(S.nation);for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const ids=new Set(gtList(n).map(t=>t.id));let id='1';while(ids.has(id))id=String(+id+1);
  const t={id,nm:gtNameFor(n,cell),f:now,u:[],fo:0,w:0,L:[{c:cell,dp:sp.d.id,s:now,a:now+regMs(GT_SETUP)}]};if(sp.on)t.L[0].on=sp.on;
  n.gt=(Array.isArray(n.gt)?n.gt.filter(x=>x&&typeof x==='object'):[]).concat(t);
  if(Array.isArray(n.log)){n.log.unshift({t:now,k:'gtfound',a:t.nm,b:landName(cell)});n.log=n.log.slice(0,60);}
  commit(n);gtSaved(`Prospectors are setting up ${t.nm} on the deposit. It starts digging in ${gtDur(regMs(GT_SETUP))}, half a bar a day to begin with.`);return true;
}
/* sending a town on, to the deposit on hex cell, now: once its deposit has run out, while it waits, or once its hex is
   lost */
function gtSendWhy(n,t,cell,now){
  if(!t)return 'No such town.';const {s,sp}=gtSpotAt(n,t,cell,now);if(!s)return 'Settle on the map first.';
  if(!['out','wait','lost'].includes(s.st))return s.st==='dig'?`${t.nm} is still digging. It moves on once its deposit runs out.`:`${t.nm} is on its way already.`;
  if(!sp)return 'That deposit is not free for this town.';
  if(sp.how==='claim'&&landCredits(n)<1)return 'Taking that deposit’s hex needs a land credit, and you have none.';
  if(num0(stockNow(n,now).oil)+1e-6<gtOil(sp.k))return `The wagons need ${gtOil(sp.k)} oil for ${gtHexes(sp.k)}.`;
  return '';
}
function gtSend(id,cell){
  let now=Date.now();const why=gtSendWhy(S.nation,gtById(S.nation,id),cell,now);if(why){toast(why);return false;}
  {const {sp}=gtSpotAt(S.nation,gtById(S.nation,id),cell,now);if(sp&&sp.how==='claim'){if(!writeClaims([cell],null))return false;now=Date.now();}}
  const n=clone(S.nation),t=gtById(n,id),{T,mi,oid,s,sp}=gtSpotAt(n,t,cell,now);if(!sp||!s)return false;
  const st=stockNow(S.nation,now);st.oil-=gtOil(sp.k);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const ran=s.st==='out'&&s.d;gtClose(n,t,ran?s.d.e:now,ran?1:0,T,mi,oid);delete t.ls;delete t.no;gtGoLeg(t,sp,now);
  commit(n);gtSaved(`${t.nm} has packed up and set off, ${gtHexes(sp.k)}, for ${gtOil(sp.k)} oil. It arrives in ${gtDur(sp.h)}.`);return true;
}
function gtUpWhy(n,t,now){
  if(!t)return 'No such town.';if((t.u||[]).some(u=>u&&u.d>now))return 'Its upgrade is under way.';
  const i=(t.u||[]).length;if(i>=GT_UP.length)return `${t.nm} is a ${GT_LV[GT_LV.length-1]}, as big as a gold town grows.`;
  const miss=lacking(gtUpCost(n,i),stockNow(n,now));if(miss.length)return `You need ${list(miss)} more.`;return '';
}
function gtUpgrade(id){
  const now=Date.now(),why=gtUpWhy(S.nation,gtById(S.nation,id),now);if(why){toast(why);return false;}
  const n=clone(S.nation),t=gtById(n,id),i=(t.u||[]).length,cost=gtUpCost(S.nation,i),st=stockNow(S.nation,now);for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  t.u=(t.u||[]).concat({s:now,d:now+regMs(GT_UP[i].h*3600e3)});commit(n);gtSaved(`${t.nm} is growing into a ${GT_LV[i+1]}: ready in ${gtDur(regMs(GT_UP[i].h*3600e3))}.`);return true;
}
function gtNameProblem(n,t,nm){
  if(nm.length<2||!/\p{L}/u.test(nm))return 'Give the town a name of at least two characters, with a letter in it.';
  if(gtList(n).some(o=>o.id!==t.id&&o.nm.toLowerCase()===nm.toLowerCase()))return 'You already have a gold town called '+nm+'.';return '';
}
function gtRename(id,raw){
  const t0=gtById(S.nation,id);if(!t0)return false;const nm=c3CleanName(raw,GT_NAME_MAX);if(nm===t0.nm)return true;
  const why=gtNameProblem(S.nation,t0,nm);if(why){toast(why);return false;}
  const n=clone(S.nation),t=gtById(n,id),old=t.nm;t.nm=nm;commit(n);gtSaved(`${old} is now called ${nm}.`);return true;
}
function gtFollow(id,on){const n=clone(S.nation),t=gtById(n,id);if(!t)return;t.fo=on?1:0;commit(n);gtSaved(on?`${t.nm} will follow the gold on its own.`:`${t.nm} will ask where to go when its deposit runs out.`);}
/* mining rights: the allies a nation lets work the deposits on its land (n.gmr, their ids) */
function gtRights(aid,on){
  const me=myId();if(!aid||aid===me||!S.nation)return;if(on&&!gtAllied(me,aid)){toast('Mining rights are for allies only.');return;}
  const n=clone(S.nation);let g=(Array.isArray(n.gmr)?n.gmr:[]).filter(x=>typeof x==='string'&&x!==aid);if(on)g.push(aid);
  if(g.length)n.gmr=g.slice(0,20);else delete n.gmr;const x=findNation(aid);commit(n);
  gtSaved(on?`${x?x.n.name:'Your ally'} may now work the gold deposits on your land, and you keep half of what its towns dig there.`:`${x?x.n.name:'That nation'} may no longer work the gold deposits on your land.`);
}
/* every save keeps n.gt (at most GT_MAX towns), n.gtr (the gold rush edict's choice) and n.gmr (mining rights) well formed */
NORM_HOOKS.push((n,d)=>{
  delete n.gt;delete n.gtr;delete n.gmr;if(!d)return;
  const fin=v=>Number.isFinite(+v)&&+v>0,num=v=>+v;
  if(Array.isArray(d.gt)){const out=[];
    for(const t of d.gt.slice(0,GT_MAX)){if(!t||typeof t!=='object'||!Array.isArray(t.L)||!fin(t.f))continue;
      const L=[];for(const l of t.L.slice(-(GT_KEEP+1))){if(!l||typeof l!=='object'||!Number.isInteger(l.c)||l.c<0||!fin(l.s)||!fin(l.a))continue;
        const v={c:l.c,dp:typeof l.dp==='string'&&/^\d{1,2}\.\d{1,5}$/.test(l.dp)?l.dp:'',s:num(l.s),a:Math.max(num(l.s),num(l.a))};
        if(fin(l.z))v.z=Math.max(v.s,num(l.z));if(l.x===1)v.x=1;if(Number.isFinite(+l.b)&&+l.b>=0)v.b=Math.min(1e5,Math.round(+l.b*10)/10);if(typeof l.on==='string'&&l.on&&l.on.length<=64)v.on=l.on;L.push(v);}
      if(!L.length)continue;
      const v={id:typeof t.id==='string'&&/^\d{1,2}$/.test(t.id)?t.id:String(out.length+1),nm:c3CleanName(t.nm,GT_NAME_MAX)||GT_NAMES[0],f:num(t.f),
        u:(Array.isArray(t.u)?t.u:[]).filter(u=>u&&fin(u.s)&&fin(u.d)).slice(0,GT_UP.length).map(u=>({s:num(u.s),d:Math.max(num(u.s),num(u.d))})),fo:t.fo===1?1:0,w:Number.isInteger(t.w)&&t.w>=0?Math.min(t.w,9999):0,L};
      if(fin(t.ls))v.ls=num(t.ls);if(fin(t.no))v.no=num(t.no);if(!out.some(o=>o.id===v.id))out.push(v);}
    if(out.length)n.gt=out;}
  const r=d.gtr;if(r&&typeof r==='object'&&GT_RUSH[r.k]&&fin(r.t))n.gtr={k:r.k,t:num(r.t)};
  if(Array.isArray(d.gmr)){const g=d.gmr.filter(x=>typeof x==='string'&&x&&x.length<=64).slice(0,20);if(g.length)n.gmr=g;}
});

/* upkeep while a town digs, and what the gold rush edict's choice does: the Chartered company lifts the economy
   (GT_CHARTER), Licence fees bring goods (GT_LICENCE a day, through STOCK_ADDS, so the cabinet briefings stay last);
   both while the nation has a gold town. Upkeep rides on the
   city aggregate as a.upX, beside the charge for land cut off from the capital (it copies, never changes, that one's
   object), so economy() counts it as demand; a.gtUp and a.gtN name it in the stockpile's breakdown. */
const GT_CHARTER=0.01,GT_LICENCE=3;
cityState=(f=>function(T){
  const v=f.apply(this,arguments);if(!v||v._gt)return v;v._gt=1;
  try{const now=Date.now();T.list.forEach((x,hi)=>{
    if(x.npc)return;const a=v.agg[hi],L=gtList(x.n);if(!a||!L.length)return;
    const r=gtRushOf(x.n);if(r&&r.k==='charter'&&now>=r.t)a.prosper=(a.prosper||0)+GT_CHARTER;
    let k=0;for(const t of L)if(gtState(x.n,t,now,T,hi,x.id).st==='dig')k++;if(!k)return;
    const X=a.upX?{...a.upX}:{food:0,timber:0,iron:0,oil:0,goods:0},up={};for(const q in GT_UPKEEP){up[q]=GT_UPKEEP[q]*k;X[q]=(X[q]||0)+up[q];}
    a.upX=X;a.gtUp=up;a.gtN=k;});}catch(e){}
  return v;
})(cityState);
const gtLicence=n=>{const r=gtRushOf(n);return !!r&&r.k==='licence'&&gtList(n).length>0;};
STOCK_ADDS.push(n=>gtLicence(n)?{goods:GT_LICENCE}:null);
rbdParts=(f=>function(n,r){
  const P=f.apply(this,arguments);
  try{if(!P)return P;const E=economy(),i=E.byDoc.get(n);if(i===undefined)return P;const a=cityState(E.T).agg[i],v=a&&a.gtUp&&a.gtUp[r];
    if(v>=0.05)P.used.push([`Gold towns at work (${a.gtN===1?'one':fmt0(a.gtN)})`,-v]);
    if(r==='goods'&&gtLicence(n)&&Array.isArray(P.stock))P.stock.push(['Licence fees from the gold towns',GT_LICENCE]);}catch(e){}
  return P;
})(rbdParts);

/* what a town is doing, in a sentence: for its own nation (mine) or anyone else's */
function gtSays(n,t,s,now,T,mine){
  const where=c=>esc(landName(c));
  if(s.st==='setup')return `Being set up on a gold deposit in ${where(s.l.c)}: it starts digging in ${gtDur(s.l.a-now)}.`;
  if(s.st==='travel')return `On the road to ${s.d?'a gold deposit':'wait'} in ${where(s.l.c)}: it arrives in ${gtDur(s.l.a-now)}.`;
  if(s.st==='dig'){const on=s.l.on?findNation(s.l.on):null;return `Digging ${fmtAmt(s.r)} gold ${s.r===1?'bar':'bars'} a day${on?` on ${esc(on.n.name)}’s land, which keeps as much again`:''}. Its deposit runs out in ${gtDur(s.d.e-now)}.`;}
  if(s.st==='lost'){const o=T&&T.owner[s.l.c],x=o>=0?T.list[o]:null;return `Stopped: ${x?esc(x.n.name)+' holds':'nobody holds'} its hex.${mine&&t.ls?` It flees in ${gtDur(Math.max(0,t.ls+regMs(GT_FLEE)-now))} unless the hex is retaken.`:''}`;}
  if(s.st==='out')return mine?(t.no?`Its deposit has run out, and its wagons are short of oil to move on.`:`Its deposit has run out: it is packing up.`):'Its deposit has run out: it is packing up.';
  return mine&&t.no?'Waiting for a strike, and short of oil to set off.':'Waiting for a strike on its nation’s land.';
}
const gtBars=t=>t.L.reduce((v,l)=>v+(+l.b||0),0);
const GT_ICO='<svg class="lg-t" width="20" height="15" viewBox="0 0 20 15" aria-hidden="true"><path d="M1.5 13.5 6 4l4.5 9.5Z" fill="#f3e6c4" stroke="#5c3f05" stroke-width="1" stroke-linejoin="round"/><path d="M8.5 13.5 11.3 8l2.7 5.5Z" fill="#f3e6c4" stroke="#5c3f05" stroke-width="1" stroke-linejoin="round"/><path d="M14 13.5 16.5 3.5 19 13.5M15 9.5h3" fill="none" stroke="#5c3f05" stroke-width="1.1" stroke-linecap="round"/><circle cx="16.5" cy="3.5" r="1.4" fill="#d9a514" stroke="#5c3f05" stroke-width=".8"/></svg>';

/* the bell (Bureau of Mines): a strike on the nation's land, a town to send on, short of oil, or stopped on land lost */
function gtBell(n,now){
  if(!n||n.npc||OBS||n!==S.nation)return [];const out=[];let T;try{T=territory();}catch(e){return out;}
  const oid=myId(),mi=T.byId[oid];if(mi===undefined||cellOf(n.loc)<0)return out;const towns=gtList(n),room=towns.length<gtMax(n);
  for(const t of towns){const s=gtState(n,t,now,T,mi,oid),l=s.l,it=txt=>out.push({k:'gold',kl:'Bureau of Mines',txt,go:'map',dl:'gt:'+l.c});
    if(s.st==='lost')it(`${t.nm} stands on land another nation holds and has stopped digging. Retake the hex within ${gtDur(Math.max(0,(t.ls||now)+regMs(GT_FLEE)-now))}, or the town flees.`);
    else if((s.st==='out'||s.st==='wait')&&t.no){const sp=gtSpots(n,now,T,mi,oid,t,l.c).filter(x=>x.how!=='claim')[0];if(sp)it(`${t.nm} is ready to move on, but its wagons need ${gtOil(sp.k)} oil for the ${gtHexes(sp.k)} to the next deposit.`);}
    else if(s.st==='out'){const sp=gtSpots(n,now,T,mi,oid,t,l.c),e=s.d?s.d.e:l.a;if(sp.length>=2&&!t.fo)it(`${t.nm}’s deposit has run out. Choose where it goes next on the map; otherwise it sets off for the nearest in ${gtDur(Math.max(0,e+GT_PICK-now))}.`);}
    else if(s.st==='wait'&&now-l.a<DAY)it(`${t.nm}’s deposit has run out and no other is free on your land. It waits, eating nothing, and sets off the moment gold is struck.`);}
  const CS=cityState(T).all.filter(c=>c.fid===oid&&c.active&&T.owner[c.c]===mi);
  for(const d of goldDeposits(now)){
    if(T.owner[d.c]!==mi||now-d.a>regMs(3*DAY)||gtTaken(d,T,now,null))continue;
    let near=null,nk=Infinity;for(const c of CS){const k=hexDist(c.c,d.c);if(k<nk){nk=k;near=c;}}
    const reach=CS.filter(c=>gdNear(c.c,now).some(([x])=>x.id===d.id)&&!c.done.includes('goldmine')&&!c.prog.some(b=>b.k==='goldmine')).sort((a,b)=>hexDist(a.c,d.c)-hexDist(b.c,d.c))[0];
    if(!room&&!reach)continue;
    const opts=[room?'found a gold town on it':'',reach?`build a Gold Mine in ${reach.nm}`:''].filter(Boolean);
    out.push({k:'gold',kl:'Bureau of Mines',txt:`Gold struck${near?` near ${near.nm}`:' on your land'}! ${cap1(opts.join(', or '))}. It lasts ${gtDur(d.e-now)}.`,go:'map',dl:'gt:'+d.c});
  }
  return out;
}
notifItems=(f=>function(now){const r=f.apply(this,arguments);try{if(!ntfMuted('gold'))r.pin.push(...gtBell(S.nation,now||Date.now()));}catch(e){}return r;})(notifItems);
/* a notice of the Bureau's opens the map on its hex */
function gtShow(c){if(!(c>=0&&c<MAP.N))return;let own=false;try{const T=territory();own=T.owner[c]===T.byId[myId()];}catch(e){}
  const pick=()=>{S.mapSel=null;S.mapTarget=null;S.mapClaim=null;S.mapSite=null;if(own){S.mapCell=c;S.mapInspect=null;}else{S.mapCell=null;S.mapInspect=c;}};
  try{rbdHide();}catch(e){}centerMain(c,NEAR_Z+1);pick();if(S.view!=='map'){go('map');pick();}updateMapPanel();redrawMaps();}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-dl^="gt:"]');if(!el)return;const c=+el.dataset.dl.slice(3);setTimeout(()=>gtShow(c),0);},true);

/* on the map, drawn for every nation: a town (tents and a headframe) on its hex; on the road, a wagon on a dotted trail;
   a ghost town (grey tents) where one worked a deposit out in the last GT_GHOST; and, for the player's own nation with a
   town, the prospectors' hunch: a dashed ring where a deposit will appear within GT_HUNCH, near its land */
function gtDrawTents(g,ghost){
  g.lineWidth=1.1;g.lineJoin='round';g.strokeStyle=ghost?'rgba(90,90,90,.75)':'#5c3f05';g.fillStyle=ghost?'rgba(205,205,205,.7)':'#f3e6c4';
  g.beginPath();g.moveTo(-5.2,3.4);g.lineTo(-2.4,-2.8);g.lineTo(0.4,3.4);g.closePath();g.fill();g.stroke();
  g.beginPath();g.moveTo(-0.6,3.4);g.lineTo(1.4,-0.6);g.lineTo(3.4,3.4);g.closePath();g.fill();g.stroke();
  if(ghost)return;
  g.beginPath();g.moveTo(3.2,3.4);g.lineTo(4.9,-4.2);g.lineTo(6.6,3.4);g.moveTo(3.9,0.4);g.lineTo(5.9,0.4);g.stroke();
  g.beginPath();g.arc(4.9,-4.2,1.25,0,Math.PI*2);g.fillStyle='#d9a514';g.fill();g.stroke();
}
function gtDrawWagon(g){
  g.lineWidth=1;g.strokeStyle='#5c3f05';g.fillStyle='#a0723c';g.beginPath();g.rect(-3.4,-0.6,6.8,2.4);g.fill();g.stroke();
  g.beginPath();g.moveTo(-3,-0.6);g.quadraticCurveTo(0,-5,3,-0.6);g.closePath();g.fillStyle='#f3e6c4';g.fill();g.stroke();
  g.fillStyle='#3b2a10';for(const x of [-2.1,2.1]){g.beginPath();g.arc(x,2.2,1.1,0,Math.PI*2);g.fill();}
}
function gtHunch(n,now,T){
  const out=[];if(!n||!gtList(n).length||!T)return out;const mi=T.byId[myId()];if(mi===undefined)return out;
  for(let k=0;k<GD_N;k++){const d=gdLaneAt(k,now);if(!d||d.e-now>regMs(GT_HUNCH))continue;const nx=gdLaneAt(k,d.e);if(!nx||MAP.T[nx.c]<2)continue;
    if(fsBall(MAP.nbr,nx.c,GT_HUNCH_R).some(([c])=>T.owner[c]===mi))out.push(nx);}
  return out;
}
function gtGlyphs(M){
  const {g,s,ox,oy,w,h,T}=M;if(!T)return;const now=Date.now(),hx=HEX_W*s,W=clamp(hx*0.6,14,26),k=W/12,dx=hx>=24?-hx*0.2:0,dy=hx>=24?hx*0.14:0;
  const at=(c,f,a)=>{const x=MAP.cx[c]*s+ox+dx,y=MAP.cy[c]*s+oy+dy;if(x<-W||y<-W||x>w+W||y>h+W)return;g.save();g.translate(x,y);g.scale(k,k);if(a)g.globalAlpha=a;f();g.restore();};
  const here=new Set();
  T.list.forEach(x=>{if(x.npc)return;for(const t of gtList(x.n)){const i=t.L.length-1,l=t.L[i];
    if(now<l.a&&i>0){const p=t.L[i-1],f=clamp((now-l.s)/Math.max(1,l.a-l.s),0,1),x0=MAP.cx[p.c]*s+ox,y0=MAP.cy[p.c]*s+oy,x1=MAP.cx[l.c]*s+ox,y1=MAP.cy[l.c]*s+oy;
      g.save();g.setLineDash([3,4]);g.lineWidth=1.6;g.strokeStyle='rgba(92,63,5,.8)';g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.restore();
      const wx=x0+(x1-x0)*f,wy=y0+(y1-y0)*f;if(wx>-W&&wy>-W&&wx<w+W&&wy<h+W){g.save();g.translate(wx,wy);g.scale(k,k);gtDrawWagon(g);g.restore();}continue;}
    here.add(l.c);at(l.c,()=>gtDrawTents(g,false),now<l.a?0.55:1);}});
  T.list.forEach(x=>{if(x.npc)return;for(const t of gtList(x.n))for(const l of t.L)if(l.x&&Number.isFinite(l.z)&&now-l.z<regMs(GT_GHOST)&&!here.has(l.c)){here.add(l.c);at(l.c,()=>gtDrawTents(g,true));}});
  try{for(const d of gtHunch(S.nation,now,T)){const x=MAP.cx[d.c]*s+ox,y=MAP.cy[d.c]*s+oy;if(x<-W||y<-W||x>w+W||y>h+W)continue;
    g.save();g.setLineDash([3,3]);g.lineWidth=1.8;g.strokeStyle='rgba(217,165,20,.95)';g.beginPath();g.arc(x,y,Math.max(8,hx*0.42),0,Math.PI*2);g.stroke();g.restore();}}catch(e){}
}
MAP_LAYERS.push({stage:'screen',kinds:['main','visit'],draw:gtGlyphs});
MAP_LEGEND.push(()=>`<span class="lg">${GT_ICO}Gold town</span>`);
/* where on the map: the town (any nation's) standing on, or set up on, hex c; a ghost town there; a hunch there */
function gtAtCell(T,c,now){for(const x of T.list){if(x.npc)continue;for(const t of gtList(x.n)){const l=gtLeg(t);if(l.c===c&&!(now<l.a&&t.L.length>1))return {x,t};}}return null;}
function gtGhostAt(T,c,now){for(const x of T.list){if(x.npc)continue;for(const t of gtList(x.n))for(let i=t.L.length-1;i>=0;i--){const l=t.L[i];if(l.c===c&&l.x&&Number.isFinite(l.z)&&now-l.z<regMs(GT_GHOST))return {x,t,l};}}return null;}
MAP_TIP.push(({kind,cell})=>{if(cell<0||kind==='mini')return '';try{const T=territory(),now=Date.now(),h=gtAtCell(T,cell,now);
  if(h)return `Gold town ${h.t.nm} (${GT_LV[gtLv(h.t,now)]}, ${h.x.n.name})`;const g=gtGhostAt(T,cell,now);if(g)return `Abandoned gold town (${g.t.nm})`;
  const q=gtHunch(S.nation,now,T).find(d=>d.c===cell);if(q)return `Prospectors’ hunch: gold here in about ${gtDur(q.a-now)}`;}catch(e){}return '';});

/* a town's card: on the map's side panel and in the gold card. For the player's own: upgrade, rename, "Follow the
   gold", and where it may go next once it has to move */
function gtCardHTML(x,t,now,T,where){
  const mine=x.id===myId(),mi=T.byId[x.id],s=gtState(x.n,t,now,T,mi,x.id),lv=gtLv(t,now),wk=gtWorked(t),dug=gtBars(t);
  let h=`<div class="gt-card" id="gt-${where}-${esc(x.id)}-${esc(t.id)}"><p class="gt-h">${GT_ICO}<b>${esc(t.nm)}</b> <span class="chip">${GT_LV[lv]}</span>${mine?'':` <span class="gt-of">of ${esc(x.n.name)}</span>`}</p>
    <p class="gt-st">${gtSays(x.n,t,s,now,T,mine)}</p><p class="gt-sub">${wk?`${wk} ${wk===1?'deposit':'deposits'} worked out`:'No deposit worked out yet'}${dug?`, ${fmtStock(dug)} ${dug<2?'bar':'bars'} dug in the places it left`:''}.${wk?` Old hands: +${fmtAmt(Math.min(GT_HAND*wk,GT_MAXR))} a day.`:''}</p>`;
  if(!mine||!S.nation)return h+'</div>';
  const n=S.nation,i=(t.u||[]).length,up=(t.u||[]).find(u=>u&&u.d>now);
  if(up)h+=`<p class="gt-sub">Growing into a ${GT_LV[i]}: ready in ${gtDur(up.d-now)}.</p>`;
  else if(i<GT_UP.length){const c=gtUpCost(n,i),w=gtUpWhy(n,t,now);h+=`<div class="row gt-row"><button type="button" class="btn sm" data-act="gt-up" data-id="${esc(t.id)}"${w?' aria-disabled="true"':''}>Grow into a ${GT_LV[i+1]}: ${esc(costText(c))}</button><span class="gt-sub">${fmtAmt(GT_RATE[i+1])} ${GT_RATE[i+1]===1?'bar':'bars'} a day before old hands${w?` · ${esc(w)}`:''}</span></div>`;}
  if(S.gtRen===t.id)h+=`<form class="gt-ren row" data-id="${esc(t.id)}"><label class="u-sr" for="gt-ren-${esc(t.id)}">New name</label><input id="gt-ren-${esc(t.id)}" name="nm" maxlength="${GT_NAME_MAX}" value="${esc(t.nm)}" autocomplete="off"><button class="btn sm" type="submit">Rename</button><button class="linkish small" type="button" data-act="gt-ren-x">Cancel</button></form>`;
  else h+=`<div class="row gt-row"><button type="button" class="linkish small" data-act="gt-ren" data-id="${esc(t.id)}">Rename…</button><label class="gt-fo"><input type="checkbox" data-act="gt-fo" data-id="${esc(t.id)}"${t.fo?' checked':''}> Follow the gold: move on without asking</label>${where==='bd'?`<button type="button" class="linkish small" data-act="gt-show" data-c="${gtLeg(t).c}">Show on the map</button>`:''}</div>`;
  if(['out','wait','lost'].includes(s.st)){const sp=gtSpots(n,now,T,mi,x.id,t,s.l.c);
    if(sp.length)h+=`<p class="gt-sub">Send it on: ${GT_OIL_HEX} oil a hex.</p><ul class="gt-go">${sp.slice(0,4).map(q=>`<li><button type="button" class="btn ghost sm" data-act="gt-send" data-id="${esc(t.id)}" data-c="${q.d.c}">${esc(gtSpotName(q,now))}</button> <span class="gt-sub">${gtHexes(q.k)}, ${gtOil(q.k)} oil, ${gtDur(q.h)} on the road</span></li>`).join('')}</ul>`;}
  return h+'</div>';
}
function gtSpotName(q,now){const p=cap1(landName(q.d.c));return `${p}${q.how==='rights'?` (${(findNation(q.on)||{n:{name:'an ally'}}).n.name}’s land, half to them)`:q.how==='claim'?' (takes a land credit)':''}, ${gtDur(q.d.e-now)} left`;}
/* the map's side panel, for any hex chosen: the town there, a ghost town, the hunch, and what a deposit offers */
function gtPanelHTML(c,now){
  if(!S.nation||cellOf(S.nation.loc)<0)return '';const T=territory(),oid=myId(),mi=T.byId[oid];if(mi===undefined)return '';const n=S.nation,parts=[];
  const h=gtAtCell(T,c,now);if(h)parts.push(gtCardHTML(h.x,h.t,now,T,'mp'));
  if(!h){const g=gtGhostAt(T,c,now);if(g)parts.push(`<p class="gt-sub">An abandoned gold town: ${esc(g.t.nm)} of ${esc(g.x.n.name)} dug ${fmtStock(g.l.b||0)} ${(g.l.b||0)<2?'bar':'bars'} here, ${esc(fmtDate(g.l.a))} to ${esc(fmtDate(g.l.z))}.</p>`);}
  const q=gtHunch(n,now,T).find(d=>d.c===c);if(q)parts.push(`<p class="gt-sub"><b>Prospectors’ hunch:</b> gold will be struck here in about ${gtDur(q.a-now)}, and last ${gtDur(q.e-q.a)}.</p>`);
  const d=gdAt(c,now);
  if(d&&!h){const tk=gtTaken(d,T,now,null);
    if(tk)parts.push(`<p class="gt-sub">This deposit is worked by ${tk.k==='mine'?`the Gold Mine in ${esc(tk.nm)}`:`the gold town ${esc(tk.nm)}`}${tk.x.id!==oid?` of ${esc(tk.x.n.name)}`:''}.</p>`);
    else{const L=[],sp=gtSpots(n,now,T,mi,oid,null,-1).find(x=>x.d.c===c);let later='';
      /* offered on every deposit a town could take, also when the nation has all the towns it may have: then greyed, with
         the reason (the next town's people, GT_POP) under it. Hiding it left a player with one town and a second
         deposit on their land with nothing to read on the hex (bug report VIT-FBFXN, 12 Dec 2026) */
      if(sp){const w=gtFoundWhy(n,c,now),b=`<button type="button" class="btn sm" data-act="gt-found" data-c="${c}"${w?' aria-disabled="true"':''}>Found a gold town here: ${esc(costText(gtCost(n)))}${sp.how==='claim'?' and a land credit':''}</button>${w?`<span class="gt-sub">${esc(w)}</span>`:''}`;
        if(gtList(n).length<gtMax(n))L.push(b);else later=b;}
      for(const t of gtList(n)){const s=gtState(n,t,now,T,mi,oid);if(!['out','wait','lost'].includes(s.st))continue;const p=gtSpots(n,now,T,mi,oid,t,s.l.c).find(x=>x.d.c===c);
        if(p)L.push(`<button type="button" class="btn ghost sm" data-act="gt-send" data-id="${esc(t.id)}" data-c="${c}">Send ${esc(t.nm)} here: ${gtOil(p.k)} oil, ${gtDur(p.h)}</button>`);}
      if(T.owner[c]===mi){const ct=cityState(T).all.filter(x=>x.fid===oid&&x.active&&T.owner[x.c]===mi&&gdNear(x.c,now).some(([y])=>y.id===d.id)&&!x.done.includes('goldmine')&&!x.prog.some(b=>b.k==='goldmine')).sort((a,b)=>hexDist(a.c,c)-hexDist(b.c,c))[0];
        if(ct)L.push(`<button type="button" class="linkish small" data-act="gt-mine" data-cid="${esc(ct.id)}">Or build a Gold Mine in ${esc(ct.nm)}</button>`);}
      if(later)L.push(later);
      if(L.length)parts.push(`<p class="gt-sub">A gold deposit, ${gtDur(d.e-now)} left.</p><div class="gt-acts">${L.join('')}</div>`);}}
  return parts.length?`<section class="gt-panel" aria-label="Gold towns">${parts.join('')}</section>`:'';
}
MAP_PANEL.push(ctx=>{const c=ctx&&ctx.cell;if(!(c>=0))return '';try{return gtPanelHTML(c,Date.now());}catch(e){return '';}});

/* the gold card (the gold square beside the stockpile): the nation's towns, where one could be founded, and mining
   rights for allies */
function gtBdHTML(n,now){
  let T;try{T=territory();}catch(e){return '';}const oid=myId(),mi=T.byId[oid];if(mi===undefined)return '';
  const L=gtList(n),x=T.list[mi],room=L.length<gtMax(n);let h=`<h3 class="rbd-sec">Gold towns</h3>`;
  if(L.length)h+=L.map(t=>gtCardHTML(x,t,now,T,'bd')).join('');
  else h+=`<p class="rbd-note">A gold town needs no city: it stands on a gold deposit on your land, digs half a bar a day to begin with and, when the gold runs out, moves on to the next. ${esc(costText(gtCost(n)))}.</p>`;
  if(room){const sp=gtSpots(n,now,T,mi,oid,null,-1).filter(q=>now+regMs(GT_SETUP)<q.d.e);
    h+=sp.length?`<p class="rbd-note">${L.length?`A ${GT_ORD[L.length]} town`:'Free deposits'} you could found ${L.length?'one':'a town'} on:</p><ul class="gt-go">${sp.slice(0,5).map(q=>`<li><button type="button" class="btn ghost sm" data-act="gt-found" data-c="${q.d.c}">Found one: ${esc(gtSpotName(q,now))}</button> <button type="button" class="linkish small" data-act="gt-show" data-c="${q.d.c}">Map</button></li>`).join('')}</ul>`
      :`<p class="rbd-note">No free gold deposit lies on your land right now. The Bureau of Mines rings the bell when gold is struck there.</p>`;}
  else{const need=gtPopFor(L.length);if(need)h+=`<p class="rbd-note">A ${GT_ORD[L.length]} gold town comes at ${need} million people.${esc(gtPopSays(n,need))}</p>`;}
  const al=[];try{for(const y of T.list)if(!y.npc&&y.id!==oid&&gtAllied(oid,y.id))al.push(y);}catch(e){}
  const g=Array.isArray(n.gmr)?n.gmr:[];
  h+=`<h3 class="rbd-sec">Mining rights</h3>`+(al.length?`<p class="rbd-note">Let an ally’s gold towns work the deposits on your land. You keep half of every bar they dig there.</p><ul class="gt-mr">${al.slice(0,12).map(y=>`<li><label><input type="checkbox" data-act="gt-mr" data-id="${esc(y.id)}"${g.includes(y.id)?' checked':''}> ${esc(y.n.name)}</label></li>`).join('')}</ul>`
    :`<p class="rbd-note">Join an alliance to share gold deposits: you may let an ally’s gold towns dig on your land, for half of what they dig.</p>`);
  return h;
}
RARE_FN.gold.bd=(f=>function(n,now){let h='';try{h=f.apply(this,arguments);}catch(e){}try{h+=gtBdHTML(n,now||Date.now());}catch(e){}return h;})(RARE_FN.gold.bd);

/* the stockpile card closes on any click on a button inside it (so its links can leave the page); the gold towns'
   own buttons there act in place, so the card stays open for them (a flag set in the capture phase, before that listener) */
const GT_STAY=new Set(['gt-found','gt-send','gt-up','gt-ren','gt-ren-x','gt-fo','gt-mr']);let gtKeepRbd=0;
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(el&&GT_STAY.has(el.dataset.act)&&el.closest('#rbd-root')){gtKeepRbd=1;setTimeout(()=>{gtKeepRbd=0;},0);}},true);
rbdHide=(f=>function(){if(gtKeepRbd){gtKeepRbd=0;return;}return f.apply(this,arguments);})(rbdHide);
/* the clicks */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="gt-"]');if(!el||!S.nation)return;const a=el.dataset.act,c=+el.dataset.c,id=el.dataset.id;
  if(a==='gt-found'){e.preventDefault();gtFound(c);}
  else if(a==='gt-send'){e.preventDefault();gtSend(id,c);}
  else if(a==='gt-up'){e.preventDefault();gtUpgrade(id);}
  else if(a==='gt-ren'){S.gtRen=id;gtSaved('');setTimeout(()=>{const i=document.getElementById('gt-ren-'+id);if(i){i.focus();i.select();}},0);}
  else if(a==='gt-ren-x'){S.gtRen=null;gtSaved('');}
  else if(a==='gt-show'){gtShow(c);}
  else if(a==='gt-mine'){const cid=el.dataset.cid;try{rbdHide();}catch(err){}uxOpen('cities',()=>{S.cxSel=cid;S.cityMsg='';S.confirmDemo=null;S.cityOpen=cid;S.cxTab='b';},caTarget(cid,'build'));}
});
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||!S.nation)return;
  if(el.dataset.act==='gt-fo')gtFollow(el.dataset.id,el.checked);else if(el.dataset.act==='gt-mr')gtRights(el.dataset.id,el.checked);});
document.addEventListener('submit',e=>{const f=e.target;if(!f||!f.classList||!f.classList.contains('gt-ren'))return;e.preventDefault();const id=f.dataset.id,v=f.elements.nm?f.elements.nm.value:'';if(gtRename(id,v)){S.gtRen=null;gtSaved('');}});

/* another nation's page: its gold towns, under its cities */
vsAdd('cit',(x,now)=>{
  if(!x||x.npc||!x.n)return '';const L=gtList(x.n);if(!L.length)return '';let T;try{T=territory();}catch(e){return '';}
  return `<section class="section gt-vs"><h2 class="h2">Gold towns of ${esc(x.n.name||'the nation')}</h2>${L.map(t=>gtCardHTML({id:x.id,n:x.n},t,now||Date.now(),T,'vs')).join('')}</section>`;
});

/* the Daily Dispatch: a town founded (from the nation's log), and gold struck on a border, between two player nations */
DSP_LOG.gtfound={sec:'business',w:4,kick:'Gold',go:'map',h:['Gold town {A1} goes up in {N}','{N} prospectors pitch their tents at {A1}','Gold fever in {N}: {A1} is born'],b:'Prospectors from {CAP} have set up {A1} on a gold deposit in {B}. Shovel sellers report their best week in living memory.'};
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id))return [];const out=[];let T;try{T=territory();}catch(e){return out;}
  for(let k=0;k<GD_N;k++){const d=gdLaneAt(k,Math.min(ctx.to,ctx.now)-1);if(!d||!(d.a>=ctx.from&&d.a<ctx.to)||MAP.T[d.c]<2)continue;
    const who=[];for(const [c] of fsBall(MAP.nbr,d.c,2)){const o=T.owner[c];if(o>=0&&!T.list[o].npc&&!who.includes(o))who.push(o);}
    if(who.length<2)continue;const [A,B]=who.slice(0,2).map(o=>T.list[o]);
    out.push({k:'gts:'+REG.id+':'+d.id,t:d.a,sec:'business',kick:'Gold',w:6,h:`Gold struck between ${A.n.name} and ${B.n.name}`,
      b:`Prospectors report a fresh gold deposit in ${landName(d.c)}, a short walk from both ${A.n.name} and ${B.n.name}. It should last about ${Math.round((d.e-d.a)/DAY)} days. Both governments say they had always meant to visit that part of the map.`,who:[A.id,B.id],go:'map'});}
  return out;
});

/* Old Prospector: a gold town of the nation's has worked out 5 deposits. A gold pan for the arms, gold dust for the banner.
   Its own charge, c-goldpan: the Pickaxe (c-pickaxe) is Flag Studio round five's, earned with the Lode and flown through tw */
Object.assign(UNLOCKS,{'c-goldpan':{k:'charge',n:'Gold pan',src:'ach'},'p-golddust':{k:'pattern',n:'Gold Dust',src:'ach'}});
CZ_CHB.goldpan='a prospector’s pan';
czCharge=(f=>function(k,c,d,flat){
  if(k!=='goldpan')return f.apply(this,arguments);
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w||1.5}" stroke-linecap="round" stroke-linejoin="round"/>`,D=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${d}"/>`;
  return czSil([['M9,43L21,66Q50,78 79,66L91,43Z',0],[czEll(50,42,41,13,0),0]],c,d,flat)
    +L(czEll(50,42,33,8.5,0),1.3)+L('M24,57Q50,65 76,57M29,63Q50,70 71,63',1)+D(43,42,2.6)+D(53,45,2)+D(60,39.5,2.3)+D(36,45.5,1.5);
})(czCharge);
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-golddust')return f.apply(this,arguments);
  let o='',a=(hash('gd:'+(seed||0))>>>0)||7;const rnd=()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296;};
  for(let i=0;i<90;i++){const x=470+Math.pow(rnd(),0.7)*530,y=12+rnd()*296,r=0.8+rnd()*(x>760?3.2:2);o+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/>`;}
  for(let i=0;i<9;i++){const x=620+rnd()*360,y=30+rnd()*260,s=5+rnd()*7;o+=`<path d="M${(x-s).toFixed(1)},${y.toFixed(1)}H${(x+s).toFixed(1)}M${x.toFixed(1)},${(y-s).toFixed(1)}V${(y+s).toFixed(1)}" fill="none" stroke="currentColor" stroke-width="1.2"/>`;}
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="currentColor" fill-opacity=".85">${o}</g></svg>`;
})(czPatSVG);
achDef('eco','eco-prospector','g','Old Prospector','Have one gold town work out 5 gold deposits, following the gold from one to the next.',5,x=>Math.max(0,...gtList(x.n).map(gtWorked)),{u:'c-goldpan',us:['p-golddust']});

HELP_EXT.push({k:'goldtown',t:'Gold towns',body:()=>`<p>A <b>gold town</b> is gold without a city. It stands on a gold deposit on land you hold, counts toward no city limit and has no building blocks. Found one from the deposit’s hex on the map, from the bell when gold is struck on your land, or from the gold card: ${esc(costText(gtCost(S.nation)))}. It takes ${gtDur(GT_SETUP)} to set up.</p>
  <p>A <b>Camp</b> digs half a bar a day. Two upgrades make it a <b>Town</b> (1 a day) and a <b>Boomtown</b> (1.5): ${esc(costText(gtUpCost(S.nation,0)))}, then ${esc(costText(gtUpCost(S.nation,1)))}. Each deposit it works out adds a quarter of a bar a day (old hands), up to ${GT_MAXR} in all. While it digs it eats ${GT_UPKEEP.food} food and ${GT_UPKEEP.oil} oil a day.</p>
  <p>When its deposit runs out, the town <b>follows the gold</b>: it packs up and travels to the nearest free deposit on your land, keeping its level, at ${GT_OIL_HEX} oil a hex and an hour a hex (half that along your roads). With two or more to choose from it asks you first and goes to the nearest after ${gtDur(GT_PICK)}, unless you tick “Follow the gold”. With none, it waits, eating nothing, and sets off the moment gold is struck. You may also send it to a deposit just beyond your border, taking the hex with a land credit. An abandoned site stays on the map for a week.</p>
  <p>The <b>prospectors’ hunch</b> marks, with a dashed gold ring, where a new deposit will appear on or near your land within two days. If another nation takes a town’s hex it stops digging, and after a day it flees. You may have one gold town, a second at ${GT_POP[0]} million people, a third at ${GT_POP[1]}, a fourth at ${GT_POP[2]} and a fifth at ${GT_POP[3]} million. Your first one brings the <b>gold rush</b> edict.</p>
  <p><b>Mining rights:</b> in the gold card, let an ally’s gold towns work deposits on your land; each side keeps half of what they dig. Work out five deposits with one town for the achievement Old Prospector.</p>
  <table class="rbd-t gt-cmp"><tr><th></th><th>Gold Mine</th><th>Gold town</th></tr><tr><td>Needs</td><td>a city within ${GD_REACH} hexes</td><td>the deposit’s hex on your land</td></tr><tr><td>Uses a city</td><td>yes</td><td>no</td></tr><tr><td>Price</td><td>${esc(costText(bCost(S.nation,'goldmine')))}</td><td>${esc(costText(gtCost(S.nation)))}</td></tr><tr><td>Bars a day</td><td>1, up to 6 at gold</td><td>0.5, up to ${GT_MAXR}</td></tr><tr><td>Upkeep</td><td>none</td><td>${GT_UPKEEP.food} food and ${GT_UPKEEP.oil} oil a day while it digs</td></tr><tr><td>When the gold runs out</td><td>re-sink the shaft to a deposit in reach, or dismantle it</td><td>moves to the next deposit, keeping its level</td></tr></table>`});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.GOLDTOWN={GT_COST,GT_UP,GT_RATE,gtList,gtState,gtSpots,gtTaken,gtDug,gtDugTown,gtShareIn,gtRate,gtTick,gtWants,gtFound,gtFoundWhy,gtSend,gtSendWhy,gtUpgrade,gtRename,gtFollow,gtRights,gtCost,gtUpCost,gtMax,gtBell,gtHunch,gtPanelHTML,gtBdHTML,gtAllied,gtGrants,gdById,gdResink,gdResinkSpot,gdResinkCost,goldNow,goldRate,stockNow,territory,myId,goldDeposits,gdLaneAt,economy,cityState,rbdParts,stockRates,commit,clone,hexDist,gtSpotAt,syncInbox};}catch(e){}

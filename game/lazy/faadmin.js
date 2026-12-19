/* ───────── the admin portal's Diplomatic relations page (10 December 2026; a lazy page since 19 December) ─────────
   An admin's view of every relationship between alliances (functions/diplomacy.js faAdmin): the switch (open to all,
   which it is with no document; staff and testers only; closed), the regions left out, the figures, the reports on
   diplomatic posts, every relationship with search and filters, one relationship inspected (its channel, forum,
   communiques and requests, each post removable), suspended, restored or ended with a reason, its audit, the
   consistency check and its repair, and the analytics. Every read of a relationship's private record is in the admin
   audit log (fa_read), as is every change. Moderators judge diplomatic reports in the Reports queue instead.
   Only admins open the page, so it is not in the game's script (19 December 2026, to keep the start-up total under its
   ceiling, scripts/load-budget.json): the game fetches this file the first time the page is drawn (its shell in
   1210-admin-portal-diplomatic-relations-page.js; lzMod('faadmin')). The page's state (FAA) and the admin menu's count
   (faaCount) stay in the game. G is what the game lends this file (LZ_API.faadmin, 2026-12-19-admin-lazy.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).faadmin = function (G) {
  'use strict';
  const { S, FAA, REGIONS, AL_TY_UI, AL_TY_KEYS, esc, rel, fmtDate, fmtTime, regName, faaCount, modPreview, portalOk, admShell, admSkel, adminRequest, render } = G;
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
  return { view: faaView, load: faaLoad };
};

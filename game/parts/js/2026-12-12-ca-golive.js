/* ───────── The go-live switch (docs/forbidden-reach.md › 15; part 0, PR 15; #777) ─────────
   Admin portal › Forbidden Reach › Put a part live, below the switches. The only way a part of Operation Citadel Ares,
   Pax Aeterna or Doctrina Imperii goes live in the real regions:
     1. tick the parts still dark, and run the dry run (adminConsole caGoDry): how many nations, what each part's own
        go-live steps would do, whether it is ready, and what stands in the way. It changes nothing;
     2. one press, now or at a time (caGoPress). The server runs the dry run again and refuses the press if it no longer
        matches what was read here (its digest), so the press is always the dry run the admin saw;
     3. the presses, newest first (caGoList), with a press set for a time cancelled before it goes live (caGoCancel).
   The server does the rest (functions/ca-golive.js): it records the press, logs it, runs each part's steps and turns
   its switch on, once whatever happens. The switches above follow by themselves (regionStatus/_ca).
   Live in the real regions (#778): for 48 hours after a part goes live it can be turned back. Turn back… runs the
   turn-back's dry run (caBackDry), and one confirmation turns the switch off (caBack). Whether the 48 hours are over is
   the server's answer (caGoList's live[].open, and the dry run), so this page reads no clock of its own for it.
   Rollback exports (#779): every nation as it was just before a part went live, kept 48 hours. Restore… runs the
   restore's dry run (caRestoreDry), and one confirmation with RESTORE typed puts every nation back (caRestore). Only
   once the part is turned back; whether it can be restored is the server's answer (caGoList's exports[].can).
   The Forbidden Reach afterwards (#780): the dry run says how many test nations there are and how many testers would
   become Forbidden Reach Veterans, and the press chooses the start the Reach is reset to once the parts are live, or
   leaves it as it is (CAG.fr, sent with caGoPress). The reset at any other time is the next section's
   (2026-12-14-reach-after-golive.js), with the same starts (CAG_FR).
   Times are typed and shown in the portal's clock (Times shown in, 0500-portal-clock.js), and in UTC beside them: the
   owner reads the portal in Mexico City's time on a computer set to Dutch time, and a go-live is announced in UTC. */
const CAG={sel:[],dry:null,busy:'',err:'',when:'now',at:'',list:null,listErr:'',ask:'',bk:null,rs:null,fr:'fresh'};
/* the starts the Forbidden Reach's test nations are put back to (#780), as functions/fr-reset.js FR_STARTS has them
   (test/ca-golive.test.mjs keeps the two equal) */
const CAG_FR=Object.freeze({fresh:{n:'A new founding',e:0,each:0,gold:0},head:{n:'A head start',e:2,each:20000,gold:50},
  mid:{n:'The middle game',e:4,each:60000,gold:200},late:{n:'The late game',e:6,each:100000,gold:500}});
function cagFrLine(k){const S=caHas(CAG_FR,k)?CAG_FR[k]:null;if(!S)return 'The test nations are left as they are.';
  return !S.e&&!S.each&&!S.gold?'Each is founded again, with nothing more.':`Each is founded again, with research up to era ${S.e}, ${fmt0(S.each)} of each material and ${fmt0(S.gold)} gold bars.`;}
function cagFrSelect(id,v,none,attr='cag'){return `<select class="input" id="${id}" data-${attr}="${id}">${Object.keys(CAG_FR).map(k=>`<option value="${k}"${v===k?' selected':''}>${esc(CAG_FR[k].n)}</option>`).join('')}${none?`<option value=""${v===''?' selected':''}>Leave them as they are</option>`:''}</select>`;}
/* the zone the portal shows times in: the staff member's own choice, or the device's clock */
const cagZone=()=>(typeof ADMTZ==='object'&&ADMTZ.z)||'';
/* a zone's offset from UTC at a moment, in ms ('' is the device's clock) */
function cagOffset(z,t){
  if(!z)return -new Date(t).getTimezoneOffset()*60000;
  try{const p={};for(const x of new Intl.DateTimeFormat('en-US',{timeZone:z,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(t))p[x.type]=x.value;
    return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute,+p.second)-Math.floor(t/1000)*1000;}catch(e){return -new Date(t).getTimezoneOffset()*60000;}
}
/* a datetime-local value ('2027-02-28T12:00') read as the wall clock in the portal's zone: the moment it names, or NaN */
function cagZoneMs(v,z=cagZone()){
  const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(v||''));if(!m)return NaN;
  const wall=Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5]);let t=wall-cagOffset(z,wall);t=wall-cagOffset(z,t);return t;
}
/* the other way round: a moment as a datetime-local value in the portal's zone */
function cagZoneInput(t,z=cagZone()){const d=new Date(t+cagOffset(z,t));return d.toISOString().slice(0,16);}
const cagUtc=t=>Number(t)>0?new Date(Number(t)).toISOString().slice(0,16).replace('T',' ')+' UTC':'—';
const cagWhenTxt=t=>Number(t)>0?`${adminTime(t)} (${cagUtc(t)})`:'—';
const cagParts=a=>(Array.isArray(a)?a:[]).filter(k=>caHas(CA_PARTS,k));
/* the moment the chosen time names, or NaN when there is none yet */
const cagAt=()=>CAG.when==='at'?cagZoneMs(CAG.at):0;
function cagPressLabel(){
  const P=CAG.dry?CAG.dry.parts:[],what=P.join(', ');
  if(CAG.when!=='at')return `Put ${what} live now`;
  const t=cagAt();return Number.isFinite(t)?`Set ${what} to go live at ${cagWhenTxt(t)}`:`Choose a time for ${what}`;
}
/* hours and minutes left, from the server's count */
function cagLeft(ms){const m=Math.max(0,Math.round((+ms||0)/60000));return m>=60?`${Math.floor(m/60)} h ${m%60} min`:`${m} min`;}
/* the words for a turn-back's state (#778) */
function cagBackState(p){
  if(p.state==='running')return `<b>Turning back</b><br><span class="hint">since ${esc(adminTime(p.runAt))}</span>`;
  if(p.state==='done')return `<b>Turned back</b> ${esc(adminTime(p.doneAt))}${p.tries>1?`<br><span class="hint">its steps run ${p.tries} times</span>`:''}`;
  if(p.state==='failed')return `<b>Turned back, a step failed</b><br><span class="err">${esc(p.error||'Its steps did not finish.')}</span>`;
  return esc(p.state||'—');
}
/* the words for a press's state */
function cagState(p){
  if(p.kind==='back')return cagBackState(p);
  if(p.state==='scheduled')return `<b>Waiting</b><br><span class="hint">goes live ${esc(cagWhenTxt(p.at))}</span><br><span class="hint">then the Forbidden Reach: ${esc(caHas(CAG_FR,p.fr)?CAG_FR[p.fr].n.toLowerCase():'left as it is')}</span>`;
  if(p.state==='running')return `<b>Going live</b><br><span class="hint">since ${esc(adminTime(p.runAt))}</span>`;
  if(p.state==='done'){const on=(p.results||[]).filter(r=>r&&r.on).map(r=>r.part),was=(p.results||[]).filter(r=>r&&r.already).map(r=>r.part);
    return `<b>Live</b> ${esc(adminTime(p.doneAt))}${on.length?`<br><span class="hint">turned on: ${esc(on.join(', '))}</span>`:''}${was.length?`<br><span class="hint">already on: ${esc(was.join(', '))}</span>`:''}${cagReachDone(p)}`;}
  if(p.state==='failed')return `<b>Failed</b><br><span class="err">${esc(p.error||'It did not finish.')}</span>${cagReachDone(p)}`;
  if(p.state==='cancelled')return `<b>Cancelled</b> ${esc(adminTime(p.cancelledAt))}`;
  return esc(p.state||'—');
}
/* what a press did in the Forbidden Reach once its parts were live (#780): the reset, and the Veterans */
function cagReachDone(p){
  let h='';
  for(const r of Array.isArray(p.results)?p.results:[]){if(!r||typeof r!=='object')continue;
    if(r.reach===false||r.vet===false)h+=`<br><span class="err">${esc(r.error||'The Forbidden Reach step did not finish.')}</span>`;
    else if(r.reach)h+=`<br><span class="hint">Forbidden Reach: ${fmt0(r.reach.n||0)} test ${r.reach.n===1?'nation':'nations'} reset (${esc(caHas(CAG_FR,r.reach.start)?CAG_FR[r.reach.start].n:r.reach.start||'')})${(r.reach.failed||[]).length?`, ${fmt0(r.reach.failed.length)} not`:''}</span>`;
    else if(r.vet)h+=`<br><span class="hint">Veterans: ${fmt0(r.vet.granted||0)} new${r.vet.had?`, ${fmt0(r.vet.had)} already`:''}${(r.vet.failed||[]).length?`, ${fmt0(r.vet.failed.length)} not given`:''}</span>`;}
  return h;
}
function cagPressRow(p){
  /* stale: still running after 15 minutes, by the server's clock (functions/ca-golive.js caGoList) */
  const busy=!!CAG.busy,stale=p.kind!=='back'&&p.state==='running'&&p.stale===true;
  const act=p.kind!=='back'&&(p.state==='scheduled'||stale)?(CAG.ask===p.id
    ?`<span class="adm-ask"><button type="button" class="btn small" data-act="cag-cancel" data-id="${esc(p.id)}"${busy?' disabled':''}>${stale?'Mark it as stopped':'Cancel this press'}</button> <button type="button" class="btn ghost small" data-act="cag-no">Keep it</button></span>`
    :`<button type="button" class="btn ghost small" data-act="cag-ask" data-id="${esc(p.id)}"${busy?' disabled':''}>${stale?'Stopped? Mark it…':'Cancel…'}</button>`):'';
  return `<tr data-cag-press="${esc(p.id)}"><td>${esc(adminTime(p.t))}<br><span class="hint">${esc(p.byName||p.by||'An admin')}</span></td><td><code>${esc(cagParts(p.parts).join(', '))}</code></td>
    <td>${p.kind==='back'?'Turned back':p.now?'At once':esc(cagWhenTxt(p.at))}</td><td>${cagState(p)}</td><td>${act}</td></tr>`;
}
function cagDryView(D){
  const N=D.nations||{total:0,regions:{}},R=Object.entries(N.regions||{});
  const part=P=>`<div class="cag-part" data-cag-part="${esc(P.part)}"><h4 class="cag-ph"><code>${esc(P.part)}</code> ${esc(P.label||CA_PARTS[P.part]||'')}</h4><ul class="cag-lines">
    <li class="${P.on?'cag-no':'cag-ok'}">${P.on?'Already on in the real regions.':'Dark in the real regions today.'}</li>
    <li class="${P.ready?'cag-ok':'cag-no'}">${P.ready?'Ready: its go-live pull request has marked it ready.':'Not ready: its go-live pull request has not marked it ready yet.'}</li>
    ${P.pending?`<li class="cag-no">A press is already waiting for it (${esc(P.pending)}${P.pendingAt?', '+esc(cagWhenTxt(P.pendingAt)):''}).</li>`:''}
    ${P.steps.length?P.steps.map(s=>`<li class="${s.ok?'cag-ok':'cag-no'}"><b>${esc(s.label||s.id)}</b>${s.lines.length?': '+s.lines.map(esc).join(' · '):''}</li>`).join('')
      :'<li>No go-live steps of its own: going live turns its switch on, and nothing else.</li>'}
    <li>Then its switch turns on: its pages, buttons and server requests open in every real region at once.</li></ul></div>`;
  /* the Forbidden Reach afterwards (#780): it stays open, and the press chooses its start */
  const RA=D.reach&&typeof D.reach==='object'?D.reach:null;
  const reach=RA?`<div class="cag-part cag-reach" data-cag-reach><h4 class="cag-ph">The Forbidden Reach afterwards</h4><ul class="cag-lines">
    <li>It stays open: testers carry on with the parts still dark, and every part goes live there first.</li>
    ${RA.err?`<li class="cag-no">${esc(RA.err)}</li>`:`<li><b>${fmt0(RA.nations||0)}</b> test ${RA.nations===1?'nation':'nations'} in it now.${D.ok?` <span class="cag-fr"><label class="lbl" for="cag-fr">Once live, put them back to</label> ${cagFrSelect('cag-fr',CAG.fr,true)} <span class="hint" id="cag-fr-line" aria-live="polite">${esc(cagFrLine(CAG.fr))}</span></span>`:''}</li>
    <li><b>${fmt0(RA.vetNew||0)}</b> ${RA.vetNew===1?'tester':'testers'} with a nation of their own would become Forbidden Reach Veterans${RA.vetHave?` (${fmt0(RA.vetHave)} already ${RA.vetHave===1?'is':'are'})`:''}: a badge on their real nation, given once.</li>`}</ul></div>`:'';
  const zone=typeof admTzName==='function'?admTzName(cagZone()||(typeof admTzDevice==='function'?admTzDevice():'')):'',min=cagZoneInput(Date.now()+2*60000);
  const t=cagAt(),when=D.ok?`<fieldset class="cag-when"><legend>When</legend>
      <label class="cag-r"><input type="radio" name="cag-when" data-cag="when" value="now"${CAG.when!=='at'?' checked':''}> Now</label>
      <label class="cag-r"><input type="radio" name="cag-when" data-cag="when" value="at"${CAG.when==='at'?' checked':''}> At a time</label>
      ${CAG.when==='at'?`<div class="cag-at"><label class="lbl" for="cag-at">Time${zone?', '+esc(zone):''}</label><input class="input" type="datetime-local" id="cag-at" data-cag="at" value="${esc(CAG.at)}" min="${esc(min)}">
      <span class="hint" id="cag-at-utc" aria-live="polite">${Number.isFinite(t)&&t?esc(cagUtc(t)):'Choose a day and a time.'}</span></div>`:''}</fieldset>
    <div class="row"><button type="button" class="btn" id="cag-press" data-act="cag-press"${CAG.busy||(CAG.when==='at'&&!Number.isFinite(t))?' disabled':''}>${esc(CAG.busy==='press'?'Pressing…':cagPressLabel())}</button>
      <span class="hint">One press. The server checks it against this dry run again first.</span></div>`
    :`<div class="err" role="alert"><p>These parts cannot go live:</p><ul>${(D.problems||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`;
  return `<div class="cag-dry" role="region" aria-labelledby="cag-dry-h"><h3 class="h3" id="cag-dry-h">Dry run · ${esc(adminTime(D.at))}</h3>
    <p class="hint">Nothing was changed.</p>
    <ul class="cag-facts"><li><b>${fmt0(N.total||0)}</b> nations in the ${R.length} real regions${N.npcs?`, and ${fmt0(N.npcs)} computer nations`:''}${R.length?`<details class="cag-regs"><summary>By region</summary><ul>${R.map(([r,n])=>`<li>${esc(typeof regName==='function'?regName(r):r)}: ${fmt0(n)}</li>`).join('')}</ul></details>`:''}</li>
      <li>Server build <code>${esc(D.server&&D.server.build||'unknown')}</code></li></ul>
    ${(D.plan||[]).map(part).join('')}${reach}${when}</div>`;
}
/* the turn-back's dry run (#778): what turning the part back does, and the one confirmation */
function cagBackView(B){
  const D=B.dry,again=D.mode==='again',N=D.nations||{total:0},busy=!!CAG.busy;
  const steps=D.steps.length?D.steps.map(s=>`<li class="${s.ok?'cag-ok':'cag-no'}"><b>${esc(s.label||s.id)}</b>${s.lines.length?': '+s.lines.map(esc).join(' · '):''}</li>`).join('')
    :`<li>No turn-back steps of its own: turning it back turns its switch off, and nothing else.</li>`;
  const facts=again
    ?`<li>Turned back ${esc(cagWhenTxt(D.last&&D.last.t))}: its switch is off. Its turn-back steps ${D.last&&D.last.state==='failed'?'failed':'stopped without finishing'}, and run again.</li>`
    :`${D.since?`<li class="cag-ok">Live in the real regions since ${esc(cagWhenTxt(D.since))}.</li>`:''}${D.until?`<li class="${D.left>0?'cag-ok':'cag-no'}">Can be turned back until ${esc(cagWhenTxt(D.until))}${D.left>0?` (${esc(cagLeft(D.left))} left)`:''}.</li>`:''}`;
  const then=again?'':`<li>Its switch goes off first: its pages, buttons and server requests close in every real region, and the old system returns. Everyone’s progress is kept. What the part saved is set aside, not deleted, and is found again if it goes live once more.</li>`;
  const what=again?`Run ${D.part}’s turn-back steps again`:`Turn ${D.part} back off now`;
  const act=!D.ok?`<div class="err" role="alert"><p>${esc(D.part)} cannot be turned back:</p><ul>${(D.problems||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`
    :B.ask?`<div class="row adm-ask" role="group" aria-label="Confirm"><span>${again?`Run ${esc(D.part)}’s turn-back steps again?`:`Turn ${esc(D.part)} back off in every real region now?`}</span>
        <button type="button" class="btn" id="cag-bk-go" data-act="cag-bk-go"${busy?' disabled':''}>${esc(CAG.busy==='bk'?'Turning back…':again?'Yes, run them':'Yes, turn it back')}</button>
        <button type="button" class="btn ghost" data-act="cag-bk-no"${busy?' disabled':''}>${again?'Not now':'Keep it live'}</button></div>`
    :`<div class="row"><button type="button" class="btn" id="cag-bk-ask" data-act="cag-bk-ask"${busy?' disabled':''}>${esc(what)}</button><span class="hint">The server checks it against this dry run again first.</span></div>`;
  return `<div class="cag-dry cag-bk" role="region" aria-labelledby="cag-bk-h"><h3 class="h3" id="cag-bk-h">Turn back <code>${esc(D.part)}</code> · dry run · ${esc(adminTime(D.at))}</h3>
    <p class="hint">Nothing was changed.</p>
    <ul class="cag-facts"><li><b>${fmt0(N.total||0)}</b> nations in the real regions</li><li>Server build <code>${esc(D.server&&D.server.build||'unknown')}</code></li></ul>
    <ul class="cag-lines">${facts}${steps}${then}</ul>
    ${D.warnings&&D.warnings.length?`<div class="cag-warn" role="note"><ul>${D.warnings.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
    ${act}<div class="row"><button type="button" class="btn ghost small" data-act="cag-bk-close"${busy?' disabled':''}>Close</button></div></div>`;
}
/* the parts live in the real regions, each with its 48 hours to turn back (#778) */
function cagLiveView(list){
  if(!list)return '';
  const live=Array.isArray(list.live)?list.live:[],again=Array.isArray(list.again)?list.again:[],busy=!!CAG.busy;
  const row=x=>`<tr data-cag-live="${esc(x.part)}"><td><code>${esc(x.part)}</code> ${esc(CA_PARTS[x.part]||'')}</td><td>${esc(cagWhenTxt(x.since))}</td>
    <td>${x.until?esc(cagWhenTxt(x.until)):'—'}${x.open?`<br><span class="hint">${esc(cagLeft(x.left))} left</span>`:''}</td>
    <td>${x.open?`<button type="button" class="btn ghost small" data-act="cag-bk-dry" data-id="${esc(x.part)}"${busy?' disabled':''}>Turn back…</button>`
      :`<button type="button" class="btn ghost small" data-act="cag-bk-dry" data-id="${esc(x.part)}" disabled>Turn back…</button><br><span class="hint">${x.since?'Its 48 hours are over.':'No time of going live is recorded.'}</span>`}</td></tr>`;
  const ag=again.map(x=>`<li data-cag-again="${esc(x.part)}"><code>${esc(x.part)}</code> was turned back, and its own turn-back steps ${x.state==='failed'?'failed':x.can?'stopped without finishing':'are running now'}.
    <button type="button" class="btn ghost small" data-act="cag-bk-dry" data-id="${esc(x.part)}"${busy||!x.can?' disabled':''}>Run them again…</button></li>`).join('');
  const B=CAG.bk,panel=!B?'':B.dry?cagBackView(B):B.err?`<p class="err" role="alert">${esc(B.err)}</p>`:'<p class="hint">Running the dry run…</p>';
  return `<h3 class="h3" id="cag-live-h">Live in the real regions</h3>
    <p class="hint">For 48 hours after a part goes live it can be turned back here: its switch goes off and the old system returns, with everyone’s progress kept. What the part saved is set aside, not deleted. Every turn-back is in the audit log.</p>
    ${live.length?`<div class="tbl-wrap"><table class="tbl cag-t" aria-labelledby="cag-live-h"><thead><tr><th>Part</th><th>Live since</th><th>Can be turned back until</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${live.map(row).join('')}</tbody></table></div>`
      :'<p class="hint" id="cag-none-live">No part is live in the real regions.</p>'}
    ${ag?`<ul class="cag-again">${ag}</ul>`:''}${panel}`;
}
/* the rollback exports (#779): each with its 48 hours, and what stands in the way of restoring it */
const CAG_WORD='RESTORE';
function cagExportState(x){
  const R=x.restore;
  if(x.state==='making')return x.stale?'Stopped before it was finished: it cannot be restored.':'Being made now.';
  if(x.state==='failed')return 'Failed before it was finished: it cannot be restored.'+(x.error?' ('+x.error+')':'');
  if(R&&R.state==='done')return `Restored ${adminTime(R.doneAt)}${R.byName?' by '+R.byName:''}: ${fmt0(R.put)} ${R.put===1?'nation':'nations'} put back.`;
  if(R&&R.state==='running'&&!x.mode)return 'Being restored now.';
  if(R&&x.mode==='again')return R.state==='failed'?'Its restore failed before it was finished.':'Its restore stopped without finishing.';
  return '';
}
function cagExportRow(x){
  const busy=!!CAG.busy,st=cagExportState(x),again=x.mode==='again';
  const why=!x.mode?'':!x.open?'Its 48 hours are over.':x.live.length?`Turn ${x.live.join(', ')} back first.`:'';
  const btn=x.mode?`<button type="button" class="btn ghost small" data-act="cag-rs-dry" data-id="${esc(x.id)}"${busy||!x.can?' disabled':''}>${again?'Run the restore again…':'Restore…'}</button>${why?`<br><span class="hint">${esc(why)}</span>`:''}`:'';
  return `<tr data-cag-x="${esc(x.id)}"><td>${esc(cagWhenTxt(x.at))}</td><td>${x.parts.map(k=>`<code>${esc(k)}</code>`).join(' ')}</td><td class="num">${fmt0(x.n)}</td>
    <td>${esc(cagWhenTxt(x.until))}${x.open?`<br><span class="hint">${esc(cagLeft(x.left))} left</span>`:''}</td><td>${st?`<span class="hint">${esc(st)}</span>`:''}${st&&btn?'<br>':''}${btn}</td></tr>`;
}
function cagRestoreView(P){
  const D=P.dry,busy=!!CAG.busy,again=D.mode==='again',parts=D.parts.join(', ');
  const facts=[`<li class="cag-ok">Made ${esc(cagWhenTxt(D.made))}, just before <code>${esc(parts)}</code> went live.</li>`,
    D.until?`<li class="${D.left>0?'cag-ok':'cag-no'}">Can be restored until ${esc(cagWhenTxt(D.until))}${D.left>0?` (${esc(cagLeft(D.left))} left)`:''}.</li>`:'',
    `<li><b>${fmt0(D.back)}</b> ${D.back===1?'nation':'nations'} would be put back as ${D.back===1?'it was':'they were'} then. Everything their players did since is undone, and every open page takes the restored nation as its newest save.</li>`,
    D.done?`<li>${fmt0(D.done)} put back already by the restore that ${D.restore&&D.restore.state==='failed'?'failed':'stopped'}; they are not put back twice.</li>`:'',
    D.gone?`<li>${fmt0(D.gone)} ${D.gone===1?'nation was':'nations were'} deleted since, and ${D.gone===1?'stays':'stay'} deleted.</li>`:'',
    `<li>${fmt0(D.fresh)} ${D.fresh===1?'nation was':'nations were'} founded since, and ${D.fresh===1?'is':'are'} kept as ${D.fresh===1?'it is':'they are'}.</li>`,
    `<li>${fmt0(D.paid)} ${D.paid===1?'account':'accounts'} paid since: what ${D.paid===1?'it':'they'} bought is kept, and worked out again from the billing records.</li>`].join('');
  const warn=`<div class="cag-warn" role="note"><p>The emergency way back. Turning a part back keeps everyone’s progress; a restore does not. Restore only if turning back was not enough.</p></div>`;
  const act=!D.ok?`<div class="err" role="alert"><p>This export cannot be restored:</p><ul>${(D.problems||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`
    :P.ask?`<div class="adm-ask cag-rs-ask" role="group" aria-label="Confirm"><label for="cag-rs-word">Type <b>${CAG_WORD}</b> to put every nation back as it was ${esc(cagWhenTxt(D.made))}</label>
        <div class="row"><input id="cag-rs-word" class="input" type="text" autocomplete="off" spellcheck="false" maxlength="20" value="${esc(P.word||'')}"${busy?' disabled':''}>
        <button type="button" class="btn" id="cag-rs-go" data-act="cag-rs-go"${busy||P.word!==CAG_WORD?' disabled':''}>${esc(CAG.busy==='rs'?'Restoring…':again?'Run the restore again':'Restore every nation')}</button>
        <button type="button" class="btn ghost" data-act="cag-rs-no"${busy?' disabled':''}>Not now</button></div></div>`
    :`<div class="row"><button type="button" class="btn" id="cag-rs-ask" data-act="cag-rs-ask"${busy?' disabled':''}>${again?'Run the restore again…':'Restore…'}</button><span class="hint">The server checks it against this dry run again first.</span></div>`;
  return `<div class="cag-dry cag-rs" role="region" aria-labelledby="cag-rs-h"><h3 class="h3" id="cag-rs-h">Restore the export of ${esc(adminTime(D.made))} · dry run · ${esc(adminTime(D.at))}</h3>
    <p class="hint">Nothing was changed.</p><ul class="cag-lines">${facts}</ul>${warn}
    ${act}<div class="row"><button type="button" class="btn ghost small" data-act="cag-rs-close"${busy?' disabled':''}>Close</button></div></div>`;
}
function cagExportsView(list){
  if(!list)return '';
  const xs=Array.isArray(list.exports)?list.exports:[],P=CAG.rs;
  const panel=!P?'':P.dry?cagRestoreView(P):P.err?`<p class="err" role="alert">${esc(P.err)}</p>`:'<p class="hint">Running the dry run…</p>';
  return `<h3 class="h3" id="cag-x-h">Rollback exports</h3>
    <p class="hint">Just before a part goes live, every nation is exported. Restoring an export puts every nation back as it was then, undoing everything players did since; purchases are kept. It is the emergency way back, once the part is turned back. Each export is deleted 48 hours after it was made. Every restore is in the audit log.</p>
    ${xs.length?`<div class="tbl-wrap"><table class="tbl cag-t" aria-labelledby="cag-x-h"><thead><tr><th>Made</th><th>Parts</th><th class="num">Nations</th><th>Deleted</th><th><span class="sr">State and actions</span></th></tr></thead><tbody>${xs.map(cagExportRow).join('')}</tbody></table></div>`
      :'<p class="hint" id="cag-none-x">No rollback export is kept.</p>'}${P&&P.err&&P.dry?`<p class="err" role="alert">${esc(P.err)}</p>`:''}${panel}`;
}
function cagSection(){
  if(!S.isOwner)return '';
  const L=caLive(),list=CAG.list,presses=list&&Array.isArray(list.presses)?list.presses:[],busy=!!CAG.busy;
  if(!list&&!CAG.busy&&!CAG.listErr)setTimeout(cagLoad,0);
  const waiting=new Map();for(const p of presses)if(p.state==='scheduled'||p.state==='running')for(const k of cagParts(p.parts))waiting.set(k,p);
  const dark=Object.keys(CA_PARTS).filter(k=>!L[k]),sel=CAG.sel.filter(k=>dark.includes(k)&&!waiting.has(k));
  const picks=dark.length?`<fieldset class="cag-parts"><legend>Parts still dark in the real regions</legend>${dark.map(k=>{const w=waiting.get(k);
      return `<label class="cag-pick"><input type="checkbox" data-cag="pick" value="${k}"${sel.includes(k)?' checked':''}${w||busy?' disabled':''}> <code>${k}</code> ${esc(CA_PARTS[k])}${w?` <span class="hint">· ${w.state==='running'?'going live now':'waiting: goes live '+esc(cagWhenTxt(w.at))}</span>`:''}</label>`;}).join('')}</fieldset>
    <div class="row"><button type="button" class="btn ghost" data-act="cag-dry"${!sel.length||busy?' disabled':''}>${CAG.busy==='dry'?'Running the dry run…':`Dry run${sel.length?` · ${sel.length} ${sel.length===1?'part':'parts'}`:''}`}</button></div>`
    :'<p class="hint">Every part is on in the real regions.</p>';
  const log=`<h3 class="h3" id="cag-log-h">Presses</h3>${CAG.listErr?`<p class="err" role="alert">${esc(CAG.listErr)}</p>`:!list?'<p class="hint">Fetching the presses…</p>':!presses.length?'<p class="hint">No part has been pressed yet.</p>'
    :`<div class="tbl-wrap"><table class="tbl cag-t" aria-labelledby="cag-log-h"><thead><tr><th>Pressed</th><th>Parts</th><th>Goes live</th><th>State</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${presses.map(cagPressRow).join('')}</tbody></table></div>`}
    <div class="row"><button type="button" class="btn ghost small" data-act="cag-reload"${busy?' disabled':''}>Fetch again</button>${list?`<span class="hint">checked ${esc(adminTime(list.at))}</span>`:''}</div>`;
  return `<section class="section cag" id="cag" aria-labelledby="cag-h"><h2 class="h2" id="cag-h">Put a part live</h2>
    <p class="hint">A part goes live in the real regions here and nowhere else. First a dry run, which changes nothing; then one press, now or at a time, which an admin can cancel until it goes live. A part can go live only once its own go-live pull request has marked it ready. Every press is in the audit log.</p>
    ${picks}${CAG.err?`<p class="err" role="alert">${esc(CAG.err)}</p>`:''}${CAG.dry?cagDryView(CAG.dry):''}${cagLiveView(list)}${cagExportsView(list)}${log}</section>`;
}
async function cagLoad(){
  if(CAG.busy)return;CAG.busy='list';CAG.listErr='';if(S.view==='admin-forbidden')render();
  try{CAG.list=await adminRequest({op:'caGoList'});}catch(e){CAG.listErr=e.message||'The presses could not be fetched.';}
  CAG.busy='';if(S.view==='admin-forbidden')render();
}
/* the time typed: kept, and the line under it and the button's words follow without a redraw (which would take the
   focus out of the field) */
function cagAtTyped(v){
  CAG.at=String(v||'').slice(0,16);const t=cagAt(),u=document.getElementById('cag-at-utc'),b=document.getElementById('cag-press');
  if(u)u.textContent=Number.isFinite(t)&&t?cagUtc(t):'Choose a day and a time.';
  if(b&&!CAG.busy){b.textContent=cagPressLabel();b.disabled=!Number.isFinite(t);}
}
document.addEventListener('change',e=>{
  const el=e.target;if(!el||!el.dataset||!el.dataset.cag||!S.isOwner||S.view!=='admin-forbidden')return;
  const k=el.dataset.cag;
  if(k==='pick'){const v=el.value;CAG.sel=el.checked?[...new Set([...CAG.sel,v])]:CAG.sel.filter(x=>x!==v);CAG.dry=null;CAG.err='';render();return;}
  /* "at a time" starts at the next whole hour */
  if(k==='when'){CAG.when=el.value==='at'?'at':'now';const h=36e5,t=Date.now();if(CAG.when==='at'&&!CAG.at)CAG.at=cagZoneInput(t+h-t%h);render();return;}
  if(k==='at')cagAtTyped(el.value);
  /* the Reach's start (#780): kept, and the line under it follows without a redraw */
  if(k==='cag-fr'){CAG.fr=caHas(CAG_FR,el.value)?el.value:'';const l=document.getElementById('cag-fr-line');if(l)l.textContent=cagFrLine(CAG.fr);}
});
document.addEventListener('input',e=>{const el=e.target;if(!el||!S.isOwner)return;if(el.id==='cag-at')cagAtTyped(el.value);
  if(el.id==='cag-rs-word'&&CAG.rs){CAG.rs.word=String(el.value||'').trim().slice(0,20);const b=document.getElementById('cag-rs-go');if(b&&!CAG.busy)b.disabled=CAG.rs.word!==CAG_WORD;}});
document.addEventListener('click',async e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.isOwner)return;const a=el.dataset.act,id=el.dataset.id||'';if(!/^cag-/.test(a))return;
  if(a==='cag-reload'){cagLoad();return;}
  if(a==='cag-ask'){CAG.ask=id;render();return;}
  if(a==='cag-no'){CAG.ask='';render();return;}
  if(a==='cag-bk-ask'&&CAG.bk&&CAG.bk.dry&&!CAG.busy){CAG.bk.ask=true;render();const b=document.getElementById('cag-bk-go');if(b)b.focus();return;}
  if(a==='cag-bk-no'&&CAG.bk){CAG.bk.ask=false;render();return;}
  if(a==='cag-bk-close'&&!CAG.busy){CAG.bk=null;render();return;}
  if(a==='cag-rs-ask'&&CAG.rs&&CAG.rs.dry&&!CAG.busy){CAG.rs.ask=true;CAG.rs.word='';render();const w=document.getElementById('cag-rs-word');if(w)w.focus();return;}
  if(a==='cag-rs-no'&&CAG.rs){CAG.rs.ask=false;CAG.rs.word='';render();return;}
  if(a==='cag-rs-close'&&!CAG.busy){CAG.rs=null;render();return;}
  if(CAG.busy)return;
  /* the restore's dry run (#779) */
  if(a==='cag-rs-dry'&&/^g[0-9a-f]{19}$/.test(id)){
    CAG.busy='rs-dry';CAG.rs={id,dry:null,err:'',ask:false,word:''};render();
    try{CAG.rs.dry=await adminRequest({op:'caRestoreDry',id});}catch(err){CAG.rs.err=err.message||'The dry run did not work.';}
    CAG.busy='';render();return;
  }
  if(a==='cag-rs-go'&&CAG.rs&&CAG.rs.dry&&CAG.rs.dry.ok&&CAG.rs.word===CAG_WORD){
    const D=CAG.rs.dry;CAG.busy='rs';render();
    try{const r=await adminRequest({op:'caRestore',id:D.id,digest:D.digest,word:CAG.rs.word}),R=r&&r.restore;
      toast(r&&r.already?'That restore was already made.':R&&R.state==='failed'?`The restore did not finish: ${R.error||'run it again.'}`
        :`Every nation is back as it was ${cagWhenTxt(D.made)}: ${fmt0(R?R.put:0)} put back.`);
      CAG.rs=null;}
    catch(err){CAG.rs.err=err.message||'That did not work.';CAG.rs.ask=false;CAG.rs.word='';if(err&&(err.code==='ca_changed'||/changed since the dry run/.test(err.message||'')))CAG.rs.dry=null;}
    CAG.busy='';CAG.list=null;await cagLoad();return;
  }
  /* the turn-back's dry run (#778) */
  if(a==='cag-bk-dry'&&caHas(CA_PARTS,id)){
    CAG.busy='bk-dry';CAG.bk={part:id,dry:null,err:'',ask:false};render();
    try{CAG.bk.dry=await adminRequest({op:'caBackDry',part:id});}catch(err){CAG.bk.err=err.message||'The dry run did not work.';}
    CAG.busy='';render();return;
  }
  if(a==='cag-bk-go'&&CAG.bk&&CAG.bk.dry&&CAG.bk.dry.ok){
    const D=CAG.bk.dry;CAG.busy='bk';render();
    try{const r=await adminRequest({op:'caBack',part:D.part,digest:D.digest});
      toast(r&&r.already?'That turn-back was already made.':r&&r.state==='failed'?`${D.part} is off, but ${r.error||'a turn-back step failed.'}`
        :D.mode==='again'?`${D.part}: its turn-back steps have run.`:`${D.part} is turned back: the old system is back in every real region.`);
      CAG.bk=null;}
    catch(err){CAG.bk.err=err.message||'That did not work.';CAG.bk.ask=false;if(err&&(err.code==='ca_changed'||/changed since the dry run/.test(err.message||'')))CAG.bk.dry=null;}
    CAG.busy='';CAG.list=null;await cagLoad();return;
  }
  if(a==='cag-dry'){
    const parts=CAG.sel.filter(k=>caHas(CA_PARTS,k));if(!parts.length)return;
    CAG.busy='dry';CAG.dry=null;CAG.err='';CAG.when='now';render();
    try{CAG.dry=await adminRequest({op:'caGoDry',parts});}catch(err){CAG.err=err.message||'The dry run did not work.';}
    CAG.busy='';render();return;
  }
  if(a==='cag-press'&&CAG.dry&&CAG.dry.ok){
    const at=cagAt();if(!Number.isFinite(at)){toast('Choose a day and a time first.');return;}
    const D=CAG.dry;CAG.busy='press';CAG.err='';CAG.rs=null;render();
    try{const r=await adminRequest({op:'caGoPress',parts:D.parts,at,digest:D.digest,fr:CAG.fr});
      const what=D.parts.join(', ');
      toast(r&&r.state==='failed'?`${what}: ${r.error||'going live failed.'}`:r&&r.state==='scheduled'?`${what} will go live ${cagWhenTxt(r.at)}.`:r&&r.already?`That press was already made.`:`${what} ${D.parts.length===1?'is':'are'} live in the real regions.`);
      CAG.dry=null;CAG.sel=[];CAG.when='now';CAG.at='';CAG.fr='fresh';}
    catch(err){CAG.err=err.message||'The press did not work.';if(err&&(err.code==='ca_changed'||/changed since the dry run/.test(err.message||'')))CAG.dry=null;}
    CAG.busy='';CAG.list=null;await cagLoad();return;
  }
  if(a==='cag-cancel'&&id){
    CAG.busy='cancel';render();
    try{const r=await adminRequest({op:'caGoCancel',id});CAG.ask='';toast(r&&r.state==='cancelled'?'The press is cancelled: nothing went live.':'The press is marked as stopped.');}
    catch(err){toast(err.message||'That did not work.');}
    CAG.busy='';CAG.list=null;await cagLoad();
  }
});
/* below the switches, on Admin portal › Forbidden Reach (caAdmSection, the read-only list, is the gate's own) */
caAdmSection=(f=>function(){return f.apply(this,arguments)+cagSection();})(caAdmSection);
go=(f=>function(v){if(v==='admin-forbidden'&&S.view!=='admin-forbidden')Object.assign(CAG,{dry:null,err:'',list:null,listErr:'',ask:'',sel:[],when:'now',at:'',bk:null,rs:null,fr:'fresh'});return f.apply(this,arguments);})(go);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.cag={CAG,CAG_FR,cagSection,cagZoneMs,cagZoneInput,cagOffset};}catch(e){}

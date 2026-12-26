/*@lazy staff*/
/* ───────── the admin portal: Events › Colloquium (AMA) ─────────
   Create a session (the next numeral is the server's), prepare it, preview its proclamations and its notice, announce
   it for a time or open it now, extend or close it, archive it with a concluding statement; check every chat has each
   proclamation and deliver one again (the same lines, never a second); the questions waiting for an answer, and the
   session's statistics (colloquiumStat, the session and its questions). The first session is prepared as a draft
   (ccSeed) the first time an admin opens the page. */
const CCA={sel:0,ed:null,ask:'',busy:'',err:'',ok:'',seeded:false,chk:{},prevK:'open',h:24};
function ccaToLocal(t){if(!t)return '';const d=new Date(t),p=v=>String(v).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;}
/* the editor shows the session as saved until the admin changes something (then their changes stay until saved) */
function ccaEd(s){if(!CCA.ed||CCA.ed.n!==s.n||!CCA.ed.dirty)CCA.ed={n:s.n,ti:s.ti,th:s.th,intro:s.intro,op:ccaToLocal(s.op),h:String(Math.round((s.dur||CC_DUR)/CC_HOUR)),ce:s.ce,dirty:false};return CCA.ed;}
async function ccaCall(d,ok){
  if(CCA.busy)return null;CCA.busy=d.op;CCA.err='';CCA.ok='';render();
  try{const r=await cbCall(d);CCA.ok=ok?ok(r):'Done.';CCA.ask='';return r;}
  catch(e){CCA.err=e&&e.message?e.message:'That did not work. Try again in a moment.';return null;}
  finally{CCA.busy='';render();}
}
/*@lazy-view*/
function ccaView(){
  ccListen();
  /* a moderator or an ambassador reads the sessions; preparing, announcing and answering are an admin's (18 Dec 2026) */
  if(portalRole()!=='admin')return ccaReadView();
  const head=`<p class="eyebrow">Admin portal · Events</p><h1 class="display">Colloquium Conditorum</h1>
    <p class="lede">The official developer AMA. Prepare a session, announce it or open it, and every ruler in every region hears of it: a SYSTEM proclamation in each region’s chat, the world, French and Spanish chats, and a notice pinned in every player’s bell until they read it. Sessions are numbered by the server, in order.</p>
    <div class="row"><button type="button" class="btn ghost" data-act="go" data-v="colloquium">Open the Colloquium page</button></div>`;
  if(!S.db)return admShell('admin-colloquium',head+'<div class="info">This page needs a connection.</div>');
  const L=CC.adm;
  if(L==null)return admShell('admin-colloquium',head+'<p class="hint">Fetching the sessions…</p>');
  if(!L.length&&!CCA.seeded){CCA.seeded=true;cbCall({op:'ccSeed'}).catch(e=>{CCA.err=e&&e.message||'The first session could not be prepared.';render();});}
  if(!L.length)return admShell('admin-colloquium',head+'<p class="hint">Preparing Colloquium Conditorum I as a draft…</p>'+(CCA.err?`<p class="err">${esc(CCA.err)}</p>`:''));
  const s=L.find(x=>x.n===CCA.sel)||L[0];CCA.sel=s.n;const ph=ccPhase(s),E=ccaEd(s);
  ccQLoad(s.n,ph==='open'||ph==='ann');ccAdmSeenSet(s.n,s.q);ccaStat(s.n);
  const pick=`<nav class="cca-pick" aria-label="Sessions">${L.map(x=>`<button type="button" class="chip-btn${x.n===s.n?' on':''}" data-act="cca-sel" data-n="${x.n}" aria-pressed="${x.n===s.n}">${roman(x.n)} · ${CC_ST[ccPhase(x)][1]}</button>`).join('')}<button type="button" class="btn ghost small" data-act="cca-new"${CCA.busy?' disabled':''}>New session</button></nav>`;
  const msg=(CCA.err?`<p class="err cca-msg" role="alert">${esc(CCA.err)}</p>`:'')+(CCA.ok?`<p class="info cca-msg" role="status">${esc(CCA.ok)}</p>`:'');
  const early=ph==='draft'||ph==='ann';
  const form=`<form class="rmb-form cca-f" id="cca-f" novalidate><h2 class="h3">${ccName(s.n)} ${ccStatusChip(ph)}</h2>
    <label class="lbl" for="cca-ti">Title</label><input class="input" id="cca-ti" maxlength="${CC_TITLE}" value="${esc(E.ti)}" placeholder="The First Dialogue">
    <label class="lbl" for="cca-th">Theme (optional)</label><input class="input" id="cca-th" maxlength="${CC_TITLE}" value="${esc(E.th)}" placeholder="Anything at all">
    <label class="lbl" for="cca-intro">Introductory message</label><textarea class="input" id="cca-intro" rows="10" maxlength="${CC_INTRO}">${esc(E.intro)}</textarea>
    ${early?`<div class="cb-nf-row"><span><label class="lbl" for="cca-op">Opening (your time${ccTz()?', '+esc(ccTz()):''})</label><input class="input" type="datetime-local" id="cca-op" value="${esc(E.op)}"></span>
      <span><label class="lbl" for="cca-h">Lasts (hours)</label><input class="input" type="number" id="cca-h" min="1" max="336" step="1" value="${esc(E.h)}"></span></div>
      <p class="hint">${E.op?`Opens ${esc(ccWhen(new Date(E.op).getTime()))} (${esc(new Date(E.op).toISOString().slice(0,16).replace('T',' '))} UTC), closes ${esc(ccWhen(new Date(E.op).getTime()+(+E.h||72)*CC_HOUR))}.`:'No opening time yet: open it now, or choose a time to announce it.'} The default is 72 hours. A reminder goes out 24 hours before the close when the session lasts 36 hours or more.</p>`
      :`<p class="hint">Opened ${esc(ccWhen(s.op))}; ${ph==='open'?'closes':'closed'} ${esc(ccWhen(s.cl))}.</p>`}
    ${ph==='closed'||ph==='arch'?`<label class="lbl" for="cca-ce">Concluding statement (optional)</label><textarea class="input" id="cca-ce" rows="5" maxlength="${CC_CE}">${esc(E.ce)}</textarea>`:''}
    <div class="row"><button class="btn" type="submit"${CCA.busy?' disabled':''}>${CCA.busy==='ccSave'?'Saving…':'Save'}</button>${E.dirty?'<span class="hint">Unsaved changes</span>':''}</div></form>`;
  const ask=k=>CCA.ask===k;
  const yes=(k,l,dl)=>`<div class="adm-ask"><p>${dl}</p><div class="row"><button type="button" class="btn small" data-act="cca-yes" data-k="${k}"${CCA.busy?' disabled':''}>${CCA.busy?'Working…':l}</button><button type="button" class="btn ghost small" data-act="cca-no">Cancel</button></div></div>`;
  let acts='';
  if(ph==='draft')acts=`<button type="button" class="btn" data-act="cca-ask" data-k="ann"${E.op?'':' disabled'}>Announce</button><button type="button" class="btn" data-act="cca-ask" data-k="open">Open now</button><button type="button" class="btn ghost danger" data-act="cca-ask" data-k="drop">Delete draft</button>
    ${ask('ann')?yes('ann','Yes, announce it',`Announce ${ccName(s.n)} to every player now, opening ${esc(ccWhen(s.op))}? A proclamation goes to every chat and every bell. Save your changes first.`):''}${ask('open')?yes('open','Yes, open the Forum',`Open ${ccName(s.n)} now, for ${Math.round(s.dur/CC_HOUR)} hours? A proclamation goes to every chat and every bell at once. Save your changes first.`):''}${ask('drop')?yes('drop','Yes, delete it',`Delete the draft of ${ccName(s.n)}? Nobody has seen it.`):''}`;
  else if(ph==='ann')acts=`<button type="button" class="btn" data-act="cca-ask" data-k="open">Open now</button><span class="hint">Opens by itself ${esc(ccWhen(s.op))}.</span>${ask('open')?yes('open','Yes, open the Forum now',`Open ${ccName(s.n)} now instead of ${esc(ccWhen(s.op))}?`):''}`;
  else if(ph==='open')acts=`<span class="cca-ext"><label class="lbl" for="cca-eh">Extend by (hours)</label><input class="input" type="number" id="cca-eh" min="1" max="168" value="${CCA.h}"></span><button type="button" class="btn ghost" data-act="cca-ask" data-k="ext">Extend</button><button type="button" class="btn" data-act="cca-ask" data-k="close">Close now</button>
    ${ask('ext')?yes('ext','Yes, extend it',`Extend ${ccName(s.n)} by ${CCA.h} hours, to ${esc(ccWhen(s.cl+CCA.h*CC_HOUR))}? Every chat and bell is told the new time.`):''}${ask('close')?yes('close','Yes, conclude it now',`Conclude ${ccName(s.n)} now? New questions, replies and votes stop; you can still answer.`):''}`;
  else if(ph==='closed')acts=`<button type="button" class="btn" data-act="cca-ask" data-k="arch">Archive</button>${ask('arch')?yes('arch','Yes, archive it',`Archive ${ccName(s.n)} with the concluding statement above? It stays readable for good, and you can still answer.`):''}`;
  else acts='<span class="hint">Archived. You can still answer its questions and change its concluding statement.</span>';
  const life=`<section class="section"><h2 class="h3">Lifecycle</h2><div class="row cca-acts">${acts}</div></section>`;
  const I={n:s.n,op:early?(E.op?new Date(E.op).getTime():s.op||Date.now()+DAY):s.op,cl:early?(E.op?new Date(E.op).getTime()+(+E.h||72)*CC_HOUR:s.cl||Date.now()+4*DAY):s.cl,ti:E.ti};
  const pk=CCA.prevK,prev=`<section class="section cca-prev"><h2 class="h3">Preview</h2><div class="seg" role="group" aria-label="Which proclamation">${[['ann','Announced'],['open','Opened'],['remind','Final call'],['ext1','Extended'],['close','Concluded']].map(([k,l])=>`<button type="button" class="seg-b${pk===k?' on':''}" data-act="cca-prev" data-v="${k}" aria-pressed="${pk===k}">${l}</button>`).join('')}</div>
    <div class="cca-prev-g"><div><p class="lbl">In every chat</p><ul class="rgc-list cca-chat">${`<li class="rgc-l rgc-sys cc-chat">${ccProcHTML(pk,I,{from:'preview',t:Date.now()})}</li>`}</ul></div>
    <div><p class="lbl">In every bell, until read</p>${ccaBellPrev(pk,I)}<p class="lbl" style="margin-top:14px">In the menu</p><p class="cca-navprev"><span class="nav-btn">${NAV_ICONS.colloquium}<span class="nav-l">Colloquium (AMA)</span>${pk==='close'?'':pk==='ann'?'<span class="badge cc-soon">Soon</span>':'<span class="badge cc-live">AMA OPEN</span>'}</span></p></div></div></section>`;
  const evs=Object.entries(s.ev).sort((a,b)=>a[1].t-b[1].t);
  const deliv=`<section class="section"><h2 class="h3">Proclamations delivered</h2>${evs.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Event</th><th>When</th><th>Line id</th><th class="num">Chats</th><th>State</th><th></th></tr></thead><tbody>${evs.map(([k,e])=>{const c=CCA.chk[s.n+':'+k];
    return `<tr><td>${esc(ccProcWords(k,I).h)}${/^ext/.test(k)?' (extension '+k.slice(3)+')':''}</td><td>${esc(ccShort(e.t))}</td><td><code>${esc(e.id)}</code></td><td class="num">${e.w||'–'}</td><td>${e.ok?'Delivered':'<b>Pending</b>'}${c?`<br><span class="hint">${c.busy?'Checking…':c.err?esc(c.err):`${c.found} of ${c.chats} chats have it${c.missing&&c.missing.length?': missing '+esc(c.missing.join(', ')):''}`}</span>`:''}</td>
      <td class="row"><button type="button" class="linkish small" data-act="cca-chk" data-k="${k}">Verify</button><button type="button" class="linkish small" data-act="cca-redo" data-k="${k}"${CCA.busy?' disabled':''}>Deliver again</button></td></tr>`;}).join('')}</tbody></table></div>
    <p class="hint">Delivering again writes the same line under the same id in every chat: a chat that has it keeps one, a chat that lost it gets it back. The schedule (every five minutes) also retries any still pending.</p>`:'<p class="hint">Nothing proclaimed yet.</p>'}</section>`;
  const Z=CC.qs[s.n],Q=Z&&Z.list?Z.list.filter(p=>!p.hd):null,wait=Q?Q.filter(p=>!(p.an&&p.an.x)).sort((a,b)=>b.vc-a.vc||a.t-b.t):null;
  const qsec=`<section class="section"><h2 class="h3">Questions without an official response${wait?` (${wait.length})`:''}</h2>${!wait?'<p class="hint">Fetching…</p>':!wait.length?'<p class="hint">None. Every question has its response.</p>':`<ol class="cca-wait">${wait.slice(0,30).map(p=>`<li><a href="#colloquium/${s.n}/${p.id}" data-act="cc-q" data-n="${s.n}" data-q="${p.id}">${esc(p.ti)}</a> <span class="hint">${fmt0(p.vc)} support · ${p.rc} ${p.rc===1?'reply':'replies'} · ${esc(p.nm)} · ${esc(rel(p.t))}${p.qs==='consider'?' · under consideration':''}</span></li>`).join('')}</ol>`}</section>`;
  return admShell('admin-colloquium',head+pick+msg+form+life+prev+deliv+qsec+ccaStats(s));
}
function ccaBellPrev(k,I){
  const W=ccProcWords(k,I),lat={ann:'Nuntiatum',open:'Apertum',remind:'Ultima vocatio',close:'Conclusum'}[k]||'Prorogatum';
  const fake={...I,last:{k,t:Date.now(),id:'x'},la:0,st:k==='ann'?'ann':k==='close'?'closed':'open'},keep=CC.now;let x=null;
  try{CC.now=fake;x=ccBellPin({ccs:0},Date.now());}catch(e){}finally{CC.now=keep;}
  return `<div class="notif-pop cca-bell" aria-hidden="true"><ul class="nts"><li class="nt-item pin new cc-nt"><span class="nt"><span class="nt-k"><span class="cc-nt-k">${ccSeal(I.n,'cc-nt-seal')}Colloquium Conditorum ${roman(I.n)} — <span lang="la">${lat}</span></span></span><span class="nt-x">${esc(x?x.txt:'')}</span><span class="cc-nt-cta">${esc(W.b)} →</span></span></li></ul></div>`;
}
function ccaStat(n){
  if(!S.db||!S.isOwner)return;const c=CC.stat[n];if(c&&Date.now()-c.at<60e3)return;CC.stat[n]={at:Date.now(),d:c?c.d:null};
  S.db.doc('colloquiumStat/'+n).get().then(s=>{CC.stat[n]={at:Date.now(),d:s.exists?s.data()||{}:{}};if(S.view==='admin-colloquium')quietRender();},()=>{});
}
function ccaStats(s){
  const d=(CC.stat[s.n]&&CC.stat[s.n].d)||null,Z=CC.qs[s.n],Q=Z&&Z.list?Z.list.filter(p=>!p.hd):[],C=ccCounts(s);
  const rt=d&&d.rt&&d.rt.c?d.rt.s/d.rt.c:0,rg=d&&d.rg?Object.entries(d.rg).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]):[];
  const top=Q.slice().sort((a,b)=>b.vc-a.vc).slice(0,5);
  const row=(l,v,h)=>`<div><dt>${l}</dt><dd>${v}</dd>${h?`<dd class="hint">${h}</dd>`:''}</div>`;
  return `<section class="section"><h2 class="h3">Statistics</h2>${!d?'<p class="hint">Fetching…</p>':''}
    <dl class="cc-nums cca-nums">${row('Unique participants',fmt0(s.p),'asked, replied or supported')}${row('Unique readers',fmt0(d&&d.rd||0),'opened the page')}${row('Questions',fmt0(C.q))}${row('Answered',fmt0(C.a),C.q?Math.round(100*C.a/C.q)+'% complete':'')}
      ${row('Total support',fmt0(C.v))}${row('Average response time',rt?ccIn(rt):'–')}${row('Proclamations seen',fmt0(d&&d.imp||0),'players, in chat or the bell')}${row('From a chat proclamation',fmt0(d&&d.chat||0),'players who followed one')}
      ${row('From the bell',fmt0(d&&d.bell||0),'notification-driven visits')}${row('From the menu',fmt0(d&&d.nav||0),'players who opened it there')}</dl>
    ${top.length?`<h3 class="lbl">Most supported</h3><ol class="cca-wait">${top.map(p=>`<li><a href="#colloquium/${s.n}/${p.id}" data-act="cc-q" data-n="${s.n}" data-q="${p.id}">${esc(p.ti)}</a> <span class="hint">${fmt0(p.vc)} · ${esc(CC_QS[p.qs])}</span></li>`).join('')}</ol>`:''}
    ${rg.length?`<h3 class="lbl">Participants by region</h3><div class="tbl-wrap"><table class="tbl"><tbody>${rg.map(([r,v])=>`<tr><td>${esc(r==='none'?'No region':regName(r)||r)}</td><td class="num">${fmt0(v)}</td></tr>`).join('')}</tbody></table></div>`:''}
    <p class="hint">Each player counts once per figure and session. Counted by the server (colloquiumStat), so nothing here costs the players a read.</p></section>`;
}
function ccaSaveArgs(s){const E=CCA.ed,ph=ccPhase(s),d={op:'ccSave',n:s.n,ti:E.ti,th:E.th,intro:E.intro,ce:E.ce||''};
  if(ph==='draft'||ph==='ann'){const t=E.op?new Date(E.op).getTime():0;if(E.op&&!(t>0))return null;d.at=t||0;d.dur=+E.h||72;}return d;}
async function ccaSaveFirst(s){const d=ccaSaveArgs(s);if(!d){CCA.err='Choose a valid opening time.';render();return false;}return !!(await ccaCall(d,()=>'Saved.'));}
/* the admin menu's count: questions of the current session without an official answer */
function ccaWaiting(){try{const c=CC.now,s=c&&(CC.adm||[]).find(x=>x.n===c.n);return s&&ccPhase(s)!=='draft'?Math.max(0,s.q-s.a):0;}catch(e){return 0;}}
ADM_VIEWS.push('admin-colloquium');
shell=(f=>function(){if(S.view==='admin-colloquium'&&portalOk('admin-colloquium'))return ccaView();return f.apply(this,arguments);})(shell);
function ccaReadView(){
  const head=`<p class="eyebrow">${portalRole()==='amb'?'Ambassador':'Moderator'} · Events</p><h1 class="display">Colloquium Conditorum</h1>
    <p class="lede">The official developer AMA, as the admins prepare and run it: each session, where it stands and how many questions wait for an answer. Players ask and vote on the Colloquium page; the admins answer there.</p>
    <div class="row"><button type="button" class="btn ghost" data-act="go" data-v="colloquium">Open the Colloquium page</button></div>`;
  if(!S.db)return admShell('admin-colloquium',head+'<div class="info">This page needs a connection.</div>');
  const L=CC.adm;
  if(L==null)return admShell('admin-colloquium',head+'<p class="hint">Fetching the sessions…</p>');
  if(!L.length)return admShell('admin-colloquium',head+'<p class="hint">No session has been prepared yet.</p>');
  const when=t=>t?esc(fmtDate(t)+', '+fmtTime(t)):'—';
  return admShell('admin-colloquium',head+`<div class="tbl-wrap"><table class="tbl cca-read"><thead><tr><th>Session</th><th>Theme</th><th>Where it stands</th><th>Opens</th><th class="num">Questions</th><th class="num">Answered</th></tr></thead><tbody>
    ${L.map(s=>`<tr><td><b>${esc(ccName(s.n))}</b>${s.ti?`<br><span class="hint">${esc(s.ti)}</span>`:''}</td><td>${esc(s.th||'—')}</td><td><span class="chip">${esc((CC_ST[ccPhase(s)]||['',''])[1])}</span></td><td>${when(s.op)}</td><td class="num">${Number(s.q)||0}</td><td class="num">${Number(s.a)||0}</td></tr>`).join('')}
  </tbody></table></div>`);
}
go=(f=>function(v){if(v==='admin-colloquium'&&S.view!=='admin-colloquium'){CCA.ask='';CCA.err='';CCA.ok='';CCA.ed=null;}return f.apply(this,arguments);})(go);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.isOwner)return;const a=el.dataset.act;if(a.slice(0,4)!=='cca-')return;
  const s=(CC.adm||[]).find(x=>x.n===CCA.sel);
  if(a==='cca-sel'){CCA.sel=+el.dataset.n;CCA.ed=null;CCA.ask='';CCA.err='';CCA.ok='';render();return;}
  if(a==='cca-new'){ccaCall({op:'ccSave'},r=>{CCA.sel=r&&r.n||CCA.sel;CCA.ed=null;return `${ccName(r.n)} is prepared as a draft.`;});return;}
  if(a==='cca-prev'){CCA.prevK=el.dataset.v;render();return;}
  if(a==='cca-ask'){CCA.ask=el.dataset.k;CCA.err='';CCA.ok='';render();return;}
  if(a==='cca-no'){CCA.ask='';render();return;}
  if(!s)return;
  if(a==='cca-yes'){const k=el.dataset.k,n=s.n,say=r=>r&&r.delivered!=null?` The proclamation reached ${r.delivered} of ${r.chats} chats.`:'';
    if((k==='ann'||k==='open')&&CCA.ed&&CCA.ed.dirty){ccaSaveFirst(s).then(ok=>{if(ok){CCA.ed=null;ccaCall({op:k==='ann'?'ccAnnounce':'ccOpen',n},r=>`${ccName(n)} is ${k==='ann'?'announced':'open'}.`+say(r));}});return;}
    if(k==='ann')ccaCall({op:'ccAnnounce',n},r=>`${ccName(n)} is announced.`+say(r));
    else if(k==='open')ccaCall({op:'ccOpen',n},r=>`${ccName(n)} is open.`+say(r));
    else if(k==='close')ccaCall({op:'ccClose',n},r=>`${ccName(n)} is concluded.`+say(r));
    else if(k==='ext')ccaCall({op:'ccExtend',n,h:CCA.h},r=>`${ccName(n)} is extended.`+say(r));
    else if(k==='arch')ccaCall({op:'ccArchive',n,...(CCA.ed&&CCA.ed.dirty?{ce:CCA.ed.ce||''}:{})},()=>`${ccName(n)} is archived.`);
    else if(k==='drop')ccaCall({op:'ccDrop',n},()=>{CCA.sel=0;CCA.ed=null;return `The draft of ${ccName(n)} is deleted.`;});
    return;}
  if(a==='cca-chk'){const k=el.dataset.k,key=s.n+':'+k;CCA.chk[key]={busy:true};render();
    cbCall({op:'ccCheck',n:s.n,k}).then(r=>{CCA.chk[key]=r;},e2=>{CCA.chk[key]={err:e2&&e2.message||'It could not be checked.'};}).finally(()=>render());return;}
  if(a==='cca-redo'){const k=el.dataset.k;ccaCall({op:'ccRedeliver',n:s.n,k},r=>`Delivered again to ${r.delivered} of ${r.chats} chats.`).then(()=>{delete CCA.chk[s.n+':'+k];});return;}
});
document.addEventListener('input',e=>{const t=e.target,id=t&&t.id||'';if(id.slice(0,4)!=='cca-'||!CCA.ed)return;
  const E=CCA.ed,map={'cca-ti':'ti','cca-th':'th','cca-intro':'intro','cca-op':'op','cca-h':'h','cca-ce':'ce'};
  if(id==='cca-eh'){CCA.h=Math.max(1,Math.min(168,Math.round(+t.value)||24));return;}
  if(map[id]){E[map[id]]=t.value;E.dirty=true;}});
document.addEventListener('change',e=>{const t=e.target;if(t&&(t.id==='cca-op'||t.id==='cca-h'))render();});
document.addEventListener('submit',e=>{if(!e.target||e.target.id!=='cca-f')return;e.preventDefault();const E=CCA.ed,s=(CC.adm||[]).find(x=>x.n===CCA.sel);if(!E||!s)return;
  const d=ccaSaveArgs(s);if(!d){CCA.err='Choose a valid opening time.';render();return;}
  ccaCall(d,()=>{CCA.ed=null;return 'Saved.';});});

/* the tests' window */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.cc=()=>({go:v=>go(v),open:(n,q,r)=>ccOpenQ(n,q,r),chat:on=>rgcOpen(on),CC,CCA,ccPhase,ccSess,ccBriefOf,ccProcWords,ccProcHTML,ccNavState,ccBellPin,ccHash,ccSorted,ccHit,ccRemindAt,ccOrd,ccIn});}catch(e){}

/*@lazy-end*/
/* Nation market: reservations stay in the nation's saved record until the
   referee's terminal result has been applied in the same save as the credit. */
/* The Post an offer form keeps what the player chose and typed in MK: the offer type, the amounts as typed (ga, wa) and
   the resources (gv, '' for the first in the list; wv). The page is drawn again every few seconds (the region's saves,
   the market's own snapshots, the clock), and a drawing that holds what the form holds leaves the form alone
   (renderPatch). Kept nowhere, every redraw put 15 Food for 20 Goods back while the player was still setting up an
   offer (bug VIT-EV5O2, 13 December 2026). A posted offer sets the form back (mkFormReset). */
const MK_FORM={kind:'buy',ga:'15',gv:'',wa:'20',wv:'goods'};
const MK={docs:new Map(),unsub:null,reg:'',ready:false,busy:false,search:'',resource:'',filter:'all',msg:'',ask:0,cursor:0,...MK_FORM};
const mkFormReset=()=>Object.assign(MK,MK_FORM);
const mkTyping=()=>!!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#nation-market')&&/^(INPUT|SELECT)$/.test(document.activeElement.tagName));
const MK_ID=/^[a-z0-9]{6,24}$/,MK_DOC=/^[\w-]{1,128}_[a-z0-9]{6,24}$/;
const mkEntries=n=>Array.isArray(n&&n.mkr)?n.mkr:[];
/* what the market trades: the five materials and the rare goods (gold), which are reserved from and paid into the
   nation's own balance of them (rareAdd) and need no stockpile room */
const mkRes=r=>RES.includes(r)||isRare(r),MK_RES=()=>RES.concat(RARE);
/* no upper limit on an amount (19 Dec 2026; it was 300): what the nation holds and the recipient's room bound it */
const mkAmt=v=>Number.isSafeInteger(v)&&v>0;
const mkTerms=t=>!!t&&mkRes(t.giveResource)&&mkRes(t.wantResource)&&t.giveResource!==t.wantResource&&[t.giveAmount,t.wantAmount].every(mkAmt);
const mkEntry=e=>!!e&&MK_ID.test(e.id)&&['maker','taker'].includes(e.role)&&mkRes(e.resource)&&mkAmt(e.amount)&&Number.isFinite(e.t)&&e.t>0&&(e.role==='maker'?mkTerms(e.terms)&&e.resource===e.terms.giveResource&&e.amount===e.terms.giveAmount:typeof e.offer==='string'&&MK_DOC.test(e.offer));
NORM_HOOKS.push((n,d)=>{const a=Array.isArray(d&&d.mkr)?d.mkr.filter(mkEntry).slice(0,40):[];if(a.length)n.mkr=a.map(e=>clone(e));else delete n.mkr;});
COMMIT_HOOKS.push((n,old,now)=>{
  const p=n._mkReserve,done=n._mkDone;delete n._mkReserve;delete n._mkDone;
  if(p&&mkEntry(p)&&!mkEntries(n).some(e=>e.id===p.id)&&mkEntries(n).length<40){if(isRare(p.resource)){if(rareNow(n,p.resource,now)+1e-9>=p.amount){rareAdd(n,p.resource,-p.amount);n.mkr=mkEntries(n).concat(p);}}else{const st=stockNow(n,now);if(num0(st[p.resource])>=p.amount){st[p.resource]-=p.amount;n.stock=roundStock(st);n.stockAt=now;n.mkr=mkEntries(n).concat(p);}}}
  if(done&&typeof done.id==='string'&&mkRes(done.resource)&&Number.isInteger(done.amount)&&done.amount>0){const e=mkEntries(n).find(x=>x.id===done.id);if(e&&isRare(done.resource)){rareAdd(n,done.resource,done.amount);n.mkr=mkEntries(n).filter(x=>x.id!==e.id);}else if(e){const st=stockNow(n,now);if(num0(st[done.resource])+done.amount<=stockCap(n,now)+1e-6){st[done.resource]+=done.amount;n.stock=roundStock(st);n.stockAt=now;n.mkr=mkEntries(n).filter(x=>x.id!==e.id);}}}
  return [];
});
function mkConnect(){if(hmQuiet()||!S.db||S.mode!=='world'||OBS)return;const reg=REG.id;if(MK.reg===reg&&MK.unsub)return;if(MK.unsub)try{MK.unsub();}catch(e){}MK.reg=reg;MK.ready=false;
  try{MK.unsub=S.db.collection('nationMarket').where('region','==',reg).where('status','==','open').as('market.open').onSnapshot(q=>{MK.docs=new Map(q.docs.map(d=>[d.id,{...d.data(),id:d.id}]));MK.ready=true;if(S.view==='trade'&&TRV.tab==='market'&&!mkTyping())quietRender();},()=>{MK.ready=false;});}catch(e){MK.ready=false;}}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{mkConnect();}catch(e){}return r;})(connect);
window.addEventListener('edictum:saved',()=>{try{mkConnect();}catch(e){}});
function mkList(){const now=Date.now(),s=MK.search.trim().toLowerCase();return [...MK.docs.values()].filter(o=>o.expiresAt>now&&mkTerms(o)&&(MK.filter==='all'||MK.filter==='mine'?MK.filter==='all'||o.owner===myId():o.owner!==myId()&&o.kind===MK.filter)&&(!MK.resource||o.giveResource===MK.resource||o.wantResource===MK.resource)&&[o.ownerName,o.giveResource,o.wantResource].some(x=>String(x||'').toLowerCase().includes(s))).sort((a,b)=>b.createdAt-a.createdAt);}
function mkRows(){const list=mkList();return list.length?list.map(o=>{const x=findNation(o.owner),mine=o.owner===myId(),fl=x?alFlag(x):'';return `<li class="deal">${fl}<div><b>${esc(o.ownerName||'A nation')}</b> <span class="hint">${mine?'Your offer':o.kind==='sell'?'Seller':'Buyer'} · ${esc(fmtDate(o.expiresAt))}</span><p>Offers ${esc(qtyName(o.giveAmount,o.giveResource))} for ${esc(qtyName(o.wantAmount,o.wantResource))}.</p></div><button type="button" class="btn ghost small" data-act="mk-${mine?'withdraw':'accept'}" data-id="${esc(o.id)}">${mine?'Withdraw':'Accept'}</button></li>`;}).join(''):'<li class="hint">No matching open offers.</li>';}
function mkPaint(){const el=document.getElementById('mk-results');if(el)el.innerHTML=mkRows();}
function mkView(){const opts=MK_RES().map(r=>`<option value="${r}"${r===MK.gv?' selected':''}>${RES_INFO[r][0]}</option>`).join('');return `<section class="section" id="nation-market"><h3 class="lbl-h mk-h">One-time exchanges</h3><p class="hint">Make a one-time exchange from your stockpile or your ${esc(list(RARE.map(resName)))}, with no trade route. Offers last seven days; offered resources are reserved until the exchange closes.</p>${MK.msg?`<p class="war-msg">${esc(MK.msg)}</p>`:''}${S.mode!=='world'?'<p class="hint">The nation market needs the online game.</p>':`<div class="trade-grid"><div><div class="field"><label for="mk-search">Search nations or resources</label><input class="input" id="mk-search" value="${esc(MK.search)}" autocomplete="off"></div><div class="name-row"><select class="input" id="mk-filter" aria-label="Offer type">${[['all','All offers'],['buy','Buying'],['sell','Selling'],['mine','My offers']].map(([v,l])=>`<option value="${v}"${MK.filter===v?' selected':''}>${l}</option>`).join('')}</select><select class="input" id="mk-resource" aria-label="Resource"><option value="">All resources</option>${MK_RES().map(r=>`<option value="${r}"${MK.resource===r?' selected':''}>${RES_INFO[r][0]}</option>`).join('')}</select></div><ul class="deals" id="mk-results">${MK.ready?mkRows():'<li class="hint">Loading market…</li>'}</ul></div><div><h3 class="lbl-h">Post an offer</h3><form id="mk-form" class="deal-form"><div class="field"><label for="mk-kind">Offer type</label><select class="input" id="mk-kind">${[['buy','Buy'],['sell','Sell']].map(([v,l])=>`<option value="${v}"${MK.kind===v?' selected':''}>${l}</option>`).join('')}</select></div><div class="field"><label for="mk-give">You offer</label><div class="name-row"><input class="input num-in" id="mk-give" type="number" min="1" step="1" value="${esc(MK.ga)}" required><select class="input" id="mk-giver">${opts}</select></div></div><div class="field"><label for="mk-want">You want</label><div class="name-row"><input class="input num-in" id="mk-want" type="number" min="1" step="1" value="${esc(MK.wa)}" required><select class="input" id="mk-wantr">${MK_RES().map(r=>`<option value="${r}"${r===MK.wv?' selected':''}>${RES_INFO[r][0]}</option>`).join('')}</select></div></div><button class="btn" type="submit">Post offer</button></form><p class="hint">You need a Registered Nation. The recipient needs stockpile room for the full exchange; ${esc(list(RARE.map(r=>RES_INFO[r][0])))} ${RARE.length===1?'needs':'need'} none.</p></div></div>`}</section>`;}
/* with no upper limit, a material delivery larger than the whole stockpile could never land: ask for no more than it holds */
const mkTooBig=(r,q)=>!isRare(r)&&!!S.nation&&q>Math.floor(stockCap(S.nation)),mkTooBigMsg=r=>`Your stockpile holds at most ${qtyName(Math.floor(stockCap(S.nation)),r)}, so an exchange can bring you no more than that.`;
function mkId(){return (Date.now().toString(36)+Math.random().toString(36).slice(2,9)).slice(0,24);}
function mkReserve(e){const n=clone(S.nation);n._mkReserve=e;commit(n);return mkEntries(S.nation).some(p=>p.id===e.id);}
async function mkAct(d){return alReq(d);}
async function mkPrepare(e){if(MK.busy||!S.nation||OBS||PV||tabPassive||S.mode!=='world')return;if(!civicRegistered()){MK.msg='Link a sign-in account to use the nation market.';render();return;}if(!mkReserve(e)){MK.msg='Not enough resources, or too many pending reservations.';render();return;}if(e.role==='maker')mkFormReset();MK.busy=true;try{saveSoon();await flushNow();}catch(err){}finally{MK.busy=false;}mkTick();render();}
async function mkTick(){if(MK.busy||!S.nation||OBS||PV||tabPassive||S.mode!=='world'||!S.db||Date.now()<MK.ask||remoteDirty||remoteBusy||saveFailed)return;const entries=mkEntries(S.nation).filter(e=>{if(e.role!=='maker'||!MK.ready)return true;const o=MK.docs.get(myId()+'_'+e.id);return !o||o.expiresAt<=Date.now();}),e=entries[MK.cursor++%entries.length];if(!e)return;MK.busy=true;MK.ask=Date.now()+10000;
  try{const offerId=e.role==='maker'?myId()+'_'+e.id:e.offer,s=await S.db.doc('nationMarket/'+offerId).get(),o=s.exists?s.data():null;
    if(o&&o.status==='open'&&o.expiresAt<=Date.now()){try{await mkAct({op:'marketExpire',offer:offerId});}catch(err){}return;}
    if(o&&o.status!=='open'){
      let resource=e.resource,amount=e.amount;const won=o.status==='accepted'&&(e.role==='maker'&&o.owner===myId()||e.role==='taker'&&o.acceptedBy===myId()&&o.acceptedReservation===e.id);
      if(won){resource=e.role==='maker'?o.wantResource:o.giveResource;amount=e.role==='maker'?o.wantAmount:o.giveAmount;}
      if(!mkRes(resource)||!mkAmt(amount))return;
      if(!isRare(resource)){const st=stockNow(S.nation);if(num0(st[resource])+amount>stockCap(S.nation)+1e-6){MK.msg=`Make room for ${amount} ${resName(resource)} in your stockpile to complete a market exchange.`;return;}}
      const n=clone(S.nation);n._mkDone={id:e.id,resource,amount};commit(n);MK.msg=won?'Market exchange completed.':'Your reserved resources were returned.';toast(MK.msg);return;
    }
    if(o&&e.role==='maker')return;
    try{await mkAct(e.role==='maker'?{op:'marketPost',id:e.id}:{op:'marketAccept',id:e.id,offer:offerId});}
    catch(err){const code=err&&err.details&&err.details.code||'';if(['market_gone','market_war','market_owner','market_participant','market_payment','market_old','market_reservation','market_released'].includes(code)){try{await mkAct({op:'marketRelease',id:e.id});if(isRare(e.resource)||num0(stockNow(S.nation)[e.resource])+e.amount<=stockCap(S.nation)+1e-6){const n=clone(S.nation);n._mkDone={id:e.id,resource:e.resource,amount:e.amount};commit(n);MK.msg='The offer could not go ahead; your resources were returned.';}}catch(x){}}}
  }catch(err){}finally{MK.busy=false;if(S.view==='trade'&&TRV.tab==='market'&&!mkTyping())quietRender();}}
setInterval(()=>{try{mkTick();}catch(e){}},10000);
document.addEventListener('input',e=>{const t=e.target;if(!t)return;if(t.id==='mk-search'){MK.search=t.value;mkPaint();}else if(t.id==='mk-give')MK.ga=t.value;else if(t.id==='mk-want')MK.wa=t.value;});
document.addEventListener('change',e=>{const t=e.target;if(!t)return;if(t.id==='mk-filter'){MK.filter=t.value;mkPaint();}else if(t.id==='mk-resource'){MK.resource=t.value;mkPaint();}
  else if(t.id==='mk-kind')MK.kind=t.value;else if(t.id==='mk-giver')MK.gv=t.value;else if(t.id==='mk-wantr')MK.wv=t.value;});
document.addEventListener('submit',e=>{if(!e.target||e.target.id!=='mk-form')return;e.preventDefault();const g=document.getElementById('mk-giver').value,w=document.getElementById('mk-wantr').value,terms={giveResource:g,giveAmount:Number(document.getElementById('mk-give').value),wantResource:w,wantAmount:Number(document.getElementById('mk-want').value)};if(!mkTerms(terms)){MK.msg='Choose two different resources and whole amounts of at least 1.';render();return;}if(mkTooBig(w,terms.wantAmount)){MK.msg=mkTooBigMsg(w);render();return;}mkPrepare({id:mkId(),role:'maker',resource:g,amount:terms.giveAmount,terms,kind:document.getElementById('mk-kind').value,t:Date.now()});});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act^="mk-"]');if(!b)return;const id=b.dataset.id,o=MK.docs.get(id);if(!o)return;if(b.dataset.act==='mk-withdraw'){mkAct({op:'marketWithdraw',offer:id}).then(()=>{MK.msg='Offer withdrawn.';render();}).catch(x=>{MK.msg=x.message||'Could not withdraw the offer.';render();});return;}if(b.dataset.act==='mk-accept'){if(mkTooBig(o.giveResource,o.giveAmount)){MK.msg=mkTooBigMsg(o.giveResource);render();return;}if(!confirm(`Exchange ${qtyName(o.wantAmount,o.wantResource)} for ${qtyName(o.giveAmount,o.giveResource)} with ${o.ownerName}?`))return;mkPrepare({id:mkId(),role:'taker',offer:id,resource:o.wantResource,amount:o.wantAmount,t:Date.now()});}});
HELP_EXT.push({k:'nation-market',t:'Nation market',body:()=>`<p>On Trade, the nation market lets Registered Nations in the same region exchange materials from their stockpiles, and gold, once, without a trade route. Search for a nation or resource, filter the offers, or post your own. Nations at war cannot accept one another’s offers.</p><p>The materials you offer are reserved. An offer lasts seven days and can be withdrawn before someone accepts it. When an exchange closes, the reserved materials are delivered or returned; if your stockpile is too full, they wait until there is room. Gold has no storage limit, so it always arrives at once.</p>`});
/* ───────── land cut off from your capital (1 December 2026) ─────────
   Asked by the owner: "add a small resource cost to places not connected by land hexes, the further away the
   costlier". Of 24 ideas the owner picked 2 and 3, 4, 6, 13, 19, 20, 21 and 24, and food beside goods and oil.
   Two things leave a nation holding land it cannot walk to: harbour annexation, which claims a free shore up to
   MP_CLAIM_REACH hexes across water, and war, since 20 November leaves the hexes a conquest cuts off with their
   holder (test/war-cut-off.test.mjs) instead of dropping them. Such land now takes food, goods and oil a day to hold.
   - What counts (2): flood fill the nation's own land out from its capital over the six neighbours. Land the fill
     misses is cut off, whichever landmass it sits on, so a pocket an enemy corridor cut off counts as much as an
     island does. Only land counts: a claimed lake hex is water, and pays nothing.
   - A bridge or a sea tunnel joins it (4): a route of either kind that is Active counts as land for the fill, so the
     thing you built to span the water ends the charge outright. A shipping connection only lightens it.
   - Places (3): the cut-off hexes are filled among themselves, and each place has one gap and one bill, so every hex
     of an island is priced off the island's distance rather than its own, and a place too small to matter is free.
   - The gap (6): the fewest hexes a place must cross, over water or over anyone else's land, to reach land joined to
     the capital. One where a single hex is in the way, MP_CUT.gapMax at most.
   - The bill (13): MP_CUT.rate a hex a day times the square root of the gap, so distance tells without running away
     with itself. Food is the largest of the three rates, being the sink the economy wants most, and a city out there
     has people to feed (MP_CUT.cityFood a city). A place whose whole bill comes under MP_CUT.min pays nothing.
   - Lightened by a completed Harbour of its own (19, half), by a working shipping connection to it (21) and by the
     Blue-Water Navy law (20). All three together leave a little over a quarter of the bill.
   - Computer nations pay nothing, as with railway upkeep.
   It rides on the city aggregate as a.upX, which economy() adds to demand beside a.up, so building upkeep keeps its
   own honest figure and this gets a line of its own in the stockpile's breakdown (24). Worked out fresh from the map
   on every pass and never kept on a record, so a later change to a region's grid cannot bill a nation for hexes that
   have moved. */
const MP_CUT={rate:{food:0.06,goods:0.04,oil:0.03},cityFood:0.4,gapMax:36,harbour:0.5,ship:0.7,navy:0.8,min:0.05};
/* land hex c counts as the nation's for the fill: one it holds, or one a plan would add */
const mpCutIs=(T,hi,c,extra)=>mpCell(c)&&MAP.T[c]>=2&&(T.owner[c]===hi||!!(extra&&extra.has(c)));
/* the ends an Active bridge or sea tunnel of this nation joins, each way round */
function mpCutJumps(T,hi,CS,opt){
  const x=T.list[hi],out=new Map(),pair=(a,b)=>{if(!out.has(a))out.set(a,[]);out.get(a).push(b);};
  for(const raw of (Array.isArray(x.n.infra)?x.n.infra:[]).slice(0,MP_NET_MAX)){
    const r=mpRouteShape(raw);if(!r||!MP_HEXEND(r.k)||r.reg!==REG.id||(opt&&opt.skip&&r.id===opt.skip))continue;
    let st='';try{st=mpRouteStatus(r,T,hi,CS.byCell);}catch(e){continue;}
    if(st!=='Active')continue;
    const e=mpLiveCells(r,T,hi);if(e.length!==2)continue;
    pair(e[0],e[1]);pair(e[1],e[0]);
  }
  /* a crossing being planned or built, counted as open by the previews (opt.add, 6 December 2026) */
  for(const raw of (opt&&opt.add)||[]){const r=mpRouteShape(raw);if(!r||!MP_HEXEND(r.k))continue;const e=mpLiveCells(r,T,hi);if(e.length===2){pair(e[0],e[1]);pair(e[1],e[0]);}}
  return out;
}
/* every land hex of the nation that its capital reaches over its own land, bridges and sea tunnels included */
function mpCutReach(T,hi,CS,extra,opt,jumps){
  const seen=new Set(),x=T.list[hi],cap=x&&x.cap;
  if(!mpCutIs(T,hi,cap,extra))return seen;
  const jump=jumps||mpCutJumps(T,hi,CS,opt);
  seen.add(cap);const q=[cap];
  for(let i=0;i<q.length;i++){
    const c=q[i],step=v=>{if(v<0||seen.has(v)||!mpCutIs(T,hi,v,extra))return;seen.add(v);q.push(v);};
    for(let d=0;d<6;d++)step(MAP.nbr[c*6+d]);
    for(const v of jump.get(c)||[])step(v);
  }
  return seen;
}
/* how far a place lies from land the capital reaches: the fewest hexes to cross, water or another nation's land. A far
   place looks at some 4,000 hexes: they are ticked off in one list kept for the map, with a new number each time */
let mpCutTick={v:null,k:0};
function mpCutGap(cells,reach){
  if(!mpCutTick.v||mpCutTick.v.length!==MAP.N||mpCutTick.k>4e9)mpCutTick={v:new Uint32Array(MAP.N),k:0};
  const seen=mpCutTick.v,k=++mpCutTick.k;let front=cells.slice();for(const c of cells)seen[c]=k;
  for(let step=1;step<=MP_CUT.gapMax+1&&front.length;step++){
    const next=[];
    for(const c of front)for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v<0||seen[v]===k)continue;seen[v]=k;
      if(reach.has(v))return Math.max(1,step-1);next.push(v);}
    front=next;
  }
  return MP_CUT.gapMax;
}
/* a working shipping connection between this place and land the capital reaches */
function mpCutShipped(T,hi,CS,own,reach){
  const x=T.list[hi];
  for(const raw of (Array.isArray(x.n.infra)?x.n.infra:[]).slice(0,MP_NET_MAX)){
    const r=mpRouteShape(raw);if(!r||r.k!=='sea'||r.reg!==REG.id)continue;
    let st='';try{st=mpRouteStatus(r,T,hi,CS.byCell);}catch(e){continue;}
    if(st!=='Active')continue;
    if((own.has(r.a)&&reach.has(r.b))||(own.has(r.b)&&reach.has(r.a)))return true;
  }
  return false;
}
/* what a place takes a day, with k the share its gap, harbour, shipping, the navy law and the nation's research (cut)
   leave of the base rate */
function mpCutBill(p,navy,cut){
  const k=Math.sqrt(Math.max(1,p.gap))*(p.harbour?MP_CUT.harbour:1)*(p.ship?MP_CUT.ship:1)*(navy?MP_CUT.navy:1)*(1-(cut||0));
  const bill={food:0,goods:0,oil:0};
  for(const r in MP_CUT.rate)bill[r]=MP_CUT.rate[r]*p.cells.length*k;
  bill.food+=MP_CUT.cityFood*p.cities.length*k;
  const tot=bill.food+bill.goods+bill.oil;
  if(tot<MP_CUT.min)return {bill:{food:0,goods:0,oil:0},k,tot:0,free:true};
  return {bill,k,tot,free:false};
}
/* the shape of it: what the capital reaches, and each cut-off place with its hexes and its gap ({cells, own, gap}) */
function mpCutShape(T,hi,cells,extra,jump){
  const reach=mpCutReach(T,hi,null,extra,null,jump),at=[];if(!reach.size)return {reach,at};
  const left=new Set();for(const c of cells)if(mpCutIs(T,hi,c,extra)&&!reach.has(c))left.add(c);
  if(left.size)for(const c0 of cells){
    if(!left.has(c0))continue;
    const group=[c0];left.delete(c0);
    for(let i=0;i<group.length;i++){const c=group[i];for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v>=0&&left.has(v)){left.delete(v);group.push(v);}}}
    at.push({cells:group,own:new Set(group),gap:mpCutGap(group,reach)});
  }
  return {reach,at};
}
/* the shape of the land as it stands is kept with the territory it was read from: it changes only with the land (a new
   territory) or a bridge or sea tunnel opening or closing (jump). The cities and the economy are worked out again at
   every save in the region, and the gaps, the dearest part of it, came out the same each time (24 Dec 2026) */
const mpCutShapes=new WeakMap(),mpCutLast=new Map();
function mpCutShapeOf(T,hi,CS,cells){
  const jump=mpCutJumps(T,hi,CS);let k='';for(const [a,l] of jump)k+=a+'>'+l+';';
  let m=mpCutShapes.get(T);if(!m)mpCutShapes.set(T,m=new Map());
  let g=m.get(hi);
  if(!g||g.k!==k||g.cells!==cells){
    /* a new territory: a nation whose land, capital and crossings are as they were last time keeps its shape (the gap
       counts hexes, whoever holds them), so only a nation whose land changed is worked out (25 Dec 2026) */
    const {id,cap}=T.list[hi],o=mpCutLast.get(id);
    g=o&&o.k===k&&o.cap===cap&&o.cells.length===cells.length&&o.cells.every((c,i)=>c===cells[i])?{...o,cells}:{k,cap,cells,v:mpCutShape(T,hi,cells,null,jump)};
    m.set(hi,g);mpCutLast.set(id,g);
  }
  return g.v;
}
/* the nation's cut-off places, each with its gap, its cities and what it takes a day. cells is every land hex it
   would hold, extra the hexes of a plan not claimed yet (null for the land as it stands). */
function mpCutPlaces(T,hi,CS,cells,extra,opt){
  const x=T.list[hi];if(!x||x.npc)return [];
  const {reach,at}=extra||opt?mpCutShape(T,hi,cells,extra,mpCutJumps(T,hi,CS,opt)):mpCutShapeOf(T,hi,CS,cells);
  if(!at.length)return [];
  const navy=!!pol(x.n).navalFleet,out=[];
  for(const g of at){
    const own=g.own,p={cells:g.cells,own,gap:g.gap};
    p.cities=(CS.all||[]).filter(ct=>ct.active&&ct.hi===hi&&own.has(ct.c));
    p.harbour=p.cities.some(ct=>ct.done.includes('harbour'));
    p.ship=mpCutShipped(T,hi,CS,own,reach);
    Object.assign(p,mpCutBill(p,navy,rsFxN(x.n).co));
    out.push(p);
  }
  return out.sort((a,b)=>b.tot-a.tot||b.cells.length-a.cells.length);
}
/* every nation's land hexes, in one pass over the map rather than one pass each */
let mpCutLandMemo={T:null,v:null};
function mpCutLand(T){
  if(mpCutLandMemo.T===T)return mpCutLandMemo.v;
  const v=T.list.map(()=>[]);
  for(let c=0;c<MAP.N;c++){const o=T.owner[c];if(o>=0&&MAP.T[c]>=2)v[o].push(c);}
  mpCutLandMemo={T,v};return v;
}
/* the charge, hung on the city aggregate once a pass. a.upX goes into demand beside a.up (see economy). */
cityState=(f=>function(T){
  const v=f.apply(this,arguments);
  if(!v||v._cut)return v;v._cut=1;
  try{
    const land=mpCutLand(T);
    T.list.forEach((x,hi)=>{
      if(x.npc)return;const a=v.agg[hi];if(!a)return;
      const places=mpCutPlaces(T,hi,v,land[hi],null);if(!places.length)return;
      const up={food:0,timber:0,iron:0,oil:0,goods:0};let hx=0,paying=0;
      for(const p of places){for(const r in p.bill)up[r]+=p.bill[r];hx+=p.cells.length;if(!p.free)paying++;}
      a.cutPlaces=places;a.cutHx=hx;a.cutPaying=paying;
      if(up.food+up.goods+up.oil>0){a.upX=up;a.cutUp=up;}
    });
  }catch(e){}
  return v;
})(cityState);
/* the player's own places, and the one a hex belongs to */
function mpCutMine(T){
  try{T=T||territory();const hi=T.byId[myId()];if(hi===undefined)return [];const a=cityState(T).agg[hi];return (a&&a.cutPlaces)||[];}catch(e){return [];}
}
function mpCutAt(cell,T){for(const p of mpCutMine(T))if(p.own.has(cell))return p;return null;}
const mpCutBillText=b=>list(['food','goods','oil'].filter(r=>b[r]>=0.005).map(r=>fmtAmt(b[r])+' '+resName(r)));
function mpCutPlaceName(p){const nm=landName(p.cells[0]);return nm==='a remote islet'?'A remote islet':cap1(nm);}
/* its own line in the stockpile's breakdown, beside building upkeep rather than hidden inside it */
rbdParts=(f=>function(n,r){
  const P=f.apply(this,arguments);
  try{
    if(!P||!MP_CUT.rate[r])return P;
    const E=economy(),i=E.byDoc.get(n);if(i===undefined)return P;
    const a=cityState(E.T).agg[i],v=a&&a.cutUp&&a.cutUp[r];if(!(v>=0.05))return P;
    const k=a.cutPaying||0;
    P.used.push([`Land cut off from your capital (${fmt0(a.cutHx)} ${a.cutHx===1?'hex':'hexes'} in ${k===1?'one place':fmt0(k)+' places'})`,-v]);
  }catch(e){}
  return P;
})(rbdParts);
/* the hex panel: what this place costs, and what would bring it down */
MAP_PANEL.push(ctx=>{
  const c=ctx.cell;if(c==null||!mpCell(c)||!S.nation)return '';
  let p=null;try{p=mpCutAt(c,territory());}catch(e){return '';}
  if(!p)return '';
  const navy=!!pol(S.nation).navalFleet,ways=[];
  if(!p.harbour)ways.push('a completed Harbour in a city of its own halves it');
  if(!p.ship)ways.push(`a working shipping connection to it takes off ${Math.round((1-MP_CUT.ship)*100)}%`);
  if(!navy)ways.push(`the Blue-Water Navy law takes off ${Math.round((1-MP_CUT.navy)*100)}%`);
  ways.push('a bridge or a sea tunnel to the rest of your land ends it');
  const got=list([p.harbour?'its own Harbour':'',p.ship?'a shipping connection':'',navy?'the Blue-Water Navy law':''].filter(Boolean));
  return `<section class="mp-influence mp-cut-pn"><h3 class="h2">Cut off from ${esc(S.nation.capital||'your capital')}</h3>`
    +`<p><b>${esc(mpCutPlaceName(p))}</b> · ${p.cells.length} ${p.cells.length===1?'hex':'hexes'}${p.cities.length?` · ${p.cities.length===1?'one city':p.cities.length+' cities'}`:''} · ${p.gap} ${p.gap===1?'hex':'hexes'} of water or foreign land in the way.</p>`
    +(p.free?'<p class="hint">Too small to bill: it costs nothing a day.</p>'
      :`<p>Holding it takes <b>${esc(mpCutBillText(p.bill))}</b> a day.${got?` Already down by ${Math.round((1-p.k/Math.sqrt(Math.max(1,p.gap)))*100)}% through ${esc(got)}.`:''}</p>`)
    +`<p class="hint">${esc(cap1(list(ways)))}.</p></section>`;
});
MAP_TIP.unshift(ctx=>{
  if(ctx.kind!=='main'||!mpCell(ctx.cell))return null;
  let p=null;try{p=mpCutAt(ctx.cell,territory());}catch(e){return null;}
  if(!p)return null;
  return `Cut off from your capital · ${p.gap}-hex gap · ${p.free?'nothing a day':mpCutBillText(p.bill)+' a day'}`;
});
MAP_CONTROLS.push(()=>{try{if(!S.nation||!mpCutMine().length)return '';return `<label class="mig-tog mfx-tog" title="Shades the land your capital cannot be walked to, which takes food, goods and oil a day to hold"><input type="checkbox" data-mp-opt="cut"${mapOpt('mp-cut',true)?' checked':''}> Land cut off</label>`;}catch(e){return '';}});
MAP_LAYERS.push({stage:'over',kinds:['main'],draw:M=>{
  if(M.kind!=='main'||!S.nation||!mapOpt('mp-cut',true))return;
  const places=mpCutMine(M.T);if(!places.length)return;
  const {g,s}=M,inV=c=>MAP.cx[c]>=M.x0-HEX_W&&MAP.cx[c]<=M.x1+HEX_W&&MAP.cy[c]>=M.y0-HEX_W&&MAP.cy[c]<=M.y1+HEX_W;
  g.save();
  for(const p of places){
    const cells=p.cells.filter(inV);if(!cells.length)continue;
    g.globalAlpha=p.free?0.10:0.20;g.fillStyle=M.col.down;g.beginPath();for(const c of cells)hexFill(g,c,HEX_R-0.4);g.fill();
    g.globalAlpha=0.8;g.strokeStyle=M.col.down;g.lineWidth=1.6/s;g.setLineDash([2/s,2.5/s]);
    const set=new Set(p.cells);g.beginPath();edgeList(g,cells,(i,j)=>j<0||!set.has(j));g.stroke();g.setLineDash([]);
  }
  g.restore();g.globalAlpha=1;
}});
MAP_LEGEND.push(()=>{try{return mpCutMine().length?'<span class="lg mp-cut-key">Dashed red shading: land cut off from your capital, which takes food, goods and oil a day to hold</span>':'';}catch(e){return '';}});
/* the expansion planner: what a plan's hexes would take a day, before a harbour of their own */
mpPlanHTML=(f=>function(T){
  const html=f.apply(this,arguments);
  try{
    const hi=T.byId[myId()];if(hi===undefined)return html;
    const p=mpClaimSequence(T,mpDraft());if(!p.cells.length)return html;
    const add=new Set(p.cells),CS=cityState(T),cells=mpCutLand(T)[hi].concat(p.cells);
    const fresh=mpCutPlaces(T,hi,CS,cells,add).filter(q=>q.cells.some(c=>add.has(c)));
    if(!fresh.length)return html;
    const bill={food:0,goods:0,oil:0};let hx=0;
    for(const q of fresh){for(const r in bill)bill[r]+=q.bill[r];hx+=q.cells.length;}
    const txt=mpCutBillText(bill),one=hx===1;
    const line=`<p class="hint mp-cut-plan">${one?'One hex of this plan would be':hx+' hexes of this plan would be'} cut off from ${esc(S.nation.capital||'your capital')}${fresh.length===1?`, across a gap of ${fresh[0].gap} ${fresh[0].gap===1?'hex':'hexes'}`:''}, so holding ${one?'it':'them'} would take ${txt?`<b>${esc(txt)}</b> a day`:'nothing a day'} until a bridge or a sea tunnel joins ${one?'it':'them'}. A Harbour of its own, a shipping connection and the Blue-Water Navy law each bring that down.</p>`;
    const at=html.lastIndexOf('</section>');
    return at<0?html+line:html.slice(0,at)+line+html.slice(at);
  }catch(e){return html;}
})(mpPlanHTML);
/* Help › City influence, transport and island annexation */
{const h=HELP_EXT.find(q=>q.k==='map-development');if(h&&typeof h.body==='function'){const b=h.body;h.body=function(){
  return b.apply(this,arguments)+`<p><b>Land cut off from your capital.</b> Land you hold but cannot walk to over your own land, whether an island your harbours annexed or a pocket an enemy corridor cut off, takes materials a day to hold. The cut-off hexes are grouped into places, and each place is billed once: ${MP_CUT.rate.food} food, ${MP_CUT.rate.goods} goods and ${MP_CUT.rate.oil} oil a hex a day, multiplied by the square root of its gap, which is the fewest hexes of water or foreign land between it and land your capital reaches. A city out there adds ${MP_CUT.cityFood} food a day for its people. A completed Harbour in the place halves the bill, a working shipping connection to it takes off ${Math.round((1-MP_CUT.ship)*100)}%, and the Blue-Water Navy law another ${Math.round((1-MP_CUT.navy)*100)}%. A bridge or a sea tunnel joins the place to the rest of your land and ends the charge altogether, as does claiming the land in between. A place whose whole bill comes under ${MP_CUT.min} a day pays nothing. It shows on its own line in the stockpile's breakdown, on the hex panel, and as dashed red shading under <b>Land cut off</b> in the map key. Computer nations do not pay it.</p>`;};}}
achDef('land','land-cut1','b','Across the Water','Hold land your capital cannot be walked to, and pay to keep it.',1,x=>{
  try{const T=territory(),hi=T.byId[x.id];if(hi===undefined)return 0;const a=cityState(T).agg[hi];return a&&a.cutPaying?1:0;}catch(e){return 0;}
},{fm:'bool'});
achDef('land','land-cut2','s','Well Provisioned','Hold a place cut off from your capital with a completed Harbour of its own, so it costs half as much.',1,x=>{
  try{const T=territory(),hi=T.byId[x.id];if(hi===undefined)return 0;const a=cityState(T).agg[hi];return ((a&&a.cutPlaces)||[]).some(p=>p.harbour)?1:0;}catch(e){return 0;}
},{fm:'bool'});

/* the tests' window */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.CUT=()=>({MP_CUT,mpCutIs,mpCutJumps,mpCutReach,mpCutGap,mpCutShipped,mpCutBill,mpCutPlaces,mpCutLand,mpCutMine,mpCutAt,mpCutBillText,mpCutPlaceName,territory,cityState,economy,myId,rbdParts,mpPlanHTML,mpDraft,landName});}catch(e){}

/* ───────── transport networks, and joining land across the water (6 December 2026) ─────────
   A player asked whether a sea tunnel from the city of an island colony to a plain hex of the mainland needs a road
   on from there to a city. It did not: the open tunnel joins the island to the capital's land (the cut-off charge
   ends) and gives the city on its end +12%. Nothing in the game said so. Of 12 ideas the owner picked 1-7, 9, 11, 12:
   - Networks (7): routes that share a hex join into one network (mpNets). A city on the network the capital is on is
     linked to it, MP_NET.mood more mood. Read from the finished routes and the hexes held, as cxRoadAt is, since a
     city's mood is worked out while the city list is still being made: mpNets never asks for cityState.
   - The mood line (5): "A road to the rest of the nation" only ever meant a route touches the city; it now says so
     ("On a road or other route", +5 as before), and the new line "Linked to <capital>" is the one that means it.
   - Roads from a mouth (11): a road may start at either end of one of the nation's bridges or sea tunnels, not only
     at a city (mpMouth, beside MP_TUNNEL; mpRouteStatus and mpRoutePreview).
   - Saying what a crossing does (1, 2): the build preview lists the cities on the route and what each gains, says a
     plain hex at an end needs no city, warns when no city gains at all, says what cut-off land it joins to the
     capital and what that saves a day, and which cities it links to the capital (mpRouteGains, mpGainsHTML).
   - Being built and done (3): a route still being built says what it will do when it opens (mpSoonText), and the
     Ministry of Works notice when it opens says what it did (mpOpenNote).
   - The city page (4): a city on cut-off land is offered the cheapest crossing to the capital's land, plain shore or
     not (cxCrossing); the Sea tunnels section says a tunnel can end on any shore.
   - The approach road (6): where a crossing's far end is off the capital's network, the road from that end to the
     nearest hex of the network is offered with it, both paid for and started in one go (mpApproach, mpBuildPair).
   - The network view (9): each network in a colour of its own on the Map (the capital's in the accent colour), a
     solid ring on each city linked to the capital and a dashed red one on a city on no route, while Transport is
     open or under Network colours in the map key; and a list of the networks under Transport.
   - Plan a crossing (12): the panel of a cut-off hex finds the cheapest bridge or sea tunnel that joins its place to
     the capital's land (mpCrossing), what it costs, what it saves a day and how long it takes to pay for itself at
     the Bureau's rates (GB_VAL), and opens it under Transport in one tap. */
const MP_NET={mood:3,cols:['#c27c0e','#2f6db0','#a23a8f','#5a8a1f','#8a5a2b','#2a8a86']};
const MP_NETS_MEMO=new WeakMap();
/* nation hi's networks: each finished route on the hexes of it still joined to an end (mpLiveCells), joined wherever
   two share a hex. opt.add counts planned routes as finished; opt.skip leaves one route out. */
function mpNets(T,hi,now=Date.now(),opt){
  const x=T&&T.list&&T.list[hi];
  if(!x||x.npc)return {of:new Map(),cap:-1,capRoot:null,routes:[],order:[],on:()=>false,netOf:()=>null,linked:()=>false};
  const infra=(Array.isArray(x.n.infra)?x.n.infra:[]).slice(0,MP_NET_MAX);
  let memo=null,sig='';
  if(!opt){
    sig=REG.id+'|'+x.cap+'|'+infra.map(r=>!r?'':r.id+(r.d<=now?'+':'-')+(Array.isArray(r.path)?r.path.map(c=>T.owner[c]===hi&&MAP.T[c]>=2?1:0).join(''):'')).join(',');
    memo=MP_NETS_MEMO.get(T);if(!memo)MP_NETS_MEMO.set(T,memo=new Map());
    const hit=memo.get(hi);if(hit&&hit.sig===sig)return hit.v;
  }
  const par=new Map(),find=c=>{let r=c;while(par.get(r)!==r)r=par.get(r);while(c!==r){const n=par.get(c);par.set(c,r);c=n;}return r;};
  const put=c=>{if(!par.has(c))par.set(c,c);},join=(a,b)=>{put(a);put(b);const p=find(a),q=find(b);if(p!==q)par.set(p,q);};
  const routes=[];
  const use=r=>{
    const live=mpLiveCells(r,T,hi);if(!live.length)return;
    if(MP_WET(r.k)){if(live.length!==2)return;join(live[0],live[1]);routes.push({r,live,segs:[r.path]});return;}
    const L=new Set(live),segs=[];let run=[];
    for(const c of r.path.concat(-1)){if(L.has(c)){put(c);if(run.length)join(run[run.length-1],c);run.push(c);continue;}if(run.length)segs.push(run);run=[];}
    routes.push({r,live,segs});
  };
  for(const raw of infra){const r=mpRouteShape(raw);if(!r||r.reg!==REG.id||!(r.d<=now)||(opt&&opt.skip&&opt.skip===r.id))continue;use(r);}
  for(const raw of (opt&&opt.add)||[]){const r=mpRouteShape(raw);if(r&&r.reg===REG.id)use(r);}
  const cap=Number.isInteger(x.cap)?x.cap:-1,capRoot=par.has(cap)?find(cap):null,order=[];
  for(const q of routes){q.root=find(q.live[0]);if(q.root!==capRoot&&!order.includes(q.root))order.push(q.root);}
  const v={of:par,cap,capRoot,routes,order,on:c=>par.has(c),netOf:c=>par.has(c)?find(c):null,linked:c=>capRoot!==null&&par.has(c)&&find(c)===capRoot};
  if(memo)memo.set(hi,{sig,v});
  return v;
}
/* the mood line of a city linked to its holder's capital (cxMood) */
function mpLinkedLine(ct,now=Date.now()){
  if(!ct||ct.npc||!ct.tT)return null;
  const T=ct.tT,hi=T.owner[ct.c],x=hi>=0?T.list[hi]:null;
  if(!x||x.npc||ct.c===x.cap)return null;
  return mpNets(T,hi,now).linked(ct.c)?[MP_NET.mood,`Linked to ${x.n.capital||'the capital'} by its routes`]:null;
}
/* the ends of the nation's bridges and sea tunnels on land it holds, where a road may start */
function mpMouthCells(T,hi,n){
  const out=new Set();
  for(const r of Array.isArray(n&&n.infra)?n.infra:[])if(r&&MP_HEXEND(r.k)&&r.reg===REG.id)for(const c of [r.a,r.b])if(mpCell(c)&&T.owner[c]===hi&&MAP.T[c]>=2)out.add(c);
  return [...out];
}
/* what a city gains from each kind of the nation's working routes other than skip ({kind: bonus}, mpCityBonus), and
   (mpBestBut) what they add up to (mpComboOf: since 21 Dec 2026 a city adds a quarter of its second best kind) */
function mpKindsBut(T,hi,CS,cell,skip,now=Date.now()){
  const kb={},x=T.list[hi],a=CS.agg?CS.agg[hi]:null,ct=CS.byCell.get(cell);
  for(const raw of (x.n.infra||[]).slice(0,MP_NET_MAX)){const r=mpRouteShape(raw);if(!r||r.id===skip||r.reg!==REG.id)continue;
    const st=mpRouteStatus(r,T,hi,CS.byCell,now);if(st!=='Active'&&st!=='Partly cut')continue;
    if(mpLiveCells(r,T,hi).includes(cell))kb[r.k]=Math.max(kb[r.k]||0,ct?mpCityBonus(r.k,ct,a,x):MP_TYPES[r.k].bonus);}
  return kb;
}
function mpBestBut(T,hi,CS,cell,skip,now=Date.now()){return mpComboOf(mpKindsBut(T,hi,CS,cell,skip,now),T.list[hi]);}
const mpCutSum=P=>{const o={food:0,goods:0,oil:0};for(const p of P)for(const k in o)o[k]+=p.bill[k];return o;};
/* what route r does for nation hi once it is open, against the land as it stands without it: the cities on it and
   what each gains, the hex ends with no city, the cut-off land it joins to the capital and what that saves a day,
   and the cities it links to the capital */
function mpRouteGains(T,hi,CS,r,now=Date.now()){
  /* bonus: what the route gives a city with no building of its own (bonus, mpCityBonus); each city's was and b: what its
     routes add up to without it and with it; hk: what the route's own hexes yield (mpHexK) */
  const x=T.list[hi],a=CS.agg?CS.agg[hi]:null,g={k:r.k,bonus:MP_TYPES[r.k].bonus,cities:[],plain:[],save:null,joined:[],links:[],capOn:false,hk:MP_HEX_K};
  if(!x||x.npc)return g;
  try{g.bonus=mpCityBonus(r.k,{c:-1,done:[],tr:{},ug:{}},a,x);g.hk=mpHexK(a,x);}catch(e){}
  const seen=new Set();
  for(const c of MP_WET(r.k)?[r.a,r.b]:r.path){if(seen.has(c))continue;seen.add(c);const ct=CS.byCell.get(c);
    if(ct&&ct.active&&ct.hi===hi){const kb=mpKindsBut(T,hi,CS,c,r.id,now),was=mpComboOf(kb,x);kb[r.k]=Math.max(kb[r.k]||0,mpCityBonus(r.k,ct,a,x));g.cities.push({ct,was,b:mpComboOf(kb,x)});}
    else if(c===r.a||c===r.b)g.plain.push(c);}
  if(MP_HEXEND(r.k))try{
    const land=mpCutLand(T)[hi]||[],before=mpCutPlaces(T,hi,CS,land,null,{skip:r.id});
    if(before.length){
      const after=mpCutPlaces(T,hi,CS,land,null,{skip:r.id,add:[r]}),b=mpCutSum(before),a=mpCutSum(after),save={},still=new Set();let any=false;
      for(const k in b){save[k]=Math.max(0,b[k]-a[k]);if(save[k]>=0.005)any=true;}
      for(const p of after)for(const c of p.cells)still.add(c);
      g.joined=before.filter(p=>!p.cells.some(c=>still.has(c)));g.save=any?save:null;
    }
  }catch(e){}
  const B=mpNets(T,hi,now,{skip:r.id}),A=mpNets(T,hi,now,{skip:r.id,add:[r]});
  g.capOn=A.capRoot!==null;
  g.links=(CS.all||[]).filter(ct=>ct.active&&ct.hi===hi&&ct.c!==x.cap&&A.linked(ct.c)&&!B.linked(ct.c));
  return g;
}
const mpPct=v=>Math.round(v*1000)/10+'%';
/* cities and what each gains (q.b): "Ardent gains +12% on its land", "Ardent and Corvana gain +12% on their land",
   "Ardent gains +12.5% and Corvana +12% on their land"; would: "would gain" */
function mpUpText(qs,on,would){const v=would?['would gain','would gain']:['gains','gain'],same=qs.every(q=>q.b===qs[0].b);
  return same?`${mpNames(qs.map(q=>q.ct))} ${qs.length===1?v[0]:v[1]} +${mpPct(qs[0].b)}${on?` on ${qs.length===1?'its':'their'} land`:''}`:list(qs.map((q,i)=>`${q.ct.nm}${i?'':' '+v[0]} +${mpPct(q.b)}`))+(on?' on their land':'');}
const mpCapName=()=>(S.nation&&S.nation.capital)||'your capital';
const mpNames=L=>list(L.map(q=>q.nm||q));
const mpHexName=c=>{const t=String(terrName(c)||'land').toLowerCase();return (/^[aeiou]/.test(t)?'an ':'a ')+t+' hex';};
/* the build preview's account of a route (1), with the warning when no city gains from it (2) */
function mpGainsHTML(g,r,T){
  const cap=mpCapName(),li=[],joinedNm=mpNames(g.joined.map(mpCutPlaceName));
  for(const {ct,was,b} of g.cities)li.push(b>was?`<b>${esc(ct.nm)}</b> gains +${mpPct(b)} on its land${was?` (it has +${mpPct(was)} now)`:''}`:`<b>${esc(ct.nm)}</b> already has +${mpPct(was)} from a better connection`);
  if(MP_HEXEND(r.k))for(const c of g.plain)li.push(`${esc(cap1(mpHexName(c)))} at ${c===r.a?'the start':'the far end'}: no city here, and none is needed`);
  if(g.joined.length)li.push(`Joins ${esc(joinedNm)} to the land of ${esc(cap)}, ending ${g.joined.length===1?'its':'their'} cut-off cost${g.save?` of <b>${esc(mpCutBillText(g.save))}</b> a day`:''}`);
  else if(g.save)li.push(`Brings the cost of land cut off from ${esc(cap)} down by <b>${esc(mpCutBillText(g.save))}</b> a day`);
  if(g.links.length)li.push(`Links ${esc(mpNames(g.links))} to ${esc(cap)} through your routes (+${MP_NET.mood} mood${g.links.length===1?'':' each'})`);
  let warn='';
  if(!g.cities.length)warn=r.k==='road'||r.k==='rail'
    ?`No city lies on this ${r.k==='rail'?'railway':'road'}, so no city gains its +${mpPct(g.bonus)}. Its hexes still yield ${Math.round(g.hk*100)}% more.`
    :`No city sits on either end, so no city gains the +${mpPct(g.bonus)}.${g.joined.length?` It still joins ${joinedNm} to the land of ${cap}.`:MP_HEXEND(r.k)?' It joins no cut-off land either.':''}`;
  return `<div class="mp-gains"><p class="lbl-h">What it does</p>${li.length?`<ul class="cx-parts">${li.map(t=>`<li><span>${t}</span></li>`).join('')}</ul>`:''}${warn?`<p class="err mp-warn">${esc(warn)}</p>`:''}</div>`;
}
/* one line for a route still being built (3) */
function mpSoonText(T,hi,CS,r,now=Date.now()){
  let g;try{g=mpRouteGains(T,hi,CS,r,now);}catch(e){return '';}
  const cap=mpCapName(),parts=[];
  if(g.joined.length)parts.push(`joins ${mpNames(g.joined.map(mpCutPlaceName))} to the land of ${cap}${g.save?` (saves ${mpCutBillText(g.save)} a day)`:''}`);
  else if(g.save)parts.push(`saves ${mpCutBillText(g.save)} a day of the cut-off cost`);
  for(const {ct,was,b} of g.cities)if(b>was)parts.push(`${ct.nm} +${mpPct(b)}`);
  if(g.links.length)parts.push(`links ${mpNames(g.links)} to ${cap}`);
  if(!parts.length&&!g.cities.length)parts.push('no city gains from it');
  return parts.length?'When open: '+parts.join(' · '):'';
}
/* what the Ministry of Works notice of an opened route adds (3), worked out once a territory */
const MP_OPEN_MEMO=new WeakMap();
function mpOpenNote(T,CS,r,now=Date.now()){
  const hi=T.byId[myId()];if(hi===undefined)return '';
  let m=MP_OPEN_MEMO.get(T);if(!m)MP_OPEN_MEMO.set(T,m=new Map());if(m.has(r.id))return m.get(r.id);
  let out='';
  try{
    const g=mpRouteGains(T,hi,CS,r,now),cap=mpCapName(),s=[],up=g.cities.filter(q=>q.b>q.was);
    if(g.joined.length)s.push(`${mpNames(g.joined.map(mpCutPlaceName))} ${g.joined.length===1?'is':'are'} joined to the land of ${cap}, so ${g.joined.length===1?'its':'their'} cut-off cost has ended.`);
    if(up.length)s.push(`${mpUpText(up,true)}.`);
    if(g.links.length)s.push(`${mpNames(g.links)} ${g.links.length===1?'is':'are'} now linked to ${cap}.`);
    out=s.length?' '+s.join(' '):'';
  }catch(e){out='';}
  m.set(r.id,out);return out;
}
/* the shortest way over the nation's own land from a to any hex of targets */
function mpNearPath(T,hi,a,targets,max=64){
  if(targets.has(a))return null;const prev=new Map([[a,-1]]),q=[[a,0]];
  for(let i=0;i<q.length;i++){const [c,d]=q[i];if(d>=max)continue;
    for(let k=0;k<6;k++){const v=MAP.nbr[c*6+k];if(v<0||prev.has(v)||T.owner[v]!==hi||MAP.T[v]<2)continue;prev.set(v,c);
      if(targets.has(v)){const p=[v];while(p[0]!==a)p.unshift(prev.get(p[0]));return p;}q.push([v,d+1]);}}
  return null;
}
/* the approach road (6): from an end of crossing r over the nation's own land to the nearest hex of the capital's
   network (or the capital itself while it is on no route), offered only when it links a city r alone does not */
function mpApproach(T,hi,CS,r,now=Date.now()){
  const x=T.list[hi];if(!x||x.npc||!MP_HEXEND(r.k)||(Array.isArray(x.n.infra)?x.n.infra.length:0)+2>MP_NET_MAX)return null;
  const A=mpNets(T,hi,now,{skip:r.id,add:[r]}),targets=new Set();
  for(const c of A.of.keys())if(A.linked(c))targets.add(c);
  if(mpCell(x.cap)&&T.owner[x.cap]===hi)targets.add(x.cap);
  let best=null;
  for(const e of [r.a,r.b]){
    if(targets.has(e))continue;const path=mpNearPath(T,hi,e,targets);if(!path)continue;
    const to=path[path.length-1],p=mpRoutePreview(T,'road',e,to,new Set([r.a,r.b]));if(p.why)continue;
    const road={id:'plan-road',k:'road',a:e,b:to,path:p.path,t:now,d:now+regMs(p.ms),reg:REG.id,...mpRecX(p)};
    const Z=mpNets(T,hi,now,{skip:r.id,add:[r,road]});
    const links=(CS.all||[]).filter(ct=>ct.active&&ct.hi===hi&&ct.c!==x.cap&&Z.linked(ct.c)&&!A.linked(ct.c));
    if(links.length&&(!best||p.steps<best.p.steps))best={e,to,p,links};
  }
  return best;
}
const mpVal=o=>{let v=0;for(const r in o||{})v+=(o[r]||0)*((typeof GB_VAL!=='undefined'&&GB_VAL[r])||1);return v;};
/* what a city's land and production buildings make a day, as the transport bonus counts it */
function mpCityLocal(ct){const o={};for(const res of RES){const Y=CELL_RES[res],land=Y?(ct.dist||[]).reduce((s,c)=>s+Y[c],0):0,v=Math.max(0,land+((ct.buildOutput&&ct.buildOutput[res])||0));if(v)o[res]=v;}return o;}
/* the crossing that joins a cut-off place to the land the capital reaches (12, 4): the fewest hexes of open water from
   a shore of `from` to a shore of that land, preferring at the same length a start on a city and an end on a city or
   on the capital's network; then a bridge where one reaches and is cheaper, else a sea tunnel */
function mpCrossing(T,hi,CS,from,now=Date.now()){
  const x=T.list[hi];if(!x||x.npc)return null;
  const reach=mpCutReach(T,hi,CS,null);if(!reach.size)return null;
  const src=from.filter(c=>mpCell(c)&&MAP.T[c]>=2&&T.owner[c]===hi&&!reach.has(c)&&mpWetBy(c));if(!src.length)return null;
  const N=mpNets(T,hi,now),prev=new Map(),origin=new Map(),found=[];let front=src.slice();
  for(const c of src){prev.set(c,-1);origin.set(c,c);}
  const TW=mpReach(x.n,'tunnel'),BR=mpReach(x.n,'bridge');
  for(let w=0;w<=TW&&front.length&&!found.length;w++){
    const next=[];
    for(const c of front)for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v<0)continue;
      if(MAP.T[v]>=2){if(w>0&&reach.has(v)&&T.owner[v]===hi)found.push([c,v]);continue;}
      if(w>=TW||prev.has(v))continue;prev.set(v,c);origin.set(v,origin.get(c));next.push(v);}
    front=next;
  }
  if(!found.length)return null;
  const rank=([c,v])=>{const a=origin.get(c),A=CS.byCell.get(a),B=CS.byCell.get(v);return (A&&A.active&&A.hi===hi?2:0)+((B&&B.active&&B.hi===hi)||N.linked(v)?1:0);};
  found.sort((p,q)=>rank(q)-rank(p)||p[1]-q[1]);
  const [c,b]=found[0],a=origin.get(c),path=[b];for(let k=c;k!==-1;k=prev.get(k))path.unshift(k);
  const water=path.length-2,opts=[];let why='';
  for(const k of hexDist(a,b)<=BR?['bridge','tunnel']:['tunnel']){const p=mpRoutePreview(T,k,a,b);if(!p.why)opts.push({k,p});else if(!why)why=p.why;}
  if(!opts.length)return {why:why||'No crossing can be built here.',a,b,water};
  opts.sort((p,q)=>mpVal(p.p.cost)-mpVal(q.p.cost));
  const {k,p}=opts[0],r={id:'plan-cross',k,a,b,path:p.path,t:now,d:now+regMs(p.ms),reg:REG.id,...mpRecX(p)};
  return {k,a,b,p,r,water};
}
/* what a crossing costs, saves and gains, and how long it takes to pay for itself at the Bureau's rates */
function mpCrossFigures(T,hi,CS,X,now=Date.now()){
  const g=mpRouteGains(T,hi,CS,X.r,now);let gain=0;
  for(const {ct,was,b} of g.cities)if(b>was)gain+=mpVal(mpCityLocal(ct))*(b-was);
  const day=mpVal(g.save)+gain,cost=mpVal(X.p.cost);
  return {g,gain,day,days:day>0?Math.ceil(cost/day):Infinity};
}
const mpDaysText=d=>!isFinite(d)?'never pays for itself in materials':d>3650?'would take more than ten years to pay for itself in materials':`pays for itself in about <b>${fmt0(d)} ${d===1?'day':'days'}</b>`;
/* builds a crossing and its approach road together (6): both paid for and started at once. A string says why not. */
function mpBuildPair(k,a,b){
  const n=S.nation,T=territory(),hi=T.byId[myId()],CS=cityState(T),now=Date.now(),p=mpRoutePreview(T,k,a,b);
  if(hi===undefined)return 'Settle on the map first.';if(p.why)return p.why;
  if((Array.isArray(n.infra)?n.infra.length:0)+2>MP_NET_MAX)return MP_FULL_TXT;
  const r={id:'net-'+now.toString(36)+'-'+(n.infra||[]).length,k,a,b,path:p.path,t:now,d:now+regMs(p.ms),reg:REG.id,...mpRecX(p)};
  const ap=mpApproach(T,hi,CS,r,now);if(!ap)return 'No approach road is needed for this crossing, or none can be built from its ends.';
  const cost={};for(const q of [p.cost,ap.p.cost])for(const res in q)cost[res]=(cost[res]||0)+q[res];
  const st=stockNow(n,now),short=lacking(cost,st);if(short.length)return 'You need '+list(short)+'.';
  const next=clone(n);for(const res of RES)st[res]-=cost[res]||0;next.stock=roundStock(st);next.stockAt=now;next._stockSet=true;
  const road={id:'net-'+now.toString(36)+'-'+((n.infra||[]).length+1),k:'road',a:ap.e,b:ap.to,path:ap.p.path,t:now,d:now+regMs(ap.p.ms),reg:REG.id,...mpRecX(ap.p)};
  next.infra=(next.infra||[]).concat(r,road);commit(next);saveSoon();
  return {ms:Math.max(p.ms,ap.p.ms),type:p.type};
}
/* the approach road's box under a crossing's preview, with a button that builds both (6) */
function mpApproachHTML(T,hi,CS,r,cost,stock,act){
  let ap=null;try{ap=mpApproach(T,hi,CS,r);}catch(e){ap=null;}if(!ap)return '';
  const tot={};for(const q of [cost,ap.p.cost])for(const res in q)tot[res]=(tot[res]||0)+q[res];
  const miss=lacking(tot,stock),dest=CS.byCell.get(ap.to),cap=mpCapName();
  return `<div class="mp-approach"><p><b>Approach road.</b> The ${ap.e===r.a?'start':'far end'}, ${esc(mpHexName(ap.e))}, is off ${esc(cap)}'s network. A road from there to ${esc(dest&&dest.hi===hi?dest.nm:'the nearest point of that network')} (${ap.p.steps} ${ap.p.steps===1?'hex':'hexes'}, ${esc(costText(ap.p.cost))}, ${fmtDur(ap.p.ms)}) would link ${esc(mpNames(ap.links))} to ${esc(cap)} as well.</p><div class="row"><button class="btn small-btn${miss.length?' ghost':''}" data-act="${act}" data-k="${r.k}" data-a="${r.a}" data-b="${r.b}"${miss.length?` disabled title="You need ${esc(list(miss))} more"`:''}>Build both (${esc(costText(tot))})</button></div>${miss.length?dlShortHTML(tot,stock):''}</div>`;
}
/* the preview's account under Transport (1, 2), and the approach road offered under its button (6) */
const mpPlanRoute=(k,preview,now=Date.now())=>({id:'plan',k,a:S.mpFrom,b:S.mpTo,path:preview.path,t:now,d:now+regMs(preview.ms),reg:REG.id});
function mpPlanGainsHTML(T,hi,CS,k,preview){
  if(!preview||preview.why||S.mpFrom==null||S.mpTo==null)return '';const r=mpPlanRoute(k,preview);
  let g;try{g=mpRouteGains(T,hi,CS,r,r.t);}catch(e){return '';}
  return mpGainsHTML(g,r,T);
}
function mpPlanApproachHTML(T,hi,CS,k,preview,stock){
  if(!preview||preview.why||!MP_HEXEND(k)||S.mpFrom==null||S.mpTo==null)return '';
  return mpApproachHTML(T,hi,CS,mpPlanRoute(k,preview),preview.cost,stock,'mp-net-build2');
}
/* the networks under Transport (9) */
function mpNetsListHTML(T,hi,CS,now=Date.now()){
  const x=T.list[hi];if(!x)return '';const mine=(CS.all||[]).filter(ct=>ct.active&&ct.hi===hi);if(!mine.length)return '';
  const N=mpNets(T,hi,now),cap=mpCapName(),groups=new Map(),off=[];
  for(const ct of mine){const k=N.netOf(ct.c);if(k===null){off.push(ct);continue;}if(!groups.has(k))groups.set(k,[]);groups.get(k).push(ct);}
  const roots=[...groups.keys()].sort((a,b)=>(b===N.capRoot)-(a===N.capRoot)||groups.get(b).length-groups.get(a).length);
  const sw=root=>`<span class="mp-net-sw" style="background:${root===N.capRoot?'var(--accent)':MP_NET.cols[Math.max(0,N.order.indexOf(root))%MP_NET.cols.length]}" aria-hidden="true"></span>`;
  const rows=roots.map(root=>`<li>${sw(root)}<span><b>${root===N.capRoot?`${esc(cap)}'s network`:'A network of its own'}</b> · ${esc(mpNames(groups.get(root)))}${root===N.capRoot?'':`<span class="hint"> · not linked to ${esc(cap)}</span>`}</span></li>`);
  if(off.length)rows.push(`<li><span class="mp-net-sw off" aria-hidden="true"></span><span><b>On no route</b> · ${esc(mpNames(off))}</span></li>`);
  return `<section class="mp-nets"><h3 class="h2">Your networks</h3><ul class="mp-nets-l">${rows.join('')}</ul><p class="hint">Routes that share a hex join into one network. A city on ${esc(cap)}'s network is linked to it: +${MP_NET.mood} mood.${N.capRoot===null?` ${esc(cap)} is on no route yet, so no city is linked to it: a road from ${esc(cap)} starts its network.`:''} The map shows each network in its own colour while Transport is open, or under Network colours in the map key.</p></section>`;
}
/* the city page's line on its link to the capital (5, 7) */
function mpLinkHTML(ct,T){
  const hi=T.byId[myId()],x=hi===undefined?null:T.list[hi];if(!x||ct.hi!==hi)return '';
  const N=mpNets(T,hi),cap=mpCapName();
  if(ct.c===x.cap)return N.capRoot===null?`<p class="hint mp-link">${esc(cap)} is on no route yet. A road from it starts the network your other cities link to (+${MP_NET.mood} mood each).</p>`:'';
  if(N.linked(ct.c))return `<p class="mp-link up">Linked to ${esc(cap)} through your routes: +${MP_NET.mood} mood.</p>`;
  return `<p class="mp-link">Not linked to ${esc(cap)}: ${N.on(ct.c)?`its routes do not reach ${esc(cap)}'s network`:'it is on no route'}${N.capRoot===null?`, and ${esc(cap)} is on no route yet`:''}. A city joined to ${esc(cap)} by roads, railways, bridges, sea tunnels or shipping gains +${MP_NET.mood} mood. <button type="button" class="linkish small" data-act="mp-netshow">Show the networks on the map</button></p>`;
}
/* a cut-off city's way across to the capital's land (4, 6) */
function cxCrossing(ct,T,n,st,ok){
  if(!ok||!pgAvailable(n,'map'))return '';let p=null;try{p=mpCutAt(ct.c,T);}catch(e){p=null;}if(!p)return '';
  const hi=T.byId[myId()],CS=cityState(T),cap=mpCapName();let X=null;try{X=mpCrossing(T,hi,CS,[ct.c]);}catch(e){X=null;}
  const head=`<section class="cx-sec cx-cross"><h4 class="lbl-h">Across to ${esc(cap)}'s land</h4><p class="hint">${esc(ct.nm)} stands on land cut off from ${esc(cap)}, which takes ${esc(mpCutBillText(p.bill))||'nothing'} a day to hold. A bridge or a sea tunnel to any hex of the land ${esc(cap)} reaches ends that: no city is needed at the far end.</p>`;
  if(!X)return head+`<p class="hint">No bridge or sea tunnel can start at ${esc(ct.nm)} itself: ${mpWetBy(ct.c)?`every way across is longer than ${mpReach(S.nation,'tunnel')} hexes of open water`:'it does not stand on the shore'}. Select a hex of ${esc(mpCutPlaceName(p))} on the Map to find the shortest crossing from anywhere on it.</p></section>`;
  if(X.why)return head+`<p class="hint">${esc(X.why)}</p></section>`;
  const F=mpCrossFigures(T,hi,CS,X),miss=lacking(X.p.cost,st),dest=CS.byCell.get(X.b),nm=X.k==='tunnel'?'Bore sea tunnel':'Build bridge';
  return head+`<ul class="cx-roads"><li><span><b>To ${esc(dest&&dest.hi===hi?dest.nm:mpHexName(X.b)+` of ${cap}'s land`)}</b> <span class="hint">${X.k==='tunnel'?`sea tunnel under ${X.water} ${X.water===1?'hex':'hexes'} of water`:`bridge of ${X.p.steps} ${X.p.steps===1?'hex':'hexes'}`} · ${esc(costText(X.p.cost))} · ${fmtDur(X.p.ms)}</span><span class="hint">Saves ${esc(mpCutBillText(F.g.save||{}))||'nothing'} a day${F.gain?`, and ${esc(ct.nm)} gains +${mpPct((F.g.cities.find(q=>q.ct===ct)||{b:F.g.bonus}).b)} on its land`:''}; it ${mpDaysText(F.days)} at the Bureau's rates.</span>${miss.length?dlShortHTML(X.p.cost,st):''}</span><button class="btn small-btn${miss.length?' ghost':''}" data-act="cx-road" data-k="${X.k}" data-a="${X.a}" data-b="${X.b}"${miss.length?` disabled title="You need ${esc(list(miss))} more"`:''}>${nm}</button></li></ul>${mpApproachHTML(T,hi,CS,X.r,X.p.cost,st,'cx-road2')}</section>`;
}
/* the crossing a cut-off place is offered: the cheapest from anywhere on it, or one from a city of its own where that
   pays for itself sooner, the city's bonus counted (mpCrossFigures) */
function mpBestCrossing(T,hi,CS,p){
  const all=[mpCrossing(T,hi,CS,p.cells)];
  for(const ct of (p.cities||[]).slice(0,4))if(mpWetBy(ct.c))all.push(mpCrossing(T,hi,CS,[ct.c]));
  const ok=all.filter(X=>X&&!X.why);if(!ok.length)return all.find(X=>X&&X.why)||null;
  for(const X of ok)X.F=mpCrossFigures(T,hi,CS,X);
  ok.sort((a,b)=>a.F.days-b.F.days||mpVal(a.p.cost)-mpVal(b.p.cost));
  return ok[0];
}
/* the cut-off hex panel: plan the crossing (12) */
function mpCrossPanel(ctx){
  const c=ctx.cell;if(c==null||!mpCell(c)||!S.nation||!pgAvailable(S.nation,'map'))return '';
  let p=null,T=null;try{T=territory();p=mpCutAt(c,T);}catch(e){return '';}if(!p)return '';
  const hi=T.byId[myId()],CS=cityState(T),cap=mpCapName();let X=null;try{X=mpBestCrossing(T,hi,CS,p);}catch(e){X=null;}
  if(!X)return `<section class="mp-influence mp-cross"><h3 class="h2">Join it to ${esc(cap)}'s land</h3><p class="hint">No bridge or sea tunnel of your own reaches it: every way across is longer than ${mpReach(S.nation,'tunnel')} hexes of open water. A sea tunnel built with a neighbour as a joint venture runs under up to ${JV_RULES.tunnel}, and a shipping connection lightens the cost.</p></section>`;
  if(X.why)return `<section class="mp-influence mp-cross"><h3 class="h2">Join it to ${esc(cap)}'s land</h3><p class="hint">${esc(X.why)}</p></section>`;
  const F=X.F||mpCrossFigures(T,hi,CS,X),A=CS.byCell.get(X.a),B=CS.byCell.get(X.b),nm=c=>{const o=CS.byCell.get(c);return o&&o.hi===hi?o.nm:mpHexName(c);};
  const up=F.g.cities.filter(q=>q.b>q.was);
  let ap=null;try{ap=mpApproach(T,hi,CS,X.r);}catch(e){ap=null;}
  return `<section class="mp-influence mp-cross"><h3 class="h2">Join it to ${esc(cap)}'s land</h3>`
    +`<p>Best crossing: a <b>${X.k==='tunnel'?'sea tunnel':'bridge'}</b> from ${esc(nm(X.a))} to ${esc(nm(X.b))}${X.k==='tunnel'?`, under ${X.water} ${X.water===1?'hex':'hexes'} of water`:''}. ${esc(costText(X.p.cost))} · ${fmtDur(X.p.ms)}.</p>`
    +`<p>It would save <b>${esc(mpCutBillText(F.g.save||{}))||'nothing'}</b> a day${up.length?`, and ${esc(mpUpText(up,true,true))}`:''}. At the Bureau's usual rates it ${mpDaysText(F.days)}.</p>`
    +(!A&&!B?`<p class="hint">No city sits on either end, so no city gains the +${mpPct(F.g.bonus)}; it still joins the land.</p>`:'')
    +(ap?`<p class="hint">Its end on ${esc(mpHexName(ap.e))} is off ${esc(cap)}'s network: a road from there to ${esc((o=>o&&o.hi===hi?o.nm:'the nearest point of that network')(CS.byCell.get(ap.to)))} would link ${esc(mpNames(ap.links))} to ${esc(cap)}, and can be built with it.</p>`:'')
    +`<div class="row"><button class="btn small-btn" data-act="mp-cross" data-k="${X.k}" data-a="${X.a}" data-b="${X.b}">Plan this ${X.k==='tunnel'?'sea tunnel':'bridge'}</button></div></section>`;
}
MAP_PANEL.push(mpCrossPanel);
/* the network view (9): bands in each network's colour, rings on the cities */
MAP_CONTROLS.push(()=>{try{const now=Date.now();return S.nation&&pgAvailable(S.nation,'map')&&(Array.isArray(S.nation.infra)?S.nation.infra:[]).some(r=>r&&r.reg===REG.id&&r.d<=now)?`<label class="mig-tog mfx-tog" title="Colours each of your transport networks and rings the cities linked to your capital"><input type="checkbox" data-mp-opt="netview"${mapOpt('mp-netview',false)?' checked':''}> Network colours</label>`:'';}catch(e){return '';}});
const mpNetViewOn=()=>!!S.nation&&mapOpt('mp-networks',true)&&(S.mpMode==='transport'||mapOpt('mp-netview',false));
MAP_LAYERS.push({stage:'over',kinds:['main'],draw:M=>{
  if(M.kind!=='main'||!mpNetViewOn())return;
  const {g,T,s}=M,hi=T.byId[myId()];if(hi===undefined)return;let N,CS;try{N=mpNets(T,hi);CS=cityState(T);}catch(e){return;}
  const col=root=>root===N.capRoot?M.col.accent:MP_NET.cols[Math.max(0,N.order.indexOf(root))%MP_NET.cols.length];
  g.save();g.lineCap='round';g.lineJoin='round';g.globalAlpha=0.32;g.lineWidth=7/s;
  for(const q of N.routes){g.strokeStyle=col(q.root);for(const seg of q.segs){if(seg.length<2)continue;g.beginPath();seg.forEach((c,i)=>i?g.lineTo(MAP.cx[c],MAP.cy[c]):g.moveTo(MAP.cx[c],MAP.cy[c]));g.stroke();}}
  g.globalAlpha=0.95;
  for(const ct of CS.all){if(!ct.active||ct.hi!==hi)continue;const k=N.netOf(ct.c),capC=ct.c===N.cap;
    g.beginPath();g.arc(MAP.cx[ct.c],MAP.cy[ct.c],(capC?6:4.8)/s,0,Math.PI*2);g.lineWidth=(capC?2.4:1.8)/s;
    if(N.linked(ct.c)){g.strokeStyle=M.col.accent;g.setLineDash([]);}else if(k!==null){g.strokeStyle=col(k);g.setLineDash([]);}else{g.strokeStyle=M.col.down;g.setLineDash([2/s,2/s]);}
    g.stroke();}
  g.setLineDash([]);g.restore();g.globalAlpha=1;
}});
MAP_LEGEND.push(()=>{try{return mpNetViewOn()?'<span class="lg mp-net-key">Coloured bands: your transport networks, the one reaching your capital in the accent colour · Solid rings: cities linked to your capital, or on a network of their own · Dashed red rings: cities on no route</span>':'';}catch(e){return '';}});
/* the buttons: build a crossing with its approach road, plan the crossing a hex panel found, show the networks */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='mp-net-build2'||a==='cx-road2'){
    if(!pgAvailable(S.nation,'map'))return;const k=MP_HEXEND(el.dataset.k)?el.dataset.k:'tunnel',res=mpBuildPair(k,+el.dataset.a,+el.dataset.b);
    if(typeof res==='string'){if(a==='cx-road2')S.cityMsg=res;else S.mpMsg=res;render();toast(res);return;}
    const done=`${res.type.n} and its approach road started. Both will be finished in ${fmtDur(res.ms)}.`;
    if(a==='cx-road2')S.cityMsg='';else{S.mpFrom=null;S.mpTo=null;S.mpMsg=done;}
    render();toast(done);return;}
  if(a==='mp-cross'){if(!pgAvailable(S.nation,'map'))return;S.mpMode='transport';S.mpKind=MP_HEXEND(el.dataset.k)?el.dataset.k:'tunnel';S.mpFrom=+el.dataset.a;S.mpTo=+el.dataset.b;S.mpMsg='';S.mapClaim=null;S.mapTarget=null;render();try{redrawMaps();}catch(e){}return;}
  if(a==='mp-netshow'){if(!pgAvailable(S.nation,'map'))return;go('map');S.mpMode='transport';S.mpFrom=null;S.mpTo=null;render();return;}
});
/* Help › City influence, transport and island annexation */
{const h=HELP_EXT.find(q=>q.k==='map-development');if(h&&typeof h.body==='function'){const b=h.body;h.body=function(){
  return b.apply(this,arguments)+`<p><b>Networks.</b> Routes that share a hex join into one network: a road that ends on another road, at a city on a railway, or at the end of a sea tunnel carries on into it. A city on the network your capital is on is linked to the capital, +${MP_NET.mood} mood, on top of the +5 every city on a route has. Under <b>Transport</b> the map shows each network in its own colour and rings the cities linked to your capital; the list below it names them. A road may start at a city or at either end of one of your bridges or sea tunnels.</p><p><b>Crossings need no city at the far end.</b> A bridge or a sea tunnel to any hex of land your capital reaches joins the land it comes from, so its cut-off cost ends the moment it opens, and the city at either end gains its bonus. A road from its far end on to your capital's network is only needed to link that city to your capital as well; the build preview offers it with the crossing, and the panel of a cut-off hex finds the cheapest crossing for it.</p>`;};}}

/* the tests' window */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.NET=()=>({MP_NET,mpNets,mpLinkedLine,mpMouthCells,mpMouth,mpRouteGains,mpSoonText,mpOpenNote,mpApproach,mpCrossing,mpCrossFigures,mpBuildPair,mpNetsListHTML,mpLinkHTML,mpCrossPanel,mpBestCrossing,cxCrossing,mpRouteStatus,mpRoutePreview,mpLiveCells,cxMood,territory,cityState,myId,REG});}catch(e){}



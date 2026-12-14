/* ───────── The Forbidden Reach after go-live: reset, not wiped, and its Veterans (docs/forbidden-reach.md › 17; part 0, PR 18; #780) ─────────
   The Reach stays open until the last part ships. A part's press resets it once the part is live, with the start chosen
   at the press (2026-12-12-ca-golive.js, CAG.fr), and makes every tester with a nation of their own a Forbidden Reach
   Veteran, once (functions/fr-reset.js).
   Reset the Forbidden Reach (Admin portal › Forbidden Reach, below Put a part live) is the same reset at any other time:
   a start (CAG_FR), a dry run that changes nothing (adminConsole frResetDry), then one confirmation (frReset). The
   Veteran badge can be given from there too, once a part is live in the real regions (a press whose own grant did not
   finish); the server refuses it before.
   The Veteran's badge: the claim frv on their own account, read from the sign-in token (S.frVet, no read). Their game
   writes n.frv on their real nation, which the save keeps only for an account with the claim (functions/civic.js), and
   it is worn beside the nation's name wherever the Shop's marks are (shopBadge). */
const FRR={start:'fresh',dry:null,busy:'',err:'',vet:false,ask:false};
function frrDryView(D){
  const rows=Array.isArray(D.rows)?D.rows:[],n=D.linked||0,on=Array.isArray(D.on)?D.on:[];
  const list=rows.length?`<details class="cag-regs"><summary>Which</summary><ul>${rows.map(r=>`<li>${esc(r.name||r.test)}${r.orphan?' <span class="hint">· no tester’s account: left as it is</span>':r.real?` <span class="hint">· ${esc(r.real)}${r.vet?', a Veteran':''}</span>`:' <span class="hint">· no nation of their own</span>'}</li>`).join('')}</ul></details>`:'';
  const vet=on.length?`<label class="cag-r"><input type="checkbox" id="frr-vet" data-frr="vet"${FRR.vet?' checked':''}${FRR.busy?' disabled':''}> Also make the testers with a nation of their own Forbidden Reach Veterans: <b>${fmt0(D.vetNew||0)}</b> would be${D.vetHave?`, ${fmt0(D.vetHave)} already ${D.vetHave===1?'is':'are'}`:''}.</label>`
    :'<p class="hint">The Veteran badge is given once a part has gone live in the real regions.</p>';
  const go=!n?'<p class="hint">There is no test nation to reset.</p>':FRR.ask
    ?`<div class="row adm-ask"><button type="button" class="btn" id="frr-go" data-act="frr-go"${FRR.busy?' disabled':''}>${esc(FRR.busy==='go'?'Resetting…':`Reset ${fmt0(n)} test ${n===1?'nation':'nations'}`)}</button> <button type="button" class="btn ghost" data-act="frr-no"${FRR.busy?' disabled':''}>Not now</button></div>`
    :`<div class="row"><button type="button" class="btn" data-act="frr-ask"${FRR.busy?' disabled':''}>Reset…</button><span class="hint">One confirmation. The server checks it against this dry run again first.</span></div>`;
  return `<div class="cag-dry frr-dry" role="region" aria-labelledby="frr-dry-h"><h3 class="h3" id="frr-dry-h">Dry run · ${esc(adminTime(D.at))}</h3>
    <p class="hint">Nothing was changed.</p>
    <ul class="cag-facts"><li><b>${fmt0(n)}</b> test ${n===1?'nation':'nations'} would be reset. ${esc(cagFrLine(D.start))}${list}</li>
      ${D.orphan?`<li>${fmt0(D.orphan)} test ${D.orphan===1?'nation has':'nations have'} no tester’s account and ${D.orphan===1?'is':'are'} left as ${D.orphan===1?'it is':'they are'}.</li>`:''}</ul>
    ${vet}${go}</div>`;
}
function frrSection(){
  if(!S.isOwner)return '';
  const busy=!!FRR.busy;
  return `<section class="section frr" id="frr" aria-labelledby="frr-h"><h2 class="h2" id="frr-h">Reset the Forbidden Reach</h2>
    <p class="hint">Every test nation goes back to a start you choose: it is founded again from its tester’s particulars, and the start follows it. Nothing is deleted: the testers, their test accounts and their roles stay, and so does the rest of the Reach. A tester who is not playing now is reset the next time they come in. A part going live does this by itself, with the start chosen at its press.</p>
    <div class="row frr-pick"><label class="lbl" for="frr-start">Start</label> ${cagFrSelect('frr-start',FRR.start,false,'frr')}
      <button type="button" class="btn ghost" data-act="frr-dry"${busy?' disabled':''}>${FRR.busy==='dry'?'Running the dry run…':'Dry run'}</button></div>
    ${FRR.err?`<p class="err" role="alert">${esc(FRR.err)}</p>`:''}${FRR.dry?frrDryView(FRR.dry):''}</section>`;
}
document.addEventListener('change',e=>{
  const el=e.target;if(!el||!el.dataset||!el.dataset.frr||!S.isOwner||S.view!=='admin-forbidden')return;
  if(el.dataset.frr==='frr-start'){FRR.start=caHas(CAG_FR,el.value)?el.value:'fresh';FRR.dry=null;FRR.ask=false;FRR.err='';render();return;}
  if(el.dataset.frr==='vet'){FRR.vet=!!el.checked;}
});
document.addEventListener('click',async e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.isOwner)return;const a=el.dataset.act;if(!/^frr-/.test(a)||FRR.busy)return;
  if(a==='frr-ask'&&FRR.dry){FRR.ask=true;render();const b=document.getElementById('frr-go');if(b)b.focus();return;}
  if(a==='frr-no'){FRR.ask=false;render();return;}
  if(a==='frr-dry'){
    FRR.busy='dry';FRR.dry=null;FRR.err='';FRR.ask=false;FRR.vet=false;render();
    try{FRR.dry=await adminRequest({op:'frResetDry',start:FRR.start});}catch(err){FRR.err=err.message||'The dry run did not work.';}
    FRR.busy='';render();return;
  }
  if(a==='frr-go'&&FRR.dry&&FRR.ask){
    const D=FRR.dry,vet=FRR.vet&&Array.isArray(D.on)&&D.on.length>0;FRR.busy='go';render();
    try{const r=await adminRequest({op:'frReset',start:D.start,digest:D.digest,vet}),R=r&&r.reset||{},V=r&&r.vets;
      toast(`${fmt0(R.n||0)} test ${R.n===1?'nation':'nations'} reset to ${CAG_FR[D.start]?CAG_FR[D.start].n.toLowerCase():D.start}${(R.failed||[]).length?`; ${fmt0(R.failed.length)} could not be`:''}.${V?` ${fmt0(V.granted||0)} new ${V.granted===1?'Veteran':'Veterans'}.`:''}`);
      FRR.dry=null;FRR.ask=false;FRR.vet=false;}
    catch(err){FRR.err=err.message||'That did not work.';FRR.ask=false;if(err&&(err.code==='fr_changed'||/changed since the dry run/.test(err.message||'')))FRR.dry=null;}
    FRR.busy='';render();
  }
});
/* below Put a part live (cagSection) */
caAdmSection=(f=>function(){return f.apply(this,arguments)+frrSection();})(caAdmSection);
go=(f=>function(v){if(v==='admin-forbidden'&&S.view!=='admin-forbidden')Object.assign(FRR,{start:'fresh',dry:null,busy:'',err:'',vet:false,ask:false});return f.apply(this,arguments);})(go);

/* ── the Forbidden Reach Veteran ── */
const FRV_TIP='Forbidden Reach Veteran: tested the update in the Forbidden Reach before it went live';
const FRV_SVG='<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.6" fill="#2b2140" stroke="#c9a54a" stroke-width="1.4"/><circle cx="10" cy="8.2" r="2.4" fill="#c9a54a"/><path d="M8.7 9.6h2.6l.9 5h-4.4z" fill="#c9a54a"/></svg>';
/* the badge beside a nation's name: on a real nation whose record carries it, never on a computer nation */
function frvPill(n,sm){
  if(!n||typeof n!=='object'||n.npc||n.frv!==1)return '';
  return `<span class="club-seal fr-vet${sm?' sm':''}" title="${esc(FRV_TIP)}">${FRV_SVG}<span class="${sm?'founder-sr':'club-seal-l'}">${esc(sm?FRV_TIP:'Forbidden Reach Veteran')}</span></span>`;
}
shopBadge=(f=>function(n,sm){return f.apply(this,arguments)+frvPill(n,sm);})(shopBadge);
NORM_HOOKS.push((n,d)=>{if(d&&d.frv===1)n.frv=1;else delete n.frv;});
/* a Veteran's own game puts the badge on their real nation, once, and says so */
function frvWear(){
  const n0=S.nation;
  if(!S.frVet||FR_IN||OBS||PV||S.mode!=='world'||!n0||n0.npc||n0.frv===1||S.moving||S.dissolving)return false;
  const n=clone(n0);n.frv=1;commit(n);
  toast('The Ministry of Secret Development thanks you: your nation now wears the Forbidden Reach Veteran badge.');
  return true;
}
for(const ev of ['edictum:sync','edictum:saved'])window.addEventListener(ev,()=>{try{frvWear();}catch(e){}});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.frr={FRR,frrSection,frrDryView,frvPill,frvWear};}catch(e){}

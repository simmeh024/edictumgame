/* ───────── Citadel Ares: Muster Day (#807; docs/ca-muster.md; ideas 104, 437, 438, 440 and 28) ─────────
   When Citadel Ares 1 goes live, the server musters every nation (functions/ca-muster-day.js): today's army becomes two
   tier I divisions, the first its Guard, at grade V and full, and its first base is free, near its capital. The page
   needs nothing new to show them: the bases read (CAB.mine) carry the base, marked mu, and the divisions page reads the
   army record (cadivs: the Guard says so, divName). This part adds:
     - the free move of Muster Day's base: once, within its first week (mvu, the region's own time), to any hex the
       founding rules allow (cabSpotWhy, as if the base stood nowhere), from the map's side panel. The server checks the
       map, land, free cities and the gap again (civic op caBaseMove);
     - a line on that base's card saying so;
     - Admin portal › Forbidden Reach › Muster Day: the per-nation report of what the muster would do, in the Forbidden
       Reach or the real regions (adminConsole caMusterDry, which reads only), as a table and a CSV file; and the Reach's
       own muster after one confirmation (caMuster). The real regions are mustered by ca1's go-live alone.
   Dark: drawn and sent only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is off.
   Its outermost elements carry data-ca="ca1". The portal's section is the admins' own. */
const CAM={msg:'',mc:-1,busy:false};
/* the free move (the server's moveWhy): Muster Day's base, never moved, inside its week */
function camMovable(b,now){return !!b&&b.mu===true&&!(b.mvd>0)&&b.mvu>0&&now<=b.mvu;}
function camMoveBase(now){return cabMine().find(b=>camMovable(b,now||Date.now()))||null;}
/* why the base may not move to hex c, or '': the founding's rules, as if it stood nowhere */
function camMoveWhy(b,c,T,now){
  if(b.c===c)return `${b.nm||'Your base'} stands here already.`;
  const was=CAB.mine;try{CAB.mine=cabMine().filter(x=>x.id!==b.id);return cabSpotWhy(c,T,now);}finally{CAB.mine=was;}
}
function camSay(m){CAM.msg=m;if(S.view==='map'){try{updateMapPanel();}catch(e){render();}}else render();}
async function camMove(c){
  const now=Date.now(),b=camMoveBase(now);if(CAM.busy||!b||!caHere('ca1')||!S.nation||!cabActs())return;
  CAM.mc=c;const why=camMoveWhy(b,c,territory(),now);if(why)return camSay(why);
  CAM.busy=true;camSay('');
  let r=null;
  try{const api=await window.claude.use('civic');r=await api.request({op:'caBaseMove',id:b.id,c});}
  catch(e){CAM.busy=false;return camSay((e&&e.message)||'The base could not be moved just now.');}
  CAM.busy=false;
  if(!r||!r.ok||!r.base)return camSay('The base could not be moved just now.');
  if(Array.isArray(CAB.mine)){CAB.mine=CAB.mine.map(x=>x.id===b.id?Object.assign({},x,r.base):x);CAB.ver++;}
  CAM.msg='';CAM.mc=-1;
  if(S.view==='map'){try{updateMapPanel();redrawMaps();}catch(e){render();}}else render();
  toast(`${b.nm} has moved ${placePhrase(c)}.`);
}
/* the map's side panel: on a hex of your own land, while Muster Day's base may still move */
MAP_PANEL.push(ctx=>{
  const c=ctx&&ctx.cell;if(!(c>=0)||!caHere('ca1')||!S.nation||!cabActs())return '';
  try{const now=Date.now(),b=camMoveBase(now);if(!b||cabAt(c))return '';
    const T=territory(),mi=T.byId[myId()];if(mi===undefined||T.owner[c]!==mi)return '';
    const why=camMoveWhy(b,c,T,now),msg=CAM.msg&&CAM.mc===c?`<p class="war-msg" role="alert">${esc(CAM.msg)}</p>`:'';
    return `<section class="cab-panel cam-move" data-ca="ca1" aria-label="Move your base"><h3 class="lbl-h">Move ${esc(b.nm)} here</h3>`+
      (why?`<p class="hint">${esc(why)}</p>`:`<p class="hint">Muster Day’s base moves once, free, until ${esc(fmtDate(b.mvu))}. Its divisions and buildings go with it.</p>`+
        `<button type="button" class="btn" data-act="cam-move" data-c="${c}"${CAM.busy?' disabled':''}>${CAM.busy&&CAM.mc===c?'Moving…':'Move '+esc(b.nm)+' here'}</button>`)+msg+`</section>`;}catch(e){return '';}
});
/* the base's card: Muster Day gave it, and until when it may move */
cabCardHTML=(f=>function(b){const h=f.apply(this,arguments);
  try{const p=b&&b.mine?cabMine().find(x=>x.id===b.id):null;if(!p||p.mu!==true)return h;
    const line=camMovable(p,Date.now())?`Muster Day gave this base. You may move it once, free, until ${fmtDate(p.mvu)}: pick a hex of your land on the map.`:'Muster Day gave this base.';
    return h.replace(/<\/div><\/div>$/,`<p class="hint cam-mv">${esc(line)}</p></div></div>`);}catch(e){return h;}})(cabCardHTML);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="cam-move"]');if(!el||!S.nation||!caHere('ca1'))return;
  const c=+el.dataset.c;if(!Number.isSafeInteger(c)||c<0||c>=MAP.N)return;e.preventDefault();camMove(c);});

/* ── Admin portal › Forbidden Reach › Muster Day ── */
const CAMD={where:'reach',dry:null,busy:'',err:'',ask:false,all:false};
const CAM_MODELS={boltRifle:'Bolt-action rifles',landship:'Landships'};
const CAM_HOW={own:'its own land',near:'its own land, near another base',far:'land nearby',any:'the nearest free land'};
const CAM_ROWS=200;
function camMix(mix){return Object.entries(mix||{}).filter(([,c])=>c>0).map(([m,c])=>`${fmt0(c)} ${CAM_MODELS[m]||m}`).join(', ');}
function camBase(r){return r.base&&r.base.have?'a base of its own':r.base&&r.base.c>=0?`hex ${r.base.c}, ${CAM_HOW[r.base.how]||r.base.how}`:'none';}
/* the military buildings that would move to its base (#808): the base's buildings and their levels */
const CAM_BLD={barracks:'Barracks blocks',depot:'Depot',hospital:'Field Hospital',drill:'Drill Ground',staff:'Staff HQ'},CAM_LV=['','I','II','III','IV','V'];
function camBld(r){return Object.keys(CAM_BLD).filter(k=>r.bld&&r.bld[k]).map(k=>`${CAM_BLD[k]} ${CAM_LV[r.bld[k]]||''}`).join(', ')+(r.wait?' (wait for a base)':'');}
function camCSV(D){
  const q=v=>{const s=String(v==null?'':v);return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
  const head=['region','nation','uid','brigades','units','boltRifle','landship','division sizes','base','spot','buildings','already','note'];
  return [head.join(',')].concat((D.rows||[]).map(r=>[r.reg,r.name,r.uid,r.b,r.units,(r.mix||{}).boltRifle||0,(r.mix||{}).landship||0,(r.divs||[]).join(' + '),
    r.base&&r.base.have?r.base.have:r.base&&r.base.c>=0?r.base.c:'',r.base&&r.base.how||'',camBld(r),r.already?'yes':'',r.note||''].map(q).join(','))).join('\n')+'\n';
}
function camDryView(D){
  const t=D.totals||{},B=t.bld||{},rows=Array.isArray(D.rows)?D.rows:[],reach=D.where==='reach',how=t.how||{};
  if(Array.isArray(D.missing)&&D.missing.length)return `<div class="cag-dry cam-dry"><p class="err">These numbers are not set yet: ${esc(D.missing.join(', '))}. Set them in Numbers › Citadel Ares numbers first.</p></div>`;
  const shown=CAMD.all?rows:rows.slice(0,CAM_ROWS);
  const facts=[`<b>${fmt0(t.todo||0)}</b> ${t.todo===1?'nation':'nations'} would be mustered: ${fmt0(t.units||0)} tier I units (${esc(camMix(t.mix)||'none')}) in ${fmt0(t.divisions||0)} divisions.`,
    `${fmt0(t.bases||0)} free ${t.bases===1?'base':'bases'}: ${Object.keys(CAM_HOW).map(k=>`${fmt0(how[k]||0)} on ${esc(CAM_HOW[k])}`).join(', ')}.`,
    t.have?`${fmt0(t.have)} ${t.have===1?'nation holds':'nations hold'} a base already: the divisions stand there.`:'',
    t.loose?`${fmt0(t.loose)} ${t.loose===1?'nation has':'nations have'} no hex for a base: the units wait for the first one.`:'',
    t.already?`${fmt0(t.already)} ${t.already===1?'nation is':'nations are'} mustered already and left as they are.`:'',
    t.problems?`<span class="err">${fmt0(t.problems)} ${t.problems===1?'nation':'nations'} could not be worked out: see the note.</span>`:'',
    B.n?`${fmt0(B.n)} ${B.n===1?'nation moves its':'nations move their'} military buildings to a base: ${esc(list(Object.keys(CAM_BLD).filter(k=>B.k&&B.k[k]).map(k=>`${fmt0(B.k[k])} ${CAM_BLD[k]}`)))}.${B.late?` ${fmt0(B.late)} of them ${B.late===1?'was':'were'} mustered before.`:''}`:'',
    B.wait?`${fmt0(B.wait)} ${B.wait===1?'nation keeps its':'nations keep their'} buildings in the cities until a first base is founded.`:'',
    'Computer nations get theirs in a step of their own. The old army fields are left as they are.'].filter(Boolean);
  const table=rows.length?`<div class="tbl-wrap"><table class="tbl cam-t"><thead><tr><th scope="col">Region</th><th scope="col">Nation</th><th scope="col">Brigades</th><th scope="col">Units</th><th scope="col">Divisions</th><th scope="col">Base</th><th scope="col">Buildings</th><th scope="col">Note</th></tr></thead><tbody>`+
    shown.map(r=>`<tr data-uid="${esc(r.uid)}"${r.already?' class="cam-done"':''}><td>${esc(r.reg)}</td><td>${esc(r.name||r.uid)}</td><td>${fmt0(r.b||0)}</td><td>${esc(camMix(r.mix))}</td><td>${esc((r.divs||[]).map((n,i)=>i?String(n):n+' (Guard)').join(', '))}</td><td>${esc(camBase(r))}</td><td>${esc(camBld(r))}</td><td>${esc(r.already?'mustered already':r.note||'')}</td></tr>`).join('')+
    `</tbody></table></div>`+(rows.length>shown.length?`<p class="hint">${fmt0(shown.length)} of ${fmt0(rows.length)} shown. <button type="button" class="linkish" data-act="cam-all">Show all</button></p>`:''):'<p class="hint">No nation to muster here.</p>';
  const n=(t.todo||0)+(B.late||0),go=!reach?'<p class="hint">The real regions are mustered by Citadel Ares 1’s go-live alone (Put a part live, above), as its first step.</p>'
    :!n?'':CAMD.ask?`<div class="row adm-ask"><button type="button" class="btn" id="cam-go" data-act="cam-go"${CAMD.busy?' disabled':''}>${esc(CAMD.busy==='go'?'Mustering…':`Muster ${fmt0(n)} test ${n===1?'nation':'nations'}`)}</button> <button type="button" class="btn ghost" data-act="cam-no"${CAMD.busy?' disabled':''}>Not now</button></div>`
    :`<div class="row"><button type="button" class="btn" data-act="cam-ask"${CAMD.busy?' disabled':''}>Muster…</button><span class="hint">One confirmation. The server checks it against this dry run again first.</span></div>`;
  return `<div class="cag-dry cam-dry" role="region" aria-labelledby="cam-dry-h"><h3 class="h3" id="cam-dry-h">Dry run · ${esc(reach?'the Forbidden Reach':'the real regions')} · ${esc(adminTime(D.at))}</h3>
    <p class="hint">Nothing was changed.</p><ul class="cag-facts">${facts.map(f=>`<li>${f}</li>`).join('')}</ul>${table}
    <p><button type="button" class="btn ghost small" data-act="cam-csv">Download the report (CSV)</button></p>${go}</div>`;
}
function camSection(){
  if(!S.isOwner)return '';
  const busy=!!CAMD.busy;
  return `<section class="section cam" id="cam" aria-labelledby="cam-h"><h2 class="h2" id="cam-h">Muster Day</h2>
    <p class="hint">When Citadel Ares 1 goes live, every nation’s army becomes two tier I divisions, the first its Guard, at a free base near its capital (#807), and its military buildings move there from its cities (#808). The dry run says what each nation would get, and writes nothing. In the Forbidden Reach you can muster the test nations here; a tester whose nation is founded again can be mustered again.</p>
    <div class="row"><button type="button" class="btn ghost" data-act="cam-dry" data-where="reach"${busy?' disabled':''}>${CAMD.busy==='dry'&&CAMD.where==='reach'?'Running the dry run…':'Dry run in the Forbidden Reach'}</button>
      <button type="button" class="btn ghost" data-act="cam-dry" data-where="world"${busy?' disabled':''}>${CAMD.busy==='dry'&&CAMD.where==='world'?'Running the dry run…':'Dry run in the real regions'}</button></div>
    ${CAMD.err?`<p class="err" role="alert">${esc(CAMD.err)}</p>`:''}${CAMD.dry?camDryView(CAMD.dry):''}</section>`;
}
document.addEventListener('click',async e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.isOwner)return;const a=el.dataset.act;if(!/^cam-(dry|ask|no|go|csv|all)$/.test(a)||CAMD.busy)return;
  if(a==='cam-ask'&&CAMD.dry){CAMD.ask=true;render();const b=document.getElementById('cam-go');if(b)b.focus();return;}
  if(a==='cam-no'){CAMD.ask=false;render();return;}
  if(a==='cam-all'){CAMD.all=true;render();return;}
  if(a==='cam-csv'&&CAMD.dry){cstDown(new Blob([camCSV(CAMD.dry)],{type:'text/csv'}),'muster-day-'+(CAMD.dry.where==='reach'?'reach':'real-regions')+'.csv');return;}
  if(a==='cam-dry'){
    CAMD.where=el.dataset.where==='world'?'world':'reach';CAMD.busy='dry';CAMD.dry=null;CAMD.err='';CAMD.ask=false;CAMD.all=false;render();
    try{CAMD.dry=await adminRequest({op:'caMusterDry',where:CAMD.where});}catch(err){CAMD.err=err.message||'The dry run did not work.';}
    CAMD.busy='';render();return;
  }
  if(a==='cam-go'&&CAMD.dry&&CAMD.ask&&CAMD.dry.where==='reach'){
    CAMD.busy='go';render();
    try{const r=await adminRequest({op:'caMuster',digest:CAMD.dry.digest});
      toast(`${fmt0(r.n||0)} test ${r.n===1?'nation':'nations'} mustered, buildings moved for ${fmt0(r.moved||0)}${r.already?`, ${fmt0(r.already)} already ${r.already===1?'was':'were'}`:''}${(r.failed||[]).length?`; ${fmt0(r.failed.length)} could not be`:''}.`);
      CAMD.dry=null;CAMD.ask=false;}
    catch(err){CAMD.err=err.message||'That did not work.';CAMD.ask=false;if(err&&(err.code==='ca_changed'||/changed since the dry run/.test(err.message||'')))CAMD.dry=null;}
    CAMD.busy='';render();
  }
});
/* below Reset the Forbidden Reach (frrSection) */
caAdmSection=(f=>function(){return f.apply(this,arguments)+camSection();})(caAdmSection);
go=(f=>function(v){if(v==='admin-forbidden'&&S.view!=='admin-forbidden')Object.assign(CAMD,{where:'reach',dry:null,busy:'',err:'',ask:false,all:false});return f.apply(this,arguments);})(go);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caMuster={CAM,CAMD,camMovable,camMoveBase,camMoveWhy,camMove,camSection,camDryView,camCSV,camBase,camMix};}catch(e){}

/* ───────── Forbidden Reach: tester tools (docs/forbidden-reach.md › 12; part 0, PR 12; #775) ─────────
   The owner, 11 Dec 2026: "add the testers today". An admin grants a test nation materials, gold bars or a research
   era, or resets it, from the admin portal (Forbidden Reach › Testers › Tester tools) or, inside the Reach, from an
   admin's own test account (the banner's Tester tools). The server checks and logs each one and writes it as a grant,
   frGrant/{test account} in the Reach's database (functions/forbidden-tools.js); the tester's own game, which alone
   reads that document, applies each grant once to the nation that held the account when it was given, remembers it
   (n.frgd) and writes a line in its record. A game open at the time takes it at once, one closed when next opened.
   A research era is let into the save by the permit (frGiven); it waits until the nation has founded its laboratory.
   A later part adds its own grant to FRG_APPLY here, and to FR_TOOLS on the server: that is the hook. */
const FRG={uid:'',un:null,g:[],ready:false,told:'',resetting:false};
const FRG_KEEP=40;
function frgNorm(g){return (Array.isArray(g)?g:[]).filter(x=>x&&typeof x.id==='string'&&x.id&&x.id.length<=40&&typeof x.k==='string'&&Number(x.t)>0).slice(-FRG_KEEP);}
function frgConnect(){if(typeof hmQuiet==='function'&&hmQuiet())return;
  if(!FR_IN||!S.frIn||!S.db||S.mode!=='world'||OBS||PV||!S.uid)return;const me=S.uid;if(FRG.uid===me&&FRG.un)return;
  if(FRG.un)try{FRG.un();}catch(e){}FRG.uid=me;FRG.g=[];FRG.ready=false;
  try{FRG.un=S.db.doc('frGrant/'+me).as('reach.grants').onSnapshot(s=>{FRG.g=frgNorm(s.exists?(s.data()||{}).g:[]);FRG.ready=true;frgApply();},()=>{FRG.ready=true;});}catch(e){FRG.ready=true;}
}
/* no wrapper here (nothing is wrapped after the pass's questions, test/map-speed.test.mjs): the game says when its save
   is read and when it changes ('edictum:sync'), and when it is saved. Its log line and the banner's button are in
   1230-forbidden-reach.js, for the same reason */
for(const ev of ['edictum:sync','edictum:saved'])window.addEventListener(ev,()=>{if(!FR_IN)return;try{frgConnect();frgApply();}catch(e){}});
/* The grants given before a reset never reach the nation founded after it. Its founding is this browser's clock and a
   grant's time the server's, so a clock running slow could make the new nation look older than the reset and reset it
   again: the ids of every grant there at the reset are carried over in this browser, and written into the new
   nation's record (n.frgd) at its first chance */
const frgCarryKey=()=>'edictum.frg.carry.'+S.uid;
function frgCarry(){try{const v=JSON.parse(localStorage.getItem(frgCarryKey())||'[]');return Array.isArray(v)?v.filter(x=>typeof x==='string'&&x&&x.length<=40).slice(-FRG_KEEP):[];}catch(e){return [];}}
/* the grants this nation has not taken: given to it (after its founding), and not applied yet */
function frgDue(n){const f=Number(n&&n.founded)||0,done=new Set((Array.isArray(n&&n.frgd)?n.frgd:[]).concat(frgCarry()));return FRG.g.filter(x=>!done.has(x.id)&&Number(x.t)>f);}
/* each grant's own change to the record: the words for the record's line, '' for nothing to say, or null when it
   cannot be applied yet (it stays, and is tried again at the next save) */
const FRG_APPLY={
  mat(n,x,c){const g=x.g&&typeof x.g==='object'?x.g:{},st=c.st||(c.st=stockNow(c.n0,c.now)),got={};
    for(const r of RES){const v=Math.max(0,Math.floor(Number(g[r])||0));if(!v)continue;const was=st[r];st[r]=stockLimit(c.n0,r,st[r]+v,st[r]);const add=Math.round(st[r]-was);if(add>0)got[r]=add;}
    return costText(got)||'materials, but the stockpile was full';},
  gold(n,x){const k=Math.max(0,Math.floor(Number(x.n)||0));if(!k)return '';rareAdd(n,'gold',k);return qtyName(k,'gold');},
  era(n,x){const p=rsOf(n),e=x.e|0;if(!p)return null;if(e<2||e>RS_ERAS.length)return '';
    const top=Math.min(RS_TIERS,(e-1)*4),b=rsBits(p.k);
    for(let k=0;k<RS_TRACKS.length;k++)for(let t=1;t<=top;t++)for(let s=0;s<RS_PER;s++){const i=rsIdx(k,t,s);b[i>>3]|=1<<(i&7);}
    p.k=rsEnc(b);p.l=Math.max(p.l|0,rsLevelMax(b));return `research up to the ${RS_ERAS[e-1][0]} era`;},
};
function frgApply(){
  const n0=S.nation;if(!n0||!FR_IN||OBS||PV||S.mode!=='world'||!FRG.ready||FRG.uid!==S.uid||S.moving||S.dissolving)return;
  const carry=frgCarry(),have=new Set(Array.isArray(n0.frgd)?n0.frgd:[]),miss=carry.filter(id=>!have.has(id));
  if(carry.length&&!miss.length)try{localStorage.removeItem(frgCarryKey());}catch(e){}
  const due=frgDue(n0);if(!due.length&&!miss.length)return;
  /* a reset first, and alone: the nation is dissolved and the Ministry founds the next one (the Reach's dissolve), which
     takes none of the grants there now */
  if(due.some(x=>x.k==='reset')){if(FRG.resetting)return;FRG.resetting=true;
    try{localStorage.setItem(frgCarryKey(),JSON.stringify(carry.concat(FRG.g.map(x=>x.id)).slice(-FRG_KEEP)));}catch(e){}
    Promise.resolve().then(()=>dissolve()).catch(()=>{}).finally(()=>{FRG.resetting=false;});return;}
  const n=clone(n0),now=Date.now(),c={n0,now,st:null},lines=[];if(!Array.isArray(n.log))n.log=[];let took=0;
  if(miss.length){n.frgd=(Array.isArray(n.frgd)?n.frgd:[]).concat(miss).slice(-FRG_KEEP);took++;}
  for(const x of due){const f=Object.prototype.hasOwnProperty.call(FRG_APPLY,x.k)?FRG_APPLY[x.k]:null;if(!f)continue;
    const r=f(n,x,c);
    if(r===null){if(FRG.told!==x.id){FRG.told=x.id;toast('An admin granted your test nation a research era: it is applied once your National Laboratory is founded.');}continue;}
    n.frgd=(Array.isArray(n.frgd)?n.frgd:[]).concat(x.id).slice(-FRG_KEEP);took++;
    if(r){lines.push(r);n.log.unshift({t:now,k:'frgift',a:r,fx:typeof x.why==='string'?x.why.slice(0,300):''});}}
  if(!took)return;
  if(c.st){n.stock=roundStock(c.st);n.stockAt=now;n._stockSet=true;}
  n.log=n.log.slice(0,60);commit(n);
  if(lines.length)toast(`An admin granted ${n.name} ${lines.join('; ')}.`);
}
NORM_HOOKS.push((n,d)=>{if(Array.isArray(d.frgd)){const L=d.frgd.filter(x=>typeof x==='string'&&x&&x.length<=40).slice(-FRG_KEEP);if(L.length)n.frgd=L;}});
Object.assign(ST_LOG,{frgift:['land','Was granted {a} by an admin']});
Object.assign(NOTIF_K,{frgift:'Forbidden Reach'});

/* ── the tools themselves: one form, in the portal (an admin, outside the Reach) and in the Reach (an admin's own test
   account). Its values are kept as they are typed, so a drawing of the page never loses them ── */
const FRT={open:'',busy:false,msg:'',err:false,ask:'',vals:{},pick:''};
const frtMay=()=>FR_IN?!!(S.frIn&&S.frAdmin&&!OBS&&!PV):!!S.isOwner;
function frtForm(t){
  const v=FRT.vals,dis=FRT.busy?' disabled':'',nm=esc(t.name||'this test nation');
  const mats=RES.map(r=>`<label class="frt-m"><span>${esc(resName(r))}</span><input class="input" type="number" inputmode="numeric" min="0" max="100000" step="1" id="frt-${r}" value="${esc(v['frt-'+r]||'')}" placeholder="0"></label>`).join('');
  const eras=RS_ERAS.slice(1).map((E,i)=>`<option value="${i+2}"${String(v['frt-era']||'2')===String(i+2)?' selected':''}>${i+2} · ${esc(E[0])} (tiers ${E[1]}–${E[2]})</option>`).join('');
  const reset=FRT.ask==='reset'?`<span class="frt-ask"><button type="button" class="btn small danger" data-act="frt-reset" data-id="${esc(t.uid)}"${dis}>Reset ${nm}</button> <button type="button" class="btn ghost small" data-act="frt-reset-no">Cancel</button></span>`
    :`<button type="button" class="btn ghost small" data-act="frt-reset-ask" data-id="${esc(t.uid)}"${dis}>Reset the test nation…</button>`;
  return `<div class="frt" data-frt="${esc(t.uid)}" data-no-tr>
    <div class="field"><label for="frt-why">Note (optional: kept in the audit log and shown in the tester’s record)</label><input class="input" id="frt-why" maxlength="300" value="${esc(v['frt-why']||'')}" placeholder="e.g. Ready for the tier III test"></div>
    <fieldset class="frt-set"><legend>Materials</legend><div class="frt-mats">${mats}</div>
      <div class="row"><button type="button" class="btn small" data-act="frt-mat" data-id="${esc(t.uid)}"${dis}>Grant materials</button><span class="hint">Up to 100,000 of each, as far as the stockpile’s storage allows.</span></div></fieldset>
    <fieldset class="frt-set"><legend>Gold</legend><div class="row"><input class="input" type="number" inputmode="numeric" min="1" max="1000" step="1" id="frt-gold" value="${esc(v['frt-gold']||'')}" placeholder="10" aria-label="Gold bars" style="width:7em">
      <button type="button" class="btn small" data-act="frt-gold" data-id="${esc(t.uid)}"${dis}>Grant gold bars</button></div></fieldset>
    <fieldset class="frt-set"><legend>Research era</legend><div class="row"><select class="input" id="frt-era" aria-label="Research era">${eras}</select>
      <button type="button" class="btn small" data-act="frt-era" data-id="${esc(t.uid)}"${dis}>Set the research era</button></div>
      <p class="hint">Every technology of the eras before it, and the institution’s level they allow. Research is never taken away: to go back, reset the nation. It waits until the nation has founded its National Laboratory.</p></fieldset>
    <fieldset class="frt-set"><legend>Reset</legend><div class="row">${reset}</div><p class="hint">Dissolves the test nation and founds it again at once from the same particulars, as Settings › Dissolve nation does in the Reach. An open game does it at once; a closed one when the tester next opens it.</p></fieldset>
    ${FRT.msg?`<p class="${FRT.err?'err':'hint'}" role="${FRT.err?'alert':'status'}" id="frt-msg">${esc(FRT.msg)}</p>`:''}
    <p class="hint">Each tool is written to the audit log. A grant reaches the game the next time it is open, and is applied once.</p></div>`;
}
document.addEventListener('input',e=>{const id=e.target&&e.target.id;if(id&&/^frt-/.test(id))FRT.vals[id]=e.target.value;});
document.addEventListener('change',e=>{const id=e.target&&e.target.id;if(id==='frt-era'||id==='frt-pick'){FRT.vals[id]=e.target.value;if(id==='frt-pick'){FRT.pick=e.target.value;FRT.msg='';FRT.ask='';render();}}});
async function frtSend(uid,d,what){
  if(FRT.busy||!frtMay())return;const why=String(FRT.vals['frt-why']||'').trim().slice(0,300);
  FRT.busy=true;FRT.msg='';FRT.err=false;render();
  try{const body={...d,uid,...(why?{why}:{})};
    const r=FR_IN?await window.claude.use('user').then(u=>{if(!u||typeof u.frTool!=='function')throw new Error('Reload the page first.');return u.frTool(body);}):await adminRequest({op:'frTool',...body});
    FRT.msg=`${what} for ${r&&r.name||'the test nation'}. ${d.kind==='reset'?'Their game resets it when it is next open.':'It reaches their game the next time it is open.'}`;FRT.ask='';
  }catch(e){FRT.msg='That did not work: '+((e&&(e.message||e.code))||'unknown error');FRT.err=true;}
  FRT.busy=false;render();
}
const frtInt=id=>{const v=String(FRT.vals[id]||'').trim();return /^\d+$/.test(v)?parseInt(v,10):0;};
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="frt-"]');if(!el||!frtMay())return;const a=el.dataset.act,uid=el.dataset.id||'';
  if(a==='frt-open'){FRT.open=FRT.open===uid?'':uid;FRT.msg='';FRT.ask='';render();return;}
  if(a==='frt-reset-ask'){FRT.ask='reset';FRT.msg='';render();return;}
  if(a==='frt-reset-no'){FRT.ask='';render();return;}
  if(!uid)return;
  if(a==='frt-mat'){const g={};for(const r of RES){const v=frtInt('frt-'+r);if(v)g[r]=v;}
    if(!Object.keys(g).length){FRT.msg='Write an amount of at least one material.';FRT.err=true;render();return;}
    frtSend(uid,{kind:'mat',g},'Materials granted');return;}
  if(a==='frt-gold'){const k=frtInt('frt-gold');if(!k){FRT.msg='Write how many gold bars.';FRT.err=true;render();return;}frtSend(uid,{kind:'gold',n:k},`${k} gold ${k===1?'bar':'bars'} granted`);return;}
  if(a==='frt-era'){const e2=parseInt(FRT.vals['frt-era']||'2',10)||2;frtSend(uid,{kind:'era',e:e2},`Research era ${e2} (${RS_ERAS[e2-1][0]}) granted`);return;}
  if(a==='frt-reset'){frtSend(uid,{kind:'reset'},'A reset sent');return;}
});

/* the portal: under the testers' table, the tools of the tester whose row was opened */
function frtPortal(rows){
  if(FR_IN||!S.isOwner||!FRT.open)return '';
  const r=(rows||[]).find(x=>x.test&&x.test.uid===FRT.open);if(!r)return '';
  return `<section class="section frt-sec" aria-labelledby="frt-h"><h2 class="h2" id="frt-h">Tester tools: ${esc(r.test.name||'their test nation')}</h2>
    <p class="hint">The test nation of ${esc(r.name||'this tester')}${r.test.pop?`, ${esc(fmtPop(r.test.pop))} people`:''}. <button type="button" class="linkish small" data-act="frt-open" data-id="${esc(r.test.uid)}">Close</button></p>
    ${frtForm({uid:r.test.uid,name:r.test.name})}</section>`;
}
/* inside the Reach: a page of its own, for an admin's own test account, with any test nation of the region to choose */
/* a menu page (EXT_PAGES), which the menu shows only to an admin's own test account in the Reach (navGroups, 1230) */
EXT_PAGES.push('frtools');NAV_LABELS.frtools='Tester tools';
NAV_ICONS.frtools=NAV_SVG('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3.8 16.9a1.6 1.6 0 0 0 2.3 2.3l5.5-5.5a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.1-.4-.4-2.1Z"/><path d="M17.5 14.5v6M14.5 17.5h6"/>');
VIEWS_EXT.frtools=()=>{
  if(!FR_IN||!frtMay())return `<div class="empty"><p class="empty-h">Tester tools</p><p>These are for admins, inside the Forbidden Reach.</p></div>`;
  const mine=S.nation?[{uid:S.uid,name:S.nation.name+' (yours)'}]:[];
  const others=Object.keys(S.world||{}).filter(id=>id!==S.uid&&S.world[id]&&S.world[id].name).map(id=>({uid:id,name:String(S.world[id].name)})).sort((a,b)=>a.name.localeCompare(b.name));
  const all=mine.concat(others),pick=all.find(x=>x.uid===FRT.pick)||all[0];
  const sel=all.length>1?`<div class="field"><label for="frt-pick">Test nation</label><select class="input" id="frt-pick">${all.map(x=>`<option value="${esc(x.uid)}"${pick&&x.uid===pick.uid?' selected':''}>${esc(x.name)}</option>`).join('')}</select></div>`:'';
  return `<p class="eyebrow">Forbidden Reach</p><h1 class="display">Tester tools</h1>
    <p class="lede">Materials, gold, a research era or a clean start, for any test nation in the Reach. An admin’s tools, here and in the admin portal; nothing of it reaches the real world.</p>
    <section class="section">${sel}${pick?frtForm(pick):'<p class="hint">No test nation yet.</p>'}</section>`;
};
/* and the way to it: a button in the banner (frBar), for an admin's own test account */
function frtBarBtn(){return FR_IN&&frtMay()&&S.nation?`<button type="button" class="btn ghost small fr-tools-b" data-act="frt-go">Tester tools</button>`:'';}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="frt-go"]');if(!el||!FR_IN||!frtMay())return;FRT.msg='';FRT.ask='';go('frtools');});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.frTools=()=>({FRG,FRT,FRG_APPLY,frgDue,frgApply,frgCarry,frtMay});}catch(e){}

/*@lazy staff*/
/* ───────── the World Assembly Council, in the portal (functions/council.js, councilAdmin) ─────────
   The edict ideas the Council passed wait here for the Edictum team: accept one (the team will write it), decline it with
   a word back, or mark it built once it is in the game; the Council page and the proposer's bell say which. Staff also
   read the ballots of the vote now open (secret from the seats until the close) and the seats as last counted. A
   moderator clears words (a statement, the chair's address, a matter, a reply, a motion); an admin voids a ballot. */
const WCA={d:null,busy:false,err:'',at:0,acting:'',note:{}};
/* an ambassador reads the Council (18 Dec 2026); clearing words is a moderator's, deciding an idea an admin's */
const wcaRead=()=>portalRole()==='amb';
function wcaWaiting(){try{return ((WCA.d&&WCA.d.motions)||[]).filter(m=>m.k==='edict'&&m.st==='passed'&&!m.cl&&(!m.ad||m.ad.st==='waiting')).length;}catch(e){return 0;}}
function wcaLoad(force){
  if(WCA.busy||!portalOk('admin-council'))return;
  if(!force&&WCA.d&&Date.now()-WCA.at<60000)return;
  WCA.busy=true;WCA.err='';
  adminRequest({op:'wacAdmin'}).then(d=>{WCA.d=d;WCA.at=Date.now();},e=>{WCA.err=e.message||'The Council could not be read.';})
    .then(()=>{WCA.busy=false;if(S.view==='admin-council')render();});
}
function wcaAct(data,ok){
  if(WCA.acting)return;WCA.acting=data.op+(data.id||data.reg||'');render();
  adminRequest(data).then(()=>{toast(ok);wcaLoad(true);},e=>{WCA.err=e.message||'That could not be saved.';}).then(()=>{WCA.acting='';render();});
}
/*@lazy-view*/
function adminCouncilView(){
  if(!WCA.d&&!WCA.busy&&!WCA.err)setTimeout(()=>wcaLoad(false),0);
  const d=WCA.d,adm=portalRole()==='admin',dis=WCA.acting?' disabled':'';
  const rn=r=>esc(wacRegName(r));
  let body='';
  if(d){
    const St=d.state||{},seats=St.seats||{},W=d.win||{},M=d.motions||[];
    const ideas=M.filter(m=>m.k==='edict'&&m.st==='passed'),wait=ideas.filter(m=>!m.cl&&(!m.ad||m.ad.st==='waiting')),done=ideas.filter(m=>!wait.includes(m));
    const idea=(m,open)=>`<li class="${open?'':'done'}"><p class="adm-tri-h"><span class="chip">${esc(WAC_CAT[m.cat]||'Edict')}</span> <b>${esc(m.ti)}</b> <span class="adm-tri-age">passed ${esc(rel(m.f||m.t))}</span></p>
      <p class="adm-quote">${esc(m.x).replace(/\n/g,'<br>')}</p>${(m.o||[]).length?`<ol class="wac-opts">${m.o.map(o=>`<li>${esc(o.t)}${o.fx?`<span class="hint"> Should do: ${esc(o.fx)}</span>`:''}</li>`).join('')}</ol>`:''}
      <p class="hint">Tabled by ${esc(m.bn)} of ${rn(m.reg)} · ${wacTallyOf(m.v).y} for, ${wacTallyOf(m.v).n} against${m.ad&&m.ad.st!=='waiting'?` · <b>${esc(WAC_IDEA_ST[m.ad.st]||m.ad.st)}</b>${m.ad.note?': '+esc(m.ad.note):''}`:''}</p>
      ${adm?`<div class="adm-why"><input class="input" data-wca-note="${esc(m.id)}" value="${esc(WCA.note[m.id]!=null?WCA.note[m.id]:(m.ad&&m.ad.note)||'')}" placeholder="A word back to the Council (they read it on the Council page)" maxlength="300"></div>
      <div class="row"><button class="btn small" data-act="wca-idea" data-id="${esc(m.id)}" data-v="accepted"${dis}>Accept: we will write it</button><button class="btn small" data-act="wca-idea" data-id="${esc(m.id)}" data-v="built"${dis}>It is in the game</button><button class="btn ghost small" data-act="wca-idea" data-id="${esc(m.id)}" data-v="declined"${dis}>Decline</button></div>`:''}</li>`;
    const B=d.ballots||{},stm=d.statements||{};
    const ballots=Object.keys(B).length?`<table class="wac-roll"><thead><tr><th scope="col">Seat</th><th scope="col">Votes for</th><th scope="col">Cast by</th><th scope="col"></th></tr></thead><tbody>${Object.entries(B).sort((a,b)=>wacRegName(a[0]).localeCompare(wacRegName(b[0]))).map(([r,x])=>`<tr><td>${rn(r)}</td><td>${rn(x.v)}</td><td>${esc(x.nm||'')} · ${esc(rel(x.t))}</td><td>${adm&&W.on?`<button class="btn ghost small" data-act="wca-void" data-v="${esc(r)}"${dis}>Void</button>`:''}</td></tr>`).join('')}</tbody></table>`:'<p class="hint">No ballot has been cast in this vote.</p>';
    const stms=Object.entries(stm).filter(([,x])=>x&&x.x).map(([r,x])=>`<li><b>${rn(r)}</b>: “${esc(x.x)}” <span class="hint">${esc(x.nm||'')}</span> ${wcaRead()?'':`<button class="btn ghost small" data-act="wca-mod" data-v="statement" data-reg="${esc(r)}" data-m="${esc(W.m)}"${dis}>Clear</button>`}</li>`).join('');
    const seatRows=Object.entries(seats).sort((a,b)=>wacRegName(a[0]).localeCompare(wacRegName(b[0]))).map(([r,x])=>`<li><span class="wac-dot" style="--rc:${wacCol(r)}" aria-hidden="true"></span> <b>${rn(r)}</b>: ${esc(x.nm)} <span class="hint">since ${esc(fmtDate(x.t))}${St.ch&&St.ch.reg===r?' · Chair':''}</span> <button class="linkish" data-act="admin-inspect" data-id="${esc(x.id)}">Inspect</button></li>`).join('');
    const mo=M.filter(m=>!m.cl).slice(0,30).map(m=>`<li><p class="adm-tri-h"><span class="chip">${m.k==='edict'?'Edict idea':'Resolution'}</span> <b>${esc(m.ti)}</b> <span class="adm-tri-age">${esc(m.st)} · ${esc(rel(m.t))}</span></p><p class="hint">${esc(m.bn)} of ${rn(m.reg)}</p><p class="adm-quote">${esc(String(m.x||'').slice(0,400))}</p>${wcaRead()?'':`<button class="btn ghost small" data-act="wca-mod" data-v="motion" data-id="${esc(m.id)}"${dis}>Clear its words</button>`}</li>`).join('');
    const ag=(d.agenda||[]).slice(0,30).map(it=>`<li><p class="adm-tri-h"><b>${esc(it.ti)}</b> <span class="adm-tri-age">${esc(rel(it.la))}</span></p><p class="hint">${esc(it.an||'')} of ${rn(it.ar)}${it.cl?' · closed':''}</p>${it.mo?'<p class="hint">Removed.</p>':`<p class="adm-quote">${esc(String(it.x||'').slice(0,400))}</p>${wcaRead()?'':`<button class="btn ghost small" data-act="wca-mod" data-v="post" data-id="${esc(it.id)}"${dis}>Remove the matter</button>`}`}
      ${(it.r||[]).filter(r=>!r.cl).length?`<ul class="wac-rs">${it.r.filter(r=>!r.cl).map(r=>`<li class="wac-r"><b>${esc(r.an||'')}</b>: ${esc(String(r.x||'').slice(0,240))} ${wcaRead()?'':`<button class="btn ghost small" data-act="wca-mod" data-v="reply" data-id="${esc(it.id)}" data-k="${esc(r.k)}"${dis}>Remove</button>`}</li>`).join('')}</ul>`:''}</li>`).join('');
    body=`<h2 class="h2">Edict ideas waiting${wait.length?` <span class="chip">${wait.length}</span>`:''}</h2>${wait.length?`<ul class="adm-tri">${wait.map(m=>idea(m,true)).join('')}</ul>`:'<p class="hint" data-none="tray">No edict idea is waiting.</p>'}
      ${done.length?`<details class="wac-more"><summary>Decided ideas (${done.length})</summary><ul class="adm-tri">${done.map(m=>idea(m,false)).join('')}</ul></details>`:''}
      <h2 class="h2">The vote for the chair, ${esc(wacMonthName(W.m||WAC_FIRST))}</h2><p class="hint">${W.on?`Open until ${esc(wacUTC(W.close))}. Seats see only how many have voted; you see every ballot.`:`Opens ${esc(wacUTC(W.open))}.`}</p>${ballots}
      ${stms?`<h3 class="help-h3">Statements on the ballot</h3><ul class="adm-tri">${stms}</ul>`:''}
      <h2 class="h2">Seats and chair</h2><p class="hint">A region’s seat is noted whenever its own players load their Assembly; the record last changed ${St.at?esc(rel(St.at)):'(never)'}. ${St.ch?`Chair: ${esc(St.ch.nm)} of ${rn(St.ch.reg)}.`:'The chair is empty.'}</p>${seatRows?`<ul class="wac-sh">${seatRows}</ul>`:'<p class="hint">No seats yet.</p>'}
      ${St.msg&&St.msg.x?`<p>The chair’s address: “${esc(St.msg.x)}” ${wcaRead()?'':`<button class="btn ghost small" data-act="wca-mod" data-v="address"${dis}>Take it down</button>`}</p>`:''}
      <h2 class="h2">Motions</h2>${mo?`<ul class="adm-tri">${mo}</ul>`:'<p class="hint">No motions yet.</p>'}
      <h2 class="h2">The agenda</h2>${ag?`<ul class="adm-tri">${ag}</ul>`:'<p class="hint">Nothing on the agenda.</p>'}`;
  }
  return admShell('admin-council',`<p class="eyebrow">${portalRole()==='admin'?'Admin portal':portalRole()==='amb'?'Ambassador':'Moderator'}</p><h1 class="display">World Assembly Council</h1>
    <p class="lede">Every region’s Delegate holds a seat. The edict ideas the Council passes wait here for the team; the vote for the chair runs the last ${WAC_VOTE_DAYS} days of each month and closes at 00:00 UTC on the 1st, when the new chair takes office.</p>
    ${WCA.err?`<p class="err" role="alert">${esc(WCA.err)}</p>`:''}${!d?(WCA.busy?admSkel(6):''):body}`);
}
ADM_VIEWS.push('admin-council');MOD_VIEWS.push('admin-council');try{ADM_ICONS['admin-council']=NAV_ICONS.council;}catch(e){}
shell=(f=>function(){if(S.view==='admin-council'&&portalOk('admin-council'))return adminCouncilView();return f.apply(this,arguments);})(shell);
document.addEventListener('input',e=>{const id=e.target&&e.target.dataset&&e.target.dataset.wcaNote;if(id&&S.isOwner)WCA.note[id]=e.target.value;});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="wca-"]');if(!el||!(S.isOwner||S.isMod))return;const a=el.dataset.act,v=el.dataset.v,id=el.dataset.id;
  if(a==='wca-idea'&&S.isOwner){wcaAct({op:'wacIdea',id,st:v,note:String(WCA.note[id]||'').trim().slice(0,300)},v==='declined'?'Declined.':v==='built'?'Marked as in the game.':'Accepted.');delete WCA.note[id];return;}
  if(a==='wca-void'&&S.isOwner){if(!confirm(`Void ${wacRegName(v)}’s ballot? The seat may vote again.`))return;wcaAct({op:'wacVoid',reg:v},'The ballot is void.');return;}
  if(a==='wca-mod'&&!wcaRead()){if(!confirm('Clear these words? This cannot be undone.'))return;wcaAct({op:'wacMod',what:v,id,reg:el.dataset.reg,m:el.dataset.m,k:el.dataset.k},'Cleared.');return;}
});

/*@lazy-end*/
/* ───────── the World map page, redesigned (27 November 2026) ─────────
   The map leads: one slim header (the title, the Cartographer's other pages as a second row of tabs beside it, a Go to
   search and the help), then the map as tall as the window allows beside a docked panel, with nothing in between: the
   land office's offer is a chip on the map, the tools are one mode bar on the map (Explore, Claim, Plan, Transport,
   Landings, War; keys 1-6, Esc back to Explore) with a hint along its foot, the layers and their key are a Layers
   popover (grouped, with presets) instead of a sheet under the map, and a minimap in a corner jumps between the
   homeland and the colonies. A mode turns on the layers it needs while it is open (mprForce) and leaves the player's
   own choices alone. The panel has three tabs: This hex (what was there before, led by every action possible on the
   chosen hex), My nation (territory, colonies, reach) and Activity (everything under way: landing parties, salvage
   ships, fleeting finds, expeditions, sieges and landings coming), under an alerts dock. A Reach layer rings the
   claim reach and shades the sea a nation's boats reach; the War view marks enemy coasts to land on and Shore Battery
   cover; a landing on its way to the player's coast is ringed on the map with its countdown, and the map goes there
   once. The mode, the tab and the view are remembered on the device. On a touch screen a long press inspects a hex
   without acting on it, and a tap just off a hex that can be acted on takes it. Only on the World map of a nation on
   the map, never while observing (OBS). ── */
const MPR={tab:null,view:null,mini:{k:'',img:null,w:0,h:0},seen:new Set(),lp:null,lpAt:0,sized:0};
const MPR_LS='statehood.mpr.';
function mprGet(k,def){try{const v=localStorage.getItem(MPR_LS+k);return v==null?def:JSON.parse(v);}catch(e){return def;}}
function mprSet(k,v){try{localStorage.setItem(MPR_LS+k,JSON.stringify(v));}catch(e){}}
function mprOn(){return !!(S.nation&&!OBS&&S.view==='map'&&cellOf(S.nation.loc)>=0);}
/* the mode: plan, transport and landings are the map's tools (S.mpMode); claim and war are views of the ordinary map
   (S.mprView), which keep its clicks */
const MPR_MODES=[['','Explore','1'],['claim','Claim','2'],['plan','Plan','3'],['transport','Transport','4'],['land','Landings','5'],['war','War','6']];
function mprMode(){return S.mpMode||(S.mprView==null?(S.mprView=mprGet('view','')||''):S.mprView)||'';}
function mprSetMode(m){
  if(!S.nation)return;const tools=['plan','transport','land'];
  if(tools.includes(m)){if(!pgAvailable(S.nation,'map')&&m!=='land')return;S.mpMode=m;S.mprView='';}
  else{S.mpMode='';S.mprView=m==='claim'||m==='war'?m:'';}
  S.mpMsg='';S.mapClaim=m==='claim'?S.mapClaim:null;S.mapTarget=null;S.trSel=null;S.mpFrom=null;S.mpTo=null;
  mprSet('view',S.mprView);mprSet('mode',S.mpMode||'');render();
}
const MPR_HINT={
  '':['Explore','Click a hex to see what you can do there. Keys 1 to 6 switch tools.'],
  claim:['Claim','Click a highlighted block next to your borders to spend land credits on it.'],
  plan:['Plan','Numbered pins are the best sites for a city. Click hexes to draft a plan; nothing is spent.'],
  transport:['Transport','Choose two of your cities to join them by road, railway or sea lane.'],
  land:['Landings','Green: free coast. Amber: abandoned. Red: an enemy coast in a war of conquest. Select your own land to inspect it.'],
  war:['War','Red: hexes you can attack or land on. Grey rings: Shore Batteries keep landings off.']
};
/* the layers a mode needs, on while it is open */
const MPR_FORCE={land:{colonies:true,'mp-reach':true,'mpr-rings':true},war:{war:true,'mpr-rings':true},transport:{'mp-networks':true},plan:{'mp-influence':true}};
function mprForce(k){if(!mprOn())return undefined;const F=MPR_FORCE[mprMode()];return F&&k in F?F[k]:undefined;}
mapOpt=(f=>function(k,def){const v=mprForce(k);return v!==undefined?v:f.apply(this,arguments);})(mapOpt);

/* ── the mode bar, on the map (the poster and full screen stay among the map's controls) ── */
/* each tool's icon: on a narrow map the bar shows the icons alone, the names as their tooltips (27 Nov 2026) */
const MPR_ICON={'':'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',claim:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  plan:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',transport:'<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
  land:'<circle cx="12" cy="5" r="2"/><path d="M12 7v14"/><path d="M5 13a7 7 0 0 0 14 0"/><path d="M8 10h8"/>',
  war:'<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/><path d="M14.5 6.5 18 3h3v3l-3.5 3.5"/><path d="m5 14 4 4"/><path d="m7 17-3 3"/><path d="m3 19 2 2"/>'};
function mprIcon(v,cls){return `<svg class="${cls||'mpr-i'}" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MPR_ICON[v]||''}</svg>`;}
const MPR_CHEV='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
/* the wars, and the sieges in them (the nation's own, and those on its capital): for the pill on the map, the War
   button, the panel's alert and the Activity tab's count */
function mprWar(now){
  now=now||Date.now();let en=[];try{en=enemies();}catch(e){}
  const sg=[];
  try{for(const d of WR.docs.values())if(d.st==='on'&&d.a===myId())sg.push({at:wrSiegeReady(d),nm:d.dn||nameOf(d.d)});}catch(e){}
  try{for(const x of wrSiegesOn(myId(),now))sg.push({at:wrSiegeReady(x),nm:nameOf(x.a),on:1});}catch(e){}
  sg.sort((a,b)=>a.at-b.at);
  return {en,sg,on:en.length>0,now};
}
function mprWarWords(W){const nm=W.en.map(x=>x.n.name);return nm.length<=2?nm.join(' and '):`${nm[0]} and ${nm.length-1} others`;}
function mprSiegeWords(W){const x=W.sg[0];if(!x)return '';return (W.sg.length>1?W.sg.length+' sieges':'siege')+': '+(x.at<=W.now?'assault now':'assault in '+fmtDur(x.at-W.now));}
function mprWarPill(W){
  if(!W.on)return '';const sw=mprSiegeWords(W),hot=W.sg.some(x=>x.at<=W.now);
  return `<button type="button" class="mpr-war${hot?' hot':''}" data-act="mpr-view" data-v="war" title="Open the War view (key 6)">${mprIcon('war','mpr-war-i')}<span>At war with ${esc(mprWarWords(W))}${sw?`<span class="mpr-war-s"> · ${esc(sw)}</span>`:''}</span></button>`;
}
const MPR_FOLD=['land','transport','plan','claim'];
/* the tool bar fitted to its room (28 Nov 2026): one tool more under More while the bar's tools run past its end (a
   phone with a war on had More hanging out of the bar), measured after each drawing, afresh at a new width and once the
   fonts are in. The bar is drawn again from mprModeBar, so the next page drawn comes out the same */
function mprFitBar(){
  if(!mprOn()||MPR.moreOpen)return;let bar=document.querySelector('.mpr-modes');if(!bar||!bar.clientWidth)return;
  const redo=()=>{bar.outerHTML=mprModeBar();bar=document.querySelector('.mpr-modes');};
  if(MPR.fitW!==window.innerWidth){MPR.fitW=window.innerWidth;if(MPR.fold){MPR.fold=0;redo();}}
  for(let i=0;i<MPR_FOLD.length&&bar&&bar.scrollWidth>bar.clientWidth+1;i++){MPR.fold=(MPR.fold||0)+1;redo();}
}
try{fontsIn(()=>{MPR.fitW=0;mprFitBar();});}catch(e){}
function mprModeBar(){
  const n=S.nation,tools=pgAvailable(n,'map'),cur=mprMode(),cr=landCredits(n),W=mprWar();
  let land=false;try{land=lndHarbours(n).length>0||lndCols(n).length>0||lndList(n).length>0;}catch(e){}
  const shows=([v])=>!((v==='plan'||v==='transport')&&!tools)&&!(v==='land'&&!land)&&!(v==='war'&&!W.on&&cur!=='war');
  const btn=([v,l,k])=>{
    const on=cur===v,act=v==='plan'||v==='transport'||v==='land'||v===''?'mp-mode':'mpr-view',wars=W.en.length,sgs=W.sg.length;
    const badge=v==='claim'&&cr>0?`<span class="mpr-n">${cr}</span>`:v==='war'&&wars?`<span class="mpr-n war">${wars}</span>`:'';
    const name=v==='claim'&&cr>0?`${l}, ${cr} land ${cr===1?'credit':'credits'}`:v==='war'&&wars?`War, ${wars} ${wars===1?'war':'wars'}${sgs?`, ${sgs} ${sgs===1?'siege':'sieges'}`:''}`:l;
    return `<button type="button" class="mpr-m${v==='war'?' war':''}${on?' on':''}" data-act="${act}" data-v="${v}" aria-pressed="${on}" aria-keyshortcuts="${k}" aria-label="${esc(name)}" title="${esc(name)} (key ${k})">${mprIcon(v)}<span class="mpr-l">${l}</span>${badge||`<kbd>${k}</kbd>`}</button>`;};
  /* while at war, War comes straight after Explore, in red, with the number of wars */
  const order=W.on?[MPR_MODES[0],MPR_MODES[5],...MPR_MODES.slice(1,5)]:MPR_MODES,shown=order.filter(shows);
  /* the tools the bar has no room for go under More (mprFitBar counts them, MPR.fold): Landings first, then Transport,
     Plan and Claim; Explore and War always stay on the bar */
  const under=new Set(MPR_FOLD.filter(v=>shown.some(m=>m[0]===v)).slice(0,MPR.fold||0));
  const more=shown.filter(m=>under.has(m[0])),mo=more.find(m=>m[0]===cur);
  const moreBox=more.length?`<details class="mpr-more" id="mpr-more"${MPR.moreOpen?' open':''}><summary class="mpr-m${mo?' on':''}" aria-label="More tools">${mo?mprIcon(mo[0])+`<span class="mpr-l">${mo[1]}</span>`:'<span>More</span>'}${MPR_CHEV}</summary><div class="mpr-more-p" role="group" aria-label="More tools">${more.map(btn).join('')}</div></details>`:'';
  /* the old toolbar's name only while the map's tools are open to the nation (a new nation has none yet) */
  return `<div class="${tools?'mp-map-toolbar ':''}mpr-modes${more.length?' has-more':''}" role="toolbar" aria-label="Map tools">${shown.filter(m=>!under.has(m[0])).map(btn).join('')}${moreBox}</div>`;
}
/* the tool's hint, at the top of the panel (27 Nov 2026): open the first time a tool is used on this device, folded to an
   (i) after that, and folded again once another tool is chosen */
function mprTip(){
  const m=mprMode(),h=MPR_HINT[m]||MPR_HINT[''];if(!MPR.tip)MPR.tip={};
  if(MPR.tipLast!==undefined&&MPR.tipLast!==m)MPR.tip[MPR.tipLast]=false;MPR.tipLast=m;
  if(MPR.tip[m]===undefined){let seen=mprGet('tips',[]);if(!Array.isArray(seen))seen=[];MPR.tip[m]=!seen.includes(m);if(MPR.tip[m])mprSet('tips',seen.concat(m).slice(-12));}
  return `<details class="mpr-tip" data-m="${m}"${MPR.tip[m]?' open':''}><summary><span class="mpr-tip-i" aria-hidden="true">i</span><b>${esc(h[0])}</b><span class="mpr-sr">: how it works</span></summary><p>${esc(h[1])}${m?' <kbd>Esc</kbd> goes back to Explore.':''}</p></details>`;
}

/* ── the page: slim header, the tools on the map, the layers as a popover, the land office as a chip ── */
worldMapView=(f=>function(){
  let h=f.apply(this,arguments);if(!mprOn())return h;
  /* the old header, tab row and toolbar out; the tools, the chip and the minimap onto the map */
  const head=h.match(/<header class="vh">[\s\S]*?<\/header>/);
  if(head)h=h.replace(head[0],'');
  try{const tb=mpMapToolbar();if(tb){h=h.split(tb).join('');h=h.split(tb.replace('mp-map-toolbar row','mp-map-toolbar mp-in-tabs')).join('');}}catch(e){}
  /* the tab row as the page has it (other sections add tabs to it), moved into the header */
  const tm=h.match(/<div class="stabs map-tabs"[\s\S]*?<\/div>/),tabs=tm?tm[0]:mapTabs('map');if(tm)h=h.replace(tm[0],'');
  let coach='';try{const c=lcCoachHTML();if(c&&h.includes(c)){h=h.replace(c,'');coach=c;}}catch(e){}
  const top=`<header class="vh mpr-head">${mprFill()?mpfMenuBtn():''}<h1>World map</h1>${tabs}</header>`;
  /* the war and the land office's offer as chips under the tools; the minimap; the button that brings the folded panel back */
  const over=`<div class="mpr-over">${mprModeBar()}<div class="mpr-chips">${mprWarPill(mprWar())}${coach}</div>${mprMiniBox()}${mprUnfold()}</div>`;
  /* what the map box puts above the map (the finish being tried on, with its buttons) goes above the layout, where the
     tools and the Layers button on the map cannot cover it */
  const MB='<div class="ml-map">',a=h.indexOf(MB),b=a<0?-1:h.indexOf('<div class="map-wrap map-main',a);let notes='';
  if(b>a&&h.slice(a+MB.length,b).trim()){notes=h.slice(a+MB.length,b);h=h.slice(0,a+MB.length)+h.slice(b);}
  h=h.replace(MB,MB+over);
  /* the Go to search and the fold button head the panel's column, outside the panel (which is drawn again often) */
  h=h.replace('<aside class="map-panel',mprSideTop()+'<aside class="map-panel');
  setTimeout(mprAfter,0);
  return top+h.replace('<div class="map-layout',notes+'<div class="mpr map-layout');
})(worldMapView);
/* the land office's chip stays where it is now, on the map, when the panel is drawn again */
updateMapPanel=(f=>function(){
  const r=f.apply(this,arguments);if(!mprOn())return r;
  const el=document.getElementById('lc-coach'),box=document.querySelector('.mpr-over .mpr-chips');
  if(!el&&box){let c='';try{c=lcCoachHTML();}catch(e){}if(c){const t=document.createElement('div');t.innerHTML=c;const s=t.firstElementChild;if(s)box.appendChild(s);}}
  return r;})(updateMapPanel);
/* the map as tall as the window. first: before a map that has just come in is drawn, so nothing needs drawing again */
function mprSize(first){
  if(!mprOn())return false;const L=document.querySelector('.mpr.map-layout');if(!L)return false;
  /* where the layout sits in the page as laid out, transforms left out: a page just opened slides in (the page column and
     its header moved by its entrance), and measured then, the map came out 18 px short, so the next page drawn found a
     new height and drew the map a second time */
  const M=L.querySelector('.ml-map')||L;let top=0;for(let e=M;e;e=e.offsetParent)top+=e.offsetTop;
  const narrow=mapxNarrow(),pn=document.getElementById('map-panel');
  /* on a phone the panel is a sheet over the foot of the screen: the map ends where its folded handle begins */
  const foot=narrow&&pn?(parseFloat(getComputedStyle(pn).bottom)||0)+58:16;
  /* measured from the top of the page, not of the screen, so scrolling never changes it (a map that grew and shrank
     as the page scrolled moved under every click) */
  const h=Math.max(narrow?300:460,Math.round(window.innerHeight-top-foot));
  /* on the root, not on the layout: a style on the layout made each render find it changed and draw the whole map
     afresh, canvas and all; the maps redraw when it changed */
  const R=document.documentElement,was=R.style.getPropertyValue('--mpr-h');if(was!==h+'px'){R.style.setProperty('--mpr-h',h+'px');MPR.sized=h;if(!first)redrawMaps();}
  return true;
}
/* the height used to be set after the first drawing only: the first map of a visit was drawn at the height of the style
   sheet, stretched to its own, and drawn whole a second time (30 December 2026) */
drawMap=(f=>function(cv,P){if(!P&&!cv._sz&&cv.dataset.map==='main')try{mprSize(true);}catch(e){}return f.apply(this,arguments);})(drawMap);
/* after drawing: the height again, as what stands above the map can have changed, the minimap, and the view remembered */
function mprAfter(){if(!mprSize())return;mprMiniDraw();mprFitBar();}
window.addEventListener('resize',()=>{MPR.sized=0;clearTimeout(MPR.rt);MPR.rt=setTimeout(mprAfter,120);});
/* the tools on the map cover its top edge (on a phone, its foot): the view may run that far past the edge of the world,
   so a hex in the top or bottom row can be brought out from under them and clicked */
function mprEdges(cv){
  const now=performance.now(),k=cv.clientWidth+'x'+cv.clientHeight,c=cv._mpe;if(c&&c.k===k&&now-c.t<500)return c.v;
  const v=mprEdges0(cv);cv._mpe={k,t:now,v};return v;
}
function mprEdges0(cv){
  const o=cv.closest('.ml-map'),box=o&&o.querySelector('.mpr-over');if(!box)return null;const r=cv.getBoundingClientRect();if(!r.height)return null;
  let t=0,b=0;for(const el of box.querySelectorAll('.mpr-modes,.mpr-chips>*')){const q=el.getBoundingClientRect();if(!q.height)continue;
    if(q.top-r.top<r.height/2)t=Math.max(t,q.bottom-r.top+8);else b=Math.max(b,r.bottom-q.top+8);}
  return {t:Math.min(t,r.height*.45),b:Math.min(b,r.height*.45)};
}
clampView=(f=>function(cv,v){
  const cy=v.cy;f.apply(this,arguments);
  if(!cv||cv.dataset.map!=='main'||!mprOn()||!Number.isFinite(cy)||cv.closest('.is-full'))return;
  const s=mapScale(cv,v),hh=cv.clientHeight/2/s;if(!s||MAP.H<=2*hh)return;const e=mprEdges(cv);if(!e)return;
  v.cy=clamp(cy,hh-e.t/s,MAP.H-hh+e.b/s);})(clampView);

/* ── keys: 1-6 for the modes, Esc back to Explore (never while typing) ── */
document.addEventListener('keydown',e=>{
  if(!mprOn()||e.altKey||e.ctrlKey||e.metaKey)return;const t=e.target,tag=t&&t.tagName;if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||(t&&t.isContentEditable))return;
  if(document.querySelector('[role="dialog"][aria-modal="true"]:not([hidden])'))return;
  if(e.key==='Escape'){if(mprMode()){e.preventDefault();mprSetMode('');}return;}
  const k=MPR_MODES.find(m=>m[2]===e.key);if(!k)return;
  const bar=document.querySelector('.mpr-modes [data-v="'+k[0]+'"]');if(!bar)return;e.preventDefault();mprSetMode(k[0]);
});
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-act^="mpr-"]');if(!b||!S.nation)return;const a=b.dataset.act;
  if(a==='mpr-view'){mprSetMode(b.dataset.v||'');return;}
  if(a==='mpr-tab'){S.mprTab=b.dataset.v;mprSet('tab',S.mprTab);updateMapPanel();return;}
  if(a==='mpr-goto'){mprGoTo(+b.dataset.c,b.dataset.sel||null);return;}
  if(a==='mpr-preset'){mprPreset(b.dataset.v);return;}
  if(a==='mpr-act'){mprAct(b.dataset.a,+b.dataset.c);return;}
  if(a==='mpr-rings'){setMapOpt('mpr-rings',!mapOpt('mpr-rings',false));return;}
  if(a==='mpr-fold'){const on=b.dataset.v==='1';mprFold(on);const f=document.querySelector(on?'.mpr-unf-b':'.mpr-fold-b');if(f)try{f.focus({preventScroll:true});}catch(err){}return;}
  if(a==='mpr-find'){mprFold(false);const i=document.getElementById('mpr-go');if(i)i.focus();return;}
});
/* the mode buttons that were the old toolbar's (data-act mp-mode) also set the view back, and are remembered */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.mpr-modes [data-act="mp-mode"]');if(!b)return;S.mprView='';mprSet('view','');setTimeout(()=>mprSet('mode',S.mpMode||''),0);},true);

/* ── the Layers popover: the sheet that was under the map, over it now, closed until asked for; its switches in groups,
   presets above them, and the key below. Remembered apart from that sheet (data-uxk), which is open under the map until the
   capital is placed: opened there, it is not to cover the map here ── */
MAP_CONTROLS.push(()=>mprOn()?`<label class="mig-tog mfx-tog" title="Rings round your capital, cities and colonies for how far they claim, and the sea your boats reach"><input type="checkbox" data-mpr-opt="rings"${mapOpt('mpr-rings',false)?' checked':''}> Reach</label>`:'');
document.addEventListener('change',e=>{const el=e.target;if(el&&el.dataset&&el.dataset.mprOpt==='rings')setMapOpt('mpr-rings',!!el.checked);});
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.id==='ml-sheet'&&d.classList.contains('mpr-layers')&&mprOn())MPR.layOpen=d.open;},true);
/* a page's "Show on the map" (the Diplomacy lens) opens the Layers with the lens's key */
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;if(t.closest('[data-act="dp-lens"]'))MPR.layOpen=true;
  /* the Layers button's own click, at once: the toggle event comes a moment later, and a render in between closed it */
  const su=t.closest('#ml-sheet>summary');if(su&&mprOn())MPR.layOpen=!su.parentNode.open;
  /* More: its own button opens and closes it; a tool chosen in it, or a click anywhere else, closes it */
  const ms=t.closest('#mpr-more>summary');if(ms){MPR.moreOpen=!ms.parentNode.open;}else if(MPR.moreOpen){MPR.moreOpen=false;const d=document.getElementById('mpr-more');if(d&&!t.closest('.mpr-more-p'))d.open=false;}
  const ts=t.closest('.mpr-tip>summary');if(ts&&MPR.tip)MPR.tip[ts.parentNode.dataset.m||'']=!ts.parentNode.open;},true);
/* the open tool's own button keeps it open (Explore or Esc closes it): a bar of modes, not of switches. A tool that came
   back open after a reload was closed again by the click meant to open it */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.mpr-modes [data-act="mp-mode"]');if(!b||!mprOn())return;
  if(b.dataset.v&&S.mpMode===b.dataset.v){e.preventDefault();e.stopPropagation();}},true);
const MPR_GROUPS=[['lens','Borders and lens',/data-lens|data-mp-opt="(borders|landsale|tz)"|mp-al|data-al/],['move','Movement',/data-bind="migmap"|data-trmap|data-mp-opt="(networks|netview|air)"|data-lndmap/],
  ['war','Military',/data-wr3map|data-mp-opt="reach"|data-mpr-opt/],['eco','Economy',/data-mp-opt="(landscape|influence)"/],['world','World',/./]];
function mprGroupToggles(html){
  let h=String(html||'').replace('<div class="nws-ctl">','').replace('</select></label></div>','</select></label>');
  const labels=h.match(/<label[\s\S]*?<\/label>/g)||[],rest=labels.reduce((a,l)=>a.replace(l,''),h).trim();
  const out=Object.fromEntries(MPR_GROUPS.map(g=>[g[0],[]]));
  for(const l of labels){const g=MPR_GROUPS.find(g=>g[2].test(l));out[g[0]].push(l);}
  /* what is left: the migration key goes with the migration routes, the weather's words with the weather */
  if(rest){const mk=rest.match(/<div id="mig-key"[\s\S]*?<\/div>/),r2=mk?rest.replace(mk[0],'').trim():rest;if(mk)out.move.push(mk[0]);if(r2)out.world.push(r2);}
  return MPR_GROUPS.filter(g=>out[g[0]].length).map(g=>`<div class="mpr-lg"><p class="mpr-lg-h">${g[1]}</p>${out[g[0]].join('')}</div>`).join('');
}
const MPR_PRESETS={
  clean:{nws:false,wx:false,night:false,trade:false,finds:false,landscape:false,networks:false,air:false,influence:false,reach:false,war:false,colonies:false,mig:false,rings:false},
  economy:{nws:false,wx:false,night:false,trade:true,finds:false,landscape:true,networks:true,air:true,influence:true,reach:false,war:false,colonies:true,mig:false,rings:false},
  war:{nws:true,wx:true,night:false,trade:false,finds:false,landscape:false,networks:false,influence:false,reach:true,war:true,colonies:true,mig:false,rings:true},
  explorer:{nws:true,wx:true,night:true,trade:false,finds:true,landscape:false,networks:false,influence:false,reach:true,war:false,colonies:true,mig:true,rings:false}
};
function mprKeyOf(inp){const d=inp.dataset;if(d.nws)return 'nws';if(d.wx!=null)return 'wx';if(d.mfx==='night')return 'night';if(d.trmap!=null)return 'trade';if(d.flmap!=null)return 'finds';if(d.wr3map!=null)return 'war';if(d.lndmap!=null)return 'colonies';if(d.bind==='migmap')return 'mig';if(d.mprOpt)return d.mprOpt;if(d.mpOpt)return d.mpOpt;return '';}
function mprPreset(v){
  const P=MPR_PRESETS[v],box=document.getElementById('ml-sheet');if(!P||!box)return;MPR.layOpen=true;mprSet('preset',v);
  for(const inp of [...box.querySelectorAll('input[type="checkbox"]')]){const k=mprKeyOf(inp);if(!(k in P)||inp.checked===P[k])continue;inp.checked=P[k];inp.dispatchEvent(new Event('change',{bubbles:true}));}
  try{redrawMaps();}catch(e){}
}
mapLegend=(f=>function(pre){
  let h=f.apply(this,arguments);if(!mprOn())return h;
  h=h.replace(/<details class="ml-sheet" id="ml-sheet"( open)?>/,`<details class="ml-sheet mpr-layers" id="ml-sheet" data-uxk="mpr-layers"${MPR.layOpen?' open':''}>`);
  h=h.replace(/<summary><span class="ml-sh-t">Map layers<\/span><span class="hint">What the map shows, and its key<\/span><\/summary>/,'<summary><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/></svg><span class="ml-sh-t">Layers</span></summary>');
  const a=h.indexOf('<div class="map-legend ml-togs">'),b=a<0?-1:h.indexOf('<details class="ml-key"',a);
  if(a>=0&&b>a){const inner=h.slice(a+'<div class="map-legend ml-togs">'.length,h.lastIndexOf('</div></div>',b));
    const F=MPR_FORCE[mprMode()],note=F?`<p class="hint mpr-lnote">${esc((MPR_HINT[mprMode()]||[''])[0])} shows ${list(Object.keys(F).map(k=>({colonies:'colonies','mp-reach':'harbour reach','mpr-rings':'reach rings',war:'the war','mp-networks':'transport networks','mp-influence':'city production areas'})[k]||k))} while it is open.</p>`:'';
    const pre2=`<div class="mpr-presets" role="group" aria-label="Presets">${[['clean','Clean'],['economy','Economy'],['war','War'],['explorer','Explorer']].map(([k,l])=>`<button type="button" class="mpr-pre${mprGet('preset','')===k?' on':''}" data-act="mpr-preset" data-v="${k}">${l}</button>`).join('')}</div>${note}`;
    h=h.slice(0,a)+pre2+'<div class="map-legend ml-togs mpr-groups">'+mprGroupToggles(inner)+'</div></div>'+h.slice(b);}
  return h;
})(mapLegend);

/* ── the panel: an alerts dock, then three tabs ── */
/* the landing alert moves from the top of the panel into the dock */
/* found by reference, not by searching its code for lndThreatCard: the live build renames functions, so that search
   found nothing there and the alert showed twice, in the dock and under This hex (test/hook-lookups.test.mjs) */
{const i=MAP_PANEL_TOP.indexOf(lndThreatTop);if(i>=0){const f=MAP_PANEL_TOP[i];MAP_PANEL_TOP[i]=ctx=>mprOn()?'':f(ctx);}}
function mprTab(){if(S.mprTab==null)S.mprTab=mprGet('tab','hex');return ['hex','nation','activity'].includes(S.mprTab)?S.mprTab:'hex';}
function mprDock(){
  const now=Date.now(),out=[];
  try{for(const t of lndThreats(now))out.push(lndThreatCard(t,now));}catch(e){}
  try{const W=mprWar(now);if(W.on)out.push(`<div class="mpr-alert mpr-war-a"><p class="eyebrow">At war</p><p>With ${esc(mprWarWords(W))}.${W.sg.length?' '+esc(cap1(mprSiegeWords(W)))+'.':''}</p>${mprMode()==='war'?'':'<div class="row"><button type="button" class="btn small" data-act="mpr-view" data-v="war">Open the War view</button></div>'}</div>`);}catch(e){}
  try{for(const s of wrSiegesOn(myId(),now)){const at=wrSiegeReady(s);out.push(`<div class="mpr-alert"><p class="eyebrow">Your capital is under siege</p><p>${esc(nameOf(s.a))} has surrounded ${esc(S.nation.capital||'your capital')}: the final assault can come ${at>now?'in '+esc(fmtDur(at-now)):'now'}.</p><div class="row"><button type="button" class="btn small" data-act="wr-open" data-id="${esc(s.a)}">Show the siege</button></div></div>`);}}catch(e){}
  return out.length?`<div class="mpr-dock">${out.join('')}</div>`:'';
}
/* every action possible on the chosen hex, as one row of buttons */
function mprCell(){return S.mapCell!=null?S.mapCell:S.mapTarget!=null?S.mapTarget:S.mapClaim?S.mapClaim.c:S.mapInspect!=null?S.mapInspect:S.lndSel!=null?S.lndSel:null;}
function mprActions(){
  const c=mprCell();if(c==null||c<0||!S.nation)return '';const T=territory(),mi=T.byId[myId()];if(mi===undefined)return '';
  const o=T.owner[c],acts=[];
  try{if(o===-1&&!S.mapClaim&&landCredits(S.nation)>0&&claimCells(T).set.has(c))acts.push(['claim','Claim it']);}catch(e){}
  try{if(S.mpMode!=='land'&&lndTargets(T).has(c)){const k=lndTargets(T).get(c).kind;acts.push(['land',k==='h'?'Send a hostile landing':'Send a landing party']);}}catch(e){}
  try{if(o>=0&&o!==mi&&S.mapTarget!==c&&frontier(T).has(c))acts.push(['attack','Attack']);}catch(e){}
  try{if(o===mi&&!cityProblem(c,T))acts.push(['city','Found a city here']);}catch(e){}
  try{if(o===mi&&enemies().length&&!T.isCap[c]&&!(wrForts(S.nation,Date.now())||{})[c])acts.push(['fort','Fortify']);}catch(e){}
  try{const th=lndThreats(Date.now()).find(t=>t.v.cl.includes(c));if(th&&lndBdfLv(S.nation,th.v.id)<LND_RULES.bdf.length)acts.push(['dig','Dig in on this beach']);}catch(e){}
  if(!acts.length)return '';
  return `<div class="mpr-acts"><p class="mpr-lbl">What you can do here</p><div class="mpr-act-row">${acts.map(([a,l])=>`<button type="button" class="btn small${a==='claim'||a==='land'?'':' ghost'}" data-act="mpr-act" data-a="${a}" data-c="${c}">${esc(l)}</button>`).join('')}</div></div>`;
}
function mprAct(a,c){
  if(!S.nation||!(c>=0&&c<MAP.N))return;const T=territory();
  if(a==='claim'){S.mapClaim={b:BLOCKS.of[c],c};S.mapTarget=null;updateMapPanel();redrawMaps();return;}
  if(a==='land'){S.mpMode='land';S.mprView='';S.lndSel=c;S.lndNm='';S.lndMsg='';render();return;}
  if(a==='attack'){S.mapTarget=c;const o=T.owner[c];S.mapSel=o>=0?T.list[o].id:null;updateMapPanel();redrawMaps();return;}
  if(a==='city'){S.citySite=c;try{S.cityName=cityNameIdea(c);}catch(e){}S.cityMsg='';go('cities');return;}
  if(a==='fort'){try{wrFortify(c);}catch(e){}return;}
  if(a==='dig'){const th=lndThreats(Date.now()).find(t=>t.v.cl.includes(c));if(th)lndDigIn(th.v.id,lndBdfLv(S.nation,th.v.id)+1);return;}
}
/* My nation: the land, the colonies and how far the nation reaches */
function mprNation(){
  const n=S.nation,T=territory(),mi=T.byId[myId()];if(mi===undefined)return '';
  let G=null,act=[],slots=1,H=[];try{G=lndGeo(T,mi);act=lndActive(G);slots=lndSlots(G);H=lndHarbours(n);}catch(e){}
  const cities=cityList(n).filter(c=>c&&c.c>=0).length,cr=landCredits(n),now=Date.now();
  const cols=G?G.cols.filter(K=>!K.lost):[];
  const colCard=K=>{const C=K.col;let up='';try{const o=lndUpkeepOf(K);up=Object.entries(o).filter(([,v])=>v>=0.05).map(([r,v])=>fmt1(v)+' '+r).join(', ');}catch(e){}
    const warn=C.sh&&!K.joined?`<p class="mpr-warn">Short of food or goods: ${now-C.sh<LND_RULES.short?'it starts to shrink in '+esc(fmtDur(C.sh+LND_RULES.short-now)):'it loses a hex a day'}.</p>`:'';
    const gw=C.ty==='g'&&C.gw>now&&!K.joined?` (troops arrive ${esc(fmtTime(C.gw)+dayTail(C.gw,now))})`:'';
    const rt=!K.joined&&!OBS?`<button type="button" class="linkish" data-act="lnd-rt" data-id="${esc(C.id)}">Change its type</button>${typeof cleBtn==='function'?cleBtn(K):''}`:'';
    return `<div class="mpr-col${warn?' short':''}"><div class="mpr-col-h"><b>${esc(C.nm||'A colony')}</b><button type="button" class="linkish" data-act="mpr-goto" data-c="${C.c}">Go there</button></div><p class="hint">${esc(LND_TY[C.ty]||'Colony')}${typeof lndDmMark==='function'?lndDmMark(K):''}${gw} · ${K.joined?(typeof lndJoinWord==='function'?lndJoinWord(K):'joined to the homeland'):K.cells.length+' '+(K.cells.length===1?'hex':'hexes')+(K.city?' · with '+esc(cityLabel(n,K.city)):'')} · ${C.d} hexes by sea</p>${up&&!K.joined?`<p class="hint">Keeps ${esc(up)} a day</p>`:''}${rt}${warn}</div>`;};
  const navy=(()=>{try{return lndNavy(n);}catch(e){return false;}})();
  return `<div class="mpr-stats"><div><span>Hexes</span><b>${T.count[mi]||0}</b></div><div><span>Land credits</span><b>${cr}</b></div><div><span>Cities</span><b>${cities}</b></div><div><span>Colonies</span><b>${act.length} of ${slots}</b></div></div>
    ${cols.length?`<p class="mpr-lbl">Colonies</p>${cols.map(colCard).join('')}`:H.length?`<p class="hint">No colonies yet. Landings (key 5) shows the coasts your boats reach.</p>`:''}
    <p class="mpr-lbl">How far you reach</p>
    <dl class="mpr-dl"><div><dt>Claims</dt><dd>${CAP_REACH} hexes from ${esc(n.capital||'your capital')}, and round every city</dd></div><div><dt>Harbour claims</dt><dd>${H.length?mpHarbourReach(n)+' hexes of water'+(navy?'':', '+MP_NAVY_REACH+' with a navy'):'Build a Harbour on the coast'}</dd></div>${H.length?`<div><dt>Landing parties</dt><dd>${Math.max(...H.map(h=>h.reach))} hexes of sea</dd></div><div><dt>Hostile landings</dt><dd>${LND_RULES.hReach} hexes, in a war of conquest</dd></div>`:''}</dl>
    <button type="button" class="btn ghost small" data-act="mpr-rings" aria-pressed="${!!mapOpt('mpr-rings',false)}">${mapOpt('mpr-rings',false)?'Hide':'Show'} the reach on the map</button>`;
}
/* Activity: everything under way, the soonest first */
function mprActivity(){
  const n=S.nation,now=Date.now(),rows=[];
  const add=(t,label,a,s,c,tone)=>{if(!(a>now))return;rows.push({t:a,label,left:a-now,frac:s&&a>s?clamp((now-s)/(a-s),0,1):null,c,tone});};
  try{for(const {x,v} of lndThreats(now))add(v.a,`${x.n.name}'s landing on your coast`,v.a,v.s,v.c,'down');}catch(e){}
  try{for(const v of lndAtSea(n)){if(v.k==='h'){if(v.a>now)add(v.a,`Your landing on ${v.wn||'the enemy'}`,v.a,v.s,v.c,'down');else add(v.a+LND_RULES.hWin,`Ashore on ${v.wn||'the enemy'}'s coast: attack until`,v.a+LND_RULES.hWin,v.a,v.c,'down');}else add(v.a,`Landing party to ${v.nm||landName(v.c)}`,v.a,v.s,v.c,'');}}catch(e){}
  try{for(const e of dsVoyages(n)){let c=null;try{const s=flByKey(e.k);c=s&&s.c>=0?s.c:null;}catch(x){}add(e.a,'Salvage ship at sea',e.a,e.s,c,'sea');}}catch(e){}
  try{for(const e of flParties(n)){let c=null;try{const s=flByKey(e.k);c=s&&s.c>=0?s.c:null;}catch(x){}add(e.a,'A party to a fleeting find',e.a,e.s,c,'find');}}catch(e){}
  try{for(const k of ['exp','exp2','exp3']){const e=n[k];if(e&&e.t1>now)add(e.t1,'Expedition',e.t1,e.t0||e.s||e.t||null,null,'find');}}catch(e){}
  try{for(const d of WR.docs.values()){if(d.st!=='on'||d.a!==myId())continue;const at=wrSiegeReady(d);add(at>now?at:now+1,`Your siege of ${d.dn||nameOf(d.d)}: final assault from`,at,d.t,d.c,'down');}}catch(e){}
  rows.sort((a,b)=>a.t-b.t);
  if(!rows.length)return `<p class="hint">Nothing under way. Landing parties, salvage ships, expeditions and sieges show here while they last.</p>`;
  return `<ul class="mpr-acts-list">${rows.map(r=>`<li class="mpr-row${r.tone?' t-'+r.tone:''}"><div class="mpr-row-h"><span>${esc(r.label)}</span><span class="num">${esc(fmtDur(r.left))}</span></div>${r.frac!=null?`<div class="mpr-bar" aria-hidden="true"><i style="width:${Math.round(r.frac*100)}%"></i></div>`:''}${r.c!=null?`<button type="button" class="linkish small" data-act="mpr-goto" data-c="${r.c}">Show on the map</button>`:''}</li>`).join('')}</ul>`;
}
mapPanel=(f=>function(){
  const h=f.apply(this,arguments);if(!mprOn())return h;
  let grab='',body=h;const gm=h.match(/^<button type="button" class="mp-grab"[\s\S]*?<\/button>/);if(gm){grab=gm[0];body=h.slice(gm[0].length);}
  const tab=mprTab(),nAct=(()=>{try{return mprActivityCount();}catch(e){return 0;}})(),nWar=(()=>{try{return mprWarCount();}catch(e){return 0;}})();
  const tabs=`<div class="mpr-tabs" role="tablist" aria-label="Details">${[['hex','This hex'],['nation','My nation'],['activity','Activity']].map(([k,l])=>`<button type="button" role="tab" class="mpr-tab${k===tab?' on':''}" aria-selected="${k===tab}" data-act="mpr-tab" data-v="${k}">${l}${k==='activity'&&nAct?` <span class="mpr-n${nWar?' war':''}"${nWar?` title="${nWar} to do with the war"`:''}>${nAct}</span>`:''}</button>`).join('')}</div>`;
  const content=tab==='nation'?mprNation():tab==='activity'?mprActivity():mprActions()+body;
  return grab+mprDock()+mprTip()+tabs+`<div class="mpr-tabp" role="tabpanel">${content}</div>`;
})(mapPanel);
function mprActivityCount(){const n=S.nation,now=Date.now();let k=0;try{k+=lndThreats(now).length+lndAtSea(n).length+dsVoyages(n).filter(e=>e.a>now).length+flParties(n).filter(e=>e.a>now).length;for(const x of ['exp','exp2','exp3'])if(n[x]&&n[x].t1>now)k++;}catch(e){}
  try{for(const d of WR.docs.values())if(d.st==='on'&&d.a===myId())k++;}catch(e){}return k;}
/* what in Activity has to do with a war: landings coming, the nation's own hostile landings, its sieges and those on it */
function mprWarCount(){const n=S.nation,now=Date.now();let k=mprWar(now).sg.length;try{k+=lndThreats(now).length+lndAtSea(n).filter(v=>v.k==='h').length;}catch(e){}return k;}
/* a click on the map answers in This hex; a long press inspects (below) */
mapClick=(f=>function(cv,cell,ev){
  if(cv&&cv.dataset.map==='main'&&mprOn()){
    if(performance.now()-(MPR.lpAt||0)<700)return;
    S.mprTab='hex';if(mprFolded()&&cell>=0)mprFold(false);
    /* on a touch screen, a tap just off a hex that can be acted on takes that hex */
    try{if(ev&&ev.pointerType&&ev.pointerType!=='mouse'&&cell>=0)cell=mprNear(cell);}catch(e){}
  }
  return f.call(this,cv,cell,ev);
})(mapClick);
/* one tap asks about the same land, claims and cities several times, from the hex it takes to the panel it fills: they are
   worked out once (passRun). Not on the founding map, where the tap itself moves the draft's capital and so the land */
mapClick=(f=>function(cv){return PASS.m||!cv||cv.dataset.map!=='main'?f.apply(this,arguments):passRun(f,this,arguments);})(mapClick);
function mprActionable(T,c,mi){
  if(c<0)return false;const o=T.owner[c];
  if(o===-1&&landCredits(S.nation)>0&&claimCells(T).set.has(c))return true;
  if(o>=0&&o!==mi&&frontier(T).has(c))return true;
  if(S.mpMode==='land'&&lndTargets(T).has(c))return true;
  return false;
}
function mprNear(cell){
  const T=territory(),mi=T.byId[myId()];if(mi===undefined)return cell;
  if(T.owner[cell]===mi||mprActionable(T,cell,mi))return cell;
  const nb=[];for(let d=0;d<6;d++){const v=MAP.nbr[cell*6+d];if(v>=0&&mprActionable(T,v,mi))nb.push(v);}
  return nb.length===1?nb[0]:cell;
}
/* a long press on a touch screen: inspect the hex, act on nothing */
document.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'||!mprOn())return;const cv=e.target.closest&&e.target.closest('canvas.map-cv[data-map="main"]');if(!cv)return;
  clearTimeout(MPR.lp);const x0=e.clientX,y0=e.clientY;MPR.lpXY=[x0,y0];
  MPR.lp=setTimeout(()=>{try{const [sx,sy]=mapPos(cv,{clientX:x0,clientY:y0}),v=viewOf('main',cv),s=mapScale(cv,v),c=cellAt(v.cx+(sx-cv.clientWidth/2)/s,v.cy+(sy-cv.clientHeight/2)/s);
    if(!(c>=0))return;MPR.lpAt=performance.now();S.mapInspect=c;S.mapCell=null;S.mapClaim=null;S.mapTarget=null;S.mprTab='hex';updateMapPanel();redrawMaps();try{mapxSheet(true);}catch(err){}if(navigator.vibrate)try{navigator.vibrate(12);}catch(err){}}catch(err){}},480);
},true);
const mprLpOff=e=>{if(!MPR.lp)return;if(e.type==='pointermove'&&MPR.lpXY&&Math.hypot(e.clientX-MPR.lpXY[0],e.clientY-MPR.lpXY[1])<10)return;clearTimeout(MPR.lp);MPR.lp=null;};
for(const t of ['pointerup','pointercancel','pointermove'])document.addEventListener(t,mprLpOff,true);

/* ── on the map: the reach, the war's front, a landing coming, city sites while planning ── */
/* the sea a nation's boats reach, by band: harbour claims (16, 20 with a navy), landing parties, hostile landings */
let mprSeaMemo={k:'',v:null};
function mprSeaBands(n){
  let H=[];try{H=lndHarbours(n);}catch(e){}if(!H.length)return null;
  const claim=mpHarbourReach(n),hostile=LND_RULES.hReach,k=H.map(h=>h.c+':'+h.reach).join(',')+'|'+claim+'|'+REG.id;
  if(mprSeaMemo.k===k)return mprSeaMemo.v;
  const best=new Map();
  for(const h of H){const R=Math.max(h.reach,hostile),D=dsSeaDist(h.c,R);for(const s of D.cells||[]){const d=D[s];if(!(d>=1))continue;const b=d<=claim?0:d<=h.reach?1:d<=hostile?2:-1;if(b<0)continue;const o=best.get(s);if(o===undefined||b<o)best.set(s,b);}}
  const v=[[],[],[]];for(const [s,b] of best)v[b].push(s);mprSeaMemo={k,v};return v;
}
MAP_LAYERS.push({stage:'over',kinds:['main'],draw:M=>{
  if(!mprOn()||!M.T||!mapOpt('mpr-rings',false))return;const g=M.g,T=M.T,mi=T.byId[myId()];if(mi===undefined)return;const n=S.nation;
  const inView=c=>{const x=MAP.cx[c],y=MAP.cy[c];return x>=M.x0-HEX_W&&x<=M.x1+HEX_W&&y>=M.y0-HEX_W&&y<=M.y1+HEX_W;};
  const B=mprSeaBands(n);
  if(B){const war=mprMode()==='war';const fills=['rgba(94,201,168,0.20)','rgba(94,201,168,0.09)',war?'rgba(224,104,90,0.10)':null];
    B.forEach((cells,b)=>{if(!fills[b])return;g.fillStyle=fills[b];g.beginPath();for(const c of cells)if(inView(c))hexFill(g,c,HEX_R);g.fill();});}
  /* claim reach: round the capital, every city and every colony's landing */
  const ring=(c,r,col)=>{g.beginPath();g.arc(MAP.cx[c],MAP.cy[c],r*HEX_W,0,Math.PI*2);g.strokeStyle=col;g.stroke();};
  g.save();g.lineWidth=1.6/M.s;g.setLineDash([7/M.s,6/M.s]);
  ring(T.list[mi].cap,CAP_REACH,'rgba(232,228,216,0.55)');
  for(const c of cityList(n))if(c&&c.c>=0&&!(TERR_AT!=null&&(c.t||0)>TERR_AT))ring(c.c,cityReach(c),'rgba(94,201,168,0.6)');
  try{for(const C of lndCols(n))ring(C.c,lndReachOf(n),'rgba(226,165,74,0.75)');}catch(e){}
  g.restore();
}});
/* the War view: enemy coasts to land on, and the Shore Batteries that keep landings off */
MAP_LAYERS.push({stage:'over',kinds:['main'],draw:M=>{
  if(!mprOn()||mprMode()!=='war'||!M.T)return;const g=M.g,T=M.T,mi=T.byId[myId()];if(mi===undefined)return;
  try{const tg=lndTargets(T);g.save();g.lineWidth=2.2/M.s;g.strokeStyle='rgba(208,74,60,0.95)';g.fillStyle='rgba(208,74,60,0.22)';g.beginPath();
    for(const [c,t] of tg)if(t.kind==='h')hexPath(g,c,HEX_R*0.92);g.fill();g.stroke();g.restore();}catch(e){}
  try{g.save();g.setLineDash([5/M.s,5/M.s]);g.lineWidth=1.6/M.s;for(const ct of cityState(T).all){if(ct.hi===mi||!ct.active||!ct.done.includes('shorebat'))continue;
    g.beginPath();g.arc(MAP.cx[ct.c],MAP.cy[ct.c],LND_RULES.bat*HEX_W,0,Math.PI*2);g.fillStyle='rgba(200,210,207,0.10)';g.fill();g.strokeStyle='rgba(200,210,207,0.85)';g.stroke();}g.restore();}catch(e){}
}});
/* a landing on its way to the player's coast: rings and its countdown on the beach */
MAP_LAYERS.push({stage:'top',kinds:['main'],draw:M=>{
  if(!mprOn()||!M.T)return;let th=[];try{th=lndThreats(Date.now());}catch(e){return;}if(!th.length)return;const g=M.g,now=Date.now();
  for(const {x,v} of th){const [px,py]=M.scr(v.c);if(M.off(px,py))continue;const r=Math.max(16,M.s*HEX_R*2);
    g.save();g.strokeStyle='#e0685a';g.lineWidth=2.2;g.setLineDash([5,4]);g.beginPath();g.arc(px,py,r,0,Math.PI*2);g.stroke();g.setLineDash([]);g.globalAlpha=0.45;g.beginPath();g.arc(px,py,r*1.55,0,Math.PI*2);g.stroke();g.globalAlpha=1;
    const t1=`${x.n.name} lands`,t2=v.a>now?'in '+fmtDur(v.a-now):'now, for '+fmtDur(v.a+LND_RULES.hWin-now);g.font='600 11.5px '+MAP_FONT;const w=Math.max(g.measureText(t1).width,g.measureText(t2).width)+14;
    g.fillStyle='rgba(36,18,15,0.92)';g.fillRect(px-w/2,py+r*1.6,w,34);g.strokeStyle='#e0685a';g.lineWidth=1;g.strokeRect(px-w/2,py+r*1.6,w,34);
    g.fillStyle='#f7cfc8';g.textAlign='center';g.fillText(t1,px,py+r*1.6+14);g.fillStyle='#ffffff';g.fillText(t2,px,py+r*1.6+28);g.restore();}
}});
/* the city sites, numbered, also while planning (the ordinary map has them already) */
MAP_LAYERS.push({stage:'top',kinds:['main'],draw:M=>{if(!mprOn()||S.mpMode!=='plan'||!M.T)return;try{sitePinsDraw(M.g,M.T,M.scr,M.off,M.col,M.s);}catch(e){}}});
/* after every draw of the main map: the minimap's frame, and the view remembered */
MAP_LAYERS.push({stage:'top',kinds:['main'],draw:M=>{if(!mprOn())return;cancelAnimationFrame(MPR.raf);MPR.raf=requestAnimationFrame(()=>{mprMiniDraw();mprSaveView();});}});

/* ── the minimap: the region, the nation's land, its colonies and enemies, the part in view; a click goes there ── */
function mprMiniBox(){
  const n=S.nation,b=[[`Home`,-1]];try{for(const C of lndCols(n))b.push([C.nm||'Colony',C.c]);}catch(e){}
  return `<div class="mpr-mini"><canvas class="mpr-mini-cv" width="190" height="${Math.round(190*MAP.H/MAP.W)}" role="img" aria-label="The whole region: your land, your colonies and your enemies. Select to go there."></canvas><div class="mpr-mini-b">${b.slice(0,4).map(([l,c])=>`<button type="button" ${c<0?'data-act="map-home"':`data-act="mpr-goto" data-c="${c}"`}>${esc(String(l).slice(0,14))}</button>`).join('')}</div></div>`;
}
/* keep: the picture there is will do while the map moves, whatever the land did since; settled, it is made again */
function mprMiniBase(w,h,keep){
  const k=w+'x'+h+'|'+REG.id;if(keep&&MPR.mini.k===k&&MPR.mini.img)return MPR.mini.img;
  const T=territory(),mi=T.byId[myId()];
  if(MPR.mini.T===T&&MPR.mini.k===k&&MPR.mini.img)return MPR.mini.img;
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d'),img=g.createImageData(w,h),d=img.data;
  for(let i=0;i<w*h;i++){d[i*4]=18;d[i*4+1]=40;d[i*4+2]=56;d[i*4+3]=255;}
  const en=new Set();try{for(const x of enemies()){const j=T.byId[x.id];if(j!==undefined)en.add(j);}}catch(e){}
  for(let c=0;c<MAP.N;c++){const t=MAP.T[c];const o=T.owner[c];if(t<2&&o<0)continue;
    const px=Math.min(w-1,Math.floor(MAP.cx[c]/MAP.W*w)),py=Math.min(h-1,Math.floor(MAP.cy[c]/MAP.H*h)),p=(py*w+px)*4;
    let r=58,gg=74,b=51;if(o===mi){r=94;gg=201;b=168;}else if(en.has(o)){r=208;gg=87;b=74;}else if(o>=0){r=150;gg=132;b=96;}
    d[p]=r;d[p+1]=gg;d[p+2]=b;}
  g.putImageData(img,0,0);MPR.mini={k,T,img:cv,w,h};return cv;
}
function mprMiniDraw(){
  const mc=document.querySelector('.mpr-mini-cv'),cv=document.querySelector('canvas.map-cv[data-map="main"]');if(!mc||!cv||!cv.clientWidth)return;
  const g=mc.getContext('2d'),w=mc.width,h=mc.height;g.clearRect(0,0,w,h);try{g.drawImage(mprMiniBase(w,h,mapMoving(cv)),0,0);}catch(e){return;}
  try{const v=viewOf('main',cv),s=mapScale(cv,v),hw=cv.clientWidth/2/s,hh=cv.clientHeight/2/s,cx=((v.cx%MAP.W)+MAP.W)%MAP.W;
    g.strokeStyle='#f4efe2';g.lineWidth=1.5;g.strokeRect((cx-hw)/MAP.W*w,(v.cy-hh)/MAP.H*h,2*hw/MAP.W*w,2*hh/MAP.H*h);
    for(const C of lndCols(S.nation)){g.beginPath();g.arc(MAP.cx[C.c]/MAP.W*w,MAP.cy[C.c]/MAP.H*h,3,0,Math.PI*2);g.fillStyle='#e2a54a';g.fill();}}catch(e){}
}
document.addEventListener('click',e=>{
  const mc=e.target.closest&&e.target.closest('.mpr-mini-cv');if(!mc||!mprOn())return;const r=mc.getBoundingClientRect(),cv=document.querySelector('canvas.map-cv[data-map="main"]');if(!cv)return;
  const x=(e.clientX-r.left)/r.width*MAP.W,y=(e.clientY-r.top)/r.height*MAP.H;mapGlide(cv,{z:viewOf('main',cv).z,cx:x,cy:y},320);
});
function mprGoTo(c,sel){
  const cv=document.querySelector('canvas.map-cv[data-map="main"]');if(!cv||!(c>=0&&c<MAP.N))return;
  mapGlide(cv,{z:Math.max(viewOf('main',cv).z,NEAR_Z),cx:MAP.cx[c],cy:MAP.cy[c]},360);
  if(sel){S.mapSel=sel;S.mapCell=null;S.mapTarget=null;S.mapClaim=null;S.mprTab='hex';updateMapPanel();}
}

/* ── Go to: nations, your cities and colonies, named ranges, the region's wonders ── */
function mprPlaces(){
  const T=territory(),out=[],seen=new Set(),add=(l,c,sel)=>{const k=String(l).trim();if(!k||seen.has(k.toLowerCase())||!(c>=0))return;seen.add(k.toLowerCase());out.push({l:k,c,sel:sel||''});};
  for(const x of T.list){if(x.hid)continue;add(x.n.name,x.cap,x.me?'':x.id);}
  try{for(const c of cityList(S.nation))if(c&&c.c>=0)add(cityLabel(S.nation,c),c.c);}catch(e){}
  try{for(const C of lndCols(S.nation))add(C.nm||'Colony',C.c);}catch(e){}
  try{mrSync(T);const R=mrMap();for(const r of R.list){const nm=mrNameOf(r.id);if(nm)add(cap1(nm),r.cells[0]);}}catch(e){}
  try{if(typeof halOpen==='function'&&halOpen())add(halName(),halCell());}catch(e){}
  return out.slice(0,400);
}
function mprGoBox(){return `<form class="mpr-gobox" role="search" data-mpr-go="1"><label class="mpr-sr" for="mpr-go">Go to a place on the map</label><input id="mpr-go" class="input" type="search" list="mpr-go-list" placeholder="Go to a nation, city, colony, range…" autocomplete="off" enterkeyhint="go"><datalist id="mpr-go-list"></datalist></form>`;}
document.addEventListener('focusin',e=>{if(e.target&&e.target.id==='mpr-go'){const dl=document.getElementById('mpr-go-list');if(dl&&!dl.childElementCount)dl.innerHTML=mprPlaces().map(p=>`<option value="${esc(p.l)}"></option>`).join('');}});
function mprGoFind(q){q=String(q||'').trim().toLowerCase();if(!q)return null;const P=mprPlaces();return P.find(p=>p.l.toLowerCase()===q)||P.find(p=>p.l.toLowerCase().startsWith(q))||P.find(p=>p.l.toLowerCase().includes(q))||null;}
document.addEventListener('submit',e=>{const f=e.target;if(!f||!f.dataset||!f.dataset.mprGo)return;e.preventDefault();const inp=f.querySelector('input'),p=mprGoFind(inp&&inp.value);if(!p){toast('Nothing on this map goes by that name.');return;}mprGoTo(p.c,p.sel||null);if(inp)inp.blur();});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='mpr-go'){const p=mprGoFind(e.target.value);if(p&&mprPlaces().some(x=>x.l===e.target.value))mprGoTo(p.c,p.sel||null);}});
/* the Go to box answers / too */
document.addEventListener('keydown',e=>{if(e.key!=='/'||!mprOn()||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target,tag=t&&t.tagName;if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||(t&&t.isContentEditable))return;const i=document.getElementById('mpr-go');if(i){e.preventDefault();mprFold(false);i.focus();}});

/* ── remembered on this device: the view, the mode and the tab; a landing coming is shown once ── */
function mprSaveView(){const v=S.mapViews&&S.mapViews.main;if(!v||!Number.isFinite(v.z)||Date.now()-(MPR.vAt||0)<1000)return;MPR.vAt=Date.now();mprSet('mapview',{z:v.z,cx:v.cx,cy:v.cy,r:REG.id});}
worldMapView=(f=>function(){
  if(mprOn()&&!MPR.restored){MPR.restored=true;
    const v=mprGet('mapview',null);if(v&&v.r===REG.id&&[v.z,v.cx,v.cy].every(Number.isFinite)&&!(S.mapViews&&S.mapViews.main)){if(!S.mapViews)S.mapViews={};S.mapViews.main={z:clamp(v.z,1,MAX_Z),cx:v.cx,cy:v.cy};}
    /* a tool comes back open on a wide screen only: on a phone it would open the sheet over the map */
    const m=mprGet('mode','');if(!S.mpMode&&m&&!mapxNarrow()&&((m==='plan'||m==='transport')&&pgAvailable(S.nation,'map')||m==='land'))S.mpMode=m;}
  if(mprOn()){try{for(const {v} of lndThreats(Date.now())){if(MPR.seen.has(v.id))continue;MPR.seen.add(v.id);centerMain(v.c,NEAR_Z);break;}}catch(e){}}
  return f.apply(this,arguments);
})(worldMapView);

/* ───────── the World map fills the page (27 November 2026) ─────────
   On a screen wide enough for the game's menu beside the page (navNarrow false), the World map takes the whole window:
   the menu folds into a drawer that a ☰ button in the map's header slides out over the map (a page chosen, a click
   beside it or Esc folds it again), the bell, the game's search and the region chat move from the menu into the map's
   header so they stay in reach, and the page column loses its width limit. The details panel folds away behind a
   button of its own (remembered on the device; a click on a hex, / or the Details button on the map bring it back),
   and the map takes its place. The drawer's state and the fold live on the root element, outside the page that is
   drawn again (a class on the layout would have the whole page, map and all, drawn afresh). Phones keep their own
   layout: the bottom menu and the details sheet. Only where the redesigned map is (mprOn). ── */
function mprFill(){return mprOn()&&!navNarrow();}
const MPF_SVG='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
function mpfMenuOpen(){return document.documentElement.classList.contains('mpf-menu');}
function mpfMenuBtn(){return `<button type="button" class="mpf-mb" data-act="mpf-menu" aria-label="Menu" aria-expanded="${mpfMenuOpen()}" title="Menu">${MPF_SVG}</button>`;}
function mpfMenu(on,back){
  const R=document.documentElement;on=!!on&&mprFill();if(R.classList.contains('mpf-menu')===on)return;R.classList.toggle('mpf-menu',on);
  const b=document.querySelector('.mpf-mb');if(b)b.setAttribute('aria-expanded',String(on));
  if(on){const f=document.querySelector('.mpf>.side .nav a,.mpf>.side .nav button,.mpf>.side button');if(f)try{f.focus({preventScroll:true});}catch(e){}}
  else if(back&&b)try{b.focus({preventScroll:true});}catch(e){}
}
shell=(f=>function(){
  let h=f.apply(this,arguments);
  if(!mprFill()){document.documentElement.classList.remove('mpf-menu');return h;}
  /* the bell, the search and the chat button go to the map's header, in reach while the menu is folded away */
  const m=h.match(/<div class="brand-actions">([\s\S]*?)<\/div><\/div>/);
  if(m&&/<header class="vh mpr-head">/.test(h)){h=h.replace(m[0],()=>'</div>');const acts=`<div class="brand-actions mpf-acts">${m[1]}</div>`;h=h.replace(/(<header class="vh mpr-head">[\s\S]*?)(<\/header>)/,(x,a,b)=>a+acts+b);}
  return h.replace('<div class="layout','<div class="layout mpf');
})(shell);
document.addEventListener('click',e=>{
  const t=e.target;if(!t||!t.closest)return;
  if(t.closest('[data-act="mpf-menu"]')){e.preventDefault();mpfMenu(!mpfMenuOpen());return;}
  if(!mpfMenuOpen())return;
  /* a page chosen in the menu, or a click beside it, folds it again */
  if(t.closest('.side')){if(t.closest('.nav [data-v],[data-act="go"]'))setTimeout(()=>mpfMenu(false),0);return;}
  if(t.closest('.notif-pop,.rgc-dock,dialog'))return;
  mpfMenu(false);
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mpfMenuOpen()){e.preventDefault();e.stopImmediatePropagation();mpfMenu(false,true);}},true);
/* the details panel, folded away: the map takes its place (wide screens; the styles leave phones alone) */
function mprFolded(){return document.documentElement.classList.contains('mpr-fold');}
function mprFold(on){const R=document.documentElement;on=!!on;if(R.classList.contains('mpr-fold')===on)return;R.classList.toggle('mpr-fold',on);mprSet('fold',on);try{mprAfter();}catch(e){}}
try{if(mprGet('fold',false))document.documentElement.classList.add('mpr-fold');}catch(e){}
function mprSideTop(){return `<div class="mpr-sidetop">${mprGoBox()}<button type="button" class="mpr-fold-b" data-act="mpr-fold" data-v="1" aria-label="Fold the panel away" title="Fold the panel away: the map takes its place"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/></svg></button></div>`;}
function mprUnfold(){return `<div class="mpr-unfold"><button type="button" class="mpr-unf-b" data-act="mpr-fold" data-v="0" title="Show the details panel"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/></svg>Details</button><button type="button" class="mpr-unf-s" data-act="mpr-find" aria-label="Go to a place" title="Go to a place (/)"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg></button></div>`;}

/* ───────── what the Delegate's chair brings (29 Nov 2026): a letter of appointment, a daily stipend, the Delegate's
   Residence, diplomatic weight, honours (the Delegate's stamp on the banner, Delegate Emeritus, the Hall of Delegates) and the
   Dispatch's Delegate Watch. The chair is the Assembly's (S.civic.D, the server's); the nation keeps its own terms in
   n.dlh [{t, r, e}] (start, region, end) for the Residence and the title, and the days it was paid in n.dlp ───────── */
const DL_PAY_MAX=150,DL_EMERITUS=15*DAY,DL_RES_LV=[1,3,6],DL_EMB=0.8,DL_TREATY=5;
const asmIamDel=()=>{try{return S.mode==='world'&&!OBS&&!PV&&!!S.civic&&S.civic.reg===REG.id&&!!S.civic.D&&S.civic.D.id===myId();}catch(e){return false;}};
/* the stipend: goods once a UTC day in the chair, 30 and 10 an endorsement and 2 a player member, at most DL_PAY_MAX */
function dlPayNow(){const c=S.civic;if(!c||!c.D)return 0;const k=Math.min(8,c.D.k||0),m=(c.recs||[]).length;return Math.min(DL_PAY_MAX,30+10*k+2*m);}
const dlDay=t=>Math.floor(t/DAY);
const dlTerms=n=>Array.isArray(n&&n.dlh)?n.dlh:[];
/* a full term: DL_EMERITUS in the chair in one go */
const dlFull=(n,now)=>dlTerms(n).some(x=>((x.e||now)-x.t)>=DL_EMERITUS);
function dlResLevel(n){const k=dlTerms(n).length;return k>=DL_RES_LV[2]?3:k>=DL_RES_LV[1]?2:k>=DL_RES_LV[0]?1:0;}
/* the start of the term in hand: the last time the Assembly's list of Delegates put this nation in the chair */
function dlTermStart(){const dh=S.civic&&Array.isArray(S.civic.dh)?S.civic.dh:[],me=myId();const L=dh[dh.length-1];return L&&L.u===me?(L.f?0:L.t):0;}
/* the browser tests' window into the Delegate's perks (EDICTUM_PROBE.DLG): a test player the computer nations put in the
   chair is paid the stipend on its first save of a day and has cheaper embassies, and a test that counts either must know */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.DLG=()=>({asmIamDel,dlPayNow,dlDay,DL_EMB});}catch(e){}
NORM_HOOKS.push((n,d)=>{
  const tm=v=>typeof v==='number'&&isFinite(v)&&v>0;
  if(d&&Array.isArray(d.dlh)){const a=d.dlh.filter(x=>x&&tm(x.t)&&typeof x.r==='string'&&REG_BY_ID[x.r]).slice(-60).map(x=>Object.assign({t:x.t,r:x.r},tm(x.e)&&x.e>=x.t?{e:x.e}:{}));if(a.length)n.dlh=a;}
  if(d&&Array.isArray(d.dlp)){const a=[...new Set(d.dlp.filter(v=>Number.isInteger(v)&&v>0))].sort((x,y)=>x-y).slice(-40);if(a.length)n.dlp=a;}
});
/* on each save: the term opened or closed, the stipend for today, the Residence's later levels */
COMMIT_HOOKS.push((n,old,now)=>{
  const out=[];if(!n||n.npc||!n.name||OBS||PV||S.mode!=='world'||!S.civic||S.civic.reg!==REG.id||n!==S.nation&&n.name!==S.nation?.name)return out;
  try{
    const me=myId(),isD=!!(S.civic.D&&S.civic.D.id===me),H=dlTerms(n).slice(),last=H[H.length-1],open=last&&!last.e?last:null;
    if(isD){const t0=dlTermStart()||now;if(!open||open.r!==REG.id){if(open)open.e=now;H.push({t:t0,r:REG.id});}}
    else if(open)open.e=now;
    if(H.length)n.dlh=H.slice(-60);
    /* the stipend */
    const day=dlDay(now),paid=Array.isArray(n.dlp)?n.dlp:[];
    if(isD&&!paid.includes(day)){const g=dlPayNow();if(g>0){const st=stockNow(n,now),was=num0(st.goods);st.goods=stockLimit(n,'goods',was+g,st.goods);n.stock=roundStock(st);n.stockAt=now;
      const got=Math.round(num0(st.goods)-was);n.dlp=paid.concat(day).slice(-40);out.push(got>0?`The Assembly pays its Delegate’s stipend: ${fmt0(got)} goods today.`:`The Assembly’s stipend for today came to nothing: your storehouses for goods are full.`);}}
    /* the Residence: a level more after three terms and after six, culture and tourism once each */
    if(typeof nationBuilt==='function'&&nationBuilt(n,'residence')){const L=dlResLevel(n);n.bonce=Array.isArray(n.bonce)?n.bonce:[];
      for(let l=2;l<=L;l++){const key='dres:'+l;if(n.bonce.includes(key))continue;applyEffects(n,{culture:2,tour:2});n.bonce=n.bonce.concat(key).slice(-200);out.push(`The Delegate’s Residence is now level ${['','I','II','III'][l]}: culture +2, tourism +2.`);}}
  }catch(e){}
  return out;
});
/* ── the letter of appointment: once a term, as this nation takes the chair ── */
const DL_SEEN='edictum.delappt.';
function asmLetterHTML(){
  const n=S.nation,c=S.civic||{},D=c.D||{},w=asmDW(D.k||0),pay=dlPayNow(),R=REG.name;
  const row=(t,x,act,v,l)=>`<li class="dl-pw"><div><b>${t}</b><p>${x}</p></div>${act?`<button class="btn ghost small-btn" data-act="${act}" data-v="${v||''}">${l}</button>`:''}</li>`;
  return `<div class="dwb-in dl-letter"><p class="eyebrow">Office of the Clerk · the ${esc(R)} Assembly</p>
    <h2 id="dl-h" tabindex="-1">Letter of appointment</h2>
    <p class="dwb-lede">To the government of ${esc(n.name)}: with ${D.k||0} ${D.k===1?'endorsement':'endorsements'}, the members of the ${esc(R)} Assembly have placed you in the Delegate’s chair. These are your powers, and what the chair brings.</p>
    <ul class="dl-pws">
      ${row('Your vote and the casting vote',`Your vote counts ${w} times, and on a tie it decides.`,'asm-tab','vote','The vote')}
      ${row('The agenda','You choose which waiting proposal goes to the vote next.','asm-tab','prop','Proposals')}
      ${row('The order of the day','Once a cycle, a boost for every member until the vote closes.','asm-tab','chair','Give an order')}
      ${row('The veto',`Once in ${ASM_VETO} votes: a resolution you veto passes only with two votes for every one against.`,'asm-tab','vote','The vote')}
      ${row('Emergency sessions','Once a week, put a waiting proposal to a vote of one day.','asm-tab','prop','Proposals')}
      ${row('Your cabinet','A Vice-Delegate who stands in while you are away, an Envoy for the World Assembly Council, a Herald for the message and the paper.','asm-tab','chair','Appoint')}
      ${row('The region’s newspaper','Give it a name and a motto.','go','dispatch','The Dispatch')}
      ${row('A seat at the Council','You sit for the region at the World Assembly Council.','go','council','The Council')}
    </ul>
    <p class="lbl">What the chair brings</p>
    <ul class="dl-gets"><li>A stipend of ${fmt0(pay)} goods a day from the Assembly’s purse, while you hold the chair.</li><li>The Delegate’s Residence, which you may build in any city: culture and tourism, and a level more after ${DL_RES_LV[1]} terms and after ${DL_RES_LV[2]}. It stays yours when the chair passes on.</li><li>Diplomatic weight: embassies cost ${Math.round((1-DL_EMB)*100)}% less to build, their goodwill grows faster, and computer nations need ${DL_TREATY} less affinity to sign a treaty with you.</li><li>The Delegate’s stamp on your banner, and after ${Math.round(DL_EMERITUS/DAY)} days in the chair in one go, the title Delegate Emeritus for good.</li></ul>
    <p class="hint">The chair is yours until another member has ${ASM_DGAP} endorsements more than you. The Delegate Watch in the paper reports on what you do with it.</p>
    <div class="row"><button class="btn" data-act="dl-close">To work</button></div></div>`;
}
let asmLetterT=0;
function asmLetterWait(){
  return [...document.querySelectorAll('dialog[open],[aria-modal="true"]')].some(d=>d.id!=='dl-appt'&&!(d.closest&&d.closest('#dl-appt'))
    &&(d.localName==='dialog'||d.getClientRects().length>0));
}
function asmLetter(force){
  if(!asmIamDel())return false;
  const key=DL_SEEN+myId()+'.'+REG.id+'.'+(dlTermStart()||'x');
  if(!force){let seen='';try{seen=localStorage.getItem(key)||'';}catch(e){}if(seen)return false;}
  clearTimeout(asmLetterT);
  /* never over a dialog the player is busy in: a <dialog>, or one drawn as a page of its own (aria-modal: a Supply Cache,
     an alliance's charter, a milestone, the More sheet…). Opened over a Supply Cache being filled in, the letter left the
     amounts inert under it, so what was typed went nowhere and Send stayed off (the recruit test on CI, 4 Dec 2026) */
  if(asmLetterWait()||admHere()){asmLetterT=setTimeout(()=>asmLetter(force),1500);return false;}
  try{localStorage.setItem(key,String(Date.now()));}catch(e){}
  let d=document.getElementById('dl-appt');if(d)d.remove();
  d=document.createElement('dialog');if(typeof d.showModal!=='function')return false;
  d.id='dl-appt';d.className='dwb';d.setAttribute('aria-labelledby','dl-h');d.innerHTML=asmLetterHTML();
  document.body.appendChild(d);d.addEventListener('close',()=>d.remove(),{once:true});
  d.addEventListener('click',ev=>{if(ev.target===d)d.close();const b=ev.target.closest&&ev.target.closest('[data-act]');if(b&&b.dataset.act!=='dl-close')setTimeout(()=>{try{d.close();}catch(e){}},0);});
  d.showModal();try{d.querySelector('#dl-h').focus({preventScroll:true});}catch(err){}
  return true;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="dl-close"]');if(!el)return;const d=document.getElementById('dl-appt');if(d)d.close();});
/* the Assembly's answer, once installed: the letter when the chair is newly this nation's */
civicInstall=(f=>function(value){const ok=f.apply(this,arguments);if(ok)setTimeout(()=>{try{asmLetter(false);}catch(e){}},1200);return ok;})(civicInstall);
/* ── the Delegate's Residence ── */
Object.assign(BUILDINGS,{
  residence:{n:'Delegate’s Residence',c:'soc',one:1,icon:'residence',mood:2,once:{culture:2,tour:2},
    d:'The house of a nation that has held the Delegate’s chair. Culture +2 and tourism +2 when built; level II after three terms in the chair and level III after six add culture +2 and tourism +2 each. The city’s mood +2. Only a nation that has been Delegate may build it, and it stays when the chair passes on. One per nation.',
    q:'Portraits of every past Delegate line the stairs, and a few of the frames are still waiting for a face.',cost:{timber:80,iron:20,goods:60},h:10}
});
BLD_ICO.residence='<path d="M3.5 20.5h17"/><path d="M5 20.5V10l7-5 7 5v10.5"/><path d="M10 20.5v-5h4v5"/><path d="M8 11.5h1.5M14.5 11.5H16"/><path d="M12 5V2.5l2.5 1L12 4.5"/>';
bldProblemX=(f=>function(n,ct,key){if(key==='residence'&&!dlTerms(n).length&&!asmIamDel()&&!(ct&&(ct.done||[]).includes(key)))return {k:'lock',t:'Only a nation that has held the Delegate’s chair may build it. Win the endorsements of the Regional Assembly.'};return f.apply(this,arguments);})(bldProblemX);
/* ── diplomatic weight while in the chair: embassies cheaper and quicker to warm, computer nations readier to sign ── */
emStage=(f=>function(m){const B=f.apply(this,arguments);if(B&&B.m&&asmIamDel())B.m=Object.fromEntries(Object.entries(B.m).map(([k,v])=>[k,typeof v==='number'?Math.ceil(v*DL_EMB):v]));return B;})(emStage);
emDrift=(f=>function(m,cur,L,recip,now){return f.call(this,m,cur,L,recip||asmIamDel(),now);})(emDrift);
repNeedOf=(f=>function(id){return f.apply(this,arguments)-(id===myId()&&asmIamDel()?DL_TREATY:0);})(repNeedOf);
repNeedNote=(f=>function(id){const t=f.apply(this,arguments);return id===myId()&&asmIamDel()?t+` (${DL_TREATY} less while you hold the Delegate’s chair)`:t;})(repNeedNote);
/* ── honours: Delegate Emeritus, and the chair's perks on the chair tab. The banner marks the Delegate with its stamp
   (heroStamps). A gold sash used to lie across the banner's flag too; it hid the flag, and a player took it for a
   plank that no change of flag would shift (bug report VIT-MVAKK), so it was taken away on 13 Dec 2026 ── */
UNLOCKS['t-emeritus']={k:'title',n:'Delegate Emeritus',src:'asm'};
UNLOCK_SOURCES.push({earned:n=>{try{return n&&!n.npc&&dlFull(n,Date.now())?['t-emeritus']:[];}catch(e){return [];}},
  how:id=>id==='t-emeritus'?`Hold the Delegate’s chair of your Regional Assembly for ${Math.round(DL_EMERITUS/DAY)} days in one go.`:null});
asmChairPerks=(st,now)=>{
  if(!asmMeD(st))return [];const n=S.nation,paid=Array.isArray(n.dlp)&&n.dlp.includes(dlDay(now)),L=dlResLevel(n),built=typeof nationBuilt==='function'&&nationBuilt(n,'residence');
  const open=dlTerms(n).filter(x=>!x.e).pop(),held=open?now-open.t:0,full=dlFull(n,now);
  return [['Stipend',`${fmt0(dlPayNow())} goods a day${paid?', paid today':''}, from the Assembly’s purse.`],
    ['Residence',built?`Built, level ${['','I','II','III'][Math.max(1,L)]}${L<3?`: level ${['','I','II','III'][L+1]} after ${DL_RES_LV[L]} terms in the chair`:''}.`:`Yours to build in any city, on the Cities page.`],
    ['Diplomacy',`Embassies cost ${Math.round((1-DL_EMB)*100)}% less and warm faster; computer nations need ${DL_TREATY} less affinity to sign a treaty.`],
    ['Honours',full?'Delegate Emeritus: the title is yours for good.':`Delegate Emeritus after ${Math.round(DL_EMERITUS/DAY)} days in the chair in one go${held?`: ${Math.floor(held/DAY)} so far`:''}.`]];
};
/* ── the Hall of Delegates, on the World page: each region's Delegate now, and the chairs that changed hands lately
   (the World Assembly Council's public record, council/state) ── */
function dlHallHTML(){
  try{if(typeof wacSeats!=='function')return '';const seats=wacSeats(),P=WAC.pub||{},now=Date.now();
    const rows=REGIONS.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(R=>{const x=seats[R.id];return `<li><span class="wac-dot" style="--rc:${wacCol(R.id)}" aria-hidden="true"></span><b>${esc(R.name)}</b><span>${x&&x.id?`${esc(x.nm||'A nation')} <span class="hint">· in the chair ${x.t?Math.max(0,Math.floor((now-x.t)/DAY))+' days':''}${x.env&&x.env.nm?` · Envoy ${esc(x.env.nm)}`:''}</span>`:'<span class="hint">The chair stands empty</span>'}</span></li>`;}).join('');
    const sh=(Array.isArray(P.sh)?P.sh:[]).slice(0,8).map(e=>`<li><span class="when">${esc(fmtDate(e.t))}</span><span>${e.id?`${esc(e.nm||'A nation')} took the chair of ${esc(wacRegName(e.reg))}${e.pn?` from ${esc(e.pn)}`:''}`:`${esc(e.pn||'A nation')} left the chair of ${esc(wacRegName(e.reg))}`}.</span></li>`).join('');
    return `<section class="section dl-hall"><h2 class="h2">The Hall of Delegates</h2><p class="muted">Every region’s Delegate holds its Assembly’s chair and its seat at the World Assembly Council.</p><ul class="dl-hall-l">${rows}</ul>${sh?`<h3 class="lbl-h">Lately</h3><ul class="legis">${sh}</ul>`:''}</section>`;
  }catch(e){return '';}
}
{const base=VIEWS_EXT.world;VIEWS_EXT.world=function(now){const h=base.apply(this,arguments);return typeof h==='string'?h+dlHallHTML():h;};}
/* ── the Dispatch's Delegate Watch: what the chair did lately, in the reader's own region's live paper ── */
function dlWatchHTML(now){
  const st=asmState(now);if(!st||!st.D)return '<p class="dsp-small">The chair stands empty, so there is nobody to watch.</p>';
  const D=st.D,nm=esc(asmNm(D.id)),a=asmPol(D.id),items=[],dh=S.civic&&Array.isArray(S.civic.dh)?S.civic.dh:[],L=dh[dh.length-1];
  if(L&&L.u===D.id&&!L.f)items.push(`${nm} has held the chair for ${Math.max(0,Math.floor((now-L.t)/DAY))} days, with ${D.k} ${D.k===1?'endorsement':'endorsements'}.`);
  else items.push(`${nm} holds the chair, with ${D.k} ${D.k===1?'endorsement':'endorsements'}.`);
  const od=asmOrderCur(st);items.push(od?`Order of the day: <b>${esc(ASM_ORDERS[od.o].n)}</b>.`:'No order of the day yet this cycle.');
  if(st.cur&&st.V){const r=st.V.rows.find(x=>x.id===D.id);items.push(r&&r.t?`On “${esc(st.cur.ti)}”, the Delegate votes ${r.v>0?'for':r.v<0?'against':'to abstain'}${r.x?`: “${esc(r.x)}”`:''}.`:`The Delegate has not yet voted on “${esc(st.cur.ti)}”.`);
    if(st.V.vt)items.push('The Delegate has vetoed it: it needs two votes for every one against.');}
  if(st.E)items.push(`Emergency session${now<st.E.et1?' sitting':' held'} on “${esc(st.E.ti)}”${st.EV?`: ${asmW(st.EV.y)} for, ${asmW(st.EV.n)} against`:''}.`);
  if(a.a&&a.a.c===st.c+1){const q=asmQueue(st).all.find(x=>x.k===a.a.k);if(q)items.push(`Chosen for the next vote: “${esc(q.p.ti)}”.`);}
  const lastF=[...st.L.values()].filter(x=>x.f&&x.c<st.c).sort((x,y)=>y.c-x.c)[0];
  if(lastF){const bits=[];if(lastF.w==='d')bits.push('the Delegate’s own choice');if(lastF.cv)bits.push('carried on the casting vote');if(lastF.ve)bits.push('vetoed');items.push(`Last count: “${esc(lastF.ti)}” ${lastF.ok?'passed':'failed'}${bits.length?', '+bits.join(', '):''}.`);}
  const cab=st.cab||{},posts=Object.keys(ASM_POSTS).filter(p=>cab[p]).map(p=>`${ASM_POSTS[p]} ${esc(asmNm(cab[p]))}`);items.push(posts.length?`The cabinet: ${posts.join(', ')}.`:'No cabinet appointed.');
  try{const H=WAC.pub&&Array.isArray(WAC.pub.hist)?WAC.pub.hist[0]:null,b=H&&H.b&&H.b[REG.id];if(b)items.push(`At the Council’s last vote for the chair, the region’s seat backed ${esc(wacRegName(b))}.`);}catch(e){}
  if(a.m&&a.m.x)items.push(`The word from the chair: “${esc(a.m.x)}”`);
  return `<ul class="dsp-list dl-watch">${items.map(x=>`<li>${x}</li>`).join('')}</ul><p class="dsp-small"><button class="linkish" data-act="asm-tab" data-v="chair">The chair, in the Assembly →</button></p>`;
}
HELP_EXT.push({k:'delegate',t:'The Delegate of the Assembly',body:()=>`<p>The player member of the Regional Assembly with the most endorsements is its <b>Delegate</b>, and keeps the chair until another member has ${ASM_DGAP} endorsements more.</p>
  <ul><li><b>The vote.</b> The Delegate votes with 1 plus its endorsements, up to ${asmDW(ASM_DCAP)}, and on a tie its vote decides: For carries the resolution.</li>
  <li><b>The agenda.</b> It chooses which waiting proposal goes to the vote next.</li>
  <li><b>The order of the day.</b> Once a cycle it gives every member one boost until the vote closes: ${esc(list(Object.values(ASM_ORDERS).map(o=>o.n.toLowerCase())))}.</li>
  <li><b>The veto.</b> Once in ${ASM_VETO} votes, a resolution it vetoes passes only with two votes for every one against.</li>
  <li><b>Emergency sessions.</b> Once a week it may put a waiting proposal to a vote of one day; what passes enters the rulebook when the cycle closes.</li>
  <li><b>The cabinet.</b> A Vice-Delegate stands in while the Delegate is away for three days; an Envoy speaks for the region at the World Assembly Council; a Herald posts the message and names the paper.</li>
</ul>
  <p>The chair brings a stipend of up to ${DL_PAY_MAX} goods a day, the Delegate’s Residence (culture and tourism, more after ${DL_RES_LV[1]} and ${DL_RES_LV[2]} terms), cheaper embassies, readier computer nations, the Delegate’s stamp on the banner and, after ${Math.round(DL_EMERITUS/DAY)} days in the chair in one go, the title Delegate Emeritus. The Dispatch’s Delegate Watch reports on what the chair does.</p>`});
/* Keep the moderator preview, and since 18 Dec 2026 a moderator, an ambassador and the ambassador preview, in their
   own pages even when a URL names a page of the portal that is not theirs. */
shell=(f=>function(){const r=portalRole();if((r==='mod'||r==='amb')&&typeof S.view==='string'&&S.view.startsWith('admin')&&!portalOk(S.view))return admShell(r==='amb'?'amb':'admin-reports',`<p class="hint">Choose ${r==='amb'?'an ambassador':'a moderator'} page from the menu.</p>`);return f.apply(this,arguments);})(shell);


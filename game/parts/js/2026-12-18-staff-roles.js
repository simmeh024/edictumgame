/*@lazy staff*/
/* ───────── Ambassadors in the portal, and a moderator a little above them (18 December 2026) ─────────
   The portal had two roles below an admin: a moderator, with a handful of pages, and an ambassador, with none (their
   desk lived in the Mentor Desk). Now an ambassador opens the portal too (0440 portalRole, AMB_PORTAL), with the
   Ambassador's desk as its first group, and a moderator sees every page an ambassador sees and more
   (test/role-parity.test.mjs holds the two lists, the server's ops and the client's pages, together).

   An ambassador:  the desk (round, newly founded, quiet rooms, silences, passed to staff, commendations, what players
                   ask); help queries to answer (a reply, never an address); their region's reports, every chat, a
                   nation's public side, who is online, the fading and the dissolved, the Council, the Colloquium and
                   the flag uploads, to read and to pass on to a moderator with a note; lifting a silence they set;
                   holding a chat line for a moderator (0900, rcHold).
   A moderator:    all of that, with the desk's staff powers (5 commendations a week, every silence lifted), plus the
                   case file, the reports' actions, closing and deleting help queries, the ambassadors' notes and the
                   held lines, clearing Council words, the flag uploads' verdicts, and to read: Statistics, Deployment
                   Operations and the bug desk (its own moderators still work the tickets).
   The server says the same (functions/admin.js STAFF ops, functions/regionchat.js, functions/ambassador.js,
   functions/mentors.js, firestore.rules), so a page drawn wrongly can still do no more than its role. */
const staffBelow=()=>{const r=portalRole();return r==='mod'||r==='amb';};

/* ── the pages an admin's own wrappers keep to admins: a moderator's and an ambassador's way in ── */
shell=(f=>function(){
  const v=S.view;
  if(typeof v==='string'&&staffBelow()&&portalOk(v)){
    if(v==='admin-help')return adminHelpView();
    if(v==='admin-online')return adminExtraView('admin-online');
    if(v==='admin-stats')return adminStatsView();
  }
  return f.apply(this,arguments);})(shell);
/* the last word on what a moderator, an ambassador and an admin's preview of either may open: whatever wrapper drew a
   page of the portal (many check S.isOwner, which a preview has), the portal's frame draws the role's own home
   instead of a page outside the role's list. The server refuses such a page's data anyway; this keeps it off the
   screen. ambShell is admShell, so the desk's pages pass through here too. */
admShell=(f=>function(v,body){
  const r=portalRole(),at=typeof S.view==='string'?S.view:'';
  if((r==='mod'||r==='amb')&&(at.startsWith('admin')||at.startsWith('amb'))&&!portalOk(at))
    return f.call(this,r==='amb'?'amb':'admin-reports',`<p class="hint">That page is not ${r==='amb'?'an ambassador’s':'a moderator’s'}. Choose one from the menu.</p>`);
  return f.apply(this,arguments);})(admShell);
/* what a preview may still press: reading, never doing */
for(const a of ['st-tab','st-act','st-nat','st-nat-close','st-reg','fadm-reload','agn-reload','fua-refresh','fua-f','fua-more','dop-jump','dop-per','dop-f','dop-more','dop-open',
  'admh-refresh','aon-sort','aon-compact','aon-clear','sps-more','cca-sel','dk-open','dk-view','dk-sort','dk-close','dk-step','dk-help','bga-refresh','bga-more'])ROLE_READ_ACTIONS.add(a);

/* ── Player search for a moderator and an ambassador ──
   The directory's search (functions/admin.js players: the public summaries, who is online), never the account behind
   a nation. A player opens on the reduced page (modPlayer for a moderator, ambPlayer for an ambassador). */
const SPS={q:'',reg:'',d:null,busy:false,err:''};
async function spsLoad(more){
  if(SPS.busy)return;SPS.busy=true;SPS.err='';render();
  try{const d=await adminRequest({op:'search',q:SPS.q.trim(),reg:SPS.reg,offset:more&&SPS.d?SPS.d.next:0});
    if(more&&SPS.d)d.players=SPS.d.players.concat(d.players);SPS.d=d;}
  catch(e){SPS.err=e.message||'The search did not work. Try again in a moment.';}
  SPS.busy=false;if(S.view==='admin-players')render();
}
function staffPlayersView(){
  const amb=portalRole()==='amb',P=ADMX.player;
  if(P)return admShell('admin-players',`<p class="eyebrow">${amb?'Ambassador':'Moderator'}</p><h1 class="display">${esc(P.name||'Player')}</h1>
    <p class="lede">${amb?'The nation as its region sees it. Its case file, and the account behind it, are the moderators’ and the admins’.':'The player behind a report: their nation, what has been decided about it before, and the staff’s notes. The account itself, how they sign in and where from, is the admins’.'}</p>
    ${ADMX.err?`<p class="err" role="alert">${esc(ADMX.err)}</p>`:''}
    ${adminPlayerDetail(P)}
    <div class="row"><button class="btn ghost small" data-act="sps-back">← Back to ${ADMX.from&&ADMX.from!=='admin-players'?esc(admNavLabel(ADMX.from)):'the search'}</button></div>`);
  if(!SPS.d&&!SPS.busy&&!SPS.err)setTimeout(()=>spsLoad(false),0);
  const d=SPS.d;
  return admShell('admin-players',`<p class="eyebrow">${amb?'Ambassador':'Moderator'}</p><h1 class="display">Player search</h1>
    <p class="lede">Find a nation by name or player ID across every region and open its page: ${amb?'the nation as its region sees it':'the nation, its reports, what was decided about it and the staff’s notes'}. Nothing of the account behind it.</p>
    <form class="adm-search" id="sps-search" role="search"><div class="field"><label for="sps-q">Name or player ID</label><input class="input" id="sps-q" maxlength="128" value="${esc(SPS.q)}" autocomplete="off" enterkeyhint="search"></div>
      <div class="field"><label for="sps-reg">Region</label><select class="input" id="sps-reg"><option value="">All regions</option>${REGIONS.map(r=>`<option value="${r.id}"${SPS.reg===r.id?' selected':''}>${esc(r.name)}</option>`).join('')}</select></div>
      <button class="btn"${SPS.busy?' disabled':''}>${SPS.busy?'Searching…':'Search'}</button></form>
    ${SPS.err?`<p class="err" role="alert">${esc(SPS.err)}</p>`:''}${ADMX.err?`<p class="err" role="alert">${esc(ADMX.err)}</p>`:''}
    ${!d?(SPS.busy?admSkel(6):''):`<p class="hint">${d.total} ${d.total===1?'match':'matches'}${d.online!=null?` · <span class="adm-on" aria-hidden="true"></span> ${d.online} online now`:''}</p>
    ${d.players.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nation</th><th>Region</th><th>Last active</th><th><span class="sr">Open</span></th></tr></thead><tbody>
      ${d.players.map(p=>`<tr><td>${p.on?'<span class="adm-on" title="Online now" role="img" aria-label="Online now"></span> ':''}${esc(p.name||'A nation')}</td><td>${esc(regName(p.reg))}</td><td>${p.on?'<b class="adm-on-t">Online now</b>':esc(p.t?rel(Number(p.t)):'–')}</td>
        <td><button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${esc(p.uid)}">Open</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">No nation matches.</p>'}
    ${d.next!=null?`<button type="button" class="btn ghost" data-act="sps-more"${SPS.busy?' disabled':''}>Show more</button>`:''}`}`);
}
/* the name a page has in the menu, for a Back button */
function admNavLabel(v){try{const it=ADM_NAV.flatMap(G=>G.items).find(x=>x[0]===v);return it?it[1]:'the list';}catch(e){return 'the list';}}
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='sps-search'){e.preventDefault();if(staffBelow()&&!rolePreview())spsLoad(false);}});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='sps-q')SPS.q=e.target.value.slice(0,128);});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='sps-reg'&&staffBelow()){SPS.reg=REG_BY_ID[e.target.value]?e.target.value:'';spsLoad(false);}});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!staffBelow())return;const a=el.dataset.act,id=el.dataset.id||'';
  if(a==='sps-more'){spsLoad(true);return;}
  if(a==='sps-back'){const to=ADMX.from&&ADMX.from!=='admin-players'&&portalOk(ADMX.from)?ADMX.from:'';ADMX.player=null;if(to)go(to);else render();return;}
  /* Online players: fetch again, and a letter to a player, as an admin's page does */
  if(a==='admin-extra-refresh'&&S.view==='admin-online'){adminExtraLoad('admin-online',false,false);return;}
  if(a==='admin-online-msg'&&!rolePreview()){
    const p=ADMX.online&&ADMX.online.players.find(q=>q.uid===id);if(!p)return;
    if(id===myId()){toast('That is you.');return;}
    if(!findNation(id))XN.set(id,{id,n:{name:String(p.name).slice(0,80)},far:true,reg:String(p.reg||'')});
    go('messages');dmSetPeer(id);render();return;}
  /* a moderator's line in the case file (functions/admin.js, note add; deleting one is an admin's) */
  if(a==='admin-note-save'&&portalRole()==='mod'&&!rolePreview()){adminNoteSave(id);return;}
});
/* a fresh search each time the page is opened from the menu */
go=(f=>function(v){if(v==='admin-players'&&S.view!=='admin-players'&&staffBelow()&&!ADMX.player)Object.assign(SPS,{d:null,err:''});return f.apply(this,arguments);})(go);

/* ── the bug desk, read-only for a moderator who is not on it (dkRO, 2026-12-11-desk-team.js) ──
   They read every ticket, its thread and its picture; nothing they press changes one. The desk's writing parts are not
   drawn for them, and what is drawn but would write (a status, an owner, a priority, the board's drag, the keys) is
   stopped here before the desk's own handlers see it. */
const DK_READ=new Set(['dk-open','dk-view','dk-sort','dk-close','dk-step','dk-help','dk-go','dk-shot-big','dk-copy','dk-dash-area','dk-qt','dk-in-open',
  'bga-refresh','bga-more','bga-shot','kb-f','kb-retry','admin-inspect','adm-tab','bt-open']);
const dkROHere=()=>S.view==='admin-bugs'&&dkRO();
const dkROSay=()=>toast('Read-only: the bug desk’s moderators and the admins work the tickets.');
document.addEventListener('click',e=>{
  if(!dkROHere())return;const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(/^(dk|bga|bt|kba|kb|tr)-|^admin-deskrole$/.test(a)&&!DK_READ.has(a)){e.preventDefault();e.stopImmediatePropagation();dkROSay();}
},true);
document.addEventListener('change',e=>{
  if(!dkROHere())return;const t=e.target;if(!t||!t.closest||!t.closest('.adm-main'))return;
  /* the columns shown and the search are the reader's own; everything else on a ticket writes */
  if(t.classList&&t.classList.contains('dk-colck'))return;
  e.stopImmediatePropagation();if(t.type==='checkbox')t.checked=!t.checked;render();
},true);
document.addEventListener('keydown',e=>{
  if(!dkROHere()||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;
  if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;
  if(DESK.open&&/^[rnae1-4]$/.test(e.key)){e.preventDefault();e.stopImmediatePropagation();dkROSay();}
},true);
for(const k of ['dragstart','drop'])document.addEventListener(k,e=>{if(dkROHere()&&e.target&&e.target.closest&&e.target.closest('.adm-main')){e.preventDefault();e.stopImmediatePropagation();}},true);
bgaView=(f=>function(){const h=f.apply(this,arguments);if(!dkRO())return h;
  return String(h).replace('</h1>','</h1><p class="info dk-ro-note">Read-only. You read every report, its conversation and its picture; the bug desk’s moderators and the admins answer them and change their status, owner and priority.</p>');})(bgaView);
dkComposer=(f=>function(b){if(!dkRO())return f.apply(this,arguments);return '<p class="hint dk-ro-comp">Replies and notes are written by the bug desk.</p>';})(dkComposer);
/* a ticket's own controls drawn as they are, but switched off */
bgaItem=(f=>function(b){const h=f.apply(this,arguments);if(!dkRO())return h;
  return String(h).replace(/<select /g,'<select disabled ').replace(/<textarea (?![^>]*readonly)/g,'<textarea disabled ')
    .replace(/<button([^>]*?)data-act="([a-z-]+)"/g,(m,pre,a)=>DK_READ.has(a)?m:`<button disabled${pre}data-act="${a}"`);})(bgaItem);
/* what is the desk's own and not a reader's: who is looking at which ticket (deskView), and one's kept view, sort and
   columns (deskPrefs). A reader's choices hold for the visit and are not kept; the rules refuse both to them anyway */
dkPrefsLoad=(f=>function(){if(dkRO())return;return f.apply(this,arguments);})(dkPrefsLoad);
dkPrefsSave=(f=>function(){if(dkRO()){DESK.touched=true;return;}return f.apply(this,arguments);})(dkPrefsSave);
dkPeersListen=(f=>function(){if(dkRO())return;return f.apply(this,arguments);})(dkPeersListen);
/*@lazy-end*/

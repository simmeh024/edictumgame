/*@lazy staff*/
/* ───────── the staff's portal: who lives in the roleplay region (2 January 2027; docs/roleplay-region.md) ─────────
   World › Roleplay region, its first tab, for admins and moderators: the nations in The Crownlands [RP] with their
   warnings, and who may not come back. Warn, Move out and Ban each ask for the reason the player reads; the server does the
   rest (adminConsole rpList and rpAct, functions/roleplay-move.js) and files it in the audit log. A ban here closes this
   region alone: a ban from the whole game stays an admin's. The sign-ups are the page's second tab, an admin's
   (2027-01-12-roleplay-admin.js). CSS prefix rpp. */
const RPP={d:null,busy:false,err:'',tab:'',act:null,why:'',werr:'',doing:false,q:''};
const RPP_DO={warn:{b:'Warn',h:nm=>`Warn ${nm}`,t:()=>'The player reads your words in a window of their own, at their next look at the game. The warning stays on this page.',go:'Send the warning',ok:nm=>`${nm} has been warned.`},
  out:{b:'Move out',h:nm=>`Move ${nm} out of the region`,t:r=>`The nation is reset and starts again in ${r.home?regName(r.home):'its original region'}. It keeps its achievements, museum and passport stamps. The player can move in again after 14 days. An admin can restore the old nation for 8 days, under Recently dissolved.`,go:'Move out',ok:nm=>`${nm} has been moved out.`},
  ban:{b:'Ban',h:nm=>`Ban ${nm} from the region`,t:r=>`${r.in?`The nation is reset and starts again in ${r.home?regName(r.home):'its original region'}, and the player`:'The player'} cannot move in again until the ban is lifted here. They keep playing in every other region.`,go:'Ban from the region',ok:nm=>`The region is closed to ${nm}.`}};
async function rppLoad(){
  if(RPP.busy)return;RPP.busy=true;RPP.err='';if(S.view==='admin-roleplay')render();
  try{RPP.d=await adminRequest({op:'rpList'});}catch(e){RPP.err=(e&&e.message)||'The region’s players could not be fetched.';}
  RPP.busy=false;if(S.view==='admin-roleplay')render();
}
/* the tab in view: an admin's page opens on the sign-ups until somebody lives in the region */
const rppTab=()=>!S.isOwner?'in':RPP.tab||(RPP.d&&RPP.d.rows.length||Date.now()>=RPS_OPEN?'in':'up');
function rppTabs(){if(!S.isOwner)return '';const t=rppTab();return `<div class="stabs adst-tabs" role="group" aria-label="Roleplay region">${[['in','In the region'],['up','Sign-ups']].map(([k,l])=>`<button type="button" class="stab adst-tab${t===k?' on':''}" data-act="rpp-tab" data-k="${k}" aria-pressed="${t===k}">${l}</button>`).join('')}</div>`;}
function rppForm(){
  const A=RPP.act,D=A&&RPP_DO[A.a],r=A&&RPP.d&&RPP.d.rows.find(x=>x.uid===A.uid);if(!D||!r)return '';const nm=r.nm||'this nation',dis=RPP.doing?' disabled':'';
  return `<section class="war-box${A.a==='warn'?' calm':''} rpp-form" aria-labelledby="rpp-h"><p class="war-k" id="rpp-h" tabindex="-1">${esc(D.h(nm))}</p><p>${esc(D.t(r))}</p>
    <div class="field"><label for="rpp-why">Why? The player reads this.</label><textarea class="input" id="rpp-why" rows="3" maxlength="300"${dis} aria-describedby="rpp-err">${esc(RPP.why)}</textarea></div><p class="err" id="rpp-err" role="alert">${esc(RPP.werr)}</p>
    <div class="row"><button type="button" class="btn${A.a==='warn'?'':' danger solid'}" data-act="rpp-go"${dis}>${RPP.doing?'One moment…':D.go}</button><button type="button" class="btn ghost" data-act="rpp-no"${dis}>Cancel</button></div></section>`;
}
const rppWarns=r=>r.w.length?`<details class="rpp-w"><summary>${r.w.length===1?'1 warning':r.w.length+' warnings'}</summary><ul>${r.w.slice().reverse().map(x=>`<li>${esc(adminTime(x.t))}: “${esc(x.x)}” ${x.r?'(read)':'(not read yet)'}</li>`).join('')}</ul></details>`:'–';
/*@lazy-view*/
function rppView(){
  const d=RPP.d,nm=esc(regName('storiedrealms'));if(!d&&!RPP.busy&&!RPP.err)setTimeout(rppLoad,0);
  const head=`<p class="eyebrow">${S.isOwner?'Admin portal':'Moderation'}</p><h1 class="display">Roleplay region</h1>
    <p class="lede">The players of ${nm}, where strict roleplay is enforced. Warn a player who does not join in, move them out, or ban them from the region.</p>${rppTabs()}`;
  if(RPP.err)return admShell('admin-roleplay',head+`<p class="err" role="alert">${esc(RPP.err)} <button type="button" class="linkish" data-act="rpp-load">Try again</button></p>`);
  if(!d)return admShell('admin-roleplay',head+'<p class="hint">Fetching the region’s players…</p>');
  const q=RPP.q.trim().toLowerCase(),live=d.rows.filter(r=>r.in).sort((a,b)=>(b.w.length-a.w.length)||b.at-a.at),gone=d.rows.filter(r=>r.ban).sort((a,b)=>b.ban.t-a.ban.t),hit=live.filter(r=>!q||(r.nm||'').toLowerCase().includes(q)),me=S.uid;
  const btn=(r,a,l,c)=>`<button type="button" class="btn ghost small${c||''}" data-act="rpp-act" data-a="${a}" data-id="${esc(r.uid)}"${r.uid===me?' disabled':''}>${l}</button>`;
  const rows=hit.map(r=>`<tr><td><b>${esc(r.nm||'A nation')}</b><br><button type="button" class="linkish small" data-act="admin-inspect" data-id="${esc(r.uid)}">Inspect</button></td><td>${r.at?esc(adminTime(r.at)):'–'}</td><td>${r.home?esc(regName(r.home)):'–'}</td><td>${rppWarns(r)}</td><td><div class="row rpp-b">${btn(r,'warn','Warn')}${btn(r,'out','Move out')}${btn(r,'ban','Ban')}</div></td></tr>`);
  return admShell('admin-roleplay',head+rppForm()
    +stSec('In the region',live.length===1?'1 nation lives there.':`${stN(live.length)} nations live there.`,live.length?`${live.length>8?`<div class="field rpp-q"><label for="rpp-q">Find a nation</label><input class="input" id="rpp-q" type="search" value="${esc(RPP.q)}" autocomplete="off"></div>`:''}${hit.length?stTbl([['Nation'],['Moved in'],['Original region'],['Warnings'],['']],rows):'<p class="hint">No nation by that name.</p>'}`:'<p class="hint">Nobody lives there yet.</p>')
    +stSec('Banned from the region','They can play in every other region.',gone.length?stTbl([['Player'],['Since'],['Why'],['Warnings'],['']],gone.map(r=>`<tr><td><b>${esc(r.nm||'A player')}</b></td><td>${esc(adminTime(r.ban.t))}</td><td>${esc(r.ban.why)}</td><td>${rppWarns(r)}</td><td><button type="button" class="btn ghost small" data-act="rpp-unban" data-id="${esc(r.uid)}">Lift the ban</button></td></tr>`)):'<p class="hint">Nobody.</p>'));
}
async function rppSend(a,uid,why){
  const r=RPP.d&&RPP.d.rows.find(x=>x.uid===uid),nm=(r&&r.nm)||'The player';RPP.doing=true;RPP.werr='';render();
  try{await adminRequest({op:'rpAct',a,uid,why});RPP.act=null;RPP.why='';toast(a==='unban'?`${nm} can move into the region again.`:RPP_DO[a].ok(nm));RPP.doing=false;await rppLoad();}
  catch(e){RPP.doing=false;const m=(e&&e.message)||'That did not work. Try again in a moment.';if(RPP.act)RPP.werr=m;else toast(m);render();}
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="rpp-"]');if(!el||!portalOk('admin-roleplay'))return;const a=el.dataset.act;
  if(a==='rpp-load')rppLoad();
  else if(a==='rpp-tab'){RPP.tab=el.dataset.k;render();}
  else if(a==='rpp-act'){RPP.act={a:el.dataset.a,uid:el.dataset.id};RPP.why='';RPP.werr='';render();const h=document.getElementById('rpp-h');if(h){h.focus({preventScroll:true});h.scrollIntoView({block:'center'});}}
  else if(a==='rpp-no'){RPP.act=null;render();}
  else if(a==='rpp-go'){if(RPP.why.trim().length<5){RPP.werr='Say why, in at least five letters: the player reads it.';render();const w=document.getElementById('rpp-why');if(w)w.focus();return;}if(RPP.act&&!RPP.doing)rppSend(RPP.act.a,RPP.act.uid,RPP.why.trim());}
  else if(a==='rpp-unban'&&!RPP.doing)rppSend('unban',el.dataset.id,'');
});
document.addEventListener('input',e=>{if(e.target.id==='rpp-why')RPP.why=e.target.value;else if(e.target.id==='rpp-q'){RPP.q=e.target.value;render();}});
MOD_VIEWS.push('admin-roleplay');
/* an admin looking at the portal as a moderator reads the page and changes nothing */
ROLE_READ_ACTIONS.add('rpp-load');
/* the page is the sign-ups' (rpaView) on its second tab; a moderator has the first alone */
shell=(f=>function(){if(S.view==='admin-roleplay'&&portalOk('admin-roleplay')&&rppTab()==='in')return rppView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v==='admin-roleplay'&&S.view!=='admin-roleplay'){RPP.d=null;RPP.err='';RPP.act=null;RPP.why='';RPP.q='';RPP.tab='';}return f.apply(this,arguments);})(go);
/*@lazy-end*/

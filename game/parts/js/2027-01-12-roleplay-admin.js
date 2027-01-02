/*@lazy staff*/
/* ───────── the admin portal: who signed up for the roleplay region (2 January 2027; docs/roleplay-region.md) ─────────
   World › Roleplay sign-ups, for admins: how many players signed up on the Nation page's bar (2027-01-12-roleplay.js), by
   day and by the region they play in, and who they are, the newest first. The figures are the server's (adminConsole op
   rpSignups, functions/roleplay.js): the count is of everyone, the rest of the newest 3,000. */
const RPA={d:null,busy:false,err:'',all:false};
const RPA_SHOW=50;
ADM_ICONS['admin-roleplay']=NAV_SVG('<path d="M4.5 8.5 8.5 12 12 6l3.5 6 4-3.5-1.6 8.5H6.1z"/><path d="M6.5 20h11"/>');
async function rpaLoad(){
  if(RPA.busy)return;RPA.busy=true;RPA.err='';if(S.view==='admin-roleplay')render();
  try{RPA.d=await adminRequest({op:'rpSignups'});}catch(e){RPA.err=(e&&e.message)||'The sign-ups could not be fetched.';}
  RPA.busy=false;if(S.view==='admin-roleplay')render();
}
/* one column a day, from the first sign-up to today (or the day the region opened), days without one included */
function rpaDays(rows,now,open){
  const day=t=>new Date(t).toISOString().slice(0,10),by={};for(const r of rows)by[day(r.t)]=(by[day(r.t)]||0)+1;
  const out=[],end=day(Math.min(now,open-1));if(!rows.length)return out;
  for(let t=Date.parse(day(Math.min(...rows.map(r=>r.t))));day(t)<=end&&out.length<60;t+=864e5)out.push([stDay(day(t)),by[day(t)]||0]);
  return out;
}
/*@lazy-view*/
function rpaView(){
  const d=RPA.d,nm=esc(regName('storiedrealms'));if(!d&&!RPA.busy&&!RPA.err)setTimeout(rpaLoad,0);
  const head=`<p class="eyebrow">Admin portal</p><h1 class="display">Roleplay region</h1>
    <p class="lede">Players who signed up for ${nm} on their Nation page, and promised to join in with fair roleplay. The sign-up closes by itself when the region opens, on 1 February 2027. It moves nobody: once the region is open, each of them gets a bar with the move.</p>${rppTabs()}`;
  if(RPA.err)return admShell('admin-roleplay',head+`<p class="err" role="alert">${esc(RPA.err)} <button type="button" class="linkish" data-act="rpa-load">Try again</button></p>`);
  if(!d)return admShell('admin-roleplay',head+'<p class="hint">Fetching the sign-ups…</p>');
  const R=d.rows,since=ms=>R.filter(r=>d.at-r.t<ms).length,left=Math.max(0,Math.ceil((d.open-d.at)/864e5)),more=v=>(d.n>R.length&&v===R.length?'at least ':'')+stN(v);
  const kpi=(v,l)=>`<div class="adm-kpi"><b>${v}</b><span>${l}</span></div>`;
  const kpis=`<div class="adm-kpis">${kpi(stN(d.n),d.n===1?'player signed up':'players signed up')}${kpi(more(since(864e5)),'in the last 24 hours')}${kpi(more(since(7*864e5)),'in the last 7 days')}${kpi(stN(left),left===1?'day until it opens':'days until it opens')}</div>`;
  if(!R.length)return admShell('admin-roleplay',head+kpis+'<p class="hint">Nobody has signed up yet.</p>');
  const regs={};for(const r of R)regs[r.reg]=(regs[r.reg]||0)+1;
  const part=d.n>R.length?` Of the newest ${stN(R.length)}.`:'',list=RPA.all?R:R.slice(0,RPA_SHOW);
  return admShell('admin-roleplay',head+kpis+`<div class="adst-grid">${stCols('By day','UTC days.'+part,rpaDays(R,d.at,d.open),'sign-ups')}
    <div class="adst-fig"><h3>By region</h3><p class="hint">Where they played when they signed up.${part}</p><div class="adst-rows">${Object.entries(regs).sort((a,b)=>b[1]-a[1]).map(([k,v])=>stBar(k?esc(regName(k)):'Not known',v,R.length)).join('')}</div></div></div>`
    +stSec('Who signed up','The name and region are those of the moment they signed up.',stTbl([['Nation'],['Region'],['Signed up'],['']],list.map(r=>`<tr><td><b>${esc(r.nm||'A nation')}</b></td><td>${r.reg?esc(regName(r.reg)):'–'}</td><td>${esc(adminTime(r.t))}</td><td><button type="button" class="linkish small" data-act="admin-inspect" data-id="${esc(r.uid)}">Inspect</button></td></tr>`))
      +(R.length>list.length?`<div class="row"><button type="button" class="btn ghost small" data-act="rpa-all">Show all ${stN(R.length)}</button></div>`:'')));
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="rpa-"]');if(!el||!S.isOwner)return;
  if(el.dataset.act==='rpa-load')rpaLoad();else if(el.dataset.act==='rpa-all'){RPA.all=true;render();}
});
ADM_VIEWS.push('admin-roleplay');
shell=(f=>function(){if(S.view==='admin-roleplay'&&S.isOwner)return rpaView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v==='admin-roleplay'&&S.view!=='admin-roleplay'){RPA.d=null;RPA.err='';RPA.all=false;}return f.apply(this,arguments);})(go);
/*@lazy-end*/

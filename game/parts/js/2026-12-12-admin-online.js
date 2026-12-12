/* ───────── Online players, round two (12 Dec 2026) ─────────
   The admin portal's Online players page (#admin-online), drawn here; the data is functions/admin.js onlinePlayers,
   refreshed every 30 seconds while the page is open (0500-portal-clock.js). The owner's picks from the ideas list:
   zebra stripes (1), a click anywhere on a row opens Inspect (2), the header row stays in view while the list scrolls
   (3), a compact view (4), a dot that says how recently each player was seen (5), columns that sort (8), a search box
   for a nation's name (10), the role and badge pills (14: the team's roles from the lists the game already reads,
   Founder and Club from the server) and a small chart of the online count over the last hour (20). The chart is
   drawn from this browser's own checks while the page is open, kept in localStorage for an hour: the server keeps no
   history of who was online. */
const AON={q:'',sort:'name',dir:1,compact:false,at:0,got:0};
const AON_LOG='ed.admOnline.log',AON_COMPACT='ed.admOnline.compact',AON_HOUR=3600000,AON_FRESH=60000,AON_GAP=150000;
try{AON.compact=localStorage.getItem(AON_COMPACT)==='1';}catch(e){}
/* the columns that sort, in their order on the page; 'seen' sorts by how long ago, the most recent first */
const AON_COLS=[['name','Nation'],['seen','Seen'],['reg','Region'],['pg','Page'],['doing','Doing'],['device','Device']];
const aonKey=s=>String(s==null?'':s).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase();
/* the page's own name: the address says edicts for the view issues (HASH_VIEW) */
const aonView=pg=>(typeof HASH_VIEW==='object'&&HASH_VIEW[pg])||pg;
function aonPageName(pg){if(!pg)return '';if(pg==='visit')return 'Visiting';
  /* an admin portal page by the admin menu's own name (ADM_NAV_HOME) */
  const it=typeof ADM_NAV_HOME==='object'&&ADM_NAV_HOME.get(pg);if(it&&it[1])return it[1];
  const l=typeof NAV_LABELS==='object'&&(NAV_LABELS[aonView(pg)]||NAV_LABELS[pg]);return l||(pg.charAt(0).toUpperCase()+pg.slice(1)).replace(/-/g,' ');}
const aonWords=s=>{s=String(s||'').replace(/[-_]+/g,' ').trim();return s.charAt(0).toUpperCase()+s.slice(1);};
/* the nation a visit is to: the server's name for it, or the admin's own game's (a computer nation) */
function aonVisitName(p){if(p.vn)return p.vn;try{const x=p.pv&&typeof findNation==='function'&&findNation(p.pv);return x&&x.n&&x.n.name?String(x.n.name).slice(0,80):'';}catch(e){return '';}}
/* where they are: the page's menu icon and name, under it the tab within it or the nation they are visiting */
function aonWhere(p){
  const pg=p.pg||'';if(!pg)return '<span class="hint">Not reported</span>';
  const v=aonView(pg),ic=(typeof NAV_ICONS==='object'&&(NAV_ICONS[v]||NAV_ICONS[pg]||(typeof NAV_PARENT==='object'&&NAV_ICONS[NAV_PARENT[v]])))||(typeof ADM_ICONS==='object'&&ADM_ICONS[pg])||'';
  const sub=pg==='visit'?(aonVisitName(p)||'a nation'):p.ps?aonWords(p.ps):'';
  return `<span class="aon-pg">${ic?`<span class="aon-pg-i" aria-hidden="true">${ic}</span>`:''}<span class="aon-pg-t"><b>${esc(aonPageName(pg))}</b>${sub?` <span class="aon-pg-s">${pg==='visit'?'':'› '}${esc(sub)}</span>`:''}</span></span>`;
}
/* what they are doing, from their tab's latest report: r orders the column (typing, a dialog, active, idle, in the
   background, not reported), h is what the cell shows. Idle: no click, key, touch, scroll or pointer move for 2 minutes. */
const AON_IDLE=120;
function aonDoingOf(p){
  const ix=Number.isFinite(p.ix)?p.ix:null;
  if(ix==null&&!p.ty&&!p.dl&&!p.bg)return {r:9e9,h:'<span class="hint">Not reported</span>'};
  const ch=[],idle=ix!=null&&ix>=AON_IDLE;let r;
  if(p.bg){ch.push('<span class="aon-do bg">Tab in the background</span>');r=4e9;}
  else if(p.ty){ch.push('<span class="aon-do ty"><span class="aon-do-i" aria-hidden="true">✎</span>Typing</span>');r=0;}
  else if(idle){ch.push(`<span class="aon-do idle">Idle ${Math.floor(ix/60)} min</span>`);r=3e9+ix;}
  else{ch.push('<span class="aon-do on">Active</span>');r=2e9+(ix||0);}
  if(p.dl){ch.push(`<span class="aon-do dl">In “${esc(p.dl)}”</span>`);if(r>=2e9&&r<3e9)r=1e9;}
  return {r,h:`<span class="aon-dos">${ch.join(' ')}</span>`};
}
/* how long ago, by the server's clock: the check's own time less the report's, plus the time since the answer came */
function aonAge(p,at,since){return Math.max(0,(Number(at)||0)-(Number(p.t)||0)+Math.max(0,Number(since)||0));}
function aonAgo(ms){const s=Math.round(ms/1000);return s<10?'just now':s<60?s+' s ago':Math.floor(s/60)+' min ago';}
/* green under a minute, amber after: a player drifting off (the list keeps them three minutes) */
function aonFresh(ms){return ms<AON_FRESH?'now':'fading';}
/* the rows to show: those whose name (or player ID, pasted whole) matches the search, in the chosen order */
function aonRows(players,o,at){
  const raw=String(o&&o.q||'').trim(),q=aonKey(raw),dir=o&&o.dir===-1?-1:1,k=AON_COLS.some(c=>c[0]===(o&&o.sort))?o.sort:'name';
  const val=p=>k==='seen'?aonAge(p,at,0):k==='doing'?aonDoingOf(p).r:k==='reg'?aonKey(typeof regName==='function'?regName(p.reg):p.reg):k==='pg'?aonKey(aonPageName(p.pg)):k==='device'?aonKey(p.device):aonKey(p.name);
  const rows=(players||[]).filter(p=>!q||aonKey(p.name).includes(q)||String(p.uid)===raw);
  return rows.map(p=>({p,v:val(p),n:aonKey(p.name)})).sort((a,b)=>{
    /* a blank (no page reported, no device) goes last whichever way the column sorts */
    const num=k==='seen'||k==='doing';
    if(!num&&(a.v==='')!==(b.v===''))return a.v===''?1:-1;
    const e=num?a.v-b.v:String(a.v).localeCompare(String(b.v));
    return e*dir||a.n.localeCompare(b.n)||String(a.p.uid).localeCompare(String(b.p.uid));
  }).map(r=>r.p);
}
/* the hour's samples [time, count], oldest first; one per check */
function aonLogRead(){try{const a=JSON.parse(localStorage.getItem(AON_LOG)||'[]');return Array.isArray(a)?a.filter(x=>Array.isArray(x)&&x.length===2&&Number.isFinite(x[0])&&Number.isFinite(x[1])&&x[1]>=0):[];}catch(e){return [];}}
function aonLogAdd(log,at,n){
  const a=(log||[]).filter(x=>at-x[0]<AON_HOUR&&x[0]!==at);
  if(Number.isFinite(at)&&Number.isFinite(n)&&n>=0)a.push([at,n]);
  return a.sort((x,y)=>x[0]-y[0]).slice(-400);
}
function aonNote(at,n){const a=aonLogAdd(aonLogRead(),at,n);try{localStorage.setItem(AON_LOG,JSON.stringify(a));}catch(e){}return a;}
/* the chart's line over the hour that ends at 'end', in a W×H box: broken where the page was closed (no check for
   over AON_GAP), with the peak, the low and the latest count */
function aonSpark(log,end,W,H){
  const pts=(log||[]).filter(x=>x[0]>end-AON_HOUR&&x[0]<=end);
  if(!pts.length)return {n:0,d:'',area:'',peak:null,low:null,now:null};
  let peak=pts[0],low=pts[0];for(const x of pts){if(x[1]>=peak[1])peak=x;if(x[1]<low[1])low=x;}
  const top=Math.max(4,Math.ceil(peak[1]*1.15)),X=t=>+((t-(end-AON_HOUR))/AON_HOUR*W).toFixed(1),Y=n=>+(H-2-n/top*(H-6)).toFixed(1);
  const runs=[];let run=[];
  for(const x of pts){if(run.length&&x[0]-run[run.length-1][0]>AON_GAP){runs.push(run);run=[];}run.push(x);}
  runs.push(run);
  const d=runs.map(r=>r.length===1?`M${X(r[0][0])-1.5} ${Y(r[0][1])}h3`:r.map((x,i)=>(i?'L':'M')+X(x[0])+' '+Y(x[1])).join('')).join('');
  const area=runs.filter(r=>r.length>1).map(r=>`M${X(r[0][0])} ${H}`+r.map(x=>'L'+X(x[0])+' '+Y(x[1])).join('')+`L${X(r[r.length-1][0])} ${H}Z`).join('');
  return {n:pts.length,d,area,peak,low,now:pts[pts.length-1],top,x:X,y:Y,from:pts[0][0]};
}
const aonHm=t=>new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
function aonChart(log,end){
  const W=600,H=64,s=aonSpark(log,end,W,H);
  if(s.n<2)return `<div class="aon-chart empty"><div class="aon-ch-h"><b>Online over the last hour</b><span class="hint">The line fills in while this page is open: one point every 30 seconds.</span></div></div>`;
  const label=`Online over the last hour: ${s.now[1]} now, peak ${s.peak[1]} at ${aonHm(s.peak[0])}, low ${s.low[1]}.`;
  return `<div class="aon-chart"><div class="aon-ch-h"><b>Online over the last hour</b><span class="aon-ch-f"><span>now <b>${s.now[1]}</b></span><span>peak <b>${s.peak[1]}</b> at ${esc(aonHm(s.peak[0]))}</span><span>low <b>${s.low[1]}</b></span></span></div>
    <div class="aon-plot"><svg class="aon-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(label)}"><path class="aon-a" d="${s.area}"/><line class="aon-pk" x1="${s.x(s.from)}" x2="${W}" y1="${s.y(s.peak[1])}" y2="${s.y(s.peak[1])}" vector-effect="non-scaling-stroke"/><path class="aon-l" d="${s.d}" vector-effect="non-scaling-stroke"/></svg><span class="aon-now" style="left:${(s.x(s.now[0])/W*100).toFixed(2)}%;top:${(s.y(s.now[1])/H*100).toFixed(2)}%" aria-hidden="true"></span></div>
    <div class="aon-ch-x" aria-hidden="true"><span>${esc(aonHm(end-AON_HOUR))}</span><span>30 min ago</span><span>${esc(aonHm(end))}</span></div>
    <p class="hint aon-ch-n">From this browser’s checks while the page was open; gaps are times it was closed.</p></div>`;
}
/* the pills beside a name: the team's roles (rolePills: admin or moderator, wiki, ambassador, mentor), then Founder and Club */
function aonMarks(p){
  const r=typeof rolePills==='function'?rolePills(p.uid):[];
  if(p.fd)r.push(`<span class="founder-pill aon-fd" title="Founding Supporter">${typeof SHOP_BRASS==='string'?SHOP_BRASS:''}Founder</span>`);
  if(p.cl)r.push('<span class="cb-club" title="A member of the Chancery Club">Club</span>');
  return r.length?`<span class="aon-mk">${r.join('')}</span>`:'';
}
function admOnlineBody(){
  const d=ADMX.online;
  if(d&&d.at!==AON.at){AON.at=d.at;AON.got=Date.now();aonNote(d.at,d.players.length);}
  const since=d?Date.now()-AON.got:0,rows=d?aonRows(d.players,AON,d.at):[],all=d?d.players.length:0,q=AON.q.trim();
  const th=([k,l])=>{const on=AON.sort===k,sort=on?(AON.dir===1?'ascending':'descending'):'none';
    return `<th class="aon-th-${k}" aria-sort="${sort}"><button type="button" class="aon-sort${on?' on':''}" data-act="aon-sort" data-k="${k}">${l}<span class="aon-arw" aria-hidden="true">${on?(AON.dir===1?'▲':'▼'):'↕'}</span></button></th>`;};
  const row=p=>{const age=aonAge(p,d.at,since),fr=aonFresh(age);
    return `<tr class="aon-r" data-uid="${esc(p.uid)}"><td><span class="adm-oflag">${flagSVG(p.flag,'Flag of '+p.name)}</span></td>
      <td><b class="aon-nm">${esc(p.name)}</b>${aonMarks(p)}</td>
      <td class="aon-seen"><span class="aon-dot ${fr}" aria-hidden="true"></span>${esc(aonAgo(age))}<span class="u-sr"> (${fr==='now'?'active':'drifting off'})</span></td>
      <td class="aon-reg">${esc(regName(p.reg))}</td><td class="aon-where">${aonWhere(p)}</td><td class="aon-doing">${aonDoingOf(p).h}</td>
      <td>${esc(p.device||'')}${p.tabs>1?`<span class="hint aon-tabs">${p.tabs} tabs</span>`:''}</td>
      <td class="aon-act"><div class="row"><button class="btn small" data-act="admin-online-msg" data-id="${esc(p.uid)}">Message</button><button class="btn ghost small" data-act="admin-inspect" data-id="${esc(p.uid)}">Inspect</button></div></td></tr>`;};
  const end=d?d.at:Date.now();
  return `<p class="lede">Everyone with the game open in the last three minutes: the page their latest tab is on and what they are doing there, their region and flag. Write to any of them directly; the letter arrives in their Messages from you. The list refreshes every 30 seconds while you are here; click a row to inspect the player.</p>
    ${d?aonChart(aonLogRead(),end):''}
    <div class="aon-tools"><label class="aon-q"><span class="u-sr">Find a nation by name</span><input class="input" id="aon-q" type="search" placeholder="Find a nation…" autocomplete="off" spellcheck="false" value="${esc(AON.q)}"></label>
      <button type="button" class="btn ghost small" data-act="aon-compact" aria-pressed="${AON.compact}">Compact view</button>
      <button class="btn ghost small" data-act="admin-extra-refresh"${ADMX.busy?' disabled':''}>Refresh now</button></div>
    ${d?`<p class="hint aon-sum"><span class="adm-on" aria-hidden="true"></span> ${all} online${q?` · <b>${rows.length}</b> ${rows.length===1?'match':'matches'} for “${esc(q)}”`:''} · checked ${esc(adminTime(d.at))}${d.limited?' · showing the latest 1,000 sessions':''}. <span class="aon-key"><span class="aon-dot now" aria-hidden="true"></span>seen under a minute ago <span class="aon-dot fading" aria-hidden="true"></span>1–3 minutes</span> Older game versions do not report their page; what they are doing comes from game versions from 12 December 2026.</p>
    ${all?(rows.length?`<div class="tbl-wrap aon-wrap"><table class="tbl adm-otbl${AON.compact?' aon-compact':''}"><thead><tr><th class="aon-th-flag">Flag</th>${AON_COLS.map(th).join('')}<th>Actions</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>`
      :`<p class="hint">No nation online matches “${esc(q)}”. <button type="button" class="btn ghost small" data-act="aon-clear">Clear the search</button></p>`)
      :'<p class="hint">Nobody is online right now.</p>'}`:''}`;
}
document.addEventListener('click',e=>{
  const t=e.target;if(!t||!t.closest||S.view!=='admin-online')return;
  const b=t.closest('[data-act^="aon-"]');
  if(b){const a=b.dataset.act;
    if(a==='aon-sort'){const k=b.dataset.k;if(AON.sort===k)AON.dir=-AON.dir;else{AON.sort=k;AON.dir=1;}render();document.querySelector(`.aon-sort[data-k="${k}"]`)?.focus();return;}
    if(a==='aon-compact'){AON.compact=!AON.compact;try{localStorage.setItem(AON_COMPACT,AON.compact?'1':'0');}catch(er){}render();document.querySelector('[data-act="aon-compact"]')?.focus();return;}
    if(a==='aon-clear'){AON.q='';render();document.getElementById('aon-q')?.focus();return;}
  }
  /* a click anywhere on a row opens Inspect, as its button does; not on a button, a link, a pill or selected text */
  const tr=t.closest('.adm-otbl tbody tr.aon-r');
  if(!tr||t.closest('button,a,input,select,label,[role="button"]'))return;
  const sel=window.getSelection&&String(window.getSelection()||'');if(sel)return;
  tr.querySelector('[data-act="admin-inspect"]')?.click();
});
document.addEventListener('input',e=>{const t=e.target;if(!t||t.id!=='aon-q'||S.view!=='admin-online')return;AON.q=t.value.slice(0,80);render();});
document.addEventListener('keydown',e=>{const t=e.target;if(e.key==='Escape'&&t&&t.id==='aon-q'&&AON.q){e.preventDefault();AON.q='';render();}});

/* What a player is doing, for this page: read by src/shim.js with each save-health report (at most every 15 seconds,
   once a minute while the tab is in front), so it costs no write of its own. The tab within the page (the address's
   second part, when it is a word), the nation visited, typing (a key pressed in a text box in the last 30 seconds:
   never what was typed), the title of the dialog in front, seconds since the last input, and a tab in the background. */
const AON_ACT={t:Date.now(),k:0};
for(const k of ['pointerdown','pointermove','wheel','touchstart','scroll'])window.addEventListener(k,()=>{AON_ACT.t=Date.now();},{passive:true,capture:true});
window.addEventListener('keydown',()=>{AON_ACT.t=AON_ACT.k=Date.now();},{passive:true,capture:true});
function aonDialogTitle(){
  /* a dialog in sight; not an open <dialog> that says it is something else (the admin menu on a wide screen is a
     complementary <dialog open>) */
  const ds=[...document.querySelectorAll('dialog,[role="dialog"],[role="alertdialog"]')].filter(d=>(d.tagName!=='DIALOG'||d.open)
    &&(!d.hasAttribute('role')||/^(dialog|alertdialog)$/.test(d.getAttribute('role')))&&!d.hidden&&d.getAttribute('aria-hidden')!=='true'&&d.getClientRects().length);
  const d=ds[ds.length-1];if(!d)return '';
  let t=d.getAttribute('aria-label')||'';
  const lb=!t&&d.getAttribute('aria-labelledby');if(lb){const e=document.getElementById(lb.split(/\s+/)[0]);if(e)t=e.textContent||'';}
  if(!t){const h=d.querySelector('h1,h2,h3,h4');if(h)t=h.textContent||'';}
  return t.replace(/\s+/g,' ').trim().slice(0,40)||'a dialog';
}
function aonDoing(now=Date.now()){
  const h=(location.hash||'').slice(1).split('/'),ae=document.activeElement;
  const box=!!ae&&(ae.isContentEditable||ae.tagName==='TEXTAREA'||(ae.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|reset|range|color|file|image|hidden)$/i.test(ae.type||'')));
  let pv='';if(h[0]==='visit')try{pv=decodeURIComponent(h[1]||'');}catch(e){pv='';}
  return {ps:h[0]!=='visit'&&/^[a-z][a-z0-9-]{0,39}$/.test(h[1]||'')?h[1]:'',pv,ty:box&&now-AON_ACT.k<30000,dl:aonDialogTitle(),
    ix:Math.max(0,Math.floor((now-AON_ACT.t)/1000)),bg:!!document.hidden};
}
if(window.__edictum)window.__edictum.doing=aonDoing;

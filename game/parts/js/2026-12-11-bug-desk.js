/*@lazy staff*/
/* ───────── The bug desk (11 December 2026, docs/bug-desk.md) ─────────
   The admin portal's Bug reports page as a service desk, laid out the way IT service desks such as Halo ITSM are:
   saved views with their counts on the left, one compact table of tickets, and the ticket a click opens beside it (on
   a narrow screen, in place of the table). The reports themselves, their conversation, the known bugs and every letter
   to the player work as before (0590: BGA, bgaLoad, bgaAct, btAction, kbaSection; src/shim.js bugsApi).
   Part 1 of 5, the look: each ticket has an owner taken from the staff list (bugStaff/<id>.own) beside its priority;
   each admin's view, sort and columns are kept in deskPrefs/<uid>; the search understands fields (is:new pri:high
   area:map owner:me from:reach has:shot has:reply); j/k, r, n, a, 1-4, e, / and ? work from the keyboard.
   Part 2 of 5, the timeline: everything that happened to a ticket in one list (the report, the conversation with the
   player, status changes and the letters they sent, private notes, and the staff's own changes, each with who and
   when), one composer (a reply to the player or a private note, and a status in the same send), saved replies with
   {player}, {ticket} and {title} filled in (built in, and the staff's own in deskCanned/), and a resolution code when a
   ticket is resolved or closed (bugStaff/<id>.res). Private notes and the staff's changes are the ticket's staff-only
   log (bugStaff/<id>.log, src/shim.js staffSave). */
const DESK={open:'',view:'open',q:'',sort:'pri',dir:1,cols:null,help:false,big:'',rows:[],prefsAt:0,touched:false,saveT:0,seen:null,rd:{},nd:{},cm:{},cst:{},cres:{},busy:{},canned:null,cannedAt:0,canErr:'',canTi:'',canX:'',sel:{}};

/* ── the desk's sums (test/bug-desk.test.mjs runs this part as written) ── */
const DK_PRI=['Urgent','High','Normal','Low'];
const DK_PRI_WORD={urgent:'Urgent',high:'High',normal:'Normal',low:'Low',none:'Unspecified',unspecified:'Unspecified'};
const DK_ST_ORDER=['new','investigating','waiting','seen','progress','fixed','closed'];
const DK_IS={new:'new',investigating:'investigating',waiting:'waiting',confirmed:'seen',seen:'seen',progress:'progress',fixed:'fixed',closed:'closed'};
const dkPri=b=>{const p=b&&b.staff&&b.staff.priority;return DK_PRI.includes(p)?p:'Unspecified';};
const dkOwn=b=>String((b&&b.staff&&b.staff.own)||'');
const dkOpen=b=>!!b&&!['fixed','closed','resolved'].includes(b.st);
const dkLast=b=>Math.max(b.t||0,b.ut||0,b.responseAt||0);
/* the ticket's area: the staff's choice (bugStaff.area, part 5) over the page the player named */
const dkWhere=b=>String((b&&b.staff&&b.staff.area)||(b&&b.where)||'');
/* the search box: plain words must all appear somewhere in the ticket; field:value narrows it (is:, pri:, area:,
   owner:, from:, has:; status: and priority: are the long names). Quotes keep words together. */
function dkParse(q){
  const P={w:[],is:[],pri:[],area:[],owner:[],from:[],has:[]};
  for(const tok of String(q||'').toLowerCase().match(/"[^"]*"|\S+/g)||[]){
    const m=/^(is|status|pri|priority|area|owner|from|has):(.+)$/.exec(tok),k=m&&({status:'is',priority:'pri'}[m[1]]||m[1]);
    const v=(m?m[2]:tok).replace(/"/g,'').trim();if(!v)continue;
    (m?P[k]:P.w).push(v);
  }
  return P;
}
/* c: {me, who(uid) → a name, area(where) → its label, now} */
function dkMatch(b,P,c){
  for(const s of P.is)if(s==='open'?!dkOpen(b):/^repl/.test(s)?!b.responseAt:s==='unassigned'?!!dkOwn(b):(DK_IS[s]||s)!==b.st)return false;
  if(P.pri.length&&!P.pri.some(p=>dkPri(b)===DK_PRI_WORD[p]))return false;
  if(P.area.length){const a=(dkWhere(b)+' '+String(c.area(dkWhere(b))||'')).toLowerCase();if(!P.area.some(x=>a.includes(x)))return false;}
  if(P.owner.length){const o=dkOwn(b);if(!P.owner.some(x=>x==='me'?!!o&&o===c.me:x==='none'||x==='nobody'?!o:!!o&&String(c.who(o)||'').toLowerCase().includes(x)))return false;}
  if(P.from.length&&!P.from.some(x=>/^(reach|fr|forbidden)/.test(x)?!!b.fr:/^real/.test(x)?!b.fr:false))return false;
  for(const h of P.has)if(/^(shot|screenshot|picture|img|image)$/.test(h)?!b.img:/^repl/.test(h)?!b.responseAt:/^note/.test(h)?!(b.staff&&b.staff.notes):/^known/.test(h)?!b.kid:true)return false;
  if(P.w.length){const hay=[b.id,b.ti,b.x,b.name,b.where,c.area(dkWhere(b)),c.who(dkOwn(b)),b.staff&&b.staff.assignee].join(' ').toLowerCase();if(!P.w.every(w=>hay.includes(w)))return false;}
  return true;
}
function dkSortKey(b,k,c){
  if(k==='id')return String(b.id);
  if(k==='ti')return String(b.ti||'').toLowerCase();
  if(k==='st')return DK_ST_ORDER.indexOf(b.st);
  if(k==='pri'){const i=DK_PRI.indexOf(dkPri(b));return i<0?9:i;}
  if(k==='own')return String(c.who(dkOwn(b))||'~').toLowerCase();
  if(k==='area')return String(c.area(dkWhere(b))||'~').toLowerCase();
  if(k==='src')return b.fr?1:0;
  if(k==='age')return b.t||0;
  if(k==='due')return dkDueKey(b,c.now);
  return dkLast(b);
}
/* dir 1 is A to Z, Urgent first, oldest first; -1 the other way. Ties go to the one waiting longest. */
function dkSorted(list,k,dir,c){
  return list.map(b=>[b,dkSortKey(b,k,c)]).sort((x,y)=>x[1]<y[1]?-dir:x[1]>y[1]?dir:(x[0].t||0)-(y[0].t||0)).map(x=>x[0]);
}
/* ── end of the desk's sums ── */

/* the left column: each view a question the team asks of the queue, with how many tickets answer it */
const DK_VIEWS=[
  {k:'mine',l:'My tickets',f:(b,c)=>dkOpen(b)&&dkOwn(b)===c.me},
  {k:'unassigned',l:'Unassigned',f:b=>dkOpen(b)&&!dkOwn(b)},
  {k:'reply',l:'Needs your reply',f:b=>dkOpen(b)&&!!b.responseAt,warn:true},
  {k:'new',l:'New',f:b=>b.st==='new'},
  {k:'waiting',l:'Waiting for player',f:b=>b.st==='waiting'},
  {k:'reach',l:'Forbidden Reach',f:b=>!!b.fr&&dkOpen(b)},
  {k:'fixed',l:'Recently fixed',f:(b,c)=>b.st==='fixed'&&c.now-dkLast(b)<7*DAY},
  {k:'open',l:'All open',f:dkOpen},
  {k:'closed',l:'Closed',f:b=>b.st==='closed'},
  {k:'all',l:'All tickets',f:()=>true},
  {k:'known',l:'Known bugs',page:()=>kbaSection(),n:()=>KB.list?KB.list.length:''}];
/* the table's columns; Summary is always shown, the others each admin picks (Columns) */
const DK_COLS=[
  {k:'id',l:'Ticket',on:true,v:b=>`<span class="dk-id">${esc(bgTicketId(b.id))}</span>`},
  {k:'ti',l:'Summary',on:true,fixed:true},
  {k:'st',l:'Status',on:true,v:b=>dkStPill(b)},
  {k:'pri',l:'Priority',on:true,v:b=>dkPriPill(b)},
  {k:'own',l:'Owner',on:true,v:(b,c)=>{const o=dkOwn(b);return o?esc(c.who(o)):'<span class="hint">None</span>';}},
  {k:'area',l:'Area',on:true,v:(b,c)=>esc(c.area(dkWhere(b)))},
  {k:'src',l:'From',on:false,v:b=>b.fr?'Forbidden Reach':'Real regions'},
  {k:'age',l:'Age',on:true,v:(b,c)=>`<span title="${esc(adminTime(b.t))}">${esc(dkAge(b.t,c.now))}</span>`},
  {k:'ut',l:'Last change',on:false,v:b=>esc(rel(dkLast(b)))}];
const dkCols=()=>DK_COLS.filter(x=>x.fixed||(DESK.cols?DESK.cols.includes(x.k):x.on));
/* a ticket's age in the real world's time (tickets are real reports, the Reach's too), from the table's one now */
function dkAge(t,now){const d=now-(t||0);return d<3600e3?Math.max(1,Math.round(d/60e3))+' min':d<DAY?Math.round(d/3600e3)+' h':Math.round(d/DAY)+' d';}
/* On train with a failed deploy: Error, not deployed, which only the staff see (part 4) */
const dkStPill=b=>`<span class="dk-pill dk-st-${esc(b.st)}">${esc(BG_ST[b.st]||b.st)}</span>${b.st==='train'&&b.staff&&b.staff.dep==='err'?' <span class="dk-pill dk-dep-err">Error, not deployed</span>':''}`;
/* the statuses the team sets by hand: On train comes from Resolve with a merged pull request, Reopened from the player */
const dkStHand=(k,cur)=>k===cur||!['train','reopened'].includes(k);
const dkPriPill=(b,all)=>{const p=dkPri(b);return p==='Unspecified'?(all?'<span class="dk-pill dk-pr-none">No priority</span>':'<span class="hint">–</span>'):`<span class="dk-pill dk-pr-${p.toLowerCase()}">${p}</span>`;};
/* the staff who can own a ticket: the admins (a staff/ mark without m), and this admin */
function dkStaffIds(){const ids=new Set();for(const id of S.staff||[])if(typeof id==='string'&&id&&!(typeof isModId==='function'&&isModId(id)))ids.add(id);if(S.uid)ids.add(S.uid);return [...ids];}
function dkWho(id){if(!id)return '';if(id===S.uid)return 'You';const w=typeof stfWho==='function'?stfWho(id):null;return w&&w.name?w.name:'Staff '+String(id).slice(0,6);}
const dkCtx=()=>({me:S.uid||'',who:dkWho,area:bgWhereLabel,now:Date.now()});
/* the tickets the player has added to since this admin last opened them (this browser remembers) */
function dkSeen(){if(!DESK.seen){try{DESK.seen=JSON.parse(localStorage.getItem('edictum.desk.seen')||'{}')||{};}catch(e){DESK.seen={};}}return DESK.seen;}
const dkUnread=b=>Math.max(b.t||0,b.responseAt||0)>(dkSeen()[b.id]||0);
function dkMarkSeen(b){const s=dkSeen();s[b.id]=Date.now();const k=Object.keys(s);if(k.length>400)for(const id of k.sort((x,y)=>s[x]-s[y]).slice(0,k.length-400))delete s[id];try{localStorage.setItem('edictum.desk.seen',JSON.stringify(s));}catch(e){}}

/* each admin's own view, sort and columns (deskPrefs/<uid>, firestore.rules), read once a visit */
function dkPrefsLoad(){
  if(DESK.prefsAt||!S.db||!S.uid||typeof S.db.doc!=='function')return;DESK.prefsAt=Date.now();
  Promise.resolve().then(()=>S.db.doc('deskPrefs/'+S.uid).get()).then(d=>{
    const p=d&&d.exists?d.data()||{}:{};if(DESK.touched)return;
    if(DK_VIEWS.some(v=>v.k===p.v))DESK.view=p.v;if(DK_COLS.some(x=>x.k===p.s))DESK.sort=p.s;if(p.d===1||p.d===-1)DESK.dir=p.d;
    if(Array.isArray(p.c))DESK.cols=p.c.filter(k=>DK_COLS.some(x=>x.k===k));
    if(S.view==='admin-bugs')render();},()=>{});
}
function dkPrefsSave(){
  DESK.touched=true;clearTimeout(DESK.saveT);
  DESK.saveT=setTimeout(()=>{if(!S.db||!S.uid)return;Promise.resolve().then(()=>S.db.doc('deskPrefs/'+S.uid).set({v:DESK.view,s:DESK.sort,d:DESK.dir,c:dkCols().map(x=>x.k),t:Date.now()})).catch(()=>{});},1200);
}

function dkRows(L,c){
  const V=DK_VIEWS.find(v=>v.k===DESK.view)||DK_VIEWS.find(v=>v.k==='open'),P=dkParse(DESK.q);
  return V.page?[]:dkSorted(L.filter(b=>V.f(b,c)&&dkMatch(b,P,c)),DESK.sort,DESK.dir,c);
}
function dkRowsHtml(rows,c){
  const cols=dkCols();
  if(!rows.length)return `<tr><td colspan="${cols.length+1}" class="hint dk-none">${(BGA.list||[]).length?'No tickets here.':'No bug reports yet. When a player sends one from the Report a bug page, it appears here.'}</td></tr>`;
  return rows.map(b=>{const id=esc(b.id),on=b.id===DESK.open;
    return `<tr class="dk-r${b.id===(DESK.open||DESK.last)?' on':''}${b.id===DESK.flash?' flash':''}${dkUnread(b)?' unread':''}${b.fr?' dk-fr':''}${DKT.pick.has(b.id)?' picked':''}" data-act="dk-open" data-id="${id}"><td class="dk-c-pick"><input type="checkbox" class="dk-pick" data-id="${id}" aria-label="Select ${esc(bgTicketId(b.id))}"${DKT.pick.has(b.id)?' checked':''}></td>${cols.map(x=>`<td class="dk-c-${x.k}">${x.k==='ti'
      ?`<button type="button" class="linkish dk-ti" data-act="dk-open" data-id="${id}"${on?' aria-current="true"':''}>${esc(b.ti||'(no title)')}</button>${b.responseAt?' <span class="dk-tag">Player replied</span>':''}${b.fr?' <span class="chip fr-bug-tag">Reach</span>':''}<span class="dk-eye" data-eye="${id}">${dkEye(b.id)}</span>`
      :x.v(b,c)}</td>`).join('')}</tr>`;}).join('');
}
const dkCountText=n=>`${n} ${n===1?'ticket':'tickets'}${DESK.q?' match the search':''}`;
function dkListHtml(rows,c){
  const cols=dkCols(),some=rows.some(b=>DKT.pick.has(b.id)),all=!!rows.length&&rows.every(b=>DKT.pick.has(b.id));
  /* some ticked, not all: the box at the head shows a dash (a property, not an attribute) */
  setTimeout(()=>{const a=document.querySelector('.dk-pick-all');if(a)a.indeterminate=some&&!all;},0);
  return `<form class="dk-bar" id="dk-search" role="search"><label class="sr-only" for="dk-q">Search tickets</label><input class="input" id="dk-q" type="search" placeholder="Search: words, VIT-…, is:new pri:high area:map owner:me" value="${esc(DESK.q)}" autocomplete="off" spellcheck="false">
    <details class="dk-colpick"><summary class="btn ghost small">Columns</summary><div class="dk-colpick-b">${DK_COLS.filter(x=>!x.fixed).map(x=>`<label><input type="checkbox" class="dk-colck" value="${x.k}"${cols.includes(x)?' checked':''}> ${esc(x.l)}</label>`).join('')}</div></details></form>
    <p class="hint dk-count" id="dk-count" aria-live="polite">${dkCountText(rows.length)}</p>${dkBulkHtml(rows)}
    <div class="dk-tw"><table class="dk-t"><thead><tr><th scope="col" class="dk-c-pick"><input type="checkbox" class="dk-pick-all" aria-label="Select every ticket shown"${all?' checked':''}${rows.length?'':' disabled'}></th>${cols.map(x=>`<th scope="col" class="dk-c-${x.k}"${DESK.sort===x.k?` aria-sort="${DESK.dir>0?'ascending':'descending'}"`:''}><button type="button" class="dk-sort" data-act="dk-sort" data-k="${x.k}">${esc(x.l)}${DESK.sort===x.k?`<span aria-hidden="true">${DESK.dir>0?' ▲':' ▼'}</span>`:''}</button></th>`).join('')}</tr></thead>
    <tbody id="dk-rows">${dkRowsHtml(rows,c)}</tbody></table></div>`;
}
function dkViewsHtml(L,c){
  return `<nav class="dk-views" aria-label="Ticket views">${DK_VIEWS.map(v=>{const n=v.page?(v.n?v.n():''):L.filter(b=>v.f(b,c)).length;
    return `<button type="button" class="dk-v${v.warn&&n?' warn':''}" data-act="dk-view" data-v="${v.k}" aria-pressed="${DESK.view===v.k}"><span class="dk-v-l">${esc(v.l)}</span>${n===''?'':`<span class="dk-v-n">${n}</span>`}</button>`;}).join('')}</nav>`;
}
const DK_KEYS=[['j / k','Next or previous ticket'],['/','Search'],['r','Reply to the player'],['n','Private note'],['a','Take the ticket'],['1 to 4','Priority: Urgent, High, Normal, Low'],['e','Resolve: the reply box, with Fixed and a resolution to choose'],['Esc','Back to the list'],['?','Show or hide these keys']];
const dkHelp=()=>`<aside class="dk-keys" aria-label="Keyboard shortcuts"><p><b>Keyboard</b> (not while typing in a box)</p><dl>${DK_KEYS.map(([k,l])=>`<dt><kbd>${esc(k)}</kbd></dt><dd>${esc(l)}</dd>`).join('')}</dl></aside>`;

/*@lazy-view*/
function bgaView(){
  if(!BGA.list&&!BGA.busy&&!BGA.err)bgaLoad();if(!KB.list&&!KB.busy&&!KB.err)kbLoad();dkPrefsLoad();
  const L=BGA.list,c=dkCtx(),V=DK_VIEWS.find(v=>v.k===DESK.view)||DK_VIEWS[7];
  /* while the list loads again (Load again, a link, a status), the open ticket's window stays as it was */
  const rows=L?dkRows(L,c):DESK.rows||[];DESK.rows=rows;
  let tk=DESK.open&&L?L.find(b=>b.id===DESK.open):null;
  if(tk)DESK.tkWas=tk;else if(DESK.open&&!L&&DESK.tkWas&&DESK.tkWas.id===DESK.open)tk=DESK.tkWas;
  if(DESK.open&&L&&!tk&&!BGA.busy)DESK.open='';
  /* an open ticket is a large window over the list, which waits behind it (inert) for Back */
  return admShell('admin-bugs',`<div class="dk-page"${tk?' inert':''}>
    <div class="dk-head"><div><p class="eyebrow">Admin portal · Support</p><h1 class="display">Bug reports</h1></div>
      <div class="dk-head-b"><button type="button" class="btn ghost small" data-act="bga-refresh"${BGA.busy?' disabled':''}>${BGA.busy?'Loading…':'Load again'}</button><button type="button" class="btn ghost small" data-act="dk-help" aria-expanded="${DESK.help}">Keyboard</button></div></div>
    <p class="lede dk-lede">Every bug and edict report is a ticket here. Each status change sends the player a letter; confirming one adds it to the known bugs.</p>
    ${BGA.err?`<p class="err">${esc(BGA.err)}</p>`:''}${BGA.frErr?`<p class="err">${esc(BGA.frErr)}</p>`:''}
    ${BGA.act&&!tk?`<p class="hint dk-act" role="status">${esc(BGA.act)}</p>`:''}
    ${DESK.help&&!tk?dkHelp():''}
    <div class="dk-wrap"><div class="dk${V.page?' is-page':''}">
      ${dkViewsHtml(L||[],c)}
      <section class="dk-list" aria-label="${esc(V.l)}">${V.page?V.page():!L?`<p class="hint">${BGA.busy?'Loading the bug reports…':''}</p>`:dkListHtml(rows,c)}</section>
    </div></div>
    ${BGA.more?`<p class="hint">Views and search cover the ${L.length} loaded reports. <button type="button" class="linkish" data-act="bga-more"${BGA.busy?' disabled':''}>Load older reports</button></p>`:''}</div>
    ${tk?dkWin(tk):''}`);
}
/* the ticket's window: the ticket, then a dimmed backdrop that goes back too (after it, so a test or a screen reader
   meets the ticket's own Back first) */
const DK_BACK={board:'the board',dash:'the dashboard',queue:'one queue',known:'the known bugs',playbook:'the playbook',inbox:'your inbox'};
const dkBackTo=()=>DK_BACK[DESK.view]||'the list';
function dkWin(tk){
  return `<div class="dk-win" role="dialog" aria-modal="true" aria-labelledby="dk-tk-ti">
    <div class="dk-pane">${bgaItem(tk)}</div>
    <button type="button" class="dk-scrim" data-act="dk-close" aria-label="Back to ${esc(dkBackTo())}" tabindex="-1"></button></div>`;
}

/* the resolutions a resolved or closed ticket can have, for the staff and the dashboard (bugStaff/<id>.res) */
const DK_RES={fixed:'Fixed',dup:'Duplicate',norepro:'Can’t reproduce',wai:'Works as intended',wontfix:'Won’t fix',player:'Player side'};
/* saved replies: these, and the staff's own (deskCanned/<id> {ti, x, by, t}) */
const DK_CANNED=[
  ['Ask for a screenshot','Thank you for the report, {player}. Could you send a new report with a screenshot of what you see, and mention {ticket} in it?'],
  ['Ask for the steps','Thank you. Could you tell us which page you were on, what you clicked just before, and what you expected to happen?'],
  ['Please reload','Thank you, {player}. A newer version of the game is out: please reload the page and tell us here if it still happens.'],
  ['Known issue','Thank you for the report. This is a known issue and the team is working on it. We will tell you here when it is fixed.'],
  ['Fixed in today’s update','Fixed in today’s update. Thank you for reporting it, {player}!'],
  ['Can’t reproduce','We tried, but could not make this happen ourselves. If you see it again, could you tell us exactly what you did just before, and at what time?']];
const dkFill=(x,b)=>String(x||'').replace(/\{player\}/g,b.name||'there').replace(/\{ticket\}/g,bgTicketId(b.id)).replace(/\{title\}/g,b.ti||'your report');
function dkCannedLoad(){
  if(DESK.cannedAt||!S.db||typeof S.db.collection!=='function')return;DESK.cannedAt=Date.now();
  Promise.resolve().then(()=>S.db.collection('deskCanned').get()).then(q=>{DESK.canned=(q&&q.docs||[]).map(d=>{const v=d.data()||{};return {id:d.id,ti:String(v.ti||'').slice(0,60),x:String(v.x||'').slice(0,2000),by:String(v.by||''),t:+v.t||0};}).filter(c=>c.ti&&c.x).sort((a,b)=>a.ti.localeCompare(b.ti));DESK.canErr='';if(S.view==='admin-bugs')render();},
    ()=>{DESK.canned=[];DESK.canErr='Your saved replies could not be loaded.';if(S.view==='admin-bugs')render();});
}
/* everything that happened to the ticket, oldest first: the report, the conversation (the staff's status messages
   shown as the changes they were, each of which sent the player a letter), the private notes and the staff's changes */
function dkTimeline(b){
  const th=BUG_THREAD.threads[b.id],err=BUG_THREAD.errors[b.id],log=(b.staff&&Array.isArray(b.staff.log))?b.staff.log:[];
  if(!th&&!BUG_THREAD.busy[b.id]&&!err)setTimeout(()=>{if(!BUG_THREAD.threads[b.id]&&!BUG_THREAD.busy[b.id])btAction('bt-open',b.id,true);},0);
  const who=id=>id==='github'?'GitHub':id&&id!=='train'?dkWho(id):'The release train';
  const items=[{t:b.t||0,h:`<b>${esc(b.name||'The player')}</b> sent the report`,c:'ev'}];
  for(const m of th||[]){
    const st=m.a==='s'&&/^Status: /.test(m.x)?m.x.slice(8):'';
    if(st)items.push({t:m.t,c:'ev',h:`<b>${esc(m.by?who(m.by):'The team')}</b> set the status: ${esc(st.split('. ')[0])} <span class="dk-sent">letter sent</span>`,x:st.includes('. ')?st.slice(st.indexOf('. ')+2):''});
    else if(m.a==='s')items.push({t:m.t,c:'msg staff',h:`<b>${esc(m.by?who(m.by):'The Edictum Team')}</b> replied <span class="dk-sent">letter sent</span>`,x:m.x});
    else items.push({t:m.t,c:'msg player',h:`<b>${esc(b.name||'The player')}</b> wrote`,x:m.x});
  }
  for(const e of log)items.push(e.k==='n'?{t:+e.t||0,c:'note',h:`<span aria-hidden="true">🔒</span> <b>${esc(who(e.by))}</b> · private note`,x:e.x}:{t:+e.t||0,c:'ev',h:`<b>${esc(who(e.by))}</b> ${esc(e.x)}`});
  items.sort((x,y)=>x.t-y.t);
  const old=b.staff&&b.staff.notes&&!log.some(e=>e.k==='n')?`<li class="dk-e note"><p class="dk-e-h"><span aria-hidden="true">🔒</span> <b>Private notes from before</b></p><p class="dk-e-x">${esc(b.staff.notes)}</p></li>`:'';
  return `<section class="dk-tl dk-conv" aria-label="Timeline"><h3 class="dk-h3">Timeline</h3>
    <ol class="dk-tl-l">${old}${items.map(e=>`<li class="dk-e ${e.c}"><p class="dk-e-h">${e.h} · <span title="${esc(adminTime(e.t))}">${esc(rel(e.t))}</span></p>${e.x?`<p class="dk-e-x">${esc(e.x)}</p>`:''}</li>`).join('')}</ol>
    ${!th?`<p class="hint">${err?`${esc(err)} <button type="button" class="linkish" data-act="bt-open" data-id="${esc(b.id)}" data-staff="1">Try again</button>`:'Loading the conversation…'}</p>`:th.length?'':'<p class="hint">No messages yet.</p>'}</section>`;
}
/* one box for both: a reply the player gets as a letter, or a note only the staff read; and a status with it */
function dkComposer(b){
  const id=esc(b.id),mode=DESK.cm[b.id]||'reply',st=DESK.cst[b.id]||'',res=DESK.cres[b.id]||'fixed',fr=bgaFr(b);
  dkCannedLoad();
  const own=(DESK.canned||[]).map(c=>`<option value="c:${esc(c.id)}">${esc(c.ti)}</option>`).join('');
  return `<section class="dk-comp" aria-label="Write">
    <div class="dk-seg" role="radiogroup" aria-label="What to write">${[['reply',fr?'Reply to the tester':'Reply to the player'],['note','Private note']].map(([k,l])=>`<button type="button" role="radio" class="dk-seg-b" data-act="dk-mode" data-m="${k}" data-id="${id}" aria-checked="${mode===k}">${l}</button>`).join('')}</div>
    <div class="row dk-comp-tools"><label class="sr-only" for="dk-can-${id}">Insert a saved reply</label><select class="input dk-can" id="dk-can-${id}" data-id="${id}"><option value="">Insert a saved reply…</option><optgroup label="Built in">${DK_CANNED.map((c,i)=>`<option value="b:${i}">${esc(c[0])}</option>`).join('')}</optgroup>${own?`<optgroup label="The team’s own">${own}</optgroup>`:''}</select></div>
    <label class="sr-only" for="dk-cx-${id}">${mode==='note'?'Private note':'Reply'}</label>
    <textarea class="input dk-cx${mode==='note'?' is-note':''}" id="dk-cx-${id}" data-id="${id}" rows="4" maxlength="${mode==='note'?4000:2000}" placeholder="${mode==='note'?'Only the staff read this.':'The player gets this as a letter, and reads it on their Report a bug page.'}">${esc(DESK.rd[b.id]||'')}</textarea>
    <div class="row dk-comp-st"><label for="dk-cst-${id}">and set the status to</label><select class="input dk-cst" id="dk-cst-${id}" data-id="${id}"><option value="">${esc(BG_ST[b.st]||b.st)} (as it is)</option>${Object.entries(BG_ST).filter(([k])=>k!==b.st&&dkStHand(k,'')).map(([k,l])=>`<option value="${k}"${st===k?' selected':''}>${esc(l)}</option>`).join('')}</select>
      ${st==='fixed'||st==='closed'?`<label for="dk-res-${id}">Resolution</label><select class="input dk-res" id="dk-res-${id}" data-id="${id}">${Object.entries(DK_RES).map(([k,l])=>`<option value="${k}"${res===k?' selected':''}>${esc(l)}</option>`).join('')}</select>`:''}</div>
    ${st==='fixed'&&mode==='note'?'<p class="hint">A fixed ticket tells the player what was done: write it as a reply, or the note already on their page goes with it.</p>':''}
    ${st==='fixed'?(dkPrOf(b)?`<p class="hint dk-train-h">Fixed by pull request #${dkPrOf(b)}: sending checks with GitHub that it is merged. Then the ticket goes On train and the player is told when the fix reaches the game (the next train: ${esc(adminTime(dkNextSlot(Date.now())))}); after that deploy it becomes Resolved by itself.</p>`:'<p class="hint dk-train-h">No pull request linked (Fixed by, at the side): the ticket is Resolved at once.</p>'):''}
    <div class="row"><button type="button" class="btn small" data-act="dk-send" data-id="${id}"${DESK.busy[b.id]?' disabled':''}>${DESK.busy[b.id]?'Sending…':mode==='note'?(st?'Save the note and set the status':'Save the note'):(st?'Send and set the status':'Send the reply')}</button></div>
    <details class="dk-can-mgr"><summary>The team’s saved replies</summary>${DESK.canErr?`<p class="err">${esc(DESK.canErr)}</p>`:''}
      ${(DESK.canned||[]).length?`<ul class="dk-can-l">${DESK.canned.map(c=>`<li><b>${esc(c.ti)}</b> <span class="hint">${esc(c.x.slice(0,120))}</span> <button type="button" class="linkish adm-danger" data-act="dk-can-del" data-cid="${esc(c.id)}">Remove</button></li>`).join('')}</ul>`:'<p class="hint">None yet. {player}, {ticket} and {title} are filled in when one is used.</p>'}
      <label class="admh-lbl" for="dk-can-ti">Name</label><input class="input" id="dk-can-ti" maxlength="60" value="${esc(DESK.canTi)}" autocomplete="off">
      <label class="admh-lbl" for="dk-can-x">Text</label><textarea class="input" id="dk-can-x" rows="3" maxlength="2000">${esc(DESK.canX)}</textarea>
      <div class="row"><button type="button" class="btn ghost small" data-act="dk-can-add">Save for the team</button></div></details>
  </section>`;
}
function dkShot(b){
  if(!b.img)return '';const id=esc(b.id),img=BGA.img[b.id];
  if(img==null)setTimeout(()=>{if(BGA.img[b.id]==null)bgaShot(b.id);},0);
  return `<div class="bga-shot dk-shot${DESK.big===b.id?' big':''}">${typeof img==='string'?`<button type="button" class="dk-shot-b" data-act="dk-shot-big" data-id="${id}" aria-label="${DESK.big===b.id?'Make the screenshot smaller':'Show the screenshot larger'}"><img src="${esc(img)}" alt="The player’s screenshot"></button><a class="linkish small" href="${esc(img)}" target="_blank" rel="noopener">Open it in a new tab</a>`
    :img===0?`<p class="hint">The screenshot could not be loaded. <button type="button" class="linkish" data-act="bga-shot" data-id="${id}">Try again</button></p>`
    :'<p class="hint">Loading the screenshot…</p>'}</div>`;
}
/* the open ticket: a header bar with its number, title, status, priority and owner, one row of actions, then the
   report, its screenshot, its technical details and the conversation, with its properties at the side */
function bgaItem(b){
  const id=esc(b.id),fr=bgaFr(b),c=dkCtx(),own=dkOwn(b),rows=DESK.rows||[],i=rows.findIndex(x=>x.id===b.id);
  const staffOpts=dkStaffIds().map(u=>`<option value="${esc(u)}"${u===own?' selected':''}>${esc(u===S.uid?'You ('+(dkWho2(u))+')':dkWho(u))}</option>`).join('');
  return `<article class="dk-tk adm-rep${fr?' fr-bug-rep':''}">
    <div class="dk-tk-nav"><button type="button" class="btn ghost small dk-back" data-act="dk-close" title="Esc"><span aria-hidden="true">←</span> Back to ${esc(dkBackTo())}</button>${i>=0?`<span class="hint dk-pos">${i+1} of ${rows.length}</span><button type="button" class="btn ghost small" data-act="dk-step" data-d="-1" aria-label="Previous ticket" title="Previous ticket (k)"${i<=0?' disabled':''}>↑</button><button type="button" class="btn ghost small" data-act="dk-step" data-d="1" aria-label="Next ticket" title="Next ticket (j)"${i>=rows.length-1?' disabled':''}>↓</button>`:''}<button type="button" class="btn ghost small dk-x" data-act="dk-close" aria-label="Close the ticket" title="Close (Esc)">×</button></div>
    ${DESK.help?dkHelp():''}
    <header class="dk-tk-h"><p class="dk-tk-id"><span class="dk-id">${esc(bgTicketId(b.id))}</span>${fr?' <span class="chip fr-bug-tag">Forbidden Reach</span>':''}</p>
      <h2 class="bga-ti" id="dk-tk-ti" tabindex="-1">${esc(b.ti||'(no title)')}</h2>
      <p class="dk-pills adm-rep-h">${dkStPill(b)} ${dkPriPill(b,true)} <span class="dk-own-l">${own?'Owner: <b>'+esc(dkWho(own))+'</b>':'No owner yet'}</span>${b.responseAt?' <span class="dk-tag">Player replied</span>':''}</p><p class="dk-peers" id="dk-peers" aria-live="polite">${dkPeersHtml(b.id)}</p></header>
    <div class="dk-acts" role="toolbar" aria-label="Ticket actions">
      <button type="button" class="btn small" data-act="dk-write" data-m="reply" data-id="${id}">Reply</button>
      <button type="button" class="btn ghost small" data-act="dk-write" data-m="note" data-id="${id}">Private note</button>
      ${own===S.uid?'':`<button type="button" class="btn ghost small" data-act="dk-take" data-id="${id}">Take it</button>`}
      ${b.st==='fixed'||b.st==='train'?'':`<button type="button" class="btn ghost small" data-act="dk-write" data-m="reply" data-st="fixed" data-id="${id}">Resolve</button>`}
      ${b.st==='closed'?'':`<button type="button" class="btn ghost small" data-act="dk-write" data-m="reply" data-st="closed" data-id="${id}">Close</button>`}
      <details class="dk-more"><summary class="btn ghost small">More</summary><div class="dk-more-b">
        <button type="button" class="btn ghost small" data-act="dk-copy" data-id="${id}">Copy for Claude</button>
        ${fr?'':`<button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${esc(b.by)}">Inspect the player</button><button type="button" class="btn ghost small" data-act="kba-from" data-id="${id}">Add to known bugs</button>`}
        ${S.isOwner?`<button type="button" class="btn ghost small adm-danger" data-act="bga-del" data-id="${id}">Delete the ticket</button>`:''}</div></details></div>
    ${BGA.act?`<p class="hint dk-act" role="status">${esc(BGA.act)}</p>`:''}
    ${BGA.ask===b.id?`<div class="adm-ask"><p>Delete this report for good, with its screenshot? The player no longer sees it either.</p><div class="row"><button type="button" class="btn danger small" data-act="bga-del-yes" data-id="${id}">Yes, delete</button><button type="button" class="btn ghost small" data-act="bga-del-no">Cancel</button></div></div>`:''}
    ${dkCopyBox(b)}
    <div class="dk-tk-b"><div class="dk-tk-main">
      <p class="hint">${esc(bgWhereLabel(b.where))} · ${esc(BG_OFTEN[b.often]||'')} · reported ${esc(rel(b.t))}${b.ut?` · changed ${esc(rel(b.ut))}`:''}</p>
      ${dkOldHtml(b)}
      <blockquote class="adm-quote">${esc(b.x)}</blockquote>
      ${dkShot(b)}
      <details class="bga-env"><summary>Technical details</summary><dl>${bgEnvRows(b.env).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>
      ${dkTimeline(b)}
      ${dkComposer(b)}
    </div>
    <aside class="dk-side" aria-label="Ticket details"><dl class="dk-props">
      <dt><label for="dk-st-${id}">Status</label></dt><dd><div class="dk-st-q"><select class="input dk-st-sel dk-keep" id="dk-st-${id}">${Object.entries(BG_ST).filter(([k])=>dkStHand(k,b.st)).map(([k,l])=>`<option value="${k}"${k===(DESK.sel['dk-st-'+b.id]||b.st)?' selected':''}>${esc(l)}</option>`).join('')}</select><button type="button" class="btn ghost small" data-act="dk-st-set" data-id="${id}">Set</button></div></dd>
      ${b.staff&&DK_RES[b.staff.res]&&(b.st==='fixed'||b.st==='closed'||b.st==='train')?`<dt>Resolution</dt><dd>${esc(DK_RES[b.staff.res])}</dd>`:''}
      ${dkTrainProps(b)}
      <dt><label for="dk-pri-${id}">Priority</label></dt><dd><select class="input dk-pri" id="dk-pri-${id}" data-id="${id}">${['Unspecified',...DK_PRI].map(p=>`<option value="${p}"${dkPri(b)===p?' selected':''}>${p==='Unspecified'?'None':p}</option>`).join('')}</select></dd>
      ${dkImpUrg(b)}
      <dt><label for="dk-own-${id}">Owner</label></dt><dd><select class="input dk-own" id="dk-own-${id}" data-id="${id}"><option value="">Nobody yet</option>${staffOpts}</select>${!own&&b.staff&&b.staff.assignee?`<p class="hint">Earlier noted as: ${esc(b.staff.assignee)}</p>`:''}</dd>
      ${dkAreaProp(b,c)}
      <dt>How often</dt><dd>${esc(BG_OFTEN[b.often]||'Not given')}</dd>
      <dt>Reported</dt><dd>${esc(adminTime(b.t))}</dd>
      <dt>Last change</dt><dd>${esc(rel(dkLast(b)))}</dd>
      ${dkClockProps(b,c.now)}</dl>
      <h3 class="dk-h3">${fr?'On the tester’s page':'On the player’s page'}</h3><p class="hint dk-pnote">${b.note?esc(b.note):'No note from the team yet.'}</p>
      ${fr?`<p class="hint">${b.kid?'On the Reach’s own known bugs, which its testers see beside their form.':'Replies and status changes are sent in a system letter inside the Reach. Confirming it lists it on the Reach’s own known bugs, never on the public list.'}</p>`:''}
      <h3 class="dk-h3">Reporter</h3>${fr?`<p class="hint"><b>${esc(b.name||'No test nation yet')}</b> · a test nation of the Forbidden Reach · test account <code>${esc(String(b.by||'').slice(0,8))}…</code></p>`:`<p class="hint">${admhWho(b)}</p>`}${dkReporter(b,BGA.list||[])}
      ${fr?'':`<h3 class="dk-h3">Known bug</h3>${b.kid?`<p class="hint">Linked to: ${esc(((KB.list||[]).find(k=>k.id===b.kid)||{}).ti||b.kid)} · ${(BGA.list||[]).filter(x=>x.kid===b.kid).length} linked tickets loaded</p>`
        :`<div class="row"><label class="sr-only" for="bga-link-${id}">Link to a known bug</label><select class="input dk-keep" id="bga-link-${id}"><option value="">Choose a known bug</option>${(KB.list||[]).map(k=>`<option value="${esc(k.id)}"${DESK.sel['bga-link-'+b.id]===k.id?' selected':''}>${esc(k.ti)}</option>`).join('')}</select><button type="button" class="btn ghost small" data-act="bga-link" data-id="${id}">Link duplicate</button></div>`}`}
      ${dkSimHtml(b)}
    </aside></div></article>`;
}
function dkWho2(u){const w=typeof stfWho==='function'?stfWho(u):null;return w&&w.name?w.name:'this account';}

/* opening, moving between and closing tickets */
function dkOpenTk(id,focus){
  const b=(BGA.list||[]).find(x=>x.id===id);if(!b)return;const fresh=DESK.open!==id;
  if(fresh)DESK.sel={};DESK.open=id;DESK.last=id;DESK.flash='';dkInboxDone(id);BGA.act='';BGA.ask='';dkMarkSeen(b);render();
  const h=document.getElementById('dk-tk-ti');if(h&&focus!==false)h.focus({preventScroll:true});
  /* another ticket starts at its top; the same one keeps its place */
  if(fresh)for(const s of document.querySelectorAll('.dk-pane,.dk-tk-main,.dk-side'))s.scrollTop=0;
}
function dkStep(d){
  const rows=DESK.rows||[];if(!rows.length)return;
  const i=rows.findIndex(x=>x.id===DESK.open),n=i<0?(d>0?0:rows.length-1):Math.max(0,Math.min(rows.length-1,i+d));
  if(rows[n]&&rows[n].id!==DESK.open)dkOpenTk(rows[n].id);
}
/* Back: the window closes on the ticket's own row (or card), brought into view, focused and lit for a moment */
function dkClose(){
  const id=DESK.open;DESK.open='';DESK.big='';DESK.flash=id;clearTimeout(DESK.flashT);DESK.flashT=setTimeout(()=>{DESK.flash='';},2000);render();if(!id)return;
  const q=CSS.escape(id),r=document.querySelector(`.dk-r[data-id="${q}"] .dk-ti,.dk-card[data-id="${q}"] .dk-card-ti`);if(!r)return;
  r.focus({preventScroll:true});const row=r.closest('.dk-r,.dk-card');if(row&&row.scrollIntoView)row.scrollIntoView({block:'nearest'});
}
/* the owner, priority and resolution (bugStaff/<id>, staff only); ev, when given, goes on the ticket's log */
const dkLogAdd=(b,it)=>{if(!it||typeof it!=='object')return;const log=(b.staff&&Array.isArray(b.staff.log))?b.staff.log:[];b.staff=Object.assign({},b.staff,{log:log.concat([it]).slice(-300)});BUG_THREAD.staff[b.id]=b.staff;};
async function dkStaff(id,patch,msg,ev){
  const b=(BGA.list||[]).find(x=>x.id===id);if(!b)return;
  try{const api=await bgApi();if(!api)throw new Error('offline');const it=await api.staffSave(id,patch,ev?{k:'e',x:ev}:null);
    b.staff=Object.assign({},b.staff,patch);BUG_THREAD.staff[id]=b.staff;dkLogAdd(b,it);BGA.act=msg||'Saved.';
    if(patch.own&&patch.own!==S.uid)dkInboxSend(patch.own,{k:'own',tk:id,ti:b.ti||'',x:''});}
  catch(e){BGA.act='That did not work: '+dkErrSay(e)+'.';}
  render();
}
const dkPriEv=p=>p==='Unspecified'?'took the priority off':'set the priority to '+p;
const dkOwnEv=u=>!u?'took the owner off':u===S.uid?'took the ticket':'gave the ticket to '+dkWho(u);
/* what went wrong, for the desk: the code, and the words beside it when they say more. The reports API gives an error
   without a code of its own the code unavailable, so its words were the only clue, and the desk showed the code alone
   (12 December 2026, VIT-FBFXN: "That did not work: unavailable."). Unavailable is also the tab's own copy of the
   database gone: a reload brings it back */
function dkErrSay(e){
  const c=String((e&&e.code)||''),m=String((e&&e.message)||'').trim().replace(/[.\s]+$/,'').slice(0,200);
  const say=c?(m&&m!==c&&m!==(e&&e.firebaseCode)?`${c} (${m})`:c):(m||'unknown error');
  return c==='unavailable'?say+'. Reload the page, then try again':say;
}
/* the composer's send: a reply (a letter to the player), a private note, and a status with either. A reply with a
   status is the status's note, so the player gets one letter, not two. */
async function dkSend(id){
  const b=(BGA.list||[]).find(x=>x.id===id);if(!b||DESK.busy[id])return;
  const mode=DESK.cm[id]||'reply',st=BG_ST[DESK.cst[id]]?DESK.cst[id]:'',res=DK_RES[DESK.cres[id]]?DESK.cres[id]:'fixed';
  const box=document.getElementById('dk-cx-'+id),x=String(box?box.value:DESK.rd[id]||'').trim();
  const ask=(m,toReply)=>{BGA.act=m;if(toReply)DESK.cm[id]='reply';render();dkFocus('dk-cx-'+id);};
  if(!x&&!st)return ask(mode==='note'?'Write the note first.':'Write the reply first.');
  const note=mode==='reply'&&x?x:String(b.note||'').trim();
  if(st&&mode==='reply'&&x.length>1000)return ask('With a status the reply is the player’s note too, so it can be 1,000 characters at most.');
  /* part 4: with a pull request linked, Resolve asks GitHub first. Not merged: refused. Merged: On train, with the time
     the fix reaches the game; already in the game: Resolved */
  let train=null,go=st;
  if(st==='fixed'&&b.st!=='fixed'&&b.st!=='train'&&dkPrOf(b)){
    DESK.busy[id]=true;BGA.act=`Asking GitHub whether pull request #${dkPrOf(b)} is merged…`;render();
    train=await dkTrainCheck(b,Date.now());DESK.busy[id]=false;
    if(train.err)return ask(train.err);
    if(!train.live)go='train';
  }
  if(st==='fixed'&&b.st!=='fixed'&&!note&&!train)return ask('Tell the player what was done: write it as a reply, which goes with the Resolved status.',true);
  if(st==='waiting'&&b.st!=='waiting'&&!note)return ask('Tell the player what you need from them: write it as a reply, which goes with the status.',true);
  DESK.busy[id]=true;BGA.act='';render();
  try{const api=await bgApi();if(!api)throw new Error('offline');
    if(mode==='note'&&x){dkLogAdd(b,await api.staffSave(id,{},{k:'n',x}));dkMention(b,x);}
    /* answering a ticket nobody owns makes it yours */
    if(!dkOwn(b)&&(mode==='reply'||st)){const it=await api.staffSave(id,{own:S.uid},{k:'e',x:'took the ticket by answering it'});b.staff=Object.assign({},b.staff,{own:S.uid});dkLogAdd(b,it);}
    if(st){
      const sn=go==='fixed'&&train&&!note?'The fix is in the game now.':note;
      await api.set(id,go,sn,go==='train'?{eta:train.eta,pm:train.pm}:null);
      if(go==='train'){const it=await api.staffSave(id,{res,dep:''},{k:'e',x:`put it on the train: pull request #${dkPrOf(b)} is merged, in the game ${adminTime(train.eta)}; resolution ${DK_RES[res]}`});b.staff=Object.assign({},b.staff,{res,dep:''});dkLogAdd(b,it);}
      else if(go==='fixed'||go==='closed'){const it=await api.staffSave(id,{res},{k:'e',x:'set the resolution: '+DK_RES[res]});b.staff=Object.assign({},b.staff,{res});dkLogAdd(b,it);}
      Object.assign(b,{st:go,note:sn,ut:Date.now(),responseAt:0},go==='train'?{eta:train.eta,pm:train.pm}:{});KB.list=null;kbLoad();
      BGA.act=go==='train'?`“${b.ti}” is now On train: the fix reaches the game ${adminTime(train.eta)}, and ${b.name||'the player'} was told${train.soon?' (a hotfix or [deploy now]: within minutes)':''}.`
        :`“${b.ti}” is now marked ${BG_ST[go]}${mode==='reply'&&x?', with your reply':''}${mode==='note'&&x?', and your note was saved':''}${train&&train.live?' (its pull request is already in the game)':''}.`;
    }else if(mode==='reply'){await api.reply(id,x,true);b.responseAt=0;b.ut=Date.now();BGA.act=`Your reply was sent: ${b.name||'the player'} gets it as a letter.`;}
    else BGA.act='The private note was saved.';
    delete DESK.rd[id];delete DESK.cst[id];delete DESK.cres[id];if(box)box.value='';
    try{BUG_THREAD.threads[id]=await api.thread(id);}catch(e){}
    if(st)bgaLoad();
  }catch(e){BGA.act='That did not work: '+dkErrSay(e)+'.';}
  DESK.busy[id]=false;if(BGA.list&&!BGA.more)BGA.n=BGA.list.filter(x=>x.st==='new').length;render();
}
/* Reply, Private note, Resolve and Close: the composer, set for it */
function dkWrite(id,m,st){
  DESK.cm[id]=m==='note'?'note':'reply';if(st&&BG_ST[st])DESK.cst[id]=st;
  render();dkFocus('dk-cx-'+id);
}
async function dkCanAdd(){
  const ti=document.getElementById('dk-can-ti'),x=document.getElementById('dk-can-x');
  const t=String(ti?ti.value:'').trim().slice(0,60),v=String(x?x.value:'').trim().slice(0,2000);
  if(!t||!v){DESK.canTi=t;DESK.canX=v;DESK.canErr='Give the saved reply a name and a text.';render();return;}
  const id='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  try{await S.db.doc('deskCanned/'+id).set({ti:t,x:v,by:S.uid,t:Date.now()});DESK.canTi='';DESK.canX='';DESK.canErr='';DESK.cannedAt=0;BGA.act=`“${t}” was saved for the team.`;}
  catch(e){DESK.canTi=t;DESK.canX=v;DESK.canErr='It could not be saved: '+((e&&e.code)||'unknown error')+'.';}
  render();const d=document.querySelector('.dk-can-mgr');if(d)d.open=true;
}
async function dkCanDel(cid){
  try{await S.db.doc('deskCanned/'+cid).delete();DESK.canned=(DESK.canned||[]).filter(c=>c.id!==cid);BGA.act='The saved reply was removed.';}
  catch(e){DESK.canErr='It could not be removed: '+((e&&e.code)||'unknown error')+'.';}
  render();const d=document.querySelector('.dk-can-mgr');if(d)d.open=true;
}
const dkFocus=id=>{const el=document.getElementById(id);if(el){el.focus();if(el.scrollIntoView)el.scrollIntoView({block:'center'});}};

/* ── hooks ── */
document.addEventListener('click',e=>{
  if(S.view!=='admin-bugs'||!dkSee())return;
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='dk-open'){if(e.target.closest('input,select,textarea,a,details'))return;dkOpenTk(el.dataset.id);return;}
  if(a==='dk-view'){DESK.view=DK_VIEWS.some(v=>v.k===el.dataset.v)?el.dataset.v:'open';dkPrefsSave();render();return;}
  if(a==='dk-sort'){const k=el.dataset.k;if(DESK.sort===k)DESK.dir=-DESK.dir;else{DESK.sort=k;DESK.dir=k==='ut'?-1:1;}dkPrefsSave();render();return;}
  if(a==='dk-close'){dkClose();return;}
  if(a==='dk-step'){dkStep(+el.dataset.d||1);return;}
  if(a==='dk-help'){DESK.help=!DESK.help;render();return;}
  if(a==='dk-go'){dkFocus(el.dataset.to);return;}
  if(a==='dk-take'){dkStaff(el.dataset.id,{own:S.uid},'You own this ticket now.',dkOwnEv(S.uid));return;}
  if(a==='dk-write'){dkWrite(el.dataset.id,el.dataset.m,el.dataset.st);return;}
  if(a==='dk-mode'){const t=document.getElementById('dk-cx-'+el.dataset.id);if(t)DESK.rd[el.dataset.id]=t.value;DESK.cm[el.dataset.id]=el.dataset.m==='note'?'note':'reply';render();dkFocus('dk-cx-'+el.dataset.id);return;}
  if(a==='dk-send'){dkSend(el.dataset.id);return;}
  if(a==='dk-can-add'){dkCanAdd();return;}
  if(a==='dk-can-del'){dkCanDel(el.dataset.cid);return;}
  if(a==='dk-st-set'){const id=el.dataset.id,s=document.getElementById('dk-st-'+id),b=(BGA.list||[]).find(x=>x.id===id);if(!s||!b||s.value===b.st)return;delete DESK.sel[s.id];
    /* Fixed, Closed and Waiting go through the composer (a reply or a resolution with them); the rest at once */
    if(['fixed','closed','waiting'].includes(s.value)){dkWrite(id,'reply',s.value);BGA.act=s.value==='waiting'?'Write the player what you need, then send.':'Choose the resolution, write the player a word if you like, then send.';render();dkFocus('dk-cx-'+id);return;}
    bgaAct('bga-st',id,s.value);return;}
  if(a==='dk-shot-big'){DESK.big=DESK.big===el.dataset.id?'':el.dataset.id;render();return;}
  if(a==='kba-from'){DESK.view='known';DESK.open='';render();const i=document.getElementById('kba-ti');if(i){i.focus();if(i.scrollIntoView)i.scrollIntoView({block:'center'});}}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||S.view!=='admin-bugs'||!dkSee())return;
  if(t.classList.contains('dk-pri')){dkStaff(t.dataset.id,{priority:t.value},t.value==='Unspecified'?'The priority was taken off.':'Priority: '+t.value+'.',dkPriEv(t.value));return;}
  if(t.classList.contains('dk-own')){dkStaff(t.dataset.id,{own:t.value},t.value?(t.value===S.uid?'You own this ticket now.':dkWho(t.value)+' owns this ticket now.'):'The ticket has no owner now.',dkOwnEv(t.value));return;}
  if(t.classList.contains('dk-cst')){DESK.cst[t.dataset.id]=t.value;const x=document.getElementById('dk-cx-'+t.dataset.id);if(x)DESK.rd[t.dataset.id]=x.value;render();document.getElementById('dk-cst-'+t.dataset.id)?.focus();return;}
  if(t.classList.contains('dk-res')){DESK.cres[t.dataset.id]=t.value;return;}
  if(t.classList.contains('dk-can')){const id=t.dataset.id,v=t.value,b=(BGA.list||[]).find(x=>x.id===id);t.value='';if(!v||!b)return;
    const c=v[0]==='b'?DK_CANNED[+v.slice(2)]:null,own=v[0]==='c'?(DESK.canned||[]).find(x=>x.id===v.slice(2)):null,text=c?c[1]:own?own.x:'';if(!text)return;
    const x=document.getElementById('dk-cx-'+id);if(!x)return;const add=dkFill(text,b);x.value=x.value.trim()?x.value.replace(/\s+$/,'')+'\n\n'+add:add;DESK.rd[id]=x.value;x.focus();return;}
  if(t.classList.contains('dk-keep')){DESK.sel[t.id]=t.value;return;}
  if(t.classList.contains('dk-colck')){const on=[...document.querySelectorAll('.dk-colck')].filter(x=>x.checked).map(x=>x.value);DESK.cols=DK_COLS.filter(x=>!x.fixed&&on.includes(x.k)).map(x=>x.k);dkPrefsSave();render();const d=document.querySelector('.dk-colpick');if(d)d.open=true;}
});
document.addEventListener('input',e=>{
  const t=e.target;if(!t||S.view!=='admin-bugs')return;
  if(t.id==='dk-q'){DESK.q=t.value.slice(0,200);const L=BGA.list||[],c=dkCtx(),rows=dkRows(L,c);DESK.rows=rows;const tb=document.getElementById('dk-rows');if(tb)tb.innerHTML=dkRowsHtml(rows,c);const n=document.getElementById('dk-count');if(n)n.textContent=dkCountText(rows.length);return;}
  if(t.classList.contains('dk-cx')){DESK.rd[t.dataset.id]=t.value;dkPresence();}
});
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='dk-search'){e.preventDefault();const r=document.querySelector('#dk-rows .dk-r');if(r)dkOpenTk(r.dataset.id);}});
document.addEventListener('keydown',e=>{
  if(S.view!=='admin-bugs'||!dkSee()||e.ctrlKey||e.metaKey||e.altKey)return;
  const t=e.target,typing=t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable);
  /* the ticket's window keeps Tab inside it */
  if(e.key==='Tab'&&DESK.open){dkTrap(e);return;}
  if(typing){if(e.key==='Escape'&&t.id==='dk-q'){t.blur();e.preventDefault();}
    /* in the window, Esc leaves the box first (its draft is kept), and a second Esc goes back to the list */
    else if(e.key==='Escape'&&DESK.open&&t.closest&&t.closest('.dk-win')){const h=document.getElementById('dk-tk-ti');if(h){h.focus({preventScroll:true});e.preventDefault();}}
    return;}
  if(document.querySelector('dialog[open]:not(.adm-sidebar)'))return;
  const k=e.key,id=DESK.open;let used=true;
  if(k==='/')dkFocus('dk-q');
  else if(k==='j'||k==='k')dkStep(k==='j'?1:-1);
  else if(k==='?'){DESK.help=!DESK.help;render();}
  else if(k==='Escape'&&id)dkClose();
  else if(!id)used=false;
  else if(k==='r')dkWrite(id,'reply');
  else if(k==='n')dkWrite(id,'note');
  else if(k==='a')dkStaff(id,{own:S.uid},'You own this ticket now.',dkOwnEv(S.uid));
  else if(/^[1-4]$/.test(k))dkStaff(id,{priority:DK_PRI[+k-1]},'Priority: '+DK_PRI[+k-1]+'.',dkPriEv(DK_PRI[+k-1]));
  else if(k==='e')dkWrite(id,'reply','fixed');
  else used=false;
  if(used)e.preventDefault();
});
function dkTrap(e){
  const w=document.querySelector('.dk-win .dk-pane');if(!w)return;
  const f=[...w.querySelectorAll('button:not([disabled]):not([tabindex="-1"]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),summary,a[href],[tabindex="0"]')].filter(x=>x.getClientRects().length);
  const a=document.activeElement,i=f.indexOf(a);if(!f.length||(i<0&&w.contains(a)))return;
  if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&(i<0||i===f.length-1)){e.preventDefault();f[0].focus();}
}
/* Needs attention opens the ticket it lists */
triOpen=(f=>function(r){if(r&&r.k==='bug'&&r.id)DESK.open=r.id;return f.apply(this,arguments);})(triOpen);
go=(f=>function(v){if(v==='admin-bugs'&&S.view!=='admin-bugs'){DESK.rd={};DESK.nd={};DESK.cst={};DESK.cres={};}return f.apply(this,arguments);})(go);
/*@lazy-end*/

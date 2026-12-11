/* ───────── The bug desk (11 December 2026, docs/bug-desk.md) ─────────
   The admin portal's Bug reports page as a service desk, laid out the way IT service desks such as Halo ITSM are:
   saved views with their counts on the left, one compact table of tickets, and the ticket a click opens beside it (on
   a narrow screen, in place of the table). The reports themselves, their conversation, the known bugs and every letter
   to the player work as before (0590: BGA, bgaLoad, bgaAct, btAction, kbaSection; src/shim.js bugsApi).
   Part 1 of 5, the look: each ticket has an owner taken from the staff list (bugStaff/<id>.own) beside its priority;
   each admin's view, sort and columns are kept in deskPrefs/<uid>; the search understands fields (is:new pri:high
   area:map owner:me from:reach has:shot has:reply); j/k, r, n, a, 1-4, e, / and ? work from the keyboard. */
const DESK={open:'',view:'open',q:'',sort:'pri',dir:1,cols:null,help:false,big:'',rows:[],prefsAt:0,touched:false,saveT:0,seen:null,rd:{},nd:{},sel:{}};

/* ── the desk's sums (test/bug-desk.test.mjs runs this part as written) ── */
const DK_PRI=['Urgent','High','Normal','Low'];
const DK_PRI_WORD={urgent:'Urgent',high:'High',normal:'Normal',low:'Low',none:'Unspecified',unspecified:'Unspecified'};
const DK_ST_ORDER=['new','investigating','waiting','seen','progress','fixed','closed'];
const DK_IS={new:'new',investigating:'investigating',waiting:'waiting',confirmed:'seen',seen:'seen',progress:'progress',fixed:'fixed',closed:'closed'};
const dkPri=b=>{const p=b&&b.staff&&b.staff.priority;return DK_PRI.includes(p)?p:'Unspecified';};
const dkOwn=b=>String((b&&b.staff&&b.staff.own)||'');
const dkOpen=b=>!!b&&!['fixed','closed','resolved'].includes(b.st);
const dkLast=b=>Math.max(b.t||0,b.ut||0,b.responseAt||0);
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
  if(P.area.length){const a=(String(b.where||'')+' '+String(c.area(b.where)||'')).toLowerCase();if(!P.area.some(x=>a.includes(x)))return false;}
  if(P.owner.length){const o=dkOwn(b);if(!P.owner.some(x=>x==='me'?!!o&&o===c.me:x==='none'||x==='nobody'?!o:!!o&&String(c.who(o)||'').toLowerCase().includes(x)))return false;}
  if(P.from.length&&!P.from.some(x=>/^(reach|fr|forbidden)/.test(x)?!!b.fr:/^real/.test(x)?!b.fr:false))return false;
  for(const h of P.has)if(/^(shot|screenshot|picture|img|image)$/.test(h)?!b.img:/^repl/.test(h)?!b.responseAt:/^note/.test(h)?!(b.staff&&b.staff.notes):/^known/.test(h)?!b.kid:true)return false;
  if(P.w.length){const hay=[b.id,b.ti,b.x,b.name,b.where,c.area(b.where),c.who(dkOwn(b)),b.staff&&b.staff.assignee].join(' ').toLowerCase();if(!P.w.every(w=>hay.includes(w)))return false;}
  return true;
}
function dkSortKey(b,k,c){
  if(k==='id')return String(b.id);
  if(k==='ti')return String(b.ti||'').toLowerCase();
  if(k==='st')return DK_ST_ORDER.indexOf(b.st);
  if(k==='pri'){const i=DK_PRI.indexOf(dkPri(b));return i<0?9:i;}
  if(k==='own')return String(c.who(dkOwn(b))||'~').toLowerCase();
  if(k==='area')return String(c.area(b.where)||'~').toLowerCase();
  if(k==='src')return b.fr?1:0;
  if(k==='age')return b.t||0;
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
  {k:'area',l:'Area',on:true,v:(b,c)=>esc(c.area(b.where))},
  {k:'src',l:'From',on:false,v:b=>b.fr?'Forbidden Reach':'Real regions'},
  {k:'age',l:'Age',on:true,v:(b,c)=>`<span title="${esc(adminTime(b.t))}">${esc(dkAge(b.t,c.now))}</span>`},
  {k:'ut',l:'Last change',on:false,v:b=>esc(rel(dkLast(b)))}];
const dkCols=()=>DK_COLS.filter(x=>x.fixed||(DESK.cols?DESK.cols.includes(x.k):x.on));
/* a ticket's age in the real world's time (tickets are real reports, the Reach's too), from the table's one now */
function dkAge(t,now){const d=now-(t||0);return d<3600e3?Math.max(1,Math.round(d/60e3))+' min':d<DAY?Math.round(d/3600e3)+' h':Math.round(d/DAY)+' d';}
const dkStPill=b=>`<span class="dk-pill dk-st-${esc(b.st)}">${esc(BG_ST[b.st]||b.st)}</span>`;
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
  const V=DK_VIEWS.find(v=>v.k===DESK.view)||DK_VIEWS[7],P=dkParse(DESK.q);
  return V.page?[]:dkSorted(L.filter(b=>V.f(b,c)&&dkMatch(b,P,c)),DESK.sort,DESK.dir,c);
}
function dkRowsHtml(rows,c){
  const cols=dkCols();
  if(!rows.length)return `<tr><td colspan="${cols.length}" class="hint dk-none">${(BGA.list||[]).length?'No tickets here.':'No bug reports yet. When a player sends one from the Report a bug page, it appears here.'}</td></tr>`;
  return rows.map(b=>{const id=esc(b.id),on=b.id===DESK.open;
    return `<tr class="dk-r${on?' on':''}${dkUnread(b)?' unread':''}${b.fr?' fr':''}" data-act="dk-open" data-id="${id}">${cols.map(x=>`<td class="dk-c-${x.k}">${x.k==='ti'
      ?`<button type="button" class="linkish dk-ti" data-act="dk-open" data-id="${id}"${on?' aria-current="true"':''}>${esc(b.ti||'(no title)')}</button>${b.responseAt?' <span class="dk-tag">Player replied</span>':''}${b.fr?' <span class="chip fr-bug-tag">Reach</span>':''}`
      :x.v(b,c)}</td>`).join('')}</tr>`;}).join('');
}
const dkCountText=n=>`${n} ${n===1?'ticket':'tickets'}${DESK.q?' match the search':''}`;
function dkListHtml(rows,c){
  const cols=dkCols();
  return `<form class="dk-bar" id="dk-search" role="search"><label class="sr-only" for="dk-q">Search tickets</label><input class="input" id="dk-q" type="search" placeholder="Search: words, VIT-…, is:new pri:high area:map owner:me" value="${esc(DESK.q)}" autocomplete="off" spellcheck="false">
    <details class="dk-colpick"><summary class="btn ghost small">Columns</summary><div class="dk-colpick-b">${DK_COLS.filter(x=>!x.fixed).map(x=>`<label><input type="checkbox" class="dk-colck" value="${x.k}"${cols.includes(x)?' checked':''}> ${esc(x.l)}</label>`).join('')}</div></details></form>
    <p class="hint dk-count" id="dk-count" aria-live="polite">${dkCountText(rows.length)}</p>
    <div class="dk-tw"><table class="dk-t"><thead><tr>${cols.map(x=>`<th scope="col" class="dk-c-${x.k}"${DESK.sort===x.k?` aria-sort="${DESK.dir>0?'ascending':'descending'}"`:''}><button type="button" class="dk-sort" data-act="dk-sort" data-k="${x.k}">${esc(x.l)}${DESK.sort===x.k?`<span aria-hidden="true">${DESK.dir>0?' ▲':' ▼'}</span>`:''}</button></th>`).join('')}</tr></thead>
    <tbody id="dk-rows">${dkRowsHtml(rows,c)}</tbody></table></div>`;
}
function dkViewsHtml(L,c){
  return `<nav class="dk-views" aria-label="Ticket views">${DK_VIEWS.map(v=>{const n=v.page?(v.n?v.n():''):L.filter(b=>v.f(b,c)).length;
    return `<button type="button" class="dk-v${v.warn&&n?' warn':''}" data-act="dk-view" data-v="${v.k}" aria-pressed="${DESK.view===v.k}"><span class="dk-v-l">${esc(v.l)}</span>${n===''?'':`<span class="dk-v-n">${n}</span>`}</button>`;}).join('')}</nav>`;
}
const DK_KEYS=[['j / k','Next or previous ticket'],['/','Search'],['r','Reply to the player'],['n','Private note'],['a','Take the ticket'],['1 to 4','Priority: Urgent, High, Normal, Low'],['e','Resolve (marks it fixed; the note to the player comes first)'],['Esc','Back to the list'],['?','Show or hide these keys']];
const dkHelp=()=>`<aside class="dk-keys" aria-label="Keyboard shortcuts"><p><b>Keyboard</b> (not while typing in a box)</p><dl>${DK_KEYS.map(([k,l])=>`<dt><kbd>${esc(k)}</kbd></dt><dd>${esc(l)}</dd>`).join('')}</dl></aside>`;

function bgaView(){
  if(!BGA.list&&!BGA.busy&&!BGA.err)bgaLoad();if(!KB.list&&!KB.busy&&!KB.err)kbLoad();dkPrefsLoad();
  const L=BGA.list,c=dkCtx(),V=DK_VIEWS.find(v=>v.k===DESK.view)||DK_VIEWS[7];
  const rows=L?dkRows(L,c):[];DESK.rows=rows;
  const tk=DESK.open&&L?L.find(b=>b.id===DESK.open):null;
  if(DESK.open&&L&&!tk&&!BGA.busy)DESK.open='';
  return admShell('admin-bugs',`
    <div class="dk-head"><div><p class="eyebrow">Admin portal · Support</p><h1 class="display">Bug reports</h1></div>
      <div class="dk-head-b"><button type="button" class="btn ghost small" data-act="bga-refresh"${BGA.busy?' disabled':''}>${BGA.busy?'Loading…':'Load again'}</button><button type="button" class="btn ghost small" data-act="dk-help" aria-expanded="${DESK.help}">Keyboard</button></div></div>
    <p class="lede dk-lede">Every bug and edict report is a ticket here. Each status change sends the player a letter; confirming one adds it to the known bugs.</p>
    ${BGA.err?`<p class="err">${esc(BGA.err)}</p>`:''}${BGA.frErr?`<p class="err">${esc(BGA.frErr)}</p>`:''}
    ${BGA.act?`<p class="hint dk-act" role="status">${esc(BGA.act)}</p>`:''}
    ${DESK.help?dkHelp():''}
    <div class="dk-wrap"><div class="dk${tk?' has-tk':''}${V.page?' is-page':''}">
      ${dkViewsHtml(L||[],c)}
      <section class="dk-list" aria-label="${esc(V.l)}">${V.page?V.page():!L?`<p class="hint">${BGA.busy?'Loading the bug reports…':''}</p>`:dkListHtml(rows,c)}</section>
      ${tk?`<section class="dk-pane" aria-label="Ticket ${esc(bgTicketId(tk.id))}">${bgaItem(tk)}</section>`:''}
    </div></div>
    ${BGA.more?`<p class="hint">Views and search cover the ${L.length} loaded reports. <button type="button" class="linkish" data-act="bga-more"${BGA.busy?' disabled':''}>Load older reports</button></p>`:''}`);
}

/* the conversation with the player, loaded when the ticket opens */
function dkThread(b){
  const id=esc(b.id),th=BUG_THREAD.threads[b.id],err=BUG_THREAD.errors[b.id];
  if(!th){if(!BUG_THREAD.busy[b.id]&&!err)setTimeout(()=>{if(!BUG_THREAD.threads[b.id]&&!BUG_THREAD.busy[b.id])btAction('bt-open',b.id,true);},0);
    return `<section class="dk-conv"><h3 class="dk-h3">Conversation with the player</h3><p class="hint">${err?`${esc(err)} <button type="button" class="linkish" data-act="bt-open" data-id="${id}" data-staff="1">Try again</button>`:'Loading the conversation…'}</p></section>`;}
  return `<section class="dk-conv"><h3 class="dk-h3">Conversation with the player</h3>
    ${th.length?`<ol class="dk-msgs">${th.map(m=>`<li class="dk-msg ${m.a==='s'?'staff':'player'}"><p class="dk-msg-h"><b>${m.a==='s'?'The Edictum Team':'Player'}</b> · <span title="${esc(adminTime(m.t))}">${esc(rel(m.t))}</span></p><p class="dk-msg-x">${esc(m.x)}</p></li>`).join('')}</ol>`:'<p class="hint">No messages yet.</p>'}
    <label class="admh-lbl" for="bt-reply-${id}">Reply to the player (they get it as a letter)</label><textarea class="input dk-rd" id="bt-reply-${id}" data-id="${id}" maxlength="2000" rows="3">${esc(DESK.rd[b.id]||'')}</textarea>
    <div class="row"><button type="button" class="btn small" data-act="bt-send" data-id="${id}" data-staff="1">Send reply</button></div>${err?`<p class="err">${esc(err)}</p>`:''}</section>`;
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
  const id=esc(b.id),fr=bgaFr(b),c=dkCtx(),own=dkOwn(b),note=b.id in BGA.dr?BGA.dr[b.id]:b.note,rows=DESK.rows||[],i=rows.findIndex(x=>x.id===b.id);
  const staffOpts=dkStaffIds().map(u=>`<option value="${esc(u)}"${u===own?' selected':''}>${esc(u===S.uid?'You ('+(dkWho2(u))+')':dkWho(u))}</option>`).join('');
  const notes=b.id in DESK.nd?DESK.nd[b.id]:(b.staff&&b.staff.notes)||'';
  return `<article class="dk-tk adm-rep${fr?' fr-bug-rep':''}">
    <div class="dk-tk-nav"><button type="button" class="btn ghost small dk-back" data-act="dk-close">← All tickets</button>${i>=0?`<span class="hint">${i+1} of ${rows.length}</span><button type="button" class="btn ghost small" data-act="dk-step" data-d="-1" aria-label="Previous ticket"${i<=0?' disabled':''}>↑</button><button type="button" class="btn ghost small" data-act="dk-step" data-d="1" aria-label="Next ticket"${i>=rows.length-1?' disabled':''}>↓</button>`:''}</div>
    <header class="dk-tk-h"><p class="dk-tk-id"><span class="dk-id">${esc(bgTicketId(b.id))}</span>${fr?' <span class="chip fr-bug-tag">Forbidden Reach</span>':''}</p>
      <h2 class="bga-ti" id="dk-tk-ti" tabindex="-1">${esc(b.ti||'(no title)')}</h2>
      <p class="dk-pills adm-rep-h">${dkStPill(b)} ${dkPriPill(b,true)} <span class="dk-own-l">${own?'Owner: <b>'+esc(dkWho(own))+'</b>':'No owner yet'}</span>${b.responseAt?' <span class="dk-tag">Player replied</span>':''}</p></header>
    <div class="dk-acts" role="toolbar" aria-label="Ticket actions">
      <button type="button" class="btn small" data-act="dk-go" data-to="bt-reply-${id}">Reply</button>
      <button type="button" class="btn ghost small" data-act="dk-go" data-to="dk-notes-${id}">Private note</button>
      ${own===S.uid?'':`<button type="button" class="btn ghost small" data-act="dk-take" data-id="${id}">Take it</button>`}
      ${b.st==='fixed'?'':`<button type="button" class="btn ghost small" data-act="bga-st" data-st="fixed" data-id="${id}">Resolve</button>`}
      ${b.st==='closed'?'':`<button type="button" class="btn ghost small" data-act="bga-st" data-st="closed" data-id="${id}">Close</button>`}
      <details class="dk-more"><summary class="btn ghost small">More</summary><div class="dk-more-b">
        ${fr?'':`<button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${esc(b.by)}">Inspect the player</button><button type="button" class="btn ghost small" data-act="kba-from" data-id="${id}">Add to known bugs</button>`}
        <button type="button" class="btn ghost small adm-danger" data-act="bga-del" data-id="${id}">Delete the ticket</button></div></details></div>
    ${BGA.ask===b.id?`<div class="adm-ask"><p>Delete this report for good, with its screenshot? The player no longer sees it either.</p><div class="row"><button type="button" class="btn danger small" data-act="bga-del-yes" data-id="${id}">Yes, delete</button><button type="button" class="btn ghost small" data-act="bga-del-no">Cancel</button></div></div>`:''}
    <div class="dk-tk-b"><div class="dk-tk-main">
      <p class="hint">${esc(bgWhereLabel(b.where))} · ${esc(BG_OFTEN[b.often]||'')} · reported ${esc(rel(b.t))}${b.ut?` · changed ${esc(rel(b.ut))}`:''}</p>
      <blockquote class="adm-quote">${esc(b.x)}</blockquote>
      ${dkShot(b)}
      <details class="bga-env"><summary>Technical details</summary><dl>${bgEnvRows(b.env).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>
      ${dkThread(b)}
      <section class="dk-status"><h3 class="dk-h3">Status, and the note the player reads</h3>
        <label class="admh-lbl" for="bga-n-${id}">${fr?'A note to the tester (required when marking fixed; sent in a system letter inside the Reach)':'A note to the player (required when marking fixed; sent in a system letter)'}</label>
        <textarea class="input admh-in bga-in" id="bga-n-${id}" data-id="${id}" rows="2" maxlength="1000">${esc(note)}</textarea>
        <div class="row"><label class="sr-only" for="dk-st-${id}">Status</label><select class="input dk-st-sel dk-keep" id="dk-st-${id}">${Object.entries(BG_ST).map(([k,l])=>`<option value="${k}"${k===(DESK.sel['dk-st-'+b.id]||b.st)?' selected':''}>${esc(l)}</option>`).join('')}</select><button type="button" class="btn small" data-act="dk-st-set" data-id="${id}">Set status</button></div>
        ${fr?`<p class="hint">${b.kid?'On the Reach’s own known bugs, which its testers see beside their form.':'Answered in the Reach’s own records. Confirming it lists it on the Reach’s own known bugs, never on the public list.'}</p>`:''}</section>
    </div>
    <aside class="dk-side" aria-label="Ticket details"><dl class="dk-props">
      <dt>Status</dt><dd>${dkStPill(b)}</dd>
      <dt><label for="dk-pri-${id}">Priority</label></dt><dd><select class="input dk-pri" id="dk-pri-${id}" data-id="${id}">${['Unspecified',...DK_PRI].map(p=>`<option value="${p}"${dkPri(b)===p?' selected':''}>${p==='Unspecified'?'None':p}</option>`).join('')}</select></dd>
      <dt><label for="dk-own-${id}">Owner</label></dt><dd><select class="input dk-own" id="dk-own-${id}" data-id="${id}"><option value="">Nobody yet</option>${staffOpts}</select>${!own&&b.staff&&b.staff.assignee?`<p class="hint">Earlier noted as: ${esc(b.staff.assignee)}</p>`:''}</dd>
      <dt>Area</dt><dd>${esc(c.area(b.where))}</dd>
      <dt>How often</dt><dd>${esc(BG_OFTEN[b.often]||'Not given')}</dd>
      <dt>Reported</dt><dd>${esc(adminTime(b.t))}</dd>
      <dt>Last change</dt><dd>${esc(rel(dkLast(b)))}</dd></dl>
      <h3 class="dk-h3">Reporter</h3>${fr?`<p class="hint"><b>${esc(b.name||'No test nation yet')}</b> · a test nation of the Forbidden Reach · test account <code>${esc(String(b.by||'').slice(0,8))}…</code></p>`:`<p class="hint">${admhWho(b)}</p>`}
      ${fr?'':`<h3 class="dk-h3">Known bug</h3>${b.kid?`<p class="hint">Linked to: ${esc(((KB.list||[]).find(k=>k.id===b.kid)||{}).ti||b.kid)} · ${(BGA.list||[]).filter(x=>x.kid===b.kid).length} linked tickets loaded</p>`
        :`<div class="row"><label class="sr-only" for="bga-link-${id}">Link to a known bug</label><select class="input dk-keep" id="bga-link-${id}"><option value="">Choose a known bug</option>${(KB.list||[]).map(k=>`<option value="${esc(k.id)}"${DESK.sel['bga-link-'+b.id]===k.id?' selected':''}>${esc(k.ti)}</option>`).join('')}</select><button type="button" class="btn ghost small" data-act="bga-link" data-id="${id}">Link duplicate</button></div>`}`}
      <h3 class="dk-h3"><label for="dk-notes-${id}">Private notes</label></h3><p class="hint">Only the staff read these.</p>
      <textarea class="input dk-notes" id="dk-notes-${id}" data-id="${id}" rows="4" maxlength="4000">${esc(notes)}</textarea>
      <div class="row"><button type="button" class="btn ghost small" data-act="dk-notes-save" data-id="${id}">Save private notes</button></div>
    </aside></div></article>`;
}
function dkWho2(u){const w=typeof stfWho==='function'?stfWho(u):null;return w&&w.name?w.name:'this account';}

/* opening, moving between and closing tickets */
function dkOpenTk(id,focus){
  const b=(BGA.list||[]).find(x=>x.id===id);if(!b)return;
  if(DESK.open!==id)DESK.sel={};DESK.open=id;BGA.act='';BGA.ask='';dkMarkSeen(b);render();
  const h=document.getElementById('dk-tk-ti');if(h&&focus!==false)h.focus({preventScroll:true});
  const p=document.querySelector('.dk-pane');if(p){p.scrollTop=0;const r=p.getBoundingClientRect();if(r.top<0||r.top>innerHeight)p.scrollIntoView({block:'start'});}
  const row=document.querySelector(`.dk-r[data-id="${CSS.escape(id)}"]`);if(row&&row.scrollIntoView)row.scrollIntoView({block:'nearest'});
}
function dkStep(d){
  const rows=DESK.rows||[];if(!rows.length)return;
  const i=rows.findIndex(x=>x.id===DESK.open),n=i<0?(d>0?0:rows.length-1):Math.max(0,Math.min(rows.length-1,i+d));
  if(rows[n]&&rows[n].id!==DESK.open)dkOpenTk(rows[n].id);
}
function dkClose(){const id=DESK.open;DESK.open='';DESK.big='';render();const r=id&&document.querySelector(`.dk-r[data-id="${CSS.escape(id)}"] .dk-ti`);if(r)r.focus({preventScroll:false});}
/* the owner, priority and private notes (bugStaff/<id>, staff only) */
async function dkStaff(id,patch,msg){
  const b=(BGA.list||[]).find(x=>x.id===id);if(!b)return;
  try{const api=await bgApi();if(!api)throw new Error('offline');await api.staffSave(id,patch);
    b.staff=Object.assign({},b.staff,patch);BUG_THREAD.staff[id]=b.staff;if('notes' in patch)delete DESK.nd[id];BGA.act=msg||'Saved.';}
  catch(e){BGA.act='That did not work: '+((e&&(e.code||e.message))||'unknown error')+'.';}
  render();
}
const dkFocus=id=>{const el=document.getElementById(id);if(el){el.focus();if(el.scrollIntoView)el.scrollIntoView({block:'center'});}};

/* ── hooks ── */
document.addEventListener('click',e=>{
  if(S.view!=='admin-bugs'||!S.isOwner)return;
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='dk-open'){if(e.target.closest('input,select,textarea,a,details'))return;dkOpenTk(el.dataset.id);return;}
  if(a==='dk-view'){DESK.view=DK_VIEWS.some(v=>v.k===el.dataset.v)?el.dataset.v:'open';dkPrefsSave();render();return;}
  if(a==='dk-sort'){const k=el.dataset.k;if(DESK.sort===k)DESK.dir=-DESK.dir;else{DESK.sort=k;DESK.dir=k==='ut'?-1:1;}dkPrefsSave();render();return;}
  if(a==='dk-close'){dkClose();return;}
  if(a==='dk-step'){dkStep(+el.dataset.d||1);return;}
  if(a==='dk-help'){DESK.help=!DESK.help;render();return;}
  if(a==='dk-go'){dkFocus(el.dataset.to);return;}
  if(a==='dk-take'){dkStaff(el.dataset.id,{own:S.uid},'You own this ticket now.');return;}
  if(a==='dk-notes-save'){const t=document.getElementById('dk-notes-'+el.dataset.id);dkStaff(el.dataset.id,{notes:t?t.value.slice(0,4000):''},'The private notes were saved.');return;}
  if(a==='dk-st-set'){const s=document.getElementById('dk-st-'+el.dataset.id);if(s){delete DESK.sel[s.id];bgaAct('bga-st',el.dataset.id,s.value);}return;}
  if(a==='dk-shot-big'){DESK.big=DESK.big===el.dataset.id?'':el.dataset.id;render();return;}
  if(a==='kba-from'){DESK.view='known';DESK.open='';render();const i=document.getElementById('kba-ti');if(i){i.focus();if(i.scrollIntoView)i.scrollIntoView({block:'center'});}}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||S.view!=='admin-bugs'||!S.isOwner)return;
  if(t.classList.contains('dk-pri')){dkStaff(t.dataset.id,{priority:t.value},t.value==='Unspecified'?'The priority was taken off.':'Priority: '+t.value+'.');return;}
  if(t.classList.contains('dk-own')){dkStaff(t.dataset.id,{own:t.value},t.value?(t.value===S.uid?'You own this ticket now.':dkWho(t.value)+' owns this ticket now.'):'The ticket has no owner now.');return;}
  if(t.classList.contains('dk-keep')){DESK.sel[t.id]=t.value;return;}
  if(t.classList.contains('dk-colck')){const on=[...document.querySelectorAll('.dk-colck')].filter(x=>x.checked).map(x=>x.value);DESK.cols=DK_COLS.filter(x=>!x.fixed&&on.includes(x.k)).map(x=>x.k);dkPrefsSave();render();const d=document.querySelector('.dk-colpick');if(d)d.open=true;}
});
document.addEventListener('input',e=>{
  const t=e.target;if(!t||S.view!=='admin-bugs')return;
  if(t.id==='dk-q'){DESK.q=t.value.slice(0,200);const L=BGA.list||[],c=dkCtx(),rows=dkRows(L,c);DESK.rows=rows;const tb=document.getElementById('dk-rows');if(tb)tb.innerHTML=dkRowsHtml(rows,c);const n=document.getElementById('dk-count');if(n)n.textContent=dkCountText(rows.length);return;}
  if(t.classList.contains('dk-rd'))DESK.rd[t.dataset.id]=t.value;
  if(t.classList.contains('dk-notes'))DESK.nd[t.dataset.id]=t.value;
});
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='dk-search'){e.preventDefault();const r=document.querySelector('#dk-rows .dk-r');if(r)dkOpenTk(r.dataset.id);}});
document.addEventListener('keydown',e=>{
  if(S.view!=='admin-bugs'||!S.isOwner||e.ctrlKey||e.metaKey||e.altKey)return;
  const t=e.target,typing=t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable);
  if(typing){if(e.key==='Escape'&&t.id==='dk-q'){t.blur();e.preventDefault();}return;}
  if(document.querySelector('dialog[open]:not(.adm-sidebar)'))return;
  const k=e.key,id=DESK.open;let used=true;
  if(k==='/')dkFocus('dk-q');
  else if(k==='j'||k==='k')dkStep(k==='j'?1:-1);
  else if(k==='?'){DESK.help=!DESK.help;render();}
  else if(k==='Escape'&&id)dkClose();
  else if(!id)used=false;
  else if(k==='r')dkFocus('bt-reply-'+id);
  else if(k==='n')dkFocus('dk-notes-'+id);
  else if(k==='a')dkStaff(id,{own:S.uid},'You own this ticket now.');
  else if(/^[1-4]$/.test(k))dkStaff(id,{priority:DK_PRI[+k-1]},'Priority: '+DK_PRI[+k-1]+'.');
  else if(k==='e')bgaAct('bga-st',id,'fixed');
  else used=false;
  if(used)e.preventDefault();
});
/* Needs attention opens the ticket it lists */
triOpen=(f=>function(r){if(r&&r.k==='bug'&&r.id)DESK.open=r.id;return f.apply(this,arguments);})(triOpen);
go=(f=>function(v){if(v==='admin-bugs'&&S.view!=='admin-bugs'){DESK.rd={};DESK.nd={};}return f.apply(this,arguments);})(go);

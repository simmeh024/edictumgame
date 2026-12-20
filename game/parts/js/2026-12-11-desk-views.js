/*@lazy staff*/
/* The bug desk, part 5 of 5: context and overview (docs/bug-desk.md, Part 5). The owner's ideas of 11 Dec 2026:
   23 the reporter: their nation's size, how long they had played, their other bug reports and help queries;
   24 an old build: the game version a report was sent from against this tab's (every deploy reloads open tabs), with a
      reply that asks the player to reload;
   25 similar tickets: the same first error, or the same area and words of the title in common, linked to one known bug
      in one go;
   26 areas: the staff can change a ticket's area (bugStaff.area), which the table, search and dashboard follow;
   28 Copy for Claude: the ticket as a brief to paste into a session or an issue, without the player's account;
   30 the dashboard; 32 the board, a column per status, a card dragged to change it;
   33 one queue: the open bug reports (the Reach's too), help queries, emails to support and player reports in one list,
      each opening where it is answered.
   The team's first answer and each resolution are timed from now on (bugStaff.fa, .rs) for the dashboard. */
const DKO={qt:'all',qAt:0,qBusy:false,qErr:'',drag:'',copy:'',api:null,wrapped:null};

/* the report's technical details by label (bgEnvRows: [label, value] rows) */
const dkEnv=(b,k)=>{const r=bgEnvRows(b&&b.env).find(x=>x[0]===k);return r?r[1]:'';};
/* 24: the build a report was sent from, against this tab's; both a build's hash, or there is nothing to say */
const DK_HEX=/^[0-9a-f]{6,}$/;
function dkOldBuild(b,cur){const v=dkEnv(b,'Game version');return DK_HEX.test(v)&&DK_HEX.test(String(cur||''))&&v!==cur?{v,cur}:null;}
const DK_RELOAD='Thank you for the report. The game has been updated since you sent it, so this may be fixed already: please reload the page (or close the tab and open the game again), and reply here if it still happens.';
function dkOldHtml(b){
  const o=dkOldBuild(b,typeof bgVersion==='function'?bgVersion():'');if(!o)return '';
  return `<p class="dk-old"><span class="dk-pill dk-old-p">Old build</span> Sent from build <code>${esc(o.v)}</code>; the game is now on <code>${esc(o.cur)}</code>, so it may be fixed since. <button type="button" class="linkish" data-act="dk-reload-ask" data-id="${esc(b.id)}">Ask them to reload</button></p>`;
}

/* 25: the first of the recent errors without its numbers (lines, columns, ids) and addresses, to compare */
function dkErrKey(b){
  const v=dkEnv(b,'Recent errors');if(!v||v==='None')return '';
  return v.split(' · ')[0].toLowerCase().replace(/https?:\/\/\S+/g,'').replace(/\d+/g,'#').replace(/\s+/g,' ').trim().slice(0,160);
}
const DK_STOP=new Set('the and that this with from when then they have does dont doesnt into after before your about there their what which while shows show still keeps keep game page button does not just'.split(' '));
const dkWords=s=>new Set(String(s||'').toLowerCase().replace(/[^a-z0-9à-ÿ ]+/g,' ').split(' ').filter(w=>w.length>=4&&!DK_STOP.has(w)));
/* the tickets most like this one, of the same world (a Reach ticket's are the Reach's): the same first error, or two
   words of the title in common, or one and the same area */
function dkSimilar(b,L,max){
  const e=dkErrKey(b),w=dkWords(b.ti),a=dkWhere(b),out=[];
  for(const x of L||[]){
    if(!x||x.id===b.id||!!x.fr!==!!b.fr)continue;
    const same=!!e&&dkErrKey(x)===e,area=!!a&&dkWhere(x)===a;let n=0;for(const y of dkWords(x.ti))if(w.has(y))n++;
    if(!(same||n>=2||(area&&n>=1)))continue;
    out.push({b:x,same,area,n,s:(same?4:0)+(area?1:0)+Math.min(n,3)});
  }
  return out.sort((p,q)=>q.s-p.s||(q.b.t||0)-(p.b.t||0)).slice(0,max||8);
}
const dkSimWhy=s=>s.same?'the same error':[s.area?'the same area':'',s.n?`${s.n} ${s.n===1?'word':'words'} of the title`:''].filter(Boolean).join(', ');
/* the open ones not yet on that known bug: what Link them all links */
const dkSimToLink=(b,kid)=>dkSimilar(b,BGA.list||[]).filter(s=>!s.b.fr&&dkOpen(s.b)&&s.b.kid!==kid&&!s.b.kid).map(s=>s.b.id);
function dkSimHtml(b){
  const sim=dkSimilar(b,BGA.list||[]);if(!sim.length)return '';
  const id=esc(b.id),kbl=(typeof KB!=='undefined'&&KB.list)||[];
  let link='';
  if(!b.fr&&kbl.length){
    const n=dkSimToLink(b,b.kid||'').length,kt=b.kid?((kbl.find(k=>k.id===b.kid)||{}).ti||b.kid):'';
    link=b.kid?(n?`<button type="button" class="btn ghost small" data-act="dk-sim-link" data-id="${id}">Link the ${n} open ${n===1?'one':'ones'} to “${esc(kt)}”</button>`:'')
      :`<div class="row dk-sim-l"><label class="sr-only" for="dk-sim-kb-${id}">Known bug for these tickets</label><select class="input dk-keep" id="dk-sim-kb-${id}"><option value="">Choose a known bug</option>${kbl.map(k=>`<option value="${esc(k.id)}"${DESK.sel['dk-sim-kb-'+b.id]===k.id?' selected':''}>${esc(k.ti)}</option>`).join('')}</select><button type="button" class="btn ghost small" data-act="dk-sim-link" data-id="${id}">Link this one${n?` and ${n} more`:''}</button></div>`;
  }
  return `<h3 class="dk-h3">Similar tickets</h3><ul class="dk-sim">${sim.map(s=>`<li><button type="button" class="linkish" data-act="dk-open" data-id="${esc(s.b.id)}">${esc(bgTicketId(s.b.id))} · ${esc(s.b.ti||'(no title)')}</button> ${dkStPill(s.b)} <span class="hint">${esc(dkSimWhy(s))}</span></li>`).join('')}</ul>${link}`;
}

/* 26: the area, the staff's choice over the player's (dkWhere) */
function dkAreaProp(b,c){
  const id=esc(b.id),moved=!!(b.staff&&b.staff.area)&&b.staff.area!==b.where;
  return `<dt><label for="dk-area-${id}">Area</label></dt><dd>${typeof bgWhereOpts==='function'?`<select class="input dk-area" id="dk-area-${id}" data-id="${id}">${bgWhereOpts(dkWhere(b))}</select>`:esc(c.area(dkWhere(b)))}${moved?`<p class="hint">The player chose: ${esc(c.area(b.where))}</p>`:''}</dd>`;
}

/* 23: the reporter, from the report's details and the reports loaded */
function dkHelpOf(by){const d=typeof ADMH!=='undefined'&&ADMH.d;if(!d||!by)return null;return [...(d.open||[]),...(d.closed||[])].filter(t=>t.by===by);}
function dkReporter(b,L){
  if(!b||b.fr)return '';
  const nat=dkEnv(b,'Nation'),m=/, founded (.+)$/.exec(nat),f=m?Date.parse(m[1]):NaN,days=Number.isFinite(f)&&(b.t||0)>=f?Math.floor((b.t-f)/DAY):-1;
  const mine=(L||[]).filter(x=>x.by===b.by&&x.id!==b.id).sort((x,y)=>(y.t||0)-(x.t||0)),help=dkHelpOf(b.by);
  return `<dl class="dk-rep">${nat?`<dt>Nation</dt><dd>${esc(nat.replace(/, founded .+$/,''))}</dd>`:''}${days>=0?`<dt>Playing</dt><dd>${days<1?'Less than a day':days===1?'1 day':days+' days'} when they reported</dd>`:''}
    <dt>Bug reports</dt><dd>${mine.length?`${mine.length} more: ${mine.slice(0,5).map(x=>`<button type="button" class="linkish" data-act="dk-open" data-id="${esc(x.id)}">${esc(bgTicketId(x.id))}</button> ${dkStPill(x)}`).join(' ')}${mine.length>5?' …':''}`:'Only this one, of those loaded'}</dd>
    ${help?`<dt>Help queries</dt><dd>${help.length?`<button type="button" class="linkish" data-act="dk-q-go" data-v="admin-help" data-id="${esc(help[0].id)}">${help.length} ${help.length===1?'query':'queries'}</button>${help.some(t=>t.st==='open')?', one open':''}`:'None'}</dd>`:''}</dl>`;
}

/* 28: the ticket as a brief for Claude, or a GitHub issue: no account, name or address of the player */
function dkBrief(b){
  const c=dkCtx(),th=(typeof BUG_THREAD!=='undefined'&&BUG_THREAD.threads[b.id])||[],one=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,600);
  const L=[`Edictum bug report ${bgTicketId(b.id)}: ${b.ti||'(no title)'}`,
    `Status: ${BG_ST[b.st]||b.st} · priority: ${dkPri(b)} · area: ${c.area(dkWhere(b))} · how often: ${BG_OFTEN[b.often]||'not given'} · ${b.fr?'from the Forbidden Reach, the test region':'from the real regions'}`,
    '','What the player wrote:',b.x||'(nothing)'];
  const env=bgEnvRows(b.env).filter(([k])=>k!=='Nation');
  if(env.length)L.push('','Technical details:',...env.map(([k,v])=>`- ${k?k+': ':''}${v}`));
  if(b.img)L.push('','The report has a screenshot: open the ticket on the Bug reports page to see it.');
  const msgs=th.filter(m=>m&&m.x);
  if(msgs.length)L.push('','The conversation:',...msgs.map(m=>`- ${m.a==='s'?'The team':'The player'}: ${one(m.x)}`));
  const notes=(b.staff&&Array.isArray(b.staff.log)?b.staff.log:[]).filter(e=>e&&e.k==='n');
  if(notes.length)L.push('','The team’s private notes (leave these out of a public issue):',...notes.map(e=>`- ${one(e.x)}`));
  if(b.staff&&b.staff.pr)L.push('',`Linked pull request: #${b.staff.pr}`);
  L.push('','Find the cause in the simmeh024/edictumgame repository and fix it. Then link the pull request in the ticket’s Fixed by box, so the release train resolves the ticket and tells the player when the fix reaches the game.');
  return L.join('\n');
}
async function dkCopy(id){
  const b=(BGA.list||[]).find(x=>x.id===id);if(!b)return;
  try{await navigator.clipboard.writeText(dkBrief(b));DKO.copy='';BGA.act='Copied. Paste it into a Claude session, or into a GitHub issue without the private notes.';}
  catch(e){DKO.copy=id;BGA.act='This browser did not let the page copy it: the text is below, select it and copy it.';}
  render();
}
const dkCopyBox=b=>DKO.copy===b.id?`<label class="lbl" for="dk-copy-${esc(b.id)}">The brief for Claude</label><textarea class="input dk-copy" id="dk-copy-${esc(b.id)}" rows="8" readonly>${esc(dkBrief(b))}</textarea>`:'';

/* the team's first answer and each resolution, timed for the dashboard (bugStaff.fa, .rs) */
function dkTimeMark(id,st){
  const b=(BGA.list||[]).find(x=>x.id===id);if(!b||!(S.isDesk||S.isOwner))return;
  const p={},now=Date.now();if(!(b.staff&&b.staff.fa))p.fa=now;if(st==='fixed'||st==='closed')p.rs=now;
  if(!Object.keys(p).length)return;
  b.staff=Object.assign({},b.staff,p);if(typeof BUG_THREAD!=='undefined')BUG_THREAD.staff[id]=b.staff;
  Promise.resolve(DKO.api&&DKO.api.staffSave(id,p)).catch(()=>{});
}
/* the reports API as the desk uses it: a reply or a status the team sends is timed (the player's page is not) */
function dkApiWrap(a){
  if(!a)return a;if(DKO.api===a&&DKO.wrapped)return DKO.wrapped;
  /* a copy, not a child: the API is frozen, and a frozen parent's methods cannot be overridden on a child */
  const w=Object.freeze(Object.assign({},a,{
    set(id,st){return a.set.apply(a,arguments).then(r=>{if(S.view==='admin-bugs')dkTimeMark(id,st);return r;});},
    reply(id){return a.reply.apply(a,arguments).then(r=>{if(S.view==='admin-bugs')dkTimeMark(id,'');return r;});}}));
  DKO.api=a;DKO.wrapped=w;return w;
}

/* 30: the dashboard's sums, over the tickets loaded */
const dkMed=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const dkResAt=b=>+(b.staff&&b.staff.rs)||(b.st==='fixed'||b.st==='closed'?(b.ut||0):0);
const dkDay=t=>new Date(t).toDateString();
function dkDashData(L,now,c){
  const D=30,days=[],at=new Map();
  for(let i=D-1;i>=0;i--){const d=new Date(now);d.setHours(12,0,0,0);d.setDate(d.getDate()-i);const o={t:d.getTime(),n:0,r:0};days.push(o);at.set(dkDay(o.t),o);}
  const since=now-D*DAY,open=L.filter(dkOpen),fa=[],rs=[];let faIn=0,rsIn=0;
  for(const b of L){
    const d=at.get(dkDay(b.t||0));if(d)d.n++;
    const r=dkResAt(b),e=r?at.get(dkDay(r)):null;if(e)e.r++;
    const [rh,fh]=dkSlaOf(b),a=+(b.staff&&b.staff.fa)||0,z=+(b.staff&&b.staff.rs)||0;
    if(a&&a>=since&&a>=(b.t||0)){fa.push(a-b.t);if(a-b.t<=rh*36e5)faIn++;}
    if(z&&z>=since&&z>=(b.t||0)){rs.push(z-b.t);if(z-b.t<=fh*36e5)rsIn++;}
  }
  const tally=(f)=>{const m=new Map();for(const b of open){const [k,l]=f(b);const o=m.get(l)||{l,k,n:0};o.n++;m.set(l,o);}return [...m.values()].sort((x,y)=>y.n-x.n||x.l.localeCompare(y.l));};
  return {days,open:open.length,nw:L.filter(b=>b.st==='new').length,reply:open.filter(b=>b.responseAt).length,late:open.filter(b=>dkLate(b,now)).length,
    fa:dkMed(fa),faN:fa.length,faIn:fa.length?faIn/fa.length:null,rs:dkMed(rs),rsN:rs.length,rsIn:rs.length?rsIn/rs.length:null,
    area:tally(b=>{const w=dkWhere(b);return [w,c.area(w)];}),own:tally(b=>{const o=dkOwn(b);return [o,o?c.who(o):'Nobody yet'];}),
    old:[...open].sort((x,y)=>(x.t||0)-(y.t||0)).slice(0,5)};
}
const dkNice=m=>{const raw=Math.max(1,m)/4,p=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/p;return Math.max(1,Math.round((f<=1?1:f<=2?2:f<=5?5:10)*p));};
const dkDate=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
/* new and resolved per day: two bars a day from one baseline, rounded at the top; a day's column is its hover target */
function dkChart(days){
  const W=600,H=172,L0=30,R0=4,T0=8,B0=22,pw=W-L0-R0,ph=H-T0-B0,n=days.length,slot=pw/n,bw=Math.max(3,Math.min(9,(slot-7)/2));
  const top0=Math.max(1,...days.map(d=>Math.max(d.n,d.r))),step=dkNice(top0),top=Math.ceil(top0/step)*step,y=v=>T0+ph-(v/top)*ph,base=T0+ph;
  const bar=(x,v,k)=>{if(!v)return '';const h=base-y(v),r=Math.min(3,bw/2,h),t=base-h;
    return `<path class="dk-ch-b dk-ch-${k}" d="M${x.toFixed(1)} ${base}V${(t+r).toFixed(1)}Q${x.toFixed(1)} ${t.toFixed(1)} ${(x+r).toFixed(1)} ${t.toFixed(1)}H${(x+bw-r).toFixed(1)}Q${(x+bw).toFixed(1)} ${t.toFixed(1)} ${(x+bw).toFixed(1)} ${(t+r).toFixed(1)}V${base}Z"/>`;};
  let g='';for(let v=0;v<=top;v+=step)g+=`<line class="dk-ch-g" x1="${L0}" x2="${W-R0}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="dk-ch-t" x="${L0-6}" y="${(y(v)+3.5).toFixed(1)}" text-anchor="end">${v}</text>`;
  const cols=days.map((d,i)=>{const x0=L0+i*slot,x=x0+(slot-(2*bw+2))/2,lab=i===n-1?'Today':dkDate(d.t);
    return `<g class="dk-ch-day" data-i="${i}">${bar(x,d.n,'n')}${bar(x+bw+2,d.r,'r')}<rect class="dk-ch-hit" x="${x0.toFixed(1)}" y="${T0}" width="${slot.toFixed(1)}" height="${ph}" tabindex="0" role="img" data-d="${esc(lab)}" data-n="${d.n}" data-r="${d.r}" aria-label="${esc(lab)}: ${d.n} new, ${d.r} resolved"/>${(n-1-i)%7===0?`<text class="dk-ch-t" x="${(x0+slot/2).toFixed(1)}" y="${H-6}" text-anchor="middle">${esc(lab)}</text>`:''}</g>`;}).join('');
  return `<div class="dk-ch"><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="New and resolved tickets per day, the last 30 days">${g}${cols}</svg><div class="dk-tip" hidden></div></div>`;
}
function dkTileHtml(l,v,sub,view){
  const b=`<span class="dk-tile-l">${esc(l)}</span><span class="dk-tile-v">${esc(String(v))}</span>${sub?`<span class="dk-tile-s">${esc(sub)}</span>`:''}`;
  return view?`<button type="button" class="dk-tile" data-act="dk-view" data-v="${view}">${b}</button>`:`<div class="dk-tile">${b}</div>`;
}
function dkRank(rows,act){
  const max=Math.max(1,...rows.map(r=>r.n));
  return rows.length?`<ol class="dk-rank">${rows.slice(0,8).map(r=>`<li>${act&&r.k?`<button type="button" class="linkish" data-act="${act}" data-k="${esc(r.k)}">${esc(r.l)}</button>`:`<span>${esc(r.l)}</span>`}<span class="dk-rank-bar" aria-hidden="true"><i style="--w:${Math.round(r.n/max*100)}%"></i></span><b>${r.n}</b></li>`).join('')}</ol>`:'<p class="hint">Nothing open.</p>';
}
function dkDash(){
  const L=BGA.list;if(!L)return `<p class="hint">${BGA.busy?'Loading the bug reports…':''}</p>`;
  const c=dkCtx(),d=dkDashData(L,c.now,c),pct=x=>x==null?'':Math.round(x*100)+'% within target',dur=x=>x==null?'–':dkIn(x);
  const tn=d.days.reduce((s,x)=>s+x.n,0),tr=d.days.reduce((s,x)=>s+x.r,0);
  return `<div class="dk-dash">
    <div class="dk-tiles">${dkTileHtml('Open',d.open,`${d.nw} new`,'open')}${dkTileHtml('Needs your reply',d.reply,'','reply')}${dkTileHtml('Overdue',d.late,'past a clock','overdue')}
      ${dkTileHtml('First reply, median',dur(d.fa),d.faN?`${pct(d.faIn)} · ${d.faN} ${d.faN===1?'ticket':'tickets'}, 30 days`:'None timed yet')}${dkTileHtml('Time to resolve, median',dur(d.rs),d.rsN?`${pct(d.rsIn)} · ${d.rsN} ${d.rsN===1?'ticket':'tickets'}, 30 days`:'None timed yet')}</div>
    <section class="dk-dash-s"><h3 class="dk-h3">New and resolved tickets per day, the last 30 days</h3>
      <p class="dk-legend"><span><svg width="10" height="10" aria-hidden="true"><rect width="10" height="10" rx="2" class="dk-ch-n"/></svg> New <b>${tn}</b></span><span><svg width="10" height="10" aria-hidden="true"><rect width="10" height="10" rx="2" class="dk-ch-r"/></svg> Resolved or closed <b>${tr}</b></span></p>
      ${dkChart(d.days)}
      <p class="hint">Resolved: the day a ticket was resolved or closed; for one closed before the desk kept that day, the day it last changed. Counts the ${L.length} tickets loaded.</p>
      <details class="dk-tab"><summary>Show as a table</summary><table class="dk-t"><thead><tr><th scope="col">Day</th><th scope="col">New</th><th scope="col">Resolved or closed</th></tr></thead><tbody>${d.days.map(x=>`<tr><td>${esc(dkDate(x.t))}</td><td>${x.n}</td><td>${x.r}</td></tr>`).join('')}</tbody></table></details></section>
    <div class="dk-dash-g"><section class="dk-dash-s"><h3 class="dk-h3">Open by area</h3>${dkRank(d.area,'dk-dash-area')}</section>
      <section class="dk-dash-s"><h3 class="dk-h3">Open by owner</h3>${dkRank(d.own,'')}</section>
      <section class="dk-dash-s"><h3 class="dk-h3">Oldest open</h3>${d.old.length?`<ol class="dk-old-l">${d.old.map(b=>`<li><button type="button" class="linkish" data-act="dk-open" data-id="${esc(b.id)}">${esc(bgTicketId(b.id))} · ${esc(b.ti||'(no title)')}</button> <span class="hint">${esc(dkAge(b.t,c.now))}</span></li>`).join('')}</ol>`:'<p class="hint">Nothing open.</p>'}</section></div>
  </div>`;
}

/* 32: the board, a column per status; Resolved shows the last seven days */
const DK_BOARD=['new','investigating','seen','progress','waiting','reopened','train','fixed'];
function dkBoardCols(L,c){
  const P=dkParse(DESK.q);
  return DK_BOARD.map(k=>({k,l:BG_ST[k]||k,rows:dkSorted(L.filter(b=>(DK_IS[b.st]||b.st)===k&&(k!=='fixed'||c.now-dkLast(b)<7*DAY)&&dkMatch(b,P,c)),'pri',1,c)}));
}
function dkBoard(){
  const L=BGA.list;if(!L)return `<p class="hint">${BGA.busy?'Loading the bug reports…':''}</p>`;
  const c=dkCtx();
  return `<p class="hint dk-board-h">Drag a card to another column to change its status${DESK.q?` (the search “${esc(DESK.q)}” applies)`:''}. On train and Reopened change by themselves; Resolved shows the last seven days.</p>
    <div class="dk-board" role="region" aria-label="The board, one column a status (scrolls sideways)" tabindex="0">${dkBoardCols(L,c).map(col=>`<section class="dk-col" data-st="${col.k}" aria-label="${esc(col.l)}"><h3 class="dk-col-h">${esc(col.l)} <span class="hint">${col.rows.length}</span></h3>
      <ul class="dk-col-b">${col.rows.map(b=>`<li class="dk-card${b.id===(DESK.open||DESK.last)?' on':''}${b.id===DESK.flash?' flash':''}" draggable="true" data-id="${esc(b.id)}"><button type="button" class="linkish dk-card-ti" data-act="dk-open" data-id="${esc(b.id)}">${esc(b.ti||'(no title)')}</button><span class="dk-card-m"><span class="dk-id">${esc(bgTicketId(b.id))}</span> ${dkPriPill(b)}${dkOwn(b)?` <span>${esc(c.who(dkOwn(b)))}</span>`:''}</span></li>`).join('')}</ul></section>`).join('')}</div>`;
}
function dkMove(id,st){
  const b=(BGA.list||[]).find(x=>x.id===id);if(!b||!st||st===b.st)return;
  if(!dkStHand(st,b.st)){BGA.act=st==='train'?'A ticket goes On train by itself: Resolve it with a merged pull request in Fixed by.':'A ticket is Reopened by its player’s reply.';render();return;}
  if(st==='fixed'||st==='closed'||st==='waiting'){dkOpenTk(id,false);dkWrite(id,'reply',st);BGA.act=st==='waiting'?'Write the player what you need, then send.':'Choose the resolution, write the player a word if you like, then send.';render();dkFocus('dk-cx-'+id);return;}
  bgaAct('bga-st',id,st);
}

/* 33: one queue of everything waiting on the team, each opening where it is answered */
const DK_QT=[['all','Everything'],['bug','Bug reports'],['help','Help queries'],['mail','Emails'],['rep','Player reports']];
function dkQLoad(){
  /* the real world's minute between two loads: help queries and emails are real, the Reach's too */
  const now=Date.now();if(!S.isOwner||DKO.qBusy||now-DKO.qAt<60e3||typeof supApi!=='function')return;
  DKO.qBusy=true;DKO.qAt=now;
  supApi().then(a=>{if(!a)throw new Error('offline');return a.list();}).then(d=>{ADMH.d=d;DKO.qBusy=false;DKO.qErr='';if(S.view==='admin-bugs')render();},
    ()=>{DKO.qBusy=false;DKO.qErr='The help queries and emails could not be loaded just now.';if(S.view==='admin-bugs')render();});
}
const dkLine=x=>String(x||'').split('\n').map(s=>s.trim()).find(Boolean)||'(nothing written)';
function dkQItems(){
  const out=[];
  for(const b of BGA.list||[])if(dkOpen(b))out.push({k:'bug',l:b.fr?'Reach bug':'Bug report',ti:b.ti||'(no title)',who:b.name||'',t:b.t||0,last:dkLast(b),team:b.st!=='waiting'&&b.st!=='train',id:b.id});
  const d=typeof ADMH!=='undefined'&&ADMH.d;
  if(d){
    for(const t of d.open||[])out.push({k:'help',l:'Help query',ti:dkLine(t.x),who:t.name||'',t:t.t||0,last:t.lt||t.t||0,team:t.w!=='p',id:t.id,v:'admin-help'});
    for(const t of d.mail||[])if(t.st==='open')out.push({k:'mail',l:'Email',ti:dkLine(t.x),who:t.email||t.name||'',t:t.t||0,last:t.lt||t.t||0,team:t.w!=='p',id:t.id,v:'admin-inbox'});
  }
  const r=typeof ADM!=='undefined'&&ADM.d&&ADM.d.reports;
  if(r)for(const x of r)out.push({k:'rep',l:'Player report',ti:'Reported: '+(typeof admRepThing==='function'?admRepThing(x):'a post'),who:x.name||'',t:x.t||0,last:x.t||0,team:true,id:x.id,v:'admin-reports'});
  return out.sort((a,b)=>(b.team-a.team)||(a.last-b.last));
}
const dkQCount=()=>dkQItems().filter(x=>x.team).length;
function dkQueue(){
  dkQLoad();
  const all=dkQItems(),rows=all.filter(x=>DKO.qt==='all'||x.k===DKO.qt),now=Date.now();
  return `<div class="dk-qt" role="group" aria-label="Kinds of ticket">${DK_QT.map(([k,l])=>{const n=k==='all'?all.length:all.filter(x=>x.k===k).length;return `<button type="button" class="chip" data-act="dk-qt" data-k="${k}" aria-pressed="${DKO.qt===k}">${esc(l)} <b>${n}</b></button>`;}).join('')}</div>
    ${S.isOwner?(DKO.qErr?`<p class="err">${esc(DKO.qErr)}</p>`:DKO.qBusy&&!ADMH.d?'<p class="hint">Loading the help queries and emails…</p>':''):'<p class="hint">Help queries and emails are answered by the admins: you see the bug reports and player reports.</p>'}
    <div class="dk-tw"><table class="dk-t dk-q"><thead><tr><th scope="col">Kind</th><th scope="col">Summary</th><th scope="col">From</th><th scope="col">Waiting on</th><th scope="col">Waiting</th></tr></thead><tbody>
    ${rows.length?rows.map(x=>`<tr class="dk-r"><td><span class="dk-pill dk-q-${x.k}">${esc(x.l)}</span></td><td><button type="button" class="linkish dk-ti" data-act="${x.k==='bug'?'dk-open':'dk-q-go'}" data-id="${esc(x.id)}"${x.v?` data-v="${x.v}"`:''}>${esc(x.ti)}</button></td><td>${esc(x.who||'–')}</td><td>${x.team?'<b>The team</b>':'The player'}</td><td>${esc(dkAge(x.last,now))}</td></tr>`).join('')
      :`<tr><td colspan="5" class="hint dk-none">Nothing waiting here.</td></tr>`}</tbody></table></div>`;
}
function dkQGo(v,id){
  if(!['admin-help','admin-inbox','admin-reports'].includes(v))return;
  go(v);
  setTimeout(()=>{const e=document.getElementById((v==='admin-inbox'?'admi-t-':'admh-t-')+id)||document.getElementById((v==='admin-inbox'?'admi-r-':'admh-r-')+id);if(e&&e.scrollIntoView)e.scrollIntoView({block:'center'});},60);
}
async function dkSimLinkAll(id){
  const b=(BGA.list||[]).find(x=>x.id===id);if(!b)return;
  const pick=document.getElementById('dk-sim-kb-'+id),kid=b.kid||(pick?pick.value:'');
  if(!kid){BGA.act='Choose a known bug to link them to.';render();return;}
  const ids=[...(b.kid?[]:[b.id]),...dkSimToLink(b,kid)];let n=0,err='';
  try{const api=await bgApi();if(!api)throw new Error('offline');for(const x of ids){try{await api.link(x,kid);n++;}catch(e){err=(e&&(e.code||e.message))||'unknown error';}}}
  catch(e){err=(e&&(e.code||e.message))||'unknown error';}
  const kt=((KB.list||[]).find(k=>k.id===kid)||{}).ti||'the known bug';
  BGA.act=`${n} ${n===1?'ticket was':'tickets were'} linked to “${kt}”, and their players were told.${err?' Some could not be: '+err+'.':''}`;
  BGA.list=null;bgaLoad();render();
}

/* ── hooks ── */
bgApi=(f=>function(){return f.apply(this,arguments).then(a=>S.view==='admin-bugs'&&(S.isDesk||S.isOwner)?dkApiWrap(a):a);})(bgApi);
{const i=DK_VIEWS.findIndex(v=>v.k==='all')+1;
  DK_VIEWS.splice(i,0,{k:'board',l:'Board',page:()=>dkBoard(),n:()=>''},{k:'dash',l:'Dashboard',page:()=>dkDash(),n:()=>''},{k:'queue',l:'One queue',page:()=>dkQueue(),n:()=>dkQCount()});}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||S.view!=='admin-bugs'||!dkSee())return;const a=el.dataset.act,id=el.dataset.id;
  if(a==='dk-copy'){dkCopy(id);return;}
  if(a==='dk-reload-ask'){DESK.rd[id]=DK_RELOAD;dkWrite(id,'reply');return;}
  if(a==='dk-sim-link'){dkSimLinkAll(id);return;}
  if(a==='dk-dash-area'){DESK.view='open';DESK.q='area:'+el.dataset.k;DESK.open='';render();return;}
  if(a==='dk-qt'){DKO.qt=DK_QT.some(([k])=>k===el.dataset.k)?el.dataset.k:'all';render();return;}
  if(a==='dk-q-go'){dkQGo(el.dataset.v,id);return;}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.classList||S.view!=='admin-bugs'||!dkSee())return;
  if(t.classList.contains('dk-area')){const id=t.dataset.id,b=(BGA.list||[]).find(x=>x.id===id),l=bgWhereLabel(t.value);if(!b)return;
    dkStaff(id,{area:t.value},t.value?`The area is now ${l}.`:'The area is back to what the player chose.',t.value?'set the area to '+l:'set the area back to the player’s');}
});
/* the board's drag and drop: a card dropped on a column changes its status (dkMove) */
document.addEventListener('dragstart',e=>{const c=e.target&&e.target.closest&&e.target.closest('.dk-card');if(!c)return;DKO.drag=c.dataset.id;c.classList.add('drag');try{e.dataTransfer.setData('text/plain',c.dataset.id);e.dataTransfer.effectAllowed='move';}catch(x){}});
document.addEventListener('dragend',()=>{DKO.drag='';document.querySelectorAll('.dk-card.drag,.dk-col.over').forEach(x=>x.classList.remove('drag','over'));});
document.addEventListener('dragover',e=>{const col=DKO.drag&&e.target&&e.target.closest&&e.target.closest('.dk-col');if(!col)return;e.preventDefault();document.querySelectorAll('.dk-col.over').forEach(x=>{if(x!==col)x.classList.remove('over');});col.classList.add('over');});
document.addEventListener('drop',e=>{const col=DKO.drag&&e.target&&e.target.closest&&e.target.closest('.dk-col');if(!col)return;e.preventDefault();const id=DKO.drag;DKO.drag='';col.classList.remove('over');dkMove(id,col.dataset.st);});
/* the chart's readout: a day's column, hovered or focused, shows its two numbers (written as text, never as markup) */
function dkTipShow(hit){
  const box=hit.closest('.dk-ch'),tip=box&&box.querySelector('.dk-tip');if(!tip)return;
  box.querySelectorAll('.dk-ch-day.on').forEach(x=>x.classList.remove('on'));hit.parentNode.classList.add('on');
  tip.textContent='';const h=document.createElement('b');h.textContent=hit.dataset.d;tip.appendChild(h);
  for(const [k,l,v] of [['n','new',hit.dataset.n],['r','resolved or closed',hit.dataset.r]]){const p=document.createElement('span');p.className='dk-tip-'+k;const s=document.createElement('strong');s.textContent=v;p.append(s,' '+l);tip.appendChild(p);}
  tip.hidden=false;const br=box.getBoundingClientRect(),r=hit.getBoundingClientRect();
  tip.style.left=Math.max(0,Math.min(br.width-tip.offsetWidth,r.left-br.left+r.width/2-tip.offsetWidth/2))+'px';
}
const dkTipHide=box=>{if(!box)return;const tip=box.querySelector('.dk-tip');if(tip)tip.hidden=true;box.querySelectorAll('.dk-ch-day.on').forEach(x=>x.classList.remove('on'));};
document.addEventListener('pointerover',e=>{const h=e.target&&e.target.closest&&e.target.closest('.dk-ch-hit');if(h)dkTipShow(h);});
document.addEventListener('pointerout',e=>{const box=e.target&&e.target.closest&&e.target.closest('.dk-ch');if(box&&!box.contains(e.relatedTarget))dkTipHide(box);});
document.addEventListener('focusin',e=>{const h=e.target&&e.target.closest&&e.target.closest('.dk-ch-hit');if(h)dkTipShow(h);});
document.addEventListener('focusout',e=>{const h=e.target&&e.target.closest&&e.target.closest('.dk-ch-hit');if(h)dkTipHide(h.closest('.dk-ch'));});
/*@lazy-end*/

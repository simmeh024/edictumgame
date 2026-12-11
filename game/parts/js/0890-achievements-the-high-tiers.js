/* ───────── achievements, the high tiers: 20 Platinum, 10 Prismatic and 2 Obsidian (12 November 2026) ─────────
   Long hauls on counts the game already keeps, a step or two above their Gold: chat lines and board posts (aTP,
   aCbPosts, from round four), the Assembly, the museum, expeditions, trade, spies and covert operations (one at most
   every CV_GAP, eight hours, so 1,500 is more than a year's work), gold medals, Flock, the passport, the flag
   competition, briefings, land claims and rare desk tasks. Here, after the alliance and flag sections, so alDays and
   flcPlaces exist. Each pays land credits of its own (ACH_TIER_LC) as well as prestige; the Obsidian ones are secret
   until earned (OBS_HINT), as every Obsidian is. */
/* Platinum */
achDef('dip','dip-ch5000','p','Voice of the Region','Send 5,000 lines in the chat. People know your typing from the next room.',5000,x=>aTP(x,'rch'));
achDef('dip','dip-cbp500','p','Leader Writer','Write 500 posts on the Community Board, topics and replies together.',500,aCbPosts);
achDef('dip','dip-old365','p','Through Thick and Thin','Stay 365 days in the same alliance.',365,alDays,{mp:1});
achDef('dip','asm-vote120','p','Worn Green Leather','Vote in 120 Assembly counts. The bench has your shape now.',120,x=>aT(x,'asm:vote'));
achDef('dip','asm-mine15','p','Lawgiver of the Reach','See fifteen resolutions you proposed pass the Assembly.',15,x=>aT(x,'asm:mine'));
achDef('mus','mus-tk250','p','Record Attendance','Collect the museum’s takings on 250 days.',250,x=>aTP(x,'mw:takings'));
achDef('mus','mus-yr100','p','Star of the Guidebook','Lead your region’s museums on 100 days.',100,x=>aMw(x)?aMw(x).yr:0);
achDef('exp','exp-100','p','No Blank Spaces','Send 100 expeditions. The mapmakers have run out of sea serpents to draw.',100,x=>Math.max(aT(x,'exp'),(x.n.disc||[]).length));
achDef('exp','exp-first25','p','Named After You','Make 25 first discoveries.',25,aFirst);
achDef('eco','eco-trade100','p','Merchant Prince','Sign 100 trade deals.',100,x=>aT(x,'log:trade'));
achDef('spy','spy-300','p','The Old Firm','Send 300 spies. Some of them have retired into your other spies.',300,x=>aT(x,'spy'));
achDef('spy','cov-200','p','Station Director','Carry out 200 covert operations.',200,x=>aT(x,'cov'));
achDef('games','games-g40','p','Golden Generation','Win 40 gold medals.',40,aGolds);
achDef('soc','flk-1000','p','Thought Leader','Post 1,000 peeps on Flock. Your followers have followers.',1000,x=>aT(x,'flk'));
achDef('pass','pass-days100','p','A Hundred Days Abroad','Collect new entry stamps on 100 different days.',100,x=>ppStats(x.n).dd);
achDef('flag','fc-judge300','p','Flag Connoisseur','Score 300 flags in the flag competition.',300,x=>aT(x,'fcj'));
achDef('flag','fc-podium10','p','Podium Furniture','Finish in the first three of ten flag competitions.',10,x=>flcPlaces(x).length);
achDef('gov','brf-250','p','Briefed to the Eyeballs','Answer 250 daily briefings.',250,x=>aT(x,'brf'));
achDef('land','land-claim150','p','Claims Commissioner','Claim 150 hexes with land credits.',150,aClaims);
achDef('found','desk-rare200','p','Rarer Than Rare','Finish 200 rare desk tasks.',200,x=>ddrOf(x.n));
/* Prismatic */
achDef('dip','dip-ch20000','x','The Region’s Wireless','Send 20,000 lines in the chat. Somewhere a transmitter mast is named after you.',20000,x=>aTP(x,'rch'));
achDef('dip','dip-cbp1500','x','Fourth Estate','Write 1,500 posts on the Community Board.',1500,aCbPosts);
achDef('dip','asm-vote200','x','Two Hundred Divisions','Vote in 200 Assembly counts.',200,x=>aT(x,'asm:vote'));
achDef('mus','mus-yr365','x','Museum of the Age','Lead your region’s museums on 365 days.',365,x=>aMw(x)?aMw(x).yr:0);
achDef('spy','cov-600','x','The Long Shadow','Carry out 600 covert operations.',600,x=>aT(x,'cov'));
achDef('games','games-g100','x','A Hundred Anthems','Win 100 gold medals. The band can play yours in its sleep.',100,aGolds);
achDef('soc','flk-5000','x','The Whole Flock Follows','Post 5,000 peeps on Flock.',5000,x=>aT(x,'flk'));
achDef('gov','brf-500','x','Nothing Gets Past You','Answer 500 daily briefings.',500,x=>aT(x,'brf'));
achDef('eco','eco-svc600','x','Every Stone Turned','Dig up six hundred survey caches.',600,x=>aT(x,'svc'));
achDef('eco','eco-trade300','x','Merchant Republic','Sign 300 trade deals.',300,x=>aT(x,'log:trade'));
/* Obsidian */
achDef('mus','obs-mus','o','The Eternal Exhibition','Lead your region’s museums on 730 days. The guidebooks have stopped listing anyone else.',730,x=>aMw(x)?aMw(x).yr:0,{sec:OBS_HINT});
achDef('spy','obs-cov','o','The Shadow State','Carry out 1,500 covert operations. Nobody can prove any of them.',1500,x=>aT(x,'cov'),{sec:OBS_HINT});

/* ── the staff's page: admin portal › Game content › Flag competition (view admin-flagc) ──
   Every entry of a month with its nation, live score and reports; every judge with what looks odd about their scores
   (functions/flagcomp-core.js fcSuspect: a drive-by visit to lift one flag, one flag far above the judge's others, the
   same score for everything); the reports judges sent. Staff take a flag out (audited, with a reason) or dismiss its
   reports, and may run a close that is due. All of it comes from the civic ops fcAdmin, fcRemove, fcDismiss, fcCloseNow. */
const FCA={d:null,busy:false,err:'',id:'',ask:'',why:'',msg:'',seq:0};
const FCA_NOTE={drive:['Drive-by','Scored at most two flags and gave one of them 4.6 or more'],fav:['Lifts one flag','Gave a flag two stars or more above what the other judges gave it'],flat:['Same for all','Five or more flags, every one within 0.4 stars of the same score']};
const FCA_WHY={hate:'A symbol of hate or extremism',copy:'A copy of another nation’s flag',other:'Something else'};
async function fcaLoad(){
  const q=++FCA.seq;FCA.busy=true;FCA.err='';if(S.view==='admin-flagc')render();
  try{const d=await cbCall({op:'fcAdmin',...(FCA.id?{id:FCA.id}:{})});if(q!==FCA.seq)return;FCA.d=d;FCA.id=d.id;if(d.id===d.cur)window.fcaRep=new Set((d.reports||[]).map(r=>r.e)).size;}
  catch(e){if(q!==FCA.seq)return;FCA.err=e&&e.message?e.message:'The competition could not be loaded.';}
  FCA.busy=false;if(S.view==='admin-flagc')render();
}
async function fcaAct(op,e){
  if(FCA.busy)return;FCA.busy=true;FCA.msg='';render();
  try{const r=await cbCall({op,e,id:FCA.id,...(op==='fcRemove'?{why:String(FCA.why||'').trim().slice(0,300)}:{})});
    FCA.msg=op==='fcRemove'?(r&&r.ok?'The flag is out of the competition.':'That flag was already gone.'):op==='fcDismiss'?'Its reports are dismissed.':'The close has run.';FCA.ask='';FCA.why='';}
  catch(err){FCA.msg=err&&err.message?err.message:'That did not go through.';}
  FCA.busy=false;await fcaLoad();
}
const fcaMonths=()=>{const out=[];let id=flcCur();for(let i=0;i<7;i++){out.push(id);id=flcPrev(id);}return out;};
const fcaFlag=(fl,label)=>{const f=flcFlag(fl);return `<span class="adm-oflag">${f?flagSVG(f,label||''):''}</span>`;};
const fcaWho=(nm,uid,rg)=>`<b>${esc(nm||'A former nation')}</b>${rg?`<br><span class="hint">${esc(regName(rg))}</span>`:''}${uid?`<br><button type="button" class="linkish small" data-act="admin-inspect" data-id="${esc(uid)}">Inspect player</button>`:''}`;
function fcaView(){
  const head=`<p class="eyebrow">Admin portal</p><h1 class="display">Flag competition</h1>
    <p class="lede">Every flag entered this month with its nation and its score so far, the judges and anything odd in their scores, and the flags judges reported. Players never see names before the results; you do.</p>`;
  if(!S.db)return admShell('admin-flagc',head+'<div class="info">The competition needs a connection. This page works once the game is connected.</div>');
  if(!FCA.d&&!FCA.busy&&!FCA.err)setTimeout(fcaLoad,0);
  const d=FCA.d,months=fcaMonths();
  const bar=`<div class="row fca-bar"><div class="field"><label for="fca-month">Competition</label><select class="input" id="fca-month">${months.map(m=>`<option value="${m}"${(FCA.id||months[0])===m?' selected':''}>${esc(flcMonth(m))}</option>`).join('')}</select></div>
    <button type="button" class="btn ghost" data-act="fca-refresh"${FCA.busy?' disabled':''}>${FCA.busy?'Loading…':'Refresh'}</button>
    ${d&&d.phase==='done'&&d.st!=='done'&&d.entries.length?`<button type="button" class="btn" data-act="fca-close"${FCA.busy?' disabled':''}>Run the close now</button>`:''}</div>`;
  if(FCA.err)return admShell('admin-flagc',head+bar+`<div class="info">${esc(FCA.err)}</div>`);
  if(!d)return admShell('admin-flagc',head+bar+'<p class="hint">Loading the competition…</p>');
  const ph={soon:'Not open yet',enter:'Entries open',judge:'Judging',done:d.st==='done'?'Results published':'Judging over, not yet closed'}[d.phase]||d.phase;
  const open=d.id===d.cur&&d.phase!=='done',ratings=d.entries.reduce((s,e)=>s+(e.n||0),0),repFlags=new Set(d.reports.map(r=>r.e));
  const kpis=`<div class="adm-kpis">${[[ph,'Phase'],[d.entries.length,'Flags entered'],[d.judges.length,'Judges'],[ratings,'Ratings'],[repFlags.size,'Flags reported'],[d.judges.filter(j=>j.notes.length).length,'Judges marked']].map(([v,l])=>`<div class="adm-kpi"><b>${esc(String(v))}</b><span>${l}</span></div>`).join('')}</div>
    <p class="hint">Entries ${esc(flcDay(d.t.open))} to ${esc(flcDay(d.t.judge))} · judging to ${esc(flcWhen(d.t.close))} · an entrant must score ${d.duty} ${d.duty===1?'flag':'flags'}${d.res?` · ${d.res.all} placed, ${d.res.need} ratings needed`:''}.</p>
    ${FCA.msg?`<p class="info" role="status">${esc(FCA.msg)}</p>`:''}`;
  const byE=new Map(d.entries.map(e=>[e.e,e])),owner=u=>(d.owners&&d.owners[u])||{};
  const removeBox=e=>!open?'':FCA.ask===e.e?`<div class="fca-ask"><label class="u-sr" for="fca-why">Why the flag is taken out</label><input class="input" id="fca-why" maxlength="300" placeholder="Reason (kept in the audit log)" value="${esc(FCA.why)}"><div class="row"><button type="button" class="btn small adm-danger" data-act="fca-remove" data-e="${esc(e.e)}"${FCA.busy?' disabled':''}>Take it out</button><button type="button" class="btn ghost small" data-act="fca-ask" data-e="">Cancel</button></div></div>`
    :`<button type="button" class="btn ghost small" data-act="fca-ask" data-e="${esc(e.e)}">Take it out…</button>`;
  /* the reports, a flag at a time */
  const reps=repFlags.size?`<h2 class="h2">Reported flags</h2><ul class="fca-reps">${[...repFlags].map(eid=>{const e=byE.get(eid),rs=d.reports.filter(r=>r.e===eid);
    return `<li class="fca-rep">${e?fcaFlag(e.fl,'The reported flag'):'<span class="hint">The flag is gone</span>'}<div class="fca-rep-x"><p>${e?`Entered by ${fcaWho(e.nm,e.u,e.rg)}`:''}</p>
      <ul class="fca-rep-l">${rs.map(r=>`<li><span class="chip">${esc(FCA_WHY[r.why]||r.why)}</span> from <b>${esc(r.byNm||'a nation')}</b> · ${esc(rel(r.t))}${r.note?`<br><q>${esc(r.note)}</q>`:''}</li>`).join('')}</ul>
      <div class="row">${e?removeBox(e):''}<button type="button" class="btn ghost small" data-act="fca-dismiss" data-e="${esc(eid)}"${FCA.busy?' disabled':''}>Dismiss the reports</button></div></div></li>`;}).join('')}</ul>`:'';
  /* every entry */
  const entries=`<h2 class="h2">Entries (${d.entries.length})</h2>${d.entries.length?`<div class="tbl-wrap"><table class="tbl fca-tbl"><thead><tr><th>Flag</th><th>Nation</th><th>Entered</th><th class="num">Ratings</th><th class="num">Score</th><th>Entrant scored</th><th>Notes</th>${open?'<th>Actions</th>':''}</tr></thead><tbody>${d.entries.map(e=>`<tr${e.rp?' class="fca-hot"':''}><td>${fcaFlag(e.fl,'Flag of '+(e.nm||'a nation'))}</td><td>${fcaWho(e.nm,e.u,e.rg)}</td><td>${esc(rel(e.t))}</td><td class="num">${e.n}</td>
      <td class="num">${e.n?(+e.s).toFixed(2):'–'}${e.sus?`<br><span class="hint" title="Without the ${e.sus} marked ${e.sus===1?'rating':'ratings'}">${e.cn?(+e.clean).toFixed(2):'–'} without ${e.sus} marked</span>`:''}</td>
      <td>${e.judged>=d.duty?`${e.judged} ✓`:`<span class="fca-warn">${e.judged} of ${d.duty}</span>`}</td><td>${e.rp?`<span class="chip">${e.rp} ${e.rp===1?'report':'reports'}</span> `:''}${e.sus?`<span class="chip">${e.sus} marked ${e.sus===1?'rating':'ratings'}</span>`:''}</td>${open?`<td>${removeBox(e)}</td>`:''}</tr>`).join('')}</tbody></table></div>`:'<p class="hint">No flag entered.</p>'}`;
  /* every judge */
  const judges=`<h2 class="h2">Judges (${d.judges.length})</h2><p class="hint">${Object.values(FCA_NOTE).map(([l,h])=>`<b>${l}</b>: ${h.toLowerCase()}.`).join(' ')} Marks are for a look, not proof: nothing is taken out by itself.</p>
    ${d.judges.length?`<div class="tbl-wrap"><table class="tbl fca-tbl"><thead><tr><th>Judge</th><th class="num">Flags scored</th><th class="num">Mean</th><th>Nation founded</th><th>Entered</th><th>Marks</th></tr></thead><tbody>${d.judges.map(j=>{const fv=j.fav&&byE.get(j.fav);
      return `<tr${j.notes.length?' class="fca-hot"':''}><td>${fcaWho(j.nm,j.uid,j.rg)}</td><td class="num">${j.n}</td><td class="num">${(+j.mean).toFixed(2)}</td><td>${j.f?esc(rel(j.f)):'<span class="hint">unknown</span>'}</td><td>${j.entered?'Yes':'No'}</td>
        <td>${j.notes.map(k=>`<span class="chip" title="${esc(FCA_NOTE[k][1])}">${esc(FCA_NOTE[k][0])}</span>`).join(' ')}${fv?`<span class="fca-fav">${fcaFlag(fv.fl,'The flag they favour')} ${esc(fv.nm||'')}</span>`:''}</td></tr>`;}).join('')}</tbody></table></div>`:'<p class="hint">Nobody has scored a flag.</p>'}`;
  return admShell('admin-flagc',head+bar+kpis+reps+entries+judges);
}
ADM_VIEWS.push('admin-flagc');ADM_ICONS['admin-flagc']=NAV_ICONS.flagcomp;
shell=(f=>function(){if(S.view==='admin-flagc'&&S.isOwner)return fcaView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v==='admin-flagc'&&S.view!=='admin-flagc'){FCA.d=null;FCA.err='';FCA.msg='';FCA.ask='';FCA.why='';}return f.apply(this,arguments);})(go);

/* ───────── Certamen: the weekly competition of every region together ─────────
   One edition a week, in seasons of seven, a category a week: Sedes Potestatis (the seat of power), Scutum (the arms),
   Vexillum (the flag), Scriptura (the script), Moneta (a banknote), Persona (a portrait) and Diploma (the passport).
   Every edition runs on the same UTC clock: entries from Saturday 12:00 to Wednesday 00:00, voting to Saturday 00:00,
   the results then, and twelve hours later the next edition opens. Season I runs in that order; each season after
   swaps a neighbour or two (functions/certamen-core.js ctSeasonOrder), written ahead in certamenPlan/main.
   All of it is kept by the server (functions/certamen.js, civic ops ct*): an entry is a copy the server takes of the
   design in the nation's own save, so it cannot be changed afterwards; the gallery (certamen/{e}/gallery, public once
   voting opens) shows each entry without a name and under neutral words, in an order of the voter's own; a ballot is
   up to CT_RULES.VOTES distinct entries, never one's own, each worth one vote, and may be changed until voting closes.
   Vote totals stay sealed until the results (certamen/{e}.res and the hall). The schedule moves an edition on every
   five minutes whether or not anyone plays (functions/home-live.js), and this page's request does the same.
   CT_RULES, the calendar, CT_KEYS and the copy below repeat functions/certamen-core.js (test/certamen.test.mjs holds
   them together). The goods are added here, once, from the public podium (n.ctp: 'E/place'); each first place's week
   of the Chancery Club is the server's to give. n.cte lists the editions entered ('E:category'), n.ctv those voted
   in, n.cts the last edition whose results the bell announced. */
const CT_RULES={START:Date.UTC(2026,11,5,12),WEEK:7*DAY,ENTER_MS:3.5*DAY,VOTE_MS:3*DAY,CATS:['sedes','scutum','vexillum','scriptura','moneta','persona','diploma'],VOTES:3,PRIZES:[300,150,75],CLUB_DAYS:7,PAGE:24,VOTE_AGE:DAY};
const CT_KEYS={sedes:['ofc','flag','cz','rpt','ruler','seed','name','founded','la','ach','ofu'],scutum:['cz','motto','scr','seed','name','animal'],vexillum:['flag'],scriptura:['scr','seed','name'],
  moneta:['cur','cuF','cuI','scr','name','seed','leader','ruler','capital','animal','motto','flag','founded','sport','cz','rpt','cab','la','cities','sp'],persona:['rpt','cpt','cdc','cz','ruler','seed','name','founded','la','flag','cab'],diploma:['pp','name','pretitle','flag','cz','founded','demonym','capital','seed']};
const CT_CAT={
  sedes:{l:'Sedes Potestatis',e:'Seat of Power',d:'A seat of power: your own office, or any of the thirteen rooms decorated just for Certamen. The room, its floor and walls, the furniture you placed, the flags, arms and leader on show.',k:'Judge the room as a whole: the mood, the arrangement and the care in the details.',go:'nation',gol:'Redecorate on your nation’s page'},
  scutum:{l:'Scutum',e:'National shield',d:'Your coat of arms from the Arms Studio: the shield, its division and charges, crest, supporters and motto.',k:'Creativity, composition, symbolism and identity.',go:'customise',gol:'Open the Arms Studio'},
  vexillum:{l:'Vexillum',e:'National flag',d:'Your national flag, as it flies over your land.',k:'Would you know it from across a valley? Simplicity, colour, composition and meaning.',go:'customise',gol:'Open the flag designer'},
  scriptura:{l:'Scriptura',e:'National writing system',d:'Your nation’s script from the Script Studio. Every entry shows the same 36 signs and writes the same phrase, so the scripts meet on equal terms.',k:'Beauty, consistency and character.',go:'customise',gol:'Open the Script Studio'},
  moneta:{l:'Moneta',e:'National banknote',d:'One note of your currency, its face as the Note Studio draws it. Choose which value to enter.',k:'Engraving, colour, composition and the sense of a real currency.',go:'customise',gol:'Open the Note Studio'},
  persona:{l:'Persona',e:'Character portrait',d:'One portrait: your head of government or one of your ministers. Choose who stands for your nation.',k:'Character, style and how well the look is put together.',go:'nation',gol:'Change portraits on your nation’s page'},
  diploma:{l:'Diploma',e:'National passport',d:'The cover of your passport and its entry stamp, as the passport designer makes them. Only your nation’s own fictional details appear.',k:'Cover, foil, ornament and stamp: would you be proud to carry it?',go:'customise',gol:'Open the passport designer'}};
/* the region chat's line when an edition opens for entries (functions/certamen.js, announce; the words repeat
   functions/certamen-core.js CT_ANN): the category's icon, its words, how things stand now and a link to the page */
const CT_ANN={sedes:'Sedes Potestatis is open: show the world your seat of power.',scutum:'Scutum is open: enter your coat of arms.',vexillum:'Vexillum is open: enter your national flag.',
  scriptura:'Scriptura is open: enter your nation’s script.',moneta:'Moneta is open: enter your finest banknote.',persona:'Persona is open: enter a portrait of your leader or a minister.',diploma:'Diploma is open: enter your passport.'};
const CT_ICON={
  sedes:NAV_SVG('<path d="M7.5 14V5.5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2V14"/><path d="M5.5 11h13v3.5h-13z"/><path d="M7.5 14.5V21M16.5 14.5V21M12 6.5v2.5"/>',16),
  scutum:NAV_SVG('<path d="M12 3l7 2.5V11c0 4.6-3 8.1-7 10-4-1.9-7-5.4-7-10V5.5z"/><path d="M12 3v18M5 11h14"/>',16),
  vexillum:NAV_SVG('<path d="M5.5 21V3.5"/><path d="M5.5 4.5c2.5-1.3 4.5-1.3 6.5 0s4.5 1.3 6.5 0V13c-2 1.3-4.5 1.3-6.5 0s-4-1.3-6.5 0"/>',16),
  scriptura:NAV_SVG('<path d="M19.5 4.5C13 5 8.5 9.5 7 17"/><path d="M19.5 4.5c-.5 6.5-5 10.5-12 12.5"/><path d="M7 17l-2.5 3.5M10.5 13l3.5.6"/>',16),
  moneta:NAV_SVG('<rect x="2.5" y="6.5" width="19" height="11" rx="1.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 10v4M18 10v4"/>',16),
  persona:NAV_SVG('<rect x="4.5" y="3" width="15" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7.5 18c.8-2.6 2.5-3.8 4.5-3.8s3.7 1.2 4.5 3.8"/>',16),
  diploma:NAV_SVG('<rect x="5" y="2.5" width="14" height="19" rx="1.5"/><circle cx="12" cy="10.5" r="3.6"/><path d="M8.4 10.5h7.2M12 6.9c-1.4 1.2-1.4 6 0 7.2M12 6.9c1.4 1.2 1.4 6 0 7.2M9 17.5h6"/>',16)};
function ctAnnHtml(m){
  const c=m.ctc,C=CT_CAT[c],w=CT_ANN[c]||'',x=ctTimes(m.cte),now=ctNow(),at=t=>`${fmtDate(t)}, ${fmtTime(t)}`;
  const words=C&&w.startsWith(C.l)?`<b>${esc(C.l)}</b>${esc(w.slice(C.l.length))}`:esc(w);
  const then=now<x.close?`Entries close ${esc(at(x.close))}.`:now<x.end?`Voting is open until ${esc(at(x.end))}.`:'The results are out.';
  return `${words} ${then} <a href="#certamen" data-act="go" data-v="certamen">Open Certamen</a>`;
}
for(const [k,v] of Object.entries({'Certamen (Contest)':'Certamen (Concours)','Open Certamen':'Ouvrir Certamen'}))if(!(k in FR_UI))FR_UI[k]=v;
const CT_PHRASE='ALL ROADS LEAD TO THE FORUM';
const CT_PHRASE_LINES=['ALL ROADS','LEAD TO','THE FORUM'];   /* a line each, so every script is drawn at one size */
const CT_ANON={name:'Civitas',ruler:'Civis',leader:'Civis',capital:'Caput',demonym:'Civitan',pretitle:''};
const ctEd=t=>t<CT_RULES.START?1:Math.floor((t-CT_RULES.START)/CT_RULES.WEEK)+1;
const ctTimes=e=>{const open=CT_RULES.START+(e-1)*CT_RULES.WEEK,close=open+CT_RULES.ENTER_MS,end=close+CT_RULES.VOTE_MS;return {open,close,end,next:open+CT_RULES.WEEK};};
const ctClock=(e,t)=>{const x=ctTimes(e);return t<x.open?'scheduled':t<x.close?'entries':t<x.end?'voting':'finalising';};
const ctPhaseOf=(e,t,st)=>{if(st==='cancelled')return 'cancelled';const c=ctClock(e,t);return c!=='finalising'?c:st==='archived'?'archived':st==='results'?'results':'finalising';};
function ctRoman(x){let n=Math.floor(+x||0),o='';if(n<=0||n>=4000)return String(n);for(const [v,s] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){o+=s;n-=v;}return o;}
const ctAllowOf=(n,own)=>Math.max(0,Math.min(CT_RULES.VOTES,(n||0)-(own?1:0)));
/* the plan's seasons (certamenPlan/main), as functions/certamen-core.js ctWhere reads them */
function ctWhere(plan,e){const s=(plan&&plan.s)||plan||{};for(const k of Object.keys(s).map(Number).filter(x=>x>=1).sort((a,b)=>a-b)){const S=s[k];if(S&&Array.isArray(S.c)&&e>=S.e&&e<S.e+S.c.length)return {s:k,w:e-S.e+1,c:S.c[e-S.e]};}return null;}
/* Sedes Potestatis takes any office: the nation's own (n.ofc) or its room for Certamen (n.cto {r, d?}), any of the
   thirteen rooms decorated for the competition alone (functions/certamen-core.js ctOffice, which this repeats) */
const CT_ROOMS=['oval','throne','glass','bunker','squat','board','committee','gilded','atrium','parlour','patriarch','circle','sanctum'];
const ctObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
function ctRoomOf(c){if(!ctObj(c)||!CT_ROOMS.includes(c.r))return null;return ctObj(c.d)&&c.d.r===c.r?{r:c.r,d:c.d}:{r:c.r};}
function ctOffice(n,opt){const own=n&&ctObj(n.ofc)?n.ofc:null,ct=n?ctRoomOf(n.cto):null;if(opt==='ct'&&ct)return {o:'ct',v:ct};if(own)return {o:'own',v:own};return ct?{o:'ct',v:ct}:null;}
/* the copy the server takes (certamen-core.js ctSnap), for the preview: the same parts of the same nation */
function ctSnapLocal(cat,n,opt){
  const keys=CT_KEYS[cat];if(!keys||!n)return null;const o={};
  const office=cat==='sedes'?ctOffice(n,opt):null;if(cat==='sedes'&&!office)return null;if(office)opt=office.o;
  for(const k of keys){const v=office&&k==='ofc'?office.v:n[k];if(v===undefined||v===null)continue;
    if(k==='ach'){const a={};for(const s of Object.values(OFC_SETS))if(v[s])a[s]=v[s];o.ach=a;}
    else if(k==='cities'){if(Array.isArray(v))o._nc=v.length;}
    else if(k==='sp'){if(v&&v.moon)o._moon=1;}
    else if(k==='pp'){const p={};for(const f of ['c','g','s','ds','hs','cr'])if(v[f]!==undefined)p[f]=v[f];o.pp=p;}
    else o[k]=v;}
  if(opt!==undefined&&opt!==null&&opt!=='')o._o=opt;
  return JSON.stringify(o);
}
/* the gallery's copy, as the server masks it (certamen-core.js ctMask), for the preview of what voters see */
function ctMaskLocal(text){
  let o;try{o=JSON.parse(text);}catch(e){return null;}if(!o||typeof o!=='object')return null;
  const r=o.rpt&&typeof o.rpt==='object'?o.rpt:null;
  if(r||o.ruler||o.name){const seed=r&&typeof r.s==='string'&&r.s?r.s:(o.ruler?'ruler:'+o.ruler:'leader:'+((o.seed||o.name)||''));if(r||'rpt' in o||o.ruler)o.rpt=Object.assign({},r||{},{s:seed});}
  if(typeof o.name==='string')o._pph=hash(String(o.name||'x')+':passport');
  for(const [k,v] of Object.entries(CT_ANON))if(k in o)o[k]=v;
  return JSON.stringify(o);
}
const ctStable=v=>{if(Array.isArray(v))return '['+v.map(ctStable).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+ctStable(v[k])).join(',')+'}';return JSON.stringify(v);};
const ctSame=(a,b)=>{try{return ctStable(JSON.parse(a))===ctStable(JSON.parse(b));}catch(e){return a===b;}};

const CT={st:null,at:0,skew:0,busy:'',loading:false,ver:0,err:'',tab:'now',sum:{},off:[],watch:'',plan:null,gal:null,ballot:null,saved:null,saving:false,again:false,
  art:new Map(),hall:{},rep:null,repWhy:'',repNote:'',reported:{},opt:{},room:'',big:null,asked:{},past:{},pastAt:0};
const ctNow=()=>Date.now()+CT.skew;
const ctCur=()=>ctEd(ctNow());
const ctMark=()=>{try{NVX.ver++;}catch(e){}};
const CT_SAY=['registration_required','nation_too_young','moderated','banned','nation_required','region_disabled','ct_closed','ct_not_voting','ct_cancelled','ct_empty','ct_own','ct_gone','ct_reports','ct_plan','permission-denied','invalid-argument'];
function ctErr(e,what){toast(e&&CT_SAY.includes(e.code)&&e.message?e.message:`${what} did not go through. Try again in a moment.`);}
const ctTitle=(e,w,c)=>`Season ${ctRoman(w?w.s:1)}, Edition ${ctRoman(e)}${c&&CT_CAT[c]?': '+CT_CAT[c].l:''}`;
const ctDay=t=>{try{return new Date(t).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});}catch(e){return '';}};
const ctWhen=t=>{try{return new Date(t).toLocaleString('en-GB',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',timeZone:'UTC'})+' UTC';}catch(e){return '';}};
const ctOrd=k=>k+(k%10===1&&k%100!==11?'st':k%10===2&&k%100!==12?'nd':k%10===3&&k%100!==13?'rd':'th');
/* where an edition stands: its summary's season and week if written, else the plan's */
function ctInfo(e){const s=CT.sum[e];if(s&&s.c)return {s:s.s,w:s.w,c:s.c};return ctWhere(CT.plan||(CT.st&&{s:CT.st.plan}),e);}
const ctSeenKey=e=>'edictum.ct.seen.'+myId()+'.'+e;
function ctRevealed(e){try{return localStorage.getItem(ctSeenKey(e))==='1';}catch(x){return false;}}
function ctReveal(e){try{localStorage.setItem(ctSeenKey(e),'1');}catch(x){}}
const ctVisKey=e=>'edictum.ct.vis.'+myId()+'.'+e;
function ctVisited(e){try{return localStorage.getItem(ctVisKey(e))||'';}catch(x){return '';}}
function ctVisit(e,ph){try{localStorage.setItem(ctVisKey(e),ph);}catch(x){}}

/* the public summaries of the editions around now, and the plan: for the page, the prizes, the laurel and the bell */
function ctWatch(){if(hmQuiet())return;
  if(!S.db)return;const e=ctCur(),ids=[e-1,e,e+1].filter(x=>x>=1),want=ids.join();
  if(CT.watch===want)return;
  for(const f of CT.off)try{f();}catch(x){}
  CT.off=[];CT.watch=want;
  for(const c of ids)try{CT.off.push(S.db.doc('certamen/'+c).as('certamen.edition').onSnapshot(s=>{CT.sum[c]=s&&s.exists?s.data():null;ctMark();ctDue(c);ctClaims();if(S.view==='certamen')render();},()=>{}));}catch(x){}
  try{CT.off.push(S.db.doc('certamenPlan/main').as('certamen.plan').onSnapshot(s=>{CT.plan=s&&s.exists?s.data():null;if(S.view==='certamen')render();},()=>{}));}catch(x){}
  ctPastLoad(4);
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{ctWatch();}catch(e){}return r;})(connect);
/* older editions, read once: for prizes a winner has not yet opened the game for, and the Hall of Champions */
function ctPastLoad(k){
  if(!S.db)return;const e=ctCur();
  for(let c=e-2;c>=Math.max(1,e-1-k);c--){if(c in CT.sum||CT.past[c])continue;CT.past[c]=1;const x=c;
    S.db.doc('certamen/'+x).get().then(s=>{CT.sum[x]=s&&s.exists?s.data():null;ctClaims();if(S.view==='certamen')render();},()=>{CT.sum[x]=null;});}
}
/* an edition whose time has moved on is moved on by the schedule; if it has not been yet, this game asks once,
   a little apart from everyone else */
function ctDue(c){
  const d=CT.sum[c],ph=ctClock(c,ctNow());if(!d||d.st==='cancelled'||CT.asked['due'+c+ph])return;
  const late=(ph==='voting'&&!d.pub)||(ph==='finalising'&&d.st!=='results'&&d.st!=='archived')||(ph==='entries'&&d.st==='scheduled');
  if(!late)return;CT.asked['due'+c+ph]=1;setTimeout(()=>ctLoad(true),500+Math.random()*12000);
}
/* a load runs beside the player's own actions (CT.loading, never CT.busy, so a click on Enter during one is never
   swallowed); an entry or withdrawal made while it ran makes its answer stale, so it asks again (CT.ver) */
async function ctLoad(force){
  if(!S.db||!S.nation||S.nation.npc||CT.loading)return;
  if(!force&&CT.st&&Date.now()-CT.at<60000)return;
  CT.loading=true;const v0=CT.ver;
  try{const r=await cbCall({op:'ctState'});if(CT.ver!==v0){CT.loading=false;setTimeout(()=>ctLoad(true),0);return;}const changed=!CT.st||CT.st.e!==r.e||CT.st.phase!==r.phase;CT.st=r;CT.at=Date.now();CT.skew=r.now-Date.now();CT.err='';
    if(r.plan&&!CT.plan)CT.plan={s:r.plan};
    if(changed||CT.saved===null){CT.ballot=(r.ballot||[]).slice();CT.saved=(r.ballot||[]).slice();}
    if(changed)CT.gal=null;ctWatch();try{ctSeen();}catch(e){}}
  catch(e){CT.at=Date.now();CT.err=(e&&e.code==='unavailable')?'Certamen cannot be reached right now.':'Certamen could not be loaded. Try again in a moment.';}
  CT.loading=false;ctMark();if(S.view==='certamen')render();
}

/* ── the prizes: the podium is public and the server's, so each nation on it adds its own goods, once ── */
const CT_PLACE=/^\d{1,5}\/[123]$/;
NORM_HOOKS.push((n,d)=>{
  if(d&&Array.isArray(d.ctp)){const seen=new Set(),a=d.ctp.filter(x=>typeof x==='string'&&CT_PLACE.test(x)&&!seen.has(x.split('/')[0])&&seen.add(x.split('/')[0])).slice(-80);if(a.length)n.ctp=a;else delete n.ctp;}else delete n.ctp;
  if(d&&Array.isArray(d.cte)){const a=[...new Set(d.cte.filter(x=>typeof x==='string'&&/^\d{1,5}:[a-z]{3,12}$/.test(x)))].slice(-120);if(a.length)n.cte=a;else delete n.cte;}else delete n.cte;
  if(d&&Array.isArray(d.ctv)){const a=[...new Set(d.ctv.filter(x=>Number.isInteger(x)&&x>=1&&x<100000))].slice(-120);if(a.length)n.ctv=a;else delete n.ctv;}else delete n.ctv;
  if(d&&Number.isInteger(d.cts)&&d.cts>=1)n.cts=d.cts;else delete n.cts;
});
COMMIT_HOOKS.push(n=>{
  if(!n)return;const g=n._ctg;delete n._ctg;if(!Array.isArray(g))return;const out=[];
  for(const x of g){const e=x&&x[0],pl=x&&x[1],amt=CT_RULES.PRIZES[pl-1];if(!amt||!Number.isInteger(e))continue;
    const now=Date.now(),st=stockNow(n,now);st.goods=stockLimit(n,'goods',num0(st.goods)+amt,st.goods);n.stock=roundStock(st);n.stockAt=now;
    out.push(`Your entry took ${ctOrd(pl)} place in Certamen, Edition ${ctRoman(e)}: ${amt} goods${pl===1?`, and ${CT_RULES.CLUB_DAYS} days of the Chancery Club`:''}.`);}
  return out;
});
/* an entry the server holds counts as an edition entered, also when another device made it */
function ctSeen(){
  const st=CT.st,n=S.nation;if(!st||!n||!n.name||n.npc||OBS||PV)return;
  const m0=clone(n);let ch=false;
  if(st.mine&&st.c){const k=st.e+':'+st.c;if(!(n.cte||[]).includes(k)){m0.cte=[...(m0.cte||[]),k].slice(-120);ch=true;}}
  if(st.phase==='voting'&&(st.ballot||[]).length&&!(n.ctv||[]).includes(st.e)){m0.ctv=[...(m0.ctv||[]),st.e].slice(-120);ch=true;}
  if(ch)commit(m0);
}
function ctClaims(){
  const n0=S.nation;if(!n0||!n0.name||n0.npc||OBS||PV)return;const me=myId();if(!me)return;
  const have=new Set((n0.ctp||[]).map(x=>+x.split('/')[0])),due=[];let news=0;
  for(const k of Object.keys(CT.sum)){const c=+k,d=CT.sum[k];if(!d||!(d.st==='results'||d.st==='archived')||!d.res||!Array.isArray(d.res.top))continue;
    const r=d.res.top.find(r=>r&&r.u===me);if(r&&r.pl>=1&&r.pl<=CT_RULES.PRIZES.length&&!have.has(c))due.push([c,r.pl]);
    if(d.res.top.length&&(!n0.cts||c>n0.cts)&&(d.res.at||0)>(+n0.founded||0)&&c>news)news=c;}
  if(!due.length&&!news)return;
  const m=clone(n0),t=Date.now(),add=[];
  if(due.length){m.ctp=(m.ctp||[]).concat(due.map(x=>x[0]+'/'+x[1]));m._ctg=due;for(const x of due)add.push({t,k:'ctwin',a:String(x[0]),b:String(x[1])});}
  if(news){m.cts=news;if(!due.some(x=>x[0]===news))add.push({t,k:'ctres',a:String(news)});}
  m.log=add.concat(m.log||[]).slice(0,60);commit(m);render();
}
NOTIF_SOURCES.push(n=>(n.log||[]).filter(l=>(l.k==='ctwin'||l.k==='ctres')&&typeof l.a==='string').map(l=>({t:l.t,k:'ct',kl:'Certamen',
  txt:l.k==='ctwin'?`Your entry took ${ctOrd(+l.b)} place in Certamen, Edition ${ctRoman(+l.a)}.`:`Certamen, Edition ${ctRoman(+l.a)}, has its winners. See the podium.`,go:'certamen'})));

/* the laurel: every first place of the latest edition to publish its results, until the next one does */
function ctLaureates(){const e=ctCur();for(const c of [e,e-1,e-2]){const d=CT.sum[c];if(d&&(d.st==='results'||d.st==='archived')&&d.res&&d.res.top&&d.res.top.length)return {e:c,u:new Set(d.res.top.filter(r=>r.pl===1&&r.u).map(r=>r.u)),c:d.c};}return null;}
const CT_LAUREL='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14.5c-3.6-1-5.6-4-5.4-8.2M8 14.5c3.6-1 5.6-4 5.4-8.2" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M3 9.4c-1.3-.2-2-1-2.1-2 1.2-.1 2 .4 2.4 1.4ZM2.7 6.5C1.6 6 1.2 5 1.4 4.1c1 .3 1.6 1 1.7 2ZM4.6 11.8c-1.2.3-2.1-.1-2.6-1 1-.5 2-.3 2.7.6ZM13 9.4c1.3-.2 2-1 2.1-2-1.2-.1-2 .4-2.4 1.4ZM13.3 6.5c1.1-.5 1.5-1.5 1.3-2.4-1 .3-1.6 1-1.7 2ZM11.4 11.8c1.2.3 2.1-.1 2.6-1-1-.5-2-.3-2.7.6Z" fill="currentColor"/></svg>';
function ctLaurel(L,sm){const tip=`Laureate of Certamen, Edition ${ctRoman(L.e)}${L.c&&CT_CAT[L.c]?' ('+CT_CAT[L.c].l+')':''}`;return `<span class="ct-lau${sm?' sm':''}" title="${esc(tip)}">${CT_LAUREL}<span class="${sm?'founder-sr':'ct-lau-l'}">${esc(sm?tip:'Laureate')}</span></span>`;}
shopBadge=(f=>function(n,sm){const b=f.apply(this,arguments);try{const L=ctLaureates();if(L&&L.u.size&&n&&typeof n==='object'&&!n.npc&&L.u.has(shopMine(n)?myId():flIdOf(n)))return b+ctLaurel(L,sm);}catch(e){}return b;})(shopBadge);

/* ── drawing an entry ── from its copy, as a stand-in nation (the copy holds the parts that draw it), with the same
   functions that draw the nation's own design. Drawn once per entry and kept (CT.art), since the page redraws often. */
function ctStub(d){
  try{const o=typeof d==='string'?JSON.parse(d):d;if(!o||typeof o!=='object')return null;const n=Object.assign({},o);
    if(Number.isInteger(n._nc))n.cities=Array.from({length:Math.min(400,n._nc)},()=>({}));
    if(n._moon)n.sp={moon:{}};if(typeof n.name!=='string')n.name=CT_ANON.name;return n;}catch(e){return null;}
}
function ctArtOf(cat,d,e,key,big){
  const k=key+(big?':b':'');if(CT.art.has(k))return CT.art.get(k);
  let h='';const n=ctStub(d),lab=big?'An entry, large':'An entry';
  try{if(n)h=ctDraw(cat,n,e,key,lab,big);}catch(err){h='';}
  if(!h)h=`<p class="hint ct-noart">This entry cannot be drawn.</p>`;
  if(CT.art.size>600)CT.art.clear();
  CT.art.set(k,h);return h;
}
function ctDraw(cat,n,e,key,lab,big){
  if(cat==='vexillum'){const f=flagNorm(n.flag||{});return `<span class="ct-fl">${flagSVG(f,lab)}</span>`;}
  if(cat==='scutum'){const a=cz(n).a||czDefaultArms(n);return `<span class="ct-arms">${czArmsSVG(a,{motto:a.m?(n.motto||''):'',label:lab,full:1,scr:scrFor(n,'arms')})}</span>`;}
  if(cat==='scriptura'){const sp=scrOf(n);let wi=0;
    const lines=CT_PHRASE_LINES.map(t=>{const h=scrSVG(sp,t,{label:'',wi});wi+=t.split(' ').length;return `<span class="ct-scr-line">${h}</span>`;}).join('');
    return `<span class="ct-scr" role="img" aria-label="${esc('The phrase “'+CT_PHRASE.toLowerCase()+'” in this script')}">${lines}${big?`<span class="ct-scr-key">${scrKey(sp,'ct-key')}</span>`:''}<span class="ct-scr-cap" aria-hidden="true">${esc(CT_PHRASE)}</span></span>`;}
  if(cat==='moneta'){const c=cuOf(n),den=CU_DENOMS[Number.isInteger(n._o)?n._o:3]||10;return `<span class="ct-note">${cuNoteSVG(n,c,{den,label:lab,cls:'ct-note-s',hz:1,lite:!big,nocache:1})}</span>`;}
  if(cat==='persona'){const o=typeof n._o==='string'?n._o:'l';let x=null;
    if(o.startsWith('m:')){const pf=o.slice(2),m=cabOf(n)[pf];if(m)x=ptMin(n,pf,m,Date.now(),{cls:'ct-med'});}
    if(!x)x=ptLead(n,{big:1,cls:'ct-med'});return `<span class="ct-por">${cvMed(x)}</span>`;}
  if(cat==='diploma'){const D=ppDesign(n),s=Object.assign({},D.s,{nm:n.name});return `<span class="ct-pp"><span class="ct-pp-c">${ppCoverSVG(n,D.c,{label:lab})}</span><span class="ct-pp-s">${ppStampSVG(s,ctTimes(e).open,{})}</span></span>`;}
  if(cat==='sedes'){if(!n.ofc||!OFC_ROOMS[n.ofc.r])return '';const id='ct:'+key;OFC_NAT.set(id,n);return `<span class="ct-ofc">${ofcPic(n,id,n.ofc.r,'day','ct-ofc-pic')}</span>`;}
  return '';
}
/* a card's art box: drawn now if kept, else a moment later, a few at a time (ctFill), so a page of entries opens at once */
function ctArtBox(cat,d,e,key,big){
  const k=key+(big?':b':'');if(CT.art.has(k))return `<div class="ct-art ct-art-${cat}${big?' big':''}">${CT.art.get(k)}</div>`;
  CT.todo.set(k,[cat,d,e,key,big]);if(!CT.fillT)CT.fillT=setTimeout(ctFill,0);
  return `<div class="ct-art ct-art-${cat}${big?' big':''}" data-ct-k="${esc(k)}"><span class="ct-wait" aria-hidden="true"></span></div>`;
}
CT.todo=new Map();CT.fillT=0;
function ctFill(){
  CT.fillT=0;const t0=performance.now();
  for(const [k,a] of [...CT.todo]){CT.todo.delete(k);const h=ctArtOf(a[0],a[1],a[2],a[3],a[4]);
    for(const el of document.querySelectorAll('.ct-art[data-ct-k]'))if(el.dataset.ctK===k){el.innerHTML=h;el.removeAttribute('data-ct-k');}
    if(performance.now()-t0>28){CT.fillT=setTimeout(ctFill,16);return;}}
}

/* ── entering ── the server takes the copy from the nation's save, so a design changed a moment ago is sent first */
function ctOptFor(cat){
  if(cat==='sedes'){const o=CT.opt.sedes;if(o==='own'||o==='ct')return o;const m=CT.st&&CT.st.mine&&CT.st.mine.o;if(m==='own'||m==='ct')return m;return S.nation&&ctRoomOf(S.nation.cto)?'ct':'own';}
  if(cat==='persona'){const o=CT.opt.persona;return typeof o==='string'?o:(CT.st&&CT.st.mine&&typeof CT.st.mine.o==='string'?CT.st.mine.o:'l');}
  if(cat==='moneta'){const o=CT.opt.moneta;return Number.isInteger(o)?o:(CT.st&&CT.st.mine&&Number.isInteger(CT.st.mine.o)?CT.st.mine.o:3);}return null;}
async function ctEnter(){
  const st=CT.st,n=S.nation;if(!st||!n||CT.busy)return;const cat=st.c;
  if(cat==='sedes'&&!ctOffice(n,'own')){toast('Choose a room for Certamen first: any of the thirteen, decorated as you like.');return;}
  CT.busy='enter';render();
  try{await flushNow();}catch(e){}
  try{const r=await cbCall({op:'ctEnter',o:ctOptFor(cat)}),first=!(st.mine);CT.ver++;
    CT.st=Object.assign({},CT.st,{mine:{e:r.e,d:r.d,o:r.o,t:r.t},n:(CT.st.n||0)+(r.fresh?1:0),allow:ctAllowOf((CT.st.n||0)+(r.fresh?1:0),true)});
    toast(first?'Your entry is in. Good luck.':'Your entry is replaced with your design as it is now.');
    {const m=clone(S.nation),t=Date.now(),k=st.e+':'+cat;if(!(m.cte||[]).includes(k)){m.cte=[...(m.cte||[]),k].slice(-120);gbBump(m,'ctin',1,t);if(r.first)gbBump(m,'ctfirst',1,t);}commit(m);}}
  catch(err){ctErr(err,'Your entry');}
  CT.busy='';render();
}
async function ctWithdraw(){
  if(CT.busy||!CT.st||!CT.st.mine)return;CT.busy='enter';render();
  try{await cbCall({op:'ctWithdraw'});CT.ver++;CT.st=Object.assign({},CT.st,{mine:null,n:Math.max(0,(CT.st.n||1)-1)});toast('Your entry is withdrawn. You may enter again while entries are open.');}
  catch(err){ctErr(err,'Withdrawing');}
  CT.busy='';render();
}

/* ── voting ── the gallery is read straight from Firestore, a page at a time, from a point in the shuffle of the voter's
   own (each entry has a random place k): from there to the end, then from the start up to it */
function ctGal(e){
  if(CT.gal&&CT.gal.e===e)return CT.gal;
  const h=hash(String(myId())+':certamen:'+e);CT.gal={e,rows:[],start:(h%100000)/100000,phase:0,last:null,busy:false,err:''};return CT.gal;
}
async function ctGalMore(){
  const G=CT.gal;if(!G||G.busy||G.phase>=2||!S.db)return;G.busy=true;G.err='';
  try{for(let i=0;i<3&&G.phase<2;i++){
      let q=S.db.collection('certamen/'+G.e+'/gallery');q=G.phase===0?q.where('k','>=',G.start):q.where('k','<',G.start);q=q.orderBy('k');if(G.last!==null)q=q.startAfter(G.last);
      const qs=await q.limit(CT_RULES.PAGE).get();
      for(const d of qs.docs){const x=d.data();if(typeof x.d==='string'&&!G.rows.some(r=>r.id===d.id))G.rows.push({id:d.id,d:x.d,c:x.c});}
      if(qs.size<CT_RULES.PAGE){G.phase++;G.last=null;}else G.last=qs.docs[qs.docs.length-1].get('k');
      if(G.rows.length>=CT_RULES.PAGE*Math.ceil(Math.max(1,G.rows.length)/CT_RULES.PAGE)&&qs.size===CT_RULES.PAGE)break;}}
  catch(err){G.err='The entries could not be fetched. Try again in a moment.';}
  G.busy=false;if(S.view==='certamen')render();
}
function ctToggle(eid){
  const st=CT.st;if(!st||st.phase!=='voting'||!eid)return;if(st.mine&&st.mine.e===eid)return;
  const b=(CT.ballot||[]).slice(),i=b.indexOf(eid),allow=st.allow||ctAllowOf(st.n,!!st.mine);
  if(i>=0)b.splice(i,1);else{if(b.length>=allow){toast(`You have cast all ${allow} of your votes. Take one back to give it to this entry.`);return;}b.push(eid);}
  CT.ballot=b;render();ctBallotSave();
}
async function ctBallotSave(){
  if(CT.saving){CT.again=true;return;}CT.saving=true;CT.again=false;const v=(CT.ballot||[]).slice();
  try{const r=await cbCall({op:'ctVote',v});CT.saved=(r&&r.v)||v;
    const n=S.nation,e=CT.st&&CT.st.e;if(n&&e&&v.length&&!(n.ctv||[]).includes(e)){const m=clone(n),t=Date.now();m.ctv=[...(m.ctv||[]),e].slice(-120);gbBump(m,'ctvote',1,t);commit(m);ctMark();}}
  catch(err){CT.ballot=(CT.saved||[]).slice();ctErr(err,'Your ballot');if(err&&err.code==='ct_gone'){CT.gal=null;}}
  CT.saving=false;if(CT.again){CT.again=false;if(ctStable(CT.ballot)!==ctStable(CT.saved))return ctBallotSave();}
  if(S.view==='certamen')render();
}
const CT_REP=[['hate','A symbol of hate or extremism'],['copy','A copy of another nation’s design'],['personal','Real names or personal details'],['other','Something else the staff should see']];
async function ctReportSend(){
  const eid=CT.rep;if(!eid||CT.busy||!CT_REP.some(x=>x[0]===CT.repWhy))return;CT.busy='report';render();
  try{await cbCall({op:'ctReport',eid,why:CT.repWhy,note:String(CT.repNote||'').slice(0,300)});CT.reported[eid]=1;CT.rep=null;CT.repWhy='';CT.repNote='';toast('Thank you. The staff will look at this entry.');}
  catch(err){ctErr(err,'Your report');}
  CT.busy='';render();
}

/* the hall of an edition with results: every entry with its nation and votes, a page at a time */
function ctHall(e){
  if(CT.hall[e]||!S.db)return CT.hall[e];const H=CT.hall[e]={rows:null,more:true,busy:false,last:null};ctHallMore(e);return H;
}
async function ctHallMore(e){
  const H=CT.hall[e];if(!H||H.busy||!H.more)return;H.busy=true;
  try{let q=S.db.collection('certamen/'+e+'/hall').orderBy('v','desc');if(H.last)q=q.startAfter(H.last);const qs=await q.limit(48).get();
    H.rows=(H.rows||[]).concat(qs.docs.map(d=>Object.assign({e:d.id},d.data())));H.last=qs.docs[qs.docs.length-1]||H.last;H.more=qs.size===48;}
  catch(err){H.rows=H.rows||[];H.more=false;}
  H.busy=false;if(S.view==='certamen')render();
}
go=(f=>function(v){
  if(v!=='certamen'&&S.view==='certamen'){CT.big=null;CT.rep=null;for(const k of Object.keys(CT.hall))delete CT.hall[k];}
  return f.apply(this,arguments);})(go);

/* ── the page ── */
function ctSteps(e,ph){
  const t=ctTimes(e),rows=[['entries','Entries',ctDay(t.open)+' 12:00 to '+ctDay(t.close)+' 00:00'],['voting','Voting',ctDay(t.close)+' to '+ctDay(t.end)+' 00:00'],['results','Results',ctDay(t.end)+' · next edition 12:00']],ord=['entries','voting','results'];
  const at=ph==='finalising'||ph==='archived'?'results':ph;
  return `<ol class="flc-steps ct-steps" aria-label="This edition’s calendar (UTC)">${rows.map(([k,l,w])=>`<li class="${k===at?'on':ph!=='scheduled'&&ord.indexOf(k)<ord.indexOf(at)?'past':''}"${k===at?' aria-current="step"':''}><b>${l}</b><span>${esc(w)}</span></li>`).join('')}</ol>`;
}
function ctOptPicker(cat){
  const n=S.nation;if(cat==='persona'){const cur=ctOptFor(cat),cab=cabOf(n)||{};
    const opts=[['l','Your head of government'+(n.ruler?' · '+n.ruler:'')]].concat(PORTFOLIOS.filter(p=>cab[p[0]]&&cab[p[0]].nm).map(p=>['m:'+p[0],p[2]+' · '+cab[p[0]].nm]));
    return `<div class="field ct-opt"><label for="ct-opt-persona">Who stands for your nation</label><select class="input" id="ct-opt-persona">${opts.map(([v,l])=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`).join('')}</select></div>`;}
  if(cat==='moneta'){const cur=ctOptFor(cat),c=cuOf(n);
    return `<div class="field ct-opt"><label for="ct-opt-moneta">The note to enter</label><select class="input" id="ct-opt-moneta">${CU_DENOMS.map((d,i)=>`<option value="${i}"${i===cur?' selected':''}>${esc(String(d))} ${esc((c&&c.pl)||(c&&c.nm)||'')}</option>`).join('')}</select></div>`;}
  return '';
}
/* Sedes Potestatis: which office to enter, when the nation has both, and the room for Certamen: any of the thirteen,
   decorated in Redecorate for the competition alone (ofeOpenCt), so the nation's own office stays as it is */
function ctSedesBox(n,opt){
  const own=ctObj(n.ofc)&&OFC_ROOMS[n.ofc.r]?n.ofc.r:'',ct=ctRoomOf(n.cto),pick=OFC_ROOMS[CT.room]?CT.room:ct?ct.r:own||CT_ROOMS[0];
  const which=own&&ct?`<div class="field ct-opt"><label for="ct-opt-sedes">The office to enter</label><select class="input" id="ct-opt-sedes"><option value="own"${opt==='own'?' selected':''}>${esc('Your own '+OFC_ROOMS[own][0])}</option><option value="ct"${opt==='ct'?' selected':''}>${esc('Your room for Certamen: '+OFC_ROOMS[ct.r][0])}</option></select></div>`:'';
  return `${which}<div class="field ct-rooms"><label for="ct-room">A room for Certamen</label><p class="hint">Any of the thirteen rooms, decorated just for the competition. ${own?'Your own office stays as it is.':'No office of your own is needed.'}</p>
    <div class="row"><select class="input" id="ct-room">${CT_ROOMS.map(r=>`<option value="${r}"${r===pick?' selected':''}>${esc(OFC_ROOMS[r][0]+(ct&&ct.r===r?' (your room for Certamen)':own===r?' (your own office)':''))}</option>`).join('')}</select>
    <button type="button" class="btn small" data-act="ct-room-deco" id="ct-room-deco">${ct&&ct.r===pick?'Decorate it again':'Decorate it for Certamen'}</button>${own?`<button type="button" class="btn ghost small" data-ofc="deco">${esc('Redecorate your own '+ofcGo(own))}</button>`:''}</div></div>`;
}
function ctEnterBody(st,e,t){
  const n=S.nation,cat=st.c,C=CT_CAT[cat]||{},busy=CT.busy==='enter',mine=st.mine,opt=ctOptFor(cat);
  const local=ctSnapLocal(cat,n,opt),noOffice=cat==='sedes'&&!ctOffice(n,opt);
  const stale=mine&&local&&!ctSame(local,mine.d);
  const prev=noOffice?`<div class="empty"><p class="empty-h">Choose a room</p><p>Any of the thirteen rooms may be entered, decorated just for Certamen: pick one above and decorate it, then enter it here.</p></div>`
    :`<div class="ct-prev"><div class="ct-prev-h"><b>${mine?'Your entry, as voters will see it':'Your design, as voters will see it'}</b><span class="hint">Shown under neutral names while the voting runs: your nation’s name appears only with the results.</span></div>${ctArtBox(cat,ctMaskLocal(mine&&!stale?mine.d:local),e,mine&&!stale?'me:'+e+':'+hash(mine.d):'pv:'+e+':'+hash(local||''),true)}</div>`;
  return `<section class="flc-box ct-box" aria-labelledby="ct-enter-h"><h2 class="h2" id="ct-enter-h">Enter your ${esc(C.e?C.e.toLowerCase():'design')}</h2>
    <p>${esc(C.d||'')} Entries are open until ${esc(ctWhen(t.close))}.</p>
    ${mine?`<p class="info ct-in"><b>Your entry is in.</b> ${stale?'Your design has changed since you entered it: replace the entry to send it as it is now. ':''}You may replace it or withdraw it until entries close. ${st.n===1?'It is the only entry so far.':st.n+' entries are in so far.'}</p>`
      :`<p class="hint">${st.n?(st.n===1?'One nation has':st.n+' nations have')+' entered so far.':'Nobody has entered yet: yours could be the first.'}</p>`}
    ${cat==='sedes'?ctSedesBox(n,opt):ctOptPicker(cat)}${prev}
    <div class="row flc-act"><button type="button" class="btn" id="ct-enter" data-act="ct-enter"${busy||noOffice?' disabled':''}>${busy?'Sending…':mine?(stale?'Replace with my design as it is now':'Enter it again as it is now'):'Enter this design'}</button>${mine?`<button type="button" class="btn ghost" data-act="ct-withdraw"${busy?' disabled':''}>Withdraw my entry</button>`:''}${C.go&&cat!=='sedes'?`<button type="button" class="btn ghost" data-act="go" data-v="${C.go}">${esc(C.gol||'Change it')}</button>`:''}</div>
    <p class="hint">What is entered is your design as your nation last saved it: changing it after entering changes nothing until you enter again. Once voting opens the entry is sealed.</p></section>`;
}
function ctCard(r,st,i){
  const own=!!(st.mine&&st.mine.e===r.id),on=(CT.ballot||[]).includes(r.id),cat=r.c||st.c,busy=CT.saving;
  return `<li class="ct-card${on?' on':''}${own?' own':''}" data-e="${esc(r.id)}">${ctArtBox(cat,r.d,st.e,'g:'+r.id,false)}
    <div class="ct-card-b"><span class="ct-no">Entry ${i+1}</span>${own?'<span class="chip ct-own">Your entry</span>':`<button type="button" class="btn small ${on?'':'ghost '}ct-vote" data-act="ct-vote" data-e="${esc(r.id)}" aria-pressed="${on}">${on?'★ Voted':'Vote'}</button>`}
      <button type="button" class="linkish small" data-act="ct-big" data-e="${esc(r.id)}">Look closer</button></div></li>`;
}
function ctVoteBody(st,e,t){
  const allow=st.allow||ctAllowOf(st.n,!!st.mine),b=CT.ballot||[],left=Math.max(0,allow-b.length);
  const others=Math.max(0,(st.n||0)-(st.mine?1:0));
  if(!others)return `<section class="flc-box ct-box"><h2 class="h2">Vote for the best</h2><div class="empty"><p class="empty-h">No entries to vote for</p><p>${st.mine?'Yours is the only entry this week.':'Nobody entered this week.'}</p></div></section>`;
  const sum=CT.sum[e];if(!sum||!sum.pub)return `<section class="flc-box ct-box"><h2 class="h2">Vote for the best</h2><p class="hint">The gallery is being hung. It opens in a moment.</p></section>`;
  const G=ctGal(e);if(!G.rows.length&&!G.busy&&!G.err&&G.phase<2)setTimeout(ctGalMore,0);
  const big=CT.big&&G.rows.find(r=>r.id===CT.big),bi=big?G.rows.indexOf(big):-1;
  const bar=`<div class="ct-ballot" role="status"><b>${b.length} of ${allow} ${allow===1?'vote':'votes'} cast</b><span class="hint">${CT.saving?'Saving…':b.length?(left?`${left} more to give. Your ballot is saved as you go, and you may change it until ${esc(ctWhen(t.end))}.`:'Your ballot is complete and saved. You may still change it until voting closes.'):allow===1?'Choose the entry you like best.':`Choose up to ${allow} different entries. Each vote counts the same.`}</span></div>`;
  const view=big?`<div class="ct-bigview" role="region" aria-label="Entry ${bi+1}, larger"><div class="ct-bigview-h"><b>Entry ${bi+1}</b><button type="button" class="btn ghost small" data-act="ct-big" data-e="">Close</button></div>${ctArtBox(big.c||st.c,big.d,e,'g:'+big.id,true)}
    <div class="row">${st.mine&&st.mine.e===big.id?'<span class="chip">Your entry</span>':`<button type="button" class="btn${b.includes(big.id)?'':' ghost'}" data-act="ct-vote" data-e="${esc(big.id)}" aria-pressed="${b.includes(big.id)}">${b.includes(big.id)?'★ Voted · take it back':'Vote for this entry'}</button>`}${bi>0?`<button type="button" class="btn ghost small" data-act="ct-big" data-e="${esc(G.rows[bi-1].id)}">← Previous</button>`:''}${bi<G.rows.length-1?`<button type="button" class="btn ghost small" data-act="ct-big" data-e="${esc(G.rows[bi+1].id)}">Next →</button>`:''}</div>
    ${st.mine&&st.mine.e===big.id?'':ctReportBox(big.id)}</div>`:'';
  const more=G.phase<2?`<div class="row ct-more"><button type="button" class="btn ghost" data-act="ct-more"${G.busy?' disabled':''}>${G.busy?'Fetching entries…':'Show more entries'}</button></div>`:'';
  return `<section class="flc-box ct-box" aria-labelledby="ct-vote-h"><h2 class="h2" id="ct-vote-h" tabindex="-1">Vote for the best</h2>
    <p>Voting is open until ${esc(ctWhen(t.end))}. Every entry is shown the same way, without its nation, in an order of your own. ${esc((CT_CAT[st.c]||{}).k||'')} Totals stay sealed until the results.</p>
    ${bar}${view}${G.err?`<p class="info">${esc(G.err)}</p>`:''}<ul class="ct-gal">${G.rows.map((r,i)=>ctCard(r,st,i)).join('')}</ul>${!G.rows.length&&G.busy?'<p class="hint">Fetching entries…</p>':''}${more}
    <p class="hint">${others} ${others===1?'entry':'entries'} to choose from${st.mine?' besides your own':''}.</p></section>`;
}
function ctReportBox(eid){
  if(CT.reported[eid])return `<p class="hint">You reported this entry to the staff. Thank you.</p>`;
  if(CT.rep!==eid)return `<p class="flc-rep-open"><button type="button" class="linkish small" data-act="ct-rep-open" data-e="${esc(eid)}">Report this entry</button></p>`;
  return `<fieldset class="flc-rep"><legend>Report this entry to the staff</legend>
    ${CT_REP.map(([k,l])=>`<label class="tog"><input type="radio" name="ct-rep" value="${k}"${CT.repWhy===k?' checked':''}> ${esc(l)}</label>`).join('')}
    <label class="flc-rep-n" for="ct-rep-note">A few words for the staff (optional)</label><textarea id="ct-rep-note" maxlength="300" rows="2">${esc(CT.repNote||'')}</textarea>
    <div class="row"><button type="button" class="btn small" id="ct-rep-send" data-act="ct-rep-send"${!CT.repWhy||CT.busy?' disabled':''}>${CT.busy==='report'?'Sending…':'Send the report'}</button><button type="button" class="btn ghost small" data-act="ct-rep-cancel">Cancel</button></div>
    <p class="hint">The staff see who reported. Reporting does not take the entry out; you may still vote for it.</p></fieldset>`;
}
function ctPodium(d,e,me){
  const top=(d.res&&d.res.top)||[];if(!top.length)return `<div class="empty"><p class="empty-h">No podium this week</p><p>${d.n?'No entry received a vote.':'Nobody entered.'}</p></div>`;
  const step=r=>{const mine=!!me&&r.u===me,nm=r.nm||'A former nation',rg=flcRegName(r.rg);
    return `<li class="flc-pod ct-pod flc-pod${Math.min(3,r.pl)}${mine?' me':''}"><span class="flc-pl"><span class="medal m${r.pl-1}">${r.pl}</span></span>${ctArtBox(d.c,r.d,e,'h:'+e+':'+r.e,false)}<b class="flc-nm">${esc(nm)}</b>${rg?`<span class="hint">${esc(rg)}</span>`:''}<span class="flc-sc num">${r.v}<small> ${r.v===1?'vote':'votes'}</small></span><span class="flc-pz">${CT_RULES.PRIZES[r.pl-1]} goods${r.pl===1?` · ${CT_RULES.CLUB_DAYS} Club days`:''}</span></li>`;};
  const ord=[...top].sort((a,b)=>{const w=p=>p===2?0:p===1?1:2;return w(a.pl)-w(b.pl);});
  return `<ol class="flc-podium ct-podium">${(top.length<=3?ord:top).map(step).join('')}</ol>`;
}
function ctResultsBody(e,{head=true}={}){
  const d=CT.sum[e],me=myId(),info=ctInfo(e);if(!d)return '';
  if(d.st==='cancelled')return `<section class="flc-box ct-box"><h2 class="h2">${esc(ctTitle(e,info,d.c))} was cancelled</h2><p>${esc(d.cx||'The staff cancelled this edition.')} No prizes are given for it; the calendar goes on.</p></section>`;
  if(!(d.st==='results'||d.st==='archived'))return `<section class="flc-box ct-box"><h2 class="h2">The votes are being counted</h2><p>The podium of ${esc(ctTitle(e,info,d.c))} will be here in a moment.</p></section>`;
  const has=!!(d.res&&d.res.top&&d.res.top.length);
  if(has&&!ctRevealed(e))return `<section class="flc-box flc-seal ct-box" aria-labelledby="ct-res-h"><h2 class="h2" id="ct-res-h">The results of ${esc(ctTitle(e,info,d.c))} are in</h2><p>${d.res.all} ${d.res.all===1?'entry':'entries'}, ${d.res.voters} ${d.res.voters===1?'voter':'voters'}. The envelope is sealed until you open it.</p><div class="row"><button type="button" class="btn" id="ct-reveal" data-act="ct-reveal" data-e="${e}">Open the envelope</button></div></section>`;
  const H=ctHall(e),rows=H&&H.rows,mine=rows?rows.find(r=>r.u===me):null;
  const own=mine?`<p class="info"><b>${mine.pl?`Your entry placed ${ctOrd(mine.pl)}`:'Your entry did not place'}</b>${mine.v?`, with ${mine.v} ${mine.v===1?'vote':'votes'}.`:': it received no votes this time.'}</p>`:'';
  const all=rows&&rows.length?`<details class="flc-all"><summary>Every entry (${d.res.all})</summary><ol class="ct-gal ct-hall">${rows.map(r=>`<li class="ct-card${r.u===me?' own':''}">${ctArtBox(d.c,r.d,e,'h:'+e+':'+r.e,false)}<div class="ct-card-b"><b>${r.pl?ctOrd(r.pl):'–'}</b><span class="flc-nm">${esc(r.nm||'A former nation')}</span><span class="num hint">${r.v} ${r.v===1?'vote':'votes'}</span></div></li>`).join('')}</ol>${H.more?`<div class="row"><button type="button" class="btn ghost small" data-act="ct-hall-more" data-e="${e}"${H.busy?' disabled':''}>Show more</button></div>`:''}</details>`:'';
  return `<section class="flc-box ct-box ct-res" aria-labelledby="ct-res-h">${head?`<h2 class="h2" id="ct-res-h" tabindex="-1">The podium of ${esc(ctTitle(e,info,d.c))}</h2>`:''}<p class="hint">${d.res.all} ${d.res.all===1?'entry':'entries'} · ${d.res.voters} ${d.res.voters===1?'voter':'voters'} · ${d.res.votes} ${d.res.votes===1?'vote':'votes'}</p>${ctPodium(d,e,me)}${own}${all}</section>`;
}
function ctCalendarBody(){
  const e=ctCur(),w=ctInfo(e),plan=(CT.plan&&CT.plan.s)||(CT.st&&CT.st.plan)||null;
  if(!plan)return `<p class="hint">Loading the calendar…</p>`;
  const seasons=Object.keys(plan).map(Number).filter(s=>w?s>=w.s-0&&s<=w.s+1:true).sort((a,b)=>a-b).slice(0,2);
  return `<section class="flc-box ct-box"><h2 class="h2">The calendar</h2><p>Every category comes once a season, a week each. The order changes a little from one season to the next: never the same category two weeks running. Times are UTC.</p>${seasons.map(s=>{const S=plan[s];
    return `<h3 class="h3">Season ${ctRoman(s)}</h3><div class="tbl-wrap"><table class="tbl ct-cal"><thead><tr><th>Week</th><th>Edition</th><th>Category</th><th>Entries open</th><th>Status</th></tr></thead><tbody>${S.c.map((c,i)=>{const ed=S.e+i,sm=CT.sum[ed],ph=ctPhaseOf(ed,ctNow(),sm&&sm.st),cc=(sm&&sm.c)||c;
      return `<tr${ed===e?' class="on"':''}><td>${ctRoman(i+1)}</td><td>${ctRoman(ed)}</td><td><b>${esc((CT_CAT[cc]||{}).l||cc)}</b><br><span class="hint">${esc((CT_CAT[cc]||{}).e||'')}</span></td><td>${esc(ctDay(ctTimes(ed).open))}</td><td>${esc(CT_PH[ph]||ph)}</td></tr>`;}).join('')}</tbody></table></div>`;}).join('')}</section>`;
}
const CT_PH={scheduled:'Scheduled',entries:'Accepting entries',voting:'Voting',finalising:'Finalising',results:'Results published',archived:'Archived',cancelled:'Cancelled'};
function ctHallBody(){
  const e=ctCur();ctPastLoad(18);
  const done=[];for(let c=e;c>=1&&done.length<18;c--){const d=CT.sum[c];if(d&&(d.st==='results'||d.st==='archived')&&d.res&&d.res.top&&d.res.top.length&&(c<e||ctRevealed(c)))done.push(c);}
  const flags=typeof flcGone==='function'&&flcGone()?'':`<p class="hint">The monthly flag competition that ran before Certamen keeps its podiums in the <button type="button" class="linkish small" data-act="ct-flags">Hall of Flags</button>.</p>`;
  if(!done.length)return `<section class="flc-box ct-box"><h2 class="h2">The Hall of Champions</h2><div class="empty"><p class="empty-h">No champions yet</p><p>Each edition’s podium hangs here once its results are in.</p></div>${flags}</section>`;
  const me=myId();
  return `<section class="flc-box ct-box"><h2 class="h2">The Hall of Champions</h2><p>The podium of every edition, the latest first.</p>${done.map(c=>{const d=CT.sum[c];
    return `<article class="flc-month"><h3 class="h3">${esc(ctTitle(c,{s:d.s},d.c))}<span class="hint"> · ${d.res.all} ${d.res.all===1?'entry':'entries'}</span></h3><ol class="ct-row">${d.res.top.map(r=>`<li${r.u===me?' class="me"':''}><span class="medal m${r.pl-1}">${r.pl}</span>${ctArtBox(d.c,r.d,c,'h:'+c+':'+r.e,false)}<span class="flc-nm"><b>${esc(r.nm||'A former nation')}</b><span class="hint num">${r.v} ${r.v===1?'vote':'votes'}</span></span></li>`).join('')}</ol></article>`;}).join('')}${flags}</section>`;
}
function ctRulesBody(){
  return `<section class="flc-box ct-box ct-rules"><h2 class="h2">How Certamen works</h2>
    <p>Every week the nations of every region meet in one competition, a category a week, seven to a season: ${CT_RULES.CATS.map(c=>`<b>${esc(CT_CAT[c].l)}</b> (${esc(CT_CAT[c].e.toLowerCase())})`).join(', ')}.</p>
    <ul><li><b>Saturday 12:00 UTC to Wednesday 00:00:</b> entries. Any nation, guest or Registered, enters its own design as it stands. It may replace or withdraw the entry until entries close; then the entry is sealed, and changing the design later changes nothing.</li>
    <li><b>Wednesday 00:00 to Saturday 00:00:</b> voting. Every nation at least a day old, guest or Registered, may cast ${CT_RULES.VOTES} votes, for ${CT_RULES.VOTES} different entries, never its own. Every vote counts the same; the Chancery Club adds none. Entries are shown alike, without their nation and under neutral names, in an order of the voter’s own, and no total is shown until the end. A ballot can be changed until voting closes.</li>
    <li><b>Saturday 00:00:</b> the results. The entries with the most votes take the podium; entries with equal votes share their place and its prize. Twelve hours later the next edition opens.</li></ul>
    <h3 class="h3">Prizes</h3><ul><li>First place: ${CT_RULES.PRIZES[0]} goods and ${CT_RULES.CLUB_DAYS} days of the Chancery Club (after any membership you already have), and the laurel beside your flag until the next results.</li><li>Second place: ${CT_RULES.PRIZES[1]} goods. Third place: ${CT_RULES.PRIZES[2]} goods.</li><li>Every podium hangs in the Hall of Champions, and Certamen has achievements of its own.</li></ul>
    <h3 class="h3">Fair play</h3><p>Votes are counted by the server, never in your browser. The staff can take out an entry that breaks the rules (hate symbols, copies of another nation’s work, real names or personal details) and look into votes that seem gathered rather than earned. Report an entry from its larger view while voting is open.</p></section>`;
}
function ctView(){
  const cur=ctCur(),w=ctInfo(cur);
  const head=`<header class="vh"><p class="eyebrow">Certamen · every region together</p><h1>Certamen</h1><p>A competition every week for the nations of every region, a different art each time: the seat of power, the shield, the flag, the script, the banknote, the portrait and the passport. Enter from Saturday noon, vote from Wednesday, and the laurels are handed out the Saturday after.</p></header>`;
  if(!S.nation)return head;
  if(!S.db)return head+`<div class="empty"><p class="empty-h">Certamen needs a connection</p><p>Entries and votes are kept on the server. Reconnect to take part.</p></div>`;
  ctWatch();ctLoad(false);
  const tabs=`<div class="seg flc-tabs ct-tabs" role="group" aria-label="Certamen">${[['now','This week'],['cal','Calendar'],['hall','Hall of Champions'],['rules','Rules and prizes']].map(([k,l])=>`<button type="button" class="seg-b${CT.tab===k?' on':''}" id="ct-tab-${k}" data-act="ct-tab" data-t="${k}" aria-pressed="${CT.tab===k}">${l}</button>`).join('')}</div>`;
  if(CT.tab==='cal')return head+tabs+ctCalendarBody();
  if(CT.tab==='hall')return head+tabs+ctHallBody();
  if(CT.tab==='rules')return head+tabs+ctRulesBody();
  const st=CT.st;
  if(!st)return head+tabs+(CT.err?`<div class="empty"><p class="empty-h">${esc(CT.err)}</p><div class="row" style="justify-content:center"><button type="button" class="btn ghost" data-act="ct-retry">Try again</button></div></div>`:`<p class="hint">Opening Certamen…</p>`);
  const e=cur,ph=ctPhaseOf(e,ctNow(),CT.sum[e]&&CT.sum[e].st),t=ctTimes(e),info=ctInfo(e)||{s:st.s,w:st.w,c:st.c},cat=(CT.sum[e]&&CT.sum[e].c)||st.c;
  if((st.e!==e||st.phase!==ph)&&Date.now()-CT.at>5000)setTimeout(()=>ctLoad(true),0);
  if((ph==='entries'||ph==='voting')&&ctVisited(e)!==ph){ctVisit(e,ph);ctMark();}
  const title=`<div class="ct-title"><p class="eyebrow">Season ${ctRoman(info.s||1)} · Week ${ctRoman(info.w||1)} · Edition ${ctRoman(e)}</p><h2 class="ct-h">${esc((CT_CAT[cat]||{}).l||'')}<span> · ${esc((CT_CAT[cat]||{}).e||'')}</span></h2></div>`;
  let body='';
  if(ph==='cancelled')body=ctResultsBody(e);
  else if(ph==='scheduled')body=`<section class="flc-box ct-box flc-wait"><h2 class="h2">Edition ${ctRoman(e)} opens on ${esc(ctWhen(t.open))}</h2><p>From then until Wednesday 00:00 UTC, enter your ${esc(((CT_CAT[cat]||{}).e||'design').toLowerCase())} here.</p></section>`;
  else if(ph==='entries'&&st.e===e&&st.phase==='entries')body=ctEnterBody(Object.assign({},st,{c:cat}),e,t);
  else if(ph==='voting'&&st.e===e&&st.phase==='voting')body=ctVoteBody(Object.assign({},st,{c:cat}),e,t);
  else if(ph==='finalising'||ph==='results'||ph==='archived')body=ctResultsBody(e,{head:true})+(ph!=='finalising'?`<p class="hint">The next edition opens on ${esc(ctWhen(t.next))}: ${esc((CT_CAT[(ctInfo(e+1)||{}).c]||{}).l||'')}.</p>`:'');
  else body=`<p class="hint">Opening this week’s edition…</p>`;
  /* last week's podium, below the entries of this week */
  const last=ph==='entries'&&CT.sum[e-1]&&(CT.sum[e-1].st==='results'||CT.sum[e-1].st==='archived')?`<h2 class="h2 ct-last-h">Last week</h2>`+ctResultsBody(e-1):'';
  const nx=ctInfo(e+1);
  const next=nx&&ph!=='finalising'&&ph!=='results'?`<p class="hint ct-next">Next: Edition ${ctRoman(e+1)}, <b>${esc((CT_CAT[nx.c]||{}).l||'')}</b> (${esc(((CT_CAT[nx.c]||{}).e||'').toLowerCase())}), opens ${esc(ctWhen(ctTimes(e+1).open))}.</p>`:'';
  return head+tabs+title+(ph==='cancelled'?'':ctSteps(e,ph))+body+next+last;
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(a.slice(0,3)!=='ct-')return;
  if(a==='ct-tab'){CT.tab=['now','cal','hall','rules'].includes(el.dataset.t)?el.dataset.t:'now';render();return;}
  if(a==='ct-enter'){ctEnter();return;}
  if(a==='ct-room-deco'){const x=document.getElementById('ct-room');ofeOpenCt(x?x.value:CT.room);return;}
  if(a==='ct-withdraw'){ctWithdraw();return;}
  if(a==='ct-vote'){ctToggle(el.dataset.e);return;}
  if(a==='ct-big'){CT.big=el.dataset.e||null;CT.rep=null;render();const v=document.querySelector('.ct-bigview');if(v)try{v.scrollIntoView({block:'nearest'});}catch(err){}return;}
  if(a==='ct-more'){ctGalMore();render();return;}
  if(a==='ct-rep-open'){CT.rep=el.dataset.e;CT.repWhy='';CT.repNote='';render();return;}
  if(a==='ct-rep-send'){ctReportSend();return;}
  if(a==='ct-rep-cancel'){CT.rep=null;CT.repWhy='';CT.repNote='';render();return;}
  if(a==='ct-retry'){CT.err='';ctLoad(true);render();return;}
  if(a==='ct-reveal'){ctReveal(+el.dataset.e);ctMark();render();const h=document.getElementById('ct-res-h');if(h)try{h.focus({preventScroll:true});}catch(err){}return;}
  if(a==='ct-hall-more'){ctHallMore(+el.dataset.e);return;}
  if(a==='ct-flags'){try{FLC.tab='hall';}catch(err){}go('flagcomp');return;}
});
document.addEventListener('change',e=>{const t=e.target;if(!t)return;
  if(t.id==='ct-opt-persona'){CT.opt.persona=String(t.value);render();}
  if(t.id==='ct-opt-sedes'){CT.opt.sedes=t.value==='ct'?'ct':'own';render();}
  if(t.id==='ct-room'){CT.room=OFC_ROOMS[t.value]?t.value:'';render();const x=document.getElementById('ct-room');if(x)try{x.focus({preventScroll:true});}catch(err){}}
  if(t.id==='ct-opt-moneta'){CT.opt.moneta=Math.max(0,Math.min(9,parseInt(t.value,10)||0));render();}});
document.addEventListener('input',e=>{const t=e.target;if(!t)return;if(t.id==='ct-rep-note')CT.repNote=String(t.value||'').slice(0,300);
  if(t.name==='ct-rep'&&t.checked){CT.repWhy=t.value;const b=document.getElementById('ct-rep-send');if(b)b.disabled=!!CT.busy;}});
EXT_PAGES.push('certamen');NAV_LABELS.certamen='Certamen (Contest)';
(()=>{const g=NAV_GROUPS.find(x=>x.k==='abroad');if(g&&!g.v.includes('certamen')){const i=g.v.indexOf('flagcomp')>=0?g.v.indexOf('flagcomp'):g.v.indexOf('games');g.v.splice(i+1,0,'certamen');}})();
NAV_WORDS.certamen='certamen competition contest flag competition weekly enter vote ballot gallery podium laurel winner prize season edition office seat of power shield arms flag vexillum script banknote portrait passport hall of champions';
NAV_ICONS.certamen=NAV_SVG('<path d="M12 20.5c-4.6-1.3-7.1-5.1-6.8-10.4"/><path d="M12 20.5c4.6-1.3 7.1-5.1 6.8-10.4"/><path d="M5.6 13.7c-1.5-.3-2.4-1.3-2.5-2.6 1.5-.1 2.5.5 3 1.8M5.4 10c-1.4-.6-1.9-1.9-1.6-3 1.3.4 2 1.3 2.1 2.5M18.4 13.7c1.5-.3 2.4-1.3 2.5-2.6-1.5-.1-2.5.5-3 1.8M18.6 10c1.4-.6 1.9-1.9 1.6-3-1.3.4-2 1.3-2.1 2.5"/><path d="m12 4.2 1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2L8.8 6.5 11 6.2Z"/>');
VIEWS_EXT.certamen=()=>ctView();
/* the menu: a mark when entries open (until the page is seen during them, for a nation that has not entered),
   when voting opens (until seen, for one that has not voted), and when a podium waits unopened */
function ctTodo(){
  const e=ctCur(),now=ctNow(),d=CT.sum[e],ph=ctPhaseOf(e,now,d&&d.st),n=S.nation;
  if(!n||n.npc)return '';
  if(ph==='voting'&&d&&d.n>1&&!(n.ctv||[]).includes(e)&&ctVisited(e)!=='voting')return 'voting is open';
  for(const c of [e,e-1]){const x=CT.sum[c];if(x&&(x.st==='results'||x.st==='archived')&&x.res&&x.res.top&&x.res.top.length&&!ctRevealed(c)&&(c===e||ph==='entries'))return 'a podium to see';}
  if(ph==='entries'&&!(n.cte||[]).some(k=>k.startsWith(e+':'))&&ctVisited(e)!=='entries')return 'entries are open';
  return '';
}
nvxCompute=(f=>function(n,now){const out=f.apply(this,arguments);try{const w=ctTodo();if(w){const x=out.certamen||(out.certamen={k:0,w:[],at:[],e:0,d:0});x.k+=1;x.w.push(w);}}catch(e){}return out;})(nvxCompute);
/* the bell: once voting opens, a nation that has not voted is reminded (one fixed text, so it is not new
   again with every visit), and on the last day of voting once more */
BELL_ACT.add('ctvote');NOTIF_K.ctvote='Certamen';
notifItems=(f=>function(now){const r=f.apply(this,arguments);try{const n=S.nation,e=ctCur(),t=ctNow(),d=CT.sum[e];
  if(n&&!n.npc&&!OBS&&!PV&&d&&d.pub&&d.n>1&&ctClock(e,t)==='voting'&&!(n.ctv||[]).includes(e)){const last=t>=ctTimes(e).end-DAY;
    r.pin.push({k:'ctvote',kl:'Certamen',txt:last?`Last day to vote in Certamen, Edition ${ctRoman(e)}: ${(CT_CAT[d.c]||{}).l||''}. Your ${CT_RULES.VOTES} votes are waiting.`:`Voting is open in Certamen, Edition ${ctRoman(e)}: ${(CT_CAT[d.c]||{}).l||''}. Cast your ${CT_RULES.VOTES} votes for the best entries.`,go:'certamen'});}}catch(e){}return r;})(notifItems);
HELP_EXT.push({k:'certamen',t:'Certamen',body:n=>`<p>Certamen is a competition every week for the nations of every region together, a different art each week, seven to a season: ${CT_RULES.CATS.map(c=>CT_CAT[c].l+' ('+CT_CAT[c].e.toLowerCase()+')').join(', ')}. Season I runs in that order; each season after shuffles it a little.</p>
  <p>Entries open on Saturday at 12:00 UTC and close on Wednesday at 00:00. Any nation, guest or Registered, enters its own design as it stands (the server copies it from your last save) and may replace or withdraw it until then. From Wednesday to Saturday 00:00 every nation a day old, guest or Registered, may vote: ${CT_RULES.VOTES} votes for ${CT_RULES.VOTES} different entries, never its own, each worth the same. Entries are shown without their nation, and nobody sees a total before the results.</p>
  <p>The most votes win. First place wins ${CT_RULES.PRIZES[0]} goods and ${CT_RULES.CLUB_DAYS} days of the Chancery Club, second ${CT_RULES.PRIZES[1]} goods and third ${CT_RULES.PRIZES[2]}; equal votes share a place and its prize. The winners wear a laurel beside their flag until the next results, and every podium hangs in the Hall of Champions. Certamen replaced the monthly flag competition in December 2026: the flag now competes in Vexillum.</p>${n?`<p class="help-go"><button class="linkish small" data-act="go" data-v="certamen">Open Certamen →</button></p>`:''}`});
/* the achievements, in a category of their own (before Odd and secret) */
ACH_CATS.splice(ACH_CATS.length-1,0,['cert','Certamen']);ACH_CAT.cert='Certamen';
const ctPlaces=x=>Array.isArray(x.n.ctp)?x.n.ctp:[];
const ctCatsEntered=x=>new Set((Array.isArray(x.n.cte)?x.n.cte:[]).map(k=>k.split(':')[1]).filter(c=>CT_RULES.CATS.includes(c))).size;
achDef('cert','ct-enter','b','Into the Arena','Enter an edition of Certamen.',1,x=>aT(x,'ctin'));
achDef('cert','ct-first','b','First Through the Gates','Be the first nation to enter an edition of Certamen.',1,x=>aT(x,'ctfirst'));
achDef('cert','ct-arts','g','Master of the Seven Arts','Enter Certamen in all seven categories.',7,ctCatsEntered);
achDef('cert','ct-enter20','g','Habitué of the Arena','Enter twenty editions of Certamen.',20,x=>aT(x,'ctin'));
achDef('cert','ct-vote','b','Suffragium','Cast a ballot in Certamen.',1,x=>aT(x,'ctvote'));
achDef('cert','ct-vote10','s','Faithful Elector','Vote in ten editions of Certamen.',10,x=>aT(x,'ctvote'));
achDef('cert','ct-vote50','g','Voice of the Arena','Vote in fifty editions of Certamen.',50,x=>aT(x,'ctvote'));
achDef('cert','ct-podium','s','A Leaf of Laurel','Finish in the first three of a Certamen edition.',1,x=>achYes(ctPlaces(x).length>0),{fm:'bool'});
achDef('cert','ct-podium5','g','A Crown of Leaves','Finish in the first three of five Certamen editions.',5,x=>ctPlaces(x).length);
achDef('cert','ct-win','g','Laureatus','Win an edition of Certamen.',1,x=>achYes(ctPlaces(x).some(p=>/\/1$/.test(p))),{fm:'bool'});
achDef('cert','ct-win3','p','Triumphator','Win three editions of Certamen.',3,x=>ctPlaces(x).filter(p=>/\/1$/.test(p)).length);

/* ── the staff's page: admin portal › Game content › Certamen (view admin-certamen) ──
   An edition with every entry, its nation, live votes, reports and marks (certamen-core.js ctSuspect: votes mostly from
   nations founded just before voting, or from ballots that voted for nothing else); the reports; the plan of the
   seasons, whose unopened weeks admins may reorder; cancelling an edition; running what is due. All of it comes from
   the civic ops ctAdmin, ctRemove, ctDismiss, ctCancel, ctPlanEdit, ctRunNow. */
const CTA={d:null,busy:false,err:'',e:0,ask:'',why:'',msg:'',seq:0,edit:null,cx:''};
const CTA_NOTE={young:['Young voters','Half its votes or more come from nations founded less than three days before voting opened'],lone:['Lone ballots','Half its votes or more come from ballots that voted for nothing else'],guest:['Guest voters','Half its votes or more come from guest nations, with no sign-in linked']};
const CTA_WHY={hate:'A symbol of hate or extremism',copy:'A copy of another nation’s design',personal:'Real names or personal details',other:'Something else'};
async function ctaLoad(){
  const q=++CTA.seq;CTA.busy=true;CTA.err='';if(S.view==='admin-certamen')render();
  try{const d=await cbCall({op:'ctAdmin',...(CTA.e?{e:CTA.e}:{})});if(q!==CTA.seq)return;CTA.d=d;CTA.e=d.e;if(d.e===d.cur)window.ctaRep=new Set((d.reports||[]).map(r=>r.eid)).size;}
  catch(e){if(q!==CTA.seq)return;CTA.err=e&&e.message?e.message:'Certamen could not be loaded.';}
  CTA.busy=false;if(S.view==='admin-certamen')render();
}
async function ctaAct(op,extra){
  if(CTA.busy)return;CTA.busy=true;CTA.msg='';render();
  try{const r=await cbCall(Object.assign({op},extra||{}));
    CTA.msg=op==='ctRemove'?(r&&r.ok?'The entry is out of the competition.':'That entry was already gone.'):op==='ctDismiss'?'Its reports are dismissed.':op==='ctCancel'?(extra&&extra.undo?'The edition is back on.':'The edition is cancelled.'):op==='ctPlanEdit'?'The season’s order is saved.':'What was due has run'+(r&&r.done&&r.done.length?': '+r.done.join(', '):', and nothing was due')+'.';
    CTA.ask='';CTA.why='';CTA.edit=null;CTA.cx='';}
  catch(err){CTA.msg=err&&err.message?err.message:'That did not go through.';}
  CTA.busy=false;await ctaLoad();
}
const ctaWho=(nm,uid,rg)=>`<b>${esc(nm||'A former nation')}</b>${rg?`<br><span class="hint">${esc(regName(rg))}</span>`:''}${uid?`<br><button type="button" class="linkish small" data-act="admin-inspect" data-id="${esc(uid)}">Inspect player</button>`:''}`;
function ctaPlan(d){
  const plan=d.plan||{},cur=d.cur,now=d.now,seasons=Object.keys(plan).map(Number).sort((a,b)=>a-b).filter(s=>plan[s].e+plan[s].c.length>cur);
  return `<h2 class="h2">The plan of the seasons</h2><p class="hint">Weeks that have not opened can be reordered (admins only): every category once a season, never the same two weeks running. The season after the current one is always written ahead.</p>${seasons.map(s=>{const S=plan[s],ed=CTA.edit&&CTA.edit.s===s?CTA.edit.c:S.c;
    return `<h3 class="h3">Season ${ctRoman(s)} <span class="hint">(editions ${ctRoman(S.e)} to ${ctRoman(S.e+S.c.length-1)})</span></h3><ol class="cta-plan">${ed.map((c,i)=>{const e=S.e+i,open=ctClock(e,now)!=='scheduled';
      return `<li${open?' class="open"':''}><span class="num">${ctRoman(i+1)}</span><b>${esc((CT_CAT[c]||{}).l||c)}</b><span class="hint">Edition ${ctRoman(e)} · ${esc(ctDay(ctTimes(e).open))}${open?' · opened':''}</span>${open?'':`<span class="row"><button type="button" class="btn ghost small" data-act="cta-mv" data-s="${s}" data-i="${i}" data-d="-1"${i===0||ctClock(e-1,now)!=='scheduled'?' disabled':''} aria-label="Earlier">↑</button><button type="button" class="btn ghost small" data-act="cta-mv" data-s="${s}" data-i="${i}" data-d="1"${i===ed.length-1?' disabled':''} aria-label="Later">↓</button></span>`}</li>`;}).join('')}</ol>
      ${CTA.edit&&CTA.edit.s===s?`<div class="row"><button type="button" class="btn small" data-act="cta-plan-save" data-s="${s}"${CTA.busy?' disabled':''}>Save this order</button><button type="button" class="btn ghost small" data-act="cta-plan-undo">Undo</button></div>`:''}`;}).join('')}`;
}
function ctaView(){
  const head=`<p class="eyebrow">Admin portal</p><h1 class="display">Certamen</h1>
    <p class="lede">Every entry of an edition with its nation and its votes so far, anything odd in those votes, and the entries voters reported. Players never see names or totals before the results; you do.</p>`;
  if(!S.db)return admShell('admin-certamen',head+'<div class="info">Certamen needs a connection. This page works once the game is connected.</div>');
  if(!CTA.d&&!CTA.busy&&!CTA.err)setTimeout(ctaLoad,0);
  const d=CTA.d,cur=ctCur(),eds=[];for(let e=cur+1;e>=Math.max(1,cur-8);e--)eds.push(e);
  const bar=`<div class="row fca-bar"><div class="field"><label for="cta-ed">Edition</label><select class="input" id="cta-ed">${eds.map(e=>`<option value="${e}"${(CTA.e||cur)===e?' selected':''}>${esc(ctTitle(e,ctInfo(e),(ctInfo(e)||{}).c))}</option>`).join('')}</select></div>
    <button type="button" class="btn ghost" data-act="cta-refresh"${CTA.busy?' disabled':''}>${CTA.busy?'Loading…':'Refresh'}</button><button type="button" class="btn ghost" data-act="cta-run"${CTA.busy?' disabled':''}>Run what is due</button></div>`;
  if(CTA.err)return admShell('admin-certamen',head+bar+`<div class="info">${esc(CTA.err)}</div>`);
  if(!d)return admShell('admin-certamen',head+bar+'<p class="hint">Loading Certamen…</p>');
  const open=d.phase==='entries'||d.phase==='voting',cat=(d.sum&&d.sum.c)||(d.where&&d.where.c)||'',repE=new Set(d.reports.map(r=>r.eid));
  const kpis=`<div class="adm-kpis">${[[CT_PH[d.phase]||d.phase,'Phase'],[d.entries.length,'Entries'],[d.voters,'Voters'],[d.votes,'Votes'],[repE.size,'Entries reported'],[d.entries.filter(x=>x.sus).length,'Entries marked']].map(([v,l])=>`<div class="adm-kpi"><b>${esc(String(v))}</b><span>${l}</span></div>`).join('')}</div>
    <p class="hint">${esc((CT_CAT[cat]||{}).l||'')} · entries ${esc(ctWhen(d.t.open))} to ${esc(ctWhen(d.t.close))} · voting to ${esc(ctWhen(d.t.end))}${d.sum&&d.sum.cx?' · cancelled: '+esc(d.sum.cx):''}</p>
    ${CTA.msg?`<p class="info" role="status">${esc(CTA.msg)}</p>`:''}`;
  const canCx=d.e>=d.cur&&d.phase!=='results'&&d.phase!=='archived'&&d.phase!=='finalising';
  const cx=!canCx?'':d.phase==='cancelled'?(ctClock(d.e,d.now)==='finalising'?'':`<div class="row"><button type="button" class="btn ghost small" data-act="cta-uncancel">Put this edition back on</button></div>`)
    :CTA.cx==='ask'?`<div class="fca-ask"><label class="u-sr" for="cta-cx">Why the edition is cancelled</label><input class="input" id="cta-cx" maxlength="200" placeholder="Reason, shown to players" value="${esc(CTA.why)}"><div class="row"><button type="button" class="btn small adm-danger" data-act="cta-cancel">Cancel the edition</button><button type="button" class="btn ghost small" data-act="cta-cx" data-v="">Keep it</button></div></div>`
    :`<div class="row"><button type="button" class="btn ghost small" data-act="cta-cx" data-v="ask">Cancel this edition…</button></div>`;
  const removeBox=x=>!open?'':CTA.ask===x.eid?`<div class="fca-ask"><label class="u-sr" for="cta-why">Why the entry is taken out</label><input class="input" id="cta-why" maxlength="300" placeholder="Reason (kept in the audit log)" value="${esc(CTA.why)}"><div class="row"><button type="button" class="btn small adm-danger" data-act="cta-remove" data-e="${esc(x.eid)}"${CTA.busy?' disabled':''}>Take it out</button><button type="button" class="btn ghost small" data-act="cta-ask" data-e="">Cancel</button></div></div>`
    :`<button type="button" class="btn ghost small" data-act="cta-ask" data-e="${esc(x.eid)}">Take it out…</button>`;
  const byE=new Map(d.entries.map(x=>[x.eid,x]));
  const reps=repE.size?`<h2 class="h2">Reported entries</h2><ul class="fca-reps">${[...repE].map(eid=>{const x=byE.get(eid),rs=d.reports.filter(r=>r.eid===eid);
    return `<li class="fca-rep cta-rep">${x?ctArtBox(cat,x.d,d.e,'a:'+eid,false):'<span class="hint">The entry is gone</span>'}<div class="fca-rep-x"><p>${x?`Entered by ${ctaWho(x.nm,x.u,x.rg)}`:''}</p>
      <ul class="fca-rep-l">${rs.map(r=>`<li><span class="chip">${esc(CTA_WHY[r.why]||r.why)}</span> from <b>${esc(r.byNm||'a nation')}</b> · ${esc(rel(r.t))}${r.note?`<br><q>${esc(r.note)}</q>`:''}</li>`).join('')}</ul>
      <div class="row">${x?removeBox(x):''}<button type="button" class="btn ghost small" data-act="cta-dismiss" data-e="${esc(eid)}"${CTA.busy?' disabled':''}>Dismiss the reports</button></div></div></li>`;}).join('')}</ul>`:'';
  const entries=`<h2 class="h2">Entries (${d.entries.length})</h2><p class="hint">${Object.values(CTA_NOTE).map(([l,h])=>`<b>${l}</b>: ${h.toLowerCase()}.`).join(' ')} Marks are for a look, not proof.</p>${d.entries.length?`<div class="tbl-wrap"><table class="tbl fca-tbl cta-tbl"><thead><tr><th>Entry</th><th>Nation</th><th>Entered</th><th class="num">Votes</th><th class="num">Place</th><th>Notes</th>${open?'<th>Actions</th>':''}</tr></thead><tbody>${d.entries.map(x=>`<tr${x.rp||x.sus?' class="fca-hot"':''}><td class="cta-art">${ctArtBox(cat,x.d,d.e,'a:'+x.eid,false)}</td><td>${ctaWho(x.nm,x.u,x.rg)}</td><td>${esc(rel(x.t))}</td><td class="num">${x.v}</td><td class="num">${x.pl||'–'}</td>
    <td>${x.rp?`<span class="chip">${x.rp} ${x.rp===1?'report':'reports'}</span> `:''}${(x.sus||[]).map(k=>`<span class="chip" title="${esc(CTA_NOTE[k][1])}">${esc(CTA_NOTE[k][0])}</span>`).join(' ')}</td>${open?`<td>${removeBox(x)}</td>`:''}</tr>`).join('')}</tbody></table></div>`:'<p class="hint">No entry yet.</p>'}`;
  return admShell('admin-certamen',head+bar+kpis+cx+reps+entries+ctaPlan(d));
}
ADM_VIEWS.push('admin-certamen');ADM_ICONS['admin-certamen']=NAV_ICONS.certamen;
shell=(f=>function(){if(S.view==='admin-certamen'&&S.isOwner)return ctaView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v==='admin-certamen'&&S.view!=='admin-certamen'){CTA.d=null;CTA.err='';CTA.msg='';CTA.ask='';CTA.why='';CTA.edit=null;CTA.cx='';}return f.apply(this,arguments);})(go);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(a.slice(0,4)!=='cta-')return;
  if(a==='cta-refresh'){ctaLoad();return;}
  if(a==='cta-run'){ctaAct('ctRunNow');return;}
  if(a==='cta-ask'){CTA.ask=el.dataset.e||'';CTA.why='';render();return;}
  if(a==='cta-remove'){ctaAct('ctRemove',{eid:el.dataset.e,why:String(CTA.why||'').trim().slice(0,300)});return;}
  if(a==='cta-dismiss'){ctaAct('ctDismiss',{eid:el.dataset.e,e:CTA.e});return;}
  if(a==='cta-cx'){CTA.cx=el.dataset.v||'';CTA.why='';render();return;}
  if(a==='cta-cancel'){ctaAct('ctCancel',{e:CTA.e,why:String(CTA.why||'').trim().slice(0,200)});return;}
  if(a==='cta-uncancel'){ctaAct('ctCancel',{e:CTA.e,undo:1});return;}
  if(a==='cta-mv'){const d=CTA.d;if(!d)return;const s=+el.dataset.s,i=+el.dataset.i,dd=+el.dataset.d,S=d.plan[s];if(!S)return;
    const c=(CTA.edit&&CTA.edit.s===s?CTA.edit.c:S.c).slice(),j=i+dd;if(j<0||j>=c.length)return;[c[i],c[j]]=[c[j],c[i]];CTA.edit={s,c};render();return;}
  if(a==='cta-plan-undo'){CTA.edit=null;render();return;}
  if(a==='cta-plan-save'){if(CTA.edit)ctaAct('ctPlanEdit',{s:CTA.edit.s,c:CTA.edit.c});return;}
});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.id==='cta-ed'){CTA.e=+t.value||0;CTA.d=null;CTA.msg='';ctaLoad();}});
document.addEventListener('input',e=>{const t=e.target;if(t&&(t.id==='cta-why'||t.id==='cta-cx'))CTA.why=String(t.value||'');});

if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ct=()=>({CT,CT_RULES,CT_KEYS,CT_CAT,CTA,ctEd,ctTimes,ctClock,ctPhaseOf,ctRoman,ctWhere,ctSnapLocal,ctMaskLocal,ctSame,ctStub,ctDraw,ctArtOf,ctLoad,ctView,ctTodo,ctLaureates,ctClaims,ctaLoad,commit,render,clone,stockNow,go});}catch(e){}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="fca-"]');if(!el||!S.isOwner)return;const a=el.dataset.act;
  if(a==='fca-refresh'){fcaLoad();return;}
  if(a==='fca-close'){fcaAct('fcCloseNow');return;}
  if(a==='fca-ask'){FCA.ask=el.dataset.e||'';FCA.why='';render();const i=document.getElementById('fca-why');if(i)try{i.focus();}catch(err){}return;}
  if(a==='fca-remove'){fcaAct('fcRemove',el.dataset.e);return;}
  if(a==='fca-dismiss'){fcaAct('fcDismiss',el.dataset.e);return;}
});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='fca-month'&&S.isOwner){FCA.id=e.target.value;FCA.d=null;FCA.ask='';FCA.msg='';fcaLoad();}});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='fca-why')FCA.why=String(e.target.value||'').slice(0,300);});


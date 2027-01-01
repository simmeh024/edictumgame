/* ───────── the Nation page in tabs (Nation page speed and tabs, 30 Nov 2026) ─────────
   The page had grown to 17,000 px and 25 sections (half a megabyte of markup, 3,000 drawn shapes), all of it built on
   every click and every redraw. Six tabs now, and only the open one is built:
   Overview  what waits, What's next, the nation's card, its freedoms, the overview and factbook, its territory and
             map, the news about it, its fading bonuses and its fingerprint (the territory's map stays here: drawn once
             the page has settled, it gets the World map's pictures ready, so the World map opens with one drawing);
   Land      neighbours, cities, states, space and the belt;
   People    growth and the milestones, what people are saying, where they live and the land lost, times away;
   Laws      recent legislation, the Assembly and the World Assembly Council;
   Honours   honours, the museum, statues, the passport and the currency;
   War       the wars, once there has been one (no tab before).
   Each section other features add says its tab (nvTag on its NATION_SECTIONS hook; one that says none is the
   Overview's). What wrappers of nationView draw above it (the founding card and the like) shows on every tab. The tab
   is in the address (#nation/land), kept while the game is open, and a jump to a section on another tab (the bell,
   What's next, a tutorial step, a link) opens that tab first (nvFind). */
const NV_TABS=[['overview','Overview'],['land','Land'],['people','People'],['laws','Laws'],['honours','Honours'],['war','War']];
const NV={tab:'overview'};
/* k: the section's name for a Club member's own order of the Overview (2026-12-20-club-comfort.js, nvArrange) */
function nvTag(t,f,k){f.nvt=t;if(k)f.nvk=k;return f;}
/* has this nation a war to show (wr3WarsSection draws nothing without one): at war, a war's report or past wars, a
   memorial, veterans */
function nvWarShown(x){try{const n=x.n;return wrWarsOf(x.id).length>0||(Array.isArray(n.wrp)&&n.wrp.length>0)||(Array.isArray(n.wh)&&n.wh.length>0)||(Array.isArray(n.mem)&&n.mem.length>0)||!!n.vet;}catch(e){return false;}}
function nvTabs(x){return NV_TABS.filter(([k])=>k!=='war'||nvWarShown(x));}
/* one tab's sections */
function nvBody(T,v,now){
  const n=S.nation,id=S.uid||'me',x={id,n,me:true};let h='';
  /* the Overview in named blocks, each section a hook adds after them, so a Club member's own order and hidden
     sections apply (nvArrange); without one it is drawn as it always was */
  if(T==='overview'){
    const B=[['notes',`<div class="nv-notes">${nationNotes(n,v.inbox.length,now)}</div>`],['steps',firstStepsCard(n)],['hero',hero(n,{potentia:{id:myId(),n,me:true}})],['freedoms',freedoms(n.s)],
      ['grid',`<div class="nation-grid">
    <article class="overview"><h2 class="h2">Overview</h2>${vlOverview(x,describe(n),now).map(p=>`<p>${p}</p>`).join('')}${scrCard(x)}</article>
    ${vlFactbook(x,factbook(n,now,true,id),now)}
  </div>`],['territory',territorySection(id,n)]];
    for(const f of NATION_SECTIONS)if((f.nvt||'overview')==='overview')B.push([f.nvk||'',runHooks([f],x,now).join('')]);
    return nvArrange(B,n);
  }
  else if(T==='land')h=nbSection(x,now)+citiesSection(id,n);
  else if(T==='people')h=growthSection(n);
  else if(T==='laws')h=legislation(n);
  return h+runHooks(NATION_SECTIONS.filter(f=>(f.nvt||'overview')===T),x,now).join('');
}
function nvTabBar(T,x,notes){
  const tabs=nvTabs(x);let war=false;try{war=wrWarsOf(x.id).length>0;}catch(e){}
  const dot={overview:T!=='overview'&&String(notes||'').trim()?'<i class="gv-dot" aria-hidden="true"></i><span class="u-sr">, something is waiting</span>':'',war:war?'<i class="gv-dot nv-war-dot" aria-hidden="true"></i><span class="u-sr">, at war</span>':''};
  return `<div class="gv-tabs nv-tabs" id="nv-tabs" role="tablist" aria-label="Your nation" data-tab="${T}">${tabs.map(([k,l])=>`<button type="button" role="tab" id="nv-tab-${k}" class="gv-tab nv-tab${k===T?' on':''}" data-act="nv-tab" data-v="${k}" aria-selected="${k===T}" tabindex="${k===T?0:-1}">${l}${dot[k]||''}</button>`).join('')}</div>`;
}
/* the sections stay children of the page's column, as before (its folds, content-visibility and the scroll memory look
   for them there) */
function nationView(v,now){
  const n=S.nation,x={id:S.uid||'me',n,me:true};
  if(!nvTabs(x).some(([k])=>k===NV.tab)){NV.tab='overview';setTimeout(nvHash,0);}
  const T=NV.tab,notes=T==='overview'?'':nationNotes(n,v.inbox.length,now);
  return nvTabBar(T,x,notes)+nvBody(T,v,now);
}
/* the notices at the top of the Nation page: what waits, holiday mode, land to claim, war, alliances, trade
   (navSoft draws them again on their own when a timer changes what they count) */
function nationNotes(n,cnt,now){
  return `${cnt&&!pgGuided(n)?`<button class="notice" data-act="go" data-v="issues"><span class="notice-k">${esc(chamberOf(n).house)}</span><span>${cnt===1?'One edict awaits':cnt+' edicts await'} ${esc(chamberOf(n).notice)}.</span><span class="notice-go">Open edicts →</span></button>`:''}
  ${asmStrip('home',now)}${crsNotice(n,now)}${ldrNotice(n,now)}${awayNotice(n,now)}${pgGuided(n)?'':landNotice()}${warNotice()}${allianceNotice()}${tradeNotice()}`;
}
/* ───────── the Senate's forms: Roman numerals, years and the laurel ───────── */
/* Roman numerals for edicts and motions (1 to 3999; anything else stays in Arabic figures) */
function roman(v){v=Math.floor(+v);if(!(v>0&&v<4000))return String(v);let o='';for(const [k,r] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(v>=k){o+=r;v-=k;}return o;}
/* the nation's year, counted from its founding as Rome counted from the city's: the first year is Anno I */
function annoOf(n,t){const f=(n&&n.founded)||t||Date.now();return 'Anno '+roman(Math.max(0,Math.floor(((t||Date.now())-f)/YEAR_MS))+1);}
/* laurel leaves along a path: pts are [x,y,direction in degrees] at the leaf bases; each leaf points along
   the branch, splayed to alternate sides, and shrinks towards the tip */
function laurelLeaves(pts,len,w,alt){let o='';pts.forEach(([x,y,a],i)=>{const k=1-.45*i/Math.max(1,pts.length-1),L=len*k,W=w*k;
  for(const sd of alt?[i%2?1:-1]:[-1,1])o+=`<path d="M0,0C${(L*.3).toFixed(1)},${(-W).toFixed(1)} ${(L*.75).toFixed(1)},${(-W).toFixed(1)} ${L.toFixed(1)},0C${(L*.75).toFixed(1)},${W.toFixed(1)} ${(L*.3).toFixed(1)},${W.toFixed(1)} 0,0Z" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(a+sd*32).toFixed(1)})"/>`;});return o;}
/* Who decides an edict follows the type of state: a republic's Senate, a monarch's council, an emperor,
   a sultan's divan, a synod, a people's congress, a governor or a borough council. Decrees also name the
   nation's own leader, as chosen on the Customise page (cz.ds): by title and name ('l', the default; the
   title alone while the leader has no name), by title alone ('t'), or as the type of state has it ('s':
   the Emperor, the Crown, the Senate alone, with the leader's title only where it is a monarch's). A ruler
   signs alone ("By imperial edict of President Ada Brook of …"), an assembly with the leader ("By decree of
   President Ada Brook, with the Senate and People of …"). Every decree ends "of <nation>": the nation's
   history swaps the name for a link. */
const CH_SENATE={house:'Curia',matter:'The matter before the Senate',speeches:'Speeches before the Senate',vote:'Vote for motion',form:'Senatus consultum',notice:'the Senate’s vote',seal:'SPQ',
  decree:nm=>`By decree of the Senate and People of ${nm}`,owner:nm=>`the Senate and People of ${nm}`};
const DS_MODES=[['l','Your leader, by name'],['t','Your leader’s title'],['s','The type of state']];
function dsMode(n){const v=n&&n.cz&&n.cz.ds;return v==='t'||v==='s'?v:'l';}
/* the leader as a decree names them: “President Ada Brook”, or “the President” */
function dsLead(n,mode){
  const L=String((n&&n.leader)||'').trim().replace(/^the\s+/i,''),R=String((n&&n.ruler)||'').trim();
  if(!L)return mode==='l'?R:'';
  return mode==='l'&&R?L+' '+R:'the '+L;
}
function chamberOf(n){
  const pt=stateBase(n),L=String((n&&n.leader)||'').trim(),crown=MONARCH_LEADER.test(L)?L:'';
  const ds=dsMode(n),lead=ds==='s'?'':dsLead(n,ds),lt=ds==='s'?'':L.replace(/^the\s+/i,'');
  /* a ruler signs alone, an assembly with the leader; without a leader to name, the type of state's own wording */
  const rules=(of,state)=>nm=>lead?`${of} ${lead} of ${nm}`:state(nm);
  const sits=(of,body,state)=>nm=>lead?`${of} ${lead}, with ${body} of ${nm}`:state(nm);
  const C=o=>Object.assign({},CH_SENATE,{decree:sits('By decree of','the Senate and People',CH_SENATE.decree)},o);
  if(['Empire','Holy Empire','Tsardom'].includes(pt)){const ruler=crown||(pt==='Tsardom'?'Tsar':'Emperor');
    return C({house:'Imperial Council',matter:'The matter before the throne',speeches:'Counsel before the throne',vote:'Decree motion',form:'Imperial edict',notice:lead?poss(lead)+' seal':`the ${ruler}’s seal`,seal:'IMP',
    decree:rules('By imperial edict of',nm=>`By imperial edict of the ${ruler} of ${nm}`),owner:nm=>`the Imperial Crown of ${nm}`});}
  if(['Sultanate','Emirate'].includes(pt)){const ruler=crown||(pt==='Emirate'?'Emir':'Sultan');
    return C({house:'Divan',matter:'The matter before the Divan',speeches:'Counsel in the Divan',vote:'Seal motion',form:'Firman',notice:'the Divan’s seal',seal:'DIVAN',
    decree:rules('By firman of',nm=>`By firman of the ${ruler} of ${nm}`),owner:nm=>`the ${lt||ruler} of ${nm}`});}
  if(MONARCH_PRE.includes(pt)||crown)return C({house:'Privy Council',matter:'The matter before the Crown',speeches:'Counsel before the throne',vote:'Assent to motion',form:'Royal decree',notice:'royal assent',seal:/queen|princess|duchess|empress|tsarina|sultana/i.test(L)||pt==='Queendom'?'REGINA':'REX',
    decree:rules('By royal decree of',nm=>`By royal decree of the ${crown||'Crown'} of ${nm}`),owner:nm=>`the Crown of ${nm}`});
  if(pt==='Theocracy')return C({house:'Holy Synod',matter:'The matter before the Synod',speeches:'Sermons before the Synod',vote:'Bless motion',form:'Holy decree',notice:'the Synod’s blessing',seal:'SANCT',
    decree:sits('By holy decree of','the Synod',nm=>`By holy decree of the Synod of ${nm}`),owner:nm=>`the Holy Synod of ${nm}`});
  if(pt==='People’s Republic')return C({house:'Great Hall of the People',matter:'The matter before the Congress',speeches:'Speeches before the People’s Congress',vote:'Adopt motion',form:'Resolution of the Congress',notice:'the Congress’s vote',seal:'POPVLVS',
    decree:sits('By resolution of','the People’s Congress',nm=>`By resolution of the People’s Congress of ${nm}`),owner:nm=>`the People of ${nm}`});
  if(['Protectorate','Colony','Dominion'].includes(pt))return C({house:'Governor’s Council',matter:'The matter before the Governor',speeches:'Advice to the Governor',vote:'Approve motion',form:'Order in council',notice:lead?poss(lead)+' signature':'the Governor’s signature',seal:'GVB',
    decree:rules('By order in council of',nm=>`By order in council of the Governor of ${nm}`),owner:nm=>`the ${lt||'Governor'} of ${nm}`});
  if(pt==='Borough')return C({house:'Town Hall',matter:'The matter before the Council',speeches:'Speeches in the council chamber',vote:'Carry motion',form:'Council resolution',notice:'the Council’s vote',seal:'MVNICIP',
    decree:sits('By resolution of','the Borough Council',nm=>`By resolution of the Borough Council of ${nm}`),owner:nm=>`the Borough of ${nm}`});
  return C({});
}
/* Each inbox occurrence owns its read/pin flags. Follow-ups carry a snapshot of the actual earlier
   ruling, so recaps survive the rolling decision history without inventing a past outcome. */
function edictPriorNorm(p){
  if(!p||typeof p!=='object'||!ISSUE_BY_ID[p.id]||!Number.isFinite(p.t)||p.t<=0||typeof p.fx!=='string')return null;
  const clean=(v,max)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max):'',fx=clean(p.fx,600);
  if(!fx)return null;return {id:p.id,t:p.t,title:clean(p.title,180),fx};
}
function edictPrior(n,x){
  if(!x.ch)return null;const saved=edictPriorNorm(x.prior);if(saved)return saved;
  const a=(n.answered||[]).filter(a=>a.o>=0&&a.t<=x.at&&a.fx&&ISSUE_BY_ID[a.id]?.o[a.o]?.nx===x.id).sort((a,b)=>b.t-a.t)[0];
  return a?edictPriorNorm({id:a.id,t:a.t,title:fill(ISSUE_BY_ID[a.id].t,n,x),fx:a.fx}):null;
}
const EDICT_ICONS={econ:'eco',society:'soc',rights:'law',gov:'gov',welfare:'soc',nature:'land',tech:'bld',culture:'mus',world:'dip',weird:'odd'};
function edictTopic(is){return ISSUE_TOPICS.find(t=>t[0]===is.c)||['other','Other matters'];}
function edictTopicBadge(is){const [key,label]=edictTopic(is);return `<span class="edict-topic"><span class="hm-ic ai-${EDICT_ICONS[key]||'law'}" aria-hidden="true"></span>${esc(label)}</span>`;}
function edictVisible(entries,topic,state){
  return entries.filter(x=>(topic==='all'||edictTopic(ISSUE_BY_ID[x.id])[0]===topic)&&(state==='all'||state==='unread'&&!x.read||state==='opened'&&!!x.read||state==='pinned'&&!!x.pin)).slice().sort((a,b)=>(Number(!!b.cr)-Number(!!a.cr))||(Number(!!b.pin)-Number(!!a.pin))||a.at-b.at);
}
function edictRecap(n,x,full=false){
  if(!x.ch)return '';const p=edictPrior(n,x);
  if(!p)return '<span class="issue-recap"><span class="lbl">Follow-up</span><span>This continues an earlier decision. Its original ruling is no longer in the recent record.</span></span>';
  const fx=!full&&p.fx.length>240?p.fx.slice(0,237).trimEnd()+'…':p.fx;
  return `<span class="issue-recap" role="note"><span class="issue-recap-from">${p.title?'Follow-up to “'+esc(p.title)+'”':'Earlier decision'}</span><span>Earlier ruling: ${esc(cap1(fx))}${/[.!?…]$/.test(fx)?'':'.'}</span></span>`;
}
function edictPinButton(x,n,detail=false){
  const label=(x.pin?'Unpin ':'Pin ')+fill(ISSUE_BY_ID[x.id].t,n,x);
  return `<button type="button" class="${detail?'ed-ic edict-pin-detail':'ed-ic edict-pin'}" data-act="edict-pin" data-id="${esc(x.id)}" data-at="${x.at}" aria-label="${esc(label)}" aria-pressed="${!!x.pin}" title="${x.pin?'Unpin':'Pin for later'}"><svg viewBox="0 0 24 24" width="20" height="20" fill="${x.pin?'currentColor':'none'}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="m8 3 8 0-1 6 4 4v2h-6v6l-1 2-1-2v-6H5v-2l4-4z"/></svg></button>`;
}
function edictChange(id,at,kind){
  if(!S.nation)return false;
  /* the occurrence asked for; or, for an edict this draw of the desk added and the record does not hold yet, the one of
     that id: such an edict may carry a different arrival time on each draw (the capital taken did, 23 Nov 2026, and its
     card would not open). One the record holds is matched only by its own time, so a stale card never touches a repeat */
  const held=(S.nation.inbox||[]).some(y=>y&&y.id===id);
  const n=clone(syncInbox(S.nation,Date.now())),x=n.inbox.find(x=>x.id===id&&(at==null||at===''||String(x.at)===String(at)))||(held?null:n.inbox.find(x=>x.id===id));
  if(!x)return false;
  if(kind==='read'){if(x.read)return true;x.read=1;}else if(kind==='pin'){if(x.pin)delete x.pin;else x.pin=1;}else return false;
  commit(n);saveSoon();return true;
}
/* An edict opens at once: the page shows it first, and the mark that it has been read is saved a moment later (edReadNow),
   since a save works the whole nation out again. Leaving the page or answering meanwhile loses nothing: an answer takes
   the edict off the desk, and a page being hidden saves the mark on its way out. */
const ED_LATER={t:0,q:null};
function edReadNow(){const q=ED_LATER.q;clearTimeout(ED_LATER.t);ED_LATER.q=null;if(q&&S.nation&&S.nation.name===q.n)try{edictChange(q.id,q.at,'read');}catch(e){console.warn('edict read',e);}}
function edictOpen(id,at){
  if(!S.nation)return;edReadNow();
  const held=(S.nation.inbox||[]).some(y=>y&&y.id===id),list=syncInbox(S.nation,Date.now()).inbox,x=list.find(x=>x.id===id&&(at==null||at===''||String(x.at)===String(at)))||(held?null:list.find(x=>x.id===id));
  if(!x){render();return;}
  if(S.view==='issues'&&!S.openIssue&&!S.result)S.issueY=window.scrollY;else S.issueY=0;
  S.view='issues';S.openIssue=id;S.result=null;S.edPick=null;render();window.scrollTo(0,0);
  const h=document.querySelector('.edict .h1');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}
  if(!x.read){ED_LATER.q={id,at,n:S.nation.name};ED_LATER.t=setTimeout(edReadNow,40);}
}
function edictPin(id,at){
  if(!edictChange(id,at,'pin')){render();return;}render();
  const b=[...document.querySelectorAll('[data-act="edict-pin"]')].find(b=>b.dataset.id===id&&b.dataset.at===String(at));
  (b||document.querySelector('[data-act="edict-filter"][aria-pressed="true"]'))?.focus({preventScroll:true});
}
/* The Edicts page (docs/edict-page.md): the desk's places and the next edict's clock in the heading, today's desk under it
   (0550 adds it), the edict to decide first drawn large (a crisis, else a pinned one, else the oldest), the filters, the
   other edicts one to a row, and the stories (2026-12-31-edict-page.js puts them before .issue-meta, which closes the
   page). edTc is an edict's colour, edPic its drawing. */
function edChev(l){return `<svg class="ed-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${l?'m14.5 5.500-6.500 6.500 6.500 6.500':'m9.500 5.500 6.500 6.500-6.500 6.500'}"/></svg>`;}
/* the edict to decide first and the rows of the others are the same card, the first one large (big) */
function edCard(n,x,now,big){
  const is=ISSUE_BY_ID[x.id],t=x.cr?crsDeadline(n,x):0,tag=(c,w)=>`<span class="${c}">${w}</span>`;
  return `<li class="issue-item${x.read?' is-opened':' is-unread'}${x.pin?' is-pinned':''}${x.cr?' is-crisis':''}${big?' is-top':''} ${edTc(is,x)}"><button class="issue-card" data-act="open" data-id="${esc(x.id)}" data-at="${x.at}"><span class="edict-tags">${edictTopicBadge(is)}${x.ch?tag('edict-followup','Follow-up'):''}${gmbTag(is)}</span><span class="form-code">Edictum ${roman(is.no)} · ${rel(x.at)}${x.sh?' · Raised by '+esc(nbFill('NB',x)):''}${cvIssueTag(x)}</span>${x.cr?`<span class="ed-kick edict-crisis"><span class="ed-bang" aria-hidden="true">!</span><span>Crisis: <span class="crs-clock">${crsClock(t,now)} left to decide</span></span></span>`:x.pin&&big?tag('ed-kick edict-pinned','Pinned by you'):''}<span class="issue-title">${esc(fill(is.t,n,x))}</span><span class="edict-state u-sr">${x.read?'Opened':'Unread'}${x.pin&&!big?', pinned':''}</span><span class="issue-lede">${esc(firstSentence(fill(is.q,n,x)))}</span>${edictRecap(n,x)}${big?`<span class="issue-go">${x.read?'Continue reading':'Read the edict'}</span>`:''}</button>${edPic(x.id,big?'':'ed-pic-row')}${x.cr&&big?`<span class="ed-left" aria-hidden="true" style="width:${Math.round(clamp((t-now)/Math.max(1,t-x.at),0,1)*100)}%"></span>`:''}${edictPinButton(x,n)}</li>`;
}
function issuesView(v,now){
  const n=S.nation,f=regMs(n.freq*60000),cap=edictCapAt(now),dn=deskN(v.inbox),full=dn>=cap;edDesk(v);
  const freqL=freqLabel(n.freq).toLowerCase(),made=decisions(n),topic=S.edictTopic||'all',state=S.edictState||'all',any=topic==='all'&&state==='all';
  const away=awayOn(n,now),wait=awayAdd(v,v.issueClock,f)-now;
  const shown=edictVisible(v.inbox,topic,state),count=k=>v.inbox.filter(x=>k==='all'||k==='unread'&&!x.read||k==='pinned'&&x.pin).length;
  const top=any?shown[0]:null,rows=(top?shown.slice(1):shown).map(x=>edCard(n,x,now)).join('');
  const room=dn>cap?`Your Chancery Club membership has ended. All ${dn} waiting edicts stay on your desk, and new ones arrive once fewer than ${cap} are left.`
    :full?'Your desk is full. Vote on or veto an edict to receive new ones.':away?`Holiday mode: no new edicts until ${esc(awayWhen(n.away.b))}.`:`Next edict in <b data-live="next">${fmtDur(wait)}</b>`;
  const slots=Array.from({length:cap},(_,i)=>`<i${i<dn?' class="on"':i===dn&&!away?` class="nx" style="--p:${Math.round(clamp(1-wait/f,0,1)*10)*10}%"`:''}></i>`).join('');
  const tools=v.inbox.length>1||!any?`<div class="ed-tabs edict-tools"><div class="edict-filters" role="group" aria-label="Filter waiting edicts">${[['all','All'],['unread','Unread'],['pinned','Pinned']].map(([k,label])=>`<button type="button" class="ed-tab" data-act="edict-filter" data-v="${k}" aria-pressed="${state===k}">${label} <span>${count(k)}</span></button>`).join('')}</div>${any?'':'<button class="linkish small" data-act="edict-clear">Clear filters</button>'}<label for="edict-topic" class="u-sr">Topic</label><select id="edict-topic"><option value="all">All topics</option>${ISSUE_TOPICS.map(([k,label])=>`<option value="${k}"${topic===k?' selected':''}>${esc(label)} (${v.inbox.filter(x=>ISSUE_BY_ID[x.id].c===k).length})</option>`).join('')}</select><span class="u-sr" role="status" aria-live="polite">Showing ${shown.length} of ${v.inbox.length} waiting edicts</span></div>`:'';
  return `<header class="vh ed-head"><div class="ed-head-l"><p class="eyebrow">${esc(chamberOf(n).house)} of ${esc(n.name)}</p><h1>Edicts</h1></div><div class="ed-head-r"><span class="ed-slots" aria-hidden="true">${slots}</span><p class="ed-room"><span class="ed-count">${dn>cap?dn+' on your desk, which has room for '+cap:dn+' of '+cap+' on your desk'}${edBeside(v.inbox,dn)}</span> ${room}</p></div></header>${deskHint(n,v,now,cap,full)}${crsRecent(n,now)}
  ${top?`<ul class="issue-list ed-first" aria-label="Decide this first">${edCard(n,top,now,true)}</ul>`:''}${tools}
  ${v.inbox.length?(shown.length?rows?`<ul class="issue-list ed-rows" aria-label="${top?'The other edicts on your desk':'Edicts on your desk'}">${rows}</ul>`:'':'<div class="empty"><p class="empty-h">No edicts match these filters</p><p>Your other waiting edicts are still on your desk.</p><button class="btn ghost" data-act="edict-clear">Show all edicts</button></div>'):`<div class="ed-clear tc tc-calm">${edArt('b/housing-t2-garden')}<div class="ed-clear-b"><p class="empty-h">Your desk is clear</p><p>${away?room:`The next edict arrives in <b data-live="next">${fmtDur(wait)}</b>.`} Meanwhile, see how your nation compares with its neighbours.</p><button class="btn ghost" data-act="go" data-v="census">Open the Census</button></div></div>`}
  <div class="issue-meta"><span>${made} decision${made===1?'':'s'} made</span><span>${count('unread')} unread</span><span>New edicts arrive ${freqL}, and up to ${cap} can wait on your desk${cap>CAP_BASE?', as a member of the Chancery Club':''}. You can change the pace in Settings.</span></div>`;
}
document.addEventListener('change',e=>{if(e.target.id==='edict-topic'){S.edictTopic=e.target.value;render();document.getElementById('edict-topic')?.focus({preventScroll:true});}});
/* A desk of five that is full, for a player outside the Chancery Club: once an edict could not arrive (the slots since the
   record's own clock, less those that did arrive), one quiet line on the Edicts page, which "Not now" puts away for a day. */
const DESK_HINT_KEY='edictum.deskHint.';
function deskHint(n,v,now,cap,full){
  const dn=deskN(v.inbox);
  if(!full||cap!==CAP_BASE||dn>CAP_BASE||S.mode!=='world'||!S.uid||OBS||awayOn(n,now))return '';
  /* the Shop's status (is it open?) is asked for once, if this session has not yet; the page draws again within seconds */
  try{if(!SHOP.cfg)shopStatus();if(shopMember()||!(SHOP.cfg&&SHOP.cfg.on))return '';}catch(e){return '';}
  const f=regMs(n.freq*60000),slots=Math.floor((now-n.issueClock-awayIn(n,n.issueClock,now))/f),lost=slots-Math.max(0,dn-deskN(n.inbox));
  if(lost<1)return '';
  let until=0;try{until=+localStorage.getItem(DESK_HINT_KEY+S.uid)||0;}catch(e){}if(until>now)return '';
  return `<div class="notice desk-hint" role="note"><p>${lost===1?'An edict':lost+' edicts'} could not arrive because your desk was full. A desk in the Chancery Club holds ten, at the same pace.</p><div class="row"><button type="button" class="btn ghost sm" data-act="go" data-v="shop">About the Chancery Club</button><button type="button" class="linkish small" data-act="desk-hint-off">Not now</button></div></div>`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="desk-hint-off"]');if(!el||!S.uid)return;try{localStorage.setItem(DESK_HINT_KEY+S.uid,String(Date.now()+DAY));}catch(e2){}render();});

/* what of an edict's speech stands out is the page's last touch (edSay in 2026-12-31-edict-page.js), as are its colour and
   the voting bar on a phone; .edict-end takes the line of keys (edKeysPaint) and the report */
function issueView(v){
  const id=S.openIssue,n=S.nation;
  if(!v.inbox.some(x=>x.id===id)){S.openIssue=null;return issuesView(v,Date.now());}
  const is=ISSUE_BY_ID[id],x=v.inbox.find(e=>e.id===id);edDesk(v);
  return `<div class="edict-top ${edTc(is,x)}"><button class="back" data-act="close-issue">${edChev(1)}All edicts</button>${edictNavHTML(v,id)}${edictPinButton(x,n,true)}</div>
  <article class="paper edict">${edPic(id)}
    <div class="ed-ttl"><p class="form-code">Edictum ${roman(is.no)} · ${esc(chamberOf(n).house)} of ${esc(n.name)} · ${annoOf(n)}${x.cr?' · Crisis':''}${x.ch?' · Follow-up':''}${x.sh?' · Raised by '+esc(nbFill('NB',x)):''}${cvIssueTag(x)}</p>
    ${scrPlate(n,fill(is.t,n,x),'edict')}<h1 class="h1">${esc(fill(is.t,n,x))}</h1>
    <div class="edict-reading-tools">${edictTopicBadge(is)}</div></div>
    ${x.cr?crsBar(n,x,Date.now()):''}${edictRecap(n,x,true)}
    <h2 class="lbl-h">${esc(chamberOf(n).matter)}</h2>
    <p class="issue-q">${esc(fill(is.q,n,x))}</p>
    <div class="ed-sp"><h2 class="lbl-h">${esc(chamberOf(n).speeches)}</h2>${edFxSwitch(is)}</div>
    <ol class="opts">${is.o.map((o,i)=>`<li class="opt"><span class="opt-n" aria-hidden="true">${roman(i+1)}</span><div class="opt-b"><p>${esc(fill(o.t,n,x))}</p>${txOptMarks(n,o,id,i,x)}${gmbOdds(o,n,x)}${x.cr&&i===crsCabOpt(is)?crsCabMark(n,is):''}${o.hue?edcPick(n,is,i):''}<button class="btn" data-act="answer" data-id="${id}" data-o="${i}">${esc(chamberOf(n).vote)} ${roman(i+1)}</button></div></li>`).join('')}</ol>
    ${x.cr?crsFoot(n,is,id):`<div class="issue-foot"><button class="btn ghost" data-act="dismiss" data-id="${id}" aria-label="Veto: dismiss this edict without a vote">Veto</button><span class="hint">${cvDismissHint(id)}</span></div>`}
    <div class="edict-end"><details class="edict-report"><summary>⚑ Report a problem</summary><div class="edict-report-form"><p>Report a problem with this edict</p><label for="er-kind">What’s wrong?</label><select id="er-kind" class="input"><option>Spelling or grammar</option><option>Awkward or unclear wording</option><option>Something else</option></select><label for="er-text">Tell us more</label><textarea id="er-text" class="input" rows="3" maxlength="800" placeholder="Where is the problem? What would you suggest?"></textarea><p class="hint">The edict’s text and language will be included.</p><p class="err" id="er-status" role="status"></p><button type="button" class="btn small" data-act="edict-report-send" data-id="${esc(x.id)}">Send report</button></div></details></div>
  </article>`;
}
/* ───────── along the desk, by key and by swipe (UX polish, 2026-11-12) ─────────
   An open edict shows where it stands on the desk (a row of dots; "Edict 2 of 4 on your desk" when read aloud), with the edicts before and after it a
   click, an arrow key or (on a touch screen) a swipe away. The desk's order is the list's own without its filters:
   pinned first, then by arrival.
   Keys on an open edict: 1–3 pick a motion and V the veto. A first press only picks it (the button takes the focus
   and says so); the same key again, or Enter, decides, so a stray key decides nothing. ← → move along the desk, P pins
   or unpins, Esc goes back to the list. On the list N opens the next unread edict, on a decided edict N the next one.
   ? opens the list of every key (keysOpen), which search also finds.
   The keys press the buttons the page shows, never answer() or dismiss() themselves: some edicts draw their own
   (the founding edict has no veto, letters from Mission Control and Willow Street word theirs), and pages rewrite
   the edict's markup by its text, so the picked button and the line of keys are painted on after each draw. */
const ED_ARM_MS=6000;
function edArmOf(id){const a=S.edArm;return a&&a.id===id&&Date.now()-a.t<ED_ARM_MS?a.o:null;}
function edictDesk(v){return edictVisible(v.inbox,'all','all');}
function edictNavHTML(v,id){
  const d=edictDesk(v),i=d.findIndex(x=>x.id===id);if(i<0)return '';
  const n=S.nation,b=(x,dir)=>{const lbl=dir<0?'Previous':'Next';
    return x?`<button type="button" class="ed-ic ed-step" data-act="open" data-id="${esc(x.id)}" data-at="${x.at}" data-step="${dir}" aria-label="${lbl} edict: ${esc(fill(ISSUE_BY_ID[x.id].t,n,x))}" title="${lbl} edict (${dir<0?'←':'→'})">${edChev(dir<0)}</button>`
      :`<button type="button" class="ed-ic ed-step" disabled aria-label="${dir<0?'This is the first edict on your desk':'This is the last edict on your desk'}">${edChev(dir<0)}</button>`;};
  return `<nav class="edict-nav" aria-label="Edicts on your desk"><span class="edict-pos u-sr">Edict ${i+1} of ${d.length} on your desk</span>${d.length>1?`<span class="ed-pips" aria-hidden="true">${d.map((x,k)=>`<i${k===i?' class="on"':''}></i>`).join('')}</span><span class="edict-steps">${b(d[i-1],-1)}${b(d[i+1],1)}</span>`:''}</nav>`;
}
function edictStep(dir){
  if(!S.nation||S.view!=='issues'||!S.openIssue||S.result)return false;
  const d=edictDesk(syncInbox(S.nation,Date.now())),i=d.findIndex(x=>x.id===S.openIssue),x=i<0?null:d[i+dir];
  if(!x)return false;S.edArm=null;edictOpen(x.id,x.at);return true;
}
function edBtn(o){return document.querySelector(o<0?'.paper.edict .issue-foot [data-act="dismiss"]':`.paper.edict [data-act="answer"][data-o="${o}"]`);}
function edArm(o){
  const id=S.openIssue,b0=edBtn(o);if(!id||!b0)return false;
  if(edArmOf(id)===o){S.edArm=null;b0.click();return true;}
  const t=Date.now();S.edArm={id,o,t};render();
  const b=edBtn(o);if(b){try{b.focus({preventScroll:true});}catch(e){}b.scrollIntoView({block:'nearest',behavior:'smooth'});}
  setTimeout(()=>{if(S.edArm&&S.edArm.t===t){S.edArm=null;if(S.openIssue===id)render();}},ED_ARM_MS+50);
  return true;
}
/* after each draw of an open edict: the picked button marked and explained, and the line of keys this edict takes */
function edKeysPaint(){
  if(S.view!=='issues'||!S.openIssue||S.result)return;const art=document.querySelector('.paper.edict');if(!art)return;
  /* a redraw may keep the article as it was (pages are patched in place), so the marks are taken off and put on anew */
  for(const x of art.querySelectorAll('.ed-armed'))x.classList.remove('ed-armed');for(const x of art.querySelectorAll('.ed-arm-t'))x.remove();
  let st=art.querySelector('.ed-arm-st');if(!st){st=document.createElement('p');st.className='u-sr ed-arm-st';st.setAttribute('role','status');st.setAttribute('aria-live','polite');art.append(st);}
  const arm=edArmOf(S.openIssue),b=arm==null?null:edBtn(arm);let say='';
  if(b){const k=arm<0?'V':String(arm+1),what=arm<0?'veto':'vote',h=document.createElement('span');b.classList.add('ed-armed');h.className='ed-arm-t';h.setAttribute('aria-hidden','true');
    h.innerHTML=`Press <kbd>${k}</kbd> again or <kbd>Enter</kbd> to ${what}`;b.after(h);say=`${b.textContent.trim()} chosen. Press ${k} again or Enter to ${what}.`;}
  if(st.textContent!==say)st.textContent=say;
  if(art.querySelector('.edict-keyline'))return;
  const n=art.querySelectorAll('[data-act="answer"][data-o]').length,veto=!!art.querySelector('.issue-foot [data-act="dismiss"]'),pin=!!art.querySelector('[data-act="edict-pin"]');
  const kl=document.createElement('p');kl.className='edict-keyline';
  const end=art.querySelector('.edict-end');kl.innerHTML='Keys: '+[n?(n>1?`<kbd>1</kbd>–<kbd>${n}</kbd>`:'<kbd>1</kbd>')+' vote':'',veto?'<kbd>V</kbd> veto':'','<kbd>←</kbd> <kbd>→</kbd> along your desk',pin?'<kbd>P</kbd> pin':'','<kbd>?</kbd> every key'].filter(Boolean).join(' · ');
  if(end)end.prepend(kl);else art.append(kl);
}
/* keys only when nothing else wants them: no dialog, sheet or menu open, nobody typing, and not inside a widget that
   uses the same keys itself (a map, tabs, a slider, a group of choices) */
function edKeysFree(e){
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||navTyping(e.target))return false;
  if(NAVU.qj||KEYS.box||document.querySelector('[aria-modal="true"],#more-sheet:not([inert])')||S.notifOpen)return false;
  const t=e.target;return !(t&&t.closest&&t.closest('canvas,[role="tablist"],[role="radiogroup"],[role="listbox"],[role="menu"],[role="slider"],details>summary'));
}
document.addEventListener('keydown',e=>{
  if(!S.nation||!edKeysFree(e))return;
  if(e.key==='?'){e.preventDefault();keysOpen();return;}
  if(S.view!=='issues')return;
  const k=e.key.length===1?e.key.toLowerCase():e.key;
  if(S.result){if(k==='n'){const b=document.querySelector('.ed-next');if(b){e.preventDefault();b.click();}}return;}
  if(!S.openIssue){if(k==='n'){const b=document.querySelector('.issue-item.is-unread [data-act="open"]');if(b){e.preventDefault();b.click();}}return;}
  if(/^[1-9]$/.test(k)){if(edArm(+k-1))e.preventDefault();return;}
  if(k==='v'){if(edArm(-1))e.preventDefault();return;}
  if(k==='ArrowRight'||k==='ArrowLeft'){if(edictStep(k==='ArrowRight'?1:-1))e.preventDefault();return;}
  if(k==='p'){const b=document.querySelector('.edict-top [data-act="edict-pin"]');if(b){e.preventDefault();b.click();}return;}
  if(k==='Escape'){if(S.edArm){S.edArm=null;render();}else{const b=document.querySelector('[data-act="close-issue"]');if(b)b.click();}e.preventDefault();}
});
/* a swipe across an open edict on a touch screen: to the left for the next edict, to the right for the one before */
const EDSW={x:0,y:0,t:0};
document.addEventListener('touchstart',e=>{const t=e.touches[0];EDSW.t=0;if(e.touches.length!==1||!t||S.view!=='issues'||!S.openIssue||S.result||!e.target.closest||!e.target.closest('.paper.edict'))return;EDSW.x=t.clientX;EDSW.y=t.clientY;EDSW.t=Date.now();},{passive:true});
document.addEventListener('touchend',e=>{
  if(!EDSW.t)return;const t=e.changedTouches[0],dt=Date.now()-EDSW.t;EDSW.t=0;if(!t||dt>700)return;
  const dx=t.clientX-EDSW.x,dy=t.clientY-EDSW.y;if(Math.abs(dx)<80||Math.abs(dx)<2.2*Math.abs(dy))return;
  const sel=window.getSelection&&String(window.getSelection()||'');if(sel)return;
  edictStep(dx<0?1:-1);
},{passive:true});

/* every key in one list: ? anywhere, or "Keyboard keys" in search */
const KEYS={box:null,ret:null};
function keysHTML(){
  const row=(k,t)=>`<tr><th scope="row">${k}</th><td>${t}</td></tr>`,K=s=>s.split(' ').map(x=>`<kbd>${x}</kbd>`).join(' ');
  return `<button type="button" class="qj-scrim" data-act="keys-x" aria-label="Close" tabindex="-1"></button><div class="qj-box keys-box"><h2 class="qj-h" id="keys-h">Keyboard keys</h2>
    <div class="keys-body"><table class="keys-t"><caption>Anywhere</caption><tbody>${row(K('/')+' or '+K('Ctrl K'),'Search the game: pages, cities, nations, buildings, achievements, help')}${row(K('?'),'This list')}${row(K('Esc'),'Close a dialog, a menu or search')}</tbody></table>
    <table class="keys-t"><caption>An open edict</caption><tbody>${row(K('1')+' '+K('2')+' '+K('3'),'Pick a motion; the same key again (or '+K('Enter')+') votes')}${row(K('V'),'Pick the veto; '+K('V')+' again vetoes')}${row(K('←')+' '+K('→'),'The edict before or after it on your desk')}${row(K('P'),'Pin or unpin it')}${row(K('Esc'),'Back to all edicts')}</tbody></table>
    <table class="keys-t"><caption>The Edicts page</caption><tbody>${row(K('N'),'Open the next unread edict; after a vote, the next edict')}</tbody></table>
    <table class="keys-t"><caption>A map (click it first)</caption><tbody>${row(K('←')+' '+K('↑')+' '+K('→')+' '+K('↓'),'Move the map')}${row(K('+')+' '+K('−'),'Zoom in and out')}${row(K('0'),'The whole map')}</tbody></table></div>
    <p class="qj-foot"><span>On a phone, swipe across an open edict to move along your desk.</span><button type="button" class="btn ghost sm" data-act="keys-x">Close</button></p></div>`;
}
function keysOpen(){
  if(KEYS.box||!S.nation)return false;if(NAVU.qj)navQjClose(false);
  KEYS.ret=document.activeElement;const m=document.createElement('div');m.className='qj-modal keys-modal';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','keys-h');
  m.innerHTML=keysHTML();document.body.appendChild(m);KEYS.box=m;
  const c=m.querySelector('.qj-foot [data-act="keys-x"]');try{c.focus();}catch(e){}return true;
}
function keysClose(){const m=KEYS.box;if(!m)return;KEYS.box=null;m.remove();const r=KEYS.ret;KEYS.ret=null;if(r&&r.isConnected&&r!==document.body)try{r.focus({preventScroll:true});}catch(e){}}
document.addEventListener('keydown',e=>{if(!KEYS.box)return;if(e.key==='Escape'||e.key==='?'){e.preventDefault();e.stopPropagation();keysClose();return;}if(e.key==='Tab')navTrap(e,KEYS.box);},true);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="keys-x"],[data-act="keys-open"]');if(!el)return;if(el.dataset.act==='keys-x')keysClose();else keysOpen();});
/* "What limits your output" on the Nation page (growth without a ceiling): output is income per head × the economy
   multiplier × Productivity × the population; for each part, where it stands and what moves it now */
function gcRoomBld(n){
  let has=new Set();try{const a=bldAggOf(n);if(a&&a.has)has=a.has;}catch(e){}
  const ks=Object.keys(BUILDINGS).filter(k=>BUILDINGS[k].room>0&&!has.has(k)).sort((a,b)=>bldUnlockAt(a)-bldUnlockAt(b)||BUILDINGS[a].room-BUILDINGS[b].room);
  const k=ks[0];if(!k)return '';const B=BUILDINGS[k];
  return `${B.w?'the ':''}${B.n} (room for ${fmtPopShort(B.room)} more; ${bldUnlocked(n,k)?'you can build it now':'unlocks at '+fmtPopShort(bldUnlockAt(k))})`;
}
function gcRoomWays(n){
  const out=[];let T=null,i;try{T=territory();i=T.byId[myId()];}catch(e){}
  if(T&&i!==undefined){
    try{const c=landCredits(n);if(c>0)out.push(`claim land (${c} ${c===1?'credit':'credits'} to spend)`);}catch(e){}
    try{if(!recwWhy(n,T))out.push('reclaim land from the sea (Territory, above)');}catch(e){}
    try{if(cityList(n).filter(c=>!c.cq).length<maxCities(T,i))out.push('found another city (room for about 6 million)');}catch(e){}
  }
  const b=gcRoomBld(n);if(b)out.push('build '+b);
  return out;
}
function gcLimitsCard(n){
  if(!n||!n.s)return '';
  const s=n.s,now=Date.now(),wb=wbOf(n),eff=econOf(n)||{prosper:1},rows=[];
  /* income per head */
  rows.push(['Income per head',`Prosperity ${fmt1(s.wealth)}${wb>0?` · +${fmt1(wb)} beyond 100`:''}`,
    s.wealth<99.95?'Raise Prosperity: income per head grows with its square.':'At the top: every rise in Prosperity now carries on beyond 100, and income keeps climbing the same curve. A fall takes from what lies beyond first.']);
  /* Productivity */
  const avg=((+s.edu||0)+(+s.sci||0)+(+s.econ||0))/3,pr=pdRateOf(s);
  rows.push(['Productivity',gcProdText(n,now),
    pr<=0?`It grows each day once Education, Science and Economic Freedom average more than ${PD_FROM} (they average ${fmt1(avg)}).`
    :avg<99.5?`Grows each day with Education (${fmt1(s.edu)}), Science (${fmt1(s.sci)}) and Economic Freedom (${fmt1(s.econ)}): raise them to speed it up. Any rise a good figure cannot hold at the top goes into Productivity as well.`
    :'Growing at its fastest. Any rise a good figure cannot hold at the top goes into Productivity as well.']);
  /* the economy multiplier */
  let a=null;try{a=bldAggOf(n);}catch(e){}
  const bits=[];
  if(a){const raw=a.pr0||0,on=(a.el||0)+(a.xp||0),top='Wonders, a Stock Exchange, a Central Bank and economy levels count on top';
    bits.push(raw>PROS_LIM?`Your buildings add +${Math.round(raw*100)}% between them and count as +${Math.round((a.prosper-on)*100)}%: the first +${PROS_LIM*100}% in full, then +${PROS_DBL*100}% for each doubling. ${top}${on>0?` (now +${Math.round(on*100)}%)`:''}.`
      :`Buildings add +${Math.round(raw*100)}%: Market Halls raise it. The first +${PROS_LIM*100}% counts in full, and less and less beyond. ${top}${on>0?` (now +${Math.round(on*100)}%)`:''}.`);}
  try{const E=economy(),j=E.T.byId[myId()];if(j!==undefined){const sh=['goods','timber','oil'].filter(r=>E.ratio[r][j]<0.995);if(sh.length)bits.push(`Short of ${list(sh.map(resName))}: a full supply lifts the economy, by trade or by building.`);}}catch(e){}
  rows.push(['Economy multiplier','×'+(eff.prosper||1).toFixed(2),bits.join(' ')]);
  if(a){const raw=a.gr0||0;rows.push(['Growth from buildings','+'+Math.round((a.growth||0)*100)+'%',raw>GROW_LIM?`They add +${Math.round(raw*100)}% between them: the first +${GROW_LIM*100}% counts in full, then +${GROW_DBL*100}% for each doubling.`:`Housing Estates, Hospitals and others raise it. The first +${GROW_LIM*100}% counts in full, and less and less beyond.`]);}
  /* population */
  if(n.pk){
    const pop=popNow(n,now),pct=pop/n.pk*100,dr=dnRateOf(s)/(1+DN_DAMP*dnNow(n,now)),ways=gcRoomWays(n);
    const dn=dr>=0.00005?` Capacity also creeps up ${(dr*100).toFixed(2)}% a day with Science and Health.`:` Capacity creeps up each day once Science and Health average more than ${DN_FROM}.`;
    rows.push(['Population',`${fmtPop(pop)} of about ${fmtPop(n.pk)} (${Math.round(pct)}%)`,
      (pct>=70?`Near what your land can support.${ways.length?' To make room: '+list(ways)+'.':''}`:'Room to grow: the population follows a curve towards what your land, cities and buildings support.')+dn+(s.tax>50?` Income tax above 50% slows growth.`:'')]);
  }
  return `<div class="gc-lim"><h3 class="gc-lim-h">What limits your output</h3><p class="hint">Output is income per head × the economy multiplier × Productivity × the population. Productivity, Prosperity beyond 100 and economy levels have no top.</p>
    <dl class="gc-lim-l">${rows.map(([k,v,t])=>`<div><dt>${esc(k)}</dt><dd><b>${esc(v)}</b>${t?`<span>${esc(t)}</span>`:''}</dd></div>`).join('')}</dl></div>`;
}
/* the result page's rows for growth without a ceiling: Productivity and Prosperity beyond 100, when the edict moved them */
function gcResultRows(r){
  const g=r&&r.gc;if(!g)return '';let o='';
  if(g.pa>0&&Math.abs(g.pb/g.pa-1)>=0.0005){const d=(g.pb/g.pa-1)*100;o+=`<li class="d-gc ${d>0?'d-up':'d-down'}"><span class="d-name">Productivity</span><span class="d-vals">×${g.pa.toFixed(3)} → ×${g.pb.toFixed(3)}</span><span class="d-chg ${d>0?'up':'down'}">${d>0?'▲':'▼'} <span data-count-to="${Math.abs(d)}">${Math.abs(d).toFixed(2)}%</span></span></li>`;}
  if(Math.abs(g.wb-g.wa)>=0.05){const d=g.wb-g.wa;o+=`<li class="d-gc ${d>0?'d-up':'d-down'}"><span class="d-name">Prosperity beyond 100</span><span class="d-vals">+${g.wa.toFixed(1)} → +${g.wb.toFixed(1)}</span><span class="d-chg ${d>0?'up':'down'}">${d>0?'▲':'▼'} <span data-count-to="${Math.abs(d)}" data-count-fmt="1">${Math.abs(d).toFixed(1)}</span></span></li>`;}
  return o;
}
/* the edict to decide next, under a decision: the first of the desk in the list's own order (a crisis, then the pinned) */
function edNext(n,x,now){
  const is=ISSUE_BY_ID[x.id];
  return `<button type="button" class="ed-next ${edTc(is,x)}" data-act="open" data-id="${esc(x.id)}" data-at="${x.at}">${edPic(x.id,'ed-pic-next')}<span class="ed-next-k">Next: ${x.cr?`a crisis, ${crsClock(crsDeadline(n,x),now)} left`:esc(edictTopic(is)[1].toLowerCase())}</span><span class="issue-title">${esc(fill(is.t,n,x))}</span><span class="ed-next-go">Read the next edict${edChev()}</span></button>`;
}
function resultView(){
  const r=S.result,n=S.nation,is=ISSUE_BY_ID[r.id];
  const deltas=STAT_KEYS.map(k=>({k,a:r.before[k],b:r.after[k],d:r.after[k]-r.before[k]})).filter(x=>Math.abs(x.d)>=0.05).sort((x,y)=>Math.abs(y.d)-Math.abs(x.d));
  const now=Date.now(),v=syncInbox(n,now),nx=edictDesk(v)[0];edDesk(v);
  const fmt=(k,x)=>k==='tax'?x.toFixed(1)+'%':x.toFixed(1);
  /* economic output a year, before and after the edict's change to Prosperity, whose square it follows (answer keeps both) */
  const gcRows=gcResultRows(r);
  const op=r.out?(r.out.b/r.out.a-1)*100:0,outRow=gcRows+(Math.abs(op)>=0.05?`<li class="d-out ${op>0?'d-up':'d-down'}"><span class="d-name">Output a year</span><span class="d-vals">${fmtBig(r.out.a)} → ${fmtBig(r.out.b)} ${esc(curPl(n))}</span><span class="d-chg ${op>0?'up':'down'}">${op>0?'▲':'▼'} <span data-count-to="${Math.abs(op)}" data-count-fmt="1%">${Math.abs(op).toFixed(1)}%</span></span></li>`:'');
  const law=esc(r.fx),long=law.length>130?3:law.length>90?2:1;
  return `<div class="edict-top"><button class="back" data-act="go" data-v="issues">${edChev(1)}All edicts</button>${nx?`<button type="button" class="btn ghost sm ed-next-t" data-act="open" data-id="${esc(nx.id)}" data-at="${nx.at}">Next edict${edChev()}</button>`:''}</div>
  <article class="paper result edict">${edPic(r.id,'ed-pic-done')}
    ${czStamp(n)}
    <p class="form-code">Edictum ${roman(is.no)} · ${esc(chamberOf(n).form)} · ${annoOf(n,r.t)}, ${fmtTime(r.t)}</p>
    ${scrPlate(n,fill(is.t,n,r.ctx),'edict')}<h1 class="h1">${esc(fill(is.t,n,r.ctx))}</h1>
    ${r.gm?gmbBox(r.gm):''}${r.crs?crsResultNote(r.crs):''}
    <p class="result-fx"><span class="ed-by">${esc(chamberOf(n).decree(n.name))},</span> <span class="ed-law ed-law-${long}">${law}.</span></p>${r.k?edcDone(r,is):''}
    ${r.catBefore!==r.catAfter?`<p class="reclass">${esc(n.name)} has been reclassified from <b>${esc(r.catBefore)}</b> to <b>${esc(r.catAfter)}</b>.</p>`:''}
    ${r.pre?`<p class="reclass">Your nation is now known as <b>${esc(theName(n))}</b>.</p>`:''}
    ${r.cab&&r.cab.length?`<div class="polchg">${r.cab.map(t=>`<span><b>Cabinet</b> · ${esc(t)}</span>`).join('')}</div>`:''}
    ${r.geo&&r.geo.length?`<div class="polchg">${r.geo.map(([k,t])=>`<span><b>${esc(k)}</b> · ${esc(t)}</span>`).join('')}</div>`:''}
    ${r.enacted.length||r.repealed.length?`<div class="polchg">${r.enacted.map(p=>`<span><b>Enacted</b> · ${esc(POLICIES[p][0])}</span>`).join('')}${r.repealed.map(p=>`<span><b>Repealed</b> · ${esc(POLICIES[p][0])}</span>`).join('')}</div>`:''}
    <h2 class="lbl-h">Census changes</h2>
    ${deltas.length||outRow?`<ul class="deltas">${deltas.map(x=>{const g=STATS[x.k].g*Math.sign(x.d);return `<li class="${g>0?'d-up':g<0?'d-down':''}"><span class="d-name">${STATS[x.k].n}</span><span class="d-vals">${fmt(x.k,x.a)} → <span data-count-from="${x.a}" data-count-to="${x.b}" data-count-fmt="${x.k==='tax'?'1%':'1'}">${fmt(x.k,x.b)}</span></span><span class="d-chg ${g>0?'up':g<0?'down':''}">${x.d>0?'▲':'▼'} <span data-count-to="${Math.abs(x.d)}" data-count-fmt="1">${Math.abs(x.d).toFixed(1)}</span></span>${fxBar(x.a,x.b)}</li>`;}).join('')}${outRow}</ul>`:'<p class="muted" style="margin-bottom:24px">No census figures moved.</p>'}
    ${r.bud&&r.bud.length?`<h2 class="lbl-h">Budget changes</h2><ul class="deltas">${r.bud.map(x=>`<li><span class="d-name">${x.name}</span><span class="d-vals">${x.a.toFixed(1)}% → <span data-count-from="${x.a}" data-count-to="${x.b}" data-count-fmt="1%">${x.b.toFixed(1)}%</span></span><span class="d-chg">${x.b>x.a?'▲':'▼'} <span data-count-to="${Math.abs(x.b-x.a)}" data-count-fmt="1">${Math.abs(x.b-x.a).toFixed(1)}</span></span>${fxBar(x.a,x.b)}</li>`).join('')}</ul>`:''}
    ${(n.cuJournal||[]).some(x=>x.t===r.t)?`<p class="cu-policy-result"><b>Currency outlook</b> · ${esc(n.cuJournal.find(x=>x.t===r.t).text)} <button class="linkish small" data-act="go" data-v="exchange">View the policy signal</button></p>`:''}
    <div class="row"><button class="btn ghost" data-act="go" data-v="issues">All edicts</button><button class="btn ghost" data-act="go" data-v="nation">View nation</button></div>
  </article>${nx?edNext(n,nx,now):''}`;
}
/* ───────── the Government page, in five tabs (GV) ─────────
   Overview: the figures, the leader's record, approval explained, the mandate and parliament at a glance. Cabinet: the
   day's briefing, the ministers and the leadership groups. Parliament: seats that grow with the population (the
   cube-root rule) and change with edicts, drawn as a half circle. Budget: each department beside the region's median,
   and an emergency shift by decree. Laws: the policies in force by topic, where each came from, repeal and restore.
   All five panes are drawn and .gv[data-tab] shows one, so a jump into a hidden pane only switches the tab (the wiring
   is at the end of the script, outside the other wrappers of go, uxJump, uxOpen and tutGo).
   Saved in the private half (NX_KEYS in src/shim.js):
     mdt {v,t}       the mandate banked at time t; absent, it is full
     pso {k:[t,src]} when each policy in force arrived, and how (src: an edict's id, 'd' a decree, '' anything else)
     rpl [[k,t,how]] the last policies to go, newest last (how: 'e' an edict, 'd' a decree, '' anything else)
     brf {d,i,a}     today's cabinet briefing: the local day, the item, the answer chosen
     aph [[day,a]]   approval at the last save of each day (day: whole days since 1970), 30 days
     ldr {t,e,d}     the leader in office since t: edicts decided and decrees issued in that time */
const GV_TABS=[['overview','Overview'],['cabinet','Cabinet'],['parliament','Parliament'],['parties','Parties'],['budget','Budget'],['laws','Laws'],['actions','Government Actions']];
const GV={tab:'overview'};
/* where a jump lands, for targets drawn before the page is (search, tutorial, links from other pages) */
const GV_ID_TAB={'cv-h':'cabinet','gv-brief':'cabinet','ldr-gov':'cabinet','gov-pols':'laws','gv-recent':'laws','gv-shift':'budget','gv-tax':'budget','gv-txw':'budget','gv-txs':'budget','gv-txc':'budget','gv-txl':'budget','gv-bud':'budget','gv-pl-h':'parliament','gv-md':'overview','gv-pd':'actions','gv-act':'actions'};
function gvTabOfSel(sel){
  const s=String(sel||'').trim().split(/[\s>]/)[0].replace(/^[#.]/,'');
  const m=/^gv-p-(\w+)$/.exec(s)||/^gv-tab-(\w+)$/.exec(s);
  return m&&GV_TABS.some(t=>t[0]===m[1])?m[1]:GV_ID_TAB[s]||null;
}

/* ── the mandate: standing to act without an edict, refilled by approval, spent on decrees ── */
const MD_CAP=10,MD_COST={repeal:3,restore:4,budget:3,tax:3,calm:2,txs:3,txc:3,txf:1,parade:2},MD_RESTORE_MS=7*DAY,GV_SHIFT=5;
const MD_WHAT={repeal:['Repeal a policy','laws'],restore:['Restore a policy repealed this week','laws'],budget:['Shift the budget','budget'],tax:['Cut or raise income tax','budget'],calm:['Reassure a restless minister','cabinet'],txs:['Cut a department’s spending','budget'],txc:['Set a tax ceiling','budget'],txf:['Fund an edict without new taxes','budget'],parade:['Order a parade','actions']};
function mdRate(n){return govApproval(n.s)/20*(typeof txSweet==='function'&&txSweet(n)?TX_SWEET_MD:1);}
/* the most mandate a nation holds: MD_CAP, and what its research adds */
function mdCap(n){return MD_CAP+(rsFxN(n).mc|0);}
function mdNow(n,now){
  const m=n&&n.mdt;if(!m||typeof m.v!=='number'||typeof m.t!=='number')return mdCap(n);
  return clamp(m.v+mdRate(n)*Math.max(0,(now||Date.now())-m.t)/DAY,0,mdCap(n));
}
function mdOne(n){return !!pol(n).noElections;}
function mdCost(n,k){const p=pol(n);return Math.max(1,MD_COST[k]+(p.upperHouse?1:0)+(p.proportionalRep?1:0)-(mdOne(n)?1:0)-((k==='tax'||k==='txs')&&typeof txDisc==='function'?txDisc(n):0));}
function mdOk(n,k,now){return mdNow(n,now)+1e-9>=mdCost(n,k);}
function mdWait(n,k,now){const need=mdCost(n,k)-mdNow(n,now);return need<=1e-9?0:need/Math.max(0.05,mdRate(n))*DAY;}
const mdFmt=v=>{const x=Math.floor(v*10+1e-6)/10;return x%1?x.toFixed(1):String(x);};
/* spending banks the rest now; under one-person rule a decree also costs a point of political freedom */
function mdSpend(n,k,now){n.mdt={v:Math.round(Math.max(0,mdNow(n,now)-mdCost(n,k))*1000)/1000,t:now};try{gbBump(n,'mdt',1,now);}catch(e){}if(mdOne(n))applyEffects(n,{pol:-1});}
function mdGain(n,v,now){n.mdt={v:Math.round(clamp(mdNow(n,now)+v,0,mdCap(n))*1000)/1000,t:now};}
function mdShort(n,k,now){return `Not enough mandate: this needs ${mdCost(n,k)}, and you have ${mdFmt(mdNow(n,now))}. Enough in ${fmtDur(mdWait(n,k,now))}.`;}
function mdMeter(v,cls,cap){cap=cap||MD_CAP;return `<span class="gv-md-m${cls?' '+cls:''}" role="meter" aria-valuemin="0" aria-valuemax="${cap}" aria-valuenow="${mdFmt(v)}" aria-label="Mandate ${mdFmt(v)} of ${cap}">${Array.from({length:cap},(_,i)=>`<i style="--f:${clamp(v-i,0,1).toFixed(2)}"></i>`).join('')}</span>`;}
const gvCost=c=>`<span class="gv-cost" title="Costs ${c} mandate">${c}</span>`;

/* ── the leader's record and the approval history ── */
const gvDayNo=t=>Math.floor(t/DAY);
function gvAph(n){
  if(Array.isArray(n.aph)&&n.aph.length)return n.aph;
  const out=[];
  for(const h of n.hist||[]){if(!h||!Array.isArray(h.s)||typeof h.t!=='number')continue;const s={};STAT_KEYS.forEach((k,i)=>{s[k]=+h.s[i]||0;});
    const d=gvDayNo(h.t),a=Math.round(govApproval(s));if(out.length&&out[out.length-1][0]===d)out[out.length-1][1]=a;else out.push([d,a]);}
  return out.slice(-30);
}
function gvLdr(n){
  const t=typeof n.lt==='number'&&n.lt>0?n.lt:(n.founded||0);
  if(n.ldr&&n.ldr.t===t)return n.ldr;
  const e=t<=(n.founded||0)?decisions(n):(n.answered||[]).filter(a=>a.o>=0&&a.t>=t).length;
  const d=(n.log||[]).filter(l=>l.t>=t&&(l.k==='repeal'||l.k==='restore')).length;
  return {t,e,d};
}
function gvDecree(n){n.ldr=Object.assign({},gvLdr(n));n.ldr.d++;}
let GV_SRC='';/* set just before a decree's commit, so the commit hook can file the policy as made by decree */
function gvTrack(n,old,now){
  /* approval at the end of each day */
  const d=gvDayNo(now),a=Math.round(govApproval(n.s)),ap=gvAph(n).slice();
  if(ap.length&&ap[ap.length-1][0]===d){if(ap[ap.length-1][1]!==a)ap[ap.length-1]=[d,a];}else ap.push([d,a]);
  if(!Array.isArray(n.aph)||ap.length!==n.aph.length||ap[ap.length-1][1]!==(n.aph[n.aph.length-1]||[])[1])n.aph=ap.slice(-30);
  /* the leader's record: reset by a new leader, edicts counted as they are decided */
  const fresh=!(n.ldr&&n.ldr.t===gvLdr(n).t);
  if(fresh)n.ldr=gvLdr(n);else if(old){const de=decisions(n)-decisions(old);if(de>0)n.ldr=Object.assign({},n.ldr,{e:n.ldr.e+de});}
  /* where each policy came from, and what went */
  const src=GV_SRC;GV_SRC='';
  if(!old)return;
  const P0=old.policies||{},P1=n.policies||{},gone=Object.keys(P0).filter(k=>!P1[k]&&POLICIES[k]),came=Object.keys(P1).filter(k=>!P0[k]&&POLICIES[k]);
  if(!gone.length&&!came.length)return;
  const A1=n.answered||[],A0=old.answered||[],last=A1[A1.length-1],prev=A0[A0.length-1];
  const ans=last&&(!prev||prev.t!==last.t||prev.id!==last.id)&&last.o>=0?last:null;
  const how=src==='d'?'d':ans?'e':'';
  const pso=Object.assign({},n.pso||{});
  for(const k of came)pso[k]=[now,src==='d'?'d':ans?ans.id:''];
  for(const k of Object.keys(pso))if(!P1[k])delete pso[k];
  if(Object.keys(pso).length)n.pso=pso;else delete n.pso;
  n.rpl=(n.rpl||[]).filter(r=>!P1[r[0]]&&!gone.includes(r[0])).concat(gone.map(k=>[k,now,how])).slice(-12);
}
COMMIT_HOOKS.push((n,old,now)=>{try{gvTrack(n,old,now);}catch(e){console.warn('gvTrack',e);}return [];});
NORM_HOOKS.push((n,d)=>{
  const num=v=>typeof v==='number'&&isFinite(v),now=Date.now();
  if(d.mdt&&num(d.mdt.v)&&num(d.mdt.t))n.mdt={v:clamp(d.mdt.v,0,MD_CAP+RS_FX_CAP.mc),t:Math.min(d.mdt.t,now+DAY)};
  if(d.pso&&typeof d.pso==='object'&&!Array.isArray(d.pso)){const o={};for(const k of Object.keys(d.pso).slice(0,240)){const v=d.pso[k];if(POLICIES[k]&&Array.isArray(v)&&num(v[0])&&typeof v[1]==='string'&&v[1].length<=40)o[k]=[v[0],v[1]];}if(Object.keys(o).length)n.pso=o;}
  if(Array.isArray(d.rpl)){const a=d.rpl.filter(r=>Array.isArray(r)&&POLICIES[r[0]]&&num(r[1])&&['d','e',''].includes(r[2])).map(r=>[r[0],r[1],r[2]]).slice(-12);if(a.length)n.rpl=a;}
  if(d.brf&&typeof d.brf.d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d.brf.d)&&Number.isInteger(d.brf.a)&&d.brf.a>=0&&d.brf.a<4&&typeof d.brf.i==='string'&&d.brf.i.length<=24)n.brf={d:d.brf.d,i:d.brf.i,a:d.brf.a};
  if(Array.isArray(d.aph)){const a=d.aph.filter(x=>Array.isArray(x)&&Number.isInteger(x[0])&&num(x[1])).map(x=>[x[0],clamp(Math.round(x[1]),0,100)]).slice(-30);if(a.length)n.aph=a;}
  if(d.ldr&&num(d.ldr.t)&&Number.isInteger(d.ldr.e)&&Number.isInteger(d.ldr.d)&&d.ldr.e>=0&&d.ldr.d>=0)n.ldr={t:d.ldr.t,e:d.ldr.e,d:d.ldr.d};
  /* the last tax decree: when, and which way (gvTax) */
  if(Array.isArray(d.txd)&&num(d.txd[0])&&d.txd[0]>0&&(d.txd[1]===1||d.txd[1]===-1))n.txd=[Math.min(d.txd[0],now+DAY),d.txd[1]];
});
/* a policy brought back by decree, in the region's happenings (the log entry is shared) */
HAP_SOURCES.push((x,now)=>(x.n.log||[]).filter(l=>l.k==='restore'&&l.t>=(x.n.mvAt||0)&&POLICIES[l.a]).map(l=>({t:l.t,txt:`${nationLink(x.id,x.n.name,x.me)} restored ${esc(POLICIES[l.a][0])} by decree.`})));
/* … and a tax decree (gvTax): which way, and the rate it left */
HAP_SOURCES.push((x,now)=>(x.n.log||[]).filter(l=>l.k==='tax'&&l.t>=(x.n.mvAt||0)&&(l.a==='cut'||l.a==='raise')).map(l=>({t:l.t,txt:`${nationLink(x.id,x.n.name,x.me)} ${l.a==='cut'?'cut':'raised'} income tax by decree${isFinite(+l.b)&&l.b!==''?`, to ${esc(pctS(+l.b))}`:''}.`})));

/* ── decrees: repeal (repealPolicy, above), restore, the emergency budget, a word with a minister ── */
function gvRecent(n,now){
  const seen=new Set(),out=[];
  for(const r of (n.rpl||[]).slice().reverse()){if(seen.has(r[0])||!POLICIES[r[0]]||n.policies[r[0]]||now-r[1]>MD_RESTORE_MS)continue;seen.add(r[0]);out.push(r);}
  return out;
}
function gvRestore(k){
  const now=Date.now(),n0=S.nation;if(!n0||!POLICIES[k]||n0.policies[k])return;
  if(!gvRecent(n0,now).some(r=>r[0]===k)){S.gvAsk=null;S.govMsg='That policy went more than a week ago: only an edict can bring it back now.';render();return;}
  if(!mdOk(n0,'restore',now)){S.gvAsk=null;S.govMsg=mdShort(n0,'restore',now);render();return;}
  const n=clone(n0),gone=conflictsOf(k).filter(c=>n.policies[c]&&POLICIES[c]),pre=n.pretitle,lead=n.leader;
  gvDecree(n);mdSpend(n,'restore',now);applyEffects(n,{p:{[k]:1}});applyEffects(n,REPEAL_FX);n.rpAt=now;
  n.log.unshift({t:now,k:'restore',a:k,b:POLICIES[k][0]});n.log=n.log.slice(0,60);
  GV_SRC='d';commit(n);S.gvAsk=null;
  const crown=pre!==S.nation.pretitle||lead!==S.nation.leader?` ${S.nation.name} is now ${theName(S.nation)}, led by its ${S.nation.leader}.`:'';
  S.govMsg=`${POLICIES[k][0]} is back in force by decree.${gone.length?` It ends ${list(gone.map(c=>POLICIES[c][0]))}.`:''} Happiness and political freedom fell by 1.${crown}`;
  render();toast(`${POLICIES[k][0]} restored by decree.${crown}`);
}
/* the emergency budget: five points from one department to another, and the departments' own scores move by one */
const GV_BUD_STAT={admin:['corrupt',-1],defence:['mil',1],edu:['edu',1],env:['env',1],health:['health',1],commerce:['wealth',1],aid:null,law:['safety',1],transport:['happy',1],equality:['equal',1],spirit:['relig',1],welfare:['equal',1]};
const gvBudName=k=>(BUDGET.find(b=>b[0]===k)||[k,k])[1];
/* The most of want that to can take from from as it stands: no department above 60, and the largest no more than 0.82
   times the rest (normBudget, about 45%). A move past that was once cut back by normBudget after it was made: the giver
   lost the full five points, spread over every department, while one at its cap gained almost nothing, and the decree
   still cost its full mandate. What is moved here is what arrives, so the total stays as it was. */
function gvShiftRoom(b0,from,to,want){
  const fits=x=>{const b=Object.assign({},b0);b[from]=Math.round(((b[from]||0)-x)*1000)/1000;b[to]=Math.round(((b[to]||0)+x)*1000)/1000;
    if(b[to]>60||b[from]<0)return false;const t=Object.assign({},b);normBudget(t);return BUDGET.every(([k])=>Math.abs((t[k]||0)-(b[k]||0))<1e-6);};
  if(fits(want))return want;
  let lo=0,hi=want;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(fits(m))lo=m;else hi=m;}
  return Math.floor(lo*1000)/1000;
}
/* the least a decree moves: a department that can take less than this (in points of the budget) is at its cap */
const GV_SHIFT_MIN=0.5;
function gvShiftPlan(n,from,to){
  if(!from||!to||from===to||!BUDGET.some(b=>b[0]===from)||!BUDGET.some(b=>b[0]===to))return null;
  const base=Object.assign({},n.budget);normBudget(base);
  const tot=BUDGET.reduce((a,[k])=>a+(base[k]||0),0)||1,want=Math.min(base[from]||0,tot*GV_SHIFT/100);
  if(want<=1e-3)return null;
  const d=gvShiftRoom(base,from,to,want),pts=Math.round(d/tot*1000)/10;
  if(pts<GV_SHIFT_MIN)return {cap:true,toA:(base[to]||0)/tot*100};
  const b=Object.assign({},base);b[from]=Math.round(((b[from]||0)-d)*1000)/1000;b[to]=Math.round(((b[to]||0)+d)*1000)/1000;
  const t2=BUDGET.reduce((a,[k])=>a+(b[k]||0),0)||1,e={},up=GV_BUD_STAT[to],dn=GV_BUD_STAT[from];
  if(up)e[up[0]]=(e[up[0]]||0)+up[1];if(dn)e[dn[0]]=(e[dn[0]]||0)-dn[1];for(const k of Object.keys(e))if(!e[k])delete e[k];
  return {b,e,pts:d>=want-1e-6?GV_SHIFT:pts,part:d<want-1e-6,fromA:(base[from]||0)/tot*100,fromB:(b[from]||0)/t2*100,toA:(base[to]||0)/tot*100,toB:(b[to]||0)/t2*100};
}
const gvCapText=to=>`${gvBudName(to)} is at its cap: no department may hold more than about 45% of the budget, so it can take no more. Nothing is moved and no mandate is spent.`;
function gvFxText(e){return Object.keys(e).map(k=>`${STATS[k]?STATS[k].n:k} ${e[k]>0?'+':'−'}${Math.abs(e[k])}`).join(', ');}
function gvShift(){
  const now=Date.now(),n0=S.nation;if(!n0)return;
  const from=S.gvFrom,to=S.gvTo,plan=gvShiftPlan(n0,from,to);
  if(!plan){S.gvBudMsg='Choose two different departments, and take from one that has money to give.';render();return;}
  if(plan.cap){S.gvBudMsg=gvCapText(to);render();return;}
  if(!mdOk(n0,'budget',now)){S.gvBudMsg=mdShort(n0,'budget',now);render();return;}
  const n=clone(n0);gvDecree(n);mdSpend(n,'budget',now);n.budget=plan.b;applyEffects(n,plan.e);
  /* in the record for everyone to see (the newspaper reports it): from, to and the points moved */
  n.log=[{t:now,k:'budget',a:from,b:to,fx:String(plan.pts)}].concat(n.log||[]).slice(0,60);
  GV_SRC='d';commit(n);
  S.gvBudMsg=`By decree, ${gvBudName(from)} gives ${plan.pts} points of the budget to ${gvBudName(to)}${plan.part?', all it can take':''}: now ${pctS(plan.fromB)} and ${pctS(plan.toB)}.${Object.keys(plan.e).length?' '+gvFxText(plan.e)+'.':''}`;
  render();toast(`Emergency budget: ${gvBudName(to)} up, ${gvBudName(from)} down.`);
}
/* The tax decree: income tax cut or raised by decree, for mandate. Spending is output times the rate and each department
   keeps its share, so every department's money moves by the same part: one with no share stays at nothing, and none is
   pushed past its cap (the cap is on shares, which do not move). A decree keeps the rate between GV_TAX_LO and GV_TAX_HI
   (edicts may still go further) and under the nation's own ceiling (txCapOf), and the rate eases back toward
   DRIFT_TO.tax afterwards, as it does after any change. A cut frees the economy a little and widens incomes; a rise does
   the opposite, and is unpopular. Since 29 Nov 2026 (income tax, round two) a cut goes further the higher the rate
   (txCutSize: 3, 5 or 8 points) and may come every 3 days, or whenever the mandate allows above 50%; a rise is GV_TAX
   points, once a week (GV_TAX_GAP). */
const GV_TAX=3,GV_TAX_LO=5,GV_TAX_HI=75,GV_TAX_GAP=7*DAY,GV_TAX_FX={'-1':{econ:1,equal:-1},'1':{equal:1,econ:-1,happy:-1}};
/* the rate as it stands now: the last save's, with the easing back since (driftTick) */
function gvTaxNow(n,now){const t=+n.s.tax||0,at=typeof n.drAt==='number'?n.drAt:now,dt=Math.max(0,now-at)/DAY;return txDriftAt(n,t,dt);}
/* how long until the next decree that way, in ms (0: now): a cut every 3 days (none to wait above 50%), a rise a week */
function gvTaxWait(n,now,dir){
  const k=txClocks(n);
  if(dir<0)return gvTaxNow(n,now)>TX_GROW?0:k.c?Math.max(0,k.c+TX_CUT_GAP-now):0;
  return k.r?Math.max(0,k.r+GV_TAX_GAP-now):0;
}
/* what a decree would do: dir -1 cuts, 1 raises. {stop} when the rate is already at the decree's floor or ceiling, with
   cap when it is the nation's own ceiling that stops a rise. */
function gvTaxPlan(n,dir,now){
  if(dir!==1&&dir!==-1||!n||!n.s)return null;
  const t0=gvTaxNow(n,now),c=dir>0?txCapOf(n):null,hi=c!=null?Math.min(GV_TAX_HI,c):GV_TAX_HI,room=dir<0?t0-GV_TAX_LO:hi-t0;
  if(room<GV_SHIFT_MIN)return {stop:true,dir,t0,cap:c!=null&&c<GV_TAX_HI&&t0<GV_TAX_HI?c:null};
  const size=dir<0?txCutSize(n,t0):GV_TAX,d=Math.min(size,room),t1=Math.round((t0+dir*d)*1000)/1000;
  return {dir,t0,t1,d:Math.round(d*10)/10,size,part:d<size-1e-6,f:t0>0.05?t1/t0:null,e:GV_TAX_FX[dir]};
}
const gvTaxStopText=(dir,cap)=>dir<0?`Income tax is at ${GV_TAX_LO}% or less: a decree can cut it no further, only an edict can. Nothing changes and no mandate is spent.`
  :cap!=null?`Income tax is at your ${cap}% ceiling: lift the ceiling to raise it further. Nothing changes and no mandate is spent.`
  :`Income tax is at ${GV_TAX_HI}% or more: a decree can raise it no further, only an edict can. Nothing changes and no mandate is spent.`;
const gvTaxWaitText=(n,now,dir)=>dir<0?`One tax cut every 3 days while income tax is ${TX_GROW}% or less: the next in ${fmtWait(gvTaxWait(n,now,-1))}.`
  :`One tax rise a week: the next in ${fmtWait(gvTaxWait(n,now,1))}.`;
/* every department's money, before and after, as one part (−6.7%) */
const gvTaxPart=p=>p.f==null?'':`${p.f<1?'−':'+'}${pctS(Math.abs(p.f-1)*100)}`;
function gvTax(dir){
  const now=Date.now(),n0=S.nation;if(!n0)return;
  const plan=gvTaxPlan(n0,dir,now);if(!plan)return;S.gvTaxFx=null;
  if(plan.stop){S.gvTaxMsg=gvTaxStopText(dir,plan.cap);render();return;}
  if(gvTaxWait(n0,now,dir)>0){S.gvTaxMsg=gvTaxWaitText(n0,now,dir);render();return;}
  if(!mdOk(n0,'tax',now)){S.gvTaxMsg=mdShort(n0,'tax',now);render();return;}
  /* the drift up to now first, so commit's drift does not run on from the new rate over time that had already passed */
  const n=clone(n0);driftTick(n,now);gvDecree(n);mdSpend(n,'tax',now);n.s.tax=plan.t1;applyEffects(n,plan.e);n.txd=[now,dir];n.txk=Object.assign(txClocks(n0),dir<0?{c:now}:{r:now});
  txNote(n,now,'d',plan.t1-plan.t0,dir<0?'cut':'raise');
  /* in the record for everyone to see (the newspaper and the region's happenings): which way, the new rate, the points */
  n.log=[{t:now,k:'tax',a:dir<0?'cut':'raise',b:String(Math.round(plan.t1*10)/10),fx:String(plan.d)}].concat(n.log||[]).slice(0,60);
  GV_SRC='d';commit(n);
  const pt=gvTaxPart(plan);
  /* the effects apart from the sentence (S.gvTaxFx), so each figure's name is a text of its own for the French swap */
  S.gvTaxMsg=`By decree, income tax is ${dir<0?'cut':'raised'} from ${pctS(plan.t0)} to ${pctS(plan.t1)}${plan.part?', as far as a decree can take it':''}.${pt?` Every department gets ${pctS(Math.abs(plan.f-1)*100)} ${dir<0?'less':'more'}.`:''}`;S.gvTaxFx=plan.e;
  render();toast(`Income tax ${dir<0?'cut':'raised'} by decree: now ${pctS(plan.t1)}.`);
}
/* gvFxText with each figure's name in an element of its own (the French swap translates names, not the whole line) */
function gvFxHtml(e){return Object.keys(e).map(k=>`<span>${esc(STATS[k]?STATS[k].n:k)}</span> ${e[k]>0?'+':'−'}${Math.abs(e[k])}`).join(', ');}
/* a quiet word: +15 loyalty for a restless or plotting minister */
function gvCalm(pf){
  const now=Date.now(),n0=S.nation;if(!n0||!PF[pf])return;const m0=cabOf(n0)[pf];if(!m0||m0.lo>=45)return;
  if(!mdOk(n0,'calm',now)){S.cabMsg=mdShort(n0,'calm',now);render();return;}
  const n=clone(n0);n.cab=n.cab||clone(cabOf(n));mdSpend(n,'calm',now);const m=n.cab[pf],was=m.lo;setLoyalty(m,m.lo+15);
  commit(n);S.cabMsg=`The ${n.leader} has a quiet word with ${m.nm} over tea. Loyalty ${was} → ${m.lo}.`;render();
}
function gvCalmBtn(pf,m,n){
  if(!m||m.lo>=45)return '';const c=mdCost(n,'calm'),ok=mdOk(n,'calm');
  return `<button type="button" class="linkish small gv-calm" data-act="gv-calm" data-pf="${pf}" title="${ok?`Loyalty +15, for ${c} mandate`:esc(mdShort(n,'calm'))}"${ok?'':' disabled'}>Reassure ${gvCost(c)}</button>`;
}

/* ── the cabinet briefing: one item a day, from one minister, two or three answers ──
   e: effects as an edict's (cab moves loyalty), plus md: mandate. {FIN}, {DEF}… name the minister.
   Every answer has a price and a reward, listed under its button (gvBfPC), and most reach the stockpile (27 Nov 2026,
   the owner: "more of a pro and a con, also some real consequences for material income", with 100 new briefings):
     m {res: days}    paid (negative) or gained at once, in days of the nation's own income of it (bfBase)
     i [res, k, d]    the stockpile's income of res changed by k of it (0.1–0.3 either way) for d days (1–4): n.bfx
   An answer whose m the stockpile cannot pay waits until it can, so every briefing keeps an answer without one
   (test/cabinet-briefings.test.mjs holds every briefing to these rules). */
const GV_BRIEF=[
{id:'fin-sofa',pf:'fin',q:'{FIN} has found forty million {Cs} down the back of the Treasury sofa, and asks what to do with them.',o:[
  {t:'Send every household a rebate',e:{happy:2,equal:1,cab:{fin:-3}},i:['goods',-0.15,2],r:'The cheques arrive with a note signed by the {L}, and the shops run short for a week. {FIN} calls it “fiscally theatrical.”'},
  {t:'Pay down the national debt',e:{wealth:1,happy:-1,cab:{fin:5}},r:'{FIN} is delighted, and has the receipt framed. Nobody else notices.'},
  {t:'Buy timber for the winter',e:{corrupt:1,cab:{fin:-1}},m:{timber:1},r:'Forty million {Cs} of timber arrives on a convoy of lorries. The invoice is vague about the sofa.'}]},
{id:'fin-clips',pf:'fin',q:'{FIN} wants to audit every ministry’s stationery cupboard. The other ministers call it an insult. {FIN} says the paper clips are disappearing at an alarming rate.',o:[
  {t:'Order the audit',e:{corrupt:-2,cab:{all:-2,fin:6}},m:{goods:0.5},r:'The audit finds four thousand paper clips in the Ministry of Culture, formed into a sculpture called “Austerity.” It sells well.'},
  {t:'Let the paper clips go',e:{corrupt:1,cab:{all:1,fin:-5}},r:'The cabinet breathes again. {FIN} now brings paper clips from home, pointedly.'}]},
{id:'fin-forecast',pf:'fin',q:'{FIN} presents the quarterly forecast: “Mostly sunny, with a chance of recession by Thursday.” Publishing it would be honest, and would make the markets nervous.',o:[
  {t:'Publish it in full',e:{pol:1,happy:-1,cab:{fin:3}},i:['goods',-0.15,2],r:'The markets read it, sigh and slow down for a day or two. Economists praise the honesty, then the umbrella.'},
  {t:'Keep it in a drawer',e:{corrupt:1,md:1,cab:{fin:-2}},r:'Nobody panics, because nobody knows. The drawer is locked twice.'}]},
{id:'def-parade',pf:'def',q:'{DEF} proposes a military parade through {CAP} to show off the army’s new boots. The boots are very shiny. The tanks would burn a fair amount of fuel getting there.',o:[
  {t:'Hold the parade',e:{mil:1,happy:1,cab:{def:5},md:1},m:{oil:-0.5,goods:-0.3},r:'The boots gleam, the crowds cheer, and the {L} takes the salute from a stand that wobbles only slightly.'},
  {t:'Show the boots on television',e:{culture:1,cab:{def:-4}},r:'The boots look smaller on screen, though the close-ups win a prize. {DEF} mutters about “the magic of live events.”'}]},
{id:'def-drill',pf:'def',q:'{DEF} wants a surprise readiness drill at three in the morning, trucks and all. Last time, a regiment marched into a lake.',o:[
  {t:'Sound the alarm',e:{mil:1,safety:1,happy:-1,cab:{def:4}},m:{oil:-0.4},r:'The army is ready in eleven minutes. The lake is avoided. Half of {CAP} is now awake.'},
  {t:'Let the soldiers sleep',e:{happy:1,safety:-1,cab:{def:-4}},r:'The barracks sleep soundly. {DEF} does not.'}]},
{id:'def-goat',pf:'def',q:'The regimental goat has eaten the {L}’s speech for the remembrance service. {DEF} asks whether the goat should face a court martial.',o:[
  {t:'Court-martial the goat',e:{weird:1,happy:-1,cab:{def:3}},r:'The goat is cleared on all counts, on the grounds of being a goat. The {L} reads the speech from memory, and the public finds the trial mean.'},
  {t:'Promote the goat',e:{weird:2,happy:1,cab:{def:-2}},m:{food:-0.3},r:'The goat is now a lance corporal on officer’s rations, and outranks two members of the cabinet’s security detail.'}]},
{id:'for-clock',pf:'for',q:'A visiting ambassador has given the {L} a clock that strikes thirteen. {FOR} says refusing it would cause an incident, and keeping it would cause insomnia.',o:[
  {t:'Hang it in the main hall',e:{weird:1,happy:-1,cab:{for:4}},i:['goods',0.12,3],r:'Thirteen o’clock is now a recognised time in the {L}’s office. The ambassador’s government, flattered, sends more trade.'},
  {t:'Lend it to the national museum',e:{culture:1,tour:1,cab:{for:-3}},r:'The clock draws crowds every afternoon, waiting for the thirteenth chime. The ambassador is said to be hurt.'}]},
{id:'for-summit',pf:'for',q:'{FOR} wants {N} to host a summit on the future of the region. The catering alone would empty a granary, but the delegates would remember it.',o:[
  {t:'Host the summit',e:{tour:1,cab:{for:5},md:1},m:{food:-0.6,goods:-0.4},r:'The summit agrees on very little, but the canapés are discussed in three foreign parliaments.'},
  {t:'Join by video call',e:{sci:1,cab:{for:-4}},r:'{FOR} spends the summit frozen mid-sentence on a large screen. The ministry finally gets decent cameras.'}]},
{id:'for-phrases',pf:'for',q:'{FOR} has written a phrasebook so that ministers stop offending foreign guests and trading partners. Chapter one is called “Do Not Mention the Weather.”',o:[
  {t:'Make it compulsory reading',e:{edu:1,cab:{all:-2,for:6}},i:['goods',0.12,3],r:'Ministers grumble, read it and offend nobody for a whole week, a {D} record. Two stalled trade deals are signed.'},
  {t:'Leave it on the shelf',e:{cab:{all:1,for:-3}},r:'The cabinet is relieved. At the next state dinner, the Minister of Public Works mentions the weather.'}]},
{id:'int-queue',pf:'int',q:'{INT} reports that the queue at the passport office in {CAP} now has its own zip code. Opening on Saturdays would mean overtime, and a great many sandwiches.',o:[
  {t:'Open on Saturdays',e:{happy:1,cab:{int:3}},m:{goods:-0.4,food:-0.3},r:'The queue shrinks to a mere street. Its zip code is withdrawn.'},
  {t:'Hand out numbered tickets',e:{weird:1,corrupt:-1,happy:-1,cab:{int:-2}},r:'The tickets are numbered in Roman numerals, for dignity, and nobody can pay to jump the queue. Nobody knows when to stand up either.'}]},
{id:'int-cameras',pf:'int',q:'{INT} wants cameras on every lamp post in {CAP}, “for road safety.” They would take a good deal of iron, and nobody has asked the voters, or the lamp posts.',o:[
  {t:'Install them',e:{safety:1,crime:-1,civil:-1,cab:{int:5}},m:{iron:-0.4},r:'Speeding falls, and so does pickpocketing. So does the number of people who wave at lamp posts.'},
  {t:'Turn the plan down',e:{civil:1,cab:{int:-5}},r:'{INT} accepts the decision, and is seen photographing lamp posts anyway.'}]},
{id:'int-census',pf:'int',q:'The census is due. {INT} proposes a question about each household’s opinion of the {A}. Statisticians call it frivolous. {INT} calls it “essential data.”',o:[
  {t:'Ask the question',e:{weird:1,happy:1,sci:-1,cab:{int:3}},r:'Ninety-four percent of households approve of the {A}. The rest are being looked into.'},
  {t:'Keep the census serious',e:{sci:1,cab:{int:-3}},i:['food',0.1,3],r:'The census is accurate, thorough and read by eleven people, two of whom reorganise the grain deliveries.'}]},
{id:'wrk-pothole',pf:'wrk',q:'{WRK} has found a pothole in {CAP} so large that it has a name and receives post. A crew could fill it this week.',o:[
  {t:'Fill it in',e:{happy:1,safety:1,cab:{wrk:3}},m:{timber:-0.5,oil:-0.4},r:'The pothole is filled with ceremony and asphalt. Its post is redirected.'},
  {t:'Turn it into a pond',e:{env:1,weird:1,safety:-1,cab:{wrk:-3}},i:['food',0.12,3],r:'Ducks move in within the hour, followed by anglers. The pond is now a protected site.'}]},
{id:'wrk-ribbon',pf:'wrk',q:'{WRK} would like the {L} to cut the ribbon on a new bridge. The bridge is finished. The road on the far side is not, and finishing it first would take more crews.',o:[
  {t:'Cut the ribbon anyway',e:{safety:-1,cab:{wrk:4},md:1},r:'The photographs are magnificent. Nobody crosses, except one cyclist who regrets it.'},
  {t:'Wait for the road',e:{safety:1,happy:1,cab:{wrk:-2}},m:{timber:-0.4,iron:-0.3},r:'Extra crews finish the road in a fortnight. The ribbon waits in a drawer, beside the forecast.'}]},
{id:'wrk-roundabout',pf:'wrk',q:'{WRK} proposes a roundabout with an iron statue of the national {A} in the middle. Engineers warn that drivers may slow down to wave at it.',o:[
  {t:'Build it',e:{culture:1,tour:1,cab:{wrk:4}},m:{iron:-0.5,timber:-0.3},r:'Drivers wave. Tourists photograph the drivers waving.'},
  {t:'A plain roundabout will do',e:{safety:1,cab:{wrk:-3}},r:'It is round, and it is a roundabout, and nobody slows down to wave. {WRK} says it lacks soul.'}]},
{id:'hea-greens',pf:'hea',q:'{HEA} wants something green on every school dinner plate, grown and cooked fresh. Pupils have started a petition titled “Not the Broccoli.”',o:[
  {t:'Serve the greens',e:{health:1,happy:-1,cab:{hea:4}},m:{food:-0.4},r:'Most of the broccoli is eaten. Some is traded at a favourable rate.'},
  {t:'Leave the chips alone',e:{happy:1,health:-1,cab:{hea:-4}},r:'The petition is withdrawn with thanks. {HEA} eats a salad, alone.'}]},
{id:'hea-exam',pf:'hea',q:'{HEA} proposes a national exam for ministers, so that they understand the subjects they govern. Several colleagues have suddenly fallen ill.',o:[
  {t:'Set the exam',e:{edu:1,cab:{all:-3,hea:7}},i:['goods',0.1,3],r:'The average mark is 41 percent, and ministers who now understand their briefs sign off orders faster. The Minister of Finance demands a recount.'},
  {t:'Spare the cabinet the ordeal',e:{cab:{all:1,hea:-5}},r:'The cabinet recovers remarkably quickly.'}]},
{id:'hea-walk',pf:'hea',q:'{HEA} invites the whole cabinet on a sponsored walk to raise money for hospitals. Government business would stop for a day. The Minister of Defence asks whether it can be done by tank.',o:[
  {t:'Everyone walks',e:{health:1,cab:{all:2,hea:2}},i:['goods',-0.12,1],r:'Twelve kilometres, two blisters and a surprising amount of goodwill. Nothing gets signed all day. The tank stays at home.'},
  {t:'Send a polite note instead',e:{cab:{all:1,hea:-3}},r:'{HEA} walks alone, and raises more money out of spite.'}]},
{id:'cul-anthem',pf:'cul',q:'{CUL} has commissioned a new verse for the national anthem. It lasts eleven minutes, has three key changes and would need new songbooks in every stadium.',o:[
  {t:'Adopt the verse',e:{culture:1,happy:-1,cab:{cul:5}},m:{goods:-0.3},r:'Sports fixtures now start a quarter of an hour late. Choirs are delighted.'},
  {t:'Keep the anthem short',e:{happy:1,cab:{cul:-4}},i:['goods',0.1,2],r:'{CUL} releases the verse as a single anyway. It does well abroad, and the royalties come home.'}]},
{id:'cul-mascot',pf:'cul',q:'{CUL} unveils a mascot for the national {SPORT} team: a {A} in a tracksuit. Children love it, and the shops want the soft toys. The players say it puts them off.',o:[
  {t:'Keep the mascot',e:{happy:1,culture:-1,cab:{cul:4}},m:{goods:0.4},r:'The mascot outsells the team’s shirts three to one. Critics call it the end of {D} sport.'},
  {t:'Retire it quietly',e:{culture:1,happy:-1,cab:{cul:-4}},r:'The mascot retires to a farm upstate, and writes a memoir.'}]},
{id:'cul-gallery',pf:'cul',q:'{CUL} wants the National Gallery open late on Fridays, with music. The lights and heating would burn oil, the curators fear for the paintings, and the public does not care.',o:[
  {t:'Open late',e:{culture:1,tour:1,cab:{cul:4}},m:{oil:-0.3},r:'Friday nights at the Gallery are the hottest ticket in {CAP}. No painting has been danced into.'},
  {t:'Keep the usual hours',e:{env:1,cab:{cul:-3}},r:'The Gallery closes at five, as it always has, and switches off the lights. The paintings are said to be relieved.'}]},
{id:'fin-small-change',pf:'fin',q:'{FIN} reports that the mint has run out of small coins. Shops are giving change in boiled sweets, and one baker in {CAP} pays out in buttons. Minting more would take a good deal of iron.',o:[
  {t:'Mint fresh coins',e:{wealth:1,happy:1,cab:{fin:3}},m:{iron:-0.7},r:'The presses run day and night. The new coins are shiny, round and briefly too hot to hold.'},
  {t:'Make sweets legal tender',e:{weird:2,health:-1,cab:{fin:-4}},i:['goods',0.15,3],r:'Toffee is now money. Prices are quoted in humbugs, confectioners work double shifts, and the dentists have never been busier.'}]},
{id:'fin-umbrella-tax',pf:'fin',q:'{FIN} proposes a tax on umbrellas, timed to the start of the rainy season. It would raise a tidy sum, though {HEA} warns of a nation of damp, sneezing citizens.',o:[
  {t:'Tax the umbrellas',e:{happy:-1,health:-1,cab:{fin:4}},m:{goods:0.8},r:'Receipts pour in, as does the rain. Hats with very wide brims become the fashion of the season.'},
  {t:'Subsidise them instead',e:{health:1,happy:1,cab:{fin:-4}},m:{goods:-0.5},r:'Every citizen is offered a cut-price umbrella. {FIN} accepts one under protest and carries it like a grievance.'},
  {t:'Tax sunglasses instead',e:{happy:-1,weird:1,cab:{fin:2}},i:['goods',0.1,2],r:'The sunglasses tax raises almost nothing, it being the rainy season. {FIN} calls it “a long-term play”.'}]},
{id:'fin-misprint',pf:'fin',q:'The new banknotes have gone into circulation with the nation’s name spelt wrong. {FIN} has found the error on several million notes and one large mural. Reprinting would eat a forest’s worth of paper.',o:[
  {t:'Pulp and reprint them',e:{wealth:1,cab:{fin:3}},m:{timber:-0.8},r:'The misprints are pulped by night while collectors weep outside the mill. The new notes are spelt correctly, mostly.'},
  {t:'Call them collectors’ items',e:{tour:2,wealth:-1,cab:{fin:-3}},i:['goods',0.12,3],r:'Numismatists arrive by the coachload. The misspelt note now trades for more than it says on it.'}]},
{id:'fin-lighthouse',pf:'fin',q:'{FIN} wants to auction the old Gull Point lighthouse, which no ship has needed since the harbour moved. A wealthy buyer is keen. A family of {As} lives in the lamp room and has not been consulted.',o:[
  {t:'Sell to the highest bidder',e:{culture:-1,env:-1,cab:{fin:4}},m:{goods:1},r:'The buyer paints it beige and installs a hot tub. The {As} are rehoused, with a strongly worded letter.'},
  {t:'Restore it as a museum',e:{culture:2,tour:1,cab:{fin:-4}},m:{timber:-0.6,goods:-0.3},r:'The lighthouse reopens with a gift shop and a guided climb. The {As} appear on every postcard and ask for nothing.'},
  {t:'Leave it to the {As}',e:{env:2,wealth:-1,cab:{fin:-2}},r:'The lighthouse becomes a nature reserve. Its lamp is lit once a year, for the {As}, who seem to appreciate it.'}]},
{id:'fin-amnesty',pf:'fin',q:'{FIN} proposes a week-long tax amnesty: settle old debts, no questions asked. The Treasury expects wheelbarrows of {Cs}. The police would rather ask some questions, and have written them down.',o:[
  {t:'Declare the amnesty',e:{corrupt:1,equal:-1,cab:{fin:4}},m:{goods:1.1},r:'Wheelbarrows queue round the Treasury. One man pays in a single enormous coin and asks for a receipt.'},
  {t:'Prosecute the dodgers',e:{crime:-2,corrupt:-1,cab:{fin:-3},md:1},m:{goods:-0.4},r:'The courts are packed for a month. Several dodgers are caught trying to leave the country in the same rowing boat.'}]},
{id:'fin-abacus',pf:'fin',q:'The Treasury’s computers have crashed again, mid-budget. {FIN} proposes going back to abacuses, which never crash and only occasionally roll under the furniture. New machines would cost iron and goods.',o:[
  {t:'Buy new computers',e:{sci:2,cab:{fin:-3}},m:{iron:-0.4,goods:-0.5},r:'The new machines hum quietly and do sums at alarming speed. {FIN} watches them the way one watches a strange dog.'},
  {t:'Bring back the abacus',e:{sci:-1,weird:1,cab:{fin:5}},i:['goods',-0.1,3],r:'The Treasury clicks like a field of crickets. The budget is late, but beautifully rounded.'}]},
{id:'fin-bank-holiday',pf:'fin',q:'The Chamber of Commerce asks {FIN} to scrap the spring bank holiday and keep the factories running. Families had planned picnics, and the forecast is, for once, sunny.',o:[
  {t:'Scrap the holiday',e:{happy:-2,cab:{fin:4}},i:['goods',0.25,3],r:'The factories hum. The picnics are eaten at desks, in silence, with the blinds down.'},
  {t:'Keep it, with free picnics',e:{happy:2,culture:1,cab:{fin:-3},md:1},m:{food:-0.5},r:'The nation picnics. {FIN} is photographed eating a sandwich with the face of someone watching money burn.'}]},
{id:'fin-harvest-sale',pf:'fin',q:'A grain merchant offers {FIN} a handsome sum today for next month’s harvest, sight unseen. {INT} points out that next month the nation will still want to eat.',o:[
  {t:'Sell the harvest forward',e:{wealth:1,happy:-1,cab:{fin:4}},m:{goods:1},i:['food',-0.2,3],r:'The merchant shakes hands and leaves whistling. The bakeries quietly begin baking slightly smaller loaves.'},
  {t:'Keep the grain at home',e:{health:1,cab:{fin:-3}},i:['food',0.1,2],r:'The merchant leaves without whistling. The granaries are full to the rafters and smell faintly of toast.'}]},
{id:'fin-dish-price',pf:'fin',q:'The price of {DISH} has doubled in a month, and there are queues outside every kitchen in {CAP}. {FIN} could cap the price by law, though the farmers say they would then grow something else.',o:[
  {t:'Cap the price',e:{happy:2,equal:1,cab:{fin:-4},md:1},i:['food',-0.2,3],r:'{DISH} is affordable again. It is also strangely hard to find, and sold from under counters in brown paper.'},
  {t:'Let the market settle it',e:{econ:1,equal:-1,happy:-1,cab:{fin:3}},m:{food:0.6},r:'Prices peak, then tumble as every farm in the land plants the stuff. The nation will be eating {DISH} until spring.'}]},
{id:'fin-gold-bars',pf:'fin',q:'An audit of the national gold reserve reveals that the bars are iron, painted gold by a predecessor of {FIN} who now lives abroad and does not answer letters. The question is what to tell the markets.',o:[
  {t:'Melt them into girders',e:{wealth:-1,corrupt:-1,cab:{fin:-3},md:1},m:{iron:1.2},r:'The truth is published and the markets wobble. The new railway bridge is the most honest structure in the land.'},
  {t:'Buy more gold paint',e:{corrupt:2,cab:{fin:4}},m:{goods:-0.3},r:'The bars are touched up and the vault locked twice. {FIN} sleeps badly, but on a pillow of confidence.'}]},
{id:'fin-pension',pf:'fin',q:'The civil service pension fund has quietly put its savings into a racing {A} called Prudence. {FIN} reports that she has won three races, lost one jockey and is now worth a great deal.',o:[
  {t:'Sell Prudence at her peak',e:{happy:-1,cab:{fin:4}},m:{goods:0.9},r:'Prudence is sold to a breeder over the border. The pensioners are richer and a little sad, and keep her photograph.'},
  {t:'Let her run the season',e:{tour:1,happy:1,cab:{fin:-3}},i:['food',-0.1,3],r:'Prudence eats like a regiment and wins the cup by a nose. The pension fund is now mostly rosettes.'}]},
{id:'fin-receipts',pf:'fin',q:'{FIN} proposes a receipt lottery: every shop receipt becomes a ticket for a monthly prize, so shopkeepers stop “forgetting” to declare sales. The prizes would come out of the Treasury’s stores.',o:[
  {t:'Launch the lottery',e:{corrupt:-2,happy:1,cab:{fin:4}},m:{goods:-0.6},r:'Citizens demand receipts for every bun. A pensioner wins a bicycle for buying a stamp and has to sit down.'},
  {t:'Trust the shopkeepers',e:{econ:1,corrupt:1,cab:{fin:-3}},i:['goods',0.1,2],r:'The shopkeepers are touched. Several buy new tills, none of which appears to have a receipt roll.'}]},
{id:'fin-cheese',pf:'fin',q:'Years of farm subsidies have built a cheese mountain outside {CAP}. It is visible from the motorway and attracting climbers. {FIN} asks what to do with it before the weather warms up.',o:[
  {t:'Sell it abroad',e:{wealth:1,cab:{fin:4}},m:{food:-0.8,goods:1},r:'The cheese leaves on refrigerated barges. A neighbouring nation sends a polite note about the smell.'},
  {t:'Give it away to the public',e:{happy:2,equal:1,cab:{fin:-4},md:1},m:{food:-1},r:'Free cheese for every household. The nation eats sandwiches for weeks and talks of little else.'},
  {t:'Open it to climbers',e:{tour:2,weird:1,health:-1,cab:{fin:-1}},i:['goods',0.1,3],r:'The mountain gets a summit flag and a rescue team. Climbers report that the air near the top is thin and tangy.'}]},
{id:'fin-pocket-money',pf:'fin',q:'Schoolchildren in {CAP} have posted the Treasury their pocket money to help pay off the national debt. {FIN} is moved, and has counted it twice. It comes to a modest sum and one conker.',o:[
  {t:'Accept it with thanks',e:{happy:-1,cab:{fin:4}},m:{goods:0.3},r:'Each child receives an official receipt. The conker is kept in the vault, where it is admired daily.'},
  {t:'Return it with medals',e:{happy:2,edu:1,cab:{fin:-3},md:1},m:{iron:-0.3},r:'Every child gets a small medal for Services to the Exchequer. Several of them wear it to bed.'}]},
{id:'fin-fountain',pf:'fin',q:'The wishing fountain in {CAP}’s main square holds years of tourists’ coins. {FIN} has noticed, and has been seen standing beside it with a net and a thoughtful expression.',o:[
  {t:'Fish out the coins',e:{tour:-1,happy:-1,cab:{fin:4}},m:{goods:0.5},r:'The fountain is drained and the coins counted. Several wishes are found to have been ignored for years.'},
  {t:'Give them to the orphanage',e:{equal:2,happy:1,cab:{fin:-3}},r:'The coins buy the city orphanage a piano. Nobody there can play it, but everybody tries, often at once.'}]},
{id:'def-cannons',pf:'def',q:'{DEF} notes that the antique cannons on the {CAP} ramparts hold enough iron for a new armoury. Tourists adore them. The gulls adore them more, and use them as a lookout.',o:[
  {t:'Melt them down',e:{culture:-2,tour:-1,cab:{def:4}},m:{iron:1.2},r:'The cannons go to the foundry and come back as helmets. The gulls have nowhere to stand and look personally affronted.'},
  {t:'Fire one every noon',e:{tour:2,happy:-1,cab:{def:-2}},m:{goods:-0.3},r:'The noon gun booms over {CAP}. Tourists set their watches by it; residents set their teeth.'},
  {t:'Rent them to film-makers',e:{culture:1,cab:{def:-3}},i:['goods',0.1,3],r:'The cannons star in a costume drama, firing at a plywood fleet. One of them gets better reviews than the lead.'}]},
{id:'def-submarine',pf:'def',q:'The navy’s only submarine has not surfaced for nine days. {DEF} assures the cabinet the crew are fine, as they keep sending postcards. Raising it would take cranes, steel cable and fuel.',o:[
  {t:'Raise and refit it',e:{safety:1,mil:1,cab:{def:4},md:1},m:{iron:-0.6,oil:-0.3},r:'The submarine surfaces to cheers. The crew emerge pale, bearded and fluent in a language they invented.'},
  {t:'Make it a listening post',e:{sci:1,happy:-1,weird:1,cab:{def:-3}},i:['food',-0.1,3],r:'Supplies go down on a rope each morning. The crew report hearing whales, ferries and, once, a choir.'}]},
{id:'def-cavalry',pf:'def',q:'{DEF} proposes a cavalry regiment mounted on the national {A}. Trials went well, apart from the saddles. The beasts would need feeding on a heroic scale.',o:[
  {t:'Raise the {A} cavalry',e:{safety:1,tour:1,mil:1,cab:{def:5}},m:{food:-0.7},r:'The {A} Horse rides out in plumed helmets. It is slow, but nobody has the heart to fire at it.'},
  {t:'Put them to the plough',e:{env:1,weird:1,cab:{def:-4}},i:['food',0.15,3],r:'The {As} are retrained for the fields. They plough slowly and in wavy lines, but the harvest is up.'}]},
{id:'def-potatoes',pf:'def',q:'The parade ground at the main barracks has been empty since the last budget cut. {INT} suggests planting potatoes on it. {DEF} says soldiers are not gardeners, and the drill sergeant agrees, loudly.',o:[
  {t:'Plant the potatoes',e:{safety:-1,health:1,cab:{def:-4}},i:['food',0.2,3],r:'The soldiers dig in, which is at least on the syllabus. The sergeant drills the potato rows at dawn.'},
  {t:'Resurface it for drill',e:{safety:1,mil:1,cab:{def:4}},m:{oil:-0.3},r:'Fresh tarmac is laid and the marching returns. The sergeant is so moved that he shouts slightly more quietly all week.'}]},
{id:'def-war-games',pf:'def',q:'{DEF} wants to hold the annual war games on the eastern moors. They are excellent training, but the tanks drink fuel by the barrel and leave the moors looking like a ploughed field.',o:[
  {t:'Hold the full exercise',e:{safety:2,env:-1,cab:{def:4}},i:['oil',-0.15,3],r:'The tanks thunder across the moors. Blue Team wins, Red Team disputes it, and the sheep have filed a complaint.'},
  {t:'Do it on bicycles',e:{env:1,health:1,safety:-1,cab:{def:-4}},m:{iron:-0.3},r:'The army pedals across the moors in formation. Blue Team wins on a downhill. Nobody is hurt, except in the calves.'},
  {t:'Play it out on a tabletop',e:{sci:1,safety:-1,cab:{def:-2}},r:'The generals spend a week pushing model tanks around a table. Blue Team wins after Red Team’s tea goes cold.'}]},
{id:'def-camouflage',pf:'def',q:'The army’s new camouflage uniforms work so well that a whole platoon has been missing since Tuesday. {DEF} calls it a triumph of textile science. Their mothers call it something else.',o:[
  {t:'Recall and dye them orange',e:{happy:2,safety:-1,cab:{def:-4},md:1},m:{goods:-0.5},r:'The platoon is found at once, having been in the canteen all along. The uniforms can now be seen from the moon.'},
  {t:'Issue them to everyone',e:{safety:2,happy:-1,cab:{def:5}},i:['oil',-0.15,2],r:'The whole army vanishes into the hedgerows. Search helicopters go up daily and mostly find each other.'}]},
{id:'def-bunker',pf:'def',q:'Workmen digging a sewer under {CAP} have found a forgotten military bunker, stocked with tinned peaches and a map marked “Do Not Lose”. {DEF} has plans for it. So does everyone else.',o:[
  {t:'Refit it as a command post',e:{safety:2,cab:{def:5}},m:{iron:-0.5,timber:-0.4},r:'The bunker gets new telephones and a kettle. {DEF} visits daily and has been heard saying “Status report” to nobody.'},
  {t:'Grow mushrooms in it',e:{env:1,weird:1,cab:{def:-3}},i:['food',0.2,3],r:'The bunker now yields mushrooms of military bearing: uniform, plentiful and very hard to spot in the dark.'},
  {t:'Open it as a nightclub',e:{tour:2,crime:1,cab:{def:-5}},m:{goods:0.4},r:'Club Bunker opens to queues round the block. The tinned peaches are served as cocktails. The map hangs behind the bar.'}]},
{id:'def-pigeons',pf:'def',q:'The army still sends its orders by carrier pigeon. {DEF} wants modern radios. The pigeon corps, forty birds and one devoted keeper, has been told and is said to be taking it badly.',o:[
  {t:'Buy modern radios',e:{sci:2,safety:1,cab:{def:4}},m:{iron:-0.4,goods:-0.4},r:'The radios crackle into life. The pigeons retire to a loft with a view and a small pension of seed.'},
  {t:'Keep the pigeon corps',e:{env:1,happy:1,sci:-1,cab:{def:-3}},i:['food',-0.1,3],r:'The pigeons fly on. Orders arrive late but with great dignity, and now and then with a feather attached.'}]},
{id:'def-stuck-tank',pf:'def',q:'A tank has been parked outside the {CAP} post office for three days because nobody can find its keys. {DEF} says towing it would need a recovery lorry and a good deal of fuel.',o:[
  {t:'Tow it back to base',e:{happy:1,cab:{def:3}},m:{oil:-0.3},r:'The tank leaves at walking pace, to light applause. The keys are later found inside it.'},
  {t:'Let it stay as a landmark',e:{tour:1,weird:1,crime:1,cab:{def:-4}},i:['goods',0.1,2],r:'Children climb it, tourists pose on it and an ice-cream van parks beside it daily. Its gun now points at a bakery.'}]},
{id:'def-moat',pf:'def',q:'{DEF} wants to dig a moat around the parliament building, “just in case”. It would need timber for a drawbridge, and would keep protesters at a respectful, damp distance.',o:[
  {t:'Dig the moat',e:{safety:1,pol:-1,cab:{def:5},md:1},m:{timber:-0.6},r:'The moat is dug and stocked with ornamental carp. Debates now begin when the drawbridge is lowered, which is seldom.'},
  {t:'Plant a hedge instead',e:{pol:1,env:1,cab:{def:-3}},r:'A low, polite hedge goes in. Protesters lean on it to shout, and the gardeners have asked them not to.'}]},
{id:'def-fuel-reserve',pf:'def',q:'{FIN} has noticed that the strategic fuel reserve could be sold abroad for a small fortune while prices are high. {DEF} has padlocked the tanks and is sitting on the biggest lid.',o:[
  {t:'Sell the reserve',e:{wealth:1,safety:-2,cab:{def:-5}},m:{oil:-0.6,goods:1.2},r:'Tankers leave the harbour under escort. {DEF} waves them off from the quay like a parent at a wedding.'},
  {t:'Keep it under lock and key',e:{safety:1,wealth:-1,cab:{def:4}},r:'The reserve stays put. {DEF} adds a second padlock and a small sign that says “No”.'}]},
{id:'def-runway-hill',pf:'def',q:'A colony of {As} has burrowed under the main airfield, and the runway now has a gentle hill in the middle. Pilots call it “the ramp”. {DEF} wants it flattened. The {As} have other plans.',o:[
  {t:'Flatten it and evict them',e:{safety:1,env:-2,cab:{def:4}},m:{iron:-0.4},r:'The runway is relaid on steel mesh. The {As} move in under the officers’ mess, which now has a gentle hill of its own.'},
  {t:'Make them honorary sappers',e:{env:1,weird:1,safety:-1,cab:{def:-3}},i:['oil',-0.1,2],r:'The {As} are issued tiny berets. Planes now take off uphill, which burns more fuel but greatly impresses visitors.'}]},
{id:'def-frigate',pf:'def',q:'The navy’s flagship is so old that its anchor is a listed heritage item. {DEF} wants a new frigate, which would swallow a mountain of iron. The shipyard says the old one could be patched up for less.',o:[
  {t:'Build a new frigate',e:{safety:2,mil:1,cab:{def:5}},m:{iron:-1.2},r:'The frigate slides down the slipway to a brass band. The bottle refuses to break, which the sailors insist is lucky.'},
  {t:'Patch up the old one',e:{culture:1,tour:1,cab:{def:-3}},i:['iron',-0.15,3],r:'The old flagship is patched, painted and relaunched. It still lists slightly to port, out of habit.'}]},
{id:'def-medals',pf:'def',q:'The army has awarded so many medals that a colonel was knocked flat by a gust of wind at a ceremony. {DEF} wants a new medal for those who survived the gust. The foundry is short of iron.',o:[
  {t:'Strike the new medal',e:{happy:1,mil:1,cab:{def:4}},m:{iron:-0.3},r:'The Order of the Gust is struck and pinned. The colonel now wears lead weights in his boots.'},
  {t:'Melt down the surplus',e:{happy:-1,cab:{def:-4},md:1},m:{iron:0.7},r:'Officers are limited to one chest of medals each. The rest become tent pegs, which also clink.'}]},
{id:'for-tapir',pf:'for',q:'{FOR} reports that a neighbouring republic wishes to lend {N} its only woolly tapir as a token of friendship. The tapir eats a cartload of fodder a day and needs a heated wooden pen.',o:[
  {t:'Accept the tapir',e:{tour:2,happy:1,cab:{for:4}},m:{food:-0.6,timber:-0.4},r:'The tapir arrives to a brass band and promptly falls asleep. Queues at the zoo stretch round the block.'},
  {t:'Ask for a trade deal instead',e:{happy:-1,cab:{for:-3}},i:['goods',0.15,3],r:'The republic grants a modest trade concession, and sends a photograph of the tapir looking hurt.'}]},
{id:'for-embargo',pf:'for',q:'Our neighbours want {N} to join their embargo on the Duchy of Pellow, after a quarrel over who owns a lighthouse. {FOR} is keen, but Pellow sells us most of our lamp oil.',o:[
  {t:'Join the embargo',e:{safety:1,cab:{for:4},md:1},i:['oil',-0.2,3],r:'The embargo begins with a stern letter. Pellow switches off the lighthouse out of spite, and lamps across {N} burn low.'},
  {t:'Stay neutral',e:{safety:-1,cab:{for:-3}},m:{oil:0.3},r:'Pellow sends a grateful barrel of oil. The neighbours quietly drop us from the lighthouse conference.'}]},
{id:'for-cheese',pf:'for',q:'A visiting king has given the {L} a wheel of cheese the size of a cartwheel. {FOR} warns that protocol demands a gift of equal splendour in return, and that the king is known to check.',o:[
  {t:'Send a lavish gift back',e:{culture:1,cab:{for:4},md:1},m:{goods:-0.8},r:'A crate of the finest {D} crafts sails off with a bow on top. The king replies with a thank-you letter in verse.'},
  {t:'Serve it at a state banquet',e:{happy:2,tour:-1,cab:{for:-4}},m:{food:0.5},r:'The cheese feeds a banquet of six hundred. {FOR} eats in silence, drafting an apology to the king.'},
  {t:'Reply with a polite poem',e:{culture:1,tour:-1,cab:{for:-2}},r:'The {L} writes four stanzas on the subject of cheese. The king has them read aloud at court, without expression.'}]},
{id:'for-trade-fair',pf:'for',q:'{FOR} wants {N} to take a stand at the Grand Exposition of Useful Things abroad. The stand would take a good deal of timber to build, and our best samples, but could bring in orders.',o:[
  {t:'Build a splendid stand',e:{tour:1,cab:{for:4}},m:{timber:-0.6},i:['goods',0.2,3],r:'Our stand wins a ribbon for Most Sturdy Pavilion. Orders arrive for ladles, hatstands and, puzzlingly, the stand itself.'},
  {t:'Keep the samples at home',e:{wealth:1,cab:{for:-3}},r:'The samples sell nicely at home. A rival nation wins the gold medal for a self-buttering spoon.'}]},
{id:'for-recipe',pf:'for',q:'The ambassador of Varrow has been caught in a {CAP} kitchen copying the secret recipe for {DISH}. Varrow buys many of our goods, and {FOR} suggests swapping it for Varrow’s famously thrifty pudding.',o:[
  {t:'Expel the ambassador',e:{safety:1,happy:1,cab:{for:-3},md:1},i:['goods',-0.2,3],r:'The ambassador leaves with flour on his cuffs. Varrow cancels several orders and opens a rival {DISH} stall.'},
  {t:'Swap recipes',e:{happy:-1,culture:1,cab:{for:4}},i:['food',0.15,3],r:'Recipes are exchanged at a solemn ceremony. Varrow’s pudding, made of almost nothing, stretches our larders. Grandmothers are livid.'}]},
{id:'for-twin-town',pf:'for',q:'A little town across the sea, famous for its bells, asks to be twinned with {CAP}. {FOR} says twinning means exchange visits and a crate of gifts each spring. Its rival, an oil port, has offered itself instead.',o:[
  {t:'Twin with the bell town',e:{culture:1,tour:1,cab:{for:4}},m:{goods:-0.5},r:'A signpost goes up pointing vaguely seaward. The first delegation brings a bell, which nobody can lift.'},
  {t:'Twin with the oil port',e:{culture:-1,cab:{for:-2}},i:['oil',0.1,2],r:'{CAP} twins with the oil port, which sends tankers instead of choirs. Across the sea, the bell town rings a long, mournful peal.'}]},
{id:'for-circus',pf:'for',q:'A whole travelling circus has fled the collapse of a neighbouring kingdom and asks {N} for asylum. {FOR} notes it brings two elephants, forty clowns and a vast appetite, but could also be sent on tour abroad, for a share of the gate.',o:[
  {t:'Grant them asylum',e:{civil:1,culture:2,cab:{for:3}},i:['food',-0.15,3],r:'The big top goes up in {CAP}’s main square. Larders empty fast, and the elephants are made honorary citizens.'},
  {t:'Book them a foreign tour',e:{culture:-1,cab:{for:-3}},m:{goods:0.4},r:'The circus sets off on a grand tour abroad, and {N} takes a share of the gate. The clowns write home rarely, but fondly.'}]},
{id:'for-pipeline',pf:'for',q:'The Margravate of Ost wants to run an oil pipeline across {N}, paying its way in oil. {FOR} is all for it, though the route crosses a nature reserve and a much-loved picnic site. A detour would cost us iron.',o:[
  {t:'Approve the pipeline',e:{env:-2,happy:-1,cab:{for:4}},i:['oil',0.25,3],r:'The pipeline goes in, humming faintly. Picnickers now eat to a low drone and the smell of money.'},
  {t:'Reroute it round the reserve',e:{cab:{for:2}},m:{iron:-0.6},i:['oil',0.15,3],r:'The pipeline takes a long and costly detour round the reserve. Ost grumbles, but the oil still flows.'},
  {t:'Refuse it outright',e:{env:1,happy:1,cab:{for:-4}},r:'The reserve stays wild and the picnic site unspoiled. Ost lays its pipeline under the sea instead, sulking.'}]},
{id:'for-novel',pf:'for',q:'Our ambassador to the Northern Isles has written a very thinly disguised novel about life in the {D} embassy. {FOR} says it is scandalous, extremely funny and already at the printers.',o:[
  {t:'Buy up every copy',e:{tour:1,cab:{for:5}},m:{goods:-0.6},r:'The Foreign Office buys every copy and locks them in a cellar. Smuggled ones now change hands for a fortune.'},
  {t:'Let it be published',e:{pol:1,culture:1,tour:-1,cab:{for:-4}},r:'The novel is a sensation. Hostesses abroad read it aloud at dinner and eye our diplomats with new interest.'}]},
{id:'for-sandbank',pf:'for',q:'A sandbank has risen from the sea between {N} and the Kingdom of Brell, complete with seals and an old iron shipwreck. {FOR} says Brell has already sent a man with a flag in a rowing boat.',o:[
  {t:'Plant our flag first',e:{mil:1,happy:1,safety:-1,cab:{for:-3}},m:{iron:0.4},r:'Our man wins by a short oar. The wreck is salvaged for scrap, and Brell recalls its ambassador for a lie-down.'},
  {t:'Share it with Brell',e:{safety:1,happy:-1,cab:{for:4},md:1},r:'A joint commission of two men and a seal is set up. At low tide, both nations may walk on the sandbank, in turns.'},
  {t:'Make it a seal sanctuary',e:{env:2,tour:1,cab:{for:-1}},m:{timber:-0.4},r:'Wardens move into a hut on stilts. Tourists come by boat to watch the seals be unimpressed by them.'}]},
{id:'for-grain-aid',pf:'for',q:'Blight has ruined the harvest in the neighbouring Principality of Sallow. {FOR} asks to send grain from our stores. Sallow cannot pay, but promises faithfully to remember.',o:[
  {t:'Send the grain',e:{safety:1,cab:{for:4},md:1},m:{food:-0.9},r:'Grain barges sail for Sallow, decked in bunting. Sallow names a street after the {L}, then a second, smaller one.'},
  {t:'Keep our stores full',e:{happy:1,tour:-1,cab:{for:-4}},r:'The granaries stay full and bread stays cheap. Sallow’s newspapers draw the {L} as a hamster.'}]},
{id:'for-embassy',pf:'for',q:'Our embassy in the far-off city of Ambrel is falling down; last week a balcony landed beside a visiting duke. {FOR} wants it restored in style. A local baker offers to buy it and rent us two rooms upstairs.',o:[
  {t:'Restore the embassy',e:{tour:1,cab:{for:5}},m:{timber:-0.5,iron:-0.5},r:'The embassy reopens with a new balcony, tested first with a sandbag. The duke is invited back, and declines.'},
  {t:'Sell it to the baker',e:{tour:-1,cab:{for:-4}},m:{goods:0.7},r:'Our diplomats now work above a bakery. Visiting dignitaries leave smelling of fresh bread, and faintly impressed.'}]},
{id:'for-chess',pf:'for',q:'A grandmaster from the Empire of Thole will play {N}’s chess champion live on the wireless. {FOR} whispers that the Emperor sulks, and buys less from us, when Thole loses, and is lavishly generous when it wins.',o:[
  {t:'Play to win',e:{happy:2,edu:1,cab:{for:-4}},i:['goods',-0.2,3],r:'Our champion wins in nineteen moves and the nation dances. The Emperor overturns the board and several import quotas.'},
  {t:'Ask her to lose gracefully',e:{happy:-1,corrupt:1,cab:{for:4}},m:{iron:0.5},r:'Our champion blunders her queen with real artistry. The delighted Emperor sends a gift of ore. She is not speaking to anyone.'}]},
{id:'for-atlas',pf:'for',q:'The new edition of the world’s best-selling atlas shows {N} as a large lake. {FOR} says the publisher will reprint if we supply the paper, or we could simply lean into it.',o:[
  {t:'Supply paper for a reprint',e:{tour:1,cab:{for:4}},m:{timber:-0.5},r:'The reprint shows {N} as dry land, with {CAP} in a font slightly larger than strictly accurate.'},
  {t:'Lean into the lake',e:{culture:1,weird:2,cab:{for:-3}},i:['goods',0.1,2],r:'The {L} declares {N} “the driest lake in the world”. Souvenir postcards sell briskly. Visiting anglers are disappointed.'}]},
{id:'int-harvest',pf:'int',q:'{INT} reports that farmers want an extra day’s holiday for the Harvest Festival, to judge marrows and dance round a sheaf. The fields would stand idle for a day at the busiest time of year.',o:[
  {t:'Grant the holiday',e:{happy:2,culture:1,cab:{int:3}},i:['food',-0.2,2],r:'The marrows are judged with great solemnity; the winner is taller than the judge. Harvesting resumes, rather slowly.'},
  {t:'Keep the fields busy',e:{happy:-1,cab:{int:-3}},m:{food:0.5},r:'The harvest comes in early. Farmers dance round the sheaf in their lunch break, resentfully.'}]},
{id:'int-forest',pf:'int',q:'{INT} says the ancient Mardle Wood could be felled for timber this winter. It also shelters deer, hikers and a hermit, who has already filed a strongly worded objection on birch bark.',o:[
  {t:'Fell the whole wood',e:{env:-2,happy:-1,cab:{int:4}},m:{timber:1.2},r:'The wood comes down in a week of thunderous crashes. The hermit moves into a bus shelter, still objecting.'},
  {t:'Thin it carefully',e:{env:-1,cab:{int:2}},m:{timber:0.5},r:'Foresters take out only the oldest trunks, with care and apologies. The deer complain, but stay.'},
  {t:'Make it a national park',e:{env:2,tour:1,cab:{int:-3}},r:'The Mardle Wood becomes a national park, hermit included. He charges hikers a small fee to be glared at.'}]},
{id:'int-allotments',pf:'int',q:'Residents of a {CAP} suburb want the old bus depot turned into allotments. {INT} says sheds and fences would take timber, though the plots could grow a great deal of cabbage. A firm has offered to buy the site.',o:[
  {t:'Dig the allotments',e:{health:1,cab:{int:3}},m:{timber:-0.5},i:['food',0.15,4],r:'Sheds sprout before the cabbages do. Within weeks, rival growers are measuring each other’s leeks.'},
  {t:'Sell the depot',e:{happy:-1,cab:{int:-3}},m:{goods:0.6},r:'The depot goes to a firm that makes clothes pegs. Residents grow tomatoes on their windowsills, in protest.'}]},
{id:'int-owls',pf:'int',q:'Townsfolk in Little Hootley say the owls keep them awake all night. {INT} proposes a curfew for owls, enforced by wardens with lanterns, who would expect hot suppers.',o:[
  {t:'Impose the owl curfew',e:{happy:1,env:-1,weird:2,cab:{int:4}},m:{food:-0.4},r:'Wardens patrol with lanterns, shushing trees. The owls ignore them entirely, but residents say they feel heard.'},
  {t:'Let the owls hunt mice',e:{env:1,happy:-1,cab:{int:-3}},i:['food',0.1,3],r:'The owls stay and Little Hootley stays awake. The granary mice, however, are having a dreadful month.'}]},
{id:'int-rename',pf:'int',q:'The village of Mudwallow wants to rename itself Merrymeadow-on-Sea, although it is forty miles inland. {INT} is charmed, though the new signposts alone would take a fair amount of timber.',o:[
  {t:'Approve Merrymeadow-on-Sea',e:{tour:2,weird:1,cab:{int:3}},m:{timber:-0.4},r:'New signs promise a beach. Tourists arrive with buckets and spades and are directed, with great confidence, to a pond.'},
  {t:'Keep the old name',e:{culture:1,tour:-1,cab:{int:-3}},r:'Mudwallow remains Mudwallow. The local history society holds a small, damp celebration.'}]},
{id:'int-firewood',pf:'int',q:'A cold snap has frozen the northern valleys solid. {INT} wants to send carts of firewood from the state timber yards, so that nobody has to burn their furniture. Again.',o:[
  {t:'Send the firewood',e:{health:1,cab:{int:4},md:1},m:{timber:-0.9},r:'Carts of logs trundle north through the snow. Grateful villagers carry their chairs back into the dining room.'},
  {t:'Keep it for the builders',e:{health:-1,wealth:1,cab:{int:-3}},r:'The timber goes to the building trade as planned. The north wraps up in everything it owns, including the curtains.'}]},
{id:'int-timber-yard',pf:'int',q:'A family of wild {As} has moved into the state timber yard at Fellbridge and refuses to leave. {INT} wants them coaxed out with food and taken to a reserve; the foreman suggests simply working round them.',o:[
  {t:'Move them to a reserve',e:{env:1,cab:{int:4}},m:{food:-0.5},r:'The {As} follow a trail of treats into a cart and are driven to a reserve with a view. The foreman sheds a single tear.'},
  {t:'Work round them',e:{happy:1,tour:1,cab:{int:-3}},i:['timber',-0.2,3],r:'Sawing stops whenever the {As} nap, which is often. Visitors come to watch them do it. The yard dawdles.'}]},
{id:'int-watch',pf:'int',q:'The Neighbourhood Watch of Upper Brindle has grown very keen indeed, reporting people for whistling and wearing suspicious hats. {INT} wants to give it armbands, torches and a grant.',o:[
  {t:'Fund the Watch',e:{crime:-2,civil:-2,cab:{int:4}},m:{goods:-0.4},r:'Armbands and torches are issued. Burglaries fall, as does whistling, and hats are now worn with caution.'},
  {t:'Disband it with thanks',e:{civil:1,crime:1,cab:{int:-3},md:1},r:'The Watch hands in its notebooks, all eleven thousand pages. One member still watches, but only birds.'}]},
{id:'int-wolves',pf:'int',q:'Conservationists want to bring wolves back to the high moors, where none have been seen for a century. {INT} warns that sheep farmers have views, and that wolves eat whatever is nearest.',o:[
  {t:'Release the wolves',e:{env:2,tour:1,cab:{int:-3}},i:['food',-0.15,3],r:'The wolves pad onto the moor and howl at a farmhouse, on principle. Hikers are thrilled. Shepherds sleep in shifts.'},
  {t:'Leave the moors to sheep',e:{env:-1,cab:{int:3}},m:{food:0.3},r:'The sheep keep the moors to themselves. A grateful farmers’ union sends the {L} a hamper and some very warm socks.'}]},
{id:'int-grain-store',pf:'int',q:'Weevils have moved into the Strategic Grain Reserve and appear to have formed a parliament. {INT} wants the store cleared and filled with fresh grain. The farms would gladly take the old stuff as pig feed.',o:[
  {t:'Restock the reserve',e:{safety:2,cab:{int:4}},m:{food:-0.8},r:'Fresh grain goes in behind new doors, and a retired sergeant is appointed Keeper of the Reserve with full honours.'},
  {t:'Feed it to the pigs',e:{safety:-1,cab:{int:-3}},i:['food',0.15,3],r:'The grain goes to the pig farms, weevils and all. The pigs grow remarkably plump. The reserve stands empty.'}]},
{id:'int-cat-mayor',pf:'int',q:'The town of Dimbleford has elected a ginger cat as mayor by a landslide. {INT} calls it plainly irregular, though turnout was the highest on record. The cat’s only demand is a fish allowance.',o:[
  {t:'Recognise the cat',e:{pol:1,happy:1,weird:2,cab:{int:-3}},m:{food:-0.3},r:'The cat is sworn in on a cushion and granted its fish. Its first act is to sit on the budget.'},
  {t:'Annul the election',e:{pol:-2,cab:{int:4},md:1},r:'The result is annulled and a human mayor installed. The cat attends every council meeting anyway, glaring.'},
  {t:'Make the cat honorary mayor',e:{tour:1,cab:{int:1}},m:{iron:-0.3},r:'The cat gets an iron chain of office and a basket in the town hall. Visitors queue to be ignored by it.'}]},
{id:'int-lost-property',pf:'int',q:'The National Lost Property Office is full to the ceiling: umbrellas, false teeth, a canoe and a wedding cake. {INT} wants a grand auction, but by law owners have a year to claim, and waiting means more shelves.',o:[
  {t:'Hold the auction',e:{civil:-1,cab:{int:4}},m:{goods:0.6},r:'The auction is a roaring success, and the canoe fetches a fortune. Three people buy back their own umbrellas.'},
  {t:'Wait out the year',e:{civil:1,cab:{int:-3}},m:{timber:-0.3},r:'Extra shelving goes up. The wedding cake is moved to a cool room, where a hopeful groom visits it weekly.'}]},
{id:'int-prison-farm',pf:'int',q:'The prison farm at Hollow Gate grows the finest potatoes in {N}. {INT} wants iron for new ploughs and a second field there. The inmates, meanwhile, simply ask to enter their potatoes in the national show.',o:[
  {t:'Expand the prison farm',e:{crime:-1,civil:-1,cab:{int:4}},m:{iron:-0.5},i:['food',0.2,3],r:'New ploughs turn a second field at Hollow Gate and the potato crop swells. The inmates request a pay rise, in potatoes.'},
  {t:'Let them enter the show',e:{civil:1,happy:1,cab:{int:-3}},r:'The Hollow Gate potato takes first prize under close supervision. The inmates are photographed beaming behind it.'}]},
{id:'int-flood',pf:'int',q:'The River Wend is rising fast after a week of rain. {INT} favours opening the sluices and letting the water spread over farmland. The market town of Wendmouth would rather be sandbagged behind timber barriers.',o:[
  {t:'Sandbag the town',e:{safety:2,happy:1,cab:{int:-2},md:1},m:{timber:-0.9},r:'Volunteers stack sandbags all night. The river peers over the barrier, thinks better of it, and goes round.'},
  {t:'Open the sluices',e:{safety:1,happy:-1,cab:{int:4}},i:['food',-0.25,3],r:'The sluices open and the meadows become a lake. Farmers row out to milk their cows.'}]},
{id:'int-bees',pf:'int',q:'The Beekeepers’ Guild has gone on strike and draped every hive in black crepe. {INT} says the orchards will suffer unless the Guild gets new veils and a National Bee Charter.',o:[
  {t:'Meet their demands',e:{happy:1,cab:{int:3}},m:{goods:-0.6},r:'New veils are issued and the Charter signed with a quill. The bees go back to work, humming something defiant.'},
  {t:'Wait them out',e:{cab:{int:-2},md:1},i:['food',-0.2,3],r:'The {L} refuses to negotiate with bees. The orchards blossom but bear little fruit, and the Guild knits a banner.'},
  {t:'Train volunteer keepers',e:{edu:1,health:-1,cab:{int:1}},r:'Two hundred volunteers learn beekeeping in an afternoon. The orchards are saved; the clinics see a great many stings.'}]},
{id:'wrk-tunnel',pf:'wrk',q:'{WRK} reports that the new tunnel under the hills was dug from both ends, and the halves missed each other by four metres. A bend would join them, for a price in girders and pit props. Mushroom growers have also asked.',o:[
  {t:'Dig a joining bend',e:{wealth:1,safety:1,cab:{wrk:4}},m:{iron:-0.5,timber:-0.4},r:'A short, apologetic bend now joins the two halves. Drivers report a brief feeling of being forgiven.'},
  {t:'Let the mushroom growers in',e:{weird:1,happy:-1,cab:{wrk:-3}},i:['food',0.15,3],r:'Mushroom growers move into both halves at once. The hills remain uncrossed, but the soup has never been better.'}]},
{id:'wrk-scaffold',pf:'wrk',q:'The scaffolding round the Parliament building has been up so long that a society now campaigns to preserve it. {WRK} would like the iron back for real work, and has a crew standing by.',o:[
  {t:'Take it down',e:{culture:-1,happy:-1,cab:{wrk:4}},m:{iron:0.8},r:'The scaffolding comes down to boos from its preservation society. Parliament looks naked and slightly embarrassed.'},
  {t:'List it as a monument',e:{culture:1,tour:1,cab:{wrk:-4}},i:['iron',-0.15,3],r:'The scaffolding receives a blue plaque and a guidebook. Builders elsewhere make do with string.'}]},
{id:'wrk-branch-line',pf:'wrk',q:'The branch line to Lower Wending carries one passenger a day: a retired music teacher who tips the driver. {WRK} could close it and lift the rails for other work, or keep the old engine burning oil for her.',o:[
  {t:'Close it and lift the rails',e:{happy:-1,equal:-1,cab:{wrk:3}},m:{iron:0.9},r:'The rails are lifted and stacked. The music teacher now walks, and has composed a short, bitter symphony about it.'},
  {t:'Keep the line running',e:{happy:1,tour:1,cab:{wrk:-2},md:1},i:['oil',-0.1,3],r:'The train runs on, punctual and nearly empty. Railway enthusiasts begin making pilgrimages to sit beside her.'}]},
{id:'wrk-fountain',pf:'wrk',q:'A burst water main in {CAP} has made a fountain three storeys high, and families are picnicking round it. {WRK} can send a crew to mend it. The farms downstream would like their water back.',o:[
  {t:'Mend the main',e:{health:1,happy:-1,cab:{wrk:3}},m:{iron:-0.5},r:'The fountain sinks with a sad gurgle. A child asks where the water went, and nobody can face her.'},
  {t:'Make it an official fountain',e:{tour:1,happy:1,cab:{wrk:-3}},i:['food',-0.15,3],r:'The burst main gets a stone basin and a coin slot. Farmers downstream glare at their dry ditches.'}]},
{id:'wrk-sandbags',pf:'wrk',q:'The river is rising. {WRK} asks whether to wall off the town with sandbags and timber shoring, or open the sluices and let the water meadows flood, as they did in grandfather’s day.',o:[
  {t:'Build the flood wall',e:{safety:2,env:-1,cab:{wrk:4}},m:{timber:-0.6,iron:-0.3},r:'Volunteers fill sandbags through the night, singing. The town stays dry, and the river sulks off downstream.'},
  {t:'Let the meadows flood',e:{env:2,safety:-1,cab:{wrk:-2},md:1},i:['food',-0.15,3],r:'The meadows vanish under a silver sheet. Herons arrive, and the hay harvest is postponed until further notice.'}]},
{id:'wrk-storks',pf:'wrk',q:'The tallest crane in {CAP} has stood idle so long that storks have nested in its cab. {WRK} wants it back at work on the new sawmill. A second crane could be hired, at a price in iron.',o:[
  {t:'Evict the storks',e:{env:-1,happy:-1,cab:{wrk:4}},i:['timber',0.2,3],r:'The storks are rehomed to a church spire with a formal letter of apology. The sawmill rises, and so does the timber.'},
  {t:'Leave them in peace',e:{env:1,tour:1,cab:{wrk:-3}},r:'The storks stay, and birdwatchers arrive with flasks and folding stools. The sawmill waits patiently in pieces.'},
  {t:'Hire a second crane',e:{env:1,wealth:1,cab:{wrk:1}},m:{iron:-0.7},r:'A second crane arrives to work beside the first. The storks watch it with the cool contempt of old residents.'}]},
{id:'wrk-cobbles',pf:'wrk',q:'Crews lifted the cobbles on Market Street to lay a pipe and cannot remember the order. Historians say they spelt an ancient proverb. Relaying them by hand would tie up the timber crews; {WRK} would rather pour asphalt.',o:[
  {t:'Pour asphalt',e:{safety:1,culture:-1,cab:{wrk:4}},m:{oil:-0.3},r:'Market Street is now smooth, black and silent. Cyclists rejoice; historians hold a vigil with candles and a dictionary.'},
  {t:'Relay them by hand',e:{culture:1,tour:1,cab:{wrk:-3},md:1},i:['timber',-0.15,3],r:'The cobbles go back in an order historians approve. The proverb now reads, roughly, “Do not lose the cobbles.”'}]},
{id:'wrk-girders',pf:'wrk',q:'{WRK}’s yard holds a mountain of steel girders ordered for a project nobody can now name. The foundries would melt them down gladly, but {WRK} feels they want to become something.',o:[
  {t:'Melt them down',e:{wealth:1,cab:{wrk:-4}},m:{iron:1},r:'The girders go to the foundry and come back as useful iron. {WRK} keeps one bolt in a drawer, for sentiment.'},
  {t:'Build a mystery tower',e:{tour:2,weird:1,safety:-1,cab:{wrk:5}},m:{timber:-0.4},r:'A tall steel tower rises with no stated purpose. Visitors climb it, look around, and come down thoughtful.'}]},
{id:'wrk-grit',pf:'wrk',q:'The grit store is empty before the first frost. {WRK} proposes gritting the roads with stale {DISH} from the army stores. Proper de-icer would cost oil; closing the roads till the thaw would cost trade.',o:[
  {t:'Use the stale rations',e:{safety:1,weird:1,cab:{wrk:3}},m:{food:-0.4},r:'The roads are gritted with {DISH}. Ice retreats, gulls advance, and the motorway smells faintly of Sunday lunch.'},
  {t:'Buy proper de-icer',e:{safety:2,env:-1,cab:{wrk:-2}},m:{oil:-0.3},r:'Proper de-icer arrives in drums. The roads are safe, the verges die, and {WRK} mutters about a missed opportunity.'},
  {t:'Close the roads till thaw',e:{env:1,safety:1,cab:{wrk:-2}},i:['goods',-0.2,2],r:'The roads close and the nation stays home. Sledging becomes the main transport, and the post arrives by toboggan.'}]},
{id:'wrk-runway',pf:'wrk',q:'The airport wants a second runway across the marsh where wild {As} gather each spring. {WRK} has the iron, the plans and a hard hat ready, and asks only for a yes.',o:[
  {t:'Build the runway',e:{tour:2,wealth:1,env:-2,cab:{wrk:5}},m:{iron:-0.8,oil:-0.2},r:'The second runway opens with a fly-past. The {As} relocate to the car park, where they are treated as minor celebrities.'},
  {t:'Protect the marsh',e:{env:2,tour:-1,cab:{wrk:-4},md:1},r:'The marsh is declared a reserve. The {As} hold what looks very much like a small celebration.'}]},
{id:'wrk-footbridge',pf:'wrk',q:'The new footbridge over the river sways in time with joggers, and on Sunday mornings it bounces. {WRK} can stiffen it with oak beams, or the town could sell tickets and enjoy it.',o:[
  {t:'Brace it with oak beams',e:{safety:2,happy:-1,cab:{wrk:3}},m:{timber:-0.6},r:'Oak braces go in and the bridge stops dancing. Joggers now cross it in grim, steady silence.'},
  {t:'Sell tickets to bounce on it',e:{tour:2,safety:-1,cab:{wrk:-3}},i:['goods',0.15,3],r:'The Bouncing Bridge opens to the public. Queues form on both banks, and a man is fined for skipping.'}]},
{id:'wrk-lighthouse',pf:'wrk',q:'The keeper of the Saltcombe Head lighthouse has retired after forty years and taken the only key with him. {WRK} can automate the lamp with new ironwork, or a hotel would gladly pay to turn it into a suite.',o:[
  {t:'Automate the lamp',e:{safety:2,culture:-1,cab:{wrk:4}},m:{iron:-0.6},r:'The new automatic lamp blinks faithfully over the sea. The old keeper visits weekly to tell it it’s doing it wrong.'},
  {t:'Let the hotel have it',e:{tour:2,safety:-2,cab:{wrk:-3}},m:{goods:0.6},r:'The lighthouse becomes a honeymoon suite with a sea view. The lamp now goes off at bedtime, by guest request.'}]},
{id:'wrk-tarmac',pf:'wrk',q:'{WRK} has over-ordered tarmac: enough to resurface every country lane in {N}, or to build one enormous car park in {CAP}. The supplier will also take it back, minus a fee.',o:[
  {t:'Resurface the lanes',e:{equal:1,happy:1,env:-1,cab:{wrk:4}},i:['oil',-0.1,2],r:'Every lane in the country is as smooth as a billiard table. Tractors now travel at alarming speeds.'},
  {t:'Build the car park',e:{wealth:1,env:-2,cab:{wrk:-1}},i:['goods',0.15,3],r:'The car park opens, vast and grey. Shoppers flock in, and one family loses its car for a fortnight and calls it a holiday.'},
  {t:'Send it back',e:{env:1,cab:{wrk:-4}},m:{oil:0.3},r:'The tarmac leaves on the lorries it came in. The supplier refunds most of it, and adds a calendar.'}]},
{id:'wrk-front-doors',pf:'wrk',q:'Owing to a plan read upside down, every front door on the new {CAP} housing estate is on the first floor. Wooden staircases would fix it. {WRK} would rather market the estate as exclusive.',o:[
  {t:'Build the staircases',e:{safety:1,equal:1,cab:{wrk:-3},md:1},m:{timber:-0.8},r:'Wooden staircases go up on every house. Residents can finally get in, and several are pleasantly surprised by the décor.'},
  {t:'Market it as exclusive',e:{wealth:1,equal:-1,safety:-1,cab:{wrk:3}},m:{goods:0.4},r:'The estate is relaunched as “elevated living”, rope ladders included. The waiting list is already long.'}]},
{id:'hea-handwriting',pf:'hea',q:'Pharmacists can no longer read doctors’ handwriting and have begun dispensing whatever seems likeliest. {HEA} proposes a typewriter for every surgery, or evening handwriting classes for the doctors.',o:[
  {t:'Buy the typewriters',e:{health:2,sci:1,cab:{hea:4}},m:{goods:-0.5,iron:-0.3},r:'Typewriters clatter in every surgery. Prescriptions are now legible, and rather more formal than anyone would like.'},
  {t:'Send doctors to night class',e:{health:1,edu:1,happy:-1,cab:{hea:-2}},r:'The doctors learn joined-up writing in a church hall. They sulk, but their capital Gs are now the envy of the nation.'}]},
{id:'hea-accelerator',pf:'hea',q:'The national university wants to build a particle accelerator in a disused cowshed outside {CAP}. {HEA} is thrilled. The cows, who are still using the shed, are not, and neither is the dairy.',o:[
  {t:'Fund the accelerator',e:{sci:2,edu:1,cab:{hea:5}},m:{iron:-0.5},i:['food',-0.15,3],r:'The accelerator hums into life among the hay bales. Its first discovery is a particle that smells faintly of cow.'},
  {t:'Leave the cows in peace',e:{sci:-1,happy:1,cab:{hea:-4}},i:['food',0.1,3],r:'The cows keep their shed and celebrate with record milk. The physicists draw diagrams in the mud, wistfully.'}]},
{id:'hea-hospital-food',pf:'hea',q:'Patients at {CAP} General are refusing to go home because the hospital food has become too good, and beds are scarce. {HEA} could order the menu made worse, open a public canteen, or sell the recipes.',o:[
  {t:'Make the food worse',e:{health:1,happy:-1,cab:{hea:-3}},m:{food:0.5},r:'The chef is ordered to boil everything twice. The beds empty within a day, and the patients leave scathing reviews.'},
  {t:'Open a public canteen',e:{happy:2,cab:{hea:3}},i:['food',-0.2,3],r:'The hospital canteen opens to the public. The queue reaches the car park, and the doctors eat standing up, but well.'},
  {t:'Sell the recipe book',e:{wealth:1,health:-1},m:{goods:0.5},r:'The recipes sell better than the national epic. The patients still refuse to leave, but now ask for seconds.'}]},
{id:'hea-hiccups',pf:'hea',q:'An outbreak of hiccups has swept {CAP}, and the evening news is unwatchable. {HEA} proposes free spoonfuls of sugar at every chemist, or roping off the worst streets until it passes.',o:[
  {t:'Hand out sugar',e:{health:1,happy:1,cab:{hea:3}},m:{food:-0.5},r:'Chemists hand out sugar by the spoonful. The hiccups stop, and a mild national sugar rush follows.'},
  {t:'Rope off the worst streets',e:{health:2,civil:-1,cab:{hea:-1}},i:['goods',-0.2,3],r:'Hiccuping streets are roped off with bunting. Residents pass the time in synchronised hiccuping, which some call art.'},
  {t:'Decree a national breath-hold',e:{health:1,weird:2,happy:-1,md:1},r:'At noon the whole nation holds its breath on the {L}’s signal. The hiccups stop, and so, briefly, does traffic.'}]},
{id:'hea-tuition',pf:'hea',q:'The university asks to charge tuition fees, citing a leaking roof and a professor who now lives in the library. {HEA} warns that fees would keep poorer students away, and the state would otherwise have to pay.',o:[
  {t:'Allow the fees',e:{wealth:1,equal:-2,cab:{hea:-3}},m:{goods:0.7},r:'Fees arrive and the roof is mended. The professor moves out of the library, grumbling about the rent.'},
  {t:'Keep it free',e:{edu:1,equal:1,cab:{hea:4}},i:['goods',-0.15,3],r:'The university stays free and the state mends the roof. The professor stays in the library, now with a kettle.'},
  {t:'Charge only foreign students',e:{wealth:1,tour:-1,civil:-1},m:{goods:0.4},r:'Fees apply only to students from abroad. Applications fall, and several locals discover distant foreign cousins.'}]},
{id:'hea-spelling-bee',pf:'hea',q:'The national spelling bee final has run for three days because neither finalist will misspell anything. {HEA} could crown joint champions, each with a year’s supply of {DISH}, or produce the hardest word in the {D} language.',o:[
  {t:'Crown joint champions',e:{edu:1,happy:1,cab:{hea:-2},md:1},m:{food:-0.4},r:'Both finalists are crowned and share the trophy on alternate weeks. They have already begun spelling at each other.'},
  {t:'Produce the hardest word',e:{edu:1,happy:-1,cab:{hea:4}},r:'{HEA} produces a word with eleven consonants in a row. Both finalists sit down quietly, and the trophy goes back in its box.'}]},
{id:'hea-bedtime',pf:'hea',q:'{HEA} wants a national campaign urging everyone to be in bed by ten. Doctors approve. Shopkeepers, publicans and the owls of {N} do not, and late-night trade would fall off for a while.',o:[
  {t:'Launch the campaign',e:{health:2,happy:-1,cab:{hea:4}},i:['goods',-0.15,3],r:'Posters of the {L} in pyjamas go up everywhere. The nation sleeps soundly, and the late bars play to empty rooms.'},
  {t:'Let the night owls be',e:{happy:1,health:-1,cab:{hea:-3},md:1},i:['goods',0.1,2],r:'The campaign is shelved. Late trade booms, and {HEA} is seen leaving a bar at two, purely for research.'}]},
{id:'hea-ambulance',pf:'hea',q:'The ambulances are so old that one was overtaken by a jogger on the way to a call. {HEA} wants a new fleet, which would cost goods and fuel, or could borrow the fishmongers’ refrigerated vans for now.',o:[
  {t:'Buy new ambulances',e:{health:2,safety:1,cab:{hea:4}},m:{goods:-0.6,oil:-0.2},r:'Gleaming new ambulances roll out, sirens singing. The jogger is invited to the launch and loses the race this time.'},
  {t:'Borrow the fish vans',e:{health:1,weird:1,happy:-1,cab:{hea:-2}},i:['food',-0.15,3],r:'Fish vans now answer emergency calls. Patients arrive promptly and chilled, smelling faintly of the seaside.'}]},
{id:'hea-sweet-tax',pf:'hea',q:'Dentists say the nation’s teeth are in a sorry state, and {HEA} wants a tax on sweets. The confectioners threaten to march on {CAP} carrying a giant toffee. Free toothbrushes would be gentler, and dearer.',o:[
  {t:'Tax the sweets',e:{health:2,happy:-2,cab:{hea:4}},m:{goods:0.5},r:'The sweet tax passes. The giant toffee is paraded through {CAP}, slowly melts, and is eventually towed away.'},
  {t:'Hand out toothbrushes',e:{health:1,happy:1,cab:{hea:-2},md:1},m:{goods:-0.5},r:'Every household gets a toothbrush in the national colours. Teeth improve, and the confectioners stand down their toffee.'}]},
{id:'hea-poultice',pf:'hea',q:'A village healer claims her poultice of warm {DISH} cures everything from gout to heartbreak, and thousands want it on the health service. {HEA} has doubts, and would rather pay for a proper study.',o:[
  {t:'Prescribe the poultice',e:{happy:2,health:-1,weird:1,cab:{hea:-2}},m:{food:-0.5},r:'Warm {DISH} poultices are now on prescription. Gout is unchanged; morale, and lunch, are much improved.'},
  {t:'Fund a proper study',e:{sci:1,health:1,happy:-1,cab:{hea:3}},i:['goods',-0.1,3],r:'A rigorous study begins. The healer joins the research team and brings a very large pot.'}]},
{id:'hea-maths-teachers',pf:'hea',q:'{N} now has more {As} than maths teachers. {HEA} proposes a signing bonus to lure teachers from abroad, or letting the older pupils teach the younger ones for a term, which would save a little.',o:[
  {t:'Pay a signing bonus',e:{edu:2,cab:{hea:4}},m:{goods:-0.8},r:'Maths teachers arrive with suitcases and calculators. The {As} still outnumber them, but are at least being counted properly.'},
  {t:'Let the pupils teach',e:{edu:-1,weird:1,cab:{hea:-3}},m:{goods:0.3},r:'Senior pupils take over maths. Long division is now taught as a card game, with a small black market in remainders.'}]},
{id:'hea-overdue',pf:'hea',q:'A book borrowed in the reign of a forgotten king has been returned to the {CAP} library, 140 years overdue. {HEA} favours a fines amnesty to coax back the rest; the librarians would rather collect.',o:[
  {t:'Declare an amnesty',e:{edu:1,happy:1,cab:{hea:3}},i:['goods',-0.1,3],r:'Overdue books pour back by the cartload, including three that were never the library’s. The shelves groan happily.'},
  {t:'Collect every fine',e:{edu:-1,happy:-1,cab:{hea:-3}},m:{goods:0.6},r:'The fines are collected to the last coin. The forgotten king’s descendants pay up, then cancel their membership.'}]},
{id:'hea-blood-drive',pf:'hea',q:'Blood banks are running low. {HEA} proposes a donation week with a free plate of {DISH} for every donor, which would empty a granary or two. {DEF} could instead order the whole army to donate.',o:[
  {t:'Feed every donor',e:{health:2,happy:1,cab:{hea:4}},m:{food:-0.7},r:'Donors queue round the block, sleeves rolled up and forks ready. The blood banks fill, and so does the nation.'},
  {t:'Send in the army',e:{health:1,mil:1,cab:{hea:-2},md:1},i:['iron',-0.15,2],r:'The army donates by regiment. Drills are suspended while soldiers lie down with biscuits and complain bravely.'}]},
{id:'hea-stairs',pf:'hea',q:'{HEA} wants the lifts in every public building switched off so that citizens take the stairs. It would save fuel and do wonders for the nation’s hearts. It would not do wonders for its knees.',o:[
  {t:'Switch off the lifts',e:{health:2,happy:-1,civil:-1,cab:{hea:4}},i:['oil',0.1,3],r:'The stairs fill with panting civil servants. Productivity dips, but the nation’s calves have never looked better.'},
  {t:'Keep the lifts running',e:{happy:1,civil:1,cab:{hea:-3}},r:'The lifts keep humming. {HEA} takes the stairs alone each day, loudly, and arrives at meetings flushed and reproachful.'}]},
{id:'cul-stand-sway',pf:'cul',q:'{CUL} reports that the north stand of the national {SPORT} stadium sways when the crowd sings. A timber crew could brace it before Saturday, or the match could go ahead with singing banned.',o:[
  {t:'Brace the stand',e:{safety:2,happy:1,cab:{cul:4}},m:{timber:-0.8},r:'Carpenters work through the night. On Saturday the stand holds firm, and the crowd sings louder than ever, purely to test it.'},
  {t:'Ban the singing',e:{safety:1,happy:-2,md:1,cab:{cul:-3}},m:{timber:0.5},r:'The match is played in a strained, polite silence. The stand keeps still, and so does everyone in it. The repair timber goes back on the pile.'}]},
{id:'cul-spoon-loan',pf:'cul',q:'A grand museum abroad asks to borrow the Coronation Spoon, star of the National Museum, for a year. {CUL} notes the fee would be paid in goods, but the queue to see an empty glass case may be short.',o:[
  {t:'Lend the spoon',e:{tour:-1,culture:-1,cab:{cul:-3}},i:['goods',0.25,3],r:'The spoon travels in its own first-class seat. The National Museum displays a photograph of it, which visitors dutifully photograph.'},
  {t:'Keep it at home',e:{culture:1,tour:1,cab:{cul:4}},m:{iron:-0.6},r:'The spoon stays, in a new case of reinforced iron. {CUL} visits it on Sundays and has been asked, politely, to stop breathing on the glass.'}]},
{id:'cul-yodel-fest',pf:'cul',q:'{CUL} wants to host the first International Yodelling Festival in the hills above {CAP}. Twelve stages need timber, and the echo would last a week. Farmers warn that the cows will not like it.',o:[
  {t:'Build the stages',e:{culture:2,tour:2,cab:{cul:4}},m:{timber:-0.7},i:['food',-0.15,3],r:'The hills ring with yodels from dawn to dusk and coach parties pour in. The cows go off their milk in protest.'},
  {t:'Keep the hills quiet',e:{culture:-1,happy:-1,cab:{cul:-3}},i:['food',0.1,2],r:'The festival moves to a valley next door. The undisturbed cows give record yields, and several are suspected of smugness.'}]},
{id:'cul-radio-saga',pf:'cul',q:'The state radio serial about a family of {As} has run for forty-one years. {CUL} reports that the cast want a new studio and a pay rise, or they will send the grandmother on a cruise, never to return.',o:[
  {t:'Meet their demands',e:{happy:2,culture:1,cab:{cul:4}},m:{goods:-0.5,timber:-0.4},r:'The new studio smells of fresh pine. Granny survives to grumble for another decade, and listeners write in to say they wept with relief.'},
  {t:'Send Granny on a cruise',e:{happy:-2,md:1,cab:{cul:-3}},i:['goods',0.15,3],r:'Granny sails off to a swelling orchestral sting. With nothing to listen to at seven, the nation finds it gets far more done in the evenings.'}]},
{id:'cul-windmill',pf:'cul',q:'{CUL} wants to restore the Old Wobbly, a windmill that has not turned since a gale nobody can date. It would take a great deal of timber. {WRK} would rather pull it down and keep the beams.',o:[
  {t:'Restore the Old Wobbly',e:{culture:2,tour:1,cab:{cul:5}},m:{timber:-1},r:'The sails turn for the first time in living memory, slightly backwards. Coach parties come to watch it grind nothing in particular.'},
  {t:'Salvage the beams',e:{culture:-2,cab:{cul:-4}},m:{timber:0.8},r:'The Old Wobbly comes down with a dignified creak. Its beams are superb. A plaque marks where it stood, mainly for the benefit of pigeons.'}]},
{id:'cul-dish-opera',pf:'cul',q:'{CUL} has commissioned a nine-hour opera about {DISH}. The composer needs a full orchestra, a chorus of eighty and a working kitchen on stage. The premiere is sold out; the second night, rather less so.',o:[
  {t:'Stage it in full',e:{culture:3,cab:{cul:5}},m:{goods:-0.6,food:-0.4},r:'The premiere ends at two in the morning with a standing ovation and a three-course supper. Critics call the second act “a bit much, in a good way.”'},
  {t:'Cut it to a short song',e:{culture:-1,happy:1,cab:{cul:-4}},i:['goods',0.1,3],r:'The opera becomes a four-minute ditty, hummed in every queue in {CAP}. The orchestra returns to its day jobs, sulkily but productively.'}]},
{id:'cul-games-bid',pf:'cul',q:'{CUL} wants to bid for the Continental Games. A stadium, a pool and an athletes’ village would swallow timber and iron, but the world would come to watch. A bid for the minor events alone costs far less.',o:[
  {t:'Bid for the whole Games',e:{tour:3,happy:1,cab:{cul:6}},m:{timber:-1.2,iron:-0.8},r:'The bid wins, to general alarm. Cranes sprout across {CAP}, and the athletes’ village enjoys fine views of a future swimming pool.'},
  {t:'Host the minor events',e:{tour:1,happy:1,md:1,cab:{cul:1}},m:{timber:-0.4},r:'{N} hosts the Games’ synchronised darts and competitive knitting. Attendance is select but devoted, and nobody needs a new stadium.'},
  {t:'Do not bid at all',e:{tour:-1,happy:-1,cab:{cul:-4}},i:['iron',0.15,3],r:'The bid papers are recycled. Spared a stadium, the foundries get on with ordinary orders. {CUL} watches the Games on a very small television.'}]},
{id:'cul-statue-nose',pf:'cul',q:'The nose has fallen off the statue of the Founder in the main square of {CAP}. {CUL} could have a new one cast in iron, but a petition asks to leave it off, as the Founder looks far friendlier without.',o:[
  {t:'Cast a new nose',e:{culture:1,cons:1,cab:{cul:4}},m:{iron:-0.5},r:'The new nose is unveiled to polite applause. It is shinier than the rest of the Founder, who now appears to have a cold.'},
  {t:'Leave the Founder noseless',e:{happy:1,culture:-1,cab:{cul:-3}},m:{goods:0.4},r:'The noseless Founder becomes a beloved meeting place. The old nose fetches a handsome sum at auction from a private collector of noses.'}]},
{id:'cul-poet',pf:'cul',q:'The Poet Laureate has written about nothing but turnips for six years. {CUL} proposes a dignified retirement on a pension of goods and an open contest for the post. Farmers, oddly, say the poems help.',o:[
  {t:'Retire the turnip poet',e:{culture:2,edu:1,cab:{cul:4}},m:{goods:-0.5},r:'The open contest draws thousands of entries. The winner finds a rhyme for {CAP} that nobody had dared attempt. The turnip poet retires to a turnip farm.'},
  {t:'Keep the turnips coming',e:{culture:-1,cab:{cul:-3}},i:['food',0.15,3],r:'A new ode, “Turnip, My Turnip,” is read aloud at harvest. The farmers, deeply moved, dig with renewed purpose.'}]},
{id:'cul-tapestry',pf:'cul',q:'The National Tapestry, which tells the history of {N} in wool, has fallen forty years behind the present. {CUL} wants the weavers to catch it up, which would take mountains of thread. The blank end draws crowds too.',o:[
  {t:'Weave the missing years',e:{culture:2,edu:1,cab:{cul:4}},m:{goods:-0.8},r:'Forty years are woven in one frantic season, up to and including last Tuesday. Several ministers check whether they appear, and how flatteringly.'},
  {t:'Leave the end blank',e:{culture:-1,tour:1,weird:1,cab:{cul:-3}},i:['goods',0.1,2],r:'The weavers go back to making blankets. Visitors stand before the blank end arguing about what belongs there, which the museum calls interactive.'}]},
{id:'cul-whistles',pf:'cul',q:'The {SPORT} referees are on strike because their whistles squeak instead of blowing. {CUL} could buy every official a proper steel whistle, or let the players referee themselves for the season.',o:[
  {t:'Buy steel whistles',e:{happy:1,safety:1,cab:{cul:3}},m:{iron:-0.3,goods:-0.4},r:'The new whistles are piercing and magnificent. Every dog in {N} is briefly confused. Play resumes on Saturday.'},
  {t:'Let players self-referee',e:{safety:-1,happy:-1,md:1,cab:{cul:-3}},i:['goods',0.15,3],r:'Every match now ends in a draw and a long argument in the car park. The striking referees go back to their day jobs, and are rather good at them.'}]},
{id:'cul-circus',pf:'cul',q:'A travelling circus with a troupe of performing {As} wants to winter in the People’s Park in {CAP}. {CUL} says it would draw visitors all season, but somebody must feed the troupe, and the park keepers are already weeping.',o:[
  {t:'Welcome the circus',e:{tour:2,happy:1,env:-1,cab:{cul:4}},m:{food:-0.6},r:'The big top goes up beside the duck pond. The performing {As} are a sensation, and eat as though they know it.'},
  {t:'Let them stay for rent',e:{tour:1,happy:-1,env:-1,cab:{cul:1}},m:{goods:0.5},r:'The circus stays, pays and puts up its ticket prices. The ringmaster calls {CUL} “a shrewd impresario,” and does not mean it kindly.'},
  {t:'Send them on their way',e:{env:1,happy:-1,cab:{cul:-3}},r:'The circus rolls on to warmer parts. The park keepers stop weeping, and the ducks reclaim their pond with an air of quiet victory.'}]},
{id:'cul-boat-race',pf:'cul',q:'The Boat Race on the river through {CAP} needs new rowing boats, the old ones being now mostly hole. {CUL} could have a timber fleet built, or let crews race in whatever floats, as the public keeps suggesting.',o:[
  {t:'Build a new fleet',e:{happy:1,tour:1,cab:{cul:4}},m:{timber:-0.7},r:'Gleaming new boats slide into the river. The race is won by a crew from {FIN}’s office, who insist they rowed only to keep costs down.'},
  {t:'Race whatever floats',e:{tour:2,happy:1,safety:-1,cab:{cul:-2}},i:['goods',-0.1,2],r:'A wardrobe beats a bathtub by a length, cheered on by thousands along the banks. Shops in {CAP} run clean out of rubber rings.'}]},
{id:'cul-ice-rink',pf:'cul',q:'{CUL} proposes an ice rink in the Grand Square of {CAP} for the winter. Its freezing plant runs on oil, but skaters would flock in. The canal is frozen already, if rather thinly.',o:[
  {t:'Freeze the square',e:{happy:2,tour:1,cab:{cul:4}},m:{oil:-0.3},r:'The rink opens with a waltz. {DEF} is seen skating backwards with startling skill, and denies it afterwards.'},
  {t:'Wait for a cold snap',e:{happy:-1,env:1,md:1,cab:{cul:-3}},r:'The square stays dry and the oil stays in its barrels. {CUL} checks the thermometer hourly and sighs at it.'},
  {t:'Skate on the canal',e:{happy:1,safety:-2,cab:{cul:1}},r:'Skaters take to the frozen canal. Several discover exactly where the ice is thin. Nobody is hurt, but a great many people are damp.'}]}
];
/* ── what a briefing's materials come to ──
   A day of the nation's own income of that resource as the stockpile sees it, before any briefing changes it, or
   BF_FLOOR of what its natural size uses a day when that is more (a nation that makes no oil still feels an oil
   cost), and at least BF_MIN. What is paid or gained at once counts a day as no more than BF_LUMP of the stockpile's
   room, so a large nation with a small warehouse can still pay. */
const BF_FLOOR=0.5,BF_MIN=4,BF_LUMP=0.3,BF_DAYS=4,BF_KEEP=8;
let bfOff=0,bfIn=0;
/* the record the economy knows this nation by. An answer, a gift or a find is worked out on a copy of the player's nation
   before it is saved, and the economy finds a nation by its record: a copy had no income there and the smallest size, so
   an edict that promised 1,441 timber paid 6 (27 December 2026). A copy of the player's own nation counts as the nation. */
function econSelf(n){try{return n&&n!==S.nation&&b1Mine(n)&&!economy().byDoc.has(n)?S.nation:n;}catch(e){return n;}}
function bfBase(n,r,lump){
  let net=0,z=CORE_HEXES;
  bfOff++;try{net=num0(stockRates(n)[r]);}catch(e){}finally{bfOff--;}
  try{const E=economy(),i=E.byDoc.get(econSelf(n));if(i!==undefined)z=econSize(E.T.list[i]);}catch(e){}
  const b=Math.max(net,BF_FLOOR*z*DEMAND[r],BF_MIN);
  return lump?Math.min(b,BF_LUMP*stockCap(n)):b;
}
/* an answer's materials for this nation now: st {res: amount, negative when paid}, inc {r, v a day, d days} or null */
function bfQuote(n,o){
  const st={};let inc=null;
  for(const r of RES){const d=o&&o.m&&o.m[r];if(!d)continue;const v=Math.max(1,Math.round(Math.abs(d)*bfBase(n,r,true)));st[r]=d<0?-v:v;}
  if(o&&Array.isArray(o.i)&&RES.includes(o.i[0])&&o.i[1]){const [r,k,d]=o.i,v=Math.max(1,Math.round(Math.abs(k)*bfBase(n,r)*10)/10);inc={r,v:k<0?-v:v,d:clamp(Math.round(d)||1,1,BF_DAYS)};}
  return {st,inc};
}
/* what an answer asks that the stockpile does not hold, worded as the build buttons word it */
function bfShort(n,q,now){
  const need={};for(const r in q.st)if(q.st[r]<0)need[r]=-q.st[r];if(!Object.keys(need).length)return '';
  const miss=lacking(need,stockNow(n,now));return miss.length?'Your stockpile is short of '+list(miss)+'.':'';
}
const bfIncTxt=c=>`${cap1(resName(c.r))} ${c.v>0?'+':'−'}${fmtAmt(Math.abs(c.v))} a day for ${c.d} day${c.d===1?'':'s'}`;
/* ── income changes in force: n.bfx [[res, a day, from, until]] ──
   In the shared half, so every page that reckons this nation's stockpile reckons it alike. The stockRates wrapper
   (laid on last of all, at the end of the script) adds what is in force now to the "+x a day" shown; the stockNow wrapper counts, for each change, the part of it that
   falls between the last save and now, so a change ends on time however long the player stays away. A cut never takes
   more than the income it cuts (a rate never falls below nothing), nor anything from a stockpile that is full. */
function bfList(n){const a=bfOwn(n);if(!n||!BF_ADDS.length)return a;let o=a;for(const g of BF_ADDS){try{const b=g(n);if(b&&b.length)o=o.concat(b);}catch(e){}}return o;}
/* incomes from other sections, laid on with the briefings' (BF_ADDS: n => [[res, a day, from, until]]): the joint
   enterprises and the edicts' incomes (game/parts/js/2026-12-18-joint-enterprises.js). bfOwn is the briefings' alone. */
const BF_ADDS=[];
function bfOwn(n){return Array.isArray(n&&n.bfx)?n.bfx:[];}
function bfRate(n,t){const o={};for(const x of bfList(n))if(t>=x[2]&&t<x[3])o[x[0]]=(o[x[0]]||0)+x[1];return o;}
const bfWrapRates=f=>function(n){const o=f.apply(this,arguments);if(bfOff||bfIn)return o;
  try{const d=bfRate(n,Date.now());for(const r in d)if(r in o)o[r]=Math.max(0,o[r]+d[r]);}catch(e){}return o;};
const bfWrapNow=f=>function(n,now){bfIn++;let o;try{o=f.apply(this,arguments);}finally{bfIn--;}
  if(bfIn)return o;
  try{const L=bfList(n),t1=now||Date.now(),t0=(n&&n.stockAt)||t1;if(!L.length||!(t1>t0))return o;
    let base=null;const cap=stockCap(n,t1);
    for(const r of RES){let add=0;
      for(const x of L){if(x[0]!==r)continue;const dt=Math.max(0,Math.min(t1,x[3])-Math.max(t0,x[2]))/DAY;if(!(dt>0))continue;
        if(x[1]<0){if(!base){bfOff++;try{base=stockRates(n);}finally{bfOff--;}}add+=Math.max(x[1],-num0(base[r]))*dt;}else add+=x[1]*dt;}
      if(add>0)o[r]=stockLimit(n,r,o[r]+add,o[r]);else if(add<0&&o[r]<cap-1e-6)o[r]=Math.max(0,o[r]+add);}
  }catch(e){}return o;};
/* a change that ended before the last save has been counted: it goes at the next save */
COMMIT_HOOKS.push(n=>{if(Array.isArray(n.bfx)){const a=n.bfx.filter(x=>x[3]>(n.stockAt||0));if(a.length)n.bfx=a;else delete n.bfx;}return [];});
NORM_HOOKS.push((n,d)=>{
  if(!Array.isArray(d.bfx))return;const now=Date.now();
  const a=d.bfx.filter(x=>Array.isArray(x)&&RES.includes(x[0])&&Number.isFinite(x[1])&&x[1]&&Math.abs(x[1])<=1e6&&Number.isFinite(x[2])&&Number.isFinite(x[3])&&x[3]>x[2]&&x[3]-x[2]<=BF_DAYS*DAY+60000&&x[2]<=now+DAY)
    .map(x=>[x[0],Math.round(x[1]*10)/10,x[2],x[3]]).slice(-BF_KEEP);
  if(a.length)n.bfx=a;
});
/* the changes in force now, for the briefing card */
function bfActive(n,now){return bfOwn(n).filter(x=>x[2]<=now&&x[3]>now);}

/* ── which briefing today: every one once, in an order of the nation's own, before any comes round again ──
   A seeded shuffle of GV_BRIEF for each round of GV_BRIEF.length days, counted in the player's own days. */
const bfDayNo=d=>{const p=String(d).split('-').map(Number);return Math.round(Date.UTC(p[0],p[1]-1,p[2])/DAY);};
let bfOrderMemo={k:'',v:null};
function bfOrder(seed,round){
  const k=seed+':'+round+':'+GV_BRIEF.length;if(bfOrderMemo.k===k)return bfOrderMemo.v;
  const a=GV_BRIEF.map((_,i)=>i),R=rng(hash(seed+':brief:'+round));
  for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}
  bfOrderMemo={k,v:a};return a;
}
function gvBriefToday(n,now){
  const d=ddDay(now),no=bfDayNo(d),L=GV_BRIEF.length,it=GV_BRIEF[bfOrder(String(n.seed||'1'),Math.floor(no/L))[no%L]];
  return {d,pf:it.pf,it};
}
function gvBriefState(n,now){
  const t=gvBriefToday(n,now),b=n.brf&&n.brf.d===t.d?n.brf:null,it=b&&GV_BRIEF.find(x=>x.id===b.i)||t.it;
  return {d:t.d,pf:it.pf,it,done:!!b,a:b?b.a:-1};
}
function gvBriefAnswer(j){
  const now=Date.now(),n0=S.nation;if(!n0)return;const st=gvBriefState(n0,now);if(st.done)return;const o=st.it.o[j];if(!o)return;
  const q=bfQuote(n0,o),short=bfShort(n0,q,now);if(short){S.gvBriefMsg={d:st.d,j,txt:short};render();return;}
  const n=clone(n0),cab0=cabOf(n0),s0={...n0.s},md0=mdNow(n0,now),e=Object.assign({},o.e),md=e.md||0;delete e.md;
  const tx0=typeof txStart==='function'?txStart(n):0;applyEffects(n,e);if(typeof txTake==='function')txTake(n,now,'b',tx0,st.it.id);if(md)mdGain(n,md,now);n.brf={d:st.d,i:st.it.id,a:j};try{gbBump(n,'brf',1,now);}catch(e){}
  const mat=[];
  if(Object.keys(q.st).length){
    const sk=stockNow(n0,now);
    for(const r of RES){const v=q.st[r];if(!v)continue;const was=num0(sk[r]);sk[r]=v>0?stockLimit(n0,r,was+v,was):Math.max(0,was+v);
      const got=Math.round(sk[r]-was);mat.push(got?`${got>0?'+':'−'}${Math.abs(got)} ${resName(r)}`:`no room for more ${resName(r)} (the stockpile is full)`);}
    n.stock=roundStock(sk);n.stockAt=now;n._stockSet=true;
  }
  if(q.inc){n.bfx=bfOwn(n0).filter(x=>x[3]>now).concat([[q.inc.r,q.inc.v,now,now+q.inc.d*DAY]]).slice(-BF_KEEP);mat.push(bfIncTxt(q.inc).toLowerCase());}
  commit(n);
  const bits=mat.slice();for(const k of STAT_KEYS){const v=Math.round(S.nation.s[k]-s0[k]);if(v)bits.push(`${cenName(k)} ${v>0?'+':'−'}${Math.abs(v)}`);}
  const cab1=cabOf(S.nation);for(const pf of PF_KEYS){const a=cab0[pf],b=cab1[pf];if(a&&b&&a.nm===b.nm&&a.lo!==b.lo)bits.push(`${b.nm}: loyalty ${a.lo} → ${b.lo}`);}
  const dm=mdNow(S.nation,now)-md0;if(dm>=0.05)bits.push(`mandate +${mdFmt(dm)}`);
  S.gvBriefMsg=null;S.gvBrief={d:st.d,txt:bits.length?cap1(bits.join('; '))+'.':''};render();
}
/* an answer's pros and cons, from its effects and its materials as they would come to for this nation now: the
   materials first, then the scores, then loyalty and the mandate. Scores that are neither good nor bad (militarism,
   income tax, weirdness…) go under "Also". Each item is a text of its own, so the French interface can turn it. */
function gvBfPC(n,o,q){
  const sg=v=>v>0?'+'+v:'−'+Math.abs(v),cab=n.npc?{}:cabOf(n),P=[[],[],[]],C=[[],[],[]],neu=[];
  for(const r of RES){const v=q.st[r];if(v)(v>0?P:C)[0].push({t:`${v>0?'+':'−'}${Math.abs(v)} ${resName(r)} now`});}
  if(q.inc)(q.inc.v>0?P:C)[0].push({t:bfIncTxt(q.inc)});
  for(const [k,v] of Object.entries((o&&o.e)||{})){
    if(!v)continue;
    if(k==='md'){(v>0?P:C)[2].push({k:'Mandate',v:sg(v)});continue;}
    if(k==='cab'&&v&&typeof v==='object'){for(const [pk,lv] of Object.entries(v)){if(typeof lv!=='number'||!lv)continue;
      const who=pk==='all'?'Every minister':cab[pk]?cab[pk].nm:PF[pk]?PF[pk][2]:'A minister';(lv>0?P:C)[2].push({t:`${who}: loyalty ${sg(lv)}`});}continue;}
    if(!STATS[k]||typeof v!=='number')continue;const g=STATS[k].g,it={k:cenName(k),v:sg(v)};if(!g)neu.push(it);else(Math.sign(v)===g?P:C)[1].push(it);
  }
  return {pro:P.flat(),con:C.flat(),neu};
}
const gvBfItem=x=>`<span class="gv-bf-i">${x.k?`<span>${esc(x.k)}</span> ${esc(x.v)}`:esc(x.t)}</span>`;
const gvBfLine=(cls,label,a)=>a.length?`<li class="gv-bf-${cls}"><span class="gv-bf-k">${label}</span><span class="gv-bf-is">${a.map(gvBfItem).join('')}</span></li>`:'';
function gvBriefCard(n,now){
  const st=gvBriefState(n,now),it=st.it,pf=it.pf,m=cabOf(n)[pf];
  const head=`<header class="gv-bf-h">${m?cvMed(ptMin(n,pf,m,now,{cls:'cv-med-s'})):''}<div><p class="eyebrow">${st.done?'Today’s briefing, settled':'Today’s cabinet briefing'}</p><h2 class="h2" id="gv-bf-h">${esc(PF[pf][2])}${m?' '+esc(m.nm):''}</h2></div></header>`;
  const q=`<p class="gv-bf-q">${esc(fill(it.q,n,{}))}</p>`;
  const act=bfActive(n,now),on=act.length?`<p class="gv-bf-on"><span class="gv-bf-k">In force</span><span class="gv-bf-is">${act.map(x=>`<span class="gv-bf-i">${esc(`${cap1(resName(x[0]))} ${x[1]>0?'+':'−'}${fmtAmt(Math.abs(x[1]))} a day until ${fmtTime(x[3])}${dayTail(x[3],now)}`)}</span>`).join('')}</span></p>`:'';
  if(st.done){const o=it.o[st.a];
    return `<section class="section gv-bf done" id="gv-brief" style="--pc:var(--cv-${pf})" aria-labelledby="gv-bf-h">${head}${q}
      <p class="gv-bf-r"><b>${esc(o?fill(o.t,n,{}):'Decided')}.</b> ${esc(o?fill(o.r,n,{}):'')}</p>${S.gvBrief&&S.gvBrief.d===st.d&&S.gvBrief.txt?`<p class="gv-bf-fx" role="status">${esc(S.gvBrief.txt)}</p>`:''}${on}
      <p class="hint">The next briefing comes tomorrow.</p></section>`;}
  const msg=S.gvBriefMsg&&S.gvBriefMsg.d===st.d?S.gvBriefMsg:null;
  const opts=it.o.map((o,j)=>{const qt=bfQuote(n,o),pc=gvBfPC(n,o,qt),why=bfShort(n,qt,now);
    return `<div class="gv-bf-c${why?' short':''}"><button type="button" class="btn ghost" data-act="gv-brief" data-j="${j}"${why?' disabled':''}${why?` title="${esc(why)}"`:''}>${esc(fill(o.t,n,{}))}</button>
      <ul class="gv-bf-pc">${gvBfLine('pro','Pro',pc.pro)}${gvBfLine('con','Con',pc.con)}${gvBfLine('neu','Also',pc.neu)}</ul>${why?`<p class="gv-bf-short">${esc(why)}</p>`:''}</div>`;}).join('');
  return `<section class="section gv-bf" id="gv-brief" style="--pc:var(--cv-${pf})" aria-labelledby="gv-bf-h">${head}${q}
    <div class="gv-bf-o">${opts}</div>${msg?`<p class="err" role="alert">${esc(msg.txt)}</p>`:''}${on}
    <p class="hint">One briefing a day, from one of your ministers. Every answer has a price: it moves loyalty and scores, and often your stockpile or its income for a few days. Unanswered, it lapses at midnight.</p></section>`;
}

/* ── the parliament: seats grow with the population (the cube-root rule) and change with edicts ── */
/* x: where a party sits, left to right; lean: what a citizen drawn by lot who votes with it is called */
const GV_PARTY={soc:{x:.2,lean:'social democrat'},grn:{x:.3,lean:'green'},ani:{x:.48,lean:'eccentric'},lib:{x:.6,lean:'liberal'},cons:{x:.78,lean:'conservative'},fam:{x:.86,lean:'religious'},def:{x:.93,lean:'hawkish'},one:{x:.5,lean:''}};
const GV_SEAT_MIN=51,GV_SEAT_MAX=3001,GV_DOTS=600;
const GV_SEAT_MODS=[
  ['directDemocracy',0.6,'most laws go to the citizens’ phone vote, so parliament sits smaller'],
  ['noElections',0.5,'with no elections to fight, half the benches were taken out and sold'],
  ['sortition',1.2,'a parliament drawn by lot needs more members to be a fair sample'],
  ['proportionalRep',1.1,'top-up seats keep the count in line with the vote'],
  ['upperHouse',0.9,'a senate shares the work, so the lower house is trimmed'],
  ['colonySeats',1.05,'settlers in space elect members of their own'],
  ['votesAt16',1.03,'a larger electorate'],
  ['meridianParliament',0.97,'a few members sit in the regional parliament instead']
];
const GV_SYS={
  fptp:['First past the post','The largest party in each district takes the seat, so big parties win more seats than votes and small ones are squeezed out.'],
  rank:['Ranked ballots','Voters number the candidates in order. Second preferences flow to parties near the centre, so they win a little more than their first-choice vote.'],
  pr:['Proportional representation','Seats follow the national vote closely, so small parties get a voice and coalitions are common.'],
  lot:['Drawn by lot','Members are ordinary citizens chosen at random, like a jury. There are no parties: members vote bill by bill.'],
  none:['No elections','Elections are suspended. One loyal bloc holds every seat, and votes the way it is told.']
};
const gvOdd=v=>v%2?v:v+1;
function gvSeatCount(n,now){
  const p=pol(n),people=Math.max(0.001,popNow(n,now||Date.now()))*1e6,base=Math.cbrt(people),mods=[];let k=1;
  for(const [key,f,why] of GV_SEAT_MODS)if(p[key]){k*=f;mods.push({key,f,why});}
  const raw=Math.round(base*k),seats=gvOdd(clamp(raw,GV_SEAT_MIN,GV_SEAT_MAX));
  return {seats,base:Math.round(base),people,mods,clamped:raw<GV_SEAT_MIN?'min':raw>GV_SEAT_MAX?'max':''};
}
function partyVotes(n){
  const s=n.s,D=n.demonym;
  const raw=[
    ['cons',`${D} Conservative Union`,s.cons*1+s.relig*0.3],
    ['soc','Social Democrats',s.equal*0.8+(100-s.econ)*0.5],
    ['lib',`Free ${D} Liberals`,s.econ*0.6+s.civil*0.4],
    ['grn','Green Coalition',s.env*0.9],
    ['fam','Faith and Family',s.relig>35?s.relig*0.9:0],
    ['def','National Defence League',s.mil*0.7+s.cons*0.3],
    ['ani',`The ${cap1(n.animal)} Party`,s.weird*0.85]
  ].map(([k,nm,v])=>({k,nm,v:Math.pow(Math.max(0,v),1.7)})).filter(q=>q.v>0);
  const tot=raw.reduce((a,q)=>a+q.v,0)||1;
  for(const q of raw)q.v=q.v/tot*100;
  return raw.sort((a,b)=>b.v-a.v);
}
/* seats in proportion to weight^expo, by largest remainder */
function gvAlloc(parties,seats,expo,bonus){
  const w=parties.map(q=>Math.pow(Math.max(0,q.v*(bonus?bonus(q):1)),expo)),tot=w.reduce((a,b)=>a+b,0)||1;
  let left=seats;const fl=parties.map((q,i)=>{const ex=w[i]/tot*seats,k=Math.floor(ex);left-=k;return {q,k,r:ex-k};});
  fl.slice().sort((a,b)=>b.r-a.r).forEach((f,j)=>{if(j<left)f.k++;});
  return fl.map(f=>Object.assign({},f.q,{seats:f.k}));
}
function gvParl(n,now){
  now=now||Date.now();
  const p=pol(n),C=gvSeatCount(n,now),seats=C.seats,sys=p.noElections?'none':p.sortition?'lot':p.proportionalRep?'pr':p.rankedVoting?'rank':'fptp';
  const maj=Math.floor(seats/2)+1,turnout=p.noElections?null:p.compulsoryVoting?96:clamp(25+n.s.pol*0.5+n.s.edu*0.1+(p.votesAt16?2:0),10,92);
  let parties,gov=[],senate=null;
  if(sys==='none'){parties=[{k:'one',nm:`Loyal Friends of the ${n.leader}`,v:100,seats}];gov=['one'];}
  else{
    const votes=partyVotes(n),top=votes[0]&&votes[0].k,grip=n.s.pol<25?1+(25-n.s.pol)/25:1;
    const bonus=q=>(sys==='rank'?1.25-Math.abs(GV_PARTY[q.k].x-0.5)*0.6:1)*(q.k===top&&sys!=='lot'?grip:1);
    parties=gvAlloc(votes,seats,{pr:1,lot:1,rank:1.5,fptp:2.2}[sys],bonus);
    if(sys==='lot')for(const q of parties)q.nm='Citizens who lean '+GV_PARTY[q.k].lean;
    else{
      /* the government: the largest party, then its nearest neighbours until it has a majority */
      const order=parties.filter(q=>q.seats>0).sort((a,b)=>b.seats-a.seats),lead=order[0];
      if(lead){gov=[lead.k];let have=lead.seats;const x0=GV_PARTY[lead.k].x;
        for(const q of order.slice(1).sort((a,b)=>Math.abs(GV_PARTY[a.k].x-x0)-Math.abs(GV_PARTY[b.k].x-x0)||b.seats-a.seats)){if(have>=maj)break;gov.push(q.k);have+=q.seats;}}
    }
    if(p.upperHouse){const ss=gvOdd(Math.max(21,Math.round(seats/4)));senate={seats:ss,parties:gvAlloc(votes,ss,1.3,q=>q.k==='cons'||q.k==='fam'?1.15:1)};
      if(sys==='lot')for(const q of senate.parties)q.nm='Citizens who lean '+GV_PARTY[q.k].lean;}
  }
  parties.sort((a,b)=>b.seats-a.seats||b.v-a.v);
  const govSeats=parties.filter(q=>gov.includes(q.k)).reduce((a,q)=>a+q.seats,0);
  return {seats,base:C.base,people:C.people,mods:C.mods,clamped:C.clamped,sys,parties,gov,govSeats,maj,turnout,senate,leader:n.leader};
}
/* the half circle: rows of seats whose number grows with each row's radius, filled left to right by party */
const gvHemiMemo=new Map();
function gvHemiPos(D){
  const r0=0.36,rows=Math.max(1,Math.ceil(Math.sqrt(D/3.6))),R=[];
  for(let i=0;i<rows;i++)R.push(rows===1?0.68:r0+(1-r0)*i/(rows-1));
  const sum=R.reduce((a,b)=>a+b,0),cnt=R.map(r=>Math.floor(D*r/sum));let left=D-cnt.reduce((a,b)=>a+b,0);
  for(let i=rows-1;left>0;i=(i+rows-1)%rows){cnt[i]++;left--;}
  let gap=rows>1?(1-r0)/(rows-1):0.3;const out=[];
  R.forEach((r,i)=>{const c=cnt[i];if(c>1)gap=Math.min(gap,Math.PI*r/(c-1));for(let j=0;j<c;j++)out.push({a:c===1?Math.PI/2:Math.PI*(1-j/(c-1)),r});});
  out.sort((p,q)=>q.a-p.a||p.r-q.r);
  const res=out.map(p=>[(100*p.r*Math.cos(p.a)).toFixed(1),(-100*p.r*Math.sin(p.a)).toFixed(1)]);
  res.dr=(100*gap*0.42).toFixed(2);
  return res;
}
function gvHemi(parties,seats,size){
  const groups=parties.filter(q=>q.seats>0).slice().sort((a,b)=>(GV_PARTY[a.k]||GV_PARTY.one).x-(GV_PARTY[b.k]||GV_PARTY.one).x);
  const N=groups.reduce((a,q)=>a+q.seats,0);if(!N)return '';
  const per=Math.max(1,Math.ceil(N/GV_DOTS)),label=`A parliament of ${fmt0(seats)} seats: ${groups.slice().sort((a,b)=>b.seats-a.seats).map(q=>q.nm+' '+fmt0(q.seats)).join(', ')}.`;
  const key=size+'|'+per+'|'+groups.map(q=>q.k+q.seats).join(',');
  let dots=gvHemiMemo.get(key);
  if(!dots){
    const D=Math.max(1,Math.round(N/per));let left=D;
    const fl=groups.map(q=>{const ex=q.seats/N*D,k=Math.floor(ex);left-=k;return {k:q.k,n:k,r:ex-k};});
    fl.slice().sort((a,b)=>b.r-a.r).forEach((f,j)=>{if(j<left)f.n++;});
    const pos=gvHemiPos(D);let i=0;dots='';
    for(const f of fl){let d='';for(let j=0;j<f.n&&i<pos.length;j++,i++)d+=`<circle cx="${pos[i][0]}" cy="${pos[i][1]}" r="${pos.dr}"/>`;dots+=`<g class="gp-${f.k}">${d}</g>`;}
    if(gvHemiMemo.size>40)gvHemiMemo.clear();gvHemiMemo.set(key,dots);
  }
  return `<figure class="gv-hemi-f gv-hemi-${size}"><svg class="gv-hemi" viewBox="-104 -104 208 108" role="img" aria-label="${esc(label)}">${dots}<text x="0" y="-9" text-anchor="middle" class="gv-hemi-n"${seats>=1000?' style="font-size:17px"':''}>${fmt0(seats)}</text><text x="0" y="1" text-anchor="middle" class="gv-hemi-s">seats</text></svg>${per>1?`<figcaption class="hint">Each dot is ${per} seats.</figcaption>`:''}</figure>`;
}
function gvLegend(P,parties){
  return `<ul class="gv-leg">${parties.map(q=>`<li><i class="gv-sw gp-${q.k}" aria-hidden="true"></i><span class="gv-pn">${esc(q.nm)}${P.gov.includes(q.k)&&P.sys!=='none'?' <span class="chip gv-in">In government</span>':''}</span><b>${fmt0(q.seats)}</b><span class="gv-vs">${P.sys==='none'?'every seat':P.sys==='lot'?pctS(q.v)+' lean this way':pctS(q.v)+' of the vote'}</span></li>`).join('')}</ul>`;
}
function gvGovLine(P){
  if(P.sys==='none')return `One bloc, the ${esc(P.parties[0].nm)}, holds all ${fmt0(P.seats)} seats.`;
  if(P.sys==='lot')return `No party governs. The ${esc(P.leader)}’s cabinet puts each bill to the members, who vote as they see fit.`;
  const gp=P.parties.filter(q=>P.gov.includes(q.k)),short=P.govSeats<P.maj;
  if(gp.length===1)return `The ${esc(gp[0].nm)} governs alone, with ${fmt0(P.govSeats)} of ${fmt0(P.seats)} seats${short?', short of a majority':''}.`;
  return `A coalition of ${list(gp.map(q=>esc(q.nm)))} governs, with ${fmt0(P.govSeats)} of ${fmt0(P.seats)} seats${short?', short of a majority':''}.`;
}
/* the statistics read the same parliament */
function partiesOf(n){return gvParl(n).parties;}

/* ── the budget beside the region ── */
let gvMedMemo={k:'',v:null};
function gvBudMed(){
  const all=allNations().filter(x=>!x.me&&x.n&&x.n.budget),k=all.map(x=>x.id+':'+(x.n.updatedAt||0)).join('|');
  if(gvMedMemo.k===k)return gvMedMemo.v;
  const out={_n:all.length};
  if(all.length)for(const [b] of BUDGET){const v=all.map(x=>bpOf(x.n,b)).sort((p,q)=>p-q),m=v.length>>1;out[b]=v.length%2?v[m]:(v[m-1]+v[m])/2;}
  gvMedMemo={k,v:out};return out;
}

/* ── the panes ── */
function gvApprCard(n){
  const s=n.s,appr=Math.round(govApproval(s));
  const parts=[['happy','Happiness',s.happy*0.45,45,'welfare'],['corrupt','Honesty',(100-s.corrupt)*0.25,25,'gov'],['wealth','Prosperity',(s.wealth-50)*0.15+7.5,15,'econ'],['pol','Political freedom',s.pol*0.1,10,'gov'],['civil','Civil rights',s.civil*0.05,5,'rights']];
  const room=x=>x[3]-clamp(x[2],0,x[3]),drag=parts.slice().sort((a,b)=>room(b)-room(a))[0];
  const tips={happy:'Happiness moves with almost every edict, and with medals, buildings and a contented cabinet.',corrupt:'Corruption falls with edicts on government and politics and with Honest ministers, and drifts back toward 35 over time.',wealth:'Prosperity follows the economy: edicts on economy and work, trade and buildings.',pol:'Political freedom rises with edicts on government and politics. Decrees cost a point of it.',civil:'Civil rights follow edicts on rights and justice.'};
  const tl=(ISSUE_TOPICS.find(t=>t[0]===drag[4])||[])[1]||'',waiting=(n.inbox||[]).filter(x=>ISSUE_BY_ID[x.id]&&ISSUE_BY_ID[x.id].c===drag[4]).length;
  return `<section class="section gv-ap" aria-labelledby="gv-ap-h"><h2 class="h2" id="gv-ap-h">Why approval is ${appr}%</h2>
    <p class="hint">Approval adds up five things, plus 2.5 points of goodwill, and always stays between 3% and 97%. Honesty is 100 minus corruption.</p>
    <ul class="gv-apl">${parts.map(x=>`<li${x===drag?' class="drag"':''}><span>${x[1]}</span><span class="bar"><i style="width:${(clamp(x[2],0,x[3])/x[3]*100).toFixed(1)}%"></i></span><b>${fmt1(clamp(x[2],0,x[3]))}<small> of ${x[3]}</small></b></li>`).join('')}</ul>
    <p class="gv-drag"><b>Most room to grow: ${esc(drag[1].replace(/ \(.*\)$/,'').toLowerCase())}.</b> ${tips[drag[0]]}${waiting?` <button type="button" class="linkish small" data-act="gv-edicts" data-k="${drag[4]}">${waiting===1?'1 waiting edict':waiting+' waiting edicts'} on ${esc(tl.toLowerCase())}</button>`:''}</p>
  </section>`;
}
function gvSpark(ap,since){
  if(ap.length<2)return '<p class="hint gv-spk-none">The approval chart fills in day by day.</p>';
  const W=300,H=60,d0=ap[0][0],d1=ap[ap.length-1][0],span=Math.max(1,d1-d0),X=d=>((d-d0)/span*W).toFixed(1),Y=a=>(H-3-a/100*(H-6)).toFixed(1),sd=gvDayNo(since);
  return `<figure class="gv-spk"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Approval over the last ${ap.length} days: from ${ap[0][1]}% to ${ap[ap.length-1][1]}%"><line class="gv-spk-50" x1="0" x2="${W}" y1="${Y(50)}" y2="${Y(50)}"/>${sd>d0&&sd<=d1?`<line class="gv-spk-lt" x1="${X(sd)}" x2="${X(sd)}" y1="0" y2="${H}"/>`:''}<polyline points="${ap.map(([d,a])=>X(d)+','+Y(a)).join(' ')}"/></svg>
    <figcaption><span>Approval, last ${ap.length} days</span><span>${sd>d0&&sd<=d1?'<i class="gv-spk-k"></i>took office · ':''}dotted: 50%</span></figcaption></figure>`;
}
function gvRecord(n,now,ap){
  const L=gvLdr(n),named=!!n.ruler,since=L.t||n.founded||now,days=Math.max(0,Math.floor((now-since)/DAY)),sd=gvDayNo(since);
  const inOff=ap.filter(x=>x[0]>=sd),avg=inOff.length?Math.round(inOff.reduce((a,x)=>a+x[1],0)/inOff.length):Math.round(govApproval(n.s));
  return `<section class="section gv-rec" aria-labelledby="gv-rec-h"><h2 class="h2" id="gv-rec-h">The leader’s record</h2>
    <div class="gv-who" style="--pc:${ptInk(n)||'var(--cv-lead)'}">${cvMed(ptLead(n,{cls:'cv-med-s'}))}<div><b>${esc(n.leader)}${named?' '+esc(n.ruler):''}${ptNick(n)?` <i class="pt-nk">${esc(ptNick(n))}</i>`:''}</b><span class="hint">In office ${days<1?'since today':days===1?'for a day':'for '+fmt0(days)+' days'}, since ${fmtDate(since)}</span></div></div>
    <dl class="gv-dl"><div><dt>Edicts decided</dt><dd>${fmt0(L.e)}</dd></div><div><dt>Decrees issued</dt><dd>${fmt0(L.d)}</dd></div><div><dt>Average approval</dt><dd>${avg}%</dd></div></dl>
    ${gvSpark(ap,since)}
    <p class="hint">${pol(n).termLimits?'Term Limits are in force: two terms at most. ':''}<button type="button" class="linkish small" data-act="gv-museum">Portraits of past leaders, in the Museum</button></p>
  </section>`;
}
function mdCard(n,now){
  const v=mdNow(n,now),r=mdRate(n),cap=mdCap(n),full=v>=cap-1e-6,p=pol(n),more=[p.upperHouse&&'a Second Chamber',p.proportionalRep&&'Proportional Representation'].filter(Boolean);
  return `<section class="section gv-md" id="gv-md" aria-labelledby="gv-md-h"><h2 class="h2" id="gv-md-h">Mandate</h2>
    <p class="gv-md-lead">Your standing to act without waiting for an edict. It refills with approval, and you spend it on decrees.</p>
    <div class="gv-md-row">${mdMeter(v,'',cap)}<b class="gv-md-v">${mdFmt(v)} <small>of ${cap}</small></b></div>
    <p class="hint">${full?`Full. It refills at ${mdFmt(r)} a day at ${Math.round(govApproval(n.s))}% approval, so a full mandate wastes the refill.`:`+${mdFmt(r)} a day at ${Math.round(govApproval(n.s))}% approval: full in ${fmtDur((cap-v)/Math.max(0.05,r)*DAY)}.`}</p>
    <ul class="gv-md-c">${Object.keys(MD_COST).map(k=>`<li><span>${MD_WHAT[k][0]}</span><button type="button" class="linkish small" data-act="gv-tab" data-v="${MD_WHAT[k][1]}">${GV_TABS.find(t=>t[0]===MD_WHAT[k][1])[1]}</button><b>${mdCost(n,k)}</b></li>`).join('')}</ul>
    ${typeof txSweet==='function'&&txSweet(n)?`<p class="hint">Income tax between ${TX_SWEET[0]}% and ${TX_SWEET[1]}%: your mandate refills 25% faster.</p>`:''}
    ${more.length?`<p class="hint">Every decree costs 1 more under ${list(more)}: there are more people to persuade.</p>`:''}${mdOne(n)?'<p class="hint">With elections suspended, decrees cost 1 less, but each one also costs a point of political freedom.</p>':''}
  </section>`;
}
function gvOverview(n,now){
  const g=gdp(n,now),spend=g*n.s.tax/100,cur=esc(curPl(n)),appr=Math.round(govApproval(n.s)),ap=gvAph(n),v=mdNow(n,now);
  const wk=ap.filter(x=>x[0]<=gvDayNo(now)-7).pop(),dw=wk?appr-wk[1]:null;
  const st=gvBriefState(n,now),cab=cabOf(n),plot=PF_KEYS.filter(pf=>cab[pf]&&cab[pf].lo<20),notes=[];
  if(!st.done)notes.push(`<li><span>The ${esc(PF[st.pf][2])} has today’s briefing waiting.</span><button type="button" class="linkish small" data-act="gv-tab" data-v="cabinet">Open the cabinet</button></li>`);
  if(plot.length)notes.push(`<li class="warn"><span>${list(plot.map(pf=>'<b>'+esc(cab[pf].nm)+'</b>'))} ${plot.length===1?'is':'are'} plotting and may resign.</span><button type="button" class="linkish small" data-act="gv-tab" data-v="cabinet">See the cabinet</button></li>`);
  const P=gvParl(n,now);
  return `<div class="figs gv-figs">
    <div class="fig"><span class="lbl">Government spending</span><span class="fig-v">${fmtBig(spend)}</span><span class="fig-s">${cur} a year</span></div>
    <div class="fig"><span class="lbl">Income tax</span><span class="fig-v">${Math.round(n.s.tax)}%</span><span class="fig-s">${txGo('what it does')}</span></div>
    <div class="fig"><span class="lbl">Approval</span><span class="fig-v">${appr}%</span><span class="fig-s">${dw==null?'of voters back the government':dw?`<span class="${dw>0?'up':'dn'}">${dw>0?'▲':'▼'} ${Math.abs(dw)}</span> in a week`:'level over the week'}</span></div>
    <div class="fig"><span class="lbl">Mandate</span><span class="fig-v">${mdFmt(v)} <small class="fig-s">of ${mdCap(n)}</small></span>${mdMeter(v,'gv-md-sm',mdCap(n))}</div>
  </div>
  ${notes.length?`<ul class="gv-notes">${notes.join('')}</ul>`:''}
  <div class="gv-two">${gvRecord(n,now,ap)}${gvApprCard(n)}</div>
  ${mdCard(n,now)}
  <section class="section gv-pg" aria-labelledby="gv-pg-h"><h2 class="h2" id="gv-pg-h">Parliament</h2>
    <div class="gv-pg-in">${gvHemi(P.parties,P.seats,'sm')}<div><p>${gvGovLine(P)}</p>${ptyChips(P)}<p class="hint">${GV_SYS[P.sys][0]}. Seats grow with the population and change with edicts.</p><button type="button" class="btn ghost small-btn" data-act="gv-tab" data-v="parliament">Open Parliament</button></div></div>
  </section>`;
}
function gvCabinet(n,now){return `${gvBriefCard(n,now)}${cvCabinetSection(n)}${ldrGovSection(n)}`;}
/* the electoral reforms an edict could bring, besides the one in force */
function gvReform(p){
  const k=[['rankedVoting','Ranked Ballots'],['proportionalRep','Proportional Representation'],['sortition','Citizen Parliament']].filter(([q])=>!p[q]&&POLICIES[q]).map(([q])=>'<b>'+POLICIES[q][0]+'</b>');
  return p.noElections||!k.length?'':`<p class="hint">Edicts can change the system: ${list(k)} would each share out the seats differently.</p>`;
}
function gvParliament(n,now){
  const P=gvParl(n,now),p=pol(n),inactive=GV_SEAT_MODS.filter(m=>!p[m[0]]&&POLICIES[m[0]]&&!(m[0]==='noElections'));
  const per=Math.round(P.people/Math.max(1,P.base)),notes=[];
  if(p.compulsoryVoting)notes.push('<b>Compulsory Voting</b>: almost everyone votes, so turnout is 96%.');
  if(p.votesAt16)notes.push('<b>Votes at Sixteen</b>: the electorate is younger, and a little larger.');
  if(p.termLimits)notes.push('<b>Term Limits</b>: the head of government may serve two terms at most.');
  if(p.directDemocracy)notes.push('<b>Direct Democracy</b>: citizens vote on every new law through a phone app, so parliament mostly tidies up.');
  if(p.meridianParliament)notes.push('<b>Meridian Parliament</b>: the nation also sends members to the regional parliament.');
  if(p.monarchy)notes.push('<b>Monarchy</b>: laws need royal assent, which is given, so far, without fuss.');
  return `<section class="section gv-pl" aria-labelledby="gv-pl-h"><h2 class="h2" id="gv-pl-h">Parliament</h2>
    <div class="figs gv-figs">
      <div class="fig"><span class="lbl">Seats</span><span class="fig-v">${fmt0(P.seats)}</span><span class="fig-s">${P.senate?`and ${fmt0(P.senate.seats)} in the Senate`:'in a single chamber'}</span></div>
      <div class="fig"><span class="lbl">Majority</span><span class="fig-v">${fmt0(P.maj)}</span><span class="fig-s">votes to pass a law</span></div>
      <div class="fig"><span class="lbl">Electoral system</span><span class="fig-v gv-fv-s">${GV_SYS[P.sys][0]}</span></div>
      <div class="fig"><span class="lbl">Turnout</span><span class="fig-v">${P.turnout==null?'None':pctS(P.turnout)}</span><span class="fig-s">${P.turnout==null?'no elections held':'at the last election'}</span></div>
    </div>
    <div class="gv-parl">${gvHemi(P.parties,P.seats,'lg')}<div>${gvLegend(P,P.parties)}<p class="gv-govl">${gvGovLine(P)}</p></div></div>
    ${P.senate?`<h3 class="gv-th">The Senate <span>${fmt0(P.senate.seats)} seats</span></h3><div class="gv-parl gv-sen">${gvHemi(P.senate.parties,P.senate.seats,'sm')}<div>${gvLegend(P,P.senate.parties.slice().sort((a,b)=>b.seats-a.seats))}<p class="hint">The Second Chamber reviews every new law. Senators serve long terms, so it leans a little more conservative than the house.</p></div></div>`:''}
  </section>
  <section class="section gv-why" aria-labelledby="gv-why-h"><h2 class="h2" id="gv-why-h">Why ${fmt0(P.seats)} seats</h2>
    <ol class="gv-calc">
      <li><span class="gv-cx">${fmt0(P.base)}</span><span>${esc(n.name)} has ${fmtPop(P.people/1e6)} people. Parliaments grow with the cube root of the population, so that is about one member for every ${fmt0(per)} people.</span></li>
      ${P.mods.map(m=>`<li><span class="gv-cx ${m.f<1?'dn':'up'}">${m.f<1?'−':'+'}${Math.round(Math.abs(1-m.f)*100)}%</span><span><b>${POLICIES[m.key][0]}</b>: ${m.why}.</span></li>`).join('')}
      <li class="gv-tot"><span class="gv-cx">${fmt0(P.seats)}</span><span>${P.clamped==='min'?`Never fewer than ${GV_SEAT_MIN} seats. `:P.clamped==='max'?`Never more than ${fmt0(GV_SEAT_MAX)} seats: the chamber is full. `:''}Always an odd number, so that a vote cannot tie.</span></li>
    </ol>
    <p class="hint">As the population grows, parliament grows with it.${inactive.length?` Edicts that would change it: ${list(inactive.map(m=>'<b>'+POLICIES[m[0]][0]+'</b>'))}.`:''}</p>
  </section>
  <section class="section" aria-labelledby="gv-sys-h"><h2 class="h2" id="gv-sys-h">How members are chosen</h2>
    <p>${GV_SYS[P.sys][1]}</p>${gvReform(p)}${notes.length?`<ul class="gv-pnotes">${notes.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}
  </section>`;
}
function gvBudget(n,now){
  const g=gdp(n,now),spend=g*n.s.tax/100,b=budgetSorted(n),cur=esc(curPl(n)),med=gvBudMed(),has=med._n>0,people=Math.max(1,popNow(n,now)*1e6);
  const max=Math.max(b[0].pct,...(has?b.map(x=>med[x.k]||0):[0]))||1;
  const cmp=has?b.filter(x=>med[x.k]>0.5).map(x=>({x,r:x.pct/med[x.k]})).filter(o=>o.r>=1.5||o.r<=0.67).sort((p,q)=>Math.abs(Math.log(q.r))-Math.abs(Math.log(p.r))).slice(0,3):[];
  const from=BUDGET.some(x=>x[0]===S.gvFrom)?S.gvFrom:b[0].k,to=BUDGET.some(x=>x[0]===S.gvTo)?S.gvTo:b[b.length-1].k;S.gvFrom=from;S.gvTo=to;
  const plan=gvShiftPlan(n,from,to),c=mdCost(n,'budget'),ok=mdOk(n,'budget',now);
  const opts=v=>BUDGET.slice().sort((p,q)=>p[1].localeCompare(q[1])).map(([k,l])=>`<option value="${k}"${k===v?' selected':''}>${esc(l)}</option>`).join('');
  return `<div class="figs gv-figs gv-figs3">
    <div class="fig"><span class="lbl">Government spending</span><span class="fig-v">${fmtBig(spend)}</span><span class="fig-s">${cur} a year</span></div>
    <div class="fig"><span class="lbl">Per citizen</span><span class="fig-v">${fmt0(spend/people)}</span><span class="fig-s">${cur} a year</span></div>
    <div class="fig"><span class="lbl">Top priority</span><span class="fig-v">${b[0].name}</span><span class="fig-s">${b[0].pct.toFixed(1)}% of the budget</span></div>
  </div>
  <section class="section" id="gv-bud" aria-labelledby="gv-bud-h"><h2 class="h2" id="gv-bud-h">Budget</h2>
    <p class="hint bud-intro">Each department’s share of spending, and what it gets a year, in ${cur}.${has?` The mark on each bar is the median share among the ${med._n} other ${med._n===1?'nation':'nations'} of ${REGION}.`:''}</p>
    <ul class="bud gv-budl" aria-label="Budget by department">${b.map(x=>{const m=has?med[x.k]:null;return `<li title="${x.name}: ${x.pct.toFixed(1)}%, ${fmtBig(spend*x.pct/100)} ${cur}${m!=null?` · region median ${m.toFixed(1)}%`:''}"><span>${x.name}</span><span class="bar gv-bar"><i style="width:${(x.pct/max*100).toFixed(1)}%"></i>${m!=null?`<b class="gv-med" style="left:${(m/max*100).toFixed(1)}%" aria-hidden="true"></b>`:''}</span><span class="pct">${x.pct.toFixed(1)}%</span><span class="amt">${fmtBig(spend*x.pct/100)}</span></li>`;}).join('')}</ul>
    ${has?`<p class="gv-bkey hint"><i class="gv-bk-y"></i>your share <i class="gv-bk-m"></i>region median</p>`:''}
    ${cmp.length?`<ul class="gv-cmp">${cmp.map(o=>`<li><b>${o.x.name}</b>: ${o.r>=1.5?`${o.r>=10?'over ten times':fmt1(o.r)+'×'} the region’s median share`:`${Math.round(o.r*100)}% of the region’s median share`}.</li>`).join('')}</ul>`:has?'<p class="hint">Your spending is close to the region’s in every department.</p>':''}
    <p class="hint">Edicts move the budget. Defence spending makes the army stronger; the other departments change what the Statistics page reports, from doctors to police officers.</p>
  </section>
  <section class="section gv-shift" id="gv-shift" aria-labelledby="gv-shift-h"><h2 class="h2" id="gv-shift-h">Emergency budget</h2>
    <p class="hint">Move ${GV_SHIFT} points of spending from one department to another by decree, without waiting for an edict. It costs ${c} mandate, and the two departments’ own scores move by one.</p>
    ${S.gvBudMsg?`<p class="war-msg" role="status">${esc(S.gvBudMsg)}</p>`:''}
    <div class="gv-shift-row"><label class="lbl" for="gv-from">From<select class="input" id="gv-from">${opts(from)}</select></label><span class="gv-arrow" aria-hidden="true">→</span><label class="lbl" for="gv-to">To<select class="input" id="gv-to">${opts(to)}</select></label></div>
    <p class="gv-shift-pv" aria-live="polite">${plan&&plan.cap?esc(gvCapText(to)):plan?`${gvBudName(from)} ${pctS(plan.fromA)} → ${pctS(plan.fromB)}; ${gvBudName(to)} ${pctS(plan.toA)} → ${pctS(plan.toB)}.${plan.part?` ${gvBudName(to)} is near its cap, so it takes ${plan.pts} of the ${GV_SHIFT} points.`:''}${Object.keys(plan.e).length?' '+gvFxText(plan.e)+'.':''}`:from===to?'Choose two different departments.':`${gvBudName(from)} has nothing left to give.`}</p>
    <div class="row"><button type="button" class="btn" data-act="gv-shift"${ok&&plan&&!plan.cap?'':' disabled'}>Shift by decree ${gvCost(c)}</button>${ok?'':`<span class="hint">${esc(mdShort(n,'budget',now))}</span>`}</div>
  </section>
  ${gvTaxSection(n,now,g,b,cur)}`;
}
/* the tax decree (gvTax): both ways side by side, each with what it would do */
function gvTaxSection(n,now,g,b,cur){
  const c=mdCost(n,'tax'),ok=mdOk(n,'tax',now),t0=gvTaxNow(n,now),none=b.filter(x=>x.pct<0.05);
  /* each part of a row is a text of its own, so the French swap can match it (a whole row would never match a pattern) */
  const way=dir=>{const p=gvTaxPlan(n,dir,now),wait=gvTaxWait(n,now,dir),lbl=dir<0?'Cut':'Raise',hd=dir<0?'Tax cut':'Tax rise';
    if(!p||p.stop)return `<li class="gv-tax-w"><p class="gv-tax-pv"><b>${hd}</b> <span>${esc(gvTaxStopText(dir,p&&p.cap).replace(/ Nothing changes.*$/,''))}</span></p><button type="button" class="btn" data-act="gv-tax" data-v="${dir}" disabled>${lbl} by decree ${gvCost(c)}</button></li>`;
    const pt=gvTaxPart(p);
    return `<li class="gv-tax-w"><p class="gv-tax-pv"><b>${hd}</b> <span>from ${pctS(p.t0)} to ${pctS(p.t1)}</span>${p.part?` <span>(${p.d} points: as far as a decree goes)</span>`:''}. <span>Spending ${fmtBig(g*p.t0/100)} → ${fmtBig(g*p.t1/100)} ${cur} a year${pt?`, every department ${pt}`:''}.</span> ${gvFxHtml(p.e)}.${wait?` <span class="gv-tax-wt">${esc(gvTaxWaitText(n,now,dir))}</span>`:''}</p>
      <button type="button" class="btn" data-act="gv-tax" data-v="${dir}"${ok&&!wait?'':' disabled'}>${lbl} by decree ${gvCost(c)}</button></li>`;};
  return `<section class="section gv-tax" id="gv-tax" aria-labelledby="gv-tax-h"><h2 class="h2" id="gv-tax-h">Tax decree</h2>
    <p class="hint">Cut or raise income tax by decree, for ${c} mandate. A cut takes 3 points below 40%, 5 from 40% to 60% and 8 above 60%: one every 3 days, or as often as your mandate allows while income tax is above ${TX_GROW}%. A rise takes ${GV_TAX} points, once a week.</p>
    <p class="hint">Every department keeps its share of the budget, so each one’s money changes by the same part. Income tax is now ${pctS(t0)}, and eases back toward ${DRIFT_TO.tax}% over the weeks after any change, twice as fast above ${TX_GROW}%.</p>
    ${txFinLine(n)}
    ${S.gvTaxMsg?`<p class="war-msg" role="status"><span>${esc(S.gvTaxMsg)}</span>${S.gvTaxFx?' '+gvFxHtml(S.gvTaxFx)+'.':''}</p>`:''}
    <ul class="gv-tax-l" aria-live="polite">${way(-1)}${way(1)}</ul>
    ${none.length?`<p class="hint">${list(none.map(x=>esc(x.name)))} ${none.length===1?'has':'have'} no share, so ${none.length===1?'it stays':'they stay'} at nothing either way.</p>`:''}
    ${ok?'':`<p class="hint">${esc(mdShort(n,'tax',now))}</p>`}
  </section>`;
}
/* the policies in force, by the topic of the edicts that enact them */
let gvTopicMemo=null;
function gvPolTopic(k){
  if(!gvTopicMemo){const cnt={};gvTopicMemo={};
    for(const is of Object.values(ISSUE_BY_ID)){if(!is||!Array.isArray(is.o))continue;for(const o of is.o){const p=o&&o.e&&typeof o.e==='object'&&o.e.p;if(!p||typeof p!=='object')continue;for(const pk of Object.keys(p))if(p[pk]){const c=cnt[pk]=cnt[pk]||{};c[is.c]=(c[is.c]||0)+1;}}}
    for(const pk of Object.keys(cnt)){const c=cnt[pk];gvTopicMemo[pk]=Object.keys(c).sort((a,b)=>c[b]-c[a]||a.localeCompare(b))[0];}}
  return gvTopicMemo[k]||'other';
}
function gvPolSrc(n,k){
  const ps=n.pso&&n.pso[k];if(ps)return {t:ps[0],src:ps[1]};
  const A=n.answered||[];
  for(let i=A.length-1;i>=0;i--){const a=A[i];if(a.o<0)continue;const is=ISSUE_BY_ID[a.id],o=is&&is.o[a.o],p=o&&o.e&&o.e.p;if(p&&p[k])return {t:a.t,src:a.id};}
  return null;
}
function gvSrcText(n,s){
  if(!s)return 'In force since before the current records.';
  if(s.src==='d')return `Restored by decree, ${fmtDate(s.t)}.`;
  const is=s.src&&ISSUE_BY_ID[s.src];
  if(is)return `Enacted by the edict “${esc(fill(is.t,n,{}))}”, ${fmtDate(s.t)}.`;
  return `In force since ${fmtDate(s.t)}.`;
}
function gvPolFx(k,n){
  if(RES_POL[k])return 'Changes output: '+Object.keys(RES_POL[k]).map(r=>{const m=lawRes(n,k,r);return `${resName(r)} ${m>1?'+':'−'}${lawPct(m)}%`;}).join(', ')+'.';
  if(NB_BOOST[k])return 'Boosts one of your buildings, while it works.';
  if(WAR_POLICIES.includes(k))return 'Changes the strength of your army or your defences.';
  if(/\d+%/.test(POLICIES[k][1]))return POLICIES[k][1];
  return '';
}
function gvPolCard(n,k){
  const fx=gvPolFx(k,n),cf=conflictsOf(k).filter(c=>POLICIES[c]);
  return `<div class="pol" id="pol-${k}"><b>${POLICIES[k][0]}</b><span>${POLICIES[k][1]}</span>
    ${fx?`<span class="chip gv-fx" title="${esc(fx)}">Game effect</span>`:''}
    <span class="gv-src">${gvSrcText(n,gvPolSrc(n,k))}</span>
    ${cf.length?`<span class="gv-cf">Cannot stand beside ${list(cf.map(c=>POLICIES[c][0]))}.</span>`:''}
    ${repealCtl(k)}</div>`;
}
function gvRestoreCtl(n,k,now){
  const c=mdCost(n,'restore'),cf=conflictsOf(k).filter(x=>n.policies[x]&&POLICIES[x]);
  if(S.gvAsk===k)return `<div class="pol-conf"><p><b>Restore ${esc(POLICIES[k][0])} by decree?</b> It costs ${c} mandate, 1 happiness and 1 political freedom${mdOne(n)?', and 1 more political freedom under one-person rule':''}.${cf.length?` It would end ${list(cf.map(x=>POLICIES[x][0]))}.`:''}</p><div class="row"><button type="button" class="btn solid small-btn" data-act="gv-restore" data-k="${esc(k)}">Restore it</button><button type="button" class="btn ghost small-btn" data-act="gv-restore-no">Leave it</button></div></div>`;
  const ok=mdOk(n,'restore',now);
  return `<button type="button" class="linkish small" data-act="gv-restore-ask" data-k="${esc(k)}"${ok?'':` disabled title="${esc(mdShort(n,'restore',now))}"`}>Restore… ${gvCost(c)}</button>`;
}
function gvLaws(n,now){
  const pols=Object.keys(n.policies).filter(k=>POLICIES[k]),total=Object.keys(POLICIES).length,by={},tot={};
  for(const k of Object.keys(POLICIES)){const t=gvPolTopic(k);tot[t]=(tot[t]||0)+1;}
  for(const k of pols){const t=gvPolTopic(k);(by[t]=by[t]||[]).push(k);}
  const topics=ISSUE_TOPICS.concat([['other','Other matters']]).filter(([t])=>by[t]),recent=gvRecent(n,now);
  return `<section class="section" id="gov-pols" aria-labelledby="gov-pols-h"><h2 class="h2" id="gov-pols-h">Policies</h2>
    <p class="gv-count"><b>${pols.length}</b> of ${total} policies in force${topics.length?`, across ${topics.length} ${topics.length===1?'topic':'topics'}`:''}.</p>
    ${repealIntro(n)}
    ${pols.length?topics.map(([t,l])=>`<h3 class="gv-th">${esc(l)} <span>${by[t].length} of ${tot[t]}</span></h3><div class="pols">${by[t].sort((a,b)=>POLICIES[a][0].localeCompare(POLICIES[b][0])).map(k=>gvPolCard(n,k)).join('')}</div>`).join('')
      :`<div class="empty"><p class="empty-h">No major policies yet</p><p>Some edicts enact or repeal a policy. They will appear here.</p><div class="empty-act"><button class="btn ghost" data-act="go" data-v="issues">Open your edicts</button></div></div>`}
  </section>
  ${recent.length?`<section class="section" id="gv-recent" aria-labelledby="gv-recent-h"><h2 class="h2" id="gv-recent-h">Repealed this week</h2>
    <p class="hint">A policy that went in the last seven days, by edict or by decree, can be brought back by decree.</p>
    <ul class="gv-rec-l">${recent.map(([k,t,how])=>`<li><div><b>${POLICIES[k][0]}</b><span class="hint">${how==='d'?'Repealed by decree':how==='e'?'Repealed by edict':'Ended'} ${rel(t)}</span></div>${gvRestoreCtl(n,k,now)}</li>`).join('')}</ul></section>`:''}`;
}
/* the page: five tabs, every pane drawn, one shown */
function govView(now){
  const n=S.nation;if(!n)return '';
  const t=GV_TABS.some(x=>x[0]===GV.tab)?GV.tab:'overview';GV.tab=t;
  const st=gvBriefState(n,now),cab=cabOf(n),plot=PF_KEYS.some(pf=>cab[pf]&&cab[pf].lo<20),pols=Object.keys(n.policies).filter(k=>POLICIES[k]).length;
  const badge={cabinet:!st.done||plot?`<i class="gv-dot" title="${!st.done?'A briefing is waiting':'A minister is plotting'}"></i>`:'',parliament:`<span class="gv-tab-n">${fmt0(gvSeatCount(n,now).seats)}</span>`,laws:`<span class="gv-tab-n">${pols}</span>`,parties:ptyBadge(n)};
  const panes={overview:gvOverview,cabinet:gvCabinet,parliament:gvParliament,parties:ptyPane,budget:gvBudget,laws:gvLaws,actions:gvActions};
  return `<header class="vh"><p class="eyebrow">Treasury</p><h1>Government</h1><p>Your cabinet, your parliament, where the money goes, and the laws that define ${esc(theName(n))}. Edicts shift them all; your mandate lets you act between edicts.</p></header>
  <div class="gv" id="gv" data-tab="${t}">
    <div class="gv-tabs" role="tablist" aria-label="Government">${GV_TABS.map(([k,l])=>`<button type="button" role="tab" id="gv-tab-${k}" class="gv-tab${k===t?' on':''}" data-act="gv-tab" data-v="${k}" aria-selected="${k===t}" aria-controls="gv-p-${k}" tabindex="${k===t?0:-1}">${l}${badge[k]||''}</button>`).join('')}</div>
    ${GV_TABS.map(([k])=>`<div class="gv-pane" id="gv-p-${k}" data-gv="${k}" role="tabpanel" aria-labelledby="gv-tab-${k}">${panes[k](n,now)}</div>`).join('')}
  </div>`;
}
/* another nation's cabinet, as its visitors see it: names and offices, not loyalty or skill */
function gvPublicCabinet(x){
  const n=x.n,cab=cvCabOf(x),named=!!n.ruler;
  return `<section class="section gv-pub" aria-labelledby="gv-pub-h"><h2 class="h2" id="gv-pub-h">Cabinet</h2>
    <p class="hint">Who runs ${esc(n.name)}. How loyal and how able they are is kept from foreign eyes.</p>
    <ul class="gv-pub-l">
      <li class="gv-pub-lead" style="--pc:${ptInk(n)||'var(--cv-lead)'}">${cvMed(ptLead(n,{cls:'cv-med-s'}))}<div><span class="gv-pub-pf">Head of government</span><b>${esc(n.leader||'Leader')}${named?' '+esc(n.ruler):''}${ptNick(n)?` <i class="pt-nk">${esc(ptNick(n))}</i>`:''}</b></div></li>
      ${PF_KEYS.map(pf=>{const m=cab[pf];return `<li style="--pc:var(--cv-${pf})">${m?cvMed(ptMin(n,pf,m,Date.now(),{cls:'cv-med-s'})):cvMed({cls:'cv-med-s',vac:1})}<div><span class="gv-pub-pf">${esc(PF[pf][2])}</span><b>${m?esc(m.nm):'Vacant'}</b>${m&&m.t?`<span class="hint">since ${cvDay(m.t)}</span>`:''}</div></li>`;}).join('')}
    </ul>
  </section>`;
}
/* Potentia uses fixed scales, so a nation's level does not depend on its neighbours.
   Rarity is assigned separately from the current regional ranking. */
function potentiaParts(x,now){
  const n=x.n,s=n.s,v=k=>clamp(Number(s[k])||0,0,100),scale=(v,unit)=>Math.log1p(Math.max(0,v)/unit)*35;
  return {
    Military:scale(armyPower(n)*10,10)*0.8+v('mil')*0.2,
    Economy:(v('wealth')*2+v('econ')+scale(devOf(x.id),5))/4,
    Knowledge:(v('edu')+v('sci'))/2,
    Society:(v('health')+v('happy')+v('safety')+(100-v('crime'))+(100-v('corrupt')))/5,
    Influence:(v('culture')+v('tour'))/2,
    Scale:(scale(popNow(n,now),5)+scale(areaOf(x.id),AREA_PER_HEX*5))/2
  };
}
function potentiaLevel(x,now,parts){
  if(!x.n.npc&&!(x.n.answered||[]).some(a=>a.o>=0))return 1;
  const p=parts||potentiaParts(x,now);
  return Math.max(1,Math.round((p.Military*.25+p.Economy*.25+p.Knowledge*.15+p.Society*.15+p.Influence*.1+p.Scale*.1)*8));
}
/* Calculate each breakdown once per render. The existing pass cache is cleared on a save or new records,
   so ranks cannot outlive the state they describe. Sorting once also avoids rescanning every nation per row. */
function potentiaSnapshot(all,now){
  const make=()=>{
    const scores=new Map(),parts=new Map(),ranks=new Map();
    for(const x of all){const p=potentiaParts(x,now);parts.set(x.id,p);scores.set(x.id,potentiaLevel(x,now,p));}
    const sorted=all.slice().sort((a,b)=>scores.get(b.id)-scores.get(a.id));
    let previous=null,rank=0;
    sorted.forEach((x,i)=>{const v=scores.get(x.id);if(i===0||v!==previous)rank=i+1;ranks.set(x.id,rank);previous=v;});
    return {scores,parts,ranks};
  };
  return PASS.m?passGet('potentia','',make):make();
}
function potentiaStanding(x,all,now,snapshot){
  const data=snapshot||potentiaSnapshot(all,now),level=data.scores.get(x.id),rank=data.ranks.get(x.id),n=all.length;
  const bands=[['Legendarius','#a7710a',.05],['Epicus','#8850a6',.20],['Rarus','#3975ae',.45],['Insignis','#477b48',.75],['Communis','#777',1]];
  const band=bands.find(b=>rank<=Math.max(1,Math.ceil(n*b[2])))||bands[4];
  return {level,rank,n,name:band[0],color:band[1]};
}
function potentiaBadge(x,all,now,snapshot){
  /* the Military part grows with the brigades, so a classified army keeps it to itself (bug VIT-P7R4W) */
  const data=snapshot||potentiaSnapshot(all,now),p=potentiaStanding(x,all,now,data),parts=data.parts.get(x.id),detail=Object.entries(parts).map(([k,v])=>k==='Military'&&armyHid(x,now)?'Military classified':k+' '+Math.round(v*8)).join(' · ');
  const title=`Potentia ${p.level} — ${p.name}. Rank ${p.rank} of ${p.n} in ${REGION}. ${detail}.`;
  return `<span class="potentia-badge" style="--potentia:${p.color}" title="${esc(title)}" aria-label="${esc(title)}">Potentia <b>${p.level}</b> <span>${p.name}</span></span>`;
}
/* the foreign missions a nation hosts (emHosts): how many, and among equals the higher levels first */
function statVal(k,x,now){if(k==='host'){const e=emHostOf(x.id);return e.c+e.l/1000;}return k==='potentia'?potentiaLevel(x,now):k==='dev'?devOf(x.id):k==='army'?armyPower(x.n)*10:k==='area'?areaOf(x.id):k==='pop'?popNow(x.n,now):k==='wealth'?avgIncome(x.n,x.id):k==='gdp'?gdp(x.n,now,x.id):x.n.s[k];}
function statFmt(k,x,now){if(k==='host'){const c=emHostOf(x.id).c;return c?c+(c===1?' mission':' missions'):'None';}if(k==='potentia')return potentiaLevel(x,now).toLocaleString('en-US');if(k==='wealth')return fmt0(avgIncome(x.n,x.id));if(k==='gdp')return fmtBig(gdp(x.n,now,x.id));if(k==='dev'&&!areaOf(x.id))return 'Not yet settled';if(k==='army')return brig(x.n);if(k==='dev'){const v=devOf(x.id);return v+(v===1?' building':' buildings');}if(k==='area'){const a=areaOf(x.id);return a?a.toLocaleString('en-US')+' km²':'Not yet settled';}return fmtVal(k,x.n,now);}
/* Census trends: the snapshots each record keeps (n.hist every few hours, the last 90; an NPC's _hist) give the
   20 scores and population back in time, so the Census can show a week's change, a sparkline, rank moves and
   a rank history. Area, buildings, army and GDP are not in the snapshots and show no trend.
   Average Income is money, so its past is the income of that moment (cenPast: Prosperity with what lay beyond it, the
   prosperity multiplier and Productivity), never the Prosperity score itself, which read "▲ 22,602.6" a week beside an
   income of 22,651 (until 1 January 2027). Its change is in per cent, like the population's (cenPct). */
const CEN_WEEK=7*DAY,CEN_SN=new WeakMap();
function cenTracked(k){return k==='pop'||STAT_KEYS.includes(k);}
function cenSnaps(x){
  const n=x.n,src=n.npc?n._hist:n.hist;if(!Array.isArray(src)||!src.length)return [];
  const c=CEN_SN.get(src);if(c&&c.len===src.length)return c.r;
  const r=[];for(const h of src){if(!h||!isFinite(h.t)||!h.s)continue;const s={};
    if(Array.isArray(h.s)){if(h.s.length!==STAT_KEYS.length)continue;STAT_KEYS.forEach((k,j)=>{s[k]=+h.s[j];});}else STAT_KEYS.forEach(k=>{s[k]=+h.s[k];});
    s.pop=n.npc?npcPop(n,h.t):+h.p;r.push({t:h.t,s,w:h.w,e:h.e,q:h.q});}
  r.sort((a,b)=>a.t-b.t);CEN_SN.set(src,{len:src.length,r});return r;}
function cenPct(k){return k==='pop'||k==='wealth';}
/* scale k at snapshot h of nation x, in the units the Census shows now */
function cenPast(k,x,h){const v=h.s[k];return k==='wealth'&&isFinite(v)?histIncome(x.n.npc?{s:h.s,q:prodOf(x.n,h.t)}:h,prosperOf(x.n,x.id)):v;}
function cenAt(k,x,t){let b=null;for(const h of cenSnaps(x)){if(h.t>t)break;b=h;}const v=b&&cenPast(k,x,b);return b&&isFinite(v)?v:null;}
/* the moment to compare with: a week ago, or the oldest snapshot if the record is younger (but at least a day old) */
function cenAgo(x,now){const H=cenSnaps(x).filter(h=>h.t<now);if(!H.length)return null;const w=now-CEN_WEEK;if(H[0].t<=w)return w;return H[0].t<=now-DAY?H[0].t:null;}
function cenRankAt(k,y,all,t){const v=cenAt(k,y,t);if(v==null)return 0;return 1+all.filter(x=>{const u=cenAt(k,x,t);return u!=null&&u>v+1e-9;}).length;}
function cenDelta(k,x,now){if(!cenTracked(k))return null;const t=cenAgo(x,now);if(t==null)return null;const p=cenAt(k,x,t),c=statVal(k,x,now);if(p==null||!isFinite(c))return null;
  const d=cenPct(k)?(p>0?(c/p-1)*100:0):c-p,days=Math.max(1,Math.round((now-t)/DAY));return {d,days,good:Math.abs(d)<0.05?0:(d>0)===(STATS[k].g>=0)?1:-1};}
function cenTrend(k,x,now){const q=cenDelta(k,x,now);if(!q)return '';const a=Math.abs(q.d),txt=a<0.05?'no change':(q.d>0?'▲ ':'▼ ')+(cenPct(k)?fmt1(a)+'%':fmt1(a));
  return `<span class="cen-tr ${q.good>0?'up':q.good<0?'down':'flat'}" title="Change over the last ${q.days} day${q.days===1?'':'s'}">${txt}</span>`;}
function cenSpark(k,x,now){if(!cenTracked(k))return '';const P=cenSnaps(x).filter(h=>h.t<now&&isFinite(h.s[k])).map(h=>cenPast(k,x,h));const c=statVal(k,x,now);if(isFinite(c))P.push(c);if(P.length<3)return '';
  const lo=Math.min(...P),hi=Math.max(...P),sp=hi-lo||1,W=56,Hh=14,pts=P.map((v,i)=>`${(i/(P.length-1)*W).toFixed(1)},${(Hh-1-(v-lo)/sp*(Hh-2)).toFixed(1)}`).join(' ');
  return `<svg class="cen-sp" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" aria-hidden="true"><polyline points="${pts}"/></svg>`;}
function cenMove(k,y,all,now){if(!cenTracked(k))return '';const t=cenAgo(y,now);if(t==null)return '';const a=cenRankAt(k,y,all,t),b=cenRankOf(k,y,all,now);if(!a||!b||a===b)return '';
  return `<span class="cen-mv ${b<a?'up':'down'}" title="Was #${a} ${Math.max(1,Math.round((now-t)/DAY))} days ago">${b<a?'↑':'↓'}${Math.abs(a-b)}</span>`;}
function cenRankHist(k,me,all,now){if(!cenTracked(k)||!me)return '';const H=cenSnaps(me).filter(h=>h.t<now);if(H.length<2)return '';
  const step=Math.max(1,Math.ceil(H.length/24)),T=H.filter((h,i)=>i%step===0).map(h=>h.t);
  const pts=T.map(t=>({t,r:cenRankAt(k,me,all,t)})).filter(p=>p.r>0);const r0=cenRankOf(k,me,all,now);if(r0)pts.push({t:now,r:r0});if(pts.length<2)return '';
  const W=280,Hh=70,t0=pts[0].t,span=Math.max(1,now-t0),mx=Math.max(2,...pts.map(p=>p.r)),X=t=>((t-t0)/span*(W-8)+4).toFixed(1),Y=r=>(6+(r-1)/(mx-1)*(Hh-12)).toFixed(1);
  const best=Math.min(...pts.map(p=>p.r)),days=Math.max(1,Math.round(span/DAY)),f=pts[0].r,l=pts[pts.length-1].r;
  return `<figure class="cen-rh"><figcaption class="hint">Your rank over the last ${days} day${days===1?'':'s'}: from #${f} to #${l}${best<Math.min(f,l)?`, best #${best}`:''}.</figcaption>
    <svg viewBox="0 0 ${W} ${Hh}" width="100%" height="${Hh}" role="img" aria-label="Rank from #${f} to #${l}"><text x="${W-2}" y="10" text-anchor="end">#1</text><text x="${W-2}" y="${Hh-2}" text-anchor="end">#${mx}</text><polyline points="${pts.map(p=>X(p.t)+','+Y(p.r)).join(' ')}"/><circle cx="${X(now)}" cy="${Y(l)}" r="3"/></svg></figure>`;}
/* The same factors used by armyRaw and the economy, shown before rounding to whole brigades. */
function armyCensusMath(n){
  const e=econOf(n);if(!e)return '<p class="hint">Army details are unavailable until the nation has settled on the map.</p>';
  const E=economy(),i=E.byDoc.get(n);if(i===undefined)return '';
  const a=cityState(E.T).agg[i],cf=cabFx(n),tot=BUDGET.reduce((v,[k])=>v+(n.budget[k]||0),0)||1,def=(n.budget.defence||0)/tot*100;
  const q=r=>{const v=Math.min(E.ratio[r][i],1.5);return pol(n).strategicReserves&&v<1?v+(1-v)/2:v;};
  const supplies=0.8+0.13*q('iron')+0.07*q('oil'),build=1+a.army,transport=1+(a.transportArmy||0),cabinet=1+cf.army,munitions=1+((E.wr3&&E.wr3.army[i])||0);
  const id=E.T.list[i].id,now=Date.now(),alliance=typeof alFx==='function'?1+(alFx(id).army||0):1,research=typeof rsFxN==='function'?1+(rsFxN(n).army||0):1;
  const order=typeof asmOrderFor==='function'?asmOrderFor(id,now):null,assembly=1+((order&&order.army)||0),rations=typeof ratSteps==='function'?1+RAT.k*ratSteps(n,now):1;
  const fleeting=typeof flFx==='function'&&!(typeof flOff0!=='undefined'&&flOff0)?1+(flFx(id,n,typeof flNow==='function'?flNow():now).army||0):1;
  const other=e.army/(supplies*build*transport*cabinet*munitions*alliance*research*assembly*rations*fleeting),num=v=>Number(v).toLocaleString('en-US',{maximumFractionDigits:4}),pct=v=>num(v*100)+'%';
  const factors=[['Population (millions), square root',Math.sqrt(Math.max(0.1,popNow(n)))],['Military score',0.4+1.2*n.s.mil/100],['Defence budget ('+num(def)+'% of budget)',0.6+def/15],['Science score',0.85+n.s.sci/300],['Military policies',armyMult(n)/ecArmy(n)],...(ecArmy(n)<1?[['Call-up years (a hollow class)',ecArmy(n)]]:[]),['Iron and oil supplies',supplies],['Buildings ('+pct(a.army)+')',build],['Transport network',transport],['Cabinet and provincial officials',cabinet],['Munitions',munitions],['Alliance',alliance],['National research',research],['Assembly orders',assembly],['Field rations',rations],['Fleeting finds',fleeting],['Other effects',other],['Joint training',1+(e.drill||0)]];
  return `<details class="cen-army-math"><summary>How your brigades are calculated</summary><p class="hint">Multiply these factors, then multiply by 10 and round to the nearest brigade (minimum 1). Figures below are rounded for display.</p><dl class="mp-dl">${factors.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>× ${num(value)}</dd></div>`).join('')}<div><dt>Army</dt><dd>${brig(n)}</dd></div></dl><p class="hint">Working buildings and their upgrades all count towards army strength, with no ceiling. Captured cities count for their current holder. Attacks and defence can have additional situational modifiers.</p></details>`;
}
function censusView(now){
  const all=allNations(),sel=S.censusKey,me=all.find(x=>x.me),N=all.length;
  const power=potentiaSnapshot(all,now),value=(k,x)=>k==='potentia'?power.scores.get(x.id):statVal(k,x,now);
  /* a classified army (armyHid, bug VIT-P7R4W) has no figure and no rank: the Army scale is ranked, measured and led
     among the armies the reader may see, and the classified ones stand at the foot of its list. So does the GDP of a
     classified economy (ecoHid) */
  const clsOf1=f=>{const c=new Set(all.filter(x=>f(x,now)).map(x=>x.id));return {c,open:all.filter(x=>!c.has(x.id))};},clsK={army:clsOf1(armyHid),gdp:clsOf1(ecoHid)};
  const hid=(k,x)=>!!clsK[k]&&clsK[k].c.has(x.id),seen=k=>clsK[k]?clsK[k].open:all,shown=(k,x)=>hid(k,x)?CLS_BAR_IN:statFmt(k,x,now);
  /* observing a region (OBS) nobody is "me": each scale shows the nation at its top instead */
  const ref=k=>me||seen(k).filter(x=>cenHas(k,x)).reduce((b,x)=>!b||value(k,x)>value(k,b)?x:b,null)||seen(k)[0]||all[0];
  const rankOf=(k,y)=>k==='potentia'?potentiaStanding(y,all,now,power).rank:hid(k,y)?0:cenRankOf(k,y,seen(k),now),rank=k=>me&&hid(k,me)?'Classified':me?(k==='potentia'?rankWords(rankOf(k,me),N,false):cenRankText(k,me,seen(k),now))+cenMove(k,me,seen(k),now):hid(k,ref(k))?`Every ${k==='gdp'?'economy':'army'} is classified`:'Led by '+esc(ref(k).n.name);
  const maxOf=k=>Math.max(1e-9,...seen(k).map(x=>value(k,x)));
  const wOf=(k,x)=>hid(k,x)?0:k==='potentia'||k==='pop'||k==='area'||k==='army'||k==='dev'||k==='host'||k==='wealth'||k==='gdp'?value(k,x)/maxOf(k)*100:x.n.s[k];
  const barW=k=>wOf(k,ref(k));
  const cmp=me&&S.censusCmp?all.find(x=>x.id===S.censusCmp&&!x.me):null;
  const pick=me&&N>1?`<p class="cen-pick"><label for="cen-cmp">Compare with</label> <select id="cen-cmp"><option value="">No one</option>${all.filter(x=>!x.me).sort((a,b)=>a.n.name.localeCompare(b.n.name)).map(x=>`<option value="${esc(x.id)}"${cmp&&cmp.id===x.id?' selected':''}>${esc(x.n.name)}</option>`).join('')}</select></p>`:'';
  const scales=CENSUS_GROUPS.reduce((a,g)=>a+g[1].length,0);
  const groups=CENSUS_GROUPS.map(([g,keys])=>`<div class="cen-group"><h2 class="lbl-h">${g}</h2>${keys.map(k=>`<button class="cen-row${k===sel?' on':''}" id="cen-${k}" data-act="census" data-k="${k}" aria-pressed="${k===sel}"><span class="cen-n">${cenName(k)}${me&&!hid(k,me)?`<span class="cen-tl">${cenSpark(k,me,now)}${cenTrend(k,me,now)}</span>`:''}</span><span class="bar"><i style="width:${clamp(barW(k),0,100).toFixed(1)}%"></i>${cmp&&cenHas(k,cmp)&&!hid(k,cmp)?`<b class="cen-mk" style="left:${clamp(wOf(k,cmp),0,100).toFixed(1)}%"></b>`:''}</span><span class="cen-v">${shown(k,ref(k))}${cmp?`<small class="cen-cv">${esc(cmp.n.name)}: ${shown(k,cmp)}</small>`:''}</span><span class="cen-r">${rank(k)}</span></button>`).join('')}</div>`).join('');
  const sorted=seen(sel).slice().sort((a,b)=>value(sel,b)-value(sel,a)).concat(all.filter(x=>hid(sel,x)).sort((a,b)=>a.n.name.localeCompare(b.n.name)));
  /* a figure with a unit (or the Power badge) stands under the nation's name, not beside it (bug VIT-SCEGA) */
  const two=['potentia','gdp','wealth','pop','area','army','dev','host'].includes(sel)?' br-two':'';
  const nCls=clsK[sel]?clsK[sel].c.size:0,clsW=sel==='gdp'?['economy','economies']:['army','armies'],clsNote=nCls?` ${nCls===1?'One nation keeps its '+clsW[0]:fmt0(nCls)+' nations keep their '+clsW[1]} classified: ${nCls===1?'it stands':'they stand'} at the foot of the list, without a rank.`:'';
  const unit=sel==='potentia'?'A combined level for military, economy, knowledge, society, influence and scale. Rarity reflects regional rank; tied nations share a rank.':sel==='gdp'?'Gross domestic product: what the whole nation produces in a year, in its own currency. It is the average income times the population, the same figure as Economic output in the factbook.'+clsNote:sel==='wealth'?'Average annual income per person, in each nation’s own currency. It follows the prosperity score, trade, buildings and the cabinet.':sel==='pop'?'Current population.':sel==='army'?'Brigades, from population, the military score, defence spending and technology.'+clsNote:sel==='area'?`Land held, in square kilometres. Each hex of the map is ${AREA_PER_HEX.toLocaleString('en-US')} km².`:sel==='dev'?'Completed buildings in the cities each nation holds, wonders included.':sel==='host'?'Open missions other players keep in the nation. Among equals, the one with the higher levels comes first. The leader is the region’s diplomatic capital, and every foreign mission brings its host goods.':sel==='tax'?'Average income tax rate.':'Index from 0 to 100.';
  return `<header class="vh"><p class="eyebrow">Office of Statistics</p><h1>Census</h1><p>${me?`How ${esc(me.n.name)} measures up across ${scales} scales, ranked against the ${N} nations of ${REGION}.`:`How the ${N} nations of ${REGION} measure up across ${scales} scales, with the nation at the top of each.`} Select a scale to see the regional ranking.</p></header>
  <div class="census">
    <div>${pick}${groups}</div>
    <div class="cen-side">${wrlTile(now)}
    <aside class="board" id="board" aria-live="polite">
      <button class="linkish small board-back" data-act="census-back">↑ Back to all scales</button>
      <p class="eyebrow">Regional ranking</p>
      <h2>${STATS[sel].r}</h2>
      <p class="board-s">${cenName(sel)}. ${unit}${STATS[sel].g<0?' Lower is better.':''}</p>
      ${sel==='army'&&me?armyCensusMath(me.n):''}${cenRankHist(sel,me,seen(sel),now)}
      <ol class="br-list">${sorted.map((x,i)=>`<li class="br${two}${x.me?' me':''}${cmp&&cmp.id===x.id?' cmp':''}"><span class="br-r">${rankOf(sel,x)||'—'}${hid(sel,x)?'':cenMove(sel,x,seen(sel),now)}</span><span class="mflag">${flagSVG(x.n.flag,'Flag of '+x.n.name)}</span><span>${x.me?`<b>${esc(x.n.name)}</b>`:`<button class="linkish" data-act="visit" data-id="${esc(x.id)}">${esc(x.n.name)}</button>`}</span><span class="br-v">${sel==='potentia'?potentiaBadge(x,all,now,power):shown(sel,x)}${sel==='wealth'||sel==='gdp'&&!hid(sel,x)?' '+esc(curPl(x.n)):''}</span></li>`).join('')}</ol>
    </aside></div>
  </div>${idHonoursCensus(all)}${cuCensus(me)}${fpCensus(all)}`;
}

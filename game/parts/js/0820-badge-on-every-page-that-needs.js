/* ───────── a badge on every page that needs the player ─────────
   Each page of the menu shows a number when something there waits on the player, and a small dot when there is news
   on it since the player last had it open. The number counts the page's own state, which goes once it is dealt with
   (crates to open, an offer, invitation or gift to answer, a vote to cast, today's cabinet briefing, a landing site or
   a city to found, disloyal governors, explorers' reports to hear), plus the bell's "needs you" news for that page
   (BELL_ACT: war, a seized hex, a covert result, a blockade) that came after the player last left it. Any other news
   in the bell for a page (a finished building, an achievement, today's Dispatch) is the dot, which Settings ›
   Notifications can turn off (NTF.nvd). When each page was last left is kept on this device, per nation
   (statehood.navSeen.<id>); a nation first seen here starts from now, so old news is not raised again. A new player
   still on the charter is not shown the daily briefing. The figures are worked out at most every 4 s (the tick asks
   every second) and again after any change to the nation or page. */
const NVX={cur:null,seen:null,ver:0,memo:null};
/* bell kinds a page's own state already counts (or another badge does). Digs, expeditions and land were here too until
   13 Dec 2026, which dropped every notice of those kinds on every page (a land deal offered, a neighbour's land lapsing,
   a joint dig, an Outfitter upgrade done): the one notice of theirs a page's state counts is matched by nvxDup instead */
const NVX_STATE=new Set(['msg','gift','alli']);
/* notices dated the moment they are asked for (a wonder's "phase complete", until the next save raises the phase), so
   they would come back as new after every visit; their rewards are dated */
const NVX_NOW=new Set(['wnd','lth','dam','hal','gws']);
/* the bell's notices a page's own state already counts, as kind|time (the diggers back, a land deal offered…): told
   once, by the state. Later parts add theirs */
function nvxDup(n,now){const o=new Set();try{for(const d of n.dig||[])if(d.t1<=now)o.add('dig|'+d.t1);}catch(e){}return o;}
const nvxKey=id=>'statehood.navSeen.'+id;
function nvxSeen(){
  const id=String(myId()||'');
  if(!NVX.seen||NVX.seen.id!==id){let d=null;try{d=JSON.parse(localStorage.getItem(nvxKey(id))||'null');}catch(e){d=null;}
    const ok=!!(d&&typeof d==='object'&&typeof d.t0==='number'&&isFinite(d.t0)&&d.p&&typeof d.p==='object'&&!Array.isArray(d.p));
    NVX.seen={id,t0:ok?d.t0:Date.now(),p:{}};
    if(ok)for(const [k,t] of Object.entries(d.p))if(typeof t==='number'&&isFinite(t)&&k.length<24)NVX.seen.p[k]=t;
    if(!ok)nvxSave();}
  return NVX.seen;
}
function nvxSave(){const s=NVX.seen;if(!s||!s.id)return;try{localStorage.setItem(nvxKey(s.id),JSON.stringify({t0:s.t0,p:s.p}));}catch(e){}}
/* the page on screen counts as seen while it is open, up to the moment it is left */
function nvxVisit(now){
  const cur=navCur(),id=String(myId()||'');if(cur===NVX.cur&&NVX.seen&&NVX.seen.id===id)return;
  const s=nvxSeen();if(NVX.cur&&NVX.cur!==cur)s.p[NVX.cur]=now;if(cur)s.p[cur]=now;NVX.cur=cur;NVX.ver++;nvxSave();
}
/* is any hex free for a new city? The first that would do, without ranking them as the Cities page does */
function nvxCitySite(T,mi){for(let i=0;i<MAP.N;i++)if(T.owner[i]===mi&&!T.isCap[i]&&!cityProblem(i,T))return true;return false;}
/* {page: {k: things waiting, w: [words], at: [where each is on the page], e: "needs you" news since the page was left,
   d: other news since then}}. at: {sel: the tab or heading to mark, k, w}, or all: every match marked “!” (each disloyal
   governor) */
function nvxCompute(n,now){
  const out={},me=myId(),cur=navCur(),o=v=>out[v]||(out[v]={k:0,w:[],at:[],e:0,d:0});
  const add=(v,k,w,sel,all)=>{if(k>0){const x=o(v);x.k+=k;x.w.push(w);if(sel)x.at.push({sel,k,w,all:!!all});}},each=f=>{try{f();}catch(e){}};
  each(()=>{const k=(n.dig||[]).filter(d=>d.t1<=now).length;add('museum',k,k===1?'diggers back with crates to open':k+' digs back with crates to open','.mu-tabs [data-h="digs"]');});
  each(()=>{const w=alWaitCount();
    add('diplomacy',w.inv,w.inv===1?'an alliance invitation':w.inv+' alliance invitations',dpAt('alliance'));
    add('diplomacy',w.req,w.req===1?'a nation asking to join your alliance':w.req+' nations asking to join your alliance',dpAt('alliance'));
    add('diplomacy',w.calls,w.calls===1?'a call to arms':w.calls+' calls to arms',dpAt('wars'));
    add('diplomacy',w.chat,w.chat===1?'a message in your alliance’s channel':w.chat+' messages in your alliance’s channel',dpAt('alliance'));
    add('diplomacy',w.tr,w.tr===1?'a treaty offered to you':w.tr+' treaties offered to you',dpAt('treaties'));
    add('diplomacy',w.jv,w.jv===1?'a joint venture proposed to you':w.jv+' joint ventures proposed to you',dpAt('ventures'));
    add('diplomacy',w.pact,w.pact===1?'a pact offered to your alliance':w.pact+' pacts offered to your alliance',dpAt('alliance'));});
  each(()=>{const k=gfIncoming().filter(g=>!g.reply).length;add('diplomacy',k,k===1?'a gift to answer':k+' gifts to answer',dpAt('gifts'));});
  /* abroad (Foreign Affairs): requests for relations to answer, and joint communiques waiting for your approval */
  each(()=>{const f=faWaitCount();add('diplomacy',f.q,f.q===1?'an alliance asking for diplomatic relations':f.q+' alliances asking for diplomatic relations',dpAt('foreign'));
    add('diplomacy',f.cq,f.cq===1?'a joint communique to approve':f.cq+' joint communiques to approve',dpAt('foreign'));});
  /* the Embassies: a stage waiting for materials (its works not begun) */
  each(()=>{const k=emWaiting(n,now).length;add('diplomacy',k,k===1?'an embassy waiting for materials':k+' embassies waiting for materials',dpAt('embassies'));});
  each(()=>{const k=economy().pending.filter(p=>p.to===me&&!p.declined&&!(n.dealNo||[]).includes(p.id)).length;add('trade',k,k===1?'a trade offer':k+' trade offers','.tr-in-h');});
  each(()=>{const k=enemies().filter(x=>{const w=warWith(x.id);return w.direct&&w.theyOffered&&!w.iOffered;}).length;add('map',k,k===1?'an offer of peace':k+' offers of peace','.map-tabs [data-v="map"]');});
  each(()=>{if(cellOf(n.loc)<0)return;const t=flNow(),k=(n.fl||[]).filter(p=>p.a<=t&&t-p.a<=3*DAY&&!p.h).length;add('map',k,k===1?'an explorers’ report to hear':k+' explorers’ reports to hear','.map-tabs [data-v="explore"]');});
  each(()=>{if((n.reg||REG.id)!==REG.id||!asmMemberAt(n,now))return;const st=asmState(now);if(!st.cur||!st.V)return;const m=st.V.rows.find(r=>r.me);if(m&&!m.t)add('assembly',1,'a vote to cast','.asm-vote .asm-my .lbl');});
  each(()=>{for(const [id,nm] of [['moon','the Moon'],['mars','Mars']])if(!(n.sp&&n.sp[id])&&spAccess(n,id,now))add('space',1,'a landing site to choose on '+nm,id==='moon'?'.sp-sub [data-s="map"]':`.sp-tabs [data-b="${id}"]`);});
  each(()=>{const w=mcOf(n),p=spPre(n);if(w&&!w.a&&p&&p.o>=0&&cellOf(n.loc)>=0)add('space',1,'a space agency to found','#mc-agency .mc-found .btn');});
  each(()=>{const k=provDisloyal(n);add('provinces',k,k===1?'a disloyal '+prvLow(prvLtAny(n)):k+' disloyal '+prvLow(prvLtAll(n)),'.prv-dis .prv-gn',true);});
  each(()=>{if(!pgGuided(n)&&!gvBriefState(n,now).done)add('government',1,'today’s cabinet briefing','#gv-tab-cabinet');});
  each(()=>{const T=territory(),mi=T.byId[me];if(mi===undefined)return;const k=Math.min(maxCities(T,mi),MAX_CITIES)-cityList(n).filter(c=>!c.cq).length;
    if(k>0&&nvxCitySite(T,mi))add('cities',k,k===1?'a city to found':k+' cities to found','.cx-add .cx-it-h');});
  each(()=>{const s=nvxSeen(),{ev}=notifItems(now),dup=nvxDup(n,now);
    for(const x of ev){if(!x||x.read||!x.go||!(x.t<=now)||NVX_NOW.has(x.k)||dup.has(x.k+'|'+x.t))continue;const v=NAV_PARENT[x.go]||x.go;if(v===cur||x.t<=Math.max(s.t0,s.p[v]||0))continue;
      if(BELL_ACT.has(x.k)){if(!NVX_STATE.has(x.k))o(v).e++;}else o(v).d++;}});
  for(const x of Object.values(out))if(x.e)x.w.push(x.e===1?'1 new report':x.e+' new reports');
  return out;
}
function nvxGet(n,now){
  if(!n||n.npc||OBS||n!==S.nation)return {};
  nvxVisit(now);
  const m=NVX.memo,mu=NTF.mute.join();
  if(m&&m.n===n&&m.ver===NVX.ver&&m.mu===mu&&now>=m.at&&now-m.at<4000)return m.v;
  if(!NVX.ready){nvxWarm();return {};}
  /* a decision was just made (NVX.hold, 2026-12-31-edict-page.js): its result is drawn with the counts from before it, and
     the other pages are counted once it is on screen */
  if(m&&NVX.hold>now){nvxLater();return m.v;}
  let v={};try{v=nvxCompute(n,now);}catch(e){v={};}
  NVX.memo={n,ver:NVX.ver,mu,at:now,v};return v;
}
function nvxLater(){
  if(NVX.later)return;NVX.later=setTimeout(()=>{NVX.later=0;NVX.hold=0;nvxCount();},60);
}
/* counts, and draws the menu again when a figure changed: only the menu where the page allows it (navSoft) */
function nvxCount(){
  const n=S.nation;if(!n||n.npc||OBS)return;const now=Date.now();
  let sig;try{sig=navSigOf(n,now);}catch(e){return;}if(sig===S.navSig)return;S.navSig=sig;
  let v=null;try{v=syncInbox(n,now);}catch(e){}if(v&&navSoft(v,now)){try{nvxMark();}catch(e){}}else render();
}
/* The first count after the page loads (a returning player's first page, or founding) waits until that page is on
   screen: on a slow phone it took over half a second (the page's first economy, the bell's first Dispatch), all
   before anything was painted. The badges follow a moment later, drawn the way a timer's change draws them
   (navSoft on the Nation page, the page again elsewhere); a tab opened in the background counts at the latest
   after 2 s. Every later count is made at once, as before. */
function nvxWarm(){
  if(NVX.warm)return;NVX.warm=1;
  const run=()=>{if(NVX.ready)return;NVX.ready=1;nvxCount();};
  const later=()=>setTimeout(()=>{if(window.requestIdleCallback)requestIdleCallback(run,{timeout:600});else run();},0);
  if(window.requestAnimationFrame&&!document.hidden)requestAnimationFrame(later);else later();
  setTimeout(run,2000);
}
/* the tick draws the menu again when a page's figure changes */
navSigOf=(f=>function(n,now){const s=f.apply(this,arguments);if(!n||n!==S.nation)return s;const x=nvxGet(n,now||Date.now());
  return s+'|'+Object.keys(x).sort().map(v=>{const o=x[v],k=o.k+o.e;return k?v+k:NTF.nvd!==0&&o.d?v+'.':'';}).join('');})(navSigOf);
navBadges=(f=>function(){const b=f.apply(this,arguments),n=S.nation;if(!n)return b;const x=nvxGet(n,Date.now());
  for(const [v,o] of Object.entries(x)){const k=o.k+o.e;
    if(k)(b[v]=b[v]||[]).push({h:`<span class="badge" aria-hidden="true">${k>99?'99+':k}</span>`,t:o.w.join(', ')});
    else if(o.d&&NTF.nvd!==0&&!b[v])b[v]=[{h:'<span class="badge dot" aria-hidden="true"></span>',t:'new since your last visit'}];}
  return b;})(navBadges);
/* on the page itself: the tab or heading where each waiting thing is gets the same badge, so the player knows where
   to look (Field digs, Expeditions, the Cabinet tab, the Moon, Found a new city, Offers to you…). Drawn after every
   render; a tab that already carries a badge of its own (an expedition back) keeps it */
function nvxMark(){
  const n=S.nation;if(!n||n.npc||OBS)return;let x;try{x=nvxGet(n,Date.now())[navCur()];}catch(e){return;}if(!x||!x.at||!x.at.length)return;
  const hit=new Map();
  for(const a of x.at){let els=[];try{els=a.all?[...document.querySelectorAll(a.sel)]:[document.querySelector(a.sel)].filter(Boolean);}catch(e){}
    for(const el of els){const t=hit.get(el)||{k:0,w:[],all:a.all};t.k+=a.all?1:a.k;if(!a.all)t.w.push(a.w);hit.set(el,t);}}
  for(const [el,t] of hit){
    el.querySelectorAll(':scope > .nvx-tb,:scope > .nvx-sr').forEach(e=>e.remove());
    if(el.querySelector(':scope > .badge'))continue;
    const w=t.all?'needs your attention':t.w.join(', ');
    el.insertAdjacentHTML('beforeend',`<span class="badge nvx-tb" aria-hidden="true">${t.all?'!':t.k>99?'99+':t.k}</span><span class="u-sr nvx-sr">, ${esc(w)}</span>`);
  }
}
render=(f=>function(){const r=f.apply(this,arguments);try{nvxMark();}catch(e){}return r;})(render);
/* the Diplomacy page drawn: its open group in view in the row of groups (on a phone the row may scroll) */
render=(f=>function(){const r=f.apply(this,arguments);try{if(S.view==='diplomacy'){const w=document.querySelector('.dp-grps'),b=w&&w.querySelector('.dp-grp.on');
  if(b&&w.scrollWidth>w.clientWidth+1&&(b.offsetLeft<w.scrollLeft||b.offsetLeft+b.offsetWidth>w.scrollLeft+w.clientWidth))w.scrollLeft=Math.max(0,b.offsetLeft-(w.clientWidth-b.offsetWidth)/2);}}catch(e){}return r;})(render);
/* ───────── alliances rebuilt, and the Diplomacy page in five tabs (AL) ─────────
   An alliance is a server record (alliances/{aid}, functions/alliances.js) with a leader, up to five officers and its
   members, a banner, a motto and a map colour, a type with its own bonus, renown that levels it up, a treasury the
   members fill and spend on projects, and a channel only its members read. The region's alliances arrive through one
   listener (alConnect); politics() (near the top) turns them into the alliances every war and trade sum uses.
   The Diplomacy page: a strip of what waits for the player, then Overview · Alliance · Relations · Wars · Gifts.
   Switching tabs flips .dp[data-tab] without a redraw, as in Government. #diplomacy/<tab> opens a tab and
   #alliance/<aid> an alliance's public page.
   The nation's record gains: alm (the alliance it belongs to, for the statistics), alp (pledges to the treasury, which
   the server credits: [{t, k, q, a}]), cta (calls to arms answered: [{w: ally, e: enemy, t}]) and, in the private half,
   gwl (why goodwill moved: [{i, d, t, w}]). */
const AL_TYPES={
  def:{n:'Defence pact',d:'Members’ land is 10% harder to take, and allies who help defend it count half as much again.'},
  trade:{n:'Trade bloc',d:'No import tariffs on deals between members, 15% more flow on those deals, two more deal slots and 2% prosperity.'},
  culture:{n:'Cultural union',d:'Population growth +3% and prosperity +2%, from the tourists and students who cross between members.'},
  research:{n:'Research accord',d:'Prosperity +3% from shared research, and +1 to every spy’s roll.'}
};
const AL_ACCESS={open:['Open','Any nation in the region may join at once.'],apply:['By application','Nations ask to join, and the leader or an officer decides.'],invite:['Invitation only','Only nations the alliance invites may join.']};
/* the server's tables (functions/alliance-rules.js; test/alliances.test.mjs checks that they match) */
const AL_RULES={levels:[0,100,250,500,900,1500,2400,3600,5200,7500],officers:5,
  projects:{hall:{max:3,lv:[1,3,5],cost:[{timber:40,goods:30},{timber:80,goods:60},{timber:140,goods:100}]},
    granary:{max:3,lv:[1,3,6],cost:[{food:60,timber:20},{food:120,timber:40},{food:200,timber:70}]},
    market:{max:2,lv:[2,4],cost:[{goods:60,food:40},{goods:120,food:80}]},
    fleet:{max:2,lv:[2,5],cost:[{iron:50,timber:40},{iron:100,timber:80}]},
    arsenal:{max:3,lv:[3,5,7],cost:[{iron:60,oil:30},{iron:120,oil:60},{iron:190,oil:100}]},
    embassy:{max:1,lv:[2],cost:[{goods:50,timber:50}]},
    beacon:{max:3,lv:[2,4,6],cost:[{timber:50,iron:40},{timber:100,iron:80},{timber:160,iron:130}]},
    academy:{max:3,lv:[3,5,8],cost:[{goods:70,oil:30},{goods:140,oil:60},{goods:220,oil:100}]},
    chronicle:{max:3,lv:[2,4,7],cost:[{goods:40,food:50},{goods:90,food:100},{goods:150,food:170}]},
    exchange:{max:2,lv:[3,6],cost:[{goods:80,food:40},{goods:160,food:80}]},
    theatre:{max:2,lv:[2,5],cost:[{goods:60,timber:40},{goods:120,timber:80}]},
    observatory:{max:2,lv:[2,5],cost:[{goods:60,iron:40},{goods:120,iron:80}]},
    cipher:{max:1,lv:[4],cost:[{goods:90,oil:50}]}},
  places:15,rel:{pact:4,rival:2},relNotice:3*86400000,
  xp:{active:3,deal:2,gift:2,giftCap:5,battle:5,battleCap:10,call:5,callCap:3,join:10,donatePer:10,donateDay:50,chron:0.1,rival:4,rivalCap:10,pactBreak:100,study:20},
  /* alliance types (21 November 2026): the type each project belongs to, the people each seat needs, a clash's week,
     the vote's two days and the week between changes, each type's own renown, and a research accord's studies */
  tyPj:{hall:'',chronicle:'',arsenal:'def',beacon:'def',fleet:'def',market:'trade',granary:'trade',exchange:'trade',embassy:'culture',theatre:'culture',academy:'research',observatory:'research',cipher:'research'},
  seatPop:[0,0,7.5,10],clash:604800000,vote:172800000,typeWait:604800000,ctLevels:[10,20,30],
  xpTy:{def:{battle:2,call:2},trade:{deal:2},culture:{gift:2},research:{active:2}},
  studies:{agri:{cost:{food:120,goods:40}},eng:{cost:{goods:100,timber:60}},war:{cost:{iron:90,oil:40}},logi:{cost:{goods:80,food:60}},crypt:{cost:{goods:70,oil:50}}},studyDays:7,
  /* alliance roles (4 December 2026): the offices and their seats at levels 1, 4 and 7, each duty's offices, the type
     office's own duty, the Second's wait, an office's name, the service ranks (days), grants from the treasury, the
     reserve, pinned orders, the war planner, the member of the week and mergers */
  offices:['s','p','g','w','x','d'],officeSeats:{s:[1,1,1],p:[1,1,2],g:[1,2,3],w:[1,2,2],x:[1,1,2],d:[1,1,1]},
  duty:{gate:['s','g','o'],works:['s','w','o'],study:['s','x','o'],purse:['s','p'],mod:['s','g','x','o'],pin:['s','x'],plan:['s','x'],tariff:['s','x'],revels:['s','x'],dip:['d']},
  tyDuty:{def:'plan',trade:'tariff',culture:'revels',research:'study'},secondActs:259200000,officeName:30,ranks:[['r',0],['m',3],['v',30],['e',90]],
  grant:{max:600,day:1,budget:15,lo:5,hi:50,age:259200000,played:604800000,loan:0.05,loanDays:14,scholar:0.8,scholarGap:604800000,left:604800000,bar:2592000000,keep:80},
  grantKinds:{g:'',w:'def',l:'trade',h:'culture',s:'research'},askWhy:['war','rebuild','project','start','other'],reserve:604800000,pins:3,
  plan:{ahead:604800000,hours:24,note:200},motwXp:15,mergeShare:0.25,
  /* the gold vault (15 December 2026): the most bars one pledge carries, the materials a bar counts as for renown, and
     the gildings the vault pays for, a level at a time (2026-12-15-gold-sinks.js) */
  gold:{give:50,unit:10},gild:{banner:{max:1,cost:[25]},hall:{max:3,cost:[40,80,160]}}};
const AL_PJ={hall:['Alliance Hall','Two more member places for each level.'],granary:['Shared Granary','Population growth +2% a level, for every member.'],
  market:['Common Market','Trade deals between members flow 10% more a level, and one more deal slot at level 2.'],
  fleet:['Joint Fleet','Attacks across the sea lose 10 points less of their strength a level.'],
  arsenal:['Arsenal of the Alliance','Army strength +3% a level, for every member.'],
  embassy:['Embassy Row','Gifts between members raise goodwill twice as much, and up to 25.'],
  beacon:['Beacon Towers','Members’ land is 4% harder to take a level, and allies who help defend it count a fifth more a level.'],
  academy:['Alliance Academy','Prosperity +1.5% a level, for every member.'],
  chronicle:['Hall of Chronicles','The daily tally earns the alliance 10% more renown a level.'],
  exchange:['Bloc Exchange','Members’ deals with nations outside the bloc flow 5% more a level.'],
  theatre:['Grand Theatre','Each festival’s bonus is half as large again a level.'],
  observatory:['Joint Observatory','Each study runs 2 days longer a level.'],
  cipher:['Cipher Office','+1 to every member spy’s roll.']};
/* ── alliance types (21 November 2026): a nation belongs to one alliance of each type, each with its own mark, colour,
   titles and look. AL_TY_UI: the type's colour and its mark (a shield, scales, a laurel, a flask), drawn in that colour
   wherever the alliance appears. ── */
const AL_TY_UI={
  def:{n:'Defence pact',p:'defence pacts',c:'#B23A3A',lead:'Marshal',off:'Commander',
    i:'<path d="M12 2.5 4.5 5.4v5.4c0 4.6 3.1 8.6 7.5 10.7 4.4-2.1 7.5-6.1 7.5-10.7V5.4z" fill="currentColor"/><path d="M12 6.2v11.6M8 10.4h8" stroke="var(--sheet,#fff)" stroke-width="1.6" fill="none"/>'},
  trade:{n:'Trade bloc',p:'trade blocs',c:'#B8901C',lead:'Steward',off:'Factor',
    i:'<path d="M12 3v17M7 20h10M4.5 7h15" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M6.5 7 3.8 13h5.4zM17.5 7l-2.7 6h5.4z" fill="currentColor"/><path d="M3.8 13a2.7 1.7 0 0 0 5.4 0M14.8 13a2.7 1.7 0 0 0 5.4 0" fill="currentColor"/>'},
  culture:{n:'Cultural union',p:'cultural unions',c:'#7E4CB0',lead:'Patron',off:'Curator',
    i:'<path d="M12 21c-4.6-2-7.2-6-7-11.6M12 21c4.6-2 7.2-6 7-11.6" stroke="currentColor" stroke-width="1.6" fill="none"/><g fill="currentColor"><ellipse cx="5.6" cy="7.4" rx="1.3" ry="2.2"/><ellipse cx="6.3" cy="11.8" rx="1.3" ry="2.2" transform="rotate(-25 6.3 11.8)"/><ellipse cx="8.6" cy="15.8" rx="1.3" ry="2.2" transform="rotate(-45 8.6 15.8)"/><ellipse cx="18.4" cy="7.4" rx="1.3" ry="2.2"/><ellipse cx="17.7" cy="11.8" rx="1.3" ry="2.2" transform="rotate(25 17.7 11.8)"/><ellipse cx="15.4" cy="15.8" rx="1.3" ry="2.2" transform="rotate(45 15.4 15.8)"/><circle cx="12" cy="5" r="1.6"/></g>'},
  research:{n:'Research accord',p:'research accords',c:'#24877C',lead:'Chancellor',off:'Fellow',
    i:'<path d="M9.5 3h5M10.4 3v6.2L5 18.6A1.6 1.6 0 0 0 6.4 21h11.2a1.6 1.6 0 0 0 1.4-2.4l-5.4-9.4V3" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round"/><path d="M7.4 15h9.2l2 3.6a.8.8 0 0 1-.7 1.2H6.1a.8.8 0 0 1-.7-1.2z" fill="currentColor"/>'}
};
/* the type's mark: a small coloured symbol, with the type's name for screen readers unless the words beside it say it */
function alTyMark(ty,cls,quiet){const U=AL_TY_UI[ty]||AL_TY_UI.def;return `<svg class="al-tym al-tym-${esc(ty in AL_TY_UI?ty:'def')}${cls?' '+cls:''}" viewBox="0 0 24 24" style="color:${U.c}"${quiet?' aria-hidden="true"':` role="img" aria-label="${esc(U.n)}"`}>${quiet?'':`<title>${esc(U.n)}</title>`}${U.i}</svg>`;}
/* a cultural union's festival: the first week of every month, hosted by each player member in turn (in the order they
   joined); the host's prosperity and growth rise, every other member's prosperity a little */
const AL_FEST={days:7,host:{prosper:0.04,growth:0.03},all:{prosper:0.01}};
function alFestOrder(A){return A.members.filter(id=>!NPC_SET.has(id)).sort((a,b)=>num0(A.joined[a])-num0(A.joined[b])||(a<b?-1:a>b?1:0));}
function alFest(A,now){
  const d=new Date(now),y=d.getUTCFullYear(),m=d.getUTCMonth(),L=alFestOrder(A),start=Date.UTC(y,m,1),end=start+AL_FEST.days*DAY,nextAt=Date.UTC(y,m+1,1);
  if(!L.length)return {on:false,host:'',start,end,next:'',nextAt};
  return {on:now>=start&&now<end,host:alFestHostAt(A,y,m,L),start,end,next:alFestHostAt(A,y,m+1,L),nextAt};
}
/* a research accord's studies (AL_RULES.studies: their cost): what each gives every member while it runs */
const AL_STUDY_FX={agri:{growth:0.04},eng:{prosper:0.03},war:{army:0.04},logi:{flowAll:0.1},crypt:{spy:1}};
const AL_STUDY_UI={agri:['Crop science','Population growth +4% for every member.'],eng:['Engineering','Prosperity +3% for every member.'],war:['Military science','Army strength +4% for every member.'],
  logi:['Logistics','Every member’s trade deals flow 10% more.'],crypt:['Cryptography','+1 to every member spy’s roll.']};
/* seats: how many alliances a nation's people allow (AL_RULES.seatPop), and the people the next one needs */
function alSeatsFor(pop){return AL_RULES.seatPop.filter(p=>(pop||0)>=p-1e-6).length;}
function alSeatNext(pop){return AL_RULES.seatPop[alSeatsFor(pop)]||0;}
function alSeatsHeld(id){const P=politics();return alliancesOf(id).filter(A=>A.srv).length+(P.wait.get(id)||[]).length;}
/* the alliance whose code a nation wears in chat (its record's alw, when it is one of its alliances), else its defence
   pact, else its first */
function alWornOf(id){const x=id===myId()?{n:S.nation}:findNation(id),l=alliancesOf(id).filter(A=>!A.npc),w=x&&x.n&&x.n.alw;return l.find(A=>A.id===w)||l.find(A=>A.ty==='def')||l[0]||null;}
const alById=aid=>{const A=aid?politics().al.get(aid):null;return A&&!A.npc?A:null;};
/* the player's clashes: alliances it belongs to whose type it already holds in another */
function alClashes(){return S.nation?(politics().wait.get(myId())||[]):[];}
/* a nation's alliances as a strip of four slots, one for each type: its alliance's banner and name, or an empty slot */
function alStripHTML(id){
  const s=seatsOf(id);
  return `<span class="al-strip">${AL_TY_KEYS.map(t=>{const A=s[t],U=AL_TY_UI[t];
    if(!A)return `<span class="al-slot empty al-th-${t}" title="No ${esc(U.n.toLowerCase())}">${alTyMark(t,'',true)}<span class="sr">No ${esc(U.n.toLowerCase())}</span></span>`;
    const nm=A.srv?`<button type="button" class="linkish" data-act="al-page" data-id="${esc(A.id)}">${esc(A.name)}</button>`:esc(A.name);
    return `<span class="al-slot al-th-${t}" title="${esc(U.n)}: ${esc(A.name)}">${alTyMark(t,'',true)}${A.srv?alBanner(A.doc,'sm'):''}<span class="al-slot-n"><span class="sr">${esc(U.n)}: </span>${nm}</span></span>`;}).join('')}</span>`;
}
/* an alliance code: the short code in the alliance's colour, after its type's mark */
function alTagHTML(nm,tg,col,ty,title){const ac=alAccByName(nm,col);return `<span class="rgc-al al-tg2${ac?' al-tg-ac':''}" style="--alc:${esc(safeColor(col,'#3A8FD1'))}${ac?`;--alc2:${esc(ac)}`:''}" title="${esc(title||('A member of '+nm))}" aria-label="${esc(title||('A member of '+nm))}">${AL_TY_UI[ty]?alTyMark(ty,'al-tym-s',true):''}${esc(alCode(nm,tg))}</span>`;}
const AL_COLS=Object.entries(MAP_COLORS);
/* banner designs open up with renown: patterns and emblems by alliance level */
const AL_PAT_LV={plain:1,'bi-h':1,'bi-v':1,'tri-h':1,'tri-v':1,cross:3,canton:3,chevron:3,diag:3,pale:3,saltire:5,border:5,quarters:5,stripes:5,centre:5,band:5};
const AL_EMB_LV={none:1,star:1,disc:1,sun:1,crescent:1,diamond:1,crown:2,tree:2,mountain:2,anchor:4,cog:4,heart:4};
const AL_DEF_EM={p:'bi-h',c:['#1C4D9E','#F2C230','#FFFFFF'],e:'star',ec:'#FFFFFF'};
const alLevel=xp=>{let l=1;AL_RULES.levels.forEach((v,i)=>{if((xp||0)>=v)l=i+1;});return l;};
const alPlaces=D=>AL_RULES.places+2*(alLevel(D.xp)-1)+2*Math.max(0,Math.min(3,num0(D.pj&&D.pj.hall)));
function alCount(A){return A.srv?Object.keys(A.doc.mem).filter(id=>!A.doc.rs[id]).length+Object.keys(A.doc.npc).length:A.members.length;}
function alFull(A){return !!(A&&A.srv&&alCount(A)>=alPlaces(A.doc));}
/* patterns and emblems open by level (as in the charter's lists): one without a level of its own opens at 9 */
const alPatOk=(p,lv)=>(AL_PAT_LV[p]||9)<=lv,alEmbOk=(e,lv)=>e==='none'||(AL_EMB_LV[e]||9)<=lv;
/* the most characters of a banner's design (functions/alliances.js AL_FJ) */
const AL_FJ_MAX=6000;
/* a design kept to what the alliance's level opens; a nation's own things (its arms, a remix credit, meanings) left out */
function alFlagGate(f,lv){
  if(!alPatOk(f.p,lv))f.p='plain';
  if(!alEmbOk(f.e,lv)){f.e='none';for(const k of ['ea','ek','en'])delete f[k];}
  if(f.ce&&!alEmbOk(f.ce,lv))delete f.ce;
  if(f.layers){f.layers=f.layers.filter(l=>l.k!=='emblem'||alEmbOk(l.e,lv));if(!f.layers.length)delete f.layers;}
  for(const k of ['ar','arm','rx','mn'])delete f[k];
  return f;
}
const AL_FLAG_MEMO=new WeakMap();
function alFlagOf(D){
  if(D&&typeof D.fj==='string'&&D.fj){const lv=alLevel(D.xp),m=AL_FLAG_MEMO.get(D);if(m&&m.fj===D.fj&&m.lv===lv)return m.f;
    try{const o=JSON.parse(D.fj);if(o&&typeof o==='object'&&!Array.isArray(o)){const f=alFlagGate(flagNorm(o),lv);AL_FLAG_MEMO.set(D,{fj:D.fj,lv,f});return f;}}catch(e){}}
  return alEmOf(D&&D.em);
}
/* the simple banner a design stands for, where the game draws the alliance from its banner (arms, its second colour) */
function alEmFromFlag(f){return alEmOf({p:f.p,c:[0,1,2].map(i=>f.c[i]||f.c[0]),e:f.e,ec:f.ec});}
function alEmOf(f){const c=Array.isArray(f&&f.c)&&f.c.length===3?f.c:AL_DEF_EM.c;return {p:czHas(PATTERNS,f&&f.p)?f.p:AL_DEF_EM.p,c:c.map((x,i)=>safeColor(x,AL_DEF_EM.c[i])),e:czHas(EMBLEMS,f&&f.e)?f.e:AL_DEF_EM.e,ec:safeColor(f&&f.ec,AL_DEF_EM.ec)};}
/* the banner; from level 4 in its frame of bronze, silver (7) or gold (10), and, drawn large, the level's medallion and
   at gold a laurel (alliance looks, 22 November 2026: alTier) */
function alBanner(D,cls){const em=alFlagOf(D),ban=`<span class="al-ban${cls?' '+cls:''}" style="--alc:${esc(safeColor(D&&D.col,'#3A8FD1'))}" aria-hidden="true">${flagSVG(em,'')}</span>`;
  const t=D&&typeof D.xp==='number'?alTier(alLevel(D.xp)):'';if(!t)return ban;
  const sz=/\blg\b/.test(cls||'')?'lg':/\bsm\b/.test(cls||'')?'sm':'md',l=alLevel(D.xp);
  return `<span class="al-bf al-bf-${t} al-bf-${sz}" title="${esc(AL_TIER_N[t])} frame: level ${l}"><span class="al-bf-m">${ban}</span>${sz==='lg'?`${t==='g'?alLaurelSVG():''}<span class="al-bf-lv" aria-hidden="true">${roman(l)}</span>`:''}</span>`;}
function alNorm(id,d){
  const o=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},str=(v,m)=>typeof v==='string'?v.slice(0,m):'',n=v=>typeof v==='number'&&isFinite(v)?v:0;
  const mem={};for(const [k,v] of Object.entries(o(d.mem)))mem[k]={t:n(o(v).t),r:AL_RULES.offices.includes(o(v).r)||o(v).r==='o'?o(v).r:'',g:n(o(v).g),by:str(o(v).by,128)};
  const rq={};for(const [k,v] of Object.entries(o(d.rq)))rq[k]={t:n(o(v).t),x:str(o(v).x,200)};
  const num=src=>{const r={};for(const [k,v] of Object.entries(o(src)))if(typeof v==='number'&&isFinite(v))r[k]=v;return r;};
  const dn={};for(const [k,v] of Object.entries(o(d.dn))){dn[k]={};for(const r of RES)dn[k][r]=n(o(v)[r]);dn[k].lt=n(o(v).lt);dn[k].au=Math.max(0,Math.floor(n(o(v).au)));}
  return {id,reg:str(d.reg,40),name:str(d.name,40)||'An alliance',tg:AL_TG_RE.test(d.tg||'')?d.tg:'',mo:str(d.mo,80),em:alEmOf(o(d.em)),col:safeColor(d.col,'#3A8FD1'),ac:typeof d.ac==='string'&&/^#[0-9a-fA-F]{6}$/.test(d.ac)?d.ac.toUpperCase():'',ar:alArmsNorm(d.ar),fj:typeof d.fj==='string'&&d.fj.length<=AL_FJ_MAX?d.fj:'',ty:AL_TYPES[d.ty]?d.ty:'def',acc:AL_ACCESS[d.acc]?d.acc:'apply',
    t:n(d.t),fd:str(d.fd,128),ld:str(d.ld,128),tyAt:n(d.tyAt),mem,npc:num(d.npc),iv:num(d.iv),rq,xp:n(d.xp),tt:n(d.tt),tr:Object.fromEntries(RES.map(r=>[r,n(o(d.tr)[r])])),dn,pj:num(d.pj),au:Math.max(0,Math.floor(n(d.au))),gd:num(d.gd),rel:alRelNorm(d.rel),
    cl:num(d.cl),ct:d.ct===true,ctl:AL_RULES.ctLevels.includes(d.ctl)?d.ctl:20,tv:d.tv&&typeof d.tv==='object'&&AL_TYPES[d.tv.ty]?{ty:d.tv.ty,t:n(d.tv.t),end:n(d.tv.end),by:str(d.tv.by,128),y:num(d.tv.y),n:num(d.tv.n)}:null,
    sd:d.sd&&typeof d.sd==='object'&&AL_RULES.studies[d.sd.k]?{k:d.sd.k,t:n(d.sd.t),end:n(d.sd.end),by:str(d.sd.by,128)}:null,
    log:(Array.isArray(d.log)?d.log:[]).filter(e=>e&&typeof e==='object').slice(0,40).map(e=>({t:n(e.t),k:str(e.k,12),a:str(e.a,128),b:str(e.b,400),x:str(e.x,200),...(typeof e.y==='string'&&e.y?{y:str(e.y,80)}:{})})),...alNormRoles(d),
    /* its diplomatic relations: the relationship (faRel id) it keeps in each region (functions/diplomacy.js) */
    dp:Object.fromEntries(Object.entries(o(d.dp)).filter(([k,v])=>/^[\w-]{1,40}$/.test(k)&&typeof v==='string'&&/^[A-Za-z0-9]{20}$/.test(v)))};
}

/* ── the alliance's banner in the Flag Studio (the leader's, or the acting second's) ──
   The Studio edits the banner as its draft, the nation's own draft put aside until it closes; Save keeps the design
   (fj) with the simple banner it stands for (em). */
function alFsOpen(A){
  if(!A||!A.srv||!S.nation||!alActs(A,myId()))return;
  const D=A.doc,dr=AL.edit&&AL.edit.aid===A.id?AL.edit:null,start=D.fj?clone(alFlagOf(D)):flagNorm(alEmOf(dr||D.em));
  fsAl={aid:A.id,name:A.name,lv:alLevel(D.xp),base:'',stash:{f:S.czFlag,b:S.czFlagBase}};
  S.czFlag=start;fgCanon(S.czFlag);fsAl.base=JSON.stringify(S.czFlag);S.czFlagBase=fsAl.base;
  Object.assign(FS,{tab:'style',guide:-1,sel:'emb',lock:{}});fsOpen();
}
function alFsSave(){
  const A=fsAl&&alById(fsAl.aid);if(!A||!A.srv){toast('The alliance could not be found.');return;}
  if(!czFlagDirty()&&A.doc.fj){toast('The banner is already as it is here.');return;}
  /* angle brackets written as escapes (the server takes no markup; the words read the same) */
  const f0=flagNorm(clone(S.czFlag)),cut=JSON.stringify(f0),f=alFlagGate(f0,fsAl.lv),lost=JSON.stringify(f)!==cut,fj=JSON.stringify(f).replace(/[<>]/g,c=>'\\u00'+c.charCodeAt(0).toString(16));
  if(fj.length>AL_FJ_MAX){toast('This banner holds too much to keep: take away a layer or two.');return;}
  const em=alEmFromFlag(f);
  alAct('alEdit',{aid:A.id,fj,em},()=>{if(!fsAl)return;S.czFlag=f;fgCanon(S.czFlag);fsAl.base=JSON.stringify(S.czFlag);FS.hist=[];FS.fut=[];
    if(AL.edit&&AL.edit.aid===A.id)Object.assign(AL.edit,{p:em.p,c:em.c.slice(),e:em.e,ec:em.ec});toast(`The banner of ${A.name} is saved.`+(lost?' What the alliance’s level does not open yet was left out.':''));fsPaint();});
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-act="al-fs"],[data-act="al-fs-plain"]');if(!b)return;e.preventDefault();
  const A=alById(b.dataset.id);if(!A||!A.srv||!alActs(A,myId()))return;
  if(b.dataset.act==='al-fs'){alFsOpen(A);return;}
  alAct('alEdit',{aid:A.id,fj:null},()=>toast('The banner is a pattern, three colours and an emblem again.'));
});

/* ── the region's alliances, and the member's channel ── */
function alConnect(){if(hmQuiet())return;
  if(!S.db||S.mode!=='world'&&!LOOK&&!(OBS&&S.obsOn))return;
  const reg=REG.id;if(AL.reg===reg&&AL.unsub)return;
  if(AL.unsub)try{AL.unsub();}catch(e){}
  AL.reg=reg;AL.ready=false;
  try{AL.unsub=S.db.collection('alliances').where('reg','==',reg).as('alliance.list').onSnapshot(qs=>{
    const m=new Map();for(const d of qs.docs){try{m.set(d.id,alNorm(d.id,d.data()||{}));}catch(e){}}
    AL.docs=m;AL.rev++;AL.ready=true;AL.err='';polMemo.k='';
    /* the menu keeps its counts (invitations, requests) for a few seconds: count again now */
    NVX.ver++;
    rgcAllyKeep();alChatConnect();alSoon();
    if(['diplomacy','alliance','region','visit'].includes(S.view)&&!alTyping())quietRender();else if(S.view==='map')redrawMaps();
  },e=>{AL.err=(e&&e.message)||'unavailable';});}catch(e){}
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{alConnect();}catch(e){}return r;})(connect);
/* someone typing in a field of the page is not drawn over by a snapshot; the next one, or a click, draws it */
function alTyping(){const a=document.activeElement;return !!(a&&(a.tagName==='TEXTAREA'||a.tagName==='INPUT'&&/^(text|search|number)$/.test(a.type))&&a.closest&&a.closest('.dp,.alp'));}
/* the channel the player reads: its alliance of the type chosen in chat or on the Alliance tab (AL.cty), else the one
   the Alliance tab shows, else its first (the Alliance tab may show a type it holds none of) */
function alChatA(){if(!S.nation)return null;const s=seatsOf(myId()),ok=t=>!!(t&&s[t]&&!s[t].npc&&s[t].srv),t=[AL.cty,alTy(),...AL_TY_KEYS].find(ok);return t?s[t]:null;}
function alChatConnect(){
  /* until the server has given the region's alliances, the one this browser knows the player was in (rgcAllyKept) */
  const A=OBS?(S.view==='alliance'&&obsStaff()?politics().al.get(AL.view):null):alChatA()||rgcAllyKeptOn(),aid=A&&A.srv?A.id:'',C=AL.chat;
  if(C.aid===aid){alChatBgSync();return;}
  if(C.unsub)try{C.unsub();}catch(e){}
  Object.assign(C,{aid,list:[],kept:null,pend:[],ready:false,unsub:null,err:'',fails:0});
  try{C.seen=Number(localStorage.getItem('edictum.alchat.'+aid))||0;}catch(e){C.seen=0;}
  alChatBgSync();
  if(!aid)return;
  /* the lines this browser last heard of it, until the live ones come (rgcKept) */
  if(!OBS)rgcKeptShow(C,'al:'+aid);
  if(S.db)alChatAsk(aid);
}
const alChatLine=d=>{const v=d.data()||{};return {id:d.id,a:String(v.a||''),nm:String(v.nm||'A nation').slice(0,80),x:String(v.x||'').slice(0,1000),mn:v.mn||null,rv:v.rv||null,gf:gifOf(v.gf),cd:v.cd&&v.cd.k==='alm'?rgcCardOf(v.cd):null,t:Number(v.t)||0};};
function alChatAsk(aid){
  const C=AL.chat;
  /* its newest RGC_FIRST lines, then all RGC_SHOW (rgcFeed, chat load speed option 3) */
  try{C.unsub=rgcFeed((n,next,fail)=>S.db.collection('alliances/'+aid+'/chat').orderBy('t','desc').limit(n).as('alliance.chat').onSnapshot(next,fail),'ally',(qs,wide)=>{
    if(C.aid!==aid)return;
    C.list=qs.docs.map(alChatLine).sort((a,b)=>a.t-b.t);C.err='';C.fails=0;
    if(!OBS)rgcKept(C,'al:'+aid,wide,false);C.ready=true;rgcPendSettle(C);
    try{if(typeof rgcAllyHeard==='function')rgcAllyHeard();}catch(e){}
    if(OBS){if(S.view==='alliance'&&!alTyping())quietRender();return;}
    if(S.view==='diplomacy'&&AL.tab==='alliance'&&AL.sub==='channel'){alChatSeen();if(!alTyping())quietRender();}else NVX.ver++;
  },()=>{
    if(C.aid!==aid)return;C.unsub=null;
    /* asked for from what this browser kept, before the server had said which alliances there are: the player has left
       it since. Nothing of it is shown, and the server's answer says which channel is theirs */
    if(!AL.ready&&!OBS){rgcAllyGone(aid);Object.assign(C,{aid:'',list:[],kept:null});}
    else{C.err='The channel could not be loaded.';
      /* tried again soon, then less often, as the region's chat is */
      setTimeout(()=>{if(C.aid===aid&&!C.unsub&&S.db)alChatAsk(aid);},Math.min(RGC_RETRY,3000*2**C.fails++));}
    try{rgcAllyHeard();}catch(e){}
  });}catch(e){}
}
function alChatUnread(){const C=AL.chat,me=myId();return C.list.filter(m=>m.t>C.seen&&m.a!==me).length;}
/* a member of several alliances reads one channel at a time (AL.chat); each of its other alliances' channels is heard
   too, its newest lines only (AL.bg), so its tab in the chat (and its type on the Diplomacy page) can count what is
   new there */
function alChatBgSync(){
  const M=AL.bg||(AL.bg=new Map());let want=[];
  if(!OBS&&S.nation&&S.db)try{want=alMineAll().filter(B=>B.srv&&B.id!==AL.chat.aid).map(B=>B.id);}catch(e){}
  for(const [aid,B] of M)if(!want.includes(aid)){try{if(B.unsub)B.unsub();}catch(e){}M.delete(aid);}
  for(const aid of want){if(M.has(aid))continue;const B={list:[],unsub:null};M.set(aid,B);
    try{B.unsub=S.db.collection('alliances/'+aid+'/chat').orderBy('t','desc').limit(30).as('alliance.badge').onSnapshot(qs=>{
      /* kept too, so its tab opens on them */
      B.list=qs.docs.map(alChatLine).sort((a,b)=>a.t-b.t);if(B.list.length)rgcKeep('al:'+aid,B.list);NVX.ver++;
      try{if(typeof rgcBadge==='function'){rgcBadge();if(RGC.open)rgcTabsPaint();}}catch(e){}
    },()=>{});}catch(e){}}
}
/* what is new in one of the player's alliances' channels, the one being read or another */
function alChatUnreadOf(A){
  if(!A||A.npc||!A.srv)return 0;if(AL.chat.aid===A.id)return alChatUnread();
  const B=AL.bg&&AL.bg.get(A.id);if(!B||!B.list.length)return 0;
  let seen=0;try{seen=Number(localStorage.getItem('edictum.alchat.'+A.id))||0;}catch(e){}
  const me=myId();return B.list.filter(m=>m.t>seen&&m.a!==me).length;
}
function alChatSeen(){const C=AL.chat,t=C.list.length?C.list[C.list.length-1].t:0;if(t>C.seen){C.seen=t;try{localStorage.setItem('edictum.alchat.'+C.aid,String(t));}catch(e){}NVX.ver++;}}

/* ── what an alliance does for its members: its type, then its projects ── */
let alFxMemo={k:'',m:new Map()};
const AL_FX0=Object.freeze({army:0,prosper:0,growth:0,def:0,defHelp:0,slots:0,flow:0,flowOut:0,flowAll:0,tariffFree:false,ct:false,sea:0,gift:false,spy:0});
/* what an alliance of each type gives its members: the type's own bonus, then the projects of its type (one built
   before the type changed stays built and gives nothing until the type comes back), a cultural union's festival and a
   research accord's study. A nation in several alliances has each one's. */
function alFxOne(fx,A,id,now){
  const D=A.doc,ty=D.ty,pj=k=>AL_RULES.tyPj[k]&&AL_RULES.tyPj[k]!==ty?0:clamp(num0(D.pj[k]),0,(AL_RULES.projects[k]||{max:0}).max);
  if(ty==='def'){fx.def+=0.1;fx.defHelp+=0.5;}
  else if(ty==='trade'){fx.tariffFree=true;fx.flow+=0.15;fx.slots+=2;fx.prosper+=0.02;if(D.ct){fx.ct=true;fx.ctr=Math.max(fx.ctr||0,(D.ctl||20)/100);fx.prosper+=0.01+(D.ctl||20)/2000;}}
  else if(ty==='culture'){fx.growth+=0.03;fx.prosper+=0.02;}
  else if(ty==='research'){fx.prosper+=0.03;fx.spy+=1;}
  fx.growth+=0.02*pj('granary');fx.flow+=0.1*pj('market');fx.slots+=pj('market')>=2?1:0;fx.flowOut+=0.05*pj('exchange');fx.sea+=0.1*pj('fleet');fx.army+=0.03*pj('arsenal');if(pj('embassy')>0)fx.gift=true;
  fx.def+=0.04*pj('beacon');fx.defHelp+=0.2*pj('beacon');fx.prosper+=0.015*pj('academy');fx.spy+=pj('cipher');
  if(ty==='culture'){const F=alFest(A,now);if(F.on){const m=1+0.5*pj('theatre');if(F.host===id){fx.prosper+=AL_FEST.host.prosper*m;fx.growth+=AL_FEST.host.growth*m;}else fx.prosper+=AL_FEST.all.prosper*m;}}
  if(ty==='research'&&D.sd&&now<D.sd.end){const e=AL_STUDY_FX[D.sd.k]||{};for(const [k,v] of Object.entries(e))fx[k]+=v;}
}
function alFx(id){
  const k=polMemo.k+'|'+AL.rev+'|'+Math.floor(Date.now()/3600e3);if(alFxMemo.k!==k)alFxMemo={k,m:new Map()};
  if(alFxMemo.m.has(id))return alFxMemo.m.get(id);
  let fx=AL_FX0;
  try{const L=alliancesOf(id).filter(A=>A.srv&&A.members.includes(id));if(L.length){fx={...AL_FX0};const now=Date.now();for(const A of L)alFxOne(fx,A,id,now);}}catch(e){fx=AL_FX0;}
  alFxMemo.m.set(id,fx);return fx;
}
/* the record a figure belongs to, for the functions that are given a nation's record rather than its id */
const ALW=new WeakMap();
function alIdOf(n){if(!n)return '';if(n===S.nation)return myId();if(n.npc&&n.id)return n.id;let id=ALW.get(n);if(id===undefined){for(const k of Object.keys(S.world||{}))ALW.set(S.world[k],k);id=ALW.get(n);if(id===undefined){ALW.set(n,'');id='';}}return id;}
/* two nations in the same player alliance: of one type (ty), or of any */
function alSame(a,b,ty){if(ty){const A=seatsOf(a)[ty];return !!A&&A.srv&&A===seatsOf(b)[ty];}const s=seatsOf(b);return alliancesOf(a).some(A=>A.srv&&s[A.ty]===A);}
/* into the sums: army, prosperity and growth through the economy's effects; defence; trade slots; gifts; spies */
economy=(f=>function(){const v=f.apply(this,arguments);if(v&&!v._al){v._al=true;try{v.T.list.forEach((x,i)=>{const fx=alFx(x.id),e=v.eff[i];if(!e||fx===AL_FX0)return;e.army*=1+fx.army;e.prosper*=1+fx.prosper;e.growth=clamp(e.growth*(1+fx.growth),0.5,e.gt||1.6);});}catch(e){}}return v;})(economy);
defenceMult=(f=>function(n,cell){const m=f.apply(this,arguments);const fx=alFx(alIdOf(n));return fx.def?m*(1+fx.def):m;})(defenceMult);
/* each finished Market Hall adds one deal slot */
function mktSlots(){try{return myCityStates().mine.reduce((t,c)=>t+(c.done||[]).filter(k=>k==='market').length*mktSlotsOf(c),0);}catch(e){return 0;}}
/* a city's Market Hall: one trade deal slot, or its tier II line's (the Trading House's two) */
function mktSlotsOf(c){const tq=c&&c.tr&&c.tr.market;return tq&&tq.t>=2?(bEff('market',tq.t,tq.ln).slots||1):1;}
function maxDeals(){return MAX_DEALS+alFx(myId()).slots+mktSlots()+trXSlots(S.nation).length;}
spyParts=(f=>function(me,tg){const p=f.apply(this,arguments);const fx=alFx(alIdOf(me));if(fx.spy)p.push(['your research accord',fx.spy]);return p;})(spyParts);
/* a gift to a fellow member under an Embassy Row: twice the goodwill, and up to 25 */
function alGiftGw(v,to){v=v||0;if(!alSame(myId(),to,'culture')||!alFx(myId()).gift)return gfGw(v);return v>=25?v:Math.min(25,v+2*GF_GW);}

/* ── pledges to the treasury, goodwill reasons, and the record's new fields ── */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n)return;const p=n._alp;delete n._alp;now=now||Date.now();
  /* gold bars for the alliance's vault: whole bars, taken from the gold held (gold's own hook banks it after this one) */
  if(p&&p.k==='gold'&&typeof p.a==='string'){
    const q=Math.floor(Math.min(rareNow(n,'gold',now),Math.max(0,num0(p.q)),AL_RULES.gold.give));
    if(q>0){rareAdd(n,'gold',-q);n.alp=(Array.isArray(n.alp)?n.alp:[]).filter(e=>now-e.t<30*DAY).concat({t:now,k:'gold',q,a:p.a}).slice(-20);}
  }
  else if(p&&RES.includes(p.k)&&typeof p.a==='string'){
    const st=stockNow(n,now),q=Math.round(Math.min(num0(st[p.k]),Math.max(0,num0(p.q)),1000)*100)/100;
    if(q>0){st[p.k]=num0(st[p.k])-q;n.stock=roundStock(st);n.stockAt=now;
      n.alp=(Array.isArray(n.alp)?n.alp:[]).filter(e=>now-e.t<30*DAY).concat({t:now,k:p.k,q,a:p.a}).slice(-20);
      if(n.tly&&typeof n.tly==='object'){n.tlf=n.tlf||{};n.tly.algive=(n.tly.algive||0)+q;if(!n.tlf.algive)n.tlf.algive=now;}}
  }
  /* goodwill: each change, with the likeliest reason found in what else this commit changed */
  if(!old)return;const g0=old.gw||{},g1=n.gw||{},ids=new Set([...Object.keys(g0),...Object.keys(g1)]),out=[];
  for(const id of ids){const d=Math.round((g1[id]||0)-(g0[id]||0));if(!d)continue;out.push({i:id,d,t:now,w:alGwWhy(n,old,id,d)});}
  if(out.length)n.gwl=(Array.isArray(n.gwl)?n.gwl:[]).concat(out).slice(-80);
});
function alGwWhy(n,old,id,d){
  if(n._trb)return n._trb===id?'You broke your treaty with them':'You broke a treaty';
  const grew=(k,f)=>{const was=new Set((old[k]||[]).map(e=>JSON.stringify(e)));return (n[k]||[]).some(e=>f(e)&&!was.has(JSON.stringify(e)));};
  if(grew('gft',e=>e&&e.to===id))return 'You sent them a gift';
  if(grew('gfr',e=>e&&e.f===id))return 'You thanked them for a gift';
  if(grew('cta',e=>e&&e.w===id))return 'You answered their call to arms';
  if(grew('conq',e=>e&&e.d===id))return 'You took a hex of their land';
  if((n.pterm||{})[id]==='return'&&(old.pterm||{})[id]!=='return')return 'You handed back their land';
  const a=(n.answered||[]).length>(old.answered||[]).length?(n.answered||[])[(n.answered||[]).length-1]:null;
  if(a&&a.id&&ISSUE_BY_ID[a.id])return 'Your edict: '+String(ISSUE_BY_ID[a.id].t||ISSUE_BY_ID[a.id].title||'a decision').slice(0,80);
  if((n.intel||[]).length>(old.intel||[]).length)return 'You spied on them';
  return d>0?'Relations improved':'Relations soured';
}
NORM_HOOKS.push((n,d)=>{
  const idOk=v=>typeof v==='string'&&v.length>0&&v.length<=128,tm=v=>typeof v==='number'&&isFinite(v)&&v>0;
  if(typeof d.alm==='string'&&d.alm.length<=128)n.alm=d.alm;
  if(Array.isArray(d.alp))n.alp=d.alp.filter(e=>e&&tm(e.t)&&(RES.includes(e.k)||e.k==='gold'&&Number.isInteger(e.q)&&e.q<=AL_RULES.gold.give)&&typeof e.q==='number'&&e.q>0&&e.q<=1000&&idOk(e.a)).slice(-20).map(e=>({t:e.t,k:e.k,q:e.q,a:e.a,...(e.ti?{ti:1}:{})}));
  if(Array.isArray(d.cta))n.cta=d.cta.filter(e=>e&&idOk(e.w)&&idOk(e.e)&&tm(e.t)).slice(-20).map(e=>({w:e.w,e:e.e,t:e.t}));
  if(Array.isArray(d.gwl))n.gwl=d.gwl.filter(e=>e&&idOk(e.i)&&Number.isFinite(e.d)&&tm(e.t)).slice(-80).map(e=>({i:e.i,d:Math.round(e.d),t:e.t,w:typeof e.w==='string'?e.w.slice(0,100):''}));
  /* alliance types: alw, the alliance whose code the nation wears in chat (the server's allyOf a, for lines it signs);
     alg, the ally a defence pact member stands guard for {to, t} */
  if(typeof d.alw==='string'&&d.alw.length<=128)n.alw=d.alw;
  if(d.alg&&typeof d.alg==='object'&&idOk(d.alg.to)&&tm(d.alg.t))n.alg={to:d.alg.to,t:d.alg.t};
  /* alliance roles (4 December 2026): alt, a tithe {a: alliance, p: percent of the day's surplus, d: the last day paid};
     als, the alliance-seeking board {ty: [types], t} */
  if(d.alt&&typeof d.alt==='object'&&idOk(d.alt.a)&&Number.isInteger(d.alt.p)&&d.alt.p>=1&&d.alt.p<=10)n.alt={a:d.alt.a,p:d.alt.p,d:typeof d.alt.d==='string'?d.alt.d.slice(0,10):''};
  if(d.als&&typeof d.als==='object'&&Array.isArray(d.als.ty)&&tm(d.als.t)){const ty=d.als.ty.filter(t=>AL_TY_KEYS.includes(t));if(ty.length)n.als={ty:[...new Set(ty)],t:d.als.t};}
  /* alAdT: the newest admission by this nation that its game has noted from an alliance's membership (alAdmitSync) */
  if(tm(d.alAdT))n.alAdT=d.alAdT;
});
function alPledge(k,q,aid){
  const A=alById(aid)||alMine();if(!A||!A.srv||!S.nation)return;
  const have=num0(stockNow(S.nation)[k]);q=Math.floor(Math.min(q,have,1000));
  if(!(q>0)){toast(`You have no ${resName(k)} to give.`);return;}
  const m=clone(S.nation);m._alp={k,q,a:A.id};commit(m);AL.give={k,q:''};
  toast(`${q} ${resName(k)} set aside for ${A.name}. The treasury counts it once your nation has saved.`);
  AL.credit=Date.now()+9000;render();
}
function alPending(A){const D=A.doc,lt=num0((D.dn[myId()]||{}).lt);return (S.nation.alp||[]).filter(p=>p.a===A.id&&p.t>lt);}

/* ── the member's game keeps things tidy: its own alliance mark, an old alliance moved over, the daily tally, pledges ── */
let alTickAt=0,alSoonT=0;
function alSoon(){clearTimeout(alSoonT);alSoonT=setTimeout(alTick,1200);}
function alTick(){
  /* the alliances may be here before the nation's own save is (connect): nothing is written over it until then (S.ownIn) */
  const n=S.nation;if(!n||OBS||S.mode!=='world'||!AL.ready||!S.ownIn||S.dissolving)return;
  const now=Date.now(),all=alMineAll(),W=alWornOf(myId()),want=W&&W.srv?W.id:'';
  if((n.alm||'')!==want||want&&(n.alli||n.allyOf)){const m=clone(n);m.alm=want;if(want){delete m.alli;m.allyOf='';}commit(m);}
  for(const A of all)if(A.legacy)alMigrateNow(A);
  const ask=k=>!AL.tried[k]||now-AL.tried[k]>600000;
  /* every alliance the player belongs to (and those where it waits in a clash): its daily tally, and a vote on its type
     that has run out */
  const mine=all.filter(A=>A.srv).concat(alClashes().map(c=>c.A).filter(A=>A.srv));
  for(const A of mine){const D=A.doc;
    if(now-(D.tt||0)>20*3600e3&&ask('tally:'+A.id)){AL.tried['tally:'+A.id]=now;alReq({op:'alTally',aid:A.id}).catch(()=>{});}
    if(D.tv&&now>=D.tv.end&&ask('vote:'+A.id)){AL.tried['vote:'+A.id]=now;alReq({op:'alVote',aid:A.id}).catch(()=>{});}}
  /* pledges the treasury has not counted yet: asked for once the save is likely in, then again a little later each time */
  const pend=all.filter(A=>A.srv).flatMap(A=>alPending(A).map(p=>({A,p})));
  const sig=pend.length?pend.map(o=>o.A.id).sort().join(',')+':'+Math.max(...pend.map(o=>o.p.t)):'';
  if(!AL.give2||AL.give2.sig!==sig)AL.give2={sig,n:0};
  if(sig&&now>=(AL.credit||0)&&AL.give2.n<8){AL.give2.n++;AL.credit=now+15000*AL.give2.n;for(const aid of new Set(pend.map(o=>o.A.id)))alReq({op:'alDonate',aid}).catch(()=>{});}
  try{alMoCheck();}catch(e){}
  try{alRolesTick(now,all,ask);}catch(e){}
  try{alAdmitSync(all);}catch(e){}
}
setInterval(()=>{try{alTick();}catch(e){}},15000);
/* nations this one let into an alliance (Open Doors, civic honours): the server marks each membership with the member
   who let it in (mem.by: who approved its request, or who sent the invitation it accepted, which the inviter's game
   never saw happen), and this game notes each once in its own log (aladmit), where the tally counts it. alAdT: the
   newest noted. Each goes in at its own time, so an old one sends no letter, and only older lines make room for it. */
function alAdmitSync(all){
  const n=S.nation,me=myId();if(!n||!Array.isArray(n.log))return;const w=num0(n.alAdT),add=[];let top=w;
  for(const A of all){if(!A||!A.srv)continue;for(const [id,m] of Object.entries(A.doc.mem))if(m&&m.by===me&&id!==me&&m.t>w){add.push({t:m.t,k:'aladmit',a:id,b:nameOf(id),fx:A.name});top=Math.max(top,m.t);}}
  if(!add.length)return;
  const c=clone(n),fresh=new Set(add);c.alAdT=top;
  for(const e of add){const i=c.log.findIndex(l=>l.t<=e.t);c.log.splice(i<0?c.log.length:i,0,e);}
  for(let j=c.log.length-1;c.log.length>60&&j>=0;j--)if(!fresh.has(c.log[j]))c.log.splice(j,1);
  commit(c);
}
/* a nation that moves to another region, wakes from dormancy or is dissolved leaves every alliance it belongs to */
function alOwnIds(){return alMineAll().filter(A=>A.srv).concat(alClashes().map(c=>c.A).filter(A=>A.srv)).map(A=>({id:A.id,reg:A.doc.reg}));}
function alQuit(){if(S.mode!=='world')return Promise.resolve();return Promise.all(alOwnIds().map(o=>alReq({op:'alLeave',aid:o.id}).catch(()=>{})));}
moveTo=(f=>async function(){const L=alOwnIds();const r=await f.apply(this,arguments);if(S.nation)for(const o of L)if((S.nation.reg||REG.id)!==o.reg)alReq({op:'alLeave',aid:o.id}).catch(()=>{});return r;})(moveTo);
dormWake=(f=>function(){for(const o of alOwnIds())alReq({op:'alLeave',aid:o.id}).catch(()=>{});return f.apply(this,arguments);})(dormWake);
dissolve=(f=>async function(){try{await Promise.race([alQuit(),new Promise(r=>setTimeout(r,4000))]);}catch(e){}return f.apply(this,arguments);})(dissolve);

/* ── calls to arms: a member attacked by a nation outside the alliance ── */
function alCalls(now){
  const me=myId(),A=alMine(null,'def'),out=[];if(!A)return out;
  for(const m of A.members){if(m===me)continue;
    for(const x of allNations()){if(x.me||A.members.includes(x.id))continue;let w;try{w=pairWar(m,x.id);}catch(e){continue;}
      if(!w.war||w.agg!==x.id)continue;
      const ans=(S.nation.cta||[]).some(c=>c.w===m&&c.e===x.id&&c.t>=w.since);
      out.push({w:m,e:x.id,since:w.since,ans});}}
  return out.sort((a,b)=>b.since-a.since);
}
function alAnswerCall(w,e){
  const n=S.nation;if(!n)return;const now=Date.now(),m=clone(n);
  m.cta=(Array.isArray(m.cta)?m.cta:[]).filter(c=>now-c.t<30*DAY).concat({w,e,t:now}).slice(-20);
  m.gw={...(m.gw||{})};m.gw[w]=clamp((m.gw[w]||0)+4,-GW_MAX,GW_MAX);
  m.log.unshift({t:now,k:'cta',a:w,b:nameOf(w),fx:nameOf(e)});m.log=m.log.slice(0,60);
  commit(m);toast(`You answered ${nameOf(w)}’s call to arms. Strike at ${nameOf(e)} from the war map.`);
  openMapAt(e);
}
/* who stood with an ally in one war: the members who answered its call, and the battles each fought for it */
function alWarHelp(w,e,since){
  const A=allianceOf(w);if(!A)return [];const out=[];
  for(const id of A.members){if(id===w)continue;const x=findNation(id);if(!x||x.npc)continue;
    const ans=(x.n.cta||[]).some(c=>c.w===w&&c.e===e&&c.t>=since),k=(x.n.conq||[]).filter(c=>c.w===w&&c.d===e&&c.t>=since).length;
    if(ans||k)out.push({id,ans,k});}
  return out;
}

/* ── the Diplomacy page ── */
const DP_TABS=[['overview','Overview'],['alliance','Alliance'],['relations','Relations'],['treaties','Treaties'],['ventures','Ventures'],['land','Land'],['wars','Wars'],['sanctions','Sanctions'],['gifts','Gifts']];
/* the tabs in five groups (11 December 2026): eleven tabs no longer fitted in a row. The groups make the row, and under
   it the pages of the group open, as pills (each group's row is drawn, the others hidden, so turning a page only
   switches what shows); a group opens on the page last open in it (AL.gp). A tab a later part adds
   to DP_TABS without a place here goes to a group of its own, More. The pages keep their tab ids (#dp-tab-<k>) and
   panes, so a link (#diplomacy/<tab>) or the bell opens the page itself, its group with it. The figures on the tabs
   (dpBadges): a page's own, and a group's the sum of its pages'; later parts add theirs to DP_BADGES */
const DP_GROUPS=[['overview','Overview',['overview']],['alliance','Alliance',['alliance','foreign']],['nations','Nations',['relations','embassies','gifts']],['agree','Agreements',['treaties','ventures','land']],['conflict','Conflict',['wars','sanctions']]];
const DP_BADGES=[];
for(const [k,v] of Object.entries({'Agreements':'Accords','Conflict':'Conflits'}))if(!(k in FR_UI))FR_UI[k]=v;
function dpGroups(){const have=DP_TABS.map(x=>x[0]),seen=new Set(),out=[];
  for(const [g,l,ks] of DP_GROUPS){const t=ks.filter(k=>have.includes(k));t.forEach(k=>seen.add(k));if(t.length)out.push([g,l,t]);}
  const rest=have.filter(k=>!seen.has(k));if(rest.length)out.push(['more','More',rest]);return out;}
function dpGroupOf(k){const G=dpGroups();return G.find(g=>g[2].includes(k))||G[0];}
/* the page a group opens on: the one last open in it, else its first */
function dpGroupPage(g){const gp=AL.gp||{};return g[2].includes(gp[g[0]])?gp[g[0]]:g[2][0];}
/* what labels a page's pane: its tab, or its group's when the group is that page alone */
function dpLbl(k){const g=dpGroupOf(k);return g[2].length>1?'dp-tab-'+k:'dp-grp-'+g[0];}
/* where a page's badge from the nav goes on the page (nvxMark): its own tab while its group is open, else its group */
function dpAt(k){return `.dp-grp:not(.on)[data-tabs~="${k}"],.dp-subt [data-v="${k}"]`;}
function dpBadges(now){const b=dpBadgeBase(now);for(const h of DP_BADGES){try{const o=h(now)||{};for(const k in o)if(o[k]>0)b[k]=(b[k]||0)+o[k];}catch(e){}}return b;}
function dpNavHTML(t,b){
  const G=dpGroups(),cur=dpGroupOf(t),n=v=>v?` <span class="gv-tab-n">${v}</span>`:'',lab=k=>(DP_TABS.find(x=>x[0]===k)||[k,k])[1];
  const top=`<div class="gv-tabs dp-tabs dp-grps" role="tablist" aria-label="Diplomacy">${G.map(([g,l,ks])=>{const on=g===cur[0];
    return `<button type="button" role="tab" id="dp-grp-${g}" class="gv-tab dp-grp${on?' on':''}" data-act="dp-grp" data-v="${g}" data-tabs="${ks.join(' ')}" aria-selected="${on}" aria-controls="${ks.length>1?'dp-subt-'+g:'dp-p-'+ks[0]}" tabindex="${on?0:-1}">${l}${n(ks.reduce((a,k)=>a+(b[k]||0),0))}</button>`;}).join('')}</div>`;
  const sub=G.filter(g=>g[2].length>1).map(([g,l,ks])=>`<div class="dp-subt" id="dp-subt-${g}" data-g="${g}" role="tablist" aria-label="${esc(l)}"${g===cur[0]?'':' hidden'}>${ks.map(k=>`<button type="button" role="tab" id="dp-tab-${k}" class="dp-tab${k===t?' on':''}" data-act="dp-tab" data-v="${k}" aria-selected="${k===t}" aria-controls="dp-p-${k}" tabindex="${k===t?0:-1}">${lab(k)}${n(b[k])}</button>`).join('')}</div>`).join('');
  return `<div class="dp-nav">${top}${sub}</div>`;
}
const alBusy=op=>AL.busy===op?' disabled aria-busy="true"':AL.busy?' disabled':'';
const alFlag=x=>`<span class="mflag">${flagSVG(x.n.flag,'Flag of '+x.n.name)}</span>`;
const alAgo=t=>{if(!t)return 'never';const d=Date.now()-t;return d<3600e3?'in the last hour':d<DAY?'today':d<2*DAY?'yesterday':Math.floor(d/DAY)+' days ago';};
function alLeaderAway(A){if(!A||!A.srv)return 0;const L=findNation(A.doc.ld);if(!L||L.me)return 0;const u=num0(L.n.updatedAt);return u?Date.now()-u:0;}
function alPopOf(A){return A.members.reduce((s,id)=>{const x=findNation(id);return s+(x?popNow(x.n):0);},0);}
function alRenown(D){const l=alLevel(D.xp),L=AL_RULES.levels,lo=L[l-1],hi=L[l];return {l,lo,hi,xp:Math.floor(D.xp),f:hi?clamp((D.xp-lo)/(hi-lo),0,1):1};}
function alRenownBar(D){const r=alRenown(D);return `<div class="al-xp"><span class="al-lv" title="Alliance level">Level ${r.l}</span><span class="bar al-bar" role="meter" aria-label="Renown" aria-valuemin="${r.lo}" aria-valuemax="${r.hi||r.xp}" aria-valuenow="${r.xp}"><i style="width:${Math.round(r.f*100)}%"></i></span><span class="hint">${fmt0(r.xp)} renown${r.hi?` · ${fmt0(r.hi-r.xp)} to level ${r.l+1}`:' · the highest level'}</span></div>`;}
/* a role's title: each type names its leader and officers its own way (AL_TY_UI) */
const alRoleWord=(r,ty,D)=>r&&r!=='m'?alTitle(D||{ty},r):'Member';

/* what waits for the player, each with its own buttons */
function dpWaiting(now){
  const me=myId(),items=[],P=politics(),mine=alMineAll().filter(A=>A.srv);
  for(const B of P.al.values())if(B.srv&&B.invited.includes(me)&&!B.members.includes(me))
    items.push({k:'inv',h:`${alSealSVG(B,'sm')}<span>${alTyMark(B.ty)} <b>${esc(B.name)}</b>, a ${esc(AL_TY_UI[B.ty].n.toLowerCase())}, has invited you to join. ${B.members.length} ${B.members.length===1?'member':'members'}.</span>`,b:`<button type="button" class="btn sm" data-act="dp-join" data-id="${esc(B.id)}"${alBusy('alRequest')}>Join</button><button type="button" class="btn ghost sm" data-act="dp-decline" data-id="${esc(B.id)}"${alBusy('alCancel')}>Decline</button><button type="button" class="linkish small" data-act="al-page" data-id="${esc(B.id)}">See the alliance</button>`});
  /* a clash: an alliance of the player's took a type the player already holds in another */
  for(const c of alClashes()){const O=c.other,w=AL_TY_UI[c.ty].n.toLowerCase();
    items.push({k:'clash',h:`${alTyMark(c.ty)}<span><b>${esc(c.A.name)}</b> became a ${esc(w)}, and you are already in one: <b>${esc(O.name)}</b>. Choose which to leave${c.until?' by '+esc(fmtDate(c.until)):''}. Until then only ${esc(O.name)} counts; after that you leave ${esc(c.A.name)}.</span>`,
      b:`<button type="button" class="btn sm" data-act="dp-clash-leave" data-aid="${esc(c.A.id)}"${alBusy('alLeave')}>Leave ${esc(c.A.name)}</button><button type="button" class="btn ghost sm" data-act="dp-clash-leave" data-aid="${esc(O.id)}"${alBusy('alLeave')}>Leave ${esc(O.name)}</button>`});}
  for(const A of mine){
    if(alMay(A,me,'gate'))for(const id of A.pending){const x=findNation(id);if(!x)continue;const note=(A.doc.rq[id]||{}).x;
      items.push({k:'req',h:`${alFlag(x)}<span><b>${nationLink(x.id,x.n.name,false)}</b> asks to join ${esc(A.name)}${note?`: “${esc(note)}”`:'.'}</span>`,b:`<button type="button" class="btn sm" data-act="dp-approve" data-id="${esc(id)}" data-aid="${esc(A.id)}"${alBusy('alAnswer')}${alFull(A)?' disabled title="No place left"':''}>Approve</button><button type="button" class="btn ghost sm" data-act="dp-reject" data-id="${esc(id)}" data-aid="${esc(A.id)}"${alBusy('alAnswer')}>Decline</button>`});}
    const V=A.doc.tv;
    if(V&&now<V.end&&!V.y[me]&&!V.n[me])items.push({k:'vote',h:`${alTyMark(V.ty)}<span><b>${esc(A.name)}</b> votes on becoming a ${esc(AL_TY_UI[V.ty].n.toLowerCase())}, until ${esc(fmtDate(V.end))}. ${esc(alVoteClashWords(A,V.ty))}</span>`,
      b:`<button type="button" class="btn sm" data-act="dp-vote" data-aid="${esc(A.id)}" data-v="yes"${alBusy('alVote')}>Vote yes</button><button type="button" class="btn ghost sm" data-act="dp-vote" data-aid="${esc(A.id)}" data-v="no"${alBusy('alVote')}>Vote no</button>`});
    if(alPactAsks(A))for(const [bid,r] of Object.entries(A.doc.rel)){const B=P.al.get(bid);if(r.k!=='pact'||r.st!=='asked'||!B||!B.srv)continue;
      items.push({k:'pact',h:`${alBanner(B.doc,'sm')}<span><b>${esc(B.name)}</b> offers ${esc(A.name)} a pact.</span>`,b:`<button type="button" class="btn sm" data-act="dp-ar-yes" data-id="${esc(bid)}" data-aid="${esc(A.id)}">Accept</button><button type="button" class="btn ghost sm" data-act="dp-ar-no" data-id="${esc(bid)}" data-aid="${esc(A.id)}">Decline</button>`});}
  }
  for(const x of enemies()){const w=warWith(x.id);if(w.direct&&w.theyOffered&&!w.iOffered)items.push({k:'peace',h:`${alFlag(x)}<span><b>${esc(x.n.name)}</b> offers peace.</span>`,b:`<button type="button" class="btn sm" data-act="peace" data-id="${esc(x.id)}" data-terms="keep">Accept peace</button><button type="button" class="btn ghost sm" data-act="map-open" data-id="${esc(x.id)}">War map</button>`});}
  for(const c of alCalls(now).filter(c=>!c.ans)){const a=findNation(c.w),e=findNation(c.e);if(!a||!e)continue;
    items.push({k:'cta',h:`${alFlag(e)}<span><b>Call to arms.</b> ${esc(e.n.name)} attacked ${esc(a.n.name)}, your ally in a defence pact, ${relDays(c.since).replace(/^ ?\(|\)$/g,'')||'recently'}.</span>`,b:`<button type="button" class="btn danger sm" data-act="dp-cta" data-w="${esc(c.w)}" data-e="${esc(c.e)}">Answer the call</button><button type="button" class="btn ghost sm" data-act="dp-tab" data-v="wars">War room</button>`});}
  const gifts=gfIncoming().filter(g=>!g.reply);
  if(gifts.length)items.push({k:'gift',h:`<span class="al-wi-g" aria-hidden="true">✉</span><span>${gifts.length===1?`<b>${esc(gifts[0].from.n.name)}</b> sent you ${esc(fill(GF_KINDS[gifts[0].k][1],gifts[0].from.n))}.`:`${gifts.length} gifts are waiting for your thanks.`}</span>`,b:`<button type="button" class="btn sm" data-act="dp-tab" data-v="gifts">Answer</button>`});
  for(const T of tyIncoming())items.push({k:'treaty',h:`<span class="al-wi-g" aria-hidden="true">§</span><span><b>${esc(nameOf(T.a))}</b> offers you ${esc(tyA(T.k))}.</span>`,b:`<button type="button" class="btn sm" data-act="dp-ty-yes" data-id="${esc(T.id)}">Accept</button><button type="button" class="btn ghost sm" data-act="dp-ty-no" data-id="${esc(T.id)}">Decline</button>`});
  for(const V of jvIncoming(now)){const a=jvAsk(V,now),x=findNation(a.from);items.push({k:'venture',h:`${x?alFlag(x):'<span class="al-wi-g" aria-hidden="true">⇄</span>'}<span><b>${esc(nameOf(a.from))}</b> ${esc(a.rest)}</span>`,b:`<button type="button" class="btn sm" data-act="dp-tab" data-v="ventures">See the offer</button>`});}
  const C=alChatA();if(C&&alChatUnread())items.push({k:'chat',h:`${alBanner(C.doc,'sm')}<span>${alChatUnread()===1?'A new message':alChatUnread()+' new messages'} in ${esc(C.name)}’s channel.</span>`,b:`<button type="button" class="btn ghost sm" data-act="dp-sub" data-v="channel" data-ty="${esc(C.ty)}">Read</button>`});
  return items;
}
/* how many of an alliance's players already hold a type elsewhere: each would have to choose one if it took that type */
function alVoteClash(A,ty){return A.members.filter(id=>{if(NPC_SET.has(id))return false;const o=seatsOf(id)[ty];return !!o&&o!==A;}).length;}
function alVoteClashWords(A,ty){const k=alVoteClash(A,ty),w=(AL_TY_UI[ty]||AL_TY_UI.def).n.toLowerCase();return k?`${k===1?'One member is':k+' members are'} already in another ${w} and would have to leave one of the two.`:`No member is in another ${w}.`;}
function dpWaitingHTML(now){
  const it=dpWaiting(now);
  return `<section class="dp-wait${it.length?'':' none'}" aria-labelledby="dp-wait-h"><h2 class="dp-wait-h" id="dp-wait-h">${it.length?`Waiting for you <span class="chip">${it.length}</span>`:'Nothing is waiting for you'}</h2>
    ${it.length?`<ul class="dp-wl">${it.map(x=>`<li class="dp-wi k-${x.k}"><span class="dp-wt">${x.h}</span><span class="dp-wb">${x.b}</span></li>`).join('')}</ul>`:'<p class="hint">Invitations, requests to join, treaties and border proposals offered, offers of peace, calls to arms and gifts appear here as they arrive.</p>'}</section>`;
}

/* the relations: every nation the player deals with */
function dpRelSet(){
  const me=myId(),n=S.nation,ids=new Set(),T=territory();
  const P=cellOf(n.loc)>=0?geoProfile(me):null;if(P)for(const o of P.nb)ids.add(o.id);
  for(const A of alMineAll())A.members.forEach(id=>ids.add(id));
  enemies().forEach(x=>ids.add(x.id));
  try{dealsOf(me).forEach(d=>ids.add(d.a===me?d.b:d.a));}catch(e){}
  gfIncoming().forEach(g=>ids.add(g.from.id));gfOutgoing(Date.now()).forEach(g=>{if(g.x)ids.add(g.x.id);});
  for(const id of Object.keys(n.gw||{}))if(gwOf(n,id))ids.add(id);
  ids.delete(me);return {ids:[...ids].filter(id=>findNation(id)),P,T};
}
function dpRelRow(id,ctx){
  const me=myId(),n=S.nation,x=findNation(id);if(!x)return null;
  /* an ally: a fellow member of any of the player's alliances (alliance types), or of its computer alliance */
  const ws=warWith(id),now=Date.now(),ally=sameAlliance(me,id)||alSame(me,id),nb=ctx.P&&ctx.P.nb.find(o=>o.id===id);
  const mine=gwOf(n,id),theirs=x.npc?null:gwOf(x.n,me);
  const i=ctx.T.byId[me],j=ctx.T.byId[id],dist=i!==undefined&&j!==undefined?hexDist(ctx.T.list[i].cap,ctx.T.list[j].cap):null;
  let deals=0;try{deals=dealsOf(me).filter(d=>d.a===id||d.b===id).length;}catch(e){}
  const gifts=gfIncoming().some(g=>g.from.id===id)||gfOutgoing(now).some(g=>g.x&&g.x.id===id);
  const st=ws.war?'war':ally?'ally':(ws.truceUntil||0)>now?'truce':'peace';
  return {id,x,ws,st,ally,nb:!!nb,border:!!(nb&&nb.e),mine,theirs,aff:x.npc?affinity(x.n,n):relScore(x),dist,deals,gifts};
}
function dpRelations(){
  const ctx=dpRelSet(),q=String(AL.relQ||'').trim().toLowerCase(),f=AL.relF||'all',sort=AL.relSort||'gw';
  let ids=ctx.ids;
  if(q)ids=allNations().filter(x=>!x.me&&String(x.n.name).toLowerCase().includes(q)).map(x=>x.id);
  let rows=ids.map(id=>dpRelRow(id,ctx)).filter(Boolean);
  const F={all:()=>true,nb:r=>r.nb,allies:r=>r.ally,rivals:r=>r.st==='war'||r.st==='truce'||r.mine<=-3||(r.theirs!=null&&r.theirs<=-3),trade:r=>r.deals>0,gifts:r=>r.gifts};
  const counts=Object.fromEntries(Object.keys(F).map(k=>[k,rows.filter(F[k]).length]));
  rows=rows.filter(F[f]||F.all);
  const S2={gw:(a,b)=>b.mine-a.mine||a.x.n.name.localeCompare(b.x.n.name),dist:(a,b)=>(a.dist??1e9)-(b.dist??1e9),name:(a,b)=>a.x.n.name.localeCompare(b.x.n.name),size:(a,b)=>popNow(b.x.n)-popNow(a.x.n)};
  rows.sort(S2[sort]||S2.gw);
  const canInv=alMineAll().filter(A=>A.srv&&alMay(A,myId(),'gate')&&!alFull(A)),gwl=Array.isArray(S.nation.gwl)?S.nation.gwl:[];
  const chip={war:'<span class="chip war">At war</span>',ally:'<span class="chip ok">Ally</span>',truce:'<span class="chip">Truce</span>',peace:''};
  /* the alliances the two share, by their marks */
  const shared=id=>{const s=seatsOf(id);return alMineAll().filter(A=>s[A.ty]===A).map(A=>alTyMark(A.ty,'al-tym-s')).join('');};
  const gw=(v,lbl)=>`<span class="dp-gw ${v>=10?'up':v<=-3?'down':''}" title="${lbl}">${esc(gwWord(v))} <b>${v>0?'+':''}${v}</b></span>`;
  const body=rows.map(r=>{const x=r.x,id=esc(r.id),open=AL.relOpen===r.id,why=gwl.filter(e=>e.i===r.id).slice(-8).reverse();
    const acts=[`<button type="button" class="btn ghost sm" data-act="dp-gift" data-id="${id}">Gift</button>`,
      r.st!=='war'?`<button type="button" class="btn ghost sm" data-act="trade-go" data-id="${id}">Trade</button>`:'',
      r.st!=='war'?`<button type="button" class="btn ghost sm" data-act="dp-ty-go" data-id="${id}">Treaty</button>`:'',
      r.st!=='war'&&r.border&&S.mode==='world'?`<button type="button" class="btn ghost sm" data-act="jv-go" data-id="${id}">Joint venture</button>`:'',
      r.st!=='war'?canInv.filter(A=>!seatsOf(r.id)[A.ty]&&!A.invited.includes(r.id)).map(A=>`<button type="button" class="btn ghost sm" data-act="al-invite" data-id="${id}" data-aid="${esc(A.id)}">${alTyMark(A.ty,'',true)}Invite to ${esc(alCode(A.name,A.doc.tg))}</button>`).join(''):'',
      `<button type="button" class="btn ghost sm" data-act="sx-go" data-id="${id}">Sanctions</button>`,
      `<button type="button" class="btn ghost sm" data-act="spy-go" data-id="${id}">Spy</button>`,
      `<button type="button" class="btn ghost sm" data-act="map-open" data-id="${id}">Map</button>`].join('');
    return `<li class="dp-rel${open?' open':''}"><div class="dp-rel-h">${alFlag(x)}<span class="dp-rel-n">${nationLink(x.id,x.n.name,false)}${x.npc?'<span class="chip">Computer</span>':''}${chip[r.st]}${r.ally?shared(r.id):''}${tyChips(r.id)}${alliancesOf(r.id).length&&!r.ally?`<span class="hint">${esc(allianceName(r.id))}</span>`:''}</span>
      <span class="dp-rel-f"><span>${gw(r.mine,x.npc?'How they regard you':'Your record with them')}${r.theirs!=null?` · ${gw(r.theirs,'Their record with you')}`:''}</span>
      <span class="hint">${x.npc?`Affinity ${r.aff}`:`Likes you ${r.aff??'–'} of 100`} · ${r.border?'Shares a border':r.dist!=null?r.dist+(r.dist===1?' hex':' hexes')+' away':'Not on the map'}${r.deals?` · ${r.deals} ${r.deals===1?'deal':'deals'}`:''}</span></span>
      <button type="button" class="linkish small dp-why" data-act="dp-why" data-id="${id}" aria-expanded="${open}">${open?'Hide':'Why?'}</button></div>
      ${open?`<div class="dp-rel-x"><p class="lbl">What moved your goodwill with ${esc(x.n.name)}</p>${why.length?`<ul class="dp-whyl">${why.map(e=>`<li><b class="${e.d>0?'up':'down'}">${e.d>0?'+':'−'}${Math.abs(e.d)}</b> ${esc(e.w)} <span class="hint">${esc(fmtDate(e.t))}</span></li>`).join('')}</ul>`:`<p class="hint">Nothing recorded yet. From now on every change is noted here: edicts that involve them, gifts, wars and calls to arms.</p>`}
      ${x.npc?`<p class="hint">A computer nation weighs your goodwill and how close your values are (affinity). At ${ALLY_MIN} or more it will join your alliance.</p>`:''}</div>`:''}
      <div class="dp-rel-a">${acts}</div></li>`;}).join('');
  const chips=[['all','All'],['nb','Neighbours'],['allies','Allies'],['rivals','Rivals'],['trade','Trade partners'],['gifts','Gifts']];
  return `<div class="dp-rel-top"><div class="seg dp-relf" role="group" aria-label="Show">${chips.map(([k,l])=>`<button type="button" class="seg-b${f===k?' on':''}" data-act="dp-relf" data-v="${k}" aria-pressed="${f===k}">${l} <span class="dp-n">${counts[k]}</span></button>`).join('')}</div>
    <div class="dp-rel-tools"><label class="dp-search"><span class="sr">Find a nation</span><input class="input" id="dp-rel-q" type="search" placeholder="Find any nation in the region" value="${esc(AL.relQ||'')}" autocomplete="off"></label>
    <label class="dp-sort"><span>Sort</span><select class="input" id="dp-rel-sort">${[['gw','Goodwill'],['dist','Distance'],['size','Size'],['name','Name']].map(([k,l])=>`<option value="${k}"${sort===k?' selected':''}>${l}</option>`).join('')}</select></label>
    <button type="button" class="btn ghost sm" data-act="dp-lens" data-v="dip">Show on the map</button></div></div>
    ${rows.length?`<ul class="dp-rels">${body}</ul>`:`<p class="muted">${q?'No nation of that name in the region.':f==='all'?'You have no dealings with other nations yet. Neighbours appear once you settle on the map; gifts, trade and alliances add more.':'None just now.'}</p>`}
    <p class="hint dp-rel-note">Goodwill is each side’s own record: what your choices have done to the relationship, from −${GW_MAX} to +${GW_MAX}. It rises with gifts (up to ${GF_GW_TOP}), with friendly edicts and by answering calls to arms, and falls with war and unfriendly edicts.</p>`;
}

/* the Overview: standing at a glance, and help for a small nation */
function dpOverview(now){
  const n=S.nation,me=myId(),en=enemies(),ctx=dpRelSet(),rows=ctx.ids.map(id=>dpRelRow(id,ctx)).filter(Boolean);
  const fr=rows.filter(r=>r.mine>=10).length,cold=rows.filter(r=>r.mine<=-3).length,best=rows.slice().sort((a,b)=>b.mine-a.mine)[0];
  const card=(h,b,a)=>`<div class="dp-card"><p class="eyebrow">${h}</p>${b}${a?`<div class="row dp-card-a">${a}</div>`:''}</div>`;
  /* the four seats: one alliance of each type, as many as the people allow */
  const st=seatsOf(me),popN=popNow(n,now),k=alSeatsFor(popN),nx=alSeatNext(popN),held=alSeatsHeld(me),cl=alClashes();
  const seatLi=t=>{const A=st[t]&&!st[t].npc?st[t]:null,c=cl.find(x=>x.ty===t);
    return `<li class="dp-seat al-th-${t}">${alTyMark(t,'',true)}<span class="dp-seat-t"><b>${esc(AL_TY_UI[t].n)}</b>${A?` <button type="button" class="linkish" data-act="dp-alty" data-v="${t}">${esc(A.name)}</button>${A.srv?` <span class="hint">${esc(alRoleWord(alRoleOf(A,me),t,A.doc))}</span>`:''}`:' <span class="hint">none</span>'}${c?` <span class="chip warn">Choose: ${esc(c.A.name)} too</span>`:''}</span></li>`;};
  const alCard=card('Your alliances',`<ul class="dp-seats">${AL_TY_KEYS.map(seatLi).join('')}</ul><p class="hint">${held} of ${k} ${k===1?'seat':'seats'} taken${nx?` · another opens at ${fmtPopShort(nx)} people`:''}. One alliance of each type.</p>`,
    `<button type="button" class="btn sm" data-act="dp-tab" data-v="alliance">${alMineAll().length?'Open your alliances':'Find an alliance'}</button>`);
  const warCard=card('Standing',en.length?`<p class="dp-big down">At war with ${en.length} ${en.length===1?'nation':'nations'}</p><p class="hint">${esc(list(en.slice(0,4).map(x=>x.n.name)))}${en.length>4?' and more':''}.</p>`:`<p class="dp-big">At peace</p><p class="hint">${(()=>{const t=allNations().filter(x=>!x.me&&(warWith(x.id).truceUntil||0)>now);return t.length?'Truces with '+esc(list(t.map(x=>x.n.name)))+'.':'No wars and no truces.';})()}</p>`,
    `<button type="button" class="btn ghost sm" data-act="dp-tab" data-v="wars">Wars</button>${en.length?'<button type="button" class="btn ghost sm" data-act="war-front">War map</button>':''}`);
  const relCard=card('Relations',`<p class="dp-big">${rows.length} ${rows.length===1?'nation':'nations'}</p><p class="hint">${fr} warm or better, ${cold} cool or worse.${best&&best.mine>0?` Closest: ${esc(best.x.n.name)} (${esc(gwWord(best.mine).toLowerCase())}).`:''}</p>`,`<button type="button" class="btn ghost sm" data-act="dp-tab" data-v="relations">Relations</button><button type="button" class="btn ghost sm" data-act="dp-lens" data-v="dip">On the map</button>`);
  const sent=gfSent(n).filter(g=>gfToday(g.t)===gfToday(now)).length;
  const giftCard=card('Gifts',`<p class="dp-big">${sent} of ${GF_DAY} sent today</p><p class="hint">A postcard, a banknote or a hamper of ${esc(n.dish||'the national dish')} raises your goodwill by ${GF_GW}.</p>`,`<button type="button" class="btn ghost sm" data-act="dp-tab" data-v="gifts">Send a gift</button>`);
  const small=!canFeature(n,'alli'),pop=popNow(n,now),goal=featureAt('alli');
  const guide=small?`<section class="dp-guide" aria-labelledby="dp-guide-h"><h2 class="h2" id="dp-guide-h">What you can do now</h2>
    <p class="muted">Founding an alliance opens at ${fmtPopShort(goal)} people, and declaring war at ${fmtPopShort(featureAt('war'))}. Until then:</p>
    <div class="dp-prog"><span class="bar"><i style="width:${Math.round(clamp(pop/goal,0,1)*100)}%"></i></span><span class="hint">${fmtPop(pop)} of ${fmtPopShort(goal)} people</span></div>
    <ul class="dp-todo"><li><b>Join an alliance.</b> You can join one at any size, by invitation or by asking.<button type="button" class="btn ghost sm" data-act="dp-tab" data-v="alliance">Alliances</button></li>
      <li><b>Make friends.</b> Gifts raise goodwill, and computer nations with goodwill and similar values will join your alliance later.<button type="button" class="btn ghost sm" data-act="dp-tab" data-v="gifts">Send a gift</button></li>
      <li><b>Trade.</b> A deal swaps what you have spare for what you lack, and counts as friendship.<button type="button" class="btn ghost sm" data-act="go" data-v="trade">Trade</button></li>
      <li><b>Grow.</b> Edicts that help the economy and your people bring the milestone closer.<button type="button" class="btn ghost sm" data-act="go" data-v="issues">Edicts</button></li></ul></section>`:'';
  const how=`<section class="dp-how${AL.how?' open':''}"><button type="button" class="dp-how-b" data-act="dp-how" aria-expanded="${!!AL.how}"><span class="h2">How alliances work</span><span class="hint">${AL.how?'Hide':'Show'}</span></button>${AL.how?`<div class="dp-how-x">
    <p><b>One of each type.</b> A nation belongs to at most one alliance of each type: a defence pact, a trade bloc, a cultural union and a research accord. Its people decide how many: the first two at any size, the third at ${fmtPopShort(AL_RULES.seatPop[2])} and the fourth at ${fmtPopShort(AL_RULES.seatPop[3])} people.</p>
    <p>${typeof cptOn==='function'&&cptOn()?`<b>Only a defence pact calls its members to arms.</b> Attack one of its members and the others can join the war, each with a war of its own; nobody is at war only because an ally is. A member at war joins or leaves the pact at peace.`:`<b>Only a defence pact fights together.</b> Attack one of its members and you are at war with all of them: their armies join each other’s attacks and defend each other’s land, and a member attacked sends the others a call to arms.`} Trade blocs, cultural unions and research accords share their bonuses, never their wars.</p>
    <p><b>Types.</b> ${AL_TY_KEYS.map(t=>`${alTyMark(t,'',true)}<b>${esc(AL_TYPES[t].n)}:</b> ${esc(AL_TYPES[t].d)}`).join(' ')}</p>
    <p><b>Changing the type.</b> The leader puts a new type to the members’ vote, which runs two days (an alliance of one player changes at once), and a type changes at most once a week. A member already in an alliance of the new type has a week to leave one of the two; until then only the first counts, and after that it leaves the one that changed.</p>
    <p><b>Leader and officers.</b> The leader decides the charter and roles; officers invite and admit nations. If the leader leaves or is away for 7 days, the longest-serving officer or member takes over. Each type has its own titles.</p>
    <p><b>Renown and level.</b> Members earn renown by playing, trading with each other, sending each other gifts, fighting in each other’s wars, answering calls and giving to the treasury, and each type counts its own kind twice: battles and calls in a defence pact, deals in a trade bloc, gifts in a cultural union, members who play in a research accord. An alliance starts with ${AL_RULES.places} member places (computer members count), and each level adds two more and new banner designs.</p>
    <p><b>Treasury and projects.</b> Members give resources; the leader and officers spend them on the projects of their alliance’s type, which help every member.</p></div>`:''}</section>`;
  return `<div class="dp-cards">${alCard}${warCard}${relCard}${giftCard}</div>${guide}${how}`;
}

/* the Wars tab: the wars, then the war room of the player's defence pact for every call to arms */
function dpWarRoom(now){
  const me=myId(),A=alMine(null,'def');if(!A)return '';
  const calls=alCalls(now),mine=[];
  for(const x of enemies()){const w=pairWar(me,x.id);if(w.war&&w.agg===x.id)mine.push({w:me,e:x.id,since:w.since,self:true});}
  const all=mine.concat(calls);if(!all.length)return `<section class="dip-sec"><h2 class="h2">War room</h2><p class="muted">No member of ${esc(A.name)} is under attack. When one is, the defence pact’s other members get a call to arms here.</p></section>`;
  return `<section class="dip-sec"><h2 class="h2">War room</h2><ul class="dp-wr">${all.map(c=>{const a=findNation(c.w),e=findNation(c.e);if(!a||!e)return '';const help=alWarHelp(c.w,c.e,c.since);
    return `<li class="dp-wr-i"><p><b>${esc(e.n.name)}</b> attacked ${c.self?'you':esc(a.n.name)} on ${esc(fmtDate(c.since))}.</p>
      <p class="hint">${help.length?help.map(h=>`${esc(nameOf(h.id))}${h.ans?' answered the call':''}${h.k?`${h.ans?' and':''} fought ${h.k} ${h.k===1?'battle':'battles'}`:''}`).join('; ')+'.':'No ally has answered yet.'}</p>
      <div class="row">${c.self?'':c.ans?'<span class="chip ok">You answered</span>':`<button type="button" class="btn danger sm" data-act="dp-cta" data-w="${esc(c.w)}" data-e="${esc(c.e)}">Answer the call</button>`}<button type="button" class="btn ghost sm" data-act="map-open" data-id="${esc(c.e)}">War map</button></div></li>`;}).join('')}</ul></section>`;
}
/* the Gifts tab: a gift to send, then what came and went */
function dpGifts(now){
  const to=S.gfTo&&findNation(S.gfTo)&&!findNation(S.gfTo).me?S.gfTo:'',ctx=dpRelSet();
  const pick=allNations().filter(x=>!x.me).sort((a,b)=>(ctx.ids.includes(b.id)-ctx.ids.includes(a.id))||a.n.name.localeCompare(b.n.name));
  return `<section class="section"><h2 class="h2">Send a gift</h2><label class="field dp-gf-to"><span class="cz-flab">To</span><select class="input" id="dp-gf-to"><option value="">Choose a nation…</option>${pick.map(x=>`<option value="${esc(x.id)}"${x.id===to?' selected':''}>${esc(x.n.name)}${x.npc?' (computer)':''}</option>`).join('')}</select></label></section>
    ${to?gfForm(findNation(to),now):''}${gfSection(now)}`;
}

/* ── the Alliance tab ── */
function alHead(A,pub){
  const D=A.doc,me=myId(),r=alRoleOf(A,me),L=findNation(D.ld),U=AL_TY_UI[D.ty]||AL_TY_UI.def;
  return `<div class="al-head" style="${alVars(D)}"><span class="al-livery" aria-hidden="true"></span>${alBanner(D,'lg')}<div class="al-head-t">${pub?'':`<p class="eyebrow">${alTyMark(D.ty,'',true)}Your ${esc(U.n.toLowerCase())}${r?' · '+esc(alRoleWord(r,D.ty,D)):''}</p><h2 class="al-name">${esc(A.name)}</h2>`}${D.mo?`<p class="al-motto">“${esc(D.mo)}”</p>`:''}
    <p class="al-facts">${alTagBadge(A.name,D.tg,D.col)}<span class="chip al-ty al-ty-${esc(D.ty)}">${alTyMark(D.ty,'al-tym-s',true)}${esc(U.n)}</span><span>${alCount(A)} of ${alPlaces(D)} places${Object.keys(D.rs).filter(id=>D.mem[id]).length?` · ${Object.keys(D.rs).filter(id=>D.mem[id]).length} in reserve`:''}</span><span>${armiesWords(A.members)}</span><span>${esc(alTitle(D,'ld'))}: ${L?nationLink(L.id,L.n.name,L.me):'nobody yet'}</span><span>Founded ${esc(fmtDate(D.t))}</span><span>${esc(AL_ACCESS[D.acc][0])}</span></p>
    ${alRenownBar(D)}${alWeekHTML(A)}${pub?'':`<p class="al-links"><button type="button" class="linkish small" data-act="al-page" data-id="${esc(A.id)}">Public page</button><button type="button" class="linkish small" data-act="dp-layer" data-v="${esc(D.ty)}">${esc(cap1(U.p))} on the map</button></p>`}</div><div class="al-head-ar">${alArmsSVG(D,{label:'The arms of '+A.name})}</div></div>`;
}
/* the members: as a court (alCourtHTML) above the roll, or the roll alone; each browser keeps its choice */
function alMemView(){try{return localStorage.getItem('edictum.al.mv')==='list'?'list':'court';}catch(e){return 'court';}}
function alMembersPane(A,manage){const v=alMemView();
  return `<div class="seg al-mv" role="group" aria-label="Show the members as">${[['court','A court'],['list','A list']].map(([k,l])=>`<button type="button" class="seg-b${v===k?' on':''}" data-act="al-mv" data-v="${k}" aria-pressed="${v===k}">${l}</button>`).join('')}</div>${v==='court'?alCourtHTML(A):''}${alMembersHTML(A,manage)}${alContribHTML(A)}`;}
function alMembersHTML(A,manage){
  const D=A.doc,me=myId(),myR=alRoleOf(A,me),ids=Object.keys(D.mem).concat(Object.keys(D.npc)),away=alLeaderAway(A),now=Date.now(),acts2=alActs(A,me),mw=alMotwOf(D,now);
  const rows=ids.map(id=>{const x=findNation(id),npc=!!D.npc[id];if(!x)return null;const active=A.members.includes(id),r=npc?'':alRoleOf(A,id)||alOfficeOf(D.mem[id])||'m';
    return {id,x,npc,active,wait:(A.waiting||[]).includes(id),r,t:npc?D.npc[id]:(D.mem[id]||{}).t};}).filter(Boolean).sort((a,b)=>(AL_RANK[b.r]||0)-(AL_RANK[a.r]||0)||(b.r==='s')-(a.r==='s')||a.npc-b.npc||a.t-b.t);
  const body=rows.map(o=>{const {id,x}=o,eid=esc(id),acts=[];
    if(manage&&!x.me){
      if(myR==='ld'&&!o.npc){acts.push(alOfficeSelect(A,id,o.r));
        acts.push(AL.lead===id?`<span class="dp-ask">Hand over the leadership? <button type="button" class="btn sm" data-act="dp-role" data-id="${eid}" data-r="ld">Make ${esc(alTitle(D,'ld'))}</button><button type="button" class="btn ghost sm" data-act="dp-lead" data-id="">Cancel</button></span>`:`<button type="button" class="linkish small" data-act="dp-lead" data-id="${eid}">Make ${esc(alTitle(D,'ld'))}…</button>`);}
      if(alMay(A,me,'gate')&&o.r!=='ld'&&(myR==='ld'||o.npc||o.r==='m'||myR==='s'&&o.r!=='s'))acts.push(AL.kick===id?`<span class="dp-ask">Remove ${esc(x.n.name)}? <button type="button" class="btn danger sm" data-act="al-withdraw" data-id="${eid}">Remove</button><button type="button" class="btn ghost sm" data-act="dp-kick" data-id="">Cancel</button></span>`:`<button type="button" class="linkish small" data-act="dp-kick" data-id="${eid}">Remove…</button>`);}
    if(manage&&acts2&&!o.npc&&o.active&&!x.me)acts.push(mw&&mw.id===id?'':`<button type="button" class="linkish small" data-act="alr-motw" data-id="${eid}"${alBusy('alMotw')}>Member of the week</button>`);
    const waitTxt=o.wait?(()=>{const other=seatsOf(id)[D.ty],until=num0(D.cl[id]);return `also in ${other?esc(other.name):'another '+esc((AL_TY_UI[D.ty]||AL_TY_UI.def).n.toLowerCase())}: not counted until it chooses${until?' (by '+esc(fmtDate(until))+')':''}`;})():'';
    return `<li class="mem${o.active?'':' idle'}">${alFlag(x)}<span class="mem-n">${nationLink(x.id,x.n.name,x.me)}${alMemChips(A,id,o.r,o.npc,now)}${o.active?'':`<span class="hint">${o.wait?waitTxt:o.npc?'values drifted from the leader’s: not counted':'not counted'}</span>`}
      <span class="mem-s">${armyWords(x,now)} · joined ${esc(fmtDate(o.t))}${o.npc?'':' · played '+alAgo(num0(x.n.updatedAt))}</span></span>${acts.filter(Boolean).length?`<span class="mem-b">${acts.join('')}</span>`:''}</li>`;}).join('');
  const sec=Object.keys(D.mem).find(id=>id!==D.ld&&D.mem[id].r==='s');
  const awayNote=away>=AL_RULES.secondActs?`<p class="info">${esc(nameOf(D.ld))} has not played for ${Math.floor(away/DAY)} days.${sec?` ${esc(nameOf(sec))}, the ${esc(alTitle(D,'s'))}, acts for the ${esc(alTitle(D,'ld'))} meanwhile.`:''}${away>5*DAY?` After 7, ${sec?'the '+esc(alTitle(D,'s')):'the longest-serving holder of an office or member'} who still plays takes over.`:''}</p>`:'';
  return `${awayNote}${alOfficesHint(A)}<ul class="mems al-mems">${body}</ul>`;
}
function alRequestsHTML(A){
  const D=A.doc;if(!alMay(A,myId(),'gate'))return '';
  const req=A.pending.map(id=>{const x=findNation(id);if(!x)return '';const note=(D.rq[id]||{}).x;return `<li class="mem">${alFlag(x)}<span class="mem-n">${nationLink(x.id,x.n.name,false)}<span class="mem-s">${note?`“${esc(note)}”`:'No note.'} · asked ${esc(fmtDate((D.rq[id]||{}).t))}</span>${alMarkNote(id)}</span><span class="mem-b"><button type="button" class="btn sm" data-act="dp-approve" data-id="${esc(id)}"${alBusy('alAnswer')}${alFull(A)?' disabled title="No place left"':''}>Approve</button><button type="button" class="btn ghost sm" data-act="dp-reject" data-id="${esc(id)}"${alBusy('alAnswer')}>Decline</button></span></li>`;}).join('');
  const inv=A.invited.map(id=>{const x=findNation(id);if(!x)return '';return `<li class="mem">${alFlag(x)}<span class="mem-n">${nationLink(x.id,x.n.name,false)}<span class="mem-s">invited ${esc(fmtDate(D.iv[id]))}, no answer yet</span></span><button type="button" class="linkish small" data-act="al-withdraw" data-id="${esc(id)}">Withdraw</button></li>`;}).join('');
  return `${req?`<h3 class="lbl-h dp-h3">Requests to join</h3><ul class="mems">${req}</ul>`:''}${inv?`<h3 class="lbl-h dp-h3">Invitations sent</h3><ul class="mems">${inv}</ul>`:''}`;
}
function alLeaveHTML(A){
  const me=myId(),lead=alRoleOf(A,me)==='ld',others=A.members.filter(m=>m!==me&&!NPC_SET.has(m)).length,def=A.doc.ty==='def';
  if(!S.confirmLeave)return `<div class="row dp-leave"><button type="button" class="btn ghost" data-act="al-leave-ask">${lead&&!others?'Dissolve the alliance…':'Leave the alliance…'}</button>${lead&&others?`<button type="button" class="btn ghost" data-act="dp-disband-ask">Dissolve it…</button>`:''}</div>`;
  const dis=lead&&(S.alDisband||!others);
  return `<div class="war-box"><p class="war-k">${dis?'Dissolve':'Leave'} ${esc(A.name)}?</p>${dis?'':alLeaveWarn(A)}<p>${dis?'Every member leaves it, and the treasury, projects and channel are lost. Your other alliances are not touched.':lead?`You lead it: ${esc(nameOf(alNextLeader(A)))} takes over. ${def?cptLeaveSay()||'Your allies will no longer defend you, nor you them.':'You lose what it gives its members.'}`:def?(cptLeaveSay()||'Your allies will no longer defend you, and you will no longer defend them.')+' Resources you gave stay in the treasury.':'You lose what it gives its members. Resources you gave stay in the treasury.'}</p>
    <div class="row"><button type="button" class="btn danger solid" data-act="al-leave" data-aid="${esc(A.id)}"${alBusy('alLeave')}>${dis?'Dissolve the alliance':'Leave the alliance'}</button><button type="button" class="btn ghost" data-act="al-leave-cancel">Cancel</button></div></div>`;
}
function alNextLeader(A){const D=A.doc;return Object.entries(D.mem).filter(([id])=>id!==D.ld).sort((a,b)=>alHeir(b[1])-alHeir(a[1])||a[1].t-b[1].t).map(([id])=>id)[0]||'';}
function alChannelHTML(A){
  const C=AL.chat,me=myId(),mod=alMay(A,me,'mod'),U=AL_TY_UI[A.doc.ty]||AL_TY_UI.def,now=Date.now();
  const role=id=>{const r=alRoleOf(A,id);return r&&r!=='m'?r:'';};
  const msg=m=>{const r=role(m.a),notice=m.id==='dhaluun-customs-v1'&&m.a==='npc-cloudspine-dhaluun';return `<li class="al-msg${notice?' dh-warning':''}${m.a===me?' me':''}${r?' al-r-'+(r==='ld'?'ld':'o'):''}${(A.doc.pin||[]).includes(m.id)?' al-pinned':''}"><p class="al-msg-h">${notice?'<span class="dh-warning-label"><span aria-hidden="true">⚠</span> Imperial customs notice</span>':''}<b>${m.a===me?'You':nationLink(m.a,findNation(m.a)?findNation(m.a).n.name:m.nm,false)}</b>${chatDelegateBadge(m.a)}${r?`<span class="al-msg-r">${r==='ld'?alGlyph('leader'):''}${esc(alTitle(A.doc,r))}</span>`:''}<span class="hint">${esc(rel(m.t))}</span>${m.a===me||mod?`<button type="button" class="linkish small" data-act="dp-chat-del" data-id="${esc(m.id)}" aria-label="Delete this message">Delete</button>`:''}${alPinBtn(A,m)}</p>${m.cd?rgcCardHTML(m.cd,m,m.nm):''}${(m.x||!m.gf)&&!m.cd?`<p class="al-msg-x">${scrChatWith(m.a,()=>rgcText(m.x,m.mn)).replace(/\n/g,'<br>')}</p>`:''}${m.gf?gifHTML(m.gf,{nm:m.nm}):''}<div class="al-react" role="group" aria-label="React to this message">${RGC_RX.slice(0,8).map(([k,e,l])=>{const count=Object.values(m.rv||{}).filter(v=>v===k).length,mine=m.rv&&m.rv[me]===k;return `<button type="button" data-act="dp-react" data-id="${esc(m.id)}" data-k="${k}" aria-label="${esc(l)}" title="${esc(l)}" aria-pressed="${!!mine}">${e}${count?' '+count:''}</button>`;}).join('')}</div></li>`;};
  const ev=alEvents(A,alEvSince(C.list,now)).map(e=>({t:e.t,e}));
  const list=C.list.map(m=>({t:m.t,m})).concat(ev).sort((a,b)=>a.t-b.t).map(o=>o.m?msg(o.m):alEvLI(o.e)).join('');
  return `${alChanHead(A)}${alPinsHTML(A)}${A.doc.ty==='def'?alHornHTML(now,'ch'):''}<p class="hint">Only members of ${esc(A.name)} can read this channel. Its events stand between the messages.</p>${C.err?`<p class="err">${esc(C.err)}</p>`:''}
    <ol class="al-chat" id="al-chat" data-stick="al:${esc(A.id)}" aria-live="polite">${list+alPendHTML(C)||`<li class="hint">${C.ready||C.err?'No messages yet. Say hello to your allies.':'Opening the channel…'}</li>`}</ol>
    <ul class="rgc-mn" id="al-chat-mn" role="listbox" aria-label="Allies to mention" hidden></ul><form class="al-chat-f" id="al-chat-form" novalidate><label class="sr" for="al-chat-x">Message</label><textarea class="input" id="al-chat-x" rows="2" maxlength="1000" placeholder="Write to your allies" aria-autocomplete="list" aria-controls="al-chat-mn" aria-expanded="false">${esc(AL.draft||'')}</textarea><button class="btn" type="submit"${alBusy('alPost')}>Send</button></form>`;
}
function alTreasuryHTML(A){
  const D=A.doc,me=myId(),st=stockNow(S.nation),lv=alLevel(D.xp),can=alMay(A,me,'works'),pend=alPending(A),g=AL.give||{k:'goods',q:''},ty=D.ty;
  const res=RES.map(r=>`<div class="al-res"><span class="al-res-k">${resIco(r,'s')}${esc(RES_INFO[r][0])}</span><b>${fmt0(Math.floor(D.tr[r]||0))}</b></div>`).join('');
  const donors=Object.entries(D.dn).map(([id,v])=>({id,s:RES.reduce((a,r)=>a+num0(v[r]),0)})).filter(o=>o.s>0).sort((a,b)=>b.s-a.s).slice(0,5);
  /* the projects of this alliance's type and of every type; one of another type built before the type changed stays,
     doing nothing until the type comes back */
  const keys=Object.keys(AL_RULES.projects).filter(k=>{const t=AL_RULES.tyPj[k]||'';return !t||t===ty||num0(D.pj[k])>0;});
  const pj=keys.map(k=>{const P=AL_RULES.projects[k],at=num0(D.pj[k]),done=at>=P.max,cost=done?null:P.cost[at],need=done?0:P.lv[at],short=cost?RES.filter(r=>(D.tr[r]||0)+1e-9<(cost[r]||0)):[],pt=AL_RULES.tyPj[k]||'',off=pt&&pt!==ty;
    return `<li class="al-pj${done?' done':''}${off?' off':''}" id="al-pj-${k}" tabindex="-1"><p class="al-pj-h">${pt?alTyMark(pt,'al-tym-s',true):''}<b>${esc(AL_PJ[k][0])}</b><span class="al-pj-l" aria-label="Level ${at} of ${P.max}">${Array.from({length:P.max},(_,i)=>`<i class="${i<at?'on':''}"></i>`).join('')}</span></p><p class="hint">${esc(AL_PJ[k][1])}</p>
      ${off?`<p class="al-pj-c">Built while a ${esc(AL_TY_UI[pt].n.toLowerCase())}: it works again if the alliance becomes one again.</p>`:done?'<p class="al-pj-c">Complete.</p>':`<p class="al-pj-c">Level ${at+1}: ${esc(costText(cost))}${need>lv?` · needs alliance level ${need}`:''}</p>${can?`<button type="button" class="btn sm" data-act="dp-build" data-v="${k}"${alBusy('alBuild')}${need>lv||short.length?' disabled':''}>Build</button>`:''}`}</li>`;}).join('');
  return `<div class="al-tr">${res}</div>
    ${c3Strip(S.nation,Date.now(),{compact:true,h:'Your stockpile'})}<form class="al-give" id="al-give" novalidate><label class="lbl-h" for="al-give-q">Give to the treasury</label><div class="name-row"><select class="input" id="al-give-k">${RES.map(r=>`<option value="${r}"${g.k===r?' selected':''}>${esc(RES_INFO[r][0])} (you have ${fmtStock(num0(st[r]))})</option>`).join('')}</select><input class="input" id="al-give-q" type="number" min="1" max="1000" step="1" inputmode="numeric" placeholder="Amount" value="${esc(String(g.q||''))}"><button class="btn" type="submit">Give</button></div>
      <p class="hint">Taken from your stock now and counted in the treasury once your nation has saved. Every ${AL_RULES.xp.donatePer} given earns the alliance 1 renown, up to ${AL_RULES.xp.donateDay} a day for each member.${pend.length?` <b>On its way:</b> ${esc(pend.map(p=>fmt0(p.q)+' '+resName(p.k)).join(', '))}.`:''}</p></form>
    ${donors.length?`<p class="hint al-donors">Most generous: ${donors.map(o=>`${esc(nameOf(o.id))} (${fmt0(Math.round(o.s))})`).join(', ')}.</p>`:''}
    ${alTitheHTML(A)}${alPurseHTML(A)}<h3 class="lbl-h dp-h3">Projects</h3><p class="hint">${can?'':`The ${esc(alWho(A,'works'))} chooses what to build. `}A ${esc((AL_TY_UI[ty]||AL_TY_UI.def).n.toLowerCase())} builds its own projects and those every alliance can.</p>${alPlazaHTML(A)}<ul class="al-pjs">${pj}</ul>`;
}
/* candidates to invite, best first: values close to the leader's (or warm relations, for a player), nearby, active */
function alCandidates(A){
  const me=myId(),T=territory(),L=findNation(A.leader)||{n:S.nation},i=T.byId[A.leader]!==undefined?T.byId[A.leader]:T.byId[me],now=Date.now();
  return allNations().filter(x=>!x.me&&!seatsOf(x.id)[A.ty]&&!A.invited.includes(x.id)&&!A.pending.includes(x.id)&&!warWith(x.id).war&&!NPC_BLOCS.some(b=>b.members.includes(x.id))).map(x=>{
    const j=T.byId[x.id],dist=i!==undefined&&j!==undefined?hexDist(T.list[i].cap,T.list[j].cap):null,aff=x.npc?affinity(x.n,L.n):relScore(x),act=x.npc?now:num0(x.n.updatedAt);
    const score=(aff||0)+(dist==null?0:Math.max(0,30-dist))+(x.npc?0:now-act<2*DAY?25:now-act<7*DAY?10:-20)+gwOf(S.nation,x.id);
    return {x,dist,aff,act,score,ok:!x.npc||aff>=ALLY_MIN};}).sort((a,b)=>b.score-a.score);
}
function alInviteHTML(A){
  if(!alMay(A,myId(),'gate'))return `<p class="muted">The ${esc(alWho(A,'gate'))} invites nations. You can suggest one in the channel.</p>`;
  const q=String(AL.invQ||'').trim().toLowerCase(),f=AL.invF||'all',full=alFull(A);
  let c=alCandidates(A);const top=c.filter(o=>o.ok).slice(0,3).map(o=>o.x.id);
  if(q)c=c.filter(o=>o.x.n.name.toLowerCase().includes(q));if(f!=='all')c=c.filter(o=>f==='npc'?o.x.npc:!o.x.npc);
  const cardOf=o=>{const x=o.x;return `<li class="al-cand${top.includes(x.id)?' top':''}">${alFlag(x)}<div class="al-cand-t"><p>${nationLink(x.id,x.n.name,false)}${top.includes(x.id)?'<span class="chip ok">Suggested</span>':''}</p>
    <p class="hint">${x.npc?'Computer':'Player'} · ${fmtPop(popNow(x.n))} people · ${o.dist==null?'not on the map':o.dist+(o.dist===1?' hex':' hexes')+' away'}${x.npc?'':' · played '+alAgo(o.act)}</p>
    <p class="hint">${x.npc?`Affinity with your leader ${o.aff}: ${o.ok?'would join':'too far apart (needs '+ALLY_MIN+')'}`:`Likes you ${o.aff??'–'} of 100 · goodwill ${gwOf(S.nation,x.id)}`}</p></div>
    <button type="button" class="btn sm" data-act="al-invite" data-id="${esc(x.id)}"${!o.ok||full?' disabled':''}${alBusy('alInvite')}>Invite</button></li>`;};
  return `${alSeekingHTML(A)}${full?`<p class="info">${esc(A.name)} has no place left (${alPlaces(A.doc)} at level ${alLevel(A.doc.xp)}). Renown and an Alliance Hall add more.</p>`:''}
    <div class="dp-rel-top"><div class="seg" role="group" aria-label="Show">${[['all','All'],['player','Players'],['npc','Computer']].map(([k,l])=>`<button type="button" class="seg-b${f===k?' on':''}" data-act="dp-invf" data-v="${k}" aria-pressed="${f===k}">${l}</button>`).join('')}</div>
    <label class="dp-search"><span class="sr">Find a nation to invite</span><input class="input" id="dp-inv-q" type="search" placeholder="Find a nation" value="${esc(AL.invQ||'')}" autocomplete="off"></label></div>
    ${c.length?`<ul class="al-cands">${c.slice(0,30).map(cardOf).join('')}</ul>${c.length>30?`<p class="hint">${c.length-30} more: search by name.</p>`:''}`:'<p class="muted">No unaligned nation matches.</p>'}
    <p class="hint">Players join when they accept. Computer nations join at once if their values are close to your leader’s: affinity ${ALLY_MIN} or more.</p>`;
}
/* the charter: who may join, the type, the banner and the colour; the leader edits it */
const AL_TG_RE=/^[A-Z0-9]{2,4}$/,AL_TG_BAD='A short code is 2 to 4 letters (A to Z) or numbers.';
/* the short code as a badge, in the alliance's colour, as it stands beside its members' names in chat */
const alTagBadge=(nm,tg,col,id,ac)=>`<span class="rgc-al al-tg${ac?' al-tg-ac':''}"${id?` id="${id}"`:''} style="--alc:${esc(safeColor(col,'#3A8FD1'))}${ac?`;--alc2:${esc(safeColor(ac,'#3A8FD1'))}`:''}" title="Short code">${esc(alCode(nm,tg))}</span>`;
/* the short code field, in the charter and when founding: 2 to 4 letters or numbers, kept in capitals as typed, its
   badge beside it; left empty, the initials of the name (shown as the placeholder) */
function alTagField(f,pre){
  return `<div class="field"><label class="cz-flab" for="${pre}-tg">Short code${pre==='al-f'?' <span class="hint">(optional)</span>':''}</label>
    <div class="al-tg-row"><input class="input al-tg-in" id="${pre}-tg" maxlength="4" value="${esc(f.tg||'')}" placeholder="${esc(rgcTag(f.name))}" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="${pre}-tg-h">${alTagBadge(f.name,f.tg,f.col,pre+'-tg-pv')}</div>
    <p class="hint" id="${pre}-tg-h">2 to 4 letters or numbers. It stands beside your members’ names in chat, and names the chat’s alliance tab when the name is longer than ${RGC_AL_MAX} letters. Left empty, it is the name’s initials.</p></div>`;
}
/* typing in a short code: capitals and digits only, and its badge follows (and the initials, when the name changes) */
function alTagInput(t,pre,f){
  /* the field shows capitals by its style; its words are only rewritten to drop a sign that is not a letter or a number,
     since rewriting each letter as it is typed can double it on a phone's keyboard */
  if(t.id===pre+'-tg'){const c=t.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,4);if(c!==t.value.toUpperCase())t.value=c;f.tg=c;}
  const pv=document.getElementById(pre+'-tg-pv'),inp=document.getElementById(pre+'-tg');
  if(pv)pv.textContent=alCode(f.name,f.tg);if(inp)inp.placeholder=rgcTag(f.name);
}
function alDraft(A){const D=A.doc;if(!AL.edit||AL.edit.aid!==A.id)AL.edit={aid:A.id,name:D.name,tg:D.tg||'',mo:D.mo,ty:D.ty,acc:D.acc,col:D.col,ac:D.ac||'',ar:D.ar?{...D.ar,t:D.ar.t.slice()}:null,p:D.em.p,c:D.em.c.slice(),e:D.em.e,ec:D.em.ec,ot:{...D.ot}};return AL.edit;}
function alBannerFields(f,lv,pre,A){
  const sel=(id,opts,v,lbl)=>`<label class="field"><span class="cz-flab">${lbl}</span><select class="input" id="${pre}-${id}">${opts.map(([k,l,dis])=>`<option value="${esc(k)}"${k===v?' selected':''}${dis?' disabled':''}>${esc(l)}</option>`).join('')}</select></label>`;
  /* the colours listed, with the one in use first where it is a colour of the Flag Studio's own */
  const cols=Object.entries(COLORS),colOpts=v=>(cols.some(([k])=>k===v)?[]:[[v,v+' (your own)']]).concat(cols.map(([k,l])=>[k,l]));
  /* the charter (A): the banner can be designed in the Flag Studio, and a design from there replaces the lists */
  const st=A?`<div class="al-ban-st"><button type="button" class="btn ghost" data-act="al-fs" data-id="${esc(A.id)}">Design the banner in the Flag Studio</button>${A.doc.fj?`<button type="button" class="btn ghost" data-act="al-fs-plain" data-id="${esc(A.id)}">Back to a simple banner</button>`:''}<p class="hint">${A.doc.fj?'The banner is the Flag Studio’s design. Open the Studio to change it, or go back to a pattern, three colours and an emblem.':'Any colour, stripes of your own, a canton, a border, layers and words. Patterns and emblems open with the alliance’s level, as here.'}</p></div>`:'';
  if(A&&A.doc.fj)return `<div class="al-ban-f"><div class="al-ban-pv">${alBanner(A.doc,'lg')}</div><div class="al-ban-g">${st}</div></div>
    <fieldset class="al-cols"><legend class="cz-flab">Colour on the map</legend>${AL_COLS.map(([k,l])=>`<button type="button" class="al-col${f.col===k?' on':''}" style="--c:${k}" data-act="dp-col" data-pre="${pre}" data-v="${k}" aria-pressed="${f.col===k}" title="${esc(l)}"><span class="sr">${esc(l)}</span></button>`).join('')}</fieldset>${alAccField(f,pre)}`;
  return `<div class="al-ban-f"><div class="al-ban-pv">${alBanner({em:alEmOf(f),col:f.col},'lg')}</div><div class="al-ban-g">
    ${sel('p',Object.entries(PATTERNS).map(([k,v])=>[k,v[0]+((AL_PAT_LV[k]||9)>lv?' (level '+(AL_PAT_LV[k]||9)+')':''),(AL_PAT_LV[k]||9)>lv]),f.p,'Pattern')}
    ${[0,1,2].map(i=>sel('c'+i,colOpts(f.c[i]),f.c[i],'Colour '+(i+1))).join('')}
    ${sel('e',Object.entries(EMBLEMS).map(([k,l])=>[k,l+((AL_EMB_LV[k]||9)>lv?' (level '+(AL_EMB_LV[k]||9)+')':''),(AL_EMB_LV[k]||9)>lv]),f.e,'Emblem')}
    ${sel('ec',colOpts(f.ec),f.ec,'Emblem colour')}${st}</div></div>
    <fieldset class="al-cols"><legend class="cz-flab">Colour on the map</legend>${AL_COLS.map(([k,l])=>`<button type="button" class="al-col${f.col===k?' on':''}" style="--c:${k}" data-act="dp-col" data-pre="${pre}" data-v="${k}" aria-pressed="${f.col===k}" title="${esc(l)}"><span class="sr">${esc(l)}</span></button>`).join('')}</fieldset>${alAccField(f,pre)}`;
}
function alTypePick(f,pre,lock,A){return `<fieldset class="al-types"><legend class="cz-flab">Type</legend>${Object.entries(AL_TYPES).map(([k,t])=>`<button type="button" class="al-type al-th-${k}${f.ty===k?' on':''}" data-act="dp-ty" data-pre="${pre}" data-v="${k}" aria-pressed="${f.ty===k}"${lock&&f.ty!==k?' disabled':''}><b>${alTyMark(k,'',true)}${esc(t.n)}</b><span>${esc(t.d)}</span>${A&&k!==A.doc.ty?`<span class="al-type-c">${esc(alVoteClashWords(A,k))}</span>`:''}</button>`).join('')}</fieldset>`;}
function alAccessPick(f,pre){return `<div class="field"><span class="cz-flab">Who may join</span><div class="seg" role="group" aria-label="Who may join">${Object.entries(AL_ACCESS).map(([k,[l,d]])=>`<button type="button" class="seg-b${f.acc===k?' on':''}" data-act="dp-acc" data-pre="${pre}" data-v="${k}" aria-pressed="${f.acc===k}" title="${esc(d)}">${esc(l)}</button>`).join('')}</div><p class="hint">${esc(AL_ACCESS[f.acc][1])}</p></div>`;}
function alCharterHTML(A){
  const D=A.doc,lead=alActs(A,myId()),sec=alRoleOf(A,myId())==='s',lv=alLevel(D.xp),U=AL_TY_UI[D.ty]||AL_TY_UI.def;
  if(!lead)return `<div class="al-ch-ar">${alArmsSVG(D,{label:'The arms of '+A.name})}</div><dl class="mp-dl al-ch-dl"><div><dt>Short code</dt><dd>${alTagBadge(A.name,D.tg,D.col,'',alAccOf(D))}</dd></div><div><dt>Type</dt><dd>${alTyMark(D.ty,'al-tym-s',true)}${esc(AL_TYPES[D.ty].n)}</dd></div><div><dt>What it gives</dt><dd>${esc(AL_TYPES[D.ty].d)}</dd></div><div><dt>Who may join</dt><dd>${esc(AL_ACCESS[D.acc][0])}: ${esc(AL_ACCESS[D.acc][1])}</dd></div><div><dt>Projects built</dt><dd>${Object.entries(D.pj).filter(([,v])=>v>0).map(([k,v])=>esc(AL_PJ[k]?AL_PJ[k][0]:k)+(AL_RULES.projects[k]&&AL_RULES.projects[k].max>1?' '+v:'')).join(', ')||'None yet'}</dd></div></dl><p class="hint">Only the ${esc(alTitle(D,'ld'))} changes the charter${alOfficeIn(D,'s')?`, and the ${esc(alTitle(D,'s'))} for a ${esc(alTitle(D,'ld'))} away ${Math.round(AL_RULES.secondActs/DAY)} days`:''}. A new type is put to every member’s vote.</p>${alOfficeListHTML(A)}`;
  const f=alDraft(A),now=Date.now(),wait=D.tyAt&&now-D.tyAt<AL_RULES.typeWait?D.tyAt+AL_RULES.typeWait:0,voting=!!(D.tv&&now<D.tv.end),players=Object.keys(D.mem).length;
  return `<form class="al-charter" id="al-charter" novalidate>
    <div class="field"><label class="cz-flab" for="al-ed-name">Name</label><input class="input" id="al-ed-name" maxlength="40" value="${esc(f.name)}" autocomplete="off"></div>
    ${alTagField(f,'al-ed')}
    <div class="field"><label class="cz-flab" for="al-ed-mo">Motto</label><input class="input" id="al-ed-mo" maxlength="80" value="${esc(f.mo)}" placeholder="Strength in numbers" autocomplete="off"></div>
    ${sec?`<p class="info">You act for the ${esc(alTitle(D,'ld'))}, away ${Math.floor(alLeaderAway(A)/DAY)} days: the charter is yours to keep, but only the ${esc(alTitle(D,'ld'))} proposes a new type.</p>`:''}${alTypePick(f,'ed',!!wait||voting||sec,A)}<p class="hint">${voting?`The members are voting on becoming a ${esc(AL_TY_UI[D.tv.ty].n.toLowerCase())} until ${esc(fmtDate(D.tv.end))}.`:wait?`The type changed recently: it can change again on ${esc(fmtDate(wait))}.`:players>1?'A new type is put to the members’ vote for two days, and passes once more than half say yes. The type can change once every 7 days.':'You are its only player, so a new type takes effect at once. The type can change once every 7 days.'}</p>
    ${alOfficeNamesHTML(A,f)}${alAccessPick(f,'ed')}${alBannerFields(f,lv,'al-ed',A)}${alArmsFields(f,D)}
    <div class="row"><button class="btn" type="submit"${alBusy('alEdit')}>${f.ty!==D.ty&&players>1?'Save, and put the type to a vote':'Save the charter'}</button><button type="button" class="btn ghost" data-act="dp-ed-reset">Undo changes</button></div></form>`;
}
const AL_LOG={found:e=>`${e.b?esc(e.b):'A nation'} founded ${esc(e.x||'the alliance')}.`,join:e=>`${esc(e.b||nameOf(e.a))} joined.`,admit:e=>`${esc(e.b||nameOf(e.a))} was admitted.`,npc:e=>`${esc(e.b||nameOf(e.a))} (a computer nation) joined.`,
  leave:e=>e.x==='gone'?`${esc(e.b||nameOf(e.a))} is no more, and left the alliance.`:e.x==='quiet'?`${esc(e.b||nameOf(e.a))} has not been heard from in ${FADE.neglect} days, and left the alliance.`:`${esc(e.b||nameOf(e.a))} left.`,remove:e=>`${esc(nameOf(e.x))} removed ${esc(e.b||nameOf(e.a))}.`,npcleft:e=>e.x==='fell'?`${esc(e.b||nameOf(e.a))} has fallen, and left the alliance.`:`${esc(e.b||nameOf(e.a))} walked out: its values had drifted from the leader’s.`,
  leader:e=>`${esc(nameOf(e.a))} became the leader${e.x==='away'?', the last leader having been away for a week':e.x==='left'?', the last leader having left':e.x==='gone'?', the last leader’s nation being gone':''}.`,
  role:e=>`${esc(nameOf(e.a))} ${e.x==='o'?'became an officer':'is no longer an officer'}.`,edit:e=>`${esc(nameOf(e.a))} revised the charter.`,type:e=>`${esc(nameOf(e.a))} made it a ${esc((AL_TYPES[e.x]||{n:'new kind of alliance'}).n.toLowerCase())}.`,
  donate:e=>`${esc(e.b||nameOf(e.a))} gave ${esc(e.x)} to the treasury.`,build:e=>{const [k,l]=String(e.x).split(':');return `${esc(nameOf(e.a))} built ${esc(AL_PJ[k]?AL_PJ[k][0]:k)}${+l>1?' to level '+esc(l):''}.`;},
  tally:e=>{let p={};try{p=JSON.parse(e.b||'{}')||{};}catch(err){}const bits=[[p.active,'played','played'],[p.deals,'trade deal','trade deals'],[p.gifts,'gift','gifts'],[p.battles,'battle for an ally','battles for allies'],[p.calls,'call answered','calls answered'],[p.rival,'battle against a rival','battles against rivals']].filter(b=>b[0]>0).map(b=>b[1]==='played'?`${b[0]} ${b[0]===1?'member':'members'} played`:`${b[0]} ${b[0]===1?b[1]:b[2]}`);if(p.chron>0)bits.push(`${p.chron} more from the Hall of Chronicles`);return `The alliance earned ${esc(e.x)} renown${bits.length?': '+esc(list(bits)):''}.`;}};
function alHistoryHTML(A){return alChronicleHTML(A);}

/* the four types, as tabs above the Alliance tab: each with its mark, and the player's alliance of that type */
function alTyBadge(A){const me=myId(),V=A.doc.tv;return (alMay(A,me,'gate')?A.pending.length:0)+alRolesBadge(A)+alPactAsks(A)+(V&&Date.now()<V.end&&!V.y[me]&&!V.n[me]?1:0)+alChatUnreadOf(A);}
function alTyTabs(cur){
  const s=seatsOf(myId()),cl=alClashes(),me=myId(),P=politics();
  return `<div class="al-tyt" role="tablist" aria-label="Your alliances by type">${AL_TY_KEYS.map(t=>{const A=s[t]&&!s[t].npc?s[t]:null,c=cl.some(x=>x.ty===t),inv=[...P.al.values()].filter(B=>B.srv&&B.ty===t&&B.invited.includes(me)&&!B.members.includes(me)).length,n=(A&&A.srv?alTyBadge(A):inv)+(c?1:0);
    return `<button type="button" role="tab" id="al-tyt-${t}" class="al-tyb al-th-${t}${t===cur?' on':''}" data-act="dp-alty" data-v="${t}" aria-selected="${t===cur}" tabindex="${t===cur?0:-1}">${alTyMark(t,'',true)}<span class="al-tyb-t"><b>${esc(AL_TY_UI[t].n)}</b><span>${A?esc(A.name):'None'}</span></span>${n?`<span class="badge">${n}</span>`:''}</button>`;}).join('')}</div>`;
}
/* a clash in this type: the two alliances, and a button to leave each */
function alClashCard(c){
  const O=c.other,w=AL_TY_UI[c.ty].n.toLowerCase();
  return `<div class="al-clash al-th-${c.ty}" role="status">${alTyMark(c.ty)}<div><p class="war-k">You are in two ${esc(AL_TY_UI[c.ty].p)}</p><p><b>${esc(c.A.name)}</b> became a ${esc(w)} while you were in <b>${esc(O.name)}</b>. A nation belongs to one ${esc(w)}: choose which to leave${c.until?' by '+esc(fmtDate(c.until)):''}. Until then only ${esc(O.name)} counts, and after that you leave ${esc(c.A.name)}.</p>
    <div class="row"><button type="button" class="btn sm" data-act="dp-clash-leave" data-aid="${esc(c.A.id)}"${alBusy('alLeave')}>Leave ${esc(c.A.name)}</button><button type="button" class="btn ghost sm" data-act="dp-clash-leave" data-aid="${esc(O.id)}"${alBusy('alLeave')}>Leave ${esc(O.name)}</button></div></div></div>`;
}
/* a vote on a new type: where it stands, and the player's own vote */
function alVoteCard(A,now){
  const D=A.doc,V=D.tv;if(!V||now>=V.end)return '';
  const me=myId(),p=Object.keys(D.mem).length,y=Object.keys(V.y).filter(id=>D.mem[id]).length,n=Object.keys(V.n).filter(id=>D.mem[id]).length,mine=V.y[me]?'yes':V.n[me]?'no':'';
  return `<div class="al-vote al-th-${V.ty}"><p class="war-k">${alTyMark(V.ty,'',true)}Vote: become a ${esc(AL_TY_UI[V.ty].n.toLowerCase())}?</p><p>${esc(nameOf(V.by))} put it to the vote. ${y} yes and ${n} no of ${p} ${p===1?'member':'members'}; it passes once more than half say yes, and otherwise closes on ${esc(fmtDate(V.end))} by the votes cast. ${esc(alVoteClashWords(A,V.ty))}</p>
    <div class="row"><button type="button" class="btn sm${mine==='yes'?' on':''}" data-act="dp-vote" data-aid="${esc(A.id)}" data-v="yes" aria-pressed="${mine==='yes'}"${alBusy('alVote')}>Yes</button><button type="button" class="btn ghost sm${mine==='no'?' on':''}" data-act="dp-vote" data-aid="${esc(A.id)}" data-v="no" aria-pressed="${mine==='no'}"${alBusy('alVote')}>No</button>${alRoleOf(A,me)==='ld'?`<button type="button" class="linkish small" data-act="dp-vote-x" data-aid="${esc(A.id)}">Call off the vote</button>`:''}${mine?`<span class="hint">You voted ${mine}.</span>`:''}</div></div>`;
}
/* a defence pact's war room: each member's army and readiness, its wars, and who stands guard for whom */
const AL_GUARD={max:3,each:0.08};
function alGuardsOf(id){const A=allianceOf(id);if(!A||!A.srv)return [];return A.members.filter(m=>{if(m===id)return false;const x=m===myId()?{n:S.nation}:findNation(m);return !!(x&&x.n&&x.n.alg&&x.n.alg.to===id);});}
function alWarRoomHTML(A,now){
  const me=myId(),guard=S.nation.alg&&A.members.includes(S.nation.alg.to)?S.nation.alg.to:'';
  const rows=A.members.map(id=>{const x=findNation(id);if(!x)return '';const npc=!!x.npc,rd=npc?null:readiness(x.n,now),wars=allNations().filter(y=>y.id!==id&&atWar(id,y.id)).length,g=alGuardsOf(id);
    return `<li class="mem">${alFlag(x)}<span class="mem-n">${nationLink(x.id,x.n.name,x.me)}<span class="mem-s">${armyWords(x,now)}${rd?` · readiness ${rd.r} of ${maxReady(x.n)}`:''} · ${wars?`<b class="down">${wars} ${wars===1?'war':'wars'}</b>`:'at peace'}${g.length?` · guarded by ${esc(list(g.map(nameOf)))}`:''}</span></span>
      <span class="mem-b">${x.me||npc?'':guard===id?`<span class="chip ok">You stand guard</span>`:`<button type="button" class="linkish small" data-act="dp-guard" data-id="${esc(id)}">Stand guard</button>`}</span></li>`;}).join('');
  return `${alHornHTML(now,'wr')}${alPlanHTML(A,now)}${alWarTableSVG(A,now)}<p class="hint">${typeof cptOn==='function'&&cptOn()?'When a member is attacked, the others can join the war, each with a war of its own.':'Members of a defence pact fight beside each other.'} Standing guard for one ally adds ${Math.round(AL_GUARD.each*100)}% to its defence for each ally guarding it, up to ${AL_GUARD.max}.${guard?` You stand guard for ${esc(nameOf(guard))}. <button type="button" class="linkish small" data-act="dp-guard" data-id="">Stop standing guard</button>`:''}</p>
    <ul class="mems al-mems">${rows}</ul>${dpWarRoom(now).replace('<h2 class="h2">War room</h2>','<h2 class="h2">Calls to arms</h2>')}`;
}
/* a trade bloc's market: its common tariff, and what each member has to spare or lacks */
function alMarketHTML(A,now){
  const D=A.doc,me=myId(),lead=alMay(A,me,'tariff');let E=null;try{E=economy();}catch(e){}
  const cell=(id,r)=>{if(!E)return '';const i=E.T.byId[id];if(i===undefined)return '<td>–</td>';const q=E.ratio[r][i];return `<td class="${q>1.15?'up':q<0.9?'down':''}">${q>1.15?'Spare':q<0.9?'Short':'·'}</td>`;};
  let deals=0;try{deals=collectDeals().active.filter(d=>A.members.includes(d.a)&&A.members.includes(d.b)).length;}catch(e){}
  const lv=D.ctl||20;
  return `<div class="al-ct"><p><b>Customs union:</b> ${D.ct?`a common tariff of ${lv}%. Every member taxes imports from outside the bloc at ${lv}% (deals between members stay free and flow 15% more), deals between a member and an outsider flow ${lv/2}% less, and the customs add ${(1+lv/20).toFixed(1).replace(/\.0$/,'')}% to each member’s prosperity.`:'off. Members trade with outsiders as their own laws say.'}</p>
    ${lead?`<div class="row al-ct-b">${D.ct?AL_RULES.ctLevels.map(v=>`<button type="button" class="chip-btn${v===lv?' on':''}" data-act="dp-ctl" data-v="${v}" aria-pressed="${v===lv}"${alBusy('alEdit')}>${v}%</button>`).join(''):''}<button type="button" class="btn sm${D.ct?' ghost':''}" data-act="dp-ct" data-v="${D.ct?'0':'1'}"${alBusy('alEdit')}>${D.ct?'Lift the common tariff':'Form a customs union'}</button></div>`:`<p class="hint">The ${esc(alWho(A,'tariff'))} sets it.</p>`}</div>
    <p class="hint">${deals} ${deals===1?'deal runs':'deals run'} between members, with no import tariffs and 15% more flow. Fellow members come first on the Trade page.</p>${alFlowSVG(A)}
    <div class="tbl-wrap"><table class="tbl al-ledger"><thead><tr><th>Member</th>${RES.map(r=>`<th>${resIco(r,'s')}<span class="sr">${esc(RES_INFO[r][0])}</span></th>`).join('')}</tr></thead><tbody>${A.members.map(id=>{const x=findNation(id);return x?`<tr><td>${nationLink(x.id,x.n.name,x.me)}</td>${RES.map(r=>cell(id,r)).join('')}</tr>`:'';}).join('')}</tbody></table></div>
    <p><button type="button" class="btn ghost sm" data-act="go" data-v="trade">Open the Trade page</button></p>`;
}
/* a cultural union's festivals: this month's host, and the months to come */
function alFestHTML(A,now){
  const F=alFest(A,now),L=alFestOrder(A),th=clamp(num0(A.doc.pj.theatre),0,2),m=1+0.5*th,pc=v=>Math.round(v*m*1000)/10;
  const d=new Date(now),y=d.getUTCFullYear(),mo=d.getUTCMonth(),mon=k=>new Date(Date.UTC(y,mo+k,1)).toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
  const sched=L.length?Array.from({length:Math.min(6,Math.max(L.length,3))},(_,k)=>{const h=alFestHostAt(A,y,mo+k,L);return `<li><span>${esc(mon(k))}</span> <b>${esc(nameOf(h))}</b>${h===myId()?' <span class="chip ok">You</span>':''}</li>`;}).join(''):'';
  const hf=F.host?findNation(F.on?F.host:F.next||F.host):null;
  return `<div class="al-fest${F.on?' on':''}" style="${alVars(A.doc)}">${alBuntingSVG()}${F.on?'<span class="al-confetti" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>':''}${hf?`<span class="al-fest-host" aria-hidden="true"><span class="mflag">${flagSVG(hf.n.flag,'')}</span>${alLaurelSVG()}</span>`:''}<p class="war-k">${F.on?'The festival is on':'The next festival'}</p><p>${F.host?`<b>${esc(nameOf(F.on?F.host:F.next||F.host))}</b> hosts it ${F.on?'until '+esc(fmtDate(F.end)):'from '+esc(fmtDate(F.nextAt))}.`:'No member to host it yet.'} The host’s prosperity rises ${pc(AL_FEST.host.prosper)}% and its growth ${pc(AL_FEST.host.growth)}%, and every other member’s prosperity ${pc(AL_FEST.all.prosper)}%, for the first ${AL_FEST.days} days of the month.${th?` The Grand Theatre (level ${th}) makes it half as large again a level.`:''}</p></div>
    ${sched?`<h3 class="lbl-h dp-h3">Hosts in turn</h3><ol class="al-sched">${sched}</ol><p class="hint">Members host in the order they joined${A.doc.fh?', unless the '+esc(alTitle(A.doc,'x'))+' chooses another':''}.</p>`:''}${alRevelsHTML(A,now)}`;
}
/* a research accord's studies: the one under way, and those to choose */
function alStudiesHTML(A,now){
  const D=A.doc,can=alMay(A,myId(),'study'),cur=D.sd&&now<D.sd.end?D.sd:null,obs=clamp(num0(D.pj.observatory),0,2),days=AL_RULES.studyDays+2*obs;
  const head=`<div class="al-study${cur?' on':''}">${alStudyRingSVG(cur,now)}<div>${cur?`<p class="war-k">${esc(AL_STUDY_UI[cur.k][0])}</p><p>${esc(AL_STUDY_UI[cur.k][1])} Until ${esc(fmtDate(cur.end))}.</p><span class="bar"><i style="width:${Math.round(clamp((now-cur.t)/(cur.end-cur.t),0,1)*100)}%"></i></span>`:'<p class="war-k">The drawing board</p><p class="muted">No study is under way.</p>'}</div></div>`;
  const li=Object.entries(AL_RULES.studies).map(([k,St])=>{const short=RES.filter(r=>(D.tr[r]||0)+1e-9<(St.cost[r]||0));
    return `<li class="al-pj"><p class="al-pj-h"><b>${esc(AL_STUDY_UI[k][0])}</b></p><p class="hint">${esc(AL_STUDY_UI[k][1])}</p><p class="al-pj-c">${esc(costText(St.cost))} from the treasury · ${days} days</p>${can?`<button type="button" class="btn sm" data-act="dp-study" data-v="${k}"${alBusy('alStudy')}${cur||short.length?' disabled':''}>Start</button>`:''}</li>`;}).join('');
  return `${head}<h3 class="lbl-h dp-h3">Studies</h3><p class="hint">${can?'':`The ${esc(alWho(A,'study'))} chooses a study. `}One at a time, paid from the treasury; each earns the accord ${AL_RULES.xp.study} renown when it starts.${obs?` The Joint Observatory adds ${2*obs} days.`:''} Members can also share their spies’ reports with the accord from the Bureau.</p><ul class="al-pjs">${li}</ul>`;
}
function alSubsFor(ty){const x={def:[['war','War room']],trade:[['market','Market']],culture:[['festival','Festivals']],research:[['studies','Studies']]}[ty]||[];return [['members','Members'],...x,['channel','Channel'],['treasury','Treasury'],['invite','Invite'],['charter','Charter'],['relations','Relations'],['history','History']];}
/* the code the player wears beside its name in chat: one of its alliances */
function alWearHTML(){
  const l=alMineAll().filter(A=>A.srv);if(l.length<2)return '';const W=alWornOf(myId());
  return `<div class="al-wear"><span class="cz-flab">The code beside your name in chat</span><div class="seg" role="group" aria-label="The code beside your name in chat">${l.map(A=>`<button type="button" class="seg-b${W===A?' on':''}" data-act="dp-wear" data-aid="${esc(A.id)}" aria-pressed="${W===A}"${alBusy('alWear')}>${alTyMark(A.ty,'',true)}${esc(alCode(A.name,A.doc.tg))}</button>`).join('')}</div></div>`;
}
function dpAlliance(now){
  const me=myId(),msg=AL.msg?`<p class="war-msg">${esc(AL.msg)}</p>`:'';
  if(S.mode!=='world')return `<p class="muted">Alliances belong to the online game.</p>`;
  const ty=alTy(),A=alMine(null,ty);
  const clash=alClashes().filter(c=>c.ty===ty).map(alClashCard).join('');
  let body;
  if(A&&A.legacy)body=`<div class="info">${esc(A.name)} is moving to the new alliance office. This takes a moment, and needs ${esc(nameOf(A.founder))} or any member to be playing.</div>`;
  else if(A&&A.srv){
    S.alForm=null;AL.tyAid=A.id;
    const subs=alSubsFor(ty),sub=subs.some(s=>s[0]===AL.sub)?AL.sub:'members';
    if(sub==='channel'&&alChatA()!==A){AL.cty=ty;try{alChatConnect();}catch(e){}}
    const un=alChatUnreadOf(A);
    const pane={members:()=>alMembersPane(A,true)+alRequestsHTML(A)+alLeaveHTML(A),channel:()=>alChannelHTML(A),treasury:()=>alTreasuryHTML(A),war:()=>alWarRoomHTML(A,now),market:()=>alMarketHTML(A,now),festival:()=>alFestHTML(A,now),studies:()=>alStudiesHTML(A,now),
      invite:()=>alInviteHTML(A),charter:()=>alCharterHTML(A),relations:()=>alRelationsHTML(A),history:()=>alHistoryHTML(A)}[sub]();
    const req=alMay(A,me,'gate')?A.pending.length:0;
    body=`<div class="al-seat-w">${alSeatSVG(A)}</div>${alHead(A)}${alVoteCard(A,now)}${alMergeVoteCard(A,now)}${alReserveNote(A)}<div class="al-subs" role="tablist" aria-label="${esc(A.name)}">${subs.map(([k,l])=>`<button type="button" role="tab" class="al-sub${k===sub?' on':''}" data-act="dp-sub" data-v="${k}" aria-selected="${k===sub}">${l}${k==='channel'&&un?` <span class="badge">${un}</span>`:''}${k==='members'&&req?` <span class="badge">${req}</span>`:''}${k==='relations'&&alPactAsks(A)?` <span class="badge">${alPactAsks(A)}</span>`:''}</button>`).join('')}</div>
      <div class="al-pane" id="al-pane-${sub}">${pane}</div>`;
  }
  else body=alJoinHTML(ty,now);
  return `${msg}${alTyTabs(ty)}${alWearHTML()}${clash}<div class="al-th al-th-${ty}" data-alty="${ty}">${body}</div>`;
}
/* no alliance of this type: invitations, a request on its way, the alliances of this type to join, founding one */
function alJoinHTML(ty,now){
  const me=myId(),U=AL_TY_UI[ty],P=politics(),list0=[...P.al.values()].filter(B=>B.srv&&B.ty===ty),inv=list0.filter(B=>B.invited.includes(me)),asked=list0.filter(B=>B.pending.includes(me));
  const others=list0.filter(B=>!inv.includes(B)).sort((a,b)=>b.doc.xp-a.doc.xp||b.members.length-a.members.length);
  const pop=popNow(S.nation,now),room=alSeatsHeld(me)<alSeatsFor(pop);
  const card=B=>{const D=B.doc,isInv=inv.includes(B),isAsk=asked.includes(B),full=alFull(B),flags=B.members.slice(0,8).map(id=>{const x=findNation(id);return x?`<span class="mflag sm" title="${esc(x.n.name)}">${flagSVG(x.n.flag,'')}</span>`:'';}).join('');
    let act;
    if(isInv)act=`<button type="button" class="btn sm" data-act="dp-join" data-id="${esc(B.id)}"${alBusy('alRequest')}${full?' disabled':''}>Join</button><button type="button" class="btn ghost sm" data-act="dp-decline" data-id="${esc(B.id)}">Decline</button>`;
    else if((D.wt&&D.wt[me]||{}).k==='in')act=`<span class="chip">Joins at peace</span><button type="button" class="linkish small" data-act="dp-cancel" data-id="${esc(B.id)}">Cancel</button>`;
    else if(isAsk)act=`<span class="chip">Request sent</span><button type="button" class="linkish small" data-act="dp-cancel" data-id="${esc(B.id)}">Cancel</button>`;
    else if(full)act=`<span class="hint">No place left</span>`;
    else if(!room)act='';
    else if(D.acc==='open')act=`<button type="button" class="btn sm" data-act="dp-join" data-id="${esc(B.id)}"${alBusy('alRequest')}>Join</button>`;
    else if(D.acc==='apply')act=AL.ask===B.id?`<div class="al-ask"><label class="sr" for="al-note-${esc(B.id)}">A note to its leader</label><textarea class="input" id="al-note-${esc(B.id)}" data-al-note="${esc(B.id)}" rows="2" maxlength="200" placeholder="Why you would like to join (optional)">${esc((AL.note||{})[B.id]||'')}</textarea><div class="row"><button type="button" class="btn sm" data-act="dp-join" data-id="${esc(B.id)}"${alBusy('alRequest')}>Send the request</button><button type="button" class="btn ghost sm" data-act="dp-ask" data-id="">Cancel</button></div></div>`:`<button type="button" class="btn ghost sm" data-act="dp-ask" data-id="${esc(B.id)}">Ask to join…</button>`;
    else act=`<span class="hint">Invitation only</span>`;
    return `<li class="al-card2${isInv?' inv':''}">${alBanner(D)}<div class="al-card2-t"><p class="al-card2-n"><b>${esc(B.name)}</b> ${alTagBadge(B.name,D.tg,D.col)} <span class="chip">Level ${alLevel(D.xp)}</span></p>${D.mo?`<p class="al-motto">“${esc(D.mo)}”</p>`:''}
      <p class="al-card2-f">${flags}</p><p class="hint">${B.members.length} of ${alPlaces(D)} places · ${armiesWords(B.members,now)} · ${esc(U.lead.toLowerCase())}: ${esc(nameOf(D.ld))} · ${esc(AL_ACCESS[D.acc][0].toLowerCase())}</p>
      <div class="row al-card2-a">${act}<button type="button" class="linkish small" data-act="al-page" data-id="${esc(B.id)}">See the alliance</button></div></div></li>`;};
  const f=S.alForm&&S.alForm.ty===ty?S.alForm:(S.alForm={name:'',tg:'',mo:'',ty,acc:'apply',col:AL_COLS[6][0],ac:'',p:AL_DEF_EM.p,c:AL_DEF_EM.c.slice(),e:AL_DEF_EM.e,ec:AL_DEF_EM.ec}),can=canFeature(S.nation,'alli');
  const intro=`<div class="al-intro">${alTyMark(ty)}<div><p class="war-k">${esc(U.n)}</p><p>${esc(AL_TYPES[ty].d)}${ty==='def'?typeof cptOn==='function'&&cptOn()?' Each then has a war of its own.':' Only a defence pact’s members fight beside each other.':' It shares its bonuses, never its wars.'}</p></div></div>`;
  const seats=room?'':`<p class="info">${esc(alSeatsMsg())} Leave one of your alliances to join a ${esc(U.n.toLowerCase())}.</p>`;
  const found=`<section class="section al-found"><h2 class="h2">Found a ${esc(U.n.toLowerCase())}</h2>${can?'':`<p class="info">Founding an alliance unlocks at ${fmtPopShort(featureAt('alli'))} people. You can join one sooner.</p>`}
    ${can&&room?`<form id="al-form" class="al-form" novalidate><div class="field"><label class="cz-flab" for="al-f-name">Name</label><input class="input" id="al-f-name" maxlength="40" placeholder="${esc({def:'The Northern Shield',trade:'The Amber Road',culture:'The Lyre Union',research:'The Lantern Accord'}[ty])}" value="${esc(f.name)}" autocomplete="off"></div>
      ${alTagField(f,'al-f')}
      <div class="field"><label class="cz-flab" for="al-f-mo">Motto <span class="hint">(optional)</span></label><input class="input" id="al-f-mo" maxlength="80" placeholder="Strength in numbers" value="${esc(f.mo)}" autocomplete="off"></div>
      ${alAccessPick(f,'f')}${alBannerFields(f,1,'al-f')}
      <div class="row"><button class="btn" type="submit"${accountActionHint('alliance')?' disabled aria-describedby="account-alliance-requirement"':''}${alBusy('alFound')}>Found the ${esc(U.n.toLowerCase())}</button></div>${accountActionHint('alliance')}<p class="hint">You become its ${esc(U.lead.toLowerCase())}. More banner designs open as it gains renown.</p></form>`
      :`<form id="al-form" class="al-form" novalidate><div class="row"><button class="btn" type="submit" disabled${accountActionHint('alliance')?' aria-describedby="account-alliance-requirement"':''}>Found the ${esc(U.n.toLowerCase())}</button></div>${accountActionHint('alliance')}</form>`}</section>`;
  const blocs=ty==='def'?`<section class="section"><h3 class="lbl-h">Computer alliances</h3><ul class="blocs">${NPC_BLOCS.map(b=>`<li><b>${esc(b.name)}</b>: ${esc(list(b.members.map(nameOf)))}</li>`).join('')}</ul><p class="hint">Attack one member of a defence pact and the others defend it.</p></section>`:'';
  return `${intro}${seats}${alSeekToggle(ty)}${inv.length?`<section class="section"><h2 class="h2">Invitations</h2><ul class="al-ltrs">${inv.map(B=>alLetterHTML(B,now)).join('')}</ul></section>`:''}
    <section class="section"><h2 class="h2">${esc(cap1(U.p))} in ${esc(REGION)}</h2>${others.length?`<ul class="al-cards2">${others.map(card).join('')}</ul>`:`<p class="muted">No player has founded a ${esc(U.n.toLowerCase())} here yet.</p>`}</section>
    ${found}${blocs}`;
}
/* ── alliance roles (4 December 2026): offices that fit each type, the Second, service ranks, grants from the treasury
   (sealed Alliance Supply Caches), members' requests, the tithe, pinned orders, a defence pact's war planner, the
   member of the week, the reserve, the alliance-seeking board and mergers. The owner picked ideas 1-6, 8-12, 14, 15,
   17, 20-22, 24, 26 and 28 (a grant of up to 600). The server holds every rule (functions/alliances.js; AL_RULES above
   is its copy); these draw them and ask for them. ── */
const AL_TITLES={
  def:{ld:'Marshal',s:'Lieutenant Marshal',p:'Quartermaster',g:'Recruiting Sergeant',w:'Master of Fortifications',x:'Herald of War',d:'Legate',o:'Commander'},
  trade:{ld:'Steward',s:'Deputy Steward',p:'Treasurer',g:'Registrar',w:'Master Builder',x:'Customs Master',d:'Consul',o:'Factor'},
  culture:{ld:'Patron',s:'Vice-Patron',p:'Almoner',g:'Envoy',w:'Architect',x:'Master of Revels',d:'Emissary',o:'Curator'},
  research:{ld:'Chancellor',s:'Vice-Chancellor',p:'Bursar',g:'Provost',w:'Clerk of Works',x:'Dean of Studies',d:'Attaché',o:'Fellow'}};
const AL_OFFICE_DO={s:'Deputy and heir: holds every office’s duties, and acts for the leader after 3 days away',p:'Gives supplies from the treasury and answers members’ requests',
  g:'Invites nations, answers requests to join, removes members and keeps the channel',w:'Builds the alliance’s projects and begins research projects',
  x:{def:'Plans joint marches in the war planner and pins orders in the channel',trade:'Sets the common tariff and pins orders in the channel',culture:'Chooses who hosts next month’s festival and pins orders in the channel',research:'Begins joint studies and research projects, and pins orders in the channel'}};
const alOfficeDo=(D,k)=>k==='x'?AL_OFFICE_DO.x[D&&D.ty]||AL_OFFICE_DO.x.def:k==='o'?'An officer from before: invites, builds and keeps the channel until given an office':AL_OFFICE_DO[k]||'';
function alOfficeOf(m){return m&&(AL_RULES.offices.includes(m.r)||m.r==='o')?m.r:'';}
function alHeir(m){return m.r==='s'?2:alOfficeOf(m)?1:0;}
/* a role's title: the leader's rises with the alliance (Grand at level 5, High at 10); the leader may name each office */
function alTitle(D,r){const ty=D&&AL_TITLES[D.ty]?D.ty:'def';
  if(r!=='ld'&&D&&D.ot&&typeof D.ot[r]==='string'&&D.ot[r])return D.ot[r];
  if(r==='ld'){const T=AL_TITLES[ty].ld,l=D&&typeof D.xp==='number'?alLevel(D.xp):1;return l>=10?'High '+T:l>=5?'Grand '+T:T;}
  return AL_TITLES[ty][r]||(r==='m'?'Member':'');}
/* the offices that hold a duty in this alliance's type (as the server's dutyRoles), whether a member holds it, and who */
function alDutyRoles(A,duty){const ty=A&&A.doc?A.doc.ty:(A&&A.ty)||'def';return (AL_RULES.duty[duty]||[]).filter(k=>k!=='x'||duty==='pin'||AL_RULES.tyDuty[ty]===duty);}
function alMay(A,id,duty){const r=alRoleOf(A,id);return !!r&&(r==='ld'||alDutyRoles(A,duty).includes(r));}
function alWho(A,duty){const D=A&&A.doc?A.doc:{ty:A&&A.ty},t=['ld',...alDutyRoles(A,duty).filter(k=>k!=='o')].map(k=>alTitle(D,k));return t.length>1?t.slice(0,-1).join(', ')+' or '+t[t.length-1]:t[0];}
/* the leader, or the Second for a leader away AL_RULES.secondActs (the charter but its type, pacts and rivals) */
function alActs(A,id){const r=alRoleOf(A,id);if(r==='ld')return true;if(r!=='s')return false;return !findNation(A.doc.ld)||alLeaderAway(A)>=AL_RULES.secondActs;}
const alOfficeIn=(D,k)=>Object.entries(D.mem).some(([id,m])=>id!==D.ld&&m.r===k);
function alOfficeSeats(k,xp){const s=AL_RULES.officeSeats[k];if(!s)return 0;const l=alLevel(xp);return s[l>=7?2:l>=4?1:0];}
const alRankOf=(t,now)=>{const d=Math.max(0,(now-num0(t))/DAY);let k='r';for(const [r,at] of AL_RULES.ranks)if(d>=at)k=r;return k;};
const AL_RANK_UI={r:['Recruit','Joined less than 3 days ago: no supplies and no vote yet'],m:['',''],v:['Veteran','A member for 30 days or more'],e:['Elder','A member for 90 days or more']};
/* who votes: a member out of the reserve and past its first days (as the server's voter) */
function alVoter(A,id,now){const D=A.doc;return !!D.mem[id]&&!D.rs[id]&&(D.ld===id||alRankOf(D.mem[id].t,now)!=='r'||now-D.t<AL_RULES.grant.age);}
function alMotwOf(D,now){const w=Math.floor((now-4*DAY)/(7*DAY));return D.mw&&D.mw.w===w&&D.mem[D.mw.id]?D.mw:null;}
function alMgOf(D,now){const M=D.mg;if(!M)return null;if((M.st==='offered'||M.st==='asked')&&now-M.t>7*DAY)return null;return M;}
const alWhen=t=>{try{return new Date(t).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});}catch(e){return fmtDate(t);}};
const AL_TITHE_MAX=10;
const AL_KIND_UI={g:['Supplies','From the treasury, to a member who needs them.'],w:['War Chest','For a member at war: twice as much, and twice a day.'],l:['Loan','Owed back with 5% more within 14 days, from the member’s next pledges.'],
  h:['Host’s Purse','For this month’s festival host, in its week: twice as much, once a festival.'],s:['Scholarship','Costs the treasury 80% of what it gives; once a week for a member.']};
const AL_WHY_UI={war:'For a war',rebuild:'To rebuild',project:'For a building project',start:'To get started',other:'Something else'};

/* the record's new fields */
function alNormRoles(d){
  const o=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},str=(v,m)=>typeof v==='string'?v.slice(0,m):'',n=v=>typeof v==='number'&&isFinite(v)?v:0,id=v=>typeof v==='string'&&v.length>0&&v.length<=128;
  const res=v=>{const r={};for(const k of RES){const q=n(o(v)[k]);if(q>0)r[k]=q;}return r;};
  const num=src=>{const r={};for(const [k,v] of Object.entries(o(src)))if(typeof v==='number'&&isFinite(v))r[k]=v;return r;};
  const ot={};for(const [k,v] of Object.entries(o(d.ot)))if(AL_RULES.offices.includes(k)&&typeof v==='string'&&v.trim())ot[k]=v.slice(0,AL_RULES.officeName);
  const gr={};for(const [k,v] of Object.entries(o(d.gr)))if(id(k))gr[k]={...res(v),n:n(o(v).n),t:n(o(v).t)};
  const ln={};for(const [k,v] of Object.entries(o(d.ln)))if(id(k))ln[k]={o:n(o(v).o),q:n(o(v).q),due:n(o(v).due),t:n(o(v).t)};
  const sr={};for(const [k,v] of Object.entries(o(d.sr)))if(id(k))sr[k]={r:res(o(v).r),why:AL_RULES.askWhy.includes(o(v).why)?o(v).why:'other',t:n(o(v).t),no:n(o(v).no),by:str(o(v).by,128)};
  const G=o(d.gd),F=o(d.fh),W=o(d.mw),M=o(d.mg);
  /* who waits for peace to join ('in') or leave ('out') it (#850; 2027-01-12-ca-pacts.js) */
  const wt={};for(const [k,v] of Object.entries(o(d.wt)))if(id(k)&&(o(v).k==='in'||o(v).k==='out'))wt[k]={k:v.k,t:n(v.t),by:str(v.by,128)};
  return {wt,ot,gl:(Array.isArray(d.gl)?d.gl:[]).filter(g=>g&&typeof g==='object'&&id(g.to)).slice(0,AL_RULES.grant.keep).map(g=>({t:n(g.t),by:str(g.by,128),to:g.to,r:res(g.r),q:n(g.q),k:typeof g.k==='string'&&g.k in AL_RULES.grantKinds?g.k:'g',id:str(g.id,40),w:str(g.w,128),lf:n(g.lf)})),
    gr,gd:G.d?{d:str(G.d,10),cap:n(G.cap),used:n(G.used)}:null,pb:Number.isInteger(d.pb)?d.pb:AL_RULES.grant.budget,tf:num(d.tf),pz:d.pz===true,ln,hp:str(d.hp,7),
    fh:id(F.id)?{m:str(F.m,7),id:F.id}:null,sr,bar:num(d.bar),rs:num(d.rs),pin:(Array.isArray(d.pin)?d.pin:[]).filter(x=>typeof x==='string'&&/^[A-Za-z0-9]{20}$/.test(x)).slice(0,AL_RULES.pins),
    mw:id(W.id)?{w:n(W.w),id:W.id,t:n(W.t)}:null,mwh:num(d.mwh),
    mg:id(M.o)&&['offered','asked','vote'].includes(M.st)?{o:M.o,keep:str(M.keep,128),st:M.st,t:n(M.t),by:str(M.by,128),end:n(M.end),y:num(M.y),n:num(M.n)}:null};
}
/* what waits on the alliance's tab: supply requests for the purse, a merger to answer or vote on */
function alRolesBadge(A){if(!A||!A.srv)return 0;const D=A.doc,me=myId(),now=Date.now();let k=0;
  if(alMay(A,me,'purse'))k+=Object.entries(D.sr).filter(([id,r])=>!r.no&&D.mem[id]&&id!==me).length;
  const M=alMgOf(D,now);if(M){if(M.st==='asked'&&alRoleOf(A,me)==='ld')k++;if(M.st==='vote'&&now<M.end&&!M.y[me]&&!M.n[me]&&alVoter(A,me,now))k++;}
  return k;}

/* ── the members: offices, ranks, the reserve, the member of the week, contributions ── */
function alOfficeSelect(A,id,r){const D=A.doc,eid=esc(id);
  const opts=[['m','No office',false],...AL_RULES.offices.map(k=>{const max=alOfficeSeats(k,D.xp),held=Object.entries(D.mem).filter(([j,m])=>j!==D.ld&&m.r===k),taken=held.filter(([j])=>j!==id).length;return [k,`${alTitle(D,k)} (${held.length} of ${max})`,taken>=max&&r!==k];})];
  if(r==='o')opts.push(['o',alTitle(D,'o')+' (from before)',false]);
  return `<label class="al-off-l"><span class="sr">Office of ${esc(nameOf(id))}</span><select class="input al-off-sel" id="al-off-${eid}" data-al-office="${eid}"${AL.busy?' disabled':''}>${opts.map(([k,l,dis])=>`<option value="${k}"${k===r?' selected':''}${dis?' disabled':''}>${esc(l)}</option>`).join('')}</select></label>`;}
function alMemChips(A,id,r,npc,now){const D=A.doc,out=[];
  if(r&&r!=='m')out.push(`<span class="chip${r==='ld'?' ok':''} al-oc al-oc-${esc(r)}" title="${esc(r==='ld'?'Leads the alliance':alOfficeDo(D,r))}">${esc(alTitle(D,r))}</span>`);
  if(npc){out.push('<span class="chip">Computer</span>');return out.join('');}
  const k=D.mem[id]&&!(id===D.ld&&alRankOf(D.mem[id].t,now)==='r')?alRankOf(D.mem[id].t,now):'';if(k&&AL_RANK_UI[k][0])out.push(`<span class="chip al-rk al-rk-${k}" title="${esc(AL_RANK_UI[k][1])}">${AL_RANK_UI[k][0]}</span>`);
  if(D.rs[id])out.push(`<span class="chip al-rs" title="Away ${Math.round(AL_RULES.reserve/DAY)} days or more: takes no place and no vote until it plays again">In reserve</span>`);
  const mw=alMotwOf(D,now);if(mw&&mw.id===id)out.push('<span class="chip ok al-mw">★ Member of the week</span>');
  const x=findNation(id),t=x&&x.n&&x.n.alt;if(t&&t.a===A.id)out.push(`<span class="chip al-ti" title="Gives ${t.p}% of each day’s surplus to the treasury">Tithe ${t.p}%</span>`);
  return out.join('');}
function alOfficesHint(A,open){const D=A.doc,me=myId(),lead=alRoleOf(A,me)==='ld';
  const li=AL_RULES.offices.map(k=>{const h=Object.keys(D.mem).filter(id=>id!==D.ld&&D.mem[id].r===k),max=alOfficeSeats(k,D.xp);
    return `<li><b>${esc(alTitle(D,k))}</b> <span class="hint">${h.length} of ${max}</span>: ${esc(alOfficeDo(D,k))}.${h.length?` <span class="al-offs-h">${esc(list(h.map(nameOf)))}</span>`:''}</li>`;}).join('');
  const old=Object.keys(D.mem).filter(id=>id!==D.ld&&D.mem[id].r==='o');
  return `<details class="al-offs"${open?' open':''}><summary>The offices of ${esc(A.name)}</summary><ul>${li}${old.length?`<li><b>${esc(alTitle(D,'o'))}</b>: ${esc(alOfficeDo(D,'o'))}. <span class="al-offs-h">${esc(list(old.map(nameOf)))}</span></li>`:''}</ul>
    <p class="hint">The ${esc(alTitle(D,'ld'))} gives each office${lead?', from the list beside each member,':''} and may rename them in the charter. Seats grow at alliance levels 4 and 7. The leader’s title rises with the alliance: Grand at level 5, High at level 10. A member is a recruit for its first 3 days (no supplies and no vote), a veteran after 30 and an elder after 90.</p></details>`;}
const alOfficeListHTML=A=>alOfficesHint(A,true);
function alContribHTML(A){const D=A.doc,now=Date.now(),ids=Object.keys(D.mem);if(ids.length<2)return '';
  const sum=o=>RES.reduce((s,r)=>s+num0(o&&o[r]),0);
  const rows=ids.map(id=>({id,g:sum(D.dn[id]),r:sum(D.gr[id]),n:num0((D.gr[id]||{}).n),w:num0(D.mwh[id]),k:alRankOf(D.mem[id].t,now)})).sort((a,b)=>b.g-a.g||a.r-b.r);
  return `<details class="al-contrib"><summary>Given and received</summary><div class="tbl-wrap"><table class="tbl al-ledger al-contrib-t"><thead><tr><th>Member</th><th>Given</th><th>Received</th><th>Balance</th><th>Weeks named</th></tr></thead><tbody>${rows.map(o=>{const b=Math.round(o.g-o.r);return `<tr><td>${esc(nameOf(o.id))}${AL_RANK_UI[o.k][0]?` <span class="hint">${AL_RANK_UI[o.k][0]}</span>`:''}</td><td>${fmt0(Math.round(o.g))}</td><td>${fmt0(Math.round(o.r))}${o.n?` <span class="hint">(${o.n})</span>`:''}</td><td class="${b>=0?'up':'down'}">${b>=0?'+':'−'}${fmt0(Math.abs(b))}</td><td>${o.w||'–'}</td></tr>`;}).join('')}</tbody></table></div>
    <p class="hint">Given: pledges to the treasury, tithes included. Received: supplies from the purse, with the number of grants. Weeks named: as member of the week.</p></details>`;}
function alReserveNote(A){const D=A.doc,me=myId();return D.rs[me]?`<p class="info">You were in the reserve, away ${Math.round(AL_RULES.reserve/DAY)} days or more. Now that you play, you count again: the alliance is told in a moment.</p>`:'';}
/* a nation asking to join: the alliances it left within a week of receiving supplies (alMarks/{uid}) */
const AL_MK=new Map();
function alMarkNote(id){
  if(!S.db||!id)return '';const v=AL_MK.get(id);
  if(v===undefined){AL_MK.set(id,null);S.db.doc('alMarks/'+id).get().then(s=>{const d=s.exists?s.data()||{}:{},l=Array.isArray(d.l)?d.l.filter(e=>e&&typeof e==='object').slice(-5):[];AL_MK.set(id,l);if(l.length&&S.view==='diplomacy'&&!alTyping())quietRender();}).catch(()=>AL_MK.set(id,[]));return '';}
  if(!v||!v.length)return '';
  return `<span class="mem-s al-mark">⚑ Left ${esc(list(v.map(e=>`${String(e.an||'an alliance').slice(0,40)} on ${fmtDate(Number(e.t)||0)}, within a week of receiving ${fmt0(Number(e.q)||0)} in supplies`)))}.</span>`;}
function alLeaveWarn(A){const D=A.doc,me=myId(),now=Date.now(),G=AL_RULES.grant;
  const got=D.gl.filter(g=>g.to===me&&!g.lf&&now-g.t<G.left),owe=D.ln[me]&&D.ln[me].o>0?D.ln[me].o:0;
  if((!got.length&&!owe)||Object.keys(D.mem).length<2)return '';
  return `<p class="info">${got.length?`You received ${fmt0(got.reduce((s,g)=>s+g.q,0))} in supplies from its treasury in the last ${Math.round(G.left/DAY)} days`:''}${got.length&&owe?', and ':''}${owe?`you still owe ${fmt0(Math.ceil(owe))} on a loan`:''}. Leaving now marks it in the alliance’s ledger and on your nation’s record that alliances see, and ${esc(A.name)} is closed to you for ${Math.round(G.bar/DAY)} days.</p>`;}

/* ── the channel's pinned orders ── */
const AL_PINC=new Map();
function alPinGet(aid,id){const k=aid+'/'+id;if(AL_PINC.has(k))return AL_PINC.get(k);AL_PINC.set(k,null);
  if(S.db)S.db.doc('alliances/'+aid+'/chat/'+id).get().then(s=>{if(!s.exists)return;const v=s.data()||{};AL_PINC.set(k,{id,a:String(v.a||''),nm:String(v.nm||'A nation').slice(0,80),x:String(v.x||'').slice(0,1000),mn:v.mn||null,t:Number(v.t)||0});if(S.view==='diplomacy'&&!alTyping())quietRender();}).catch(()=>{});
  return null;}
function alPinBtn(A,m){if(!m||!/^[A-Za-z0-9]{20}$/.test(m.id||'')||!alMay(A,myId(),'pin'))return '';const on=(A.doc.pin||[]).includes(m.id);
  return `<button type="button" class="linkish small" data-act="alr-pin" data-id="${esc(m.id)}" data-aid="${esc(A.id)}" data-on="${on?0:1}"${alBusy('alPin')}>${on?'Unpin':'Pin'}</button>`;}
function alPinsHTML(A){const P=A.doc.pin||[];if(!P.length)return '';const C=AL.chat,me=myId(),can=alMay(A,me,'pin');
  const got=P.map(id=>(C.aid===A.id?C.list.find(m=>m.id===id):null)||alPinGet(A.id,id)).filter(Boolean);if(!got.length)return '';
  return `<section class="al-pins" aria-label="Pinned orders"><p class="al-pins-h">Pinned orders</p><ul>${got.map(m=>`<li><p class="al-pin-h"><b>${m.a===me?'You':esc(findNation(m.a)?findNation(m.a).n.name:m.nm)}</b> <span class="hint">${esc(rel(m.t))}</span>${can?` <button type="button" class="linkish small" data-act="alr-pin" data-id="${esc(m.id)}" data-aid="${esc(A.id)}" data-on="0"${alBusy('alPin')}>Unpin</button>`:''}</p><p class="al-pin-x">${scrChatWith(m.a,()=>rgcText(m.x,m.mn)).replace(/\n/g,'<br>')}</p></li>`).join('')}</ul></section>`;}

/* ── a cultural union's festival host, as the Master of Revels chose ── */
function alFestHostAt(A,y,m,L){const d=new Date(Date.UTC(y,m,1)),Y=d.getUTCFullYear(),M=d.getUTCMonth(),ym=Y+'-'+String(M+1).padStart(2,'0'),fh=A.doc&&A.doc.fh;
  if(fh&&fh.m===ym&&L.includes(fh.id))return fh.id;return L.length?L[(Y*12+M)%L.length]:'';}
function alRevelsHTML(A,now){if(!alMay(A,myId(),'revels'))return '';const L=alFestOrder(A);if(L.length<2)return '';
  const d=new Date(now),y=d.getUTCFullYear(),m=d.getUTCMonth(),nx=new Date(Date.UTC(y,m+1,1)),ym=nx.getUTCFullYear()+'-'+String(nx.getUTCMonth()+1).padStart(2,'0'),cur=alFestHostAt(A,y,m+1,L),chosen=A.doc.fh&&A.doc.fh.m===ym;
  const mon=nx.toLocaleDateString('en-GB',{month:'long',timeZone:'UTC'});
  return `<form class="al-revels" id="al-revels" novalidate><label class="lbl-h" for="al-revels-id">${esc(mon)}’s host</label><div class="name-row"><select class="input" id="al-revels-id">${L.map(id=>`<option value="${esc(id)}"${id===cur?' selected':''}>${esc(nameOf(id))}</option>`).join('')}</select><button class="btn sm" type="submit"${alBusy('alRevels')}>Choose</button></div>
    <p class="hint">As ${esc(alTitle(A.doc,'x'))}${alRoleOf(A,myId())==='x'?'':' (or for one)'}, you may choose who hosts ${esc(mon)}’s festival${chosen?`: ${esc(nameOf(A.doc.fh.id))} is chosen`:', instead of the member whose turn it is'}.</p></form>`;}

/* ── a defence pact's war planner (alliances/{aid}/priv/plan, which only members read) ── */
const ALP={aid:'',doc:null,unsub:null};
function alPlanNorm(v){const n=x=>typeof x==='number'&&isFinite(x)?x:0,p={};for(const [k,t] of Object.entries(v.p&&typeof v.p==='object'?v.p:{}))if(typeof t==='number')p[k]=t;
  return {tg:String(v.tg||'').slice(0,128),tn:String(v.tn||'A nation').slice(0,80),at:n(v.at),end:n(v.end),by:String(v.by||'').slice(0,128),t:n(v.t),nt:String(v.nt||'').slice(0,AL_RULES.plan.note),p};}
function alPlanConnect(){
  const A=OBS||!S.nation?null:alMine(null,'def'),aid=A&&A.srv?A.id:'';if(ALP.aid===aid)return;
  if(ALP.unsub)try{ALP.unsub();}catch(e){}Object.assign(ALP,{aid,doc:null,unsub:null});
  if(!aid||!S.db)return;
  try{ALP.unsub=S.db.doc('alliances/'+aid+'/priv/plan').as('alliance.plan').onSnapshot(s=>{ALP.doc=s.exists?alPlanNorm(s.data()||{}):null;NVX.ver++;if(S.view==='diplomacy'&&!alTyping())quietRender();},()=>{});}catch(e){}
}
function alPlanHTML(A,now){
  if(ALP.aid!==A.id)try{alPlanConnect();}catch(e){}
  const P=ALP.aid===A.id?ALP.doc:null,me=myId(),can=alMay(A,me,'plan'),live=!!(P&&now<P.end);let card='';
  if(live){const ids=Object.keys(P.p).filter(id=>A.members.includes(id)),mine=!!P.p[me],tx=findNation(P.tg),tb=tx&&!armyHid(tx,now)?brigades(tx.n):null,on=now>=P.at;
    card=`<div class="al-plan${on?' on':''}"><p class="war-k">${on?'The march is on':'A march is planned'}</p><p><b>${esc(tx?tx.n.name:P.tn)}</b>, ${on?'until '+esc(alWhen(P.end)):'from '+esc(alWhen(P.at))+' to '+esc(alWhen(P.end))}. ${esc(nameOf(P.by))} planned it${P.nt?`: “${esc(P.nt)}”`:'.'}</p>
      <p>${ids.length?`${ids.length} ${ids.length===1?'ally marches':'allies march'}: ${esc(list(ids.map(nameOf)))}, with ${armiesWords(ids,now)} against ${tb==null?'an army they keep classified':'their '+fmt0(tb)}.`:'Nobody marches yet.'}</p>
      <div class="row"><button type="button" class="btn sm${mine?' ghost':''}" data-act="alr-plan-join" data-aid="${esc(A.id)}" data-on="${mine?0:1}"${alBusy('alPlanJoin')}>${mine?'Stand down':'March with them'}</button>${tx&&!tx.me?`<button type="button" class="btn ghost sm" data-act="map-open" data-id="${esc(P.tg)}">War map</button>`:''}${can?`<button type="button" class="linkish small" data-act="alr-plan-clear" data-aid="${esc(A.id)}"${alBusy('alPlan')}>Call off the march</button>`:''}</div></div>`;}
  return `<section class="al-planner"><h3 class="lbl-h dp-h3">The war planner</h3>${card||'<p class="muted">No march is planned.</p>'}${can?(live?`<details class="al-plan-d"${AL.planF&&AL.planF.aid===A.id?' open':''}><summary>Change the plan</summary>${alPlanForm(A,now,P)}</details>`:alPlanForm(A,now,null)):`<p class="hint">The ${esc(alWho(A,'plan'))} plans a march on one nation: when it starts and how long it lasts. Allies say whether they march. Only members read the plan.</p>`}</section>`;
}
function alPlanDraft(){const A=alMine(null,'def'),g=k=>String((document.getElementById('al-plan-'+k)||{}).value||'');AL.planF={aid:A?A.id:'',tg:g('tg'),in:g('in'),h:g('h'),nt:g('nt')};}
function alPlanForm(A,now,P){
  const near=(l,v)=>String(l.reduce((b,x)=>x<=v+0.01?x:b,l[0]));
  const f=AL.planF&&AL.planF.aid===A.id?AL.planF:{aid:A.id,tg:P?P.tg:'',in:P?near([0,1,2,3,6,12,24,48,72,120],Math.max(0,(P.at-now)/3600e3)):'2',h:P?near([1,2,3,4,6,8,12,24],Math.max(1,(P.end-P.at)/3600e3)):'4',nt:P?P.nt:''};
  const T=allNations().filter(x=>!x.me&&!A.members.includes(x.id)&&!A.doc.npc[x.id]).map(x=>({x,w:warWith(x.id).war})).sort((a,b)=>b.w-a.w||a.x.n.name.localeCompare(b.x.n.name));
  const ins=[0,1,2,3,6,12,24,48,72,120],hs=[1,2,3,4,6,8,12,24];
  return `<form class="al-plan-f" id="al-plan" novalidate><div class="al-plan-g"><label class="field"><span class="cz-flab">Target</span><select class="input" id="al-plan-tg"><option value="">Choose a nation</option>${T.map(({x,w})=>`<option value="${esc(x.id)}"${x.id===f.tg?' selected':''}>${esc(x.n.name)}${w?' (at war)':''}</option>`).join('')}</select></label>
    <label class="field"><span class="cz-flab">Starts</span><select class="input" id="al-plan-in">${ins.map(h=>`<option value="${h}"${String(h)===String(f.in)?' selected':''}>${h?'in '+(h<48?h+(h===1?' hour':' hours'):h/24+' days'):'now'}</option>`).join('')}</select></label>
    <label class="field"><span class="cz-flab">Lasts</span><select class="input" id="al-plan-h">${hs.map(h=>`<option value="${h}"${String(h)===String(f.h)?' selected':''}>${h} ${h===1?'hour':'hours'}</option>`).join('')}</select></label></div>
    <label class="field"><span class="cz-flab">Orders <span class="hint">(optional)</span></span><input class="input" id="al-plan-nt" maxlength="${AL_RULES.plan.note}" value="${esc(f.nt||'')}" placeholder="Take the border forts first" autocomplete="off"></label>
    <div class="row"><button class="btn sm" type="submit"${alBusy('alPlan')}>${P?'Change the plan':'Plan the march'}</button></div></form>`;
}

/* ── the purse: grants, requests, the day's budget, the floor and the freeze, the ledger; the tithe ── */
/* what the chosen member's stores hold: a grant above it is lost on opening (stockLimit) */
function alStoresNote(id){const x=findNation(id);if(!x||!x.n)return '';let c=0;try{c=stockCap(x.n);}catch(e){return '';}
  return c>0?` ${esc(x.n.name)}’s stores hold ${fmt0(c)} of each material: what does not fit is lost when it opens the cache.`:'';}
function alResIn(pre){const r={};for(const k of RES){const v=Math.floor(+((document.getElementById(pre+k)||{}).value||0));if(v>0)r[k]=v;}return r;}
function alResInputs(pre,vals,max,tr){return `<div class="al-gq">${RES.map(k=>`<label for="${pre}${k}"><span>${resIco(k,'s')}${esc(RES_INFO[k][0])}${tr?` <span class="hint">(${fmt0(Math.floor(num0(tr[k])))})</span>`:''}</span><input class="input" id="${pre}${k}" type="number" min="0" max="${max}" step="1" inputmode="numeric" value="${esc(String((vals||{})[k]||''))}" placeholder="0"></label>`).join('')}</div>`;}
function alTitheHTML(A){const t=S.nation.alt,on=t&&t.a===A.id?t.p:0,other=t&&t.a!==A.id?alById(t.a):null;
  return `<div class="al-tithe"><label class="lbl-h" for="al-tithe-p">Tithe</label><div class="name-row"><select class="input" id="al-tithe-p" data-aid="${esc(A.id)}"><option value="0">No tithe</option>${Array.from({length:AL_TITHE_MAX},(_,i)=>i+1).map(p=>`<option value="${p}"${p===on?' selected':''}>${p}% of each day’s surplus</option>`).join('')}</select></div>
    <p class="hint">Once a day your nation sets aside that share of what it makes beyond what it uses, and pledges it to ${esc(A.name)}${other?`, instead of ${esc(other.name)}, which has it now`:''}. It counts as given (and pays back a loan first), but not as a gift for your reputation.</p></div>`;}
function alPurseHTML(A){
  const D=A.doc,me=myId(),now=Date.now(),G=AL_RULES.grant,purse=alMay(A,me,'purse'),lead=alRoleOf(A,me)==='ld',mine=D.mem[me],rk=mine?alRankOf(mine.t,now):'r',U=AL_TY_UI[D.ty]||AL_TY_UI.def;
  const dk=new Date(now).toISOString().slice(0,10),tot=RES.reduce((s,r)=>s+num0(D.tr[r]),0),gd=D.gd&&D.gd.d===dk?D.gd:{cap:Math.floor(tot*D.pb/100),used:0};
  const floor=RES.filter(r=>num0(D.tf[r])>0).map(r=>fmt0(D.tf[r])+' '+resName(r));
  const head=`<p class="hint">The ${esc(alWho(A,'purse'))} gives supplies from the treasury to members, each grant a sealed Alliance Supply Cache that the member opens. A grant holds up to ${G.max} materials, one a day for a member who has served ${Math.round(G.age/DAY)} days and played this week; never to oneself. Today’s budget: ${fmt0(gd.used)} of ${fmt0(gd.cap)} given (${D.pb}% of the treasury)${floor.length?`; the treasury keeps ${esc(list(floor))}`:''}${D.pz?'; <b>the purse is frozen</b>: only the '+esc(alTitle(D,'ld'))+' gives':''}.</p>`;
  const L=D.ln[me],loan=L&&L.o>0?`<p class="info">You owe the treasury ${fmt0(Math.ceil(L.o))} on a loan of ${fmt0(L.q)}, due ${esc(fmtDate(L.due))}${now>L.due?' (overdue: no more supplies until it is paid)':''}. Your next pledges pay it back first.</p>`:'';
  /* a member's own request */
  const sr=D.sr[me];let ask='';
  if(lead)ask='';
  else if(sr&&!sr.no)ask=`<p class="info">You asked for ${esc(costText(sr.r))} (${esc(AL_WHY_UI[sr.why]||'')}) ${esc(rel(sr.t))}. The ${esc(alTitle(D,'p'))} sees it. <button type="button" class="linkish small" data-act="alr-ask-x" data-aid="${esc(A.id)}"${alBusy('alAsk')}>Take it back</button></p>`;
  else if(rk==='r')ask=`<p class="hint">Recruits ask for supplies once they have served ${Math.round(G.age/DAY)} days.</p>`;
  else{const f=AL.ak&&AL.ak.aid===A.id?AL.ak:{aid:A.id,r:{},why:'war'};
    ask=`${sr&&sr.no?`<p class="info">${esc(nameOf(sr.by))} declined your request ${esc(rel(sr.no))}. You may ask again.</p>`:''}<details class="al-askd"${AL.ak&&AL.ak.aid===A.id?' open':''}><summary>Ask the ${esc(alTitle(D,'p'))} for supplies</summary><form class="al-askf" id="al-ask" novalidate>${alResInputs('al-ask-q-',f.r,G.max*2)}
      <div class="name-row"><label class="sr" for="al-ask-why">What for</label><select class="input" id="al-ask-why">${AL_RULES.askWhy.map(w=>`<option value="${w}"${w===f.why?' selected':''}>${esc(AL_WHY_UI[w])}</option>`).join('')}</select><button class="btn sm" type="submit"${alBusy('alAsk')}>Ask</button></div>
      <p class="hint">One request at a time, up to ${G.max*2} materials. The holders of the purse see it, and either give or decline.</p></form></details>`;}
  /* the purse's own tools */
  let tools='';
  if(purse){
    const elig=Object.keys(D.mem).filter(id=>id!==me&&A.members.includes(id)&&now-num0(D.mem[id].t)>=G.age&&!D.cl[id]).sort((a,b)=>nameOf(a).localeCompare(nameOf(b)));
    const kinds=Object.entries(AL_RULES.grantKinds).filter(([,t])=>!t||t===D.ty).map(([k])=>k);
    const f=AL.gr&&AL.gr.aid===A.id?AL.gr:(AL.gr={aid:A.id,to:'',k:'g',r:{},m:'',w:''});if(!kinds.includes(f.k))f.k='g';
    const max=G.max*(f.k==='w'||f.k==='h'?2:1);
    const foes=f.k==='w'&&f.to?allNations().filter(y=>y.id!==f.to&&!A.members.includes(y.id)&&(()=>{try{return atWar(f.to,y.id);}catch(e){return false;}})()):[];
    const F=f.k==='h'?alFest(A,now):null;
    const reqs=Object.entries(D.sr).filter(([id])=>D.mem[id]&&id!==me).sort((a,b)=>a[1].t-b[1].t);
    const q=reqs.map(([id,r])=>`<li class="mem"><span class="mem-n"><b>${esc(nameOf(id))}</b> <span class="chip">${esc(AL_WHY_UI[r.why]||'')}</span><span class="mem-s">${esc(costText(r.r))} · asked ${esc(rel(r.t))}${r.no?` · declined by ${esc(nameOf(r.by))}`:''}${D.ln[id]&&D.ln[id].o>0?` · owes ${fmt0(Math.ceil(D.ln[id].o))}`:''}</span></span>${r.no?'':`<span class="mem-b"><button type="button" class="btn sm" data-act="alr-fill" data-id="${esc(id)}" data-aid="${esc(A.id)}">Fill it…</button><button type="button" class="btn ghost sm" data-act="alr-askno" data-id="${esc(id)}" data-aid="${esc(A.id)}"${alBusy('alAskNo')}>Decline</button></span>`}</li>`).join('');
    tools=`${q?`<h4 class="lbl-h">Requests</h4><ul class="mems al-reqs">${q}</ul>`:''}
      <form class="al-grant" id="al-grant" novalidate><h4 class="lbl-h">Give supplies</h4><div class="name-row al-grant-r"><label class="field"><span class="cz-flab">To</span><select class="input" id="al-gr-to"><option value="">Choose a member</option>${elig.map(id=>`<option value="${esc(id)}"${id===f.to?' selected':''}>${esc(nameOf(id))}${(D.gr[id]||{}).n?` (received ${fmt0(RES.reduce((s,r)=>s+num0(D.gr[id][r]),0))})`:''}</option>`).join('')}</select></label>
        <label class="field"><span class="cz-flab">Kind</span><select class="input" id="al-gr-k">${kinds.map(k=>`<option value="${k}"${k===f.k?' selected':''}>${esc(AL_KIND_UI[k][0])}</option>`).join('')}</select></label>
        ${f.k==='w'?`<label class="field"><span class="cz-flab">At war with</span><select class="input" id="al-gr-w"><option value="">${foes.length?'Choose the enemy':f.to?'Not at war':'Choose a member first'}</option>${foes.map(y=>`<option value="${esc(y.id)}"${y.id===f.w?' selected':''}>${esc(y.n.name)}</option>`).join('')}</select></label>`:''}</div>
        <p class="hint">${esc(AL_KIND_UI[f.k][1])}${f.to?alStoresNote(f.to):''}${F?` This month’s host: ${F.host?esc(nameOf(F.host)):'nobody'}${F.on?'':' (the festival is not on)'}.`:''}</p>
        ${alResInputs('al-gr-q-',f.r,max,D.tr)}
        <label class="field"><span class="cz-flab">A note <span class="hint">(optional)</span></span><input class="input" id="al-gr-m" maxlength="${SC_RULES.msg}" value="${esc(f.m||'')}" placeholder="For the walls at the river" autocomplete="off"></label>
        <div class="row"><button class="btn" type="submit"${alBusy('alGrant')}${elig.length?'':' disabled'}>Send the supplies</button></div>
        ${elig.length?'':`<p class="hint">No member can receive supplies yet: each needs ${Math.round(G.age/DAY)} days’ service.</p>`}</form>`;
  }
  /* the leader's settings and alerts */
  let set='';
  if(lead){const s=AL.ps&&AL.ps.aid===A.id?AL.ps:{aid:A.id,pb:D.pb,tf:{...D.tf},pz:D.pz};
    const week=new Map();for(const g of D.gl)if(now-g.t<7*DAY){const o=week.get(g.to)||{q:0,n:0};o.q+=g.q;o.n++;week.set(g.to,o);}
    const watch=[...week.entries()].filter(([,o])=>o.n>=3||o.q>=G.max*2).map(([id,o])=>`${nameOf(id)} (${fmt0(o.q)} in ${o.n} ${o.n===1?'grant':'grants'})`);
    set=`${watch.length?`<p class="info al-watch"><b>This week:</b> ${esc(list(watch))} received a lot from the purse.</p>`:''}
      <details class="al-psd"><summary>Rules of the purse</summary><form class="al-ps" id="al-purse-set" novalidate>
        <label class="field"><span class="cz-flab">A day’s budget</span><select class="input" id="al-ps-pb">${Array.from({length:(G.hi-G.lo)/5+1},(_,i)=>G.lo+5*i).map(p=>`<option value="${p}"${p===+s.pb?' selected':''}>${p}% of the treasury</option>`).join('')}</select></label>
        <p class="cz-flab">The treasury keeps at least</p>${alResInputs('al-ps-tf-',s.tf,100000)}
        <label class="cz-check"><input type="checkbox" id="al-ps-pz"${s.pz?' checked':''}> Freeze the purse: only the ${esc(alTitle(D,'ld'))} gives</label>
        <div class="row"><button class="btn sm" type="submit"${alBusy('alEdit')}>Save the rules</button></div>
        <p class="hint">The budget, the floor and the freeze hold for everyone but you.</p></form></details>`;}
  /* the ledger, open to every member */
  const gl=D.gl.slice(0,AL.glAll?AL_RULES.grant.keep:12);
  const ledger=D.gl.length?`<h4 class="lbl-h">The ledger</h4><ul class="al-gledger">${gl.map(g=>`<li><span class="hint">${esc(fmtDate(g.t))}</span> ${esc(nameOf(g.by))} → <b>${esc(nameOf(g.to))}</b>: ${esc(costText(g.r))}${g.k!=='g'&&AL_KIND_UI[g.k]?` <span class="chip">${esc(AL_KIND_UI[g.k][0])}</span>`:''}${g.w?` against ${esc(nameOf(g.w))}`:''}${g.lf?` <span class="chip war">Left within ${Math.round(G.left/DAY)} days</span>`:''}</li>`).join('')}</ul>${D.gl.length>12&&!AL.glAll?`<button type="button" class="linkish small" data-act="alr-gl-all">All ${D.gl.length}</button>`:''}`:'';
  return `<section class="al-purse"><h3 class="lbl-h dp-h3">The purse</h3>${head}${loan}${ask}${tools}${set}${ledger}${alContribHTML(A)}</section>`;
}

/* ── the board: nations looking for an alliance of a type (the record's als) ── */
function alSeekToggle(ty){if(!S.nation||OBS)return '';const s=S.nation.als,on=!!(s&&s.ty.includes(ty)),U=AL_TY_UI[ty]||AL_TY_UI.def;
  return `<div class="al-seek"><label class="cz-check"><input type="checkbox" data-act="alr-seek" data-v="${esc(ty)}"${on?' checked':''}> Let the ${esc(U.p)} here know you are looking for one</label><p class="hint">Your nation is listed on their Invite tab${on?` (since ${esc(fmtDate(s.t))})`:''} until you join one.</p></div>`;}
function alSeekingHTML(A){const now=Date.now(),L=allNations().filter(x=>!x.me&&!x.npc&&x.n&&x.n.als&&Array.isArray(x.n.als.ty)&&x.n.als.ty.includes(A.ty)&&!seatsOf(x.id)[A.ty]&&now-num0(x.n.updatedAt)<14*DAY&&!A.invited.includes(x.id)&&!A.pending.includes(x.id));
  if(!L.length)return '';const full=alFull(A),U=AL_TY_UI[A.ty]||AL_TY_UI.def;
  return `<section class="al-seeking"><h3 class="lbl-h dp-h3">Looking for a ${esc(U.n.toLowerCase())}</h3><ul class="al-cands">${L.slice(0,12).map(x=>`<li class="al-cand">${alFlag(x)}<div class="al-cand-t"><p>${nationLink(x.id,x.n.name,false)}</p><p class="hint">${fmtPop(popNow(x.n))} people · played ${alAgo(num0(x.n.updatedAt))} · looking since ${esc(fmtDate(x.n.als.t))}</p></div><button type="button" class="btn sm" data-act="al-invite" data-id="${esc(x.id)}"${full?' disabled':''}${alBusy('alInvite')}>Invite</button></li>`).join('')}</ul></section>`;}

/* ── the charter: the offices' names ── */
function alOtOf(ot){const o={};for(const k of AL_RULES.offices)o[k]=String((ot||{})[k]||'').trim().replace(/\s+/g,' ');return o;}
const alOtOk=v=>v.length>=3&&v.length<=AL_RULES.officeName&&/^\p{L}[\p{L} '’-]*$/u.test(v);
function alOfficeNamesHTML(A,f){const D=A.doc,def=AL_TITLES[D.ty]||AL_TITLES.def;
  return `<fieldset class="al-otf"><legend class="cz-flab">The offices’ names</legend><div class="al-otg">${AL_RULES.offices.map(k=>`<label class="field"><span class="hint">${esc(def[k])}</span><input class="input" id="al-ed-ot-${k}" maxlength="${AL_RULES.officeName}" value="${esc((f.ot||{})[k]||'')}" placeholder="${esc(def[k])}" autocomplete="off"></label>`).join('')}</div><p class="hint">Left empty, an office keeps its ${esc((AL_TY_UI[D.ty]||AL_TY_UI.def).n.toLowerCase())}’s name. 3 to ${AL_RULES.officeName} letters, with spaces, apostrophes or hyphens.</p></fieldset>`;}

/* ── mergers: offered by one leader, accepted by the other, then voted on by both alliances' members ── */
function alMergeHTML(A){
  const D=A.doc,me=myId(),now=Date.now(),lead=alRoleOf(A,me)==='ld',M=alMgOf(D,now),P=politics(),B=M?P.al.get(M.o):null,bn=B?B.name:'another alliance',keep=M?(M.keep===A.id?A.name:bn):'',aid=esc(A.id);let h='';
  if(M&&M.st==='offered')h=`<p>${esc(A.name)} offered to merge with <b>${esc(bn)}</b> ${esc(rel(M.t))}, ${esc(keep)} to stay. Its leader has a week to answer.</p>${lead?`<div class="row"><button type="button" class="btn ghost sm" data-act="alr-merge-x" data-aid="${aid}"${alBusy('alMerge')}>Withdraw the offer</button></div>`:''}`;
  else if(M&&M.st==='asked')h=`<p><b>${esc(bn)}</b> offers to merge with ${esc(A.name)}: ${esc(keep)} would stay, and the other’s members join it.${lead?' If you accept, both alliances’ members vote for two days.':''}</p>${lead?`<div class="row"><button type="button" class="btn sm" data-act="alr-merge-yes" data-aid="${aid}"${alBusy('alMergeAnswer')}>Accept, and put it to the vote</button><button type="button" class="btn ghost sm" data-act="alr-merge-no" data-aid="${aid}"${alBusy('alMergeAnswer')}>Decline</button></div>`:''}`;
  else if(M&&M.st==='vote')h=`<p>The members of ${esc(A.name)} and ${esc(bn)} vote on merging until ${esc(fmtDate(M.end))}; ${esc(keep)} would stay.</p>${lead?`<div class="row"><button type="button" class="btn ghost sm" data-act="alr-merge-x" data-aid="${aid}"${alBusy('alMerge')}>Call off the merger</button></div>`:''}`;
  else if(lead){const L=[...P.al.values()].filter(X=>X.srv&&X.id!==A.id&&X.ty===A.ty&&!alMgOf(X.doc,now)).sort((a,b)=>a.name.localeCompare(b.name));if(!L.length)return '';
    const f=AL.mgF&&AL.mgF.aid===A.id?AL.mgF:{aid:A.id,to:L[0].id,keep:'us'};
    h=`<form class="al-merge-f" id="al-merge" novalidate><div class="name-row"><label class="field"><span class="cz-flab">Merge with</span><select class="input" id="al-merge-to">${L.map(X=>`<option value="${esc(X.id)}"${X.id===f.to?' selected':''}>${esc(X.name)} (${alCount(X)} ${alCount(X)===1?'member':'members'}, level ${alLevel(X.doc.xp)})</option>`).join('')}</select></label>
      <label class="field"><span class="cz-flab">Which stays</span><select class="input" id="al-merge-keep"><option value="us"${f.keep!=='them'?' selected':''}>${esc(A.name)}</option><option value="them"${f.keep==='them'?' selected':''}>The other</option></select></label></div>
      <div class="row"><button class="btn sm" type="submit"${alBusy('alMerge')}>Offer to merge</button></div></form>`;}
  else return '';
  return `<section class="al-merge"><h3 class="lbl-h dp-h3">Merging</h3>${h}<p class="hint">Two ${esc((AL_TY_UI[A.ty]||AL_TY_UI.def).p)} of the region may become one. Once the other leader accepts, both alliances’ members vote for two days, and it goes through once both pass it. The one that stays takes in the other’s members, treasury and ledgers, the better of each project, the larger renown and a quarter of the smaller; the other’s leader becomes its ${esc(alTitle(D,'s'))} if that office is free.</p></section>`;
}
function alMergeVoteCard(A,now){const D=A.doc,M=alMgOf(D,now);if(!M||M.st!=='vote'||now>=M.end)return '';
  const me=myId(),B=politics().al.get(M.o),bn=B?B.name:'another alliance',V=Object.keys(D.mem).filter(id=>alVoter(A,id,now)).length,y=Object.keys(M.y).filter(id=>D.mem[id]).length,n=Object.keys(M.n).filter(id=>D.mem[id]).length,mine=M.y[me]?'yes':M.n[me]?'no':'',can=alVoter(A,me,now),aid=esc(A.id);
  return `<div class="al-vote al-merge-v"><p class="war-k">Vote: merge with ${esc(bn)}?</p><p>${esc(M.keep===A.id?A.name:bn)} would stay. ${y} yes and ${n} no of ${V} who vote; it passes here once more than half say yes, and the merger goes through once ${esc(bn)} passes it too. The vote closes on ${esc(fmtDate(M.end))}.</p>
    <div class="row">${can?`<button type="button" class="btn sm${mine==='yes'?' on':''}" data-act="alr-merge-vote" data-aid="${aid}" data-v="yes" aria-pressed="${mine==='yes'}"${alBusy('alMergeVote')}>Yes</button><button type="button" class="btn ghost sm${mine==='no'?' on':''}" data-act="alr-merge-vote" data-aid="${aid}" data-v="no" aria-pressed="${mine==='no'}"${alBusy('alMergeVote')}>No</button>`:`<span class="hint">${D.rs[me]?'Members in the reserve do not vote.':'Recruits vote once they have served three days.'}</span>`}${mine?`<span class="hint">You voted ${mine}.</span>`:''}</div></div>`;}

/* ── what waits for the player ── */
function alRolesWaiting(now){const me=myId(),out=[];
  for(const A of alMineAll().filter(A=>A.srv)){const D=A.doc,ty=esc(A.ty),aid=esc(A.id);
    if(alMay(A,me,'purse')){const q=Object.entries(D.sr).filter(([id,r])=>!r.no&&D.mem[id]&&id!==me);
      if(q.length)out.push({k:'supply',h:`${alBanner(D,'sm')}<span>${q.length===1?`<b>${esc(nameOf(q[0][0]))}</b> asks`:`${q.length} members ask`} ${esc(A.name)}’s treasury for supplies.</span>`,b:`<button type="button" class="btn sm" data-act="dp-sub" data-v="treasury" data-ty="${ty}">See the requests</button>`});}
    const M=alMgOf(D,now),B=M?politics().al.get(M.o):null,bn=B?B.name:'another alliance';
    if(M&&M.st==='asked'&&alRoleOf(A,me)==='ld')out.push({k:'merge',h:`${B?alBanner(B.doc,'sm'):''}<span><b>${esc(bn)}</b> offers to merge with ${esc(A.name)}.</span>`,b:`<button type="button" class="btn sm" data-act="alr-merge-yes" data-aid="${aid}"${alBusy('alMergeAnswer')}>Accept</button><button type="button" class="btn ghost sm" data-act="alr-merge-no" data-aid="${aid}"${alBusy('alMergeAnswer')}>Decline</button>`});
    if(M&&M.st==='vote'&&now<M.end&&!M.y[me]&&!M.n[me]&&alVoter(A,me,now))out.push({k:'vote',h:`${alBanner(D,'sm')}<span><b>${esc(A.name)}</b> votes on merging with ${esc(bn)}, until ${esc(fmtDate(M.end))}.</span>`,b:`<button type="button" class="btn sm" data-act="alr-merge-vote" data-aid="${aid}" data-v="yes"${alBusy('alMergeVote')}>Vote yes</button><button type="button" class="btn ghost sm" data-act="alr-merge-vote" data-aid="${aid}" data-v="no"${alBusy('alMergeVote')}>Vote no</button>`});
  }
  const A=alMine(null,'def'),P=A&&A.srv&&ALP.aid===A.id?ALP.doc:null;
  if(P&&now<P.end&&!P.p[me])out.push({k:'cta',h:`<span class="al-wi-g" aria-hidden="true">⚔</span><span><b>A march on ${esc(P.tn)}</b> ${now>=P.at?'is on':'is planned from '+esc(alWhen(P.at))}. ${Object.keys(P.p).length} ${Object.keys(P.p).length===1?'ally marches':'allies march'}.</span>`,b:`<button type="button" class="btn sm" data-act="alr-plan-join" data-aid="${esc(A.id)}" data-on="1"${alBusy('alPlanJoin')}>March with them</button><button type="button" class="btn ghost sm" data-act="dp-sub" data-v="war" data-ty="def">War room</button>`});
  return out;}
dpWaiting=(f=>function(now){const items=f.apply(this,arguments);try{items.push(...alRolesWaiting(now||Date.now()));}catch(e){}return items;})(dpWaiting);

/* ── the game keeps things tidy: back from the reserve, a merger's vote that ran out, the war plan's listener, the
   tithe and the board ── */
function alRolesTick(now,all,ask){
  const me=myId(),n=S.nation;if(!n)return;
  for(const A of all){if(!A.srv)continue;const D=A.doc;
    if(D.rs[me]&&ask('back:'+A.id)){AL.tried['back:'+A.id]=now;alReq({op:'alBack',aid:A.id}).catch(()=>{});}
    const M=alMgOf(D,now);if(M&&M.st==='vote'&&now>=M.end&&ask('mg:'+A.id)){AL.tried['mg:'+A.id]=now;alReq({op:'alMergeVote',aid:A.id}).catch(()=>{});}}
  alPlanConnect();
  /* the tithe: once a UTC day, its share of the day's surplus, pledged to the alliance (gone, it stops) */
  const t=n.alt;
  if(t){const A=politics().al.get(t.a);
    if(!A||A.srv&&!A.doc.mem[me]){const m=clone(n);delete m.alt;commit(m);}
    else if(A.srv&&A.members.includes(me)){const d=new Date(now).toISOString().slice(0,10);
      if(t.d!==d&&now-(AL.altAt||0)>60000){AL.altAt=now;let R={};try{R=stockRates(n);}catch(e){}const q={};for(const k of RES)q[k]=Math.floor(num0(R[k])*t.p/100);const m=clone(n);m._alt={a:t.a,q,d};commit(m);}}}
  /* the board: a type the nation now holds comes off it */
  if(n.als&&Array.isArray(n.als.ty)){const s=seatsOf(me),keep=n.als.ty.filter(ty=>!s[ty]);if(keep.length!==n.als.ty.length){const m=clone(n);if(keep.length)m.als={ty:keep,t:n.als.t};else delete m.als;commit(m);}}
}
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n)return;const T=n._alt;delete n._alt;now=now||Date.now();
  if(!T||typeof T!=='object'||!n.alt||n.alt.a!==T.a)return;
  const st=stockNow(n,now),add=[];
  for(const k of RES){const q=Math.floor(Math.min(num0(st[k]),Math.max(0,num0(T.q&&T.q[k])),1000));if(q>0){st[k]=num0(st[k])-q;add.push({t:now,k,q,a:T.a,ti:1});}}
  n.alt={...n.alt,d:typeof T.d==='string'?T.d:''};
  if(add.length){n.stock=roundStock(st);n.stockAt=now;n.alp=(Array.isArray(n.alp)?n.alp:[]).filter(e=>now-e.t<30*DAY).concat(add).slice(-20);
    if(n.tly&&typeof n.tly==='object'){n.tlf=n.tlf||{};n.tly.algive=(n.tly.algive||0)+add.reduce((s,e)=>s+e.q,0);if(!n.tlf.algive)n.tlf.algive=now;}}
});

/* ── the history's words for the new events (the alliance's own titles, from the one being drawn) ── */
let alLogD=null;
alChronicleHTML=(f=>function(A){alLogD=A&&A.doc;try{return f.apply(this,arguments);}finally{alLogD=null;}})(alChronicleHTML);
alEvents=(f=>function(A){const L=f.apply(this,arguments),D=A&&A.doc;return D?L.map(e=>({...e,D})):L;})(alEvents);
const alLT=(e,r)=>alTitle(e.D||alLogD||{ty:'def'},r);
Object.assign(AL_LOG,{
  role:e=>e.x==='o'?`${esc(nameOf(e.a))} became an officer.`:AL_RULES.offices.includes(e.x)?`${esc(nameOf(e.a))} became the ${esc(alLT(e,e.x))}.`:`${esc(nameOf(e.a))} no longer holds an office.`,
  grant:e=>{const [k,q]=String(e.x||'').split(':');return `${esc(nameOf(e.a))} sent ${esc(e.b||'a member')} ${fmt0(+q||0)} in supplies from the treasury${k&&k!=='g'&&AL_KIND_UI[k]?' ('+esc(AL_KIND_UI[k][0])+')':''}.`;},
  loanpaid:e=>`${esc(e.b||nameOf(e.a))} paid back its loan.`,
  leftsup:e=>`${esc(e.b||nameOf(e.a))} left within ${Math.round(AL_RULES.grant.left/DAY)} days of ${fmt0(+e.x||0)} in supplies, and may not join again for ${Math.round(AL_RULES.grant.bar/DAY)} days.`,
  motw:e=>`${esc(nameOf(e.x))} named ${esc(nameOf(e.a))} member of the week.`,
  revels:e=>`${esc(nameOf(e.x))} chose ${esc(nameOf(e.a))} to host next month’s festival.`,
  back:e=>`${esc(nameOf(e.a))} is back from the reserve.`,
  mergeoffer:e=>`${esc(nameOf(e.a))} offered ${esc(e.b||'another alliance')} a merger.`,
  mergeask:e=>`${esc(e.b||'Another alliance')} offered to merge.`,
  mergevote:e=>`The members vote on merging with ${esc(e.b||'another alliance')}.`,
  mergeno:e=>`The merger with ${esc(e.b||'another alliance')} was declined.`,
  mergex:e=>`The merger with ${esc(e.b||'another alliance')} was called off.`,
  mergefail:e=>`The merger with ${esc(e.b||'another alliance')} was voted down.`,
  merged:e=>`${esc(e.b||'Another alliance')} merged into this one.`});

/* ── clicks, fields and forms ── */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="alr-"]');if(!el||!S.nation)return;
  const a=el.dataset.act,id=el.dataset.id||'';
  if(a==='alr-seek'){const ty=el.dataset.v;if(!AL_TY_KEYS.includes(ty))return;const m=clone(S.nation),cur=m.als&&Array.isArray(m.als.ty)?m.als.ty.slice():[],on=!cur.includes(ty),nx=on?cur.concat(ty):cur.filter(t=>t!==ty);
    if(nx.length)m.als={ty:nx,t:on||!m.als?Date.now():m.als.t};else delete m.als;commit(m);render();toast(on?`The ${AL_TY_UI[ty].p} here can see you are looking for one.`:'You are off the board.');return;}
  if(a==='alr-gl-all'){AL.glAll=true;render();return;}
  const A=alById(el.dataset.aid)||alMine();if(!A||!A.srv)return;
  if(a==='alr-motw')alAct('alMotw',{aid:A.id,id},()=>toast(`${nameOf(id)} is ${A.name}’s member of the week.`));
  else if(a==='alr-pin')alAct('alPin',{aid:A.id,pid:id,on:el.dataset.on==='1'},()=>toast(el.dataset.on==='1'?'Pinned at the top of the channel.':'Unpinned.'));
  else if(a==='alr-plan-join')alAct('alPlanJoin',{aid:A.id,on:el.dataset.on==='1'},()=>toast(el.dataset.on==='1'?'You march with your allies.':'You stand down.'));
  else if(a==='alr-plan-clear'){AL.planF=null;alAct('alPlan',{aid:A.id,clear:true},()=>toast('The march is called off.'));}
  else if(a==='alr-fill'){const r=A.doc.sr[id];if(r){AL.gr={aid:A.id,to:id,k:'g',r:{...r.r},m:'',w:''};render();setTimeout(()=>{const f=document.getElementById('al-grant');if(f)f.scrollIntoView({block:'center',behavior:mfxRM()?'auto':'smooth'});},0);}}
  else if(a==='alr-askno')alAct('alAskNo',{aid:A.id,id});
  else if(a==='alr-ask-x')alAct('alAsk',{aid:A.id,cancel:true});
  else if(a==='alr-merge-x')alAct('alMerge',{aid:A.id,cancel:true},()=>toast('The merger is off.'));
  else if(a==='alr-merge-yes'||a==='alr-merge-no')alAct('alMergeAnswer',{aid:A.id,yes:a==='alr-merge-yes'},r=>toast(r.vote?'Accepted: both alliances’ members vote for two days.':'Declined.'));
  else if(a==='alr-merge-vote')alAct('alMergeVote',{aid:A.id,yes:el.dataset.v==='yes'},r=>toast(r.merged?'The two alliances are one.':r.failed?'The merger is lost.':r.waits?'Both have voted for it. A member is at war, so the two become one when every member is at peace.':'Your vote is counted.'));
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!S.nation)return;
  if(t.dataset&&t.dataset.alOffice){const id=t.dataset.alOffice,r=t.value,A=alMine();if(!A||!A.srv||r==='o')return;
    alAct('alRole',{aid:A.id,id,r},()=>toast(r==='m'?`${nameOf(id)} holds no office now.`:`${nameOf(id)} is now the ${alTitle(A.doc,r)}.`));return;}
  if(!t.id)return;
  if(t.id==='al-tithe-p'){const A=alById(t.dataset.aid);if(!A)return;const p=Math.round(+t.value)||0,m=clone(S.nation);
    if(p>0)m.alt={a:A.id,p:Math.min(AL_TITHE_MAX,p),d:m.alt&&m.alt.a===A.id?m.alt.d||'':''};else delete m.alt;commit(m);toast(p?`A tithe of ${p}% of each day’s surplus goes to ${A.name}.`:'No more tithe.');render();return;}
  if(t.id==='al-gr-to'||t.id==='al-gr-k'||t.id==='al-gr-w'){const A0=alMine(),g=AL.gr&&A0&&AL.gr.aid===A0.id?AL.gr:(AL.gr={aid:A0?A0.id:'',to:'',k:'g',r:{},m:'',w:''});g.r=alResIn('al-gr-q-');g[t.id.slice(6)]=t.value;if(t.id!=='al-gr-w')render();return;}
  if(t.id==='al-ask-why'){AL.ak={...(AL.ak||{r:{}}),aid:(alMine()||{}).id,why:t.value};return;}
  if(t.id==='al-merge-to'||t.id==='al-merge-keep'){AL.mgF={...(AL.mgF||{}),aid:(alMine()||{}).id,[t.id==='al-merge-to'?'to':'keep']:t.value};return;}
  if(/^al-plan-(tg|in|h)$/.test(t.id)){alPlanDraft();return;}
  if(t.id==='al-ps-pb'||t.id==='al-ps-pz'){const A=alMine();if(!A||!A.srv)return;const D=A.doc;AL.ps=AL.ps&&AL.ps.aid===A.id?AL.ps:{aid:A.id,pb:D.pb,tf:{...D.tf},pz:D.pz};if(t.id==='al-ps-pb')AL.ps.pb=+t.value;else AL.ps.pz=!!t.checked;return;}
});
document.addEventListener('input',e=>{
  const t=e.target;if(!t||!t.id)return;const v=t.value;
  let m=/^al-gr-q-(\w+)$/.exec(t.id);if(m&&AL.gr){AL.gr.r={...AL.gr.r,[m[1]]:v};return;}
  if(t.id==='al-gr-m'&&AL.gr){AL.gr.m=v;return;}
  m=/^al-ask-q-(\w+)$/.exec(t.id);if(m){const A=alMine();AL.ak=AL.ak&&A&&AL.ak.aid===A.id?AL.ak:{aid:A?A.id:'',r:{},why:'war'};AL.ak.r={...AL.ak.r,[m[1]]:v};return;}
  if(t.id==='al-plan-nt'){alPlanDraft();return;}
  m=/^al-ed-ot-(\w)$/.exec(t.id);if(m&&AL.edit){AL.edit.ot={...(AL.edit.ot||{}),[m[1]]:v};return;}
  m=/^al-ps-tf-(\w+)$/.exec(t.id);if(m){const A=alMine();if(!A||!A.srv)return;AL.ps=AL.ps&&AL.ps.aid===A.id?AL.ps:{aid:A.id,pb:A.doc.pb,tf:{...A.doc.tf},pz:A.doc.pz};AL.ps.tf={...AL.ps.tf,[m[1]]:v};}
});
document.addEventListener('submit',e=>{
  const id=e.target&&e.target.id;if(!['al-grant','al-ask','al-purse-set','al-plan','al-merge','al-revels'].includes(id))return;
  e.preventDefault();const A=alMine();if(!A||!A.srv)return;const val=k=>{const x=document.getElementById(k);return x?x.value:'';};
  if(id==='al-grant'){const to=val('al-gr-to'),k=val('al-gr-k')||'g',w=val('al-gr-w'),m=String(val('al-gr-m')).trim(),r=alResIn('al-gr-q-'),max=AL_RULES.grant.max*(k==='w'||k==='h'?2:1),q=Object.values(r).reduce((s,v)=>s+v,0);
    if(!to){toast('Choose a member to give to.');return;}if(!q){toast('Put something in the cache.');return;}if(q>max){toast(`A ${AL_KIND_UI[k][0].toLowerCase()} holds up to ${max} materials.`);return;}if(k==='w'&&!w){toast('Choose the nation the member is at war with.');return;}
    alAct('alGrant',{aid:A.id,to,k,r,...(m?{m}:{}),...(k==='w'?{w}:{})},res=>{AL.gr=null;toast(`${nameOf(to)} has been sent a sealed Alliance Supply Cache of ${fmt0(res.q||q)} materials.`);});}
  else if(id==='al-ask'){const r=alResIn('al-ask-q-'),why=val('al-ask-why')||'other',q=Object.values(r).reduce((s,v)=>s+v,0);
    if(!q){toast('Say what you need.');return;}if(q>AL_RULES.grant.max*2){toast(`Ask for up to ${AL_RULES.grant.max*2} materials.`);return;}
    alAct('alAsk',{aid:A.id,r,why},()=>{AL.ak=null;toast(`Your request is with the ${alTitle(A.doc,'p')}.`);});}
  else if(id==='al-purse-set'){const D=A.doc,d={aid:A.id},pb=Math.round(+val('al-ps-pb'))||D.pb,pz=!!(document.getElementById('al-ps-pz')||{}).checked,tf={};
    for(const k of RES){const v=Math.max(0,Math.floor(+val('al-ps-tf-'+k)||0));if(v)tf[k]=Math.min(100000,v);}
    if(pb!==D.pb)d.pb=pb;if(pz!==D.pz)d.pz=pz;if(JSON.stringify(tf)!==JSON.stringify(Object.fromEntries(RES.filter(k=>D.tf[k]>0).map(k=>[k,D.tf[k]]))))d.tf=tf;
    if(Object.keys(d).length===1){toast('Nothing has changed.');return;}
    alAct('alEdit',d,()=>{AL.ps=null;toast('The purse’s rules are saved.');});}
  else if(id==='al-plan'){const tg=val('al-plan-tg'),h=Math.round(+val('al-plan-h'))||4,inn=Math.max(0,+val('al-plan-in')||0),nt=String(val('al-plan-nt')).trim();
    if(!tg){toast('Choose the nation to march on.');return;}
    alAct('alPlan',{aid:A.id,tg,at:Date.now()+inn*3600e3,h,...(nt?{nt}:{})},()=>{AL.planF=null;toast('The march is planned. Your allies see it in the war room.');});}
  else if(id==='al-merge'){const to=val('al-merge-to'),keep=val('al-merge-keep')==='them'?'them':'us';if(!to)return;
    alAct('alMerge',{aid:A.id,to,keep},()=>{AL.mgF=null;toast('The offer is sent. Its leader has a week to answer.');});}
  else if(id==='al-revels'){const h=val('al-revels-id');if(h)alAct('alRevels',{aid:A.id,id:h},()=>toast(`${nameOf(h)} hosts next month’s festival.`));}
},true);

/* the figures on the tabs: what waits on each page (dpBadges adds the later parts') */
function dpBadgeBase(now){now=now||Date.now();const me=myId();return {alliance:(()=>{let k=0;const P=politics();for(const B of P.al.values())if(B.srv&&B.invited.includes(me)&&!B.members.includes(me))k++;for(const A of alMineAll())if(A.srv)k+=alTyBadge(A);return k+alClashes().length;})(),
    wars:enemies().length+alCalls(now).filter(c=>!c.ans).length,gifts:gfIncoming().filter(g=>!g.reply).length+scWaiting(now).length+scUnpaid(now,true).length,treaties:tyIncoming().length+bdWaiting(me,now).length,ventures:jvIncoming(now).length,land:ldBadge(now)};}
/* the page itself */
function dpView(now){
  now=now||Date.now();const t=DP_TABS.some(x=>x[0]===AL.tab)?AL.tab:'overview',me=myId();
  const badge=dpBadges(now);
  const tabs=dpNavHTML(t,badge);
  const pane=(k,h)=>`<section class="dp-pane" id="dp-p-${k}" role="tabpanel" aria-labelledby="${dpLbl(k)}" data-dp="${k}">${h}</section>`;
  const safe=f=>{try{return f();}catch(e){return `<div class="empty"><p class="empty-h">This part could not be drawn</p><p>${esc(e.message)}</p></div>`;}};
  return `<header class="vh"><p class="eyebrow">Foreign office</p><h1>Diplomacy</h1><p>Your alliances, your relations and treaties with every nation, your wars and your gifts.</p></header>
    ${safe(()=>alHornHTML(now,'dp'))}${safe(()=>dpWaitingHTML(now))}
    <div class="dp" id="dp" data-tab="${t}">${tabs}
      ${pane('overview',safe(()=>dpOverview(now)))}
      ${pane('alliance',safe(()=>dpAlliance(now)))}
      ${pane('relations',safe(()=>dpRelations()))}
      ${pane('treaties',safe(()=>dpTreaties(now)))}
      ${pane('ventures',safe(()=>jvTab(now)))}
      ${pane('land',safe(()=>ldTab(now)))}
      ${pane('wars',safe(()=>`<div class="dip-grid"><div class="dip-col">${warsSection()}</div><div class="dip-col">${dpWarRoom(now)}</div></div>`))}
      ${pane('sanctions',safe(()=>typeof sxTab==='function'?sxTab(now):''))}
      ${pane('gifts',safe(()=>dpGifts(now)))}</div>`;
}
diplomacyView=function(now){return dpView(now);};

/* ── an alliance's public page ── */
/*@lazy-page pages*/
function alPageView(now){
  const A=politics().al.get(AL.view);
  if(!A||!A.srv)return `<header class="vh"><p class="eyebrow">Alliance</p><h1>Not found</h1><p>This alliance no longer exists, or belongs to another region.</p></header><p><button type="button" class="btn ghost" data-act="go" data-v="diplomacy">Back to Diplomacy</button></p>`;
  const D=A.doc,me=myId(),mine=S.nation?alMine(null,A.ty):null,member=A.members.includes(me)||(A.waiting||[]).includes(me),room=S.nation&&alSeatsHeld(me)<alSeatsFor(popNow(S.nation));
  let act='';
  if(!member&&S.nation&&!OBS&&mine)act=`<span class="hint">You are in another ${esc(AL_TY_UI[A.ty].n.toLowerCase())}, ${esc(mine.name)}: a nation belongs to one of each type.</span>`;
  else if(!member&&S.nation&&!OBS&&!room)act=`<span class="hint">${esc(alSeatsMsg())}</span>`;
  else if(!member&&S.nation&&!OBS&&!mine){const inv=A.invited.includes(me),ask=A.pending.includes(me);
    act=inv?`<button type="button" class="btn" data-act="dp-join" data-id="${esc(A.id)}">Join ${esc(A.name)}</button>`:(D.wt&&D.wt[me]||{}).k==='in'?`<span class="chip">Joins at peace</span> <button type="button" class="linkish small" data-act="dp-cancel" data-id="${esc(A.id)}">Cancel</button>`:ask?`<span class="chip">Request sent</span> <button type="button" class="linkish small" data-act="dp-cancel" data-id="${esc(A.id)}">Cancel</button>`:alFull(A)?'<span class="hint">No place left</span>':D.acc==='open'?`<button type="button" class="btn" data-act="dp-join" data-id="${esc(A.id)}">Join</button>`:D.acc==='apply'?`<button type="button" class="btn ghost" data-act="dp-ask-go" data-id="${esc(A.id)}">Ask to join…</button>`:'<span class="hint">Invitation only</span>';}
  const pjs=Object.entries(D.pj).filter(([k,v])=>v>0&&AL_PJ[k]);
  const plz=alPlazaHTML(A,true),web=alWebSVG(A);
  return `<div class="alp al-th al-th-${esc(D.ty)}"><div class="al-seat-w">${alSeatSVG(A)}</div><header class="vh"><p class="eyebrow"><button type="button" class="linkish" data-act="go" data-v="diplomacy">Diplomacy</button> · ${esc(AL_TY_UI[D.ty].n)}</p><h1>${alTyMark(D.ty)} ${esc(A.name)}</h1></header>
    ${alHead(A,true)}${act?`<div class="row alp-act">${act}</div>`:''}
    <div class="dip-grid"><div class="dip-col"><section class="dip-sec"><h2 class="h2">Members</h2>${alCourtHTML(A)}${alMembersHTML(A,false)}</section>${plz?`<section class="dip-sec"><h2 class="h2">The plaza</h2>${plz}</section>`:''}${web?`<section class="dip-sec"><h2 class="h2">Pacts and rivals</h2>${web}</section>`:''}</div>
    <div class="dip-col"><section class="dip-sec"><h2 class="h2">Charter</h2><dl class="mp-dl al-ch-dl"><div><dt>Type</dt><dd>${alTyMark(D.ty,'al-tym-s',true)}${esc(AL_TYPES[D.ty].n)}: ${esc(AL_TYPES[D.ty].d)}</dd></div><div><dt>Who may join</dt><dd>${esc(AL_ACCESS[D.acc][1])}</dd></div><div><dt>Projects</dt><dd>${pjs.length?pjs.map(([k,v])=>esc(AL_PJ[k][0])+(AL_RULES.projects[k].max>1?' '+v:'')).join(', '):'None yet'}</dd></div><div><dt>Combined population</dt><dd>${fmtPop(alPopOf(A))}</dd></div>${alRelFacts(A)}</dl></section>
    <section class="dip-sec"><h2 class="h2">History</h2>${alHistoryHTML(A)}</section></div></div></div>`;
}
/* not a menu page (EXT_PAGES would file it under Other): drawn here, opened by links and by its address */
NAV_PARENT.alliance='diplomacy';
VIEWS_EXT.alliance=now=>alPageView(now);
mainView=(f=>function(v,now){if(S.view==='alliance')return extView('alliance',now);return f.apply(this,arguments);})(mainView);
function alHashOpen(){const m=/^#alliance\/([\w-]{1,128})$/.exec(location.hash||'');if(!m)return false;AL.view=m[1];S.view='alliance';render();return true;}
start=(f=>function(){const r=f.apply(this,arguments);try{if(r!==false)alHashOpen();}catch(e){}return r;})(start);
window.addEventListener('popstate',()=>{try{alHashOpen();}catch(e){}});
function alOpenPage(aid){AL.view=aid;go('alliance');try{const h='#alliance/'+aid;if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}window.scrollTo(0,0);}

